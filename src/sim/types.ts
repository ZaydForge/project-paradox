import type { Quaternion, Vector3 } from 'three';
import type { Sim } from './sim';

export type V3 = [number, number, number];
/** cyan objects obey the main timeline, magenta run it backwards, green follow depth,
 *  amber ignore time altogether, and "gaze" objects only move when unobserved. */
export type ClockKind = 'main' | 'inverse' | 'depth' | 'real' | 'gaze';

/** Axis-aligned box in the local space of its entity. */
export interface Part { c: V3; s: V3; mat?: string; ghost?: boolean; invisible?: boolean; rz?: number }

export interface Input {
  mx: number; mz: number; jump: boolean; jumpHeld: boolean; interact: boolean; sprint: boolean;
}
export const emptyInput = (): Input => ({ mx: 0, mz: 0, jump: false, jumpHeld: false, interact: false, sprint: false });

export interface EntDef {
  id: string;
  kind: string;
  pos: V3;
  parts?: Part[];
  clock?: ClockKind;
  /** Number of floats of recorded (reversible) state. */
  n?: number;
  /** Runs before other entities so that signals are fresh. */
  sensor?: boolean;
  init?(e: Ent, sim: Sim): void;
  /** One forward tick of recorded state. Must be a pure function of state and signals. */
  step?(e: Ent, sim: Sim): void;
  /** Rebuild pose from current state. Called after every change of time. */
  pose?(e: Ent, sim: Sim): void;
  /** Runs every fixed step whether or not time flows. */
  real?(e: Ent, sim: Sim): void;
  solid?(e: Ent, sim: Sim): boolean;
  signal?(e: Ent, sim: Sim): boolean;
  use?(e: Ent, sim: Sim): void;
  usable?(e: Ent, sim: Sim): boolean;
  prompt?: string;
  useRange?: number;
  hazards?: Part[];
  hazardOn?(e: Ent, sim: Sim): boolean;
  hazardKind?: string;
  surface?: { treadmill?: boolean; belt?: number };
  dyn?: { size: V3; density?: number; gravityScale?: number; releaseAt?: number; release?: (sim: Sim) => boolean; vel?: V3; spin?: V3; rot?: V3; pushable?: boolean; friction?: number; restitution?: number };
  amberCrate?: V3;
  view?: Record<string, any>;
}

export interface Ent {
  def: EntDef;
  id: string;
  zone: number;
  /** Recorded state. */
  s: Float32Array;
  hist: Float32Array;
  /** Unrecorded state (time-anchored). */
  r: number[];
  p: Vector3; q: Quaternion;
  pp: Vector3; pq: Quaternion;
  isSolid: boolean;
  track?: Float32Array; trackLen?: number;
}

export interface StaticBox { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number; mat: string; noCollide?: boolean; hidden?: boolean; tag?: string; surface?: { treadmill?: boolean; belt?: number } }
export interface Zone { name: string; spawn: V3; x: number; box?: [V3, V3]; preroll: number; max: number; hint?: string }
export interface TriggerDef { zone: number; min: V3; max: V3; once: boolean; when?: (sim: Sim) => boolean; fire: (sim: Sim) => void; done?: boolean }
export interface PropDef { name: string; p: V3; ry: number; s: number | V3; rx?: number; rz?: number }
export interface SignDef { p: V3; text: string; style: string; w: number; h: number; ry: number; post?: boolean }
export interface LightDef { p: V3; color: number; intensity: number; dist: number }

export interface LevelDef {
  id: string; world: number; index: number; title: string; subtitle: string;
  statics: StaticBox[]; ents: { def: EntDef; zone: number }[]; zones: Zone[]; triggers: TriggerDef[];
  props: PropDef[]; signs: SignDef[]; lights: LightDef[];
  killY: number; puzzles: string[]; secretTotal: number; music: string;
}
export interface SimEvent { type: string; [k: string]: any }
