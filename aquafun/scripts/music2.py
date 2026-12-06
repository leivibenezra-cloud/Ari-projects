import torch, scipy.io.wavfile as w, numpy as np
from transformers import AutoProcessor, MusicgenForConditionalGeneration
torch.set_num_threads(2)
p=AutoProcessor.from_pretrained('facebook/musicgen-small'); m=MusicgenForConditionalGeneration.from_pretrained('facebook/musicgen-small')
pr='energetic happy summer commercial music, 124 bpm, festive latin pop with bright ukulele, steel drums, hand claps, shakers and punchy drums, catchy joyful melody, beach party, advertisement jingle, high energy'
for k in range(3):
    a=m.generate(**p(text=[pr],return_tensors='pt'),max_new_tokens=1500,do_sample=True,guidance_scale=4.0)
    w.write(f'audio/m2_{k}.wav',32000,a[0,0].numpy().astype(np.float32)); print('music',k,flush=True)
