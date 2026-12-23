import { expect, test } from "@playwright/test";

test.describe("GenRank Battle API & Security (TC-API-01 ~ TC-API-04)", () => {
  test("TC-API-01: /api/featured returns curated questions", async ({ request }) => {
    const res = await request.get("/api/featured?lang=ko");
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body.questions)).toBe(true);
    expect(body.questions.length).toBeGreaterThanOrEqual(4);
    expect(body.questions[0].slug).toBeTruthy();
    expect(body.questions[0].text).toBeTruthy();
  });

  test("TC-API-02: /api/search returns matching questions for valid keyword", async ({
    request,
  }) => {
    const res = await request.get("/api/search?q=커피&lang=ko");
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body.questions)).toBe(true);
  });

  test("TC-API-03: /api/search rejects 1-char query with 400", async ({ request }) => {
    const res = await request.get("/api/search?q=a&lang=ko");
    expect(res.status()).toBe(400);
    const body = await res.json();
    expect(body.code).toBe("VALIDATION_ERROR");
  });

  test("TC-API-04: /api/battle returns normalized factions without leaking API key", async ({
    request,
  }) => {
    const res = await request.get(
      "/api/battle/restaurant-brands-best-general?lang=ko"
    );
    expect(res.status()).toBe(200);
    const text = await res.text();
    expect(text).not.toContain("GENRANKAPI_KEY");
    expect(text).not.toContain("grk_");
    const body = JSON.parse(text);
    expect(body.factions.length).toBeGreaterThanOrEqual(3);
  });
});

test.describe("GenRank Battle Website E2E (TC-WEB-01 ~ TC-WEB-08)", () => {
  test("TC-WEB-01 ~ TC-WEB-05: full play loop from matchup to result card", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.goto("/");

    // TC-WEB-01: Header, chips, attribution
    await expect(page.getByRole("heading", { name: "GenRank Battle" })).toBeVisible();
    await expect(page.getByTestId("question-chips")).toBeVisible();
    await expect(page.getByText("Source: GenRank.com").first()).toBeVisible();

    // TC-WEB-02: Hex matchup has no 2W-2L-1D label, supports clockwise rotation & custom unit save
    await expect(page.getByTestId("matchup-summary")).toBeVisible();
    await expect(page.getByText("2승 · 2패 · 1무")).toHaveCount(0);
    await expect(page.getByTestId("faction-card-0")).toBeVisible();
    await page.getByTestId("rotate-matchup-btn").click();
    await page.getByTestId("unit-input-0").fill("50");
    await page.getByTestId("save-units-btn").click();
    await page.getByTestId("faction-card-2").click();
    await expect(page.getByTestId("start-battle-btn")).toContainText("배틀 시작!");

    // TC-WEB-03: Start battle & toggle 2x speed and mute
    await page.getByTestId("start-battle-btn").click();
    await expect(page.getByTestId("battle-canvas")).toBeVisible();
    await expect(page.getByTestId("live-counters")).toBeVisible();
    await page.getByTestId("speed-toggle-btn").click();
    await expect(page.getByTestId("speed-toggle-btn")).toContainText("2x");
    await page.getByTestId("mute-toggle-btn").click();

    // TC-WEB-04: Wait for winner ResultCard and confirm it does NOT reset/restart
    await expect(page.getByTestId("result-card")).toBeVisible({ timeout: 35_000 });
    const winnerText = await page.getByTestId("result-card").innerText();
    await page.waitForTimeout(1200);
    await expect(page.getByTestId("result-card")).toBeVisible();
    expect(await page.getByTestId("result-card").innerText()).toBe(winnerText);
    await expect(page.getByTestId("result-card")).toContainText("Source: GenRank.com");

    // TC-WEB-05: Expand other AIs comparison accordion
    await page.getByTestId("compare-others-btn").click();
    await expect(page.getByTestId("other-ai-list")).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });

  test("TC-WEB-06 & TC-WEB-07: search keyword & switch language", async ({ page }) => {
    await page.goto("/");

    // Search
    await page.getByTestId("search-input").fill("커피");
    await page.getByTestId("search-submit-btn").click();
    await expect(page.getByTestId("question-chips").locator("button").first()).toBeVisible({
      timeout: 15_000,
    });

    // Switch language to EN
    await page.getByTestId("lang-en").click();
    await expect(page.getByTestId("question-chips")).toContainText(/coffee|laptop|headphones|breakfast/i, {
      timeout: 15_000,
    });
  });

  test("TC-WEB-08: mobile 9:16 viewport has no horizontal overflow", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect(page.getByTestId("start-battle-btn")).toBeVisible({ timeout: 15_000 });

    const overflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth <= document.documentElement.clientWidth + 2;
    });
    expect(overflow).toBe(true);
  });

  test("TC-WEB-09 & TC-WEB-10: tank FFA and territory control tabs render cleanly", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByTestId("tab-tank").click();
    await expect(page.getByTestId("tank-canvas")).toBeVisible();
    await expect(page.getByTestId("tank-hp-grid")).toBeVisible();

    await page.getByTestId("tab-territory").click();
    await expect(page.getByTestId("territory-canvas")).toBeVisible();
    await expect(page.getByTestId("territory-trait-grid")).toBeVisible();
    await expect(page.getByTestId("territory-trait-grid")).toContainText("SPLITS");
    await expect(page.getByTestId("territory-trait-grid")).toContainText("SPREAD");
  });
});
