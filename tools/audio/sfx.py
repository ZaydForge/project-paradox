"""Sound effects and ambiences, synthesised and packed into one sprite."""
import numpy as np, subprocess, json, os
from scipy.signal import butter, sosfilt
SR = 44100; R = np.random.default_rng(7); os.makedirs('public/audio', exist_ok=True)
T = lambda d: np.arange(int(d * SR)) / SR
def F(x, f, k='low', o=2): return sosfilt(butter(o, np.array(f) / (SR / 2), {'low': 'low', 'high': 'high', 'band': 'band'}[k], output='sos'), x)
N = lambda d: R.standard_normal(int(d * SR))
def fade(x, a=0.003, r=0.02): n, m = int(a * SR), int(r * SR); x = x.copy(); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); return x
def sweep(f0, f1, d, k=1.0): t = T(d); f = f0 + (f1 - f0) * (t / d) ** k; return np.sin(2 * np.pi * np.cumsum(f) / SR)
S = {}; loops = {}
def norm(x, p=0.7): return x / (np.abs(x).max() + 1e-9) * p
for i in range(3):
    t = T(0.11); v = 0.9 + 0.1 * i
    S[f'step_tile{i}'] = norm(F(N(0.11), [900 * v, 4200], 'band') * np.exp(-t * 70) + 0.5 * np.sin(2 * np.pi * 170 * v * t) * np.exp(-t * 60), 0.32)
    S[f'step_carpet{i}'] = norm(F(N(0.13), 620 * v) * np.exp(-T(0.13) * 38), 0.3)
    S[f'step_stone{i}'] = norm(F(N(0.12), [400, 2200 * v], 'band') * np.exp(-T(0.12) * 48) + 0.35 * np.sin(2 * np.pi * 110 * v * T(0.12)) * np.exp(-T(0.12) * 40), 0.36)
    S[f'step_metal{i}'] = norm(sum(np.sin(2 * np.pi * f * v * T(0.2)) * np.exp(-T(0.2) * k) for f, k in ((410, 30), (980, 42), (1730, 60))) + 0.4 * F(N(0.2), 2500, 'high') * np.exp(-T(0.2) * 90), 0.26)
S['jump'] = norm(sweep(260, 620, 0.17, 0.6) * np.exp(-T(0.17) * 11) + 0.25 * F(N(0.17), 1500, 'high') * np.exp(-T(0.17) * 26), 0.32)
S['land'] = norm(np.sin(2 * np.pi * (90 * T(0.22) - 90 * T(0.22) ** 2)) * np.exp(-T(0.22) * 20) + 0.5 * F(N(0.22), 1100) * np.exp(-T(0.22) * 32), 0.5)
S['lever'] = norm(np.concatenate([F(N(0.05), [700, 3000], 'band') * np.exp(-T(0.05) * 60), np.zeros(int(0.06 * SR)), F(N(0.18), [300, 2400], 'band') * np.exp(-T(0.18) * 34) + 0.8 * np.sin(2 * np.pi * 140 * T(0.18)) * np.exp(-T(0.18) * 26)]), 0.55)
S['button'] = norm(np.sin(2 * np.pi * 210 * T(0.16)) * np.exp(-T(0.16) * 30) + 0.6 * F(N(0.16), 2600) * np.exp(-T(0.16) * 80), 0.5)
S['undo'] = norm(S['lever'][::-1], 0.4)
S['gate'] = norm((F(N(0.75), [160, 900], 'band') * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 19 * T(0.75)))) * np.sin(np.pi * T(0.75) / 0.75) ** 0.5), 0.36)
S['thud'] = norm(np.sin(2 * np.pi * (58 * T(0.4) - 30 * T(0.4) ** 2)) * np.exp(-T(0.4) * 11) + 0.4 * F(N(0.4), 700) * np.exp(-T(0.4) * 20), 0.7)
bell = lambda f, d, k=3.0: sum(a * np.sin(2 * np.pi * f * r * T(d)) * np.exp(-T(d) * k * q) for r, a, q in ((1, 1, 1), (2.0, 0.5, 1.5), (3.01, 0.22, 2.4), (5.2, 0.12, 4)))
def seq(ns, gap, d, k=3.0):
    x = np.zeros(int((gap * len(ns) + d) * SR))
    for i, n in enumerate(ns): b = bell(440 * 2 ** ((n - 69) / 12), d, k); s = int(i * gap * SR); x[s:s + len(b)] += b
    return x
S['checkpoint'] = norm(seq([77, 83, 84], 0.09, 0.9, 4), 0.4); S['secret'] = norm(seq([72, 77, 83, 84, 89], 0.085, 1.3, 2.6), 0.42); S['finish'] = norm(seq([65, 71, 72, 77, 83, 84, 96], 0.1, 1.8, 2), 0.5); S['achieve'] = norm(seq([79, 84, 88], 0.07, 0.8, 5), 0.4)
S['death'] = norm(sweep(520, 70, 0.5, 0.7) * np.exp(-T(0.5) * 4) + 0.35 * F(N(0.5), 900) * np.exp(-T(0.5) * 9), 0.5)
S['respawn'] = norm(sweep(140, 760, 0.35, 1.6) * T(0.35) / 0.35 * np.exp(-((T(0.35) - 0.3) * 9).clip(0) * 4), 0.26)
S['crumble'] = norm(sum(np.pad(F(N(0.12), [200, 1500], 'band') * np.exp(-T(0.12) * 40) * R.random(), (int(o * SR), int((0.9 - 0.12 - o) * SR) + 8))[: int(0.9 * SR)] for o in np.sort(R.random(26) ** 1.4 * 0.75)), 0.6)
S['echo'] = norm(np.concatenate([S['checkpoint'][::-1][-int(0.5 * SR):], S['checkpoint']]), 0.34)
S['boing'] = norm(np.sin(2 * np.pi * np.cumsum(190 + 90 * np.sin(2 * np.pi * 13 * T(0.6)) * np.exp(-T(0.6) * 5)) / SR) * np.exp(-T(0.6) * 6), 0.45)
def kazoo(f, d): p = f * (1 + 0.012 * np.sin(2 * np.pi * 6 * T(d))); x = np.sign(np.sin(2 * np.pi * np.cumsum(p) / SR)); return fade(F(x, [500, 2600], 'band') + 0.12 * F(N(d), 1800, 'high'), 0.015, 0.05)
S['fanfare'] = norm(np.concatenate([kazoo(392, 0.13), kazoo(392, 0.13), kazoo(392, 0.13), kazoo(523, 0.34), kazoo(466, 0.2), kazoo(494, 0.75)]), 0.34)
S['sadhorn'] = norm(np.concatenate([kazoo(311, 0.26), kazoo(294, 0.26), kazoo(277, 0.26), kazoo(262, 0.8)]), 0.3)
S['paper'] = norm(F(N(0.5), 1800, 'high') * (0.3 + 0.7 * np.abs(np.sin(2 * np.pi * 9 * T(0.5) ** 1.3))) * np.exp(-T(0.5) * 5), 0.3)
S['splash'] = norm(F(N(0.7), [300, 3000], 'band') * np.exp(-T(0.7) * 7) * np.minimum(1, T(0.7) / 0.02), 0.5)
S['zap'] = norm(np.sign(np.sin(2 * np.pi * np.cumsum(R.uniform(80, 900, 60).repeat(int(0.35 * SR) // 60)) / SR)) * np.exp(-T(0.35)[: 60 * (int(0.35 * SR) // 60)] * 9), 0.35)
S['deny'] = norm(np.concatenate([kazoo(165, 0.14), np.zeros(1500), kazoo(139, 0.26)]), 0.34)
S['ui_move'] = norm(bell(1320, 0.08, 40), 0.14); S['ui_ok'] = norm(seq([84, 89], 0.045, 0.25, 12), 0.22); S['ui_back'] = norm(seq([84, 77], 0.045, 0.25, 12), 0.2)
S['freeze'] = norm(bell(1760, 0.5, 7) * 0.5 + 0.4 * F(N(0.5), 5000, 'high') * np.exp(-T(0.5) * 26), 0.13)
S['whoosh'] = norm(F(N(0.6), [250, 1800], 'band') * np.sin(np.pi * T(0.6) / 0.6) ** 2, 0.4)
S['blip'] = norm(bell(660, 0.05, 50), 0.12)
def loop(x, m=0.4):
    n = int(m * SR); y = x[: len(x) - n].copy(); w = np.linspace(0, 1, n); y[:n] = y[:n] * np.sqrt(w) + x[len(x) - n:] * np.sqrt(1 - w); return y
def tex(d, rev=False):
    x = 0.25 * F(N(d), [500, 1600], 'band') * (0.5 + 0.5 * np.sin(2 * np.pi * 4 * T(d))) ** 3; t0 = 0
    for i in range(int(d * 8)): s = int(i / 8 * SR); b = np.sin(2 * np.pi * (1500 if i % 2 else 1150) * T(0.07)) * np.exp(-T(0.07) * 60); x[s:s + len(b)] += 0.5 * b
    return x
L = {'t_fwd': norm(tex(2.0), 0.2), 't_rev': norm(tex(2.0)[::-1], 0.22),
     'l_push': norm(loop(F(N(1.9), [120, 700], 'band') * (0.7 + 0.3 * np.sin(2 * np.pi * 7 * T(1.9)))), 0.34), 'l_machine': norm(loop(np.sin(2 * np.pi * 60 * T(2.4)) * 0.5 + 0.3 * np.sin(2 * np.pi * 120 * T(2.4)) + 0.4 * F(N(2.4), [100, 500], 'band')), 0.3),
     'l_water': norm(loop(F(N(4.4), [250, 1400], 'band') * (0.6 + 0.4 * np.sin(2 * np.pi * 0.5 * T(4.4)))), 0.3), 'l_laser': norm(loop(np.sign(np.sin(2 * np.pi * 110 * T(1.4))) * 0.15 + 0.4 * np.sin(2 * np.pi * 220 * T(1.4)) + 0.1 * F(N(1.4), 4000, 'high')), 0.16), 'l_belt': norm(loop(F(N(1.4), [200, 900], 'band') * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 11 * T(1.4))))), 0.2)}
def amb(kind):
    d = 12.4; t = T(d)
    if kind == 1: x = 0.3 * F(N(d), [120, 500], 'band') * (0.7 + 0.3 * np.sin(2 * np.pi * t / 6)); 
    if kind == 1:
        for _ in range(9): s = int(R.random() * (d - 1) * SR); f = R.uniform(2600, 4200); b = np.sin(2 * np.pi * np.cumsum(f + 500 * np.sin(2 * np.pi * R.uniform(9, 16) * T(0.22))) / SR) * np.sin(np.pi * T(0.22) / 0.22) ** 2; x[s:s + len(b)] += 0.05 * b
    if kind == 2: x = 0.6 * F(N(d), 420) * (0.6 + 0.4 * np.sin(2 * np.pi * t / 6.0)); x += sum(0.02 * np.sin(2 * np.pi * f * t) * (0.5 + 0.5 * np.sin(2 * np.pi * t / p)) for f, p in ((311, 6), (370, 4), (233, 12)))
    if kind == 3: x = 0.05 * np.sign(np.sin(2 * np.pi * 100 * t)) + 0.12 * np.sin(2 * np.pi * 100 * t) + 0.1 * F(N(d), [200, 800], 'band')
    if kind == 3:
        for _ in range(7):
            s = int(R.random() * (d - 2) * SR)
            for k in range(int(R.integers(4, 12))): q = s + int(k * R.uniform(0.09, 0.16) * SR); b = F(N(0.03), 2200, 'high') * np.exp(-T(0.03) * 200); x[q:q + len(b)] += 0.25 * b
    if kind == 4: x = 0.5 * F(N(d), 240) + sum(0.09 * np.sin(2 * np.pi * f * t + 2 * np.sin(2 * np.pi * t / p)) * (0.5 + 0.5 * np.sin(2 * np.pi * t / p)) for f, p in ((55, 6), (82.6, 4), (110.7, 12), (165.9, 3)))
    if kind == 5: x = 0.2 * F(N(d), [200, 900], 'band') * (0.5 + 0.5 * np.sin(2 * np.pi * t / 12)) + sum(0.06 * np.sin(2 * np.pi * f * t) * (0.5 + 0.5 * np.sin(2 * np.pi * t / p + p)) for f, p in ((174.6, 6), (261.6, 4), (349.2, 12), (523.2, 3)))
    return norm(loop(x), 0.26)
for k in range(1, 6): L[f'amb{k}'] = amb(k)
out = []; pos = 0; m = {}
gap = np.zeros(int(0.12 * SR))
def put(n, x, lp=None):
    global pos
    out.append(x); m[n] = [round(pos / SR, 5), round(len(x) / SR, 5)] if lp is None else [round((pos + lp[0]) / SR, 5), round(lp[1] / SR, 5), 1]; pos += len(x); out.append(gap); pos += len(gap)
for n, x in S.items(): put(n, fade(x, 0.001, 0.01))
P = int(0.08 * SR)
for n, x in L.items(): put(n, np.concatenate([x[-P:], x, x[:P]]), (P, len(x)))
y = np.concatenate(out).astype(np.float32)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '96k', 'public/audio/sfx.mp3'], input=y.tobytes(), check=True)
json.dump(m, open('src/data/sfx.json', 'w')); print(len(m), 'sounds', round(len(y) / SR, 1), 's')
