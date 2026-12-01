"""The athlete: build, place on equipment, and pose with analytic IK (arms, legs, fingers).
World: Blender Z up. Lying/reclined athletes have the head toward +Y and face up."""
import math
import bpy
from mathutils import Vector, Matrix, Quaternion

from human import build_human
from .scene import seg_dist
from .equipment import BAR_R


def frame(y, zhint):
    """Rotation whose Y axis is y and whose Z axis is as close to zhint as possible."""
    y = y.normalized()
    z = (zhint - y * zhint.dot(y)).normalized()
    x = y.cross(z)
    return Matrix((x, y, z)).transposed()


def swing_to(R, y_new):
    """Rotate frame R by the smallest rotation that points its Y axis along y_new (keeps twist)."""
    q = R.col[1].normalized().rotation_difference(y_new.normalized())
    return q.to_matrix() @ R


def two_bone(S, W, L1, L2, hint):
    """Middle joint of a two-bone chain from S to W, bending toward hint."""
    d = W - S
    D = min(d.length, (L1 + L2) * 0.9995)
    u = d.normalized()
    v = (hint - u * hint.dot(u)).normalized()
    ca = (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D)
    a = math.acos(max(-1, min(1, ca)))
    return S + (u * math.cos(a) + v * math.sin(a)) * L1


SIDES = (('l', 1), ('r', -1))


class Athlete:
    """Young adult male, 1.78 m, muscle 0.75. MakeHuman's upper arm is short (0.26 m shoulder-to-elbow);
    its own "upper arm length" target at arm_fix=0.5 brings it to 0.29 m, in line with anthropometric tables."""

    def __init__(self, data, arm_fix=0.5):
        self.arm, self.body = build_human(data, extra={'arms/measure-upperarm-length-incr.target.gz': arm_fix})
        self.B = self.arm.data.bones
        self.PHI = {}
        self.HAND = {}

    # ------------------------------------------------------------ basic access
    def bhead(self, n): return self.B[n].head_local.copy()
    def btail(self, n): return self.B[n].tail_local.copy()
    def blen(self, n): return (self.btail(n) - self.bhead(n)).length

    def upd(self):
        bpy.context.view_layer.update()

    def world(self, v_arm):
        return self.OW @ v_arm

    def rest_world(self, name):
        return self.O3 @ self.B[name].matrix_local.to_3x3()

    def set_world_rot(self, name, R):
        """Pose a bone so its world rotation is R, keeping its head where the parent puts it."""
        pb = self.P[name]
        M = (self.O3i @ R).to_4x4()
        M.translation = pb.head.copy()
        pb.matrix = M
        self.upd()

    def rot_local(self, name, axis, deg):
        pb = self.P[name]
        ax = {'X': (1, 0, 0), 'Y': (0, 1, 0), 'Z': (0, 0, 1)}.get(axis, axis)
        pb.rotation_quaternion = pb.rotation_quaternion @ Quaternion(ax, math.radians(deg))
        self.upd()

    # ------------------------------------------------------------ placing the body
    def _enter_pose(self):
        self.upd()
        self.OW = self.arm.matrix_world.copy()
        self.O3 = self.OW.to_3x3().normalized()
        self.O3i = self.O3.inverted()
        bpy.context.view_layer.objects.active = self.arm
        bpy.ops.object.mode_set(mode='POSE')
        self.P = self.arm.pose.bones
        for pb in self.P:
            pb.rotation_mode = 'QUATERNION'

    def _back_depth(self):
        """How far the back of the torso is behind the skeleton origin (rest mesh, +Y is the back)."""
        V = self.body.data.vertices
        return max(v.co.y for v in V if 0.95 < v.co.z < 1.45 and abs(v.co.x) < 0.14)

    def lie_flat(self, head_top_y, pad_top, sink=0.012):
        """Lie face up along Y, the top of the head at head_top_y, the back sunk `sink` into the pad."""
        self.arm.rotation_mode = 'XYZ'
        self.arm.rotation_euler = (-math.pi / 2, 0, 0)      # rest (x, y, z) -> world (x, z, -y)
        self.upd()
        self.arm.location = (0, head_top_y - 1.78, pad_top + self._back_depth() - sink)
        self._enter_pose()

    def recline(self, back_deg, hinge, back_n, seat_n, sink=0.015):
        """Sit on an incline bench: the whole skeleton is tilted back so the torso lies at back_deg from the floor,
        then moved so the back touches the back pad and the buttocks touch the seat (both planes pass through
        `hinge`, normals back_n and seat_n), each sunk `sink` into the padding. The legs are posed afterwards."""
        a = math.radians(back_deg)
        self.arm.rotation_mode = 'XYZ'
        self.arm.rotation_euler = (-(math.pi / 2 - a), 0, 0)
        self.arm.location = (0, 0, 0)
        self.upd()
        mw = self.body.matrix_world
        V = self.body.data.vertices
        back = [mw @ v.co for v in V if 1.0 < v.co.z < 1.45 and abs(v.co.x) < 0.14 and v.co.y > 0.02]
        seat = [mw @ v.co for v in V if 0.80 < v.co.z < 0.93 and abs(v.co.x) < 0.15 and v.co.y > 0.02]
        H = Vector(hinge)
        d_b = min((p - H).dot(back_n) for p in back)
        d_s = min((p - H).dot(seat_n) for p in seat)
        # solve u (in the YZ plane): u.back_n = -sink - d_b, u.seat_n = -sink - d_s
        m = Matrix(((back_n.y, back_n.z), (seat_n.y, seat_n.z)))
        r = m.inverted() @ Vector((-sink - d_b, -sink - d_s))
        self.arm.location = (0, r[0], r[1])
        self._enter_pose()

    # ------------------------------------------------------------ torso and head
    def settle_torso(self, neck=-14, head=-6, retract=6):
        """Back of the head onto the pad, shoulder blades pulled back (toward the bench) and down."""
        self.rot_local('neck_01', 'X', neck)
        self.rot_local('head', 'X', head)
        for s, _ in SIDES:
            self.rot_local(f'clavicle_{s}', 'X', -retract)   # same sign both sides (mirrored bone axes)
        self.S = {s: self.world(self.P[f'upperarm_{s}'].head) for s, _ in SIDES}
        self.L_UA, self.L_FA = self.blen('upperarm_l'), self.blen('lowerarm_l')

    # ------------------------------------------------------------ legs: knees bent, feet flat
    def plant_feet(self, ankle_of, knee_hint_of, toe_out=8.0):
        """ankle_of(side, sign, hip) -> world ankle point; knee_hint_of(sign) -> the way the knee bends."""
        for s, sg in SIDES:
            hip = self.world(self.P[f'thigh_{s}'].head)
            L1, L2 = self.blen(f'thigh_{s}'), self.blen(f'calf_{s}')
            ankle = ankle_of(s, sg, hip)
            knee = two_bone(hip, ankle, L1, L2, knee_hint_of(sg))
            self.set_world_rot(f'thigh_{s}', swing_to(self.rest_world(f'thigh_{s}'), knee - hip))
            self.set_world_rot(f'calf_{s}', swing_to(self.rest_world(f'calf_{s}'), ankle - knee))
            # foot: exactly as when standing, sole on the floor, toes turned out a little
            turn = Matrix.Rotation(math.radians(-toe_out * sg), 3, 'Z')
            self.set_world_rot(f'foot_{s}', turn @ self.B[f'foot_{s}'].matrix_local.to_3x3())
            self.set_world_rot(f'ball_{s}', turn @ self.B[f'ball_{s}'].matrix_local.to_3x3())
            self.knee = getattr(self, 'knee', {})
            self.knee[s] = (hip, knee, ankle)

    # ------------------------------------------------------------ hands: closed, pronated grip
    def set_grip(self, wrist_ext=12.0, along=0.06, out=0.030, up=Vector((0, 0, 1)), toward_head=Vector((0, 1, 0))):
        """The wanted hand frame: fingers point `up`, tilted toward the head by wrist_ext (knuckles back),
        palm facing away from the head (pronated, toward the feet). `along`/`out`: where the handle sits
        relative to the wrist (along the hand, out of the palm). The handle runs along X."""
        self.WRIST_EXT = wrist_ext
        up, th = up.normalized(), toward_head.normalized()
        e = math.radians(wrist_ext)
        d_t = up * math.cos(e) + th * math.sin(e)
        for s, _ in SIDES:
            self.set_hand(s, d_t, -th, along, out)

    def set_hand(self, s, fingers, palm, along=0.06, out=0.030, axis=Vector((1, 0, 0))):
        """One hand: the fingers (wrist to knuckles) point along `fingers`, the palm faces `palm`, the handle
        (direction `axis`) sits `along` the hand and `out` of the palm from the wrist."""
        sg = dict(SIDES)[s]
        d_t = fingers.normalized()
        palm_t = (palm - d_t * palm.dot(d_t)).normalized()
        h = self.bhead(f'hand_{s}')
        d_r = (self.bhead(f'middle_01_{s}') - h).normalized()
        radial = (self.bhead(f'index_01_{s}') - self.bhead(f'pinky_01_{s}'))
        palm_r = d_r.cross(radial).normalized()
        if palm_r.x * sg > 0:   # the palm faces the body in the A pose
            palm_r = -palm_r
        F_r = self.O3 @ frame(d_r, palm_r)
        F_t = frame(d_t, palm_t)
        R = F_t @ F_r.transposed()
        self.grip_up, self.grip_fwd = d_t, palm_t
        self.HAND[s] = dict(R=R, off=d_t * along + palm_t * out, up=d_t, fwd=palm_t, axis=axis.normalized())

    # ------------------------------------------------------------ arms
    def elbow_on_circle(self, s, sg, S, W, abd_target, torso_down, w_abd=0.6):
        """All elbow positions that fit both bone lengths lie on a circle. Pick the one a coach would want:
        forearm as vertical as possible, upper arm about abd_target deg from the torso, no sudden jumps."""
        L_UA, L_FA = self.L_UA, self.L_FA
        d = W - S
        D = min(d.length, (L_UA + L_FA) * 0.9995)
        u = d.normalized()
        ca = (L_UA * L_UA + D * D - L_FA * L_FA) / (2 * L_UA * D)
        a = math.acos(max(-1, min(1, ca)))
        ref = Vector((0, 0, -1))
        v = (ref - u * ref.dot(u)).normalized()
        w = u.cross(v)
        prev = self.PHI.get(s)
        best = None
        for i in range(360):
            phi = math.radians(i)
            E = S + (u * math.cos(a) + (v * math.cos(phi) + w * math.sin(phi)) * math.sin(a)) * L_UA
            fa = W - E
            tilt = math.degrees(fa.angle(Vector((0, 0, 1))))
            abd = math.degrees((E - S).angle(torso_down))
            lateral = (E.x - S.x) * sg
            c = tilt ** 2 + w_abd * (abd - abd_target) ** 2 + (1e4 if lateral < -0.02 else 0)
            if prev is not None:
                dphi = math.degrees(math.atan2(math.sin(phi - prev), math.cos(phi - prev)))
                c += 0.8 * dphi ** 2
            if best is None or c < best[0]:
                best = (c, phi, E)
        self.PHI[s] = best[1]
        return best[2]

    def pose_arms(self, grips, abd_target, torso_down, elbow=None, ant_hint=None):
        """grips: {side: world point of the handle centre in that hand}. Returns S/E/W per side.
        elbow(s, sg, S, W) -> E replaces the coach's circle choice; ant_hint(sg): where the biceps faces when the
        arm is straight (default: toward the head of a lifter lying face up)."""
        out = {}
        for s, sg in SIDES:
            S = self.S[s]
            W = grips[s] - self.HAND[s]['off']
            E = elbow(s, sg, S, W) if elbow else self.elbow_on_circle(s, sg, S, W, abd_target, torso_down)
            # upper arm: the biceps side faces the way the forearm folds (toward the hand)
            fold = (W - E) - (E - S).normalized() * (W - E).dot((E - S).normalized())
            hint = ant_hint(sg) if ant_hint else Vector((-sg * 0.6, 0.8, 0.0))
            k = min(1.0, fold.length / 0.08)
            ant = (fold.normalized() * k + hint.normalized() * (1 - k)) if fold.length > 1e-6 else hint
            R_ua_rest = self.rest_world(f'upperarm_{s}')
            R_ua = frame(E - S, ant)
            # rest frame of the upper arm, re-expressed: its rest Z is the front (biceps) side
            F_rest = frame(R_ua_rest.col[1], R_ua_rest @ Vector((0, 0, 1)))
            self.set_world_rot(f'upperarm_{s}', R_ua @ F_rest.transposed() @ R_ua_rest)
            # forearm: twist taken from the hand (pronated), swung to point at the wrist
            R_h = self.HAND[s]['R'] @ self.rest_world(f'hand_{s}')
            R_fa_rest = self.rest_world(f'lowerarm_{s}')
            rel = self.rest_world(f'hand_{s}').transposed() @ R_fa_rest
            self.set_world_rot(f'lowerarm_{s}', swing_to(R_h @ rel, W - self.world(self.P[f'lowerarm_{s}'].head)))
            self.set_world_rot(f'hand_{s}', R_h)
            out[s] = dict(S=S, E=E, W=W, grip=grips[s])
        return out

    # ------------------------------------------------------------ fingers wrap the handle
    def curl_fingers(self, grips, radius=BAR_R):
        """Wrap each finger around its handle (axis from set_hand/set_grip): the joints aim at points on a ring
        around it, going over the top toward the palm side (the fingers), and under it from the other side
        (the thumb): a closed grip. The thumb closes next to the index finger."""
        R_RING = radius + 0.0095
        P, world = self.P, self.world
        for s, sg in SIDES:
            c = grips[s]
            H = self.HAND[s]
            up, fwd, A = H['up'], H['fwd'], H['axis']
            axis_a, axis_b = c - A, c + A
            radial = world(P[f'index_01_{s}'].head) - world(P[f'pinky_01_{s}'].head)
            thumb_dx = 0.03 if radial.dot(A) > 0 else -0.03

            def ring(deg, dx=0.0):
                t = math.radians(deg)
                return c + A * dx + (up * math.cos(t) + fwd * math.sin(t)) * R_RING
            chains = {
                'index': ((1, 15), (2, 95), (3, 150)), 'middle': ((1, 10), (2, 95), (3, 150)),
                'ring': ((1, 10), (2, 95), (3, 150)), 'pinky': ((1, 20), (2, 100), (3, 150)),
                'thumb': ((1, 245), (2, 205), (3, 165)),
            }
            for f, joints in chains.items():
                for j, deg in joints:
                    pbn = P[f'{f}_0{j}_{s}']
                    base = pbn.rotation_quaternion.copy()
                    best = None
                    for ax in ((1, 0, 0), (0, 0, 1)):
                        for dd in range(-30, 121, 3) if f != 'thumb' else range(-90, 91, 3):
                            pbn.rotation_quaternion = base @ Quaternion(ax, math.radians(dd))
                            self.upd()
                            tip = world(pbn.tail)
                            # fingers keep their own place along the handle; the thumb closes next to the index finger
                            tgt = ring(deg, (tip - c).dot(A) if f != 'thumb' else thumb_dx)
                            d_axis, _ = seg_dist(tip, axis_a, axis_b)
                            err = (tip - tgt).length + 4 * max(0, radius + 0.006 - d_axis) + (0.002 * abs(dd) if ax[2] else 0)
                            if best is None or err < best[0]:
                                best = (err, ax, dd)
                        if f != 'thumb':
                            break   # fingers bend about one axis only
                    pbn.rotation_quaternion = base @ Quaternion(best[1], math.radians(best[2]))
                    self.upd()

    # ------------------------------------------------------------ landmarks on the posed body
    def posed_points(self):
        self.upd()
        dg = bpy.context.evaluated_depsgraph_get()
        ev = self.body.evaluated_get(dg)
        mw = self.body.matrix_world
        return [mw @ v.co for v in ev.data.vertices]

    def follow(self, bone, rest_pt):
        """Where a point of the rest mesh is now, carried by one bone."""
        pb = self.P[bone]
        return self.OW @ (pb.matrix @ self.B[bone].matrix_local.inverted() @ rest_pt)

    def nipple(self):
        # the rest nipple (x 0.068, y -0.146, z 1.298) follows spine_03
        return self.follow('spine_03', Vector((0.068, -0.146, 1.298)))

    # ------------------------------------------------------------ animation
    ARM_BONES = ('upperarm', 'lowerarm', 'hand_')
    def key_arms(self, f):
        """Keys the arms, plus any bone that moves during the rep (shrug(), bend_spine())."""
        for s, _ in SIDES:
            for n in ('upperarm_', 'lowerarm_', 'hand_'):
                self.P[n + s].keyframe_insert('rotation_quaternion', frame=f)
        for n in self.__dict__.get('KEYED', ()):
            self.P[n].keyframe_insert('rotation_quaternion', frame=f)

    def _moving(self, *names):
        k = self.__dict__.setdefault('KEYED', [])
        for n in names:
            if n not in k:
                k.append(n)

    def bend_spine(self, deg, bones=('spine_02', 'spine_03'), keep_gaze=True):
        """Upper back extension for this frame ("chest up"), split over `bones`; deg > 0 arches back.
        keep_gaze: the neck turns the other way by the same amount, so the head keeps its angle.
        Call before shrug(), which re-reads the shoulder joints."""
        neck = ('neck_01',) if keep_gaze else ()
        self._moving(*bones, *neck)
        if not hasattr(self, 'SPINE0'):
            self.SPINE0 = {b: self.P[b].rotation_quaternion.copy() for b in bones + ('neck_01',)}
        for b in bones:
            self.P[b].rotation_quaternion = self.SPINE0[b] @ Quaternion((1, 0, 0), math.radians(self.SPINE_SIGN * deg / len(bones)))
        if keep_gaze:
            self.P['neck_01'].rotation_quaternion = self.SPINE0['neck_01'] @ Quaternion((1, 0, 0), math.radians(-self.NECK_SIGN * deg))
        self.upd()

    def calibrate_spine(self):
        """Which way a local X turn of spine_03 moves the neck back (+Y = behind the lifter), as a sign."""
        pb = self.P['spine_03']
        q0 = pb.rotation_quaternion.copy()
        y0 = self.world(self.P['neck_01'].head).y
        pb.rotation_quaternion = q0 @ Quaternion((1, 0, 0), math.radians(5))
        self.upd()
        y1 = self.world(self.P['neck_01'].head).y
        pb.rotation_quaternion = q0
        self.upd()
        self.SPINE_SIGN = 1 if y1 > y0 else -1
        pb = self.P['neck_01']
        q0 = pb.rotation_quaternion.copy()
        y0 = self.world(self.P['head'].tail).y
        pb.rotation_quaternion = q0 @ Quaternion((1, 0, 0), math.radians(5))
        self.upd()
        y1 = self.world(self.P['head'].tail).y
        pb.rotation_quaternion = q0
        self.upd()
        self.NECK_SIGN = 1 if y1 > y0 else -1

    def shrug(self, elevate=0.0, retract=0.0):
        """Shoulder girdle for this frame, on top of the settled pose: elevate > 0 lifts the shoulders (arms
        overhead), < 0 pulls them down; retract > 0 pulls them back. Updates self.S (the shoulder joints)."""
        self._moving('clavicle_l', 'clavicle_r')
        if not hasattr(self, 'CLAV0'):
            self.CLAV0 = {s: self.P[f'clavicle_{s}'].rotation_quaternion.copy() for s, _ in SIDES}
        for s, sg in SIDES:
            pb = self.P[f'clavicle_{s}']
            pb.rotation_quaternion = self.CLAV0[s] @ Quaternion((1, 0, 0), math.radians(-retract)) \
                @ Quaternion((0, 0, 1), math.radians(self.CLAV_UP_SIGN[s] * elevate))
        self.upd()
        self.S = {s: self.world(self.P[f'upperarm_{s}'].head) for s, _ in SIDES}

    def calibrate_shrug(self):
        """Find which way the clavicle's local Z turns lifts the shoulder, per side (bone axes are mirrored)."""
        self.CLAV_UP_SIGN = {}
        for s, _ in SIDES:
            pb = self.P[f'clavicle_{s}']
            q0 = pb.rotation_quaternion.copy()
            z0 = self.world(self.P[f'upperarm_{s}'].head).z
            pb.rotation_quaternion = q0 @ Quaternion((0, 0, 1), math.radians(5))
            self.upd()
            z1 = self.world(self.P[f'upperarm_{s}'].head).z
            pb.rotation_quaternion = q0
            self.upd()
            self.CLAV_UP_SIGN[s] = 1 if z1 > z0 else -1

    def finish(self, nframes):
        moving = ('upperarm', 'lowerarm', 'hand_')
        for pb in self.P:
            if not any(k in pb.name for k in moving) and pb.name not in self.__dict__.get('KEYED', ()):
                pb.keyframe_insert('rotation_quaternion', frame=0)
                pb.keyframe_insert('rotation_quaternion', frame=nframes)
        act = self.arm.animation_data.action
        for fc in (act.fcurves if hasattr(act, 'fcurves') else []):
            for kp in fc.keyframe_points:
                kp.interpolation = 'LINEAR'
        bpy.ops.object.mode_set(mode='OBJECT')
        bpy.context.scene.frame_set(0)

    def arm_metrics(self, o, torso_down):
        ua = o['E'] - o['S']
        fa = o['W'] - o['E']
        return {
            'upper_arm_to_torso_deg': round(math.degrees(ua.angle(torso_down)), 1),
            'forearm_from_vertical_front_deg': round(math.degrees(math.atan2(abs(fa.x), fa.z)), 1),
            'forearm_from_vertical_side_deg': round(math.degrees(math.atan2(abs(fa.y), fa.z)), 1),
            'elbow_extension_deg': round(180 - math.degrees(ua.angle(fa)), 1),
        }
