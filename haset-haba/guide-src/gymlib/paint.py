"""Vertex colours on the body, read by the app's viewer:
R = working muscle (1 main, 0.55 helping), G = clothing (1) or skin (0), B = which cloth (0 shirt, .5 shorts, 1 shoes).
Regions are found on the rest (standing A-pose) mesh, so this runs before any posing."""
from mathutils import Vector
from .scene import material, srgb, smooth, seg_dist

NIP_Z = 1.298          # nipple height on the rest mesh
UPPER_PEC_Z = 1.37     # roughly the line between the clavicular and the sternal head of the pectoralis major

MAIN, HELP = 1.0, 0.55


def paint_body(arm, body, muscles):
    """muscles: {'pec': w, 'pec_upper': w, 'delt': w, 'tri': w, 'lat': w, 'mid_back': w, 'rear_delt': w,
    'bi': w}; w is MAIN, HELP or 0. 'pec' is the whole chest; 'pec_upper' (if given) overrides it on the
    clavicular (upper) part. 'lat' = latissimus dorsi with teres major; 'mid_back' = rhomboids and the middle/lower
    trapezius between the shoulder blades; 'bi' = biceps and brachialis (front of the upper arm)."""
    m_body = material('Body', srgb('#8f8a80'), 0, 0.62)
    m_eye = material('Eye', srgb('#1a1918'), 0, 0.3)
    body.data.materials.append(m_body)
    body.data.materials.append(m_eye)
    eye = body.data.attributes['is_eye'].data
    for poly in body.data.polygons:
        if all(eye[v].value > 0.5 for v in poly.vertices):
            poly.material_index = 1

    B = arm.data.bones
    w_pec = muscles.get('pec', 0.0)
    w_up = muscles.get('pec_upper', w_pec)
    w_delt, w_tri = muscles.get('delt', 0.0), muscles.get('tri', 0.0)
    w_lat, w_mid, w_rd, w_bi = (muscles.get(k, 0.0) for k in ('lat', 'mid_back', 'rear_delt', 'bi'))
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
            low = NIP_Z - 0.075 + 0.07 * smooth(0.06, 0.19, ax)
            pec = smooth(low - 0.02, low + 0.015, p.z) * (1 - smooth(1.43, 1.465, p.z)) * (1 - smooth(0.165, 0.2, ax)) * smooth(0.0, 0.012, ax)
            pec *= smooth(0.0, 0.05, -p.y - 0.02)
        up = smooth(UPPER_PEC_Z - 0.015, UPPER_PEC_Z + 0.015, p.z + 0.03 * smooth(0.08, 0.17, ax))
        pec_r = pec * (w_up * up + w_pec * (1 - up))
        # front deltoid: front of the shoulder cap
        sh = B[f'upperarm_{side}'].head_local
        d_front = (p - (sh + Vector((0.02 if side == 'l' else -0.02, -0.055, -0.03)))).length
        delt = (1 - smooth(0.045, 0.085, d_front)) * smooth(-0.01, 0.02, sh.y - p.y)
        # triceps: back of the upper arm
        ua0, ua1 = B[f'upperarm_{side}'].head_local, B[f'upperarm_{side}'].tail_local
        dist, t = seg_dist(p, ua0, ua1)
        tri = 0.0
        if 0.15 < t < 0.92 and vw.get(f'upperarm_{side}', 0) > 0.3:
            # the arm hangs in an A pose, its back faces +Y
            tri = smooth(0.0, 0.02, p.y - (ua0.y + (ua1.y - ua0.y) * t) - 0.005)
        # biceps: front of the upper arm (the mirror of the triceps)
        bi = 0.0
        if w_bi and 0.12 < t < 0.9 and vw.get(f'upperarm_{side}', 0) > 0.3:
            bi = smooth(0.0, 0.02, (ua0.y + (ua1.y - ua0.y) * t) - p.y - 0.005)
        # back of the torso (rest mesh: +Y is the back)
        lat = mid = rd = 0.0
        if (w_lat or w_mid) and arm_w < 0.35:
            back = smooth(-0.045, 0.0, p.y) if ax > 0.12 else smooth(0.0, 0.03, p.y)
            # latissimus: from the low back (beside the spine) up and out to the armpit
            z_hi = 1.26 + 0.11 * smooth(0.06, 0.15, ax)
            x_min = 0.02 + 0.07 * smooth(1.12, 1.27, p.z)
            lat = back * smooth(1.02, 1.06, p.z) * (1 - smooth(z_hi - 0.03, z_hi, p.z)) * smooth(x_min, x_min + 0.025, ax)
            # rhomboids + middle/lower trapezius: between the shoulder blades
            mid = smooth(0.02, 0.045, p.y) * smooth(1.19, 1.24, p.z) * (1 - smooth(1.43, 1.47, p.z)) * (1 - smooth(0.09, 0.12, ax))
            mid *= 1 - lat
        if w_rd:
            d_back = (p - (sh + Vector((0.02 if side == 'l' else -0.02, 0.05, -0.03)))).length
            rd = (1 - smooth(0.04, 0.075, d_back)) * smooth(-0.01, 0.02, p.y - sh.y)
        r = max(pec_r, w_delt * delt, w_tri * tri, w_bi * bi, w_lat * lat, w_mid * mid, w_rd * rd)
        # clothes
        g = b = 0.0
        fore_w = arm_w - vw.get(f'upperarm_{side}', 0)
        # sleeve edge: a plane across the upper arm, a third of the way to the elbow
        in_sleeve = (t < 0.34 and fore_w < 0.2) if vw.get(f'upperarm_{side}', 0) > 0.05 else arm_w < 0.35
        if 0.97 < p.z < 1.53 and in_sleeve and not (p.z > 1.46 and ax < 0.075 and p.y < 0.0) and vw.get('neck_01', 0) < 0.65 and vw.get('head', 0) < 0.1:
            g, b = 1.0, 0.0  # T-shirt with short sleeves
        if 0.6 < p.z <= 0.99 and arm_w < 0.35:
            g, b = 1.0, 0.5  # shorts
        if p.z < 0.115 and arm_w < 0.1:
            g, b = 1.0, 1.0   # shoes
        col.data[v.index].color = (r, g, b, 1.0)
