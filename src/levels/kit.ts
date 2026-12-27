import type { Builder } from './builder';

export function rng(seed: number) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/** Wall across the lane with a 3 m opening at z = zc. Hidden wings stop players going round it. */
export function doorway(b: Builder, x: number, y = 0, o: { zc?: number; z0?: number; z1?: number; h?: number; mat?: string; w?: number; doorH?: number } = {}) {
  const zc = o.zc ?? 0, z0 = o.z0 ?? -4.6, z1 = o.z1 ?? 4.2, h = o.h ?? 4.4, m = o.mat ?? 'wall', w = (o.w ?? 3) / 2, dh = o.doorH ?? 3;
  const X: [number, number] = [x - 0.35, x + 0.35];
  if (zc - w > z0) b.box(X, [y, y + h], [z0, zc - w], m);
  if (zc + w < z1) b.box(X, [y, y + h], [zc + w, z1], m);
  b.box(X, [y + dh, y + h], [zc - w, zc + w], m);
  b.box(X, [y - 3, y + 14], [z1, z1 + 6], m, { hidden: true });
  b.box(X, [y - 3, y + 14], [z0 - 6, z0], m, { hidden: true });
  b.box(X, [y + h, y + 14], [z0, z1], m, { hidden: true });
}
/** Solid barrier across the lane. */
export function endWall(b: Builder, x: number, y = 0, o: { z0?: number; z1?: number; h?: number; mat?: string; t?: number; top?: boolean; back?: boolean } = {}) {
  const z0 = o.z0 ?? -4.6, z1 = o.z1 ?? 4.2, h = o.h ?? 4.4, t = (o.t ?? 0.7) / 2, m = o.mat ?? 'wall';
  b.box([x - t, x + t], [y, y + h], [z0, z1], m);
  if (o.top === false) return;
  b.box([x - t, x + t], [y - 3, y + 14], [z1, z1 + 6], m, { hidden: true });
  if (o.back !== false) b.box([x - t, x + t], [y - 3, y + 14], [z0 - 6, z0], m, { hidden: true });
  b.box([x - t, x + t], [y + h, y + 14], [z0, z1], m, { hidden: true });
}
