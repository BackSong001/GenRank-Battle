# 모바일 배치·디자인·SSR 실측 보고서 (`docs/phone-check.md`)

실측 스크립트: [e2e/phone-audit.mjs](../e2e/phone-audit.mjs), [e2e/capture-screens.mjs](../e2e/capture-screens.mjs)  
디자인 토큰: [src/app/globals.css](../src/app/globals.css), [src/data/colors.json](../src/data/colors.json)

![모바일 390x844 실측 화면 4종 (홈, 스웜 배틀, 결과 카드, 질문 요약)](./screens.png)

## 1. 색·글꼴·여백 규칙

- **배경 / 카드 / 테두리:** `#F8FAFC` (종이 톤) / `#FFFFFF` / `#E2E8F0` — 보라·파랑 그라데이션, 글래스모피즘, 이모지 아이콘을 쓰지 않습니다.
- **본문 / 보조 텍스트 / 강조:** `#0F172A` (명암비 17.8:1) / `#475569` (명암비 7.0:1) / `#2563EB`.
- **6개 AI 브랜드 색:** GPT-6 `#10A37F`, Naver AI `#03C75A`, Claude `#D97757`, Gemini `#2563EB`, Google AI `#EA4335`, Naver Tab `#7C3AED` — 실제 브랜드 벡터 아이콘(`BrandIcon.tsx`, `brand-canvas.ts`)과 통일합니다.
- **글꼴:** 시스템 한글 산세리프 스택(`-apple-system`, `Apple SD Gothic Neo`, `Noto Sans KR`, `Malgun Gothic`), 본문 기본 `16px`, 제목 `20~24px`, 주요 버튼·입력 최소 터치 높이 `44px`.

## 2. 모바일 화면 폭별 실측 (Playwright Chromium)

| 경로 | 화면 폭 | 가로 넘침 (`overflowPx`) | 제목 (`h1`) | 본문 (`body`) | 주요 버튼 최소 높이 |
| --- | --- | :---: | :---: | :---: | :---: |
| `/` | `360×800` | `0px` | `20px` | `16px` | `44px` |
| `/` | `390×844` | `0px` | `20px` | `16px` | `44px` |
| `/` | `430×932` | `0px` | `20px` | `16px` | `44px` |
| `/q/restaurant-brands-best-general?lang=ko` | `360×800` | `0px` | `24px` | `16px` | `44px` |
| `/q/restaurant-brands-best-general?lang=ko` | `390×844` | `0px` | `24px` | `16px` | `44px` |
| `/q/restaurant-brands-best-general?lang=ko` | `430×932` | `0px` | `24px` | `16px` | `44px` |

## 3. 첫 HTML(SSR) 및 검색 노출 검증

- `/robots.txt` → `200 OK` (`Allow: /`, Sitemap 명시)
- `/sitemap.xml` → `200 OK` (홈 + 한·미·일 추천 질문 `/q/[slug]` 포함)
- `/opengraph-image` → `200 OK` (`1200×630` PNG, Edge Runtime)
- `/q/[slug]/opengraph-image` → `200 OK` (`1200×630` PNG, 질문별 동적 생성)
- `/` 첫 HTML: `200 OK`, `noindex` 없음, `og:image` 포함, `측정 주: YYYY-MM-DD` 포함, `https://www.genrank.com/ko-kr/q/{slug}` 원본 질문 링크 포함, 본문 약 `1,700자+` 서버 렌더링.
- `/q/[slug]` 첫 HTML: `200 OK`, `noindex` 없음, `og:image` 포함, `측정 주: YYYY-MM-DD` 포함, GenRank.com 원본 질문 링크 포함, 6개 AI 답변·통합 Top 10·데이터 분석 포함 본문 약 `6,600자+` 서버 렌더링.
