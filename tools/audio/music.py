"""Original score, synthesised from scratch. Each world varies one motif: scale degrees 4 - 7 - 8."""
import numpy as np, subprocess, os, sys
from scipy.signal import fftconvolve, butter, sosfilt
SR = 44100; R = np.random.default_rng(47); OUT = 'public/audio/music'; os.makedirs(OUT, exist_ok=True)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def lp(x, f, o=2): return sosfilt(butter(o, f / (SR / 2), 'low', output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f / (SR / 2), 'high', output='sos'), x)
def env(n, a, d, s=0.0, r=0.05):
    t = np.arange(n) / SR; e = np.minimum(1, t / a) * (s + (1 - s) * np.exp(-np.maximum(0, t - a) / d)); k = int(r * SR); e[-k:] *= np.linspace(1, 0, k) if n > k else 1; return e
T = lambda d: np.arange(int(d * SR)) / SR
def epiano(m, d, v):
    t = T(d + 0.5); f = hz(m); return v * env(len(t), 0.004, 0.9, 0.05, 0.3) * np.sin(2 * np.pi * f * t + (1.4 * np.exp(-t * 3)) * np.sin(2 * np.pi * f * 2 * t) + 0.35 * np.exp(-t * 14) * np.sin(2 * np.pi * f * 14 * t)) * (1 + 0.12 * np.sin(2 * np.pi * 4.6 * t))
def marimba(m, d, v):
    t = T(0.9); f = hz(m); return v * (np.sin(2 * np.pi * f * t) * np.exp(-t * 6) + 0.28 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 18) + 0.1 * np.sin(2 * np.pi * f * 9.2 * t) * np.exp(-t * 40)) * np.minimum(1, t / 0.002)
def bell(m, d, v):
    t = T(3.0); f = hz(m); return v * sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * k) for r, a, k in ((1, 1, 1.3), (2.01, 0.5, 2), (2.76, 0.35, 3), (5.4, 0.18, 6))) * np.minimum(1, t / 0.003)
def pad(m, d, v, cut=1400):
    t = T(d + 1.2); f = hz(m); x = np.zeros(len(t))
    for det in (-0.08, 0.0, 0.07): p = (f * 2 ** (det / 12)) * t + R.random(); x += 2 * (p % 1) - 1
    e = np.minimum(1, t / 0.9) * np.minimum(1, (t[-1] - t) / 1.1); return v * 0.33 * lp(x, cut) * e
def strings(m, d, v): return pad(m, d, v, 2600) * (1 + 0.08 * np.sin(2 * np.pi * 5.2 * T(d + 1.2)[: len(T(d + 1.2))]))
def bass(m, d, v):
    t = T(d); f = hz(m); return v * np.tanh(1.6 * np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)) * env(len(t), 0.006, 0.6, 0.35, 0.05)
def organ(m, d, v):
    t = T(d); f = hz(m); return v * 0.4 * sum(a * np.sin(2 * np.pi * f * h * t + 0.1 * np.sin(2 * np.pi * 6 * t)) for h, a in ((1, 1), (2, 0.6), (3, 0.25), (4, 0.18))) * env(len(t), 0.012, 5, 0.9, 0.04)
def piano(m, d, v):
    t = T(d + 1.6); f = hz(m); x = sum(np.sin(2 * np.pi * f * h * (1 + 0.0004 * h * h) * t + h) * np.exp(-t * (0.9 + 0.55 * h)) / h ** 1.15 for h in range(1, 9)); return v * 0.7 * x * np.minimum(1, t / 0.003) * np.minimum(1, (t[-1] - t) / 0.3)
def kick(v=1): t = T(0.35); return v * np.sin(2 * np.pi * (46 * t + 11 * (1 - np.exp(-t * 28)))) * np.exp(-t * 11)
def hat(v=1, d=0.05): t = T(d + 0.05); return v * hp(R.standard_normal(len(t)), 7000) * np.exp(-t / d * 2.2)
def snare(v=1): t = T(0.22); return v * (0.5 * hp(R.standard_normal(len(t)), 1500) * np.exp(-t * 22) + 0.4 * np.sin(2 * np.pi * 185 * t) * np.exp(-t * 26))
def wood(m, v=1): t = T(0.12); return v * np.sin(2 * np.pi * hz(m) * t) * np.exp(-t * 55)
def click(v=1): t = T(0.03); return v * hp(R.standard_normal(len(t)), 2500) * np.exp(-t * 220)

class Song:
    def __init__(s, bpm, beats): s.b = 60 / bpm; s.len = int(beats * s.b * SR); s.L = np.zeros(s.len); s.Rr = np.zeros(s.len); s.w = np.zeros((2, s.len))
    def add(s, x, beat, pan=0.0, wet=0.25):
        i = int(round(beat * s.b * SR)); l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        idx = (i + np.arange(len(x))) % s.len      # wrap tails so that the loop is seamless
        np.add.at(s.L, idx, x * l); np.add.at(s.Rr, idx, x * r); np.add.at(s.w[0], idx, x * l * wet); np.add.at(s.w[1], idx, x * r * wet)
    def seq(s, inst, notes, pan=0, wet=0.25, v=0.2):
        for n in notes: s.add(inst(n[1], n[2] * s.b, v * (n[3] if len(n) > 3 else 1)), n[0], pan, wet)
    def out(s, name, rev=2.4, gain=0.8, tone=None):
        t = T(rev); m = []
        for c, dry in enumerate((s.L, s.Rr)):
            ir = lp(R.standard_normal(len(t)), 5200) * np.exp(-t * 6.2 / rev); ir /= np.sqrt((ir ** 2).sum())
            w = fftconvolve(np.concatenate([s.w[c], s.w[c]]), ir)[s.len:2 * s.len]; m.append(dry + w * 1.5)
        x = np.stack(m, 1); x = hp(x.T, 32).T; x = np.tanh(x / np.abs(x).max() * 1.35) * gain
        x = np.concatenate([x, x[: SR]])          # one extra second: the game loops from 0.5 to 0.5 + length
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'loudnorm=I=-20:TP=-2:LRA=9,aresample=44100', '-b:a', '112k', f'{OUT}/{name}.mp3'], input=x.astype(np.float32).tobytes(), check=True)
        print(name, round(s.len / SR, 3), 's'); LEN[name] = s.len / SR
LEN = {}

def w1():   # polite, bright, a little too cheerful
    s = Song(104, 96); ch = [(60, 64, 67, 71), (65, 69, 72, 76), (62, 65, 69, 72), (67, 71, 74, 77), (57, 60, 64, 67), (65, 69, 72, 76), (62, 66, 69, 72), (67, 71, 74, 78)]
    for rep in range(3):
        for i, c in enumerate(ch):
            o = rep * 32 + i * 4
            for k in range(8): s.add(marimba(c[[0, 2, 1, 3, 2, 1, 3, 2][k]] + 12, 0.5, 0.17 * (1 if k % 4 == 0 else 0.7)), o + k * 0.5, 0.35 * np.sin(k), 0.3)
            for n in c: s.add(pad(n, 4 * s.b, 0.055), o, 0, 0.5)
            s.add(bass(c[0] - 24, 1.4 * s.b, 0.2), o, 0, 0.05); s.add(bass(c[0] - 17, 0.6 * s.b, 0.13), o + 2.5, 0, 0.05)
            if rep: [s.add(hat(0.035), o + k + 0.5, 0.3, 0.1) for k in range(4)]; s.add(kick(0.2), o, 0, 0.02); s.add(kick(0.15), o + 2, 0, 0.02); s.add(wood(84, 0.06), o + 1, -0.4, 0.3); s.add(wood(79, 0.06), o + 3, -0.4, 0.3)
    mel = [(0, 77, 1), (1, 83, 1), (2, 84, 2), (5, 81, 1), (6, 79, 2), (9, 77, 1), (10, 76, 1), (11, 74, 2), (14, 79, 1.5), (16, 76, 1), (17, 79, 1), (18, 84, 2), (21, 83, 1), (22, 81, 2), (25, 78, 1), (26, 81, 1), (27, 79, 3)]
    s.seq(bell, [(b + 32, n, d) for b, n, d in mel] + [(b + 64, n, d) for b, n, d in mel], 0.15, 0.6, 0.06); s.out('w1', 2.2)
def w2():   # dusk, slow beat, city haze
    s = Song(82, 64); ch = [(57, 60, 64, 67, 71), (53, 57, 60, 64, 67), (50, 53, 57, 60, 64), (52, 56, 59, 62, 65)]
    for i in range(16):
        c = ch[i % 4]; o = i * 4
        for k, n in enumerate(c): s.add(epiano(n, 3 * s.b, 0.1), o + 0.02 * k, -0.3 + 0.15 * k, 0.45); s.add(epiano(n, 0.8 * s.b, 0.06), o + 2.5, 0.2, 0.5); s.add(pad(n - 12, 4 * s.b, 0.035, 800), o, 0.3 * (-1) ** k, 0.6)
        s.add(bass(c[0] - 24, 1.6 * s.b, 0.26), o, 0, 0.03); s.add(bass(c[0] - 24, 0.4 * s.b, 0.18), o + 1.75, 0, 0.03); s.add(bass(c[2] - 24, 0.9 * s.b, 0.2), o + 2.75, 0, 0.03)
        if i >= 2:
            s.add(kick(0.42), o); s.add(kick(0.3), o + 2.25); s.add(snare(0.2), o + 1, 0.05, 0.35); s.add(snare(0.2), o + 3, 0.05, 0.35)
            for k in range(8): s.add(hat(0.05 if k % 2 else 0.03), o + k * 0.5 + (0.07 if k % 2 else 0), -0.35, 0.1)
    mel = [(1, 74, 1), (2, 80, 1), (3, 81, 3), (9, 79, 1), (10, 76, 1), (11, 72, 3), (17, 74, 1), (18, 77, 1), (19, 76, 2), (25, 74, 1), (26, 71, 1), (27, 68, 4)]
    s.seq(bell, [(b + 16, n, d) for b, n, d in mel] + [(b + 32, n + 12 * (b > 16), d) for b, n, d in mel if b < 30], 0.3, 0.8, 0.07); s.out('w2', 3.0)
def w3():   # hold music that has been on hold itself
    s = Song(126, 128); ch = [(55, 59, 62, 66), (54, 58, 61, 64), (52, 55, 59, 62), (57, 61, 64, 67), (57, 60, 64, 67), (50, 54, 57, 60), (55, 59, 62, 64), (50, 54, 57, 63)]
    for i in range(32):
        c = ch[i % 8]; o = i * 4
        for b in (0, 1.5, 3): [s.add(epiano(n + 12, 0.5 * s.b, 0.065), o + b, 0.2, 0.2) for n in c[1:]]
        s.add(bass(c[0] - 12, 1.3 * s.b, 0.2), o); s.add(bass(c[0] - 5, 0.4 * s.b, 0.13), o + 1.5); s.add(bass(c[0] - 5, 1.2 * s.b, 0.18), o + 2); s.add(bass(c[0] - 12, 0.4 * s.b, 0.12), o + 3.5)
        for b in (0, 1.5, 3, 5, 6.5): s.add(wood(91, 0.07), (o + b) if b < 4 else (o + b - 4 + 0.0), -0.4, 0.25)
        for k in range(8): s.add(hat(0.028 if k % 2 else 0.045, 0.03), o + k * 0.5, 0.4, 0.05)
        if i % 4 == 3: [s.add(click(0.1), o + 2 + k * 0.17, 0.5 - k * 0.05, 0.15) for k in range(9)]; s.add(bell(96, 1, 0.035), o + 3.75, 0.6, 0.3)
    mel = [(0, 72, 0.9), (1, 78, 0.9), (2, 79, 1.8), (4.5, 76, 0.5), (5, 73, 1.5), (8, 74, 0.5), (8.5, 76, 0.5), (9, 79, 1.5), (11, 78, 1), (12, 76, 3), (16, 72, 0.9), (17, 76, 0.9), (18, 79, 1.4), (19.5, 78, 0.5), (20, 74, 2.5), (24, 71, 0.5), (24.5, 74, 0.5), (25, 76, 1.5), (27, 75, 0.6), (28, 74, 2.5)]
    s.seq(organ, [(b + 32, n, d) for b, n, d in mel] + [(b + 96, n, d) for b, n, d in mel], -0.1, 0.3, 0.1); s.seq(marimba, [(b + 64, n + 12, d) for b, n, d in mel], 0.3, 0.3, 0.14); s.out('w3', 1.1)
def w4():   # five against four, half of it backwards
    s = Song(76, 80); ch = [(49, 56, 60, 63, 68), (45, 52, 56, 61, 64), (47, 54, 58, 61, 66), (44, 51, 56, 58, 63)]
    for i in range(16):
        c = ch[i % 4]; o = i * 5
        for n in c[:3]: s.add(pad(n - 12, 5 * s.b, 0.1, 620), o, 0.4 * np.sin(n), 0.8)
        s.add(bass(c[0] - 12, 4 * s.b, 0.11), o, 0, 0.2)
        for k in range(10):
            n = c[(k * 3) % 5] + 12; x = bell(n, 1, 0.05)
            if k % 4 == 3: x = x[::-1]; s.add(x, o + k * 0.5 + 2 - len(x) / SR / s.b, -0.6, 0.8)
            else: s.add(x, o + k * 0.5, 0.6 * np.sin(k * 2.1), 0.7)
        if i % 2: s.add(kick(0.3), o, 0, 0.4); s.add(kick(0.2), o + 0.4, 0, 0.4)
        for k in range(5): s.add(click(0.06), o + k + (0.12 if k == 3 else 0), -0.5 + 0.25 * k, 0.5)
    for b, n in ((20, 73), (21, 79), (22, 80), (45, 73), (46, 79), (47.5, 80), (60, 85), (61, 91), (62, 92)): x = strings(n, 2.4 * s.b, 0.08); s.add(x if b < 60 else x[::-1], b, 0.2, 0.9)
    s.out('w4', 4.5)
PROG5 = [(53, 57, 60, 64), (55, 59, 62, 65), (57, 60, 64, 67), (52, 55, 59, 62), (53, 57, 60, 67), (55, 59, 62, 69), (48, 55, 60, 64), (48, 55, 59, 64)]
def grand(name, bpm, full):
    s = Song(bpm, 64)
    for i in range(16):
        c = PROG5[i % 8]; o = i * 4; big = full and i >= 8
        for k in range(8): s.add(piano(c[[0, 1, 2, 3, 2, 1, 3, 2][k]] + (12 if k > 3 and i % 2 else 0), 0.9 * s.b, 0.1), o + k * 0.5, -0.2 + 0.05 * k, 0.4)
        s.add(piano(c[0] - 12, 3 * s.b, 0.16), o, -0.1, 0.35)
        for n in c: s.add(strings(n, 4 * s.b, 0.06 if big else 0.035), o, 0.35 * np.sin(n), 0.7)
        if big: [s.add(strings(n + 12, 4 * s.b, 0.035), o, -0.35 * np.sin(n), 0.8) for n in c[1:]]; s.add(bass(c[0] - 24, 3.6 * s.b, 0.17), o, 0, 0.1); s.add(kick(0.35), o, 0, 0.3); s.add(kick(0.2), o + 2.5, 0, 0.3); s.add(snare(0.07), o + 2, 0, 0.9)
    mel = [(0, 77, 1), (1, 83, 1), (2, 84, 3), (6, 83, 1), (7, 79, 1), (8, 76, 3), (12, 74, 1), (13, 76, 1), (14, 79, 2), (16, 77, 1), (17, 83, 1), (18, 84, 2), (20, 86, 2), (22, 83, 2), (24, 84, 5)]
    s.seq(piano, [(b, n, d) for b, n, d in mel] + ([(b + 32, n, d) for b, n, d in mel]), 0.15, 0.5, 0.17)
    if full: s.seq(bell, [(b + 32, n + 12, d) for b, n, d in mel], 0.3, 0.8, 0.035); s.seq(strings, [(b + 32, n, d * s.b * 1) for b, n, d in mel], -0.2, 0.6, 0.07)
    s.out(name, 3.6)
w1(); w2(); w3(); w4(); grand('w5', 78, True); grand('menu', 66, False)
import json; json.dump(LEN, open('src/data/music.json', 'w'))
