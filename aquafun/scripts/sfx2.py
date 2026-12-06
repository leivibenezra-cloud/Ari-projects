import torch, scipy.io.wavfile as w, numpy as np
from diffusers import AudioLDMPipeline
torch.set_num_threads(2)
pipe=AudioLDMPipeline.from_pretrained('cvssp/audioldm-m-full')
for name,pr in [('kids','children happily playing and laughing in a swimming pool, splashing water, summer water park'),('jump','a person jumps into a swimming pool with a big splash, water splashing'),('pool','gentle swimming pool water lapping and fountain, outdoor summer ambience, birds')]:
    a=pipe(pr,negative_prompt='low quality, music, speech, noise',num_inference_steps=100,audio_length_in_s=10.0,generator=torch.Generator().manual_seed(7)).audios[0]
    w.write(f'audio/{name}.wav',16000,a.astype(np.float32)); print('sfx',name,flush=True)
