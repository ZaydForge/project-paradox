import RAPIER from '@dimforge/rapier3d-compat';
import { LEVELS } from '../src/levels';
import { Sim } from '../src/sim/sim';
await RAPIER.init();
for (const l of LEVELS) for (let z = 0; z < l.build().zones.length; z++) {
  const s = new Sim(l.build(), z); s.player.kinematicTest = false; const t = performance.now(); let worst = 0;
  for (let i = 0; i < 1200; i++) { const a = performance.now(); s.step({ mx: i % 400 < 260 ? 1 : -1, mz: 0, jump: i % 90 === 0, jumpHeld: true, interact: false, sprint: false }); s.events.length = 0; if (i > 60) worst = Math.max(worst, performance.now() - a); }
  console.log(`${l.id} zone ${z}: ${((performance.now() - t) / 1200).toFixed(3)} ms/step, worst ${worst.toFixed(1)} ms`); s.dispose();
}
