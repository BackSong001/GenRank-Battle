import { describe, expect, it } from "vitest";
import featuredData from "@/data/featured-questions.json";
import { buildSixAiBattle } from "../battle-builder";
import type { GenRankQuestionResults } from "../genrank-types";
import {
  BASE_BOTTOM,
  BASE_LEFT,
  BASE_RIGHT,
  BASE_TOP,
  createSimulation,
  stepSimulation,
} from "../sim/engine";

describe("swarm simulation engine (TC-SIM-04 ~ TC-SIM-05)", () => {
  const snapshot = featuredData.fallbackSnapshot as unknown as GenRankQuestionResults;
  const payload = buildSixAiBattle(snapshot, snapshot.models, "ko", "snapshot");

  it("TC-SIM-04: converges to a single winner without NaN or out-of-bounds", () => {
    for (let run = 0; run < 5; run++) {
      const sim = createSimulation(payload.factions, 1000 + run * 313);
      const maxSteps = 2600;
      let badUnit = false;

      for (let step = 0; step < maxSteps && !sim.finished; step++) {
        stepSimulation(sim, 0.025, 1.5);
        for (const u of sim.units) {
          if (
            !Number.isFinite(u.x) ||
            !Number.isFinite(u.y) ||
            u.x < BASE_LEFT ||
            u.x > BASE_RIGHT ||
            u.y < BASE_TOP ||
            u.y > BASE_BOTTOM
          ) {
            badUnit = true;
            break;
          }
        }
        if (badUnit) break;
      }

      expect(badUnit).toBe(false);
      expect(sim.finished).toBe(true);
      expect(sim.winnerTeam).not.toBeNull();
      const totalAlive = sim.counts.reduce((a, b) => a + b, 0);
      expect(totalAlive).toBe(payload.totalUnits);
      expect(sim.counts[sim.winnerTeam as number]).toBe(payload.totalUnits);
    }
  });

  it("TC-SIM-05: emits highlight events (ONLY_ONE_LEFT / ELIMINATED / WINNER)", () => {
    const sim = createSimulation(payload.factions, 42);
    for (let step = 0; step < 2600 && !sim.finished; step++) {
      stepSimulation(sim, 0.025, 1.5);
    }
    const types = new Set(sim.eventLog.map((e) => e.type));
    expect(types.has("ELIMINATED")).toBe(true);
    expect(types.has("WINNER")).toBe(true);
    expect(types.has("ONLY_ONE_LEFT") || types.has("FINAL_FINISH")).toBe(true);
  });
});
