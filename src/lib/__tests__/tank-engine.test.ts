import { describe, expect, it } from "vitest";
import featuredData from "@/data/featured-questions.json";
import { buildSixAiBattle } from "../battle-builder";
import type { GenRankQuestionResults } from "../genrank-types";
import { createTankSimulation, stepTankSimulation } from "../sim/tank-engine";

describe("tank free-for-all engine", () => {
  const snapshot = featuredData.fallbackSnapshot as unknown as GenRankQuestionResults;
  const payload = buildSixAiBattle(snapshot, snapshot.models, "ko", "snapshot");

  it("spawns tanks at varied random positions and converges to a single survivor", () => {
    const simA = createTankSimulation(payload.factions, 101);
    const simB = createTankSimulation(payload.factions, 202);
    expect(simA.tanks[0].x).not.toBe(simB.tanks[0].x);

    for (let run = 0; run < 3; run++) {
      const sim = createTankSimulation(payload.factions, 500 + run * 77);
      for (let step = 0; step < 3000 && !sim.finished; step++) {
        stepTankSimulation(sim, 0.025, 2);
      }
      expect(sim.finished).toBe(true);
      expect(sim.winnerTeam).not.toBeNull();
      for (const t of sim.tanks) {
        expect(Number.isFinite(t.x)).toBe(true);
        expect(Number.isFinite(t.y)).toBe(true);
      }
    }
  });
});
