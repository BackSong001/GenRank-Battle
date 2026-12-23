# GenRank.com 개발·영상 공모전 2027 제출 자료

## 작품 이름
**GenRank Battle (젠랭크 배틀)**

## 링크
- 배포 주소: https://genrank-battle.pages.dev
- GitHub 저장소: https://github.com/BackSong001/GenRank-Battle

---

## 작품 설명 (공모전 제출 폼 복사본 — 2000자 이내, 일반 텍스트)

```text
GenRank Battle - 6개 AI 검색 결과 실측 분석과 서바이벌 배틀

배포 주소: https://genrank-battle.pages.dev
GitHub: https://github.com/BackSong001/GenRank-Battle

- 누가 언제
모임, 회식, 구매 직전 단톡방에서 메뉴나 브랜드 결정을 못 내릴 때. 6개 AI의 서로 다른 검색 결과를 실측 데이터로 비교하고 물리 배틀로 10초 만에 최후의 1픽을 정해 단톡방에 공유하는 순간에 씁니다.

- 데이터에서 찾아 보여 주는 것
GenRank.com API v2 응답을 실시간 집계(analyzeBattleInsights)해 첫 화면과 질문별 페이지에 근거 수치로 보여 줍니다.
1. 1순위 답안 분열 - 6개 AI의 1위 추천이 몇 개로 갈렸는지와 최다 합의율(%)
2. 단독 추천(소수 의견) - 전체 후보 중 단 1개 AI만 언급한 답안과 해당 AI, 순위
3. 인용 출처 분포 - 총 인용 건수, 출처 링크가 0건인 AI 수, 최다 인용 도메인
4. 통합 1위 vs 배틀 승자 비교 - 가중치 통합 1위((11 - 순위) * 가중치)가 우승했는지 이변인지 표시

- 두 가지 게임 모드와 결과 후 행동
추천 질문, 키워드, 지역(ko, en, ja)을 고르면 대기 없이 바로 시작합니다. 육각 상성표는 상단 0번을 고정한 시계방향 회전으로 실제 상성을 바꾸고, 유닛 수는 기본 40개(최소 10, 총합 최대 300)로 저장합니다.
1. 스웜 배틀 - 6개 AI 브랜드 유닛이 충돌하고 전향하며 1유닛 남음 줌인, 전멸 배너, 15초 후 빨간 가벽 축소와 동시 줌인, 무승부 타이브레이커가 작동합니다.
2. 탱크 개인전 - 장애물 3개와 도탄 총알, 체력바, 피격 흔들림, hit-stop, 동시 KO 공동 승리를 지원합니다.
결과 뒤에는 승자 답안을 네이버 검색과 네이버 지도에서 바로 열고, 질문 요약 페이지(/q/slug) 단톡방 공유, 9:16 WebM 녹화로 이어집니다. 배틀 기록은 브라우저에 저장되어 새 측정 주가 나오면 이전 승자와 재대결 배지를 띄웁니다.

- 검색 노출, GenRank 연결, 디자인과 안정성
홈(/)과 질문별 경로(/q/slug) 모두 서버 렌더링(Edge Runtime)으로 첫 HTML에 측정 주(week_start), GenRank.com 원본 질문 링크(/ko-kr/q/slug 등), 데이터 분석, 6개 AI 답변을 담습니다.
robots.txt, sitemap.xml, 동적 1200x630 og:image(/opengraph-image, /q/[slug]/opengraph-image)를 제공합니다.
종이 톤(#F8FAFC)과 먹색(#0F172A, 명암비 17.8:1), 최소 44px 버튼으로 360px, 390px, 430px 실측 가로 넘침 0px를 확인했습니다(docs/phone-check.md).
서버 프록시(src/app/api)에서만 GENRANKAPI_KEY를 읽고 GET /regions, /categories, /categories/{key}/questions, /questions/{slug}/results, /models를 호출합니다. ETag와 1시간 TTL 캐시, 10초/12초 타임아웃, 429/5xx 캐시 복구와 다시 시도 버튼, 빈 검색 안내, 오프라인 스냅샷 폴백을 구현했습니다.

- 실행, 검증, 쓴 도구
npm install 후 .env에 GENRANKAPI_KEY 설정 뒤 npm run dev로 실행합니다. Vitest 9/9, Playwright E2E 8/8, phone-audit 실측, lint, build 통과.
쓴 도구 - Antigravity(Google DeepMind, Gemini)로 기획, 코드, 테스트, 영상 스크립트를 작성했고 GenRank.com API v2 데이터를 사용했습니다. Next.js 15, React 19, TypeScript, Tailwind CSS 4, Canvas 2D, Web Audio API 사용.

Source: GenRank.com
```
