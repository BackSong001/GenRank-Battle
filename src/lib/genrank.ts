import featuredData from "@/data/featured-questions.json";
import { buildSixAiBattle } from "./battle-builder";
import type {
  BattlePayload,
  FeaturedQuestion,
  GenRankModel,
  GenRankQuestionResults,
  LanguageCode,
  RegionSummary,
} from "./genrank-types";

const BASE_URL = "https://www.genrank.com/api/v2";
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour (Korean index updates weekly)

interface CacheEntry<T> {
  data: T;
  etag?: string;
  expiresAt: number;
}

const memoryCache = new Map<string, CacheEntry<unknown>>();

export class GenRankApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function isValidLanguage(value: string | null): value is LanguageCode {
  return value === "ko" || value === "en" || value === "ja";
}

function getApiKey(): string | null {
  const key = process.env.GENRANKAPI_KEY?.trim();
  return key && key.length > 0 ? key : null;
}

async function fetchGenRank<T>(
  path: string
): Promise<{ data: T; cacheStatus: "live" | "cache" | "stale" }> {
  const now = Date.now();
  const cached = memoryCache.get(path) as CacheEntry<T> | undefined;

  if (cached && cached.expiresAt > now) {
    return { data: cached.data, cacheStatus: "cache" };
  }

  const key = getApiKey();
  if (!key) {
    if (cached) return { data: cached.data, cacheStatus: "stale" };
    throw new GenRankApiError(
      "GENRANKAPI_KEY is not configured on the server.",
      503,
      "MISSING_API_KEY"
    );
  }

  const headers: Record<string, string> = {
    Authorization: `Bearer ${key}`,
  };
  if (cached?.etag) {
    headers["If-None-Match"] = cached.etag;
  }

  try {
    const res = await fetch(`${BASE_URL}${path}`, {
      headers,
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });

    if (res.status === 304 && cached) {
      cached.expiresAt = now + CACHE_TTL_MS;
      return { data: cached.data, cacheStatus: "cache" };
    }

    if (!res.ok) {
      // Fall back to stale cache on rate limit or transient server outage
      if ((res.status === 429 || res.status >= 500) && cached) {
        return { data: cached.data, cacheStatus: "stale" };
      }

      let code = "UPSTREAM_ERROR";
      let msg = `GenRank API error (${res.status})`;
      try {
        const errBody = (await res.json()) as { error?: string; code?: string };
        if (errBody.code) code = errBody.code;
        if (errBody.error) msg = errBody.error;
      } catch {
        // Ignore invalid JSON body
      }
      throw new GenRankApiError(msg, res.status, code);
    }

    const data = (await res.json()) as T;
    const etag = res.headers.get("etag") ?? undefined;
    memoryCache.set(path, {
      data,
      etag,
      expiresAt: now + CACHE_TTL_MS,
    });
    return { data, cacheStatus: "live" };
  } catch (err) {
    if (err instanceof GenRankApiError) throw err;
    if (cached) return { data: cached.data, cacheStatus: "stale" };
    throw new GenRankApiError(
      err instanceof Error ? err.message : "Network error",
      503,
      "UPSTREAM_UNAVAILABLE"
    );
  }
}

export function getFeaturedQuestions(lang: LanguageCode): FeaturedQuestion[] {
  const table = featuredData.questions as Record<LanguageCode, FeaturedQuestion[]>;
  return table[lang] ?? table.ko;
}

export async function getModels(lang: LanguageCode): Promise<GenRankModel[]> {
  const { data } = await fetchGenRank<{ models?: GenRankModel[] }>(
    `/models?language=${encodeURIComponent(lang)}`
  );
  return data.models ?? [];
}

export async function getRegions(lang: LanguageCode): Promise<RegionSummary[]> {
  interface RawRegion {
    id: string;
    slug: string;
    name_ko: string;
    name_en: string;
    name_ja: string;
    level: string;
    leaves?: unknown[];
  }
  const { data } = await fetchGenRank<{ regions?: RawRegion[] }>(
    `/regions?language=${encodeURIComponent(lang)}`
  );
  return (data.regions ?? [])
    .filter((r) => (r.leaves?.length ?? 0) > 0)
    .map((r) => ({
      id: r.id,
      slug: r.slug,
      name_ko: r.name_ko,
      name_en: r.name_en,
      name_ja: r.name_ja,
      level: r.level,
      leafCount: r.leaves?.length ?? 0,
    }))
    .slice(0, 60);
}

export async function searchQuestions(
  query: string,
  lang: LanguageCode,
  regionSlug?: string
): Promise<FeaturedQuestion[]> {
  interface RawCategory {
    key: string;
    name_ko: string;
    name_en: string;
    name_ja: string | null;
    questions: number;
    regional_questions?: number;
  }
  interface RawQuestion {
    slug: string;
    text: string;
    status: string;
  }

  const { data: catData } = await fetchGenRank<{ categories?: RawCategory[] }>(
    `/categories?language=${encodeURIComponent(lang)}&q=${encodeURIComponent(query)}&limit=5`
  );

  const cats = (catData.categories ?? [])
    .filter((c) => (regionSlug ? (c.regional_questions ?? 0) > 0 || c.questions > 0 : c.questions > 0))
    .slice(0, 3);

  const questionLists = await Promise.all(
    cats.map(async (c) => {
      const regionParam = regionSlug
        ? `&region_id=${encodeURIComponent(regionSlug)}`
        : "";
      const { data: qData } = await fetchGenRank<{ questions?: RawQuestion[] }>(
        `/categories/${encodeURIComponent(c.key)}/questions?language=${encodeURIComponent(lang)}${regionParam}&limit=6`
      );
      const catName =
        lang === "en"
          ? c.name_en
          : lang === "ja"
            ? c.name_ja || c.name_ko
            : c.name_ko;
      return (qData.questions ?? [])
        .filter((q) => q.status === "active")
        .map((q) => ({
          slug: q.slug,
          text: q.text,
          category: catName,
          categoryKey: c.key,
        }));
    })
  );

  const seen = new Set<string>();
  const results: FeaturedQuestion[] = [];
  for (const list of questionLists) {
    for (const q of list) {
      if (seen.has(q.slug)) continue;
      seen.add(q.slug);
      results.push(q);
      if (results.length >= 12) return results;
    }
  }
  return results;
}

export async function getBattleBySlug(
  slug: string,
  lang: LanguageCode,
  regionSlug?: string
): Promise<BattlePayload> {
  const regionParam = regionSlug
    ? `&region_id=${encodeURIComponent(regionSlug)}`
    : "";

  try {
    const [resultsRes, models] = await Promise.all([
      fetchGenRank<GenRankQuestionResults>(
        `/questions/${encodeURIComponent(slug)}/results?language=${encodeURIComponent(lang)}${regionParam}`
      ),
      getModels(lang).catch(() => [] as GenRankModel[]),
    ]);
    return buildSixAiBattle(
      resultsRes.data,
      models,
      lang,
      resultsRes.cacheStatus
    );
  } catch (err) {
    // Graceful snapshot fallback for default featured question when API key is missing or temporarily unavailable
    const fallback = featuredData.fallbackSnapshot as unknown as GenRankQuestionResults;
    if (fallback && (slug === fallback.question.slug || err instanceof GenRankApiError && err.code === "MISSING_API_KEY")) {
      return buildSixAiBattle(fallback, fallback.models, lang, "snapshot");
    }
    throw err;
  }
}
