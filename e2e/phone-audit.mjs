import { chromium } from "@playwright/test";

const BASE_URL = process.env.AUDIT_URL || "http://127.0.0.1:3120";
const VIEWPORTS = [
  { name: "360x800", width: 360, height: 800 },
  { name: "390x844", width: 390, height: 844 },
  { name: "430x932", width: 430, height: 932 },
];
const ROUTES = ["/", "/q/restaurant-brands-best-general?lang=ko"];

async function auditFirstHtml(path) {
  const res = await fetch(`${BASE_URL}${path}`);
  const html = await res.text();
  const textOnly = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return {
    status: res.status,
    htmlBytes: html.length,
    visibleChars: textOnly.length,
    hasOgImage: /property="og:image"/i.test(html),
    hasWeekStart: /측정 주:\s*\d{4}-\d{2}-\d{2}/.test(html),
    hasGenRankQuestionLink: /https:\/\/www\.genrank\.com\/ko-kr\/q\//.test(html),
    hasNoIndex: /noindex/i.test(html),
  };
}

async function main() {
  const ssrChecks = {};
  for (const route of ROUTES) {
    ssrChecks[route] = await auditFirstHtml(route);
  }
  const robotsStatus = (await fetch(`${BASE_URL}/robots.txt`)).status;
  const sitemapStatus = (await fetch(`${BASE_URL}/sitemap.xml`)).status;
  const ogHomeStatus = (await fetch(`${BASE_URL}/opengraph-image`)).status;
  const ogQStatus = (
    await fetch(`${BASE_URL}/q/restaurant-brands-best-general/opengraph-image`)
  ).status;

  const browser = await chromium.launch();
  const viewportResults = [];

  for (const route of ROUTES) {
    for (const vp of VIEWPORTS) {
      const page = await browser.newPage({
        viewport: { width: vp.width, height: vp.height },
      });
      await page.goto(`${BASE_URL}${route}`, { waitUntil: "networkidle" });
      const metrics = await page.evaluate(() => {
        const overflowPx = Math.max(
          0,
          document.documentElement.scrollWidth - document.documentElement.clientWidth
        );
        const h1 = document.querySelector("h1");
        const h1FontPx = h1 ? parseFloat(getComputedStyle(h1).fontSize) : 0;
        const bodyFontPx = parseFloat(getComputedStyle(document.body).fontSize);
        const primaryButtons = Array.from(
          document.querySelectorAll(
            '[data-testid="tab-swarm"], [data-testid="tab-tank"], [data-testid="search-submit-btn"], [data-testid="start-battle-btn"]'
          )
        );
        const minPrimaryBtnPx = primaryButtons.length
          ? Math.min(...primaryButtons.map((el) => Math.round(el.getBoundingClientRect().height)))
          : 44;
        return { overflowPx, h1FontPx, bodyFontPx, minPrimaryBtnPx };
      });
      viewportResults.push({ route, viewport: vp.name, ...metrics });
      await page.close();
    }
  }

  await browser.close();

  console.log(
    JSON.stringify(
      {
        endpoints: { robotsStatus, sitemapStatus, ogHomeStatus, ogQStatus },
        ssrChecks,
        viewportResults,
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
