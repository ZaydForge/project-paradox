import { Builder, clamp01, shuttle, smooth } from './builder';
import { doorway, endWall, rng } from './kit';

const roof = (w: number, d: number, h = 18) => [{ c: [0, -h / 2, 0] as [number, number, number], s: [w, h, d] as [number, number, number], mat: 'tower' }];

export function w2l1() {
  const b = new Builder('w2l1', 2, 1, 'Rush Hour', 'Mind the buildings');
  b.zone('Moving Buildings', [0, 0, 0], { hint: 'Each building keeps its own schedule. The chimneys let you wait on either side of time.' });
  b.box([-4, 6], [-20, 0], [-4, 4], 'roof'); b.box([-4, -3.4], [0, 1.4], [-4, 4], 'brick');
  const chim = { c: [1.9, 0.85, -1.4] as [number, number, number], s: [1.1, 1.7, 1.6] as [number, number, number], mat: 'brick' };
  b.mover('b1', [11, 0, 0], [...roof(6, 7), chim], t => ({ z: 9.5 * (1 - shuttle(t, 2.4, 2.4)) }), { view: { building: 1 } });
  b.mover('b2', [20, 0, 0], [...roof(6, 7), chim], t => ({ y: -7 * (1 - shuttle(t + 8.4, 2.4, 2.4)) }), { view: { building: 2 } });
  b.mover('b3', [29, 0, 0], [...roof(6, 7), chim], t => ({ z: -9.5 * (1 - shuttle(t + 7, 2.4, 2.4)) }), { view: { building: 3 } });
  b.box([9, 13], [-14, 0], [13.6, 17], 'roof'); b.secret('s_w2l1', [11, 0.9, 15.4], 'm_4');
  b.box([3.2, 4.3], [0, 1.7], [-2.6, -1], 'brick'); b.prop('w2_tank', -2, 0, -2.4).prop('w2_ac', 1.6, 0, -3).prop('w2_lamp', 5.2, 0, -3.4).prop('w2_antenna', 1, 0, -3.2);
  b.sign('BUILDINGS CROSSING\nyield', 5, 1.9, 2.8, { w: 2, h: 1, style: 'warn', post: true, ry: -0.3 });
  b.npc('commuter', 'npc_office', [2.4, 0, 2.4], ['n_com1', 'n_com2', 'n_com3'], { ry: 0.4 });
  b.say(['a_city1', 'a_city2'], [-2, 3]).say('a_city3', [34.5, 40]);
  // -- Bridge, formerly
  b.zone('Bridge, Formerly', [38.4, 0, 0], { x: 36.6, preroll: 7.5, max: 60, hint: 'It fell seven seconds ago. There is a parapet to lean on. Then do not dawdle.' });
  b.box([34, 46], [-20, 0], [-4, 4], 'roof'); b.box([36, 36.7], [0, 1.1], [-4, 1.4], 'brick'); b.box([36, 36.7], [1.1, 8], [-4, 1.4], 'brick', { hidden: true });
  for (let i = 0; i < 10; i++) b.dyn(`br${i}`, [47 + i * 2, -0.25, 0], [1.96, 0.5, 4.6], { releaseAt: 2.6 + 0.13 * i, density: 2, spin: [((i * 7) % 5 - 2) * 0.35, 0, 0.5], view: { style: 'bridge' } });
  b.box([66, 82], [-20, 0], [-4, 4], 'roof'); endWall(b, 81.4, 0, { mat: 'brick', h: 3.6 });
  b.sign('BRIDGE OUT\nsince seven seconds ago', 44.6, 1.9, -2.8, { w: 2.4, h: 1, style: 'danger', post: true, ry: -0.2 });
  b.prop('w2_ac', 41, 0, -3).prop('w2_lamp', 45.4, 0, 3.4).prop('w2_lamp', 66.8, 0, -3.4).prop('w2_tank', 71, 0, -2.6).prop('w2_vent', 75, 0, -3);
  b.say('a_bridge1', [39.5, 45]).say('a_bridge2', [66.5, 72]);
  b.exit(79, 0, 0, { label: 'DOWNTOWN' });
  return b.done();
}

export function w2l2() {
  const b = new Builder('w2l2', 2, 2, 'The First Temporal Bank', 'Deposit now, regret later');
  b.zone('Savings Account', [0, 0, 0], { hint: 'Walking left spends time. If the lever is older than your savings, it stays pulled.' });
  b.box([-6, 20], [-1, 0], [-4, 4], 'street'); endWall(b, -5.6, 0, { mat: 'brick', h: 3 }); endWall(b, 19.6, 0, { mat: 'brick', h: 3, z0: -4.6, back: false });
  const W = 'brick';
  b.box([-6, 2.5], [0, 2.5], [-4.6, -4], W).box([5.5, 20], [0, 2.5], [-4.6, -4], W); b.box([-6, 2.5], [2.5, 14], [-4.6, -4], W, { hidden: true }).box([5.5, 20], [2.5, 14], [-4.6, -4], W, { hidden: true }).box([2.5, 5.5], [2.7, 14], [-4.6, -4], W, { hidden: true });
  b.gate('vault', [4, 1.3, -4.3], [3, 2.6, 0.45], s => s.on('vlever'), { secs: 0.8, view: { vault: true }, travel: [0, -2.7, 0] });
  b.lever('vlever', [17.4, 0, -2.6], { label: 'Open the vault' });
  b.treadmill([13.6, 18.6], 0, [0.8, 3.2]);
  b.sign('DEPOSITS\nstand here, walk right', 16.1, 1.7, 3.6, { w: 2.2, h: 0.8, post: true });
  b.sign('FIRST TEMPORAL BANK', 9, 3.4, -4, { w: 5, h: 0.9, style: 'neon' });
  b.sign('VAULT', 4, 3.2, -4, { w: 1.6, h: 0.6, style: 'neon' });
  b.npc('banker', 'npc_banker', [11.4, 0, -2.6], ['n_bank1', 'n_bank2', 'n_bank3'], { ry: 0 });
  b.npc('waiter', 'npc_waiting', [-2.6, 0, -2.2], ['n_wait1', 'n_wait2', 'n_wait3'], { ry: 0.6, path: t => t < 3 ? { x: (3 - t) * 2.2 - 0, ry: -Math.PI / 2, anim: 'Walk' } : { ry: 0.5, anim: 'Idle' } });
  b.sign('ELEVATOR\nout of order since 1624', -3, 2.0, -3.9, { w: 1.7, h: 0.7, style: 'warn' });
  b.prop('w2_lamp', 8, 0, 3.4).prop('w2_lamp', -1, 0, 3.4).prop('w2_vent', 13.6, 0, -3.2);
  b.say('a_bank1', [0.5, 5]).say('a_bank2', [14, 19]);
  b.floor([0, 34], 0, [-12, -4.6], 'street', 1); b.box([-0.6, 0], [0, 3], [-12, -4.6], W); b.box([-0.6, 0], [3, 14], [-12, -4.6], W, { hidden: true });
  b.secret('s_w2l2', [1.2, 0.9, -10.8], 'm_5');
  // -- The hands align
  b.zone('The City Aligns at Twelve', [23.5, 0, -8], { box: [[22, -1, -13], [34, 5, -4.6]], max: 40, hint: 'Two clock hands, two speeds. The sign already told you when they agree. Then walk in depth, where nothing moves.' });
  b.box([34, 34.6], [0, 1.2], [-12, -4.6], W); b.box([34, 34.6], [1.2, 10], [-12, -4.6], W, { hidden: true });
  b.box([20, 34], [0, 1], [-4.6, -4.2], W); b.box([20, 34], [1, 8], [-4.6, -4.2], W, { hidden: true });
  b.treadmill([28, 30], 0, [-11.4, -8.8]);
  const hand = (len: number) => [{ c: [0, -0.2, 0] as [number, number, number], s: [len, 0.4, 2.4] as [number, number, number], mat: 'hand' }, { c: [0, -5, 0] as [number, number, number], s: [1.2, 9.2, 1.2] as [number, number, number], mat: 'tower' }];
  b.mover('hand1', [29, 0, -17.8], hand(11), t => ({ ry: Math.PI / 2 + Math.PI * t / 4 }), { view: { hand: true } });
  b.floor([27, 31], 0, [-27, -23.6], 'roof', 12);
  b.mover('hand2', [29, 0, -32.8], hand(11), t => ({ ry: Math.PI / 2 + Math.PI * (t - 2) / 5 }), { view: { hand: true } });
  b.floor([24, 44], 0, [-45, -38.6], 'roof', 12);
  b.display('clock', [29, 5.4, -45.6], 9, 4.2, s => { const h = ((Math.floor(s.time) + 11) % 12) + 1; return `${h}:${String(Math.floor((s.time % 1) * 60)).padStart(2, '0')}`; }, { style: 'clock' });
  b.display('clock2', [32.6, 2.6, -8.2], 1.8, 0.8, s => { const h = ((Math.floor(s.time) + 11) % 12) + 1; return `${h}:${String(Math.floor((s.time % 1) * 60)).padStart(2, '0')}`; }, { style: 'clock', ry: -0.5 });
  b.sign('THE CITY ALIGNS\nAT TWELVE', 25, 2.4, -11.6, { w: 2.6, h: 1.1, style: 'neon', post: true });
  b.prop('w2_lamp', 24.6, 0, -39.4).prop('w2_tank', 26, 0, -43).prop('w2_ac', 34, 0, -43.6);
  b.say('a_clock1', [23, 27], { z: [-13, -4] }).say('a_clock2', [24, 44], { z: [-46, -38.6] });
  b.exit(42, 0, -41.8, { label: 'THE STATION' });
  return b.done();
}

export function w2l3() {
  const b = new Builder('w2l3', 2, 3, 'Weather Advisory', 'Expect water, then don\'t');
  b.zone('High Tide', [0, 0, 0], { max: 60, hint: 'The lever is under water. It was not always under water.' });
  const mat = 'roof';
  b.box([-6, 7], [-1, 0], [-4, 4], mat); b.box([-6, -5.4], [-8, 4], [-4, 4], 'brick');
  b.box([-6, 23], [-7.6, -6.6], [-4, 4], 'pool'); b.box([-6, 23], [-6.6, -0.6], [-4.6, -4], 'pool'); b.box([-6, 23], [-6.6, 0], [4, 4.3], 'glass'); b.box([-6, 23], [0, 8], [4, 4.3], 'glass', { hidden: true });
  b.box([22.6, 40], [-20, 0], [-4, 4], mat);
  const level = (t: number) => -7.3 + 0.2 * t + 0.11 * Math.max(0, t - 6.5) ** 2;
  const lv = (t: number) => Math.min(-0.45, level(t));
  b.water('tide', [-5.4, 22.6], [-4, 4], 0, lv);
  b.mover('raft', [20.4, 0, 0], [{ c: [0, -0.2, 0], s: [3.6, 0.4, 5] }], t => ({ y: Math.max(-6.32, lv(t) + 0.45) }), { view: { raft: true } });
  b.lever('drain', [-3.8, -6.6, -1.4], { label: 'Open the far gate' });
  doorway(b, 26, 0, { mat: 'brick' }); b.gate('tidegate', [26, 1.5, 0], [0.5, 3, 3], s => s.on('drain'));
  b.sign('GATE CONTROL ↓\n(basement)', 5.6, 1.8, -2.8, { w: 2, h: 0.9, post: true });
  b.sign('LOW TIDE: EARLIER', 24.4, 2.8, -3.2, { w: 2, h: 0.7, style: 'warn', post: true });
  b.prop('w2_lamp', 3, 0, -3.4).prop('w2_tank', -3, 0, -2.6).prop('w2_ac', 24, 0, 3.2);
  b.npc('fisher', 'npc_waiting', [1.6, 0, 2.8], ['n_fish1', 'n_fish2'], { ry: 0.4 });
  b.say('a_tide1', [-1, 4]).say('a_tide2', [23, 25.8], { y: [0, 5], when: s => !s.on('drain') });
  b.secret('s_w2l3', [2, -5.7, 2.8], 'm_6');
  // -- Express line
  b.zone('Express Line', [29.4, 0, 0], { x: 27.6, max: 60, hint: 'The train stops. You do not have to. What moves you, you keep.' });
  b.L.killY = -16;
  b.mover('express', [42.2, 0, 0], [{ c: [0, -0.4, 0], s: [4.2, 0.8, 4] }, { c: [1.95, 0.35, 0], s: [0.3, 0.7, 4], mat: 'rail' }, { c: [-1.95, 0.12, 0], s: [0.3, 0.24, 4], mat: 'rail' }], t => ({ x: Math.min(26, 2.6 * Math.max(0, t - 3.2) ** 2) }), { view: { train: true } });
  b.box([40, 71], [-1.7, -1.3], [-1.6, -1.2], 'rail').box([40, 71], [-1.7, -1.3], [1.2, 1.6], 'rail').box([70.9, 71.6], [-1.6, -0.9], [-2, 2], 'hazard');
  b.box([78, 108], [-20, 0], [-5, 5], mat); endWall(b, 107.4, 0, { mat: 'brick', h: 3.6, z0: -5, z1: 5 });
  b.sign('THE EXPRESS DOES NOT STOP.\nTHE EXPRESS IS STOPPED.', 37, 2.1, -3, { w: 3.2, h: 1, style: 'neon', post: true });
  b.prop('w2_lamp', 32, 0, -3.4).prop('w2_billboard', 92, 0, -4).prop('w2_lamp', 100, 0, -3.8).prop('w2_vent', 96, 0, 3.6);
  b.sign('LIVE HERE!\n(windows are painted on)', 92, 4.1, -3.7, { w: 5, h: 2, style: 'brand' });
  b.say('a_train1', [30, 35]).say(['a_train2', 'a_train3'], [83, 100]);
  b.exit(105, 0, 0, { label: 'HUMAN RESOURCES' });
  void clamp01; void smooth; void rng;
  return b.done();
}
