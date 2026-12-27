export interface Settings {
  quality: 'low' | 'medium' | 'high' | 'ultra' | 'custom'; effects: number; shadows: number; aa: 'off' | 'smaa' | 'msaa'; resolution: number; adaptive: boolean; fps: boolean; timeFx: boolean;
  master: number; music: number; sfx: number; voice: number; mono: boolean; subtitles: boolean; bigText: boolean; soundCaptions: boolean;
  sens: number; invertY: boolean; shake: boolean; keys: Record<string, string>;
}
export const DEFAULT_KEYS = { right: 'KeyD', left: 'KeyA', forward: 'KeyW', back: 'KeyS', jump: 'Space', interact: 'KeyE', sprint: 'ShiftLeft', reset: 'KeyR', hint: 'KeyH' };
export const PRESETS: Record<string, Partial<Settings>> = {
  low: { effects: 0, shadows: 0, aa: 'off', resolution: 0.8 }, medium: { effects: 1, shadows: 1, aa: 'smaa', resolution: 1 }, high: { effects: 2, shadows: 2, aa: 'smaa', resolution: 1 }, ultra: { effects: 3, shadows: 3, aa: 'msaa', resolution: 1 },
};
export interface SaveData { v: 1; unlocked: number; done: string[]; secrets: string[]; achievements: string[]; best: Record<string, number>; stats: { deaths: number; time: number; rewound: number; forward: number; still: number; left: number; jumps: number }; last: string; finished: boolean; settings: Settings }
const KEY = 'project-paradox-v1';
const fresh = (): SaveData => ({
  v: 1, unlocked: 0, done: [], secrets: [], achievements: [], best: {}, stats: { deaths: 0, time: 0, rewound: 0, forward: 0, still: 0, left: 0, jumps: 0 }, last: '', finished: false,
  settings: { quality: 'medium', effects: 1, shadows: 1, aa: 'smaa', resolution: 1, adaptive: true, fps: false, timeFx: true, master: 0.8, music: 0.55, sfx: 0.8, voice: 1, mono: false, subtitles: true, bigText: false, soundCaptions: false, sens: 1, invertY: false, shake: true, keys: { ...DEFAULT_KEYS } },
});
export class Save {
  data: SaveData; ok = true;
  constructor() {
    const f = fresh();
    try { const r = localStorage.getItem(KEY); if (r) { const d = JSON.parse(r); this.data = { ...f, ...d, stats: { ...f.stats, ...d.stats }, settings: { ...f.settings, ...d.settings, keys: { ...DEFAULT_KEYS, ...d.settings?.keys } } }; return; } } catch { this.ok = false; }
    this.data = f;
  }
  write() { try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch { this.ok = false; } }
  wipe() { const s = this.data.settings; this.data = fresh(); this.data.settings = s; this.write(); }
}
