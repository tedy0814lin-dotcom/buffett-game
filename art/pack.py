# 算好的去背圖 → 影子、縮圖、敵人圖集，存成 webp
from PIL import Image,ImageEnhance,ImageDraw,ImageFilter
import os,glob
D='/home/claude/buffett-game/img';os.makedirs(D,exist_ok=True);[os.remove(f) for f in glob.glob(D+'/*.webp')]
O=lambda n:Image.open(f'out/{n}.png').convert('RGBA');S=lambda x,n,q=84:x.save(f'{D}/{n}.webp',quality=q,method=6)
for i,n in enumerate(['island','mine','fog','volcano','castle'],1):
    x=O(n)
    if n=='volcano':x=ImageEnhance.Color(x).enhance(.72)
    S(x,f'i{i}',82);S(x.crop((0,60,1360,1420)).resize((400,400),Image.LANCZOS),f'm{i}',80)
def sh(x,pts,b,a=110):
    s=Image.new('RGBA',x.size);ImageDraw.Draw(s).polygon([(x.width*p,x.height*q) for p,q in pts],fill=(8,10,12,a));s=s.filter(ImageFilter.GaussianBlur(b));s.alpha_composite(x);return s
for t in 'abcd':
    for l in '123':S(sh(O('t'+t+l),[(.3,.68),(.5,.78),(.98,.72),(.94,.6),(.6,.6)],6),'t'+t+l)
F=Image.new('RGBA',(1600,800))
for e in range(4):
    for a in range(8):x=O(f'e{e}_{a}');F.alpha_composite(x,(a*200+100-x.width//2,e*200+150-round(x.height*(.716 if e<3 else .7389))))
S(F,'foes',84)
for n in 'chest chesto ship'.split():S(O(n),n,86)
# 呆頭魚：五格一張（發呆、眨眼、講話、贏、輸），燈加一圈光
for k,W,H,z in(('d',322,350,'dty'),('p',255,285,'dtp')):
    F=Image.new('RGBA',(W*5,H))
    for i,n in enumerate('idle blink talk win lose'.split()):
        x=O(f'{k}_{n}');q=x.load();hit=[(u,v) for u in range(0,x.width,3) for v in range(0,x.height,3) if q[u,v][3]>200 and ((q[u,v][0]>170 and q[u,v][1]<110 and q[u,v][2]<105) if n!='lose' else (q[u,v][1]>120 and q[u,v][0]<100 and q[u,v][2]<115))]
        cx=sum(a for a,_ in hit)/len(hit);cy=sum(b for _,b in hit)/len(hit);r=x.width*.17;c=(236,96,62) if n!='lose' else (70,190,120)
        g=Image.new('L',x.size);ImageDraw.Draw(g).ellipse((cx-r*.55,cy-r*.55,cx+r*.55,cy+r*.55),fill=92 if n!='lose' else 64);g=g.filter(ImageFilter.GaussianBlur(r*.36));L=Image.new('RGBA',x.size,c+(0,));L.putalpha(g);y=Image.alpha_composite(L,x);L.putalpha(g.point(lambda a:a//3));y=Image.alpha_composite(y,L)
        F.alpha_composite(y.resize((W,H),Image.LANCZOS),(i*W,0))
    S(F,k=='d' and 'dty' or 'dtp',86)
for n in 'coin trophy swords scroll home bag'.split():S(O(n).resize((128,128),Image.LANCZOS),n,88)
print(sum(os.path.getsize(f) for f in glob.glob(D+'/*'))//1024,'KB',{os.path.basename(f):os.path.getsize(f)//1024 for f in sorted(glob.glob(D+'/*'))})
