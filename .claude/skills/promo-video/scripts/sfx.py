"""Optional: new sound effects / ambience with AudioLDM (CPU, ~1-2 min each).
usage: python3 sfx.py WD name "prompt" [name "prompt" ...]   -> WD/audio/<name>.wav (10 s)
Then use the name in brief.json: "ambience": ["name"] or a scene "sfx": "name"."""
import os, sys, numpy as np, scipy.io.wavfile as wf, torch
from diffusers import AudioLDMPipeline
WD = sys.argv[1]; os.makedirs(f'{WD}/audio', exist_ok=True); torch.set_num_threads(os.cpu_count())
pipe = AudioLDMPipeline.from_pretrained('cvssp/audioldm-m-full')
for name, pr in zip(sys.argv[2::2], sys.argv[3::2]):
    a = pipe(pr, negative_prompt='low quality, music, speech, noise', num_inference_steps=100, audio_length_in_s=10.0,
             generator=torch.Generator().manual_seed(7)).audios[0]
    wf.write(f'{WD}/audio/{name}.wav', 16000, a.astype(np.float32)); print('sfx', name, flush=True)
