"""brief.json -> timeline.json (beat-synced segments). Used by make.py.
If the brief has its own "segs", they are used as they are (hand-tuned timeline)."""
import json, random, sys


def build(b):
    m = b.get('music', {})
    beat = 60.0 / m.get('bpm', 125)
    scenes = b['scenes']
    n = len(scenes)
    rng = random.Random(b.get('seed', 7))
    if 'segs' in b:
        segs = b['segs']
    else:
        segs, t = [], 0.0

        def add(s, beats):
            nonlocal t
            s['start'] = round(t, 4); t += beats * beat; s['end'] = round(t, 4); segs.append(s)

        intro = b.get('intro')
        if intro:
            add(dict(kind='clip', clip=intro.get('scene', 1), **{'from': intro.get('from', 1.4)}, z0=1.35, z1=1.15,
                     enter='zoom', flash=0.9, bubbles=b.get('particles', 'bubbles') == 'bubbles', role='intro'),
                intro.get('beats', 2))
        mont = b.get('montage')
        whip_dir = 1
        for i, sc in enumerate(scenes, 1):
            f = sc.get('focus', [0.5, 0.45, 0.5])
            zin = i % 2 == 1 or sc.get('zoom') == 'in'
            if sc.get('zoom') == 'out': zin = False
            seg = dict(kind='clip', clip=i, **{'from': sc.get('from', 0.0)},
                       z0=1.0 if zin else 1.12, z1=1.14 if zin else 1.0,
                       cx0=f[0], cx1=f[0], cy0=f[1], cy1=f[2] if len(f) > 2 else f[1], role='scene', scene=i)
            enter = sc.get('enter', 'whip')
            seg['enter'] = enter
            if enter == 'whip':
                seg['dir'] = whip_dir; whip_dir = -whip_dir
            if 'flash' in sc: seg['flash'] = sc['flash']
            fx = sc.get('fx')
            if fx: seg[fx] = True
            cap = sc.get('caption')
            if cap:
                top = sc.get('caption_pos', 'bottom') == 'top'
                ys = (100, 275) if top else (1420, 1600)
                anim = sc.get('caption_anim', 'slide')
                seg['captions'] = [dict(type='script', text=cap[0], y=ys[0], at=0.1, anim=anim)]
                if len(cap) > 1:
                    seg['captions'].append(dict(type='big', text=cap[1], y=ys[1], at=0.3, **({'size': sc['big_size']} if 'big_size' in sc else {})))
            add(seg, sc.get('beats', 6))
            if mont and mont.get('after_scene') == i:
                cuts = mont.get('cuts', 6)
                order = [i, i] + [k for k in list(range(1, n + 1)) * 3 if k != i]
                for c in range(cuts):
                    k = order[c]
                    s = dict(kind='clip', clip=k, **{'from': round(rng.uniform(1.5, 2.6), 2)}, z0=1.45, z1=1.6,
                             cx0=round(rng.uniform(0.3, 0.7), 2), cy0=round(rng.uniform(0.3, 0.6), 2), role='montage')
                    if c < 2: s.update(enter='cut', flash=0.5)
                    else: s.update(enter='whip', dir=whip_dir); whip_dir = -whip_dir
                    add(s, 1)
        card = b.get('card')
        if card:
            add(dict(kind='card', bubbles=b.get('particles', 'bubbles') == 'bubbles', flash=0.7), card.get('beats', 10))
        fin = b.get('finale')
        if fin:
            add(dict(kind='finale', clip=fin.get('scene', n), **{'from': 1.0}, flash=1.0, sparkles=True), fin.get('beats', 8.4))
    total = round(segs[-1]['end'], 3)
    return dict(beat=beat, t0=0.0, total=total, final_say=beat, music_offset=m.get('offset', 0.0), segs=segs)


if __name__ == '__main__':
    wd = sys.argv[1]
    b = json.load(open(f'{wd}/brief.json'))
    tl = build(b)
    json.dump(tl, open(f'{wd}/timeline.json', 'w'), indent=1, ensure_ascii=False)
    print('timeline', len(tl['segs']), 'segments,', tl['total'], 's')
