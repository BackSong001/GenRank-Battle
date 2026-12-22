/**
 * Crisp Canvas 2D brand mark drawer for GPT, Claude, Naver, Gemini, Google, Naver Tab.
 * Centered at (cx, cy) with given radius r.
 */
export function drawBrandMark(
  ctx: CanvasRenderingContext2D,
  modelId: string,
  cx: number,
  cy: number,
  r: number,
  color = "#FFFFFF"
): void {
  const id = modelId.toLowerCase();
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;

  if (id.includes("openai") || id.includes("gpt")) {
    // OpenAI / GPT geometric 6-petal knot
    const ringR = r * 0.42;
    const petalR = r * 0.34;
    ctx.lineWidth = Math.max(1.2, r * 0.19);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const px = Math.cos(a) * ringR;
      const py = Math.sin(a) * ringR;
      ctx.beginPath();
      ctx.arc(px, py, petalR, a - Math.PI * 0.3, a + Math.PI * 1.1);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (id.includes("anthropic") || id.includes("claude")) {
    // Claude starburst (10 crisp rays)
    const spikes = 10;
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i * Math.PI) / spikes - Math.PI / 2;
      const rad = i % 2 === 0 ? r * 0.92 : r * 0.32;
      const x = Math.cos(a) * rad;
      const y = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }

  if (id.includes("gemini")) {
    // Gemini 4-point sparkle
    const s = r * 0.94;
    const k = r * 0.22;
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.quadraticCurveTo(k, -k, s, 0);
    ctx.quadraticCurveTo(k, k, 0, s);
    ctx.quadraticCurveTo(-k, k, -s, 0);
    ctx.quadraticCurveTo(-k, -k, 0, -s);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }

  if (id.includes("google")) {
    // Crisp bold 'G'
    ctx.lineWidth = Math.max(1.8, r * 0.34);
    ctx.lineCap = "butt";
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.62, -0.5, Math.PI * 1.85, false);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(r * 0.78, 0);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (id.includes("naver")) {
    // Bold Naver 'N'
    const w = r * 0.62;
    const h = r * 0.68;
    const bar = Math.max(1.5, r * 0.34);
    ctx.beginPath();
    // Left vertical bar
    ctx.rect(-w, -h, bar, h * 2);
    // Right vertical bar
    ctx.rect(w - bar, -h, bar, h * 2);
    ctx.fill();
    // Diagonal slash
    ctx.beginPath();
    ctx.moveTo(-w, -h);
    ctx.lineTo(-w + bar * 1.05, -h);
    ctx.lineTo(w, h);
    ctx.lineTo(w - bar * 1.05, h);
    ctx.closePath();
    ctx.fill();

    // Small yellow dot to distinguish Naver AI Tab from Naver AI Briefing
    if (id.includes("naver-ai-mode")) {
      ctx.beginPath();
      ctx.arc(w * 0.9, -h * 0.88, r * 0.28, 0, Math.PI * 2);
      ctx.fillStyle = "#FDE047";
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // Fallback dot
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
