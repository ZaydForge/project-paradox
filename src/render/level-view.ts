import { BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, Euler, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, PointLight, Quaternion, RepeatWrapping, ShaderMaterial, SphereGeometry, SRGBColorSpace, Vector3, type Material, type Object3D } from 'three';
import type { Sim } from '../sim/sim';
import type { Ent, LevelDef, Part, SignDef } from '../sim/types';
import { flat, glow, type Assets } from './assets';
import { Character } from './character';
import { GeoSink, partBox, type AABB } from './geo';
import { Motes } from './particles';
import { buildSigns, drawSign, STYLES } from './signs';
import { CLOCK_COLOR, THEMES, type Theme } from './theme';
import type { Settings } from '../save';

const V = new Vector3(), Q = new Quaternion(), M = new Matrix4(), ONE = new Vector3(1, 1, 1);
interface View { e: Ent; obj: Object3D | null; inst?: { mesh: InstancedMesh; i: number }[]; tick?(dt: number, t: number): void; still?: boolean }
export const kitsFor = (l: LevelDef) => {
  const k = new Set(['shared', 'subject', `w${l.world}`]);
  for (const p of l.props) k.add(p.name.slice(0, 2));
  for (const { def } of l.ents) { if (def.view?.type === 'npc') k.add(def.view.model); if (def.view?.type === 'propmover') k.add(def.view.prop.slice(0, 2)); }
  return k;
};
export function stripes(color: string, bg: string) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d')!; x.fillStyle = bg; x.fillRect(0, 0, 128, 64); x.fillStyle = color;
  for (const o of [0, 64]) { x.beginPath(); x.moveTo(o + 14, 10); x.lineTo(o + 34, 32); x.lineTo(o + 14, 54); x.lineTo(o + 24, 54); x.lineTo(o + 44, 32); x.lineTo(o + 24, 10); x.fill(); } x.fillStyle = 'rgba(255,255,255,.06)'; for (let i = 0; i < 128; i += 8) x.fillRect(i, 0, 1, 64);
  const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t;
}
const FLOATY = new Set(['w4_gear', 'w4_clock', 'w5_ring']);

export class LevelView {
  root = new Group(); motes: Motes; views: View[] = []; npcs = new Map<string, Character>(); private theme: Theme; private own: { dispose(): void }[] = [];
  private chunks: { o: Object3D; c: Vector3; far: number }[] = []; private backdrop = new Group(); private treadTex: CanvasTexture; private beltTex: CanvasTexture; private spinners: Object3D[] = []; private portals: ShaderMaterial[] = []; private waterT: { value: number }[] = [];
  /** Decorative supports. Nothing may ever stand where a player walks. */
  columns: AABB[] = []; rocks: Matrix4[] = [];
  checkpoints: Mesh[] = []; ghosts = new Map<string, Character>(); lights: PointLight[] = [];

  static async create(sim: Sim, assets: Assets, settings: Settings) { const kits = new Map<string, any>(); await Promise.all([...kitsFor(sim.level)].map(async k => kits.set(k, await assets.kit(k)))); return new LevelView(sim, assets, settings, kits); }
  private node(name: string): Object3D { for (const k of this.kits.values()) { const n = k.nodes.get(name); if (n) return n; } throw new Error(`missing asset ${name}`); }

  private constructor(private sim: Sim, private assets: Assets, private settings: Settings, private kits: Map<string, any>) {
    const L = sim.level; this.theme = THEMES[L.world]; this.treadTex = stripes('#37e0ff', '#232b35'); this.beltTex = stripes('#ffb52e', '#2c2824'); this.own.push(this.treadTex, this.beltTex);
    this.buildStatics(); this.buildProps(); const extra: SignDef[] = []; for (const e of sim.ents) this.buildEnt(e, extra); this.buildInstances();
    const s = buildSigns([...L.signs, ...extra], settings.effects >= 2 ? 150 : 110); if (s) { this.root.add(s.mesh); this.own.push(s.texture, s.mesh.geometry, s.mesh.material as Material); }
    this.buildPosts(); this.buildBackdrop(); this.motes = new Motes(this.theme, [0.25, 0.6, 1, 1.4][settings.effects]); this.root.add(this.motes.points, this.backdrop);
    for (const l of L.lights) { const p = new PointLight(l.color, l.intensity, l.dist, 1.8); p.position.set(...l.p); this.root.add(p); this.lights.push(p); }
    L.zones.forEach((z, i) => { if (!i) return; const n = this.node('checkpoint').clone(); n.position.set(z.spawn[0], z.spawn[1], z.spawn[2] - 2.2); const m = flat(0x8a97a3, 0.6); this.own.push(m); n.traverse(o => { if (o instanceof Mesh && o.material === assets.mats.glow) { o.material = m; this.checkpoints[i] = o; } }); this.root.add(n); });
  }
  private mat(name: string): Material { const m = this.theme.mats; return this.assets.architecture(this.sim.level.world, name, m[name] ?? m.floor); }
  private keep<T extends { dispose(): void }>(x: T) { this.own.push(x); return x; }

  private buildStatics() {
    const L = this.sim.level, sinks = new Map<string, { s: GeoSink; mat: string; c: Vector3; n: number }>(), vis = L.statics.filter(b => !b.hidden), occ = vis as AABB[];
    const sink = (mat: string, x: number, y: number, z: number) => { const k = `${mat}|${Math.floor(x / 28)}|${Math.floor(z / 40)}`; let q = sinks.get(k); if (!q) sinks.set(k, q = { s: new GeoSink(), mat, c: new Vector3(), n: 0 }); q.c.add(V.set(x, y, z)); q.n++; return q.s; };
    for (const b of vis) {
      const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, cz = (b.z0 + b.z1) / 2;
      if (b.mat === 'treadmill' || b.mat === 'belt') { this.surface(b, b.mat === 'belt'); continue; }
      const def = this.theme.mats[b.mat]; sink(b.mat, cx, cy, cz).box(b, { occluders: occ, scale: def?.scale ?? 2, bevel: b.mat === 'glass' ? 0 : 0.05 });
      const wide = b.x1 - b.x0, th = b.y1 - b.y0, dp = b.z1 - b.z0, wallish = th > 1.6;
      if (this.theme.support === 'column' && !wallish && th >= 0.45 && wide > 3) {
        const n = Math.max(1, Math.round(wide / 9)); for (let i = 0; i < n; i++) { const x = b.x0 + wide * (i + 0.5) / n; if (vis.some(q => q !== b && q.y1 < b.y0 - 0.5 && q.x0 < x + 1.1 && q.x1 > x - 1.1 && q.z0 < cz + 1.1 && q.z1 > cz - 1.1)) continue; /* a room lies below */ this.columns.push({ x0: x - 1, x1: x + 1, y0: b.y0 - 26, y1: b.y0, z0: cz - 1, z1: cz + 1 }); sink(b.mat, x, cy, cz).box({ x0: x - 0.55, x1: x + 0.55, y0: b.y0 - 26, y1: b.y0 - 0.7, z0: cz - 0.55, z1: cz + 0.55 }, { scale: 2 }); sink(b.mat, x, cy, cz).box({ x0: x - 1, x1: x + 1, y0: b.y0 - 0.7, y1: b.y0, z0: cz - 1, z1: cz + 1 }, { scale: 2 }); }
        // A second, darker lip gives slabs some architecture.
        const t = L.world === 1 ? 'trim' : L.world === 5 ? 'gold' : b.mat; if (dp > 3 && t !== b.mat) sink(t, cx, cy, cz).box({ x0: b.x0 + 0.02, x1: b.x1 - 0.02, y0: b.y0 + 0.12, y1: b.y0 + 0.3, z0: b.z0 - 0.05, z1: b.z1 + 0.05 }, { scale: 2, bevel: 0.02 });
      }
      if (wallish && (b.mat === 'wall' || b.mat === 'cubicle') && wide > 2) { const t = L.world === 1 ? 'trim' : 'rail'; sink(t, cx, cy, cz).box({ x0: b.x0, x1: b.x1, y0: b.y0, y1: b.y0 + 0.28, z0: b.z1 - 0.02, z1: b.z1 + 0.06 }, { scale: 2, bevel: 0.02 }); sink(t, cx, cy, cz).box({ x0: b.x0 - 0.03, x1: b.x1 + 0.03, y0: b.y1 - 0.02, y1: b.y1 + 0.1, z0: b.z0 - 0.05, z1: b.z1 + 0.07 }, { scale: 2, bevel: 0.02 }); }
    }
    for (const q of sinks.values()) { const g = this.keep(q.s.build()), m = new Mesh(g, this.mat(q.mat)); m.castShadow = q.mat !== 'glass'; m.receiveShadow = true; m.matrixAutoUpdate = false; if (q.mat === 'glass') m.renderOrder = 3; this.root.add(m); }
    if (this.theme.support === 'rock') {
      const fl = vis.filter(b => b.y1 - b.y0 < 1.6 && b.x1 - b.x0 > 2.5 && b.z1 - b.z0 > 2.5 && b.mat === 'slate'), ms: Matrix4[] = [];
      for (const b of fl) { const n = Math.max(1, Math.round((b.x1 - b.x0) / 5)); for (let i = 0; i < n; i++) { const x = b.x0 + (b.x1 - b.x0) * (i + 0.5) / n, s = 1.9 + ((i * 37) % 10) / 9; ms.push(new Matrix4().compose(new Vector3(x, b.y0 - 0.6 - s * 0.35, (b.z0 + b.z1) / 2), new Quaternion().setFromEuler(new Euler(0, i * 2.1, 0.2)), new Vector3(s * 1.1, s * 1.3, s * 1.25))); } }
      this.rocks = ms; this.instance('w4_rock', ms, 0);
    }
  }
  private surface(b: AABB, belt: boolean) {
    const g = this.keep(new PlaneGeometry(b.x1 - b.x0, b.z1 - b.z0).rotateX(-Math.PI / 2)), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (b.x1 - b.x0) / 1.6, uv.getY(i) * Math.max(1, Math.round((b.z1 - b.z0) / 0.9)));
    const m = this.keep(new MeshStandardMaterial({ map: belt ? this.beltTex : this.treadTex, emissiveMap: belt ? this.beltTex : this.treadTex, emissive: 0xffffff, emissiveIntensity: 0.5, roughness: 0.8 })), o = new Mesh(g, m); o.position.set((b.x0 + b.x1) / 2, b.y1 + 0.004, (b.z0 + b.z1) / 2); o.receiveShadow = true;
    const s = new GeoSink(); for (const z of [b.z0, b.z1]) s.box({ x0: b.x0 - 0.05, x1: b.x1 + 0.05, y0: b.y0, y1: b.y1 + 0.03, z0: z - 0.07, z1: z + 0.07 }, { bevel: 0.02 }); for (const x of [b.x0, b.x1]) s.box({ x0: x - 0.06, x1: x + 0.06, y0: b.y0, y1: b.y1 + 0.02, z0: b.z0, z1: b.z1 }, { bevel: 0.02 });
    const f = new Mesh(this.keep(s.build()), this.mat('rail')); f.castShadow = f.receiveShadow = true; this.root.add(o, f);
  }

  private instance(name: string, ms: Matrix4[], far: number, parent: Object3D = this.root, shadow = true) {
    if (!ms.length) return; const src = this.node(name); src.updateMatrixWorld(true); const inv = src.matrixWorld.clone().invert(), c = new Vector3(); for (const m of ms) c.add(V.setFromMatrixPosition(m)); c.divideScalar(ms.length);
    src.traverse(o => { if (!(o instanceof Mesh)) return; const im = new InstancedMesh(o.geometry, o.material, ms.length), rel = inv.clone().multiply(o.matrixWorld); ms.forEach((m, i) => im.setMatrixAt(i, M.multiplyMatrices(m, rel))); im.castShadow = shadow && o.material !== this.assets.mats.glow; im.receiveShadow = shadow; im.computeBoundingSphere(); this.own.push(im); parent.add(im); if (far) this.chunks.push({ o: im, c, far }); });
  }
  private buildProps() {
    const by = new Map<string, Matrix4[]>();
    for (const p of this.sim.level.props) {
      const s = typeof p.s === 'number' ? new Vector3(p.s, p.s, p.s) : new Vector3(...p.s), pos = new Vector3(...p.p);
      if (FLOATY.has(p.name)) { const o = this.node(p.name).clone(); o.position.copy(pos); o.scale.copy(s); o.rotation.y = p.ry; this.root.add(o); this.spinners.push(o); continue; }
      const k = `${p.name}|${Math.floor(p.p[0] / 36)}`; (by.get(k) ?? by.set(k, []).get(k)!).push(new Matrix4().compose(pos, new Quaternion().setFromEuler(new Euler(p.rx ?? 0, p.ry, p.rz ?? 0)), s));
    }
    const far = [45, 65, 95, 130][this.settings.effects]; for (const [k, ms] of by) { const n = k.split('|')[0]; this.instance(n, ms, /tree|monolith|arch|billboard|window/.test(n) ? 0 : far); }
  }
  private buildPosts() {
    const s = new GeoSink(); for (const g of this.sim.level.signs) if (g.post) { const base = g.p[1] + g.h / 2; let gy = -1e9; for (const b of this.sim.level.statics) if (!b.hidden && g.p[0] > b.x0 && g.p[0] < b.x1 && g.p[2] > b.z0 && g.p[2] < b.z1 && b.y1 < g.p[1]) gy = Math.max(gy, b.y1); if (gy < -1e8) continue; for (const o of [-g.w * 0.32, g.w * 0.32]) { const x = g.p[0] + Math.cos(g.ry) * o, z = g.p[2] - Math.sin(g.ry) * o; s.box({ x0: x - 0.045, x1: x + 0.045, y0: gy, y1: base, z0: z - 0.075, z1: z - 0.005 }, { bevel: 0.01 }); } }
    if (!s.empty) { const m = new Mesh(this.keep(s.build()), this.mat('rail')); m.castShadow = true; this.root.add(m); }
  }

  // ------------------------------------------------------------------ entities
  private groups = new Map<string, Ent[]>();
  private boxes(parts: Part[], def: string, o: { rim?: number; rimMat?: Material; off?: Ent } = {}): Group {
    const g = new Group(), by = new Map<string, GeoSink>(), occ = parts.map(p => partBox(p));
    parts.forEach((p, i) => { if (p.invisible) return; const m = p.mat ?? def; let s = by.get(m); if (!s) by.set(m, s = new GeoSink()); s.box(occ[i], { scale: this.theme.mats[m]?.scale ?? 2, occluders: parts.length > 1 ? occ : undefined, cell: 1.6 }); });
    for (const [m, s] of by) { const q = new Mesh(this.keep(s.build()), this.mat(m)); q.castShadow = q.receiveShadow = true; g.add(q); }
    if (o.rim !== undefined) { const b = partBox(parts[0]), s = new GeoSink(), y = b.y1 - 0.1, t = 0.035, h = 0.06; s.box({ x0: b.x0 - t, x1: b.x1 + t, y0: y - h, y1: y, z0: b.z1 - 0.02, z1: b.z1 + t }, { bevel: 0 }); s.box({ x0: b.x0 - t, x1: b.x1 + t, y0: y - h, y1: y, z0: b.z0 - t, z1: b.z0 + 0.02 }, { bevel: 0 }); s.box({ x0: b.x0 - t, x1: b.x0 + 0.02, y0: y - h, y1: y, z0: b.z0, z1: b.z1 }, { bevel: 0 }); s.box({ x0: b.x1 - 0.02, x1: b.x1 + t, y0: y - h, y1: y, z0: b.z0, z1: b.z1 }, { bevel: 0 }); g.add(new Mesh(this.keep(s.build()), o.rimMat ?? this.keep(flat(o.rim, 1.8)))); }
    return g;
  }
  private rims = new Map<number, Material>();
  private rim(c: number) { let m = this.rims.get(c); if (!m) this.rims.set(c, m = this.keep(flat(c, 1.8))); return m; }

  private buildEnt(e: Ent, signs: SignDef[]) {
    const v = e.def.view; if (!v) return; const A = this.assets, add = (obj: Object3D, tick?: View['tick'], still = false) => { obj.position.copy(e.p); obj.quaternion.copy(e.q); this.root.add(obj); this.views.push({ e, obj, tick, still }); return obj; };
    const parts = this.sim.partsOf(e), sim = this.sim, clk = CLOCK_COLOR[e.def.clock ?? 'main'];
    const tint = (o: Object3D, c: number, k = 1.9) => { const m = this.keep(glow(c, k)); o.traverse(q => { if (q instanceof Mesh && q.material === A.mats.glow) q.material = m; }); return m; };
    switch (v.type) {
      case 'mover': {
        if (v.ruin) { this.group('ruin', e); return; }
        if (v.building) { const g = this.boxes(parts, 'tower', { rim: clk, rimMat: this.rim(clk) }); g.add(this.windows(parts[0], v.building)); add(g); return; }
        if (v.press) { add(this.boxes(parts, 'press', {})); return; }
        const dark = v.shard ? 'shard' : v.union ? 'cubicle' : v.train || v.lift ? 'moverdark' : 'mover'; add(this.boxes(parts, dark, { rim: clk, rimMat: this.rim(clk) }), v.shard && v.decor ? undefined : undefined);
        if (v.train) { const o = this.views[this.views.length - 1].obj!; const s = new GeoSink(); s.box({ x0: -2, x1: 2, y0: -1.15, y1: -0.8, z0: -1.55, z1: 1.55 }); const m = new Mesh(this.keep(s.build()), this.mat('rail')); o.add(m); }
        return;
      }
      case 'gate': {
        const s = v.size as number[], thin = s[0] < s[2] ? 0 : 2, col = v.amber ? CLOCK_COLOR.real : CLOCK_COLOR.main, g = this.boxes([{ c: [0, 0, 0], s: s as any }], v.vault ? 'hand' : 'gate'), ribs = new GeoSink(), lit = new GeoSink();
        for (let i = 0; i < 4; i++) { const y = -s[1] / 2 + s[1] * (i + 0.5) / 4, b: AABB = { x0: -s[0] / 2, x1: s[0] / 2, y0: y - s[1] / 8 + 0.07, y1: y + s[1] / 8 - 0.07, z0: -s[2] / 2, z1: s[2] / 2 }; if (thin === 0) { b.x0 -= 0.05; b.x1 += 0.05; b.z0 += 0.16; b.z1 -= 0.16; } else { b.z0 -= 0.05; b.z1 += 0.05; b.x0 += 0.16; b.x1 -= 0.16; } ribs.box(b, { scale: 1.6 }); }
        { const y = 0.02, b: AABB = { x0: -s[0] / 2, x1: s[0] / 2, y0: y - 0.045, y1: y + 0.045, z0: -s[2] / 2, z1: s[2] / 2 }; if (thin === 0) { b.x0 -= 0.07; b.x1 += 0.07; b.z0 += 0.3; b.z1 -= 0.3; } else { b.z0 -= 0.07; b.z1 += 0.07; b.x0 += 0.3; b.x1 -= 0.3; } lit.box(b, { bevel: 0 }); }
        const r = new Mesh(this.keep(ribs.build()), this.mat(v.vault ? 'hand' : 'gate')); r.castShadow = r.receiveShadow = true; g.add(r, new Mesh(this.keep(lit.build()), this.rim(col))); add(g); return;
      }
      case 'lever': {
        const o = this.node('lever').clone(), arm = o.getObjectByName('lever_arm')!; const m = tint(o, v.color ?? (v.amber ? CLOCK_COLOR.real : CLOCK_COLOR.main)); const base = m.color.clone(); let k = -0.6;
        add(o, dt => { const on = sim.on(e.id); k += ((on ? 0.6 : -0.6) - k) * (1 - Math.exp(-16 * dt)); arm.rotation.z = -k; m.color.copy(base).multiplyScalar(on ? 1.5 : 0.55); }, true); return;
      }
      case 'button': { const o = this.node('button').clone(), cap = o.getObjectByName('button_cap')!, y0 = cap.position.y; add(o, () => { cap.position.y = y0 - (e.s[0] > 0 ? 0.1 : 0); }, true); return; }
      case 'plate': {
        const [w, d] = v.size, g = this.boxes([{ c: [0, 0, 0], s: [w, 0.1, d] }], 'moverdark'), s = new GeoSink(), m = this.keep(flat(CLOCK_COLOR.main, 1)); for (const z of [-1, 1]) s.box({ x0: -w / 2 + 0.12, x1: w / 2 - 0.12, y0: 0.04, y1: 0.062, z0: z * (d / 2 - 0.14) - 0.035, z1: z * (d / 2 - 0.14) + 0.035 }, { bevel: 0 }); for (const x of [-1, 1]) s.box({ x0: x * (w / 2 - 0.14) - 0.035, x1: x * (w / 2 - 0.14) + 0.035, y0: 0.04, y1: 0.062, z0: -d / 2 + 0.12, z1: d / 2 - 0.12 }, { bevel: 0 }); g.add(new Mesh(this.keep(s.build()), m)); let k = 0; const c = new Color(CLOCK_COLOR.main);
        add(g, dt => { const on = e.r[0] > 0 || e.s[0] > 0; k += ((on ? 1 : 0) - k) * (1 - Math.exp(-14 * dt)); m.color.copy(c).multiplyScalar(0.5 + 2 * k); g.position.y = e.p.y - 0.045 * k; }, true); return;
      }
      case 'dyn': this.group(`dyn:${v.style}:${v.size}`, e); return;
      case 'trap': this.group(`trap:${v.size}:${v.marble ? 1 : 0}${v.grate ? 'g' : ''}`, e); return;
      case 'crate': case 'amber': { const o = this.node(v.type === 'crate' ? 'crate_cyan' : 'crate_amber').clone(); o.scale.setScalar(v.size[0]); tint(o, v.type === 'crate' ? CLOCK_COLOR.main : CLOCK_COLOR.real, 1.5); const g = new Group(); g.add(o); add(g); return; }
      case 'laser': {
        const s = v.size as number[], g = new Group(), col = CLOCK_COLOR[v.color as 'main'], sk = new GeoSink(), m = this.keep(flat(col, 2.4, { transparent: true })), post = new GeoSink();
        for (let i = 0; i < 5; i++) { const y = -s[1] / 2 + s[1] * (i + 0.5) / 5; sk.box({ x0: -0.035, x1: 0.035, y0: y - 0.035, y1: y + 0.035, z0: -s[2] / 2, z1: s[2] / 2 }, { bevel: 0 }); }
        for (const z of [-1, 1]) post.box({ x0: -0.2, x1: 0.2, y0: -s[1] / 2, y1: s[1] / 2 + 0.15, z0: z * s[2] / 2 - 0.12, z1: z * s[2] / 2 + 0.12 }); const beam = new Mesh(this.keep(sk.build()), m), pm = new Mesh(this.keep(post.build()), this.mat('moverdark')); pm.castShadow = true; g.add(beam, pm);
        add(g, (_dt, t) => { const on = v.on(sim, e); m.opacity = on ? 0.85 + 0.15 * Math.sin(t * 40) : 0.07; beam.scale.set(on ? 1 : 0.4, 1, 1); }, true); return;
      }
      case 'water': {
        const uT = { value: 0 }; this.waterT.push(uT); const m = this.keep(new MeshStandardMaterial({ color: 0x4fb0c9, roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.74, side: DoubleSide, envMapIntensity: 1.6 }));
        m.onBeforeCompile = s => { s.uniforms.uT = uT; s.vertexShader = 'uniform float uT; varying vec3 vWp;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position; vWp=(modelMatrix*vec4(position,1.)).xyz; transformed.y+=sin(vWp.x*1.3+uT*1.7)*.045+sin(vWp.z*1.9-uT*1.3)*.035;'); s.fragmentShader = 'uniform float uT; varying vec3 vWp;\n' + s.fragmentShader.replace('#include <normal_fragment_maps>', 'vec2 wq=vWp.xz; vec3 wn=normalize(vec3(cos(wq.x*2.6+uT*1.9)*.10+cos(wq.x*6.1-wq.y*3.7+uT*2.3)*.07,1.,cos(wq.y*3.1-uT*1.4)*.10+cos(wq.y*7.3+wq.x*2.9-uT*2.9)*.06)); normal=normalize((viewMatrix*vec4(wn,0.)).xyz);'); };
        const o = new Mesh(this.keep(new PlaneGeometry(v.w, v.d, 40, 12).rotateX(-Math.PI / 2)), m); o.renderOrder = 2; o.receiveShadow = true; add(o); return;
      }
      case 'echo': {
        const o = this.node('echopad').clone(); tint(o, CLOCK_COLOR.main); o.position.set(v.pad[0], v.pad[1], v.pad[2]); this.root.add(o); const s = this.kits.get('subject'), ch = new Character(s.root, s.clips, true); ch.root.visible = false; this.ghosts.set(e.id, ch); const last = new Vector3();
        add(ch.root, dt => { ch.root.visible = !!e.track; if (!e.track) return; const dx = e.p.x - last.x, dz = e.p.z - last.z, d = Math.hypot(dx, dz), playing = sim.dir !== 0 && sim.tick < (e.trackLen ?? 0); if (d > 0.004) ch.face(Math.atan2(dx * sim.dir, dz * sim.dir), dt); if (sim.dir) { ch.play(playing && (d > 0.01 || last.y !== 0) ? 'Walk' : 'Idle', 0.2, sim.dir); } ch.update(dt, sim.dir ? dt : 0); last.copy(e.p); ch.root.position.y -= 0.79; }); return;
      }
      case 'display': {
        const c = document.createElement('canvas'), k = v.style === 'clock' ? 96 : 120; c.width = Math.round(v.w * k); c.height = Math.round(v.h * k); const x = c.getContext('2d')!, t = this.keep(new CanvasTexture(c)); t.colorSpace = SRGBColorSpace; const m = this.keep(flat(0xffffff, 1.35)); m.map = t; const o = new Group(), f = new Mesh(this.keep(new PlaneGeometry(v.w, v.h)), m), s = new GeoSink(); f.position.z = 0.05; s.box({ x0: -v.w / 2 - 0.08, x1: v.w / 2 + 0.08, y0: -v.h / 2 - 0.08, y1: v.h / 2 + 0.08, z0: -0.12, z1: 0.04 }); const bk = new Mesh(this.keep(s.build()), this.mat('moverdark')); bk.castShadow = true; const inner = new Group(); inner.rotation.y = v.ry; inner.add(f, bk); o.add(inner); let was = '';
        add(o, () => { const s2 = v.text(sim); if (s2 === was) return; was = s2; x.fillStyle = v.style === 'clock' ? '#120d28' : '#10160f'; x.fillRect(0, 0, c.width, c.height); let z = c.height * 0.74; x.font = `500 ${z}px "DM Mono", monospace`; const w = x.measureText(s2).width; if (w > c.width * 0.9) z *= c.width * 0.9 / w; x.font = `500 ${z}px "DM Mono", monospace`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = v.style === 'clock' ? '#ff9ad0' : /REJ|CLOSED|NO/.test(s2) && !/NOW/.test(s2) ? '#ff8a6b' : '#a8f58f'; x.fillText(s2, c.width / 2, c.height * 0.54); t.needsUpdate = true; }, true); return;
      }
      case 'npc': {
        const s = this.kits.get(v.model), clips = this.kits.get('subject').clips, ch = new Character(s.root, clips); ch.yaw = v.ry; this.npcs.set(e.id, ch); const g = new Group(); g.add(ch.root); ch.root.rotation.y = v.ry; ch.mixer.setTime((e.p.x * 0.37) % 2);
        add(g, dt => { const talking = ch.locked, d = sim.dir; if (v.animAt) { if (!talking) ch.play(v.animAt(sim.time), 0.2); } else if (!talking) ch.play('Idle', 0.3); const p = sim.player.p, near = Math.hypot(p.x - e.p.x, p.z - e.p.z) < 5 && !v.animAt; ch.face(near ? Math.atan2(p.x - e.p.x, p.z - e.p.z) * 0.75 + v.ry * 0.25 : v.animAt ? 0 : v.ry, dt, 5); ch.update(dt, talking ? dt : dt * d); }); return;
      }
      case 'secret': { const o = this.node('file').clone(), g = new Group(); g.add(o); const halo = new Mesh(this.keep(new SphereGeometry(0.62, 20, 14)), this.keep(flat(0xffd27a, 0.6, { transparent: true, opacity: 0.12, depthWrite: false }))); g.add(halo); add(g, (_dt, t) => { g.visible = !sim.secrets.has(e.id); o.rotation.y = t * 1.3; o.position.y = Math.sin(t * 2) * 0.09; halo.scale.setScalar(1 + 0.06 * Math.sin(t * 3)); }, true); return; }
      case 'trophy': { const o = this.node('trophy').clone(), g = new Group(); o.scale.setScalar(1.15); g.add(o); let k = 1; add(g, (dt, t) => { if (e.r[0]) k += (0 - k) * (1 - Math.exp(-3 * dt)); o.scale.setScalar(1.15 * Math.max(0.001, k)); g.visible = k > 0.02; o.rotation.y = t * 0.9; o.position.y = -0.55 + Math.sin(t * 2) * 0.08; }, true); return; }
      case 'door': { const o = this.node('door').clone(), leaf = o.getObjectByName('door_leaf')!, g = new Group(); o.rotation.y = v.ry > 0.7 ? -v.ry : v.ry; g.add(o); if (v.style === 'exit') leaf.traverse(q => { if (q instanceof Mesh && q.material === A.mats.gloss) q.material = this.mat('safeDoor'); }); let k = 0; if (v.label) { const r = v.ry > 0.7 ? -v.ry : v.ry; signs.push({ p: [e.p.x + Math.sin(r) * 0.18, e.p.y + 2.86, e.p.z + Math.cos(r) * 0.18], text: v.label, style: v.style === 'exit' ? 'safe' : 'form', w: 1.7, h: 0.5, ry: r }); } add(g, dt => { const d = sim.player.p.distanceTo(e.p); k += ((d < 2.6 ? 1 : 0) - k) * (1 - Math.exp(-7 * dt)); leaf.rotation.y = -k * 1.9; }, true); return; }
      case 'exit': {
        const o = this.node('exit').clone(), g = new Group(), col = v.final ? 0xffe2a0 : 0x5dff8a, m = tint(o, col, 1.8), c = m.color.clone(), pm = this.keep(new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, uniforms: { uT: { value: 0 }, col: { value: new Color(col) }, on: { value: 1 } }, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 vU; uniform float uT,on; uniform vec3 col; void main(){ vec2 p=(vU-.5)*vec2(2.4,2.7); float r=length(p),a=atan(p.y,p.x); float s=sin(a*3.+r*7.-uT*2.4)*.5+.5; float k=(.25+.55*s*exp(-r*.7))*smoothstep(1.5,.7,max(abs(p.x)*1.15,abs(p.y))); gl_FragColor=vec4(col*(1.1+1.1*exp(-r*2.2)),k*on);\n#include <colorspace_fragment>\n}` })); this.portals.push(pm); const pl = new Mesh(this.keep(new PlaneGeometry(2.5, 2.7)), pm); pl.position.y = 1.38; pl.renderOrder = 4; g.add(o, pl); g.rotation.y = v.ry; const w = new Group(); w.add(g);
        if (v.label && !v.final) signs.push({ p: [e.p.x - Math.sin(v.ry) * 0.34, e.p.y + 3.02, e.p.z], text: v.label, style: 'brand', w: 2.3, h: 0.36, ry: -v.ry }); add(w, () => { const on = v.final ? (e.r[2] >= 2 ? 1 : 0.35) : e.r[0] === 0 ? 0.15 : 1; pm.uniforms.on.value = on; m.color.copy(c).multiplyScalar(0.3 + 0.7 * on); }, !v.final); return;
      }
      case 'propmover': { const o = this.node(v.prop).clone(); o.scale.setScalar(v.s); add(o); return; }
    }
  }
  private group(k: string, e: Ent) { (this.groups.get(k) ?? this.groups.set(k, []).get(k)!).push(e); }
  /** Identical moving pieces share instanced meshes. */
  private buildInstances() {
    for (const [k, es] of this.groups) {
      const p = this.sim.partsOf(es[0]), ty = k.split(':')[0]; let g: Group;
      if (ty === 'ruin') g = this.boxes(p, 'marble', { rim: 0xffcf7a, rimMat: this.rim(0xffcf7a) });
      else if (ty === 'dyn') g = this.boxes(p, k.includes('bridge') ? 'bridge' : 'foam', { rim: CLOCK_COLOR.main, rimMat: this.rim(CLOCK_COLOR.main) });
      else {
        const mar = es[0].def.view!.marble, gr = es[0].def.view!.grate, b = partBox(p[0]), s = new GeoSink(); g = this.boxes(p, gr ? 'grate' : mar ? 'marble' : 'floor');
        if (gr) { const w = b.x1 - b.x0, d = b.z1 - b.z0; for (let i = 0; i <= 16; i++) { const x = b.x0 + w * i / 16; s.box({ x0: x - 0.02, x1: x + 0.02, y0: b.y1, y1: b.y1 + 0.006, z0: b.z0, z1: b.z1 }, { bevel: 0 }); } for (let i = 0; i <= 10; i++) { const z = b.z0 + d * i / 10; s.box({ x0: b.x0, x1: b.x1, y0: b.y1, y1: b.y1 + 0.006, z0: z - 0.02, z1: z + 0.02 }, { bevel: 0 }); } g.add(new Mesh(this.keep(s.build()), this.keep(flat(0xffb968, 0.9)))); }
        else { // hairline cracks: the clue
          const seg = (x: number, z: number, a: number, n: number) => { for (let i = 0; i < n; i++) { const l = 0.32, x2 = x + Math.cos(a) * l, z2 = z + Math.sin(a) * l; if (x2 < b.x0 + 0.1 || x2 > b.x1 - 0.1 || z2 < b.z0 + 0.1 || z2 > b.z1 - 0.1) return; quad(x, z, x2, z2, 0.026 - i * 0.002); if (n > 4 && i === 2) seg(x2, z2, a + (n % 2 ? 0.9 : -0.9), 3); x = x2; z = z2; a += Math.sin(i * 7.3 + x * 3) * 0.7; } };
          const P: number[] = []; const quad = (x: number, z: number, x2: number, z2: number, w: number) => { const nx = -(z2 - z), nz = x2 - x, l = Math.hypot(nx, nz) || 1, ox = nx / l * w, oz = nz / l * w, y = b.y1 + 0.004; P.push(x - ox, y, z - oz, x2 + ox, y, z2 + oz, x2 - ox, y, z2 - oz, x - ox, y, z - oz, x + ox, y, z + oz, x2 + ox, y, z2 + oz); };
          for (let i = 0; i < 5; i++) seg(0.12 * Math.cos(i), 0.12 * Math.sin(i), i * 1.27 + 0.3, 7 - (i % 2)); const q = this.keep(new BufferGeometry()); q.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.add(new Mesh(q, this.keep(flat(mar ? 0x8a7256 : 0x6d5a48, 1, { side: DoubleSide }))));
        }
      }
      const ims = (g.children as Mesh[]).map(m => { const im = new InstancedMesh(m.geometry, m.material as Material, es.length); im.castShadow = m.castShadow; im.receiveShadow = m.receiveShadow; im.frustumCulled = false; this.own.push(im); this.root.add(im); return im; });
      es.forEach((e, i) => this.views.push({ e, obj: null, inst: ims.map(mesh => ({ mesh, i })) }));
    }
  }
  private windows(p: Part, seed: number) {
    const s = new GeoSink(), d = new GeoSink(), b = partBox(p); let r = seed * 13; const R = () => (r = (r * 16807 + 11) % 2147483647) / 2147483647;
    for (let y = b.y1 - 2.2; y > b.y0; y -= 2.1) for (let i = 0; i < Math.floor((b.x1 - b.x0) / 1.4); i++) { const x = b.x0 + 0.95 + i * 1.4; (R() < 0.45 ? s : d).box({ x0: x - 0.36, x1: x + 0.36, y0: y - 0.5, y1: y + 0.5, z0: b.z1 - 0.02, z1: b.z1 + 0.05 }, { bevel: 0 }); }
    const g = new Group(); g.add(new Mesh(this.keep(s.build()), this.rim(0xffb35c)), new Mesh(this.keep(d.build()), this.mat('moverdark'))); return g;
  }

  // ------------------------------------------------------------------ scenery
  private buildBackdrop() {
    const L = this.sim.level, w = L.world; let x0 = 1e9, x1 = -1e9, y0 = 1e9, z0 = 1e9; for (const b of L.statics) { x0 = Math.min(x0, b.x0); x1 = Math.max(x1, b.x1); if (!b.hidden) z0 = Math.min(z0, b.z0); y0 = Math.min(y0, b.y0); } for (const { def } of L.ents) { x0 = Math.min(x0, def.pos[0]); x1 = Math.max(x1, def.pos[0]); }
    let s = L.id.charCodeAt(3) * 97 + 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, q = [0.5, 0.75, 1, 1.25][this.settings.effects]; x0 -= 40; x1 += 50; const span = x1 - x0;
    const scatter = (name: string, per: number, f: (i: number, x: number) => Matrix4) => { const n = Math.ceil(span / per * q), ms: Matrix4[] = []; for (let i = 0; i < n; i++) ms.push(f(i, x0 + span * (i + R()) / n)); this.instance(name, ms, 0, this.backdrop, false); };
    const mk = (x: number, y: number, z: number, sc: number, ry = 0, rx = 0, rz = 0) => new Matrix4().compose(V.set(x, y, z).clone(), new Quaternion().setFromEuler(new Euler(rx, ry, rz)), new Vector3(sc, sc, sc)); const back = Math.min(z0, -4);
    if (w === 1) { scatter('w1_tree', 11, (_i, x) => mk(x, -9 + R() * 9, back - 14 - R() * 34, 1.8 + R() * 2.4, R() * 6)); const t = new GeoSink(), n = Math.ceil(span / 24); for (let i = 0; i < n; i++) { const x = x0 + span * (i + R() * 0.6) / n, z = back - 48 - R() * 45, h = 16 + R() * 34, r = 3 + R() * 4; t.box({ x0: x - r, x1: x + r, y0: -40, y1: h - 12, z0: z - r, z1: z + r }, { scale: 6, bevel: 0.6 }); t.box({ x0: x - r * 0.62, x1: x + r * 0.62, y0: h - 12, y1: h - 5, z0: z - r * 0.62, z1: z + r * 0.62 }, { scale: 6, bevel: 0.5 }); } this.backdrop.add(new Mesh(this.keep(t.build()), this.mat('wall'))); }
    if (w === 2) { for (const [n, per] of [['w2_tower_a', 17], ['w2_tower_b', 20], ['w2_tower_c', 23]] as const) { scatter(n, per, (_i, x) => mk(x, -34 + R() * 12, back - 20 - R() * 60, 0.8 + R() * 0.7, Math.floor(R() * 4) * Math.PI / 2)); scatter(n, per * 3.4, (_i, x) => mk(x, 46 + R() * 14, back - 34 - R() * 50, 0.8 + R() * 0.5, R() * 6, Math.PI)); } }
    if (w === 3) { const ms: Matrix4[] = []; for (let r = 0; r < 4; r++) for (let x = x0; x < x1; x += 4.7) if (R() < 0.86) ms.push(mk(x + (r % 2) * 2, -14 + (R() < 0.3 ? 2 : 0), back - 13 - r * 13, 1.12, (R() - 0.5) * 0.08)); this.instance('w3_stack', ms, 0, this.backdrop, false); const m2: Matrix4[] = []; for (let r = 0; r < 4; r++) for (let x = x0; x < x1; x += 9) m2.push(mk(x + (r % 2) * 4, 9.5, back - 8 - r * 12, 1.6)); this.instance('w3_strip', m2, 0, this.backdrop, false); }
    if (w === 4) { scatter('w4_rock', 5, (_i, x) => mk(x, -16 + R() * 34, back - 12 - R() * 60, 0.7 + R() * 3.6, R() * 6, R(), R())); scatter('w4_clock', 26, (_i, x) => mk(x, -4 + R() * 20, back - 22 - R() * 40, 3 + R() * 6, (R() - 0.5) * 0.9, 0, R() * 3)); scatter('w4_gear', 20, (_i, x) => mk(x, -10 + R() * 26, back - 16 - R() * 40, 1.6 + R() * 4, (R() - 0.5) * 1.2, 0, R())); }
    if (w === 5) { const ms: Matrix4[] = []; for (let r = 0; r < 3; r++) for (let x = x0; x < x1; x += 21 + r * 5) ms.push(mk(x + r * 9 + R() * 5, -20 - R() * 6, back - 34 - r * 26, 2.6 + r * 1.1 + R() * 0.8)); this.instance('w5_monolith', ms, 0, this.backdrop, false); const o = this.node('w5_ring').clone(); o.scale.setScalar(20); o.position.set((x0 + x1) / 2, 26, back - 100); this.backdrop.add(o); this.spinners.push(o); scatter('w5_arch', 70, (_i, x) => mk(x, -22, back - 30, 4.4)); }
    this.backdrop.traverse(o => { if (o instanceof Mesh) { o.castShadow = false; o.receiveShadow = false; } });
  }

  /** Interpolate every pose between fixed steps and run per-object visuals. */
  update(dt: number, alpha: number, simT: number, realT: number, cam: Vector3) {
    const p = this.sim.player;
    for (const v of this.views) {
      const e = v.e;
      if (v.obj && !v.still) { v.obj.position.lerpVectors(e.pp, e.p, alpha); if (e.pq.equals(e.q)) v.obj.quaternion.copy(e.q); else v.obj.quaternion.slerpQuaternions(e.pq, e.q, alpha); }
      else if (v.inst) { V.lerpVectors(e.pp, e.p, alpha); Q.slerpQuaternions(e.pq, e.q, alpha); M.compose(V, Q, ONE); for (const i of v.inst) { i.mesh.setMatrixAt(i.i, M); i.mesh.instanceMatrix.needsUpdate = true; } }
      v.tick?.(dt, realT);
    }
    if (p.onTreadmill) this.treadTex.offset.x = (this.treadTex.offset.x + p.vel.x * dt / 1.6) % 1; this.beltTex.offset.x = (this.beltTex.offset.x - 2.3 * dt / 1.6) % 1;
    this.spinners.forEach((o, i) => { o.rotation.z = simT * (0.12 + (i % 3) * 0.05) * (i % 2 ? -1 : 1) + i; }); for (const m of this.portals) m.uniforms.uT.value = realT; for (const u of this.waterT) u.value = simT;
    this.backdrop.position.y = Math.sin(simT * 0.12) * 0.7;
    for (const c of this.chunks) c.o.visible = Math.abs(c.c.x - cam.x) < c.far && Math.abs(c.c.z - cam.z) < c.far;
    this.checkpoints.forEach((m, i) => { if (m) (m.material as any).color.set(i <= this.sim.zone ? 0x5dff8a : 0x8a97a3).multiplyScalar(i <= this.sim.zone ? 1.8 : 0.6); });
  }
  dispose() { this.root.removeFromParent(); for (const c of this.npcs.values()) c.dispose(); for (const c of this.ghosts.values()) c.dispose(); for (const o of this.own) o.dispose(); this.motes.dispose(); this.root.traverse(o => { if (o instanceof InstancedMesh) o.dispose(); }); this.root.clear(); }
}
void drawSign; void STYLES;
