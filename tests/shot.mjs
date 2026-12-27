// Screenshot helper: node tests/shot.mjs <out> <levelIndex> <zone> <px,py,pz|-> <quality> [setup js]
import { chromium } from 'playwright';
const [out, lv, zone, pos, q = 'high', js = ''] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); const errs = [];
p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader|GL Driver/i.test(m.text())) errs.push(m.text().slice(0, 400)); }); p.on('pageerror', e => errs.push('PAGE ' + e.message)); p.on('requestfailed', r => errs.push('REQ ' + r.url()));
await p.addInitScript(q => { const P = { low: [0, 0, 'off'], medium: [1, 1, 'smaa'], high: [2, 2, 'smaa'], ultra: [3, 3, 'msaa'] }[q]; localStorage.setItem('project-paradox-v1', JSON.stringify({ v: 1, unlocked: 14, settings: { quality: q, effects: P[0], shadows: P[1], aa: P[2], resolution: 1, adaptive: false } })); }, q);
await p.goto(process.env.URL || 'http://localhost:5173/'); await p.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 90000 });
if (lv !== 'menu') {
  await p.evaluate(async ([lv, zone, pos, js]) => { const g = window.__game; g.manual = true; await g.go(+lv, +zone); if (pos !== '-') { const [x, y, z] = pos.split(',').map(Number); g.sim.player.spawn([x, y, z]); } window.run = (n, i = {}) => { for (let k = 0; k < n; k++) g.frame(1 / 60, { mx: 0, mz: 0, jump: false, jumpHeld: false, interact: false, sprint: false, ...i }); }; const r = g.stage.render; g.stage.render = () => {}; if (js) await eval(`(async()=>{${js}})()`); window.run(50); g.stage.render = r; window.run(1); }, [lv, zone, pos, js]);
  await p.waitForTimeout(600); await p.evaluate(() => window.run(1));
} else { await p.waitForTimeout(3500); }
await p.screenshot({ path: out }); const i = await p.evaluate(() => ({ calls: __game.stage.renderer.info.render.calls, tris: __game.stage.renderer.info.render.triangles, fail: [...__game.assets.failures, ...__game.audio.failures] }));
console.log(out, JSON.stringify(i), errs.length ? '\nERRORS\n' + [...new Set(errs)].slice(0, 6).join('\n') : 'clean'); await b.close();
