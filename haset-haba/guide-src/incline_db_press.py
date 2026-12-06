"""Incline dumbbell press ("חזה עליון דאמבלים"). Run: python incline_db_press.py <mpfb2 data dir> <out.glb> [report.json]

Technique targets (sources in src/guide/catalog.ts):
  * bench at about 30 deg: 30-45 deg moves the work toward the upper (clavicular) chest; steeper turns it into a
    shoulder press (IJERPH 2020: anterior deltoid highest at 60 deg; HD-EMG 2022: clavicular head at 45 deg)
  * head, upper back and buttocks on the bench, feet flat, shoulder blades back and down, no low-back arch (ACE)
  * closed pronated grip on each dumbbell, handles in line (ACE)
  * lower to the sides of the upper chest under control (ExRx), forearms near vertical
  * press up together to straight (not forced) elbows, dumbbells over the shoulders, which the lifter sees at eye level (ACE), close but not touching
Axes: Blender Z up; the athlete faces up the bench toward -Y (feet), head toward +Y.
"""
import math, os, sys
import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gymlib.scene import new_scene, phases, export_glb, seg_dist
from gymlib.paint import paint_body, MAIN, HELP
from gymlib.equipment import incline_bench, dumbbell, DB_R
from gymlib.rig import Athlete, SIDES
from gymlib.press import rep_path, animate, write_report, args

env = lambda n, d: float(os.environ.get(n, d))
DATA, OUT, REPORT = args(sys.argv)
FPS = 30
ANGLE = env('ANGLE', 30)
TOP_X = env('TOP_X', 0.205)        # handle centre from the midline at the top (dumbbells almost touch)
BOT_X = env('BOT_X', 0.36)         # ... at the bottom, beside the upper chest
CLEAR = env('CLEAR', 0.012)        # gap kept between the dumbbell heads and the body at the bottom
ELBOW_ABD = env('ELBOW_ABD', 60)
HINGE = Vector((0, 0.0, 0.47))

PH, DURATION = phases(('start', 0.6), ('lower', 2.0), ('touch', 0.35), ('press', 1.0), ('finish', 0.65))
scene = new_scene(FPS, DURATION)

ath = Athlete(DATA, env('ARM_FIX', 0.5))
paint_body(ath.arm, ath.body, {'pec_upper': MAIN, 'pec': HELP, 'delt': HELP, 'tri': HELP})
back_dir, back_n, seat_dir, seat_n = incline_bench(ANGLE, HINGE)
dbs = {s: dumbbell('Dumbbell_' + s, head_r=0.105, head_l=0.10) for s, _ in SIDES}   # ~35 kg each (Avi's plan)

ath.recline(ANGLE, HINGE, back_n, seat_n)
ath.settle_torso(neck=-8, head=-4, retract=env('RETRACT', 6))
ath.plant_feet(lambda s, sg, hip: Vector((sg * 0.25, hip.y - 0.52, 0.075)),
               lambda sg: Vector((sg * 0.2, -0.3, 1.0)), toe_out=10)
ath.set_grip(wrist_ext=env('WRIST_EXT', 8), along=0.06, out=0.03)

S_l, S_r = ath.S['l'], ath.S['r']
S_mid = (S_l + S_r) / 2
REACH = (ath.L_UA + ath.L_FA) * env('REACH', 0.99)
torso_down = -back_dir
off = ath.HAND['l']['off']

# bottom: beside the upper chest. The upper chest point (rest x 0.07, z 1.37, on the skin) follows spine_03.
pts = ath.posed_points()
i_up = min((v for v in ath.body.data.vertices if abs(v.co.x - 0.07) < 0.02 and abs(v.co.z - 1.37) < 0.02), key=lambda v: v.co.y).index
upper_chest = pts[i_up]
half, head_r = dbs['l']['half_len'], dbs['l']['head_r']
inner_len = 0.10 + 0.002
# torso points only (not the arms, which move with the dumbbells)
wn = {g.index: g.name for g in ath.body.vertex_groups}
arm_parts = ('upperarm', 'lowerarm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky')
torso_idx = [v.index for v in ath.body.data.vertices
             if sum(g.weight for g in v.groups if wn[g.group].split('_')[0] in arm_parts) < 0.05]
torso_pts = [pts[i] for i in torso_idx]


def head_gap(c):
    """Smallest distance from the inner dumbbell head (a cylinder along X) to the torso; negative = inside."""
    x0, x1 = c.x - half, c.x - half + inner_len
    best = 9.0
    for p in torso_pts:
        if x0 - 0.02 <= p.x <= x1 + 0.02:
            r = math.hypot(p.y - c.y, p.z - c.z)
            best = min(best, r - head_r if x0 <= p.x <= x1 else max(r - head_r, min(abs(p.x - x0), abs(p.x - x1))))
    return best


# top: arms vertical, handles straight above the shoulder joints, elbows straight but not forced. Seen by the
# lifter (looking square to the back pad) the dumbbells are then at and just above eye level, ACE's cue.
dx, dy = S_l.x - TOP_X, off.y
top_z = S_l.z + math.sqrt(REACH ** 2 - dx ** 2 - dy ** 2) + off.z
top = Vector((TOP_X, S_mid.y, top_z))

bz = upper_chest.z
while head_gap(Vector((BOT_X, upper_chest.y, bz))) < CLEAR:
    bz += 0.002
bottom = Vector((BOT_X, upper_chest.y, bz))
print('UPPER CHEST', upper_chest, 'BOTTOM', bottom, 'TOP', top)


def grips(c):
    return {s: Vector((sg * c.x, c.y, c.z)) for s, sg in SIDES}


ath.pose_arms(grips(top), ELBOW_ABD, torso_down)
ath.curl_fingers(grips(top), radius=DB_R)
for s, sg in SIDES:
    dbs[s].location = grips(top)[s]


def pose_at(t, f):
    c = rep_path(t, top, bottom, PH, lead_down=1.0, lead_up=1.0)
    g = grips(c)
    for s, _ in SIDES:
        dbs[s].location = g[s]
        dbs[s].keyframe_insert('location', frame=f)
    sol = ath.pose_arms(g, ELBOW_ABD, torso_down)
    sol['c'] = c.copy()
    return sol


keep = animate(scene, ath, PH, FPS, pose_at)
metrics = {}
for k, sol in keep.items():
    o = sol['l']
    m = ath.arm_metrics(o, torso_down)
    metrics[k] = {'handle_l': [round(x, 3) for x in sol['c']], **m,
                  'elbow_below_back_pad_m': round(-(o['E'] - HINGE).dot(back_n), 3)}
metrics.update({
    'bench_angle_deg': ANGLE,
    'duration_s': round(DURATION, 3),
    'phases_s': {k: [round(a, 3), round(b, 3)] for k, (a, b) in PH.items()},
    'shoulder_joint_width_m': round(abs(S_l.x - S_r.x), 3),
    'gap_between_dumbbells_top_m': round(2 * (TOP_X - half), 3),
    'handles_toward_head_from_shoulder_joints_top_m': round(top.y - S_mid.y, 3),
    'arm_from_vertical_top_deg': round(math.degrees((keep['top']['l']['W'] - S_l).angle(Vector((0, 0, 1)))), 1),
    'head_gap_to_body_bottom_m': round(head_gap(bottom), 3),
    'handle_above_upper_chest_bottom_m': round(bottom.z - upper_chest.z, 3),
    'dumbbell_travel_vertical_m': round(top.z - bottom.z, 3),
})
write_report(metrics, REPORT)
export_glb(OUT)
