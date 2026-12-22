export type LanguageCode = "ko" | "en" | "ja";

export interface FeaturedQuestion {
  slug: string;
  text: string;
  category: string;
  categoryKey: string;
}

export interface GenRankModel {
  model_id: string;
  name: string;
  provider: string;
  weight: number;
  web_search?: boolean;
  collection?: "api" | "serp";
}

export interface GenRankEntityRef {
  id: string;
  slug: string;
  name: string;
  rank?: number;
  role?: string;
}

export interface GenRankCitation {
  url: string;
  domain: string;
  title: string;
  type?: string;
}

export interface GenRankModelResponse {
  model_id: string;
  measured_at?: string;
  week_start?: string;
  response_text: string | null;
  entities: GenRankEntityRef[];
  citations: GenRankCitation[];
  status: "ok" | "empty" | "failed";
}

export interface GenRankQuestionResults {
  question: {
    id: string;
    slug: string;
    text: string;
    status: string;
    intent?: string | null;
    region_id?: string | null;
  };
  week_start: string;
  methodology_version?: string;
  models: GenRankModel[];
  responses: GenRankModelResponse[];
}

export interface RegionSummary {
  id: string;
  slug: string;
  name_ko: string;
  name_en: string;
  name_ja: string;
  level: string;
  leafCount: number;
}

export interface AiFaction {
  index: number;
  modelId: string;
  name: string;
  shortName: string;
  monogram: string;
  provider: string;
  color: string;
  weight: number;
  unitCount: number;
  topAnswer: string;
  responseText: string;
  entities: GenRankEntityRef[];
  citations: GenRankCitation[];
  winsAgainst: number[];
  losesAgainst: number[];
  drawsAgainst: number[];
}

export interface BattlePayload {
  question: {
    slug: string;
    text: string;
    weekStart: string;
    language: LanguageCode;
    regionId: string | null;
  };
  factions: AiFaction[];
  totalUnits: number;
  source: "live" | "cache" | "stale" | "snapshot";
}

export type MatchupOutcome = "win" | "lose" | "draw" | "same";
