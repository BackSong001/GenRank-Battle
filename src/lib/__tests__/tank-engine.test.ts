import { describe, expect, it } from "vitest";
import featuredData from "@/data/featured-questions.json";
import { buildSixAiBattle } from "../battle-builder";
import type { GenRankQuestionResults } from "../genrank-types";
import {
  BULLET_RADIUS,
  createTankSimulation,
  stepTankSimulation,
} from "../sim/tank-engine";

describe("tank free-for-all engine", () => {
  const snapshot = featuredData.fallbackSnapshot as unknown as GenRankQuestionResults;
  const payload = buildSixAiBattle(snapshot, snapshot.models, "ko", "snapshot");

  it("spawns tanks randomly, converges, and freezes winner completely after finish", () => {
    const simA = createTankSimulation(payload.factions, 101);
    const simB = createTankSimulation(payload.factions, 202);
    expect(simA.tanks[0].x).not.toBe(simB.tanks[0].x);

    for (let run = 0; run < 3; run++) {
      const sim = createTankSimulation(payload.factions, 500 + run * 77);
      for (let step = 0; step < 3000 && !sim.finished; step++) {
        stepTankSimulation(sim, 0.025, 2);
      }
      expect(sim.finished).toBe(true);
      expect(sim.winnerTeams.length).toBeGreaterThanOrEqual(1);

      const winner = sim.tanks[sim.winnerTeams[0]];
      const hpAtFinish = winner.hp;
      const xAtFinish = winner.x;
      const yAtFinish = winner.y;

      // Advance 200 more ticks: stray bullets must never kill or move the winner
      for (let extra = 0; extra < 200; extra++) {
        stepTankSimulation(sim, 0.025, 2);
      }
      expect(winner.alive).toBe(true);
      expect(winner.hp).toBe(hpAtFinish);
      expect(winner.x).toBe(xAtFinish);
      expect(winner.y).toBe(yAtFinish);
      expect(sim.bullets.length).toBe(0);
    }
  });

  it("declares joint victory when the last two tanks KO in the same tick", () => {
    const sim = createTankSimulation(payload.factions, 999);
    // Leave only tanks 0 and 1 alive with 1-shot HP and point-blank bullets
    sim.tanks.forEach((t, idx) => {
      if (idx > 1) {
        t.alive = false;
        t.hp = 0;
      } else {
        t.hp = 10;
        t.fireCooldown = 10;
      }
    });
    sim.bullets = [
      {
        id: 1,
        ownerTeam: 1,
        x: sim.tanks[0].x,
        y: sim.tanks[0].y,
        vx: 0,
        vy: 0,
        radius: BULLET_RADIUS,
        bouncesLeft: 1,
        life: 1,
        color: "#fff",
      },
      {
        id: 2,
        ownerTeam: 0,
        x: sim.tanks[1].x,
        y: sim.tanks[1].y,
        vx: 0,
        vy: 0,
        radius: BULLET_RADIUS,
        bouncesLeft: 1,
        life: 1,
        color: "#fff",
      },
    ];

    stepTankSimulation(sim, 0.016, 1);
    expect(sim.finished).toBe(true);
    expect(sim.winnerTeams).toEqual([0, 1]);
  });
});
