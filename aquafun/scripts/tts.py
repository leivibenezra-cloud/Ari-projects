import torch, torchaudio as ta, sys
from chatterbox.mtl_tts import ChatterboxMultilingualTTS
torch.set_num_threads(4)
m=ChatterboxMultilingualTTS.from_pretrained(device='cpu')
lines={'a':'¡Vení a pasar un momento hermoso en familia!','b':'¡Las esperamos!'}
for tag,ref in [('def',None),('ar','audio/ref_ar.wav')]:
  for k,(ex,cfg) in enumerate([(0.7,0.4),(0.9,0.3)]):
    for lk,t in lines.items():
        kw=dict(language_id='es',exaggeration=ex,cfg_weight=cfg,temperature=0.8)
        if ref: kw['audio_prompt_path']=ref
        torch.manual_seed(k)
        w=m.generate(t,**kw); ta.save(f'audio/tts_{tag}{k}_{lk}.wav',w,m.sr); print(tag,k,lk,flush=True)
