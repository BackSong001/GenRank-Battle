# GenRank Battle (젠랭크 배틀)

**누가 언제:** 점심 메뉴·프랜차이즈·제품을 고를 때 ChatGPT, Claude, Naver, Gemini, Google의 답이 다 달라서 고민하는 사람. 딱딱한 순위표 대신 6개 AI를 물리 배틀로 붙여 보고, 마지막에 살아남은 AI의 실제 검색 결과를 채택하는 순간에 씁니다.

- **배포 주소:** https://genrank-battle.pages.dev
- **저장소:** https://github.com/BackSong001/GenRank-Battle
- **출처:** Source: GenRank.com

---

## 기존 AI 비교 서비스와 다른 점

- **내는 것:** AI별 언급률이나 순위표가 아니라, 6개 AI가 실제로 내놓은 서로 다른 답안을 물리 시뮬레이션(스웜 배틀·탱크 개인전)으로 겨룬 **최후 승자와 원문·인용 링크**입니다.
- **실행 전 예측 불가:** 기본 **답안 숨김 ON**과 **랜덤 시작 위치**로, 배틀을 돌리기 전에는 누가 이길지·어느 답이 선택될지 알 수 없습니다.
- **상성 변경과 커스텀 물량:** 상성표에서 **시계방향 회전**을 누르면 상단 0번 AI를 고정하고 나머지 5개 AI가 한 칸씩 회전해 실제 상성 관계가 바뀝니다. 각 AI 유닛 수도 **기본 40개 통일(최소 10개, 총합 최대 300개)**로 조정해 브라우저(`localStorage`)에 저장할 수 있습니다.
- **결과 다음 한 걸음:** 승자 카드에서 `더보기`로 원문·엔티티·인용 출처 링크를 펼치고, **다른 5개 AI 답변** 탭과 **전체 AI 통합 순위 (1~10위)** 탭에서 순위별 산출 근거를 확인한 뒤 결과를 복사 공유하거나 **9:16 WebM 쇼츠 영상**으로 녹화할 수 있습니다.
- **측정 주·원본 질문 연결·개별 URL (`/q/[slug]`):** 결과 카드와 푸터에 `측정 주: week_start`, 해당 질문의 **GenRank.com 원본 질문** 직접 링크(`/ko-kr/q/{slug}`, `/en-us/q/{slug}`, `/ja-jp/q/{slug}`), 그리고 질문별 SSR 요약 페이지(`/q/[slug]`) 링크를 제공합니다. `/q/[slug]`는 Cloudflare Pages Edge Runtime에서 동적 `title`/`description`/`openGraph` 메타와 함께 6개 AI 답변·통합 Top 10 순위를 첫 HTML로 내려줍니다.

---

## 게임 모드 및 규칙

### 1. 스웜 배틀 (`src/lib/sim/engine.ts`)
- 6개 AI 브랜드 아이콘(GPT-6, Naver AI, Claude, Gemini, Google AI, Naver Tab)을 단 유닛들이 HTML5 Canvas 2D Spatial Hash Grid 아레나에서 충돌하고 상대를 전향시킵니다.
- **대칭 육각 순환 상성 (`resolveMatchup`):** 각 AI는 시계방향 `+1, +2` 팀을 이기고(`WIN`), `+4, +5` 팀에 지며(`LOSE`), 정반대(`+3`) 팀과는 탄성 반사(`DRAW`)합니다.
- **시계방향 회전 (`rotateFactions`):** 전체를 같이 돌리면 상대 거리가 그대로라 상성이 바뀌지 않으므로, 0번 슬롯을 고정한 채 `1~5`번 슬롯만 회전해 매번 다른 상성 대진을 만듭니다.
- **하이라이트 연출:**
  - 특정 AI가 **1유닛**만 남으면 `ONLY 1 LEFT!` 자동 카메라 줌인 + 슬로우모션
  - 전멸 시 `NO [AI] LEFT` 배너와 셰이크
  - 최후 2팀 중 한쪽이 **3유닛 이하**가 되면 `FINAL FINISH!` 슬로우모션
  - **15초 경과 시 `SUDDEN DEATH!`:** 반투명 빨간 위험 구역과 빨간 가벽이 초당 `15px`씩 최대 `22%`까지 좁혀지며, 카메라가 가벽 안쪽을 따라 동시에 줌인됩니다.
  - 최후의 2팀이 정반대 무승부 관계일 때는 충돌 시 더 빠른 유닛이 상대를 전향시키는 물리 타이브레이커로 단일 승자를 결정합니다.

### 2. 탱크 개인전 (`src/lib/sim/tank-engine.ts`)
- 6개 AI 탱크가 장애물 3개와 도탄(리코셰) 총알로 겨루는 최후의 생존전입니다.
- 시작 위치는 매판 랜덤으로 배치되며, 벽과 장애물에 튕기는 총알·체력바·피격 흔들림(trauma shake)·실시간 hit-stop이 적용됩니다.
- 게임 종료 시 탱크와 남은 총알을 즉시 정지해 사후 사망 버그를 막았고, 동시에 KO될 경우 `winnerTeams: number[]`로 **공동 승리**를 표시합니다.

### 3. 결과 카드 및 통합 순위 (`src/components/ResultCard.tsx`)
- 승자(단독 또는 공동)의 1순위 추천 답안, 원문 답변(`더보기`/`접기`), 엔티티 목록, 인용 출처 링크를 표시합니다.
- **다른 5개 AI 답변** 탭: 패배한 5개 AI의 1픽, 초기 유닛 수, 원문, 인용 출처를 비교합니다.
- **전체 AI 통합 순위 (1~10위)** 탭: `buildAggregateRankings()`가 6개 AI의 추천 엔티티를 아래 공식으로 합산하고, 각 순위를 누르면 AI별 산출 근거를 펼칩니다.
  ```text
  순위 점수 = max(1, 11 - rank)
  기여 점수 = 순위 점수 × GenRank 모델 가중치
  총점 = 각 AI 기여 점수의 합
  ```

---

## 사용한 GenRank.com API v2 및 데이터 처리

모든 API 호출은 서버 전용 프록시(`src/app/api/**`, Cloudflare Pages Edge Runtime: `export const runtime = "edge";`)에서 `GENRANKAPI_KEY`를 읽어 수행합니다. 브라우저에는 키가 전달되지 않습니다.

| 내부 프록시 | 호출하는 GenRank.com API v2 | 화면에서의 쓰임 |
| --- | --- | --- |
| `GET /api/featured?lang=` | 로컬 시드(`src/data/featured-questions.json`) | 언어별(`ko`/`en`/`ja`) 기본 추천 질문 칩 |
| `GET /api/regions?lang=` | `GET /regions?language={lang}` | 국내/지역 필터 드롭다운 (최대 60개 지역) |
| `GET /api/search?q=&lang=&region=` | `GET /categories?language={lang}&q={q}&limit=5`<br>`GET /categories/{key}/questions?language={lang}&region_id={region}&limit=6` | 키워드 검색 결과 질문 칩 (최대 12개) |
| `GET /api/battle/[slug]?lang=&region=` | `GET /questions/{slug}/results?language={lang}&region_id={region}`<br>`GET /models?language={lang}` | 6개 AI 원문 답변, 추천 엔티티, 인용 출처, 모델 가중치, `week_start` |

- **캐싱 전략 (`src/lib/genrank.ts`):** 응답별 `ETag`/`If-None-Match`와 1시간 인메모리 TTL 캐시를 사용합니다.
- **실시간 연동 확인:** 기본 추천 질문 외 키워드 검색·지역 필터 전환 시 서버 프록시가 GenRank.com API v2에서 실제 응답을 받아 배틀 데이터를 구성합니다.

---

## 예외 처리 및 안정성

- **API 키 보안:** `.env`의 `GENRANKAPI_KEY`는 서버 코드(`src/lib/genrank.ts`)에서만 읽고 `NEXT_PUBLIC_` 접두사를 쓰지 않습니다.
- **느린 응답(타임아웃):** `AbortSignal.timeout(10_000)`으로 10초 제한을 두고, 네트워크 오류나 지연 시 오류 배너를 표시합니다.
- **한도 초과(`429`) 및 서버 오류(`5xx`):** 기존 캐시가 있으면 `stale` 캐시로 복구하고, 없을 때는 상단 오류 문구를 띄웁니다.
- **빈 검색 결과:** 검색어와 일치하는 질문이 없으면 `"일치하는 질문이 없습니다. 아래 추천 검색어를 선택해 보세요."`를 표시하고 추천 질문 칩을 그대로 유지합니다.
- **오프라인·키 미설정 폴백:** 기본 추천 질문 또는 `MISSING_API_KEY` 상황에서는 `src/data/featured-questions.json`의 스냅샷으로 폴백하고, 하단 푸터에 `"오프라인 스냅샷 모드"` 배지를 표시합니다.
- **검색어 길이 검증:** 2글자 미만 검색 시 `"검색어는 2글자 이상 입력해주세요."`를 안내합니다.

---

## 디자인과 만듦새

- `src/data/colors.json`에 라이트 테마 색상 토큰과 6개 AI 브랜드 색상을 모아 관리합니다.
- 캔버스 유닛과 상성표·결과 카드에 모두 동일한 AI 브랜드 벡터 아이콘(`src/components/BrandIcon.tsx`, `src/lib/sim/brand-canvas.ts`)을 적용했습니다.
- `overflow-x-hidden`과 반응형 그리드(`sm:grid-cols-2`, `grid-cols-2`)로 모바일 `390×844`부터 데스크톱까지 가로 넘침 없이 배치하며, Playwright E2E 테스트로 모바일 화면을 검증합니다.
- Web Audio API로 별도 음원 파일 없이 효과음을 합성(`SFX`/`OFF` 토글)하고, `canvas.captureStream` 기반 `9:16` WebM 녹화를 지원합니다.

---

## 실행 및 검증

### 설치 및 환경 변수
```bash
npm install
cp .env.example .env
# .env에 발급받은 키 입력
GENRANKAPI_KEY=grk_your_api_key_here
```

### 명령어
```bash
npm run dev       # 로컬 개발 서버 (http://localhost:3000)
npm test          # Vitest 단위 테스트 (8개: battle-builder 4, tank-engine 2, engine 2)
npm run test:e2e  # Playwright E2E 테스트 (8개: API 보안, 스웜/탱크, 검색, 언어, 모바일 390×844)
npm run lint      # ESLint 검사
npm run build     # 프로덕션 빌드 및 타입 체크
```

---

## 문서 안내

- [AGENTS.md](./AGENTS.md) — 저장소 구조 및 개발 규칙
- [docs/PRD.md](./docs/PRD.md) — 제품 기획 및 문제 정의
- [docs/REQUIREMENTS.md](./docs/REQUIREMENTS.md) — 기능/비기능 요구사항
- [docs/SPEC.md](./docs/SPEC.md) — 게임 규칙·상성·하이라이트 명세
- [docs/TRD.md](./docs/TRD.md) — 아키텍처·API 프록시·캐싱·물리 엔진 설계
- [docs/TEST_CASE.md](./docs/TEST_CASE.md) — 단위/API/웹사이트 E2E 테스트 케이스
- [docs/CONTEST_SUBMISSION.md](./docs/CONTEST_SUBMISSION.md) — 공모전 제출 문구 및 YouTube 설명란

---

## 쓴 도구 및 출처

- **Antigravity (Google DeepMind) — Gemini:** 기획 검토, 코드 작성·리팩터링, 테스트 작성, 디버깅, 시연 영상 녹화·합성 스크립트 작성
- **GenRank.com API v2:** 6개 AI 모델(`GPT-6 Luna`, `Naver AI Briefing`, `Claude Haiku 5.5`, `Gemini 3.5 Flash-Lite`, `Google AI Overviews`, `Naver AI Tab`)의 실제 검색 결과, 모델 가중치, 추천 엔티티 순위 및 인용 출처 데이터
- **주요 라이브러리:** Next.js 15, React 19, TypeScript, Tailwind CSS 4, lucide-react, HTML5 Canvas 2D, Web Audio API, Vitest, Playwright

**Source: GenRank.com**
