# GenRank.com API v2

This document is the whole reference for the GenRank.com read API. It is written for people and for agents alike: hand over this URL and a key, nothing else.

- **Plain text:** https://www.genrank.com/api/v2/docs.md
- **Web page:** https://www.genrank.com/data/api
- **OpenAPI 3.1:** https://www.genrank.com/api/v2/docs
- **API version:** 2.13.1

---

## Quick start

1. **Get a key.** Sign in on the site with a Google account and issue one at https://www.genrank.com/api-key: it is free, needs no application, and reads the index at 10 requests a minute, 100 a day and 1,000 a month. A key is a string starting with `grk_`, shown once. Keep it on a server; never put it in a browser.
2. **Send `Authorization: Bearer <key>` and a `language` query with every request.** `language=ko` is the Korean index, `language=en` the North American one, `language=ja` the Japanese one. They never mix.
3. **First call:**
   ```bash
   curl -H "Authorization: Bearer $GENRANK_API_KEY" \
     "https://www.genrank.com/api/v2/categories?language=ko&q=dental"
   ```
4. **Look at one brand:** Find its `id` with `/entities/search?q=<brand>&language=ko` (or by its website, `/entities/search?domain=<host>&language=ko`), then call `/entities/{id}/overview?language=ko`. One answer carries its category ranks, top questions, the brands named alongside it, the sources cited, its regional ranks, a four-week trend and the run status. When a website is stored for the brand, `entity.site` adds what that site lets search and AI crawlers read, who links to it, and which pages cited by answers link to it.
5. **Read again when a new edition is out:** Every week for the Korean index (a week starts Sunday 00:00 KST), every month for the North American and Japanese ones. An edition's numbers are final once `/runs?language=ko` reports that run as `completed`. Keep what you read and show it from your own store: the numbers do not change in between.
6. **Attribution:** When you show the numbers to others, name **GenRank.com** as the source.

Response shapes are defined by the reference below and by the OpenAPI document. Errors are always `{ "error": "...", "code": "..." }`.

---

## Endpoints

**Base URL:** `https://www.genrank.com/api/v2`  
Every route is `GET`. Columns: the parameter, where it goes, whether it is required, what it means.

---

### Categories

#### `GET /categories`
The category tree as a flat list with question and brand counts and the top three of each; with `q`, the categories matching a name, key or question texts.

| Parameter | In | Required | Meaning |
| :--- | :--- | :--- | :--- |
| `language` | query | yes | `ko` (Korean index), `en` (North American index) or `ja` (Japanese index). Entities and questions are separate per language. |
| `q` | query | no | 2 to 100 characters, percent-encoded as UTF-8: a key, a name, or words that appear in question texts |
| `limit` | query | no | 1 to 1000, default 1000 |
| `offset` | query | no | Default 0 |

**Response `CategoriesResponse`:**
- `meta`: object
- `total`: integer
- `categories`: array of object
  - `key`: string
  - `name_ko`: string
  - `name_en`: string
  - `name_ja`: string (The Japanese name (2.13.0); NULL when the category has none)
  - `level`: integer
  - `geo_mode`: `city` | `metro` | `country`
  - `parent_key`: string
  - `questions`: integer (Active national questions in the subtree)
  - `regional_questions`: integer
  - `brands`: integer (Entities ranked in this category)
  - `leaders`: array of object (Top three of the current ranking)
    - `id`: string
    - `slug`: string
    - `name`: string
    - `score`: number
  - `match`: object
    - `kind`: `exact` | `name` | `question` (What matched q: the key or a name exactly, a name partially, or question texts)
    - `score`: number

**Statuses:** 200, 304, 400, 401, 403, 429, 503.

```bash
curl -H "Authorization: Bearer $GENRANK_API_KEY" "https://www.genrank.com/api/v2/categories?language=ko"
```

---

#### `GET /categories/{key}`
One category: node, ancestors, children, and how many editions of its ranking are kept.

| Parameter | In | Required | Meaning |
| :--- | :--- | :--- | :--- |
| `key` | path | yes | Category key (slug) |
| `language` | query | yes | `ko` (Korean index), `en` (North American index) or `ja` (Japanese index). Entities and questions are separate per language. |

**Response `CategoryDetailResponse`:**
- `meta`: object
- `category`: object
  - `key`: string
  - `name_ko`: string
  - `name_en`: string
  - `name_ja`: string (The Japanese name (2.13.0); NULL when the category has none)
  - `level`: integer
  - `geo_mode`: `city` | `metro` | `country`
  - `parent_key`: string
  - `questions`: integer (Active national questions in the subtree)
  - `regional_questions`: integer
  - `brands`: integer (Entities ranked in this category)
  - `leaders`: array of object (Top three of the current ranking)
    - `id`: string
    - `slug`: string
    - `name`: string
    - `score`: number
  - `match`: object
    - `kind`: `exact` | `name` | `question`
    - `score`: number
- `ancestors`: array of object (Root first)
  - `key`: string
  - `name_ko`: string
  - `name_en`: string
  - `name_ja`: string
  - `level`: integer
  - `geo_mode`: `city` | `metro` | `country`
- `children`: array of object
  - `key`: string
  - `name_ko`: string
  - `name_en`: string
  - `name_ja`: string
  - `level`: integer
  - `geo_mode`: `city` | `metro` | `country`
  - `parent_key`: string
  - `questions`: integer
  - `regional_questions`: integer
  - `brands`: integer
  - `leaders`: array of object
    - `id`: string
    - `slug`: string
    - `name`: string
    - `score`: number
  - `match`: object
    - `kind`: `exact` | `name` | `question`
    - `score`: number
- `rollup`: object
  - `weeks_measured`: integer
  - `latest_week`: string (Sunday (KST) that starts a GenRank.com week, YYYY-MM-DD)
  - `methodology_version`: string

**Statuses:** 200, 304, 400, 401, 403, 404, 429, 503.

```bash
curl -H "Authorization: Bearer $GENRANK_API_KEY" "https://www.genrank.com/api/v2/categories/services-health-dental?language=ko"
```

---

#### `GET /categories/{key}/rankings`
The ranking of a category in one kept edition (default: the latest), with each entity's previous rank. National only. Korean editions are weekly; North American and Japanese ones are monthly and kept from the edition of 1 December 2026 (`week_start` `2026-11-29`).

| Parameter | In | Required | Meaning |
| :--- | :--- | :--- | :--- |
| `key` | path | yes | Category key (slug) |
| `language` | query | yes | `ko`, `en`, or `ja` |
| `week` | query | no | The edition's week start (Sunday, YYYY-MM-DD): for a monthly edition, the week its run belongs to. Default: the latest kept edition. |
| `limit` | query | no | 1 to 100, default 50 |
| `offset` | query | no | 0 to 10000, default 0 |

**Response `CategoryRankingsResponse`:**
- `meta`: object
- `category`: object (`key`, `name_ko`, `name_en`, `name_ja`, `level`, `geo_mode`)
- `week_start`: string (YYYY-MM-DD)
- `previous_week`: string (YYYY-MM-DD)
- `methodology_version`: string
- `total`: integer
- `offset`: integer
- `rankings`: array of object
  - `id`: string
  - `slug`: string
  - `name`: string
  - `rank`: integer
  - `score`: number (GenRank.com score: the unbounded weighted sum behind the rank)
  - `previous_rank`: integer (Rank in the previous kept edition; NULL when new or not comparable)

**Statuses:** 200, 304, 400, 401, 403, 404, 429, 503.

```bash
curl -H "Authorization: Bearer $GENRANK_API_KEY" "https://www.genrank.com/api/v2/categories/services-health-dental/rankings?language=ko"
```

---

#### `GET /categories/{key}/history`
Top N of a category per kept edition with the methodology version of each; one entity's rows added with `entity`. National only.

| Parameter | In | Required | Meaning |
| :--- | :--- | :--- | :--- |
| `key` | path | yes | Category key (slug) |
| `language` | query | yes | `ko`, `en`, or `ja` |
| `weeks` | query | no | Kept editions, 1 to 104, default 26 |
| `top` | query | no | 1 to 50, default 10 |
| `entity` | query | no | Entity id or slug to include regardless of rank |

**Response `CategoryHistoryResponse`:**
- `meta`: object
- `category`: object (`key`, `name_ko`, `name_en`, `name_ja`, `level`, `geo_mode`)
- `weeks`: array of object (Kept weeks, oldest first; a change of major methodology version is a break)
  - `week_start`: string (YYYY-MM-DD)
  - `methodology_version`: string
- `entities`: array of object
  - `id`: string
  - `slug`: string
  - `name`: string
  - `current_rank`: integer
- `points`: array of object
  - `week_start`: string (YYYY-MM-DD)
  - `entity_id`: string
  - `rank`: integer
  - `score`: number

**Statuses:** 200, 304, 400, 401, 403, 404, 429, 503.

```bash
curl -H "Authorization: Bearer $GENRANK_API_KEY" "https://www.genrank.com/api/v2/categories/services-health-dental/history?language=ko"
```

---

#### `GET /categories/{key}/graph`
Co-mention graph of the top entities and the domain-to-entity source flow over the last four weeks. National only.

| Parameter | In | Required | Meaning |
| :--- | :--- | :--- | :--- |
| `key` | path | yes | Category key (slug) |
| `language` | query | yes | `ko`, `en`, or `ja` |
| `nodes` | query | no | 5 to 100, default 50 |
| `min_answers` | query | no | Edges below this many shared answers are dropped; 1 to 50, default 2 |
| `domains` | query | no | 1 to 30, default 10 |

**Response `CategoryGraphResponse`:**
- `meta`: object
- `category`: object (`key`, `name_ko`, `name_en`, `name_ja`, `level`, `geo_mode`)
- `window`: object (`from_week`, `to_week`, `weeks`: 4)
- `nodes`: array of object (`id`, `slug`, `name`, `rank`, `answers`)
- `edges`: array of object (`a`, `b`, `answers`, `questions`, `surfaces`)
- `sources`: object
  - `domains`: array of object (`domain`, `type`, `answers`)
  - `entities`: array of object (`id`, `slug`, `name`, `rank`)
  - `links`: array of object (`domain`, `entity_id`, `answers`)

**Statuses:** 200, 304, 400, 401, 403, 404, 429, 503.

```bash
curl -H "Authorization: Bearer $GENRANK_API_KEY" "https://www.genrank.com/api/v2/categories/services-health-dental/graph?language=ko"
```

---

#### `GET /categories/{key}/matrix`
Mentions and trials per surface for the top entities of a category over the 4-week window; counts only. National only.

| Parameter | In | Required | Meaning |
| :--- | :--- | :--- | :--- |
| `key` | path | yes | Category key (slug) |
| `language` | query | yes | `ko`, `en`, or `ja` |
| `limit` | query | no | Entities, 1 to 50, default 15 |
| `pin` | query | no | An entity id or slug to keep as a row whatever its rank, marked `pinned`; repeat for more, up to 5. (2.6.0) |

**Response `CategoryMatrixResponse`:**
- `meta`: object
- `category`: object (`key`, `name_ko`, `name_en`, `name_ja`, `level`, `geo_mode`)
- `window`: object (`from_week`, `to_week`)
- `surfaces`: array of object (`model_id`, `name`, `role`: `scored` | `observed`, `weight`)
- `rows`: array of object
  - `id`: string
  - `slug`: string
  - `name`: string
  - `rank`: integer (null for a pinned entity not ranked in it)
  - `pinned`: boolean
  - `cells`: array of object (`model_id`, `trials`, `mentions`)
  - `total`: object (`trials`, `mentions`)

**Statuses:** 200, 304, 400, 401, 403, 404, 429, 503.

```bash
curl -H "Authorization: Bearer $GENRANK_API_KEY" "https://www.genrank.com/api/v2/categories/services-health-dental/matrix?language=ko"
```

---

#### `GET /categories/{key}/questions`
Questions of a category and its descendants; with `region_id`, that region's questions and their publish gates.

| Parameter | In | Required | Meaning |
| :--- | :--- | :--- | :--- |
| `key` | path | yes | Category key (slug) |
| `language` | query | yes | `ko`, `en`, or `ja` |
| `region_id` | query | no | The id or the slug of a region from `/regions` (the slug since 2.13.0). Scopes the call to that region of the regional index; omit for the national index. Unknown returns `400 UNKNOWN_REGION`. |
| `limit` | query | no | 1 to 200, default 100 |
| `offset` | query | no | Default 0 |

**Response `CategoryQuestionsResponse`:**
- `meta`: object
- `category`: object (`key`, `name_ko`, `name_en`, `name_ja`, `level`, `geo_mode`, `priority`, `t`)
- `questions`: array of object
  - `id`: string
  - `slug`: string
  - `text`: string
  - `intent`: `best` | `compare` | `choose` | `transactional`
  - `topic`: string
  - `region_id`: string
  - `status`: `active` | `retired`
  - `retired_at`: string
  - `replaced_by`: string
  - `rank`: object (`score`, `search_component`, `estimate_component`, `basis`: `none` | `search_only` | `estimate_only` | `combined`, `computed_at`)
  - `signals`: object (`naver_pc`, `naver_mobile`, `google`, `fetched_at`)
  - `estimates`: array of object (`model_id`, `rank`)
  - `first_measured_week`: string (YYYY-MM-DD)
  - `weeks_measured`: integer
  - `gate`: object (`published`: boolean, `entities`: integer, `models_agreeing`: integer, `weeks`: integer)
- `total`: integer

**Statuses:** 200, 304, 400, 401, 403, 404, 429, 503.

```bash
curl -H "Authorization: Bearer $GENRANK_API_KEY" "https://www.genrank.com/api/v2/categories/services-health-dental/questions?language=ko"
```

---

#### `GET /categories/{key}/citations`
Sources the answers of a category (and its descendants) cited in one week: domains with distinct answer, question and model counts, and each domain's most cited pages.

| Parameter | In | Required | Meaning |
| :--- | :--- | :--- | :--- |
| `key` | path | yes | Category key (slug) |
| `language` | query | yes | `ko`, `en`, or `ja` |
| `week` | query | no | Week start (Sunday, YYYY-MM-DD). Default: the latest week with citations for this category. |
| `limit` | query | no | Domains, 1 to 50, default 20 |
| `urls` | query | no | Pages per domain, 0 to 10, default 3 |

**Response `CategoryCitationsResponse`:**
- `meta`: object
- `category`: object (`key`, `name_ko`, `name_en`, `name_ja`, `level`, `geo_mode`)
- `week_start`: string (NULL when the category has no citations yet)
- `weeks`: array of string (Weeks with citation data for this category, newest first)
- `answers`: array of object (`model_id`, `asked`, `answers`, `cited_answers`)
- `types`: array of object
  - `type`: `portal` | `social` | `community` | `directory` | `shopping` | `media` | `reference` | `public` | `other`
  - `by_model`: array of object (`model_id`, `responses`, `questions`, `answers`)
- `domains`: array of object
  - `domain`: string
  - `type`: `portal` | `social` | `community` | `directory` | `shopping` | `media` | `reference` | `public` | `other`
  - `responses`: integer
  - `questions`: integer
  - `models`: integer
  - `by_model`: array of object (`model_id`, `responses`, `questions`, `answers`)
  - `urls`: array of object (`url`, `title`, `responses`)

**Statuses:** 200, 304, 400, 401, 403, 404, 429, 503.

```bash
curl -H "Authorization: Bearer $GENRANK_API_KEY" "https://www.genrank.com/api/v2/categories/services-health-dental/citations?language=ko"
```

---

### Entities

#### `GET /entities/search`
Find entities by name or alias (`q`) or website domain; with `region_id`, that region's entities join the national ones.

| Parameter | In | Required | Meaning |
| :--- | :--- | :--- | :--- |
| `q` | query | no | Name or alias, 2 to 100 characters, percent-encoded as UTF-8. `q` or `domain` is required. |
| `domain` | query | no | Website host, e.g. `example.com` |
| `language` | query | yes | `ko`, `en`, or `ja` |
| `region_id` | query | no | The id or the slug of a region from `/regions` (the slug since 2.13.0). |
| `limit` | query | no | 1 to 20, default 10 |

**Response `EntitySearchResponse`:**
- `meta`: object
- `entities`: array of object
  - `id`, `slug`, `name`, `type`, `aliases` (array of string), `website`, `region_id`, `parent_entity_id`
  - `categories`: array of object (`key`, `name_ko`, `name_en`, `name_ja`, `level`, `geo_mode`)
  - `score_summary`: object (`inclusion_rate_4w`, `trials_4w`, `mentions_4w`, `questions`)
  - `match`: object (`kind`: `exact` | `name` | `alias` | `sound` | `semantic` | `website` | `domain`, `score`)

**Statuses:** 200, 304, 400, 401, 403, 429, 503.

```bash
curl -H "Authorization: Bearer $GENRANK_API_KEY" "https://www.genrank.com/api/v2/entities/search?q=starbucks&language=ko"
```

---

#### `GET /entities/{id}`
Entity detail: categories, per-question and per-model 4-week numbers, peers, region and parent when regional.

| Parameter | In | Required | Meaning |
| :--- | :--- | :--- | :--- |
| `id` | path | yes | Entity id or slug |
| `language` | query | yes | `ko`, `en`, or `ja` |

**Response `EntityDetailResponse`:**
- `meta`: object
- `entity`: object
  - `id`, `slug`, `name`, `type`, `aliases`, `website`, `region_id`, `parent_entity_id`, `description`
  - `categories`: array of object (`key`, `name_ko`, `name_en`, `name_ja`, `level`, `geo_mode`)
  - `region`: object (`id`, `slug`, `level`: `sido` | `sigungu` | `district`, `parent_id`, `name_ko`, `name_en`, `name_ja`)
  - `parent`: object (`id`, `slug`, `name`)
  - `score_summary`: object (`inclusion_rate_4w`, `trials_4w`, `mentions_4w`, `questions`)
  - `site`: object (`host`, `cited_answers`, `reading`, `links`, `cited_pages`)
- `questions`: array of object (`slug`, `text`, `status`, `from_week`, `to_week`, `inclusion_rate_4w`, `mean_rank`, `models`: array of `{ model_id, trials, mentions, mean_rank, cited }`)
- `peers`: array of object (`id`, `slug`, `name`, `category_key`, `rank`, `inclusion_rate_4w`)

**Statuses:** 200, 301, 304, 400, 401, 403, 404, 410, 429, 503.

```bash
curl -H "Authorization: Bearer $GENRANK_API_KEY" "https://www.genrank.com/api/v2/entities/0dcec988-af33-4d25-aca3-f1f2023c14c5?language=ko"
```

---

#### `GET /entities/{id}/history`
Category rank per kept edition (a week for the Korean index, a month for the North American and Japanese ones), best current rank first.

| Parameter | In | Required | Meaning |
| :--- | :--- | :--- | :--- |
| `id` | path | yes | Entity id or slug |
| `language` | query | yes | `ko`, `en`, or `ja` |
| `weeks` | query | no | Kept editions, 1 to 104, default 26 |
| `categories` | query | no | 1 to 30, default 8 |

**Response `EntityHistoryResponse`:**
- `meta`: object
- `entity`: object (`id`, `slug`, `name`)
- `categories`: array of object
  - `category`: object (`key`, `name_ko`, `name_en`, `name_ja`, `level`, `geo_mode`)
  - `points`: array of object (`week_start`, `methodology_version`, `rank`, `total`)

**Statuses:** 200, 304, 400, 401, 403, 404, 429, 503.

```bash
curl -H "Authorization: Bearer $GENRANK_API_KEY" "https://www.genrank.com/api/v2/entities/0dcec988-af33-4d25-aca3-f1f2023c14c5/history?language=ko"
```

---

#### `GET /entities/{id}/graph`
Entities named alongside this one and the sources those answers cite, over the last four weeks.

| Parameter | In | Required | Meaning |
| :--- | :--- | :--- | :--- |
| `id` | path | yes | Entity id or slug |
| `language` | query | yes | `ko`, `en`, or `ja` |
| `scope` | query | no | `national` (default) or `regional` |
| `limit` | query | no | 1 to 100, default 30 |

**Response `EntityGraphResponse`:**
- `meta`: object
- `entity`: object (`id`, `slug`, `name`)
- `scope`: `national` | `regional`
- `window`: object (`to_week`, `weeks`: 4)
- `co_mentions`: array of object (`id`, `slug`, `name`, `answers`, `questions`, `surfaces`)
- `sources`: array of object (`domain`, `type`, `answers`, `questions`, `surfaces`)

**Statuses:** 200, 304, 400, 401, 403, 404, 429, 503.

```bash
curl -H "Authorization: Bearer $GENRANK_API_KEY" "https://www.genrank.com/api/v2/entities/0dcec988-af33-4d25-aca3-f1f2023c14c5/graph?language=ko"
```

---

#### `GET /entities/{id}/overview`
One call for an onboarding screen: detail, category ranks, top questions, co-mentions, sources, regions, 4-week trend, run status. Parts that fail are named in `partial`.

| Parameter | In | Required | Meaning |
| :--- | :--- | :--- | :--- |
| `id` | path | yes | Entity id or slug |
| `language` | query | yes | `ko`, `en`, or `ja` |
| `region_id` | query | no | The id or the slug of a region from `/regions` (the slug since 2.13.0). |

**Response `EntityOverviewResponse`:**
- `meta`: object
- `entity`: object (same as `GET /entities/{id}`)
- `categories`: array of object (`key`, `name_ko`, `name_en`, `name_ja`, `level`, `geo_mode`, `rank`, `total`, `score`, `mentions_4w`, `questions`)
- `questions`: array of object (Top ten by 4-week inclusion)
- `co_mentions`: array of object (`id`, `slug`, `name`, `answers`, `questions`, `surfaces`)
- `sources`: array of object (`domain`, `type`, `answers`, `questions`, `surfaces`)
- `regions`: array of object (`region_id`, `region_slug`, `category_key`, `question_id`, `rank`, `score`, `week_start`)
- `trend`: array of object (Last four kept editions in up to three categories)
- `runs`: array of object (`id`, `week_start`, `scope`, `language`, `trigger_type`, `status`, `questions_total`, `questions_completed`, `started_at`, `completed_at`, `routes`)
- `partial`: array of string (Parts that could not be read this time; they are empty, not absent)

**Statuses:** 200, 301, 304, 400, 401, 403, 404, 410, 429, 503.

```bash
curl -H "Authorization: Bearer $GENRANK_API_KEY" "https://www.genrank.com/api/v2/entities/0dcec988-af33-4d25-aca3-f1f2023c14c5/overview?language=ko"
```

---

### Questions

#### `GET /questions/{slug}/results`
One question: raw answers per model, entities, citations, 4-week cells. A regional slug carries its region; `region_id`, when given, must match.

| Parameter | In | Required | Meaning |
| :--- | :--- | :--- | :--- |
| `slug` | path | yes | Question slug |
| `language` | query | yes | `ko`, `en`, or `ja` |
| `region_id` | query | no | The id or the slug of a region from `/regions` |
| `week` | query | no | Week start (Sunday, YYYY-MM-DD). Default: latest completed week. |

**Response `QuestionResultsResponse`:**
- `question`: object (`id`, `slug`, `text`, `status`, `replaced_by`, `region_id`, `intent`, `topic`, `categories`)
- `week_start`: string (YYYY-MM-DD)
- `methodology_version`: string
- `models`: array of object (`model_id`, `name`, `provider`, `weight`, `web_search`, `collection`: `api` | `serp`)
- `responses`: array of object (`model_id`, `measured_at`, `week_start`, `route`: `direct` | `openrouter` | `batch`, `search_location`: null, `response_text`, `entities`, `citations`, `status`: `ok` | `empty` | `failed`)
- `cells_4w`: object (`from_week`, `to_week`, `cells`: array of `{ model_id, trials, mentions, mean_rank, cited, entity_id }`)
- `entities`: array of object (`id`, `slug`, `name`)
- `meta`: object

**Statuses:** 200, 304, 400, 401, 403, 404, 429, 503.

```bash
curl -H "Authorization: Bearer $GENRANK_API_KEY" "https://www.genrank.com/api/v2/questions/dental-network-brands-affordable/results?language=ko"
```

---

#### `GET /questions/{slug}/history`
Weekly history of a question for one entity or its top 10.

| Parameter | In | Required | Meaning |
| :--- | :--- | :--- | :--- |
| `slug` | path | yes | Question slug |
| `language` | query | yes | `ko`, `en`, or `ja` |
| `region_id` | query | no | The id or the slug of a region from `/regions` |
| `entity` | query | no | Entity id or slug |
| `weeks` | query | no | 1 to 104, default 26 |

**Response `QuestionHistoryResponse`:**
- `meta`: object
- `question`: object (`slug`, `status`)
- `entities`: array of object (`id`, `slug`, `name`)
- `points`: array of object (`week_start`, `entity_id`, `model_id`, `mentioned`, `rank`)

**Statuses:** 200, 304, 400, 401, 403, 404, 429, 503.

```bash
curl -H "Authorization: Bearer $GENRANK_API_KEY" "https://www.genrank.com/api/v2/questions/dental-network-brands-affordable/history?language=ko"
```

---

#### `GET /questions/results`
Latest results for up to 50 questions.

| Parameter | In | Required | Meaning |
| :--- | :--- | :--- | :--- |
| `slugs` | query | yes | Comma-separated question slugs, at most 50 |
| `language` | query | yes | `ko`, `en`, or `ja` |
| `region_id` | query | no | The id or the slug of a region from `/regions` |
| `updated_since` | query | no | ISO 8601 time. Questions not measured after it are listed in `unchanged`. |

**Response `BulkResultsResponse`:**
- `meta`: object
- `results`: array of object (same shape as `QuestionResultsResponse` without `meta`)
- `missing`: array of string
- `unchanged`: array of string (Slugs skipped because nothing was measured after `updated_since`)

**Statuses:** 200, 304, 400, 401, 403, 429, 503.

```bash
curl -H "Authorization: Bearer $GENRANK_API_KEY" "https://www.genrank.com/api/v2/questions/results?slugs=dental-network-brands-affordable,health-dental-best-implant-3&language=ko"
```

---

### Index

#### `GET /sources`
Sources across the whole index in one week, the figures of the public sources page (2.6.0).

| Parameter | In | Required | Meaning |
| :--- | :--- | :--- | :--- |
| `language` | query | yes | `ko`, `en`, or `ja` |
| `week` | query | no | Week start (Sunday, YYYY-MM-DD). |
| `scope` | query | no | `all` (default), `national`, or `regional` |
| `limit` | query | no | Domains, 1 to 100, default 50 |

**Response `SourcesResponse`:**
- `meta`: object
- `scope`: `national` | `regional` | `all`
- `week_start`: string
- `weeks`: array of string
- `surfaces`: array of object (`model_id`, `asked`, `answers`, `cited_answers`)
- `types`: array of object (`type`, `by_model`: array of `{ model_id, responses, questions, answers }`)
- `domains`: array of object (`domain`, `type`, `responses`, `questions`, `by_model`)

**Statuses:** 200, 304, 400, 401, 403, 429, 503.

```bash
curl -H "Authorization: Bearer $GENRANK_API_KEY" "https://www.genrank.com/api/v2/sources?language=ko"
```

---

#### `GET /models`
The panel in effect for an index: each surface's weight (0 to 1) and since when it has held it, then the surfaces that left.

| Parameter | In | Required | Meaning |
| :--- | :--- | :--- | :--- |
| `language` | query | yes | `ko`, `en`, or `ja` |
| `scope` | query | no | `national` (default) or `regional` |

**Response `ModelsResponse`:**
- `meta`: object
- `models`: array of object (`model_id`, `name`, `provider`, `weight`, `effective_from`, `web_search`, `collection`: `api` | `serp`)
- `retired`: array of object (`model_id`, `name`, `provider`, `retired_at`)

**Statuses:** 200, 304, 400, 401, 403, 429, 503.

```bash
curl -H "Authorization: Bearer $GENRANK_API_KEY" "https://www.genrank.com/api/v2/models?language=ko"
```

---

#### `GET /methodology`
Current and next methodology version.

| Parameter | In | Required | Meaning |
| :--- | :--- | :--- | :--- |
| `language` | query | no | `ko`, `en` or `ja`. Default `ko` |

**Response `MethodologyResponse`:**
- `meta`: object
- `current`: object (`version`, `effective_from`)
- `next`: object (`version`, `effective_from`, `announced`)
- `changelog`: array of object (`version`, `date`, `summary`)
- `question_rank_formula`: string
- `publish_gate`: string
- `url`: string

**Statuses:** 200, 304, 400, 401, 403, 429, 503.

```bash
curl -H "Authorization: Bearer $GENRANK_API_KEY" "https://www.genrank.com/api/v2/methodology?language=ko"
```

---

#### `GET /regions`
Regions and the `(leaf, region)` pairs measured in each whose question can be read, with the publish gate of each pair.

| Parameter | In | Required | Meaning |
| :--- | :--- | :--- | :--- |
| `language` | query | yes | `ko`, `en`, or `ja` |

**Response `RegionsResponse`:**
- `meta`: object
- `regions`: array of object (`id`, `slug`, `level`: `sido` | `sigungu` | `district`, `parent_id`, `name_ko`, `name_en`, `name_ja`, `aliases`, `leaves`: array of `{ key, published, weeks_measured }`)

**Statuses:** 200, 304, 400, 401, 403, 429, 503.

```bash
curl -H "Authorization: Bearer $GENRANK_API_KEY" "https://www.genrank.com/api/v2/regions?language=ko"
```

---

#### `GET /runs`
Run status per week.

| Parameter | In | Required | Meaning |
| :--- | :--- | :--- | :--- |
| `language` | query | yes | `ko`, `en`, or `ja` |
| `scope` | query | no | `national` (default) or `regional` |
| `weeks` | query | no | 1 to 26, default 4 |

**Response `RunsResponse`:**
- `meta`: object
- `runs`: array of object (`id`, `week_start`, `scope`, `language`, `trigger_type`, `status`: `running` | `completed` | `failed`, `questions_total`, `questions_completed`, `started_at`, `completed_at`, `routes`: `{ batch, direct, openrouter }`)

**Statuses:** 200, 304, 400, 401, 403, 429, 503.

```bash
curl -H "Authorization: Bearer $GENRANK_API_KEY" "https://www.genrank.com/api/v2/runs?language=ko"
```

---

## Authentication

Every route needs `Authorization: Bearer grk_…`. Any account that signs in with Google issues a key at https://www.genrank.com/api-key, at no charge and without applying (the Korean-language page confirms a mobile number by text message first). It reads every route in this document. It allows 10 requests a minute, 100 a day and 1,000 a month, and there is one per account: issuing a new one stops the one before within a minute, and the counts of the day and the month carry over to the new key. The rules of use are on that page and in the Terms of Service, section 3.

No key is sold and no call is charged for. A key is shown once and only its hash is stored. A stopped key answers `401` within 60 seconds on every server.

Call the API from a server. There are no CORS headers, so a browser cannot call it directly, and a key placed in a page would be public.

---

## Limits and quotas

A key has a per-minute limit, a daily quota and a monthly quota (the KST calendar day and month).
- **Standard key:** 10 a minute, 100 a day, 1,000 a month.
- **Hackathon development track key:** 30 a minute, 1,000 a day and 10,000 a month through 19 January 2027 (KST); on Sundays (KST), minute and day limits revert to usual ones while monthly stays raised.

| Header | Meaning |
| :--- | :--- |
| `X-RateLimit-Limit` | Requests allowed per minute for this key |
| `X-RateLimit-Remaining` | Requests left in the current minute |
| `X-RateLimit-Reset` | Unix time (seconds) when the minute window rolls over |
| `X-Quota-Limit`, `X-Quota-Remaining` | Daily quota and what is left of it today |
| `X-Quota-Month-Limit`, `X-Quota-Month-Remaining` | Monthly quota and what is left of it this month |
| `Retry-After` | On 429 and 503: seconds to wait |
| `X-GenRank-Stale` | Only on a read the index did not answer in time: ISO 8601 UTC timestamp of cached answer |

**429 Response body example:**
```json
{
  "error": "Too many requests this minute: this key allows 10 a minute. Wait 23 seconds before the next request (Retry-After). ...",
  "code": "RATE_LIMITED",
  "retry_after_seconds": 23,
  "retry_at": "2026-12-21T03:12:00.000Z",
  "limits": { "per_minute": 10, "per_day": 100, "per_month": 1000 },
  "remaining": { "day": 58, "month": 942 },
  "docs": "https://www.genrank.com/api/v2/docs.md#limits-and-quotas"
}
```

---

## Caching and freshness

Responses are `Cache-Control: private, max-age=60` with `Vary: Authorization` and a strong `ETag`. Send `If-None-Match` with the last ETag to receive `304` when nothing changed; the ETag ignores `meta.generated_at`, so it is stable between runs.

The server caches each answer for 5 minutes (`/runs`: 60 seconds) and drops its cache when a run completes. When the index does not answer a read in time, the server sends the last answer it computed for the same request instead of `503`, with `X-GenRank-Stale` set to the moment that answer was computed. A kept answer older than 30 days is not sent.

---

## Errors

The body is always `{ "error": "<message>", "code": "<CODE>" }`.

| Status | Code | Meaning |
| :--- | :--- | :--- |
| `400` | `VALIDATION_ERROR` | A parameter is missing or malformed; the message says which |
| `400` | `UNKNOWN_REGION` | `region_id` is well formed but is not the id or slug of an active region |
| `401` | `UNAUTHORIZED` | No key, invalid header, unknown key, or stopped/replaced/expired key |
| `403` | `FORBIDDEN` | The key may not call this route |
| `404` | `NOT_FOUND` | No such entity, question or category in this language |
| `404` | `WEEK_NOT_MEASURED` | Nothing was measured for that week; omit `week` for the latest |
| `410` | `GONE` | The entity was removed from the index |
| `429` | `RATE_LIMITED` | Over the per-minute limit; wait `Retry-After` seconds |
| `429` | `QUOTA_EXCEEDED` | Over the daily or the monthly quota |
| `500` | `INTERNAL_ERROR` | A bug on our side; the request was fine |
| `503` | `UNAVAILABLE` | The index or the key store did not answer in time |

A `301` on an entity route means the entity was merged: the body carries `redirected_to: { id, slug }` and `Location` points at the keeper.

---

## Conventions

- **One language per index.** `language` is required on every data route (`/methodology` defaults to `ko`): `ko` (Korean), `en` (North American), `ja` (Japanese).
- **Weeks.** A GenRank.com week starts Sunday 00:00 KST (`YYYY-MM-DD`).
- **Methodology version.** Rows of different major versions (3.x and 4.x) are not comparable; minor versions are.
- **Scores and ranks.** `rank` is the integer position. `score` is the unbounded weighted sum behind it.
- **Identifiers.** Entities and questions have a stable `slug` and an `id`; categories have a `key`.
- **Regional index.** Every index has one. Pass `region_id` (id or slug) to scope a question or entity route to that region.
- **Editions.** Korean is weekly; North American and Japanese are monthly.
- **Windows.** `cells_4w` and the matrix cover the last four weeks for weekly Korean index, or the latest run for monthly ones.
- **Sources per surface.** Share is `responses / answers`.
- **Pagination.** List routes take `limit` and `offset` and return `total`.

---

## Licence and attribution

GenRank.com Data is free for lookup, research, journalism, education, business analysis and use in your own products, services and client reports, paid ones included, under the Terms of Service, section 3 (https://www.genrank.com/terms#data-license).
- **Attribution line:** `"Source: GenRank.com"`

---

## Request records

Every request made with a key is recorded (path, query parameters, key, time, daily-salted IP hash) and deleted after 12 months.

---

## Changelog

- **2026-12-22, 2.13.1.** Performance fixes on large category questions/history reads; UTF-8 validation on `q` query params.
- **2026-12-22, 2.13.0.** Full Japanese index support (`language=ja`); `region_id` accepts slugs; enhanced error messages.
- **2026-12-21, 2.12.1.** Proper domain handling for second-level suffixes (e.g., `ac.jp`).
- **2026-12-21, 2.12.0.** Added `entity.site` (`reading`, `links`, `cited_pages`, `cited_answers`) to entity detail/overview.
- **2026-12-20, 2.11.2.** Enhanced 429 error bodies; hackathon rate limit increased to 30/min.
- **2026-12-16, 2.11.1.** SMS verification on Korean site for key issuance.
- **2026-12-15, 2.11.0.** Monthly quota (1,000/month) added; commercial use allowed with attribution.
- **2026-12-15, 2.10.2.** Unified document URLs without locale prefixes.
- **2026-12-15, 2.10.1.** Simplified attribution requirement to `"Source: GenRank.com"`.
- **2026-12-14, 2.10.0.** Self-service free API keys launched.
- **2026-12-06, 2.9.6.** Methodology 7.1 (entity resolution spacing & regional prefix handling).
- **2026-12-03, 2.9.5.** Kept monthly editions for North American and Japanese indexes.
- **2026-12-01, 2.9.4.** Unified methodology version 7.0 across all three indexes.
- **2026-12-01, 2.9.3.** Yahoo! JAPAN retired from Japanese panel (methodology 6.2).
- **2026-11-30, 2.9.2.** Panel updates for Japanese (6.1) and Korean (4.4) indexes.
- **2026-11-25, 2.9.1.** `/regions` only lists readable pairs; versioned server caching.
- **2026-11-24, 2.9.0.** Added `mentions_4w` and `questions` to categories in entity overview.
- **2026-11-15, 2.8.0.** Stale cache fallback (`X-GenRank-Stale`) added.
- **2026-11-08, 2.6.0.** Sources per surface added to citations; new `GET /sources` endpoint.
- **2026-10-28, 2.3.1.** Redirect and translation URL normalization for citations.
- **2026-10-28, 2.3.0.** Faster `/entities/search` prefix matching.
- **2026-10-28, 2.2.0.** Sound and semantic matching in entity search.
- **2026-10-28, 2.1.2.** Source classification rule updates.
- **2026-10-28, 2.1.1.** `/models` panel weights updated per language index.
- **2026-10-28, 2.1.0.** Category, entity graph/overview, regions, and quota endpoints added.
- **2026-10-20, 2.0.0.** First release of the read API v2.

---

## Contact

hello@genrank.com. Corrections are free and published (https://www.genrank.com/governance#corrections).