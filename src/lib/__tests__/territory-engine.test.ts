import { describe, expect, it } from "vitest";
import featuredData from "@/data/featured-questions.json";
import { buildSixAiBattle } from "../battle-builder";
import type { GenRankQuestionResults } from "../genrank-types";
import {
  ALL_TERRITORY_TRAITS,
  createTerritorySimulation,
  stepTerritorySimulation,
} from "../sim/territory-engine";

describe("territory control engine", () => {
  const snapshot = featuredData.fallbackSnapshot as unknown as GenRankQuestionResults;
  const payload = buildSixAiBattle(snapshot, snapshot.models, "ko", "snapshot");

  it("assigns 6 unique traits, preserves total cell count, and finishes with a winner", () => {
    const sim = createTerritorySimulation(payload.factions, ALL_TERRITORY_TRAITS, 777);
    const totalCells = sim.cells.length;
    expect(new Set(sim.traits).size).toBe(6);
    expect(sim.counts.reduce((a, b) => a + b, 0)).toBe(totalCells);

    for (let step = 0; step < 1200 && !sim.finished; step++) {
      stepTerritorySimulation(sim, 0.025, 2);
    }

    expect(sim.counts.reduce((a, b) => a + b, 0)).toBe(totalCells);
    expect(sim.finished).toBe(true);
    expect(sim.winnerTeam).not.toBeNull();
  });
});
