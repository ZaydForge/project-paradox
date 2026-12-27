import type { Sim } from '../sim/sim';
import { HZ } from '../sim/sim';
import type { ClockKind, Ent, EntDef, LevelDef, Part, PropDef, V3 } from '../sim/types';

export type Cond = (s: Sim) => boolean;
type R = [number, number];
export const smooth = (x: number) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/** Footprints of solid furniture: width, height, depth. */
const SOLID: Record<string, V3> = {
  w1_planter: [1, 1, 1], w1_bench: [2.2, 0.9, 0.7], w1_desk: [2.6, 1.1, 0.9], w1_cooler: [0.5, 1.6, 0.5], w1_lamp: [0.4, 2.4, 0.4], w2_tank: [1.9, 3.1, 1.9], w2_ac: [1.3, 0.95, 0.7], w2_lamp: [0.35, 3, 0.35], w2_antenna: [0.35, 3.4, 0.35], w2_vent: [0.6, 1.4, 0.6],
  w3_desk: [2.2, 1.2, 0.9], w3_cabinet: [0.84, 1.9, 0.75], w3_plant: [0.7, 1.2, 0.7], w3_papers: [0.95, 1, 0.4], w4_pillar: [0.9, 3.8, 0.9], w4_shard: [1.3, 1.5, 0.8], w4_hourglass: [0.85, 1.5, 0.85], w5_pillar: [0.9, 4, 0.9], w5_console: [1.5, 1.9, 0.6],
};
/** Player standing on (or crate/echo resting on) a rectangle. */
function over(p: { x: number; y: number; z: number }, e: Ent, hx: number, hz: number, yMin: number, yMax: number) {
  return Math.abs(p.x - e.p.x) < hx && Math.abs(p.z - e.p.z) < hz && p.y - e.p.y > yMin && p.y - e.p.y < yMax;
}

export class Builder {
  L: LevelDef;
  private z = 0;
  private auto = 0;
  constructor(id: string, world: number, index: number, title: string, subtitle: string, opts: Partial<LevelDef> = {}) {
    this.L = { id, world, index, title, subtitle, statics: [], ents: [], zones: [], triggers: [], props: [], signs: [], lights: [], killY: -14, puzzles: [], secretTotal: 0, music: `w${world}`, ...opts };
  }
  private uid(k: string) { return `${k}_${this.auto++}`; }

  // ------------------------------------------------------------- structure
  zone(name: string, spawn: V3, o: { x?: number; box?: [V3, V3]; preroll?: number; max?: number; hint?: string } = {}) {
    this.L.zones.push({ name, spawn, x: o.x ?? spawn[0] - 1.2, box: o.box, preroll: o.preroll ?? 0, max: o.max ?? 90, hint: o.hint });
    this.z = this.L.zones.length - 1;
    this.L.puzzles.push(name);
    return this;
  }
  box(x: R, y: R, z: R, mat = 'floor', o: Record<string, any> = {}) {
    this.L.statics.push({ x0: x[0], x1: x[1], y0: y[0], y1: y[1], z0: z[0], z1: z[1], mat, ...o }); return this;
  }
  /** Walkable slab whose top is at y. */
  floor(x: R, y = 0, z: R = [-4, 4], mat = 'floor', thick = 1, o: Record<string, any> = {}) { return this.box(x, [y - thick, y], z, mat, o); }
  wall(x: R, y: R, z: R = [-4.6, -4], mat = 'wall', o: Record<string, any> = {}) { return this.box(x, y, z, mat, o); }
  prop(name: string, x: number, y: number, z: number, ry = 0, s: number | V3 = 1, o: Partial<PropDef> = {}) { this.L.props.push({ name, p: [x, y, z], ry, s, ...o }); const q = SOLID[name], k = typeof s === 'number' ? s : 1;
    if (q && k <= 1.31) this.box([x - q[0] * k / 2, x + q[0] * k / 2], [y, y + q[1] * k], [z - q[2] * k / 2, z + q[2] * k / 2], 'prop', { hidden: true, tag: 'prop' });
    return this;
  }
  sign(text: string, x: number, y: number, z: number, o: { style?: string; w?: number; h?: number; ry?: number; post?: boolean } = {}) {
    this.L.signs.push({ p: [x, y, z], text, style: o.style ?? 'info', w: o.w ?? 2.4, h: o.h ?? 1.2, ry: o.ry ?? 0, post: o.post }); return this;
  }
  light(x: number, y: number, z: number, color: number, intensity = 20, dist = 14) { this.L.lights.push({ p: [x, y, z], color, intensity, dist }); return this; }

  ent(def: EntDef) { this.L.ents.push({ def, zone: this.z }); return def; }

  // ------------------------------------------------------------- time objects
  /** A platform whose pose is a pure function of its clock, or, with `power`, an accumulated one. */
  mover(id: string, pos: V3, parts: Part[] | V3, path: (t: number, s: Sim) => { x?: number; y?: number; z?: number; ry?: number; rz?: number; rx?: number },
    o: { clock?: ClockKind; phase?: number; power?: Cond; watch?: number; view?: any; hazards?: Part[]; hazardKind?: string; hazardOn?: (e: Ent, s: Sim) => boolean; surface?: any; solid?: any } = {}) {
    const ps: Part[] = typeof parts[0] === 'number' ? [{ c: [0, -(parts as V3)[1] / 2, 0], s: parts as V3 }] : parts as Part[];
    const clock = o.clock ?? 'main';
    const phase = o.phase ?? 0;
    const apply = (e: Ent, s: Sim) => {
      const t = o.power ? e.s[0] : clock === 'inverse' ? phase - s.clockOf(e) : phase + s.clockOf(e);
      const q = path(t, s);
      e.p.set(pos[0] + (q.x ?? 0), pos[1] + (q.y ?? 0), pos[2] + (q.z ?? 0));
      const hx = (q.rx ?? 0) / 2, hy = (q.ry ?? 0) / 2, hz = (q.rz ?? 0) / 2;
      const c1 = Math.cos(hx), s1 = Math.sin(hx), c2 = Math.cos(hy), s2 = Math.sin(hy), c3 = Math.cos(hz), s3 = Math.sin(hz);
      e.q.set(s1 * c2 * c3 + c1 * s2 * s3, c1 * s2 * c3 - s1 * c2 * s3, c1 * c2 * s3 + s1 * s2 * c3, c1 * c2 * c3 - s1 * s2 * s3);
    };
    return this.ent({
      id, kind: 'mover', pos, parts: ps, clock, n: o.power ? 1 : 0,
      init: e => { if (o.power) e.s[0] = phase; e.r[0] = 0; e.r[1] = 1; },
      step: o.power ? (e, s) => { if (o.power!(s)) e.s[0] += 1 / HZ; } : undefined,
      pose: apply,
      real: clock === 'real' ? e => { e.r[0]++; } : clock === 'gaze' ? (e, s) => {
        // Unionised platform: works only while nobody is watching.
        const pl = s.player, dx = e.p.x - pl.p.x, dz = e.p.z - pl.p.z, l = Math.hypot(dx, dz) || 1;
        const seen = (dx * pl.facing.x + dz * pl.facing.z) / l > (o.watch ?? 0.25) && l > 1.2;
        const onIt = pl.ground === e;
        const watched = onIt ? pl.facing.x > 0.3 : seen;
        e.r[1] = watched ? 1 : 0;
        if (!watched) e.r[0]++;
      } : undefined,
      hazards: o.hazards, hazardKind: o.hazardKind, hazardOn: o.hazardOn, surface: o.surface, solid: o.solid,
      view: { type: 'mover', style: clock, ...o.view },
    });
  }

  /** Door that slides by `travel` while its condition holds and time runs forward. */
  gate(id: string, pos: V3, size: V3, open: Cond, o: { travel?: V3; secs?: number; closes?: boolean; view?: any; start?: number } = {}) {
    const tr = o.travel ?? [0, size[1] - 0.15, 0], rate = 1 / ((o.secs ?? 1.2) * HZ);
    return this.ent({
      id, kind: 'gate', pos, parts: [{ c: [0, 0, 0], s: size }], n: 1,
      init: e => { e.s[0] = o.start ?? 0; },
      step: (e, s) => { e.s[0] = open(s) ? Math.min(1, e.s[0] + rate) : o.closes === false ? e.s[0] : Math.max(0, e.s[0] - rate); },
      pose: e => { const k = smooth(e.s[0]); e.p.set(pos[0] + tr[0] * k, pos[1] + tr[1] * k, pos[2] + tr[2] * k); },
      signal: e => e.s[0] > 0.98,
      view: { type: 'gate', size, ...o.view },
    });
  }

  /** Levers write an event into the timeline. Rewind past it and it never happened. Amber levers persist. */
  lever(id: string, pos: V3, o: { amber?: boolean; label?: string; once?: boolean; color?: number; onUse?: (s: Sim) => void; ry?: number; usable?: Cond } = {}) {
    return this.ent({
      id, kind: 'lever', pos, parts: [{ c: [0, 0.43, 0], s: [0.6, 0.86, 0.5], invisible: true }], n: 1, sensor: true, prompt: o.label ?? 'Pull',
      signal: e => (o.amber ? e.r[0] : e.s[0]) > 0,
      init: e => { e.r[0] = 0; e.s[0] = 0; },
      usable: (e, s) => !(o.once && (o.amber ? e.r[0] : e.s[0]) > 0) && (!o.usable || o.usable(s)),
      use: (e, s) => {
        if (o.amber) e.r[0] = e.r[0] ? 0 : 1; else { e.s[0] = e.s[0] > 0 ? 0 : s.tick + 1; s.mark(e); }
        o.onUse?.(s);
      },
      view: { type: 'lever', amber: o.amber, color: o.color, ry: o.ry ?? 0 },
    });
  }
  /** A one-shot button. State counts ticks since it was pressed. */
  button(id: string, pos: V3, o: { label?: string; onUse?: (s: Sim) => void; view?: any; ry?: number } = {}) {
    return this.ent({
      id, kind: 'button', pos, parts: [{ c: [0, 0.5, 0], s: [0.8, 1, 0.8], invisible: true }], n: 1, sensor: true, prompt: o.label ?? 'Press',
      signal: e => e.s[0] > 0,
      step: e => { if (e.s[0] > 0) e.s[0]++; },
      usable: e => !(e.s[0] > 0),
      use: (e, s) => { e.s[0] = 1; s.mark(e); o.onUse?.(s); },
      view: { type: 'button', ry: o.ry ?? 0, ...o.view },
    });
  }
  /** Pressure plate: player, crates and echoes all count. */
  plate(id: string, pos: V3, size: [number, number] = [1.8, 1.8], o: { by?: 'any' | 'crate'; amber?: boolean } = {}) {
    const hx = size[0] / 2 + 0.15, hz = size[1] / 2 + 0.15;
    const test = (e: Ent, s: Sim) => {
      if (o.by !== 'crate' && s.player.alive && over(s.player.p, e, hx, hz, 0, 1.3)) return true;
      for (const c of s.active) {
        if (c === e) continue;
        if ((c.def.dyn && c.def.dyn.pushable) || c.def.amberCrate) { if (over(c.p, e, hx + 0.1, hz + 0.1, 0, 1.4)) return true; }
        else if (c.def.kind === 'echo' && c.track && o.by !== 'crate' && over(c.p, e, hx, hz, 0, 1.4)) return true;
      }
      return false;
    };
    return this.ent({
      id, kind: 'plate', pos, n: 1, sensor: true,
      step: (e, s) => { e.s[0] = test(e, s) ? 1 : 0; },
      real: (e, s) => { e.r[0] = test(e, s) ? 1 : 0; },
      signal: e => e.s[0] > 0,
      view: { type: 'plate', size },
    });
  }
  /** Reversible rigid body, simulated by the timeline world. */
  dyn(id: string, pos: V3, size: V3, o: Partial<NonNullable<EntDef['dyn']>> & { view?: any; hazardous?: boolean } = {}) {
    const { view, hazardous, ...k } = o;
    void hazardous;
    return this.ent({ id, kind: 'dyn', pos, dyn: { size, ...k }, view: { type: 'dyn', size, ...view } });
  }
  crate(id: string, pos: V3, s = 1.3) { return this.dyn(id, pos, [s, s, s], { pushable: true, friction: 0.6, view: { type: 'crate', size: [s, s, s] } }); }
  amber(id: string, pos: V3, s = 1.3) { return this.ent({ id, kind: 'amber', pos, amberCrate: [s, s, s], view: { type: 'amber', size: [s, s, s] } }); }

  /** Floor that gives way `delay` seconds of timeline after first contact, or after `trigger`. */
  trap(id: string, pos: V3, size: V3, o: { delay?: number; trigger?: Cond; view?: any; mat?: string } = {}) {
    const delay = Math.round((o.delay ?? 0.35) * HZ);
    return this.ent({
      id, kind: 'trap', pos, parts: [{ c: [0, -size[1] / 2, 0], s: size, mat: o.mat }], n: 1,
      step: (e, s) => {
        if (e.s[0] > 0) e.s[0]++;
        else if (o.trigger ? o.trigger(s) : s.player.ground === e) e.s[0] = 1;
      },
      pose: e => {
        const t = Math.max(0, e.s[0] - delay) / HZ, sh = e.s[0] > 0 && t <= 0 ? Math.sin(e.s[0] * 1.9) * 0.035 : 0;
        e.p.set(pos[0] + sh, pos[1] - 11 * t * t, pos[2]);
        e.q.set(0, 0, Math.sin(t * 0.25), Math.cos(t * 0.25));
      },
      solid: e => e.s[0] < delay + 14,
      signal: e => e.s[0] > 0,
      view: { type: 'trap', size, ...o.view },
    });
  }
  /** Walk forever, arrive never. Lets the player spend time without spending distance. */
  treadmill(x: R, y: number, z: R) { this.box(x, [y - 0.3, y + 0.06], z, 'treadmill', { surface: { treadmill: true }, tag: 'treadmill' }); return this; }
  belt(x: R, y: number, z: R, v: number) { this.box(x, [y - 0.3, y + 0.05], z, 'belt', { surface: { belt: v }, tag: 'belt' }); return this; }

  hazard(id: string, pos: V3, size: V3, on: (s: Sim, e: Ent) => boolean, o: { kind?: string; view?: any; move?: (t: number) => V3 } = {}) {
    return this.ent({
      id, kind: 'hazard', pos, parts: [{ c: [0, 0, 0], s: size, ghost: true }], hazards: [{ c: [0, 0, 0], s: size }], hazardKind: o.kind ?? 'laser',
      hazardOn: (e, s) => on(s, e), pose: o.move ? (e, s) => { const m = o.move!(s.time); e.p.set(pos[0] + m[0], pos[1] + m[1], pos[2] + m[2]); } : undefined,
      view: { type: 'laser', size, on, ...o.view },
    });
  }
  water(id: string, x: R, z: R, base: number, level: (t: number) => number) {
    const pos: V3 = [(x[0] + x[1]) / 2, base, (z[0] + z[1]) / 2];
    return this.ent({
      id, kind: 'water', pos, pose: (e, s) => { e.p.y = base + level(s.time); },
      real: (e, s) => { const p = s.player.p; if (s.player.alive && p.x > x[0] && p.x < x[1] && p.z > z[0] && p.z < z[1] && p.y < e.p.y - 0.15) s.kill('water'); },
      view: { type: 'water', w: x[1] - x[0], d: z[1] - z[0] },
    });
  }
  echo(id: string, pos: V3) {
    return this.ent({
      id, kind: 'echo', pos, sensor: true, prompt: 'Leave an echo',
      use: (e, s) => { e.track = s.playerTrack.slice(0, (s.tick + 1) * 3); e.trackLen = s.tick; e.def.pose!(e, s); s.emit('echo'); },
      init: e => { e.track = undefined; e.trackLen = 0; },
      pose: (e, s) => { if (e.track) { const k = Math.min(s.tick, e.trackLen!) * 3; e.p.set(e.track[k], e.track[k + 1], e.track[k + 2]); } else e.p.set(...pos); },
      usable: (e, s) => { const p = s.player.p; return Math.hypot(p.x - pos[0], p.z - pos[2]) < 2 && s.tick > 30 && (!e.track || true); },
      useRange: 1e6,
      view: { type: 'echo', pad: pos },
    });
  }
  /** Text display driven by simulation state. */
  display(id: string, pos: V3, w: number, h: number, text: (s: Sim) => string, o: { style?: string; ry?: number } = {}) {
    return this.ent({ id, kind: 'display', pos, view: { type: 'display', w, h, text, style: o.style ?? 'led', ry: o.ry ?? 0 } });
  }

  // ------------------------------------------------------------- people and story
  npc(id: string, model: string, pos: V3, lines: string[], o: { ry?: number; path?: (t: number) => { x?: number; y?: number; z?: number; ry?: number; anim?: string }; anim?: string; name?: string; prompt?: string; loop?: boolean; onTalk?: (s: Sim, n: number) => void } = {}) {
    return this.ent({
      id, kind: 'npc', pos, prompt: o.prompt ?? 'Talk', useRange: 2.6,
      init: e => { e.r[0] = 0; },
      pose: o.path ? (e, s) => { const q = o.path!(s.time); e.p.set(pos[0] + (q.x ?? 0), pos[1] + (q.y ?? 0), pos[2] + (q.z ?? 0)); const a = (q.ry ?? 0) / 2; e.q.set(0, Math.sin(a), 0, Math.cos(a)); } : undefined,
      use: lines.length ? (e, s) => { const i = e.r[0]++; const k = o.loop === false ? Math.min(i, lines.length - 1) : i % lines.length; s.emit('say', { line: lines[k], from: id }); o.onTalk?.(s, i); } : undefined,
      view: { type: 'npc', model, ry: o.ry ?? 0, anim: o.anim ?? 'Idle', animAt: o.path ? (t: number) => o.path!(t).anim ?? 'Idle' : undefined },
    });
  }
  /** Fire dialogue when the player enters a region. */
  say(lines: string | string[], x: R, o: { y?: R; z?: R; when?: Cond; zone?: number } = {}) {
    const ls = Array.isArray(lines) ? lines : [lines];
    this.trigger(x, s => ls.forEach(l => s.emit('say', { line: l })), { ...o, once: true }); return this;
  }
  trigger(x: R, fire: (s: Sim) => void, o: { y?: R; z?: R; when?: Cond; once?: boolean; zone?: number } = {}) {
    this.L.triggers.push({ zone: o.zone ?? this.z, min: [x[0], o.y?.[0] ?? -50, o.z?.[0] ?? -30], max: [x[1], o.y?.[1] ?? 60, o.z?.[1] ?? 30], once: o.once ?? true, when: o.when, fire }); return this;
  }
  secret(id: string, pos: V3, note: string) {
    this.L.secretTotal++;
    this.ent({
      id, kind: 'secret', pos, real: (e, s) => { if (!s.secrets.has(id) && s.player.alive && e.p.distanceToSquared(s.player.p) < 1.6) { s.secrets.add(id); s.emit('secret', { id, note }); } },
      view: { type: 'secret' },
    }); return this;
  }
  /** Visible door that sends the player somewhere. */
  door(id: string, pos: V3, to: V3 | null, o: { label?: string; line?: string; ry?: number; onEnter?: (s: Sim) => void; style?: string; when?: Cond } = {}) {
    this.ent({
      id, kind: 'door', pos, real: (_e, s) => {
        const p = s.player.p;
        if (!s.player.alive || s.finished || (o.when && !o.when(s))) return;
        const a = Math.abs(o.ry ?? 0) > 0.7 ? [0.45, 0.95] : [0.95, 0.45];
        if (Math.abs(p.x - pos[0]) < a[0] && Math.abs(p.z - pos[2]) < a[1] && p.y - pos[1] > 0 && p.y - pos[1] < 2.2) {
          s.emit('door', { id });
          if (o.line) s.emit('say', { line: o.line });
          o.onEnter?.(s);
          if (to) s.teleport(to);
        }
      },
      view: { type: 'door', label: o.label, ry: o.ry ?? 0, style: o.style ?? 'plain' },
    }); return this;
  }
  /** Level exit. */
  exit(x: number, y: number, z = 0, o: { when?: Cond; ry?: number; label?: string } = {}) {
    this.ent({
      id: this.uid('exit'), kind: 'exit', pos: [x, y, z], real: (e, s) => {
        const p = s.player.p, open = !o.when || o.when(s); e.r[0] = open ? 1 : 0;
        if (open && s.player.alive && !s.finished && Math.abs(p.x - x) < 0.8 && Math.abs(p.z - z) < 1.4 && Math.abs(p.y - y - 0.8) < 1.6) s.finish();
      },
      view: { type: 'exit', ry: o.ry ?? Math.PI / 2, label: o.label },
    }); return this;
  }
  done() { return this.L; }
}

/** Repeating there-and-back motion with rests at both ends. */
export function shuttle(t: number, go: number, rest: number) {
  const P = 2 * (go + rest); t = ((t % P) + P) % P;
  if (t < rest) return 0;
  if (t < rest + go) return smooth((t - rest) / go);
  if (t < 2 * rest + go) return 1;
  return 1 - smooth((t - 2 * rest - go) / go);
}
