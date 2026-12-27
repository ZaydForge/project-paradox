"""Generate every voice line with Kokoro v1.0 (ONNX). Usage: tts.py <model dir>"""
import json, os, subprocess, sys
import numpy as np
from kokoro_onnx import Kokoro
D = sys.argv[1]; OUT = 'assets/voice'; os.makedirs(OUT, exist_ok=True)
k = Kokoro(f'{D}/kokoro-v1.0.onnx', f'{D}/voices-v1.0.bin')
lines = json.load(open('tools/audio/lines_tts.json')); cache = {}
cf = 'tools/audio/.cache.json'
if os.path.exists(cf): cache = json.load(open(cf))
FX = {'ADMIN': 'highpass=f=130,aecho=0.8:0.5:22:0.16,equalizer=f=2600:t=q:w=1:g=2.5', 'NOTE FROM 46': 'highpass=f=260,lowpass=f=4200,aecho=0.8:0.6:60:0.2'}
for i, l in lines.items():
    key = json.dumps([l['say'], l['voice'], l['speed']]); f = f'{OUT}/{i}.mp3'
    if cache.get(i) == key and os.path.exists(f): continue
    a, sr = k.create(l['say'], voice=l['voice'], speed=l['speed'], lang='en-gb' if l['voice'][0] == 'b' else 'en-us')
    fx = FX.get(l['who'], 'highpass=f=80')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-', '-af', f'silenceremove=start_periods=1:start_threshold=-45dB,{fx},loudnorm=I=-17:TP=-1.5:LRA=7,apad=pad_dur=0.12', '-ar', '32000', '-b:a', '56k', f], input=np.asarray(a, np.float32).tobytes(), check=True)
    cache[i] = key; json.dump(cache, open(cf, 'w')); print(i, round(len(a) / sr, 1), flush=True)
