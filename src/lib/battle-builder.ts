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

/**
 * GenRank model weight -> initial swarm unit count.
 * Formula: 20 + Math.round(weight * 120)
 */
export function calculateUnitCount(weight: number): number {
  const safeWeight = Number.isFinite(weight) && weight > 0 ? weight : 0.15;
  return 20 + Math.round(safeWeight * 120);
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
      unitCount: calculateUnitCount(model.weight),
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
