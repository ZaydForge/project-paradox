import { chromium } from 'playwright';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', e => console.log(e.message));
await p.addInitScript(() => localStorage.setItem('project-paradox-v1', JSON.stringify({ v: 1, unlocked: 7, last: 'w3l2', done: ['w1l1'], secrets: ['s_w1l1', 's_w2l1'], achievements: ['fake', 'first'], best: { w1l1: 61, w1l2: 84 }, settings: { quality: 'medium', adaptive: false } })));
await p.goto('http://localhost:5173/'); await p.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 90000 }); await p.waitForTimeout(2500); await p.screenshot({ path: '/tmp/s/u1.png' });
for (const [n, t] of [['u2', 'Select level'], ['u3', 'Settings'], ['u4', 'Notes from 46 (2/15)'], ['u5', 'Achievements (2/21)']]) { await p.getByRole('button', { name: t, exact: true }).first().click(); await p.waitForTimeout(500); await p.screenshot({ path: `/tmp/s/${n}.png` }); await p.keyboard.press('Escape'); await p.waitForTimeout(200); }
await p.evaluate(async () => { __game.save.data.finished = true; __game.ui.menu(false); __game.ui.ending('credits'); }); await p.waitForTimeout(3500); await p.screenshot({ path: '/tmp/s/u6.png' }); await b.close();
