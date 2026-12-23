import { chromium } from "@playwright/test";
import fs from "fs";
import path from "path";

const LIVE_URL = process.env.DEMO_URL || "https://genrank-battle.pages.dev";
const OUT_DIR = path.resolve("demo-videos/v2");
fs.mkdirSync(OUT_DIR, { recursive: true });

async function recordClip(name, flowFn) {
  const browser = await chromium.launch();
  const tempDir = path.join(OUT_DIR, `tmp-${name}`);
  fs.mkdirSync(tempDir, { recursive: true });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    recordVideo: {
      dir: tempDir,
      size: { width: 1280, height: 720 },
    },
  });
  const page = await context.newPage();

  console.log(`[${name}] Opening ${LIVE_URL}`);
  await page.goto(LIVE_URL, { waitUntil: "networkidle" });
  await page.waitForSelector('[data-testid="start-battle-btn"]', { timeout: 20_000 });
  await flowFn(page);

  const video = page.video();
  await context.close();
  await browser.close();

  const src = await video.path();
  const dest = path.join(OUT_DIR, `${name}.webm`);
  fs.renameSync(src, dest);
  fs.rmSync(tempDir, { recursive: true, force: true });
  console.log(`[${name}] Saved -> ${dest}`);
}

async function main() {
  // 1. Swarm Battle + Result screen in one seamless run so we also get real result UI!
  await recordClip("swarm-and-result", async (page) => {
    // Rotate clockwise twice so viewers see real matchup changes smoothly
    await page.waitForTimeout(900);
    await page.locator('[data-testid="rotate-matchup-btn"]').click();
    await page.waitForTimeout(700);
    await page.locator('[data-testid="rotate-matchup-btn"]').click();
    await page.waitForTimeout(900);

    // Start live swarm battle
    await page.click('[data-testid="start-battle-btn"]');
    await page.waitForSelector('[data-testid="battle-canvas"]');
    await page.locator('[data-testid="battle-canvas"]').scrollIntoViewIfNeeded();
    await page.waitForTimeout(2200);
    await page.click('[data-testid="speed-toggle-btn"]');

    // Wait for winner banner & ResultCard
    await page.waitForSelector('[data-testid="result-card"]', { timeout: 55_000 });
    await page.waitForTimeout(2600);

    // Scroll to ResultCard and show 더보기 -> 다른 5개 AI -> 전체 AI 통합 순위 (1~10위) -> 1위 산출 근거
    await page.locator('[data-testid="result-card"]').scrollIntoViewIfNeeded();
    await page.waitForTimeout(1600);

    const expandWinner = page.locator('[data-testid^="expand-winner-"]').first();
    if (await expandWinner.isVisible().catch(() => false)) {
      await expandWinner.click();
      await page.waitForTimeout(1500);
    }

    await page.click('[data-testid="compare-others-btn"]');
    await page.waitForSelector('[data-testid="other-ai-list"]');
    await page.locator('[data-testid="other-ai-list"]').scrollIntoViewIfNeeded();
    await page.waitForTimeout(2200);

    await page.click('[data-testid="aggregate-ranking-btn"]');
    await page.waitForSelector('[data-testid="aggregate-ranking-list"]');
    await page.locator('[data-testid="aggregate-ranking-list"]').scrollIntoViewIfNeeded();
    await page.waitForTimeout(1600);

    await page.click('[data-testid="agg-row-1"]');
    await page.waitForSelector('[data-testid="agg-detail-1"]');
    await page.locator('[data-testid="agg-detail-1"]').scrollIntoViewIfNeeded();
    await page.waitForTimeout(3200);
  });

  // 2. Tank Free-for-All live battle
  await recordClip("tank", async (page) => {
    await page.click('[data-testid="tab-tank"]');
    await page.waitForSelector('[data-testid="tank-canvas"]');
    await page.locator('[data-testid="tank-canvas"]').scrollIntoViewIfNeeded();
    await page.waitForTimeout(1000);
    await page.click('[data-testid="tank-start-btn"]');
    await page.waitForTimeout(1800);
    await page.click('[data-testid="tank-speed-btn"]');

    await page.waitForSelector('[data-testid="result-card"]', { timeout: 55_000 });
    await page.waitForTimeout(3000);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
