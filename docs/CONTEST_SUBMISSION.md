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

- 데이터에서 찾아낸 실측 사실 (2026-12-20, 질문 6개, 답변 36편)
GenRank.com API v2 실제 응답 36편을 집계(korean-benchmark.json)해 홈 첫 HTML에 원본 링크와 함께 공개합니다.
1. 만장일치 0/6개 - 6개 AI의 1위가 같았던 질문은 없었고 스마트폰 추천은 6개 모두 다른 1위를 냈습니다.
2. 단독 지목 후보 76/129개(59%) - 전체 추천 후보의 절반 이상이 단 1개 AI에만 등장했습니다.
3. 출처 링크 0건 답변 4/36편 - 발라드 2편, 도시락 1편, 현대 인물 1편에서 출처가 빠졌습니다.
4. 최다 인용 출처 blog.naver.com 26건, youtube.com 9건, 3위 genrank.com 8건(AI가 GenRank를 직접 인용).

- 게임 모드와 결과 후 바로 실행
1. 스웜 배틀 - 0번 고정 시계방향 상성 회전, 커스텀 유닛(기본 40, 총합 300), 15초 가벽 축소와 동시 줌인, 9:16 WebM 쇼츠 녹화.
2. 탱크 개인전 - 장애물 3개와 도탄 총알, 체력바, 피격 흔들림, hit-stop, 동시 KO 공동 승리.
첫 화면, 결과 카드, /q/[slug] 모두에서 네이버 검색과 네이버 지도 바로 열기, 단톡방 공유(Web Share), 다음 주 재대결 캘린더(.ics, src/lib/calendar.ts)를 제공합니다.

- 검색 노출, GenRank 연결, 디자인과 안정성
홈(/)과 /q/[slug] 모두 Edge SSR로 첫 HTML에 측정 주(2026-12-20), 모든 AI 카드와 순위 옆 GenRank.com 원본 질문 링크, robots.txt, sitemap.xml, 1200x630 og:image를 담습니다.
360/390/430px 가로 넘침 0px(docs/phone-check.md), 4화면 모바일 캡처(docs/screens.png).
서버(src/app/api)에서만 GENRANKAPI_KEY를 읽어 /regions, /categories, /questions/{slug}/results, /models를 호출합니다. ETag 1시간 캐시, page.tsx SSR 오류/빈 결과 폴백(ssr-error-fallback, ssr-empty-fallback), BattleApp.tsx의 api-error-banner와 다시 시도 버튼 구현.

- 실행, 검증, 쓴 도구
npm install 후 .env에 GENRANKAPI_KEY 설정 뒤 npm run dev. Vitest 10/10, Playwright E2E 8/8, phone-audit, lint, build 통과.
Antigravity(Google DeepMind, Gemini)로 구현 및 테스트, GenRank.com API v2 데이터 사용.

Source: GenRank.com
```
