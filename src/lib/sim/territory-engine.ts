import type { AiFaction } from "../genrank-types";

export const TERR_ARENA_W = 720;
export const TERR_ARENA_H = 900;
export const TERR_HEADER_H = 148;
export const TERR_LEFT = 18;
export const TERR_RIGHT = TERR_ARENA_W - 18;
export const TERR_TOP = TERR_HEADER_H + 10;
export const TERR_BOTTOM = TERR_ARENA_H - 18;
export const TERR_MAX_TIME = 45;

export type TerritoryTrait =
  | "SPLITS"
  | "CLONES"
  | "COMETS"
  | "NOVA"
  | "SEEKER"
  | "SPREAD";

export const ALL_TERRITORY_TRAITS: TerritoryTrait[] = [
  "SPLITS",
  "CLONES",
  "COMETS",
  "NOVA",
  "SEEKER",
  "SPREAD",
];

export const TRAIT_META: Record<
  TerritoryTrait,
  { label: string; desc: string }
> = {
  SPLITS: { label: "SPLITS", desc: "충돌 5회마다 분열" },
  CLONES: { label: "CLONES", desc: "주기적 복제 소환" },
  COMETS: { label: "COMETS", desc: "직선 혜성 꼬리 점령" },
  NOVA: { label: "NOVA", desc: "원형 충격파 일괄 점령" },
  SEEKER: { label: "SEEKER", desc: "인접 적 국경 추적" },
  SPREAD: { label: "SPREAD", desc: "3방향 방사 탄환 발사" },
};

export interface Vec2 {
  x: number;
  y: number;
}

export interface VoronoiCell {
  id: number;
  cx: number;
  cy: number;
  polygon: Vec2[];
  owner: number;
  flash: number;
}

export interface TerritoryUnit {
  id: number;
  team: number;
  isLeader: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  bounces: number;
  life: number; // -1 for leader (infinite)
  trail: Vec2[];
}

export interface TerritoryOrb {
  id: number;
  team: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
}

export interface TerritoryRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface TerritoryParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

export interface TerritoryEvent {
  type: "CAPTURE" | "WIPED_OUT" | "NOVA" | "WINNER";
  team?: number;
  label?: string;
  color?: string;
}

export interface TerritorySimulation {
  factions: AiFaction[];
  traits: TerritoryTrait[];
  cells: VoronoiCell[];
  counts: number[];
  eliminated: boolean[];
  units: TerritoryUnit[];
  orbs: TerritoryOrb[];
  rings: TerritoryRing[];
  particles: TerritoryParticle[];
  abilityTimers: number[];
  elapsed: number;
  finished: boolean;
  winnerTeam: number | null;
  trauma: number;
  shakeTime: number;
  hitStopUntil: number;
  banner: { text: string; color: string; remaining: number } | null;
  nextId: number;
  pendingEvents: TerritoryEvent[];
  eventLog: TerritoryEvent[];
  gridCols: number;
  gridRows: number;
  cellLookup: number[];
  rng: () => number;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Sutherland-Hodgman clip against half-plane dot(p - mid, normal) <= 0
function clipPolygonHalfPlane(
  poly: Vec2[],
  mx: number,
  my: number,
  nx: number,
  ny: number
): Vec2[] {
  const out: Vec2[] = [];
  const len = poly.length;
  if (len === 0) return out;

  const inside = (p: Vec2) => (p.x - mx) * nx + (p.y - my) * ny <= 0;

  for (let i = 0; i < len; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % len];
    const da = (a.x - mx) * nx + (a.y - my) * ny;
    const db = (b.x - mx) * nx + (b.y - my) * ny;
    const ia = inside(a);
    const ib = inside(b);

    if (ia && ib) {
      out.push(b);
    } else if (ia && !ib) {
      const t = da / (da - db || 1e-6);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    } else if (!ia && ib) {
      const t = da / (da - db || 1e-6);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      out.push(b);
    }
  }
  return out;
}

export function shuffleTraits(seed = Date.now()): TerritoryTrait[] {
  const rng = mulberry32(seed);
  const arr = [...ALL_TERRITORY_TRAITS];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildVoronoiCells(
  rng: () => number,
  teamCount: number,
  randomizeStart: boolean
): { cells: VoronoiCell[]; gridCols: number; gridRows: number; cellLookup: number[] } {
  const cols = 12;
  const rows = 13;
  const w = TERR_RIGHT - TERR_LEFT;
  const h = TERR_BOTTOM - TERR_TOP;
  const stepX = w / cols;
  const stepY = h / rows;

  const seeds: Vec2[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const sx = TERR_LEFT + (c + 0.18 + rng() * 0.64) * stepX;
      const sy = TERR_TOP + (r + 0.18 + rng() * 0.64) * stepY;
      seeds.push({ x: sx, y: sy });
    }
  }

  const baseBox: Vec2[] = [
    { x: TERR_LEFT, y: TERR_TOP },
    { x: TERR_RIGHT, y: TERR_TOP },
    { x: TERR_RIGHT, y: TERR_BOTTOM },
    { x: TERR_LEFT, y: TERR_BOTTOM },
  ];

  // Keep fixed clockwise order on initial start; shuffle only on random restart
  const cx = (TERR_LEFT + TERR_RIGHT) / 2;
  const cy = (TERR_TOP + TERR_BOTTOM) / 2;
  const angleOffset = randomizeStart ? rng() * Math.PI * 2 : -Math.PI / 2;
  const teamOrder = Array.from({ length: teamCount }, (_, i) => i);
  if (randomizeStart) {
    for (let i = teamOrder.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [teamOrder[i], teamOrder[j]] = [teamOrder[j], teamOrder[i]];
    }
  }
  const anchors: Vec2[] = Array.from({ length: teamCount }, (_, teamIdx) => {
    const slot = teamOrder[teamIdx];
    const a = angleOffset + (slot * Math.PI * 2) / Math.max(1, teamCount);
    return { x: cx + Math.cos(a) * w * 0.34, y: cy + Math.sin(a) * h * 0.34 };
  });

  const cells: VoronoiCell[] = seeds.map((s, id) => {
    let poly = baseBox;
    for (let j = 0; j < seeds.length; j++) {
      if (j === id) continue;
      const o = seeds[j];
      const dx = o.x - s.x;
      const dy = o.y - s.y;
      // Skip distant seeds for fast clipping
      if (dx * dx + dy * dy > (stepX * 3.1) ** 2 + (stepY * 3.1) ** 2) continue;
      const mx = (s.x + o.x) * 0.5;
      const my = (s.y + o.y) * 0.5;
      poly = clipPolygonHalfPlane(poly, mx, my, dx, dy);
      if (poly.length === 0) break;
    }

    // Assign initial owner to nearest team anchor
    let owner = 0;
    let bestD2 = Infinity;
    for (let t = 0; t < anchors.length; t++) {
      const d2 = (s.x - anchors[t].x) ** 2 + (s.y - anchors[t].y) ** 2;
      if (d2 < bestD2) {
        bestD2 = d2;
        owner = t;
      }
    }

    return {
      id,
      cx: s.x,
      cy: s.y,
      polygon: poly,
      owner,
      flash: 0,
    };
  });

  // Precompute coarse lookup grid (24x26) for O(1) cell ownership queries
  const gridCols = 24;
  const gridRows = 26;
  const cellLookup: number[] = new Array(gridCols * gridRows);
  for (let gr = 0; gr < gridRows; gr++) {
    const py = TERR_TOP + ((gr + 0.5) / gridRows) * h;
    for (let gc = 0; gc < gridCols; gc++) {
      const px = TERR_LEFT + ((gc + 0.5) / gridCols) * w;
      let best = 0;
      let bestD2 = Infinity;
      for (let i = 0; i < seeds.length; i++) {
        const d2 = (px - seeds[i].x) ** 2 + (py - seeds[i].y) ** 2;
        if (d2 < bestD2) {
          bestD2 = d2;
          best = i;
        }
      }
      cellLookup[gr * gridCols + gc] = best;
    }
  }

  return { cells, gridCols, gridRows, cellLookup };
}

function findCellAt(sim: TerritorySimulation, x: number, y: number): VoronoiCell {
  const w = TERR_RIGHT - TERR_LEFT;
  const h = TERR_BOTTOM - TERR_TOP;
  const gc = Math.max(0, Math.min(sim.gridCols - 1, Math.floor(((x - TERR_LEFT) / w) * sim.gridCols)));
  const gr = Math.max(0, Math.min(sim.gridRows - 1, Math.floor(((y - TERR_TOP) / h) * sim.gridRows)));
  const idx = sim.cellLookup[gr * sim.gridCols + gc];
  return sim.cells[idx] ?? sim.cells[0];
}

export function createTerritorySimulation(
  factions: AiFaction[],
  traitsInput?: TerritoryTrait[],
  seed = Date.now(),
  randomizeStart = false
): TerritorySimulation {
  const rng = mulberry32(seed);
  const n = factions.length;
  const traits =
    traitsInput && traitsInput.length >= n
      ? traitsInput.slice(0, n)
      : shuffleTraits(seed).slice(0, n);

  const { cells, gridCols, gridRows, cellLookup } = buildVoronoiCells(
    rng,
    n,
    randomizeStart
  );
  const counts = new Array<number>(n).fill(0);
  for (const c of cells) counts[c.owner] += 1;

  // Spawn each AI's leader on a random cell inside its own territory
  let nextId = 1;
  const units: TerritoryUnit[] = [];
  for (let t = 0; t < n; t++) {
    const owned = cells.filter((c) => c.owner === t);
    const startCell = owned[Math.floor(rng() * owned.length)] ?? cells[t % cells.length];
    const angle = rng() * Math.PI * 2;
    const speed = traits[t] === "SEEKER" ? 215 : 205;
    units.push({
      id: nextId++,
      team: t,
      isLeader: true,
      x: startCell.cx,
      y: startCell.cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 14,
      bounces: 0,
      life: -1,
      trail: [],
    });
  }

  return {
    factions,
    traits,
    cells,
    counts,
    eliminated: new Array<boolean>(n).fill(false),
    units,
    orbs: [],
    rings: [],
    particles: [],
    abilityTimers: factions.map(() => 0.8 + rng() * 1.4),
    elapsed: 0,
    finished: false,
    winnerTeam: null,
    trauma: 0,
    shakeTime: 0,
    hitStopUntil: 0,
    banner: null,
    nextId,
    pendingEvents: [],
    eventLog: [],
    gridCols,
    gridRows,
    cellLookup,
    rng,
  };
}

function captureCell(sim: TerritorySimulation, cell: VoronoiCell, newOwner: number): boolean {
  if (cell.owner === newOwner || sim.eliminated[newOwner]) return false;
  const oldOwner = cell.owner;
  sim.counts[oldOwner] -= 1;
  sim.counts[newOwner] += 1;
  cell.owner = newOwner;
  cell.flash = 0.35;

  sim.rings.push({
    x: cell.cx,
    y: cell.cy,
    radius: 6,
    maxRadius: 34,
    color: sim.factions[newOwner].color,
    life: 0.3,
    maxLife: 0.3,
  });

  if (sim.rings.length > 80) sim.rings.shift();

  sim.pendingEvents.push({ type: "CAPTURE", team: newOwner });

  // Check elimination (0 cells left!)
  if (sim.counts[oldOwner] <= 0 && !sim.eliminated[oldOwner]) {
    sim.eliminated[oldOwner] = true;
    const f = sim.factions[oldOwner];
    sim.units = sim.units.filter((u) => u.team !== oldOwner);
    sim.orbs = sim.orbs.filter((o) => o.team !== oldOwner);
    sim.trauma = Math.min(0.85, sim.trauma + 0.36);
    sim.banner = {
      text: `${f.shortName.toUpperCase()} WIPED OUT`,
      color: f.color,
      remaining: 1.3,
    };
    const ev: TerritoryEvent = {
      type: "WIPED_OUT",
      team: oldOwner,
      label: `${f.shortName} WIPED OUT`,
      color: f.color,
    };
    sim.pendingEvents.push(ev);
    sim.eventLog.push(ev);
  }
  return true;
}

export function drainTerritoryEvents(sim: TerritorySimulation): TerritoryEvent[] {
  if (sim.pendingEvents.length === 0) return [];
  const copy = sim.pendingEvents;
  sim.pendingEvents = [];
  return copy;
}

function spawnSparks(
  sim: TerritorySimulation,
  x: number,
  y: number,
  color: string,
  count: number
) {
  for (let i = 0; i < count; i++) {
    if (sim.particles.length > 220) break;
    const a = sim.rng() * Math.PI * 2;
    const sp = 55 + sim.rng() * 165;
    sim.particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      color,
      size: 2.5 + sim.rng() * 3,
      life: 0.22 + sim.rng() * 0.22,
      maxLife: 0.44,
    });
  }
}

export function stepTerritorySimulation(
  sim: TerritorySimulation,
  rawDt: number,
  speedMultiplier = 1
): void {
  const realDt = Math.min(Math.max(rawDt, 0), 0.033);
  if (realDt === 0) return;

  sim.trauma = Math.max(0, sim.trauma - realDt * 1.4);
  sim.shakeTime += realDt * 30;
  if (sim.banner && !sim.finished) {
    sim.banner.remaining -= realDt * Math.min(speedMultiplier, 1.5);
    if (sim.banner.remaining <= 0) sim.banner = null;
  }

  // Decay cell flashes & rings/particles even after finished
  for (const c of sim.cells) {
    if (c.flash > 0) c.flash = Math.max(0, c.flash - realDt);
  }
  for (let i = sim.rings.length - 1; i >= 0; i--) {
    const r = sim.rings[i];
    r.life -= realDt;
    r.radius = r.maxRadius * (1 - Math.max(0, r.life / r.maxLife));
    if (r.life <= 0) sim.rings.splice(i, 1);
  }
  for (let i = sim.particles.length - 1; i >= 0; i--) {
    const p = sim.particles[i];
    p.x += p.vx * realDt;
    p.y += p.vy * realDt;
    p.vx *= 0.92;
    p.vy *= 0.92;
    p.life -= realDt;
    if (p.life <= 0) sim.particles.splice(i, 1);
  }

  // Freeze unit & orb motion once a winner is decided
  if (sim.finished) return;

  let timeScale = 1;
  if (sim.hitStopUntil > 0) {
    sim.hitStopUntil -= realDt;
    if (sim.hitStopUntil > 0) timeScale = 0.25;
    else sim.hitStopUntil = 0;
  }

  const dt = realDt * speedMultiplier * timeScale;
  sim.elapsed += dt;

  // Update units
  const unitsToSpawn: TerritoryUnit[] = [];
  for (let i = sim.units.length - 1; i >= 0; i--) {
    const u = sim.units[i];
    if (sim.eliminated[u.team]) {
      sim.units.splice(i, 1);
      continue;
    }

    if (!u.isLeader) {
      u.life -= dt;
      if (u.life <= 0) {
        sim.units.splice(i, 1);
        continue;
      }
    }

    const trait = sim.traits[u.team];

    // SEEKER steers toward nearest enemy cell border
    if (trait === "SEEKER" && !sim.finished) {
      let bestD2 = Infinity;
      let tx = u.x;
      let ty = u.y;
      for (let ci = 0; ci < sim.cells.length; ci += 3) {
        const c = sim.cells[ci];
        if (c.owner === u.team) continue;
        const d2 = (c.cx - u.x) ** 2 + (c.cy - u.y) ** 2;
        if (d2 < bestD2) {
          bestD2 = d2;
          tx = c.cx;
          ty = c.cy;
        }
      }
      const dx = tx - u.x;
      const dy = ty - u.y;
      const d = Math.hypot(dx, dy) || 1;
      u.vx += (dx / d) * 140 * dt;
      u.vy += (dy / d) * 140 * dt;
      const sp = Math.hypot(u.vx, u.vy) || 1;
      const targetSp = u.isLeader ? 225 : 195;
      u.vx = (u.vx / sp) * targetSp;
      u.vy = (u.vy / sp) * targetSp;
    }

    const prevX = u.x;
    const prevY = u.y;
    const prevCell = findCellAt(sim, prevX, prevY);

    u.x += u.vx * dt;
    u.y += u.vy * dt;

    // Wall bounce
    let hitWall = false;
    if (u.x - u.radius < TERR_LEFT) {
      u.x = TERR_LEFT + u.radius;
      u.vx = Math.abs(u.vx);
      hitWall = true;
    } else if (u.x + u.radius > TERR_RIGHT) {
      u.x = TERR_RIGHT - u.radius;
      u.vx = -Math.abs(u.vx);
      hitWall = true;
    }
    if (u.y - u.radius < TERR_TOP) {
      u.y = TERR_TOP + u.radius;
      u.vy = Math.abs(u.vy);
      hitWall = true;
    } else if (u.y + u.radius > TERR_BOTTOM) {
      u.y = TERR_BOTTOM - u.radius;
      u.vy = -Math.abs(u.vy);
      hitWall = true;
    }

    if (hitWall) {
      spawnSparks(sim, u.x, u.y, sim.factions[u.team].color, 3);
    }

    // Record leader trail
    if (u.isLeader) {
      u.trail.push({ x: u.x, y: u.y });
      if (u.trail.length > 22) u.trail.shift();
    }

    // Border wall impact: hitting an enemy cell captures it AND bounces the unit back!
    const cell = findCellAt(sim, u.x, u.y);
    const captured = !sim.finished && captureCell(sim, cell, u.team);
    if (captured && cell.id !== prevCell.id) {
      const dx = u.x - prevX;
      const dy = u.y - prevY;
      if (Math.abs(dx) >= Math.abs(dy)) {
        u.vx = -u.vx;
      } else {
        u.vy = -u.vy;
      }
      // Nudge slightly back toward previous position with tiny jitter so it doesn't stall
      const jitter = (sim.rng() - 0.5) * 28;
      u.vx += jitter;
      u.vy += (sim.rng() - 0.5) * 28;
      const sp = Math.hypot(u.vx, u.vy) || 1;
      const targetSp = u.isLeader ? 215 : 190;
      u.vx = (u.vx / sp) * targetSp;
      u.vy = (u.vy / sp) * targetSp;
      spawnSparks(sim, u.x, u.y, sim.factions[u.team].color, 5);
      sim.trauma = Math.min(0.45, sim.trauma + 0.04);
    }

    // SPLITS: every 5 bounces/captures spawns a mini splitter
    if (trait === "SPLITS" && (hitWall || captured) && !sim.finished) {
      u.bounces += 1;
      if (u.bounces >= 5) {
        u.bounces = 0;
        const teamCount = sim.units.filter((x) => x.team === u.team).length;
        if (teamCount < 9) {
          const a = Math.atan2(u.vy, u.vx) + (sim.rng() - 0.5) * 1.4;
          unitsToSpawn.push({
            id: sim.nextId++,
            team: u.team,
            isLeader: false,
            x: u.x,
            y: u.y,
            vx: Math.cos(a) * 190,
            vy: Math.sin(a) * 190,
            radius: 8,
            bounces: 0,
            life: 6.5,
            trail: [],
          });
        }
      }
    }

    // Leader-only periodic traits
    if (u.isLeader && !sim.finished) {
      sim.abilityTimers[u.team] -= dt;
      if (sim.abilityTimers[u.team] <= 0) {
        const teamUnits = sim.units.filter((x) => x.team === u.team).length;
        if (trait === "CLONES") {
          sim.abilityTimers[u.team] = 3.8;
          if (teamUnits < 8) {
            const a = Math.atan2(u.vy, u.vx) + (sim.rng() < 0.5 ? 0.8 : -0.8);
            unitsToSpawn.push({
              id: sim.nextId++,
              team: u.team,
              isLeader: false,
              x: u.x,
              y: u.y,
              vx: Math.cos(a) * 200,
              vy: Math.sin(a) * 200,
              radius: 9,
              bounces: 0,
              life: 7.5,
              trail: [],
            });
          }
        } else if (trait === "COMETS") {
          sim.abilityTimers[u.team] = 0.38;
          const a = Math.atan2(u.vy, u.vx);
          sim.orbs.push({
            id: sim.nextId++,
            team: u.team,
            x: u.x,
            y: u.y,
            vx: Math.cos(a) * 280,
            vy: Math.sin(a) * 280,
            radius: 5.5,
            life: 1.5,
          });
        } else if (trait === "NOVA") {
          sim.abilityTimers[u.team] = 4.2;
          const novaR = 72;
          sim.rings.push({
            x: u.x,
            y: u.y,
            radius: 8,
            maxRadius: novaR,
            color: sim.factions[u.team].color,
            life: 0.45,
            maxLife: 0.45,
          });
          for (const c of sim.cells) {
            if (c.owner === u.team) continue;
            if ((c.cx - u.x) ** 2 + (c.cy - u.y) ** 2 <= novaR * novaR) {
              captureCell(sim, c, u.team);
            }
          }
          sim.pendingEvents.push({ type: "NOVA", team: u.team });
        } else if (trait === "SPREAD") {
          sim.abilityTimers[u.team] = 3.2;
          const baseA = Math.atan2(u.vy, u.vx);
          for (const offset of [-0.52, 0, 0.52]) {
            const a = baseA + offset;
            sim.orbs.push({
              id: sim.nextId++,
              team: u.team,
              x: u.x,
              y: u.y,
              vx: Math.cos(a) * 265,
              vy: Math.sin(a) * 265,
              radius: 6,
              life: 2.1,
            });
          }
        } else {
          sim.abilityTimers[u.team] = 2.0;
        }
      }
    }
  }

  for (const nu of unitsToSpawn) sim.units.push(nu);

  // Unit-vs-unit elastic collisions for crunchy reference-video feel
  for (let i = 0; i < sim.units.length; i++) {
    for (let j = i + 1; j < sim.units.length; j++) {
      const a = sim.units[i];
      const b = sim.units[j];
      if (a.team === b.team) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const minD = a.radius + b.radius;
      const d2 = dx * dx + dy * dy;
      if (d2 >= minD * minD || d2 < 0.001) continue;

      const d = Math.sqrt(d2);
      const nx = dx / d;
      const ny = dy / d;
      const overlap = (minD - d) * 0.52;
      a.x -= nx * overlap;
      a.y -= ny * overlap;
      b.x += nx * overlap;
      b.y += ny * overlap;

      const rvx = b.vx - a.vx;
      const rvy = b.vy - a.vy;
      const vn = rvx * nx + rvy * ny;
      if (vn < 0) {
        const impulse = -vn * 1.05;
        a.vx -= impulse * nx;
        a.vy -= impulse * ny;
        b.vx += impulse * nx;
        b.vy += impulse * ny;
      }

      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      spawnSparks(sim, mx, my, sim.factions[a.team].color, 5);
      spawnSparks(sim, mx, my, sim.factions[b.team].color, 5);
      sim.trauma = Math.min(0.7, sim.trauma + 0.14);
      if (a.isLeader && b.isLeader) {
        sim.hitStopUntil = Math.max(sim.hitStopUntil, 0.02);
      }
    }
  }

  // Update orbs
  for (let i = sim.orbs.length - 1; i >= 0; i--) {
    const o = sim.orbs[i];
    o.life -= dt;
    o.x += o.vx * dt;
    o.y += o.vy * dt;
    if (o.x < TERR_LEFT || o.x > TERR_RIGHT) o.vx = -o.vx;
    if (o.y < TERR_TOP || o.y > TERR_BOTTOM) o.vy = -o.vy;
    o.x = Math.max(TERR_LEFT, Math.min(TERR_RIGHT, o.x));
    o.y = Math.max(TERR_TOP, Math.min(TERR_BOTTOM, o.y));

    if (!sim.finished) {
      const c = findCellAt(sim, o.x, o.y);
      captureCell(sim, c, o.team);
    }
    if (o.life <= 0 || sim.eliminated[o.team]) sim.orbs.splice(i, 1);
  }

  // Victory check (1 team left OR time cap -> highest territory count)
  if (!sim.finished) {
    const alive = sim.eliminated
      .map((dead, idx) => (!dead && sim.counts[idx] > 0 ? idx : -1))
      .filter((idx) => idx >= 0);

    if (alive.length === 1 || sim.elapsed >= TERR_MAX_TIME) {
      let winner = alive[0] ?? 0;
      let bestCount = -1;
      for (const idx of alive) {
        if (sim.counts[idx] > bestCount) {
          bestCount = sim.counts[idx];
          winner = idx;
        }
      }
      sim.finished = true;
      sim.winnerTeam = winner;
      const w = sim.factions[winner];
      sim.banner = {
        text: `${w.shortName.toUpperCase()} TAKES THE BOARD!`,
        color: w.color,
        remaining: 99,
      };
      const ev: TerritoryEvent = {
        type: "WINNER",
        team: winner,
        label: `${w.shortName} WINS!`,
        color: w.color,
      };
      sim.pendingEvents.push(ev);
      sim.eventLog.push(ev);
    }
  }
}
