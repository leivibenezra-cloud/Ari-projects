from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
import math
D='/home/user/aquafun'; F=D+'/fonts/'
W,H=1080,1920
def font(n,s): return ImageFont.truetype(F+n,s)
def grad(w,h,stops,angle=90):
    g=Image.new('RGBA',(w,h)); px=g.load()
    for y in range(h):
        t=y/(h-1)
        for i in range(len(stops)-1):
            a,b=stops[i],stops[i+1]
            if a[0]<=t<=b[0]:
                k=(t-a[0])/(b[0]-a[0]); c=tuple(int(a[1][j]+(b[1][j]-a[1][j])*k) for j in range(3)); break
        for x in range(w): px[x,y]=c+(255,)
    return g
def fancy(base,txt,ft,cx,y,fill,stroke=0,sc=(0,0,0),shadow=(0,10,0,120),glow=None,rot=0,stroke2=0,sc2=None):
    pad=80; d0=ImageDraw.Draw(base)
    bb=d0.textbbox((0,0),txt,font=ft,stroke_width=stroke+stroke2); w,h=bb[2]-bb[0]+2*pad,bb[3]-bb[1]+2*pad
    L=Image.new('RGBA',(w,h),(0,0,0,0)); org=(pad-bb[0],pad-bb[1])
    def mask(sw):
        m=Image.new('L',(w,h),0); ImageDraw.Draw(m).text(org,txt,font=ft,fill=255,stroke_width=sw,stroke_fill=255); return m
    if shadow:
        m=mask(stroke+stroke2).filter(ImageFilter.GaussianBlur(shadow[1]//2+2))
        s=Image.new('RGBA',(w,h),(0,0,0,0)); s.putalpha(m.point(lambda v:v*shadow[3]//255))
        L.alpha_composite(s,(0,shadow[1]) if True else 0)
    if glow:
        m=mask(stroke+stroke2+6).filter(ImageFilter.GaussianBlur(18)); g=Image.new('RGBA',(w,h),glow+(0,)); g.putalpha(m); L.alpha_composite(g); L.alpha_composite(g)
    if stroke2:
        o=Image.new('RGBA',(w,h),sc2+(255,)); o.putalpha(mask(stroke+stroke2)); L.alpha_composite(o)
    if stroke:
        o=Image.new('RGBA',(w,h),sc+(255,)); o.putalpha(mask(stroke)); L.alpha_composite(o)
    f=fill if isinstance(fill,Image.Image) else Image.new('RGBA',(w,h),fill+(255,))
    f=f.resize((w,h)); f.putalpha(mask(0)); L.alpha_composite(f)
    # gloss highlight
    if rot: L=L.rotate(rot,resample=Image.BICUBIC,expand=True)
    base.alpha_composite(L,(int(cx-L.width/2),int(y-pad)))
def sticker(base,txt,ft,cx,y,bg,fg,rot=0,padx=50,pady=26,outline=None):
    d=ImageDraw.Draw(base); bb=d.textbbox((0,0),txt,font=ft); tw,th=bb[2]-bb[0],bb[3]-bb[1]
    w,h=tw+2*padx+20,th+2*pady+30; L=Image.new('RGBA',(w,h),(0,0,0,0)); dl=ImageDraw.Draw(L)
    dl.rounded_rectangle([10,14,w-10,h-6],radius=(h-20)//2,fill=(0,0,0,70))
    L=L.filter(ImageFilter.GaussianBlur(5)); dl=ImageDraw.Draw(L)
    dl.rounded_rectangle([10,6,w-10,h-14],radius=(h-20)//2,fill=bg,outline=outline,width=6 if outline else 0)
    dl.text((10+padx-bb[0],6+pady-bb[1]),txt,font=ft,fill=fg)
    if rot: L=L.rotate(rot,resample=Image.BICUBIC,expand=True)
    base.alpha_composite(L,(int(cx-L.width/2),int(y)))
def scene(): return Image.open(D+'/s5.png').convert('RGBA').resize((W,H),Image.LANCZOS)
out=[]
# 1 Cartoon movie title
b=scene()
fancy(b,'AQUAFUN',font('Luckiest_Guy.ttf',210),W/2,150,grad(10,10,[(0,(255,236,80)),(0.55,(255,160,20)),(1,(240,90,20))]),stroke=14,sc=(255,255,255),stroke2=16,sc2=(14,45,140),shadow=(0,22,0,150),rot=4)
sticker(b,'JUEVES 24 DE DICIEMBRE',font('Luckiest_Guy.ttf',66),W/2,430,(236,30,110),(255,255,255),rot=-3)
out.append(b)
# 2 Bubbly water
b=scene()
fancy(b,'Aquafun',font('Fredoka_wght_700.ttf',230),W/2,140,grad(10,10,[(0,(255,255,255)),(0.6,(190,240,255)),(1,(60,190,240))]),stroke=12,sc=(0,110,190),glow=(120,220,255),shadow=(0,14,0,110))
sticker(b,'Jueves 24 de diciembre',font('Fredoka_wght_700.ttf',64),W/2,440,(255,255,255,235),(0,110,190),outline=(120,210,250))
out.append(b)
# 3 Bold modern block
b=scene()
ov=Image.new('RGBA',(W,H),(0,0,0,0)); do=ImageDraw.Draw(ov); do.polygon([(0,90),(W,40),(W,560),(0,610)],fill=(255,214,10,255)); b.alpha_composite(ov)
fancy(b,'AQUAFUN',font('Bowlby_One.ttf',170),W/2,150,(14,45,140),shadow=None,rot=3)
fancy(b,'JUEVES 24 · DICIEMBRE',font('Bowlby_One.ttf',62),W/2,410,(236,30,110),shadow=None,rot=3)
out.append(b)
# 4 Playful handwritten
b=scene()
fancy(b,'¡Te esperamos!',font('Pacifico.ttf',120),W/2,110,(255,255,255),stroke=8,sc=(236,30,110),shadow=(0,10,0,120),rot=5)
fancy(b,'AQUAFUN',font('Baloo_2_wght_800.ttf',190),W/2,290,grad(10,10,[(0,(140,240,255)),(1,(20,140,230))]),stroke=10,sc=(255,255,255),shadow=(0,16,0,130))
out.append(b)
# grid
th=[o.convert('RGB').resize((540,960),Image.LANCZOS) for o in out]
G=Image.new('RGB',(1080+30,1920+30),(255,255,255)); dg=ImageDraw.Draw(G)
for i,t in enumerate(th):
    x=(i%2)*(540+30); y=(i//2)*(960+30); G.paste(t,(x,y))
    dg.ellipse([x+20,y+870,x+90,y+940],fill=(14,45,140)); dg.text((x+55,y+905),str(i+1),font=font('Luckiest_Guy.ttf',56),fill=(255,255,255),anchor='mm')
G.save(D+'/estilos_texto.jpg',quality=90)
for i,o in enumerate(out,1): o.convert('RGB').save(f'{D}/tmp/estilo{i}.jpg',quality=88)
