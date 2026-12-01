"""One repetition: hold, move, short pause, move back, hold. Path and solve loop shared by every guide."""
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


def rep_progress(t, PH, go, back):
    """0 at the start position, 1 at the far end of the rep: eased during phase `go`, 1 between `go` and
    `back`, eased back to 0 during `back`. Used by the pulls and the fly (concentric first, slow way back)."""
    g0, g1 = PH[go]
    b0, b1 = PH[back]
    if t <= g0 or t >= b1:
        return 0.0
    if t < g1:
        return ease((t - g0) / (g1 - g0))
    if t < b0:
        return 1.0
    return 1.0 - ease((t - b0) / (b1 - b0))


def animate(scene, ath, PH, fps, pose_at, measure_at=('top', 'bottom'), far='touch'):
    """pose_at(t) poses the arms (and moves the equipment) for time t and returns the arm solution.
    Keys every frame; the last frame equals the first (seamless loop). Returns {'top': sol, 'bottom': sol}:
    the first frame and the first frame of phase `far` (the far end of the rep)."""
    nframes = scene.frame_end
    keep = {}
    for f in range(0, nframes + 1):
        t = f / fps
        sol = pose_at(t if f < nframes else 0.0, f)
        ath.key_arms(f)
        if f == 0:
            keep['top'] = sol
        elif abs(t - PH[far][0]) < 0.5 / fps:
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
