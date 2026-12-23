# GenRank.com 개발·영상 공모전 2027 제출 자료

## 작품 이름
**GenRank Battle (젠랭크 배틀)**

## 링크
- 배포 주소: https://genrank-battle.pages.dev
- GitHub 저장소: https://github.com/BackSong001/GenRank-Battle

---

## 작품 설명 (공모전 제출 폼 복사본 — 2000자 이내, 일반 텍스트)

```text
GenRank Battle - 6개 AI 물리 배틀, 9:16 쇼츠 녹화, 단톡방 결정 도구

배포 주소: https://genrank-battle.pages.dev
GitHub: https://github.com/BackSong001/GenRank-Battle

- 누가 언제
모임, 회식, 구매 직전 단톡방에서 메뉴나 브랜드 결정을 못 내릴 때. 6개 AI 검색 결과를 물리 배틀로 10초 만에 결판 내고 9:16 세로 쇼츠 영상이나 단톡방 링크, 네이버 지도/검색으로 바로 이어지는 순간에 씁니다.

- 다른 점과 실측 참전 데이터
순위표나 AI 합의 비교 화면이 아니라 HTML5 Canvas 2D 물리 엔진(스웜 배틀, 탱크 개인전)과 9:16 WebM 쇼츠 녹화(canvas.captureStream), Web Audio 효과음, 기기 캘린더(.ics)를 결합한 결정 도구입니다.
첫 화면과 /q/[slug] 페이지에서 GenRank.com API v2 응답을 실시간 집계(analyzeBattleInsights)해 단독 히든픽 후보(1개 AI만 지목한 선택지), 총 인용 건수와 출처 0건 AI 수, 최다 인용 도메인을 근거로 보여 줍니다.

- 결과 후 바로 실행과 매주 재방문 계기
첫 화면, 결과 카드, /q/[slug] 모두에서 선두/승자 답안을 네이버 검색과 네이버 지도에서 바로 열고 모바일 Web Share(navigator.share) 또는 클립보드로 단톡방에 공유합니다.
결과 카드와 홈에서 다음 주 새 측정 주 재대결 캘린더(.ics, src/lib/calendar.ts)를 다운로드해 기기 캘린더에 등록할 수 있으며, 완료 기록은 브라우저에 저장되어 새 측정 주가 나오면 재대결 배지를 띄웁니다.

- 두 가지 게임 모드
1. 스웜 배틀 - 0번 고정 시계방향 상성 회전, 커스텀 유닛(기본 40, 최소 10, 총합 최대 300), 1유닛 줌인, 15초 후 빨간 가벽 축소와 동시 줌인, 무승부 타이브레이커.
2. 탱크 개인전 - 장애물 3개와 도탄 총알, 체력바, 피격 흔들림, hit-stop, 동시 KO 공동 승리.

- 검색 노출, GenRank 연결, 디자인과 안정성
홈(/)과 /q/[slug] 모두 Edge Runtime SSR로 첫 HTML에 측정 주(week_start), GenRank.com 원본 질문 링크(/ko-kr/q/slug 등), 참전 데이터, 6개 AI 답변을 담습니다. robots.txt, sitemap.xml, 동적 1200x630 og:image 제공.
종이 톤(#F8FAFC)과 먹색(#0F172A, 명암비 17.8:1), 최소 44px 버튼으로 360/390/430px 가로 넘침 0px를 실측했고 4화면 모바일 캡처를 docs/screens.png와 docs/phone-check.md에 남겼습니다.
서버 프록시(src/app/api)에서만 GENRANKAPI_KEY를 읽어 GET /regions, /categories, /categories/{key}/questions, /questions/{slug}/results, /models를 호출합니다. ETag와 1시간 TTL 캐시, 10초/12초 타임아웃, BattleApp.tsx의 formatApiError, api-error-banner(다시 시도), empty-search-notice, 오프라인 스냅샷 폴백을 구현했습니다.

- 실행, 검증, 쓴 도구
npm install 후 .env에 GENRANKAPI_KEY 설정 뒤 npm run dev. Vitest 10/10, Playwright E2E 8/8, phone-audit 실측, lint, build 통과.
쓴 도구 - Antigravity(Google DeepMind, Gemini)로 기획, 코드, 테스트, 영상 스크립트를 작성했고 GenRank.com API v2 데이터를 사용했습니다. Next.js 15, React 19, TypeScript, Tailwind CSS 4, Canvas 2D, Web Audio API.

Source: GenRank.com
```
