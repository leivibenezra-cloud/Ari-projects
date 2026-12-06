"""Builds a rigged human in Blender from MakeHuman/MPFB2 *data files only* (CC0 assets:
base mesh, shape targets, the "game_engine" skeleton and its weights). No MPFB program code is
imported or run. Coordinates: Blender, Z up, metres, character faces -Y, feet on z=0.

Usage (inside a bpy script):  from human import build_human; arm, body = build_human(DATA, opts)
"""
import gzip, json, math, os
import bpy
from mathutils import Vector

# MakeHuman space (Y up, decimetres, faces +Z) -> Blender (Z up, metres, faces -Y)
def mh2b(x, y, z):
    return Vector((x * 0.1, -z * 0.1, y * 0.1))


def read_obj(path):
    verts, faces, groups = [], [], {}
    cur = None
    with open(path) as f:
        for line in f:
            if line.startswith('v '):
                _, x, y, z = line.split()[:4]
                verts.append([float(x), float(y), float(z)])
            elif line.startswith('g '):
                cur = line.split(None, 1)[1].strip()
                groups.setdefault(cur, [])
            elif line.startswith('f '):
                idx = [int(p.split('/')[0]) - 1 for p in line.split()[1:]]
                groups[cur].append(len(faces))
                faces.append(idx)
    return verts, faces, groups


def apply_target(verts, path, w):
    if w == 0:
        return
    with gzip.open(path, 'rt') as f:
        for line in f:
            p = line.split()
            if len(p) < 4 or line.startswith('#'):
                continue
            i = int(p[0])
            v = verts[i]
            v[0] += float(p[1]) * w
            v[1] += float(p[2]) * w
            v[2] += float(p[3]) * w


def build_human(data, muscle=0.75, weight=0.5, proportions=1.0, height_m=1.78, name='Athlete', extra=None):
    """extra: {relative target path: weight}, applied after the macro shape."""
    verts, faces, groups = read_obj(os.path.join(data, '3dobjs/base.obj'))
    md = os.path.join(data, 'targets/macrodetails')

    # macro shape, MakeHuman's own weighting for a young adult male (age 25)
    def split(v):  # value 0..1 -> {min, average, max} weights
        if v < 0.5:
            return {'min': (0.5 - v) * 2, 'average': v * 2}
        return {'average': (1 - v) * 2, 'max': (v - 0.5) * 2}
    mus, wei = split(muscle), split(weight)
    for mk, mw in mus.items():
        for wk, ww in wei.items():
            base = f'male-young-{mk}muscle-{wk}weight'
            apply_target(verts, os.path.join(md, f'universal-{base}.target.gz'), mw * ww)
            pp = os.path.join(md, f'proportions/{base}-idealproportions.target.gz')
            if os.path.exists(pp):
                apply_target(verts, pp, mw * ww * proportions)
    for race in ('african', 'asian', 'caucasian'):
        apply_target(verts, os.path.join(md, f'{race}-male-young.target.gz'), 1 / 3)

    for rel, w in (extra or {}).items():
        apply_target(verts, os.path.join(data, 'targets', rel), w)

    bv = [mh2b(*v) for v in verts]

    # joint positions: mean of a helper cube, or mean of listed vertices
    vg_meta = json.load(open(os.path.join(data, 'mesh_metadata/basemesh_vertex_groups.json')))
    def group_verts(name):
        out = []
        for a, b in vg_meta[name]:
            out.extend(range(a, b + 1))
        return out
    def point(spec):
        if spec.get('strategy') == 'CUBE':
            ids = group_verts(spec['cube_name'])
        else:
            ids = spec['vertex_indices']
        s = Vector()
        for i in ids:
            s += bv[i]
        return s / len(ids)

    # keep the body surface and the two eyeballs
    keep_groups = ['body', 'helper-l-eye', 'helper-r-eye']
    keep_faces = [faces[i] for g in keep_groups for i in groups[g]]
    used = sorted({i for f in keep_faces for i in f})
    remap = {o: n for n, o in enumerate(used)}
    eye_verts = {remap[i] for g in ('helper-l-eye', 'helper-r-eye') for fi in groups[g] for i in faces[fi]}

    # scale to the wanted height (feet to the top of the skull, body vertices only)
    body_ids = group_verts('body')
    zs = [bv[i].z for i in body_ids]
    zmin, zmax = min(zs), max(zs)
    k = height_m / (zmax - zmin)
    def fix(v):
        return Vector((v.x * k, v.y * k, (v.z - zmin) * k))

    me = bpy.data.meshes.new(name)
    me.from_pydata([fix(bv[o]) for o in used], [], [[remap[i] for i in f] for f in keep_faces])
    me.update()
    for p in me.polygons:
        p.use_smooth = True
    body = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(body)
    eye_attr = me.attributes.new('is_eye', 'FLOAT', 'POINT')
    for i in eye_verts:
        eye_attr.data[i].value = 1.0

    rig = json.load(open(os.path.join(data, 'rigs/standard/rig.game_engine.json')))
    arm_data = bpy.data.armatures.new(name + 'Rig')
    arm = bpy.data.objects.new(name + 'Rig', arm_data)
    bpy.context.scene.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode='EDIT')
    ebs = {}
    for bname, spec in rig.items():
        eb = arm_data.edit_bones.new(bname)
        eb.head = fix(point(spec['head']))
        eb.tail = fix(point(spec['tail']))
        if (eb.tail - eb.head).length < 1e-4:
            eb.tail = eb.head + Vector((0, 0, 0.01))
        eb.roll = spec['roll']
        ebs[bname] = eb
    for bname, spec in rig.items():
        if spec['parent']:
            ebs[bname].parent = ebs[spec['parent']]
            ebs[bname].use_connect = False
    bpy.ops.object.mode_set(mode='OBJECT')

    weights = json.load(open(os.path.join(data, 'rigs/standard/weights.game_engine.json')))['weights']
    for bname, pairs in weights.items():
        vg = body.vertex_groups.new(name=bname)
        for vi, w in pairs:
            if vi in remap:
                vg.add([remap[vi]], w, 'REPLACE')
    head = body.vertex_groups.get('head') or body.vertex_groups.new(name='head')
    head.add(list(eye_verts), 1.0, 'REPLACE')

    body.parent = arm
    mod = body.modifiers.new('Armature', 'ARMATURE')
    mod.object = arm
    return arm, body
