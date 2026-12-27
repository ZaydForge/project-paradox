import { Builder } from './builder';
import { doorway, endWall, rng } from './kit';
import { clamp01 } from './builder';

export function w4l1() {
  const b = new Builder('w4l1', 4, 1, 'Desynchronised', 'Not everything agrees with you');
  b.zone('Opposites', [0, 0, 0], { max: 30, hint: 'Cyan rises with time. Magenta rises against it. They pass each other once. Change trains.' });
  b.floor([-5, 6.8], 0, [-4.4, 4.4], 'slate'); endWall(b, -4.6, 0, { mat: 'slate2', h: 2.2 });
  b.mover('cy', [9, 0, 2.3], [{ c: [0, -0.25, 0], s: [4, 0.5, 4] }, { c: [1.85, 1.1, 0], s: [0.3, 2.2, 4], mat: 'rail' }], t => ({ y: 8 * clamp01((t - 1.6) / 7) }));
  b.mover('mg', [9, 0, -2.3], [{ c: [0, -0.25, 0], s: [4, 0.5, 4] }, { c: [-1.85, 1.1, 0], s: [0.3, 2.2, 4], mat: 'rail' }], t => ({ y: 4 + 10 * clamp01(t / 8.6) }), { clock: 'inverse', phase: 8.6 });
  b.floor([4, 22], 14, [-13, -4.5], 'slate'); b.box([4, 4.6], [14, 16.2], [-13, -4.5], 'slate2');
  b.prop('w4_clock', -1, 3.4, -9, 0.3, 2.2).prop('w4_pillar', -3, 0, -3.4).prop('w4_shard', 4, 0, -3.6).prop('w4_gear', 12, 5, -10, 0.4, 2).prop('w4_shard', 14.6, 14, -11.6).prop('w4_hourglass', 7, 14, -11.4);
  b.sign('cyan agrees with you\nmagenta does not', 5, 2.0, -3.4, { w: 2.4, h: 0.9, style: 'void', post: true });
  b.say(['a_brk1', 'a_brk2'], [-2, 4]).say('a_brk3', [4, 14], { y: [14, 20] });
  // -- The W key
  b.zone('The Other Future', [16, 14, -8.6], { box: [[14.6, 13, -13], [24, 20, -4]], max: 30, hint: 'Green does not care about right and left. It thinks forward means forward.' });
  b.floor([22, 24], 14, [-13, -4.5], 'slate');
  b.mover('g1', [26.2, 14, -9], [{ c: [0, -0.25, 0], s: [4, 0.5, 5] }, { c: [0, 1.1, -2.35], s: [4, 2.2, 0.3], mat: 'rail' }], t => ({ y: 6 * clamp01((t - 0.8) / 3.4) }), { clock: 'depth' });
  b.floor([28.4, 33], 20, [-13, -4.5], 'slate');
  b.mover('g2', [35.2, 20, -9], [{ c: [0, -0.25, 0], s: [4, 0.5, 5] }, { c: [0, 1.1, -2.35], s: [4, 2.2, 0.3], mat: 'rail' }], t => ({ x: 11 * clamp01((t - 6) / 3.6) }), { clock: 'depth' });
  b.floor([48.4, 62], 20, [-13, -4.5], 'slate'); endWall(b, 61.6, 20, { mat: 'slate2', h: 3, z0: -13, z1: -4.5 });
  b.sign('green has a different\nidea of forward', 21, 16.0, -11.8, { w: 2.4, h: 0.9, style: 'void', post: true });
  b.secret('s_w4l1', [30.8, 20.9, -5.6], 'm_10');
  b.prop('w4_clock', 40, 24, -22, -0.2, 3.4).prop('w4_shard', 32, 20, -12).prop('w4_pillar', 51, 20, -12).prop('w4_gear', 56, 24, -16, 0.2, 2).prop('w4_hourglass', 58, 20, -11.6);
  b.say('a_green1', [16.5, 22]).say('a_green2', [49, 56]);
  b.exit(59.4, 20, -8.8, { label: 'THE ROOM WITH YOU IN IT' });
  return b.done();
}

export function w4l2() {
  const b = new Builder('w4l2', 4, 2, 'Group Project', 'You will be working with yourself');
  b.zone('Echo', [0, 0, 0], { max: 40, hint: 'Stand on the plate while time runs. Leave an echo of that. Then go back to when it was standing there.' });
  b.floor([-5, 19], 0, [-4, 4], 'slate'); endWall(b, -4.6, 0, { mat: 'slate2', h: 2.6 }); b.wall([-5, 19], [0, 1.2], [-4.6, -4], 'slate2').wall([-5, 19], [1.2, 12], [-4.6, -4], 'slate2', { hidden: true });
  b.treadmill([2.8, 5.2], 0, [-1.1, 1.1]); b.plate('eplate', [4, 0.07, 0], [2.6, 1.9]);
  b.echo('echo1', [4, 0, -2.7]);
  doorway(b, 16, 0, { mat: 'slate2' }); b.gate('egate', [16, 1.5, 0], [0.5, 3, 3], s => s.on('eplate'), { secs: 0.45 });
  b.sign('THIS DOOR REQUIRES TWO PEOPLE\nor one person twice', 11, 2.0, -3.3, { w: 3, h: 0.9, style: 'void', post: true });
  b.prop('w4_clock', 8, 4, -10, 0, 2.4).prop('w4_pillar', -2.6, 0, -3).prop('w4_shard', 13.4, 0, -3.2);
  b.say('a_echo1', [-2, 3]).say('a_echo2', [16.6, 20]);
  // -- The crate that remembers
  b.zone('The Crate That Stayed', [20.4, 0, 0], { x: 18.4, max: 50, hint: 'The far shutter closes for good after a few seconds. Amber things keep what you did to them.' });
  b.floor([19, 56], 0, [-4, 4], 'slate'); b.wall([19, 56], [0, 1.2], [-4.6, -4], 'slate2').wall([19, 56], [1.2, 12], [-4.6, -4], 'slate2', { hidden: true }).wall([19, 56], [0, 5], [4, 4.3], 'slate2', { hidden: true });
  b.crate('cc', [24.6, 0.66, 2.3]); b.amber('ac', [24.6, 0.66, -2.3]);
  b.plate('cplate', [33, 0.05, -2.3], [2.4, 2.4], { by: 'crate' }); b.plate('cplate2', [33, 0.05, 2.3], [2.4, 2.4], { by: 'crate' });
  doorway(b, 40, 0, { mat: 'slate2' });
  b.mover('shutter', [40, 4.4, 0], [{ c: [0, 0, 0], s: [0.45, 3, 3] }], t => ({ y: -2.9 * clamp01((t - 3.6) / 0.5) }), { view: { type: 'gate', size: [0.45, 3, 3] } });
  doorway(b, 44, 0, { mat: 'slate2' }); b.gate('cgate', [44, 1.5, 0], [0.5, 3, 3], s => s.on('cplate') || s.on('cplate2'), { secs: 0.5 });
  b.display('shuttime', [40, 5.0, 4.0], 2, 0.8, s => s.time < 3.6 ? `${(3.6 - s.time).toFixed(1)}s` : 'CLOSED', { ry: -0.5 });
  b.sign('cyan: forgets\namber: remembers', 22.4, 1.9, -3.4, { w: 2, h: 0.9, style: 'void', post: true });
  b.secret('s_w4l2', [48, 0.9, 3], 'm_11');
  b.prop('w4_hourglass', 46.6, 0, -3.3).prop('w4_shard', 37, 0, -3.3).prop('w4_gear', 34, 5, -9, 0, 1.8).prop('w4_pillar', 50, 0, -3.2); endWall(b, 55.6, 0, { mat: 'slate2', h: 2.6 });
  b.say('a_crate1', [21, 24]).say(['a_crate2', 'a_crate3'], [45, 52]);
  b.exit(53, 0, 0, { label: 'WHERE IT BROKE' });
  return b.done();
}

export function w4l3() {
  const b = new Builder('w4l3', 4, 3, 'Dropped Frames', 'This moment is held together by you');
  b.zone('The Explosion', [0, 0, 0], { max: 20, preroll: 1, hint: 'Somewhere in every explosion there is a staircase. Look for the frame where it happens.' });
  b.floor([-5, 9], 0, [-4, 4], 'slate'); endWall(b, -4.6, 0, { mat: 'slate2', h: 2.2 }); b.box([9, 9.6], [0, 1.2], [-4, 4], 'slate2'); b.box([9, 9.6], [1.2, 9], [-4, 4], 'slate2', { hidden: true });
  b.treadmill([3, 5.2], 0, [-3.4, -1]);
  const r = rng(12);
  const stone = (id: string, x: number, y: number, z: number, T: number) => {
    const vx = (r() < 0.5 ? -1 : 1) * (1.6 + r() * 1.6), vy = (r() < 0.5 ? -1 : 1) * (0.9 + r()), vz = (r() - 0.5) * 1.2;
    b.mover(id, [x, y, z], [2.6, 0.5, 1.9], t => ({ x: vx * (t - T), y: vy * (t - T), z: vz * (t - T) }), { view: { shard: true } });
  };
  for (let i = 0; i < 5; i++) stone(`sa${i}`, 4 + (i % 2) * 0.6, 0.7 + i * 0.75, -5.4 - i * 2.45, 4);
  b.floor([0, 9], 4.4, [-21.5, -17], 'slate', 1.2); b.treadmill([2.8, 5], 4.4, [-20.8, -18.6]);
  for (let i = 0; i < 6; i++) stone(`sb${i}`, 4 - (i % 2) * 0.7, 4.2 - i * 0.5, -22.8 - i * 2.45, 8);
  for (let i = 0; i < 26; i++) {
    const a = r() * 6.28, z = -8 - r() * 28, d = 6 + r() * 10, vx = Math.cos(a) * (1 + r() * 2), vy = Math.sin(a) * (1 + r() * 2);
    b.mover(`dbg${i}`, [4 + Math.cos(a) * d, 2 + Math.sin(a) * d, z], [{ c: [0, 0, 0], s: [0.8 + r() * 1.8, 0.6 + r() * 1.4, 0.8 + r() * 1.6] }], t => ({ x: vx * (t - 5), y: vy * (t - 5), rx: t * r2(i), rz: t * r2(i + 3) }), { view: { shard: true, decor: true } });
  }
  b.floor([-2, 12], 1.4, [-46, -37.4], 'slate', 1.2);
  b.prop('w4_clock', 14, 6, -26, -0.6, 4).prop('w4_shard', 7.6, 0, -3).prop('w4_pillar', -3, 0, -3).prop('w4_hourglass', 8, 4.4, -18).prop('w4_gear', -9, 3, -20, 0.6, 3);
  b.sign('PLEASE EXCUSE\nTHE EXPLOSION', 8, 2, 2.4, { w: 2.2, h: 0.9, style: 'void', post: true, ry: -0.3 });
  b.say('a_exp1', [-1.5, 4], { zone: 0 }).say('a_exp2', [0, 9], { z: [-22, -17], y: [4, 9] });
  b.secret('s_w4l3', [-0.6, 2.3, -44.6], 'm_12');
  // -- Three clocks
  b.zone('Three Clocks, One Hallway', [6, 1.4, -41.6], { box: [[2, 1, -46], [14, 6, -37.4]], max: 60, hint: 'Each beam obeys its colour. The back wall is a wall too, if green is what you need to move.' });
  b.floor([12, 46], 1.4, [-46, -37.4], 'slate', 1.2); b.wall([-2, 46], [1.4, 4.4], [-46.6, -46], 'slate2').wall([-2, 46], [4.4, 14], [-46.6, -46], 'slate2', { hidden: true }).wall([12, 46], [1.4, 9], [-37.4, -37.1], 'slate2', { hidden: true });
  const Y = 1.4, Z = -41.7, beam = (id: string, x: number, color: string, on: (s: any) => boolean) => {
    b.hazard(id, [x, Y + 1.7, Z], [0.24, 3.4, 8.6], on, { view: { color } });
  };
  beam('lg1', 16, 'depth', s => (s.depthTick / 60) % 5 < 3);
  beam('lc1', 21, 'main', s => s.time % 2.4 < 1.5);
  beam('lg2', 26, 'depth', s => (s.depthTick / 60 + 2) % 5 < 2.4);
  beam('lm1', 31, 'inverse', s => (600 - s.time) % 3 < 1.9);
  beam('lc2', 32.6, 'main', s => (s.time + 0.8) % 2.4 < 1.3);
  b.treadmill([17.4, 19.8], Y, [-40.4, -38.2]); b.treadmill([27.4, 29.8], Y, [-40.4, -38.2]);
  endWall(b, 45.6, 1.4, { mat: 'slate2', h: 3, z0: -46.6, z1: -37 });
  b.sign('46 WAS HERE\n45 WAS HERE\n44 WAS HERE', 38, 3.1, -45.95, { w: 2.6, h: 1.4, style: 'chalk' });
  b.prop('w4_pillar', 42, 1.4, -45).prop('w4_clock', 24, 9, -54, 0, 3.4);
  b.say(['a_three1'], [8, 13], { z: [-46, -37] }).say(['a_who1', 'a_who2', 'a_who3'], [35, 41], { z: [-46, -37] });
  b.exit(43, 1.4, -41.7, { label: 'THE TRUTH' });
  return b.done();
}
const r2 = (i: number) => ((i * 37) % 11 - 5) * 0.12;
