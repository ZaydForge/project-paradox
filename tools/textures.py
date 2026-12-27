"""Tileable PBR textures: albedo (tint-friendly, near white), normal and roughness packed as RGB = nx, ny, rough."""
import numpy as np, os
from PIL import Image
from scipy.ndimage import gaussian_filter
S = 512; R = np.random.default_rng(3); OUT = 'public/textures'; os.makedirs(OUT, exist_ok=True)
u, v = np.meshgrid(np.arange(S) / S, np.arange(S) / S)
def noise(scale, oct=4):
    x = np.zeros((S, S)); a = 1
    for o in range(oct): n = gaussian_filter(R.standard_normal((S, S)), scale / 2 ** o, mode='wrap'); x += a * n / n.std(); a *= 0.5
    return x / x.std()
def save(name, h, al, ro, k=2.0):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; l = np.sqrt(dx * dx + dy * dy + 1)
    n = np.stack([(-dx / l) * 0.5 + 0.5, (dy / l) * 0.5 + 0.5, np.clip(ro, 0, 1)], 2)
    Image.fromarray((n * 255).astype(np.uint8)).save(f'{OUT}/{name}_n.webp', quality=88)
    al = np.clip(al, 0, 1); al = np.repeat(al[..., None], 3, 2) if al.ndim == 2 else al
    Image.fromarray((al * 255).astype(np.uint8)).save(f'{OUT}/{name}_a.webp', quality=86)
def grid(nx, ny, w, off=0.0):
    r = np.floor(v * ny); uu = (u * nx + off * (r % 2)) % 1; vv = (v * ny) % 1; d = np.minimum(np.minimum(uu, 1 - uu) / nx, np.minimum(vv, 1 - vv) / ny)
    ids = (np.floor(u * nx + off * (r % 2)) % nx + r * 31).astype(int); return np.clip(d / w, 0, 1), ids
rnd = R.random(4096)
g, i = grid(2, 2, 0.006); sp = (noise(2.2, 2) > 1.55).astype(float); sp2 = (noise(3, 2) > 1.9).astype(float)
al = 0.93 + 0.02 * noise(30) * 0.4 - 0.2 * gaussian_filter(sp, 0.7) - 0.34 * gaussian_filter(sp2, 0.7); al = al * (0.72 + 0.28 * g); save('terrazzo', g * 1.0, al, 0.32 + 0.4 * (1 - g) + 0.03 * noise(8))
n = noise(24); save('plaster', 0.35 * noise(3, 3) * 0.2 + n * 0.1, 0.95 + 0.018 * n + 0.012 * noise(4), 0.82 + 0.03 * n, 1.2)
g, i = grid(4, 8, 0.008, 0.5); b = rnd[i % 4096]; save('brick', g * 1.6 + 0.14 * noise(2, 2) * g, (0.72 + 0.26 * b + 0.03 * noise(3)) * (0.55 + 0.45 * g), 0.88 - 0.08 * b, 2.0)
g, i = grid(3, 3, 0.005); w = noise(18); save('concrete', g * 0.8 + 0.03 * noise(1.4, 2), (0.9 + 0.016 * w + 0.012 * noise(2, 2)) * (0.75 + 0.25 * g), 0.86 - 0.015 * w, 1.2)
f = noise(0.8, 1); st = 0.5 + 0.5 * np.sin(2 * np.pi * (u * 8)) * 0; g, i = grid(4, 4, 0.02); chk = ((np.floor(u * 4) + np.floor(v * 4)) % 2); save('carpet', 0.5 * f, 0.84 + 0.05 * f + 0.05 * chk, np.full((S, S), 0.97), 1.0)
g, i = grid(6, 1, 0.006); w = noise(1, 1); fab = noise(1.2, 1); save('cubicle', 0.32 * fab, 0.86 + 0.05 * fab + 0.0 * g, np.full((S, S), 0.95), 0.9)
g, i = grid(2, 2, 0.004); cr = np.abs(noise(40, 5)); c = np.clip(cr / 0.05, 0, 1); save('slate', g * 0.8 + 0.05 * noise(9) + 0.7 * c, (0.86 + 0.02 * noise(14)) * (0.62 + 0.38 * c) * (0.78 + 0.22 * g), 0.62 + 0.03 * noise(11), 1.3)
m = noise(60, 5); ve = np.clip(np.abs(m + 0.35 * noise(20)) / 0.12, 0, 1); g, i = grid(1, 1, 0.003); save('marble', g * 0.8, (0.8 + 0.18 * ve ** 0.5) * (0.8 + 0.2 * g) + 0.01 * noise(5), 0.16 + 0.1 * (1 - ve) + 0.3 * (1 - g), 1.4)
br = gaussian_filter(R.standard_normal((S, S)), (0.4, 40), mode='wrap'); br /= br.std(); save('metal', 0.08 * br, 0.86 + 0.03 * br, 0.4 + 0.06 * br, 0.8)
print(sorted(os.listdir(OUT)))
