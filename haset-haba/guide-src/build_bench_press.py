"""Barbell bench press: character, equipment and one full rep, exported as a GLB.

Run:  python build_bench_press.py <mpfb2 data dir> <out.glb> [report.json]
(needs the `bpy` package, Blender as a Python module). Everything here is our own work except the
CC0 MakeHuman/MPFB2 data files read by human.py. No motion capture, no third-party animation.

Technique targets (sources in src/guide/catalog.ts):
  * five-point contact: head, upper back, buttocks on the bench, both feet flat on the floor (NSCA)
  * closed pronated grip, a little wider than shoulder width, under 1.5x shoulder width (NSCA, ACE,
    Green & Comfort 2007)
  * start/end: bar over the shoulders, elbows extended but not forced (NSCA)
  * bar lightly touches the chest at about nipple level, no bounce (NSCA)
  * upper arm about 45-70 deg from the torso at the bottom, forearms near vertical (NSCA, Noteboom 2024)
  * lower in ~2 s under control, short pause on the chest, press in ~1 s, bar drifts back over the
    shoulders on the way up (J-shaped path)

Axes: Blender Z up. The athlete lies along Y, head toward +Y, face up; the bar runs along X.
"""
import json, math, sys, os
import bpy, bmesh
from mathutils import Vector, Matrix, Quaternion

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from human import build_human

DATA, OUT = sys.argv[-2], sys.argv[-1]
if len(sys.argv) >= 4 and sys.argv[-1].endswith('.json'):
    DATA, OUT, REPORT = sys.argv[-3], sys.argv[-2], sys.argv[-1]
else:
    REPORT = None

FPS = 30
# timeline (seconds): hold at the top, lower, touch, press, hold at the top
T_HOLD, T_DOWN, T_PAUSE, T_UP, T_END = 0.6, 2.0, 0.35, 1.0, 0.65
DURATION = T_HOLD + T_DOWN + T_PAUSE + T_UP + T_END
PHASES = {
    'start': (0.0, T_HOLD),
    'lower': (T_HOLD, T_HOLD + T_DOWN),
    'touch': (T_HOLD + T_DOWN, T_HOLD + T_DOWN + T_PAUSE),
    'press': (T_HOLD + T_DOWN + T_PAUSE, T_HOLD + T_DOWN + T_PAUSE + T_UP),
    'finish': (T_HOLD + T_DOWN + T_PAUSE + T_UP, DURATION),
}

BENCH_TOP = 0.44        # pad height (IPF max 0.45 m)
PAD_W, PAD_L = 0.29, 1.22
BAR_R = 0.014           # 28 mm shaft (men's 20 kg bar)
GRIP_HALF = float(os.environ.get('GRIP_HALF', '0.325'))   # hand centre from bar centre
ELBOW_ABD = float(os.environ.get('ELBOW_ABD', '58'))     # aimed upper-arm angle from the torso at the bottom
WRIST_EXT = 12.0        # slight wrist extension, knuckles tilt toward the head

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = FPS
scene.frame_start = 0
scene.frame_end = round(DURATION * FPS)

# MakeHuman's default upper arm is short for a 1.78 m man (0.26 m from the shoulder joint centre to the elbow;
# anthropometric tables give ~0.29-0.30 m for that span). Its own "upper arm length" target at 0.5 brings it to 0.29 m.
ARM_FIX = float(os.environ.get('ARM_FIX', '0.5'))
arm, body = build_human(DATA, extra={'arms/measure-upperarm-length-incr.target.gz': ARM_FIX})

# ---------------------------------------------------------------- materials and vertex colours
def material(name, rgb, metal=0.0, rough=0.6):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value = (*rgb, 1)
    p.inputs['Metallic'].default_value = metal
    p.inputs['Roughness'].default_value = rough
    return m

def srgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)

M_BODY = material('Body', srgb('#8f8a80'), 0, 0.62)
M_EYE = material('Eye', srgb('#1a1918'), 0, 0.3)
body.data.materials.append(M_BODY)
body.data.materials.append(M_EYE)
eye = body.data.attributes['is_eye'].data
for poly in body.data.polygons:
    if all(eye[v].value > 0.5 for v in poly.vertices):
        poly.material_index = 1

B = arm.data.bones
def bhead(n): return B[n].head_local.copy()
def btail(n): return B[n].tail_local.copy()

def smooth(e0, e1, x):
    t = max(0.0, min(1.0, (x - e0) / (e1 - e0)))
    return t * t * (3 - 2 * t)

def seg_dist(p, a, b):
    ab = b - a
    t = max(0.0, min(1.0, (p - a).dot(ab) / ab.length_squared))
    return (p - (a + ab * t)).length, t

# R: working muscles (1 = main, 0.55 = helping); G: clothing (1) or skin (0); B: which cloth (0 shirt, .5 shorts, 1 shoes)
nip_z = 1.298
col = body.data.color_attributes.new('Col', 'BYTE_COLOR', 'POINT')
weights = {g.index: g.name for g in body.vertex_groups}
for v in body.data.vertices:
    p = v.co
    ax = abs(p.x)
    side = 'l' if p.x >= 0 else 'r'
    vw = {weights[g.group]: g.weight for g in v.groups}
    arm_w = sum(w for n, w in vw.items() if n.endswith('_' + side) and n.split('_')[0] in
                ('upperarm', 'lowerarm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky'))
    # pectoralis major: the front of the chest from the collarbone to just under the nipple line
    pec = 0.0
    if p.y < -0.02 and arm_w < 0.5:
        # the lower border rises toward the armpit, as the real muscle does
        low = nip_z - 0.075 + 0.07 * smooth(0.06, 0.19, ax)
        pec = smooth(low - 0.02, low + 0.015, p.z) * (1 - smooth(1.43, 1.465, p.z)) * (1 - smooth(0.165, 0.2, ax)) * smooth(0.0, 0.012, ax)
        pec *= smooth(0.0, 0.05, -p.y - 0.02)
    # front deltoid: front of the shoulder cap
    sh = bhead(f'upperarm_{side}')
    d_front = (p - (sh + Vector((0.02 if side == 'l' else -0.02, -0.055, -0.03)))).length
    delt = (1 - smooth(0.045, 0.085, d_front)) * smooth(-0.01, 0.02, sh.y - p.y)
    # triceps: back of the upper arm
    ua0, ua1 = bhead(f'upperarm_{side}'), btail(f'upperarm_{side}')
    dist, t = seg_dist(p, ua0, ua1)
    tri = 0.0
    if 0.15 < t < 0.92 and vw.get(f'upperarm_{side}', 0) > 0.3:
        # the arm hangs in an A pose, its back faces +Y
        tri = smooth(0.0, 0.02, p.y - (ua0.y + (ua1.y - ua0.y) * t) - 0.005)
    r = max(pec, 0.55 * max(delt, tri))
    # clothes
    g = b = 0.0
    fore_w = arm_w - vw.get(f'upperarm_{side}', 0)
    _, t_ua = seg_dist(p, ua0, ua1)
    # sleeve edge: a plane across the upper arm, a third of the way to the elbow
    in_sleeve = (t_ua < 0.34 and fore_w < 0.2) if vw.get(f'upperarm_{side}', 0) > 0.05 else arm_w < 0.35
    if 0.97 < p.z < 1.53 and in_sleeve and not (p.z > 1.46 and ax < 0.075 and p.y < 0.0) and vw.get('neck_01', 0) < 0.65 and vw.get('head', 0) < 0.1:
        g, b = 1.0, 0.0  # T-shirt with short sleeves
    if 0.6 < p.z <= 0.99 and arm_w < 0.35:
        g, b = 1.0, 0.5  # shorts
    if p.z < 0.115 and arm_w < 0.1:
        g, b = 1.0, 1.0   # shoes
    col.data[v.index].color = (r, g, b, 1.0)

# ---------------------------------------------------------------- equipment
def add_obj(name, me, mat, loc=(0, 0, 0)):
    o = bpy.data.objects.new(name, me)
    o.location = loc
    me.materials.append(mat)
    scene.collection.objects.link(o)
    return o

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

M_STEEL = material('Steel', srgb('#b9b7b2'), 1.0, 0.32)
M_PLATE = material('Plate', srgb('#1d1d1c'), 0.35, 0.55)
M_PAD = material('Pad', srgb('#141414'), 0.0, 0.72)
M_FRAME = material('Frame', srgb('#2c2c2b'), 0.6, 0.45)

# bar: 20 kg, 2.2 m; plates for 80 kg (the weight on Avi's plan): 20 + 10 kg a side
bm = bmesh.new()
cylinder_x(bm, BAR_R, -0.655, 0.655, 24)
for s in (1, -1):
    cylinder_x(bm, 0.039, s * 0.655, s * 0.685, 32)
    cylinder_x(bm, 0.025, s * 0.685, s * 1.10, 32)
me = bpy.data.meshes.new('Bar'); bm.to_mesh(me); bm.free()
for p in me.polygons: p.use_smooth = True
bar = add_obj('Bar', me, M_STEEL)

bm = bmesh.new()
for s in (1, -1):
    plate(bm, s * 0.687, 0.045, 0.450)
    plate(bm, s * 0.734, 0.032, 0.330)
me = bpy.data.meshes.new('Plates'); bm.to_mesh(me); bm.free()
for p in me.polygons: p.use_smooth = True
plates = add_obj('Plates', me, M_PLATE)
plates.parent = bar
bm = bmesh.new()
for s in (1, -1):
    cylinder_x(bm, 0.034, s * 0.768, s * 0.792, 24)
me = bpy.data.meshes.new('Collars'); bm.to_mesh(me); bm.free()
for p in me.polygons: p.use_smooth = True
collars = add_obj('Collars', me, M_STEEL)
collars.parent = bar

def box(bm, c, size, bevel=0.0):
    r = bmesh.ops.create_cube(bm, size=1.0)
    vs = r['verts']
    bmesh.ops.scale(bm, vec=size, verts=vs)
    bmesh.ops.translate(bm, vec=c, verts=vs)
    if bevel:
        edges = list({e for v in vs for e in v.link_edges})
        bmesh.ops.bevel(bm, geom=edges, offset=bevel, segments=3, affect='EDGES', profile=0.5)

# bench: pad, frame, two T-shaped legs
pad_y0 = -0.66
bm = bmesh.new()
box(bm, (0, pad_y0 + PAD_L / 2, BENCH_TOP - 0.035), (PAD_W, PAD_L, 0.07), 0.018)
me = bpy.data.meshes.new('BenchPad'); bm.to_mesh(me); bm.free()
add_obj('BenchPad', me, M_PAD)
bm = bmesh.new()
box(bm, (0, pad_y0 + PAD_L / 2, BENCH_TOP - 0.09), (0.07, PAD_L - 0.1, 0.04), 0.004)       # rail under the pad
for y in (pad_y0 + 0.12, pad_y0 + PAD_L - 0.12):
    box(bm, (0, y, (BENCH_TOP - 0.11) / 2 + 0.02), (0.06, 0.06, BENCH_TOP - 0.11), 0.004)   # post
    box(bm, (0, y, 0.025), (0.46, 0.07, 0.05), 0.006)                                       # foot
me = bpy.data.meshes.new('BenchFrame'); bm.to_mesh(me); bm.free()
add_obj('BenchFrame', me, M_FRAME)

# ---------------------------------------------------------------- lay the athlete on the bench
arm.rotation_mode = 'XYZ'
arm.rotation_euler = (-math.pi / 2, 0, 0)      # rest (x, y, z) -> world (x, z, -y): head to +Y, face up
bpy.context.view_layer.update()
V = body.data.vertices
back = max(v.co.y for v in V if 0.95 < v.co.z < 1.45 and abs(v.co.x) < 0.14)
HEAD_TOP_Y = pad_y0 + PAD_L - 0.07
arm.location = (0, HEAD_TOP_Y - 1.78, BENCH_TOP + back - 0.012)   # 12 mm into the padding
bpy.context.view_layer.update()
OW = arm.matrix_world.copy()
O3 = OW.to_3x3().normalized()
O3i = O3.inverted()

bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode='POSE')
P = arm.pose.bones
for pb in P:
    pb.rotation_mode = 'QUATERNION'

def upd():
    bpy.context.view_layer.update()

def world(v_arm):
    return OW @ v_arm

def set_world_rot(name, R):
    """Pose a bone so its world rotation is R, keeping its head where the parent puts it."""
    pb = P[name]
    head = pb.head.copy()
    M = (O3i @ R).to_4x4()
    M.translation = head
    pb.matrix = M
    upd()

def rot_local(name, axis, deg):
    pb = P[name]
    ax = {'X': (1, 0, 0), 'Y': (0, 1, 0), 'Z': (0, 0, 1)}.get(axis, axis)
    pb.rotation_quaternion = pb.rotation_quaternion @ Quaternion(ax, math.radians(deg))
    upd()

def frame(y, zhint):
    y = y.normalized()
    z = (zhint - y * zhint.dot(y)).normalized()
    x = y.cross(z)
    return Matrix((x, y, z)).transposed()

def rest_world(name):
    return O3 @ B[name].matrix_local.to_3x3()

# torso: back of the head onto the pad, shoulder blades pulled back (toward the bench) and down.
# No exaggerated arch: the natural curve of the lower back, buttocks on the bench.
rot_local('neck_01', 'X', -14)
rot_local('head', 'X', -6)
RETRACT = float(os.environ.get('RETRACT', '6'))
for s, sg in (('l', 1), ('r', -1)):
    rot_local(f'clavicle_{s}', 'X', -RETRACT)   # same sign both sides (mirrored bone axes)
print('SHOULDER', world(P['upperarm_l'].head), world(P['upperarm_r'].head))

# ---------------------------------------------------------------- legs: knees ~90 deg, feet flat
def two_bone(S, W, L1, L2, hint):
    d = W - S
    D = min(d.length, (L1 + L2) * 0.9995)
    u = d.normalized()
    v = (hint - u * hint.dot(u)).normalized()
    ca = (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D)
    a = math.acos(max(-1, min(1, ca)))
    return S + (u * math.cos(a) + v * math.sin(a)) * L1

def blen(n):
    return (btail(n) - bhead(n)).length

def swing_to(R, y_new):
    """Rotate frame R by the smallest rotation that points its Y axis along y_new (keeps twist)."""
    q = R.col[1].normalized().rotation_difference(y_new.normalized())
    return q.to_matrix() @ R

for s, sg in (('l', 1), ('r', -1)):
    hip = world(P[f'thigh_{s}'].head)
    L1, L2 = blen(f'thigh_{s}'), blen(f'calf_{s}')
    ankle = Vector((sg * 0.27, hip.y - 0.50, 0.075))
    knee = two_bone(hip, ankle, L1, L2, Vector((sg * 0.25, -0.2, 1.0)))
    # thigh: its front (rest -Y in the A pose = world +Z when lying) faces up/forward
    set_world_rot(f'thigh_{s}', swing_to(rest_world(f'thigh_{s}'), knee - hip))
    set_world_rot(f'calf_{s}', swing_to(rest_world(f'calf_{s}'), ankle - knee))
    # foot: exactly as when standing, sole on the floor, toes turned out a little
    turn = Matrix.Rotation(math.radians(-8 * sg), 3, 'Z')
    set_world_rot(f'foot_{s}', turn @ B[f'foot_{s}'].matrix_local.to_3x3())
    set_world_rot(f'ball_{s}', turn @ B[f'ball_{s}'].matrix_local.to_3x3())

# ---------------------------------------------------------------- hands: closed, pronated grip
def hand_frames(s, sg):
    """Rest-pose (d, palm) frame of the hand from the skeleton, and the wanted world frame."""
    h = bhead(f'hand_{s}')
    d_r = (bhead(f'middle_01_{s}') - h).normalized()
    radial = (bhead(f'index_01_{s}') - bhead(f'pinky_01_{s}'))
    palm_r = d_r.cross(radial).normalized()
    if palm_r.x * sg > 0:   # the palm faces the body in the A pose
        palm_r = -palm_r
    F_r = O3 @ frame(d_r, palm_r)
    e = math.radians(WRIST_EXT)
    d_t = Vector((0, math.sin(e), math.cos(e)))
    palm_t = Vector((0, -1, 0))
    F_t = frame(d_t, palm_t)
    R = F_t @ F_r.transposed()
    thumb_dir = R @ (O3 @ radial.normalized())
    return R, d_t, (palm_t - d_t * palm_t.dot(d_t)).normalized(), thumb_dir

# where the bar sits relative to the wrist: along the hand, in the palm
BAR_ALONG, BAR_OUT = float(os.environ.get('BAR_ALONG', '0.06')), 0.030
HAND = {}
for s, sg in (('l', 1), ('r', -1)):
    R, d_t, palm_t, thumb = hand_frames(s, sg)
    HAND[s] = dict(R=R, off=d_t * BAR_ALONG + palm_t * BAR_OUT, thumb=thumb)

S_l = world(P['upperarm_l'].head)
S_r = world(P['upperarm_r'].head)
L_UA, L_FA = blen('upperarm_l'), blen('lowerarm_l')
REACH = (L_UA + L_FA) * float(os.environ.get('REACH', '0.993'))   # elbows extended but not forced

# chest height on the nipple line, with the torso posed
upd()
dg = bpy.context.evaluated_depsgraph_get()
ev = body.evaluated_get(dg)
mw = body.matrix_world
pts = [mw @ v.co for v in ev.data.vertices]
nip_w = mw @ Vector((0, 0, 0))
# nipple line in world: the rest nipple (x 0.068, y -0.146, z 1.298) follows spine_03
nip_rest = Vector((0.068, -0.146, 1.298))
pb = P['spine_03']
nip_w = OW @ (pb.matrix @ B['spine_03'].matrix_local.inverted() @ nip_rest)
chest = [p for p in pts if abs(p.y - nip_w.y) < 0.025 and abs(p.x) < 0.17]
CHEST_Z = max(p.z for p in chest)
TOUCH_Y = nip_w.y - float(os.environ.get('TOUCH_DY', '0.02'))   # at / just under the nipple line
S_mid = (S_l + S_r) / 2

def bar_at(t):
    """Bar centre over time. Lockout over the shoulders; touch at the nipple line; J-shaped return."""
    off = HAND['l']['off']
    ty = S_mid.y - 0.01
    dy = ty - off.y - S_l.y
    top_z = S_mid.z + math.sqrt(REACH ** 2 - (GRIP_HALF - S_l.x) ** 2 - dy ** 2) + off.z
    top = Vector((0, ty, top_z))
    bottom = Vector((0, TOUCH_Y, CHEST_Z + BAR_R + 0.004))
    t0, t1 = PHASES['lower']
    t2, t3 = PHASES['press']
    ease = lambda x: 0.5 - 0.5 * math.cos(math.pi * x)
    if t <= t0 or t >= t3:
        return top
    if t < t1:
        k = (t - t0) / (t1 - t0)
        kz = ease(k)
        ky = ease(min(1, k * 1.08))
        return Vector((0, top.y + (bottom.y - top.y) * ky, top.z + (bottom.z - top.z) * kz))
    if t < t2:
        return bottom
    k = (t - t2) / (t3 - t2)
    kz = ease(k)
    ky = 1 - (1 - min(1, k * 1.25)) ** 2.2   # the bar travels back toward the shoulders early
    return Vector((0, bottom.y + (top.y - bottom.y) * ky, bottom.z + (top.z - bottom.z) * kz))

PHI = {}

def elbow_on_circle(s, sg, S, W):
    """All elbow positions that fit both bone lengths lie on a circle. Pick the one a coach would want:
    forearm as vertical as possible, upper arm about ELBOW_ABD deg from the torso, no sudden jumps."""
    d = W - S
    D = min(d.length, (L_UA + L_FA) * 0.9995)
    u = d.normalized()
    ca = (L_UA * L_UA + D * D - L_FA * L_FA) / (2 * L_UA * D)
    a = math.acos(max(-1, min(1, ca)))
    ref = Vector((0, 0, -1))
    v = (ref - u * ref.dot(u)).normalized()
    w = u.cross(v)
    prev = PHI.get(s)
    best = None
    for i in range(360):
        phi = math.radians(i)
        E = S + (u * math.cos(a) + (v * math.cos(phi) + w * math.sin(phi)) * math.sin(a)) * L_UA
        fa = W - E
        tilt = math.degrees(fa.angle(Vector((0, 0, 1))))
        abd = math.degrees((E - S).angle(Vector((0, -1, 0))))
        lateral = (E.x - S.x) * sg
        c = tilt ** 2 + 0.6 * (abd - ELBOW_ABD) ** 2 + (1e4 if lateral < -0.02 else 0)
        if prev is not None:
            dphi = math.degrees(math.atan2(math.sin(phi - prev), math.cos(phi - prev)))
            c += 0.8 * dphi ** 2
        if best is None or c < best[0]:
            best = (c, phi, E)
    PHI[s] = best[1]
    return best[2]

def pose_arms(barc):
    out = {}
    for s, sg, S in (('l', 1, S_l), ('r', -1, S_r)):
        grip = barc + Vector((sg * GRIP_HALF, 0, 0))
        W = grip - HAND[s]['off']
        E = elbow_on_circle(s, sg, S, W)
        # upper arm: the biceps side faces the way the forearm folds (toward the hand)
        fold = (W - E) - (E - S).normalized() * (W - E).dot((E - S).normalized())
        ant_hint = Vector((-sg * 0.6, 0.8, 0.0))
        k = min(1.0, fold.length / 0.08)
        ant = (fold.normalized() * k + ant_hint.normalized() * (1 - k)) if fold.length > 1e-6 else ant_hint
        R_ua_rest = rest_world(f'upperarm_{s}')
        R_ua = frame(E - S, ant)
        # rest frame of the upper arm, re-expressed: its rest Z is the front (biceps) side
        F_rest = frame(R_ua_rest.col[1], R_ua_rest @ Vector((0, 0, 1)))
        set_world_rot(f'upperarm_{s}', R_ua @ F_rest.transposed() @ R_ua_rest)
        # forearm: twist taken from the hand (pronated), swung to point at the wrist
        R_h = HAND[s]['R'] @ rest_world(f'hand_{s}')
        R_fa_rest = rest_world(f'lowerarm_{s}')
        rel = rest_world(f'hand_{s}').transposed() @ R_fa_rest
        set_world_rot(f'lowerarm_{s}', swing_to(R_h @ rel, W - world(P[f'lowerarm_{s}'].head)))
        set_world_rot(f'hand_{s}', R_h)
        out[s] = dict(S=S, E=E, W=W, grip=grip)
    return out

# ---------------------------------------------------------------- fingers wrap the bar
def curl_fingers(barc):
    """Wrap each finger around the bar: the joints aim at points on a ring around the bar, going over the
    top toward the palm side (the fingers), and under it from the other side (the thumb): a closed grip."""
    R_RING = BAR_R + 0.0095
    axis_a, axis_b = barc + Vector((-1, 0, 0)), barc + Vector((1, 0, 0))
    for s, sg in (('l', 1), ('r', -1)):
        up = Vector((0, math.sin(math.radians(WRIST_EXT)), math.cos(math.radians(WRIST_EXT))))
        fwd = Vector((0, -1, 0))
        fwd = (fwd - up * fwd.dot(up)).normalized()
        c = barc + Vector((sg * GRIP_HALF, 0, 0))
        def ring(deg, dx=0.0):
            t = math.radians(deg)
            return c + Vector((dx, 0, 0)) + (up * math.cos(t) + fwd * math.sin(t)) * R_RING
        chains = {
            'index': ((1, 15), (2, 95), (3, 150)), 'middle': ((1, 10), (2, 95), (3, 150)),
            'ring': ((1, 10), (2, 95), (3, 150)), 'pinky': ((1, 20), (2, 100), (3, 150)),
            'thumb': ((1, 245), (2, 205), (3, 165)),
        }
        for f, joints in chains.items():
            for j, deg in joints:
                n = f'{f}_0{j}_{s}'
                pbn = P[n]
                base = pbn.rotation_quaternion.copy()
                tgt_x = world(pbn.tail).x
                best = None
                for ax in ((1, 0, 0), (0, 0, 1)):
                    for dd in range(-30, 121, 3) if f != 'thumb' else range(-90, 91, 3):
                        pbn.rotation_quaternion = base @ Quaternion(ax, math.radians(dd))
                        upd()
                        tip = world(pbn.tail)
                        # fingers keep their own place along the bar; the thumb closes next to the index finger
                        tgt = ring(deg, (tip.x - c.x) if f != 'thumb' else -sg * 0.03)
                        d_axis, _ = seg_dist(tip, axis_a, axis_b)
                        err = (tip - tgt).length + 4 * max(0, BAR_R + 0.006 - d_axis) + (0.002 * abs(dd) if ax[2] else 0)
                        if best is None or err < best[0]:
                            best = (err, ax, dd)
                    if f != 'thumb':
                        break   # fingers bend about one axis only
                pbn.rotation_quaternion = base @ Quaternion(best[1], math.radians(best[2]))
                upd()

top0 = bar_at(0)
pose_arms(top0)
curl_fingers(top0)

# ---------------------------------------------------------------- keyframes
nframes = scene.frame_end
metrics = {}
static = [pb.name for pb in P if not any(k in pb.name for k in ('upperarm', 'lowerarm', 'hand_'))]
for f in range(0, nframes + 1):
    t = f / FPS
    c = bar_at(t if f < nframes else 0.0)   # last frame = first frame: a seamless loop
    bar.location = c
    bar.keyframe_insert('location', frame=f)
    res = pose_arms(c)
    for s in ('l', 'r'):
        for n in (f'upperarm_{s}', f'lowerarm_{s}', f'hand_{s}'):
            P[n].keyframe_insert('rotation_quaternion', frame=f)
    if f == 0 or abs(t - PHASES['touch'][0]) < 0.5 / FPS:
        key = 'top' if f == 0 else 'bottom'
        o = res['l']
        ua = o['E'] - o['S']
        fa = o['W'] - o['E']
        torso_down = Vector((0, -1, 0))
        metrics[key] = {
            'bar': [round(x, 3) for x in c],
            'upper_arm_to_torso_deg': round(math.degrees(ua.angle(torso_down)), 1),
            'forearm_from_vertical_front_deg': round(math.degrees(math.atan2(abs(fa.x), fa.z)), 1),
            'forearm_from_vertical_side_deg': round(math.degrees(math.atan2(abs(fa.y), fa.z)), 1),
            'elbow_below_bench_top_m': round(BENCH_TOP - o['E'].z, 3),
            'elbow_extension_deg': round(180 - math.degrees(ua.angle(fa)), 1),
        }
for n in static:
    P[n].keyframe_insert('rotation_quaternion', frame=0)
    P[n].keyframe_insert('rotation_quaternion', frame=nframes)

for fc in (arm.animation_data.action.fcurves if hasattr(arm.animation_data.action, 'fcurves') else []):
    for kp in fc.keyframe_points:
        kp.interpolation = 'LINEAR'

bpy.ops.object.mode_set(mode='OBJECT')
scene.frame_set(0)

# ---------------------------------------------------------------- measurements for the report
shoulder_w = abs(S_l.x - S_r.x)
metrics.update({
    'duration_s': round(DURATION, 3),
    'phases_s': {k: [round(a, 3), round(b, 3)] for k, (a, b) in PHASES.items()},
    'grip_width_m': round(2 * GRIP_HALF, 3),
    'shoulder_joint_width_m': round(shoulder_w, 3),
    'grip_to_shoulder_joint_ratio': round(2 * GRIP_HALF / shoulder_w, 2),
    'bar_travel_vertical_m': round(metrics['top']['bar'][2] - metrics['bottom']['bar'][2], 3),
    'bar_travel_horizontal_m': round(metrics['top']['bar'][1] - metrics['bottom']['bar'][1], 3),
    'touch_point': 'nipple line',
    'chest_top_z': round(CHEST_Z, 3),
})
print('METRICS', json.dumps(metrics))
if REPORT:
    json.dump(metrics, open(REPORT, 'w'), indent=1)

for o in list(scene.objects):
    o.select_set(True)
bpy.ops.export_scene.gltf(
    filepath=OUT, export_format='GLB', export_animation_mode='SCENE', export_frame_range=True,
    export_force_sampling=True, export_optimize_animation_size=True, export_vertex_color='ACTIVE',
    export_all_vertex_colors=False, export_texcoords=False, export_tangents=False, export_cameras=False,
    export_lights=False, export_yup=True, export_skins=True, export_def_bones=True, export_extras=False,
)
print('wrote', OUT)
