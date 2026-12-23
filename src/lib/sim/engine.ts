import { resolveMatchup } from "../battle-builder";
import type { AiFaction } from "../genrank-types";

export const ARENA_WIDTH = 720;
export const ARENA_HEIGHT = 900;
export const HEADER_HEIGHT = 136;
export const BASE_LEFT = 18;
export const BASE_RIGHT = ARENA_WIDTH - 18;
export const BASE_TOP = HEADER_HEIGHT + 12;
export const BASE_BOTTOM = ARENA_HEIGHT - 18;
export const UNIT_RADIUS = 12;
export const CELL_SIZE = UNIT_RADIUS * 2.5;
export const SUDDEN_DEATH_START = 15;
export const OVERPACK_ZOOM = 1.65;

export interface SwarmUnit {
  id: number;
  team: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  scale: number;
  flash: number;
  eyeAngle: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export type HighlightKind =
  | "ONLY_ONE_LEFT"
  | "ELIMINATED"
  | "FINAL_FINISH"
  | "SUDDEN_DEATH"
  | "WINNER";

export interface SimEvent {
  type: HighlightKind | "CONVERT" | "BOUNCE";
  team?: number;
  label?: string;
  color?: string;
}

export interface HighlightState {
  kind: HighlightKind;
  text: string;
  subtext?: string;
  color: string;
  remaining: number;
  duration: number;
  focusTeam: number | null;
  targetZoom: number;
  timeScale: number;
}

export interface CameraState {
  x: number;
  y: number;
  zoom: number;
  shake: number;
}

export interface SwarmSimulation {
  factions: AiFaction[];
  units: SwarmUnit[];
  particles: Particle[];
  counts: number[];
  elapsed: number;
  finished: boolean;
  winnerTeam: number | null;
  suddenDeath: boolean;
  arenaInset: number;
  highlight: HighlightState | null;
  camera: CameraState;
  onlyOneTriggered: Set<number>;
  finalFinishTriggered: boolean;
  pendingEvents: SimEvent[];
  eventLog: SimEvent[];
  rng: () => number;
}

function createMulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createSimulation(
  factions: AiFaction[],
  seed = Date.now()
): SwarmSimulation {
  const rng = createMulberry32(seed);
  const units: SwarmUnit[] = [];
  const counts = factions.map((f) => f.unitCount);
  const cx = (BASE_LEFT + BASE_RIGHT) / 2;
  const cy = (BASE_TOP + BASE_BOTTOM) / 2;
  const spawnRingRadius = Math.min(BASE_RIGHT - BASE_LEFT, BASE_BOTTOM - BASE_TOP) * 0.31;

  // Shuffle starting angular positions every match so spawn locations are randomized
  const slotOrder = factions.map((_, idx) => idx);
  for (let i = slotOrder.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = slotOrder[i];
    slotOrder[i] = slotOrder[j];
    slotOrder[j] = tmp;
  }
  const angleOffset = rng() * Math.PI * 2;

  let nextId = 1;
  factions.forEach((faction, teamIndex) => {
    const slot = slotOrder[teamIndex];
    const baseAngle = angleOffset + (slot * Math.PI * 2) / factions.length;
    const clusterX = cx + Math.cos(baseAngle) * spawnRingRadius;
    const clusterY = cy + Math.sin(baseAngle) * spawnRingRadius;

    for (let i = 0; i < faction.unitCount; i++) {
      const a = rng() * Math.PI * 2;
      const dist = Math.sqrt(rng()) * 58;
      const x = Math.max(
        BASE_LEFT + UNIT_RADIUS + 4,
        Math.min(BASE_RIGHT - UNIT_RADIUS - 4, clusterX + Math.cos(a) * dist)
      );
      const y = Math.max(
        BASE_TOP + UNIT_RADIUS + 4,
        Math.min(BASE_BOTTOM - UNIT_RADIUS - 4, clusterY + Math.sin(a) * dist)
      );
      const vAngle = rng() * Math.PI * 2;
      const speed = 90 + rng() * 55;
      units.push({
        id: nextId++,
        team: teamIndex,
        x,
        y,
        vx: Math.cos(vAngle) * speed,
        vy: Math.sin(vAngle) * speed,
        radius: UNIT_RADIUS,
        scale: 1,
        flash: 0,
        eyeAngle: vAngle,
      });
    }
  });

  return {
    factions,
    units,
    particles: [],
    counts,
    elapsed: 0,
    finished: false,
    winnerTeam: null,
    suddenDeath: false,
    arenaInset: 0,
    highlight: null,
    camera: { x: cx, y: cy, zoom: 1, shake: 0 },
    onlyOneTriggered: new Set<number>(),
    finalFinishTriggered: false,
    pendingEvents: [],
    eventLog: [],
    rng,
  };
}

function pushEvent(sim: SwarmSimulation, ev: SimEvent): void {
  sim.pendingEvents.push(ev);
  if (ev.type !== "CONVERT" && ev.type !== "BOUNCE") {
    sim.eventLog.push(ev);
  }
}

function spawnSparks(
  sim: SwarmSimulation,
  x: number,
  y: number,
  color: string,
  count: number
): void {
  for (let i = 0; i < count; i++) {
    if (sim.particles.length > 260) break;
    const angle = sim.rng() * Math.PI * 2;
    const speed = 55 + sim.rng() * 145;
    sim.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.25 + sim.rng() * 0.25,
      maxLife: 0.5,
      color,
      size: 2.5 + sim.rng() * 3,
    });
  }
}

export function getArenaBounds(sim: SwarmSimulation) {
  // Shrink up to 22% per side so ~241 tokens pack tightly inside the zoomed frame
  const maxInsetX = (BASE_RIGHT - BASE_LEFT) * 0.22;
  const maxInsetY = (BASE_BOTTOM - BASE_TOP) * 0.22;
  const insetX = Math.min(sim.arenaInset, maxInsetX);
  const insetY = Math.min(sim.arenaInset * 1.08, maxInsetY);
  return {
    left: BASE_LEFT + insetX,
    right: BASE_RIGHT - insetX,
    top: BASE_TOP + insetY,
    bottom: BASE_BOTTOM - insetY,
  };
}

export function drainSimEvents(sim: SwarmSimulation): SimEvent[] {
  if (sim.pendingEvents.length === 0) return [];
  const copy = sim.pendingEvents;
  sim.pendingEvents = [];
  return copy;
}

export function stepSimulation(
  sim: SwarmSimulation,
  rawDt: number,
  speedMultiplier = 1
): void {
  const clampedRealDt = Math.min(Math.max(rawDt, 0), 0.033);
  if (clampedRealDt === 0) return;

  // Update highlight timer in real time
  let timeScale = 1;
  if (sim.highlight) {
    sim.highlight.remaining -= clampedRealDt * Math.min(speedMultiplier, 1.5);
    timeScale = sim.highlight.timeScale;
    if (sim.highlight.remaining <= 0 && !sim.finished) {
      sim.highlight = null;
    }
  }

  const dt = clampedRealDt * speedMultiplier * timeScale;
  const n = sim.factions.length;

  if (!sim.finished) {
    sim.elapsed += dt;

    if (sim.elapsed >= SUDDEN_DEATH_START) {
      if (!sim.suddenDeath) {
        sim.suddenDeath = true;
        sim.highlight = {
          kind: "SUDDEN_DEATH",
          text: "SUDDEN DEATH!",
          subtext: "WALLS CLOSING IN",
          color: "#DC2626",
          remaining: 1.5,
          duration: 1.5,
          focusTeam: null,
          targetZoom: 1.08,
          timeScale: 1.0,
        };
        pushEvent(sim, {
          type: "SUDDEN_DEATH",
          label: "SUDDEN DEATH! WALLS CLOSING IN",
          color: "#DC2626",
        });
      }
      // Slowly shrink the red walls while camera zooms in to frame them tightly.
      sim.arenaInset = Math.min(165, sim.arenaInset + dt * 15);
    }
  }

  const bounds = getArenaBounds(sim);
  const cx = (BASE_LEFT + BASE_RIGHT) / 2;
  const cy = (BASE_TOP + BASE_BOTTOM) / 2;

  // Build spatial hash grid
  const grid = new Map<number, number[]>();
  const units = sim.units;
  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    const gx = Math.floor(u.x / CELL_SIZE);
    const gy = Math.floor(u.y / CELL_SIZE);
    const key = gx * 2048 + gy;
    const bucket = grid.get(key);
    if (bucket) bucket.push(i);
    else grid.set(key, [i]);
  }

  // Light boids steering toward prey & away from nearby predators (keeps fights lively)
  const aliveIndices: number[] = [];
  for (let t = 0; t < n; t++) {
    if (sim.counts[t] > 0) aliveIndices.push(t);
  }
  const oppositeDuel =
    aliveIndices.length === 2 &&
    resolveMatchup(aliveIndices[0], aliveIndices[1], n) === "draw";

  if (!sim.finished && units.length > 1) {
    const preyRadius2 = aliveIndices.length <= 3 ? 600 * 600 : 210 * 210;
    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      let steerX = 0;
      let steerY = 0;
      let bestPreyDist = preyRadius2;
      let preyX = 0;
      let preyY = 0;
      let foundPrey = false;

      // Sample a few units nearby using small deterministic stride for speed
      const stride = Math.max(1, Math.floor(units.length / 26));
      const offset = (i + Math.floor(sim.elapsed * 10)) % stride;
      for (let j = offset; j < units.length; j += stride) {
        if (i === j) continue;
        const other = units[j];
        if (other.team === u.team) continue;
        const dx = other.x - u.x;
        const dy = other.y - u.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 1) continue;
        const outcome = oppositeDuel
          ? "win"
          : resolveMatchup(u.team, other.team, n);
        if (outcome === "win" && d2 < bestPreyDist) {
          bestPreyDist = d2;
          preyX = dx;
          preyY = dy;
          foundPrey = true;
        } else if (outcome === "lose" && d2 < 95 * 95) {
          const inv = 1 / Math.sqrt(d2);
          steerX -= dx * inv * 52;
          steerY -= dy * inv * 52;
        }
      }

      if (foundPrey) {
        const inv = 1 / Math.sqrt(bestPreyDist);
        const seekForce = sim.suddenDeath ? 155 : aliveIndices.length <= 3 ? 120 : 74;
        steerX += preyX * inv * seekForce;
        steerY += preyY * inv * seekForce;
      }

      // After 20s (camera zoomed in), gently pull units toward the center view
      // instead of shrinking the walls.
      if (sim.suddenDeath) {
        const cdx = cx - u.x;
        const cdy = cy - u.y;
        const cd = Math.hypot(cdx, cdy);
        if (cd > 95) {
          steerX += (cdx / cd) * 90;
          steerY += (cdy / cd) * 90;
        }
      }

      u.vx += steerX * dt;
      u.vy += steerY * dt;

      // Gentle speed clamping
      const maxSp = sim.suddenDeath ? 215 : 175;
      const minSp = sim.suddenDeath ? 95 : 78;
      const sp = Math.hypot(u.vx, u.vy);
      if (sp > maxSp) {
        u.vx = (u.vx / sp) * maxSp;
        u.vy = (u.vy / sp) * maxSp;
      } else if (sp < minSp && sp > 0.01) {
        u.vx = (u.vx / sp) * minSp;
        u.vy = (u.vy / sp) * minSp;
      }
    }
  }

  // Integrate positions and clamp to arena bounds
  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    u.x += u.vx * dt;
    u.y += u.vy * dt;
    u.scale += (1 - u.scale) * Math.min(1, clampedRealDt * 12);
    if (u.flash > 0) u.flash = Math.max(0, u.flash - clampedRealDt);
    u.eyeAngle = Math.atan2(u.vy, u.vx);

    if (u.x - u.radius < bounds.left) {
      u.x = bounds.left + u.radius;
      u.vx = Math.abs(u.vx) + (sim.rng() - 0.5) * 12;
    } else if (u.x + u.radius > bounds.right) {
      u.x = bounds.right - u.radius;
      u.vx = -Math.abs(u.vx) + (sim.rng() - 0.5) * 12;
    }
    if (u.y - u.radius < bounds.top) {
      u.y = bounds.top + u.radius;
      u.vy = Math.abs(u.vy) + (sim.rng() - 0.5) * 12;
    } else if (u.y + u.radius > bounds.bottom) {
      u.y = bounds.bottom - u.radius;
      u.vy = -Math.abs(u.vy) + (sim.rng() - 0.5) * 12;
    }
  }

  // Pairwise collision via spatial hash
  const prevCounts = sim.counts.slice();
  let conversions = 0;

  for (let i = 0; i < units.length; i++) {
    const a = units[i];
    const gx = Math.floor(a.x / CELL_SIZE);
    const gy = Math.floor(a.y / CELL_SIZE);

    for (let ox = -1; ox <= 1; ox++) {
      for (let oy = -1; oy <= 1; oy++) {
        const bucket = grid.get((gx + ox) * 2048 + (gy + oy));
        if (!bucket) continue;
        for (let bi = 0; bi < bucket.length; bi++) {
          const j = bucket[bi];
          if (j <= i) continue;
          const b = units[j];

          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const minDist = a.radius + b.radius;
          const d2 = dx * dx + dy * dy;
          if (d2 >= minDist * minDist || d2 < 0.0001) continue;

          const dist = Math.sqrt(d2);
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = (minDist - dist) * 0.5;

          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;

          // Elastic bounce along normal
          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const velAlongNormal = rvx * nx + rvy * ny;
          if (velAlongNormal < 0) {
            const impulse = -velAlongNormal * 0.96;
            a.vx -= impulse * nx;
            a.vy -= impulse * ny;
            b.vx += impulse * nx;
            b.vy += impulse * ny;
          }

          if (!sim.finished && a.team !== b.team) {
            let outcome = resolveMatchup(a.team, b.team, n);
            // Tiebreaker when the last 2 surviving factions are opposite (draw) pairs:
            // whoever hits faster converts the other so every battle is guaranteed to finish.
            if (outcome === "draw" && oppositeDuel) {
              const speedA = a.vx * a.vx + a.vy * a.vy;
              const speedB = b.vx * b.vx + b.vy * b.vy;
              outcome = speedA === speedB ? (sim.rng() < 0.5 ? "win" : "lose") : speedA > speedB ? "win" : "lose";
            }
            if (outcome === "win") {
              sim.counts[b.team] -= 1;
              sim.counts[a.team] += 1;
              b.team = a.team;
              b.scale = 1.42;
              b.flash = 0.22;
              conversions++;
              spawnSparks(sim, (a.x + b.x) / 2, (a.y + b.y) / 2, sim.factions[a.team].color, 5);
            } else if (outcome === "lose") {
              sim.counts[a.team] -= 1;
              sim.counts[b.team] += 1;
              a.team = b.team;
              a.scale = 1.42;
              a.flash = 0.22;
              conversions++;
              spawnSparks(sim, (a.x + b.x) / 2, (a.y + b.y) / 2, sim.factions[b.team].color, 5);
            }
          }
        }
      }
    }
  }

  if (conversions > 0) {
    pushEvent(sim, { type: "CONVERT" });
  }

  // Update highlight triggers based on new counts
  if (!sim.finished) {
    let aliveTeams = 0;
    let lastAlive = -1;
    let smallestAliveCount = Infinity;
    let smallestAliveTeam = -1;

    for (let t = 0; t < n; t++) {
      const c = sim.counts[t];
      if (c > 0) {
        aliveTeams++;
        lastAlive = t;
        if (c < smallestAliveCount) {
          smallestAliveCount = c;
          smallestAliveTeam = t;
        }
      }

      if (prevCounts[t] >= 2 && c === 1 && !sim.onlyOneTriggered.has(t)) {
        sim.onlyOneTriggered.add(t);
        const f = sim.factions[t];
        sim.highlight = {
          kind: "ONLY_ONE_LEFT",
          text: "ONLY 1 LEFT!",
          subtext: f.shortName.toUpperCase(),
          color: f.color,
          remaining: 1.4,
          duration: 1.4,
          focusTeam: t,
          targetZoom: sim.suddenDeath ? 1.65 : 1.45,
          timeScale: 0.35,
        };
        sim.camera.shake = Math.max(sim.camera.shake, 5);
        pushEvent(sim, {
          type: "ONLY_ONE_LEFT",
          team: t,
          label: `ONLY 1 ${f.shortName} LEFT!`,
          color: f.color,
        });
      }

      if (prevCounts[t] > 0 && c === 0) {
        const f = sim.factions[t];
        sim.highlight = {
          kind: "ELIMINATED",
          text: `NO ${f.shortName.toUpperCase()} LEFT`,
          color: f.color,
          remaining: 1.05,
          duration: 1.05,
          focusTeam: null,
          targetZoom: 1.0,
          timeScale: 1.0,
        };
        sim.camera.shake = Math.max(sim.camera.shake, 9);
        pushEvent(sim, {
          type: "ELIMINATED",
          team: t,
          label: `NO ${f.shortName} LEFT`,
          color: f.color,
        });
      }
    }

    if (
      aliveTeams === 2 &&
      smallestAliveCount <= 3 &&
      smallestAliveCount > 0 &&
      !sim.finalFinishTriggered
    ) {
      sim.finalFinishTriggered = true;
      const f = sim.factions[smallestAliveTeam];
      sim.highlight = {
        kind: "FINAL_FINISH",
        text: "FINAL FINISH!",
        subtext: `${f.shortName.toUpperCase()} ${smallestAliveCount} LEFT`,
        color: "#FACC15",
        remaining: 1.25,
        duration: 1.25,
        focusTeam: smallestAliveTeam,
        targetZoom: sim.suddenDeath ? 1.52 : 1.26,
        timeScale: 0.45,
      };
      pushEvent(sim, {
        type: "FINAL_FINISH",
        team: smallestAliveTeam,
        label: "FINAL FINISH!",
        color: "#FACC15",
      });
    }

    if (aliveTeams === 1 && lastAlive !== -1) {
      sim.finished = true;
      sim.winnerTeam = lastAlive;
      const winner = sim.factions[lastAlive];
      sim.highlight = {
        kind: "WINNER",
        text: `${winner.shortName.toUpperCase()} WINS!`,
        subtext: winner.topAnswer,
        color: winner.color,
        remaining: 99,
        duration: 99,
        focusTeam: null,
        targetZoom: 1.05,
        timeScale: 1.0,
      };
      spawnSparks(sim, cx, cy, winner.color, 36);
      pushEvent(sim, {
        type: "WINNER",
        team: lastAlive,
        label: `${winner.shortName} WINS!`,
        color: winner.color,
      });
    }
  }

  // Update particles
  for (let i = sim.particles.length - 1; i >= 0; i--) {
    const p = sim.particles[i];
    p.x += p.vx * clampedRealDt;
    p.y += p.vy * clampedRealDt;
    p.vx *= 0.94;
    p.vy *= 0.94;
    p.life -= clampedRealDt;
    if (p.life <= 0) sim.particles.splice(i, 1);
  }

  // Update highlight camera smoothly:
  // after 15s, zoom tracks slightly behind the shrinking red walls so the
  // closing red boundary stays clearly visible inside the viewport.
  const fitZoom = Math.min(
    (BASE_RIGHT - BASE_LEFT) / Math.max(120, bounds.right - bounds.left),
    (BASE_BOTTOM - BASE_TOP) / Math.max(120, bounds.bottom - bounds.top)
  );
  const wallZoom = Math.min(OVERPACK_ZOOM, 1 + (fitZoom - 1) * 0.72);
  let targetX = cx;
  let targetY = cy;
  let targetZoom = sim.suddenDeath && !sim.finished ? wallZoom : 1;

  if (sim.highlight) {
    targetZoom = Math.max(wallZoom, sim.highlight.targetZoom);
    if (sim.highlight.focusTeam !== null) {
      const targetUnit = units.find((u) => u.team === sim.highlight?.focusTeam);
      if (targetUnit) {
        targetX = targetUnit.x;
        targetY = targetUnit.y;
      }
    }
  }

  const camLerp = Math.min(1, clampedRealDt * 5.5);
  sim.camera.x += (targetX - sim.camera.x) * camLerp;
  sim.camera.y += (targetY - sim.camera.y) * camLerp;
  sim.camera.zoom += (targetZoom - sim.camera.zoom) * camLerp;
  sim.camera.shake *= Math.pow(0.08, clampedRealDt);
}
