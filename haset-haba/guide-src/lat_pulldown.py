"""Lat pulldown ("משיכה בפולי עליון"). Run: python lat_pulldown.py <mpfb2 data dir> <out.glb> [report.json]

Technique targets (sources in src/guide/catalog.ts):
  * seated, thighs snug under the pads, feet flat; torso leaning back slightly (ACE: 30 deg or less) and kept
    still: no swinging (ACE via secondary sources, NASM)
  * overhand (pronated) grip, wider than the shoulders, on the straight part of the bar; pulled in front of
    the face (Signorile 2002: wide grip in front > behind the neck; Lusk 2010: pronated in front, width matters little)
  * start: arms straight, shoulders allowed up; first the shoulders go down, then the elbows drive down and
    back to the sides (NASM)
  * the bar comes down to the upper chest, just below the collarbone (Healthline, NASM), short squeeze
  * 1 s down, short pause, ~2 s back up under control (the weight never pulls the arms up fast)
Axes: Blender Z up; the athlete faces -Y, the tower and the stack are behind (+Y).
"""
import math, os, sys
import bpy  # noqa: F401
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gymlib.scene import new_scene, phases, export_glb, seg_dist
from gymlib.paint import paint_body, MAIN, HELP
from gymlib.machines import lat_bar, lat_pulldown_machine, cable_obj, LAT_BAR_R
from gymlib.rig import Athlete, SIDES, two_bone
from gymlib.press import rep_progress, animate, write_report, args

env = lambda n, d: float(os.environ.get(n, d))
DATA, OUT, REPORT = args(sys.argv)
FPS = 30
LEAN = env('LEAN', 20)              # torso back from vertical, deg
GRIP_HALF = env('GRIP_HALF', 0.33)  # hand centre from the bar centre
SEAT_Z = env('SEAT_Z', 0.47)
UP_TOP = env('UP_TOP', 10)          # shoulder girdle up at the top (clavicle deg)
DOWN_BOT = env('DOWN_BOT', 6)       # ... down at the bottom
BACK_BOT = env('BACK_BOT', 10)      # ... back at the bottom (shoulder blades together)
GAP = env('GAP', 0.025)             # bar in front of the upper chest at the bottom
CHEST_UP = env('CHEST_UP', 6)       # upper back extension at the bottom (chest up toward the bar), deg

PH, DURATION = phases(('start', 0.6), ('pull', 1.0), ('squeeze', 0.35), ('return', 2.0), ('finish', 0.65))
scene = new_scene(FPS, DURATION)
ath = Athlete(DATA, env('ARM_FIX', 0.5))
paint_body(ath.arm, ath.body, {'lat': MAIN, 'bi': HELP, 'rear_delt': HELP, 'mid_back': HELP})

a = math.radians(90 - LEAN)
back_n = Vector((0, -math.sin(a), math.cos(a)))
ath.recline(90 - LEAN, (0, 0, SEAT_Z), back_n, Vector((0, 0, 1)), sink=0.0)
ath.settle_torso(neck=0, head=0, retract=0)
ath.calibrate_shrug()
ath.calibrate_spine()
ath.rot_local('neck_01', 'X', -ath.NECK_SIGN * env('HEAD_FWD', 10))   # eyes forward, not up along the lean
ath.plant_feet(lambda s, sg, hip: Vector((sg * 0.21, hip.y - 0.50, 0.075)),
               lambda sg: Vector((sg * 0.15, -0.4, 1.0)), toe_out=10)
ath.set_grip(wrist_ext=env('WRIST_EXT', 5), along=0.06, out=0.03, up=Vector((0, 0, 1)), toward_head=Vector((0, 1, 0)))
torso_down = Vector((0, -math.sin(math.radians(LEAN)), -math.cos(math.radians(LEAN))))

# the seat and the thigh pads fit the posed body
pts = ath.posed_points()
hip = ath.world(ath.P['thigh_l'].head)
knee = ath.knee['l'][1]
under = [p for p in pts if abs(p.x) < 0.2 and knee.y + 0.12 < p.y < hip.y + 0.12 and p.z < hip.z]
seat_top = min(p.z for p in under) + 0.012
thigh_top = max(p.z for p in pts if 0.04 < abs(p.x) < 0.2 and abs(p.y - (knee.y + 0.1)) < 0.03 and p.z < knee.z + 0.15)
pad_y = knee.y + 0.1
print('HIP', hip, 'KNEE', knee, 'SEAT', seat_top, 'THIGH TOP', thigh_top)

# the bottom: in front of the upper chest, a few cm under the collarbones (rest skin point x 0, z CH_Z)
CH_Z = env('CH_Z', 1.35)
i_ch = min((v for v in ath.body.data.vertices if abs(v.co.x) < 0.012 and abs(v.co.z - CH_Z) < 0.012), key=lambda v: v.co.y).index


def shoulders(k):
    """Shoulder girdle for progress k (0 top, 1 bottom). It leads on the way down and follows on the way up."""
    ks = 1 - (1 - k) ** 2
    ath.bend_spine(CHEST_UP * k)
    ath.shrug(elevate=UP_TOP * (1 - ks) - DOWN_BOT * ks, retract=BACK_BOT * ks)


shoulders(1.0)
chest = ath.posed_points()[i_ch]    # where the upper chest is at the bottom (chest up, shoulders down and back)
off = ath.HAND['l']['off']
REACH = (ath.L_UA + ath.L_FA) * env('REACH', 0.99)
bottom = Vector((0, chest.y - LAT_BAR_R - GAP, chest.z))
shoulders(0.0)
S_top = ath.S['l']
dy = bottom.y - off.y - S_top.y
top = Vector((0, bottom.y, S_top.z + math.sqrt(REACH ** 2 - (GRIP_HALF - S_top.x) ** 2 - dy ** 2) + off.z))
PULLEY = Vector((0, bottom.y, top.z + 0.42))
print('CHEST', chest, 'TOP', top, 'BOTTOM', bottom)

m = lat_pulldown_machine(seat_top, hip.y + 0.14, 0.42, thigh_top + 0.004, pad_y, PULLEY)
bar = lat_bar()
cable = cable_obj('CableBar', PULLEY)
HOOK = 0.055


def grips(c):
    return {s: c + Vector((sg * GRIP_HALF, 0, 0)) for s, sg in SIDES}


def elbow(s, sg, S, W):
    """Elbows point out to the side and a little back at the top, and drive down and back toward the ribs."""
    return two_bone(S, W, ath.L_UA, ath.L_FA, Vector((sg * env('EL_OUT', 0.6), env('EL_BACK', 0.45), -0.7)))


ANT = lambda sg: Vector((-sg * 0.5, -0.85, 0))
ath.pose_arms(grips(top), 0, torso_down, elbow=elbow, ant_hint=ANT)
ath.curl_fingers(grips(top), radius=LAT_BAR_R)
head_idx = [v.index for v in ath.body.data.vertices if v.co.z > 1.5 and abs(v.co.x) < 0.11]
clear = []


def pose_at(t, f):
    k = rep_progress(t, PH, 'pull', 'return')
    shoulders(k)
    c = top + (bottom - top) * k
    bar.location = c
    bar.keyframe_insert('location', frame=f)
    cable.scale = (1, 1, PULLEY.z - (c.z + HOOK))
    cable.keyframe_insert('scale', frame=f)
    lift = (top.z - c.z) / 2              # 2:1 cable: the stack rises half the bar's travel
    m['stack'].location.z = m['stack_z'] + lift
    m['stack'].keyframe_insert('location', frame=f)
    m['stack_cable'].scale = (1, 1, m['stack_cable'].location.z - (m['stack_top'] + lift))
    m['stack_cable'].keyframe_insert('scale', frame=f)
    sol = ath.pose_arms(grips(c), 0, torso_down, elbow=elbow, ant_hint=ANT)
    sol['c'] = c.copy()
    sol['S'] = {s: ath.S[s].copy() for s, _ in SIDES}
    if f % 3 == 0 and 0 < k < 1:
        P_ = ath.posed_points()
        clear.append(min(seg_dist(P_[i], c + Vector((-0.1, 0, 0)), c + Vector((0.1, 0, 0)))[0] for i in head_idx) - LAT_BAR_R)
    return sol


keep = animate(scene, ath, PH, FPS, pose_at, far='squeeze')
metrics = {}
for k_, sol in keep.items():
    o = sol['l']
    mm = ath.arm_metrics(o, torso_down)
    metrics[k_] = {'bar': [round(x, 3) for x in sol['c']], **mm,
                   'elbow_below_shoulder_m': round(o['S'].z - o['E'].z, 3),
                   'elbow_behind_shoulder_m': round(o['E'].y - o['S'].y, 3)}
S0, S1 = keep['top']['S']['l'], keep['bottom']['S']['l']
metrics.update({
    'torso_lean_from_vertical_deg': LEAN,
    'duration_s': round(DURATION, 3),
    'phases_s': {k: [round(a_, 3), round(b, 3)] for k, (a_, b) in PH.items()},
    'grip_width_m': round(2 * GRIP_HALF, 3),
    'shoulder_joint_width_m': round(abs(S0.x - keep['top']['S']['r'].x), 3),
    'grip_to_shoulder_joint_ratio': round(2 * GRIP_HALF / abs(S0.x - keep['top']['S']['r'].x), 2),
    'bar_travel_vertical_m': round(top.z - bottom.z, 3),
    'bar_bottom_vs_upper_chest_point_m': {'in_front': round(chest.y - bottom.y, 3), 'height': round(bottom.z - chest.z, 3)},
    'shoulder_joint_moves_top_to_bottom_m': {'down': round(S0.z - S1.z, 3), 'back': round(S1.y - S0.y, 3)},
    'smallest_gap_bar_to_head_m': round(min(clear), 3),
    'seat_top_m': round(seat_top, 3),
    'knee_angle_deg': round(math.degrees((ath.knee['l'][0] - knee).angle(ath.knee['l'][2] - knee)), 1),
})
write_report(metrics, REPORT)
export_glb(OUT)
