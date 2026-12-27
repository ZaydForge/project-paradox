import { Sim } from '../src/sim/sim';
import { emptyInput, type Input } from '../src/sim/types';

/** Drives the simulation through the same inputs a player has. */
export class Bot {
  frames = 0; events: any[] = []; log: Input[] = [];
  constructor(public s: Sim) {}
  get p() { return this.s.player.p; }
  step(i: Partial<Input> = {}) {
    if (this.s.finished) return;
    const inp = { ...emptyInput(), ...i };
    this.log.push(inp);
    this.s.step(inp); this.frames++;
    for (const e of this.s.events.splice(0)) this.events.push(e);
  }
  fail(m: string): never { const p = this.p; throw new Error(`${m} @ (${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)}) T=${this.s.time.toFixed(2)} zone=${this.s.zone} deaths=${this.s.deaths}`); }
  until(i: Partial<Input> | (() => Partial<Input>), cond: () => boolean, max = 1500, what = 'until') {
    const d = this.s.deaths;
    for (let n = 0; n < max; n++) { if (cond() || this.s.finished) return this; this.step(typeof i === 'function' ? i() : i); if (this.s.deaths > d) this.fail(`died during ${what}`); }
    return this.fail(`timeout in ${what}`);
  }
  settle(n = 8) { for (let i = 0; i < n; i++) this.step(); return this; }
  goX(x: number, o: Partial<Input> = {}) { const d = Math.sign(x - this.p.x); return this.until({ mx: d, ...o }, () => (this.p.x - x) * d >= -0.03, 2500, `goX ${x}`); }
  goZ(z: number, o: Partial<Input> = {}) { const d = Math.sign(z - this.p.z); return this.until({ mz: d, ...o }, () => (this.p.z - z) * d >= -0.03, 1500, `goZ ${z}`); }
  /** Jump at x0 and keep holding the direction until landing. */
  hopX(x0: number, dir: number, o: Partial<Input> = {}) {
    this.until({ mx: dir, ...o }, () => (this.p.x - x0) * dir >= 0, 1500, `run-up ${x0}`);
    this.step({ mx: dir, jump: true, jumpHeld: true, ...o });
    this.until({ mx: dir, jumpHeld: true, ...o }, () => !this.s.player.grounded, 5, 'liftoff');
    return this.until({ mx: dir, jumpHeld: true, ...o }, () => this.s.player.grounded, 200, `hopX ${x0}`);
  }
  hopZ(dir: number, z1?: number) {
    this.step({ mz: dir, jump: true, jumpHeld: true });
    this.until({ mz: dir, jumpHeld: true }, () => !this.s.player.grounded, 5, 'liftoff');
    return this.until(() => ({ mz: z1 !== undefined && (this.p.z - z1) * dir >= 0 ? 0 : dir, jumpHeld: true }), () => this.s.player.grounded, 200, 'hopZ');
  }
  /** Hold a direction until the timeline reaches T. */
  time(T: number) { const d = Math.sign(T - this.s.time); return this.until({ mx: d }, () => (this.s.time - T) * d >= 0, 6000, `time ${T}`); }
  use(id?: string) { this.step(); if (id && this.s.nearest?.id !== id) this.fail(`expected ${id} in reach, got ${this.s.nearest?.id}`); this.step({ interact: true }); return this; }
  zone(n: number) { if (this.s.zone !== n) this.fail(`expected zone ${n}`); return this; }
}
