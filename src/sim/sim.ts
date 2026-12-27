import RAPIER from '@dimforge/rapier3d-compat';
import { Euler, Quaternion, Vector3 } from 'three';
import { Player } from './player';
import type { Ent, EntDef, Input, LevelDef, Part, SimEvent, TriggerDef } from './types';

export const DT = 1 / 60;
export const HZ = 60;
const DYN_N = 14;
const tmpV = new Vector3();
const tmpQ = new Quaternion();
const tmpE = new Euler();

/**
 * The simulation.
 *
 * `past` is the timeline's own physics world. It holds the reversible rigid bodies and is stepped
 * only when the timeline needs a tick that has never been computed; each tick is recorded.
 * `now` is the world the player lives in. It runs every fixed step, and timeline objects appear in
 * it as kinematic proxies posed from the record. Rewinding therefore never "un-simulates" physics:
 * it reads history, and replaying forward reads the same history until something changes it.
 */
export class Sim {
  tick = 0;
  /** -1, 0 or 1: what time did during the last fixed step. */
  dir = 0;
  /** Ticks of timeline per fixed step. */
  speed = 1;
  depthTick = 0;
  realTick = 0;
  zone = 0;
  physEnd = 0;
  atStart = false; atEnd = false;
  now!: RAPIER.World;
  past: RAPIER.World | null = null;
  ents: Ent[] = [];
  byId = new Map<string, Ent>();
  active: Ent[] = [];
  player!: Player;
  events: SimEvent[] = [];
  marks: { tick: number; id: string }[] = [];
  flags: Record<string, any> = {};
  secrets = new Set<string>();
  finished = false;
  deaths = 0;
  /** Set by cutscenes. */
  frozenInput = false;
  colliderEnt = new Map<number, Ent>();
  colliderStatic = new Map<number, number>();
  playerTrack = new Float32Array(0);
  pushIntent: { ent: Ent; vx: number } | null = null;
  private proxies = new Map<Ent, { body: RAPIER.RigidBody; cols: RAPIER.Collider[] }>();
  private pastBodies = new Map<Ent, RAPIER.RigidBody>();
  private divergences = 0;
  private triggers: TriggerDef[];
  nearest: Ent | null = null;

  constructor(readonly level: LevelDef, startZone = 0) {
    this.triggers = level.triggers.map(t => ({ ...t, done: false }));
    this.now = new RAPIER.World({ x: 0, y: -26, z: 0 });
    this.now.timestep = DT;
    level.statics.forEach((b, i) => {
      if (b.noCollide) return;
      const c = this.now.createCollider(boxDesc(b).setFriction(0.8));
      this.colliderStatic.set(c.handle, i);
    });
    for (const { def, zone } of level.ents) {
      const n = def.dyn ? DYN_N : def.n ?? 0;
      const e: Ent = {
        def, id: def.id, zone, s: new Float32Array(n), hist: new Float32Array(0), r: [],
        p: new Vector3(...def.pos), q: new Quaternion(), pp: new Vector3(...def.pos), pq: new Quaternion(), isSolid: true,
      };
      if (this.byId.has(def.id)) throw new Error(`duplicate entity id ${def.id} in ${level.id}`);
      this.ents.push(e); this.byId.set(def.id, e);
    }
    for (const e of this.ents) { this.initEnt(e); this.makeProxy(e); }
    this.player = new Player(this);
    // Give later zones their opening state so that they look right from afar.
    for (let z = level.zones.length - 1; z >= 0; z--) if (z !== startZone) this.setupZone(z);
    this.enterZone(startZone, true);
  }

  // ---------------------------------------------------------------- setup

  private initEnt(e: Ent) {
    const d = e.def;
    e.r = []; e.s.fill(0); e.track = undefined; e.trackLen = 0;
    e.p.set(...d.pos); e.q.identity();
    if (d.dyn) {
      if (d.dyn.rot) e.q.setFromEuler(tmpE.set(...d.dyn.rot));
      const v = d.dyn.vel ?? [0, 0, 0], w = d.dyn.spin ?? [0, 0, 0];
      e.s.set([e.p.x, e.p.y, e.p.z, e.q.x, e.q.y, e.q.z, e.q.w, ...v, ...w, 0]);
    }
    d.init?.(e, this);
  }

  private makeProxy(e: Ent) {
    const d = e.def;
    if (d.amberCrate) {
      const body = this.now.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(...d.pos).setCanSleep(false).lockRotations().setCcdEnabled(true));
      const [x, y, z] = d.amberCrate;
      const c = this.now.createCollider(RAPIER.ColliderDesc.roundCuboid(x / 2 - 0.04, y / 2 - 0.04, z / 2 - 0.04, 0.04).setFriction(0.5).setDensity(1), body);
      this.colliderEnt.set(c.handle, e);
      this.proxies.set(e, { body, cols: [c] });
      return;
    }
    const parts = this.partsOf(e).filter(p => !p.ghost);
    if (!parts.length) return;
    const body = this.now.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(e.p.x, e.p.y, e.p.z));
    const cols = parts.map(p => {
      const c = this.now.createCollider(partDesc(p).setFriction(0.8), body);
      this.colliderEnt.set(c.handle, e);
      return c;
    });
    this.proxies.set(e, { body, cols });
  }

  partsOf(e: Ent): Part[] {
    return e.def.parts ?? (e.def.dyn ? [{ c: [0, 0, 0], s: e.def.dyn.size }] : []);
  }

  /** Initialise a zone's entities and run its pre-history. */
  private setupZone(z: number) {
    this.zone = z;
    this.tick = 0; this.depthTick = 0; this.physEnd = 0; this.dir = 0;
    this.marks.length = 0; this.pushIntent = null;
    this.active = this.ents.filter(e => e.zone === z);
    this.active.sort((a, b) => Number(!!b.def.sensor) - Number(!!a.def.sensor));
    for (const e of this.active) this.initEnt(e);
    this.poseAll();
    this.buildPast();
    for (const e of this.active) this.record(e, 0);
    const pre = Math.round(this.level.zones[z].preroll * HZ);
    for (let i = 0; i < pre; i++) this.forward();
    for (const e of this.active) {
      e.pp.copy(e.p); e.pq.copy(e.q);
      const px = this.proxies.get(e);
      if (px) {
        px.body.setTranslation(e.p, true);
        px.body.setRotation(e.q, true);
        if (e.def.amberCrate) px.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      }
      this.syncSolid(e);
    }
  }

  enterZone(z: number, spawn = false) {
    this.setupZone(z);
    this.now.step();
    if (spawn) this.player.spawn(this.level.zones[z].spawn);
    this.emit('zone', { zone: z });
  }

  private buildPast() {
    this.past?.free(); this.past = null; this.pastBodies.clear();
    if (!this.active.some(e => e.def.dyn)) return;
    const w = this.past = new RAPIER.World({ x: 0, y: -26, z: 0 });
    w.timestep = DT;
    for (const b of this.level.statics) if (!b.noCollide) w.createCollider(boxDesc(b).setFriction(0.8));
    for (const e of this.active) {
      const d = e.def;
      if (d.dyn) {
        const k = d.dyn;
        const body = w.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(e.p.x, e.p.y, e.p.z).setRotation(e.q)
          .setGravityScale(k.gravityScale ?? 1).setCanSleep(false).setCcdEnabled(true));
        const [x, y, z] = k.size;
        const r = Math.min(0.03, Math.min(x, y, z) * 0.1);
        const desc = RAPIER.ColliderDesc.roundCuboid(x / 2 - r, y / 2 - r, z / 2 - r, r)
          .setDensity(k.density ?? 1).setFriction(k.friction ?? 0.7).setRestitution(k.restitution ?? 0.05);
        w.createCollider(desc, body);
        if (k.pushable) body.setEnabledRotations(false, false, false, true);
        this.pastBodies.set(e, body);
      } else if (e.def.clock !== 'gaze' && e.def.clock !== 'real' && !e.def.amberCrate) {
        const parts = this.partsOf(e).filter(p => !p.ghost);
        if (!parts.length) continue;
        const body = w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(e.p.x, e.p.y, e.p.z).setRotation(e.q));
        for (const p of parts) w.createCollider(partDesc(p).setFriction(0.8), body);
        this.pastBodies.set(e, body);
      }
    }
  }

  // ---------------------------------------------------------------- timeline

  get maxTick() { return Math.round(this.level.zones[this.zone].max * HZ); }
  get time() { return this.tick / HZ; }

  private record(e: Ent, k: number) {
    const n = e.s.length;
    if (!n) return;
    const need = (k + 1) * n;
    if (e.hist.length < need) {
      const h = new Float32Array(Math.max(need, e.hist.length * 2, n * 600));
      h.set(e.hist); e.hist = h;
    }
    e.hist.set(e.s, k * n);
  }

  private differs(e: Ent, k: number) {
    const n = e.s.length, h = e.hist, o = k * n;
    for (let i = 0; i < n; i++) if (h[o + i] !== e.s[i]) return true;
    return false;
  }

  private loadState(e: Ent, k: number) {
    const n = e.s.length;
    for (let i = 0; i < n; i++) e.s[i] = e.hist[k * n + i];
  }

  /** Advance one tick: replay the record where it still holds, simulate where it does not. */
  private forward(): boolean {
    if (this.tick >= this.maxTick) return false;
    const k = this.tick;
    let live = k >= this.physEnd || this.pushIntent !== null;
    // The past world's bodies must hold the state of tick k before a new branch starts.
    const branchFrom = () => {
      if (!this.past) return;
      for (const e of this.active) {
        const b = this.pastBodies.get(e);
        if (!b) continue;
        if (e.def.dyn) this.pushState(e, b);
        else { b.setTranslation(e.p, true); b.setRotation(e.q, true); }
      }
    };
    if (live) branchFrom();
    else if (this.past) {
      // Peek: does any logic state or release disagree with the recorded future?
      const saved: Float32Array[] = [];
      this.tick = k + 1;
      for (const e of this.active) if (!e.def.dyn && e.s.length) {
        saved.push(e.s.slice());
        e.def.step?.(e, this);
        if (this.differs(e, k + 1)) live = true;
      }
      for (const e of this.active) if (e.def.dyn && !live) {
        const rel = this.released(e) ? 1 : 0;
        if (e.hist[(k + 1) * DYN_N + 13] !== rel) live = true;
      }
      this.tick = k;
      let i = 0;
      for (const e of this.active) if (!e.def.dyn && e.s.length) e.s.set(saved[i++]);
      if (live) { branchFrom(); this.divergences++; }
    }

    this.tick = k + 1;
    for (const e of this.active) if (!e.def.dyn) { e.def.step?.(e, this); this.record(e, this.tick); }
    this.poseAll();

    if (this.past) {
      if (live) {
        for (const e of this.active) {
          const b = this.pastBodies.get(e);
          if (!b) continue;
          if (e.def.dyn) {
            if (this.released(e) && !b.isDynamic()) {
              b.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
              b.setLinvel({ x: e.s[7], y: e.s[8], z: e.s[9] }, true);
              b.setAngvel({ x: e.s[10], y: e.s[11], z: e.s[12] }, true);
              e.s[13] = 1;
            }
            if (this.pushIntent?.ent === e) b.setLinvel({ x: this.pushIntent.vx, y: b.linvel().y, z: 0 }, true);
          } else {
            b.setNextKinematicTranslation(e.p); b.setNextKinematicRotation(e.q);
          }
        }
        this.past.step();
        for (const e of this.active) if (e.def.dyn) { this.pullState(e, this.pastBodies.get(e)!); this.record(e, this.tick); this.poseDyn(e); }
        this.physEnd = this.tick;
      } else {
        for (const e of this.active) if (e.def.dyn) { this.loadState(e, this.tick); this.poseDyn(e); }
      }
    }
    return true;
  }

  /** Step back one tick by restoring the record. */
  private backward(): boolean {
    if (this.tick <= 0) return false;
    this.tick--;
    for (const e of this.active) if (e.s.length) this.loadState(e, this.tick);
    this.poseAll();
    for (const e of this.active) if (e.def.dyn) this.poseDyn(e);
    while (this.marks.length && this.marks[this.marks.length - 1].tick > this.tick) {
      const m = this.marks.pop()!;
      this.emit('undone', { id: m.id });
    }
    return true;
  }

  private released(e: Ent) {
    if (e.s[13] > 0) return true;
    const d = e.def.dyn!;
    if (d.release) return d.release(this);
    return this.tick >= Math.round((d.releaseAt ?? 0) * HZ);
  }

  private pushState(e: Ent, b: RAPIER.RigidBody) {
    const s = e.s;
    b.setBodyType(s[13] > 0 ? RAPIER.RigidBodyType.Dynamic : RAPIER.RigidBodyType.Fixed, true);
    b.setTranslation({ x: s[0], y: s[1], z: s[2] }, true);
    b.setRotation({ x: s[3], y: s[4], z: s[5], w: s[6] }, true);
    if (s[13] > 0) {
      b.setLinvel({ x: s[7], y: s[8], z: s[9] }, true);
      b.setAngvel({ x: s[10], y: s[11], z: s[12] }, true);
    }
  }

  private pullState(e: Ent, b: RAPIER.RigidBody) {
    if (!(e.s[13] > 0)) return;
    const p = b.translation(), q = b.rotation(), v = b.linvel(), w = b.angvel();
    e.s.set([p.x, p.y, p.z, q.x, q.y, q.z, q.w, v.x, v.y, v.z, w.x, w.y, w.z, 1]);
  }

  private poseDyn(e: Ent) { e.p.set(e.s[0], e.s[1], e.s[2]); e.q.set(e.s[3], e.s[4], e.s[5], e.s[6]).normalize(); }
  private poseAll() {
    for (const e of this.active) if (e.def.dyn) this.poseDyn(e); else e.def.pose?.(e, this);
  }

  /** Local clock of an entity in seconds. */
  clockOf(e: Ent): number {
    switch (e.def.clock) {
      case 'depth': return this.depthTick / HZ;
      case 'real': case 'gaze': return (e.r[0] ?? 0) / HZ;
      default: return this.tick / HZ;
    }
  }

  /** Record a player-made change at the current tick. Rewinding past it erases it. */
  mark(e: Ent) {
    this.record(e, this.tick);
    this.physEnd = Math.min(this.physEnd, this.tick);
    this.marks.push({ tick: this.tick, id: e.id });
    this.poseAll();
  }

  on(id: string): boolean {
    const e = this.byId.get(id);
    if (!e) throw new Error(`unknown signal ${id}`);
    return e.def.signal ? e.def.signal(e, this) : false;
  }
  ent(id: string): Ent { const e = this.byId.get(id); if (!e) throw new Error(`unknown entity ${id}`); return e; }
  emit(type: string, data: Record<string, any> = {}) { this.events.push({ type, ...data }); }

  // ---------------------------------------------------------------- fixed step

  step(input: Input) {
    this.realTick++;
    for (const e of this.ents) { e.pp.copy(e.p); e.pq.copy(e.q); }
    const pl = this.player;
    pl.pp.copy(pl.p);

    let dir = 0;
    if (pl.alive && !this.frozenInput && !this.finished) dir = input.mx > 0.3 ? 1 : input.mx < -0.3 ? -1 : 0;
    this.atStart = this.atEnd = false;
    if (dir > 0) {
      for (let i = 0; i < this.speed; i++) if (!this.forward()) { this.atEnd = true; dir = 0; break; }
      this.recordPlayer();
    } else if (dir < 0) {
      for (let i = 0; i < this.speed; i++) if (!this.backward()) { this.atStart = true; dir = 0; break; }
    }
    if (dir !== this.dir) this.emit('time', { dir, from: this.dir });
    this.dir = dir;
    this.pushIntent = null;
    if (pl.alive && !this.frozenInput && Math.abs(input.mz) > 0.3) {
      this.depthTick = Math.max(0, Math.min(this.maxTick, this.depthTick + (input.mz < 0 ? 1 : -1)));
      for (const e of this.active) if (e.def.clock === 'depth') e.def.pose?.(e, this);
    }
    for (const e of this.active) if (e.def.real) { e.def.real(e, this); if (e.def.clock === 'real' || e.def.clock === 'gaze') e.def.pose?.(e, this); }

    // Notes belong to the whole level, not to one puzzle.
    for (const e of this.ents) if (e.def.kind === 'secret' && e.zone !== this.zone) e.def.real!(e, this);
    for (const e of this.active) {
      const px = this.proxies.get(e);
      if (!px || e.def.amberCrate) { if (px) continue; continue; }
      px.body.setNextKinematicTranslation(e.p);
      px.body.setNextKinematicRotation(e.q);
      this.syncSolid(e);
    }
    this.now.step();
    for (const e of this.active) if (e.def.amberCrate) {
      const b = this.proxies.get(e)!.body, t = b.translation(), lv = b.linvel();
      // Heavy: stops the moment nobody pushes it.
      b.setLinvel({ x: lv.x * 0.4, y: lv.y, z: lv.z * 0.4 }, true);
      e.p.set(t.x, t.y, t.z); e.q.copy(b.rotation() as any);
      if (t.y < this.level.killY) { b.setTranslation({ x: e.def.pos[0], y: e.def.pos[1] + 0.5, z: e.def.pos[2] }, true); b.setLinvel({ x: 0, y: 0, z: 0 }, true); this.emit('crateReturn', { p: e.p.clone() }); }
    }
    pl.step(this.frozenInput || this.finished ? { ...input, mx: 0, mz: 0, jump: false, interact: false } : input);
    if (pl.alive) this.checks(input);
  }

  /** Move time without a player, for the title screen. */
  scrub(dir: number) {
    for (const e of this.ents) { e.pp.copy(e.p); e.pq.copy(e.q); }
    if (dir > 0) this.forward(); else if (dir < 0) this.backward();
    this.dir = dir;
  }

  private syncSolid(e: Ent) {
    const solid = e.def.solid ? e.def.solid(e, this) : true;
    if (solid !== e.isSolid) {
      e.isSolid = solid;
      for (const c of this.proxies.get(e)?.cols ?? []) c.setEnabled(solid);
    }
  }

  private recordPlayer() {
    const i = this.tick * 3;
    if (this.playerTrack.length < i + 3) { const t = new Float32Array((this.maxTick + 2) * 3); t.set(this.playerTrack); this.playerTrack = t; }
    const p = this.player.p; this.playerTrack[i] = p.x; this.playerTrack[i + 1] = p.y; this.playerTrack[i + 2] = p.z;
  }

  crateBody(e: Ent) { return this.proxies.get(e)?.body; }

  // ---------------------------------------------------------------- gameplay checks

  private checks(input: Input) {
    const pl = this.player, L = this.level;
    if (pl.p.y < L.killY) return this.kill('void');
    for (const e of this.active) {
      const d = e.def;
      if (!d.hazards || (d.hazardOn && !d.hazardOn(e, this))) continue;
      tmpV.copy(pl.p).sub(e.p).applyQuaternion(tmpQ.copy(e.q).invert());
      for (const h of d.hazards) {
        if (Math.abs(tmpV.x - h.c[0]) < h.s[0] / 2 + 0.24 && Math.abs(tmpV.y - h.c[1]) < h.s[1] / 2 + 0.7 && Math.abs(tmpV.z - h.c[2]) < h.s[2] / 2 + 0.24)
          return this.kill(d.hazardKind ?? 'hazard');
      }
    }
    // Checkpoints
    const next = L.zones[this.zone + 1];
    if (next && pl.grounded) {
      const inside = next.box ? inBox(pl.p, next.box[0], next.box[1]) : pl.p.x > next.x;
      if (inside) { this.enterZone(this.zone + 1); this.emit('checkpoint', { zone: this.zone }); }
    }
    for (const t of this.triggers) {
      if (t.done || (t.zone >= 0 && t.zone !== this.zone)) continue;
      if (inBox(pl.p, t.min, t.max) && (!t.when || t.when(this))) { if (t.once) t.done = true; t.fire(this); if (!pl.alive || this.finished) return; }
    }
    // Interaction
    let best: Ent | null = null, bd = 1e9;
    for (const e of this.active) {
      if (!e.def.use || (e.def.usable && !e.def.usable(e, this))) continue;
      const dx = e.p.x - pl.p.x, dy = (e.p.y - pl.p.y) * 0.6, dz = e.p.z - pl.p.z;
      const dd = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (dd < (e.def.useRange ?? 2.1) && dd < bd) { bd = dd; best = e; }
    }
    this.nearest = best;
    if (input.interact && best) { best.def.use!(best, this); this.emit('use', { id: best.id, kind: best.def.kind }); }
  }

  kill(cause: string) {
    if (!this.player.alive) return;
    this.player.alive = false; this.player.deadFor = 0; this.deaths++;
    this.emit('death', { cause });
  }

  /** Restart the current puzzle from its checkpoint. */
  reset() {
    this.enterZone(this.zone, true);
    this.triggers.forEach(t => { if (t.zone === this.zone && (t as any).rearm) t.done = false; });
    this.emit('reset');
  }

  teleport(p: [number, number, number]) { this.player.spawn(p); this.emit('teleport'); }
  finish(data: Record<string, any> = {}) { if (!this.finished) { this.finished = true; this.emit('finish', data); } }

  dispose() { this.past?.free(); this.now.free(); this.past = null; }
}

const inBox = (p: Vector3, a: number[], b: number[]) => p.x > a[0] && p.x < b[0] && p.y > a[1] && p.y < b[1] && p.z > a[2] && p.z < b[2];
const boxDesc = (b: { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number }) =>
  RAPIER.ColliderDesc.cuboid((b.x1 - b.x0) / 2, (b.y1 - b.y0) / 2, (b.z1 - b.z0) / 2).setTranslation((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2);
const partDesc = (p: Part) => {
  const d = RAPIER.ColliderDesc.cuboid(p.s[0] / 2, p.s[1] / 2, p.s[2] / 2).setTranslation(...p.c);
  if (p.rz) d.setRotation({ x: 0, y: 0, z: Math.sin(p.rz / 2), w: Math.cos(p.rz / 2) });
  return d;
};
export type { EntDef };
