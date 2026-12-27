import { AnimationMixer, BufferAttribute, BufferGeometry, CanvasTexture, Color, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedMesh, MathUtils, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, PointLight, Quaternion, ShaderMaterial, SkinnedMesh, SRGBColorSpace, Vector3, type AnimationClip, type Object3D } from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { Game } from './game';
import { Builder, clamp01, smooth } from './levels/builder';
import { rng } from './levels/kit';
import { pieces } from './menu';
import { Character } from './render/character';
import { drawSign } from './render/signs';
import type { LevelDef } from './sim/types';

const HX = 3.6, DX = 6.4, SLABS = 14, N = 46;
const V = new Vector3(), W = new Vector3(), M = new Matrix4(), Q = new Quaternion(), UP = new Vector3(0, 1, 0), S = new Vector3(), O = new Vector3();

export function endingLevel(): LevelDef {
  const b = new Builder('ending', 5, 0, 'The Result', '');
  b.zone('The Result', [HX, 0, 0], { max: 60 });
  b.floor([0, 11], 0, [-5, 5], 'marble', 1.2);
  b.ent({ id: 'way', kind: 'finaldoor', pos: [DX, 0, 0], init: e => { e.r = [0, 0, 0, 0]; }, view: { type: 'exit', ry: Math.PI / 2, label: 'EXIT', final: true } });
  b.prop('w5_pillar', 8.6, 0, -4).prop('w5_pillar', 0.9, 0, -4.2).prop('w5_monolith', 13, -3, -13, -0.3, 2).prop('w5_monolith', -8, -5, -15, 0.2, 2.2).prop('w5_ring', 7, 8, -30, 0, 3);
  return b.done();
}

/** Forty-six people, drawn as a few baked poses. Two thousand triangles each, no skeletons at run time. */
class Crowd {
  root = new Group(); private poses: Record<string, { mesh: InstancedMesh; a: InstancedBufferAttribute }[]> = {}; private mat: ShaderMaterial;
  constructor(src: Object3D, clips: AnimationClip[]) {
    this.mat = new ShaderMaterial({
      transparent: true, vertexShader: 'attribute float aA; varying float vA; varying vec3 vN,vV; void main(){ vA=aA; vec4 w=instanceMatrix*vec4(position,1.); vec4 m=viewMatrix*modelMatrix*w; vN=normalize((viewMatrix*vec4(mat3(instanceMatrix)*normal,0.)).xyz); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }',
      fragmentShader: 'varying float vA; varying vec3 vN,vV; void main(){ float r=pow(1.-abs(dot(normalize(vN),vV)),1.6); if(vA<.01) discard; gl_FragColor=vec4(mix(vec3(.07,.42,.62),vec3(.75,1.25,1.4),r),vA*(.5+.5*r));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    });
    const model = clone(src), mx = new AnimationMixer(model), skins: SkinnedMesh[] = []; model.traverse(o => { if (o instanceof SkinnedMesh) skins.push(o); });
    const bake = (clip: string, n: number) => { const c = clips.find(q => q.name === clip)!; mx.stopAllAction(); mx.clipAction(c).reset().play(); this.poses[clip] = Array.from({ length: n }, (_, k) => {
      mx.setTime(c.duration * k / n); model.updateMatrixWorld(true); const pos: number[] = [], idx: number[] = [];
      for (const s of skins) { s.skeleton.update(); const b = pos.length / 3, p = s.geometry.attributes.position; for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p as BufferAttribute, i); s.applyBoneTransform(i, V); V.applyMatrix4(s.matrixWorld); pos.push(V.x, V.y, V.z); } const ix = s.geometry.index!; for (let i = 0; i < ix.count; i++) idx.push(ix.getX(i) + b); }
      const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals(); const a = new InstancedBufferAttribute(new Float32Array(N), 1); a.setUsage(DynamicDrawUsage); g.setAttribute('aA', a); const mesh = new InstancedMesh(g, this.mat, N); mesh.instanceMatrix.setUsage(DynamicDrawUsage); mesh.frustumCulled = false; mesh.count = 0; mesh.renderOrder = 3; this.root.add(mesh); return { mesh, a };
    }); };
    bake('Run', 8); bake('Walk', 6); bake('Idle', 1); skins.forEach(s => s.skeleton.dispose()); mx.uncacheRoot(model);
  }
  begin() { for (const k in this.poses) for (const p of this.poses[k]) p.mesh.count = 0; }
  put(clip: string, phase: number, x: number, z: number, yaw: number, alpha: number, sc = 1) { if (alpha <= 0.01) return; const l = this.poses[clip], p = l[Math.floor(MathUtils.euclideanModulo(phase, 1) * l.length) % l.length], i = p.mesh.count++; M.compose(V.set(x, 0, z), Q.setFromAxisAngle(UP, yaw), S.setScalar(sc)); p.mesh.setMatrixAt(i, M); p.a.setX(i, alpha); }
  end() { for (const k in this.poses) for (const p of this.poses[k]) { p.mesh.instanceMatrix.needsUpdate = true; p.a.needsUpdate = true; } }
  dispose() { for (const k in this.poses) for (const p of this.poses[k]) { p.mesh.geometry.dispose(); p.mesh.dispose(); } this.mat.dispose(); }
}

/** Nine lines, nine pictures. Each beat lasts exactly as long as its sentence. */
export class Ending {
  private own: { dispose(): void }[] = []; private slabs: InstancedMesh[] = []; private rnd = rng(46); private sd: number[][]; private prints: Mesh<PlaneGeometry, MeshBasicMaterial>[] = []; private exitMat = new MeshBasicMaterial(); private crowd: Crowd; private echo: Character; private warm = new PointLight(0xffd79a, 0, 14, 1.6); private glowMat: MeshBasicMaterial; private runners: number[][]; private ring: number[][];
  beat = 0; t = 0; private total = 0; private fell = 0; private camP = new Vector3(1, 2, 6); private camL = new Vector3(4.4, 1.2, 0); private ap = new Vector3(DX - 0.5, 2.6, 0); private al = new Vector3(); private hx = HX; private hyaw = Math.PI / 2; private folded = 0; private pulse = 0; private snapped = false; private whole = false; finished = false; private cueT = -1;
  static async create(g: Game) { const [lite, sh] = await Promise.all([g.assets.kit('subject_lite'), g.assets.kit('shared')]); return new Ending(g, lite.root, sh.nodes); }
  private constructor(private g: Game, lite: Object3D, sh: Map<string, Object3D>) {
    const root = g.view!.root, A = g.assets, box = { x0: -1.23, x1: 1.23, y0: -0.7, y1: 0, z0: -3.4, z1: 3.4 }; const src = [pieces(A, 5, 'marble', [box], this.own), pieces(A, 5, 'gold', [{ ...box, x0: -1.25, x1: 1.25, y0: -0.3, y1: -0.16, z0: -3.44, z1: 3.44 }], this.own)];
    for (const m of src) { const i = new InstancedMesh(m.geometry, m.material as any, SLABS); i.castShadow = i.receiveShadow = true; i.frustumCulled = false; this.slabs.push(i); this.own.push(i); root.add(i); }
    this.sd = Array.from({ length: SLABS }, () => [this.rnd() - 0.5, this.rnd(), this.rnd() - 0.5, this.rnd() - 0.5]);
    const pc = document.createElement('canvas'); pc.width = pc.height = 96; const px = pc.getContext('2d')!; px.fillStyle = '#fff'; px.beginPath(); px.ellipse(56, 48, 26, 15, 0, 0, 7); px.fill(); px.beginPath(); px.ellipse(20, 48, 10, 11, 0, 0, 7); px.fill(); const pt = new CanvasTexture(pc), pg = new PlaneGeometry(0.46, 0.46).rotateX(-Math.PI / 2); this.own.push(pt, pg);
    for (let i = 0; i < 9; i++) { const m = new MeshBasicMaterial({ map: pt, color: new Color(0.1, 1.0, 1.5), transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), o = new Mesh(pg, m); o.rotation.y = Math.PI; o.position.set(HX - 0.45 - i * 0.62, 0.012, (i % 2 ? 0.16 : -0.16)); o.visible = false; this.own.push(m); this.prints.push(o); root.add(o); }
    const door = sh.get('door')!.clone(); door.position.set(2.5, 0, -4.1); root.add(door); const sc = document.createElement('canvas'); sc.width = 340; sc.height = 104; drawSign(sc.getContext('2d')!, 0, 0, 340, 104, 'EXIT', 'safe'); const st = new CanvasTexture(sc); st.colorSpace = SRGBColorSpace; this.exitMat.map = st; this.exitMat.color.setScalar(1.5); const sg = new PlaneGeometry(1.7, 0.52), sm = new Mesh(sg, this.exitMat); sm.position.set(2.5, 2.88, -3.9); this.own.push(st, sg, this.exitMat); root.add(sm);
    this.crowd = new Crowd(lite, g.heroClips); root.add(this.crowd.root); this.own.push(this.crowd); this.echo = new Character(g.heroSrc, g.heroClips, true); this.echo.root.visible = false; root.add(this.echo.root);
    this.warm.position.set(DX + 0.5, 2.0, 0); root.add(this.warm); this.glowMat = A.mats.glow_time as MeshBasicMaterial;
    this.runners = Array.from({ length: N }, (_, i) => { const r = this.rnd; const z = r() < 0.7 ? -0.9 - r() * 2.4 : 1.7 + r() * 1.5; return [i / N + (r() - 0.5) * 0.05, z, 0.88 + r() * 0.3, r()]; });
    this.ring = Array.from({ length: N }, (_, i) => { const k = i < 8 ? 0 : i < 19 ? 1 : i < 33 ? 2 : 3, n = [8, 11, 14, 13][k], j = i - [0, 8, 19, 33][k], a = Math.PI * (0.74 + 1.12 * (j + 0.5) / n), r = [1.4, 2.1, 2.8, 3.5][k]; /* the side facing us stays open */ return [HX + Math.cos(a) * r, Math.sin(a) * r * 1.05, (i * 17 % N) / N, this.rnd()]; });
    g.hero.root.position.set(HX, 0, 0); g.hero.unlock(); g.hero.face(Math.PI / 2, 1, 99); g.hero.play('Idle', 0); g.admin.root.position.copy(this.ap); g.adminAt = this.ap; g.adminLook = this.al; g.sim!.ent('way').r[2] = 0; this.poseSlabs(0); this.camera(1);
  }
  private poseSlabs(k: number) { this.fell = k; for (let i = 0; i < SLABS; i++) { const d = this.sd[i], q = clamp01(k * 1.9 - i * 0.055), y = q * q; M.compose(V.set(-1.27 - i * 2.5 + d[0] * 5 * q, -y * (9 + d[1] * 7), d[2] * 9 * q), Q.setFromAxisAngle(W.set(d[3], 0.2, d[0]).normalize(), y * 2.6), S.setScalar(1)); for (const s of this.slabs) s.setMatrixAt(i, M); } for (const s of this.slabs) s.instanceMatrix.needsUpdate = true; }
  private cue(t: number) { return this.t >= t && this.cueT < t ? (this.cueT = t, true) : false; }
  /** Move on when the sentence ends. */
  next() { this.beat++; this.t = 0; this.cueT = -1; }

  update(dt: number, dur: number) {
    const g = this.g, h = g.hero, A = g.audio, b = this.beat; this.t += dt; this.total += dt; const t = this.t; let want = this.hyaw, clip = 'Idle', fade = 0.35, speed = 1; const way = g.sim!.ent('way');
    this.crowd.begin(); const X = this.hx;
    if (b === 1) { if (this.cue(0.5)) { way.r[2] = 2; A.play('gate', { vol: 0.4, rate: 0.8 }); A.play('finish', { vol: 0.35 }); } this.ap.set(DX - 0.25, 2.7 - 1.35 * smooth((t - 0.8) / 2.6), 0); this.al.set(X, 1.25, 0); want = Math.PI / 2; }
    if (b === 2) { want = -Math.PI / 2 + 0.25; this.poseSlabs(smooth((t - 1.3) / 4.2)); const d = smooth((t - 4.6) / 0.7); this.exitMat.color.setScalar(1.5 - 1.38 * d); }
    if (b === 3) { this.poseSlabs(1); want = -Math.PI / 2 + 0.45; if (t > 0.5) clip = 'LookDown'; this.prints.forEach((p, i) => { const o = smooth((t - 1.3 - i * 0.55) / 0.5); p.visible = o > 0; p.material.opacity = 0.95 * o; if (this.cue(1.3 + i * 0.55)) A.play('blip', { rate: 0.7 + i * 0.07, vol: 0.7 }); }); }
    if (b === 4) {
      this.poseSlabs(1 - smooth((t - 0.4) / Math.min(4.2, dur * 0.5))); if (this.cue(0.4)) A.play('undo', { vol: 0.6 }); want = -Math.PI / 2 + 0.3; this.prints.forEach(p => { p.material.opacity = Math.max(0, p.material.opacity - dt * 0.35); p.visible = p.material.opacity > 0.01; });
      const e = smooth((t - dur * 0.5) / 1.5); if (this.cue(dur * 0.5)) A.play('echo', { vol: 0.8 }); this.echo.root.visible = e > 0; this.echo.root.position.set(X, 0, 1.15 * e); this.echo.play(e < 0.98 ? 'Walk' : 'Idle', 0.25); this.echo.face(e < 0.98 ? 0 : -Math.PI / 2 + 0.3, dt, 10);
    } else if (b > 4 && b < 6) { const q = Math.max(0, t - 0.5), x = X + 0.5 * 9 * Math.min(q, 1) ** 2 + 9 * Math.max(0, q - 1); this.echo.play(q > 0 ? 'Run' : 'Idle', 0.15, 1.4); this.echo.face(Math.PI / 2, dt, 14); this.echo.root.position.set(x, 0, 1.15 * (1 - 0.6 * clamp01(q))); this.echo.root.visible = x < DX - 0.3; }
    if (b >= 4 && this.fell > 0 && b > 4) this.poseSlabs(0);
    if (b === 5) {
      want = 0.35; const span = Math.max(5.5, dur - 0.6); let steps = 0; for (const r of this.runners) { const start = -0.8 + r[0] * (span - 2.6), v = 9.4 * r[2], x = -15 + v * (t - start); if (x < -15 || x > DX) continue; this.crowd.put('Run', x / 3.1 + r[3], x, r[1] * (x > 3 ? 1 - 0.45 * clamp01((x - 3) / 3) : 1), Math.PI / 2, 0.92 * clamp01((x + 15) / 4) * clamp01((DX - 0.45 - x) / 1.5)); steps++; }
      this.tick -= dt; if (steps > 2 && this.tick < 0) { this.tick = 0.085; A.play(`step_tile${Math.floor(Math.random() * 3)}`, { vol: Math.min(0.55, 0.08 + steps * 0.03), rate: 0.85 + Math.random() * 0.4 }); }
    }
    if (b === 6) {
      want = 0.1; const t0 = 2, span = Math.max(3, dur - t0 - 1.4); let f = 0; for (const r of this.ring) { const a = smooth((t - r[2] * 0.8) / 1.2), q = (t - t0 - r[2] * span) / 0.75, m = smooth(q); if (q >= 1) { f++; continue; } const x = r[0] + (X - r[0]) * m, z = r[1] * (1 - m); this.crowd.put(q > 0 ? 'Walk' : 'Idle', t * 1.4 + r[3], x, z, Math.atan2(X - r[0], -r[1]), 0.9 * a * (1 - m * m * m)); }
      this.echo.root.visible = false; if (f > this.folded) { this.pulse = 1; if (f % 4 === 0 || f === N) A.play('ui_move', { rate: 0.6 + 0.8 * f / N, vol: 0.9 }); this.folded = f; } if (f === N && !this.whole) { this.whole = true; this.pulse = 2.4; A.play('checkpoint', { vol: 0.6 }); }
    } else if (b > 6) this.echo.root.visible = false;
    if (b === 7) { want = Math.PI / 2; const m = smooth((t - dur * 0.62) / 2.4); this.ap.set(DX - 0.25 - 0.5 * m, 1.35 + 0.1 * Math.sin(this.total * 1.3), -1.75 * m); this.al.set(X, 1.2, 0); if (m > 0 && this.cue(dur * 0.62)) A.play('whoosh', { vol: 0.35, rate: 0.7 }); }
    if (b === 8) { const w = clamp01((t - 1) / 1.1); this.hx = HX - 1.0 * w; clip = w > 0 && w < 1 ? 'Walk' : 'Idle'; speed = 0.8; want = -Math.PI / 2; if (this.cue(0.2)) { g.ui.mini('on'); } g.ui.clock(w > 0 && w < 1 ? -1 : 0, 2820, 3600, 2820, [], false, false); if (this.cue(Math.max(3.2, dur * 0.5))) { g.ui.mini('dissolve'); A.play('secret', { vol: 0.35, rate: 0.7 }); } this.ap.set(DX - 0.75, 1.4 + 0.1 * Math.sin(this.total * 1.3), -1.75); this.al.set(this.hx, 1.2, 0); }
    if (b >= 9) {
      const w = 3.1, v = 1.75, x = HX - 1.0 + v * Math.max(0, t - w); this.hx = Math.min(DX + 0.9, x); if (t < w - 0.3) { want = Math.atan2(DX - 0.75 - HX + 1, -1.75); if (t > 0.6) clip = 'Wave'; } else { want = Math.PI / 2; if (x < DX + 0.9) { clip = 'Walk'; speed = 0.78; } } h.root.visible = x < DX + 0.35; if (x >= DX + 0.3 && this.cueT < 21) { this.cueT = 21; A.play('finish', { vol: 0.4, rate: 0.8 }); g.bursts.emit(W.set(DX, 1.1, 0), 34, 0xffe2a0, { speed: 1.6, grav: -0.8, size: 0.12, life: 1.6 }); }
      const alone = t - (w + (DX + 0.35 - HX + 1) / v); this.ap.set(DX - 0.75, 1.4 + 0.1 * Math.sin(this.total * 1.3), -1.75); if (alone > 0) this.al.set(DX + 1.5, 1.2, 0); else this.al.set(this.hx, 1.2, 0); if (alone > 3.4 && !this.finished) { this.finished = true; g.ui.mini('off'); }
    }
    this.crowd.end(); if (this.echo.root.visible) this.echo.update(dt); this.hyaw = want; h.face(want, dt, 5); h.play(clip, fade, speed); h.root.position.set(this.hx, 0, 0); h.update(dt); g.blob.visible = h.root.visible; g.blob.position.set(this.hx, 0.02, 0);
    this.warm.intensity += (((b >= 1 && way.r[2] >= 2 ? 26 : 0) + (b >= 9 ? 26 : 0)) - this.warm.intensity) * (1 - Math.exp(-1.4 * dt)); this.pulse *= Math.exp(-4 * dt); this.glowMat.color.setRGB(0.5, 1.6, 2).multiplyScalar(1 + this.pulse * 1.6); this.camera(dt);
  }
  private tick = 0;
  private static SHOTS: [number, number, number, number, number, number, number][] = [[0.6, 2.1, 5.8, 4.7, 1.2, 0, 2], [0.6, 2.1, 5.8, 4.7, 1.2, 0, 2], [6.9, 2.5, 5.2, -0.6, 0.55, -0.6, 1.4], [2.2, 3.3, 4.4, 1.7, 0.2, 0, 1.6], [7.6, 2.9, 5.8, -1.6, 0.9, 0, 1.3], [4.3, 1.55, 6.3, 3.0, 1.05, 0, 1.5], [4.0, 3.7, 6.7, 3.3, 0.75, 0, 1.6], [4.35, 1.55, 2.5, 6.1, 1.4, -0.5, 1.7], [2.6, 1.8, 5.6, 3.2, 1.1, 0, 1.6], [2.3, 1.75, 5.9, 5.3, 1.15, -0.3, 0.9]];
  private camera(dt: number) {
    const s = Ending.SHOTS[Math.min(9, this.beat)], c = this.g.stage.camera, k = this.snapped ? 1 - Math.exp(-s[6] * dt) : 1; this.snapped = true; const d = Math.sin(this.total * 0.25) * 0.18, wide = c.aspect < 1.4 ? 1.35 : 1; this.camL.lerp(W.set(s[3], s[4], s[5]), k); this.camP.lerp(O.set(s[3] + (s[0] - s[3]) * wide + d, s[4] + (s[1] - s[4]) * wide, s[5] + (s[2] - s[5]) * wide), k); c.position.copy(this.camP); c.up.copy(UP); c.lookAt(this.camL);
  }
  dispose() { const g = this.g; g.adminAt = null; g.adminLook = null; g.hero.root.visible = true; g.blob.visible = true; g.ui.mini('off'); this.echo.dispose(); for (const o of this.own) o.dispose(); }
}

