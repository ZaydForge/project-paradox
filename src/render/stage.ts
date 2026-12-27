import { ACESFilmicToneMapping, BackSide, Color, DirectionalLight, Fog, HemisphereLight, Mesh, NoToneMapping, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, ShaderMaterial, SphereGeometry, SRGBColorSpace, Vector2, Vector3, WebGLRenderer, type Texture } from 'three';
import { Post } from './post';
import type { Theme } from './theme';
import type { Settings } from '../save';

const NOISE = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}`;

export class Stage {
  renderer: WebGLRenderer; scene = new Scene(); camera = new PerspectiveCamera(50, 1, 0.15, 420);
  sun = new DirectionalLight(0xffffff, 3); hemi = new HemisphereLight(0xffffff, 0x888888, 1);
  sky: Mesh; skyMat: ShaderMaterial; haze: Mesh; hazeMat: ShaderMaterial;
  post: Post | null = null; private env: Texture | null = null; private theme!: Theme; scale = 1; size = new Vector2(1, 1); private envRT: any = null;
  constructor(canvas: HTMLCanvasElement, private settings: Settings) {
    this.renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    this.renderer.outputColorSpace = SRGBColorSpace; this.renderer.shadowMap.type = PCFShadowMap; this.renderer.info.autoReset = false;
    this.skyMat = new ShaderMaterial({
      side: BackSide, depthWrite: false, fog: false, toneMapped: true,
      uniforms: { a: { value: new Color() }, b: { value: new Color() }, c: { value: new Color() }, sun: { value: new Color() }, dir: { value: new Vector3() }, uT: { value: 0 }, cl: { value: 0 }, st: { value: 0 }, au: { value: 0 }, cc: { value: new Color() } },
      vertexShader: 'varying vec3 vP; void main(){ vP=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
      fragmentShader: `varying vec3 vP; uniform vec3 a,b,c,sun,dir,cc; uniform float uT,cl,st,au; ${NOISE}
        void main(){ vec3 d=normalize(vP); float y=d.y; vec3 k=mix(b,a,smoothstep(.02,.62,y)); k=mix(c,k,smoothstep(-.12,.2,y)); float s=max(dot(d,normalize(dir)),0.); k+=sun*(pow(s,900.)*5.+pow(s,24.)*.2+pow(s,5.)*.1);
          if(cl>0.){ vec2 p=d.xz/(abs(y)+.12); float n=fbm(p*1.1+uT*.006); float m=smoothstep(.46,.78,n)*smoothstep(.0,.16,y)*cl; k=mix(k,cc*(.86+.3*fbm(p*2.4)),m*.8); }
          if(st>0.){ vec2 p=vec2(atan(d.x,d.z)*22.,y*36.); vec2 i=floor(p); float r=h21(i); vec2 q=fract(p)-.5-(vec2(h21(i+3.1),h21(i+7.7))-.5)*.7; float tw=.6+.4*sin(uT*(1.+r*2.)+r*50.); k+=st*smoothstep(.09,.0,length(q))*step(.72,r)*tw*smoothstep(-.05,.35,y)*vec3(.9,.93,1.1); }
          if(au>0.){ float t=uT*.05; float x=atan(d.x,d.z)*2.6; float n=fbm(vec2(x*1.4+t,y*2.-t*.6)); float band=exp(-pow((y-.26-.2*n)*5.,2.)); float r=pow(.5+.5*sin(x*9.+n*11.+t*3.),2.); k+=au*band*(.35+.65*r)*mix(vec3(.08,.55,.6),vec3(.62,.16,.72),smoothstep(.15,.55,y+n*.2))*.85; }
          gl_FragColor=vec4(k,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`,
    });
    this.sky = new Mesh(new SphereGeometry(1, 48, 24), this.skyMat); this.sky.frustumCulled = false; this.sky.renderOrder = -10;
    this.hazeMat = new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { col: { value: new Color() }, col2: { value: new Color() }, uT: { value: 0 }, amt: { value: 1 } }, vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `varying vec3 vW; uniform vec3 col,col2; uniform float uT,amt; ${NOISE} void main(){ vec2 p=vW.xz*.045; float n=fbm(p+uT*.02+fbm(p*1.7-uT*.013)); float d=distance(vW.xz,cameraPosition.xz); float a=smoothstep(.22,.72,n)*.92*amt*(1.-smoothstep(120.,210.,d)); gl_FragColor=vec4(mix(col2,col,smoothstep(.3,.8,n)),a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
    this.haze = new Mesh(new PlaneGeometry(460, 460).rotateX(-Math.PI / 2), this.hazeMat); this.haze.frustumCulled = false; this.haze.renderOrder = 5;
    this.scene.add(this.sky, this.haze, this.hemi, this.sun, this.sun.target);
    const sc = this.sun.shadow.camera; sc.left = -21; sc.right = 21; sc.top = 17; sc.bottom = -17; sc.near = 1; sc.far = 90; this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.055;
  }
  setTheme(t: Theme) {
    this.theme = t; this.dir = null; const u = this.skyMat.uniforms; u.a.value.set(t.sky[0]); u.b.value.set(t.sky[1]); u.c.value.set(t.sky[2]); u.sun.value.set(t.sun); u.dir.value.set(...t.sunDir); u.cl.value = t.clouds; u.st.value = t.stars; u.au.value = t.aurora; u.cc.value.set(t.cloudColor);
    this.sun.color.set(t.sun); this.sun.intensity = t.sunI; this.hemi.color.set(t.hemi[0]); this.hemi.groundColor.set(t.hemi[1]); this.hemi.intensity = t.hemi[2];
    this.scene.fog = new Fog(t.fog[0], t.fog[1], t.fog[2]);
    const h = this.hazeMat.uniforms; h.col.value.set(t.cloudColor).lerp(new Color(t.fog[0]), 0.35); h.col2.value.set(t.fog[0]); this.haze.visible = t.clouds > 0;
    const pm = new PMREMGenerator(this.renderer); const s = new Scene(); const m = new Mesh(this.sky.geometry, this.skyMat); s.add(m);
    this.renderer.toneMapping = NoToneMapping; const rt = pm.fromScene(s, 0, 0.1, 10); this.envRT?.dispose(); this.envRT = rt; this.env = rt.texture; this.scene.environment = this.env; this.scene.environmentIntensity = t.env; pm.dispose(); s.remove(m);
    this.apply();
  }
  private dir: [number, number, number] | null = null; private c1 = new Color();
  /** 0 is morning, 1 is dusk. Used by the menu room. */
  setDay(k: number, evening: Theme) {
    const t = this.theme, u = this.skyMat.uniforms, m = (c: Color, a: number, b: number) => c.set(a).lerp(this.c1.set(b), k);
    m(u.a.value, t.sky[0], evening.sky[0]); m(u.b.value, t.sky[1], evening.sky[1]); m(u.c.value, t.sky[2], evening.sky[2]); m(u.sun.value, t.sun, evening.sun); m(u.cc.value, t.cloudColor, evening.cloudColor); u.st.value = evening.stars * k;
    m(this.sun.color, t.sun, evening.sun); this.sun.intensity = t.sunI + (evening.sunI * 0.8 - t.sunI) * k; m(this.hemi.color, t.hemi[0], evening.hemi[0]); m(this.hemi.groundColor, t.hemi[1], evening.hemi[1]); this.hemi.intensity = t.hemi[2] * (1 - 0.35 * k); m((this.scene.fog as Fog).color, t.fog[0], evening.fog[0]); this.scene.environmentIntensity = t.env * (1 - 0.55 * k);
    this.dir = [0.55 - 1.3 * k, 1 - 0.42 * k, 0.72]; u.dir.value.set(...this.dir);
  }
  /** (Re)build everything that depends on graphics settings. */
  apply() {
    const s = this.settings, r = this.renderer; r.toneMappingExposure = this.theme?.exposure ?? 1;
    const on = s.shadows > 0; if (r.shadowMap.enabled !== on) { r.shadowMap.enabled = on; this.scene.traverse(o => { const m = (o as Mesh).material; if (m) for (const q of Array.isArray(m) ? m : [m]) q.needsUpdate = true; }); }
    this.sun.castShadow = on; const sz = [0, 1024, 2048, 4096][s.shadows]; if (on && this.sun.shadow.mapSize.x !== sz) { this.sun.shadow.mapSize.set(sz, sz); this.sun.shadow.map?.dispose(); (this.sun.shadow as any).map = null; }
    this.post?.dispose(); this.post = null;
    if (s.effects > 0) { this.post = new Post(r, this.scene, this.camera, { effects: s.effects, aa: s.aa, bloom: this.theme?.bloom ?? 0.6, timeFx: s.timeFx }); r.toneMapping = NoToneMapping; } else r.toneMapping = ACESFilmicToneMapping;
    this.resize(true);
  }
  resize(force = false) {
    const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio, this.settings.effects >= 3 ? 2 : 1.5) * this.settings.resolution * this.scale;
    if (!force && this.size.x === w && this.size.y === h && Math.abs(this.renderer.getPixelRatio() - pr) < 0.005) return;
    this.size.set(w, h); this.renderer.setPixelRatio(pr); this.renderer.setSize(w, h, false); this.post?.composer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.fov = w / h < 1.4 ? 58 : 50; this.camera.updateProjectionMatrix();
  }
  get pxScale() { return this.renderer.domElement.height / (2 * Math.tan(this.camera.fov * Math.PI / 360)); }
  private snap = new Vector3();
  follow(p: Vector3, killY: number, t: number) {
    const d = this.dir ?? this.theme.sunDir, l = Math.hypot(d[0], d[1], d[2]), q = 42 / (this.sun.shadow.mapSize.x || 1024) * 4;
    this.snap.set(Math.round(p.x / q) * q, Math.round(p.y / q) * q, Math.round(p.z / q) * q); this.sun.target.position.copy(this.snap); this.sun.position.set(this.snap.x + d[0] / l * 42, this.snap.y + d[1] / l * 42, this.snap.z + d[2] / l * 42); this.sun.target.updateMatrixWorld();
    this.haze.position.set(p.x, killY - 1.5, p.z - 30); this.skyMat.uniforms.uT.value = t; this.hazeMat.uniforms.uT.value = t;
  }
  render(dt: number) { this.renderer.info.reset(); if (this.post) this.post.composer.render(dt); else this.renderer.render(this.scene, this.camera); }
}
