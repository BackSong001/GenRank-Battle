# GenRank Battle (젠랭크 배틀)

**누가 언제:** 모임·회식·구매 직전, 단톡방에서 메뉴나 브랜드 결정을 못 내릴 때. 6개 AI(GPT-6, Naver AI, Claude, Gemini, Google AI, Naver Tab)의 검색 결과를 물리 배틀로 10초 만에 결판 내고, **9:16 세로 쇼츠 영상(`WebM`)**이나 **단톡방 공유 링크(`/q/[slug]`)·네이버 지도/검색**으로 바로 이어지는 순간에 씁니다.

- **배포 주소:** https://genrank-battle.pages.dev
- **저장소:** https://github.com/BackSong001/GenRank-Battle
- **출처:** Source: GenRank.com

![모바일 390x844 실측 화면 4종 (홈, 스웜 배틀, 결과 카드, 질문 요약)](./docs/screens.png)

---

## 기존 AI 비교·순위표 서비스와 다른 점

- **물리 배틀 + 9:16 쇼츠 녹화 + 즉시 실행 도구:** 표·차트·챗봇 대신 6개 AI의 실제 검색 결과를 HTML5 Canvas 2D 물리 엔진(스웜 배틀·탱크 개인전)에 넣고, `canvas.captureStream` 기반 **9:16 세로 영상(`WebM`)** 녹화와 Web Audio 효과음을 브라우저 안에서 바로 실행합니다.
- **첫 화면 즉시 실행 & 매주 재방문 계기:** 홈(`/`)이 서버 렌더링(SSR)으로 기본 질문·측정 주(`week_start`)·참전 데이터·선두 후보 바로 실행 버튼을 첫 HTML에 바로 띄웁니다. 완료한 배틀은 `localStorage`에 저장되며, **`다음 주 재대결 캘린더(.ics)`**(`src/lib/calendar.ts`)로 다음 측정 주 알림을 기기 캘린더에 등록하고 새 측정 주가 나오면 `"새 측정 주!"` 배지로 재대결할 수 있습니다.
- **결과 다음 한 걸음:** 배틀 종료 시(및 첫 화면·`/q/[slug]`에서) 승자 답안을 **네이버 검색**, **네이버 지도**에서 바로 열고, 모바일 `navigator.share` / 클립보드 **단톡방 공유**, **다음 주 재대결 `.ics` 등록**, **9:16 쇼츠 녹화**로 끊김 없이 이어집니다.

---

## 데이터에서 찾아낸 실측 사실 (`2026-12-20`, 한국 대표 질문 6개 · 답변 36편)

`src/data/korean-benchmark.json`은 GenRank.com API v2에서 한국 대표 질문 6개의 실제 응답 36편을 받아 집계한 실측 데이터이며, 홈 첫 HTML(`[data-testid="cross-question-benchmark"]`)에 각 질문의 **GenRank.com 원본 링크**와 함께 표시됩니다.

- **만장일치 `0 / 6`개:** 6개 AI의 1위 추천이 전원 같았던 질문은 단 한 개도 없었습니다. 특히 **`가성비 좋은 스마트폰 추천해 줘`**는 6개 AI가 **6개 모두 다른 1위**를 냈습니다.
- **단독 지목 후보 `76 / 129`개 (`59%`):** 36편 답변에 나온 전체 추천 후보 129개 중 절반 이상이 단 1개 AI 답변에만 등장했습니다.
- **출처 링크 0건 답변 `4 / 36`편:** 발라드 가수(2편), 편의점 도시락(1편), 현대 인물(1편)에서 근거 링크가 빠졌습니다.
- **최다 출처 `blog.naver.com` (`26건`):** 2위 `youtube.com`(`9건`), 3위 **`genrank.com`(`8건`)**으로 AI가 순위 출처로 GenRank를 직접 인용한 사례가 확인됐습니다.

### 개별 질문 참전 데이터 (`analyzeBattleInsights` & `DataInsightsCard`)

`src/lib/battle-builder.ts`의 `analyzeBattleInsights()`와 `src/components/DataInsightsCard.tsx`가 현재 선택한 질문의 실시간 API 응답을 집계해 **단독 히든픽 후보**, **총 인용 건수와 출처 0건 AI 수**, **최다 인용 도메인**, **통합 1위 vs 배틀 승자 일치/이변 여부**를 표시합니다.

---

## 게임 모드 및 규칙

### 1. 스웜 배틀 (`src/lib/sim/engine.ts`)
- HTML5 Canvas 2D Spatial Hash Grid 엔진에서 6개 AI 브랜드 아이콘 유닛이 충돌하고 상대를 전향시킵니다.
- **시계방향 회전 (`rotateFactions`):** 0번 슬롯을 고정한 채 `1~5`번 슬롯만 회전해 매 클릭마다 실제 상성 대진을 바꿉니다.
- **커스텀 유닛 수:** 기본 전원 40개 통일이며 최소 10개, 총합 최대 300개 범위에서 조정해 `localStorage`에 저장합니다.
- **하이라이트 연출:** `ONLY 1 LEFT!` 줌인+슬로우모션, `NO [AI] LEFT` 배너, `FINAL FINISH!`, **15초 `SUDDEN DEATH!`**(빨간 가벽이 초당 `15px`씩 최대 `22%` 축소 + 동시 줌인), 맞은편 무승부 물리 타이브레이커.

### 2. 탱크 개인전 (`src/lib/sim/tank-engine.ts`)
- 6개 AI 탱크가 장애물 3개와 도탄(리코셰) 총알, 체력바, 피격 흔들림(trauma shake), 실시간 hit-stop으로 겨루는 최후의 생존전입니다.
- 종료 즉시 탱크와 총알을 정지하며, 동시 KO 시 `winnerTeams`로 공동 승리를 표시합니다.

---

## 사용한 GenRank.com API v2, 검색 노출 및 연결

모든 API 호출은 서버 전용 프록시(`src/app/api/**`, Cloudflare Pages Edge Runtime `export const runtime = "edge";`)에서 `GENRANKAPI_KEY`를 읽어 수행합니다.

| 내부 경로 | 호출하는 GenRank.com API v2 | 화면에서의 쓰임 |
| --- | --- | --- |
| `/` (SSR), `/q/[slug]` (SSR) | `GET /questions/{slug}/results?language={lang}&region_id={region}`<br>`GET /models?language={lang}`<br>`GET /regions?language={lang}` | 첫 HTML 본문, `측정 주: YYYY-MM-DD`, 참전 데이터, 6개 AI 답변, 통합 Top 10, GenRank 원본 질문 링크 |
| `GET /api/featured?lang=` | 로컬 시드(`src/data/featured-questions.json`) | 언어별(`ko`/`en`/`ja`) 추천 질문 칩 |
| `GET /api/regions?lang=` | `GET /regions?language={lang}` | 지역 필터 드롭다운 (최대 60개) |
| `GET /api/search?q=&lang=&region=` | `GET /categories?language={lang}&q={q}&limit=5`<br>`GET /categories/{key}/questions?language={lang}&region_id={region}&limit=6` | 키워드 검색 결과 질문 칩 (최대 12개) |
| `GET /api/battle/[slug]?lang=&region=` | `GET /questions/{slug}/results`, `GET /models` | 배틀 데이터 전환 및 캐시 조회 |

- **캐싱 & 주간 갱신 (`src/lib/genrank.ts`):** `ETag`/`If-None-Match` + 1시간 TTL 캐시로 재사용하며 만료 시 새 측정 주 응답을 다시 읽습니다.
- **GenRank.com 원본 링크 & 측정 주:** 헤더, 참전 데이터 카드, 질문별 디렉터리, 결과 카드, 푸터 및 `/q/[slug]` 모두에 `측정 주: YYYY-MM-DD`와 해당 질문 직접 링크(`https://www.genrank.com/{ko-kr|en-us|ja-jp}/q/{slug}`)를 첫 HTML에 포함합니다.
- **검색 노출:** `/robots.txt`, `/sitemap.xml`, 동적 `1200×630` PNG `/opengraph-image` 및 `/q/[slug]/opengraph-image`, 질문별 `generateMetadata`(`title`, `description`, `openGraph`)를 제공합니다.

---

## 디자인·모바일 실측 및 예외 처리

- **디자인 & 모바일 시각 증빙:** 라이트 종이 톤(`#F8FAFC`), 먹색 글자(`#0F172A`, 명암비 17.8:1), 브랜드 벡터 아이콘, 최소 `44px` 터치 영역. `360×800`, `390×844`, `430×932` 실측 가로 넘침 `0px` 표는 [docs/phone-check.md](./docs/phone-check.md), 4화면 모바일 캡처는 [docs/screens.png](./docs/screens.png)에 있습니다.
- **화면 오류 안내 코드 위치 (`src/app/page.tsx`, `src/components/BattleApp.tsx`, `src/lib/genrank.ts`):**
  - `src/app/page.tsx`: SSR 단계 API 오류(`data-testid="ssr-error-fallback"`) 및 빈 결과(`data-testid="ssr-empty-fallback"`) 화면 안내
  - `formatApiError(status, fallback)`: `429` 한도 초과, `503`/`504` 응답 지연·연결 오류 문구 분기
  - `AbortSignal.timeout(10_000)`(서버) / `AbortSignal.timeout(12_000)`(클라이언트) + `data-testid="api-error-banner"` 오류 배너 및 `다시 시도` 버튼
  - `data-testid="empty-search-notice"`: 빈 검색 결과 안내 후 추천 질문 칩 유지
  - `429`/`5xx` 시 기존 캐시 `stale` 복구, API 키 미설정/오프라인 시 기본 질문 스냅샷 폴백(`오프라인 스냅샷 모드` 표시)

---

## 실행 및 검증

```bash
npm install
cp .env.example .env
# .env에 GENRANKAPI_KEY=grk_... 입력

npm run dev               # 로컬 개발 서버 (http://localhost:3000)
npm test                  # Vitest 단위 테스트 (10개 통과)
npm run test:e2e          # Playwright E2E 테스트 (8개 통과)
node e2e/phone-audit.mjs  # 모바일 3종 폭 + 첫 HTML SSR 실측
node e2e/capture-screens.mjs # docs/screens.png 4화면 모바일 시트 생성
npm run lint              # ESLint 검사
npm run build             # 프로덕션 빌드 및 타입 체크
```

---

## 쓴 도구 및 출처

- **Antigravity (Google DeepMind) — Gemini:** 기획 검토, 코드 구현·리팩터링, 단위/E2E/모바일 실측·캡처 스크립트 작성, 시연 영상 녹화·합성 스크립트 작성
- **GenRank.com API v2:** 6개 AI 모델(`GPT-6 Luna`, `Naver AI Briefing`, `Claude Haiku 5.5`, `Gemini 3.5 Flash-Lite`, `Google AI Overviews`, `Naver AI Tab`)의 실제 검색 결과, 모델 가중치, 추천 엔티티 순위 및 인용 출처 데이터
- **라이브러리:** Next.js 15, React 19, TypeScript, Tailwind CSS 4, lucide-react, HTML5 Canvas 2D, Web Audio API, Vitest, Playwright

**Source: GenRank.com**
