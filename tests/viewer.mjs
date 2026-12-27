// Close-up line-up of characters and props, rendered with the game's own materials.
import { chromium } from 'playwright';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1600, height: 800 } }); p.on('pageerror', e => console.log(e.message));
await p.addInitScript(() => localStorage.setItem('project-paradox-v1', JSON.stringify({ v: 1, unlocked: 14, settings: { quality: 'high', effects: 2, shadows: 2, aa: 'smaa', adaptive: false } })));
await p.goto('http://localhost:5173/'); await p.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 90000 });
const mode = process.argv[3];
await p.evaluate(async mode => {
  const g = __game; g.manual = true; document.getElementById('ui').style.display = 'none'; const { Character } = await import('/src/render/character.ts'); const S = g.stage, P = g.sim.player.p.clone(); g.hero.root.visible = false; g.admin.root.visible = false; const y = P.y - 0.79; const sub = await g.assets.kit('subject');
  const place = (o, x, z = 0, ry = 0) => { o.position.set(P.x + x, y, P.z + z); o.rotation.y = ry; S.scene.add(o); };
  if (mode === 'npc') { let i = 0; for (const [n, clip, t] of [['subject', 'Idle', 0.3], ['npc_intern', 'Wave', 0.4], ['npc_janitor', 'Idle', 0], ['npc_office', 'Talk', 0.5], ['npc_banker', 'Talk', 1.2], ['npc_waiting', 'Idle', 0], ['npc_clerk', 'Idle', 1], ['npc_gary', 'Celebrate', 0.2]]) { const k = await g.assets.kit(n), c = new Character(k.root, sub.clips); c.play(clip, 0); c.mixer.setTime(t); place(c.root, -4.2 + 1.2 * i++, 0, 0.12); } S.camera.position.set(P.x, y + 1.35, P.z + 8.6); S.camera.fov = 34; S.camera.lookAt(P.x, y + 0.85, P.z); }
  if (mode === 'anim') { let i = 0; for (const [clip, t] of [['Idle', 0.2], ['Walk', 0.12], ['Run', 0.1], ['Run', 0.33], ['Jump', 0.45], ['Fall', 0.2], ['Push', 0.2], ['Shock', 0.4], ['Celebrate', 0.18]]) { const c = new Character(sub.root, sub.clips); c.play(clip, 0); c.mixer.setTime(t); place(c.root, -4.4 + 1.1 * i++, 0, 0.9); } S.camera.position.set(P.x, y + 1.35, P.z + 8.6); S.camera.fov = 34; S.camera.lookAt(P.x, y + 0.85, P.z); }
  if (mode === 'props') { const sh = await g.assets.kit('shared'); let i = 0; for (const n of ['lever', 'button', 'checkpoint', 'file', 'door', 'exit', 'trophy', 'echopad', 'admin', 'crate_cyan', 'crate_amber']) { const o = sh.nodes.get(n).clone(); place(o, -7.4 + [0, 1.2, 2.3, 3.2, 4.7, 7.6, 10.1, 11.4, 13.1, 14.4, 15.7][i++], 0, 0.3); if (/file|crate|admin/.test(n)) o.position.y += 0.7; } S.camera.position.set(P.x + 0.8, y + 2, P.z + 12.5); S.camera.fov = 38; S.camera.lookAt(P.x + 0.8, y + 1.2, P.z); }
  S.camera.updateProjectionMatrix(); g.hero.root.position.copy(P); S.follow(P, -14, 0); for (let k = 0; k < 2; k++) S.render(0.016);
}, mode); await p.screenshot({ path: process.argv[2] }); await b.close();
