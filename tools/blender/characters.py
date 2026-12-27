"""Subject 47, the staff, one shared rig and twelve animation clips."""
import sys, os, math
sys.path.insert(0, os.path.dirname(__file__))
import bpy
from common import *
from mathutils import Quaternion
OUT = sys.argv[-1]; PI = math.pi; S = math.sin; C = math.cos

# name: (parent, head). Every bone points up, so its axes match the world: X swings limbs, Y twists.
BONES = {
    'root': (None, (0, 0, 0)), 'hips': ('root', (0, 0, 0.56)), 'spine': ('hips', (0, 0, 0.66)), 'head': ('spine', (0, 0, 1.02)), 'eyes': ('head', (0, -0.30, 1.29)), 'antenna': ('head', (0, 0.02, 1.62)),
    'arm.L': ('spine', (0.27, 0, 0.95)), 'fore.L': ('arm.L', (0.32, 0, 0.72)), 'arm.R': ('spine', (-0.27, 0, 0.95)), 'fore.R': ('arm.R', (-0.32, 0, 0.72)),
    'leg.L': ('hips', (0.13, 0, 0.54)), 'shin.L': ('leg.L', (0.13, 0, 0.3)), 'leg.R': ('hips', (-0.13, 0, 0.54)), 'shin.R': ('leg.R', (-0.13, 0, 0.3)),
}
def rig():
    arm = bpy.data.armatures.new('Rig'); o = bpy.data.objects.new('Rig', arm); bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT')
    for n, (p, h) in BONES.items():
        b = arm.edit_bones.new(n); b.head = h; b.tail = (h[0], h[1], h[2] + 0.12); b.roll = 0
        if p: b.parent = arm.edit_bones[p]
    bpy.ops.object.mode_set(mode='OBJECT')
    return o
def skin(parts, armo, name):
    for bone, obs in parts.items():
        for o in obs:
            g = o.vertex_groups.new(name=bone); g.add(range(len(o.data.vertices)), 1.0, 'REPLACE')
    allp = [o for obs in parts.values() for o in obs]
    # Merge groups by name on join
    m = join(allp, name); bpy.context.view_layer.update(); bake_ao([m], 0.5, ground=False, strength=0.8)
    m.parent = armo; md = m.modifiers.new('Armature', 'ARMATURE'); md.object = armo
    return m

def limbs(sleeve, glove, leg, boot, thick=1.0, cuff=None):
    p = {}
    for s, k in ((1, 'L'), (-1, 'R')):
        p[f'arm.{k}'] = [ball(0.095 * thick, (0.27 * s, 0, 0.95), sleeve, u=14, v=10), cyl(0.07 * thick, 0.08 * thick, 0.24, (0.297 * s, 0, 0.835), sleeve, n=14, rot=(0, -0.2 * s, 0))]
        p[f'fore.{k}'] = [ball(0.072 * thick, (0.32 * s, 0, 0.72), sleeve, u=12, v=8), cyl(0.062 * thick, 0.07 * thick, 0.2, (0.33 * s, 0, 0.62), sleeve, n=14, rot=(0, -0.08 * s, 0)), torus(0.066 * thick, 0.018, (0.335 * s, 0, 0.535), cuff or glove, 'matte', 16, 8), ball(0.088, (0.338 * s, -0.01, 0.46), glove, 'gloss', 14, 10, (0.9, 1.05, 1.1)), ball(0.034, (0.29 * s, -0.07, 0.47), glove, 'gloss', 8, 6)]
        p[f'leg.{k}'] = [ball(0.108, (0.13 * s, 0, 0.54), leg, u=14, v=10), cyl(0.085, 0.105, 0.24, (0.13 * s, 0, 0.42), leg, n=14)]
        p[f'shin.{k}'] = [ball(0.086, (0.13 * s, 0, 0.3), leg, u=12, v=8), cyl(0.082, 0.084, 0.18, (0.13 * s, 0, 0.21), leg, n=14), torus(0.086, 0.022, (0.13 * s, 0, 0.145), boot, 'matte', 16, 8), box((0.19, 0.31, 0.13), (0.13 * s, -0.045, 0.07), boot, 'gloss', 0.055, 3)]
    return p

def subject():
    OR, OR2, WH, DK, TL = '#f0803c', '#cf6428', '#f7f2e8', '#222a36', '#2aa198'
    p = limbs(OR, WH, OR, DK, cuff=DK)
    p['hips'] = [ball(0.215, (0, 0, 0.6), OR, u=22, v=12, scale=(1, 0.82, 0.62)), torus(0.2, 0.026, (0, 0, 0.665), DK, 'matte', 28, 8, flat=1.1), box((0.08, 0.04, 0.06), (0, -0.19, 0.665), '#e0b34a', 'metal', 0.01)]
    p['spine'] = [lathe([(0.2, 0.65), (0.225, 0.74), (0.23, 0.86), (0.2, 0.97), (0.12, 1.03)], color=OR, n=24), box((0.2, 0.03, 0.13), (0, -0.215, 0.85), WH, 'matte', 0.012, rot=(0.05, 0, 0)), text('47', 0.12, (0, -0.236, 0.848), DK), torus(0.125, 0.035, (0, 0, 1.03), DK, 'matte', 22, 8),
                  # time pack
                  box((0.32, 0.17, 0.34), (0, 0.25, 0.84), TL, 'gloss', 0.06, 3), torus(0.105, 0.028, (0, 0.345, 0.86), '#ffffff', 'glow_time', 28, 8, (PI / 2, 0, 0)), cyl(0.07, 0.07, 0.03, (0, 0.34, 0.86), DK, 'gloss', 18, rot=(PI / 2, 0, 0)), box((0.016, 0.03, 0.07), (0, 0.36, 0.885), '#ffffff', 'glow_time', 0.004),
                  *[cyl(0.03, 0.03, 0.3, (0.13 * s, 0.31, 0.84), STEEL2, 'metal', 10, 0.008) for s in (-1, 1)], *[box((0.05, 0.4, 0.03), (0.13 * s, 0.03, 1.01), DK, 'matte', 0.01) for s in (-1, 1)]]
    p['head'] = [ball(0.345, (0, 0, 1.31), WH, 'gloss', 36, 22, (1.04, 0.98, 0.94)), ball(0.3, (0, -0.095, 1.29), '#10141d', 'gloss', 30, 18, (0.96, 0.86, 0.74)), torus(0.272, 0.026, (0, -0.165, 1.29), DK, 'matte', 36, 8, (PI / 2, 0, 0)), *[cyl(0.1, 0.09, 0.06, (0.35 * s, 0.01, 1.3), TL, 'gloss', 20, 0.015, rot=(0, PI / 2, 0)) for s in (-1, 1)], *[torus(0.055, 0.012, (0.385 * s, 0.01, 1.3), '#ffffff', 'glow_time', 18, 6, (0, PI / 2, 0)) for s in (-1, 1)]]
    p['eyes'] = [ball(0.05, (0.1 * s, -0.348, 1.29), '#9ff3ff', 'glow', 16, 12, (0.8, 0.28, 1.25)) for s in (-1, 1)]
    p['antenna'] = [cyl(0.014, 0.01, 0.17, (0, 0.02, 1.7), DK, 'metal', 8), ball(0.042, (0, 0.02, 1.8), '#ffffff', 'glow_time', 14, 10)]
    return p
STEEL2 = '#9aa6b2'

def staff(shirt, trousers, headfn, tie=None, extra=None, wide=1.0, skinc='#f0d8bd', shoe='#2b2420'):
    p = limbs(shirt, skinc, trousers, shoe, 0.95)
    p['hips'] = [ball(0.21 * wide, (0, 0, 0.6), trousers, u=20, v=12, scale=(1, 0.85, 0.62)), torus(0.2 * wide, 0.018, (0, 0, 0.67), '#2b2420', 'gloss', 26, 6)]
    p['spine'] = [lathe([(0.2 * wide, 0.65), (0.235 * wide, 0.74), (0.225 * wide, 0.88), (0.19, 0.98), (0.08, 1.03)], color=shirt, n=24), cyl(0.05, 0.05, 0.1, (0, 0, 1.04), skinc, n=12)]
    if tie: p['spine'] += [box((0.055, 0.02, 0.05), (0, -0.165, 0.965), tie, 'matte', 0.012, rot=(-0.4, 0, 0)), box((0.08, 0.018, 0.23), (0, -0.226 * wide, 0.83), tie, 'matte', 0.012, rot=(-0.04, 0, 0), taper=0.6)]
    if extra: p['spine'] += extra()
    h, eyes, ant = headfn(); p['head'] = h; p['eyes'] = eyes
    if ant: p['antenna'] = ant
    return p
def eyes(z=1.29, y=-0.3, dx=0.095, r=0.036, c='#1c1a22'):
    return [ball(r, (dx * s, y, z), c, 'gloss', 12, 8, (0.85, 0.4, 1.25)) for s in (-1, 1)]
def brows(z, y, dx=0.1, tilt=0.2, c='#2b2420', w=0.11):
    return [box((w, 0.02, 0.026), (dx * s, y, z), c, 'matte', 0.008, rot=(0, tilt * s, 0)) for s in (-1, 1)]

def h_mug():  # Intern: a coffee mug, mostly full
    return [lathe([(0.2, 1.04), (0.24, 1.08), (0.25, 1.5), (0.25, 1.55), (0.215, 1.55), (0.21, 1.47)], color='#f7f2e8', mat='gloss', n=28), cyl(0.212, 0.212, 0.02, (0, 0, 1.48), '#4a2c1a', 'gloss', 24), torus(0.11, 0.03, (0.27, 0, 1.3), '#f7f2e8', 'gloss', 22, 8, (PI / 2, 0, 0)), text('#1', 0.1, (0, -0.258, 1.14), '#ee7455'), *brows(1.42, -0.25, tilt=-0.25)], eyes(1.33, -0.242), [torus(0.05, 0.014, (0.03, 0, 1.66), '#ffffff', 'glow', 14, 6, (PI / 2, 0, 0), 0.6)]
def h_bucket():  # Janitor
    return [lathe([(0.25, 1.05), (0.2, 1.5), (0.19, 1.52)][::1], color='#7f98a8', mat='metal', n=24), torus(0.25, 0.02, (0, 0, 1.06), '#5d7280', 'metal', 28, 6), torus(0.2, 0.014, (0, 0, 1.5), '#5d7280', 'metal', 26, 6), torus(0.24, 0.012, (0, 0, 1.1), '#5d7280', 'metal', 26, 6, (PI / 2 - 0.9, 0, 0), 0.5), box((0.17, 0.03, 0.055), (0, -0.235, 1.17), '#e9e3d6', 'matte', 0.012), *brows(1.4, -0.225, tilt=0.1, c='#e9e3d6')], eyes(1.31, -0.226), None
def h_tray():  # Office: an in-tray
    ps = [box((0.5, 0.4, 0.03), (0, 0, 1.08 + i * 0.16), '#3c4250', 'metal', 0.01) for i in range(3)] + [box((0.03, 0.03, 0.36), (0.23 * a, 0.18 * b, 1.24), '#3c4250', 'metal', 0.005) for a in (-1, 1) for b in (-1, 1)]
    ps += [box((0.42, 0.34, 0.09), (0.01, 0.0, 1.145 + i * 0.16), '#f3eedd', 'matte', 0.008, rot=(0, 0, 0.05 - i * 0.12)) for i in range(2)] + [box((0.42, 0.32, 0.12), (0, 0, 1.47), '#f3eedd', 'matte', 0.01, rot=(0, 0, 0.1))]
    return ps + brows(1.41, -0.21), eyes(1.3, -0.2), None
def h_safe():  # Banker
    return [box((0.5, 0.42, 0.46), (0, 0, 1.29), '#51606b', 'metal', 0.05, 3), box((0.42, 0.03, 0.38), (0, -0.215, 1.29), '#6b7c88', 'metal', 0.02), torus(0.06, 0.016, (0, -0.25, 1.18), '#dba63f', 'metal', 20, 8, (PI / 2, 0, 0)), *[box((0.012, 0.012, 0.15), (0, -0.25, 1.18), '#dba63f', 'metal', 0.003, rot=(0, a, 0)) for a in (0, 1.05, 2.1)], cyl(0.2, 0.2, 0.025, (0, 0, 1.53), '#1d1d25', 'matte', 24), cyl(0.145, 0.15, 0.22, (0, 0, 1.64), '#1d1d25', 'matte', 24, 0.01), torus(0.148, 0.02, (0, 0, 1.57), '#a83a3a', 'matte', 24, 6), *brows(1.44, -0.235, tilt=0.25)], eyes(1.35, -0.235, 0.1), None
def h_clock():  # Waiting man
    ps = [cyl(0.29, 0.29, 0.16, (0, 0, 1.33), '#b5533c', 'gloss', 32, 0.02, rot=(PI / 2, 0, 0)), cyl(0.245, 0.245, 0.02, (0, -0.085, 1.33), '#f7f2e8', 'matte', 30, rot=(PI / 2, 0, 0))]
    ps += [box((0.016, 0.012, 0.045), (0.2 * S(a), -0.098, 1.33 + 0.2 * C(a)), '#2b2420', 'matte', 0, rot=(0, a, 0)) for a in [i * PI / 6 for i in range(12)]]
    ps += [ball(0.075, (0.19 * s, 0, 1.6), '#dba63f', 'metal', 14, 10, (1, 1, 0.8)) for s in (-1, 1)] + [ball(0.055, (0.055 * s, -0.115, 1.255), '#6b6058', 'matte', 12, 8, (1.4, 0.5, 0.7), (0, 0.35 * s, 0)) for s in (-1, 1)]
    return ps, eyes(1.36, -0.105, 0.08), None
def h_stamp():  # Clerk
    return [box((0.44, 0.3, 0.12), (0, 0, 1.09), '#7d3b2e', 'gloss', 0.03), box((0.4, 0.26, 0.03), (0, 0, 1.02), '#b3261e', 'matte', 0.005), lathe([(0.19, 1.14), (0.16, 1.2), (0.17, 1.34), (0.2, 1.44), (0.16, 1.56), (0.05, 1.6)], color='#a5673f', mat='gloss', n=24), *[torus(0.052, 0.009, (0.075 * s, -0.185, 1.37), '#dba63f', 'metal', 18, 6, (PI / 2, 0, 0)) for s in (-1, 1)]], eyes(1.37, -0.172, 0.075, 0.028), None
def h_cone():  # Gary
    c = cyl(0.23, 0.05, 0.56, (0, 0, 1.36), '#f0702c', 'gloss', 28); 
    ps = [box((0.52, 0.52, 0.05), (0, 0, 1.06), '#f0702c', 'gloss', 0.03), c, lathe([(0.188, 1.225), (0.138, 1.385)], color='#fff6e4', mat='gloss', n=28), cyl(0.05, 0.045, 0.02, (0, 0, 1.645), '#c9551a', 'gloss', 16)]
    return ps + brows(1.4, -0.165, 0.07, -0.3, w=0.09) + [torus(0.05, 0.011, (0, -0.215, 1.16), '#2b2420', 'matte', 14, 6, (PI / 2, PI, 0), 0.5)], eyes(1.3, -0.17, 0.07), None
def mop(): return []
def lanyard(): return [torus(0.13, 0.008, (0, -0.03, 1.0), '#2aa198', 'matte', 22, 5, (0.5, 0, 0)), box((0.1, 0.012, 0.13), (0.06, -0.236, 0.83), '#f7f2e8', 'matte', 0.008), box((0.05, 0.014, 0.05), (0.06, -0.24, 0.85), '#ee7455', 'matte', 0.004)]

# --------------------------------------------------------------- animation. Values are (x, y, z) in WORLD axes at rest.
def cyc(t, ph=0): return S(2 * PI * (t + ph))
def ease(t): t = max(0, min(1, t)); return t * t * (3 - 2 * t)
def gait(t, leg, knee, arm, lean, bob, twist, elbow):
    d = {'spine': (lean, 0, 0), 'hips': (0, 0, 0), 'loc': (0, 0, bob * (abs(cyc(t)) - 0.6))}
    for s, k, ph in ((1, 'L', 0), (-1, 'R', 0.5)):
        a = cyc(t, ph)
        d[f'leg.{k}'] = (-leg * a, 0, 0); d[f'shin.{k}'] = (knee * max(0, S(2 * PI * (t + ph) + 1.9)) ** 1.2 + 0.06, 0, 0)
        d[f'arm.{k}'] = (arm * a, 0.12 * s * -1, 0); d[f'fore.{k}'] = (-elbow - 0.25 * max(0, -a), 0, 0)
    d['spine'] = (lean, 0.03 * cyc(t), twist * cyc(t)); d['hips'] = (0, 0, -twist * cyc(t)); d['head'] = (-lean * 0.6 + 0.03 * cyc(2 * t), 0, -twist * 0.6 * cyc(t)); d['antenna'] = (0.3 * cyc(2 * t, 0.2) - lean, 0, 0.0)
    return d
def idle(t):
    b = cyc(t); return {'loc': (0, 0, 0.008 * b - 0.008), 'spine': (0.02 * b, 0, 0), 'head': (-0.03 * b, 0, 0.12 * cyc(t / 1) * 0.6), 'arm.L': (0.05 * b, -0.12, 0), 'arm.R': (0.05 * b, 0.12, 0), 'fore.L': (-0.22, 0, 0), 'fore.R': (-0.22, 0, 0), 'leg.L': (0, -0.05, 0), 'leg.R': (0, 0.05, 0), 'antenna': (0.12 * cyc(t, .3), 0.1 * cyc(t), 0), 'eyes': blink(t)}
def blink(t): return ('scale', 0.12 if 0.62 < t < 0.665 else 1)
def jump(t):
    k = ease(t * 2.5); return {'loc': (0, 0, 0.03 * k), 'spine': (-0.12 * k, 0, 0), 'head': (-0.15 * k, 0, 0), 'arm.L': (-1.9 * k, -0.5 * k, 0), 'arm.R': (-1.5 * k, 0.5 * k, 0), 'fore.L': (-0.5 * k, 0, 0), 'fore.R': (-0.6 * k, 0, 0), 'leg.L': (-1.0 * k, 0, 0), 'shin.L': (1.25 * k, 0, 0), 'leg.R': (0.3 * k, 0, 0), 'shin.R': (0.55 * k, 0, 0), 'antenna': (0.6 * k, 0, 0)}
def fall(t):
    w = cyc(t); return {'spine': (0.16, 0, 0), 'head': (0.18, 0, 0), 'arm.L': (-0.5 + 0.35 * w, -1.5 - 0.25 * w, 0), 'arm.R': (-0.5 - 0.35 * w, 1.5 - 0.25 * w, 0), 'fore.L': (-0.4, 0, 0), 'fore.R': (-0.4, 0, 0), 'leg.L': (-0.5 + 0.2 * w, -0.1, 0), 'shin.L': (0.8, 0, 0), 'leg.R': (0.15 - 0.2 * w, 0.1, 0), 'shin.R': (0.5, 0, 0), 'antenna': (-0.7 + 0.2 * w, 0, 0)}
def land(t):
    k = (1 - t) ** 1.6 * min(1, t * 8 + 0.4); return {'loc': (0, 0, -0.17 * k), 'spine': (0.45 * k, 0, 0), 'head': (-0.25 * k, 0, 0), 'arm.L': (0.7 * k, -0.7 * k, 0), 'arm.R': (0.7 * k, 0.7 * k, 0), 'fore.L': (-0.6 * k, 0, 0), 'fore.R': (-0.6 * k, 0, 0), 'leg.L': (-0.95 * k, -0.15 * k, 0), 'shin.L': (1.6 * k, 0, 0), 'leg.R': (-0.95 * k, 0.15 * k, 0), 'shin.R': (1.6 * k, 0, 0), 'antenna': (0.8 * k, 0, 0)}
def interact(t):
    k = S(PI * min(1, t * 1.05)) ** 0.7 if t < 0.95 else 0; return {'spine': (0.2 * k, 0, 0.3 * k), 'head': (0.05 * k, 0, -0.2 * k), 'arm.R': (-1.55 * k, 0.05, 0), 'fore.R': (-0.25 * k, 0, 0), 'arm.L': (0.35 * k, -0.15, 0), 'fore.L': (-0.3, 0, 0), 'leg.L': (-0.15 * k, 0, 0), 'leg.R': (0.15 * k, 0, 0)}
def celebrate(t):
    h = abs(cyc(t)); s = cyc(t); return {'loc': (0, 0, 0.26 * h - 0.05), 'spine': (-0.1, 0.1 * s, 0.25 * s), 'head': (-0.25, 0, 0), 'arm.L': (-0.2, -2.6 + 0.3 * s, 0), 'arm.R': (-0.2, 2.6 + 0.3 * s, 0), 'fore.L': (-0.4 * h, 0, 0), 'fore.R': (-0.4 * h, 0, 0), 'leg.L': (-0.5 * h, -0.15, 0), 'shin.L': (0.9 * h + 0.15, 0, 0), 'leg.R': (-0.2 * h, 0.15, 0), 'shin.R': (0.7 * h + 0.15, 0, 0), 'antenna': (0.6 * s, 0.3 * s, 0)}
def push(t):
    d = gait(t, 0.5, 0.75, 0, 0.42, 0.03, 0.05, 0); d['arm.L'] = (-1.75 + 0.05 * cyc(t), 0.12, 0); d['arm.R'] = (-1.75 - 0.05 * cyc(t), -0.12, 0); d['fore.L'] = (-0.12, 0, 0); d['fore.R'] = (-0.12, 0, 0); d['head'] = (-0.2, 0, 0); return d
def shock(t):
    k = ease(t * 6) * (1 - ease((t - 0.75) * 4)); j = 0.05 * S(t * 60) * k; return {'loc': (0, 0, 0.05 * k * (1 - t)), 'spine': (-0.28 * k, 0, j), 'head': (-0.22 * k, 0, j * 2), 'arm.L': (-0.7 * k, -1.7 * k, 0), 'arm.R': (-0.7 * k, 1.7 * k, 0), 'fore.L': (-1.0 * k, 0, 0), 'fore.R': (-1.0 * k, 0, 0), 'leg.L': (-0.2 * k, -0.2 * k, 0), 'leg.R': (0.15 * k, 0.2 * k, 0), 'antenna': (-0.9 * k + j * 4, 0, 0), 'eyes': ('scale', 1 + 0.5 * k)}
def talk(t):
    a, b = cyc(t), cyc(t * 2, 0.1); return {'spine': (0.03 * b, 0, 0.06 * a), 'head': (0.07 * b, 0.06 * a, 0.08 * a), 'arm.L': (-0.55 - 0.2 * a, -0.25, 0), 'fore.L': (-1.0 - 0.25 * b, 0, 0), 'arm.R': (-0.35 + 0.22 * a, 0.2, 0), 'fore.R': (-0.95 + 0.3 * b, 0, 0), 'eyes': blink(t)}
def wave(t):
    a = cyc(t * 2); return {'spine': (0, -0.05, 0), 'head': (0, -0.12, 0), 'arm.R': (-0.2, 2.45, 0), 'fore.R': (0, 0.35 * a + 0.2, 0), 'arm.L': (0.05, -0.12, 0), 'fore.L': (-0.2, 0, 0), 'eyes': blink(t)}
def lookdown(t):
    k = ease(t * 2.2); return {'loc': (0, 0, -0.02 * k), 'spine': (0.24 * k, 0, 0), 'head': (0.5 * k, 0, 0.05 * S(t * 9) * k), 'arm.L': (-0.12 * k, -0.2 * k, 0), 'arm.R': (-0.12 * k, 0.2 * k, 0), 'fore.L': (-0.3 * k, 0, 0), 'fore.R': (-0.3 * k, 0, 0), 'antenna': (0.45 * k, 0, 0)}
CLIPS = {'LookDown': (lookdown, 40), 'Idle': (idle, 84), 'Walk': (lambda t: gait(t, 0.62, 1.0, 0.55, 0.07, 0.045, 0.1, 0.35), 22), 'Run': (lambda t: gait(t, 0.98, 1.55, 1.0, 0.26, 0.09, 0.16, 1.15), 17), 'Jump': (jump, 14), 'Fall': (fall, 18), 'Land': (land, 11), 'Interact': (interact, 18), 'Celebrate': (celebrate, 24), 'Push': (push, 26), 'Shock': (shock, 34), 'Talk': (talk, 48), 'Wave': (wave, 40)}

def animate(o):
    o.animation_data_create()
    for pb in o.pose.bones: pb.rotation_mode = 'QUATERNION'
    for name, (fn, L) in CLIPS.items():
        act = bpy.data.actions.new(name); act.use_fake_user = True; o.animation_data.action = act
        for f in range(0, L + 1, 1):
            d = fn(f / L)
            for pb in o.pose.bones:
                v = d.get(pb.name, (0, 0, 0)); R = pb.bone.matrix_local.to_3x3()
                if v[0] == 'scale':
                    pb.scale = (1, v[1], 1); pb.keyframe_insert('scale', frame=f); pb.rotation_quaternion = (1, 0, 0, 0)
                else:
                    W = Euler(v, 'XYZ').to_matrix(); pb.rotation_quaternion = (R.inverted() @ W @ R).to_quaternion()
                    if pb.name == 'eyes': pb.scale = (1, 1, 1); pb.keyframe_insert('scale', frame=f)
                pb.keyframe_insert('rotation_quaternion', frame=f)
                if pb.name == 'hips':
                    pb.location = R.inverted() @ Vector(d.get('loc', (0, 0, 0))); pb.keyframe_insert('location', frame=f)
        act.frame_range  # evaluated
    o.animation_data.action = bpy.data.actions['Idle']

def build(name, parts_fn, anim=False, decimate=None):
    reset(); bpy.context.scene.render.fps = 30
    o = rig(); parts = parts_fn(); m = skin(parts, o, name)
    if decimate:
        d = m.modifiers.new('Lite', 'DECIMATE'); d.ratio = decimate; bpy.context.view_layer.objects.active = m
        bpy.ops.object.modifier_move_to_index(modifier='Lite', index=0); bpy.ops.object.modifier_apply(modifier='Lite')
    if anim: animate(o)
    export(f'{OUT}/raw/{name}.glb', anims=anim)
    bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/blend/{name}.blend', compress=True)
    print(name, sum(len(p.vertices) - 2 for p in m.data.polygons), 'tris')

build('subject', subject, True)
build('subject_lite', subject, False, 0.14)  # crowd version for the ending
build('npc_intern', lambda: staff('#f7f2e8', '#3c5a78', h_mug, '#ee7455', lanyard))
build('npc_janitor', lambda: staff('#4f7f86', '#3a5d63', h_bucket, None, None, 1.08))
build('npc_office', lambda: staff('#d8c9a8', '#5b4a63', h_tray, '#6a3d58'))
build('npc_banker', lambda: staff('#2f3547', '#262b39', h_safe, '#a83a3a', None, 1.12))
build('npc_waiting', lambda: staff('#8a7a5c', '#4d4437', h_clock, '#4f7f86'))
build('npc_clerk', lambda: staff('#6c8a6e', '#4a4a42', h_stamp, '#dcc48c', None, 0.95))
build('npc_gary', lambda: staff('#f7f2e8', '#3a4a5c', h_cone, '#3f7fe8', lanyard))
