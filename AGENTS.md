# AGENTS.md — GenRank Battle

이 문서는 저장소에서 작업하는 개발자 및 AI 코딩 에이전트를 위한 가이드입니다.

## Project Overview

- **서비스명**: GenRank Battle (젠랭크 배틀)
- **목적**: [GenRank.com](https://www.genrank.com) API v2의 **6개 AI 개별 검색 결과**를 6파전 스웜 배틀 게임으로 시각화해 즐기는 웹 애플리케이션
- **기술 스택**: Next.js (App Router), React, TypeScript (strict), Tailwind CSS, HTML5 Canvas 2D, Web Audio API, Vitest, Playwright

## Directory Structure

```text
├── AGENTS.md                 # 에이전트/개발자 컨벤션 가이드
├── README.md                 # 인간 독자용 게임 개요·규칙·실행 가이드
├── docs/
│   ├── PRD.md                # 제품 요구사항 문서
│   ├── REQUIREMENTS.md       # 기능/비기능 요구사항 (FR/NFR)
│   ├── SPEC.md               # 게임 규칙·상성·카메라 하이라이트 상세 명세
│   ├── TRD.md                # 기술 아키텍처·API 계약·캐싱 설계
│   ├── TEST_CASE.md          # 단위/API/웹사이트 E2E 테스트 케이스
│   └── genrank_com_api_v2_reference.md  # GenRank API v2 원본 레퍼런스
├── e2e/                      # Playwright 웹사이트 E2E 테스트
└── src/
    ├── app/
    │   ├── api/              # 서버 전용 GenRank API 프록시 라우트
    │   ├── layout.tsx
    │   ├── globals.css
    │   └── page.tsx
    ├── components/           # HexMatchup, BattleArena, ResultCard
    ├── data/                 # 검증된 추천 질문 시드 및 폴백 스냅샷
    └── lib/
        ├── genrank-types.ts  # API 및 도메인 타입
        ├── genrank.ts        # 서버 전용 API 클라이언트 (ETag + TTL 캐시)
        ├── battle-builder.ts # 6-AI 물량 계산 및 대칭 상성 매핑
        ├── __tests__/        # Vitest 단위 테스트
        └── sim/              # 순수 물리 스웜 엔진, 렌더러, 사운드, 녹화
```

## Coding Rules & Constraints

1. **API 키 보안 (절대 준수)**
   - `.env`의 `GENRANKAPI_KEY`는 **서버 코드(`src/lib/genrank.ts`, `src/app/api/**`)에서만** 읽는다.
   - `NEXT_PUBLIC_` 접두사를 붙이거나 클라이언트 컴포넌트/응답 본문에 키를 절대 노출하지 않는다.
   - `.env` 파일은 수정하거나 Git에 커밋하지 않는다.
2. **출처 표기**
   - GenRank 데이터를 보여주는 결과 화면과 푸터에는 `"Source: GenRank.com"` 표기를 유지한다.
3. **엔진과 UI 분리**
   - `src/lib/sim/engine.ts`는 DOM/React에 의존하지 않는 순수 TypeScript 모듈로 유지해 Vitest로 결정적 검증이 가능하게 한다.
   - 게임 규칙 변경 시 `docs/SPEC.md`와 `docs/TEST_CASE.md`도 함께 갱신한다.
4. **심플함 우선**
   - 과도한 추상화나 불필요한 물리 엔진 라이브러리를 추가하지 않는다. HTML5 Canvas 2D + Spatial Hash Grid로 60fps를 유지한다.
5. **사실 기반 문서화**
   - README 및 docs에는 실제로 구현되고 검증된 기능만 기재한다.

## Commands

```bash
npm install          # 의존성 설치
npm run dev          # 로컬 개발 서버 실행 (http://localhost:3000)
npm test             # Vitest 단위 테스트 (TC-SIM-*)
npm run test:e2e     # Playwright 웹사이트 E2E 테스트 (TC-API-*, TC-WEB-*)
npm run lint         # ESLint 검사
npm run build        # 프로덕션 빌드 & 타입 체크
```
