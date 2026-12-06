import sys, shutil, time
from gradio_client import Client, handle_file
i=sys.argv[1]; prompt=sys.argv[2]; dur=float(sys.argv[3]) if len(sys.argv)>3 else 3.5
c=Client('zerogpu-aoti/wan2-2-fp8da-aoti-faster')
t=time.time()
neg='色调艳丽, 过曝, 静态, 细节模糊不清, 字幕, 最差质量, 低质量, 丑陋的, 残缺的, 多余的手指, 画得不好的手部, 画得不好的脸部, 畸形的, 毁容的, 形态畸形的肢体, 手指融合, men, boys, bare legs, bare arms, short sleeves, swimsuit, bikini, tight clothes, revealing clothing, text'
v,seed=c.predict(handle_file(f'/home/user/aquafun/tmp/in{i}.jpg'),prompt,6,neg,dur,1,1,42,True,api_name='/generate_video')
p=v['video'] if isinstance(v,dict) else v
shutil.copy(p,f'/home/user/aquafun/tmp/m{i}.mp4'); print('ok',i,round(time.time()-t),'s')
