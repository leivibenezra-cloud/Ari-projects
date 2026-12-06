"""Makes WD/tmp/clean{i}.mp4 (1080x1920, 30 fps) for every scene.
Uses WD/clips/m{i}.mp4 (AI motion) when present; otherwise falls back to the still WD/scenes/s{i}.png (6 s)."""
import json, os, subprocess, sys
WD = os.path.abspath(sys.argv[1]); os.makedirs(f'{WD}/tmp', exist_ok=True)
n = len(json.load(open(f'{WD}/brief.json'))['scenes'])
GRADE = 'scale=-2:1920:flags=lanczos,crop=1080:1920,eq=saturation=1.12:contrast=1.04:gamma=1.02'
for i in range(1, n + 1):
    out = f'{WD}/tmp/clean{i}.mp4'
    src = f'{WD}/clips/m{i}.mp4'
    if os.path.exists(out) and os.path.getmtime(out) > os.path.getmtime(src if os.path.exists(src) else f'{WD}/scenes/s{i}.png'):
        continue
    if os.path.exists(src):
        vf = 'minterpolate=fps=30:mi_mode=mci:mc_mode=aobmc:vsbmc=1,' + GRADE
        cmd = ['-i', src]
    else:
        print(f'scene {i}: no motion clip, using the still image')
        vf = 'fps=30,' + GRADE; cmd = ['-loop', '1', '-t', '6', '-i', f'{WD}/scenes/s{i}.png']
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *cmd, '-vf', vf, '-an', '-c:v', 'libx264', '-crf', '16', '-preset', 'fast', out], check=True)
    print('clean', i)
