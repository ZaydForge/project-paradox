import { HZ } from '../sim/sim';
import { Builder, clamp01, smooth } from './builder';
import { doorway, endWall, rng } from './kit';

export function w5l1() {
  const b = new Builder('w5l1', 5, 1, 'The Observation Deck', 'Everything here is true');
  b.zone('Honesty Policy', [0, 0, 0], { hint: 'You have learned to distrust every sign. That was also measured.' });
  const M = 'marble', G = 'gold';
  b.floor([-4, 10], 0, [-4, 4], M); endWall(b, -3.6, 0, { mat: M, h: 3 });
  for (let i = 0; i < 4; i++) b.trap(`lie${i}`, [11.75 + i * 3.5, 0, 2.2], [3.44, 0.5, 3.4], { trigger: s => ['lie0', 'lie1', 'lie2', 'lie3'].includes(s.player.ground?.id ?? '') || s.ent('lie0').s[0] > 0, delay: 0.35 + i * 0.03, view: { cracked: true, marble: true } });
  b.box([10, 24], [-0.5, 0], [-4, -0.7], M);
  b.sign('SAFE FLOOR', 9.2, 1.9, -2.4, { w: 2, h: 0.9, style: 'safe', post: true, ry: -0.35 });
  b.sign('DANGER\ncertain doom', 9.2, 1.9, 2.4, { w: 2, h: 0.9, style: 'danger', post: true, ry: -0.35 });
  b.sign('NOTICE: effective today,\nthe Admin no longer lies.', 3, 2.0, -3, { w: 2.8, h: 0.9, style: 'form', post: true });
  b.prop('w5_monolith', -2, 0, -8, 0.2, 1.4).prop('w5_monolith', 6, -2, -10, -0.1, 1.8).prop('w5_arch', 17, -3, -9, 0, 2).prop('w5_console', 6, 0, -3).prop('w5_pillar', 25, 0, -3.4);
  b.say(['a_true1', 'a_true2'], [-1, 4]).say('a_true3', [24.2, 28]);
  // -- Everything machine
  b.zone('The Everything Machine', [27.2, 0, 0], { x: 25.6, max: 45, hint: 'One plate wants a person, one wants a crate, and both want them at once. Be in two times.' });
  b.floor([24, 37], 0, [-4, 4], M); b.wall([24, 37], [0, 1], [-4.6, -4], M).wall([24, 37], [1, 14], [-4.6, -4], M, { hidden: true }).wall([24, 41], [0, 14], [4, 4.3], M, { hidden: true });
  b.treadmill([28.8, 31.2], 0, [1.2, 3.4]); b.plate('p_self', [30, 0.07, 2.3], [2.6, 2]); b.echo('echo2', [26.4, 0, 2.6]);
  b.amber('acr', [34.4, 0.66, -1]);
  b.mover('elev', [39, 0, 0], [{ c: [0, -0.2, 0], s: [4, 0.4, 8] }], t => ({ y: -0.03 + 5.09 * smooth((t - 4) / 3) }), { view: { lift: true } });
  b.box([41, 74], [-3, 5], [-4, 4], M); b.wall([37, 74], [5, 6], [-4.6, -4], M).wall([37, 74], [6, 18], [-4.6, -4], M, { hidden: true }).wall([41, 74], [5, 18], [4, 4.3], M, { hidden: true });
  b.box([36.6, 41], [0, 14], [-4.6, -4], M, { hidden: true });
  b.plate('p_crate', [47, 5.05, -1], [2.6, 2.6], { by: 'crate' });
  doorway(b, 56, 5, { mat: M }); b.gate('finalgate', [56, 6.5, 0], [0.5, 3, 3], s => s.on('p_self') && s.on('p_crate'), { secs: 0.6 });
  b.display('mach', [52.6, 8.4, -3.9], 3.4, 1.1, s => `SELF ${s.on('p_self') ? 'YES' : 'NO'}  CRATE ${s.on('p_crate') ? 'YES' : 'NO'}`);
  b.sign('REQUIRES: one person,\none crate, one other time', 33.4, 2.0, -3.2, { w: 2.8, h: 0.9, style: 'form', post: true });
  b.secret('s_w5l1', [71, 5.9, -2.8], 'm_13');
  b.prop('w5_monolith', 34, -3, -10, 0.1, 2).prop('w5_monolith', 46, 1, -10, -0.2, 1.8).prop('w5_ring', 60, 9, -14, 0, 2).prop('w5_pillar', 62, 5, -3.2).prop('w5_console', 66, 5, -3); endWall(b, 73.6, 5, { mat: M, h: 3 });
  b.say('a_mach1', [28, 34], { y: [0, 4] }).say(['a_mach2', 'a_mach3'], [57, 66]);
  b.exit(70.6, 5, 0, { label: 'THE RIGHT WAY' });
  void G; void HZ;
  return b.done();
}

export function w5l2() {
  const b = new Builder('w5l2', 5, 2, 'The Right Way', 'The exit is to the right. As always.');
  const P = 34;
  b.zone('The Long Way Left', [0, 0, 0], { preroll: P, max: 90, hint: 'You arrived with thirty-four seconds of history behind you. Nobody ever checks behind them.' });
  b.floor([-3, 46], 0, [-4, 4], 'marble'); endWall(b, 45.6, 0, { mat: 'marble', h: 4 });
  b.door('locked', [44.8, 0, 0], [0, 0, 0], { label: 'EXIT', ry: Math.PI / 2, style: 'exit', line: 'a_right2' });
  b.sign('EXIT →', 6, 2.2, -3, { w: 2.2, h: 0.8, style: 'safe', post: true }).sign('EXIT →\n(still)', 20, 2.2, -3, { w: 2.2, h: 0.9, style: 'safe', post: true }).sign('EXIT →\n(trust us)', 34, 2.2, -3, { w: 2.2, h: 0.9, style: 'safe', post: true });
  for (let i = 0; i < 6; i++) b.sign('👣', 5.4 - i * 1.5, 0.03, 1 + (i % 2) * 0.4, { w: 0.7, h: 0.7, style: 'prints' });
  b.prop('w5_monolith', 10, -2, -9, 0, 1.8).prop('w5_monolith', 24, -2, -9, 0, 1.8).prop('w5_monolith', 38, -2, -9, 0, 1.8).prop('w5_console', 12, 0, -3).prop('w5_console', 28, 0, -3);
  const r = rng(77);
  // A bridge that was here once. Each slab is whole at the moment a walker would reach it.
  const N = 44;
  for (let i = 0; i < N; i++) {
    const x = -4.25 - i * 2.5, T = P + 0.15 - (i * 2.5 + 2.2) / 5 + 0.55;
    const d = [(r() - 0.3) * 6, 4 + r() * 9, (r() - 0.5) * 16], spin = (r() - 0.5) * 3;
    b.mover(`ruin${i}`, [x, 0, 0], [{ c: [0, -0.35, 0], s: [2.46, 0.7, 7] }], t => { const k = Math.max(0, t - T), q = 1 - Math.exp(-k * 0.9); return { x: d[0] * q, y: -d[1] * q * (0.4 + k * 0.12), z: d[2] * q, rz: spin * q, rx: spin * 0.6 * q }; }, { view: { ruin: true } });
  }
  const names = ['w1_planter', 'w1_lamp', 'w1_bench', 'w2_lamp', 'w2_tank', 'w2_ac', 'w3_cabinet', 'w3_desk', 'w3_plant', 'w4_clock', 'w4_gear', 'w4_hourglass'];
  names.forEach((n, i) => {
    const x = -14 - i * 8, T = P - (-x - 9) / 5; const s = n === 'w4_clock' ? 1.4 : 1;
    b.ent({ id: `mem${i}`, kind: 'mover', pos: [x, 0, -2.7], clock: 'main', pose: (e, sim) => { const k = Math.max(0, sim.time - T), q = 1 - Math.exp(-k * 1.1); e.p.set(x + q * (i % 3 - 1) * 5, (n.startsWith('w4') ? 1.4 : 0) + q * (5 + i % 4), -2.7 - q * 7); e.q.set(0, Math.sin(q * 2), 0, Math.cos(q * 2)); }, view: { type: 'propmover', prop: n, s } });
  });
  const L = -4.25 - N * 2.5;
  b.floor([L - 16, L + 1.2], 0, [-4, 4], 'marble'); endWall(b, L - 15.6, 0, { mat: 'marble', h: 4 });
  b.prop('w5_ring', L - 8, 5, -14, 0, 2.6).prop('w5_pillar', L - 2, 0, -3.3).prop('w5_pillar', L - 12, 0, -3.3);
  b.secret('s_w5l2', [L - 4, 0.9, 3], 'm_14');
  b.say('a_right1', [-1, 4]).say('a_left0', [-9, -5]).say(['a_left1', 'a_left2'], [-30, -20]).say(['a_left3', 'a_left4'], [-58, -44]).say(['a_left5'], [-90, -76]).say(['a_left6'], [L - 6, L]);
  b.exit(L - 13, 0, 0, { ry: -Math.PI / 2, label: 'ONE MORE THING' });
  return b.done();
}

export function w5l3() {
  const b = new Builder('w5l3', 5, 3, 'The Final Test', 'Reach the door');
  b.zone('The Final Test', [0, 0, 0], { max: 120, hint: 'Every subject runs. All of them.' });
  b.floor([-14, 190], 0, [-6, 6], 'marble', 1.2); endWall(b, -13.6, 0, { mat: 'marble', h: 3, z0: -6, z1: 6 });
  b.ent({
    id: 'recede', kind: 'finaldoor', pos: [12, 0, 0],
    init: e => { e.r = [0, 0, 0, 0]; e.p.set(12, 0, 0); },
    real: (e, s) => {
      const p = s.player, moving = Math.hypot(p.vel.x, p.vel.z) > 0.2 || !p.grounded;
      e.r[1] = Math.max(e.r[1], p.p.x);
      if (e.r[2] >= 2) {
        // It comes to you.
        const tx = p.p.x + 2.4; e.p.x += (tx - e.p.x) * 0.02; e.p.z += (p.p.z - e.p.z) * 0.03; e.r[3] += 1 / HZ;
        if (e.r[3] > 3 && Math.abs(p.p.x - e.p.x) < 0.7 && Math.abs(p.p.z - e.p.z) < 1.4) s.finish({ ending: true });
        if (e.r[3] > 3) { e.p.x = e.r[4] ?? (e.r[4] = e.p.x); }
        return;
      }
      if (moving) { if (e.r[0] > 1.2 * HZ && e.r[2] === 1) { e.r[2] = 0; s.emit('say', { line: 'a_still_no' }); } e.r[0] = 0; }
      else if (e.r[1] > 14) {
        e.r[0]++;
        if (e.r[0] === Math.round(1.6 * HZ) && e.r[2] === 0) { e.r[2] = 1; s.emit('say', { line: 'a_still1' }); }
        if (e.r[0] === Math.round(5 * HZ)) s.emit('say', { line: 'a_still2' });
        if (e.r[0] === Math.round(9 * HZ)) { e.r[2] = 2; s.emit('say', { line: 'a_still3' }); s.emit('still'); }
      }
      const want = Math.max(12, p.p.x + 10); e.p.x += (want - e.p.x) * 0.2;
    },
    view: { type: 'exit', ry: Math.PI / 2, label: 'EXIT', final: true },
  });
  for (let i = 0; i < 12; i++) b.prop(i % 2 ? 'w5_monolith' : 'w5_pillar', 6 + i * 16, i % 2 ? -1 : 0, i % 2 ? -10 : -5, 0, i % 2 ? 2 : 1.3);
  b.sign('FINAL TEST\nreach the door', 4, 2.2, -4, { w: 2.8, h: 1.1, style: 'brand', post: true });
  b.sign('46 ran.', 34, 1.5, -5, { w: 1.4, h: 0.6, style: 'chalk', post: true }).sign('46 ran faster.', 62, 1.5, -5, { w: 1.8, h: 0.6, style: 'chalk', post: true }).sign('46 never tried\nnothing.', 96, 1.5, -5, { w: 1.9, h: 0.8, style: 'chalk', post: true });
  b.secret('s_w5l3', [-12, 0.9, 4.6], 'm_15');
  b.say('a_final1', [-2, 6]).say('a_final2', [26, 30]).say('a_final3', [58, 62]).say('a_final4', [100, 106]).say('a_final5', [150, 160]);
  void clamp01;
  return b.done();
}
