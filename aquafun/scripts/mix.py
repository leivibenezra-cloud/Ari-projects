# Builds the final soundtrack (music + water park ambience + SFX, NO narration) and muxes it.
# Run from the scratchpad dir (see restore.sh): python3 mix.py
import json, subprocess
c=json.load(open('timeline.json')); D=c['total']; A='audio/'
ev=[('splash.wav',0.0,0.55,2.2),('jump.wav',5.7,0.55,2.5),('splash.wav',9.55,0.7,2.6)]
for s in c['segs']:
    if s.get('enter')=='whip': ev.append(('whoosh.wav',max(s['start']-0.12,0),0.35,None))
    if s.get('enter') in('zoom','spin') and s['start']>0: ev.append(('whoosh.wav',max(s['start']-0.15,0),0.25,None))
card=[s for s in c['segs'] if s['kind']=='card'][0]
for j in range(15): ev.append(('pop.wav',card['start']+0.05+j*c['beat']/2.4,0.22,None))
fin=[s for s in c['segs'] if s['kind']=='finale'][0]
ev.append(('jump.wav',fin['start'],0.35,1.5)); ev.append(('pop.wav',fin['start']+c['final_say']+0.45,0.3,None)); ev.append(('pop.wav',fin['start']+c['final_say']+0.6,0.3,None))
inp=['-i',A+'m2_2.wav','-i',A+'kids.wav','-i',A+'pool.wav']
fc=[f"[0:a]aresample=44100,atrim={c['music_offset']}:{c['music_offset']+D},asetpts=PTS-STARTPTS,afade=t=out:st={D-1.3}:d=1.3,volume=0.55[mus]",
    f"[1:a]aresample=44100,aloop=loop=3:size=441000,atrim=0:{D},afade=t=in:d=0.3,afade=t=out:st={D-1.2}:d=1.2,volume=0.22[kids]",
    f"[2:a]aresample=44100,aloop=loop=3:size=441000,atrim=0:{D},volume=0.16[pool]"]
sfx=[]
for k,(f,t,v,tr) in enumerate(ev):
    inp+=['-i',A+f]; tt=f",atrim=0:{tr},afade=t=out:st={tr-0.6}:d=0.6" if tr else ''
    fc.append(f"[{3+k}:a]aresample=44100{tt},adelay={int(t*1000)}|{int(t*1000)},volume={v}[s{k}]"); sfx.append(f'[s{k}]')
fc.append(f"{''.join(sfx)}amix=inputs={len(sfx)}:normalize=0[fx]")
fc.append(f"[mus][kids][pool][fx]amix=inputs=4:normalize=0,alimiter=limit=0.95,loudnorm=I=-14:TP=-1.2,atrim=0:{D}[out]")
subprocess.run(['ffmpeg','-loglevel','error','-y',*inp,'-filter_complex',';'.join(fc),'-map','[out]','-ar','44100','audio/pro_mix_novoz.wav'],check=True)
subprocess.run(['ffmpeg','-loglevel','error','-y','-i','/home/user/aquafun/tmp/pro_video.mp4','-i','audio/pro_mix_novoz.wav','-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart','/home/user/aquafun/aquafun_final_sin_voz.mp4'],check=True)
print('ok')
