"""Cable and lever machines, all modelled here (our own work). Blender units: metres, Z up.
The athlete sits facing -Y; X is left/right. Moving parts are separate objects so they can be keyed:
  lat pulldown: the bar, the cable from the bar to the top pulley (scaled), the weight stack (moved);
  pec deck: the two levers (turned about their vertical axes), the weight stack."""
import math
import bmesh
from mathutils import Vector
from .scene import add_obj, mat
from .equipment import _box, _mesh

CABLE_R = 0.0025
LAT_BAR_R = 0.0145       # 29 mm, rubber grips a little thicker
FLY_HANDLE_R = 0.016


def tube(bm, a, b, r, seg=16):
    """A closed cylinder from point a to point b."""
    a, b = Vector(a), Vector(b)
    d = b - a
    L = d.length
    before = set(bm.verts)
    res = bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=L)
    new = [v for v in bm.verts if v not in before]
    q = Vector((0, 0, 1)).rotation_difference(d.normalized())
    bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=q.to_matrix(), verts=new)
    bmesh.ops.translate(bm, vec=(a + b) / 2, verts=new)
    return res


def pulley(bm, c, r=0.045, w=0.03, axis='X'):
    """A pulley wheel: a short wide cylinder centred on c, axle along X or Y."""
    d = Vector((w / 2, 0, 0)) if axis == 'X' else Vector((0, w / 2, 0))
    tube(bm, Vector(c) - d, Vector(c) + d, r, 24)


def weight_stack(bm, base, n=14, w=0.24, d=0.11, th=0.026):
    """Plates stacked on `base` (bottom centre). Returns the height of the stack."""
    z = base[2]
    for i in range(n):
        _box(bm, (base[0], base[1], z + th / 2), (w, d, th - 0.002), 0.003)
        z += th
    return z - base[2]


def cable_obj(name, top):
    """A cable hanging from `top` straight down, 1 m long; scale Z to set its length."""
    bm = bmesh.new()
    tube(bm, (0, 0, 0), (0, 0, -1), CABLE_R, 8)
    return add_obj(name, _mesh(name, bm), mat('steel'), loc=top)


# ------------------------------------------------------------------ lat pulldown
def lat_bar(half_straight=0.40, half_total=0.60, drop=0.07):
    """Lat bar: straight middle (where the hands go), ends bent down, rubber grips, a hook in the middle.
    Origin = bar centre. Returns the object (grips and hook parented)."""
    bm = bmesh.new()
    tube(bm, (-half_straight, 0, 0), (half_straight, 0, 0), LAT_BAR_R, 20)
    for s in (1, -1):
        tube(bm, (s * half_straight, 0, 0), (s * half_total, 0, -drop), LAT_BAR_R, 20)
    bar = add_obj('LatBar', _mesh('LatBar', bm), mat('steel'), smooth=True)
    bm = bmesh.new()
    for s in (1, -1):    # rubber on the bent ends
        a = Vector((s * half_straight, 0, 0))
        b = Vector((s * half_total, 0, -drop))
        tube(bm, a + (b - a) * 0.12, a + (b - a) * 0.97, LAT_BAR_R + 0.004, 20)
    _box(bm, (0, 0, 0.03), (0.03, 0.012, 0.05), 0.004)     # hook plate for the cable
    add_obj('LatBarGrips', _mesh('LatBarGrips', bm), mat('pad'), smooth=True).parent = bar
    return bar


def lat_pulldown_machine(seat_top, seat_y, seat_len, pad_z, pad_y, pulley_top, stack_y=0.75):
    """Seat (top at seat_top, from seat_y forward by seat_len), thigh pads (lower edge at pad_z, centred at pad_y),
    a tower behind the athlete with the weight stack (as on many selectorized machines; keeps the front view clear), a beam back over the athlete to the top pulley
    (its bottom at `pulley_top`, the cable leaves it straight down).
    Returns dict(stack=<object to move up>, stack_cable=<cable from the front pulley down to the stack>, ...)."""
    P = Vector(pulley_top)
    beam_z = P.z + 0.085
    # pads
    bm = bmesh.new()
    _box(bm, (0, seat_y - seat_len / 2, seat_top - 0.04), (0.36, seat_len, 0.08), 0.02)
    for s in (1, -1):     # two round thigh rollers
        r = 0.055
        tube(bm, (s * 0.03, pad_y, pad_z + r), (s * 0.20, pad_y, pad_z + r), r, 24)
    add_obj('Pads', _mesh('Pads', bm), mat('pad'), smooth=True)
    # frame
    bm = bmesh.new()
    fy = stack_y                       # tower
    for x in (-0.20, 0.20):
        _box(bm, (x, fy, beam_z / 2), (0.07, 0.07, beam_z), 0.004)
    _box(bm, (0, fy, beam_z), (0.47, 0.09, 0.07), 0.004)
    _box(bm, (0, fy, 0.03), (0.6, 0.5, 0.06), 0.006)                  # floor plate
    _box(bm, (0, (fy + P.y) / 2, beam_z + 0.01), (0.08, abs(P.y - fy) + 0.14, 0.08), 0.004)   # top beam
    # seat post and the floor rail from the tower
    _box(bm, (0, (fy + seat_y - seat_len / 2) / 2, 0.035), (0.08, abs(seat_y - seat_len / 2 - fy), 0.06), 0.004)
    _box(bm, (0, seat_y - seat_len / 2, (seat_top - 0.08) / 2 + 0.03), (0.07, 0.07, seat_top - 0.1), 0.004)
    _box(bm, (0, seat_y - seat_len / 2, 0.03), (0.5, 0.08, 0.06), 0.006)
    # thigh pad post from the seat post
    py = pad_y
    _box(bm, (0, py, (pad_z + 0.055 + seat_top - 0.1) / 2), (0.05, 0.05, pad_z + 0.055 - seat_top + 0.1), 0.004)
    _box(bm, (0, py, pad_z + 0.055), (0.07, 0.06, 0.04), 0.004)
    # stack guide rods
    for x in (-0.07, 0.07):
        tube(bm, (x, fy, 0.06), (x, fy, beam_z - 0.04), 0.009, 12)
    add_obj('Frame', _mesh('Frame', bm), mat('frame'))
    # pulleys and the fixed cable along the beam
    bm = bmesh.new()
    pulley(bm, P + Vector((0, 0, 0.045)), axis='X')
    pulley(bm, Vector((0, fy + 0.0, beam_z - 0.05)), axis='X')
    add_obj('Pulleys', _mesh('Pulleys', bm), mat('steel'), smooth=True)
    bm = bmesh.new()
    tube(bm, P + Vector((0, 0, 0.09)), Vector((0, fy, beam_z - 0.005)), CABLE_R, 8)
    add_obj('CableTop', _mesh('CableTop', bm), mat('steel'))
    # the weight stack: resting plates + the top plates that lift (a selected weight)
    bm = bmesh.new()
    h0 = weight_stack(bm, (0, fy, 0.06), n=9)
    add_obj('StackRest', _mesh('StackRest', bm), mat('iron'))
    bm = bmesh.new()
    h1 = weight_stack(bm, (0, 0, 0), n=6)
    tube(bm, (0, 0, h1), (0, 0, h1 + 0.04), 0.012, 12)              # selector rod top
    stack = add_obj('StackLift', _mesh('StackLift', bm), mat('plate'), loc=(0, fy, 0.06 + h0))
    stack_cable = cable_obj('CableStack', (0, fy, beam_z - 0.095))
    return dict(stack=stack, stack_z=0.06 + h0, stack_top=0.06 + h0 + h1 + 0.04, stack_cable=stack_cable,
                pulley_low=P.z)


# ------------------------------------------------------------------ pec deck (fly machine with handles)
def pec_deck_machine(seat_top, seat_y, seat_len, back_y, back_deg, pivots, beam_z, handle_r, handle_z,
                     stack_y=0.55):
    """Seat, back pad (front face through back_y at seat level, leaning back_deg from vertical), a frame behind
    with the weight stack, an overhead beam with two vertical pivots at `pivots` (left, right). Each lever hangs
    from its pivot: an arm out to radius handle_r, then down to a vertical handle centred at handle_z.
    Levers rest pointing straight out to the side (+X for the left one); turn them about Z.
    Returns dict(levers={'l': obj, 'r': obj}, stack=obj, stack_z=float)."""
    a = math.radians(back_deg)
    bm = bmesh.new()
    _box(bm, (0, seat_y - seat_len / 2, seat_top - 0.04), (0.36, seat_len, 0.08), 0.02)
    back_h = 0.72
    up = Vector((0, math.sin(a), math.cos(a)))
    n = Vector((0, -math.cos(a), math.sin(a)))      # the pad's front normal
    c = Vector((0, back_y, seat_top + 0.06)) + up * (back_h / 2) - n * 0.04
    _box(bm, c, (0.30, 0.08, back_h), 0.02, -a)
    add_obj('Pads', _mesh('Pads', bm), mat('pad'), smooth=True)
    bm = bmesh.new()
    # seat post, back pad post, a rear tower holding the stack and the beam
    _box(bm, (0, seat_y - seat_len / 2, (seat_top - 0.08) / 2 + 0.03), (0.07, 0.07, seat_top - 0.1), 0.004)
    _box(bm, (0, seat_y - seat_len / 2, 0.03), (0.5, 0.08, 0.06), 0.006)
    _box(bm, (0, (seat_y - seat_len / 2 + stack_y) / 2, 0.035), (0.08, stack_y - seat_y + seat_len / 2, 0.06), 0.004)
    bp = c - n * 0.07
    _box(bm, (0, (bp.y + stack_y) / 2, bp.z), (0.06, stack_y - bp.y, 0.05), 0.004)
    for x in (-0.20, 0.20):
        _box(bm, (x, stack_y, (beam_z + 0.1) / 2), (0.07, 0.07, beam_z + 0.1), 0.004)
    _box(bm, (0, stack_y, 0.03), (0.6, 0.45, 0.06), 0.006)
    _box(bm, (0, stack_y, beam_z + 0.08), (0.47, 0.09, 0.07), 0.004)
    py = pivots['l'].y
    _box(bm, (0, (py + stack_y) / 2, beam_z + 0.08), (0.08, stack_y - py + 0.06, 0.07), 0.004)    # beam forward
    xs = abs(pivots['l'].x)
    _box(bm, (0, py, beam_z + 0.08), (2 * xs + 0.1, 0.08, 0.07), 0.004)                         # cross beam
    for x in (-0.07, 0.07):
        tube(bm, (x, stack_y, 0.06), (x, stack_y, beam_z), 0.009, 12)
    add_obj('Frame', _mesh('Frame', bm), mat('frame'))
    bm = bmesh.new()
    h0 = weight_stack(bm, (0, stack_y, 0.06), n=8)
    add_obj('StackRest', _mesh('StackRest', bm), mat('iron'))
    bm = bmesh.new()
    h1 = weight_stack(bm, (0, 0, 0), n=5)
    tube(bm, (0, 0, h1), (0, 0, h1 + 0.04), 0.012, 12)
    stack = add_obj('StackLift', _mesh('StackLift', bm), mat('plate'), loc=(0, stack_y, 0.06 + h0))
    cable = cable_obj('CableStack', (0, stack_y, beam_z + 0.04))
    levers = {}
    for s, sg in (('l', 1), ('r', -1)):
        p = pivots[s]
        bm = bmesh.new()
        hz = handle_z - p.z                     # handle centre relative to the pivot (negative: below)
        tube(bm, (0, 0, 0.04), (0, 0, -0.05), 0.03, 20)                      # pivot hub
        tube(bm, (0, 0, -0.03), (sg * handle_r, 0, -0.03), 0.02, 16)          # arm out
        tube(bm, (sg * handle_r, 0, -0.03), (sg * handle_r, 0, hz + 0.13), 0.02, 16)   # down to the handle
        fr = add_obj('Lever_' + s, _mesh('Lever_' + s, bm), mat('frame'), loc=p, smooth=True)
        bm = bmesh.new()
        tube(bm, (sg * handle_r, 0, hz - 0.11), (sg * handle_r, 0, hz + 0.12), FLY_HANDLE_R + 0.003, 20)
        add_obj('Handle_' + s, _mesh('Handle_' + s, bm), mat('pad'), smooth=True).parent = fr
        fr.rotation_mode = 'XYZ'
        levers[s] = fr
    return dict(levers=levers, stack=stack, stack_z=0.06 + h0, stack_top=0.06 + h0 + h1 + 0.04, stack_cable=cable,
                cable_top=beam_z + 0.04)
