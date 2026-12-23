import { chromium } from "@playwright/test";
import fs from "fs";
import path from "path";

const BUILD_DIR = path.resolve("demo-videos/v2/build");
fs.mkdirSync(BUILD_DIR, { recursive: true });

const COMMON_CSS = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1280px; height: 720px;
    font-family: "Noto Sans CJK KR", "NanumBarunGothic", system-ui, sans-serif;
    background: #F8FAFC; color: #0F172A;
    overflow: hidden; position: relative;
  }
  .topbar {
    position: absolute; top: 0; left: 0; right: 0; height: 6px;
    background: linear-gradient(90deg, #10A37F, #03C75A, #D97757, #2563EB, #EA4335, #7C3AED);
  }
  .source {
    position: absolute; top: 22px; right: 36px;
    font-size: 14px; font-weight: 700; color: #64748B;
  }
  .badge {
    display: inline-flex; align-items: center; gap: 8px;
    padding: 8px 16px; border-radius: 999px;
    background: #EFF6FF; border: 1px solid #BFDBFE;
    color: #1D4ED8; font-size: 15px; font-weight: 800;
  }
  .subtitle {
    position: absolute; bottom: 22px; left: 56px; right: 56px;
    background: rgba(15, 23, 42, 0.93); color: #FFFFFF;
    padding: 15px 26px; border-radius: 16px;
    font-size: 22px; font-weight: 700; text-align: center;
    box-shadow: 0 12px 28px rgba(15, 23, 42, 0.16);
  }
  .card {
    background: #FFFFFF; border: 1px solid #E2E8F0;
    border-radius: 22px; box-shadow: 0 14px 36px rgba(15, 23, 42, 0.08);
  }
  .pip-frame {
    border-radius: 20px; border: 3px solid #CBD5E1;
    background: #FFFFFF; box-shadow: 0 18px 42px rgba(15, 23, 42, 0.12);
    position: relative;
  }
  .pip-tag {
    position: absolute; top: -15px; left: 20px;
    background: #0F172A; color: #FFFFFF;
    font-size: 12px; font-weight: 800;
    padding: 4px 12px; border-radius: 999px;
  }
  .ai-pill {
    display: inline-flex; align-items: center; gap: 9px;
    padding: 10px 18px; border-radius: 14px;
    background: #FFFFFF; border: 1.5px solid #E2E8F0;
    font-size: 16px; font-weight: 800; color: #0F172A;
  }
  .ai-dot { width: 14px; height: 14px; border-radius: 999px; }
`;

const slides = [
  {
    name: "s1_intro.png",
    html: `<!doctype html><html><head><meta charset="utf-8"><style>${COMMON_CSS}</style></head><body>
      <div class="topbar"></div>
      <div class="source">Source: GenRank.com</div>
      <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;padding-bottom:74px;gap:22px;">
        <div class="badge">GenRank.com 개발·영상 공모전 2027</div>
        <h1 style="font-size:80px;font-weight:900;letter-spacing:-0.03em;">GenRank Battle</h1>
        <p style="font-size:28px;font-weight:700;color:#475569;">6개 AI 검색 결과, <span style="color:#2563EB;">스웜 배틀</span> &amp; <span style="color:#DC2626;">탱크 개인전</span>으로 끝장 승부!</p>
        <div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center;margin-top:8px;">
          <div class="ai-pill"><span class="ai-dot" style="background:#10A37F"></span>GPT-6 Luna</div>
          <div class="ai-pill"><span class="ai-dot" style="background:#03C75A"></span>Naver AI Briefing</div>
          <div class="ai-pill"><span class="ai-dot" style="background:#D97757"></span>Claude Haiku 5.5</div>
          <div class="ai-pill"><span class="ai-dot" style="background:#2563EB"></span>Gemini 3.5</div>
          <div class="ai-pill"><span class="ai-dot" style="background:#EA4335"></span>Google AI Overviews</div>
          <div class="ai-pill"><span class="ai-dot" style="background:#7C3AED"></span>Naver AI Tab</div>
        </div>
      </div>
      <div class="subtitle">6개 AI에게 물어보면 답이 다 다릅니다. 두 가지 배틀 모드로 직접 승부를 가려보세요!</div>
    </body></html>`,
  },
  {
    name: "s2_swarm_bg.png",
    html: `<!doctype html><html><head><meta charset="utf-8"><style>${COMMON_CSS}</style></head><body>
      <div class="topbar"></div>
      <div class="source">Source: GenRank.com</div>
      <div style="display:grid;grid-template-columns:460px 1fr;gap:36px;align-items:center;height:100%;padding:48px 52px 98px;">
        <div style="display:flex;flex-direction:column;gap:18px;">
          <div class="badge" style="align-self:flex-start;">01 · 스웜 배틀</div>
          <h2 style="font-size:44px;font-weight:900;line-height:1.18;">6개 AI 브랜드<br/><span style="color:#2563EB;">물량전 서바이벌</span></h2>
          <div class="card" style="padding:20px 22px;display:flex;flex-direction:column;gap:14px;font-size:17px;">
            <div><strong>🔄 시계방향 회전</strong><br/><span style="color:#475569;font-size:15px;">상단 0번 고정 + 나머지 5개 회전으로 실제 상성 변경</span></div>
            <div><strong>⚙️ 커스텀 유닛 설정</strong><br/><span style="color:#475569;font-size:15px;">기본 전원 40개 통일 · 최소 10개 / 총합 최대 300개 저장</span></div>
            <div><strong>🔥 15초 SUDDEN DEATH</strong><br/><span style="color:#475569;font-size:15px;">빨간 가벽 축소 + 동시 줌인 + 하이라이트 슬로우모션</span></div>
            <div><strong>🏆 FINAL CHAMPION 배너</strong><br/><span style="color:#475569;font-size:15px;">승자 브랜드 아이콘과 1픽 답안 강조 표시</span></div>
          </div>
        </div>
        <!-- Video slot: x=562, y=54, w=666, h=550 -->
        <div class="pip-frame" style="width:674px;height:558px;margin-left:auto;">
          <div class="pip-tag">LIVE PLAY · SWARM BATTLE</div>
        </div>
      </div>
      <div class="subtitle">상성을 시계방향으로 돌려보고 배틀 시작! 15초 뒤 빨간 가벽이 좁혀지며 승자가 결정됩니다.</div>
    </body></html>`,
  },
  {
    name: "s3_tank_bg.png",
    html: `<!doctype html><html><head><meta charset="utf-8"><style>${COMMON_CSS}</style></head><body>
      <div class="topbar"></div>
      <div class="source">Source: GenRank.com</div>
      <div style="display:grid;grid-template-columns:460px 1fr;gap:36px;align-items:center;height:100%;padding:48px 52px 98px;">
        <div style="display:flex;flex-direction:column;gap:18px;">
          <div class="badge" style="align-self:flex-start;background:#FEF2F2;border-color:#FECACA;color:#B91C1C;">02 · 탱크 개인전</div>
          <h2 style="font-size:44px;font-weight:900;line-height:1.18;">벽에 튕기는 총알<br/><span style="color:#DC2626;">6대 Free-for-All</span></h2>
          <div class="card" style="padding:20px 22px;display:flex;flex-direction:column;gap:14px;font-size:17px;">
            <div><strong>🎯 벽·장애물·총알 반사</strong><br/><span style="color:#475569;font-size:15px;">최대 3회 튕기는 도탄 총알로 예측 불가능한 명중!</span></div>
            <div><strong>❤️ 실시간 체력바 (HP 100)</strong><br/><span style="color:#475569;font-size:15px;">6개 AI 탱크 상단 HP 바와 상단 요약 바 동기화</span></div>
            <div><strong>🎲 랜덤 시작 위치</strong><br/><span style="color:#475569;font-size:15px;">매 판 시작 위치가 무작위로 바뀌어 새로운 전개</span></div>
            <div><strong>⏸️ 종료 즉시 정지 &amp; 공동 승리</strong><br/><span style="color:#475569;font-size:15px;">승리 즉시 총알 정지 · 동시 사망 시 공동 승자 표시</span></div>
          </div>
        </div>
        <!-- Video slot: x=562, y=54, w=666, h=550 -->
        <div class="pip-frame" style="width:674px;height:558px;margin-left:auto;">
          <div class="pip-tag">LIVE PLAY · TANK FFA</div>
        </div>
      </div>
      <div class="subtitle">두 번째 탭 탱크 개인전! 벽과 장애물에 튕기는 총알로 최후의 1대가 남을 때까지 싸웁니다.</div>
    </body></html>`,
  },
  {
    name: "s4_result_bg.png",
    html: `<!doctype html><html><head><meta charset="utf-8"><style>${COMMON_CSS}</style></head><body>
      <div class="topbar"></div>
      <div class="source">Source: GenRank.com</div>
      <div style="display:grid;grid-template-columns:460px 1fr;gap:36px;align-items:center;height:100%;padding:48px 52px 98px;">
        <div style="display:flex;flex-direction:column;gap:18px;">
          <div class="badge" style="align-self:flex-start;background:#F0FDF4;border-color:#BBF7D0;color:#15803D;">03 · 결과 &amp; 통합 순위</div>
          <h2 style="font-size:44px;font-weight:900;line-height:1.18;">승자 근거 &amp;<br/><span style="color:#16A34A;">통합 1~10위 산출</span></h2>
          <div class="card" style="padding:20px 22px;display:flex;flex-direction:column;gap:14px;font-size:17px;">
            <div><strong>📖 승자 AI 답안 더보기</strong><br/><span style="color:#475569;font-size:15px;">전체 원문 답변, 추천 리스트, 인용 도메인 링크 공개</span></div>
            <div><strong>💬 다른 5개 AI 답변 탭</strong><br/><span style="color:#475569;font-size:15px;">같은 질문에 각 AI가 어떻게 다르게 답했는지 비교</span></div>
            <div><strong>📊 전체 AI 통합 순위 (1~10위)</strong><br/><span style="color:#475569;font-size:15px;">각 순위를 누르면 (11 - 순위) × 가중치 산출 근거 확인!</span></div>
          </div>
        </div>
        <!-- Video slot: x=562, y=54, w=666, h=550 -->
        <div class="pip-frame" style="width:674px;height:558px;margin-left:auto;">
          <div class="pip-tag">LIVE PLAY · RESULTS &amp; TOP 10</div>
        </div>
      </div>
      <div class="subtitle">게임 종료 후 더보기·다른 5개 AI 답변·전체 통합 1~10위 산출 근거까지 한눈에 확인합니다!</div>
    </body></html>`,
  },
  {
    name: "s5_outro.png",
    html: `<!doctype html><html><head><meta charset="utf-8"><style>${COMMON_CSS}</style></head><body>
      <div class="topbar"></div>
      <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;padding-bottom:74px;gap:22px;text-align:center;">
        <div class="badge">지금 바로 플레이해 보세요</div>
        <h1 style="font-size:66px;font-weight:900;letter-spacing:-0.03em;">GenRank Battle</h1>
        <p style="font-size:24px;font-weight:700;color:#475569;">6 AI Swarm Battle · Tank FFA · Unified Top 10 Ranking</p>
        <div class="card" style="padding:26px 42px;display:flex;flex-direction:column;gap:14px;font-size:22px;font-weight:800;">
          <div>🌐 서비스: <span style="color:#2563EB;">genrank-battle.pages.dev</span></div>
          <div>🔗 GitHub: <span style="color:#0F172A;">github.com/BackSong001/GenRank-Battle</span></div>
        </div>
        <p style="font-size:16px;font-weight:700;color:#64748B;">Source: GenRank.com · Made with Antigravity (Gemini) &amp; GenRank API v2</p>
      </div>
      <div class="subtitle">genrank-battle.pages.dev에서 스웜 배틀과 탱크 개인전을 직접 즐겨보세요!</div>
    </body></html>`,
  },
];

async function main() {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  for (const s of slides) {
    await page.setContent(s.html, { waitUntil: "load" });
    await page.waitForTimeout(120);
    await page.screenshot({ path: path.join(BUILD_DIR, s.name) });
    console.log("RENDERED:", s.name);
  }
  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
