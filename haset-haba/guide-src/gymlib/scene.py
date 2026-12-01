"""Scene, materials, small maths helpers and the GLB export shared by every exercise."""
import math
import bpy


def new_scene(fps, duration):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = fps
    scene.frame_start = 0
    scene.frame_end = round(duration * fps)
    return scene


def srgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def material(name, rgb, metal=0.0, rough=0.6):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value = (*rgb, 1)
    p.inputs['Metallic'].default_value = metal
    p.inputs['Roughness'].default_value = rough
    return m


_MATS = {}


def mat(kind):
    """The shared look of the gym: one material per kind, created once per scene."""
    spec = {
        'steel': ('Steel', '#b9b7b2', 1.0, 0.32), 'plate': ('Plate', '#1d1d1c', 0.35, 0.55),
        'pad': ('Pad', '#141414', 0.0, 0.72), 'frame': ('Frame', '#2c2c2b', 0.6, 0.45),
        'iron': ('Iron', '#262625', 0.5, 0.5),
    }[kind]
    m = bpy.data.materials.get(spec[0])
    return m or material(spec[0], srgb(spec[1]), spec[2], spec[3])


def add_obj(name, me, mat_, loc=(0, 0, 0), smooth=False):
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    o = bpy.data.objects.new(name, me)
    o.location = loc
    me.materials.append(mat_)
    bpy.context.scene.collection.objects.link(o)
    return o


def smooth(e0, e1, x):
    t = max(0.0, min(1.0, (x - e0) / (e1 - e0)))
    return t * t * (3 - 2 * t)


def ease(x):
    return 0.5 - 0.5 * math.cos(math.pi * x)


def seg_dist(p, a, b):
    ab = b - a
    t = max(0.0, min(1.0, (p - a).dot(ab) / ab.length_squared))
    return (p - (a + ab * t)).length, t


def phases(*spans):
    """phases(('start', 0.6), ('lower', 2.0), ...) -> ({name: (t0, t1)}, total duration)."""
    out, t = {}, 0.0
    for name, d in spans:
        out[name] = (t, t + d)
        t += d
    return out, t


def export_glb(path):
    for o in list(bpy.context.scene.objects):
        o.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=path, export_format='GLB', export_animation_mode='SCENE', export_frame_range=True,
        export_force_sampling=True, export_optimize_animation_size=True, export_vertex_color='ACTIVE',
        export_all_vertex_colors=False, export_texcoords=False, export_tangents=False, export_cameras=False,
        export_lights=False, export_yup=True, export_skins=True, export_def_bones=True, export_extras=False,
    )
    print('wrote', path)
