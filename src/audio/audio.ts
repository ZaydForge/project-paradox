import sfxMap from '../data/sfx.json';
import musicLen from '../data/music.json';
import voiceIdx from '../data/voice.json';
import type { Settings } from '../save';

const BASE = import.meta.env.BASE_URL, MAP = sfxMap as unknown as Record<string, number[]>;
interface Loop { src: AudioBufferSourceNode; gain: GainNode; pan?: PannerNode }

/** Web Audio engine: one sprite for effects, looping music that reacts to time, lazily decoded voices. */
export class Audio {
  ctx: AudioContext | null = null; private master!: GainNode; private bus!: Record<'music' | 'sfx' | 'voice' | 'amb', GainNode>; private lp!: BiquadFilterNode; private duck!: GainNode;
  private sprite: AudioBuffer | null = null; private song: { name: string; src: AudioBufferSourceNode; g: GainNode } | null = null; private wantSong = ''; private songs = new Map<string, AudioBuffer>();
  private voices = new Map<string, Promise<AudioBuffer | null>>(); private cur: AudioBufferSourceNode | null = null; private an!: AnalyserNode; private anData = new Uint8Array(64) as Uint8Array<ArrayBuffer>; private loops = new Map<string, Loop>(); failures: string[] = [];
  onCaption: (s: string) => void = () => {};
  constructor(private s: Settings) {}
  /** Must be called from a user gesture. */
  async start() {
    if (this.ctx) { void this.ctx.resume(); return; }
    try { this.ctx = new AudioContext({ latencyHint: 'interactive' }); } catch { return; }
    const c = this.ctx, g = (to: AudioNode) => { const n = c.createGain(); n.connect(to); return n; }; const lim = c.createDynamicsCompressor(); lim.threshold.value = -8; lim.ratio.value = 6; lim.release.value = 0.2; lim.connect(c.destination); this.master = g(lim); this.master.channelInterpretation = 'speakers';
    this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 18000; this.lp.connect(this.master); this.duck = g(this.lp); this.an = c.createAnalyser(); this.an.fftSize = 128; this.an.connect(this.master); this.bus = { music: g(this.duck), sfx: g(this.master), voice: g(this.an), amb: g(this.duck) }; this.volumes();
    void c.resume(); this.sprite = await this.load(`${BASE}audio/sfx.mp3`); if (this.wantSong) void this.music(this.wantSong);
  }
  private async load(url: string): Promise<AudioBuffer | null> { try { const r = await fetch(url); if (!r.ok) throw new Error(String(r.status)); return await this.ctx!.decodeAudioData(await r.arrayBuffer()); } catch { this.failures.push(url); return null; } }
  volumes() { if (!this.ctx) return; const t = this.ctx.currentTime, set = (n: GainNode, v: number) => n.gain.setTargetAtTime(v * v, t, 0.05); set(this.master, this.s.master); set(this.bus.music, this.s.music); set(this.bus.sfx, this.s.sfx); set(this.bus.amb, this.s.sfx); set(this.bus.voice, this.s.voice); this.master.channelCount = this.s.mono ? 1 : 2; this.master.channelCountMode = this.s.mono ? 'explicit' : 'max'; }
  private panner(p: { x: number; y: number; z: number }, to: AudioNode) { const n = this.ctx!.createPanner(); n.panningModel = 'equalpower'; n.distanceModel = 'inverse'; n.refDistance = 4; n.rolloffFactor = 1.3; n.positionX.value = p.x; n.positionY.value = p.y; n.positionZ.value = p.z; n.connect(to); return n; }
  play(name: string, o: { vol?: number; rate?: number; at?: { x: number; y: number; z: number } } = {}) {
    if (!this.ctx || !this.sprite) return; const m = MAP[name]; if (!m) return; const s = this.ctx.createBufferSource(); s.buffer = this.sprite; s.playbackRate.value = o.rate ?? 1; const g = this.ctx.createGain(); g.gain.value = o.vol ?? 1; s.connect(g); const p = o.at ? this.panner(o.at, this.bus.sfx) : null; g.connect(p ?? this.bus.sfx); s.start(0, m[0], m[1]); s.onended = () => { g.disconnect(); p?.disconnect(); };
  }
  /** Start, move or stop a named loop. */
  loop(id: string, name: string, vol: number, at?: { x: number; y: number; z: number }, bus: 'sfx' | 'amb' = 'sfx', rate = 1) {
    if (!this.ctx || !this.sprite) return; let l = this.loops.get(id); const t = this.ctx.currentTime;
    if (!l) { if (vol <= 0.001) return; const m = MAP[name], s = this.ctx.createBufferSource(); s.buffer = this.sprite; s.loop = true; s.loopStart = m[0]; s.loopEnd = m[0] + m[1]; const g = this.ctx.createGain(); g.gain.value = 0; s.connect(g); const pan = at ? this.panner(at, this.bus[bus]) : undefined; g.connect(pan ?? this.bus[bus]); s.start(0, m[0]); l = { src: s, gain: g, pan }; this.loops.set(id, l); }
    l.gain.gain.setTargetAtTime(vol, t, 0.06); l.src.playbackRate.setTargetAtTime(rate, t, 0.05); if (at && l.pan) { l.pan.positionX.value = at.x; l.pan.positionY.value = at.y; l.pan.positionZ.value = at.z; }
  }
  clearLoops() { for (const l of this.loops.values()) { l.src.stop(); l.gain.disconnect(); l.pan?.disconnect(); } this.loops.clear(); }
  listener(p: { x: number; y: number; z: number }, f: { x: number; y: number; z: number }) { if (!this.ctx) return; const l = this.ctx.listener; if (l.positionX) { l.positionX.value = p.x; l.positionY.value = p.y; l.positionZ.value = p.z; l.forwardX.value = f.x; l.forwardY.value = f.y; l.forwardZ.value = f.z; } }
  async music(name: string) {
    this.wantSong = name; if (!this.ctx || this.song?.name === name) return; const old = this.song; if (old) { old.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.5); setTimeout(() => { old.src.stop(); old.g.disconnect(); }, 2500); this.song = null; } if (!name) return;
    let b = this.songs.get(name); if (!b) { const q = await this.load(`${BASE}audio/music/${name}.mp3`); if (!q) return; b = q; this.songs.clear(); this.songs.set(name, b); } if (this.wantSong !== name || this.song) return;
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = b; s.loop = true; s.loopStart = 0.5; s.loopEnd = 0.5 + (musicLen as Record<string, number>)[name]; g.gain.value = 0; g.gain.setTargetAtTime(1, this.ctx.currentTime, 0.9); s.connect(g); g.connect(this.bus.music); s.start(); this.song = { name, src: s, g };
  }
  /** The score breathes with time: full when moving, muffled when frozen, sagging in reverse. */
  time(dir: number, playing: boolean) {
    if (!this.ctx) return; const t = this.ctx.currentTime; this.lp.frequency.setTargetAtTime(!playing ? 900 : dir > 0 ? 18000 : dir < 0 ? 2600 : 5200, t, 0.12); this.song?.src.playbackRate.setTargetAtTime(dir < 0 && playing ? 0.94 : 1, t, 0.15);
    this.loop('fwd', 't_fwd', playing && dir > 0 ? 0.32 : 0); this.loop('rev', 't_rev', playing && dir < 0 ? 0.5 : 0);
  }
  /** Cut the music and ambience dead, or let them back in. */
  private hushed = false; hold(on: boolean) { this.hushed = on; if (this.ctx) this.duck.gain.setTargetAtTime(on ? 0 : 1, this.ctx.currentTime, on ? 0.02 : 0.5); }
  private packs = new Map<string, Promise<ArrayBuffer | null>>();
  /** Cut one line out of its world's pack and decode just that. */
  private async clip(id: string): Promise<AudioBuffer | null> {
    const e = (voiceIdx as unknown as Record<string, [string, number, number]>)[id]; if (!e) return null; const url = `${BASE}audio/voice_${e[0]}.mp3`; let p = this.packs.get(e[0]);
    if (!p) { p = fetch(url).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); }).catch(() => { this.failures.push(url); this.packs.delete(e[0]); return null; }); this.packs.set(e[0], p); for (const k of this.packs.keys()) if (this.packs.size > 3 && k !== 'common' && k !== e[0]) this.packs.delete(k); }
    const b = await p; if (!b) return null; try { return await this.ctx!.decodeAudioData(b.slice(e[1], e[1] + e[2])); } catch { return null; }
  }
  preload(ids: string[]) { if (this.ctx) for (const i of ids) void this.voice(i); }
  private voice(id: string) { let p = this.voices.get(id); if (!p) { p = this.clip(id); this.voices.set(id, p); if (this.voices.size > 40) this.voices.delete(this.voices.keys().next().value!); } return p; }
  stopVoice() { if (this.cur) { this.cur.onended = null; try { this.cur.stop(); } catch { /* already stopped */ } this.cur = null; } this.duck?.gain.setTargetAtTime(this.hushed ? 0 : 1, this.ctx!.currentTime, 0.3); }
  /** Returns the spoken length in seconds, or null when silent. */
  async speak(id: string, at?: { x: number; y: number; z: number }): Promise<number | null> {
    if (!this.ctx) return null; const b = await this.voice(id); if (!b) return null; this.stopVoice(); const s = this.ctx.createBufferSource(); s.buffer = b; if (at) { const g = this.ctx.createGain(); g.gain.value = 1.5; s.connect(g); const p = this.panner(at, this.bus.voice); p.refDistance = 7; g.connect(p); } else s.connect(this.bus.voice);
    this.duck.gain.setTargetAtTime(this.hushed ? 0 : 0.42, this.ctx.currentTime, 0.12); s.onended = () => { if (this.cur === s) { this.cur = null; this.duck.gain.setTargetAtTime(this.hushed ? 0 : 1, this.ctx!.currentTime, 0.4); } }; s.start(); this.cur = s; return b.duration;
  }
  get level() { if (!this.ctx || !this.cur) return 0; this.an.getByteFrequencyData(this.anData); let s = 0; for (let i = 2; i < 26; i++) s += this.anData[i]; return Math.min(1, s / 24 / 150); }
  suspend(on: boolean) { if (!this.ctx) return; if (on) void this.ctx.suspend(); else void this.ctx.resume(); }
}
