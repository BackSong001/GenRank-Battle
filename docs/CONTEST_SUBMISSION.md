# GenRank.com 개발·영상 공모전 2027 제출 자료

## 작품 이름
**GenRank Battle (젠랭크 배틀)**

## 한 줄 소개
GenRank.com의 6개 AI 개별 검색 결과를 가위바위보 스웜 서바이벌 게임으로 즐기는 웹 게임

## 작품 설명 (제출 폼 복사본)
기존의 AI 추천 순위 대시보드는 데이터 분석에는 유용하지만 일반 대중이 직관적으로 즐기고 공유하기에는 다소 딱딱합니다. **GenRank Battle**은 *"6개 AI가 각자 다르게 답한다"*는 GenRank.com의 핵심 정체성을 **"6 AI Battle. Last one left wins."** 스웜 배틀 게임으로 재해석한 홍보용 웹 애플리케이션입니다.

### 핵심 기능
1. **GenRank API v2 실시간 연동 (서버 전용 프록시 + 캐싱)**
   - `/models`, `/categories`, `/categories/{key}/questions`, `/questions/{slug}/results`, `/regions` API를 서버 Route Handler에서 호출하고 `ETag`/`If-None-Match` + 1시간 TTL 인메모리 캐시와 스냅샷 폴백을 적용했습니다. (`GENRANKAPI_KEY`는 서버에서만 사용, 브라우저 미노출)
2. **6개 AI 브랜드 아이콘 & 대칭 6각 상성표 (`HexMatchup`)**
   - GPT-6 Luna, Naver AI Briefing, Claude Haiku 5.5, Gemini 3.5 Flash-Lite, Google AI Overviews, Naver AI Tab의 실제 브랜드 아이콘과 GenRank 모델 가중치(`20 + Math.round(weight × 120)`)를 적용했습니다.
   - 모든 AI가 정확히 **2승 · 2패 · 1무**를 갖는 대칭 육각 상성표를 호버/클릭으로 확인하고, **답안 숨김(기본 ON)** 모드로 결과를 모른 채 배틀을 시작합니다.
3. **순수 물리 6파전 스웜 시뮬레이션 & 하이라이트 카메라**
   - Spatial Hash Grid 기반 HTML5 Canvas 2D 엔진으로 ~241개 유닛이 실시간 충돌·전향합니다.
   - `ONLY 1 LEFT!` (1.45~1.65x 자동 줌인 + 슬로우모션), `NO [AI] LEFT` (전멸 셰이크/배너), `FINAL FINISH!` (최후 2팀 클라이맥스 슬로우모션), **15초 `SUDDEN DEATH!`** (반투명 빨간 위험 구역과 빨간 가벽이 초당 15px씩 최대 22% 축소되며 동시 줌인)을 구현했습니다.
   - 최후의 2팀이 맞은편 무승부 관계일 때는 더 빠른 유닛이 전향시키는 물리 타이브레이커로 항상 단일 승자가 결정됩니다.
4. **최후 생존 AI 정답 공개 & 5개 AI 비교**
   - 승리한 AI의 1순위 추천 답안, 원문 답변, 인용 출처 링크를 크게 공개하고 아코디언으로 나머지 5개 AI의 답변을 비교할 수 있습니다.
5. **한·미·일(`ko/en/ja`) 인덱스, 지역 필터, 9:16 WebM 녹화**
   - 한국·북미·일본 인덱스 전환, 지역 필터, Web Audio 합성 효과음, `canvas.captureStream(60)` 기반 9:16 쇼츠 WebM 녹화를 지원합니다.

### 검증
- **Vitest 단위 테스트** (`npm test`): 5/5 통과 (물량 공식, 6각 2승·2패·1무 대칭성, N=3/4/5 폴백 대칭성, 시뮬레이션 수렴 및 하이라이트 이벤트)
- **Playwright 웹사이트 E2E** (`npm run test:e2e`): 7/7 통과 (API 프록시/보안/키 미노출, 상성표→배틀→승리 카드→5개 AI 비교, 키워드 검색, 언어 전환, 모바일 390×844 레이아웃)

## 사용한 AI 도구
- **Antigravity (Google DeepMind) — Gemini**: 기획 검토, 문서 초안 작성, Next.js/TypeScript/Canvas 2D 코드 생성·리팩터링, 단위/E2E 테스트 작성 및 디버깅 보조
- **GenRank.com API v2**: 6개 AI 모델(`GPT-6 Luna`, `Naver AI Briefing`, `Claude Haiku 5.5`, `Gemini 3.5 Flash-Lite`, `Google AI Overviews`, `Naver AI Tab`)의 실제 검색 결과, 가중치, 엔티티 순위 및 인용 출처 데이터 제공

---

## YouTube 시연 영상 메타데이터

### 제목
```text
[GenRank 공모전] GenRank Battle — 6개 AI 검색 결과를 물량전으로 끝장 승부!
```

### 설명란 (복사본)
```text
GPT, Claude, Naver, Gemini, Google — 6개 AI에게 똑같은 질문을 하면 답이 다 다릅니다.
그래서 직접 물량전으로 붙여봤습니다!

GenRank.com API v2의 실제 6개 AI 검색 결과와 가중치를 기반으로,
마지막까지 살아남은 단 1개 AI의 답안을 오늘의 정답으로 결정하는 웹 게임 **GenRank Battle**입니다.

🎮 주요 포인트
- 실제 6개 AI 브랜드 아이콘 & 대칭 육각 상성표 (2승 · 2패 · 1무)
- 답안 숨김 기본 ON — 실행 전엔 결과를 모르는 진짜 물리 시뮬레이션
- ONLY 1 LEFT! 줌인/슬로우모션 & 15초 이후 빨간 가벽 축소 + 동시 줌인
- 승리 AI의 실제 1픽 답안·원문·인용 출처 + 나머지 5개 AI 비교
- 한·미·일(KR/EN/JP) 검색 & 9:16 쇼츠 WebM 녹화 지원

🔗 GitHub: https://github.com/BackSong001/GenRank-Battle
🌐 배포 주소: https://genrank-battle.jhgu2014.workers.dev

Source: GenRank.com
```

### 태그
```text
GenRank, 젠랭크, 공모전, AI배틀, ChatGPT, Claude, Gemini, NaverAI, GoogleAI, 스웜시뮬레이션, 웹게임
```
