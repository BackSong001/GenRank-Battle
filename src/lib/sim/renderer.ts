import colors from "@/data/colors.json";
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  BASE_BOTTOM,
  BASE_LEFT,
  BASE_RIGHT,
  BASE_TOP,
  HEADER_HEIGHT,
  getArenaBounds,
  type SwarmSimulation,
} from "./engine";
import { drawBrandMark } from "./brand-canvas";
import { drawWinnerBanner } from "./winner-banner";

function drawRoundedRect(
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

export function renderSimulation(
  ctx: CanvasRenderingContext2D,
  sim: SwarmSimulation
): void {
  // Clean light GenRank backdrop
  ctx.fillStyle = colors.arena.backdrop;
  ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

  // Arena frame with camera zoom transform
  ctx.save();
  const arenaX = BASE_LEFT;
  const arenaY = BASE_TOP;
  const arenaW = BASE_RIGHT - BASE_LEFT;
  const arenaH = BASE_BOTTOM - BASE_TOP;
  const arenaCenterX = arenaX + arenaW / 2;
  const arenaCenterY = arenaY + arenaH / 2;

  drawRoundedRect(ctx, arenaX, arenaY, arenaW, arenaH, 20);
  ctx.clip();

  // Inner light arena background
  const bgGrad = ctx.createRadialGradient(
    arenaCenterX,
    arenaCenterY,
    40,
    arenaCenterX,
    arenaCenterY,
    arenaH * 0.65
  );
  bgGrad.addColorStop(0, colors.surface);
  bgGrad.addColorStop(1, colors.arena.surface);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(arenaX, arenaY, arenaW, arenaH);

  // Camera shake & zoom
  const shakeX =
    sim.camera.shake > 0.2 ? (Math.random() - 0.5) * sim.camera.shake * 2 : 0;
  const shakeY =
    sim.camera.shake > 0.2 ? (Math.random() - 0.5) * sim.camera.shake * 2 : 0;

  ctx.translate(arenaCenterX + shakeX, arenaCenterY + shakeY);
  ctx.scale(sim.camera.zoom, sim.camera.zoom);
  ctx.translate(-sim.camera.x, -sim.camera.y);

  // Subtle dashboard grid inside arena
  ctx.strokeStyle = colors.arena.grid;
  ctx.lineWidth = 1;
  for (let gx = BASE_LEFT; gx <= BASE_RIGHT; gx += 48) {
    ctx.beginPath();
    ctx.moveTo(gx, BASE_TOP);
    ctx.lineTo(gx, BASE_BOTTOM);
    ctx.stroke();
  }
  for (let gy = BASE_TOP; gy <= BASE_BOTTOM; gy += 48) {
    ctx.beginPath();
    ctx.moveTo(BASE_LEFT, gy);
    ctx.lineTo(BASE_RIGHT, gy);
    ctx.stroke();
  }

  // Sudden Death shrinking red danger zone + bold red wall (kept clearly visible while zooming in)
  const bounds = getArenaBounds(sim);
  if (sim.suddenDeath) {
    // Semi-transparent red fill outside the shrinking box (evenodd cutout)
    ctx.save();
    ctx.fillStyle = "rgba(220, 38, 38, 0.16)";
    ctx.beginPath();
    ctx.rect(BASE_LEFT - 200, BASE_TOP - 200, arenaW + 400, arenaH + 400);
    ctx.rect(
      bounds.left,
      bounds.top,
      bounds.right - bounds.left,
      bounds.bottom - bounds.top
    );
    ctx.fill("evenodd");
    ctx.restore();

    // Crisp bold red shrinking wall
    ctx.save();
    ctx.strokeStyle = "#DC2626";
    ctx.lineWidth = 5;
    drawRoundedRect(
      ctx,
      bounds.left,
      bounds.top,
      bounds.right - bounds.left,
      bounds.bottom - bounds.top,
      12
    );
    ctx.stroke();

    // Inner dashed warning line
    ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([10, 8]);
    drawRoundedRect(
      ctx,
      bounds.left,
      bounds.top,
      bounds.right - bounds.left,
      bounds.bottom - bounds.top,
      12
    );
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Spotlight ring when focusing a lone survivor or final finish
  if (sim.highlight && sim.highlight.focusTeam !== null) {
    const focus = sim.units.find((u) => u.team === sim.highlight?.focusTeam);
    if (focus) {
      const pulse = 1 + Math.sin(performance.now() * 0.012) * 0.14;
      ctx.save();
      ctx.beginPath();
      ctx.arc(focus.x, focus.y, focus.radius * 2.8 * pulse, 0, Math.PI * 2);
      ctx.strokeStyle = sim.highlight.color;
      ctx.lineWidth = 3.5;
      ctx.globalAlpha = 0.85;
      ctx.stroke();
      ctx.restore();
    }
  }

  // Particles
  for (let i = 0; i < sim.particles.length; i++) {
    const p = sim.particles[i];
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Draw units with recognizable AI brand marks
  for (let i = 0; i < sim.units.length; i++) {
    const u = sim.units[i];
    const faction = sim.factions[u.team];
    const r = u.radius * u.scale;

    ctx.beginPath();
    ctx.arc(u.x, u.y, r, 0, Math.PI * 2);
    ctx.fillStyle = u.flash > 0 ? "#FFFFFF" : faction.color;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = u.flash > 0 ? faction.color : "rgba(15, 23, 42, 0.22)";
    ctx.stroke();

    drawBrandMark(
      ctx,
      faction.modelId,
      u.x,
      u.y,
      r * 0.68,
      u.flash > 0 ? faction.color : "#FFFFFF"
    );
  }

  ctx.restore();

  // Outer arena border
  ctx.strokeStyle =
    sim.suddenDeath && !sim.finished ? colors.negative : colors.arena.border;
  ctx.lineWidth = sim.suddenDeath && !sim.finished ? 3 : 2;
  drawRoundedRect(ctx, arenaX, arenaY, arenaW, arenaH, 20);
  ctx.stroke();

  // Embedded Top Header (clean GenRank light bar, included in 9:16 WebM recordings)
  ctx.fillStyle = colors.arena.backdrop;
  ctx.fillRect(0, 0, ARENA_WIDTH, HEADER_HEIGHT);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "900 30px system-ui, -apple-system, sans-serif";
  ctx.fillStyle = colors.accent;
  ctx.fillText("6 AI Battle.", ARENA_WIDTH * 0.32, 34);
  ctx.fillStyle = colors.text;
  ctx.fillText("Last one left wins.", ARENA_WIDTH * 0.64, 34);

  // 6 AI Live Counter Row
  const n = sim.factions.length;
  const colW = (ARENA_WIDTH - 36) / Math.max(1, n);
  sim.factions.forEach((f, idx) => {
    const cx = 18 + colW * idx + colW / 2;
    const count = sim.counts[idx] ?? 0;
    const eliminated = count === 0;

    drawRoundedRect(ctx, 18 + colW * idx + 3, 62, colW - 6, 60, 12);
    ctx.fillStyle = eliminated ? colors.surfaceMuted : colors.surface;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = eliminated ? colors.border : f.color;
    ctx.stroke();

    // Brand logo badge
    ctx.beginPath();
    ctx.arc(cx - colW * 0.22, 82, 12, 0, Math.PI * 2);
    ctx.fillStyle = eliminated ? "#94A3B8" : f.color;
    ctx.fill();

    if (eliminated) {
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 10px system-ui, sans-serif";
      ctx.fillText("X", cx - colW * 0.22, 82);
    } else {
      drawBrandMark(ctx, f.modelId, cx - colW * 0.22, 82, 8.2, "#FFFFFF");
    }

    // Count number
    ctx.fillStyle = eliminated ? "#94A3B8" : colors.text;
    ctx.font = "900 22px system-ui, sans-serif";
    ctx.fillText(String(count), cx + colW * 0.16, 83);

    // Short AI Name
    ctx.fillStyle = eliminated ? "#94A3B8" : colors.textSecondary;
    ctx.font = "700 10px system-ui, sans-serif";
    ctx.fillText(f.shortName, cx, 109);
  });

  // Dramatic Highlight Overlay Banner inside Arena
  if (sim.highlight) {
    const h = sim.highlight;
    if (h.kind === "WINNER" && sim.winnerTeam !== null && sim.factions[sim.winnerTeam]) {
      const w = sim.factions[sim.winnerTeam];
      drawWinnerBanner(ctx, ARENA_WIDTH, ARENA_HEIGHT, [w], w.topAnswer);
    } else {
      const bannerY = ARENA_HEIGHT * 0.84;
      ctx.save();
      drawRoundedRect(
        ctx,
        76,
        bannerY - 40,
        ARENA_WIDTH - 152,
        h.subtext ? 82 : 58,
        16
      );
      ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = h.color;
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "900 34px system-ui, -apple-system, sans-serif";
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(h.text, ARENA_WIDTH / 2, h.subtext ? bannerY - 12 : bannerY - 10);

      if (h.subtext) {
        ctx.font = "800 18px system-ui, sans-serif";
        ctx.fillStyle = "#E2E8F0";
        const clipped =
          h.subtext.length > 34 ? `${h.subtext.slice(0, 34)}…` : h.subtext;
        ctx.fillText(clipped, ARENA_WIDTH / 2, bannerY + 20);
      }
      ctx.restore();
    }
  }
}
