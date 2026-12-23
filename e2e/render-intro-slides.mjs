import { chromium } from "@playwright/test";
import fs from "fs";
import path from "path";

const BUILD_DIR = path.resolve("demo-videos/build");
const matchupData = fs.readFileSync(path.join(BUILD_DIR, "matchup.png")).toString("base64");
const resultData = fs.readFileSync(path.join(BUILD_DIR, "result.png")).toString("base64");

const COMMON_CSS = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1280px;
    height: 720px;
    font-family: "Noto Sans CJK KR", "NanumBarunGothic", system-ui, sans-serif;
    background: #F8FAFC;
    color: #0F172A;
    overflow: hidden;
    position: relative;
  }
  .topbar {
    position: absolute; top: 0; left: 0; right: 0; height: 6px;
    background: linear-gradient(90deg, #10A37F, #03C75A, #D97757, #2563EB, #EA4335, #7C3AED);
  }
  .badge {
    display: inline-flex; align-items: center; gap: 8px;
    padding: 8px 16px; border-radius: 999px;
    background: #EFF6FF; border: 1px solid #BFDBFE;
    color: #1D4ED8; font-size: 16px; font-weight: 800;
    letter-spacing: 0.02em;
  }
  .subtitle {
    position: absolute; bottom: 26px; left: 64px; right: 64px;
    background: rgba(15, 23, 42, 0.92); color: #FFFFFF;
    padding: 16px 28px; border-radius: 16px;
    font-size: 24px; font-weight: 700; text-align: center;
    box-shadow: 0 12px 32px rgba(15, 23, 42, 0.18);
  }
  .card {
    background: #FFFFFF; border: 1px solid #E2E8F0;
    border-radius: 24px; box-shadow: 0 16px 40px rgba(15, 23, 42, 0.08);
  }
  .dot-row { display: flex; gap: 14px; align-items: center; justify-content: center; flex-wrap: wrap; }
  .ai-pill {
    display: inline-flex; align-items: center; gap: 10px;
    padding: 12px 20px; border-radius: 16px;
    background: #FFFFFF; border: 1.5px solid #E2E8F0;
    font-size: 18px; font-weight: 800; color: #0F172A;
    box-shadow: 0 6px 18px rgba(15, 23, 42, 0.05);
  }
  .ai-dot { width: 16px; height: 16px; border-radius: 999px; }
  .step-num {
    display: inline-flex; width: 32px; height: 32px; border-radius: 10px;
    align-items: center; justify-content: center;
    background: #0F172A; color: #FFFFFF; font-size: 16px; font-weight: 900;
    flex-shrink: 0;
  }
  .source {
    position: absolute; top: 24px; right: 40px;
    font-size: 14px; font-weight: 700; color: #64748B;
  }
`;

const slides = [
  {
    name: "slide1.png",
    html: `<!doctype html><html><head><meta charset="utf-8"><style>${COMMON_CSS}</style></head><body>
      <div class="topbar"></div>
      <div class="source">Source: GenRank.com</div>
      <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;padding-bottom:76px;gap:26px;">
        <div class="badge">GenRank.com 개발·영상 공모전 2027</div>
        <h1 style="font-size:82px;font-weight:900;letter-spacing:-0.03em;color:#0F172A;">GenRank Battle</h1>
        <p style="font-size:30px;font-weight:700;color:#475569;">6개 AI 검색 결과, 최후에 남는 <span style="color:#2563EB;">단 1팀</span>이 오늘의 정답!</p>
        <div class="dot-row" style="margin-top:14px;">
          <div class="ai-pill"><span class="ai-dot" style="background:#10A37F"></span>GPT-6 Luna</div>
          <div class="ai-pill"><span class="ai-dot" style="background:#03C75A"></span>Naver AI Briefing</div>
          <div class="ai-pill"><span class="ai-dot" style="background:#D97757"></span>Claude Haiku 5.5</div>
          <div class="ai-pill"><span class="ai-dot" style="background:#2563EB"></span>Gemini 3.5</div>
          <div class="ai-pill"><span class="ai-dot" style="background:#EA4335"></span>Google AI Overviews</div>
          <div class="ai-pill"><span class="ai-dot" style="background:#7C3AED"></span>Naver AI Tab</div>
        </div>
      </div>
      <div class="subtitle">6개 AI에게 같은 질문을 하면 답이 다 다릅니다. 그래서 물량전으로 붙여봤습니다!</div>
    </body></html>`,
  },
  {
    name: "slide2.png",
    html: `<!doctype html><html><head><meta charset="utf-8"><style>${COMMON_CSS}</style></head><body>
      <div class="topbar"></div>
      <div class="source">Source: GenRank.com</div>
      <div style="display:grid;grid-template-columns:1.05fr 0.95fr;gap:40px;align-items:center;height:100%;padding:54px 60px 104px;">
        <div style="display:flex;flex-direction:column;gap:22px;">
          <div class="badge" style="align-self:flex-start;">01 · 어떤 앱인가요?</div>
          <h2 style="font-size:48px;font-weight:900;line-height:1.18;letter-spacing:-0.02em;">딱딱한 AI 순위표를<br/><span style="color:#2563EB;">15초 서바이벌 게임</span>으로</h2>
          <p style="font-size:21px;line-height:1.6;color:#475569;">GenRank API v2에서 실제 6개 AI의 검색 결과와 가중치를 가져와, 각 AI가 자신의 브랜드 아이콘 병력을 이끌고 전장에 뛰어듭니다.</p>
          <div class="card" style="padding:20px 24px;display:flex;flex-direction:column;gap:14px;">
            <div style="display:flex;gap:14px;align-items:center;font-size:19px;font-weight:700;"><span class="step-num">1</span>인기 질문 선택 또는 키워드 검색 (KR / EN / JP)</div>
            <div style="display:flex;gap:14px;align-items:center;font-size:19px;font-weight:700;"><span class="step-num">2</span>육각 상성표에서 2승 · 2패 · 1무 관계 확인</div>
            <div style="display:flex;gap:14px;align-items:center;font-size:19px;font-weight:700;"><span class="step-num">3</span>답안 숨김(기본 ON) 상태로 바로 배틀 시작!</div>
          </div>
        </div>
        <div class="card" style="padding:14px;overflow:hidden;display:flex;align-items:center;justify-content:center;background:#FFFFFF;">
          <img src="data:image/png;base64,${matchupData}" style="width:100%;border-radius:14px;border:1px solid #E2E8F0;" />
        </div>
      </div>
      <div class="subtitle">실제 AI 브랜드 아이콘과 육각 대칭 상성표로 누구나 1초 만에 규칙을 이해할 수 있습니다.</div>
    </body></html>`,
  },
  {
    name: "slide3_bg.png",
    html: `<!doctype html><html><head><meta charset="utf-8"><style>${COMMON_CSS}</style></head><body>
      <div class="topbar"></div>
      <div class="source">Source: GenRank.com</div>
      <div style="display:grid;grid-template-columns:1.08fr 0.92fr;gap:36px;align-items:center;height:100%;padding:50px 56px 104px;">
        <div style="display:flex;flex-direction:column;gap:20px;">
          <div class="badge" style="align-self:flex-start;background:#FEF2F2;border-color:#FECACA;color:#B91C1C;">02 · 실제 배틀 & 재미요소</div>
          <h2 style="font-size:46px;font-weight:900;line-height:1.18;letter-spacing:-0.02em;">실행 전엔 아무도 모르는<br/><span style="color:#DC2626;">진짜 물리 시뮬레이션</span></h2>
          <div class="card" style="padding:20px 24px;display:flex;flex-direction:column;gap:14px;font-size:19px;">
            <div><strong style="color:#0F172A;">⚔️ 대칭 6각 상성</strong><br/><span style="color:#475569;font-size:17px;">모든 AI가 정확히 2승 · 2패 · 1무(맞은편 반사)로 편향 0%</span></div>
            <div><strong style="color:#0F172A;">🔍 ONLY 1 LEFT! 하이라이트</strong><br/><span style="color:#475569;font-size:17px;">단 1유닛 남으면 자동 카메라 줌인 + 슬로우모션 발동</span></div>
            <div><strong style="color:#DC2626;">🔥 15초 SUDDEN DEATH</strong><br/><span style="color:#475569;font-size:17px;">빨간 가벽이 초당 15px씩 최대 22% 축소 + 동시 줌인!</span></div>
            <div><strong style="color:#2563EB;">🎬 9:16 쇼츠 녹화 & 효과음</strong><br/><span style="color:#475569;font-size:17px;">Web Audio SFX + 원클릭 WebM 영상 저장 지원</span></div>
          </div>
        </div>
        <!-- Video PiP frame placeholder: ffmpeg overlays battle-pip.mp4 at (770, 56) -->
        <div style="width:454px;height:524px;margin:0 auto;border-radius:24px;border:3px solid #CBD5E1;background:#FFFFFF;box-shadow:0 20px 44px rgba(15,23,42,0.12);position:relative;">
          <div style="position:absolute;top:-16px;left:22px;background:#0F172A;color:#FFFFFF;font-size:13px;font-weight:800;padding:4px 14px;border-radius:999px;">LIVE BATTLE DEMO (2x)</div>
        </div>
      </div>
      <div class="subtitle">우측은 실제 배포 사이트 배틀 화면입니다. 15초 뒤 빨간 가벽이 좁혀지며 줌인됩니다!</div>
    </body></html>`,
  },
  {
    name: "slide4.png",
    html: `<!doctype html><html><head><meta charset="utf-8"><style>${COMMON_CSS}</style></head><body>
      <div class="topbar"></div>
      <div class="source">Source: GenRank.com</div>
      <div style="display:grid;grid-template-columns:1.05fr 0.95fr;gap:40px;align-items:center;height:100%;padding:54px 60px 104px;">
        <div style="display:flex;flex-direction:column;gap:22px;">
          <div class="badge" style="align-self:flex-start;background:#F0FDF4;border-color:#BBF7D0;color:#15803D;">03 · 어떤 결과를 보여주나요?</div>
          <h2 style="font-size:46px;font-weight:900;line-height:1.18;letter-spacing:-0.02em;">최후 생존 AI의 정답 +<br/><span style="color:#16A34A;">나머지 5개 AI 한눈에 비교</span></h2>
          <div class="card" style="padding:20px 24px;display:flex;flex-direction:column;gap:14px;font-size:19px;">
            <div><strong>🏆 승리 AI 1픽 & 원문 응답</strong><br/><span style="color:#475569;font-size:17px;">실제 GenRank API가 반환한 1순위 엔티티와 답변 발췌 공개</span></div>
            <div><strong>🔗 인용 출처 도메인 링크</strong><br/><span style="color:#475569;font-size:17px;">AI가 답변 근거로 인용한 실제 웹 페이지 바로 이동</span></div>
            <div><strong>📊 다른 5개 AI 비교 아코디언</strong><br/><span style="color:#475569;font-size:17px;">6개 AI가 같은 질문에 어떻게 다르게 답했는지 즉시 확인</span></div>
          </div>
        </div>
        <div class="card" style="padding:14px;overflow:hidden;background:#FFFFFF;">
          <img src="data:image/png;base64,${resultData}" style="width:100%;border-radius:14px;border:1px solid #E2E8F0;" />
        </div>
      </div>
      <div class="subtitle">게임이 끝나면 승리 AI의 실제 추천 결과·출처와 다른 5개 AI의 답변을 바로 비교합니다.</div>
    </body></html>`,
  },
  {
    name: "slide5.png",
    html: `<!doctype html><html><head><meta charset="utf-8"><style>${COMMON_CSS}</style></head><body>
      <div class="topbar"></div>
      <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;padding-bottom:76px;gap:24px;text-align:center;">
        <div class="badge">지금 바로 플레이해 보세요</div>
        <h1 style="font-size:66px;font-weight:900;letter-spacing:-0.03em;">GenRank Battle</h1>
        <p style="font-size:26px;font-weight:700;color:#475569;">6 AI Search Results Swarm Battle</p>
        <div class="card" style="padding:26px 40px;display:flex;flex-direction:column;gap:14px;font-size:22px;font-weight:800;margin-top:8px;">
          <div>🌐 서비스: <span style="color:#2563EB;">genrank-battle.jhgu2014.workers.dev</span></div>
          <div>🔗 GitHub: <span style="color:#0F172A;">github.com/BackSong001/GenRank-Battle</span></div>
        </div>
        <p style="font-size:17px;font-weight:700;color:#64748B;margin-top:8px;">Source: GenRank.com · Made with Antigravity (Gemini) &amp; GenRank API v2</p>
      </div>
      <div class="subtitle">질문을 검색하고, 6개 AI의 검색 결과 물량전을 직접 확인해 보세요!</div>
    </body></html>`,
  },
];

async function main() {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  for (const s of slides) {
    await page.setContent(s.html, { waitUntil: "load" });
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(BUILD_DIR, s.name) });
    console.log("RENDERED:", s.name);
  }
  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
