"""Grades the app's photos so they all share one look, and writes small WebP files the app bundles.

To replace a photo with a real one (of Avi, of his gym): put a JPG with the SAME file name into
photos/originals/ and run:  python3 photos/grade.py
Names starting with "food-" get the muted colour grade; every other photo becomes black and white.
"""
from pathlib import Path
from PIL import Image, ImageEnhance, ImageOps

ROOT = Path(__file__).parent
SRC = ROOT / 'originals'
OUT = ROOT.parent / 'src' / 'assets' / 'photos'
OUT.mkdir(parents=True, exist_ok=True)

# longest edge in px: big headers get more, small week details less
SIZE = {'open': 1400, 'workout': 1300, 'progress': 1200, 'food': 1100, 'week': 700}


def curve(lo: int, hi: int, gamma: float):
    """Crushed blacks, held highlights, a touch of S: the campaign look."""
    def f(v: int) -> int:
        x = min(1.0, max(0.0, (v - lo) / (hi - lo)))
        x = x ** gamma
        x = x * x * (3 - 2 * x) * 0.35 + x * 0.65  # gentle S
        return round(x * 255)
    return [f(v) for v in range(256)]


def mono(im: Image.Image) -> Image.Image:
    g = ImageOps.grayscale(im)
    g = g.point(curve(18, 238, 1.08))
    # warm-black toning, very slight, so blacks read deep rather than blue-grey
    return ImageOps.colorize(g, black=(10, 9, 8), white=(246, 243, 236), mid=(124, 120, 114))


def food(im: Image.Image) -> Image.Image:
    im = ImageEnhance.Color(im).enhance(0.72)
    im = ImageEnhance.Contrast(im).enhance(1.12)
    r, g, b = im.split()
    lut = curve(14, 246, 1.05)
    return Image.merge('RGB', (r.point(lut), g.point(lut), b.point([round(v * 0.96) for v in lut])))


for src in sorted(SRC.glob('*.jpg')):
    role = src.stem.split('-')[0]
    im = Image.open(src).convert('RGB')
    im.thumbnail((SIZE.get(role, 1200),) * 2, Image.LANCZOS)
    im = food(im) if role == 'food' else mono(im)
    dst = OUT / f'{src.stem}.webp'
    im.save(dst, 'WEBP', quality=72, method=6)
    print(f'{dst.name:34} {im.size[0]}x{im.size[1]}  {dst.stat().st_size // 1024} KB')
