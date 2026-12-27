import './ui/style.css';
import { Game } from './game';

const msg = document.getElementById('bootmsg')!, boot = document.getElementById('boot')!;
const game = new Game(document.getElementById('view') as HTMLCanvasElement);
(window as any).__game = game;
game.boot((p, t) => { (boot.querySelector('.bar i') as HTMLElement).style.width = `${p * 100}%`; if (t) msg.textContent = t; })
  .then(() => boot.remove())
  .catch(e => { console.error(e); msg.textContent = /webgl/i.test(String(e)) ? 'This browser has WebGL turned off, and the Continuum needs it. Enable hardware acceleration, then reload.' : 'The Continuum could not load. Reload the page to try again.'; });
