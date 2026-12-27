import { BufferAttribute, BufferGeometry, CanvasTexture, Matrix4, Mesh, MeshStandardMaterial, SRGBColorSpace, Vector3 } from 'three';
import type { SignDef } from '../sim/types';

const F = '"Bricolage Grotesque Variable", system-ui, sans-serif', MONO = '"DM Mono", monospace';
interface Style { bg: string | null; fg: string; border?: string; font?: string; weight?: number; glow?: string; stripe?: boolean; r?: number }
export const STYLES: Record<string, Style> = {
  info: { bg: '#f7f1e4', fg: '#26313d', border: '#26313d' }, brand: { bg: '#1f7f78', fg: '#fdf6e8', border: '#fdf6e8' }, warn: { bg: '#f2b632', fg: '#2b2418', border: '#2b2418' }, safe: { bg: '#2f9e5a', fg: '#ffffff', border: '#ffffff', weight: 800 }, danger: { bg: '#d23c2e', fg: '#ffffff', border: '#ffffff', weight: 800 },
  note: { bg: '#fdf3b4', fg: '#4a4230', font: MONO }, form: { bg: '#efe7cf', fg: '#3a3a30', border: '#8c8768', font: MONO }, neon: { bg: '#1c1433', fg: '#ff9ad0', border: '#ff6fbd', glow: '#ff4fb0' }, void: { bg: '#15112b', fg: '#c9c3ff', border: '#6f63d8', font: MONO }, chalk: { bg: null, fg: '#e9e4ff', weight: 500 },
  floorsafe: { bg: null, fg: '#1e7a42', border: '#1e7a42', weight: 800 }, floordanger: { bg: null, fg: '#a82416', border: '#a82416', weight: 800 }, prints: { bg: null, fg: '#a07b52' },
};
export function drawSign(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, text: string, style: string) {
  const s = STYLES[style] ?? STYLES.info, m = Math.min(w, h) * 0.05;
  c.save(); c.translate(x, y); c.clearRect(0, 0, w, h);
  if (s.bg) { c.fillStyle = s.bg; c.beginPath(); c.roundRect(1, 1, w - 2, h - 2, m * 1.4); c.fill(); }
  if (s.border) { c.strokeStyle = s.border; c.lineWidth = Math.max(2, m * 0.45); if (s.glow) { c.shadowColor = s.glow; c.shadowBlur = m * 2; } c.beginPath(); c.roundRect(m, m, w - 2 * m, h - 2 * m, m); c.stroke(); }
  if (style === 'prints') { c.fillStyle = s.fg; for (const [px, py] of [[0.34, 0.36], [0.6, 0.62]]) { c.beginPath(); c.ellipse(w * px, h * py, w * 0.15, h * 0.085, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(w * (px + 0.2), h * py, w * 0.055, h * 0.06, 0, 0, 7); c.fill(); } c.restore(); return; }
  const lines = text.split('\n'), rel = lines.map((_, i) => (i === 0 ? 1 : style === 'form' || style === 'chalk' || style === 'void' || style === 'note' ? 0.86 : 0.68)), pad = m * 3.2;
  const font = (px: number) => `${s.weight ?? 700} ${px}px ${s.font ?? F}`;
  let size = (h - pad * 1.5) / rel.reduce((a, b) => a + b * 1.22, 0);
  lines.forEach((l, i) => { c.font = font(100 * rel[i]); size = Math.min(size, (w - pad * 2) / c.measureText(l).width * 100); });
  c.fillStyle = s.fg; c.textAlign = 'center'; c.textBaseline = 'middle';
  const tot = rel.reduce((a, b) => a + b * size * 1.22, 0); let cy = h / 2 - tot / 2;
  lines.forEach((l, i) => { const lh = rel[i] * size * 1.22; c.font = font(size * rel[i]); c.fillText(l, w / 2, cy + lh / 2 + size * 0.03); cy += lh; });
  c.restore();
}
/** All static signs of a level share one atlas and one draw call. */
export function buildSigns(signs: SignDef[], res: number): { mesh: Mesh; texture: CanvasTexture } | null {
  if (!signs.length) return null;
  const W = 2048, items = signs.map(s => ({ s, w: Math.min(W, Math.round(s.w * res)), h: Math.round(s.h * res), x: 0, y: 0 })).sort((a, b) => b.h - a.h);
  let x = 0, y = 0, row = 0; for (const i of items) { if (x + i.w > W) { x = 0; y += row + 4; row = 0; } i.x = x; i.y = y; x += i.w + 4; row = Math.max(row, i.h); }
  const H = Math.min(4096, 2 ** Math.ceil(Math.log2(Math.max(64, y + row)))); const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d')!;
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [], M = new Matrix4(), v = new Vector3(), n = new Vector3();
  for (const i of items) {
    drawSign(c, i.x, i.y, i.w, i.h, i.s.text, i.s.style);
    const s = i.s, onFloor = s.style.startsWith('floor') || s.style === 'prints';
    M.makeRotationY(s.ry); if (onFloor) M.multiply(new Matrix4().makeRotationX(-Math.PI / 2)); if (s.style === 'prints') M.multiply(new Matrix4().makeRotationZ(Math.PI)); M.setPosition(...s.p);
    const b = pos.length / 3;
    for (const [a, d] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) { v.set(a * s.w, d * s.h, onFloor ? 0.004 : 0.03).applyMatrix4(M); pos.push(v.x, v.y, v.z); n.set(0, 0, 1).transformDirection(M); nor.push(n.x, n.y, n.z); uv.push((i.x + (a + 0.5) * i.w) / W, 1 - (i.y + (0.5 - d) * i.h) / H); }
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const t = new CanvasTexture(cv); t.colorSpace = SRGBColorSpace; t.anisotropy = 4;
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.setIndex(idx);
  const m = new MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.28, roughness: 0.7, alphaTest: 0.4, polygonOffset: true, polygonOffsetFactor: -2 });
  const mesh = new Mesh(g, m); mesh.receiveShadow = true; return { mesh, texture: t };
}
