# TEST_CASE — 단위 · API · 웹사이트 E2E 테스트 케이스

본 문서는 `GenRank Battle`의 품질 검증 기준이며, 자동화 테스트(`Vitest`, `Playwright`) 및 수동 QA는 아래 TC-ID와 1:1로 매핑됩니다.

---

## 1. 단위 테스트 (Vitest — `npm test`)

| TC-ID | 대상 모듈 | 시나리오 | 기대 결과 |
| :--- | :--- | :--- | :--- |
| **TC-SIM-01** | `battle-builder.ts` | 6개 AI `weight` 기반 초기 물량 계산 | `unitCount === 20 + Math.round(weight * 120)` 일치, 총합 > 0 |
| **TC-SIM-02** | `battle-builder.ts` | 대칭 6각 순환 상성 검증 (`N=6`) | 모든 6개 팀이 정확히 `2승 · 2패 · 1무`를 가지며 `resolveMatchup(a,b)`와 `resolveMatchup(b,a)`가 서로 반대(`win`↔`lose`, `draw`↔`draw`) |
| **TC-SIM-03** | `battle-builder.ts` | 일부 AI 실패 시 폴백 (`N=3, 4, 5`) | `N=3`은 1승 1패, `N=5`는 2승 2패, `N=4`는 1승 1패 1무로 대칭 유지 |
| **TC-SIM-04** | `sim/engine.ts` | 6파전 시뮬레이션 5회 연속 실행 | `NaN`/`Infinity` 좌표 0건, 모든 유닛이 아레나 경계 내부 유지, 40초(가상시간) 이내 반드시 단일 승자로 수렴 |
| **TC-SIM-05** | `sim/engine.ts` | 하이라이트 이벤트 트리거 검증 | 시뮬레이션 진행 중 `ONLY_ONE_LEFT`, `ELIMINATED`, `WINNER` 이벤트가 정상 발행됨 |

---

## 2. API 프록시 & 보안 테스트 (Playwright Request / `curl` — `npm run test:e2e`)

| TC-ID | 엔드포인트 | 시나리오 | 기대 결과 |
| :--- | :--- | :--- | :--- |
| **TC-API-01** | `GET /api/featured?lang=ko` | 추천 질문 목록 조회 | HTTP `200`, `questions.length >= 4`, 필수 필드(`slug`, `text`) 포함 |
| **TC-API-02** | `GET /api/search?q=커피&lang=ko` | 키워드 검색 (유효 입력) | HTTP `200`, 질문 배열 반환 |
| **TC-API-03** | `GET /api/search?q=a&lang=ko` | 키워드 검색 (1글자 미만 비정상 입력) | HTTP `400`, `{ error, code }` 형식 반환 |
| **TC-API-04** | `GET /api/battle/<slug>?lang=ko` | 6 AI 배틀 데이터 조회 및 보안 검사 | HTTP `200`, `factions.length >= 3`, 응답 본문에 `GENRANKAPI_KEY` 및 `grk_` 문자열 미포함 |

---

## 3. 웹사이트 E2E 테스트 (Playwright Browser — `npm run test:e2e`)

| TC-ID | 영역 | 시나리오 | 기대 결과 |
| :--- | :--- | :--- | :--- |
| **TC-WEB-01** | 첫 화면 로드 | `/` 접속 | 타이틀 `GenRank Battle`, 추천 질문 칩, `Source: GenRank.com` 푸터 표시, 콘솔 에러 0건 |
| **TC-WEB-02** | 상성표 & Pick | 질문 로드 후 육각 상성표 렌더링 | 6개 AI 노드, 초기 유닛 수, `Pick` 버튼 표시. 노드 클릭 시 선택 상태 및 상성 요약(`이김`/`짐`/`무승부`) 업데이트 |
| **TC-WEB-03** | 배틀 시작 & 진행 | Pick 후 `배틀 시작` 클릭 | `<canvas>` 렌더링 확인, 실시간 6 AI 카운터 UI 표시, `2x` 배속·음소거 버튼 동작 |
| **TC-WEB-04** | 배틀 종료 & 결과 | `2x` 배속으로 승자 확정까지 대기 | 승리 결과 카드(`ResultCard`) 노출, 최후 생존 AI 이름·추천 답안·`Source: GenRank.com` 표시 |
| **TC-WEB-05** | 5개 AI 비교 | 결과 카드의 비교 아코디언 클릭 | 나머지 AI 모델들의 검색 결과·인용 출처 목록이 펼쳐짐 |
| **TC-WEB-06** | 질문 검색 | 검색창에 키워드(`커피`) 입력 후 검색 | 검색 결과 목록이 표시되고 클릭 시 새 질문의 육각 상성표로 전환 |
| **TC-WEB-07** | 언어 전환 | 상단 `EN` / `JP` 버튼 클릭 | 해당 언어의 추천 질문으로 목록 갱신 |
| **TC-WEB-08** | 모바일 9:16 뷰포트 | `390×844` 뷰포트에서 `/` 접속 | 가로 오버플로우 없음(`scrollWidth <= clientWidth + 2`), 캔버스/상성표 정상 노출 |

---

## 4. 수동 QA 체크리스트

| TC-ID | 항목 | 확인 방법 | 기대 결과 |
| :--- | :--- | :--- | :--- |
| **TC-MAN-01** | Web Audio 효과음 | 음소거 해제 상태에서 배틀 플레이 | 충돌 팝, 1유닛 남음 긴장음, 전멸음, 승리 팡파레가 깨지지 않고 재생 |
| **TC-MAN-02** | 9:16 WebM 녹화 | `녹화` 버튼 클릭 → 배틀 완료 → 정지 | `.webm` 파일이 다운로드되고 상단 카운터·줌/슬로우모션 하이라이트가 정상 재생 |
| **TC-MAN-03** | Git 보안 확인 | `git status` 및 `git ls-files` 확인 | `.env` 파일이 추적되지 않음 |
