import { describe, expect, it } from "vitest";
import featuredData from "@/data/featured-questions.json";
import {
  buildSixAiBattle,
  calculateUnitCount,
  resolveMatchup,
} from "../battle-builder";
import type { GenRankQuestionResults } from "../genrank-types";

describe("battle-builder (TC-SIM-01 ~ TC-SIM-03)", () => {
  it("TC-SIM-01: calculates unit count from model weight formula", () => {
    expect(calculateUnitCount(0.25)).toBe(50);
    expect(calculateUnitCount(0.23)).toBe(48);
    expect(calculateUnitCount(0.19)).toBe(43);
    expect(calculateUnitCount(0.16)).toBe(39);
    expect(calculateUnitCount(0.09)).toBe(31);
    expect(calculateUnitCount(0.08)).toBe(30);

    const snapshot = featuredData.fallbackSnapshot as unknown as GenRankQuestionResults;
    const payload = buildSixAiBattle(snapshot, snapshot.models, "ko", "snapshot");
    expect(payload.factions.length).toBe(6);
    expect(payload.totalUnits).toBe(
      payload.factions.reduce((acc, f) => acc + f.unitCount, 0)
    );
    expect(payload.totalUnits).toBeGreaterThan(0);
  });

  it("TC-SIM-02: guarantees exact 2W-2L-1D symmetry for 6 factions", () => {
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
});
