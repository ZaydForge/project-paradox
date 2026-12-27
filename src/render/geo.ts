import { BufferAttribute, BufferGeometry, Vector3 } from 'three';

export interface AABB { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number }
const sd = (b: AABB, x: number, y: number, z: number) => {
  const dx = Math.max(b.x0 - x, x - b.x1), dy = Math.max(b.y0 - y, y - b.y1), dz = Math.max(b.z0 - z, z - b.z1);
  const ox = Math.max(dx, 0), oy = Math.max(dy, 0), oz = Math.max(dz, 0);
  return Math.sqrt(ox * ox + oy * oy + oz * oz) + Math.min(Math.max(dx, dy, dz), 0);
};
/** Ambient occlusion from the distance field of the level's boxes, baked into vertex colours at load. */
function ao(near: AABB[], x: number, y: number, z: number, nx: number, ny: number, nz: number) {
  let occ = 0;
  for (const [h, w] of [[0.18, 0.55], [0.5, 0.36], [1.1, 0.22], [2.0, 0.1]]) {
    let d = h; for (const b of near) d = Math.min(d, sd(b, x + nx * h, y + ny * h, z + nz * h));
    occ += w * (h - Math.max(0, d)) / h;
  }
  return 1 - Math.min(0.72, occ * 0.85);
}

export class GeoSink {
  pos: number[] = []; nor: number[] = []; uv: number[] = []; col: number[] = []; idx: number[] = [];
  /** Chamfered box with gridded faces, world-scale UVs and optional baked occlusion. */
  box(b: AABB, o: { bevel?: number; scale?: number; occluders?: AABB[]; cell?: number; off?: [number, number, number]; skipBottom?: boolean } = {}) {
    const sx = b.x1 - b.x0, sy = b.y1 - b.y0, sz = b.z1 - b.z0, bv = Math.min(o.bevel ?? 0.045, Math.min(sx, sy, sz) * 0.3), sc = 1 / (o.scale ?? 2), of = o.off ?? [0, 0, 0];
    const near = o.occluders?.filter(q => q !== b && q.x0 < b.x1 + 2.2 && q.x1 > b.x0 - 2.2 && q.y0 < b.y1 + 2.2 && q.y1 > b.y0 - 2.2 && q.z0 < b.z1 + 2.2 && q.z1 > b.z0 - 2.2) ?? [];
    if (o.occluders) near.push(b);
    const lo = [b.x0, b.y0, b.z0], hi = [b.x1, b.y1, b.z1];
    const vert = (p: number[], n: number[], un: number[]) => {
      this.pos.push(p[0], p[1], p[2]); this.nor.push(n[0], n[1], n[2]);
      const a = Math.abs(un[0]) > 0.5 ? [p[2] + of[2], p[1] + of[1]] : Math.abs(un[1]) > 0.5 ? [p[0] + of[0], p[2] + of[2]] : [p[0] + of[0], p[1] + of[1]];
      this.uv.push(a[0] * sc, a[1] * sc);
      const k = near.length > 1 ? ao(near, p[0], p[1], p[2], n[0], n[1], n[2]) : 1; this.col.push(k, k, k);
      return this.pos.length / 3 - 1;
    };
    const corner: Record<string, number> = {};
    for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) {
      const u = (ax + 1) % 3, v = (ax + 2) % 3, n = [0, 0, 0]; n[ax] = s;
      const lu = hi[u] - lo[u] - 2 * bv, lv = hi[v] - lo[v] - 2 * bv, cell = o.cell ?? 1.1;
      const down = ax === 1 && s < 0;
      const nu = o.occluders && !down ? Math.max(1, Math.min(80, Math.round(lu / cell))) : 1, nv = o.occluders && !down ? Math.max(1, Math.min(80, Math.round(lv / cell))) : 1;
      const base = this.pos.length / 3;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const p = [0, 0, 0]; p[ax] = s > 0 ? hi[ax] : lo[ax]; p[u] = lo[u] + bv + lu * i / nu; p[v] = lo[v] + bv + lv * j / nv; vert(p, n, n);
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        const a = base + j * (nu + 1) + i, q = a + 1, r = a + nu + 1, t = r + 1;
        if (s > 0) this.idx.push(a, q, t, a, t, r); else this.idx.push(a, t, q, a, r, t);
      }
      corner[`${ax}${s}00`] = base; corner[`${ax}${s}10`] = base + nu; corner[`${ax}${s}01`] = base + nv * (nu + 1); corner[`${ax}${s}11`] = base + nv * (nu + 1) + nu;
    }
    if (bv <= 0.001) return;
    // Corner vertex of face (ax, s) towards (su, sv).
    const cv = (ax: number, s: number, sign: number[]) => corner[`${ax}${s}${sign[(ax + 1) % 3] > 0 ? 1 : 0}${sign[(ax + 2) % 3] > 0 ? 1 : 0}`];
    const P = (i: number) => new Vector3(this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2]);
    const N = (i: number) => new Vector3(this.nor[i * 3], this.nor[i * 3 + 1], this.nor[i * 3 + 2]);
    const tri = (a: number, q: number, c: number) => { const f = P(q).sub(P(a)).cross(P(c).sub(P(a))); if (f.dot(N(a).add(N(q)).add(N(c))) < 0) this.idx.push(a, c, q); else this.idx.push(a, q, c); };
    for (let ax = 0; ax < 3; ax++) { // edges parallel to ax
      const u = (ax + 1) % 3, v = (ax + 2) % 3;
      for (const su of [-1, 1]) for (const s2 of [-1, 1]) {
        const g = [0, 0, 0]; g[u] = su; g[v] = s2; const a = [...g], c = [...g]; a[ax] = -1; c[ax] = 1;
        const q = [cv(u, su, a), cv(u, su, c), cv(v, s2, c), cv(v, s2, a)]; tri(q[0], q[1], q[2]); tri(q[0], q[2], q[3]);
      }
    }
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tri(cv(0, x, [x, y, z]), cv(1, y, [x, y, z]), cv(2, z, [x, y, z]));
  }
  get empty() { return this.idx.length === 0; }
  build() {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.pos), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(this.nor), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(this.uv), 2)); g.setAttribute('color', new BufferAttribute(new Float32Array(this.col), 3));
    g.setIndex(this.pos.length / 3 > 65535 ? new BufferAttribute(new Uint32Array(this.idx), 1) : new BufferAttribute(new Uint16Array(this.idx), 1));
    g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}
export const partBox = (p: { c: number[]; s: number[] }, grow = 0): AABB => ({ x0: p.c[0] - p.s[0] / 2 - grow, x1: p.c[0] + p.s[0] / 2 + grow, y0: p.c[1] - p.s[1] / 2 - grow, y1: p.c[1] + p.s[1] / 2 + grow, z0: p.c[2] - p.s[2] / 2 - grow, z1: p.c[2] + p.s[2] / 2 + grow });
