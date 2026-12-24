import json, math, random, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import uniform_filter1d

exec(open('/tmp/claude-0/s/856267717095/scratchpad/styles.py').read().split('out=[]')[0])  # fancy, sticker, font, grad

FPS = 30
T = '/home/user/aquafun/tmp'
cfg = json.load(open('/tmp/claude-0/s/856267717095/scratchpad/timeline.json'))
BEAT = cfg['beat']; T0 = cfg['t0']
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/user/aquafun/aquafun_pro.mp4'
PREVIEW = len(sys.argv) > 2

def load(i):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f'{T}/clean{i}.mp4', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3)
clips = {i: load(i) for i in range(1, 6)}

def ease_out_back(t, s=1.9):
    t = min(max(t, 0), 1) - 1
    return 1 + (s + 1) * t ** 3 + s * t ** 2
def ease_out(t): t = min(max(t, 0), 1); return 1 - (1 - t) ** 3
def ease_io(t): t = min(max(t, 0), 1); return t * t * (3 - 2 * t)

def transform(img, zoom, cx=0.5, cy=0.5, dx=0, rot=0):
    """zoom>=1 crop around (cx,cy) fraction; dx pixel shift; returns WxH image"""
    h, w = img.shape[:2]
    cw, ch = w / zoom, h / zoom
    x0 = min(max(cx * w - cw / 2, 0), w - cw); y0 = min(max(cy * h - ch / 2, 0), h - ch)
    im = Image.fromarray(img).transform((W, H), Image.AFFINE,
                                        (cw / W, 0, x0 - dx * cw / W, 0, ch / H, y0), resample=Image.BILINEAR)
    if rot: im = im.rotate(rot, resample=Image.BILINEAR, expand=False)
    return im

# ---------- text layers ----------
P, B = 'Pacifico.ttf', 'Baloo_2_wght_800.ttf'
BLUE = grad(10, 10, [(0, (140, 240, 255)), (1, (20, 140, 230))]); PINK = (236, 30, 110)
def layer(fn):
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); fn(im); bb = im.getbbox()
    return im.crop(bb), bb
def script_txt(t, y, size=105, rot=5):
    return layer(lambda im: fancy(im, t, font(P, size), W / 2, y, (255, 255, 255), stroke=8, sc=PINK, shadow=(0, 10, 0, 120), rot=rot))
def big_txt(t, y, size=180):
    return layer(lambda im: fancy(im, t, font(B, size), W / 2, y, BLUE, stroke=10, sc=(255, 255, 255), shadow=(0, 16, 0, 130)))
def plain(t, y, size, fill, **k):
    return layer(lambda im: fancy(im, t, font(B, size), W / 2, y, fill, shadow=(0, 6, 0, 90), **k))
def stick(t, y, size, bg, fg, rot=0):
    return layer(lambda im: sticker(im, t, font(B, size), W / 2, y, bg, fg, rot=rot))

def pop(canvas, lay, t, kind='pop', wob=True):
    """t = seconds since element start"""
    if t < 0: return
    img, bb = lay
    cx, cy = (bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2
    a = 1.0; s = 1.0; dx = 0; dy = 0; r = 0
    if kind == 'pop':
        s = max(ease_out_back(t / 0.35), 0.01); a = min(t / 0.12, 1)
    elif kind == 'slide':
        k = ease_out(t / 0.3); dx = (1 - k) * -W * 0.8; a = min(t / 0.15, 1); r = (1 - k) * -12
    elif kind == 'drop':
        k = ease_out_back(t / 0.4, 1.4); dy = (1 - k) * -260; a = min(t / 0.12, 1)
    if wob and t > 0.35:
        r += 2.0 * math.sin((t - 0.35) * 2 * math.pi / (BEAT * 2))
        s *= 1 + 0.025 * max(0, math.cos((t - 0.35) * 2 * math.pi / BEAT)) ** 8
    w2, h2 = max(1, int(img.width * s)), max(1, int(img.height * s))
    im = img.resize((w2, h2), Image.BILINEAR)
    if r: im = im.rotate(r, resample=Image.BILINEAR, expand=True)
    if a < 1:
        al = im.getchannel('A').point(lambda v: int(v * a)); im.putalpha(al)
    canvas.alpha_composite(im, (int(cx + dx - im.width / 2), int(cy + dy - im.height / 2)))

# ---------- particles ----------
rng = random.Random(3)
bubbles = [dict(x=rng.uniform(0, W), y=rng.uniform(0, H), r=rng.uniform(8, 26), v=rng.uniform(120, 260), ph=rng.uniform(0, 6)) for _ in range(26)]
def draw_bubbles(canvas, t, alpha=1.0):
    d = ImageDraw.Draw(canvas)
    for b in bubbles:
        y = (b['y'] - b['v'] * t) % (H + 80) - 40
        x = b['x'] + 18 * math.sin(t * 2 + b['ph'])
        r = b['r']; a = int(110 * alpha)
        d.ellipse([x - r, y - r, x + r, y + r], outline=(255, 255, 255, a), width=3)
        d.ellipse([x - r * 0.45, y - r * 0.55, x - r * 0.05, y - r * 0.15], fill=(255, 255, 255, int(150 * alpha)))
CONF = [(255, 214, 10), (236, 30, 110), (40, 200, 255), (120, 230, 120), (255, 140, 30), (180, 120, 255)]
confetti = [dict(x=rng.uniform(-100, W + 100), y=rng.uniform(-1400, -40), vy=rng.uniform(380, 700), vx=rng.uniform(-80, 80),
                 w=rng.uniform(14, 26), h=rng.uniform(8, 14), rot=rng.uniform(0, 360), vr=rng.uniform(-400, 400), c=rng.choice(CONF)) for _ in range(140)]
def draw_confetti(canvas, t):
    for c in confetti:
        y = c['y'] + c['vy'] * t; x = c['x'] + c['vx'] * t + 30 * math.sin(t * 3 + c['rot'])
        if y < -40 or y > H + 40: continue
        sq = abs(math.cos(math.radians(c['rot'] + c['vr'] * t)))
        pts = Image.new('RGBA', (int(c['w']) + 4, int(c['h'] * sq) + 4), c['c'] + (255,))
        pts = pts.rotate(c['rot'] + c['vr'] * t * 0.5, expand=True)
        canvas.alpha_composite(pts, (int(x), int(y)))
sparks = [dict(x=rng.uniform(80, W - 80), y=rng.uniform(150, H * 0.55), ph=rng.uniform(0, 1), s=rng.uniform(16, 34)) for _ in range(14)]
def draw_sparkles(canvas, t):
    d = ImageDraw.Draw(canvas)
    for s in sparks:
        k = (t / 0.9 + s['ph']) % 1; a = math.sin(k * math.pi)
        if a <= 0.05: continue
        r = s['s'] * a; x, y = s['x'], s['y']; col = (255, 255, 230, int(230 * a))
        d.polygon([(x, y - r), (x + r * 0.22, y - r * 0.22), (x + r, y), (x + r * 0.22, y + r * 0.22), (x, y + r), (x - r * 0.22, y + r * 0.22), (x - r, y), (x - r * 0.22, y - r * 0.22)], fill=col)

# ---------- transitions ----------
def motion_blur(arr, k):
    if k < 3: return arr
    return uniform_filter1d(arr, size=int(k), axis=1, mode='nearest')

# ---------- build segments ----------
segs = cfg['segs']
for s in segs:
    for c in s.get('captions', []):
        f = {'script': script_txt, 'big': big_txt}[c['type']]
        c['lay'] = f(c['text'], c['y'], c.get('size', 180 if c['type'] == 'big' else 105))

# info card layers
card_bg = Image.open('/home/user/aquafun/s5.png').convert('RGB').resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(20))
card_bg = np.asarray(Image.blend(card_bg, Image.new('RGB', (W, H), (6, 50, 120)), 0.5))
card_items = [
    (script_txt('¡Un día inolvidable!', 70, 92), 'drop'),
    (big_txt('AQUAFUN', 215, 190), 'pop'),
    (plain('Parque Acuático Tigre', 465, 66, (255, 255, 255)), 'slide'),
    (stick('Jueves 24 de diciembre', 575, 72, PINK + (255,), (255, 255, 255), rot=-2), 'pop'),
    (plain('Salida 8:15 · Regreso 15:00', 745, 60, (255, 255, 255)), 'slide'),
    (plain('Juegos acuáticos de 9:00 a 14:00', 825, 48, (255, 230, 120)), 'slide'),
    (plain('Entrada', 905, 70, (255, 255, 255)), 'pop'),
    (plain('$65.000', 990, 170, (255, 214, 10), stroke=10, sc=(10, 40, 110)), 'pop'),
    (stick('Solo para mujeres · Con recato', 1205, 52, (255, 255, 255, 240), (10, 60, 150)), 'pop'),
    (plain('Desde 16 años (menores, con una adulta responsable)', 1325, 34, (255, 255, 255)), 'slide'),
    (plain('Cupos limitados · Inscripción previa', 1380, 42, (255, 255, 255)), 'slide'),
    (plain('11 6675 9209', 1432, 62, (255, 255, 255)), 'pop'),
    (stick('WhatsApp Valeria', 1535, 54, (37, 211, 102, 255), (255, 255, 255)), 'pop'),
    (plain('11 3563 8662', 1655, 135, (255, 255, 255), stroke=10, sc=(18, 140, 70)), 'pop'),
    (plain('El maser será para la organización Or Meir', 1850, 34, (255, 255, 255)), 'slide'),
]
bsd = layer(lambda im: ImageDraw.Draw(im).text((W - 60, 40), 'B"SD', font=font(B, 44), fill=(255, 255, 255), anchor='ra'))
final_lay = [script_txt('¡Las', 150, 150, 6), big_txt('ESPERAMOS!', 355, 150)]
final_wa = [stick('WhatsApp Valeria', 1395, 64, (37, 211, 102, 255), (255, 255, 255), rot=-2),
            plain('11 3563 8662', 1545, 150, (255, 255, 255), stroke=12, sc=(18, 140, 70))]

total = cfg['total']; N = int(round(total * FPS))
enc = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                        '-c:v', 'libx264', '-preset', 'veryfast' if PREVIEW else 'slow', '-crf', '24' if PREVIEW else '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', OUT],
                       stdin=subprocess.PIPE)
def beat_pulse(t):
    ph = ((t - T0) / BEAT) % 1
    return 1 + 0.018 * math.exp(-ph * 9)

for n in range(N):
    t = n / FPS
    seg = next((s for s in segs if s['start'] <= t < s['end']), segs[-1])
    lt = t - seg['start']; dur = seg['end'] - seg['start']; k = lt / dur
    kind = seg['kind']
    if kind == 'clip':
        fr = clips[seg['clip']]
        idx = min(int((seg['from'] + lt * seg.get('speed', 1)) * FPS), len(fr) - 1)
        z = seg['z0'] + (seg['z1'] - seg['z0']) * ease_io(k)
        z *= beat_pulse(t)
        cx = seg.get('cx0', .5) + (seg.get('cx1', seg.get('cx0', .5)) - seg.get('cx0', .5)) * ease_io(k)
        cy = seg.get('cy0', .5) + (seg.get('cy1', seg.get('cy0', .5)) - seg.get('cy0', .5)) * ease_io(k)
        tr = seg.get('enter', 'cut'); dx = 0; rot = 0; ft = 0.22
        if tr == 'zoom' and lt < ft: z *= 1 + 0.35 * (1 - ease_out(lt / ft))
        if tr == 'whip' and lt < ft: dx = (1 - ease_out(lt / ft)) * W * 0.9 * seg.get('dir', 1)
        if tr == 'spin' and lt < ft: rot = (1 - ease_out(lt / ft)) * 18; z *= 1 + 0.3 * (1 - ease_out(lt / ft))
        im = transform(fr[idx], max(z, 1.0), cx, cy, dx, rot)
        if tr == 'whip' and lt < ft:
            arr = motion_blur(np.asarray(im), 80 * (1 - lt / ft)); im = Image.fromarray(arr)
        canvas = im.convert('RGBA')
    elif kind == 'card':
        z = 1.06 - 0.06 * ease_io(k)
        canvas = transform(card_bg, z * beat_pulse(t)).convert('RGBA')
    else:  # finale
        fr = clips[5]; idx = min(int((seg['from'] + lt * 0.6) * FPS), len(fr) - 1)
        canvas = transform(fr[idx], (1.0 + 0.12 * ease_io(k)) * beat_pulse(t), 0.5, 0.72).convert('RGBA')
        veil = Image.new('RGBA', (W, H), (0, 0, 0, 0)); dv = ImageDraw.Draw(veil)
        for yy in range(0, 900, 6): dv.rectangle([0, yy, W, yy + 6], fill=(6, 40, 110, int(150 * (1 - yy / 900))))
        for yy in range(1250, H, 6): dv.rectangle([0, yy, W, yy + 6], fill=(6, 40, 110, int(170 * min(1, (yy - 1250) / 250))))
        canvas.alpha_composite(veil)
    ov = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    if seg.get('bubbles'): draw_bubbles(ov, t, 0.8)
    if seg.get('sparkles'): draw_sparkles(ov, t)
    canvas.alpha_composite(ov)
    if kind == 'clip':
        for c in seg.get('captions', []): pop(canvas, c['lay'], lt - c['at'], c.get('anim', 'pop'))
    elif kind == 'card':
        pop(canvas, bsd, lt, 'pop', wob=False)
        for j, (lay, an) in enumerate(card_items): pop(canvas, lay, lt - 0.05 - j * BEAT / 2.4, an, wob=(j in (1, 7, 13)))
    else:
        pop(canvas, final_lay[0], lt - cfg['final_say'] + 0.05, 'drop')
        pop(canvas, final_lay[1], lt - cfg['final_say'] - 0.12, 'pop')
        pop(canvas, final_wa[0], lt - cfg['final_say'] - 0.45, 'pop', wob=False)
        pop(canvas, final_wa[1], lt - cfg['final_say'] - 0.6, 'pop')
        if lt > cfg['final_say'] - 0.2:
            cf = Image.new('RGBA', (W, H), (0, 0, 0, 0)); draw_confetti(cf, lt - cfg['final_say'] + 0.2); canvas.alpha_composite(cf)
    # flash on entering segments
    fl = seg.get('flash', 0)
    if fl and lt < 0.16:
        a = int(255 * fl * (1 - lt / 0.16)); canvas.alpha_composite(Image.new('RGBA', (W, H), (255, 255, 255, a)))
    # fade in / out
    if t < 0.25: canvas = Image.blend(Image.new('RGBA', (W, H), (255, 255, 255, 255)), canvas, t / 0.25)
    if t > total - 0.5: canvas = Image.blend(canvas, Image.new('RGBA', (W, H), (0, 0, 0, 255)), (t - (total - 0.5)) / 0.5)
    enc.stdin.write(canvas.convert('RGB').tobytes())
    if n % 60 == 0: print('frame', n, '/', N, flush=True)
enc.stdin.close(); enc.wait(); print('done', OUT)
