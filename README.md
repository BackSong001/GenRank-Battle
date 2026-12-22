# GenRank Battle (젠랭크 배틀)

> **6개 AI에게 물어보고, 진짜 물량전으로 끝장 승부를 낸다.**

**GenRank Battle**은 AI 추천 순위 지수 서비스 [GenRank.com](https://www.genrank.com)의 **6개 AI 개별 검색 결과**를, 가위바위보 스웜 서바이벌 게임으로 시각화한 웹 게임입니다.

딱딱한 순위표 대신 질문을 검색하면 GPT, Claude, Naver, Gemini, Google 6개 AI가 각자의 브랜드 아이콘과 가중치만큼의 병력을 이끌고 전장에 뛰어듭니다. **실행하기 전에는 누가 이길지 아무도 모릅니다.** 최후에 살아남은 단 1개 AI의 검색 결과가 오늘의 정답이 됩니다!

---

## 🎮 게임 방법 (4단계)

1. **질문 고르기**
   - 추천 인기 질문 버튼을 누르거나 키워드로 검색하세요. (검색 결과가 없을 때도 추천 검색어를 바로 선택할 수 있습니다.)
   - 상단에서 **한국(KR) · 북미(US) · 일본(JP)** 인덱스와 **지역 필터**도 바꿀 수 있습니다.
2. **육각 상성표 확인**
   - 배틀 시작 전 6개 AI가 육각형(Hexagon)으로 배치되어 서로의 상성을 보여줍니다.
   - AI 노드나 카드에 마우스를 올리거나 클릭하면 **이기는 팀(초록) · 지는 팀(빨강) · 비기는 팀(회색 점선)**이 즉시 표시됩니다.
   - **답안 숨김(기본 ON)**으로 끝까지 결과를 숨긴 채 보거나, 토글로 1픽 답안을 미리 확인할 수 있습니다.
3. **6파전 스웜 배틀 관람**
   - 실제 브랜드 아이콘(GPT, Claude, Naver `N`, Gemini, Google `G`, Naver Tab)을 단 유닛들이 아레나를 누비며 충돌하고 상대를 자기 편으로 전향시킵니다.
   - **하이라이트 연출**
     - 어느 AI가 **단 1유닛**만 남으면 → **`ONLY 1 LEFT!`** 자동 카메라 줌인 + 슬로우모션!
     - 어느 AI가 전멸하면 → **`NO [AI] LEFT`** 셰이크 & 배너!
     - 최후 2팀 중 한쪽이 **3유닛 이하**가 되면 → **`FINAL FINISH!`** 슬로우모션!
     - **15초**가 지나도 끝나지 않으면 → **`SUDDEN DEATH!`** 반투명 빨간 위험 구역과 굵은 빨간 벽이 초당 `15px`씩 최대 `22%`까지 좁혀지며, 카메라도 함께 줌인되어 241개 토큰이 화면을 꽉 채웁니다!
4. **최후 생존 AI의 정답 확인**
   - 살아남은 AI의 **1순위 추천 답안, 원문 답변, 인용 출처 링크**가 크게 공개됩니다.
   - **"다른 5개 AI는 뭐라고 답했을까?"**를 펼쳐 6개 AI 답변을 한눈에 비교할 수 있습니다.

---

## ⚔️ 6개 AI 대칭 상성 규칙

짝수(6팀)에서도 어느 한 팀이 유리하거나 불리하지 않도록, **모든 AI가 정확히 2승 · 2패 · 1무**를 갖는 대칭 육각 순환 상성을 사용합니다.

| 충돌 결과 | 설명 |
| :--- | :--- |
| **WIN (다음 2팀)** | 시계방향 `+1`, `+2` 위치의 AI를 만나면 상대를 내 팀으로 전향 |
| **LOSE (이전 2팀)** | 시계방향 `+4`, `+5` 위치의 AI를 만나면 내가 상대 팀으로 전향 |
| **DRAW (맞은편 1팀)** | 정반대(`+3`) 위치의 AI를 만나면 전향 없이 탄성 반사만 발생 |

*(최후의 2팀이 맞은편 무승부 관계로 남는 경우에는 충돌 시 더 빠른 유닛이 상대를 전향시키는 물리 타이브레이커가 발동해 항상 단일 승자로 수렴합니다.)*

---

## 📊 초기 물량 계산 공식

복잡한 아이템이나 특수 능력 없이, **오직 초기 유닛 수(물량)**에만 GenRank.com의 실제 모델 가중치를 반영합니다.

```text
초기 유닛 수 = 20 + Math.round(model.weight × 120)
```

| AI 모델 (`language=ko` 기준) | GenRank 가중치 | 초기 유닛 수 |
| :--- | :---: | :---: |
| GPT-6 Luna | `0.25` | **50** |
| Naver AI Briefing | `0.23` | **48** |
| Claude Haiku 5.5 | `0.19` | **43** |
| Gemini 3.5 Flash-Lite | `0.16` | **39** |
| Google AI Overviews | `0.09` | **31** |
| Naver AI Tab | `0.08` | **30** |

---

## 🛠️ 주요 기능

- **실제 GenRank API v2 연동**: 6개 AI의 개별 답변·추천 엔티티·인용 출처 실시간 조회 (서버 프록시 + ETag/TTL 캐싱 + 스냅샷 폴백)
- **실제 AI 브랜드 아이콘**: GPT, Claude, Naver, Gemini, Google, Naver Tab 벡터 로고를 캔버스 유닛·상성표·결과 카드 전체에 통일 적용
- **GenRank 라이트 대시보드 테마**: `src/data/colors.json` 중앙 색상 토큰 관리
- **육각형 상성표(HexMatchup)**: 호버/선택 시 2승·2패·1무 화살표 즉시 시각화, 답안 숨김 기본 ON
- **하이라이트 카메라 & 동시 줌인**: 1유닛 남음·전멸·종료 직전 자동 줌인 & 슬로우모션, 15초 이후 빨간 벽 축소 + 카메라 줌인
- **Web Audio 효과음**: 별도 음원 파일 없이 합성되는 아케이드 SFX (`SFX` / `OFF` 토글)
- **9:16 쇼츠 녹화(WebM)**: 상단 카운터와 하이라이트 연출 그대로 세로 영상 저장
- **한·미·일(KR/US/JP) & 지역 필터**: 글로벌 인덱스 및 국내 지역 질문 지원

---

## 🚀 로컬 실행 방법

### 1. 설치
```bash
npm install
```

### 2. 환경 변수 설정
`.env.example`을 복사해 `.env` 파일을 만들고 [GenRank API Key](https://www.genrank.com/api-key)를 입력합니다.

```bash
cp .env.example .env
# .env
GENRANKAPI_KEY=grk_your_api_key_here
```

> ⚠️ API 키는 서버사이드 API Route에서만 사용되며 브라우저로 전송되지 않습니다. `.env`는 절대 Git에 커밋하지 마세요.

### 3. 개발 서버 실행
```bash
npm run dev
```
브라우저에서 `http://localhost:3000`을 엽니다.

### 4. 테스트 & 빌드
```bash
npm test          # Vitest 단위 테스트 (상성 대칭성·물량·시뮬레이션 수렴)
npm run test:e2e  # Playwright 웹사이트 E2E 테스트
npm run lint      # ESLint 검사
npm run build     # 프로덕션 빌드
```

---

## 📚 문서 안내

- [AGENTS.md](./AGENTS.md) — 저장소 구조 및 개발 컨벤션
- [docs/PRD.md](./docs/PRD.md) — 제품 기획 및 문제 정의
- [docs/REQUIREMENTS.md](./docs/REQUIREMENTS.md) — 기능/비기능 요구사항
- [docs/SPEC.md](./docs/SPEC.md) — 게임 규칙·상성·하이라이트 상세 명세
- [docs/TRD.md](./docs/TRD.md) — 아키텍처·API 프록시·캐싱·물리 엔진 설계
- [docs/TEST_CASE.md](./docs/TEST_CASE.md) — 단위/API/웹사이트 E2E 테스트 케이스
- [docs/CONTEST_SUBMISSION.md](./docs/CONTEST_SUBMISSION.md) — 공모전 제출 문구 및 YouTube 설명란

---

## Source & License

**Source: GenRank.com**  
모든 AI 모델 가중치, 질문, 추천 엔티티, 개별 응답 및 인용 출처 데이터는 [GenRank.com API v2](https://www.genrank.com/data/api)에서 제공받습니다.
