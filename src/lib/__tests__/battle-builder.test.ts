import { describe, expect, it } from "vitest";
import featuredData from "@/data/featured-questions.json";
import {
  DEFAULT_UNIT_COUNT,
  MAX_TOTAL_UNITS,
  MIN_UNIT_COUNT,
  analyzeBattleInsights,
  applyCustomUnitCounts,
  buildAggregateRankings,
  buildSixAiBattle,
  calculateUnitCount,
  getGenRankQuestionUrl,
  resolveMatchup,
  rotateFactions,
  validateCustomUnitCounts,
} from "../battle-builder";
import type { GenRankQuestionResults } from "../genrank-types";

describe("battle-builder (TC-SIM-01 ~ TC-SIM-03)", () => {
  const snapshot = featuredData.fallbackSnapshot as unknown as GenRankQuestionResults;

  it("TC-SIM-01: defaults all 6 AIs to unified 40 units and supports custom limits", () => {
    expect(calculateUnitCount()).toBe(DEFAULT_UNIT_COUNT);
    expect(calculateUnitCount(3)).toBe(MIN_UNIT_COUNT);
    expect(calculateUnitCount(55)).toBe(55);

    const payload = buildSixAiBattle(snapshot, snapshot.models, "ko", "snapshot");
    expect(payload.factions.length).toBe(6);
    for (const f of payload.factions) {
      expect(f.unitCount).toBe(40);
    }
    expect(payload.totalUnits).toBe(240);

    // Custom validation: reject < 10 and > 300
    const underMin: Record<string, number> = {};
    const overMax: Record<string, number> = {};
    const validCustom: Record<string, number> = {};
    payload.factions.forEach((f, idx) => {
      underMin[f.modelId] = idx === 0 ? 5 : 40;
      overMax[f.modelId] = 60;
      validCustom[f.modelId] = idx === 0 ? 60 : 40;
    });

    expect(validateCustomUnitCounts(payload.factions, underMin).valid).toBe(false);
    expect(validateCustomUnitCounts(payload.factions, overMax).total).toBeGreaterThan(
      MAX_TOTAL_UNITS
    );
    expect(validateCustomUnitCounts(payload.factions, overMax).valid).toBe(false);
    const updated = applyCustomUnitCounts(payload.factions, validCustom);
    expect(updated[0].unitCount).toBe(60);
    expect(updated[1].unitCount).toBe(40);
  });

  it("TC-SIM-02: guarantees exact 2W-2L-1D symmetry and rotation changes real matchups", () => {
    const payload = buildSixAiBattle(snapshot, snapshot.models, "ko", "snapshot");
    const firstId = payload.factions[0].modelId;
    const beforeWins = payload.factions[0].winsAgainst.map(
      (i) => payload.factions[i].modelId
    );
    const rotated = rotateFactions(payload.factions, 1);
    // Slot 0 stays anchored while slots 1..5 rotate clockwise, producing different opponents
    expect(rotated[0].modelId).toBe(firstId);
    const afterWins = rotated[0].winsAgainst.map((i) => rotated[i].modelId);
    expect(afterWins).not.toEqual(beforeWins);

    for (let a = 0; a < 6; a++) {
      let wins = 0;
      let loses = 0;
      let draws = 0;
      for (let b = 0; b < 6; b++) {
        const ab = resolveMatchup(a, b, 6);
        const ba = resolveMatchup(b, a, 6);
        if (a === b) {
          expect(ab).toBe("same");
        } else if (ab === "win") {
          wins++;
          expect(ba).toBe("lose");
        } else if (ab === "lose") {
          loses++;
          expect(ba).toBe("win");
        } else {
          draws++;
          expect(ba).toBe("draw");
        }
      }
      expect(wins).toBe(2);
      expect(loses).toBe(2);
      expect(draws).toBe(1);
    }
  });

  it("TC-SIM-03: maintains symmetry for fallback sizes N=3, 4, 5", () => {
    const expected: Record<number, { wins: number; loses: number; draws: number }> = {
      3: { wins: 1, loses: 1, draws: 0 },
      4: { wins: 1, loses: 1, draws: 1 },
      5: { wins: 2, loses: 2, draws: 0 },
    };

    for (const n of [3, 4, 5]) {
      for (let a = 0; a < n; a++) {
        let wins = 0;
        let loses = 0;
        let draws = 0;
        for (let b = 0; b < n; b++) {
          if (a === b) continue;
          const r = resolveMatchup(a, b, n);
          if (r === "win") wins++;
          else if (r === "lose") loses++;
          else draws++;
        }
        expect({ wins, loses, draws }).toEqual(expected[n]);
      }
    }
  });

  it("TC-SIM-06: aggregates unified Top 10 rankings with per-AI breakdown", () => {
    const payload = buildSixAiBattle(snapshot, snapshot.models, "ko", "snapshot");
    const ranking = buildAggregateRankings(payload.factions, 10);
    expect(ranking.length).toBeGreaterThan(0);
    expect(ranking.length).toBeLessThanOrEqual(10);
    expect(ranking[0].rank).toBe(1);
    expect(ranking[0].breakdown.length).toBe(ranking[0].mentionCount);
    for (let i = 1; i < ranking.length; i++) {
      expect(ranking[i - 1].totalScore).toBeGreaterThanOrEqual(ranking[i].totalScore);
    }
  });

  it("TC-SIM-07: computes data insights (top-1 split, solo picks, citations) and GenRank URL", () => {
    const payload = buildSixAiBattle(snapshot, snapshot.models, "ko", "snapshot");
    const insights = analyzeBattleInsights(payload.factions);

    expect(insights.totalModels).toBe(6);
    expect(insights.distinctTopAnswers).toBeGreaterThanOrEqual(1);
    expect(insights.distinctTopAnswers).toBeLessThanOrEqual(6);
    expect(insights.consensusRatio).toBeGreaterThan(0);
    expect(insights.consensusRatio).toBeLessThanOrEqual(100);
    expect(insights.totalUniqueEntities).toBeGreaterThan(0);
    expect(insights.soloEntityCount).toBeGreaterThanOrEqual(insights.soloEntities.length);
    expect(insights.consensusTop1).not.toBeNull();

    expect(getGenRankQuestionUrl("restaurant-brands-best-general", "ko")).toBe(
      "https://www.genrank.com/ko-kr/q/restaurant-brands-best-general"
    );
    expect(getGenRankQuestionUrl("coffee-chains", "en")).toBe(
      "https://www.genrank.com/en-us/q/coffee-chains"
    );
  });

  it("TC-SIM-08: generates valid RFC 5545 .ics calendar payload for next-week rematch", async () => {
    const { buildWeeklyRematchIcs } = await import("../calendar");
    const ics = buildWeeklyRematchIcs({
      questionText: "치킨 프랜차이즈 순위 알려줘",
      slug: "restaurant-brands-best-general",
      weekStart: "2026-12-20",
      winnerAnswer: "BBQ",
      lang: "ko",
    });
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("DTSTART:20261227T030000Z");
    expect(ics).toContain("BBQ");
    expect(ics).toContain("Source: GenRank.com");
    expect(ics).toContain("END:VCALENDAR");
  });
});
