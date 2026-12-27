import { CanvasTexture, Color, Group, Mesh, MeshStandardMaterial, PlaneGeometry, PointLight, SRGBColorSpace, Vector3, type Object3D } from 'three';
import type { Game } from './game';
import { Builder, smooth } from './levels/builder';
import { glow, type Assets } from './render/assets';
import { Character } from './render/character';
import { GeoSink, type AABB } from './render/geo';
import { drawSign } from './render/signs';
import { THEMES } from './render/theme';
import type { SaveData } from './save';
import type { LevelDef } from './sim/types';

const MET: [string, string][] = [['w1l1', 'npc_intern'], ['w1l2', 'npc_janitor'], ['w2l1', 'npc_office'], ['w2l2', 'npc_banker'], ['w2l3', 'npc_waiting'], ['w3l1', 'npc_clerk']];
const T0 = 40, V = new Vector3(), P = new Vector3();

/** The lobby. It is a real room with real time in it. */
export function menuLevel(d: SaveData): LevelDef {
  const b = new Builder('menu', 1, 0, 'Lobby', '');
  b.zone('Lobby', [2.5, 0, 0.8], { preroll: T0, max: 120 });
  b.box([-16, 14], [-1, 0], [-4, 4.6], 'floor', { hidden: true }); b.wall([-16, 14], [0, 5.4]);
  b.box([-2, -1.5], [0, 9], [-4, 5], 'wall', { hidden: true }).box([5.9, 6.4], [0, 9], [-4, 5], 'wall', { hidden: true }).box([-2, 8.5], [0, 9], [3, 3.5], 'wall', { hidden: true });
  b.prop('w1_window', 1.1, 0, -3.96).prop('w1_tree', 13, 0, -9, 0.6, 1.7).prop('w1_tree', -6, -1, -10, 0, 1.9);
  for (const [x, w, h, dp] of [[-0.95, 0.4, 2.4, 0.4], [3.35, 1, 1, 1], [4.95, 2.2, 0.9, 0.7]]) b.box([x - w / 2, x + w / 2], [0, h], [-3.1 - dp / 2, -3.1 + dp / 2], 'prop', { hidden: true });
  if (d.finished) b.sign('47 was here.\nThen 47 left.', 4.95, 1.75, -3.95, { w: 1.5, h: 0.6, style: 'note' });
  const spots: [number, number, number][] = [[0.2, 0, -2.5], [2.3, 0, -2.7], [5.3, 0, -1.9]];
  MET.filter(([l]) => d.done.includes(l)).slice(-3).forEach(([, m], i) => b.npc(`met${i}`, m, spots[i], [], { ry: i === 2 ? -0.4 : 0.3 }));
  return b.done();
}

export function pieces(a: Assets, world: number, mat: string, boxes: AABB[], own: { dispose(): void }[]) {
  const s = new GeoSink(), m = THEMES[world].mats[mat]; for (const b of boxes) s.box(b, { scale: m.scale ?? 2 }); const g = s.build(); own.push(g); const o = new Mesh(g, a.architecture(world, mat, m)); o.castShadow = o.receiveShadow = true; return o;
}
interface Item { id: string; o: Object3D; at: Vector3; r: number; base: Vector3; hop: number; spin: number; delay: number }

export class MenuRoom {
  private own: { dispose(): void }[] = []; private items: Item[] = []; private flaps: Group[] = []; private leaves!: Object3D; private lampOn = true; private lampLight = new PointLight(0xffdca6, 14, 9, 1.8); private lampMat = glow(0xffffff, 1.7); private paneMat = glow(0xffffff, 1.7); private c = [new Color(0xffffff), new Color(0x8c4a78)];
  private signC = document.createElement('canvas'); private signT = new CanvasTexture(this.signC); private signN = 0; private leaf!: Object3D; private gary: Character | null = null; private garyT = -1; private garyN = 0; private doorK = 0;
  mouse = { x: 0.5, y: 0, on: false }; private idle = 0; private waits = 0; private heroPokes = 0; private pokes = 0; private lastPoke = 0; private age = 0;
  /** 0: untouched. 1: the room has fallen once. 2: tired of dodging. 3: Gary has been seen. */
  stage = 0; private dodges = 0; private bx = 0; private by = 0; private noDodge = 0;
  /** Seconds into the fall sequence, or -1. */
  seq = -1; private cue = 0; private fallT = 0; private dead = false; private ap = new Vector3();

  static async create(g: Game) { const [w1, sh, gary] = await Promise.all([g.assets.kit('w1'), g.assets.kit('shared'), g.assets.kit('npc_gary')]); return new MenuRoom(g, w1.nodes, sh.nodes, gary); }
  private constructor(private g: Game, w1: Map<string, Object3D>, sh: Map<string, Object3D>, private garyKit: any) {
    const A = g.assets, root = g.view!.root;
    // The floor is two trapdoors. Nobody has mentioned this.
    for (const [x0, x1, h] of [[-16, 2.6, -16], [2.6, 14, 14]]) { const f = new Group(); f.position.set(h, 0, 0); const m = pieces(A, 1, 'floor', [{ x0: x0 - h, x1: x1 - h, y0: -0.6, y1: 0, z0: -4, z1: 4.6 }], this.own), t = pieces(A, 1, 'trim', [{ x0: x0 - h, x1: x1 - h, y0: -0.5, y1: -0.32, z0: -4.05, z1: 4.66 }], this.own); f.add(m, t); root.add(f); this.flaps.push(f); }
    const add = (id: string, o: Object3D, x: number, y: number, z: number, cy: number, r: number, spin: number, delay: number) => { const g2 = new Group(); g2.add(o); g2.position.set(x, y, z); root.add(g2); this.items.push({ id, o: g2, at: new Vector3(x, y + cy, z), r, base: g2.position.clone(), hop: 0, spin, delay }); return g2; };
    const lamp = w1.get('w1_lamp')!.clone(); this.own.push(this.lampMat, this.signT); lamp.traverse(o => { if (o instanceof Mesh && o.material === A.mats.glow) o.material = this.lampMat; }); const lg = add('lamp', lamp, -0.95, 0, -3.1, 1.7, 0.75, 0.9, 0.3); this.lampLight.position.set(0, 2.2, 0.4); lg.add(this.lampLight);
    const plant = new Group(); this.leaves = w1.get('w1_leaves')!.clone(); this.leaves.position.y = 0.66; plant.add(w1.get('w1_pot')!.clone(), this.leaves); add('plant', plant, 3.35, 0, -3.1, 0.85, 0.75, -0.8, 0.18);
    add('bench', w1.get('w1_bench')!.clone(), 4.95, 0, -3.1, 0.6, 0.95, 0.5, 0.24);
    this.signC.width = 510; this.signC.height = 195; this.signT.colorSpace = SRGBColorSpace; const sm = new MeshStandardMaterial({ map: this.signT, emissiveMap: this.signT, emissive: 0xffffff, emissiveIntensity: 0.28, roughness: 0.7, alphaTest: 0.4 }), sg = new PlaneGeometry(3.4, 1.3); this.own.push(sm, sg); add('sign', new Mesh(sg, sm), 4.95, 3.3, -3.93, 0, 1.1, 1.6, 0.42); this.sign();
    root.traverse(o => { if (o instanceof Mesh && o.material === A.mats.glow) o.material = this.paneMat; }); this.own.push(this.paneMat);
    const door = sh.get('door')!.clone(); this.leaf = door.getObjectByName('door_leaf')!; door.position.set(6.95, 0, -3.88); root.add(door);


  }
  private sign() {
    const n = this.signN, back = this.g.save.data.finished, t = [back ? 'WELCOME BACK\nnothing is being measured' : 'WELCOME\nyour comfort is measured', 'WELCOME\nonce more, with feeling', 'THIS IS A SIGN\nplease take it as one', 'PLEASE STOP\nthe paint is still wet', `CLICKED ${n} TIMES\nall of them noted`][Math.min(n, 4)];
    drawSign(this.signC.getContext('2d')!, 0, 0, 510, 195, t, n === 3 ? 'warn' : 'brand'); this.signT.needsUpdate = true;
  }

  // ------------------------------------------------------------- pointer
  move(x: number, y: number) { this.mouse.x = x / innerWidth * 2 - 1; this.mouse.y = 1 - y / innerHeight * 2; this.mouse.on = true; this.idle = 0; if (this.seq < 0) this.g.stage.renderer.domElement.style.cursor = this.pick() ? 'pointer' : ''; if (this.stage === 1 && this.dodges > 0) this.flee(x, y); }
  private near(p: Vector3, r: number) { V.copy(p).project(this.g.stage.camera); if (V.z > 1) return false; const d = this.g.stage.camera.position.distanceTo(p), k = r / (d * Math.tan(this.g.stage.camera.fov * Math.PI / 360)), a = this.g.stage.camera.aspect; return Math.hypot((V.x - this.mouse.x) * a, V.y - this.mouse.y) < k; }
  private pick(): string | null {
    if (this.near(this.g.admin.root.position, 0.62)) return 'admin'; if (this.near(P.copy(this.g.hero.root.position).setY(this.g.hero.root.position.y + 0.85), 0.75)) return 'hero';
    for (const [id] of this.g.view!.npcs) { const e = this.g.sim!.byId.get(id)!; if (this.near(P.copy(e.p).setY(0.9), 0.75)) return id; }
    for (const i of this.items) if (this.near(i.at, i.r)) return i.id; return null;
  }
  click(x: number, y: number) {
    if (this.seq >= 0) return; this.move(x, y); const id = this.pick(), A = this.g.audio; if (!id) return; const it = this.items.find(i => i.id === id); if (it) it.hop = 1;
    if (id === 'lamp') { this.lampOn = !this.lampOn; this.lampMat.color.set(this.lampOn ? 0xffffff : 0x9a8f7c).multiplyScalar(this.lampOn ? 1.7 : 0.5); this.lampLight.intensity = this.lampOn ? 14 : 0; A.play('button', { rate: 1.6, vol: 0.6 }); }
    else if (id === 'sign') { this.signN++; this.sign(); A.play('thud', { rate: 1.7, vol: 0.4 }); }
    else if (id === 'plant') { A.play('paper', { vol: 0.8 }); this.g.bursts.emit(P.copy(it!.at).setY(1.2), 14, 0x7cbf6a, { speed: 2, up: 1.5, size: 0.13, life: 1.1, grav: 3 }); }
    else if (id === 'bench') A.play('boing');
    else if (id === 'hero') { this.heroPokes++; if (this.heroPokes % 5 === 0) { this.g.hero.gesture('Shock', 0.9, 0.05); A.play('boing', { rate: 1.3 }); } else { this.g.hero.gesture('Wave', 1.3, 0.15); A.play('blip'); } }
    else if (id === 'admin') { const now = this.age; if (now - this.lastPoke > 30) this.pokes = 0; this.lastPoke = now; this.pokes++; A.play('blip', { rate: 1.4 }); this.g.admin.blink = 0; const l = { 1: 'u_poke1', 4: 'u_poke2', 8: 'u_poke3' }[this.pokes]; if (l) this.g.say(l); }
    else { this.g.view!.npcs.get(id)?.gesture('Wave', 1.4, 0.15); A.play('blip', { rate: 0.8 }); }
  }

  // ------------------------------------------------------------- the button
  private get btn() { return document.getElementById('dnp') as HTMLButtonElement | null; }
  press() {
    if (this.seq >= 0) return; const g = this.g;
    if (this.stage === 0) { this.seq = 0; this.cue = 0; g.ui.freezeMenu(true); (document.activeElement as HTMLElement)?.blur(); return; }
    if (this.stage === 1) { if (this.dodges === 0) g.say('u_shy'); this.hopAway(); return; }
    this.openDoor();
  }
  private hopAway() {
    const b = this.btn; if (!b) return; this.dodges++; this.noDodge = 0.22; g_play(this.g, 'whoosh', 1.5); b.classList.add('dodge');
    if (this.dodges > 5) { this.stage = 2; this.bx = this.by = 0; b.style.transform = ''; b.textContent = 'Fine. Press it.'; return; }
    const r = b.getBoundingClientRect(); let nx = 0, ny = 0; for (let i = 0; i < 12; i++) { nx = (Math.random() - 0.25) * Math.min(360, innerWidth * 0.35); ny = (Math.random() - 0.6) * 260; const l = r.left - this.bx + nx, t = r.top - this.by + ny; if (l > 10 && l + r.width < innerWidth - 10 && t > 10 && t + r.height < innerHeight - 10 && Math.hypot(nx - this.bx, ny - this.by) > 110) break; }
    this.bx = nx; this.by = ny; b.style.transform = `translate(${nx}px, ${ny}px)`; b.textContent = ['Please do not', 'No', 'Still no', 'Why', 'I have a family'][this.dodges - 1] ?? 'No';
  }
  private flee(x: number, y: number) { const b = this.btn; if (!b || this.noDodge > 0) return; const r = b.getBoundingClientRect(); if (x > r.left - 26 && x < r.right + 26 && y > r.top - 22 && y < r.bottom + 22) this.hopAway(); }
  private openDoor() {
    const g = this.g; if (this.garyT >= 0) return; this.stage = 3; this.garyT = 0; this.garyN++; if (this.btn) this.btn.textContent = 'Do not press'; g.audio.play('button'); g.audio.play('gate', { vol: 0.7, rate: 1.4 });
    if (!this.gary) { const sub = g.heroClips; this.gary = new Character(this.garyKit.root, sub); g.view!.root.add(this.gary.root); } this.gary.root.visible = true; this.gary.face(0, 1, 99);
  }

  // ------------------------------------------------------------- frame
  /** Runs after everything else has been posed. */
  update(dt: number) {
    const g = this.g, s = g.sim!, inp = Math.hypot(s.player.vel.x, s.player.vel.z) > 0.5; this.age += dt; this.noDodge -= dt; this.idle = inp ? 0 : this.idle + dt; const t = s.time - T0;
    if (this.seq < 0 && !g.ui.paged) { if (this.age > 1.8 && this.age - dt <= 1.8 && !MenuRoom.greeted) { MenuRoom.greeted = true; g.say(g.save.data.finished ? 'u_after' : 'u_hello'); } if (this.idle > 28 + this.waits * 30 && this.waits < 2) { this.waits++; this.idle = 0; g.say(`u_wait${this.waits}`); } }
    const day = 0.5 - 0.5 * Math.cos(t * Math.PI * 2 / 18); g.stage.setDay(day, THEMES[2]); this.paneMat.color.copy(this.c[0]).lerp(this.c[1], day).multiplyScalar(1.7 - 0.6 * day); const k = 0.4 + 1.35 * smooth((t + 9) / 24); this.leaves.scale.setScalar(k);
    for (const i of this.items) { i.hop *= Math.exp(-7 * dt); i.o.position.copy(i.base); i.o.rotation.set(0, 0, 0); if (i.hop > 0.01) { if (i.id === 'bench') i.o.position.y += Math.abs(Math.sin(i.hop * 5)) * 0.28 * i.hop; else i.o.rotation.z = Math.sin(i.hop * 14) * 0.13 * i.hop; } }
    if (this.garyT >= 0 && this.gary) {
      this.garyT += dt; const q = this.garyT, c = this.gary, out = smooth(q / 1.1) - smooth((q - 7.4) / 1); this.doorK += ((q < 8.2 ? 1 : 0) - this.doorK) * (1 - Math.exp(-9 * dt)); c.root.position.set(6.95, 0, -4.15 + out * 1.15); c.root.visible = out > 0.03; if (q > 0.35 && q - dt <= 0.35) { c.gesture('Shock', 0.9, 0.05); g.hero.gesture('Shock', 0.9, 0.05); g.audio.play('boing'); } if (q > 1.3 && q - dt <= 1.3) { g.say(this.garyN % 2 ? 'u_gary1' : 'u_gary2'); c.gesture('Talk', 4.6, 0.2); } if (q > 6.1 && q - dt <= 6.1) c.gesture('Wave', 1.6, 0.2); c.face(q > 7.4 ? Math.PI : -0.25, dt, 9); if (!c.locked) c.play(q > 7.2 ? 'Walk' : 'Idle', 0.2); c.update(dt); if (q > 9) { this.garyT = -1; c.root.visible = false; g.audio.play('thud', { vol: 0.4 }); }
    } else this.doorK *= Math.exp(-9 * dt);
    this.leaf.rotation.y = -this.doorK * 1.9; if (this.seq >= 0) this.fall(dt);
  }
  static greeted = false;
  private at(t: number, f: () => void) { if (this.seq >= t && this.cue < t) { this.cue = t; f(); } }
  /** One second of nothing. Then the menu. */
  private fall(dt: number) {
    const g = this.g, u = g.ui, A = g.audio; this.seq += dt; const q = this.seq;
    this.at(1, () => { g.hush(); A.hold(true); A.play('freeze'); g.input.enabled = false; g.input.clear(); g.hero.play('Idle', 0.2); });
    this.at(1.9, () => u.skip('Esc to skip')); this.at(3.3, () => g.say('u_cursor'));
    if (q > 1.5 && q < 6.2) { const c = g.stage.camera, k = smooth((q - 1.7) / 1.9) - smooth((q - 5.3) / 0.8); V.set(this.mouse.x * 0.35, this.mouse.y * 0.2, -1.45).applyQuaternion(c.quaternion).add(c.position); this.ap.copy(g.hero.root.position).add(V2.set(2.4, 2.4, -1.2)).lerp(V, k); g.adminAt = this.ap; g.adminLook = c.position; }
    if (q >= 6.2) { g.adminAt = null; g.adminLook = null; }
    this.at(6, () => { A.play('thud'); A.play('gate', { vol: 0.8, rate: 0.7 }); g.shake = 0.5; u.drop(true); g.hero.face(0.1, 1, 99); g.hero.gesture('Shock', 0.8, 0.05); }); this.at(6.75, () => { A.play('death', { rate: 0.8 }); g.hero.gesture('Fall', 3, 0.1); });
    this.at(7.7, () => u.fade(false)); this.at(8.3, () => { A.play('thud', { vol: 0.7, rate: 0.8 }); A.play('crumble', { vol: 0.5, rate: 0.8 }); }); this.at(8.9, () => A.play('sadhorn', { vol: 0.5 })); this.at(10.6, () => g.say('u_only'));
    this.at(14.2, () => { u.fade(true); A.play('undo'); A.play('whoosh', { rate: 0.7 }); }); this.at(14.6, () => { u.title([0, 1, 4, 3, 2, 5, 6]); }); this.at(14.75, () => u.drop(false)); this.at(16.1, () => { A.play('thud', { rate: 1.3, vol: 0.6 }); g.hero.unlock(); g.hero.bump(0.25); A.hold(false); }); this.at(16.9, () => { g.say('u_back'); this.end(); });
    if (this.seq < 0) return; this.fallT = q < 6 ? 0 : q < 14.2 ? Math.min(3, q - 6) : 3 * (1 - smooth((q - 14.2) / 1.9)); const back = q >= 14.2; if (back) A.loop('rev', 't_rev', q < 16.1 ? 0.8 : 0); this.pose();
  }
  private pose() {
    const f = this.fallT, a = smooth(f / 0.5) * 1.5, g = this.g; this.flaps[0].rotation.z = -a; this.flaps[1].rotation.z = a; const y = (d: number) => { const t = Math.max(0, f - d); return 9 * t * t; };
    for (const i of this.items) { i.o.position.y -= y(i.delay); i.o.rotation.z += i.spin * Math.max(0, f - i.delay); } const h = y(0.75); g.hero.root.position.y -= h; g.blob.visible = f <= 0; let n = 0; for (const v of g.view!.views) if (v.e.def.view?.type === 'npc' && v.obj) { const d = 0.35 + 0.14 * n++; v.obj.position.y = v.e.p.y - y(d); v.obj.rotation.z = 0.7 * Math.max(0, f - d); }
  }
  skip() { if (this.seq < 1) return; const g = this.g; if (this.seq < 14.6) g.ui.title([0, 1, 4, 3, 2, 5, 6]); g.hush(); g.ui.drop(false); g.ui.fade(true); g.audio.hold(false); g.hero.unlock(); this.fallT = 0; this.pose(); this.end(); }
  private end() { this.seq = -1; this.stage = 1; this.dodges = 0; const g = this.g; g.adminAt = null; g.adminLook = null; g.blob.visible = true; this.flaps.forEach(f => { f.rotation.z = 0; }); g.audio.loop('rev', 't_rev', 0); g.ui.freezeMenu(false); g.ui.skip(null); g.input.enabled = true; g.input.clear(); this.idle = 0; if (this.btn) this.btn.textContent = 'Do not press again'; g.achieve('menu'); }
  dispose() { if (this.dead) return; this.dead = true; if (this.seq >= 0) { this.g.audio.hold(false); this.g.ui.drop(false); this.g.ui.freezeMenu(false); } this.g.adminAt = null; this.g.adminLook = null; this.gary?.dispose(); for (const o of this.own) o.dispose(); this.lampLight.dispose(); this.g.stage.renderer.domElement.style.cursor = ''; }
}
const V2 = new Vector3(); const g_play = (g: Game, n: string, rate: number) => g.audio.play(n, { rate, vol: 0.5 });
