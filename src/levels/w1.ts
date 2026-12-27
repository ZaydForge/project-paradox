import { Builder, shuttle, smooth } from './builder';
import { doorway, endWall } from './kit';

export function w1l1() {
  const b = new Builder('w1l1', 1, 1, 'Orientation', 'Please enjoy your mandatory freedom');
  // -- The door is early
  b.zone('The Door Is Early', [0, 0, 0], { hint: 'The door depends on time. Time depends on you. A wall will not stop you from walking.' });
  b.floor([-4, 13]).floor([15.6, 30]);
  endWall(b, -3.6);
  b.wall([-4, 5.8], [0, 5.4]).wall([10.2, 13], [0, 5.4]).wall([15.6, 25.6], [0, 5.4]).wall([28.6, 30], [0, 5.4]);
  b.box([8, 9.6], [0, 1], [-4, 4], 'trim');
  b.prop('w1_window', -0.4, 0, -3.96).prop('w1_window', 19, 0, -3.96).prop('w1_planter', -2, 0, -2.8).prop('w1_planter', 12, 0, -2.9).prop('w1_bench', 4.6, 0, -3).prop('w1_desk', 17.4, 0, -2.8, 0.1)
    .prop('w1_cooler', 21, 0, -3.2).prop('w1_lamp', 6.6, 0, -3.1).prop('w1_lamp', 24.4, 0, -3.1).prop('w1_tree', 8, 0, -9.5, 0, 1.6).prop('w1_tree', 14.4, -1, -8, 1, 1.4);
  b.sign('WELCOME\nyour comfort is measured', 3.7, 3.3, -3.95, { w: 3.4, h: 1.3, style: 'brand' });
  b.sign('GAP\n(it has been told)', 12.4, 1.5, -2.2, { w: 1.7, h: 0.9, style: 'warn', post: true });
  b.sign('THIS DOOR IS NOT LOCKED.\nIT IS EARLY.', 18.9, 3.4, -3.95, { w: 3.6, h: 1.2 });
  doorway(b, 23);
  b.mover('door1', [23, 1.5, 0], [{ c: [0, 0, 0], s: [0.5, 3, 3] }], t => ({ y: 2.9 * smooth((t - 6) / 1.6) }), { view: { type: 'gate', size: [0.5, 3, 3] } });
  b.say(['a_welcome1', 'a_welcome2'], [-3, 3]).say('a_time1', [4, 7]).say('a_gap', [10, 13]).say(['a_door1', 'a_door2'], [18, 22.6]);
  // -- Mind the gap
  b.zone('Mind the Gap', [25.6, 0, 0], { x: 24.4, hint: 'The ferry only sails while you walk. Its railing makes an excellent wall.' });
  b.mover('ferry', [32.1, 0, 0], [{ c: [0, -0.25, 0], s: [4, 0.5, 5] }, { c: [1.85, 0.5, 0], s: [0.3, 1, 5], mat: 'rail' }], t => ({ x: 9.8 * shuttle(t, 4, 2) }));
  b.floor([44.1, 58]);
  b.wall([44.1, 58], [0, 5.4]); endWall(b, 57.6);
  b.floor([25.2, 29], 0, [-9, -4.6]).wall([25.2, 29], [0, 3], [-9.6, -9]);
  b.box([24.6, 25.2], [0, 3], [-9.6, -4.6], 'wall').box([29, 29.6], [0, 3], [-9.6, -4.6], 'wall');
  b.secret('s_w1l1', [27.2, 0.9, -7.6], 'm_1');
  b.sign('STAFF ONLY\n(you are not staff)\n(you are not not staff)', 24, 2.2, -3.9, { w: 1.3, h: 1.1 });
  b.prop('w1_planter', 46, 0, -3).prop('w1_window', 49, 0, -3.96).prop('w1_bench', 52, 0, -3).prop('w1_lamp', 55.8, 0, -3.1).prop('w1_tree', 37, -4, -9, 0.4, 2);
  b.sign('PUNCTUAL FERRY\ndeparts whenever you do', 27.2, 3.6, -3.95, { w: 3, h: 1.1, style: 'brand' });
  b.npc('intern', 'npc_intern', [47.6, 0, -1.8], ['n_intern1', 'n_intern2', 'n_intern3'], { ry: 0.3, name: 'Intern' });
  b.say('a_ferry', [25, 29]).say('a_ferry2', [44.4, 47]);
  b.exit(55, 0, 0, { label: 'NEXT TEST' });
  return b.done();
}

export function w1l2() {
  const b = new Builder('w1l2', 1, 2, 'Standard Procedure', 'Regret is a direction');
  b.zone('The Elevator Is Avoiding You', [0, 0, 0], { hint: 'It leaves as you approach. So approach it earlier. Something near it can be leaned on from the other side.' });
  b.floor([-6, 14.2]);
  endWall(b, -5.6); b.wall([-6, 14.2], [0, 6.4]);
  // Partition with a passage at the front
  b.box([6.6, 7.2], [0, 3.4], [-4, 1.4], 'panel'); b.box([6.6, 7.2], [3.4, 12], [-4, 1.4], 'panel', { hidden: true });
  b.sign('REGRET?\n←', 7.45, 1.9, -1.2, { w: 1.6, h: 1.2, ry: Math.PI / 2, style: 'warn' });
  b.sign('ELEVATOR\nconfident, punctual, gone', 10.6, 4.4, -3.95, { w: 3.2, h: 1.1, style: 'brand' });
  b.mover('lift', [12.6, 0.1, 0], [3, 0.3, 7.6], t => ({ y: 6 * smooth((t - 0.6) / 2) }), { view: { lift: true } });
  b.box([14.2, 17], [-1, 6.1], [-4, 4], 'wall2');
  b.box([14.2, 14.6], [-3, 20], [4, 10], 'wall', { hidden: true });
  b.prop('w1_planter', 2, 0, -2.9).prop('w1_window', 2, 0, -3.96).prop('w1_bench', -2.6, 0, -3).prop('w1_lamp', 5.4, 0, -3.1);
  b.npc('janitor', 'npc_janitor', [3.6, 0, 2.6], ['n_jan1', 'n_jan2', 'n_jan3'], { ry: 0.5 });
  b.say('a_lift1', [-1, 3]).say('a_lift2', [8, 14], { when: s => s.time > 1.8, y: [0, 3] });
  // -- Falling upward
  b.zone('Falling Upward', [18.4, 6.1, 0], { x: 17, box: [[17, 5, -5], [40, 12, 5]], max: 40, hint: 'Freeze them halfway down. Depth costs no time, so climb in depth.' });
  b.floor([17, 31], 6.1, [-4, 4], 'floor', 1).floor([36, 41], 6.1, [-4, 4], 'floor', 1);
  b.treadmill([24.6, 27.4], 6.1, [-3.4, -0.6]);
  const tops = [7.1, 8.15, 9.2, 10.25], rel = [2, 2.3, 2.63, 3.0];
  tops.forEach((_, i) => b.dyn(`slab${i}`, [26, 13.85, -5.2 - i * 1.9], [3.8, 0.4, 1.75], { gravityScale: 0.04, releaseAt: rel[i], view: { style: 'foam' } }));
  for (let i = 0; i < 4; i++) b.dyn(`junk${i}`, [20 + (i % 2) * 13, 15 + i, -7 - i * 2.4], [1.5, 1.2, 1.5], { gravityScale: 0.05, releaseAt: 1.2 + i * 0.7, spin: [0.3, 0.4, 0.2], view: { style: 'foam' } });
  b.floor([20, 40], 11.1, [-19, -12.6], 'floor', 1); b.wall([20, 40], [11.1, 15.6], [-19.6, -19]);
  b.sign('CEILING MAINTENANCE\nfalling items may be used as furniture', 21, 8.6, -3.4, { w: 3.2, h: 1.1, style: 'warn', post: true });
  b.sign('COMPLIMENTARY TREADMILL\ngo nowhere, eventually', 29.9, 7.6, -2, { w: 2.2, h: 0.9, post: true });
  b.secret('s_w1l2', [39.4, 7.0, 2.6], 'm_2');
  b.prop('w1_planter', 40, 6.1, -2.8).prop('w1_planter', 22, 11.1, -17.8).prop('w1_window', 26, 11.1, -18.96).prop('w1_window', 34, 11.1, -18.96).prop('w1_bench', 30, 11.1, -18).prop('w1_tree', 33.5, -2, -7, 0, 2.4);
  b.say('a_fall1', [18, 22]).say('a_fall2', [20, 40], { y: [11, 16], z: [-20, -12] });
  b.exit(37.5, 11.1, -16, { label: 'NEXT TEST' }); endWall(b, 39.6, 11.1, { z0: -19.6, z1: -12.4 });
  return b.done();
}

export function w1l3() {
  const b = new Builder('w1l3', 1, 3, 'Exit Interview', 'Signage is accurate to within fifty percent');
  b.zone('Safe Floor', [0, 0, 0], { hint: 'One bridge has a confident sign. The other has no cracks.' });
  b.floor([-4, 10]); endWall(b, -3.6); b.wall([-4, 10], [0, 5.4]);
  for (let i = 0; i < 4; i++) b.trap(`safe${i}`, [11.75 + i * 3.5, 0, -2.2], [3.44, 0.5, 3.4], { trigger: s => ['safe0', 'safe1', 'safe2', 'safe3'].includes(s.player.ground?.id ?? '') || s.ent('safe0').s[0] > 0, delay: 0.35 + i * 0.03, view: { cracked: true } });
  b.box([10, 24], [-0.5, 0], [0.7, 4], 'hazard');
  b.sign('SAFE FLOOR', 9.2, 1.9, -2.4, { w: 2, h: 0.9, style: 'safe', post: true, ry: -0.35 });
  b.sign('DANGER\ncertain doom', 9.2, 1.9, 2.4, { w: 2, h: 0.9, style: 'danger', post: true, ry: -0.35 });
  b.npc('maint', 'npc_janitor', [4.4, 0, -2.4], ['n_maint1', 'n_maint2', 'n_maint3'], { ry: 0.2 });
  b.prop('w1_window', 1, 0, -3.96).prop('w1_planter', 7, 0, -3).prop('w1_lamp', -1.6, 0, -3.1).prop('w1_tree', 17, -5, -8, 0, 2.2);
  b.say('a_safe1', [-1, 4]).say('a_safe2', [20, 27], { y: [0, 4] });
  // -- Do not press
  b.zone('Do Not Press', [26.5, 0, 0], { x: 25.2, max: 60, hint: 'The door marked EXIT is decorative. The button is patient, and so is the floor.' });
  b.floor([24, 30]).floor([42.6, 46]); b.wall([24, 46], [0, 5.4]); endWall(b, 45.4);
  b.trap('bigfloor', [36.3, 0, 0], [12.5, 0.6, 8], { trigger: s => s.ent('dontpress').s[0] > 60, delay: 0.25, view: { grate: true } });
  b.button('dontpress', [36, 0, -1.6], { label: 'Do not press', onUse: s => s.emit('say', { line: 'a_press1' }) });
  b.sign('DO NOT PRESS\nTHIS BUTTON', 36, 2.8, -3.95, { w: 3.4, h: 1.5, style: 'danger' });
  b.sign('everyone who pressed it left.\nnobody who didn\'t, did.', 32, 1.8, -3.95, { w: 2.2, h: 0.7, style: 'note' });
  b.door('fakeexit', [44.6, 0, 0], [26.5, 0, 0], { label: 'EXIT', ry: Math.PI / 2, line: 'a_fake1', style: 'exit' });
  b.sign('(decorative)', 44.9, 3.05, 1.7, { w: 1, h: 0.35, ry: -Math.PI / 2, style: 'note' });
  // basement
  b.floor([28, 48], -9, [-4, 4], 'floor2').wall([28, 48], [-9, -1], [-4.6, -4], 'wall2'); endWall(b, 28.2, -9, { h: 8, mat: 'wall2', top: false }); endWall(b, 47.6, -9, { h: 8, mat: 'wall2', top: false }); b.box([28, 48], [-9, -1], [4, 4.3], 'wall2', { hidden: true });
  b.light(38, -4, 0, 0xffc27a, 60, 16);
  b.prop('w1_cooler', 31, -9, -3.2).prop('w1_bench', 34, -9, -3).prop('w1_desk', 40, -9, -2.8);
  b.sign('ACTUAL EXIT\nplease act surprised', 42, -6, -3.95, { w: 3, h: 1.1, style: 'brand' });
  b.secret('s_w1l3', [29.8, -8.1, 2.6], 'm_3');
  b.L.killY = -20;
  b.say('a_press0', [28, 33]).say('a_press2', [28, 48], { y: [-10, -5] });
  b.exit(45, -9, 0, { label: 'THE CITY' });
  return b.done();
}
