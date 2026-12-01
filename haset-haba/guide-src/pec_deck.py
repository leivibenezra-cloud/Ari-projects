"""Machine fly / pec deck with handles ("פרפר במכשיר"). Run: python pec_deck.py <mpfb2 data dir> <out.glb> [report.json]

Technique targets (sources in src/guide/catalog.ts):
  * seat set so the handles are at chest height, a little under the shoulders (secondary sources range from
    mid-chest to shoulder height); head, back and buttocks on the pads, feet flat, chest up
  * vertical handles, closed grip, elbows slightly bent and that angle kept for the whole rep (Wikipedia/ExRx,
    secondary sources); the arms move, not the hands
  * bring the handles together in front of the chest in ~1 s, short squeeze, open in ~2 s under control
  * open only until the hands are about in line with the chest: never let the machine pull the arms behind the
    body (shoulder strain; ACE advises care with a shoulder history)
Axes: Blender Z up; the athlete faces -Y. Each lever turns about a vertical axis through the shoulder joint.
"""
import math, os, sys
import bpy  # noqa: F401
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gymlib.scene import new_scene, phases, export_glb
from gymlib.paint import paint_body, MAIN, HELP
from gymlib.machines import pec_deck_machine, FLY_HANDLE_R
from gymlib.rig import Athlete, SIDES, two_bone
from gymlib.press import rep_progress, animate, write_report, args

env = lambda n, d: float(os.environ.get(n, d))
DATA, OUT, REPORT = args(sys.argv)
FPS = 30
BACK_LEAN = env('BACK_LEAN', 10)       # back pad from vertical, deg
SEAT_Z = env('SEAT_Z', 0.47)
DROP = env('DROP', 0.08)               # handle centre below the shoulder joints
ELBOW = env('ELBOW', 155)              # elbow angle kept during the rep (180 = straight)
OPEN = env('OPEN', 8)                  # start: hands this many deg in front of the shoulder line
CLOSE_X = env('CLOSE_X', 0.07)         # end: handle centres this far from the midline

PH, DURATION = phases(('start', 0.6), ('close', 1.0), ('squeeze', 0.35), ('open', 2.0), ('finish', 0.65))
scene = new_scene(FPS, DURATION)
ath = Athlete(DATA, env('ARM_FIX', 0.5))
paint_body(ath.arm, ath.body, {'pec': MAIN, 'delt': HELP})

a = math.radians(90 - BACK_LEAN)
back_n = Vector((0, -math.sin(a), math.cos(a)))
ath.recline(90 - BACK_LEAN, (0, 0, SEAT_Z), back_n, Vector((0, 0, 1)), sink=0.012)
ath.settle_torso(neck=0, head=0, retract=env('RETRACT', 6))
ath.plant_feet(lambda s, sg, hip: Vector((sg * 0.22, hip.y - 0.46, 0.075)),
               lambda sg: Vector((sg * 0.15, -0.4, 1.0)), toe_out=10)
torso_down = Vector((0, -math.sin(math.radians(BACK_LEAN)), -math.cos(math.radians(BACK_LEAN))))

pts = ath.posed_points()
hip = ath.world(ath.P['thigh_l'].head)
knee = ath.knee['l'][1]
seat_top = min(p.z for p in pts if abs(p.x) < 0.2 and knee.y + 0.12 < p.y < hip.y + 0.12 and p.z < hip.z) + 0.012
S = ath.S
HZ = S['l'].z - DROP
nip = ath.nipple()
L1, L2 = ath.L_UA, ath.L_FA
SW = math.sqrt(L1 * L1 + L2 * L2 - 2 * L1 * L2 * math.cos(math.radians(ELBOW)))   # shoulder to wrist


def dirs(s, sg, th):
    """Out along the lever (fingers), forward along the arc (palm), for lever angle th (rad, 0 = straight out)."""
    radial = Vector((sg * math.cos(th), -math.sin(th), 0))
    tangent = Vector((-sg * math.sin(th), -math.cos(th), 0))
    return radial, tangent


def hand(s, sg, th):
    radial, tangent = dirs(s, sg, th)
    ath.set_hand(s, radial, tangent, along=0.06, out=0.03, axis=Vector((0, 0, 1)))


# lever radius: the handle sits where the wrist is SW from the shoulder joint with the hand set as above
hand('l', 1, 0.0)
off = ath.HAND['l']['off']                    # wrist -> handle, at th = 0
radial0 = Vector((1, 0, 0))
# grip = S + radial*R + z ; wrist = grip - off ; |wrist - S| = SW  -> solve for R
dz = HZ - S['l'].z
oz, orad, otan = off.z, off.dot(radial0), off.y
R = orad + math.sqrt(SW ** 2 - (dz - oz) ** 2 - otan ** 2)
TH_OPEN = math.radians(OPEN)
TH_CLOSE = math.acos((CLOSE_X - S['l'].x) / R)
print('R', R, 'TH_CLOSE', math.degrees(TH_CLOSE), 'SW', SW)

BEAM = S['l'].z + 0.46
pivots = {s: Vector((S[s].x, S[s].y, BEAM)) for s, _ in SIDES}
back_y = (seat_top + 0.06 - SEAT_Z) * math.tan(math.radians(BACK_LEAN))
m = pec_deck_machine(seat_top, hip.y + 0.14, 0.42, back_y, BACK_LEAN, pivots, BEAM, R, HZ)


def grip_at(s, sg, th):
    radial, _ = dirs(s, sg, th)
    return Vector((S[s].x, S[s].y, HZ)) + radial * R


def elbow_fn(th):
    def f(s, sg, S_, W):
        _, tangent = dirs(s, sg, th)
        return two_bone(S_, W, L1, L2, -tangent * env('EL_BACK', 0.85) + Vector((0, 0, -env('EL_DOWN', 0.35))))
    return f


def ant_fn(th):
    return lambda sg: dirs('l' if sg > 0 else 'r', sg, th)[1]


def pose(th):
    for s, sg in SIDES:
        hand(s, sg, th)
    g = {s: grip_at(s, sg, th) for s, sg in SIDES}
    return g, ath.pose_arms(g, 0, torso_down, elbow=elbow_fn(th), ant_hint=ant_fn(th))


g0, _ = pose(TH_OPEN)
ath.curl_fingers(g0, radius=FLY_HANDLE_R)


def pose_at(t, f):
    k = rep_progress(t, PH, 'close', 'open')
    th = TH_OPEN + (TH_CLOSE - TH_OPEN) * k
    g, sol = pose(th)
    m['levers']['l'].rotation_euler = (0, 0, -th)
    m['levers']['r'].rotation_euler = (0, 0, th)
    for s, _ in SIDES:
        m['levers'][s].keyframe_insert('rotation_euler', frame=f)
    lift = 0.22 * k
    m['stack'].location.z = m['stack_z'] + lift
    m['stack'].keyframe_insert('location', frame=f)
    m['stack_cable'].scale = (1, 1, m['cable_top'] - (m['stack_top'] + lift))
    m['stack_cable'].keyframe_insert('scale', frame=f)
    sol['th'] = th
    sol['g'] = g
    return sol


keep = animate(scene, ath, PH, FPS, pose_at, far='squeeze')
metrics = {}
for k_, sol in keep.items():
    o = sol['l']
    ua = o['E'] - o['S']
    metrics[k_] = {
        'lever_deg_from_straight_out': round(math.degrees(sol['th']), 1),
        'handle_l': [round(x, 3) for x in sol['g']['l']],
        'gap_between_handle_centres_m': round(sol['g']['l'].x - sol['g']['r'].x, 3),
        'elbow_extension_deg': ath.arm_metrics(o, torso_down)['elbow_extension_deg'],
        'upper_arm_below_horizontal_deg': round(math.degrees(math.asin(-ua.normalized().z)), 1),
        'hand_ahead_of_shoulder_m': round(o['S'].y - sol['g']['l'].y, 3),
        'elbow_below_handle_m': round(sol['g']['l'].z - o['E'].z, 3),
    }
metrics.update({
    'back_pad_from_vertical_deg': BACK_LEAN,
    'duration_s': round(DURATION, 3),
    'phases_s': {k: [round(a_, 3), round(b, 3)] for k, (a_, b) in PH.items()},
    'lever_radius_m': round(R, 3),
    'handle_below_shoulder_joint_m': round(DROP, 3),
    'handle_vs_nipple_line_m': round(HZ - nip.z, 3),
    'seat_top_m': round(seat_top, 3),
    'arc_deg': round(math.degrees(TH_CLOSE - TH_OPEN), 1),
})
write_report(metrics, REPORT)
export_glb(OUT)
