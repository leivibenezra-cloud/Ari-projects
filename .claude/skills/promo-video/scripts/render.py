"""Renders the picture track (no audio) from WD/brief.json + WD/timeline.json + WD/tmp/clean{i}.mp4.
usage: python3 render.py WD [--preview] [--frames 1.0,5.2,19]   (--frames writes JPG stills to WD/tmp/check_*.jpg)"""
import json, math, os, random, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy.ndimage import uniform_filter1d

SK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WD = os.path.abspath(sys.argv[1])
PREVIEW = '--preview' in sys.argv
FRAMES = None
if '--frames' in sys.argv:
    FRAMES = [float(x) for x in sys.argv[sys.argv.index('--frames') + 1].split(',')]
b = json.load(open(f'{WD}/brief.json'))
cfg = json.load(open(f'{WD}/timeline.json'))
W, H = 1080, 1920
FPS = 30
BEAT = cfg['beat']; T0 = cfg['t0']
RTL = b.get('lang', 'es') in ('he', 'yi', 'ar')
DIR = 'rtl' if RTL else None

# ---------- look ----------
FONTS = {'latin': dict(script='Pacifico.ttf', big='Baloo_2_wght_800.ttf', body='Baloo_2_wght_800.ttf', price='Baloo_2_wght_800.ttf'),
         'hebrew': dict(script='SuezOne.ttf', big='Rubik_Black.ttf', body='SecularOne.ttf', price='Rubik_Black.ttf')}['hebrew' if RTL else 'latin']
FONTS.update(b.get('fonts', {}))
PALETTES = {
    'water': dict(accent=(236, 30, 110), big=[(140, 240, 255), (20, 140, 230)], tint=(6, 50, 120), price=(255, 214, 10), price_stroke=(10, 40, 110), veil=(6, 40, 110)),
    'warm':  dict(accent=(150, 40, 200), big=[(255, 236, 80), (255, 120, 30)], tint=(90, 20, 70), price=(255, 236, 80), price_stroke=(90, 20, 70), veil=(80, 15, 60)),
    'nature': dict(accent=(240, 90, 40), big=[(200, 255, 140), (40, 170, 80)], tint=(10, 70, 40), price=(255, 214, 10), price_stroke=(10, 60, 30), veil=(10, 60, 30)),
    'night': dict(accent=(255, 190, 40), big=[(255, 245, 200), (230, 180, 60)], tint=(15, 15, 50), price=(255, 214, 10), price_stroke=(30, 20, 70), veil=(10, 10, 40)),
}
PAL = dict(PALETTES[b.get('palette', 'water')])
PAL.update({k: tuple(v) if k != 'big' else [tuple(c) for c in v] for k, v in b.get('colors', {}).items()})
NAMED = dict(white=(255, 255, 255), cream=(255, 230, 120), yellow=(255, 214, 10), pink=(236, 30, 110), navy=(10, 60, 150),
             whatsapp=(37, 211, 102), blue=(20, 140, 230), black=(20, 20, 20), accent=PAL['accent'], orange=(255, 140, 30), purple=(150, 40, 200))
def col(c, default=(255, 255, 255)):
    if c is None: return default
    return NAMED[c] if isinstance(c, str) else tuple(c)


def font(n, s): return ImageFont.truetype(f'{SK}/assets/fonts/{n}', int(s))
def grad(stops):
    g = Image.new('RGBA', (1, 64))
    for y in range(64):
        t = y / 63; c = tuple(int(stops[0][j] + (stops[-1][j] - stops[0][j]) * t) for j in range(3)); g.putpixel((0, y), c + (255,))
    return g.resize((10, 10))
BIGFILL = grad(PAL['big'])


def fancy(base, txt, ft, cx, y, fill, stroke=0, sc=(0, 0, 0), shadow=(0, 10, 0, 120), rot=0):
    pad = 80; d0 = ImageDraw.Draw(base)
    bb = d0.textbbox((0, 0), txt, font=ft, stroke_width=stroke, direction=DIR); w, h = bb[2] - bb[0] + 2 * pad, bb[3] - bb[1] + 2 * pad
    L = Image.new('RGBA', (w, h), (0, 0, 0, 0)); org = (pad - bb[0], pad - bb[1])
    def mask(sw):
        m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).text(org, txt, font=ft, fill=255, stroke_width=sw, stroke_fill=255, direction=DIR); return m
    if shadow:
        m = mask(stroke).filter(ImageFilter.GaussianBlur(shadow[1] // 2 + 2))
        s = Image.new('RGBA', (w, h), (0, 0, 0, 0)); s.putalpha(m.point(lambda v: v * shadow[3] // 255)); L.alpha_composite(s, (0, shadow[1]))
    if stroke:
        o = Image.new('RGBA', (w, h), sc + (255,)); o.putalpha(mask(stroke)); L.alpha_composite(o)
    f = fill if isinstance(fill, Image.Image) else Image.new('RGBA', (w, h), fill + (255,))
    f = f.resize((w, h)); f.putalpha(mask(0)); L.alpha_composite(f)
    if rot: L = L.rotate(rot, resample=Image.BICUBIC, expand=True)
    base.alpha_composite(L, (int(cx - L.width / 2), int(y - pad)))


def sticker(base, txt, ft, cx, y, bg, fg, rot=0, padx=50, pady=26):
    d = ImageDraw.Draw(base); bb = d.textbbox((0, 0), txt, font=ft, direction=DIR); tw, th = bb[2] - bb[0], bb[3] - bb[1]
    w, h = tw + 2 * padx + 20, th + 2 * pady + 30; L = Image.new('RGBA', (w, h), (0, 0, 0, 0)); dl = ImageDraw.Draw(L)
    dl.rounded_rectangle([10, 14, w - 10, h - 6], radius=(h - 20) // 2, fill=(0, 0, 0, 70))
    L = L.filter(ImageFilter.GaussianBlur(5)); dl = ImageDraw.Draw(L)
    dl.rounded_rectangle([10, 6, w - 10, h - 14], radius=(h - 20) // 2, fill=bg)
    dl.text((10 + padx - bb[0], 6 + pady - bb[1]), txt, font=ft, fill=fg, direction=DIR)
    if rot: L = L.rotate(rot, resample=Image.BICUBIC, expand=True)
    base.alpha_composite(L, (int(cx - L.width / 2), int(y)))


def layer(draw, size, maxw=W - 60):
    """draw(im, size) at a given size; shrinks until it fits the width. returns (cropped image, bbox)"""
    while True:
        im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); draw(im, size); bb = im.getbbox()
        if bb is None or bb[2] - bb[0] <= maxw or size < 20: return (im.crop(bb), bb) if bb else (im, (0, 0, W, H))
        size *= 0.93


def script_txt(t, y, size=105, rot=5):
    return layer(lambda im, s: fancy(im, t, font(FONTS['script'], s), W / 2, y, (255, 255, 255), stroke=8, sc=PAL['accent'], shadow=(0, 10, 0, 120), rot=-rot if RTL else rot), size)
def big_txt(t, y, size=180):
    return layer(lambda im, s: fancy(im, t, font(FONTS['big'], s), W / 2, y, BIGFILL, stroke=10, sc=(255, 255, 255), shadow=(0, 16, 0, 130)), size)
def plain(t, y, size, fill, fnt='body', **k):
    return layer(lambda im, s: fancy(im, t, font(FONTS[fnt], s), W / 2, y, fill, shadow=(0, 6, 0, 90), **k), size)
def stick(t, y, size, bg, fg, rot=0):
    return layer(lambda im, s: sticker(im, t, font(FONTS['body'], s), W / 2, y, bg, fg, rot=rot), size, W - 40)


def ease_out_back(t, s=1.9):
    t = min(max(t, 0), 1) - 1
    return 1 + (s + 1) * t ** 3 + s * t ** 2
def ease_out(t): t = min(max(t, 0), 1); return 1 - (1 - t) ** 3
def ease_io(t): t = min(max(t, 0), 1); return t * t * (3 - 2 * t)


def pop(canvas, lay, t, kind='pop', wob=True):
    if t < 0: return
    img, bb = lay
    cx, cy = (bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2
    a = 1.0; s = 1.0; dx = 0; dy = 0; r = 0
    if kind == 'pop':
        s = max(ease_out_back(t / 0.35), 0.01); a = min(t / 0.12, 1)
    elif kind == 'slide':
        k = ease_out(t / 0.3); dx = (1 - k) * W * 0.8 * (1 if RTL else -1); a = min(t / 0.15, 1); r = (1 - k) * -12
    elif kind == 'drop':
        k = ease_out_back(t / 0.4, 1.4); dy = (1 - k) * -260; a = min(t / 0.12, 1)
    if wob and t > 0.35:
        r += 2.0 * math.sin((t - 0.35) * 2 * math.pi / (BEAT * 2))
        s *= 1 + 0.025 * max(0, math.cos((t - 0.35) * 2 * math.pi / BEAT)) ** 8
    w2, h2 = max(1, int(img.width * s)), max(1, int(img.height * s))
    im = img.resize((w2, h2), Image.BILINEAR)
    if r: im = im.rotate(r, resample=Image.BILINEAR, expand=True)
    if a < 1: im.putalpha(im.getchannel('A').point(lambda v: int(v * a)))
    canvas.alpha_composite(im, (int(cx + dx - im.width / 2), int(cy + dy - im.height / 2)))


# ---------- clips ----------
def load(i):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f'{WD}/tmp/clean{i}.mp4', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3)
used = sorted({s['clip'] for s in cfg['segs'] if 'clip' in s})
clips = {i: load(i) for i in used}


def transform(img, zoom, cx=0.5, cy=0.5, dx=0, rot=0):
    h, w = img.shape[:2]
    cw, ch = w / zoom, h / zoom
    x0 = min(max(cx * w - cw / 2, 0), w - cw); y0 = min(max(cy * h - ch / 2, 0), h - ch)
    im = Image.fromarray(img).transform((W, H), Image.AFFINE, (cw / W, 0, x0 - dx * cw / W, 0, ch / H, y0), resample=Image.BILINEAR)
    if rot: im = im.rotate(rot, resample=Image.BILINEAR, expand=False)
    return im


# ---------- particles ----------
rng = random.Random(3)
bubbles = [dict(x=rng.uniform(0, W), y=rng.uniform(0, H), r=rng.uniform(8, 26), v=rng.uniform(120, 260), ph=rng.uniform(0, 6)) for _ in range(26)]
def draw_bubbles(canvas, t, alpha=1.0):
    d = ImageDraw.Draw(canvas)
    for q in bubbles:
        y = (q['y'] - q['v'] * t) % (H + 80) - 40; x = q['x'] + 18 * math.sin(t * 2 + q['ph']); r = q['r']; a = int(110 * alpha)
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
        p = Image.new('RGBA', (int(c['w']) + 4, int(c['h'] * sq) + 4), c['c'] + (255,)).rotate(c['rot'] + c['vr'] * t * 0.5, expand=True)
        canvas.alpha_composite(p, (int(x), int(y)))
sparks = [dict(x=rng.uniform(80, W - 80), y=rng.uniform(150, H * 0.55), ph=rng.uniform(0, 1), s=rng.uniform(16, 34)) for _ in range(14)]
def draw_sparkles(canvas, t):
    d = ImageDraw.Draw(canvas)
    for s in sparks:
        k = (t / 0.9 + s['ph']) % 1; a = math.sin(k * math.pi)
        if a <= 0.05: continue
        r = s['s'] * a; x, y = s['x'], s['y']
        d.polygon([(x, y - r), (x + r * .22, y - r * .22), (x + r, y), (x + r * .22, y + r * .22), (x, y + r), (x - r * .22, y + r * .22), (x - r, y), (x - r * .22, y - r * .22)], fill=(255, 255, 230, int(230 * a)))
hearts = [dict(x=rng.uniform(60, W - 60), y=rng.uniform(0, H), s=rng.uniform(18, 40), v=rng.uniform(90, 180), ph=rng.uniform(0, 6)) for _ in range(16)]
def draw_hearts(canvas, t):
    d = ImageDraw.Draw(canvas)
    for q in hearts:
        y = (q['y'] - q['v'] * t) % (H + 80) - 40; x = q['x'] + 20 * math.sin(t * 1.6 + q['ph']); r = q['s']
        c = PAL['accent'] + (170,)
        d.ellipse([x - r, y - r * .6, x, y + r * .3], fill=c); d.ellipse([x, y - r * .6, x + r, y + r * .3], fill=c)
        d.polygon([(x - r * .97, y - r * .05), (x + r * .97, y - r * .05), (x, y + r)], fill=c)
def motion_blur(arr, k):
    return arr if k < 3 else uniform_filter1d(arr, size=int(k), axis=1, mode='nearest')


# ---------- text layers ----------
segs = cfg['segs']
for s in segs:
    for c in s.get('captions', []):
        c['lay'] = big_txt(c['text'], c['y'], c.get('size', 180)) if c['type'] == 'big' else script_txt(c['text'], c['y'], c.get('size', 105))

card = b.get('card')
card_items = []
if card:
    bg = Image.open(f"{WD}/scenes/s{card.get('bg_scene', len(b['scenes']))}.png").convert('RGB').resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(20))
    card_bg = np.asarray(Image.blend(bg, Image.new('RGB', (W, H), PAL['tint']), card.get('tint', 0.5)))
    auto = any('y' not in it for it in card['items'])
    for it in card['items']:
        y = it.get('y', 200); t = it['t']; sz = it.get('size')
        if t == 'script': lay = script_txt(it['text'], y, sz or 92, it.get('rot', 5)); an = 'drop'
        elif t == 'big': lay = big_txt(it['text'], y, sz or 190); an = 'pop'
        elif t == 'price': lay = plain(it['text'], y, sz or 170, PAL['price'], 'price', stroke=10, sc=PAL['price_stroke']); an = 'pop'
        elif t == 'sticker': lay = stick(it['text'], y, sz or 56, col(it.get('bg'), PAL['accent']) + (255,), col(it.get('fg')), it.get('rot', 0)); an = 'pop'
        else: lay = plain(it['text'], y, sz or 52, col(it.get('color'))); an = 'slide'
        card_items.append([lay, it.get('anim', an), t in ('big', 'price')])
    if auto:  # stack items evenly between top and bottom margins
        top, bot = (130 if b.get('corner') else 60), H - 60
        hs = [l[0][1][3] - l[0][1][1] for l in card_items]
        gap = min(max((bot - top - sum(hs)) / max(len(hs) - 1, 1), 8), 90)
        y = top + max(0, (bot - top - sum(hs) - gap * (len(hs) - 1)) / 2)
        for l, h_ in zip(card_items, hs):
            img, bb = l[0]; l[0] = (img, (bb[0], int(y), bb[2], int(y + h_))); y += h_ + gap
corner = None
if b.get('corner'):
    def _c(im, s):
        d = ImageDraw.Draw(im)
        if RTL: d.text((W - 50, 40), b['corner'], font=font(FONTS['body'], s), fill=(255, 255, 255), anchor='ra', direction=DIR)
        else: d.text((W - 60, 40), b['corner'], font=font(FONTS['big'], s), fill=(255, 255, 255), anchor='ra')
    corner = layer(_c, 44)
fin = b.get('finale', {})
fl = fin.get('lines', ['!', ''])
final_lay = [script_txt(fl[0], 150, fin.get('script_size', 150), 6), big_txt(fl[1], 355, fin.get('big_size', 150))] if fin else []


def beat_pulse(t):
    return 1 + 0.018 * math.exp(-(((t - T0) / BEAT) % 1) * 9)


def frame(t):
    seg = next((s for s in segs if s['start'] <= t < s['end']), segs[-1])
    lt = t - seg['start']; dur = seg['end'] - seg['start']; k = lt / dur; kind = seg['kind']
    if kind == 'clip':
        fr = clips[seg['clip']]
        idx = min(int((seg['from'] + lt * seg.get('speed', 1)) * FPS), len(fr) - 1)
        z = (seg['z0'] + (seg['z1'] - seg['z0']) * ease_io(k)) * beat_pulse(t)
        cx = seg.get('cx0', .5) + (seg.get('cx1', seg.get('cx0', .5)) - seg.get('cx0', .5)) * ease_io(k)
        cy = seg.get('cy0', .5) + (seg.get('cy1', seg.get('cy0', .5)) - seg.get('cy0', .5)) * ease_io(k)
        tr = seg.get('enter', 'cut'); dx = 0; rot = 0; ft = 0.22
        if tr == 'zoom' and lt < ft: z *= 1 + 0.35 * (1 - ease_out(lt / ft))
        if tr == 'whip' and lt < ft: dx = (1 - ease_out(lt / ft)) * W * 0.9 * seg.get('dir', 1)
        if tr == 'spin' and lt < ft: rot = (1 - ease_out(lt / ft)) * 18; z *= 1 + 0.3 * (1 - ease_out(lt / ft))
        im = transform(fr[idx], max(z, 1.0), cx, cy, dx, rot)
        if tr == 'whip' and lt < ft: im = Image.fromarray(motion_blur(np.asarray(im), 80 * (1 - lt / ft)))
        canvas = im.convert('RGBA')
    elif kind == 'card':
        canvas = transform(card_bg, (1.06 - 0.06 * ease_io(k)) * beat_pulse(t)).convert('RGBA')
    else:
        fr = clips[seg['clip']]; idx = min(int((seg['from'] + lt * 0.6) * FPS), len(fr) - 1)
        canvas = transform(fr[idx], (1.0 + 0.12 * ease_io(k)) * beat_pulse(t), 0.5, 0.72).convert('RGBA')
        veil = Image.new('RGBA', (W, H), (0, 0, 0, 0)); dv = ImageDraw.Draw(veil)
        for yy in range(0, 900, 6): dv.rectangle([0, yy, W, yy + 6], fill=PAL['veil'] + (int(150 * (1 - yy / 900)),))
        canvas.alpha_composite(veil)
    ov = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    if seg.get('bubbles'): draw_bubbles(ov, t, 0.8)
    if seg.get('sparkles'): draw_sparkles(ov, t)
    if seg.get('hearts'): draw_hearts(ov, t)
    canvas.alpha_composite(ov)
    if kind == 'clip':
        for c in seg.get('captions', []): pop(canvas, c['lay'], lt - c['at'], c.get('anim', 'pop'))
    elif kind == 'card':
        if corner: pop(canvas, corner, lt, 'pop', wob=False)
        stag = min(BEAT / 2.4, (dur * 0.55) / max(len(card_items), 1))
        for j, (lay, an, wob) in enumerate(card_items): pop(canvas, lay, lt - 0.05 - j * stag, an, wob=wob)
    else:
        fs = cfg['final_say']
        pop(canvas, final_lay[0], lt - fs + 0.05, 'drop'); pop(canvas, final_lay[1], lt - fs - 0.12, 'pop')
        if lt > fs - 0.2:
            cf = Image.new('RGBA', (W, H), (0, 0, 0, 0)); draw_confetti(cf, lt - fs + 0.2); canvas.alpha_composite(cf)
    f = seg.get('flash', 0)
    if f and lt < 0.16: canvas.alpha_composite(Image.new('RGBA', (W, H), (255, 255, 255, int(255 * f * (1 - lt / 0.16)))))
    total = cfg['total']
    if t < 0.25: canvas = Image.blend(Image.new('RGBA', (W, H), (255, 255, 255, 255)), canvas, t / 0.25)
    if t > total - 0.5: canvas = Image.blend(canvas, Image.new('RGBA', (W, H), (0, 0, 0, 255)), (t - (total - 0.5)) / 0.5)
    return canvas.convert('RGB')


if FRAMES:
    for t in FRAMES:
        frame(t).resize((540, 960), Image.LANCZOS).save(f'{WD}/tmp/check_{t:05.2f}.jpg', quality=85); print('still', t)
    sys.exit()

OUT = f'{WD}/tmp/picture.mp4'
N = int(round(cfg['total'] * FPS))
enc = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                        '-c:v', 'libx264', '-preset', 'veryfast' if PREVIEW else 'slow', '-crf', '24' if PREVIEW else '18',
                        '-pix_fmt', 'yuv420p', '-movflags', '+faststart', OUT], stdin=subprocess.PIPE)
for n in range(N):
    enc.stdin.write(frame(n / FPS).tobytes())
    if n % 90 == 0: print('frame', n, '/', N, flush=True)
enc.stdin.close(); enc.wait(); print('picture done', OUT)
