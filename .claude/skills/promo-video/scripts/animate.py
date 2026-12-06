"""Real motion for one scene with Wan 2.2 image-to-video (free Hugging Face Space, ~35-60 s per clip).
usage: python3 animate.py WD i            (prompt = scenes[i-1].motion_prompt from brief.json)
       python3 animate.py WD all          (every scene that has no clips/m{i}.mp4 yet)
Needs the owner's HF token saved as a network secret for zerogpu-aoti-wan2-2-fp8da-aoti-faster.hf.space."""
import json, os, shutil, sys, time
from PIL import Image
from gradio_client import Client, handle_file
WD = os.path.abspath(sys.argv[1]); b = json.load(open(f'{WD}/brief.json'))
os.makedirs(f'{WD}/clips', exist_ok=True); os.makedirs(f'{WD}/tmp', exist_ok=True)
which = range(1, len(b['scenes']) + 1) if sys.argv[2] == 'all' else [int(sys.argv[2])]
NEG = ('色调艳丽, 过曝, 静态, 细节模糊不清, 字幕, 最差质量, 低质量, 丑陋的, 残缺的, 多余的手指, 画得不好的手部, 画得不好的脸部, 畸形的, 毁容的, '
       '形态畸形的肢体, 手指融合, text, watermark, morphing faces')
if b.get('modest', True):
    NEG += ', men, boys, bare legs, bare arms, short sleeves, swimsuit, bikini, tight clothes, revealing clothing'
c = Client('zerogpu-aoti/wan2-2-fp8da-aoti-faster')
for i in which:
    if sys.argv[2] == 'all' and os.path.exists(f'{WD}/clips/m{i}.mp4'): continue
    sc = b['scenes'][i - 1]
    Image.open(f'{WD}/scenes/s{i}.png').convert('RGB').resize((480, 832), Image.LANCZOS).save(f'{WD}/tmp/in{i}.jpg', quality=95)
    for attempt in range(3):
        try:
            t = time.time()
            v, seed = c.predict(handle_file(f'{WD}/tmp/in{i}.jpg'), sc['motion_prompt'], 6, NEG, sc.get('motion_seconds', 3.5), 1, 1, 42, True,
                                api_name='/generate_video')
            shutil.copy(v['video'] if isinstance(v, dict) else v, f'{WD}/clips/m{i}.mp4'); print('ok', i, round(time.time() - t), 's', flush=True); break
        except Exception as e:
            print('retry', i, e, flush=True); time.sleep(20)
