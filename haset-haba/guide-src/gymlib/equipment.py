"""Gym equipment, all modelled here (our own work). Blender units: metres, Z up.
The bar and the dumbbell handle run along X; benches run along Y (head end at +Y)."""
import math
import bmesh, bpy
from mathutils import Vector, Matrix
from .scene import add_obj, mat

BAR_R = 0.014           # 28 mm shaft (men's 20 kg bar)
DB_R = 0.016            # dumbbell handle, 32 mm


def cylinder_x(bm, r, x0, x1, seg=32, r1=None):
    """A cylinder along X from x0 to x1 (optionally tapered to r1)."""
    r1 = r if r1 is None else r1
    ring0, ring1 = [], []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        ring0.append(bm.verts.new((x0, r * math.cos(a), r * math.sin(a))))
        ring1.append(bm.verts.new((x1, r1 * math.cos(a), r1 * math.sin(a))))
    for i in range(seg):
        j = (i + 1) % seg
        bm.faces.new((ring0[i], ring0[j], ring1[j], ring1[i]))
    bm.faces.new(list(reversed(ring0)))
    bm.faces.new(ring1)


def plate(bm, x_in, thick, dia, hub=0.025, seg=48):
    """Iron plate with a raised hub and a lip: a lathe profile spun around X."""
    R = dia / 2
    prof = [(0.0, hub + 0.001), (0.0, hub + 0.03), (thick * 0.35, hub + 0.045), (thick * 0.35, R - 0.03),
            (0.0, R - 0.02), (0.0, R), (thick, R), (thick, R - 0.02), (thick * 0.65, R - 0.03),
            (thick * 0.65, hub + 0.045), (thick, hub + 0.03), (thick, hub + 0.001)]
    sgn = 1 if x_in >= 0 else -1
    rings = []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        rings.append([bm.verts.new((x_in + sgn * px, pr * math.cos(a), pr * math.sin(a))) for px, pr in prof])
    n = len(prof)
    for i in range(seg):
        j = (i + 1) % seg
        for k in range(n - 1):
            f = (rings[i][k], rings[j][k], rings[j][k + 1], rings[i][k + 1])
            bm.faces.new(f if sgn > 0 else tuple(reversed(f)))
        f = (rings[i][n - 1], rings[j][n - 1], rings[j][0], rings[i][0])
        bm.faces.new(f if sgn > 0 else tuple(reversed(f)))


def _box(bm, c, size, bevel=0.0, rot_x=0.0):
    """A bevelled box centred on c; rot_x tilts it about X (radians) around its centre."""
    before = set(bm.verts)
    r = bmesh.ops.create_cube(bm, size=1.0)
    vs = r['verts']
    bmesh.ops.scale(bm, vec=size, verts=vs)
    if bevel:
        edges = list({e for v in vs for e in v.link_edges})
        bmesh.ops.bevel(bm, geom=edges, offset=bevel, segments=3, affect='EDGES', profile=0.5)
    new = [v for v in bm.verts if v not in before]
    if rot_x:
        bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=Matrix.Rotation(rot_x, 3, 'X'), verts=new)
    bmesh.ops.translate(bm, vec=c, verts=new)


def _mesh(name, bm):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    return me


def barbell(plates=((0.045, 0.450), (0.032, 0.330))):
    """20 kg bar, 2.2 m. plates: (thickness, diameter) from the inside out, the same on both sides.
    The default is 20 + 10 kg a side (80 kg, the weight on Avi's plan). Returns the bar object (plates parented)."""
    bm = bmesh.new()
    cylinder_x(bm, BAR_R, -0.655, 0.655, 24)
    for s in (1, -1):
        cylinder_x(bm, 0.039, s * 0.655, s * 0.685, 32)
        cylinder_x(bm, 0.025, s * 0.685, s * 1.10, 32)
    bar = add_obj('Bar', _mesh('Bar', bm), mat('steel'), smooth=True)
    bm = bmesh.new()
    x = 0.687
    for s in (1, -1):
        x = 0.687
        for th, dia in plates:
            plate(bm, s * x, th, dia)
            x += th + 0.002
    add_obj('Plates', _mesh('Plates', bm), mat('plate'), smooth=True).parent = bar
    bm = bmesh.new()
    for s in (1, -1):
        cylinder_x(bm, 0.034, s * (x - 0.001), s * (x + 0.023), 24)
    add_obj('Collars', _mesh('Collars', bm), mat('steel'), smooth=True).parent = bar
    return bar


def flat_bench(pad_y0=-0.66, top=0.44, pad_w=0.29, pad_l=1.22):
    """Flat bench: pad, rail, two T-shaped legs. Pad from y = pad_y0 to pad_y0 + pad_l, top at `top` (IPF max 0.45 m)."""
    bm = bmesh.new()
    _box(bm, (0, pad_y0 + pad_l / 2, top - 0.035), (pad_w, pad_l, 0.07), 0.018)
    add_obj('BenchPad', _mesh('BenchPad', bm), mat('pad'))
    bm = bmesh.new()
    _box(bm, (0, pad_y0 + pad_l / 2, top - 0.09), (0.07, pad_l - 0.1, 0.04), 0.004)       # rail under the pad
    for y in (pad_y0 + 0.12, pad_y0 + pad_l - 0.12):
        _box(bm, (0, y, (top - 0.11) / 2 + 0.02), (0.06, 0.06, top - 0.11), 0.004)   # post
        _box(bm, (0, y, 0.025), (0.46, 0.07, 0.05), 0.006)                            # foot
    add_obj('BenchFrame', _mesh('BenchFrame', bm), mat('frame'))


def incline_bench(angle_deg, hinge=(0.0, 0.0, 0.45), back_l=0.86, seat_l=0.40, seat_deg=10.0, pad_w=0.29):
    """Adjustable bench. `hinge` is the point on the pad surface where seat and back meet.
    The back pad rises toward +Y at angle_deg from the floor; the seat runs toward -Y, its front raised by seat_deg.
    Returns (back_dir, back_normal, seat_dir, seat_normal) as unit vectors (pad surfaces)."""
    H = Vector(hinge)
    a, s = math.radians(angle_deg), math.radians(seat_deg)
    back_dir = Vector((0, math.cos(a), math.sin(a)))
    back_n = Vector((0, -math.sin(a), math.cos(a)))
    seat_dir = Vector((0, -math.cos(s), math.sin(s)))
    seat_n = Vector((0, math.sin(s), math.cos(s)))
    th = 0.07
    bm = bmesh.new()
    _box(bm, H + back_dir * (back_l / 2 + 0.01) - back_n * (th / 2), (pad_w, back_l, th), 0.018, a)
    _box(bm, H + seat_dir * (seat_l / 2 + 0.01) - seat_n * (th / 2), (pad_w, seat_l, th), 0.018, -s)
    add_obj('BenchPad', _mesh('BenchPad', bm), mat('pad'))
    bm = bmesh.new()
    # spine of the frame along the floor, a strut under the back pad, a post under the seat, two feet
    y0, y1 = H.y - seat_l - 0.05, H.y + back_l * math.cos(a) * 0.8
    _box(bm, (0, (y0 + y1) / 2, 0.04), (0.07, y1 - y0, 0.05), 0.004)
    _box(bm, (0, y0 + 0.05, 0.025), (0.46, 0.07, 0.05), 0.006)
    _box(bm, (0, y1 - 0.02, 0.025), (0.46, 0.07, 0.05), 0.006)
    seat_mid = H + seat_dir * (seat_l / 2) - seat_n * 0.11
    _box(bm, (0, seat_mid.y, seat_mid.z / 2 + 0.03), (0.06, 0.06, seat_mid.z - 0.03), 0.004)
    p_top = H + back_dir * (back_l * 0.55) - back_n * 0.10
    p_bot = Vector((0, p_top.y - 0.05, 0.06))
    mid, d = (p_top + p_bot) / 2, (p_top - p_bot)
    _box(bm, mid, (0.055, 0.055, d.length), 0.004, math.atan2(-d.y, d.z))
    _box(bm, H - back_n * 0.09 + seat_dir * 0.02, (0.07, 0.16, 0.05), 0.004)            # hinge block
    add_obj('BenchFrame', _mesh('BenchFrame', bm), mat('frame'))
    return back_dir, back_n, seat_dir, seat_n


def dumbbell(name, head_r=0.095, head_l=0.075, handle_l=0.135):
    """A round plate-loaded dumbbell (~20 kg), handle along X, centred at the origin."""
    bm = bmesh.new()
    cylinder_x(bm, DB_R, -handle_l / 2 - 0.01, handle_l / 2 + 0.01, 24)
    for s in (1, -1):
        cylinder_x(bm, 0.03, s * handle_l / 2, s * (handle_l / 2 + 0.012), 24)   # inner collar
    db = add_obj(name, _mesh(name, bm), mat('steel'), smooth=True)
    bm = bmesh.new()
    for s in (1, -1):
        x = handle_l / 2 + 0.012
        plate(bm, s * x, head_l * 0.6, head_r * 2, hub=DB_R)
        plate(bm, s * (x + head_l * 0.6 + 0.002), head_l * 0.4, head_r * 1.6, hub=DB_R)
    add_obj(name + 'Heads', _mesh(name + 'Heads', bm), mat('plate'), smooth=True).parent = db
    db['half_len'] = handle_l / 2 + 0.012 + head_l + 0.002
    db['head_r'] = head_r
    return db
