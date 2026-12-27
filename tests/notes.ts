import type { Bot } from './bot';
/** A route to every hidden note: [starting puzzle, player input]. */
export const NOTES: Record<string, [number, (b: Bot) => void]> = {
  w1l1: [1, b => { b.goX(27.1).goZ(-7); }],
  w1l2: [1, b => { b.goZ(1.5).goX(28).hopX(30.5, 1, { sprint: true }).goX(39).goZ(2.4); }],
  w1l3: [1, b => { b.goX(35.6).goZ(-0.6).use('dontpress'); b.until({ mx: 1 }, () => b.p.y < -7, 400, 'fall'); b.until({}, () => b.s.player.grounded, 200); b.goZ(2.6).goX(30.4); }],
  w2l1: [0, b => { const s = b.s; b.goZ(-1.8); b.until({ mx: 1 }, () => s.time > 4.45, 900, 'chimney'); b.goZ(0.4).goX(5.4).hopX(5.4, 1); b.goX(11); b.goZ(-1.4 + s.ent('b1').p.z); b.until({ mx: 1 }, () => s.ent('b1').p.z > 9.4 && s.time > 8, 900, 'ride out'); b.goZ(12.4); b.goX(11).hopZ(1).goZ(14.6); }],
  w2l2: [0, b => { b.goX(17).goZ(-1.4).use('vlever'); b.goZ(2).time(9); b.goZ(0).goX(4).goZ(-10.4); b.goX(2); }],
  w2l3: [0, b => { b.goX(7.8); b.until({}, () => b.p.y < -5, 200, 'drop'); b.settle(10).goZ(2.8).goX(2.4); }],
  w3l1: [0, b => { b.goX(16).goZ(-8.8).goX(13.6); }],
  w3l2: [1, b => { b.goX(26.6).goZ(2.4); b.until({ mx: 1 }, () => b.s.time > 2 && b.s.time % 2.84 > 2.14 && b.s.time % 2.84 < 2.24, 900, 'rhythm'); b.goZ(0).goX(51.6).goZ(2.6); }],
  w3l3: [1, b => { b.goX(27); b.step({ mz: 1 }); b.until({}, () => b.s.ent('union').p.x < 33.4, 900); b.goX(33).goZ(0.5); b.step({ mz: 1 }); b.until({}, () => b.s.ent('union').p.x > 45.4, 1500); b.goX(71).goZ(-2.4); }],
  w4l1: [1, b => { b.goX(26.2); b.until({ mz: -1 }, () => b.s.ent('g1').p.y > 19.98, 900); b.goX(30.6).goZ(-6); }],
  w4l2: [1, b => { b.goZ(-2.3); b.until({ mx: 1 }, () => b.s.ent('ac').p.x > 32.9, 900); b.goZ(0).goX(20.4); b.until({ mx: -1 }, () => b.s.tick === 0, 900); b.goX(48, { sprint: true }).goZ(2.6); }],
  // Reached from the first puzzle, across the second checkpoint: the case that used to fail.
  w4l3: [0, b => { b.goX(4).goZ(-2.8).time(4).settle(); for (let i = 0; i < 5; i++) b.hopZ(-1, -5.4 - i * 2.45).settle(3); b.hopZ(-1, -19.6); b.goZ(-20.3).time(8).settle(); for (let i = 0; i < 6; i++) b.hopZ(-1, -22.8 - i * 2.45).settle(3); b.hopZ(-1, -39.4).settle(); b.zone(1); b.goZ(-44.4).goX(-0.3); }],
  w5l1: [1, b => { b.goZ(0).goX(30).goZ(2.3).time(19); b.goZ(1).goX(26.6).use('echo2'); b.goX(30).goZ(2.3).time(0.3); b.goZ(-1); b.until({ mx: 1 }, () => b.s.ent('acr').p.x > 38.9, 600); b.until({ mx: -1 }, () => b.p.x < 37.9, 100); b.goZ(1.4); b.until({ mx: 1 }, () => b.s.ent('elev').p.y > 4.98, 900); b.goX(37.6); b.goZ(-1); b.until({ mx: 1 }, () => b.s.ent('acr').p.x > 46.9, 900); b.goZ(1.2).goX(54).goZ(0).goX(69).goZ(-2.6).goX(70.6); }],
  w5l2: [0, b => { b.goX(-116).goZ(2.7).goX(-118); }],
  w5l3: [0, b => { b.goZ(4.5).goX(-11.6); }],
};
