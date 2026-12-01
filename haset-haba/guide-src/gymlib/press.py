"""One pressing repetition: hold, lower, short pause, press, hold. Shared by every press guide."""
import json, math
from mathutils import Vector
from .scene import ease


def rep_path(t, top, bottom, PH, lead_down=1.08, lead_up=1.25):
    """A point moving from `top` to `bottom` and back. Vertical part: smooth in/out. Horizontal part leads a
    little on the way down and clearly on the way up (the J-shaped path back over the shoulders)."""
    t0, t1 = PH['lower']
    t2, t3 = PH['press']
    if t <= t0 or t >= t3:
        return top.copy()
    if t < t1:
        k = (t - t0) / (t1 - t0)
        kz, ky = ease(k), ease(min(1, k * lead_down))
        return Vector((top.x + (bottom.x - top.x) * kz, top.y + (bottom.y - top.y) * ky, top.z + (bottom.z - top.z) * kz))
    if t < t2:
        return bottom.copy()
    k = (t - t2) / (t3 - t2)
    kz = ease(k)
    ky = 1 - (1 - min(1, k * lead_up)) ** 2.2
    return Vector((bottom.x + (top.x - bottom.x) * kz, bottom.y + (top.y - bottom.y) * ky, bottom.z + (top.z - bottom.z) * kz))


def animate(scene, ath, PH, fps, pose_at, measure_at=('top', 'bottom')):
    """pose_at(t) poses the arms (and moves the equipment) for time t and returns the arm solution.
    Keys every frame; the last frame equals the first (seamless loop). Returns {'top': sol, 'bottom': sol}."""
    nframes = scene.frame_end
    keep = {}
    for f in range(0, nframes + 1):
        t = f / fps
        sol = pose_at(t if f < nframes else 0.0, f)
        ath.key_arms(f)
        if f == 0:
            keep['top'] = sol
        elif abs(t - PH['touch'][0]) < 0.5 / fps:
            keep['bottom'] = sol
    ath.finish(nframes)
    return keep


def write_report(metrics, path):
    print('METRICS', json.dumps(metrics))
    if path:
        json.dump(metrics, open(path, 'w'), indent=1)


def args(argv):
    """<mpfb2 data dir> <out.glb> [report.json]"""
    if len(argv) >= 4 and argv[-1].endswith('.json'):
        return argv[-3], argv[-2], argv[-1]
    return argv[-2], argv[-1], None
