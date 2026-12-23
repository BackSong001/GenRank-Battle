import type { AiFaction } from "../genrank-types";

export const TANK_ARENA_W = 720;
export const TANK_ARENA_H = 900;
export const TANK_HEADER_H = 136;
export const TANK_LEFT = 18;
export const TANK_RIGHT = TANK_ARENA_W - 18;
export const TANK_TOP = TANK_HEADER_H + 12;
export const TANK_BOTTOM = TANK_ARENA_H - 18;
export const TANK_RADIUS = 22;
export const BULLET_RADIUS = 5.5;
export const TANK_MAX_HP = 100;
export const BULLET_DAMAGE = 20;

export interface TankObstacle {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface TankUnit {
  id: number;
  team: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  turretAngle: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  fireCooldown: number;
  recoil: number;
  flash: number;
  turnTimer: number;
}

export interface TankBullet {
  id: number;
  ownerTeam: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  bouncesLeft: number;
  life: number;
  color: string;
}

export interface TankParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface TankEvent {
  type: "FIRE" | "HIT" | "BOUNCE" | "ELIMINATED" | "OVERDRIVE" | "WINNER";
  team?: number;
  label?: string;
  color?: string;
}

export interface TankSimulation {
  factions: AiFaction[];
  tanks: TankUnit[];
  bullets: TankBullet[];
  particles: TankParticle[];
  obstacles: TankObstacle[];
  elapsed: number;
  finished: boolean;
  winnerTeam: number | null;
  winnerTeams: number[];
  overdrive: boolean;
  trauma: number;
  shakeTime: number;
  hitStopUntil: number;
  banner: { text: string; color: string; remaining: number } | null;
  nextBulletId: number;
  pendingEvents: TankEvent[];
  eventLog: TankEvent[];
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

function createObstacles(): TankObstacle[] {
  const cx = (TANK_LEFT + TANK_RIGHT) / 2;
  const cy = (TANK_TOP + TANK_BOTTOM) / 2;
  return [
    { x: cx - 72, y: cy - 16, w: 144, h: 32 },
    { x: cx - 190, y: cy - 170, w: 96, h: 24 },
    { x: cx + 94, y: cy + 146, w: 96, h: 24 },
  ];
}

function resolveCircleRect(
  x: number,
  y: number,
  r: number,
  rect: TankObstacle
): { hit: boolean; nx: number; ny: number; pen: number } {
  const closestX = Math.max(rect.x, Math.min(x, rect.x + rect.w));
  const closestY = Math.max(rect.y, Math.min(y, rect.y + rect.h));
  const dx = x - closestX;
  const dy = y - closestY;
  const d2 = dx * dx + dy * dy;
  if (d2 >= r * r) return { hit: false, nx: 0, ny: 0, pen: 0 };

  const d = Math.sqrt(d2);
  if (d > 0.0001) {
    return { hit: true, nx: dx / d, ny: dy / d, pen: r - d };
  }
  // Center inside rect fallback
  return { hit: true, nx: 0, ny: -1, pen: r };
}

export function createTankSimulation(
  factions: AiFaction[],
  seed = Date.now()
): TankSimulation {
  const rng = mulberry32(seed);
  const obstacles = createObstacles();
  const cx = (TANK_LEFT + TANK_RIGHT) / 2;
  const cy = (TANK_TOP + TANK_BOTTOM) / 2;

  // Randomized spawn positions around the arena ring with guaranteed clearance
  const order = factions.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const angleOffset = rng() * Math.PI * 2;
  const rx = (TANK_RIGHT - TANK_LEFT) * 0.36;
  const ry = (TANK_BOTTOM - TANK_TOP) * 0.37;

  const tanks: TankUnit[] = factions.map((_, teamIndex) => {
    const slot = order[teamIndex];
    const angle = angleOffset + (slot * Math.PI * 2) / Math.max(1, factions.length);
    let x = cx + Math.cos(angle) * rx + (rng() - 0.5) * 32;
    let y = cy + Math.sin(angle) * ry + (rng() - 0.5) * 32;
    x = Math.max(TANK_LEFT + TANK_RADIUS + 8, Math.min(TANK_RIGHT - TANK_RADIUS - 8, x));
    y = Math.max(TANK_TOP + TANK_RADIUS + 8, Math.min(TANK_BOTTOM - TANK_RADIUS - 8, y));

    for (const obs of obstacles) {
      const col = resolveCircleRect(x, y, TANK_RADIUS + 8, obs);
      if (col.hit) {
        x += col.nx * col.pen;
        y += col.ny * col.pen;
      }
    }

    const moveAngle = rng() * Math.PI * 2;
    const speed = 78 + rng() * 28;
    return {
      id: teamIndex + 1,
      team: teamIndex,
      x,
      y,
      vx: Math.cos(moveAngle) * speed,
      vy: Math.sin(moveAngle) * speed,
      turretAngle: Math.atan2(cy - y, cx - x),
      hp: TANK_MAX_HP,
      maxHp: TANK_MAX_HP,
      alive: true,
      fireCooldown: 0.4 + rng() * 0.85,
      recoil: 0,
      flash: 0,
      turnTimer: 1.0 + rng() * 1.4,
    };
  });

  return {
    factions,
    tanks,
    bullets: [],
    particles: [],
    obstacles,
    elapsed: 0,
    finished: false,
    winnerTeam: null,
    winnerTeams: [],
    overdrive: false,
    trauma: 0,
    shakeTime: 0,
    hitStopUntil: 0,
    banner: null,
    nextBulletId: 1,
    pendingEvents: [],
    eventLog: [],
    rng,
  };
}

function pushEvent(sim: TankSimulation, ev: TankEvent) {
  sim.pendingEvents.push(ev);
  if (ev.type === "ELIMINATED" || ev.type === "OVERDRIVE" || ev.type === "WINNER") {
    sim.eventLog.push(ev);
  }
}

function spawnParticles(
  sim: TankSimulation,
  x: number,
  y: number,
  color: string,
  count: number,
  speedMin = 50,
  speedMax = 180
) {
  for (let i = 0; i < count; i++) {
    if (sim.particles.length > 260) break;
    const a = sim.rng() * Math.PI * 2;
    const sp = speedMin + sim.rng() * (speedMax - speedMin);
    sim.particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: 0.25 + sim.rng() * 0.3,
      maxLife: 0.55,
      color,
      size: 2.5 + sim.rng() * 3.5,
    });
  }
}

export function drainTankEvents(sim: TankSimulation): TankEvent[] {
  if (sim.pendingEvents.length === 0) return [];
  const copy = sim.pendingEvents;
  sim.pendingEvents = [];
  return copy;
}

export function stepTankSimulation(
  sim: TankSimulation,
  rawDt: number,
  speedMultiplier = 1
): void {
  const realDt = Math.min(Math.max(rawDt, 0), 0.033);
  if (realDt === 0) return;

  // Game-feel: real-time decaying trauma & hit-stop
  sim.trauma = Math.max(0, sim.trauma - realDt * 1.45);
  sim.shakeTime += realDt * 30;
  if (sim.banner && !sim.finished) {
    sim.banner.remaining -= realDt * Math.min(speedMultiplier, 1.5);
    if (sim.banner.remaining <= 0) sim.banner = null;
  }

  // Once finished, freeze all tanks and bullets completely so stray bullets never kill the winner.
  if (sim.finished) {
    for (let i = sim.particles.length - 1; i >= 0; i--) {
      const p = sim.particles[i];
      p.x += p.vx * realDt;
      p.y += p.vy * realDt;
      p.vx *= 0.93;
      p.vy *= 0.93;
      p.life -= realDt;
      if (p.life <= 0) sim.particles.splice(i, 1);
    }
    return;
  }

  let timeScale = 1;
  if (sim.hitStopUntil > 0) {
    sim.hitStopUntil -= realDt;
    if (sim.hitStopUntil > 0) timeScale = 0.12;
    else sim.hitStopUntil = 0;
  }

  const dt = realDt * speedMultiplier * timeScale;

  sim.elapsed += dt;
  if (sim.elapsed >= 20 && !sim.overdrive) {
    sim.overdrive = true;
    sim.banner = { text: "OVERDRIVE!", color: "#DC2626", remaining: 1.5 };
    pushEvent(sim, { type: "OVERDRIVE", label: "OVERDRIVE!", color: "#DC2626" });
  }

  const aliveTanks = sim.tanks.filter((t) => t.alive);
  const prevAliveTeams = aliveTanks.map((t) => t.team);

  // Move tanks & fire bullets
  for (const t of aliveTanks) {
    t.recoil = Math.max(0, t.recoil - realDt * 8);
    t.flash = Math.max(0, t.flash - realDt);
    t.turnTimer -= dt;

    if (t.turnTimer <= 0) {
      t.turnTimer = 1.0 + sim.rng() * 1.4;
      const a = sim.rng() * Math.PI * 2;
      const sp = (sim.overdrive ? 105 : 82) + sim.rng() * 28;
      t.vx = Math.cos(a) * sp;
      t.vy = Math.sin(a) * sp;
    }

    t.x += t.vx * dt;
    t.y += t.vy * dt;

    // Wall bounds bounce
    if (t.x - TANK_RADIUS < TANK_LEFT) {
      t.x = TANK_LEFT + TANK_RADIUS;
      t.vx = Math.abs(t.vx);
    } else if (t.x + TANK_RADIUS > TANK_RIGHT) {
      t.x = TANK_RIGHT - TANK_RADIUS;
      t.vx = -Math.abs(t.vx);
    }
    if (t.y - TANK_RADIUS < TANK_TOP) {
      t.y = TANK_TOP + TANK_RADIUS;
      t.vy = Math.abs(t.vy);
    } else if (t.y + TANK_RADIUS > TANK_BOTTOM) {
      t.y = TANK_BOTTOM - TANK_RADIUS;
      t.vy = -Math.abs(t.vy);
    }

    // Obstacle bounce
    for (const obs of sim.obstacles) {
      const col = resolveCircleRect(t.x, t.y, TANK_RADIUS, obs);
      if (col.hit) {
        t.x += col.nx * col.pen;
        t.y += col.ny * col.pen;
        const dot = t.vx * col.nx + t.vy * col.ny;
        if (dot < 0) {
          t.vx -= 2 * dot * col.nx;
          t.vy -= 2 * dot * col.ny;
        }
      }
    }

    // Aim at nearest opponent (with slight jitter so ricochets happen naturally)
    if (!sim.finished && aliveTanks.length > 1) {
      let nearest: TankUnit | null = null;
      let bestD2 = Infinity;
      for (const other of aliveTanks) {
        if (other.id === t.id) continue;
        const d2 = (other.x - t.x) ** 2 + (other.y - t.y) ** 2;
        if (d2 < bestD2) {
          bestD2 = d2;
          nearest = other;
        }
      }
      if (nearest) {
        t.turretAngle = Math.atan2(nearest.y - t.y, nearest.x - t.x);
      }

      t.fireCooldown -= dt;
      if (t.fireCooldown <= 0) {
        const baseCd = sim.overdrive ? 0.62 : 1.05;
        t.fireCooldown = baseCd + sim.rng() * 0.45;
        const spread = (sim.rng() - 0.5) * 0.36;
        const shotAngle = t.turretAngle + spread;
        const bSpeed = sim.overdrive ? 360 : 290;
        const spawnDist = TANK_RADIUS + BULLET_RADIUS + 4;
        sim.bullets.push({
          id: sim.nextBulletId++,
          ownerTeam: t.team,
          x: t.x + Math.cos(shotAngle) * spawnDist,
          y: t.y + Math.sin(shotAngle) * spawnDist,
          vx: Math.cos(shotAngle) * bSpeed,
          vy: Math.sin(shotAngle) * bSpeed,
          radius: BULLET_RADIUS,
          bouncesLeft: sim.overdrive ? 4 : 3,
          life: 6.0,
          color: sim.factions[t.team].color,
        });
        t.recoil = 1;
        pushEvent(sim, { type: "FIRE", team: t.team });
      }
    }
  }

  // Tank-vs-tank separation
  for (let i = 0; i < aliveTanks.length; i++) {
    for (let j = i + 1; j < aliveTanks.length; j++) {
      const a = aliveTanks[i];
      const b = aliveTanks[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const minD = TANK_RADIUS * 2;
      const d2 = dx * dx + dy * dy;
      if (d2 >= minD * minD || d2 < 0.001) continue;
      const d = Math.sqrt(d2);
      const nx = dx / d;
      const ny = dy / d;
      const overlap = (minD - d) * 0.5;
      a.x -= nx * overlap;
      a.y -= ny * overlap;
      b.x += nx * overlap;
      b.y += ny * overlap;
    }
  }

  // Move bullets with 2 sub-steps to prevent tunneling
  const subSteps = 2;
  const subDt = dt / subSteps;

  for (let i = sim.bullets.length - 1; i >= 0; i--) {
    const b = sim.bullets[i];
    b.life -= dt;
    let remove = b.life <= 0;

    for (let s = 0; s < subSteps && !remove; s++) {
      b.x += b.vx * subDt;
      b.y += b.vy * subDt;

      // Wall bounce
      let bounced = false;
      if (b.x - b.radius < TANK_LEFT) {
        b.x = TANK_LEFT + b.radius;
        b.vx = Math.abs(b.vx);
        bounced = true;
      } else if (b.x + b.radius > TANK_RIGHT) {
        b.x = TANK_RIGHT - b.radius;
        b.vx = -Math.abs(b.vx);
        bounced = true;
      }
      if (b.y - b.radius < TANK_TOP) {
        b.y = TANK_TOP + b.radius;
        b.vy = Math.abs(b.vy);
        bounced = true;
      } else if (b.y + b.radius > TANK_BOTTOM) {
        b.y = TANK_BOTTOM - b.radius;
        b.vy = -Math.abs(b.vy);
        bounced = true;
      }

      // Obstacle bounce
      for (const obs of sim.obstacles) {
        const col = resolveCircleRect(b.x, b.y, b.radius, obs);
        if (col.hit) {
          b.x += col.nx * col.pen;
          b.y += col.ny * col.pen;
          const dot = b.vx * col.nx + b.vy * col.ny;
          if (dot < 0) {
            b.vx -= 2 * dot * col.nx;
            b.vy -= 2 * dot * col.ny;
            bounced = true;
          }
        }
      }

      if (bounced) {
        b.bouncesLeft -= 1;
        spawnParticles(sim, b.x, b.y, b.color, 3, 30, 90);
        if (b.bouncesLeft < 0) {
          remove = true;
          break;
        }
      }

      // Hit tanks (free-for-all: hits any tank other than owner)
      for (const t of sim.tanks) {
        if (!t.alive || t.team === b.ownerTeam) continue;
        const dx = b.x - t.x;
        const dy = b.y - t.y;
        const hitR = TANK_RADIUS + b.radius;
        if (dx * dx + dy * dy <= hitR * hitR) {
          t.hp = Math.max(0, t.hp - BULLET_DAMAGE);
          t.flash = 0.16;
          // Knockback
          const bLen = Math.hypot(b.vx, b.vy) || 1;
          t.vx += (b.vx / bLen) * 28;
          t.vy += (b.vy / bLen) * 28;
          spawnParticles(sim, b.x, b.y, b.color, 8, 60, 170);
          sim.trauma = Math.min(1, sim.trauma + 0.25);
          pushEvent(sim, { type: "HIT", team: t.team });
          remove = true;

          if (t.hp <= 0) {
            t.alive = false;
            const f = sim.factions[t.team];
            spawnParticles(sim, t.x, t.y, f.color, 26, 70, 240);
            sim.trauma = Math.min(1, sim.trauma + 0.65);
            sim.hitStopUntil = Math.max(sim.hitStopUntil, 0.08);
            sim.banner = {
              text: `${f.shortName.toUpperCase()} DESTROYED!`,
              color: f.color,
              remaining: 1.2,
            };
            pushEvent(sim, {
              type: "ELIMINATED",
              team: t.team,
              label: `${f.shortName} DESTROYED!`,
              color: f.color,
            });
          }
          break;
        }
      }
    }

    if (remove) sim.bullets.splice(i, 1);
  }

  // Bullet-vs-bullet ricochet bounce
  for (let i = 0; i < sim.bullets.length; i++) {
    for (let j = i + 1; j < sim.bullets.length; j++) {
      const a = sim.bullets[i];
      const b = sim.bullets[j];
      if (a.ownerTeam === b.ownerTeam) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const minD = a.radius + b.radius;
      const d2 = dx * dx + dy * dy;
      if (d2 >= minD * minD || d2 < 0.001) continue;
      const d = Math.sqrt(d2);
      const nx = dx / d;
      const ny = dy / d;
      const overlap = (minD - d) * 0.5;
      a.x -= nx * overlap;
      a.y -= ny * overlap;
      b.x += nx * overlap;
      b.y += ny * overlap;
      // Swap velocity along normal
      const rvx = b.vx - a.vx;
      const rvy = b.vy - a.vy;
      const vn = rvx * nx + rvy * ny;
      if (vn < 0) {
        a.vx += vn * nx;
        a.vy += vn * ny;
        b.vx -= vn * nx;
        b.vy -= vn * ny;
        spawnParticles(sim, (a.x + b.x) / 2, (a.y + b.y) / 2, "#F59E0B", 3, 40, 100);
        pushEvent(sim, { type: "BOUNCE" });
      }
    }
  }

  // Update particles in real time so explosions stay crisp during hit-stop
  for (let i = sim.particles.length - 1; i >= 0; i--) {
    const p = sim.particles[i];
    p.x += p.vx * realDt;
    p.y += p.vy * realDt;
    p.vx *= 0.93;
    p.vy *= 0.93;
    p.life -= realDt;
    if (p.life <= 0) sim.particles.splice(i, 1);
  }

  // Winner check (supports joint victory when last survivors die in the same tick)
  const survivors = sim.tanks.filter((t) => t.alive);
  if (survivors.length === 1) {
    sim.finished = true;
    sim.winnerTeam = survivors[0].team;
    sim.winnerTeams = [survivors[0].team];
    sim.bullets = [];
    const w = sim.factions[sim.winnerTeam];
    sim.banner = {
      text: `${w.shortName.toUpperCase()} WINS!`,
      color: w.color,
      remaining: 99,
    };
    spawnParticles(sim, survivors[0].x, survivors[0].y, w.color, 34, 60, 220);
    pushEvent(sim, {
      type: "WINNER",
      team: sim.winnerTeam,
      label: `${w.shortName} WINS!`,
      color: w.color,
    });
  } else if (survivors.length === 0) {
    const joint = prevAliveTeams.length > 0 ? prevAliveTeams : [0];
    sim.finished = true;
    sim.winnerTeam = joint[0];
    sim.winnerTeams = joint;
    sim.bullets = [];
    const names = joint.map((idx) => sim.factions[idx]?.shortName).filter(Boolean).join(" & ");
    sim.banner = {
      text: `${names} JOINT WIN!`,
      color: "#F59E0B",
      remaining: 99,
    };
    pushEvent(sim, {
      type: "WINNER",
      team: joint[0],
      label: `${names} 공동 승리!`,
      color: "#F59E0B",
    });
  }
}
