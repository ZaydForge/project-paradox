import RAPIER from '@dimforge/rapier3d-compat';
import { Quaternion, Vector3 } from 'three';
import { DT, type Sim } from './sim';
import type { Ent, Input } from './types';

export const TUNE = {
  walk: 5, sprint: 8, accel: 62, decel: 78, airAccel: 34, airDecel: 16,
  gravity: 26, fall: 1.3, cut: 2.0, jump: 10.1, terminal: 24, coyote: 0.12, buffer: 0.14, push: 2.8,
};
const HALF = 0.45, RAD = 0.34, STEP = 0.36;
const ROT = { x: 0, y: 0, z: 0, w: 1 };
const v = new Vector3(), q = new Quaternion();

/** Kinematic character. Lives in real time: it is never rewound. */
export class Player {
  p = new Vector3(); pp = new Vector3();
  vel = new Vector3();
  /** Momentum inherited from whatever the player last stood on. */
  carry = new Vector3();
  facing = new Vector3(1, 0, 0);
  grounded = false; airTime = 0; bufferTime = 9; jumping = false;
  ground: Ent | null = null; groundStatic = -1;
  leaning = 0; pushing = false; alive = true; deadFor = 0;
  /** Test hook: hold the player in place while driving time. */
  kinematicTest = false;
  onTreadmill = false; landedSpeed = 0;
  private cap = new RAPIER.Capsule(HALF, RAD);
  private hits: RAPIER.Collider[] = [];
  /** Side contacts gathered during the last move. */
  private side: RAPIER.Collider[] = [];
  private gBest = 0; private hitCeil = false; private depth = 0;

  constructor(private sim: Sim) {}

  spawn(p: [number, number, number]) {
    this.p.set(p[0], p[1] + HALF + RAD + 0.03, p[2]); this.pp.copy(this.p);
    this.vel.set(0, 0, 0); this.carry.set(0, 0, 0);
    this.alive = true; this.grounded = false; this.airTime = 0; this.jumping = false; this.ground = null; this.leaning = 0;
    this.bufferTime = 9;
  }

  step(inp: Input) {
    const { sim } = this;
    if (!this.alive) {
      this.deadFor += DT;
      if (this.deadFor > 0.7) sim.reset();
      return;
    }
    if (this.kinematicTest) return;
    const xs = this.p.x;
    // 1. Ride whatever we stand on.
    const g = this.ground;
    this.carryNow.set(0, 0, 0);
    if (this.grounded && g) {
      v.copy(this.p).sub(g.pp).applyQuaternion(q.copy(g.pq).invert()).applyQuaternion(g.q).add(g.p).sub(this.p);
      if (v.lengthSq() < 4) { this.p.add(v); this.carryNow.copy(v).divideScalar(DT); }
    }
    this.depenetrate();
    if (!this.alive) return;

    // 2. Horizontal control. World axes: D is always +x and always the future.
    let ix = inp.mx, iz = inp.mz;
    const len = Math.hypot(ix, iz);
    if (len > 1) { ix /= len; iz /= len; }
    const max = inp.sprint ? TUNE.sprint : TUNE.walk;
    const has = len > 0.1;
    const rate = (this.grounded ? (has ? TUNE.accel : TUNE.decel) : (has ? TUNE.airAccel : TUNE.airDecel)) * DT;
    const dx = ix * max - this.vel.x, dz = iz * max - this.vel.z, dl = Math.hypot(dx, dz);
    if (dl <= rate) { this.vel.x = ix * max; this.vel.z = iz * max; } else { this.vel.x += dx / dl * rate; this.vel.z += dz / dl * rate; }
    if (has) this.facing.set(ix, 0, iz).normalize();

    // 3. Jump, with coyote time, buffering and variable height.
    this.bufferTime = inp.jump ? 0 : this.bufferTime + DT;
    this.airTime = this.grounded ? 0 : this.airTime + DT;
    if (this.bufferTime < TUNE.buffer && this.airTime < TUNE.coyote && !this.jumping) {
      this.vel.y = TUNE.jump; this.jumping = true; this.bufferTime = 9;
      if (this.grounded) { this.carry.copy(this.carryNow); this.vel.y += Math.max(0, Math.min(6, this.carryNow.y)) * 0.6; this.carry.y = 0; }
      this.grounded = false; this.ground = null;
      sim.emit('jump');
    } else if (this.grounded) {
      this.vel.y = -1.5;
      this.lastCarry.copy(this.carryNow);
    }
    if (!this.grounded) {
      const k = this.vel.y < 0 ? TUNE.fall : inp.jumpHeld ? 1 : TUNE.cut;
      this.vel.y = Math.max(-TUNE.terminal, this.vel.y - TUNE.gravity * k * DT);
    }

    // 4. Surfaces
    const surf = this.grounded ? (g ? g.def.surface : this.groundStatic >= 0 ? sim.level.statics[this.groundStatic].surface : undefined) : undefined;
    this.onTreadmill = !!surf?.treadmill;
    let mx = this.vel.x + this.carry.x, mz = this.vel.z + this.carry.z;
    if (surf?.treadmill) mx = 0;
    if (surf?.belt) mx += surf.belt;

    // 5. Move
    const was = this.grounded, vy = this.vel.y, x0 = this.p.x;
    this.move(mx * DT, this.vel.y * DT, mz * DT, was && !this.jumping);
    if (this.hitCeil && this.vel.y > 0) this.vel.y = 0;
    this.grounded = this.gBest > 0 && this.vel.y <= 0.01;
    this.pushing = false;
    if (this.grounded) {
      if (!was) { this.landedSpeed = -vy; sim.emit('land', { speed: -vy }); }
      this.jumping = false; this.carry.set(0, 0, 0);
    } else {
      this.ground = null; this.groundStatic = -1;
      if (was && !this.jumping) { this.carry.copy(this.lastCarry); this.carry.y = 0; if (this.vel.y < 0) this.vel.y = 0; }
    }

    // 6. Leaning and pushing
    const gone = this.p.x - (was ? x0 : xs);
    const blocked = Math.abs(ix) > 0.3 && Math.abs(gone) < Math.abs(mx * DT) * 0.5 && !surf?.treadmill;
    for (const c of this.side) {
      const e = sim.colliderEnt.get(c.handle);
      if (!e) continue;
      if (e.def.dyn?.pushable && ix > 0.3 && e.p.x > this.p.x && Math.abs(e.p.z - this.p.z) < e.def.dyn.size[2] / 2 + 0.2) { sim.pushIntent = { ent: e, vx: TUNE.push }; this.pushing = true; }
      if (e.def.amberCrate && has) {
        const b = sim.crateBody(e)!, lv = b.linvel();
        const ax = Math.abs(e.p.x - this.p.x) / e.def.amberCrate[0] > Math.abs(e.p.z - this.p.z) / e.def.amberCrate[2];
        if (ax && Math.sign(ix) === Math.sign(e.p.x - this.p.x) && Math.abs(ix) > 0.3) { b.setLinvel({ x: Math.sign(ix) * TUNE.push, y: lv.y, z: 0 }, true); this.pushing = true; }
        else if (!ax && Math.sign(iz) === Math.sign(e.p.z - this.p.z) && Math.abs(iz) > 0.3) { b.setLinvel({ x: 0, y: lv.y, z: Math.sign(iz) * TUNE.push }, true); this.pushing = true; }
      }
    }
    this.leaning = blocked && !this.pushing && this.grounded ? Math.sign(ix) : 0;
    if (blocked) { this.vel.x = Math.sign(ix) * Math.min(Math.abs(this.vel.x), 2.5); if (!this.grounded) this.carry.x = 0; }
  }
  private carryNow = new Vector3();
  private lastCarry = new Vector3();

  /**
   * Push the capsule out of everything it overlaps. Floor-like contacts lift straight up, so standing
   * on an edge never slides; everything else pushes along its own normal.
   */
  private resolve(iters = 5) {
    const w = this.sim.now;
    for (let it = 0; it < iters; it++) {
      this.hits.length = 0; this.depth = 0;
      w.intersectionsWithShape(this.p, ROT, this.cap, c => { this.hits.push(c); return true; });
      for (const c of this.hits) {
        const ct = c.contactShape(this.cap, this.p, ROT, 0);
        if (!ct || ct.distance >= -1e-5) continue;
        const d = -ct.distance, n = ct.normal1;
        this.depth = Math.max(this.depth, d);
        if (n.y > 0.6) {
          this.p.y += d / n.y;
          const e = this.sim.colliderEnt.get(c.handle) ?? null;
          const score = n.y + (e ? 0.2 : 0);
          if (score > this.gBest) { this.gBest = score; this.ground = e; this.groundStatic = e ? -1 : this.sim.colliderStatic.get(c.handle) ?? -1; }
        } else {
          this.p.x += n.x * d; this.p.y += n.y * d; this.p.z += n.z * d;
          if (n.y < -0.6) this.hitCeil = true; else if (!this.side.includes(c)) this.side.push(c);
        }
      }
      if (this.depth < 0.002) return;
    }
  }

  private dropBy(dist: number): number | null {
    const h = this.sim.now.castShape(this.p, ROT, { x: 0, y: -1, z: 0 }, this.cap, 0, dist, true);
    return h && h.normal1.y > 0.6 ? h.time_of_impact : null;
  }

  private move(dx: number, dy: number, dz: number, stick: boolean) {
    this.side.length = 0; this.gBest = 0; this.hitCeil = false;
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) / 0.12));
    const hx = dx / n, hy = dy / n, hz = dz / n, hl = Math.hypot(hx, hz);
    for (let i = 0; i < n; i++) {
      const ox = this.p.x, oy = this.p.y, oz = this.p.z;
      this.p.x += hx; this.p.z += hz;
      this.resolve();
      if (stick && hl > 1e-4) {
        const made = ((this.p.x - ox) * hx + (this.p.z - oz) * hz) / hl;
        if (made < hl * 0.5) {
          // Try to walk up a small step.
          const bx = this.p.x, by = this.p.y, bz = this.p.z;
          this.p.set(ox + hx / hl * 0.14, oy + STEP, oz + hz / hl * 0.14);
          let free = true;
          this.sim.now.intersectionsWithShape(this.p, ROT, this.cap, () => { free = false; return false; });
          const drop = free ? this.dropBy(STEP) : null;
          if (drop !== null && drop < STEP - 0.04) this.p.y -= drop; else this.p.set(bx, by, bz);
        }
      }
      this.p.y += hy;
      this.resolve();
    }
    if (stick && this.gBest === 0) {
      const d = this.dropBy(0.26);
      if (d !== null) { this.p.y -= d + 0.002; this.resolve(); }
    }
  }

  /** Moving geometry may enter the player between steps. Push out, or report a crush. */
  private depenetrate() {
    const g = this.ground, gs = this.groundStatic;
    this.side.length = 0; this.gBest = 9;
    this.resolve(8);
    this.ground = g; this.groundStatic = gs;
    if (this.depth > 0.12) this.sim.kill('crush');
  }
}
