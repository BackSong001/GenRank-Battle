import colors from "@/data/colors.json";
import { drawBrandMark } from "./brand-canvas";
import { drawWinnerBanner } from "./winner-banner";
import {
  TERR_ARENA_H,
  TERR_ARENA_W,
  TERR_BOTTOM,
  TERR_HEADER_H,
  TERR_LEFT,
  TERR_MAX_TIME,
  TERR_RIGHT,
  TERR_TOP,
  type TerritorySimulation,
} from "./territory-engine";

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

export function renderTerritorySimulation(
  ctx: CanvasRenderingContext2D,
  sim: TerritorySimulation
): void {
  ctx.fillStyle = colors.arena.backdrop;
  ctx.fillRect(0, 0, TERR_ARENA_W, TERR_ARENA_H);

  const shake = sim.trauma * sim.trauma * 6;
  const sx = shake > 0.1 ? Math.sin(sim.shakeTime * 1.7) * shake : 0;
  const sy = shake > 0.1 ? Math.sin(sim.shakeTime * 2.3) * shake : 0;

  const arenaW = TERR_RIGHT - TERR_LEFT;
  const arenaH = TERR_BOTTOM - TERR_TOP;

  ctx.save();
  roundedRect(ctx, TERR_LEFT, TERR_TOP, arenaW, arenaH, 20);
  ctx.clip();
  ctx.translate(sx, sy);

  // Voronoi polygon cells (deep neon tint on dark OLED board, reference video look)
  const pulse = 0.72 + Math.sin(performance.now() * 0.008) * 0.16;
  for (const c of sim.cells) {
    if (c.polygon.length < 3) continue;
    const f = sim.factions[c.owner];
    const isWinnerCell = sim.finished && sim.winnerTeam === c.owner;

    ctx.beginPath();
    ctx.moveTo(c.polygon[0].x, c.polygon[0].y);
    for (let i = 1; i < c.polygon.length; i++) {
      ctx.lineTo(c.polygon[i].x, c.polygon[i].y);
    }
    ctx.closePath();

    ctx.fillStyle = f.color;
    ctx.globalAlpha = sim.finished
      ? isWinnerCell
        ? pulse
        : 0.08
      : c.flash > 0
        ? 0.9
        : 0.34;
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.strokeStyle = isWinnerCell
      ? "rgba(255, 255, 255, 0.95)"
      : "rgba(255, 255, 255, 0.16)";
    ctx.lineWidth = isWinnerCell ? 3 : 1.25;
    ctx.stroke();
  }

  // Impact spark particles
  for (const p of sim.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Capture shockwave rings
  for (const r of sim.rings) {
    ctx.globalAlpha = Math.max(0, r.life / r.maxLife) * 0.85;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Orbs (Comet / Spread projectiles)
  for (const o of sim.orbs) {
    const f = sim.factions[o.team];
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.radius + 3, 0, Math.PI * 2);
    ctx.fillStyle = `${f.color}44`;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(o.x, o.y, o.radius, 0, Math.PI * 2);
    ctx.fillStyle = f.color;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#FFFFFF";
    ctx.stroke();
  }

  // Leader zig-zag trails
  for (const u of sim.units) {
    if (!u.isLeader || u.trail.length < 2) continue;
    const f = sim.factions[u.team];
    ctx.beginPath();
    ctx.moveTo(u.trail[0].x, u.trail[0].y);
    for (let i = 1; i < u.trail.length; i++) {
      ctx.lineTo(u.trail[i].x, u.trail[i].y);
    }
    ctx.strokeStyle = f.color;
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.55;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Units (leaders with brand icons, minions as crisp dots)
  for (const u of sim.units) {
    const f = sim.factions[u.team];
    ctx.beginPath();
    ctx.arc(u.x, u.y, u.radius, 0, Math.PI * 2);
    ctx.fillStyle = f.color;
    ctx.fill();
    ctx.lineWidth = u.isLeader ? 2.5 : 1.5;
    ctx.strokeStyle = "#FFFFFF";
    ctx.stroke();

    if (u.isLeader) {
      drawBrandMark(ctx, f.modelId, u.x, u.y, u.radius * 0.68, "#FFFFFF");
    }
  }

  ctx.restore();

  // Outer arena border
  ctx.strokeStyle = colors.arena.border;
  ctx.lineWidth = 2;
  roundedRect(ctx, TERR_LEFT, TERR_TOP, arenaW, arenaH, 20);
  ctx.stroke();

  // Embedded Top Header (deep OLED dark neon bar matching reference video)
  ctx.fillStyle = colors.arena.backdrop;
  ctx.fillRect(0, 0, TERR_ARENA_W, TERR_HEADER_H);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "900 28px system-ui, -apple-system, sans-serif";
  ctx.fillStyle = "#F8FAFC";
  ctx.fillText("WHO TAKES THE BOARD?", TERR_ARENA_W / 2 - 42, 30);

  const remain = Math.max(0, Math.ceil(TERR_MAX_TIME - sim.elapsed));
  ctx.font = "800 18px system-ui, sans-serif";
  ctx.fillStyle = remain <= 10 ? "#F43F5E" : "#FACC15";
  ctx.fillText(`${remain}s`, TERR_ARENA_W - 56, 30);

  // Stacked live territory bar (reference video style)
  const totalCells = Math.max(1, sim.cells.length);
  const barX = 18;
  const barY = 56;
  const barW = TERR_ARENA_W - 36;
  const barH = 30;
  let curX = barX;

  ctx.save();
  roundedRect(ctx, barX, barY, barW, barH, 8);
  ctx.clip();
  sim.factions.forEach((f, idx) => {
    const count = sim.counts[idx] ?? 0;
    if (count <= 0) return;
    const segW = (count / totalCells) * barW;
    ctx.fillStyle = f.color;
    ctx.fillRect(curX, barY, segW + 0.5, barH);
    if (segW >= 32) {
      ctx.fillStyle = "#05070B";
      ctx.font = "900 14px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(String(count), curX + segW / 2, barY + barH / 2 + 1);
    }
    curX += segW;
  });
  ctx.restore();

  // 6 AI Trait badges row (dark framed neon border cards)
  const n = sim.factions.length;
  const colW = (TERR_ARENA_W - 36) / Math.max(1, n);
  sim.factions.forEach((f, idx) => {
    const cx = 18 + colW * idx + colW / 2;
    const dead = sim.eliminated[idx];
    roundedRect(ctx, 18 + colW * idx + 3, 96, colW - 6, 42, 10);
    ctx.fillStyle = dead ? "#0B0F19" : "#0F172A";
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = dead ? "#1E293B" : f.color;
    ctx.stroke();

    ctx.fillStyle = dead ? "#475569" : f.color;
    ctx.font = "900 10px system-ui, sans-serif";
    ctx.fillText(sim.traits[idx] ?? "", cx, 110);

    ctx.fillStyle = dead ? "#475569" : "#F8FAFC";
    ctx.font = "800 11px system-ui, sans-serif";
    ctx.fillText(dead ? "OUT" : `${sim.counts[idx]}칸`, cx, 126);
  });

  // Winner or Event Banner overlay
  if (sim.finished && sim.winnerTeam !== null && sim.factions[sim.winnerTeam]) {
    const w = sim.factions[sim.winnerTeam];
    drawWinnerBanner(
      ctx,
      TERR_ARENA_W,
      TERR_ARENA_H,
      [w],
      `${sim.counts[sim.winnerTeam]}칸 점령 · ${w.topAnswer}`
    );
  } else if (sim.banner) {
    const b = sim.banner;
    const by = TERR_ARENA_H * 0.85;
    ctx.save();
    roundedRect(ctx, 64, by - 32, TERR_ARENA_W - 128, 64, 16);
    ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = b.color;
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 28px system-ui, sans-serif";
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(b.text, TERR_ARENA_W / 2, by);
    ctx.restore();
  }
}
