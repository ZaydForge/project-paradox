"""World kits and interactive objects."""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
import bpy
from common import *
OUT = sys.argv[-1]
PI = math.pi

def kit(name, builders, ao_dist=0.9):
    reset(); roots = []
    for i, (n, fn) in enumerate(builders.items()):
        before = set(bpy.data.objects); fn(n)
        new = [o for o in bpy.data.objects if o not in before]
        bpy.context.view_layer.update()
        bake_ao([o for o in new if o.type == 'MESH'], ao_dist, ground=n not in FLOATING)
        r = [o for o in new if o.parent is None]
        assert len(r) == 1, (n, r)
        roots += new
    tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects if o.type == 'MESH')
    export(f'{OUT}/raw/{name}.glb')
    # Lay the kit out in a row for the .blend source.
    x = 0
    for o in [o for o in bpy.data.objects if o.parent is None]:
        w = max(o.dimensions.x, 1); o.location.x += x + w / 2; x += w + 0.6
    bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/blend/{name}.blend', compress=True)
    print(f'{name}: {len(builders)} assets, {tris} tris')
FLOATING = set()

CREAM, TEAL, CORAL, WOOD, DARK, LEAF, LEAF2, STEEL = '#f2e9da', '#2aa198', '#ee7455', '#b57f50', '#2b3440', '#4f9d5d', '#7cbf6a', '#aab4bd'

# ------------------------------------------------------------------ shared
def lever(n):
    r = join([box((0.7, 0.6, 0.16), (0, 0, 0.08), '#39424e', 'metal', 0.05), box((0.44, 0.36, 0.74), (0, 0, 0.5), '#e9e3d6', 'gloss', 0.07, 3), box((0.1, 0.38, 0.5), (0, 0, 0.62), '#1f2630', 'matte', 0.02),
              cyl(0.05, 0.05, 0.5, (0, 0, 0.62), STEEL, 'metal', 12, 0, 1, (0, PI / 2, 0))], n)
    join([cyl(0.045, 0.035, 0.72, (0, 0, 0.36), STEEL, 'metal', 10), ball(0.12, (0, 0, 0.76), '#ffffff', 'glow', 16, 10)], 'lever_arm', r).location = (0, 0, 0.62)
def button(n):
    r = join([lathe([(0.5, 0), (0.5, 0.1), (0.3, 0.2), (0.24, 0.78), (0.42, 0.88), (0.44, 1.0), (0.4, 1.03)], color='#e9e3d6', mat='gloss'), torus(0.36, 0.05, (0, 0, 1.03), '#f0b52e', 'gloss', 28, 8)], n)
    join([lathe([(0.28, 0), (0.29, 0.1), (0.24, 0.17), (0.1, 0.2)], color='#e02f2f', mat='gloss')], 'button_cap', r).location = (0, 0, 1.03)
def checkpoint(n):
    join([lathe([(0.34, 0), (0.34, 0.08), (0.12, 0.16), (0.07, 0.3), (0.06, 1.5)], color='#39424e', mat='metal', n=16), torus(0.3, 0.035, (0, 0, 1.85), '#e9e3d6', 'gloss', 32, 8, (PI / 2, 0, 0)), box((0.03, 0.04, 0.24), (0, 0, 1.93), '#ffffff', 'glow', 0.01), box((0.18, 0.04, 0.03), (0.08, 0, 1.85), '#ffffff', 'glow', 0.01), ball(0.03, (0, 0, 1.85), '#ffffff', 'glow', 8, 6)], n)
def file_(n):
    join([box((0.62, 0.05, 0.46), (0, 0.03, 0), '#d8b45c', 'matte', 0.015), box((0.24, 0.05, 0.1), (-0.17, 0.03, 0.26), '#d8b45c', 'matte', 0.015), box((0.56, 0.03, 0.42), (0.01, -0.01, 0.02), '#f7f3e8', 'matte', 0.008),
          box((0.62, 0.04, 0.42), (0, -0.045, -0.02), '#e6c574', 'matte', 0.015), text('REDACTED', 0.095, (0, -0.07, 0.0), '#b3261e', rot=(PI / 2, 0.25, 0)), torus(0.06, 0.012, (0.2, -0.03, 0.22), STEEL, 'metal', 14, 6, (PI / 2, 0, 0))], n)
def crate(n, glow, body, edge):
    s = 1.0; ps = [box((0.9, 0.9, 0.9), (0, 0, 0), body, 'matte', 0.03)]
    e = 0.13
    for a in (-1, 1):
        for b in (-1, 1):
            k = 0.5 - e / 2
            ps += [box((s, e, e), (0, a * k, b * k), edge, 'metal', 0.025), box((e, s, e), (a * k, 0, b * k), edge, 'metal', 0.025), box((e, e, s), (a * k, b * k, 0), edge, 'metal', 0.025)]
    for ax in range(3):
        for sgn in (-1, 1):
            loc = [0, 0, 0]; loc[ax] = 0.455 * sgn; rot = [(0, PI / 2, 0), (PI / 2, 0, 0), (0, 0, 0)][ax]
            ps += [torus(0.2, 0.025, loc, glow, 'glow', 24, 6, rot)]
            sz = [0.04, 0.04, 0.04]; o = [0, 0, 0]
            if ax == 2: sz = [0.03, 0.17, 0.03]; o = [0, 0.07, 0]
            else: sz = [0.03, 0.03, 0.17]; o = [0, 0, 0.07]
            ps.append(box(sz, [loc[i] + o[i] for i in range(3)], glow, 'glow', 0.008))
    join(ps, n)
def door(n):
    r = join([box((0.16, 0.3, 2.5), (-0.83, 0, 1.25), '#39424e', 'metal', 0.03), box((0.16, 0.3, 2.5), (0.83, 0, 1.25), '#39424e', 'metal', 0.03), box((1.82, 0.3, 0.18), (0, 0, 2.5), '#39424e', 'metal', 0.03), box((1.5, 0.02, 2.4), (0, 0.02, 1.2), '#0c0d14', 'matte', 0)], n)
    leaf = join([box((1.5, 0.1, 2.4), (0.75, 0, 1.2), '#c9583f', 'gloss', 0.03), box((1.14, 0.04, 0.9), (0.75, -0.05, 1.75), '#a8432d', 'gloss', 0.03), box((1.14, 0.04, 0.8), (0.75, -0.05, 0.62), '#a8432d', 'gloss', 0.03), ball(0.065, (1.36, -0.1, 1.15), '#e0b34a', 'metal', 12, 8)], 'door_leaf', r); leaf.location = (-0.75, 0, 0)
def exit_(n):
    ps = [box((3.4, 0.9, 0.16), (0, 0, 0.0), '#39424e', 'metal', 0.05)]
    for s in (-1, 1): ps += [box((0.34, 0.56, 2.9), (1.42 * s, 0, 1.45), '#e9e3d6', 'gloss', 0.08, 3), box((0.05, 0.6, 2.3), (1.24 * s, 0, 1.4), '#ffffff', 'glow', 0.01), box((0.4, 0.62, 0.3), (1.42 * s, 0, 0.35), '#39424e', 'metal', 0.05)]
    ps += [box((3.2, 0.6, 0.5), (0, 0, 3.0), '#e9e3d6', 'gloss', 0.1, 3), box((2.4, 0.64, 0.05), (0, 0, 2.74), '#ffffff', 'glow', 0.01)]
    join(ps, n)
def trophy(n):
    ps = [lathe([(0.3, 0), (0.3, 0.12), (0.22, 0.16)], color='#5b3a26', mat='gloss'), lathe([(0.16, 0.16), (0.07, 0.24), (0.06, 0.38), (0.12, 0.44), (0.28, 0.6), (0.34, 0.86), (0.35, 1.0), (0.31, 1.0), (0.28, 0.84), (0.05, 0.62)], color='#f0bb3a', mat='metal')]
    for s in (-1, 1): ps.append(torus(0.15, 0.03, (0.36 * s, 0, 0.8), '#f0bb3a', 'metal', 20, 8, (PI / 2, 0, 0)))
    ps += [text('YOU TRIED', 0.085, (0, -0.31, 0.07), '#f7e7b0')]
    join(ps, n)
def echopad(n):
    join([lathe([(0.95, 0), (0.95, 0.06), (0.86, 0.09), (0.3, 0.09)], color='#39424e', mat='metal', n=36), torus(0.74, 0.03, (0, 0, 0.09), '#ffffff', 'glow', 40, 6), torus(0.46, 0.02, (0, 0, 0.09), '#ffffff', 'glow', 32, 6), box((0.12, 0.12, 1.0), (0, 0.8, 0.5), '#e9e3d6', 'gloss', 0.03), box((0.44, 0.1, 0.3), (0, 0.78, 1.08), '#1f2630', 'gloss', 0.03, rot=(-0.3, 0, 0)), torus(0.09, 0.015, (0, 0.71, 1.09), '#ffffff', 'glow', 18, 6, (PI / 2 - 0.3, 0, 0))], n)

def admin(n):
    r = join([ball(0.5, (0, 0, 0), '#f4f1ea', 'gloss', 36, 22), torus(0.36, 0.055, (0, -0.36, 0), '#39424e', 'metal', 40, 10, (PI / 2, 0, 0)), ball(0.35, (0, -0.27, 0), '#0d1118', 'gloss', 28, 16, (1, 0.65, 1)),
              box((0.05, 0.34, 0.16), (0.5, 0.05, 0), '#2aa198', 'gloss', 0.02), box((0.05, 0.34, 0.16), (-0.5, 0.05, 0), '#2aa198', 'gloss', 0.02), cyl(0.02, 0.02, 0.3, (0, 0.1, 0.6), STEEL, 'metal', 8), ball(0.05, (0, 0.1, 0.77), '#ffffff', 'glow', 12, 8)], n)
    join([torus(0.15, 0.035, (0, 0, 0), '#ffffff', 'glow', 32, 8, (PI / 2, 0, 0)), ball(0.07, (0, 0, 0), '#ffffff', 'glow', 14, 10, (1, 0.4, 1))], 'admin_iris', r).location = (0, -0.5, 0)
    for s, nm in ((1, 'lid_top'), (-1, 'lid_bottom')):
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=28, v_segments=16, radius=0.535)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z * s < -0.001 or v.co.y > 0.12], context='VERTS')
        from common import _finish
        o = _finish(bm, '#dcd6c8', 'gloss'); join([o], nm, r)
    join([torus(0.8, 0.025, (0, 0, 0), '#e9e3d6', 'gloss', 48, 8), *[box((0.12, 0.05, 0.07), (0.8 * math.cos(a), 0.8 * math.sin(a), 0), '#2aa198', 'glow', 0.015, rot=(0, 0, a + PI / 2)) for a in (0.4, 2.5, 4.6)]], 'admin_ring', r).rotation_euler = (0.35, 0.2, 0)

# ------------------------------------------------------------------ world 1
def plant_leaves(cx, cz, n, L, seed, cols=(LEAF, LEAF2), w=0.16):
    R = random.Random(seed); ps = []
    for i in range(n):
        a = 2 * PI * i / n + R.random() * 0.5; tilt = 0.35 + R.random() * 0.75; l = L * (0.7 + R.random() * 0.5)
        bm = bmesh.new(); prev = None
        for k in range(6):
            t = k / 5; ww = w * math.sin(PI * min(1, t * 0.9 + 0.08)) + 0.004; bend = tilt + t * 0.9
            x = l * t * math.sin(bend) * 0.8; z = l * t * math.cos(bend * 0.8)
            row = [bm.verts.new((x, -ww, z - 0.02)), bm.verts.new((x, 0, z + 0.02)), bm.verts.new((x, ww, z - 0.02))]
            if prev: bm.faces.new((prev[0], row[0], row[1], prev[1])); bm.faces.new((prev[1], row[1], row[2], prev[2]))
            prev = row
        g = bmesh.ops.duplicate(bm, geom=list(bm.faces)); bmesh.ops.reverse_faces(bm, faces=[f for f in g['geom'] if isinstance(f, bmesh.types.BMFace)])
        from common import _finish
        ps.append(_finish(bm, cols[i % len(cols)], 'matte', loc=(cx, 0, cz), rot=(0, 0, a)))
    return ps
def w1_window(n):
    ps = []; W, H = 1.5, 2.6
    for s in (-1, 1): ps.append(box((0.22, 0.42, H), (W * s, -0.1, 0.6 + H / 2), CREAM, 'matte', 0.05))
    ps.append(box((3.5, 0.6, 0.2), (0, -0.16, 0.55), CREAM, 'matte', 0.06)); ps.append(torus(W, 0.13, (0, -0.1, 0.6 + H), CREAM, 'matte', 28, 8, (PI / 2, 0, 0), 0.5, 1.6))
    bm = bmesh.new(); vs = [bm.verts.new((-W, 0, 0.6)), bm.verts.new((W, 0, 0.6))] + [bm.verts.new((W * math.cos(PI * i / 20), 0, 0.6 + H + W * math.sin(PI * i / 20))) for i in range(21)]
    bm.faces.new(vs)
    from common import _finish
    g = _finish(bm, '#bfeaf2', 'glow'); recolor(g, lambda c: '#8fd3ea' if c.z > 2.4 else '#ffe9c4'); ps.append(g)
    ps += [box((0.07, 0.1, H + W), (0, -0.06, 0.6 + (H + W) / 2), CREAM, 'matte', 0.02), box((2 * W, 0.1, 0.07), (0, -0.06, 1.9), CREAM, 'matte', 0.02), box((2 * W, 0.1, 0.07), (0, -0.06, 3.2), CREAM, 'matte', 0.02)]
    join(ps, n)
def w1_planter(n): join([lathe([(0.34, 0), (0.46, 0.08), (0.52, 0.62), (0.56, 0.66), (0.56, 0.74), (0.46, 0.74), (0.44, 0.66)], color=CORAL, mat='gloss', n=28), cyl(0.45, 0.45, 0.04, (0, 0, 0.65), '#4a3426', 'matte', 20), *plant_leaves(0, 0.66, 13, 1.15, 4)], n)
def w1_pot(n): join([lathe([(0.34, 0), (0.46, 0.08), (0.52, 0.62), (0.56, 0.66), (0.56, 0.74), (0.46, 0.74), (0.44, 0.66)], color=CORAL, mat='gloss', n=28), cyl(0.45, 0.45, 0.04, (0, 0, 0.65), '#4a3426', 'matte', 20)], n)
def w1_leaves(n): join(plant_leaves(0, 0, 13, 1.15, 4), n)
def w1_bench(n): join([box((2.2, 0.56, 0.12), (0, 0, 0.5), WOOD, 'gloss', 0.05, 3), box((2.2, 0.1, 0.44), (0, 0.28, 0.86), WOOD, 'gloss', 0.045, 3, (-0.14, 0, 0)), *[box((0.1, 0.5, 0.46), (x, 0, 0.23), TEAL, 'metal', 0.03) for x in (-0.86, 0.86)], ball(0.17, (-0.62, 0.05, 0.68), CORAL, 'matte', 16, 10, (1.3, 0.7, 1))], n)
def w1_desk(n): join([box((2.6, 0.9, 0.09), (0, 0, 1.02), WOOD, 'gloss', 0.035), box((2.4, 0.12, 0.96), (0, -0.32, 0.5), CREAM, 'gloss', 0.05), box((2.42, 0.03, 0.1), (0, -0.39, 0.7), TEAL, 'glow', 0.01), box((0.62, 0.05, 0.42), (0.5, 0.1, 1.42), DARK, 'gloss', 0.02), box((0.56, 0.01, 0.36), (0.5, 0.07, 1.42), '#6fd6d0', 'glow', 0), box((0.08, 0.08, 0.2), (0.5, 0.12, 1.14), STEEL, 'metal', 0.01), cyl(0.06, 0.05, 0.14, (-0.5, 0, 1.13), CORAL, 'gloss', 14), lathe([(0.11, 0), (0.1, 0.05), (0.02, 0.1)], (-0.95, -0.1, 1.07), '#e0b34a', 'metal', 16)], n)
def w1_cooler(n): join([box((0.46, 0.44, 1.0), (0, 0, 0.5), CREAM, 'gloss', 0.05, 3), lathe([(0.1, 1.0), (0.12, 1.06), (0.2, 1.14), (0.21, 1.5), (0.17, 1.58), (0.04, 1.6)], color='#8ed3e8', mat='glass', n=20), box((0.3, 0.1, 0.2), (0, -0.2, 0.74), DARK, 'matte', 0.02), box((0.05, 0.05, 0.05), (-0.07, -0.26, 0.8), '#e2553e', 'gloss', 0.01), box((0.05, 0.05, 0.05), (0.07, -0.26, 0.8), '#3f8fe0', 'gloss', 0.01)], n)
def w1_lamp(n): join([lathe([(0.24, 0), (0.24, 0.05), (0.04, 0.08), (0.03, 2.0)], color=TEAL, mat='metal', n=16), ball(0.27, (0, 0, 2.2), '#fff0cf', 'glow', 20, 14)], n)
def w1_tree(n):
    ps = [lathe([(0.24, -3), (0.17, 0), (0.12, 1.6), (0.07, 2.7)], color='#7d5a3e', mat='matte', n=12)]
    for i, (x, y, z, r) in enumerate([(0, 0, 3.0, 1.05), (0.8, 0.2, 2.5, 0.72), (-0.75, -0.1, 2.6, 0.78), (0.2, -0.5, 3.6, 0.7), (-0.2, 0.5, 3.4, 0.7)]): ps.append(recolor(ico(r, (x, y, z), LEAF, 'matte', 2, 0.16, (1, 1, 0.8), seed=i, smooth=True), lambda c: LEAF2 if c.z > 3.1 else LEAF))
    join(ps, n)

# ------------------------------------------------------------------ world 2
def w2_tank(n): join([*[box((0.1, 0.1, 1.1), (0.6 * a, 0.6 * b, 0.55), '#4b3b46', 'metal', 0.01) for a in (-1, 1) for b in (-1, 1)], cyl(0.92, 0.92, 1.5, (0, 0, 1.85), '#9b5b45', 'matte', 18, 0.02), *[torus(0.93, 0.025, (0, 0, z), '#4b3b46', 'metal', 28, 6) for z in (1.3, 1.85, 2.4)], cyl(1.05, 0.05, 0.6, (0, 0, 2.9), '#5a4a63', 'matte', 18)], n)
def w2_ac(n): join([box((1.3, 0.7, 0.9), (0, 0, 0.5), '#b9b2b8', 'metal', 0.05), torus(0.3, 0.03, (-0.2, -0.36, 0.52), '#4a4350', 'metal', 24, 6, (PI / 2, 0, 0)), cyl(0.28, 0.28, 0.02, (-0.2, -0.35, 0.52), '#241f2e', 'matte', 20, rot=(PI / 2, 0, 0)), *[box((0.52, 0.03, 0.07), (-0.2, -0.37, 0.52), '#8d8693', 'metal', 0.01, rot=(0, a, 0)) for a in (0, 1.05, 2.1)], *[box((0.3, 0.02, 0.04), (0.42, -0.36, 0.3 + i * 0.1), '#4a4350', 'matte', 0) for i in range(5)]], n)
def w2_lamp(n): join([lathe([(0.2, 0), (0.18, 0.2), (0.07, 0.3), (0.05, 2.9)], color='#3a2f4a', mat='metal', n=12), torus(0.3, 0.04, (0.3, 0, 2.9), '#3a2f4a', 'metal', 20, 8, (PI / 2, 0, 0), 0.5), ball(0.21, (0.6, 0, 2.72), '#ffb066', 'glow', 18, 12), cyl(0.26, 0.05, 0.18, (0.6, 0, 2.95), '#3a2f4a', 'metal', 16)], n)
def w2_antenna(n): join([cyl(0.04, 0.02, 3.4, (0, 0, 1.7), '#6d6478', 'metal', 8), *[box((0.9 - i * 0.15, 0.03, 0.03), (0, 0, 2.1 + i * 0.3), '#6d6478', 'metal', 0) for i in range(4)], ball(0.07, (0, 0, 3.45), '#ff4d5e', 'glow', 12, 8), box((0.4, 0.4, 0.1), (0, 0, 0.05), '#3a2f4a', 'metal', 0.02)], n)
def w2_vent(n): join([cyl(0.24, 0.24, 0.9, (0, 0, 0.45), '#8d8693', 'metal', 16), *[box((0.5, 0.05, 0.36), (0, 0, 1.08), '#b9b2b8', 'metal', 0.01, rot=(0.0, 0, a)) for a in (0, PI / 4, PI / 2, 3 * PI / 4)], ball(0.3, (0, 0, 1.24), '#b9b2b8', 'metal', 16, 8, (1, 1, 0.45))], n)
def w2_billboard(n): join([*[box((0.18, 0.18, 3.2), (x, 0.15, 1.6), '#3a2f4a', 'metal', 0.02) for x in (-2, 2)], box((5.6, 0.2, 2.6), (0, 0.08, 4.1), '#2a2138', 'metal', 0.05), *[ball(0.08, (-2.6 + i * 0.52, -0.1, 5.5), '#ffcf7a', 'glow', 8, 6) for i in range(11)]], n)
def tower(n, w, d, h, base, seed, hat):
    R = random.Random(seed); ps = [box((w, d, h), (0, 0, h / 2), base, 'matte', 0.12), box((w + 0.5, d + 0.5, 0.5), (0, 0, h), '#2c2340', 'matte', 0.1)]
    fl = int(h / 2.2)
    for f in range(fl):
        ps.append(box((w + 0.16, d + 0.16, 0.12), (0, 0, 1.2 + f * 2.2), '#2c2340', 'matte', 0))
        for sx in (-1, 1):
            for i in range(int(w / 1.5)):
                if R.random() < 0.42: ps.append(box((0.8, 0.06, 1.1), (-w / 2 + 1 + i * 1.5, sx * d / 2, 2.2 + f * 2.2), R.choice(['#ffb35c', '#ff8a5c', '#ffd98a', '#7fd6e8']), 'glow', 0))
                else: ps.append(box((0.8, 0.06, 1.1), (-w / 2 + 1 + i * 1.5, sx * d / 2, 2.2 + f * 2.2), '#1c1730', 'gloss', 0))
    ps += hat(h, w); join(ps, n)
def w2_tower_a(n): tower(n, 7, 6, 26, '#6a4a6e', 1, lambda h, w: [cyl(2.4, 0.2, 5, (0, 0, h + 2.5), '#3d2f57', 'matte', 4, rot=(0, 0, PI / 4))])
def w2_tower_b(n): tower(n, 9, 7, 18, '#8a5560', 2, lambda h, w: [box((4, 4, 4), (0.8, 0, h + 2), '#6a4a6e', 'matte', 0.1), cyl(0.1, 0.03, 5, (0.8, 0, h + 6), '#3d2f57', 'metal', 8)])
def w2_tower_c(n): tower(n, 5, 5, 34, '#46406e', 3, lambda h, w: [ball(2.4, (0, 0, h), '#c9785a', 'metal', 20, 12), cyl(0.12, 0.02, 4, (0, 0, h + 4), '#3d2f57', 'metal', 8)])

# ------------------------------------------------------------------ world 3
GREEN, MANILA, PUTTY = '#5d7a5f', '#dcc48c', '#b8b19c'
def w3_desk(n): join([box((2.2, 0.9, 0.08), (0, 0, 0.86), '#8c6a47', 'gloss', 0.03), box((0.6, 0.8, 0.8), (-0.75, 0, 0.42), PUTTY, 'metal', 0.03), box((0.6, 0.8, 0.8), (0.75, 0, 0.42), PUTTY, 'metal', 0.03), *[box((0.2, 0.03, 0.04), (x, -0.42, z), '#5a564b', 'metal', 0) for x in (-0.75, 0.75) for z in (0.3, 0.6)], box((0.5, 0.46, 0.42), (0.2, 0.1, 1.12), '#d3cbb2', 'gloss', 0.06, 3), box((0.38, 0.02, 0.28), (0.2, -0.14, 1.14), '#7fd18a', 'glow', 0), *[box((0.34, 0.26, 0.025), (-0.7 + R * 0.02, -0.1, 0.92 + R * 0.028), '#f3eedd', 'matte', 0, rot=(0, 0, R * 0.13)) for R in range(7)]], n)
def w3_cabinet(n): join([box((0.82, 0.72, 1.9), (0, 0, 0.95), GREEN, 'metal', 0.03), *[x for i in range(4) for x in (box((0.72, 0.04, 0.4), (0, -0.36, 0.28 + i * 0.45), '#6c8a6e', 'metal', 0.015), box((0.2, 0.05, 0.03), (0, -0.4, 0.34 + i * 0.45), '#d8d2be', 'metal', 0), box((0.22, 0.02, 0.09), (0, -0.385, 0.2 + i * 0.45), '#f3eedd', 'matte', 0))], box((0.5, 0.04, 0.3), (0.05, -0.42, 1.72), MANILA, 'matte', 0.01, rot=(-0.4, 0.1, 0))], n)
def w3_plant(n): join([lathe([(0.24, 0), (0.32, 0.46), (0.35, 0.46), (0.35, 0.52), (0.28, 0.52)], color='#7d6b58', n=20), cyl(0.28, 0.28, 0.03, (0, 0, 0.47), '#4a3f33', 'matte', 16), *plant_leaves(0, 0.46, 9, 0.9, 9, ('#a08a4a', '#8a7a48'), 0.09), box((0.3, 0.02, 0.18), (0.3, -0.2, 0.75), '#f3eedd', 'matte', 0), text('FINE', 0.1, (0.3, -0.22, 0.75), '#b3261e')], n)
def w3_papers(n):
    R = random.Random(5); join([box((0.42, 0.32, 0.03), (R.uniform(-0.05, 0.05) + (0.5 if i > 34 else 0), R.uniform(-0.04, 0.04), 0.016 + (i if i <= 34 else i - 35) * 0.031), R.choice(['#f3eedd', '#f3eedd', MANILA, '#e8e0c8']), 'matte', 0, rot=(0, 0, R.uniform(-0.25, 0.25))) for i in range(52)], n)
def w3_chair(n): join([box((0.6, 0.58, 0.12), (0, 0, 0.55), '#c4683d', 'matte', 0.05, 3), box((0.56, 0.1, 0.6), (0, 0.29, 1.0), '#c4683d', 'matte', 0.045, 3, (-0.12, 0, 0)), cyl(0.04, 0.04, 0.4, (0, 0, 0.32), STEEL, 'metal', 10), *[box((0.34, 0.06, 0.05), (0.17 * math.cos(a), 0.17 * math.sin(a), 0.1), DARK, 'metal', 0.01, rot=(0, 0, a)) for a in [i * 2 * PI / 5 for i in range(5)]], *[ball(0.05, (0.33 * math.cos(a), 0.33 * math.sin(a), 0.05), '#1c1c1c', 'gloss', 8, 6) for a in [i * 2 * PI / 5 for i in range(5)]]], n)
def w3_strip(n): join([box((3.4, 0.5, 0.12), (0, 0, 0.1), '#d8d2be', 'metal', 0.02), box((3.2, 0.36, 0.05), (0, 0, 0.02), '#f4ffe6', 'glow', 0.01), *[cyl(0.012, 0.012, 3, (x, 0, 1.6), '#8a8672', 'metal', 6) for x in (-1.4, 1.4)]], n)
def w3_stack(n):
    ps = []; R = random.Random(8)
    for i in range(4):
        for j in range(5): ps.append(box((0.98, 0.9, 1.98), (i * 1.02 - 1.5 + R.uniform(-0.05, 0.05), R.uniform(-0.1, 0.1), 1 + j * 2.02), R.choice([GREEN, '#51694f', '#6b7d62', '#7a735c']), 'metal', 0.03, 1));
        for j in range(5):
            for k in range(4): ps.append(box((0.8, 0.04, 0.4), (i * 1.02 - 1.5, -0.47, 0.35 + j * 2.02 + k * 0.46), '#6c8a6e' if R.random() < 0.85 else MANILA, 'metal', 0))
    join(ps, n)

# ------------------------------------------------------------------ world 4
SL, VI, CY = '#4a4568', '#8a5cf0', '#6fe6ff'
def w4_shard(n): join([ico(0.55, (0, 0, 0.75), SL, 'gloss', 1, 0.3, (0.55, 0.5, 1.7), (0.15, 0.2, 0), 3), ico(0.36, (0.5, 0.1, 0.42), '#5c5484', 'gloss', 1, 0.3, (0.5, 0.5, 1.5), (-0.1, 0.4, 0), 5), ico(0.28, (-0.42, -0.1, 0.32), VI, 'glow', 1, 0.2, (0.45, 0.45, 1.5), (0, -0.4, 0), 7)], n)
def w4_pillar(n): join([box((0.9, 0.9, 0.24), (0, 0, 0.12), SL, 'matte', 0.05), cyl(0.33, 0.3, 1.5, (0, 0, 0.98), '#5c5484', 'matte', 14, 0.02), cyl(0.3, 0.29, 0.7, (0.12, 0, 2.25), '#5c5484', 'matte', 14, 0.02, rot=(0, 0.14, 0)), cyl(0.29, 0.28, 0.55, (-0.1, 0.05, 3.15), '#5c5484', 'matte', 14, 0.02, rot=(0.1, -0.2, 0)), box((0.86, 0.86, 0.22), (0.1, 0, 3.75), SL, 'matte', 0.05, rot=(0, 0.2, 0.3)), torus(0.31, 0.02, (0.02, 0, 1.8), CY, 'glow', 20, 6), torus(0.3, 0.02, (0.02, 0, 2.72), CY, 'glow', 20, 6)], n)
def gear(R, t, teeth, col, mat='metal', loc=(0, 0, 0), rot=(PI / 2, 0, 0)):
    bm = bmesh.new(); top, bot = [], []
    for i in range(teeth * 4):
        a = 2 * PI * i / (teeth * 4); r = R if i % 4 in (0, 1) else R * 0.82
        top.append((r * math.cos(a), r * math.sin(a)))
    k = len(top); inn = [(R * 0.52 * math.cos(2 * PI * i / k), R * 0.52 * math.sin(2 * PI * i / k)) for i in range(k)]
    V = lambda pts, z: [bm.verts.new((x, y, z)) for x, y in pts]
    A, B, C, D = V(top, t / 2), V(top, -t / 2), V(inn, t / 2), V(inn, -t / 2)
    for i in range(k):
        j = (i + 1) % k
        bm.faces.new((A[i], A[j], C[j], C[i])[::-1]); bm.faces.new((B[i], B[j], D[j], D[i])); bm.faces.new((A[i], A[j], B[j], B[i])); bm.faces.new((C[i], C[j], D[j], D[i])[::-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    from common import _finish
    return _finish(bm, col, mat, 0, 1, False, loc, rot)
def w4_gear(n): join([gear(1.0, 0.24, 14, '#b08a4a'), *[box((0.14, 0.18, 1.1), (0, 0, 0), '#8f6d38', 'metal', 0.02, rot=(0, a, 0)) for a in (0, PI / 3, 2 * PI / 3)], cyl(0.2, 0.2, 0.34, (0, 0, 0), '#d8b36a', 'metal', 16, 0.03, rot=(PI / 2, 0, 0))], n)
def w4_clock(n):
    ps = [torus(1.0, 0.09, (0, 0, 0), '#b08a4a', 'metal', 48, 10, (PI / 2, 0.5, 0), 0.82), box((0.07, 0.05, 0.72), (0.14, -0.06, 0.28), CY, 'glow', 0.01, rot=(0, 0.45, 0)), box((0.09, 0.05, 0.5), (-0.18, -0.06, 0.02), CY, 'glow', 0.01, rot=(0, -1.4, 0)), cyl(0.09, 0.09, 0.12, (0, -0.05, 0), '#d8b36a', 'metal', 14, rot=(PI / 2, 0, 0))]
    for i in range(12):
        if i in (4, 5): continue
        a = 2 * PI * i / 12; ps.append(box((0.05, 0.05, 0.2 if i % 3 == 0 else 0.12), (0.82 * math.sin(a), 0, 0.82 * math.cos(a)), '#f1e4c4', 'glow', 0, rot=(0, a, 0)))
    for i, (x, z, r) in enumerate([(1.25, -0.5, 0.12), (1.1, -0.95, 0.09), (0.7, -1.2, 0.14), (1.5, -0.9, 0.06)]): ps.append(ico(r, (x, 0.05 * i, z), '#b08a4a', 'metal', 1, 0.4, seed=i))
    join(ps, n)
def w4_hourglass(n): join([cyl(0.42, 0.42, 0.1, (0, 0, 0.05), '#b08a4a', 'metal', 20, 0.02), cyl(0.42, 0.42, 0.1, (0, 0, 1.45), '#b08a4a', 'metal', 20, 0.02), lathe([(0.3, 0.1), (0.32, 0.3), (0.2, 0.6), (0.05, 0.75), (0.2, 0.9), (0.32, 1.2), (0.3, 1.4)], color='#a9d8f0', mat='glass', n=22), lathe([(0.02, 0.8), (0.16, 0.94), (0.26, 1.12), (0.02, 1.13)], color='#ffc46a', mat='glow', n=18), *[cyl(0.03, 0.03, 1.4, (0.36 * math.cos(a), 0.36 * math.sin(a), 0.75), '#8f6d38', 'metal', 8) for a in (0.5, 2.6, 4.7)]], n)
def w4_rock(n): join([ico(1.0, (0, 0, 0), SL, 'matte', 2, 0.28, (1.3, 1.0, 0.7), seed=11), ico(0.5, (0.9, 0.3, -0.3), '#3a3556', 'matte', 1, 0.3, seed=12), ico(0.22, (-0.4, -0.5, 0.55), VI, 'glow', 1, 0.2, (0.5, 0.5, 1.6), seed=13)], n)

# ------------------------------------------------------------------ world 5
MB, GD, BK = '#f3f0ea', '#dba63f', '#17171f'
def w5_monolith(n): join([box((1.8, 1.1, 6), (0, 0, 3), BK, 'gloss', 0.05), *[box((0.5 if (i * 7) % 3 else 0.9, 0.03, 0.05), (-0.35 + 0.35 * ((i * 5) % 3), -0.56, 0.6 + i * 0.36), '#ffd98a' if i % 4 else '#7fe0ff', 'glow', 0) for i in range(14)], box((1.94, 1.24, 0.14), (0, 0, 0.1), GD, 'metal', 0.03), box((1.94, 1.24, 0.14), (0, 0, 5.95), GD, 'metal', 0.03)], n)
def w5_pillar(n): join([box((0.9, 0.9, 0.2), (0, 0, 0.1), MB, 'gloss', 0.04), lathe([(0.36, 0.2), (0.3, 0.34), (0.27, 1.8), (0.25, 3.4), (0.34, 3.6)], color=MB, mat='gloss', n=20), torus(0.31, 0.04, (0, 0, 0.36), GD, 'metal', 24, 8), torus(0.28, 0.04, (0, 0, 3.42), GD, 'metal', 24, 8), box((0.86, 0.86, 0.2), (0, 0, 3.7), MB, 'gloss', 0.04), ball(0.24, (0, 0, 4.02), '#ffe2a0', 'glow', 18, 12)], n)
def w5_console(n): join([box((1.5, 0.6, 0.8), (0, 0, 0.4), MB, 'gloss', 0.06, 3), box((1.5, 0.62, 0.05), (0, -0.05, 0.88), GD, 'metal', 0.01, rot=(0.35, 0, 0)), box((1.3, 0.06, 0.9), (0, 0.2, 1.5), BK, 'gloss', 0.03), box((1.2, 0.01, 0.8), (0, 0.165, 1.5), '#5fbfd8', 'glow', 0), *[box((0.08, 0.02, 0.1 + 0.1 * ((i * 5) % 4)), (-0.5 + i * 0.14, 0.15, 1.3), '#ffffff', 'glow', 0) for i in range(8)]], n)
def w5_arch(n): join([*[box((0.7, 0.9, 4), (1.9 * s, 0, 2), MB, 'gloss', 0.08) for s in (-1, 1)], torus(1.9, 0.36, (0, 0, 4), MB, 'gloss', 28, 10, (PI / 2, 0, 0), 0.5, 1.2), torus(1.9, 0.07, (0, -0.42, 4), GD, 'metal', 28, 8, (PI / 2, 0, 0), 0.5)], n)
def w5_ring(n): join([torus(1.6, 0.09, (0, 0, 0), GD, 'metal', 56, 10, (PI / 2, 0, 0)), torus(1.3, 0.05, (0, 0, 0), MB, 'gloss', 48, 8, (PI / 2 + 0.5, 0.3, 0)), torus(1.02, 0.04, (0, 0, 0), GD, 'metal', 44, 8, (PI / 2 - 0.5, -0.4, 0)), ball(0.36, (0, 0, 0), '#fff0c4', 'glow', 24, 16)], n)

FLOATING.update({'file', 'crate_cyan', 'crate_amber', 'admin', 'w4_gear', 'w4_clock', 'w4_rock', 'w5_ring', 'w3_strip'})
kit('shared', {'lever': lever, 'button': button, 'checkpoint': checkpoint, 'file': file_, 'door': door, 'exit': exit_, 'trophy': trophy, 'echopad': echopad, 'admin': admin,
               'crate_cyan': lambda n: crate(n, '#5fe8ff', '#c9d6da', '#41525e'), 'crate_amber': lambda n: crate(n, '#ffb52e', '#8a6a43', '#3c3026')})
kit('w1', {f.__name__: f for f in (w1_window, w1_planter, w1_pot, w1_leaves, w1_bench, w1_desk, w1_cooler, w1_lamp, w1_tree)})
kit('w2', {f.__name__: f for f in (w2_tank, w2_ac, w2_lamp, w2_antenna, w2_vent, w2_billboard, w2_tower_a, w2_tower_b, w2_tower_c)})
kit('w3', {f.__name__: f for f in (w3_desk, w3_cabinet, w3_plant, w3_papers, w3_chair, w3_strip, w3_stack)})
kit('w4', {f.__name__: f for f in (w4_shard, w4_pillar, w4_gear, w4_clock, w4_hourglass, w4_rock)})
kit('w5', {f.__name__: f for f in (w5_monolith, w5_pillar, w5_console, w5_arch, w5_ring)})
