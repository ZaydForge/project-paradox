import { HZ } from '../sim/sim';
import { Builder, shuttle, smooth } from './builder';
import { doorway, endWall } from './kit';
import type { Part } from '../sim/types';

const C = 'cubicle';
export function w3l1() {
  const b = new Builder('w3l1', 3, 1, 'Please Take a Number', 'Your confusion is important to us');
  b.zone('This Is a Wall', [0, 0, 0], { hint: 'Watch the clerk. Not the doors.' });
  b.floor([-4, 21], 0, [-4, 4], 'carpet'); endWall(b, -3.6, 0, { mat: C, h: 2.6 }); endWall(b, 20.6, 0, { mat: C, h: 2.6, back: false });
  b.box([-4, 14.8], [0, 2.6], [-4.6, -4], C).box([17.2, 21], [0, 2.6], [-4.6, -4], C).box([-4, 21], [2.6, 14], [-4.6, -4], C, { hidden: true });
  b.box([14.8, 17.2], [0, 2.6], [-4.6, -4], C, { noCollide: true, tag: 'illusion' });
  b.door('d_exit', [19.9, 0, 0], [0, 0, 0], { label: 'EXIT', ry: Math.PI / 2, line: 'a_door_exit', style: 'exit' });
  b.door('d_notexit', [9, 0, -3.9], [0, 0, 1], { label: 'NOT AN EXIT', line: 'a_door_not', style: 'plain' });
  b.sign('THIS IS A WALL\nplease do not test it', 16, 1.7, -3.95, { w: 1.9, h: 0.9, style: 'form' });
  b.npc('clerk', 'npc_clerk', [6, 0, -1.6], [], { path: t => t < 1 ? { ry: Math.PI / 2 } : t < 4.4 ? { x: (t - 1) * 10 / 3.4, ry: Math.PI / 2, anim: 'Walk' } : t < 6.4 ? { x: 10, z: -(t - 4.4) * 2.4, ry: Math.PI, anim: 'Walk' } : { x: 10, z: -4.8, ry: 0 } });
  b.npc('recept', 'npc_office', [3.6, 0, -2.6], ['n_rec1', 'n_rec2', 'n_rec3'], { ry: 0.2 });
  b.prop('w3_desk', 3.6, 0, -1.7).prop('w3_cabinet', -2.4, 0, -3.4).prop('w3_cabinet', -1.5, 0, -3.4).prop('w3_plant', 6.4, 0, -3.3).prop('w3_papers', 12, 0, -3).prop('w3_cabinet', 18.4, 0, -3.4).prop('w3_chair', 12, 0, 2.4, 2).prop('w3_strip', 4, 4.6, 0).prop('w3_strip', 12, 4.6, 0).prop('w3_strip', 20, 4.6, -4);
  b.say(['a_dept1', 'a_dept2'], [-1, 4]);
  b.say('a_wall', [10, 24], { z: [-10, -5] });
  b.floor([12, 25], 0, [-10, -4.6], 'carpet'); b.box([11.4, 12], [0, 2.6], [-10.6, -4.6], C); b.box([12, 25], [0, 2.6], [-10.6, -10], C); b.box([11.4, 25], [2.6, 14], [-10.6, -10], C, { hidden: true });
  b.secret('s_w3l1', [13, 0.9, -9], 'm_7');
  // -- Ticket 47
  b.zone('Now Serving', [26.6, 0, -7], { box: [[25, -1, -10], [44, 5, 4]], preroll: 12.4, max: 60, hint: 'You were called five numbers ago. Numbers go both ways.' });
  b.floor([25, 44], 0, [-10, 4], 'carpet'); endWall(b, 43.6, 0, { mat: C, h: 2.6, z0: -10, z1: 4.2, back: false });
  b.box([21, 25], [0, 2.6], [-4.6, -4], C);
  b.box([25, 32.5], [0, 2.6], [-10.6, -10], C).box([35.5, 44], [0, 2.6], [-10.6, -10], C).box([25, 44], [2.8, 14], [-10.6, -10], C, { hidden: true });
  const num = (t: number) => 40 + Math.floor(t);
  b.mover('counter', [34, 1.3, -10.3], [{ c: [0, 0, 0], s: [3, 2.6, 0.4] }], (t, s) => { const f = t - 7, k = s.on('ticket') ? smooth(f / 0.12) * smooth((1 - f) / 0.12) : 0; return { y: -2.65 * k }; }, { view: { type: 'gate', size: [3, 2.6, 0.4] } });
  b.lever('ticket', [29, 0, -8.8], { amber: true, once: true, label: 'Take a ticket', onUse: s => s.emit('say', { line: 'n_ticket' }) });
  b.display('serving', [34, 3.7, -10.1], 4.2, 1.6, s => `NOW SERVING ${num(s.time)}`);
  b.display('yours', [29, 2.4, -9.9], 1.8, 0.8, s => s.on('ticket') ? 'YOU ARE 47' : 'TAKE ONE');
  b.treadmill([33, 35], 0, [-9, -6.4]);
  b.npc('teller', 'npc_clerk', [38, 0, -8.6], ['n_tell1', 'n_tell2', 'n_tell3'], { ry: -0.3 });
  b.prop('w3_desk', 38, 0, -7.6).prop('w3_plant', 41.6, 0, -9).prop('w3_chair', 30, 0, 1).prop('w3_chair', 31.4, 0, 1).prop('w3_chair', 32.8, 0, 1).prop('w3_papers', 41, 0, -3).prop('w3_strip', 30, 4.6, -5).prop('w3_strip', 38, 4.6, -5);
  b.floor([30, 52], 0, [-17, -10.6], 'carpet'); b.box([29.4, 30], [0, 2.6], [-17.6, -10.6], C); b.box([29.4, 52], [0, 2.6], [-17.6, -17], C); endWall(b, 51.6, 0, { mat: C, h: 2.6, z0: -17.6, z1: -10.4 });
  b.prop('w3_cabinet', 40, 0, -16.4).prop('w3_cabinet', 41, 0, -16.4).prop('w3_cabinet', 42, 0, -16.4).prop('w3_strip', 40, 4.6, -14);
  b.say('a_num1', [27, 31]).say('a_num2', [30, 52], { z: [-17, -11] });
  b.exit(49, 0, -13.8, { label: 'TRAINING' });
  return b.done();
}

export function w3l2() {
  const b = new Builder('w3l2', 3, 2, 'Compliance Training', 'Gary will be assisting you');
  b.zone('The Helpful Colleague', [0, 0, 0], { max: 90, hint: 'Gary is reliable. That is the useful thing about him. Read his plaque. Then bank time after every pull.' });
  b.floor([-4, 24], 0, [-4, 4], 'carpet'); endWall(b, -3.6, 0, { mat: C, h: 2.6 }); b.wall([-4, 24], [0, 2.6], [-4.6, -4], C);
  b.lever('red', [8, 0, -2.8], { color: 0xe0503a, label: 'Pull red' }); b.lever('blue', [12, 0, -2.8], { color: 0x3f7fe8, label: 'Pull blue' }); b.lever('green', [16, 0, -2.8], { color: 0x3fae5a, label: 'Pull green' });
  const ord = (s: any) => { const r = s.ent('red').s[0], bl = s.ent('blue').s[0], g = s.ent('green').s[0]; return r > 0 && bl > 0 && g > 0 ? (g < bl && bl < r ? 1 : -1) : 0; };
  b.display('order', [12, 3.4, -3.95], 3.6, 0.9, s => { const o = ord(s); return o > 0 ? 'ORDER ACCEPTED' : o < 0 ? 'ORDER REJECTED' : 'AWAITING ORDER'; });
  b.treadmill([7, 17], 0, [1.4, 3.4]);
  doorway(b, 21, 0, { mat: C, h: 3.4 }); b.gate('comp', [21, 1.5, 0], [0.5, 3, 3], s => ord(s) > 0, { secs: 0.8 });
  b.npc('gary', 'npc_gary', [4.4, 0, -2.2], ['n_gary1', 'n_gary2', 'n_gary3', 'n_gary4'], { ry: 0.5 });
  b.sign('EMPLOYEE OF THE MONTH: GARY\n12 years of being exactly backwards', 4.4, 2.0, -3.95, { w: 2.6, h: 0.9, style: 'brand' });
  b.prop('w3_cabinet', -2, 0, -3.4).prop('w3_desk', 1, 0, -2.8).prop('w3_plant', 18.6, 0, -3.3).prop('w3_papers', 6.2, 0, 3).prop('w3_strip', 4, 4.6, 0).prop('w3_strip', 14, 4.6, 0);
  b.say('a_gary1', [-1, 3]).say('a_gary2', [21.5, 26]);
  // -- Ergonomic crusher
  b.zone('Ergonomic Crusher', [25, 0, 0], { x: 22.8, hint: 'It was measured for you. Stand where you are told not to, and walk: the machine keeps your pace.' });
  b.floor([24, 62], 0, [-4, 4], 'carpet'); b.wall([24, 62], [0, 2.6], [-4.6, -4], C);
  b.treadmill([25.6, 28], 0, [1.4, 3.4]); b.sign('WAITING TREADMILL\nkindly wait forwards', 26.8, 1.6, 3.8, { w: 2, h: 0.7, post: true });
  b.box([29, 50.4], [-0.2, 0.02], [-4, 4], 'hazardfloor', { noCollide: true });
  const parts: Part[] = []; const H = 3, holes = [36, 43], hw = 0.95, x0 = 30, x1 = 50, cx = 40;
  let from = x0;
  for (const h of [...holes, 0]) {
    const to = h ? h - hw : x1; parts.push({ c: [(from + to) / 2 - cx, H / 2, 0], s: [to - from, H, 8], mat: 'press' });
    if (h) { parts.push({ c: [h - cx, H / 2, -2.45], s: [2 * hw, H, 3.1], mat: 'press' }, { c: [h - cx, H / 2, 2.45], s: [2 * hw, H, 3.1], mat: 'press' }); from = h + hw; }
  }
  b.mover('press', [cx, 0.03, 0], parts, t => ({ y: 3.6 * (1 - shuttle(t, 0.42, 1.0)) }), { view: { press: true } });
  b.box([29.6, 50.4], [3.6, 14], [4, 8], C, { hidden: true });
  b.sign('SAFE WAITING AREA', 39.5, 0.04, 0, { w: 3, h: 2, style: 'floorsafe' }); b.sign('DO NOT\nSTAND HERE', 36, 0.04, 0, { w: 1.6, h: 1.6, style: 'floordanger' }); b.sign('DO NOT\nSTAND HERE', 43, 0.04, 0, { w: 1.6, h: 1.6, style: 'floordanger' });
  b.sign('POSTURE CORRECTION\none size fits you. NO RUNNING.', 27.6, 2.0, -3.95, { w: 2.6, h: 0.9, style: 'form' });
  b.prop('w3_cabinet', 53, 0, -3.4).prop('w3_cabinet', 54, 0, -3.4).prop('w3_plant', 56, 0, -3.3).prop('w3_strip', 26, 4.6, 0).prop('w3_strip', 56, 4.6, 0);
  b.secret('s_w3l2', [51.4, 0.9, 3], 'm_8'); endWall(b, 61.6, 0, { mat: C, h: 2.6 });
  b.say('a_press_1', [25.5, 29]).say('a_press_2', [51, 58]);
  b.exit(59, 0, 0, { label: 'REVIEW' });
  return b.done();
}

export function w3l3() {
  const b = new Builder('w3l3', 3, 3, 'Performance Review', 'We have concerns, alphabetised');
  b.zone('Authorized Personnel Only', [0, 0, 0], { hint: 'It opens when you turn away. Something else could do the walking.' });
  b.floor([-4, 30], 0, [-4, 4], 'carpet'); endWall(b, -3.6, 0, { mat: C, h: 2.6 }); b.wall([-4, 30], [0, 2.6], [-4.6, -4], C);
  doorway(b, 14, 0, { mat: C, h: 4.2, w: 6.4, zc: 0.6 });
  // Shy door: lives in real time, reacts to being looked at.
  b.ent({
    id: 'shy', kind: 'gate', pos: [14, 1.5, 0.6], parts: [{ c: [0, 0, 0], s: [0.5, 3, 6.4] }],
    init: e => { e.r[0] = 0; },
    real: (e, s) => {
      const p = s.player, dx = 14 - p.p.x, near = Math.abs(dx) < 11;
      const looked = near && Math.sign(p.facing.x) === Math.sign(dx) && Math.abs(p.facing.x) > 0.3;
      const inside = Math.abs(dx) < 0.75 && e.r[0] > 0.6;
      e.r[0] = Math.max(0, Math.min(1, e.r[0] + (looked && !inside ? -7 : 2.2) / HZ));
      e.p.y = 1.5 + 2.9 * smooth(e.r[0]);
    },
    view: { type: 'gate', size: [0.5, 3, 6.4], amber: true, shy: true },
  });
  b.belt([6.5, 18], 0, [1.2, 3.4], 2.3);
  b.sign('AUTHORIZED\nPERSONNEL ONLY', 13.4, 3.6, 0.6, { w: 4, h: 0.95, ry: -Math.PI / 2, style: 'danger' });
  b.sign('INTERNAL MAIL →\nitems need not face forward', 7.2, 1.8, 3.7, { w: 2.4, h: 0.8, post: true });
  b.npc('guard', 'npc_office', [9.4, 0, -2.6], ['n_guard1', 'n_guard2', 'n_guard3'], { ry: 0.2 });
  b.prop('w3_desk', 2, 0, -2.8).prop('w3_cabinet', 5.4, 0, -3.4).prop('w3_plant', -2, 0, -3.3).prop('w3_strip', 4, 4.6, 0).prop('w3_strip', 20, 4.6, 0);
  b.say('a_auth1', [-1, 5]).say('a_auth2', [15, 19]);
  // -- Union rules
  b.zone('Union Rules', [21, 0, 0], { x: 19.4, hint: 'It works only while nobody is watching. You decide which way you face.' });
  b.mover('union', [32.6, 0, 0], [5, 0.6, 5.4], t => ({ x: 13.2 * (1 - shuttle(t, 3.4, 1.3)) }), { clock: 'gaze', phase: 4.75, view: { union: true } });
  b.sign('THIS PLATFORM IS ON BREAK\nwhile observed', 28, 1.9, -2.8, { w: 2.6, h: 0.9, style: 'form', post: true });
  b.npc('rep', 'npc_banker', [24.4, 0, -2.6], ['n_rep1', 'n_rep2', 'n_rep3'], { ry: 0.3 });
  b.floor([48.4, 76], 0, [-4, 4], 'carpet'); b.wall([48.4, 76], [0, 2.6], [-4.6, -4], C); endWall(b, 75.6, 0, { mat: C, h: 2.6 });
  b.ent({
    id: 'trophy', kind: 'trophy', pos: [57, 1.1, 0], real: (e, s) => { if (!e.r[0] && s.player.alive && e.p.distanceTo(s.player.p) < 1.3) { e.r[0] = 1; s.emit('trophy', { p: e.p.clone() }); s.emit('say', { line: 'a_trophy' }); } },
    view: { type: 'trophy' },
  });
  b.sign('EMPLOYEE GIFT\nno strings attached', 57, 2.9, -3.95, { w: 3, h: 1, style: 'brand' });
  b.sign('SUBJECT 47 — FORECAST\n09:14 mild surprise\n09:15 betrayal (moderate)\n09:16 keeps walking', 66, 1.55, -3.95, { w: 3.4, h: 1.7, style: 'form' });
  b.secret('s_w3l3', [71, 0.9, -2.8], 'm_9');
  b.prop('w3_cabinet', 50, 0, -3.4).prop('w3_cabinet', 51, 0, -3.4).prop('w3_papers', 53, 0, -3).prop('w3_desk', 62, 0, -2.8).prop('w3_plant', 70, 0, -3.3).prop('w3_strip', 54, 4.6, 0).prop('w3_strip', 66, 4.6, 0);
  b.say('a_union1', [22, 27]).say(['a_file1', 'a_file2'], [63, 68]);
  b.exit(73, 0, 0, { label: 'DO NOT ENTER (ENTER)' });
  return b.done();
}
