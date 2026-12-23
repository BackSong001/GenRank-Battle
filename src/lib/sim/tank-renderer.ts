import colors from "@/data/colors.json";
import { drawBrandMark } from "./brand-canvas";
import { drawWinnerBanner } from "./winner-banner";
import {
  TANK_ARENA_H,
  TANK_ARENA_W,
  TANK_BOTTOM,
  TANK_HEADER_H,
  TANK_LEFT,
  TANK_RADIUS,
  TANK_RIGHT,
  TANK_TOP,
  type TankSimulation,
} from "./tank-engine";

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function renderTankSimulation(
  ctx: CanvasRenderingContext2D,
  sim: TankSimulation
): void {
  ctx.fillStyle = colors.arena.backdrop;
  ctx.fillRect(0, 0, TANK_ARENA_W, TANK_ARENA_H);

  // Trauma-based smooth screen shake (summed sines)
  const shake = sim.trauma * sim.trauma * 10;
  const sx = shake > 0.1 ? Math.sin(sim.shakeTime * 1.7) * shake : 0;
  const sy = shake > 0.1 ? Math.sin(sim.shakeTime * 2.3) * shake : 0;

  const arenaW = TANK_RIGHT - TANK_LEFT;
  const arenaH = TANK_BOTTOM - TANK_TOP;

  ctx.save();
  roundedRect(ctx, TANK_LEFT, TANK_TOP, arenaW, arenaH, 20);
  ctx.clip();

  ctx.translate(sx, sy);

  // Arena floor
  ctx.fillStyle = colors.arena.surface;
  ctx.fillRect(TANK_LEFT - 20, TANK_TOP - 20, arenaW + 40, arenaH + 40);

  // Subtle floor grid
  ctx.strokeStyle = colors.arena.grid;
  ctx.lineWidth = 1;
  for (let gx = TANK_LEFT; gx <= TANK_RIGHT; gx += 48) {
    ctx.beginPath();
    ctx.moveTo(gx, TANK_TOP);
    ctx.lineTo(gx, TANK_BOTTOM);
    ctx.stroke();
  }
  for (let gy = TANK_TOP; gy <= TANK_BOTTOM; gy += 48) {
    ctx.beginPath();
    ctx.moveTo(TANK_LEFT, gy);
    ctx.lineTo(TANK_RIGHT, gy);
    ctx.stroke();
  }

  // Obstacles (dark slate metallic blocks)
  for (const obs of sim.obstacles) {
    roundedRect(ctx, obs.x, obs.y, obs.w, obs.h, 8);
    ctx.fillStyle = "#1E293B";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#475569";
    ctx.stroke();
  }

  // Particles
  for (const p of sim.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Bouncing bullets
  for (const b of sim.bullets) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius + 2.5, 0, Math.PI * 2);
    ctx.fillStyle = `${b.color}38`;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fillStyle = b.color;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#FFFFFF";
    ctx.stroke();
  }

  // Tanks + Turrets + Brand Icons + HP Bars
  for (const t of sim.tanks) {
    if (!t.alive) continue;
    const f = sim.factions[t.team];

    // Turret barrel
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.rotate(t.turretAngle);
    const barrelLen = TANK_RADIUS + 11 - t.recoil * 5;
    roundedRect(ctx, 4, -5, barrelLen, 10, 4);
    ctx.fillStyle = "#0F172A";
    ctx.fill();
    ctx.restore();

    // Tank chassis ring
    ctx.beginPath();
    ctx.arc(t.x, t.y, TANK_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = t.flash > 0 ? "#FFFFFF" : f.color;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = t.flash > 0 ? f.color : "#0F172A";
    ctx.stroke();

    // AI Brand logo
    drawBrandMark(
      ctx,
      f.modelId,
      t.x,
      t.y,
      TANK_RADIUS * 0.62,
      t.flash > 0 ? f.color : "#FFFFFF"
    );

    // HP Bar above tank
    const hpRatio = Math.max(0, t.hp / t.maxHp);
    const barW = 46;
    const barH = 7;
    const bx = t.x - barW / 2;
    const by = t.y - TANK_RADIUS - 16;

    roundedRect(ctx, bx, by, barW, barH, 3.5);
    ctx.fillStyle = "#E2E8F0";
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(15, 23, 42, 0.3)";
    ctx.stroke();

    if (hpRatio > 0) {
      roundedRect(ctx, bx + 1, by + 1, Math.max(3, (barW - 2) * hpRatio), barH - 2, 2.5);
      ctx.fillStyle =
        hpRatio > 0.5 ? colors.positive : hpRatio > 0.25 ? colors.warning : colors.negative;
      ctx.fill();
    }
  }

  ctx.restore();

  // Outer arena border
  ctx.strokeStyle = sim.overdrive && !sim.finished ? colors.negative : colors.arena.border;
  ctx.lineWidth = sim.overdrive && !sim.finished ? 3 : 2;
  roundedRect(ctx, TANK_LEFT, TANK_TOP, arenaW, arenaH, 20);
  ctx.stroke();

  // Embedded Top Header (deep OLED dark neon bar)
  ctx.fillStyle = colors.arena.backdrop;
  ctx.fillRect(0, 0, TANK_ARENA_W, TANK_HEADER_H);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "900 30px system-ui, -apple-system, sans-serif";
  ctx.fillStyle = "#FACC15";
  ctx.fillText("6 AI Tank FFA.", TANK_ARENA_W * 0.32, 34);
  ctx.fillStyle = "#F8FAFC";
  ctx.fillText("Ricochet & Survive.", TANK_ARENA_W * 0.67, 34);

  const n = sim.factions.length;
  const colW = (TANK_ARENA_W - 36) / Math.max(1, n);
  sim.tanks.forEach((t, idx) => {
    const f = sim.factions[idx];
    const cx = 18 + colW * idx + colW / 2;
    const dead = !t.alive;

    roundedRect(ctx, 18 + colW * idx + 3, 62, colW - 6, 60, 12);
    ctx.fillStyle = dead ? "#0B0F19" : "#0F172A";
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = dead ? "#1E293B" : f.color;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx - colW * 0.24, 82, 11, 0, Math.PI * 2);
    ctx.fillStyle = dead ? "#334155" : f.color;
    ctx.fill();
    if (dead) {
      ctx.fillStyle = "#94A3B8";
      ctx.font = "900 10px system-ui, sans-serif";
      ctx.fillText("X", cx - colW * 0.24, 82);
    } else {
      drawBrandMark(ctx, f.modelId, cx - colW * 0.24, 82, 7.6, "#05070B");
    }

    ctx.fillStyle = dead ? "#475569" : "#F8FAFC";
    ctx.font = "900 18px system-ui, sans-serif";
    ctx.fillText(`${t.hp}`, cx + colW * 0.16, 83);

    ctx.fillStyle = dead ? "#475569" : "#CBD5E1";
    ctx.font = "700 10px system-ui, sans-serif";
    ctx.fillText(f.shortName, cx, 109);
  });

  // Winner or Event Banner overlay
  if (sim.finished && sim.winnerTeams.length > 0) {
    const winners = sim.winnerTeams
      .map((idx) => sim.factions[idx])
      .filter((f): f is NonNullable<typeof f> => Boolean(f));
    const sub =
      winners.length === 1 ? winners[0].topAnswer : "동시 사망 공동 승리!";
    drawWinnerBanner(ctx, TANK_ARENA_W, TANK_ARENA_H, winners, sub);
  } else if (sim.banner) {
    const b = sim.banner;
    const by = TANK_ARENA_H * 0.85;
    ctx.save();
    roundedRect(ctx, 84, by - 30, TANK_ARENA_W - 168, 60, 16);
    ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = b.color;
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 30px system-ui, sans-serif";
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(b.text, TANK_ARENA_W / 2, by);
    ctx.restore();
  }
}
