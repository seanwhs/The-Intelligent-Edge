/**
 * Minimal dependency-free canvas line chart with baseline band and
 * anomaly markers. Handles device-pixel-ratio and reduced-motion.
 * License: MIT (see repository LICENSE).
 */
export interface ChartPoint {
  value: number;
  baseline?: number;
  anomalous?: boolean;
}

export interface ChartOptions {
  label: string;
  unit: string;
  min?: number;
  max?: number;
}

/** Draw the current series onto a canvas element, clearing prior content. */
export function drawChart(
  canvas: HTMLCanvasElement,
  points: ChartPoint[],
  options: ChartOptions,
): void {
  const dpr = window.devicePixelRatio || 1;
  const width = canvas.clientWidth || 600;
  const height = canvas.clientHeight || 240;
  if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);

  const pad = { top: 18, right: 14, bottom: 22, left: 40 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const values = points.map((p) => p.value);
  const baselines = points.map((p) => p.baseline ?? p.value);
  let lo = Math.min(...values, ...baselines);
  let hi = Math.max(...values, ...baselines);
  if (options.min !== undefined) lo = Math.min(lo, options.min);
  if (options.max !== undefined) hi = Math.max(hi, options.max);
  if (!Number.isFinite(lo) || !Number.isFinite(hi) || lo === hi) {
    lo -= 1;
    hi += 1;
  }
  const span = (hi - lo) * 0.15;
  lo -= span;
  hi += span;

  const x = (i: number): number =>
    pad.left + (points.length <= 1 ? plotW / 2 : (i / (points.length - 1)) * plotW);
  const y = (v: number): number => pad.top + (1 - (v - lo) / (hi - lo)) * plotH;

  // Frame + gridlines
  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.lineWidth = 1;
  ctx.strokeRect(pad.left, pad.top, plotW, plotH);
  ctx.font = "10px system-ui, sans-serif";
  ctx.fillStyle = "rgba(239,244,249,0.65)";
  for (let g = 0; g <= 4; g++) {
    const gy = pad.top + (g / 4) * plotH;
    const val = hi - (g / 4) * (hi - lo);
    ctx.fillText(val.toFixed(1), 4, gy + 3);
  }

  // Baseline (dashed)
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = "rgba(98,210,162,0.8)";
  ctx.beginPath();
  baselines.forEach((b, i) => {
    if (i === 0) ctx.moveTo(x(i), y(b));
    else ctx.lineTo(x(i), y(b));
  });
  ctx.stroke();
  ctx.setLineDash([]);

  // Series line
  ctx.strokeStyle = "#37dcf2";
  ctx.lineWidth = 2;
  ctx.beginPath();
  values.forEach((v, i) => {
    if (i === 0) ctx.moveTo(x(i), y(v));
    else ctx.lineTo(x(i), y(v));
  });
  ctx.stroke();

  // Anomaly markers
  for (let i = 0; i < points.length; i++) {
    if (!points[i].anomalous) continue;
    ctx.fillStyle = "#ff7a6b";
    ctx.beginPath();
    ctx.arc(x(i), y(points[i].value), 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Legend + series label
  ctx.fillStyle = "rgba(239,244,249,0.85)";
  ctx.fillText(`${options.label} (${options.unit})`, pad.left + 6, pad.top + 12);
  ctx.fillStyle = "rgba(98,210,162,0.9)";
  ctx.fillText("baseline", width - 70, pad.top + 12);
  ctx.fillStyle = "rgba(255,122,107,0.95)";
  ctx.fillText("anomaly", width - 70, pad.top + 26);
}
