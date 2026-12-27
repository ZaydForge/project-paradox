import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, NormalBlending, Points, ShaderMaterial, Vector3 } from 'three';
import type { Theme } from './theme';

/** Ambient motes. Entirely on the GPU, and driven by timeline time, so they drift backwards when time does. */
export class Motes {
  points: Points; mat: ShaderMaterial;
  constructor(t: Theme, density: number) {
    const n = Math.max(1, Math.floor(t.mote.count * density)), p = new Float32Array(n * 3), s = new Float32Array(n);
    for (let i = 0; i < n; i++) { p[i * 3] = Math.random(); p[i * 3 + 1] = Math.random(); p[i * 3 + 2] = Math.random(); s[i] = Math.random(); }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(p, 3)); g.setAttribute('seed', new BufferAttribute(s, 1));
    this.mat = new ShaderMaterial({
      transparent: true, depthWrite: false, blending: t.mote.kind === 1 ? NormalBlending : AdditiveBlending,
      uniforms: { uT: { value: 0 }, uC: { value: new Vector3() }, uCol: { value: new Color(t.mote.color) }, uSize: { value: t.mote.size }, uDrift: { value: new Vector3(...t.mote.drift) }, uPx: { value: 800 }, uKind: { value: t.mote.kind }, uStreak: { value: 0 } },
      vertexShader: `attribute float seed; uniform float uT,uSize,uPx,uStreak; uniform vec3 uC,uDrift; varying float vA,vS;
        void main(){ vec3 box=vec3(44.,20.,30.); vec3 q=position*box+uDrift*uT*(.5+seed)+vec3(sin(uT*.7+seed*40.)*.5,cos(uT*.5+seed*30.)*.4,sin(uT*.6+seed*20.)*.5);
        q=mod(q-uC+box*.5,box)+uC-box*.5; vec4 m=modelViewMatrix*vec4(q,1.); gl_Position=projectionMatrix*m; vS=seed; vec3 e=abs(q-uC)/(box*.5); vA=(1.-smoothstep(.7,1.,max(e.x,max(e.y,e.z))))*smoothstep(1.5,4.,-m.z); gl_PointSize=min(24.,uSize*(.5+seed)*uPx/-m.z); }`,
      fragmentShader: `uniform vec3 uCol; uniform float uKind,uT; varying float vA,vS; void main(){ vec2 p=gl_PointCoord*2.-1.; float a;
        if(uKind>.5){ float r=vS*6.+uT*(vS-.5)*2.; mat2 m=mat2(cos(r),-sin(r),sin(r),cos(r)); p=m*p; p.y/=max(.25,abs(sin(uT*.8+vS*9.))); a=step(max(abs(p.x)*1.5,abs(p.y)*1.15),.8)*.9; }
        else a=exp(-dot(p,p)*3.5)*.8; a*=vA; if(a<.01) discard; gl_FragColor=vec4(uCol,a); #include <colorspace_fragment> }`.replace('discard; gl', 'discard; gl').replace(' #include', '\n#include').replace('> }', '>\n}'),
    });
    this.points = new Points(g, this.mat); this.points.frustumCulled = false;
  }
  update(t: number, c: Vector3, px: number) { this.mat.uniforms.uT.value = t; this.mat.uniforms.uC.value.copy(c); this.mat.uniforms.uPx.value = px; }
  dispose() { this.points.geometry.dispose(); this.mat.dispose(); }
}

/** Fixed pool for one-off bursts. No allocation after construction. */
export class Bursts {
  static N = 360; points: Points;
  private pos = new Float32Array(Bursts.N * 3); private vel = new Float32Array(Bursts.N * 3); private life = new Float32Array(Bursts.N); private dur = new Float32Array(Bursts.N); private grav = new Float32Array(Bursts.N);
  private col = new Float32Array(Bursts.N * 3); private size = new Float32Array(Bursts.N); private a = new Float32Array(Bursts.N); private head = 0; private c = new Color(); private live = 0;
  constructor() {
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(this.pos, 3)); g.setAttribute('col', new BufferAttribute(this.col, 3)); g.setAttribute('size', new BufferAttribute(this.size, 1)); g.setAttribute('alpha', new BufferAttribute(this.a, 1));
    const m = new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uPx: { value: 800 } }, vertexShader: `attribute vec3 col; attribute float size,alpha; uniform float uPx; varying vec3 vC; varying float vA; void main(){ vC=col; vA=alpha; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=alpha>0.?size*uPx/-m.z:0.; }`, fragmentShader: `varying vec3 vC; varying float vA; void main(){ vec2 p=gl_PointCoord*2.-1.; float a=smoothstep(1.,.55,length(p))*vA; if(a<.01) discard; gl_FragColor=vec4(vC,a);\n#include <colorspace_fragment>\n}` });
    this.points = new Points(g, m); this.points.frustumCulled = false;
  }
  emit(p: { x: number; y: number; z: number }, n: number, color: number, o: { speed?: number; up?: number; size?: number; life?: number; grav?: number; spread?: number; flat?: boolean } = {}) {
    this.c.set(color);
    for (let i = 0; i < n; i++) {
      const k = this.head = (this.head + 1) % Bursts.N, a = Math.random() * 6.283, e = o.flat ? 0.1 : Math.random() * 2 - 1, r = Math.sqrt(Math.max(0, 1 - e * e)), s = (o.speed ?? 3) * (0.4 + Math.random() * 0.8), sp = o.spread ?? 0.15;
      this.pos[k * 3] = p.x + (Math.random() - 0.5) * sp; this.pos[k * 3 + 1] = p.y + (Math.random() - 0.5) * sp; this.pos[k * 3 + 2] = p.z + (Math.random() - 0.5) * sp;
      this.vel[k * 3] = Math.cos(a) * r * s; this.vel[k * 3 + 1] = e * s + (o.up ?? 0); this.vel[k * 3 + 2] = Math.sin(a) * r * s;
      this.life[k] = this.dur[k] = (o.life ?? 0.7) * (0.6 + Math.random() * 0.7); this.grav[k] = o.grav ?? 6; this.size[k] = (o.size ?? 0.14) * (0.6 + Math.random() * 0.8); const v = 0.8 + Math.random() * 0.4; this.col.set([this.c.r * v, this.c.g * v, this.c.b * v], k * 3);
    }
    this.live = 1; const g = this.points.geometry; g.attributes.col.needsUpdate = g.attributes.size.needsUpdate = true;
  }
  update(dt: number, px: number) {
    if (!this.live) return; let any = 0;
    for (let k = 0; k < Bursts.N; k++) { if (this.life[k] <= 0) { this.a[k] = 0; continue; } any = 1; this.life[k] -= dt; this.vel[k * 3 + 1] -= this.grav[k] * dt; const d = 1 - 1.6 * dt; for (let j = 0; j < 3; j++) { this.vel[k * 3 + j] *= d; this.pos[k * 3 + j] += this.vel[k * 3 + j] * dt; } this.a[k] = Math.max(0, Math.min(1, this.life[k] / this.dur[k] * 1.6)); }
    this.live = any; const g = this.points.geometry; g.attributes.position.needsUpdate = g.attributes.alpha.needsUpdate = true; (this.points.material as ShaderMaterial).uniforms.uPx.value = px;
  }
}
