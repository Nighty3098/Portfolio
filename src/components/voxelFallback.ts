import { buildModel } from "./voxelModel";

/**
 * Flat front-view portrait of the voxel character, painted with the 2D canvas
 * API. Used when WebGL is unavailable so the hero still shows the mascot.
 */
export function drawVoxelFallback(canvas: HTMLCanvasElement) {
  const host = canvas.parentElement;
  const ctx = canvas.getContext("2d");
  if (!host || !ctx) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = host.clientWidth;
  const h = host.clientHeight;
  if (w < 2 || h < 2) return;

  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const model = buildModel();
  const parts = [
    model.body,
    model.head,
    model.eyes,
    model.pupils,
    model.arm,
    model.armL,
    model.forearmL,
    model.legs,
    model.shins,
    model.laptop,
    model.glow,
  ];

  // Keep the front-most voxel of every (x, y) column so the view stays flat.
  const cells = new Map<string, { x: number; y: number; z: number; c: number }>();
  for (const list of parts) {
    for (const v of list) {
      const k = `${v.x},${v.y}`;
      const prev = cells.get(k);
      if (!prev || v.z > prev.z) cells.set(k, v);
    }
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  cells.forEach((v) => {
    minX = Math.min(minX, v.x);
    maxX = Math.max(maxX, v.x);
    minY = Math.min(minY, v.y);
    maxY = Math.max(maxY, v.y);
  });
  if (!cells.size) return;

  const pad = Math.max(10, Math.min(w, h) * 0.06);
  const spanX = maxX - minX + 1;
  const spanY = maxY - minY + 1;
  const s = Math.min((w - pad * 2) / spanX, (h - pad * 2) / spanY);
  const left = (w - spanX * s) / 2;
  const top = (h - spanY * s) / 2;

  cells.forEach((v) => {
    ctx.fillStyle = `#${v.c.toString(16).padStart(6, "0")}`;
    const px = Math.floor(left + (v.x - minX) * s);
    const py = Math.floor(top + (maxY - v.y) * s);
    ctx.fillRect(px, py, Math.ceil(s) + 1, Math.ceil(s) + 1);
  });
}
