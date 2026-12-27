import { BloomEffect, Effect, EffectAttribute, EffectComposer, EffectPass, RenderPass, SMAAEffect, ToneMappingEffect, ToneMappingMode, BlendFunction } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import { HalfFloatType, Uniform, type PerspectiveCamera, type Scene, type WebGLRenderer } from 'three';

/** Everything that tells the eye what time is doing: fringe when moving, stillness when frozen. */
class TimeEffect extends Effect {
  constructor() {
    super('TimeEffect', `uniform float uFlow; uniform float uFreeze; uniform float uFlash; uniform float uVig;
      void mainImage(const in vec4 c, const in vec2 uv, out vec4 o){
        vec2 d=uv-.5; float r2=dot(d,d); vec2 off=d*r2*uFlow*.03; vec3 k=c.rgb;
        k.r=texture2D(inputBuffer,uv+off).r; k.b=texture2D(inputBuffer,uv-off).b;
        float l=dot(k,vec3(.299,.587,.114)); float edge=smoothstep(.08,.5,r2*1.6);
        k=mix(k,vec3(l)*vec3(.94,1.,1.06),uFreeze*.34*edge+uFreeze*.05);
        k=mix(k,k*vec3(1.09,.97,1.03),clamp(-uFlow,0.,1.)*.5);
        k*=1.-uVig*smoothstep(.12,.62,r2*1.25);
        k+=uFlash; o=vec4(k,c.a); }`, { attributes: EffectAttribute.CONVOLUTION, blendFunction: BlendFunction.NORMAL, uniforms: new Map([['uFlow', new Uniform(0)], ['uFreeze', new Uniform(0)], ['uFlash', new Uniform(0)], ['uVig', new Uniform(0.34)]]) });
  }
}
export interface PostOpts { effects: number; aa: 'off' | 'smaa' | 'msaa'; bloom: number; timeFx: boolean }
export class Post {
  composer: EffectComposer; time = new TimeEffect(); bloom: BloomEffect; ao: any = null; private flow = 0; private freeze = 0; flash = 0;
  constructor(r: WebGLRenderer, scene: Scene, cam: PerspectiveCamera, private o: PostOpts) {
    this.composer = new EffectComposer(r, { frameBufferType: HalfFloatType, multisampling: o.aa === 'msaa' ? 4 : 0 });
    this.composer.addPass(new RenderPass(scene, cam));
    if (o.effects >= 2) {
      this.ao = new N8AOPostPass(scene, cam); const c = this.ao.configuration; c.aoRadius = 1.3; c.distanceFalloff = 1; c.intensity = 2.2; c.halfRes = o.effects < 3; c.gammaCorrection = false; this.ao.setQualityMode(o.effects >= 3 ? 'Medium' : 'Low'); this.composer.addPass(this.ao);
    }
    this.bloom = new BloomEffect({ intensity: o.bloom, luminanceThreshold: 0.92, luminanceSmoothing: 0.25, mipmapBlur: true, radius: 0.72, levels: o.effects >= 2 ? 7 : 5 });
    this.composer.addPass(new EffectPass(cam, this.time, this.bloom, new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC })));
    if (o.aa === 'smaa') this.composer.addPass(new EffectPass(cam, new SMAAEffect()));
  }
  update(dt: number, dir: number, frozen: boolean) {
    const k = 1 - Math.exp(-7 * dt), fx = this.o.timeFx ? 1 : 0; this.flow += (dir * fx - this.flow) * k; this.freeze += ((frozen ? fx : 0) - this.freeze) * (1 - Math.exp(-4 * dt)); this.flash *= Math.exp(-6 * dt);
    const u = this.time.uniforms; u.get('uFlow')!.value = this.flow; u.get('uFreeze')!.value = this.freeze; u.get('uFlash')!.value = this.flash;
  }
  dispose() { this.composer.dispose(); }
}
