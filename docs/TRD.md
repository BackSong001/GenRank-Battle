# TRD — 기술 설계 문서

## 1. 시스템 아키텍처

```mermaid
flowchart LR
  Browser["Browser (Desktop / Mobile 9:16)"] --> App["Next.js App Router UI\n(HexMatchup / BattleArena / ResultCard)"]
  App -->|"Canvas 2D + rAF"| Sim["Pure Swarm Engine\n(Spatial Hash Grid + Highlight Camera)"]
  App -->|"GET /api/featured"| Api["Next.js Route Handlers\n(Server-only Proxy)"]
  App -->|"GET /api/search?q=...&lang=...&region=..."| Api
  App -->|"GET /api/regions?lang=..."| Api
  App -->|"GET /api/battle/[slug]?lang=...&region=..."| Api
  Api --> Cache["In-Memory ETag + TTL Cache\n(1h TTL + Stale Fallback)"]
  Api --> Seed["Featured Seed & Fallback JSON\n(src/data/featured-questions.json)"]
  Api -->|"Bearer GENRANKAPI_KEY"| GenRank["GenRank.com API v2\n/models, /categories, /regions, /questions"]
```

## 2. 기술 스택 선정 이유

| 영역 | 기술 | 선정 이유 |
| :--- | :--- | :--- |
| 프레임워크 | Next.js (App Router) + TypeScript | 프론트 UI와 `GENRANKAPI_KEY` 보호용 서버 API Route를 단일 저장소로 배포(Vercel 최적화) |
| 스타일링 | Tailwind CSS v4 | 다크 아케이드 UI 및 9:16 모바일 반응형 레이아웃을 최소 코드로 구성 |
| 렌더링/물리 | HTML5 Canvas 2D + Spatial Hash Grid | 무거운 게임 엔진 번들 없이 240유닛 O(n) 60fps 달성 및 `captureStream(60)` 녹화 직결 |
| 오디오 | Web Audio API | 외부 MP3 에셋 없이 즉각적인 아케이드 효과음 합성 |
| 단위 테스트 | Vitest | 순수 TS 물리 엔진 및 배틀 빌더의 빠른 결정적 검증 |
| E2E 테스트 | Playwright | 실제 로컬 웹사이트에서 검색→상성표→배틀→결과 카드까지 사용자 시나리오 자동 검증 |

## 3. 서버 API Route 계약

모든 라우트는 `GET`이며 실패 시 `{ error: string, code: string }` 형식을 반환한다.

### `GET /api/featured?lang=ko|en|ja`
- 큐레이션된 인기 추천 질문 목록을 반환한다 (외부 API 호출 0회).

### `GET /api/regions?lang=ko|en|ja`
- GenRank `GET /regions?language={lang}` 프록시 (1시간 캐시).
- 응답: `{ regions: [{ id, slug, name_ko, name_en, name_ja, level, leafCount }] }`

### `GET /api/search?q=<keyword>&lang=ko|en|ja&region=<slug>`
- 입력 검증: `q` 길이 2~100자, `lang` in `ko|en|ja`.
- 동작: `GET /categories?language={lang}&q={q}`로 상위 최대 3개 카테고리를 찾고, 병렬로 `GET /categories/{key}/questions?language={lang}&limit=8`을 조회해 중복 제거된 질문 리스트(최대 12개)를 반환.

### `GET /api/battle/[slug]?lang=ko|en|ja&region=<slug>`
- `slug` 정규식 검증 (`/^[a-zA-Z0-9가-힣_-]+$/`).
- 동작: `GET /questions/{slug}/results?language={lang}`와 `GET /models?language={lang}`을 병렬 호출하고 `buildSixAiBattle()`로 정규화.
- 특수 폴백: 기본 시드 질문(`fallbackSlug`) 조회 실패 시 `src/data/featured-questions.json`의 검증된 스냅샷을 반환하고 `meta.source = "snapshot"`으로 표시.

## 4. GenRank API v2 캐싱 & 에러 처리

- `src/lib/genrank.ts` 내 인메모리 `Map<string, CacheEntry>` 유지:
  - `etag`: `If-None-Match` 헤더로 전송 → `304 Not Modified` 시 기존 본문 재사용
  - `expiresAt`: 기본 1시간 (한국어 인덱스는 주간 단위 갱신)
  - `429 RATE_LIMITED` / `503 UNAVAILABLE` / 타임아웃(10s) 발생 시, 만료되었더라도 기존 `stale` 캐시가 있으면 반환하며 `X-Cache-Status: stale` 헤더 설정.

## 5. Canvas 2D Spatial Hash Grid 설계

- 셀 크기: `CELL_SIZE = UNIT_RADIUS * 2.5` (`30px`)
- 매 프레임 `buckets.clear()` 대신 배열 풀을 재사용하거나 단순 정수 키(`cx * 1000 + cy`) 맵으로 240유닛의 인접 `3×3` 셀만 검사 → 최악의 경우에도 O(n) 수준으로 60fps 유지.
- `dpr = Math.min(window.devicePixelRatio || 1, 2)`로 레티나 디스플레이 선명도 확보.

## 6. 9:16 WebM 녹화 설계

- 캔버스 내부에 상단 헤더(`Pick one. Last one left wins.` + 6 AI 실시간 생존 카운터 바)를 직접 렌더링하므로, `canvas.captureStream(60)`을 `MediaRecorder`(`video/webm;codecs=vp9` → 미지원 시 `video/webm`)로 캡처하면 별도 합성 없이 쇼츠 규격 영상이 생성된다.
- 브라우저가 `MediaRecorder`를 지원하지 않을 경우 녹화 버튼을 자동 비활성화하고 안내 툴팁을 표시한다.

## 7. 보안 및 배포

- `.env`는 `.gitignore`에 등록되어 있으며, 배포 환경(Vercel)에서는 Project Settings → Environment Variables에 `GENRANKAPI_KEY`를 등록한다.
- 모든 클라이언트 노출 API 응답에는 환경변수/헤더/토큰이 포함되지 않음을 E2E 테스트로 검증한다.
