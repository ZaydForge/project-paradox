"""Concatenate voice lines into one pack per world, loaded lazily. Offsets go to src/data/voice.json."""
import glob, json, os, re
L = json.load(open('src/data/lines.json')); where = {}
for w in range(1, 6):
    for i in re.findall(r"'([anm]_\w+)'", open(f'src/levels/w{w}.ts').read()): where.setdefault(i, f'w{w}')
idx, packs = {}, {}
for i in L:
    k = 'w1' if i.startswith('a_intro') else 'end' if i.startswith('a_end') else 'menu' if i.startswith('u_') else 'common' if i[0] in 'di' else where[i]
    b = open(f'assets/voice/{i}.mp3', 'rb').read(); p = packs.setdefault(k, bytearray()); idx[i] = [k, len(p), len(b)]; p += b
for k, b in packs.items(): open(f'public/audio/voice_{k}.mp3', 'wb').write(b); print(k, len(b) // 1024, 'KB')
json.dump(idx, open('src/data/voice.json', 'w'))
