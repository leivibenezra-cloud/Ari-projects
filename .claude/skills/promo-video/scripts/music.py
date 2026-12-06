"""Optional: a new music track with MusicGen (CPU, ~3-6 min per 30 s), then finds the beat offset.
usage: python3 music.py WD "<style prompt>" [bpm]   -> WD/audio/music_{0,1,2}.wav + offsets printed
       python3 music.py --offset file.wav bpm       (only estimate the offset of an existing track)
Put the chosen file + offset into brief.json "music"."""
import sys, numpy as np, scipy.io.wavfile as wf


def offset(path, bpm):
    sr, a = wf.read(path); a = a.astype(np.float32); a = a.mean(1) if a.ndim > 1 else a
    hop = 512; win = 2048; frames = np.lib.stride_tricks.sliding_window_view(a, win)[::hop] * np.hanning(win)
    S = np.abs(np.fft.rfft(frames, axis=1)); flux = np.maximum(np.diff(S, axis=0), 0).sum(1)
    beat = 60 / bpm; fps = sr / hop; best = (0, 0)
    for ph in np.arange(0, beat, 0.004):
        idx = ((ph + np.arange(0, len(flux) / fps - beat, beat)) * fps).astype(int)
        sc = flux[idx].sum(); best = max(best, (sc, ph))
    return round(best[1], 3)


if sys.argv[1] == '--offset':
    print('offset', offset(sys.argv[2], float(sys.argv[3]))); sys.exit()
import os, torch
from transformers import AutoProcessor, MusicgenForConditionalGeneration
WD = sys.argv[1]; pr = sys.argv[2]; bpm = float(sys.argv[3]) if len(sys.argv) > 3 else 125
os.makedirs(f'{WD}/audio', exist_ok=True); torch.set_num_threads(os.cpu_count())
p = AutoProcessor.from_pretrained('facebook/musicgen-small'); m = MusicgenForConditionalGeneration.from_pretrained('facebook/musicgen-small')
for k in range(3):
    a = m.generate(**p(text=[f'{pr}, {int(bpm)} bpm'], return_tensors='pt'), max_new_tokens=1500, do_sample=True, guidance_scale=4.0)
    f = f'{WD}/audio/music_{k}.wav'; wf.write(f, 32000, a[0, 0].numpy().astype(np.float32))
    print('music', f, 'offset', offset(f, bpm), flush=True)
