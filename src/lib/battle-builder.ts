import colorsConfig from "@/data/colors.json";
import type {
  AiFaction,
  BattlePayload,
  GenRankModel,
  GenRankQuestionResults,
  LanguageCode,
  MatchupOutcome,
} from "./genrank-types";

interface ModelVisual {
  shortName: string;
  monogram: string;
  color: string;
}

const modelColors = colorsConfig.models as Record<string, string>;

const MODEL_VISUALS: Record<string, ModelVisual> = {
  "openai/gpt-6-luna": { shortName: "GPT-6", monogram: "GP", color: modelColors["openai/gpt-6-luna"] ?? "#10A37F" },
  "serpapi/naver-ai-overview": { shortName: "Naver AI", monogram: "NB", color: modelColors["serpapi/naver-ai-overview"] ?? "#03C75A" },
  "anthropic/claude-haiku-5.5": { shortName: "Claude", monogram: "CL", color: modelColors["anthropic/claude-haiku-5.5"] ?? "#D97757" },
  "google/gemini-3.5-flash-lite": { shortName: "Gemini", monogram: "GM", color: modelColors["google/gemini-3.5-flash-lite"] ?? "#2563EB" },
  "serpapi/google-ai-overview": { shortName: "Google AI", monogram: "GA", color: modelColors["serpapi/google-ai-overview"] ?? "#EA4335" },
  "serpapi/naver-ai-mode": { shortName: "Naver Tab", monogram: "NT", color: modelColors["serpapi/naver-ai-mode"] ?? "#7C3AED" },
};

const FALLBACK_COLORS = [
  "#10B981",
  "#22C55E",
  "#F97316",
  "#3B82F6",
  "#EAB308",
  "#A855F7",
];

export const DEFAULT_UNIT_COUNT = 40;
export const MIN_UNIT_COUNT = 10;
export const MAX_TOTAL_UNITS = 300;

const GENRANK_LOCALE_MAP: Record<LanguageCode, string> = {
  ko: "ko-kr",
  en: "en-us",
  ja: "ja-jp",
};

/**
 * Build the direct GenRank.com question page URL for a given slug and language.
 */
export function getGenRankQuestionUrl(
  slug: string,
  language: LanguageCode = "ko"
): string {
  const locale = GENRANK_LOCALE_MAP[language] ?? "ko-kr";
  return `https://www.genrank.com/${locale}/q/${encodeURIComponent(slug)}`;
}

/**
 * Unified default unit count (40 per AI).
 * Optional custom count is clamped to >= MIN_UNIT_COUNT.
 */
export function calculateUnitCount(customCount?: number): number {
  if (typeof customCount === "number" && Number.isFinite(customCount)) {
    return Math.max(MIN_UNIT_COUNT, Math.round(customCount));
  }
  return DEFAULT_UNIT_COUNT;
}

/**
 * Rotate factions to genuinely change matchups while keeping index 0 anchored.
 * Rotating all N positions together preserves cyclic distances (b - a mod N);
 * anchoring slot 0 and shifting slots 1..N-1 produces a fresh matchup every click.
 */
export function rotateFactions(
  factions: AiFaction[],
  steps = 1
): AiFaction[] {
  const n = factions.length;
  if (n <= 2) return factions;
  const ringLen = n - 1;
  const shift = ((steps % ringLen) + ringLen) % ringLen;
  if (shift === 0) return factions;

  const rest = factions.slice(1);
  const rotatedRest = rest.map((_, i) => rest[(i - shift + ringLen) % ringLen]);
  const rotated = [factions[0], ...rotatedRest];

  return rotated.map((f, index) => {
    const winsAgainst: number[] = [];
    const losesAgainst: number[] = [];
    const drawsAgainst: number[] = [];
    for (let other = 0; other < n; other++) {
      const outcome = resolveMatchup(index, other, n);
      if (outcome === "win") winsAgainst.push(other);
      else if (outcome === "lose") losesAgainst.push(other);
      else if (outcome === "draw") drawsAgainst.push(other);
    }
    return { ...f, index, winsAgainst, losesAgainst, drawsAgainst };
  });
}

/**
 * Validate and normalize custom unit counts per faction.
 * Guarantees each AI >= MIN_UNIT_COUNT and total <= MAX_TOTAL_UNITS.
 */
export function validateCustomUnitCounts(
  factions: AiFaction[],
  countsByModelId: Record<string, number>
): { valid: boolean; total: number; counts: Record<string, number>; error: string | null } {
  const counts: Record<string, number> = {};
  let total = 0;
  let hasUnderMin = false;

  for (const f of factions) {
    const raw = countsByModelId[f.modelId];
    const val = Number.isFinite(raw) ? Math.round(raw) : DEFAULT_UNIT_COUNT;
    if (val < MIN_UNIT_COUNT) hasUnderMin = true;
    counts[f.modelId] = val;
    total += val;
  }

  if (hasUnderMin) {
    return {
      valid: false,
      total,
      counts,
      error: `각 AI 유닛 수는 최소 ${MIN_UNIT_COUNT}개 이상이어야 합니다.`,
    };
  }
  if (total > MAX_TOTAL_UNITS) {
    return {
      valid: false,
      total,
      counts,
      error: `전체 유닛 합계는 최대 ${MAX_TOTAL_UNITS}개까지만 가능합니다. (현재 ${total}개)`,
    };
  }
  return { valid: true, total, counts, error: null };
}

export function applyCustomUnitCounts(
  factions: AiFaction[],
  countsByModelId: Record<string, number>
): AiFaction[] {
  const check = validateCustomUnitCounts(factions, countsByModelId);
  if (!check.valid) return factions;
  return factions.map((f) => ({
    ...f,
    unitCount: check.counts[f.modelId] ?? DEFAULT_UNIT_COUNT,
  }));
}

/**
 * Symmetric cyclic matchup resolver.
 * For N = 6: each faction beats the next 2 (+1, +2), loses to the previous 2 (+4, +5),
 * and draws (elastic bounce, no conversion) against the opposite (+3).
 */
export function resolveMatchup(
  teamA: number,
  teamB: number,
  teamCount: number
): MatchupOutcome {
  if (teamA === teamB) return "same";
  if (teamCount <= 1) return "draw";

  const diff = (teamB - teamA + teamCount) % teamCount;
  const half = Math.floor((teamCount - 1) / 2);

  if (diff >= 1 && diff <= half) return "win";
  if (diff >= teamCount - half && diff <= teamCount - 1) return "lose";
  return "draw";
}

function getVisual(model: GenRankModel, index: number): ModelVisual {
  const mapped = MODEL_VISUALS[model.model_id];
  if (mapped) return mapped;

  const shortName = model.name.split(/\s+/).slice(0, 2).join(" ");
  const monogram = model.name
    .replace(/[^A-Za-z0-9가-힣]/g, "")
    .slice(0, 2)
    .toUpperCase() || `A${index + 1}`;
  return {
    shortName,
    monogram,
    color: FALLBACK_COLORS[index % FALLBACK_COLORS.length],
  };
}

function extractTopAnswer(
  entities: GenRankQuestionResults["responses"][number]["entities"],
  responseText: string | null
): string {
  if (entities && entities.length > 0) {
    const sorted = [...entities].sort(
      (a, b) => (a.rank ?? 999) - (b.rank ?? 999)
    );
    return sorted[0].name;
  }
  if (!responseText) return "응답 없음";
  const cleaned = responseText
    .replace(/\*\*/g, "")
    .replace(/^#+\s*/gm, "")
    .replace(/\s+/g, " ")
    .trim();
  const firstSentence = cleaned.split(/[.!?。]\s*/)[0] || cleaned;
  return firstSentence.length > 42
    ? `${firstSentence.slice(0, 42)}…`
    : firstSentence;
}

export function buildSixAiBattle(
  results: GenRankQuestionResults,
  modelsFromApi: GenRankModel[],
  language: LanguageCode,
  source: BattlePayload["source"] = "live"
): BattlePayload {
  const modelMap = new Map<string, GenRankModel>();
  for (const m of modelsFromApi) modelMap.set(m.model_id, m);
  for (const m of results.models ?? []) {
    if (!modelMap.has(m.model_id)) modelMap.set(m.model_id, m);
  }

  const validResponses = (results.responses ?? []).filter(
    (r) => r.status === "ok" && (r.response_text || r.entities.length > 0)
  );

  // Order factions by descending model weight for consistent hexagon placement
  const sorted = validResponses
    .map((resp) => {
      const model =
        modelMap.get(resp.model_id) ??
        ({
          model_id: resp.model_id,
          name: resp.model_id.split("/").pop() ?? resp.model_id,
          provider: resp.model_id.split("/")[0] ?? "AI",
          weight: 0.15,
        } satisfies GenRankModel);
      return { resp, model };
    })
    .sort((a, b) => b.model.weight - a.model.weight)
    .slice(0, 6);

  const count = sorted.length;

  const factions: AiFaction[] = sorted.map(({ resp, model }, index) => {
    const visual = getVisual(model, index);
    const winsAgainst: number[] = [];
    const losesAgainst: number[] = [];
    const drawsAgainst: number[] = [];

    for (let other = 0; other < count; other++) {
      const outcome = resolveMatchup(index, other, count);
      if (outcome === "win") winsAgainst.push(other);
      else if (outcome === "lose") losesAgainst.push(other);
      else if (outcome === "draw") drawsAgainst.push(other);
    }

    const sortedEntities = [...(resp.entities ?? [])].sort(
      (a, b) => (a.rank ?? 999) - (b.rank ?? 999)
    );

    return {
      index,
      modelId: model.model_id,
      name: model.name,
      shortName: visual.shortName,
      monogram: visual.monogram,
      provider: model.provider,
      color: visual.color,
      weight: model.weight,
      unitCount: calculateUnitCount(),
      topAnswer: extractTopAnswer(sortedEntities, resp.response_text),
      responseText: resp.response_text ?? "",
      entities: sortedEntities.slice(0, 10),
      citations: (resp.citations ?? []).slice(0, 6),
      winsAgainst,
      losesAgainst,
      drawsAgainst,
    };
  });

  const totalUnits = factions.reduce((sum, f) => sum + f.unitCount, 0);

  return {
    question: {
      slug: results.question.slug,
      text: results.question.text,
      weekStart: results.week_start,
      language,
      regionId: results.question.region_id ?? null,
    },
    factions,
    totalUnits,
    source,
  };
}

export interface AggregateBreakdownItem {
  modelId: string;
  modelName: string;
  shortName: string;
  color: string;
  weight: number;
  rank: number;
  rankPoints: number;
  contribution: number;
}

export interface AggregateRankingItem {
  rank: number;
  id: string;
  name: string;
  totalScore: number;
  mentionCount: number;
  totalModels: number;
  breakdown: AggregateBreakdownItem[];
}

/**
 * Aggregate all AI factions' ranked entities into a unified Top 10 leaderboard.
 * Formula per AI mention: rankPoints = max(1, 11 - rank), contribution = rankPoints * weight.
 */
export function buildAggregateRankings(
  factions: AiFaction[],
  limit = 10
): AggregateRankingItem[] {
  const map = new Map<
    string,
    {
      id: string;
      name: string;
      totalScore: number;
      breakdown: AggregateBreakdownItem[];
    }
  >();

  for (const faction of factions) {
    const seenInModel = new Set<string>();
    for (const ent of faction.entities) {
      const key = (ent.slug || ent.id || ent.name).trim().toLowerCase();
      if (!key || seenInModel.has(key)) continue;
      seenInModel.add(key);

      const rank = ent.rank && ent.rank > 0 ? ent.rank : 10;
      const rankPoints = Math.max(1, 11 - rank);
      const contribution = Number((rankPoints * faction.weight).toFixed(3));

      const existing = map.get(key);
      const entry: AggregateBreakdownItem = {
        modelId: faction.modelId,
        modelName: faction.name,
        shortName: faction.shortName,
        color: faction.color,
        weight: faction.weight,
        rank,
        rankPoints,
        contribution,
      };

      if (existing) {
        existing.totalScore += contribution;
        existing.breakdown.push(entry);
      } else {
        map.set(key, {
          id: ent.id || key,
          name: ent.name,
          totalScore: contribution,
          breakdown: [entry],
        });
      }
    }
  }

  return Array.from(map.values())
    .sort((a, b) => {
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      return b.breakdown.length - a.breakdown.length;
    })
    .slice(0, limit)
    .map((item, idx) => ({
      rank: idx + 1,
      id: item.id,
      name: item.name,
      totalScore: Number(item.totalScore.toFixed(2)),
      mentionCount: item.breakdown.length,
      totalModels: factions.length,
      breakdown: item.breakdown.sort((a, b) => b.contribution - a.contribution),
    }));
}

export interface TopPickGroup {
  answer: string;
  count: number;
  models: string[];
}

export interface SoloEntityPick {
  name: string;
  modelShortName: string;
  rank: number;
}

export interface BattleDataInsights {
  totalModels: number;
  distinctTopAnswers: number;
  topPickGroups: TopPickGroup[];
  consensusRatio: number;
  totalUniqueEntities: number;
  sharedByAllCount: number;
  soloEntityCount: number;
  soloEntities: SoloEntityPick[];
  totalCitations: number;
  modelsWithoutCitations: number;
  topCitedDomains: { domain: string; count: number }[];
  consensusTop1: AggregateRankingItem | null;
}

/**
 * Compute concrete, verifiable facts directly from the 6-AI GenRank API response:
 * top-1 split, unanimous overlap, solo (single-AI) picks, and citation domain concentration.
 */
export function analyzeBattleInsights(factions: AiFaction[]): BattleDataInsights {
  const totalModels = factions.length;

  // 1. Top-1 answer split
  const topMap = new Map<string, { answer: string; models: string[] }>();
  for (const f of factions) {
    const label = f.topAnswer.trim();
    const key = label.toLowerCase();
    const existing = topMap.get(key);
    if (existing) {
      existing.models.push(f.shortName);
    } else {
      topMap.set(key, { answer: label, models: [f.shortName] });
    }
  }
  const topPickGroups: TopPickGroup[] = Array.from(topMap.values())
    .map((g) => ({ answer: g.answer, count: g.models.length, models: g.models }))
    .sort((a, b) => b.count - a.count);

  const highestTopCount = topPickGroups[0]?.count ?? 0;
  const consensusRatio =
    totalModels > 0 ? Math.round((highestTopCount / totalModels) * 100) : 0;

  // 2. Entity overlap & solo picks (entities recommended by only 1 AI)
  const entityMap = new Map<
    string,
    { name: string; mentions: { modelShortName: string; rank: number }[] }
  >();
  for (const f of factions) {
    const seen = new Set<string>();
    for (const ent of f.entities) {
      const key = (ent.slug || ent.id || ent.name).trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      const rank = ent.rank && ent.rank > 0 ? ent.rank : 10;
      const existing = entityMap.get(key);
      if (existing) {
        existing.mentions.push({ modelShortName: f.shortName, rank });
      } else {
        entityMap.set(key, {
          name: ent.name,
          mentions: [{ modelShortName: f.shortName, rank }],
        });
      }
    }
  }

  let sharedByAllCount = 0;
  const allSolo: SoloEntityPick[] = [];
  for (const entry of entityMap.values()) {
    if (totalModels > 0 && entry.mentions.length >= totalModels) {
      sharedByAllCount++;
    }
    if (entry.mentions.length === 1) {
      allSolo.push({
        name: entry.name,
        modelShortName: entry.mentions[0].modelShortName,
        rank: entry.mentions[0].rank,
      });
    }
  }
  allSolo.sort((a, b) => a.rank - b.rank);

  // 3. Citation concentration & missing citations
  const domainCounts = new Map<string, number>();
  let totalCitations = 0;
  let modelsWithoutCitations = 0;
  for (const f of factions) {
    if (f.citations.length === 0) {
      modelsWithoutCitations++;
      continue;
    }
    for (const cit of f.citations) {
      totalCitations++;
      const domain = cit.domain.trim().toLowerCase();
      if (!domain) continue;
      domainCounts.set(domain, (domainCounts.get(domain) ?? 0) + 1);
    }
  }
  const topCitedDomains = Array.from(domainCounts.entries())
    .map(([domain, count]) => ({ domain, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const consensusTop1 = buildAggregateRankings(factions, 1)[0] ?? null;

  return {
    totalModels,
    distinctTopAnswers: topPickGroups.length,
    topPickGroups,
    consensusRatio,
    totalUniqueEntities: entityMap.size,
    sharedByAllCount,
    soloEntityCount: allSolo.length,
    soloEntities: allSolo.slice(0, 6),
    totalCitations,
    modelsWithoutCitations,
    topCitedDomains,
    consensusTop1,
  };
}
