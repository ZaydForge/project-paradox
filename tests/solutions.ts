import type { Bot } from './bot';

/** One intended solution per level, written as player input. */
export const SOLUTIONS: Record<string, (b: Bot) => void> = {
  w1l1: b => {
    b.hopX(7, 1).goX(12.2).hopX(12.5, 1).goX(22); b.until({ mx: 1 }, () => b.p.x > 25, 900, 'door').zone(1);
    b.goX(31.5); b.until({ mx: 1 }, () => b.s.ent('ferry').p.x > 41.7, 900, 'ferry');
    b.hopX(43, 1).goX(54.9);
  },
  w1l2: b => {
    b.goZ(2.6).goX(8.3).goZ(-1); b.time(0.02); b.goX(12.8); b.until({ mx: 1 }, () => b.p.x > 18, 900, 'lift').zone(1);
    b.goZ(1).goX(26).goZ(-2.6).time(5.67).goZ(-3.0).settle();
    for (let i = 0; i < 4; i++) { b.hopZ(-1, -5.2 - i * 1.9).settle(3); }
    b.hopZ(-1, -15.6).goZ(-16); b.goX(37);
  },
  w1l3: b => {
    b.goZ(2.2).goX(27).zone(1); b.goZ(0).goX(35.6).goZ(-0.6).use('dontpress'); b.settle(100);
    b.until({ mx: 1 }, () => b.p.y < -7, 400, 'floor falls'); b.until({}, () => b.s.player.grounded, 200); b.goZ(0).goX(44.6);
  },
  w2l1: b => {
    const s = b.s, at = (i: string, k: 'y' | 'z') => Math.abs(s.ent(i).p[k]);
    b.goZ(-1.8); b.until({ mx: 1 }, () => s.time > 4.45, 900, 'chimney'); b.goZ(0.4).goX(5.4);
    if (at('b1', 'z') > 1) b.fail('b1 not home');
    b.hopX(5.4, 1); b.goX(11).goZ(1 + s.ent('b1').p.z).goX(13.3).hopX(13.5, 1);
    b.goX(22).goZ(1.2).hopX(22.4, 1); if (at('b3', 'z') > 3) b.fail('b3 away');
    b.goX(30.8).hopX(31.4, 1).goX(35).goZ(2.5).goX(38).zone(1);
    b.goZ(-1); b.time(0.02); b.goX(45, { sprint: true }).goX(67, { sprint: true }); b.goZ(0).goX(78.6);
  },
  w2l2: b => {
    b.goX(17).goZ(-1.4).use('vlever'); b.goZ(2).time(9); b.goZ(0).goX(4).goZ(-8); b.goX(24).zone(1);
    b.goX(29).goZ(-10.2); b.time(12); b.goZ(-41.8); b.goX(41.6);
  },
  w2l3: b => {
    b.goX(7.8); b.until({}, () => b.p.y < -5, 200, 'drop'); b.settle(10).goX(-3.6).goZ(-0.4).use('drain'); b.goZ(1.5).hopX(17.4, 1).goX(20.4);
    b.until({ mx: 1 }, () => b.p.x > 24, 1500, 'raft'); b.goZ(0).goX(30).zone(1);
    b.goX(42.4); b.until({ mx: 1 }, () => b.s.ent('express').p.x > 65, 600, 'train'); b.step({ mx: 1, jump: true, jumpHeld: true }); b.until({ mx: 1, jumpHeld: true }, () => b.p.x > 86 && b.s.player.grounded, 200, 'fly'); b.goX(104.6);
  },
  w3l1: b => {
    b.goX(16).goZ(-7.5).goX(27).zone(1); b.goX(29).goZ(-7.4).use('ticket'); b.goZ(-5).goX(34).goZ(-8); b.time(7.5); b.goZ(-13.8); b.goX(48.6);
  },
  w3l2: b => {
    b.goX(16).goZ(-1.2).use('green'); b.goZ(2.4).time(9); b.goZ(0).goX(12.2).goZ(-1.2).use('blue'); b.goZ(2.4).time(16); b.goZ(0).goX(8.2).goZ(-1.2).use('red');
    b.goZ(0).goX(26).zone(1);
    b.goX(26.6).goZ(2.4); b.until({ mx: 1 }, () => b.s.time > 2 && b.s.time % 2.84 > 2.14 && b.s.time % 2.84 < 2.24, 900, 'rhythm'); b.goZ(0);
    b.goX(58.6); // one unbroken walk: the crusher keeps walking pace
  },
  w3l3: b => {
    b.goX(9).goZ(2.3); b.step({ mx: -1 }); b.until({}, () => b.p.x > 16, 900, 'belt'); b.goZ(0).goX(21.6).zone(1);
    b.goX(27); b.until({ mz: 0.4 }, () => true, 1); b.step({ mz: 1 }); b.until({}, () => b.s.ent('union').p.x < 33.4, 900, 'union arrives'); b.goX(33); b.goZ(0.5); b.step({ mz: 1 }); b.until({}, () => b.s.ent('union').p.x > 45.4, 1500, 'union carries'); b.goX(72.6);
  },
  w4l1: b => {
    b.goZ(2.3).goX(9.5); b.until({ mx: 1 }, () => b.s.ent('cy').p.y >= b.s.ent('mg').p.y - 0.4, 900, 'pass'); b.hopZ(-1, -2.3).settle(4); b.time(0.02); b.goZ(-8.6); b.goX(16.4).zone(1);
    b.goX(26.2); b.until({ mz: -1 }, () => b.s.ent('g1').p.y > 19.98, 900, 'g1'); b.goX(35); b.until({ mz: -1 }, () => b.s.ent('g2').p.x > 46.1, 900, 'g2'); b.goX(50).goZ(-8.8).goX(59);
  },
  w4l2: b => {
    b.goX(2.66).time(9).goZ(-1.6).use('echo1'); b.goZ(0).time(2.5); b.goZ(1.6).goX(8).goZ(0).goX(21).zone(1);
    b.goZ(-2.3); b.until({ mx: 1 }, () => b.s.ent('ac').p.x > 32.9, 900, 'push amber'); b.goZ(0); b.goX(20.4); b.until({ mx: -1 }, () => b.s.tick === 0, 900, 'rewind'); b.goX(52.6, { sprint: true });
  },
  w4l3: b => {
    b.goX(4).goZ(-2.8).time(4).settle();
    for (let i = 0; i < 5; i++) b.hopZ(-1, -5.4 - i * 2.45).settle(3);
    b.hopZ(-1, -19.6); b.goZ(-20.3).time(8).settle();
    for (let i = 0; i < 6; i++) b.hopZ(-1, -22.8 - i * 2.45).settle(3);
    b.hopZ(-1, -39.4).settle(); b.goX(6).goZ(-41.6).settle().zone(1);
    const on = (id: string) => { const e = b.s.ent(id); return e.def.hazardOn!(e, b.s); };
    b.goZ(-39).goX(14.6); b.goZ(-45.2); b.until({ mz: -1 }, () => (b.s.depthTick / 60) % 5 > 3.2, 900, 'green1'); b.goX(18.6);
    b.goZ(-39.3); b.until({ mx: 1 }, () => (b.s.time % 2.4) > 1.55, 900, 'c1'); b.goZ(-41.2); b.goX(23.4);
    b.goZ(-45.2); b.until({ mz: -1 }, () => (b.s.depthTick / 60 + 2) % 5 > 2.5, 900, 'green2'); b.goX(28.4); b.goZ(-39.3);
    b.until({ mx: 1 }, () => { const T = b.s.time; const m = (t: number) => (600 - t) % 3 < 1.9, c = (t: number) => (t + 0.8) % 2.4 < 1.3; for (let k = 0; k < 12; k++) { const t = T + 0.2 + k * 0.04; const x = 28.8 + (t - T - 0.05) * 8; if (Math.abs(x - 31) < 0.5 && m(t)) return false; if (Math.abs(x - 32.6) < 0.5 && c(t)) return false; } for (let t = T + 0.2; t < T + 0.65; t += 0.02) { const x = 28.8 + (t - T - 0.05) * 8; if (Math.abs(x - 31) < 0.6 && m(t)) return false; if (Math.abs(x - 32.6) < 0.6 && c(t)) return false; } return true; }, 3000, 'pair');
    b.goZ(-41.2); void on; b.goX(35, { sprint: true }); b.goX(42.6);
  },
  w5l1: b => {
    b.goZ(-2.2).goX(28).zone(1); b.goZ(0).goX(30).goZ(2.3).time(19); b.goZ(1).goX(26.6).use('echo2'); b.goX(30).goZ(2.3).time(0.3); b.goZ(-1);
    b.until({ mx: 1 }, () => b.s.ent('acr').p.x > 38.9, 600, 'load'); b.until({ mx: -1 }, () => b.p.x < 37.9, 100); 
    b.until({}, () => true, 1); b.goZ(1.4); b.until({ mx: 1 }, () => b.s.ent('elev').p.y > 4.98, 900, 'ride');
    b.goX(37.6); b.goZ(-1); b.until({ mx: 1 }, () => b.s.ent('acr').p.x > 46.9, 900, 'deliver'); b.goZ(1.2).goX(54).goZ(0).goX(70.2);
  },
  w5l2: b => { b.goX(-126.8); },
  w5l3: b => { b.goX(16); b.until({}, () => b.s.ent('recede').r[3] > 3.2, 1500, 'still'); b.until({ mx: 1 }, () => b.s.finished, 300); },
};
