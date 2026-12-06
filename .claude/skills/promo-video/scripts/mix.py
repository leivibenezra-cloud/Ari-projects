"""Soundtrack (music + ambience + SFX, no voice) and final mux -> WD/output/<name>.mp4
Sounds are looked up in WD/audio/ first, then in the skill's assets/audio/."""
import json, os, subprocess, sys
SK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WD = os.path.abspath(sys.argv[1])
b = json.load(open(f'{WD}/brief.json')); c = json.load(open(f'{WD}/timeline.json'))
D = c['total']; beat = c['beat']
def snd(n):
    for d in (f'{WD}/audio', f'{SK}/assets/audio'):
        if os.path.exists(f'{d}/{n}'): return f'{d}/{n}'
    raise SystemExit(f'missing sound {n}')
ev = []
for s in c['segs']:
    if s.get('enter') == 'whip': ev.append(('whoosh.wav', max(s['start'] - 0.12, 0), 0.35, None))
    if s.get('enter') in ('zoom', 'spin') and s['start'] > 0: ev.append(('whoosh.wav', max(s['start'] - 0.15, 0), 0.25, None))
    sc = None
    if s.get('role') == 'intro': sc = b.get('intro', {})
    if s.get('role') == 'scene': sc = b['scenes'][s['scene'] - 1]
    if sc and sc.get('sfx'):
        vol = {'splash': 0.6, 'jump': 0.55}.get(sc['sfx'], 0.5)
        ev.append((sc['sfx'] + '.wav', max(s['start'] + sc.get('sfx_at', 0), 0), sc.get('sfx_vol', vol), 2.4))
    if s['kind'] == 'card':
        n = len(b['card']['items']); stag = min(beat / 2.4, ((s['end'] - s['start']) * 0.55) / n)
        for j in range(n): ev.append(('pop.wav', s['start'] + 0.05 + j * stag, 0.22, None))
    if s['kind'] == 'finale': ev.append((b.get('finale', {}).get('sfx', 'jump') + '.wav', s['start'], 0.35, 1.5))
m = b.get('music', {})
mf = snd(m.get('file', 'music_party_125bpm.wav')); off = c['music_offset']
inp = ['-i', mf]
fc = [f"[0:a]aresample=44100,atrim={off}:{off + D},asetpts=PTS-STARTPTS,afade=t=out:st={D - 1.3}:d=1.3,volume={m.get('volume', 0.55)}[mus]"]
beds = ['[mus]']
for k, a in enumerate(b.get('ambience', [])):
    name, vol = (a, {'kids': 0.22, 'pool': 0.16}.get(a, 0.18)) if isinstance(a, str) else (a[0], a[1])
    inp += ['-i', snd(name + '.wav')]
    fc.append(f"[{1 + k}:a]aresample=44100,aloop=loop=-1:size=2000000,atrim=0:{D},afade=t=in:d=0.3,afade=t=out:st={D - 1.2}:d=1.2,volume={vol}[a{k}]"); beds.append(f'[a{k}]')
base = len(inp) // 2; sfx = []
for k, (f, t, v, tr) in enumerate(ev):
    inp += ['-i', snd(f)]; tt = f",atrim=0:{tr},afade=t=out:st={tr - 0.6}:d=0.6" if tr else ''
    fc.append(f"[{base + k}:a]aresample=44100{tt},adelay={int(t * 1000)}|{int(t * 1000)},volume={v}[s{k}]"); sfx.append(f'[s{k}]')
if sfx:
    fc.append(f"{''.join(sfx)}amix=inputs={len(sfx)}:normalize=0[fx]"); beds.append('[fx]')
fc.append(f"{''.join(beds)}amix=inputs={len(beds)}:normalize=0,alimiter=limit=0.95,loudnorm=I=-14:TP=-1.2,atrim=0:{D}[out]")
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *inp, '-filter_complex', ';'.join(fc), '-map', '[out]', '-ac', '2', '-ar', '44100', f'{WD}/tmp/mix.wav'], check=True)
os.makedirs(f'{WD}/output', exist_ok=True)
out = f"{WD}/output/{b.get('name', 'promo')}.mp4"
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', f'{WD}/tmp/picture.mp4', '-i', f'{WD}/tmp/mix.wav', '-map', '0:v', '-map', '1:a',
                '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], check=True)
print('video ready', out, round(os.path.getsize(out) / 1e6, 1), 'MB')
