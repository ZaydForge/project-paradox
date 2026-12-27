import type { Input } from './sim/types';
import type { Settings } from './save';

/** Keyboard, mouse and gamepad. Movement is reported on world axes, never camera axes. */
export class Controls {
  private down = new Set<string>(); private hit = new Set<string>(); dx = 0; dy = 0; zoom = 0; locked = false; private padJump = false; private padUse = false; enabled = false; /** Pointer lock belongs to play, not to the menu. */ canLock = true; anyKey: ((code: string) => void) | null = null; onPause: () => void = () => {}; private drag = false; private lockOk = true;
  constructor(private el: HTMLElement, private s: Settings) {
    addEventListener('keydown', e => { if (e.repeat) { if (this.enabled && ['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); return; } this.anyKey?.(e.code); if (e.code === 'Escape' && this.enabled) { this.onPause(); return; } if (this.enabled && !this.canLock && ['Space', 'Enter', 'Tab'].includes(e.code) && (document.activeElement as HTMLElement)?.closest?.('button,input,select')) return; if (this.enabled) { if (['Space', ...(this.canLock ? ['Tab'] : []), 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); this.down.add(e.code); this.hit.add(e.code); } });
    addEventListener('keyup', e => this.down.delete(e.code)); addEventListener('blur', () => { this.down.clear(); if (this.enabled) this.onPause(); });
    el.addEventListener('mousedown', () => { if (!this.enabled) return; this.drag = true; this.lock(); }); addEventListener('mouseup', () => { this.drag = false; });
    addEventListener('mousemove', e => { if (this.enabled && (this.locked || this.drag)) { this.dx += Math.max(-120, Math.min(120, e.movementX)); this.dy += Math.max(-120, Math.min(120, e.movementY)); } });
    addEventListener('wheel', e => { if (this.enabled) this.zoom += Math.sign(e.deltaY); }, { passive: true });
    document.addEventListener('pointerlockchange', () => { const was = this.locked; this.locked = document.pointerLockElement === el; if (was && !this.locked && this.enabled) this.onPause(); }); document.addEventListener('pointerlockerror', () => { this.lockOk = false; });
  }
  lock() { if (!this.lockOk || this.locked || !this.canLock) return; try { const p = this.el.requestPointerLock() as unknown as Promise<void> | undefined; p?.catch?.(() => { /* dragging still works */ }); } catch { this.lockOk = false; } }
  unlock() { if (document.pointerLockElement) document.exitPointerLock(); }
  clear() { this.down.clear(); this.hit.clear(); this.dx = this.dy = 0; }
  pressed(a: string) { return this.hit.has(this.s.keys[a]); }
  code(c: string) { return this.hit.has(c); }
  read(): Input {
    const k = this.s.keys, d = (a: string, alt?: string) => this.down.has(k[a]) || (!!alt && this.down.has(alt)); let mx = Number(d('right', 'ArrowRight')) - Number(d('left', 'ArrowLeft')), mz = Number(d('back', 'ArrowDown')) - Number(d('forward', 'ArrowUp')); let jump = this.hit.has(k.jump), held = this.down.has(k.jump), use = this.hit.has(k.interact), sprint = d('sprint', 'ShiftRight');
    const p = navigator.getGamepads?.().find(g => g && g.connected); if (p) { const x = p.axes[0] ?? 0, y = p.axes[1] ?? 0; if (Math.abs(x) > 0.35) mx = Math.sign(x); if (Math.abs(y) > 0.35) mz = Math.sign(y); if (Math.abs(p.axes[2] ?? 0) > 0.15) this.dx += p.axes[2] * 14; if (Math.abs(p.axes[3] ?? 0) > 0.15) this.dy += p.axes[3] * 9; const a = !!p.buttons[0]?.pressed, b = !!p.buttons[2]?.pressed; if (a && !this.padJump) jump = true; held ||= a; if (b && !this.padUse) use = true; this.padJump = a; this.padUse = b; sprint ||= !!p.buttons[7]?.pressed || !!p.buttons[1]?.pressed; }
    return { mx, mz, jump, jumpHeld: held, interact: use, sprint };
  }
  /** Edge-triggered keys are consumed once per rendered frame. */
  endFrame() { this.hit.clear(); }
}
