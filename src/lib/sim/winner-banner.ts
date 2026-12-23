import type { AiFaction } from "../genrank-types";
import { drawBrandMark } from "./brand-canvas";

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

/**
 * Shared high-impact winner overlay with large pulsing AI brand icon(s).
 * Supports both single winner and joint winners (e.g. simultaneous tank KO).
 */
export function drawWinnerBanner(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  winners: AiFaction[],
  subtitle?: string
): void {
  if (winners.length === 0) return;

  const isJoint = winners.length > 1;
  const cx = width / 2;
  const cy = height * 0.54;
  const pulse = 1 + Math.sin(performance.now() * 0.006) * 0.05;
  const primaryColor = isJoint ? "#F59E0B" : winners[0].color;

  ctx.save();
  // Subtle dark scrim to make winner pop
  ctx.fillStyle = "rgba(15, 23, 42, 0.34)";
  ctx.fillRect(0, 148, width, height - 148);

  const cardW = Math.min(width - 68, isJoint ? 560 : 490);
  const cardH = subtitle ? 236 : 206;
  const cardX = cx - cardW / 2;
  const cardY = cy - cardH / 2;

  // Outer glow ring behind card
  ctx.shadowColor = primaryColor;
  ctx.shadowBlur = 32;
  roundedRect(ctx, cardX, cardY, cardW, cardH, 26);
  ctx.fillStyle = "rgba(15, 23, 42, 0.94)";
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.lineWidth = 4;
  ctx.strokeStyle = primaryColor;
  ctx.stroke();

  // Winner AI icon badge(s)
  const iconRadius = isJoint ? 32 : 38;
  const spacing = iconRadius * 2.45;
  const startX = cx - ((winners.length - 1) * spacing) / 2;
  const iconY = cardY + 66;

  winners.forEach((w, idx) => {
    const ix = startX + idx * spacing;
    ctx.beginPath();
    ctx.arc(ix, iconY, (iconRadius + 7) * pulse, 0, Math.PI * 2);
    ctx.strokeStyle = w.color;
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.55;
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.beginPath();
    ctx.arc(ix, iconY, iconRadius, 0, Math.PI * 2);
    ctx.fillStyle = w.color;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#FFFFFF";
    ctx.stroke();

    drawBrandMark(ctx, w.modelId, ix, iconY, iconRadius * 0.64, "#FFFFFF");
  });

  // Label tag
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "800 13px system-ui, -apple-system, sans-serif";
  ctx.fillStyle = isJoint ? "#FDE047" : primaryColor;
  ctx.fillText(isJoint ? "SIMULTANEOUS KO · JOINT VICTORY" : "FINAL CHAMPION", cx, cardY + 128);

  // Big bold title
  const title = isJoint
    ? `${winners.map((w) => w.shortName).join(" & ")} 공동 승리!`
    : `${winners[0].shortName.toUpperCase()} WINS!`;
  ctx.font = `900 ${isJoint ? 28 : 40}px system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillText(title, cx, cardY + 162);

  if (subtitle) {
    ctx.font = "700 18px system-ui, -apple-system, sans-serif";
    ctx.fillStyle = "#CBD5E1";
    const clipped = subtitle.length > 34 ? `${subtitle.slice(0, 34)}…` : subtitle;
    ctx.fillText(clipped, cx, cardY + 198);
  }

  ctx.restore();
}
