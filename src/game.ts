import RAPIER from '@dimforge/rapier3d-compat';
import { type AnimationClip, CircleGeometry, Group, Mesh, ShaderMaterial, Vector3, type Object3D } from 'three';
import { Audio } from './audio/audio';
import { Ending, endingLevel } from './ending';
import { MenuRoom, menuLevel } from './menu';
import { ACHIEVEMENTS } from './data/achievements';
import { Controls } from './input';
import { LEVELS, WORLDS } from './levels';
import { Assets, glow } from './render/assets';
import { Character } from './render/character';
import { LevelView, kitsFor } from './render/level-view';
import { Bursts } from './render/particles';
import { Stage } from './render/stage';
import { THEMES } from './render/theme';
import { Save } from './save';
import { DT, Sim } from './sim/sim';
import type { Ent, Input, SimEvent } from './sim/types';
import { UI, WCOL, line, wait } from './ui/ui';

type State = 'boot' | 'menu' | 'play' | 'pause' | 'busy' | 'ending';
const BASE_YAW = -0.24, T = new Vector3(), D = new Vector3(), UPV = new Vector3(0, 1, 0);
const CAPTION: Record<string, string> = { gate: 'door grinding', thud: 'heavy thud', crumble: 'floor crumbling', undo: 'something un-happens', splash: 'splash', zap: 'beam crackles', checkpoint: 'chime', secret: 'paper rustles, chime', boing: 'boing', fanfare: 'sad little fanfare' };

export class Game {
  save = new Save(); audio = new Audio(this.save.data.settings); stage: Stage; assets = new Assets(); input: Controls; ui: UI; state: State = 'boot';
  sim: Sim | null = null; view: LevelView | null = null; hero!: Character; index = 0; levelTime = 0; private levelDeaths = 0; private worldRun: { w: number; deaths: number; from: boolean } = { w: 0, deaths: 0, from: false };
  /** Overrides for scenes that direct the Admin themselves. */
  adminAt: Vector3 | null = null; adminLook: Vector3 | null = null; menu: MenuRoom | null = null; scene: Ending | null = null; heroSrc!: Object3D; heroClips!: AnimationClip[];
  admin!: { root: Group; iris: Object3D; top: Object3D; bot: Object3D; ring: Object3D; blink: number }; bursts = new Bursts();
  private acc = 0; private last = 0; realT = 0; simT = 0; private yaw = BASE_YAW; private pitch = 0.34; private dist = 9.6; private camDist = 9.6; private camT = new Vector3(); private camP = new Vector3(); shake = 0; private sweep = 0; private ahead = 0;
  private queue: { id: string; from?: string }[] = []; private speaking: { id: string; end: number; from?: string } | null = null; private speakTok = 0; private quiet = 0; private leanT = 0; private stepD = 0; private keyT = 0; private hintUp = false; private pendJump = false; private pendUse = false;
  private moving = new Map<string, boolean>(); private fpsT = 0; private fpsN = 0; private slow = 0; private fast = 0; frameMs = 0; cpuMs = 0; manual = false;

  /** Soft disc under the player: tells you where you will land, at every quality level. */
  blob = new Mesh(new CircleGeometry(0.46, 28).rotateX(-Math.PI / 2), new ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, uniforms: { a: { value: 0.4 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform float a; void main(){ gl_FragColor=vec4(.02,.03,.06,a*smoothstep(1.,.35,length(u*2.-1.))); }' }));
  private treadT = 0; private treadTold = false;

  constructor(canvas: HTMLCanvasElement) {
    this.stage = new Stage(canvas, this.save.data.settings); this.input = new Controls(canvas, this.save.data.settings); this.input.onPause = () => this.pause();
    this.ui = new UI(this.save, {
      newGame: () => { this.save.wipe(); void this.go(0, 0, true); }, cont: () => { const i = LEVELS.findIndex(l => l.id === this.save.data.last); void this.go(i < 0 ? Math.min(this.save.data.unlocked, LEVELS.length - 1) : i); }, level: i => { this.ui.pause(false); this.ui.ending('off'); void this.go(i); },
      resume: () => this.resume(), restart: () => { this.ui.pause(false); void this.go(this.index); }, retry: () => { this.resume(); this.sim?.reset(); }, quit: () => { this.ui.pause(false); this.ui.ending('off'); void this.toMenu(); },
      settings: k => { if (k === 'audio') this.audio.volumes(); else if (k === 'graphics') { this.stage.scale = 1; this.stage.apply(); } }, click: s => { void this.audio.start(); this.audio.play(s); }, note: id => { this.queue.length = 0; void this.audio.speak(id); }, bad: () => this.menu?.press(),
    });
    addEventListener('resize', () => this.stage.resize()); addEventListener('pointerdown', () => void this.audio.start()); addEventListener('mousemove', e => { if (this.state === 'menu') this.menu?.move(e.clientX, e.clientY); }); canvas.addEventListener('click', e => { if (this.state === 'menu') this.menu?.click(e.clientX, e.clientY); }); addEventListener('keydown', e => { if (this.state === 'menu' && (e.code === 'Escape' || e.code === 'Enter')) this.menu?.skip(); }); document.addEventListener('visibilitychange', () => { this.audio.suspend(document.hidden); if (document.hidden) this.save.write(); this.last = performance.now(); });
    this.stage.scene.add(this.bursts.points, this.blob);
  }
  async boot(progress: (p: number, t?: string) => void) {
    const warn = console.warn; console.warn = (...a: any[]) => { if (!String(a[0]).includes('deprecated parameters')) warn(...a); }; await RAPIER.init(); console.warn = warn; progress(0.2, 'Unfolding the chairs');
    this.assets.manager.onProgress = (_u, a, b) => progress(0.2 + 0.7 * a / b); await Promise.all([document.fonts.load('700 40px "Bricolage Grotesque Variable"'), document.fonts.load('500 40px "DM Mono"')]).catch(() => {});
    this.assets.aniso = Math.min(8, this.stage.renderer.capabilities.getMaxAnisotropy()); const [sub, sh] = await Promise.all([this.assets.kit('subject'), this.assets.kit('shared')]);
    this.heroSrc = sub.root; this.heroClips = sub.clips; this.hero = new Character(sub.root, sub.clips); this.hero.model.traverse(o => { if (o instanceof Mesh) { o.castShadow = true; o.receiveShadow = true; } }); this.stage.scene.add(this.hero.root);
    const a = sh.nodes.get('admin')!.clone(), g = new Group(); g.add(a); const eye = glow(0x37e0ff, 2.2); a.traverse(o => { if (o instanceof Mesh && o.material === this.assets.mats.glow) o.material = eye; }); this.admin = { root: g, iris: a.getObjectByName('admin_iris')!, top: a.getObjectByName('lid_top')!, bot: a.getObjectByName('lid_bottom')!, ring: a.getObjectByName('admin_ring')!, blink: 3 }; this.stage.scene.add(g);
    await this.loadMenu(); progress(1); this.enterMenu(); this.last = performance.now(); this.loop(this.last);
  }
  private loop = (t: number) => { requestAnimationFrame(this.loop); if (this.manual) return; const dt = Math.min(0.1, (t - this.last) / 1000); this.last = t; const c = performance.now(); this.frame(dt); this.cpuMs += (performance.now() - c - this.cpuMs) * 0.05; this.perf(dt); };

  // ------------------------------------------------------------- levels
  private async loadMenu() { const i = Math.max(0, LEVELS.findIndex(l => l.id === this.save.data.last)); await this.load(i, 0, menuLevel(this.save.data), LEVELS[i].build()); this.menu = await MenuRoom.create(this); }
  private async load(i: number, zone: number, def = LEVELS[i].build(), next = LEVELS[Math.min(i + 1, LEVELS.length - 1)].build()) {
    this.menu?.dispose(); this.menu = null; this.scene?.dispose(); this.scene = null;
    const old = this.view, oldSim = this.sim, sim = new Sim(def, zone);
    if (old) { this.view = null; old.dispose(); } oldSim?.dispose(); this.audio.clearLoops(); this.assets.release(new Set([...kitsFor(def), ...kitsFor(next)])); this.assets.releaseArch(def.world);
    const view = await LevelView.create(sim, this.assets, this.save.data.settings); this.stage.setTheme(THEMES[def.world]); this.stage.scene.add(view.root); this.sim = sim; this.view = view; this.index = i; this.levelTime = 0; this.levelDeaths = 0; this.moving.clear(); this.acc = 0; this.simT = sim.time; sim.events.length = 0; this.hintUp = false; this.ui.hint(null);
    this.camT.copy(sim.player.p); this.camDist = this.dist; this.hero.face(Math.PI / 2, 1, 99); this.stage.follow(sim.player.p, def.killY, 0); this.placeCamera(1, true); this.stage.resize(true); view.update(0.016, 1, 0, 0, sim.player.p); this.stage.renderer.compile(this.stage.scene, this.stage.camera); this.stage.render(0.016); this.audio.preload(['a_door1', 'd_void1']);
    void Promise.all([...kitsFor(next)].map(k => this.assets.kit(k)));
  }
  async go(i: number, zone = 0, intro = false) {
    if (this.state === 'busy') return; const prev = this.sim?.level.world; this.state = 'busy'; this.input.enabled = false; void this.audio.start(); this.hush(); this.ui.hud(false); this.ui.close(); const l = LEVELS[i], w = WORLDS[l.world - 1], fresh = prev !== l.world || intro || LEVELS.findIndex(q => q.world === l.world) === i, d = l.build();
    this.audio.play('whoosh'); if (fresh) this.worldRun = { w: l.world, deaths: 0, from: LEVELS.findIndex(q => q.world === l.world) === i };
    await this.ui.wipe(fresh ? `World ${l.world}` : `${l.world}.${d.index}`, fresh ? w.name : l.title, fresh ? w.line : d.subtitle, WCOL[l.world], async () => { this.ui.menu(false); try { await this.load(i, zone); } catch (e) { console.error(e); this.ui.card('That level did not load', 'Check your connection, then choose it again from the menu.'); this.state = 'boot'; throw e; } void this.audio.music(`w${l.world}`); }, fresh ? 1500 : 800).catch(() => {});
    if ((this.state as State) === 'boot') { await this.loadMenu(); this.enterMenu(); return; }
    this.save.data.last = l.id; this.save.data.unlocked = Math.max(this.save.data.unlocked, i); this.save.write(); this.ui.fade(true); this.ui.hud(true); this.ui.corner(d, zone); this.ui.toast(l.title, d.subtitle); this.state = 'play'; this.input.canLock = true; this.input.clear(); this.input.enabled = true; this.stage.renderer.domElement.focus(); this.keyT = i === 0 ? 40 : 6; this.yaw = BASE_YAW; this.pitch = 0.34; this.quiet = 0; this.last = performance.now();
    if (intro) { this.sweep = 1; ['a_intro1', 'a_intro2', 'a_intro3'].forEach(id => this.say(id)); this.ui.skip('Walk to skip'); }
    if (l.id === 'w3l1') setTimeout(() => this.ui.card('Tip', 'Press F to file a complaint.', 'tip', 9000), 6000); if (l.id === 'w3l3') setTimeout(() => this.ui.card('Tip', 'The door can be opened by looking at it harder.', 'tip', 8000), 5000);
  }
  private enterMenu() { this.state = 'menu'; this.input.unlock(); this.input.clear(); this.input.canLock = false; this.input.enabled = true; this.acc = 0; this.ui.title(); this.ui.hud(false); this.ui.menu(true); this.ui.fade(true); void this.audio.music('menu'); this.audio.clearLoops(); }
  private async toMenu() { this.state = 'busy'; this.hush(); this.save.write(); this.ui.hud(false); await this.ui.wipe('', 'Until earlier', '', '#0b0f16', async () => { await this.loadMenu(); }, 500); this.enterMenu(); }
  pause() { if (this.state !== 'play') return; this.state = 'pause'; this.input.enabled = false; this.input.unlock(); this.input.clear(); this.ui.pause(true); this.audio.stopVoice(); this.save.write(); }
  resume() { if (this.state !== 'pause') return; this.ui.pause(false); this.state = 'play'; this.input.clear(); this.input.enabled = true; this.input.lock(); this.stage.renderer.domElement.focus(); this.last = performance.now(); }
  achieve(k: string) { const d = this.save.data; if (d.achievements.includes(k) || !ACHIEVEMENTS[k]) return; d.achievements.push(k); this.save.write(); this.ui.card(ACHIEVEMENTS[k][0], ACHIEVEMENTS[k][1], 'ach', 6500); this.audio.play('achieve'); }

  // ------------------------------------------------------------- dialogue
  say(id: string, from?: string) { if (!line(id)) return; if (from) { this.queue.length = 0; this.speaking = null; } this.queue.push({ id, from }); while (this.queue.length > 5) this.queue.shift(); this.audio.preload([id]); }
  hush() { this.queue.length = 0; this.speaking = null; this.speakTok++; this.audio.stopVoice(); this.ui.sub(null); this.ui.skip(null); }
  private talk() {
    if (this.speaking && this.realT < this.speaking.end) return; if (this.speaking) { this.speaking = null; this.ui.sub(null); this.quiet = 0.22; if (!this.queue.length) this.ui.skip(null); }
    this.quiet -= 0.016; const q = this.queue[0]; if (!q || this.quiet > 0) return; this.queue.shift(); const l = line(q.id), est = 1.1 + l.text.length * 0.058, tok = ++this.speakTok; this.lineLen = est; const s = this.speaking = { id: q.id, end: this.realT + est, from: q.from }; this.ui.sub(q.id); const at = q.from ? this.sim?.byId.get(q.from)?.p : undefined;
    const gest = (secs: number) => { if (q.from) this.view?.npcs.get(q.from)?.gesture('Talk', secs, 0.2); }; gest(est); void this.audio.speak(q.id, at).then(dur => { if (dur && this.speakTok === tok && this.speaking === s) { s.end = this.realT + dur + 0.15; this.lineLen = dur; gest(dur); } });
  }

  // ------------------------------------------------------------- events
  private event(e: SimEvent) {
    const s = this.sim!, p = s.player, A = this.audio, L = s.level; const cap = (n: string) => { if (CAPTION[n]) this.ui.caption(CAPTION[n]); }, foot = () => T.copy(p.p).setY(p.p.y - 0.75);
    switch (e.type) {
      case 'jump': A.play('jump', { rate: 0.96 + Math.random() * 0.08 }); this.hero.bump(-0.12); this.save.data.stats.jumps++; this.bursts.emit(foot(), 5, 0xffffff, { speed: 1.2, flat: true, size: 0.12, life: 0.35, grav: 0 }); break;
      case 'land': if (e.speed > 3) { A.play('land', { vol: Math.min(1, e.speed / 15) }); this.hero.bump(Math.min(0.3, e.speed / 45)); if (!this.hero.locked) this.hero.gesture('Land', 0.12, 0.05, 1.5); this.bursts.emit(foot(), Math.min(14, e.speed), 0xf3ead8, { speed: 2.1, flat: true, size: 0.15, life: 0.45, grav: 0 }); if (e.speed > 13) this.shake = 0.25; } break;
      case 'time': if (e.dir === 0) A.play('freeze', { vol: 0.55 }); break;
      case 'undone': A.play('undo'); cap('undo'); this.achieve('rewind'); { const q = s.byId.get(e.id); if (q) this.bursts.emit(T.copy(q.p).setY(q.p.y + 0.8), 16, 0xff7ab8, { speed: 2.2, grav: -1, size: 0.1 }); } break;
      case 'use': { const q = s.byId.get(e.id)!; if (e.kind === 'lever') { A.play('lever', { at: q.p }); this.hero.gesture('Interact', 0.34, 0.06, 1.7); this.bursts.emit(T.copy(q.p).setY(q.p.y + 1.1), 10, q.def.view!.amber ? 0xffb52e : 0x37e0ff, { speed: 2, size: 0.09 }); } if (e.kind === 'button') { A.play('button'); this.hero.gesture('Interact', 0.34, 0.06, 1.7); } if (e.id === 'dontpress') this.achieve('button'); break; }
      case 'say': this.say(e.line, e.from); break;
      case 'zone': this.ui.corner(L, e.zone); this.hintUp = false; this.ui.hint(null); this.moving.clear(); break;
      case 'checkpoint': A.play('checkpoint'); cap('checkpoint'); this.ui.toast(L.zones[e.zone].name, 'Time starts again here', 2300); this.hero.gesture('Celebrate', 0.55, 0.12, 1.4); { const z = L.zones[e.zone].spawn; this.bursts.emit(T.set(z[0], z[1] + 1.9, z[2] - 2.2), 26, 0x5dff8a, { speed: 3.4, size: 0.12 }); } this.zoneAch(L.id, e.zone); break;
      case 'secret': A.play('secret'); cap('secret'); this.bursts.emit(p.p, 30, 0xffd27a, { speed: 3.6, size: 0.12, life: 1 }); if (!this.save.data.secrets.includes(e.id)) { this.save.data.secrets.push(e.id); this.save.write(); } this.ui.card('Note from 46', `${this.save.data.secrets.length} of 15 found. Read it again from the menu.`); this.queue.length = 0; this.say(e.note); if (this.save.data.secrets.length >= 15) this.achieve('files'); break;
      case 'death': {
        this.save.data.stats.deaths++; this.levelDeaths++; this.worldRun.deaths++; A.play(e.cause === 'water' ? 'splash' : e.cause === 'laser' ? 'zap' : 'death'); if (e.cause === 'crush') A.play('sadhorn', { vol: 0.8 }); this.hero.gesture('Shock', 0.7, 0.05); this.shake = 0.35; this.bursts.emit(p.p, 26, e.cause === 'water' ? 0x7fd6e8 : 0xf0803c, { speed: 4.5, size: 0.16 }); const n = this.save.data.stats.deaths; if (n >= 5) this.achieve('fall5'); if (n >= 25) this.achieve('fall25');
        const set: Record<string, string[]> = { void: ['d_void1', 'd_void2', 'd_void3', 'd_void4'], crush: ['d_crush1', 'd_crush2'], water: ['d_water1', 'd_water2'], laser: ['d_laser1', 'd_laser2'] }; const o = set[e.cause]; if (o && !this.speaking && !this.queue.length && (this.levelDeaths === 1 || Math.random() < 0.4)) this.say(o[Math.floor(Math.random() * o.length)]); if (this.levelDeaths % 4 === 0) this.ui.card('Stuck?', `Press ${this.save.data.settings.keys.hint.replace('Key', '')} for a hint. It will not be recorded. It will be recorded.`); break;
      }
      case 'reset': A.play('respawn'); this.camT.copy(p.p); if (this.stage.post) this.stage.post.flash = 0.35; this.hero.unlock(); this.hero.play('Idle', 0); this.bursts.emit(p.p, 14, 0x37e0ff, { speed: 2, grav: -2, size: 0.1 }); break;
      case 'teleport': A.play('whoosh'); this.camT.copy(p.p); if (this.stage.post) this.stage.post.flash = 0.5; break;
      case 'door': if (e.id === 'fakeexit' || e.id === 'd_exit') this.achieve('fake'); break;
      case 'trophy': A.play('fanfare'); cap('fanfare'); A.play('paper'); for (let i = 0; i < 5; i++) this.bursts.emit(e.p, 40, [0xf7f1e4, 0xffffff, 0xdcc48c][i % 3], { speed: 7, up: 5, size: 0.24, life: 2.4, grav: 5 }); this.achieve('trophy'); this.hero.gesture('Shock', 0.8, 0.05); break;
      case 'echo': A.play('echo'); this.bursts.emit(p.p, 24, 0x8ff0ff, { speed: 2.6, grav: 0, size: 0.11 }); this.ui.toast('Echo recorded', 'It will do what you just did', 1900); break;
      case 'crateReturn': A.play('boing'); cap('boing'); break;
      case 'still': A.play('finish'); this.achieve('still'); break;
      case 'finish': void this.complete(!!e.ending); break;
    }
  }
  private zoneAch(l: string, z: number) { if (z !== 1) return; const m: Record<string, string> = { w1l3: 'safe', w2l2: 'bank', w3l1: 'wall', w3l2: 'gary', w3l3: 'shy', w4l2: 'echo' }; if (m[l]) this.achieve(m[l]); }
  private async complete(ending: boolean) {
    const i = this.index, l = LEVELS[i], d = this.save.data; if (!d.done.includes(l.id)) d.done.push(l.id); const t = this.levelTime; if (!d.best[l.id] || t < d.best[l.id]) d.best[l.id] = t; d.unlocked = Math.max(d.unlocked, Math.min(LEVELS.length - 1, i + 1)); if (i + 1 < LEVELS.length) d.last = LEVELS[i + 1].id; this.save.write(); this.achieve('first'); if (l.id === 'w2l3') this.achieve('momentum'); if (l.id === 'w5l2') this.achieve('left'); const lastOf = !LEVELS[i + 1] || LEVELS[i + 1].world !== l.world; if (lastOf && this.worldRun.from && this.worldRun.w === l.world && this.worldRun.deaths === 0) this.achieve('deathless');
    this.audio.play('finish'); this.hero.gesture('Celebrate', 3, 0.12); this.bursts.emit(this.sim!.player.p, 60, 0x5dff8a, { speed: 5, size: 0.14, life: 1.1 }); this.ui.hint(null); if (ending) { void this.ending(); return; }
    await wait(1250); if (this.state === 'play' && this.sim?.finished) void this.go(i + 1);
  }
  private async ending() {
    this.state = 'ending'; this.input.enabled = false; this.input.unlock(); this.save.data.finished = true; this.save.write(); this.hush(); this.ui.hud(false); this.ui.ending('black'); void this.audio.music('menu'); let skip = false;
    await wait(900); await this.ui.wipe('', '', '', '#fff9ec', async () => { await this.load(this.index, 0, endingLevel(), LEVELS[this.index].build()); this.scene = await Ending.create(this); this.audio.preload(['a_end1']); }, 700);
    const sc = this.scene!; this.ui.skip('Enter to skip'); this.input.anyKey = c => { if (c === 'Enter') skip = true; }; const until = async (f: () => boolean, ms: number) => { let left = ms; while (!skip && !f() && left > 0) { await wait(50); if (!document.hidden) left -= 50; } };
    await until(() => false, 700); for (let n = 1; n <= 9 && !skip; n++) { this.say(`a_end${n}`); if (n < 9) this.audio.preload([`a_end${n + 1}`]); await until(() => this.speaking?.id === `a_end${n}`, 4000); await wait(180); sc.next(); this.ui.skip('Enter to skip'); await until(() => !this.speaking && !this.queue.length, 40000); await until(() => false, n === 9 ? 0 : 450); }
    await until(() => sc.finished, 16000); this.input.anyKey = null; this.hush(); this.ui.mini('off'); this.ui.ending('white'); await wait(skip ? 900 : 3400); this.ui.ending('credits');
  }

  // ------------------------------------------------------------- frame
  frame(dt: number, forced?: Input) {
    this.realT += dt; const s = this.sim, v = this.view; if (!s || !v) return; const S = this.save.data.settings;
    let alpha = 1;
    if (this.state === 'menu') {
      const inp = forced ?? this.input.read(); if (inp.jump) this.pendJump = true; const still = this.ui.paged || !this.input.enabled; this.acc = Math.min(this.acc + dt, DT * 6);
      while (this.acc >= DT) { this.acc -= DT; s.step(still ? { mx: 0, mz: 0, jump: false, jumpHeld: false, interact: false, sprint: false } : { ...inp, jump: this.pendJump, interact: false }); this.pendJump = false; if (s.events.length) for (const e of s.events.splice(0)) if (e.type !== 'zone') this.event(e); }
      alpha = this.acc / DT; this.ui.mini(s.dir !== 0 ? 'on' : this.miniT > 1.6 ? 'off' : 'on'); this.miniT = s.dir ? 0 : this.miniT + dt; if (s.dir || this.miniT < 1.7) this.ui.clock(s.dir, s.tick, s.maxTick, s.tick, [], false, false);
    } else if (this.state === 'play') {
      const inp = forced ?? this.input.read(); if (inp.jump) this.pendJump = true; if (inp.interact) this.pendUse = true; if (this.input.pressed('reset') && s.player.alive && !s.finished) s.reset(); if (this.input.pressed('hint')) { this.hintUp = !this.hintUp; this.ui.hint(this.hintUp ? s.level.zones[s.zone].hint ?? null : null); } if (s.level.world === 3 && this.input.code('KeyF')) { this.ui.card('Complaint received', 'It was about you. It has been approved.', 'tip'); this.achieve('complaint'); this.audio.play('paper'); }
      this.acc = Math.min(this.acc + dt, DT * 6); while (this.acc >= DT) { this.acc -= DT; s.step({ ...inp, jump: this.pendJump, interact: this.pendUse }); this.pendJump = this.pendUse = false; if (s.events.length) { const ev = s.events.splice(0); for (const e of ev) this.event(e); } }
      alpha = this.acc / DT; const st = this.save.data.stats; this.levelTime += dt; st.time += dt; if (s.dir > 0) st.forward += dt; else if (s.dir < 0) st.rewound += dt; else st.still += dt; if (this.sweep > 0 && (inp.mx || inp.mz || inp.jump)) { this.sweep = Math.min(this.sweep, 0.12); this.ui.skip(null); }
      if (s.player.leaning) { this.leanT += dt; if (this.leanT > 10) this.achieve('lean'); } this.keyT -= dt; this.ui.keys(this.keyT > 0); this.idle(dt, inp);
    }
    this.input.endFrame();
    const target = s.time + s.depthTick / 60; this.simT = this.state === 'ending' ? this.simT + dt * 0.8 : target; this.talk(); this.actor(dt, alpha); v.update(dt, alpha, this.simT, this.realT, this.hero.root.position); this.placeCamera(dt); if (this.scene) this.scene.update(dt, this.speaking ? this.lineLen : 6); this.eye(dt); this.menu?.update(dt);
    const frozen = this.state === 'play' && s.dir === 0; this.stage.post?.update(dt, this.state === 'play' || this.state === 'menu' ? s.dir : 0, frozen && this.quietFreeze(dt, frozen)); this.stage.follow(this.hero.root.position, s.level.killY, this.simT * 0.8 + this.realT * 0.15); const px = this.stage.pxScale; v.motes.update(this.simT, this.stage.camera.position, px); this.bursts.update(dt, px); this.sounds(dt);
    if (this.state === 'play') { this.ui.clock(s.dir, s.tick, s.maxTick, s.physEnd, s.marks, s.atStart, s.atEnd); this.ui.prompt(s.nearest && s.player.alive ? s.nearest.def.prompt ?? 'Use' : null); } else this.ui.prompt(null);
    this.audio.time(s.dir, this.state === 'play' || this.state === 'menu'); void S; this.stage.render(dt);
  }
  private gaze = new Vector3(); private miniT = 9; private lineLen = 6;
  private frz = 0; private quietFreeze(dt: number, f: boolean) { this.frz = f ? this.frz + dt : 0; return this.frz > 0.12; }
  private idleT = 0; private idle(dt: number, i: Input) { if (i.mx || i.mz || i.jump || this.speaking || this.sim!.level.id === 'w5l3') { this.idleT = 0; return; } this.idleT += dt; if (this.idleT > 32) { this.idleT = -30; this.say(`i_idle${1 + Math.floor(Math.random() * 3)}`); } }
  private actor(dt: number, a: number) {
    if (this.scene) return; const s = this.sim!, p = s.player, h = this.hero; T.lerpVectors(p.pp, p.p, a); h.root.position.set(T.x, T.y - 0.79, T.z); const v = Math.hypot(p.vel.x, p.vel.z); h.face(Math.atan2(p.facing.x, p.facing.z), dt, 16);
    if (this.state === 'pause') return; if (h.locked && (v > 1.5 || !p.grounded) && p.alive && !s.finished) h.unlock(); if (!h.locked && this.state === 'ending') h.play('Idle', 0.3); else if (!h.locked) { if (!p.alive) h.play('Shock', 0.05); else if (!p.grounded) h.play(p.vel.y > 0.5 ? 'Jump' : 'Fall', p.vel.y > 0.5 ? 0.06 : 0.18, 1.3); else if (p.pushing || p.leaning) h.play('Push', 0.14, p.leaning ? 1.5 : 1.2); else if (v > 6.1) h.play('Run', 0.13, v / 8 * 1.45); else if (v > 0.5) h.play('Walk', 0.12, v / 5 * 1.6); else h.play('Idle', 0.18); } h.update(dt);
    if (p.grounded && v > 1 && (this.state === 'play' || this.state === 'menu') && !p.leaning) { this.stepD += v * dt; if (this.stepD > (v > 6 ? 1.5 : 1.12)) { this.stepD = 0; const g = p.ground?.def.kind, k = g === 'mover' || p.onTreadmill ? 'metal' : THEMES[s.level.world].step; this.audio.play(`step_${k}${Math.floor(Math.random() * 3)}`, { vol: v > 6 ? 0.9 : 0.62, rate: 0.94 + Math.random() * 0.12 }); if (v > 6) this.bursts.emit(T.setY(T.y - 0.74), 2, 0xf3ead8, { speed: 0.7, up: 0.6, size: 0.12, life: 0.4, grav: 0 }); } }
    const hit = s.now.castRay(new RAPIER.Ray(p.p, { x: 0, y: -1, z: 0 }), 14, false, undefined, undefined, undefined, undefined, q => { const i = s.colliderStatic.get(q.handle); return i === undefined || !s.level.statics[i].hidden; });
    this.blob.visible = !!hit && p.alive; if (hit) { const d = hit.timeOfImpact; this.blob.position.set(h.root.position.x, h.root.position.y + 0.79 - d + 0.02, h.root.position.z); (this.blob.material as ShaderMaterial).uniforms.a.value = p.grounded ? 0.32 : 0.62; this.blob.scale.setScalar(p.grounded ? 1 : 1 + Math.min(0.5, d * 0.08)); }
    if (p.onTreadmill && v > 1) { this.treadT += dt; if (this.treadT > 1.3 && !this.treadTold) { this.treadTold = true; this.ui.card('Treadmill', 'Left and right spend time here, not distance. Step off with depth, or jump.', 'tip', 7000); } }
    const gl = this.assets.mats.glow_time as any; gl.color.set(s.dir > 0 ? 0x37e0ff : s.dir < 0 ? 0xff4fa3 : 0xffffff).multiplyScalar(s.dir ? 2.4 : 1.1);
  }
  private placeCamera(dt: number, snap = false) {
    const s = this.sim!, p = s.player, c = this.stage.camera, S = this.save.data.settings;
    if (this.state === 'play') { this.yaw -= this.input.dx * 0.0024 * S.sens; this.pitch += this.input.dy * 0.0021 * S.sens * (S.invertY ? -1 : 1); } this.dist = Math.max(6, Math.min(15, this.dist + this.input.zoom * 0.8)); this.input.zoom = 0; this.input.dx = this.input.dy = 0; this.yaw = Math.max(BASE_YAW - 0.95, Math.min(BASE_YAW + 1.15, this.yaw)); this.pitch = Math.max(0.02, Math.min(1.05, this.pitch));
    const hp = this.hero?.root.position ?? p.p; if (this.scene) return; if (this.state !== 'play' && this.state !== 'pause' && s.level.id === 'menu') { const t = this.realT * 0.09; const f = c.aspect < 1.4 ? 1.25 : 1, x = s.player.p.x; c.position.set(0.35 + x * 0.16 + Math.sin(t) * 0.35, 2.15 + Math.sin(t * 1.3) * 0.12, 9.7 * f); if (this.shake > 0.005) { this.shake *= Math.exp(-5 * dt); if (S.shake) { c.position.x += (Math.random() - 0.5) * this.shake; c.position.y += (Math.random() - 0.5) * this.shake; } } c.up.copy(UPV); c.lookAt(-0.75 + x * 0.1, 1.75, -1.5); void hp; return; }
    if (this.state === 'ending') { const t = this.realT * 0.18; c.position.lerp(T.set(hp.x + Math.sin(t) * 5, hp.y + 1.9, hp.z + 4.4 + Math.cos(t)), snap ? 1 : 1 - Math.exp(-1.3 * dt)); c.lookAt(hp.x, hp.y + 1.1, hp.z); return; }
    const k = snap ? 1 : 1 - Math.exp(-11 * dt), ky = snap ? 1 : 1 - Math.exp(-(p.grounded ? 9 : 5) * dt); this.ahead += ((p.facing.x * Math.min(1, Math.hypot(p.vel.x, p.vel.z) / 5)) * 1.5 - this.ahead) * (snap ? 1 : 1 - Math.exp(-1.8 * dt)); this.camT.x += (hp.x - this.camT.x) * k; this.camT.z += (hp.z - this.camT.z) * k; this.camT.y += (hp.y - this.camT.y) * ky; T.set(this.camT.x + this.ahead, this.camT.y + 1.25, this.camT.z);
    let yaw = this.yaw, pitch = this.pitch, want = this.dist * (c.aspect < 1.4 ? 1.2 : 1); if (this.sweep > 0) { this.sweep = Math.max(0, this.sweep - dt / (this.sweep > 0.12 ? 9 : 1.1)); const e = this.sweep * this.sweep * (3 - 2 * this.sweep); yaw += e * 0.9; pitch += e * 0.32; want += e * 17; }
    D.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)); const start = 0.5; T.addScaledVector(D, 0); const ray = new RAPIER.Ray({ x: T.x + D.x * start, y: T.y + D.y * start, z: T.z + D.z * start }, D), hit = s.now.castRay(ray, want, false, undefined, undefined, undefined, undefined, q => { const i = s.colliderStatic.get(q.handle); if (i !== undefined) { const b = s.level.statics[i]; return !b.hidden && b.mat !== 'glass'; } const e = s.colliderEnt.get(q.handle); return !!e && e.def.kind === 'gate'; });
    let dist = want; if (hit) dist = Math.max(2.4, hit.timeOfImpact + start - 0.35); this.camDist += (dist - this.camDist) * (snap ? 1 : 1 - Math.exp(-(dist < this.camDist ? 16 : 3) * dt)); this.camP.copy(T).addScaledVector(D, this.camDist); if (this.shake > 0.005) { this.shake *= Math.exp(-7 * dt); if (S.shake) { this.camP.x += (Math.random() - 0.5) * this.shake; this.camP.y += (Math.random() - 0.5) * this.shake; } } c.position.copy(this.camP); c.up.copy(UPV); c.lookAt(T); this.audio.listener(hp, D.negate());
  }
  /** The Admin drifts nearby, looks at the player, and never quite blocks the view. */
  private eye(dt: number) {
    const a = this.admin, s = this.sim!, hp = this.hero.root.position, talk = this.speaking && line(this.speaking.id).who === 'ADMIN', end = this.state === 'ending', menu = this.state === 'menu'; T.set(hp.x + (menu ? 2.6 : end ? 1.7 : talk ? 2.7 : 4.6), hp.y + (menu ? 2.3 : end ? 1.7 : talk ? 2.75 : 4.3) + Math.sin(this.realT * 1.4) * 0.13, hp.z - (end ? 0.6 : menu ? 1.4 : talk ? 1.7 : 4)); if (a.root.position.distanceToSquared(T) > 900) a.root.position.copy(T); if (menu) T.x = Math.min(T.x, 5.6); a.root.position.lerp(this.adminAt ?? T, 1 - Math.exp(-(this.adminAt ? 5 : 2.6) * dt));
    const look = talk && !end ? this.stage.camera.position : D.copy(hp).setY(hp.y + 1.2); T.copy(hp).setY(hp.y + 1.2).lerp(look, talk && !end ? 0.45 : 0); if (this.adminLook) T.copy(this.adminLook); else if (menu && this.menu?.mouse.on) { const c = this.stage.camera, h = Math.tan(c.fov * Math.PI / 360) * 7; T.set(this.menu.mouse.x * h * c.aspect, this.menu.mouse.y * h, -7).applyQuaternion(c.quaternion).add(c.position); } this.gaze.lerp(T, 1 - Math.exp(-9 * dt)); a.root.lookAt(this.gaze); a.ring.rotation.z += dt * (0.5 + (talk ? 1.6 : 0)); const lv = talk ? this.audio.level : 0, k = 1 + lv * 0.75 + (talk ? 0.05 * Math.sin(this.realT * 17) : 0); a.iris.scale.set(k, 1, k); a.blink -= dt; if (a.blink < -0.13) a.blink = 1.8 + Math.random() * 4; const shut = a.blink < 0 ? 1 : 0, w4 = s.level.world >= 4, open = 0.62 + (s.player.alive ? 0 : 0.3) + (w4 ? 0.1 : -0.12); const tx = shut ? 0 : -open; a.top.rotation.x += (tx - a.top.rotation.x) * Math.min(1, dt * 26); a.bot.rotation.x += (-tx * 0.8 - a.bot.rotation.x) * Math.min(1, dt * 26); a.root.scale.setScalar(0.92);
  }
  private sounds(dt: number) {
    const s = this.sim!, p = s.player, A = this.audio; if (this.state !== 'play') { A.loop('push', 'l_push', 0); A.loop('tread', 'l_belt', 0); A.loop('mach', 'l_machine', 0); return; }
    A.loop('amb', `amb${s.level.world}`, 0.5, undefined, 'amb'); A.loop('push', 'l_push', p.pushing && Math.abs(p.vel.x) + Math.abs(p.vel.z) > 0.5 ? 0.7 : 0); A.loop('tread', 'l_belt', p.onTreadmill && Math.abs(p.vel.x) > 1 ? 0.6 : 0); let best: Ent | null = null, bd = 15, bv = 0, las: Ent | null = null, ld = 13, wat: Ent | null = null;
    for (const e of s.active) {
      const k = e.def.kind; if (k === 'water') wat = e; if (k === 'hazard') { const d = e.p.distanceTo(p.p); if (d < ld && e.def.hazardOn!(e, s)) { ld = d; las = e; } } const dy = e.p.y - e.pp.y, sp = Math.hypot(e.p.x - e.pp.x, dy, e.p.z - e.pp.z) * 60; if (k === 'mover' && !e.def.view?.decor && !e.def.view?.ruin && sp > 0.4) { const d = e.p.distanceTo(p.p); if (d < bd) { bd = d; best = e; bv = sp; } }
      if (e.def.view?.type === 'gate' || e.def.view?.press) { const mv = sp > 0.15, was = this.moving.get(e.id) ?? false; if (mv && !was && !e.def.view.press && e.p.distanceTo(p.p) < 22) { A.play('gate', { at: e.p }); this.ui.caption(CAPTION.gate); } if (!mv && was && dy <= 0 && s.dir > 0 && e.p.distanceTo(p.p) < 22) { A.play('thud', { at: e.p, vol: e.def.view.press ? 0.9 : 0.4 }); if (e.def.view.press) this.shake = Math.max(this.shake, 0.16); } this.moving.set(e.id, mv); }
      if (k === 'trap') { const on = e.s[0] > 0, was = this.moving.get(e.id) ?? false; if (on && !was) { A.play('crumble', { at: e.p }); this.ui.caption(CAPTION.crumble); this.bursts.emit(e.p, 8, 0xcbbba0, { speed: 1.6, spread: 2.5 }); } this.moving.set(e.id, on); }
    }
    A.loop('mach', 'l_machine', best ? Math.min(0.75, 0.2 + bv * 0.09) : 0, best ? best.p : undefined, 'sfx', 0.85 + Math.min(0.5, bv * 0.05)); A.loop('las', 'l_laser', las ? 0.6 : 0, las ? { x: las.p.x, y: las.p.y - 1, z: p.p.z } : undefined); A.loop('wat', 'l_water', wat && s.dir ? 0.5 : wat ? 0.12 : 0, wat ? { x: p.p.x, y: wat.p.y, z: p.p.z } : undefined, 'sfx', s.dir < 0 ? 0.8 : 1); void dt;
  }
  private perf(dt: number) {
    this.fpsT += dt; this.fpsN++; if (this.fpsT < 0.5) return; const ms = this.fpsT / this.fpsN * 1000; this.frameMs = ms; this.fpsT = this.fpsN = 0; const S = this.save.data.settings, i = this.stage.renderer.info; this.ui.fps(S.fps ? `${Math.round(1000 / ms)} fps  ${ms.toFixed(1)} ms\ncpu ${this.cpuMs.toFixed(1)} ms\n${i.render.calls} draws  ${(i.render.triangles / 1000).toFixed(0)}k tris\nscale ${(S.resolution * this.stage.scale * 100).toFixed(0)}%` : null);
    if (!S.adaptive || this.state !== 'play' || document.hidden) return; if (ms > 19.5) { this.slow++; this.fast = 0; } else if (ms < 17.4) { this.fast++; this.slow = 0; } else { this.slow = 0; this.fast = 0; } if (this.slow >= 3 && this.stage.scale > 0.5) { this.stage.scale = Math.max(0.5, this.stage.scale * 0.86); this.stage.resize(); this.slow = 0; } if (this.fast >= 16 && this.stage.scale < 1) { this.stage.scale = Math.min(1, this.stage.scale * 1.08); this.stage.resize(); this.fast = 0; }
  }
}
