import RAPIER from '@dimforge/rapier3d-compat';
import { LEVELS } from '../src/levels';
import { Sim } from '../src/sim/sim';
import { emptyInput } from '../src/sim/types';
import { Bot } from './bot';
import { NOTES } from './notes';
import { SOLUTIONS } from './solutions';

const only = process.argv.slice(2);
let bad = 0;
const ok = (name: string, pass: boolean, info = '') => { if (!pass) bad++; console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${info ? '  ' + info : ''}`); };
const warn = console.warn; console.warn = (...a: any[]) => { if (!String(a[0]).includes('deprecated')) warn(...a); };
await RAPIER.init();
console.warn = warn;

if (!only.length) {
  console.log('\n— Timeline engine');
  const make = (id: string, zone = 0) => new Sim(LEVELS.find(l => l.id === id)!.build(), zone);
  const snap = (s: Sim) => s.active.map(e => [e.id, ...e.s, e.p.x, e.p.y, e.p.z, e.q.x, e.q.y, e.q.z, e.q.w].join()).join('|');
  const inp = (mx: number, mz = 0) => ({ ...emptyInput(), mx, mz });
  {
    // Record every state of a real rigid-body collapse, rewind to the start, compare each tick.
    const s = make('w2l1', 1); const rec: string[] = []; s.player.kinematicTest = true;
    while (s.tick > 0) s.step(inp(-1));
    rec[0] = snap(s); for (let i = 1; i <= 420; i++) { s.step(inp(1)); rec[s.tick] = snap(s); if (!s.player.alive) break; }
    const end = s.tick; let same = true; while (s.tick > 0) { s.step(inp(-1)); if (snap(s) !== rec[s.tick]) { same = false; break; } }
    ok('reverse restores every recorded tick exactly', same && end > 100, `${end} ticks, 10 rigid bodies`);
    let same2 = true; for (let i = 0; i < end; i++) { s.step(inp(1)); if (snap(s) !== rec[s.tick]) { same2 = false; break; } if (!s.player.alive) break; }
    ok('replay after rewind matches the original', same2);
    const a = snap(s); for (let i = 0; i < 300; i++) s.step(inp(0)); ok('standing still freezes the world', snap(s) === a);
    for (let i = 0; i < 60; i++) s.step(inp(0, i < 30 ? 1 : -1)); ok('depth movement freezes the world', snap(s) === a);
    s.dispose();
  }
  {
    const run = () => { const s = make('w1l2', 1); for (let i = 0; i < 260; i++) s.step(inp(i % 90 < 60 ? 1 : -1)); const r = snap(s); s.dispose(); return r; };
    ok('two identical runs give identical worlds', run() === run());
  }
  {
    const s = make('w4l2', 1); const b = new Bot(s);
    b.goZ(2.3).goX(28); const x1 = s.ent('cc').p.x; b.goX(20.4); b.until({ mx: -1 }, () => s.tick === 0);
    ok('pushed cyan crate is un-pushed by rewinding', x1 > 27 && Math.abs(s.ent('cc').p.x - 24.6) < 0.02, `${x1.toFixed(2)} → ${s.ent('cc').p.x.toFixed(2)}`);
    b.goZ(-2.3).goX(28); const x2 = s.ent('ac').p.x; b.goX(20.4); ok('amber crate keeps its place', Math.abs(s.ent('ac').p.x - x2) < 0.1, x2.toFixed(2)); s.dispose();
  }
  {
    const s = make('w2l2'); const b = new Bot(s); b.goX(17).goZ(-1.4).use('vlever'); const on = s.on('vlever'); b.goZ(0).goX(10);
    ok('rewinding past an event erases it', on && !s.on('vlever')); s.dispose();
  }
  {
    const s = make('w1l1'); let hi = 0, y0 = 0; const b = new Bot(s); b.settle(20); y0 = b.p.y; b.step({ jump: true, jumpHeld: true });
    for (let i = 0; i < 60; i++) { b.step({ jumpHeld: true }); hi = Math.max(hi, b.p.y - y0); }
    ok('jump height', hi > 1.7 && hi < 2.1, `${hi.toFixed(2)} m`); ok('player lands and rests', s.player.grounded && Math.abs(b.p.y - y0) < 0.01);
    const x = b.p.x; for (let i = 0; i < 60; i++) b.step({ mx: 1 }); const v = b.p.x - x; const x3 = b.p.x; b.settle(20); ok('no sliding after stop', b.p.x - x3 < 0.25, `walk ${v.toFixed(2)} m/s, stop in ${(b.p.x - x3).toFixed(2)} m`);
    s.reset(); s.step(inp(0)); ok('reset returns to checkpoint', Math.abs(b.p.x) < 0.01 && s.tick === 0); s.dispose();
  }
}

console.log('\n— Intended solutions');
for (const l of LEVELS) {
  if (only.length && !only.includes(l.id)) continue;
  const s = new Sim(l.build()); const b = new Bot(s); let err = '';
  try { SOLUTIONS[l.id](b); if (!s.finished) b.fail('level not finished'); } catch (e: any) { err = e.message; }
  ok(`${l.id} ${l.title}`, !err, err || `${(b.frames / 60).toFixed(1)} s, ${s.deaths} deaths`); s.dispose();
}

if (!only.length || only.includes('notes')) {
  console.log('\n— Hidden notes');
  for (const l of LEVELS) { const [z, f] = NOTES[l.id], s = new Sim(l.build(), z), b = new Bot(s); let err = ''; try { f(b); b.settle(3); if (!s.secrets.has(`s_${l.id}`)) b.fail('note not taken'); } catch (e: any) { err = e.message; } ok(`note in ${l.id}`, !err, err); s.dispose(); }
}

if (!only.length || only.includes('naive')) {
  console.log('\n— Shortcut hunt: bots that rush, hop and wander must not finish');
  for (const l of LEVELS) {
    const res: string[] = [];
    for (let k = 0; k < 7; k++) {
      const def = l.build();
      for (let z = 0; z < def.zones.length; z++) {
        const s = new Sim(l.build(), z); let seed = k * 977 + z * 31 + 5; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        let mz = 0, mx = 1; let t = 0;
        for (t = 0; t < 60 * 50 && !s.finished && s.zone === z; t++) {
          if (k >= 2 && t % 40 === 0) { mz = R() < 0.5 ? 0 : R() < 0.5 ? -1 : 1; if (k >= 5) mx = R() < 0.2 ? -1 : 1; }
          s.step({ mx, mz, sprint: k % 2 === 1, jump: k > 0 && t % 25 === 0, jumpHeld: true, interact: k > 3 && t % 50 === 0 }); s.events.length = 0;
        }
        if (s.finished || s.zone !== z) res.push(`z${z}/bot${k}@${(t / 60).toFixed(0)}s`);
        s.dispose();
      }
    }
    console.log(`${res.length ? 'NOTE' : 'PASS'}  ${l.id}  ${res.join(' ')}`);
  }
}
console.log(bad ? `\n${bad} failure(s)` : '\nAll checks passed');
process.exit(bad ? 1 : 0);
