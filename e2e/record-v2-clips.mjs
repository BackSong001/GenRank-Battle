import { chromium } from "@playwright/test";
import fs from "fs";
import path from "path";

const LIVE_URL = process.env.DEMO_URL || "https://genrank-battle.pages.dev";
const OUT_DIR = path.resolve("demo-videos/v2");
fs.mkdirSync(OUT_DIR, { recursive: true });

async function recordCanvasHQ(page, selector, outPath, onReady) {
  await page.waitForSelector(selector, { timeout: 20_000 });
  // Start high-bitrate native 720x900 MediaRecorder directly on the canvas
  await page.evaluate((sel) => {
    const canvas = document.querySelector(sel);
    if (!canvas) throw new Error(`Canvas not found: ${sel}`);
    const stream = canvas.captureStream(30);
    const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
      ? "video/webm;codecs=vp9"
      : "video/webm";
    const rec = new MediaRecorder(stream, {
      mimeType: mime,
      videoBitsPerSecond: 6_000_000,
    });
    const chunks = [];
    rec.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };
    window.__hqRec = rec;
    window.__hqChunks = chunks;
    window.__hqStopped = new Promise((resolve) => {
      rec.onstop = resolve;
    });
    rec.start(100);
  }, selector);

  await onReady();

  // Stop and transfer base64 video back to Node
  const b64 = await page.evaluate(async () => {
    const rec = window.__hqRec;
    if (rec && rec.state !== "inactive") {
      rec.stop();
      await window.__hqStopped;
    }
    const blob = new Blob(window.__hqChunks, { type: "video/webm" });
    const buf = await blob.arrayBuffer();
    const bytes = new Uint8Array(buf);
    let binary = "";
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    return btoa(binary);
  });

  fs.writeFileSync(outPath, Buffer.from(b64, "base64"));
  console.log(`Saved HQ canvas -> ${outPath} (${(fs.statSync(outPath).size / 1024 / 1024).toFixed(2)} MB)`);
}

async function main() {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1280, height: 1040 } });
  const page = await context.newPage();

  // 1. Swarm Battle HQ native 720x900
  console.log("[swarm-hq] Opening", LIVE_URL);
  await page.goto(LIVE_URL, { waitUntil: "networkidle" });
  await page.waitForSelector('[data-testid="start-battle-btn"]');
  await page.click('[data-testid="start-battle-btn"]');
  await page.waitForSelector('[data-testid="battle-canvas"]');
  await recordCanvasHQ(
    page,
    '[data-testid="battle-canvas"]',
    path.join(OUT_DIR, "swarm-hq.webm"),
    async () => {
      await page.waitForTimeout(1000);
      await page.click('[data-testid="speed-toggle-btn"]');
      await page.waitForSelector('[data-testid="result-card"]', { timeout: 55_000 });
      await page.waitForTimeout(2200);
    }
  );

  // 2. Tank FFA HQ native 720x900 (starts AFTER tank-canvas is ready -> zero swarm flash!)
  console.log("[tank-hq] Switching to Tank FFA tab");
  await page.goto(LIVE_URL, { waitUntil: "networkidle" });
  await page.waitForSelector('[data-testid="tab-tank"]');
  await page.click('[data-testid="tab-tank"]');
  await page.waitForSelector('[data-testid="tank-canvas"]');
  await page.waitForTimeout(300);
  await page.click('[data-testid="tank-start-btn"]');
  await recordCanvasHQ(
    page,
    '[data-testid="tank-canvas"]',
    path.join(OUT_DIR, "tank-hq.webm"),
    async () => {
      await page.waitForTimeout(1000);
      await page.click('[data-testid="tank-speed-btn"]');
      await page.waitForSelector('[data-testid="result-card"]', { timeout: 55_000 });
      await page.waitForTimeout(2200);
    }
  );

  await context.close();
  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
