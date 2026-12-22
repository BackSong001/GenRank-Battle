import { chromium } from "@playwright/test";
import fs from "fs";
import path from "path";

const LIVE_URL = process.env.DEMO_URL || "https://genrank-battle.jhgu2014.workers.dev";
const OUT_DIR = path.resolve("demo-videos");
fs.mkdirSync(OUT_DIR, { recursive: true });

async function main() {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    recordVideo: {
      dir: OUT_DIR,
      size: { width: 1280, height: 720 },
    },
  });
  const page = await context.newPage();

  console.log("Opening", LIVE_URL);
  await page.goto(LIVE_URL, { waitUntil: "networkidle" });
  await page.waitForSelector('[data-testid="start-battle-btn"]');
  await page.waitForTimeout(1600);

  // Hover through AI matchup cards so viewers see 2W/2L/1D arrows clearly
  await page.hover('[data-testid="faction-card-0"]');
  await page.waitForTimeout(1100);
  await page.hover('[data-testid="faction-card-2"]');
  await page.waitForTimeout(1100);
  await page.click('[data-testid="faction-card-3"]');
  await page.waitForTimeout(900);

  // Start the live 6-AI swarm battle
  await page.click('[data-testid="start-battle-btn"]');
  await page.waitForSelector('[data-testid="battle-canvas"]');
  await page.locator('[data-testid="battle-canvas"]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(4200);

  // Toggle 2x speed so viewers see shrinking red walls + zoom-in + climax smoothly
  await page.click('[data-testid="speed-toggle-btn"]');

  // Wait for battle to finish and ResultCard to appear
  await page.waitForSelector('[data-testid="result-card"]', { timeout: 45_000 });
  await page.waitForTimeout(1600);

  // Scroll to winner card and expand the other 5 AIs comparison
  await page.locator('[data-testid="result-card"]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(1800);
  await page.click('[data-testid="compare-others-btn"]');
  await page.waitForSelector('[data-testid="other-ai-list"]');
  await page.locator('[data-testid="other-ai-list"]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(3000);

  const video = page.video();
  await context.close();
  await browser.close();

  if (video) {
    const webmPath = await video.path();
    console.log("RECORDED_WEBM:", webmPath);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
