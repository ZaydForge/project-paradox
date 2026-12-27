"""Shared modelling helpers: palette-coloured primitives, baked vertex AO, GLB export."""
import bpy, bmesh, math, random
from mathutils import Vector, Matrix, Euler
from mathutils.bvhtree import BVHTree

MATS = {  # name: (metallic, roughness)
    'matte': (0.0, 0.78), 'gloss': (0.0, 0.28), 'metal': (0.85, 0.36), 'glow': (0.0, 0.5), 'glow_time': (0.0, 0.5), 'glass': (0.0, 0.05),
}

def lin(h):
    if isinstance(h, str):
        h = int(h.lstrip('#'), 16)
    c = [((h >> s) & 255) / 255 for s in (16, 8, 0)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for n, (m, r) in MATS.items():
        mat = bpy.data.materials.new(n)
        mat.use_nodes = True
        nt = mat.node_tree
        b = next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED')
        b.inputs['Metallic'].default_value = m
        b.inputs['Roughness'].default_value = r
        vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
        nt.links.new(vc.outputs['Color'], b.inputs['Base Color'])
        if n.startswith('glow'):
            nt.links.new(vc.outputs['Color'], b.inputs['Emission Color'])
            b.inputs['Emission Strength'].default_value = 1.0
        mat.use_fake_user = True

def _finish(bm, color, mat, bevel=0.0, seg=1, smooth=True, loc=(0, 0, 0), rot=(0, 0, 0)):
    if bevel > 0:
        es = [e for e in bm.edges if e.is_manifold and e.calc_face_angle(0) > 0.5]
        bmesh.ops.bevel(bm, geom=es, offset=bevel, segments=seg, profile=0.6, affect='EDGES', clamp_overlap=True)
    bmesh.ops.transform(bm, matrix=Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4(), verts=bm.verts)
    me = bpy.data.meshes.new('part')
    for f in bm.faces: f.smooth = smooth
    bm.to_mesh(me); bm.free()
    a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    c = (*lin(color), 1.0)
    a.data.foreach_set('color', c * len(me.vertices))
    me.materials.append(bpy.data.materials[mat])
    o = bpy.data.objects.new('part', me); bpy.context.collection.objects.link(o)
    return o

def box(s, loc=(0, 0, 0), color='#ffffff', mat='matte', bevel=0.03, seg=2, rot=(0, 0, 0), taper=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = Vector((v.co.x * s[0], v.co.y * s[1], v.co.z * s[2]))
        if taper and v.co.z > 0: v.co.x *= taper; v.co.y *= taper
    return _finish(bm, color, mat, min(bevel, min(s) * 0.45), seg, True, loc, rot)

def cyl(r1, r2, h, loc=(0, 0, 0), color='#ffffff', mat='matte', n=20, bevel=0.0, seg=2, rot=(0, 0, 0)):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r1, radius2=max(r2, 0.0001), depth=h)
    return _finish(bm, color, mat, bevel, seg, True, loc, rot)

def ball(r, loc=(0, 0, 0), color='#ffffff', mat='matte', u=20, v=12, scale=(1, 1, 1), rot=(0, 0, 0)):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=r)
    for x in bm.verts: x.co = Vector((x.co.x * scale[0], x.co.y * scale[1], x.co.z * scale[2]))
    return _finish(bm, color, mat, 0, 1, True, loc, rot)

def ico(r, loc=(0, 0, 0), color='#ffffff', mat='matte', sub=1, jitter=0.0, scale=(1, 1, 1), rot=(0, 0, 0), seed=0, smooth=False):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r); R = random.Random(seed)
    for x in bm.verts:
        k = 1 + (R.random() - 0.5) * jitter
        x.co = Vector((x.co.x * scale[0] * k, x.co.y * scale[1] * k, x.co.z * scale[2] * k))
    return _finish(bm, color, mat, 0, 1, smooth, loc, rot)

def torus(R, r, loc=(0, 0, 0), color='#ffffff', mat='matte', n=32, m=10, rot=(0, 0, 0), arc=1.0, flat=1.0):
    bm = bmesh.new(); rings = []
    cnt = n if arc >= 1 else n + 1
    for i in range(cnt):
        a = 2 * math.pi * arc * i / n; ring = []
        for j in range(m):
            b = 2 * math.pi * j / m
            ring.append(bm.verts.new(((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a), r * math.sin(b) * flat)))
        rings.append(ring)
    for i in range(n):
        p, q = rings[i], rings[(i + 1) % cnt]
        for j in range(m): bm.faces.new((p[j], q[j], q[(j + 1) % m], p[(j + 1) % m]))
    if arc < 1:
        bm.faces.new(rings[0]); bm.faces.new(rings[-1][::-1])
    return _finish(bm, color, mat, 0, 1, True, loc, rot)

def lathe(profile, loc=(0, 0, 0), color='#ffffff', mat='matte', n=24, rot=(0, 0, 0)):
    """profile: [(radius, z)...] from bottom to top."""
    bm = bmesh.new(); rings = []
    for r, z in profile:
        rings.append([bm.verts.new((max(r, 1e-4) * math.cos(2 * math.pi * i / n), max(r, 1e-4) * math.sin(2 * math.pi * i / n), z)) for i in range(n)])
    for a, b in zip(rings, rings[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.001)
    return _finish(bm, color, mat, 0, 1, True, loc, rot)

def text(s, size, loc, color, mat='matte', rot=(math.pi / 2, 0, 0), depth=0.01):
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = s; cu.size = size; cu.extrude = depth; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.resolution_u = 3
    o = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(o)
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o)
    bm = bmesh.new(); bm.from_mesh(me); bpy.data.meshes.remove(me)
    return _finish(bm, color, mat, 0, 1, False, loc, rot)

def recolor(o, fn):
    """fn(co) -> hex or None, evaluated per vertex."""
    a = o.data.color_attributes['Col']
    for i, v in enumerate(o.data.vertices):
        c = fn(v.co)
        if c is not None: a.data[i].color = (*lin(c), 1)
    return o

def join(parts, name, parent=None, origin=None):
    parts = [p for p in parts if p]
    bpy.ops.object.select_all(action='DESELECT')
    for p in parts: p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    if len(parts) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = name; o.data.name = name
    if origin:
        o.data.transform(Matrix.Translation(-Vector(origin))); o.location = origin
    if parent: o.parent = parent
    return o

def hemi(n, seed=3):
    R = random.Random(seed); out = []
    for i in range(n):
        u, v = (i + 0.5) / n, (i * 0.618034 + R.random() * 0.02) % 1
        r = math.sqrt(u); out.append((r * math.cos(2 * math.pi * v), r * math.sin(2 * math.pi * v), math.sqrt(1 - u)))
    return out
HEMI = hemi(40)

def bake_ao(objs, dist=0.9, ground=True, strength=0.85, floor_z=0.0):
    """Ray-cast ambient occlusion into vertex colours. Cheap at runtime: it costs nothing."""
    vs, fs = [], []
    for o in objs:
        off = len(vs); M = o.matrix_world
        vs += [M @ v.co for v in o.data.vertices]; fs += [[off + i for i in p.vertices] for p in o.data.polygons]
    if ground:
        off = len(vs); vs += [Vector((x, y, floor_z - 0.002)) for x, y in ((-20, -20), (20, -20), (20, 20), (-20, 20))]; fs.append([off, off + 1, off + 2, off + 3])
    tree = BVHTree.FromPolygons(vs, fs)
    for o in objs:
        M = o.matrix_world; N = M.to_3x3().inverted().transposed(); a = o.data.color_attributes['Col']
        glow = {i for i, m in enumerate(o.data.materials) if m.name.startswith('glow')}
        skip = set()
        for p in o.data.polygons:
            if p.material_index in glow: skip.update(p.vertices)
        for i, v in enumerate(o.data.vertices):
            if i in skip: continue
            n = (N @ v.normal).normalized(); p = M @ v.co + n * 0.012
            t = n.orthogonal().normalized(); b = n.cross(t); occ = 0
            for h in HEMI:
                d = t * h[0] + b * h[1] + n * h[2]
                hit = tree.ray_cast(p, d, dist)
                if hit[0] is not None: occ += 1 - hit[3] / dist
            k = 1 - strength * min(1, occ / len(HEMI) * 1.35)
            c = a.data[i].color; a.data[i].color = (c[0] * k, c[1] * k, c[2] * k * (0.92 + 0.08 * k) + 0.004 * (1 - k), 1)

def export(path, anims=False, objs=None):
    if objs is not None:
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs: o.select_set(True)
    kw = dict(filepath=path, export_format='GLB', export_yup=True, export_apply=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False,
              export_texcoords=False, export_animations=anims, use_selection=objs is not None, export_cameras=False, export_lights=False)
    if anims: kw.update(export_animation_mode='ACTIONS', export_force_sampling=True, export_optimize_animation_size=True, export_def_bones=False)
    bpy.ops.export_scene.gltf(**kw)
