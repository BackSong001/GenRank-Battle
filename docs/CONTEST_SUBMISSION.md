# GenRank.com 개발·영상 공모전 2027 제출 자료

## 작품 이름
**GenRank Battle (젠랭크 배틀)**

## 링크
- 배포 주소: https://genrank-battle.pages.dev
- GitHub 저장소: https://github.com/BackSong001/GenRank-Battle

---

## 작품 설명 (공모전 제출 폼 복사본)

[누가 언제]
점심 메뉴·프랜차이즈·제품을 고를 때 ChatGPT, Claude, Naver, Gemini, Google의 답이 서로 달라 고민하는 사람. 딱딱한 순위표 대신 6개 AI를 직접 싸움 붙여 보고, 마지막에 살아남은 AI의 검색 결과를 답으로 고르는 순간에 씁니다.

[다른 점]
언급률 대시보드나 챗봇이 아니라, 6개 AI의 서로 다른 검색 결과를 물리 시뮬레이션(스웜 배틀·탱크 개인전)으로 겨룬 뒤 최후 승자의 원문 답변과 인용 출처를 여는 웹 게임입니다. 기본 '답안 숨김 ON'과 랜덤 시작 위치로, 배틀을 실행하기 전에는 어떤 AI와 어떤 답안이 뽑힐지 알 수 없습니다.

[첫 화면에서 바로 하는 일]
추천 질문 칩을 고르거나 키워드·지역(한·미·일 `ko`/`en`/`ja`)을 검색합니다. 육각 상성표에서 6개 AI의 대칭 순환 상성(`WIN` 2팀 / `LOSE` 2팀 / `DRAW` 1팀)을 확인하고, '시계방향 회전' 버튼으로 상단 0번을 고정한 채 나머지 5개 AI를 돌려 실제 상성을 바꿀 수 있습니다. 각 AI의 초기 유닛 수는 기본 40개 통일이며, 최소 10개·총합 최대 300개 범위에서 직접 바꿔 브라우저(`localStorage`)에 저장합니다.

[두 가지 게임 모드]
1. 스웜 배틀: HTML5 Canvas 2D Spatial Hash Grid 엔진에서 6개 AI 브랜드 아이콘 유닛이 충돌·전향합니다. 1유닛이 남으면 `ONLY 1 LEFT!` 자동 줌인+슬로우모션, 전멸 시 `NO [AI] LEFT`, 최후 2팀 중 3유닛 이하가 되면 `FINAL FINISH!`, 15초 경과 시 `SUDDEN DEATH!`(빨간 가벽이 초당 15px씩 최대 22% 축소 + 동시 줌인)가 작동합니다. 최후 2팀이 정반대 무승부 관계면 더 빠른 유닛이 상대를 전향시키는 물리 타이브레이커로 단일 승자를 결정합니다.
2. 탱크 개인전: 6개 AI 탱크가 장애물 3개와 벽에 튕기는 도탄 총알, 체력바, 피격 흔들림(trauma shake), 실시간 hit-stop으로 싸웁니다. 게임 종료 시 탱크와 총알을 즉시 정지하고, 동시 KO가 발생하면 `winnerTeams` 배열로 공동 승리를 표시합니다.

[결과 다음 한 걸음]
배틀이 끝나면 승자(단독/공동)의 1순위 추천 답안, 원문(`더보기`/`접기`), 엔티티 목록, 인용 출처 링크가 열립니다. 결과 카드와 푸터에 `측정 주(week_start)`, GenRank.com **원본 질문 세부 페이지 링크**(`/ko-kr/q/{slug}` 등), 그리고 질문별 SSR 요약 페이지(`/q/[slug]`) 링크를 함께 표시합니다. 하단 탭에서 '다른 5개 AI 답변'으로 나머지 답안을 비교하거나, '전체 AI 통합 순위 (1~10위)'에서 각 순위를 눌러 산출 근거(`max(1, 11 - rank) × GenRank 모델 가중치` 합산)를 확인할 수 있습니다. 결과 텍스트 복사 공유와 `9:16` WebM 쇼츠 녹화도 지원합니다.

[검색 노출 및 개별 URL]
`/q/[slug]` 동적 라우트(`export const runtime = "edge";`)에서 `generateMetadata`로 질문별 `title`, `description`, `openGraph`를 설정하고, 6개 AI 개별 답변과 통합 Top 10 순위를 첫 HTML로 서버 렌더링합니다. '이 질문으로 배틀 시작하기'를 누르면 `/?q={slug}&lang={lang}`으로 해당 질문 배틀이 바로 열립니다.

[API를 쓴 곳과 안정성]
서버 전용 프록시(`src/app/api/**`, Cloudflare Pages Edge Runtime `export const runtime = "edge";`)에서 `GENRANKAPI_KEY`를 읽어 브라우저 노출 없이 호출합니다.
- `GET /regions?language={lang}` (지역 필터 최대 60개)
- `GET /categories?language={lang}&q={q}&limit=5` 및 `GET /categories/{key}/questions?language={lang}&region_id={region}&limit=6` (질문 검색 최대 12개)
- `GET /questions/{slug}/results?language={lang}&region_id={region}` 및 `GET /models?language={lang}` (6개 AI 답변, 엔티티, 인용 출처, 가중치, `week_start`)
`ETag`/`If-None-Match` + 1시간 TTL 캐시를 적용했고, 10초 타임아웃(`AbortSignal.timeout(10_000)`), `429`/`5xx` 시 `stale` 캐시 복구, 빈 검색 결과 안내(추천 검색어 유지), 2글자 미만 검색 안내, 키 미설정·장애 시 기본 질문 스냅샷 폴백(`오프라인 스냅샷 모드` 표시)을 구현했습니다.

[디자인과 만듦새]
`src/data/colors.json` 라이트 테마 색상 토큰과 6개 AI 브랜드 벡터 아이콘(`BrandIcon.tsx`, `brand-canvas.ts`)을 캔버스·상성표·결과 카드에 통일 적용했습니다. Web Audio API 합성 효과음(`SFX`/`OFF`)과 모바일 `390×844` 반응형 레이아웃(`overflow-x-hidden`)을 지원합니다.

[실행 및 검증]
- `npm install` 후 `.env`에 `GENRANKAPI_KEY` 설정 → `npm run dev` (`http://localhost:3000`)
- Vitest 단위 테스트(`npm test`): 8/8 통과 (`battle-builder` 4, `tank-engine` 2, `engine` 2)
- Playwright E2E(`npm run test:e2e`): 8/8 통과 (API 보안, 스웜/탱크, 검색, 언어 전환, 모바일 390×844)
- `npm run lint`, `npm run build` 통과

[쓴 도구]
- Antigravity (Google DeepMind) — Gemini: 기획 검토, 코드 구현·리팩터링, 단위/E2E 테스트 작성, 디버깅, 시연 영상 녹화·합성 스크립트 작성
- GenRank.com API v2: 6개 AI 모델(`GPT-6 Luna`, `Naver AI Briefing`, `Claude Haiku 5.5`, `Gemini 3.5 Flash-Lite`, `Google AI Overviews`, `Naver AI Tab`)의 실제 검색 결과, 모델 가중치, 엔티티 순위 및 인용 출처 데이터
- 프레임워크·라이브러리: Next.js 15, React 19, TypeScript, Tailwind CSS 4, lucide-react, HTML5 Canvas 2D, Web Audio API, Vitest, Playwright

Source: GenRank.com

---

## YouTube 시연 영상 메타데이터

### 제목 (추천)
```text
내 질문의 답변은 승리한 AI가 답한다! 6개 AI 배틀 게임 | GenRank Battle
```

### 설명란 (복사본)
```text
GPT, Claude, Naver, Gemini, Google — 6개 AI에게 똑같은 질문을 하면 답이 다 다릅니다.
그래서 직접 싸움을 붙여봤습니다. 마지막까지 살아남은 단 하나의 AI가 내 질문에 답합니다!

GenRank.com API v2의 실제 6개 AI 검색 결과를 바탕으로 즐기는 6파전 AI 배틀 웹 게임,
GenRank Battle (젠랭크 배틀) 입니다.

🎮 게임 모드 & 주요 기능
• 스웜 배틀 (Swarm Battle)
  - 6개 AI 브랜드 유닛이 실시간으로 충돌·전향하는 물량전 서바이벌
  - 상성 시계방향 회전(0번 고정) & 커스텀 유닛 수 설정(기본 40개 통일, 최소 10 / 총합 최대 300개)
  - 15초 SUDDEN DEATH: 빨간 가벽 축소 + 동시 줌인 & 하이라이트 슬로우모션
• 탱크 개인전 (Tank FFA)
  - 6개 AI 탱크가 장애물 3개와 도탄(리코셰) 총알로 겨루는 최후의 생존전
  - 동시 KO 시 공동 승리 지원 & 실시간 타격감/피격 연출
• 결과 & 비교 탭
  - 승리한 AI의 1픽 추천 답안과 선정 근거(더보기/접기) 강조 표시
  - "다른 5개 AI 답변" 탭 & "전체 AI 통합 순위 (1~10위)" 산출 근거 확인
• 편의 기능
  - 답안 숨김 기본 ON (결과를 모른 채 관전)
  - 한·미·일(KR/EN/JP) 질문 검색 & 지역 필터
  - 9:16 쇼츠 WebM 녹화 및 Web Audio 효과음 지원

🔗 바로 플레이하기: https://genrank-battle.pages.dev
💻 GitHub: https://github.com/BackSong001/GenRank-Battle

🤖 사용한 AI 도구
• Antigravity (Google DeepMind) — Gemini (기획, 코드 구현, 테스트 및 디버깅)
• GenRank.com API v2 (6개 AI 모델 검색 결과 데이터)

Source: GenRank.com
```

### 태그
```text
GenRank, 젠랭크, GenRank공모전, AI배틀, AI게임, ChatGPT, Claude, Gemini, NaverAI, GoogleAI, 스웜배틀, 탱크게임, 웹게임
```
