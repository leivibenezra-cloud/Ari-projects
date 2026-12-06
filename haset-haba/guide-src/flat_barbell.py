"""Flat barbell press on a bench, built from the shared library. The exercise files
(bench_press.py, close_grip_bench.py) only pass their numbers to build().

Axes: Blender Z up. The athlete lies along Y, head toward +Y, face up; the bar runs along X."""
import math, os, sys
import bpy  # noqa: F401  (loads mathutils)
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gymlib.scene import new_scene, phases, export_glb
from gymlib.paint import paint_body
from gymlib.equipment import barbell, flat_bench, BAR_R
from gymlib.rig import Athlete, SIDES
from gymlib.press import rep_path, animate, write_report, args

FPS = 30
BENCH_TOP, PAD_Y0, PAD_L = 0.44, -0.66, 1.22


def env(name, default):
    return float(os.environ.get(name, default))


def build(spec):
    """spec: grip_half (m, hand centre from bar centre), elbow_abd (aimed upper-arm angle from the torso at the
    bottom, deg), touch_dy (m below the nipple line), muscles (paint), touch_point (text for the report),
    timing (seconds: hold, down, pause, up, end)."""
    DATA, OUT, REPORT = args(sys.argv)
    GRIP_HALF = env('GRIP_HALF', spec['grip_half'])
    ELBOW_ABD = env('ELBOW_ABD', spec['elbow_abd'])
    TOUCH_DY = env('TOUCH_DY', spec['touch_dy'])
    hold, down, pause, up, end = spec.get('timing', (0.6, 2.0, 0.35, 1.0, 0.65))
    PH, DURATION = phases(('start', hold), ('lower', down), ('touch', pause), ('press', up), ('finish', end))
    scene = new_scene(FPS, DURATION)

    ath = Athlete(DATA, env('ARM_FIX', 0.5))
    paint_body(ath.arm, ath.body, spec['muscles'])
    bar = barbell(spec.get('plates', ((0.045, 0.450), (0.032, 0.330))))
    flat_bench(PAD_Y0, BENCH_TOP, pad_l=PAD_L)

    # five points of contact: head, upper back, buttocks on the pad; feet flat
    ath.lie_flat(PAD_Y0 + PAD_L - 0.07, BENCH_TOP)
    ath.settle_torso(retract=env('RETRACT', 6))
    print('SHOULDER', ath.S['l'], ath.S['r'])
    # legs: knees ~90 deg, feet flat
    ath.plant_feet(lambda s, sg, hip: Vector((sg * 0.27, hip.y - 0.50, 0.075)),
                   lambda sg: Vector((sg * 0.25, -0.2, 1.0)))
    ath.set_grip(wrist_ext=spec.get('wrist_ext', 12.0), along=env('BAR_ALONG', 0.06))

    S_l, S_r = ath.S['l'], ath.S['r']
    S_mid = (S_l + S_r) / 2
    REACH = (ath.L_UA + ath.L_FA) * env('REACH', 0.993)   # elbows extended but not forced
    # chest height on the nipple line, with the torso posed
    pts = ath.posed_points()
    nip = ath.nipple()
    CHEST_Z = max(p.z for p in pts if abs(p.y - nip.y) < 0.025 and abs(p.x) < 0.17)
    TOUCH_Y = nip.y - TOUCH_DY
    # touch: the bar rests on the chest surface along its whole width at the touch line
    touch_z = max(p.z for p in pts if abs(p.y - TOUCH_Y) < 0.02 and abs(p.x) < 0.17)
    off = ath.HAND['l']['off']
    ty = S_mid.y - 0.01
    dy = ty - off.y - S_l.y
    top = Vector((0, ty, S_mid.z + math.sqrt(REACH ** 2 - (GRIP_HALF - S_l.x) ** 2 - dy ** 2) + off.z))
    bottom = Vector((0, TOUCH_Y, touch_z + BAR_R + 0.004))
    torso_down = Vector((0, -1, 0))

    def grips(c):
        return {s: c + Vector((sg * GRIP_HALF, 0, 0)) for s, sg in SIDES}

    ath.pose_arms(grips(top), ELBOW_ABD, torso_down)
    ath.curl_fingers(grips(top))

    def pose_at(t, f):
        c = rep_path(t, top, bottom, PH)
        bar.location = c
        bar.keyframe_insert('location', frame=f)
        sol = ath.pose_arms(grips(c), ELBOW_ABD, torso_down)
        sol['bar'] = c.copy()
        return sol

    keep = animate(scene, ath, PH, FPS, pose_at)
    metrics = {}
    for k, sol in keep.items():
        o = sol['l']
        metrics[k] = {'bar': [round(x, 3) for x in sol['bar']], **ath.arm_metrics(o, torso_down),
                      'elbow_below_bench_top_m': round(BENCH_TOP - o['E'].z, 3)}
    shoulder_w = abs(S_l.x - S_r.x)
    metrics.update({
        'duration_s': round(DURATION, 3),
        'phases_s': {k: [round(a, 3), round(b, 3)] for k, (a, b) in PH.items()},
        'grip_width_m': round(2 * GRIP_HALF, 3),
        'shoulder_joint_width_m': round(shoulder_w, 3),
        'grip_to_shoulder_joint_ratio': round(2 * GRIP_HALF / shoulder_w, 2),
        'bar_travel_vertical_m': round(metrics['top']['bar'][2] - metrics['bottom']['bar'][2], 3),
        'bar_travel_horizontal_m': round(metrics['top']['bar'][1] - metrics['bottom']['bar'][1], 3),
        'touch_point': spec['touch_point'],
        'touch_below_nipple_line_m': round(TOUCH_DY, 3),
        'chest_top_z': round(CHEST_Z, 3),
    })
    write_report(metrics, REPORT)
    export_glb(OUT)
