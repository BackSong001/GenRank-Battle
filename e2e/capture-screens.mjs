import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const BASE_URL = process.env.AUDIT_URL || "http://127.0.0.1:3120";
const TMP_DIR = "/tmp/genrank-screens";
const OUT_PATH = path.resolve("docs/screens.png");

async function main() {
  fs.mkdirSync(TMP_DIR, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
  });

  // 1. Home + HexMatchup
  await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(TMP_DIR, "01-home.png") });

  // 2. Swarm Battle active (click start, speed up 2x, capture mid-battle)
  await page.getByTestId("start-battle-btn").click();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(TMP_DIR, "02-battle.png") });

  // Wait for battle result card (set 2x speed if available)
  const speedBtn = page.getByRole("button", { name: /1x|2x/ });
  if (await speedBtn.isVisible().catch(() => false)) {
    const label = await speedBtn.textContent();
    if (label?.includes("1x")) await speedBtn.click();
  }
  await page.getByTestId("result-card").waitFor({ state: "visible", timeout: 45_000 });
  await page.getByTestId("result-card").scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(TMP_DIR, "03-result.png") });

  // 4. SSR Question detail page /q/[slug]
  await page.goto(`${BASE_URL}/q/restaurant-brands-best-general?lang=ko`, {
    waitUntil: "networkidle",
  });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(TMP_DIR, "04-detail.png") });

  await browser.close();

  // Stitch 4 mobile screenshots horizontally with 24px slate padding on a light background
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-i",
      path.join(TMP_DIR, "01-home.png"),
      "-i",
      path.join(TMP_DIR, "02-battle.png"),
      "-i",
      path.join(TMP_DIR, "03-result.png"),
      "-i",
      path.join(TMP_DIR, "04-detail.png"),
      "-filter_complex",
      "[0:v]scale=390:844:flags=lanczos,pad=414:868:12:12:color=#E2E8F0[a];" +
        "[1:v]scale=390:844:flags=lanczos,pad=414:868:12:12:color=#E2E8F0[b];" +
        "[2:v]scale=390:844:flags=lanczos,pad=414:868:12:12:color=#E2E8F0[c];" +
        "[3:v]scale=390:844:flags=lanczos,pad=414:868:12:12:color=#E2E8F0[d];" +
        "[a][b][c][d]hstack=inputs=4,pad=iw+32:ih+32:16:16:color=#F8FAFC",
      OUT_PATH,
    ],
    { stdio: "inherit" }
  );

  const stat = fs.statSync(OUT_PATH);
  console.log(`Saved ${OUT_PATH} (${Math.round(stat.size / 1024)} KB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
