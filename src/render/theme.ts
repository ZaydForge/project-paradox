import type { ClockKind } from '../sim/types';

export const CLOCK_COLOR: Record<ClockKind, number> = { main: 0x37e0ff, inverse: 0xff4fc3, depth: 0x5dff8a, real: 0xffb52e, gaze: 0xffb52e };

export interface MatDef { tex?: string; color: number; metal?: number; rough?: number; scale?: number; emissive?: number; ei?: number; opacity?: number }
export interface Theme {
  sky: [number, number, number]; sun: number; sunI: number; sunDir: [number, number, number]; hemi: [number, number, number]; env: number;
  fog: [number, number, number]; exposure: number; bloom: number; clouds: number; stars: number; aurora: number; cloudColor: number;
  mote: { color: number; size: number; count: number; drift: [number, number, number]; kind: number };
  support: 'column' | 'rock' | 'none'; step: string; mats: Record<string, MatDef>;
}
const shared: Record<string, MatDef> = {
  rail: { tex: 'metal', color: 0x6f7c88, metal: 0.8, rough: 0.45 },
  hazard: { tex: 'concrete', color: 0xe7b13c, rough: 0.8, scale: 2 },
  treadmill: { color: 0x2a313b, rough: 0.7 }, belt: { color: 0x2a313b, rough: 0.7 },
  mover: { tex: 'metal', color: 0xdfe8ec, metal: 0.35, rough: 0.45, scale: 2 },
  moverdark: { tex: 'metal', color: 0x46525f, metal: 0.6, rough: 0.5, scale: 2 },
  gate: { tex: 'metal', color: 0x8fa3ad, metal: 0.65, rough: 0.42, scale: 1.6 },
  foam: { tex: 'plaster', color: 0xf4c86a, rough: 0.95, scale: 1.5 },
  glass: { color: 0xbfe8f4, rough: 0.05, opacity: 0.16 },
  safeDoor: { color: 0x2f9e5a, rough: 0.4 },
  grate: { tex: 'metal', color: 0xa7a08f, metal: 0.55, rough: 0.5, scale: 1 },
};
export const THEMES: Record<number, Theme> = {
  1: {
    sky: [0x4aa3cf, 0xbfe3ea, 0xfff0d8], sun: 0xffe9c6, sunI: 3.7, sunDir: [0.45, 1, 0.62], hemi: [0xeaf4ff, 0xf3d3a8, 1.0], env: 0.55, fog: [0xdcefee, 34, 130], exposure: 1.02, bloom: 0.45, clouds: 1, stars: 0, aurora: 0, cloudColor: 0xffffff,
    mote: { color: 0xfff3cf, size: 0.05, count: 420, drift: [0.5, 0.18, 0], kind: 0 }, support: 'column', step: 'tile',
    mats: { ...shared, floor: { tex: 'terrazzo', color: 0xefd9bb, rough: 0.45, scale: 3 }, floor2: { tex: 'concrete', color: 0xb9ab97, scale: 3 }, trim: { tex: 'plaster', color: 0x2fa89f, scale: 2, rough: 0.6 }, wall: { tex: 'plaster', color: 0xf6ecdc, scale: 3 }, wall2: { tex: 'concrete', color: 0xcfd8d0, scale: 3 }, panel: { tex: 'plaster', color: 0xee7f5e, scale: 2 } },
  },
  2: {
    sky: [0x17143c, 0x9c4672, 0xff9c5e], sun: 0xffa56a, sunI: 2.9, sunDir: [-0.75, 0.55, 0.55], hemi: [0x8a78d8, 0x6a3350, 0.95], env: 0.55, fog: [0x7d4270, 38, 150], exposure: 1.18, bloom: 0.8, clouds: 0.8, stars: 0.35, aurora: 0, cloudColor: 0xff8f7a,
    mote: { color: 0xffc58a, size: 0.05, count: 380, drift: [0.9, 0.3, 0.1], kind: 0 }, support: 'none', step: 'stone',
    mats: { ...shared, floor: { tex: 'concrete', color: 0x8d7a92 }, roof: { tex: 'concrete', color: 0x9a7f95, scale: 3 }, brick: { tex: 'brick', color: 0xa85a55, scale: 2 }, street: { tex: 'concrete', color: 0x6d6484, scale: 3 }, pool: { tex: 'concrete', color: 0x5d7f98, scale: 2.4 }, tower: { tex: 'brick', color: 0x8a5468, scale: 2.4 }, hand: { tex: 'metal', color: 0xe0a94a, metal: 0.85, rough: 0.35, scale: 2 }, bridge: { tex: 'concrete', color: 0xb98f86, scale: 2 } },
  },
  3: {
    sky: [0x6b7560, 0xa9ab86, 0xd3cba2], sun: 0xfff6d2, sunI: 2.0, sunDir: [0.25, 1, 0.45], hemi: [0xf4f6dc, 0xa39a74, 1.05], env: 0.4, fog: [0xb2b28e, 20, 85], exposure: 1.08, bloom: 0.4, clouds: 0, stars: 0, aurora: 0, cloudColor: 0xffffff,
    mote: { color: 0xf7f2dd, size: 0.16, count: 160, drift: [0.3, -0.35, 0.05], kind: 1 }, support: 'column', step: 'carpet',
    mats: { ...shared, floor: { tex: 'carpet', color: 0x9a7f62 }, carpet: { tex: 'carpet', color: 0xa3815f, scale: 3 }, cubicle: { tex: 'cubicle', color: 0x8b9c80, scale: 2 }, press: { tex: 'metal', color: 0xb9774c, metal: 0.55, rough: 0.5, scale: 3 }, hazardfloor: { tex: 'concrete', color: 0xc9a24a, scale: 2 } },
  },
  4: {
    sky: [0x04030c, 0x1c1244, 0x45206e], sun: 0xc3b2ff, sunI: 2.3, sunDir: [0.5, 0.9, 0.7], hemi: [0x7f78dc, 0x47235c, 0.95], env: 0.75, fog: [0x170f36, 30, 140], exposure: 1.12, bloom: 1.0, clouds: 0, stars: 1, aurora: 1, cloudColor: 0xffffff,
    mote: { color: 0xa9b8ff, size: 0.06, count: 520, drift: [0.7, 0.5, 0.2], kind: 0 }, support: 'rock', step: 'stone',
    mats: { ...shared, floor: { tex: 'slate', color: 0x6a6394 }, slate: { tex: 'slate', color: 0x8f88bd, scale: 3 }, slate2: { tex: 'slate', color: 0x554d82, scale: 2.5 }, shard: { tex: 'slate', color: 0x9088c6, scale: 2, rough: 0.5 } },
  },
  5: {
    sky: [0x1c2450, 0xa8748c, 0xffcf8e], sun: 0xffdca6, sunI: 3.4, sunDir: [-0.55, 0.62, 0.6], hemi: [0xbfc8f2, 0xe0b585, 0.7], env: 0.65, fog: [0xf0c39a, 30, 150], exposure: 1.02, bloom: 0.65, clouds: 0.55, stars: 0.7, aurora: 0, cloudColor: 0xffc9a0,
    mote: { color: 0xffe3a8, size: 0.06, count: 460, drift: [0.4, 0.35, 0], kind: 0 }, support: 'column', step: 'tile',
    mats: { ...shared, floor: { tex: 'marble', color: 0xf5efe6 }, marble: { tex: 'marble', color: 0xfbf3e6, rough: 0.3, scale: 4 }, gold: { tex: 'metal', color: 0xdba63f, metal: 0.9, rough: 0.3 } },
  },
};
