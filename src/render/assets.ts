import { Color, DoubleSide, LoadingManager, Mesh, MeshBasicMaterial, MeshStandardMaterial, NoColorSpace, RepeatWrapping, SRGBColorSpace, Texture, TextureLoader, type AnimationClip, type Material, type Object3D } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { MatDef } from './theme';

export const BASE = import.meta.env.BASE_URL;
/** Loads kits on demand and maps their few authored materials onto shared runtime ones. */
export class Assets {
  manager = new LoadingManager();
  private gltf = new GLTFLoader(this.manager).setMeshoptDecoder(MeshoptDecoder);
  private tex = new TextureLoader(this.manager);
  private kits = new Map<string, Promise<{ nodes: Map<string, Object3D>; clips: AnimationClip[]; root: Object3D }>>();
  private textures = new Map<string, Texture>();
  private arch = new Map<string, Material>();
  aniso = 4;
  failures: string[] = [];
  mats: Record<string, Material>;

  constructor() {
    const s = (metalness: number, roughness: number) => new MeshStandardMaterial({ vertexColors: true, metalness, roughness });
    this.mats = {
      matte: s(0, 0.78), gloss: s(0, 0.3), metal: s(0.8, 0.36), glow: glow(0xffffff, 1.7), glow_time: glow(0x37e0ff, 2.2),
      glass: new MeshStandardMaterial({ vertexColors: true, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.38, depthWrite: false }),
    };
    (this.mats.matte as MeshStandardMaterial).side = DoubleSide;
    this.manager.onError = url => this.failures.push(url);
  }

  /** Hosts that refuse binary model files can be given text-wrapped copies: `npm run build:hosted`. */
  private async fetchKit(name: string) {
    if (!import.meta.env.VITE_TEXT_MODELS) return this.gltf.loadAsync(`${BASE}models/${name}.glb`);
    const url = `${BASE}models/${name}.json`, r = await fetch(url); if (!r.ok) { this.failures.push(url); throw new Error(`${url}: ${r.status}`); }
    const bin = atob((await r.json() as { glb: string }).glb), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    return this.gltf.parseAsync(a.buffer, `${BASE}models/`);
  }
  kit(name: string) {
    let p = this.kits.get(name);
    if (!p) {
      p = this.fetchKit(name).then(g => {
        const nodes = new Map<string, Object3D>();
        g.scene.traverse(o => { if (o instanceof Mesh) { const m = o.material as Material; o.material = this.mats[m.name.replace(/\.\d+$/, '')] ?? this.mats.matte; m.dispose(); o.castShadow = true; o.receiveShadow = true; } });
        for (const c of g.scene.children) nodes.set(c.name, c);
        return { nodes, clips: g.animations, root: g.scene };
      });
      this.kits.set(name, p);
    }
    return p;
  }
  /** Drop kits that no upcoming level needs. */
  release(keep: Set<string>) {
    for (const [k, p] of this.kits) if (!keep.has(k)) { this.kits.delete(k); void p.then(({ root }) => root.traverse(o => { if (o instanceof Mesh) o.geometry.dispose(); })); }
  }
  releaseArch(keepWorld: number) {
    for (const [k, m] of this.arch) if (!k.startsWith(`${keepWorld}:`)) { m.dispose(); this.arch.delete(k); }
  }
  texture(name: string, srgb: boolean) {
    let t = this.textures.get(name);
    if (!t) { t = this.tex.load(`${BASE}textures/${name}.webp`); t.wrapS = t.wrapT = RepeatWrapping; t.colorSpace = srgb ? SRGBColorSpace : NoColorSpace; t.anisotropy = this.aniso; this.textures.set(name, t); }
    return t;
  }
  architecture(world: number, name: string, d: MatDef): Material {
    const key = `${world}:${name}`; let m = this.arch.get(key);
    if (!m) {
      const s = new MeshStandardMaterial({ color: d.color, metalness: d.metal ?? 0, roughness: d.tex ? 1 : d.rough ?? 0.8, vertexColors: true });
      if (d.opacity) { s.transparent = true; s.opacity = d.opacity; s.depthWrite = false; }
      if (d.tex) {
        s.map = this.texture(`${d.tex}_a`, true); s.normalMap = this.texture(`${d.tex}_n`, false); s.normalScale.setScalar(0.8);
        // The normal map stores x and y; roughness rides in blue. One texture fewer to sample.
        const rs = (d.rough ?? 0.8) / 0.75;
        s.onBeforeCompile = sh => {
          sh.uniforms.uRs = { value: rs };
          sh.fragmentShader = 'uniform float uRs;\n' + sh.fragmentShader
            .replace('#include <roughnessmap_fragment>', 'vec3 nrTex = texture2D( normalMap, vNormalMapUv ).xyz; float roughnessFactor = clamp( nrTex.z * uRs, 0.05, 1.0 );')
            .replace('#include <normal_fragment_maps>', 'vec3 mapN; mapN.xy = ( nrTex.xy * 2.0 - 1.0 ) * normalScale; mapN.z = sqrt( max( 0.0, 1.0 - dot( mapN.xy, mapN.xy ) ) );\n#ifdef USE_NORMALMAP_TANGENTSPACE\n normal = normalize( tbn * mapN );\n#endif');
        };
        s.customProgramCacheKey = () => 'arch';
      }
      m = s; this.arch.set(key, m);
    }
    return m;
  }
}
export function glow(color: number, k: number) { const m = new MeshBasicMaterial({ vertexColors: true }); m.color = new Color(color).multiplyScalar(k); return m; }
export function flat(color: number, k = 1, o: Record<string, any> = {}) { const m = new MeshBasicMaterial(o); m.color = new Color(color).multiplyScalar(k); return m; }
