import { AnimationMixer, Group, LoopOnce, MathUtils, Mesh, MeshStandardMaterial, SkinnedMesh, type Material, type AnimationAction, type AnimationClip, type Object3D } from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';

/** Rigged character with cross-faded clips. */
export class Character {
  root = new Group(); model: Object3D; mixer: AnimationMixer; private acts = new Map<string, AnimationAction>(); private cur = ''; private lock = 0; yaw = 0; private squash = 0;
  constructor(src: Object3D, clips: AnimationClip[], private ghost = false) {
    this.model = clone(src); this.root.add(this.model); this.mixer = new AnimationMixer(this.model);
    for (const c of clips) this.acts.set(c.name, this.mixer.clipAction(c));
    for (const n of ['Jump', 'Land', 'Interact', 'Shock']) { const a = this.acts.get(n); if (a) { a.setLoop(LoopOnce, 1); a.clampWhenFinished = true; } }
    this.model.traverse(o => { if (o instanceof Mesh) { o.frustumCulled = false; if (ghost) { o.material = new MeshStandardMaterial({ color: 0x9fe8ff, emissive: 0x37c8ff, emissiveIntensity: 0.9, transparent: true, opacity: 0.42, depthWrite: false }); o.castShadow = false; } } });
    this.play('Idle', 0);
  }
  play(n: string, fade = 0.16, speed = 1) {
    const a = this.acts.get(n); if (!a) return;
    a.timeScale = speed;
    if (this.cur === n) return;
    const p = this.acts.get(this.cur); a.reset(); a.timeScale = speed; a.setEffectiveWeight(1); a.play(); if (p && fade > 0) p.crossFadeTo(a, fade, false); else p?.stop();
    this.cur = n;
  }
  /** Play a one-off gesture and hold it for a moment. */
  gesture(n: string, secs: number, fade = 0.1, speed = 1) { this.cur = this.cur === n ? '' : this.cur; this.play(n, fade, speed); this.lock = secs; }
  get locked() { return this.lock > 0; }
  unlock() { this.lock = 0; }
  bump(k: number) { this.squash = Math.max(this.squash, k); }
  face(yaw: number, dt: number, k = 14) { let d = yaw - this.yaw; d = MathUtils.euclideanModulo(d + Math.PI, Math.PI * 2) - Math.PI; this.yaw += d * (1 - Math.exp(-k * dt)); this.root.rotation.y = this.yaw; }
  update(dt: number, animDt = dt) { this.lock = Math.max(0, this.lock - dt); this.mixer.update(animDt); if (this.squash > 0.001) { this.squash *= Math.exp(-13 * dt); this.model.scale.set(1 + this.squash * 0.5, 1 - this.squash, 1 + this.squash * 0.5); } }
  dispose() { this.model.traverse(o => { if (o instanceof SkinnedMesh) { o.skeleton.dispose(); if (this.ghost) (o.material as Material).dispose(); } }); this.mixer.stopAllAction(); this.mixer.uncacheRoot(this.model); this.root.removeFromParent(); }
}
