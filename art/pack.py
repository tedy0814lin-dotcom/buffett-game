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
for n in 'chest chesto fish ship'.split():S(O(n),n,86)
for n in 'coin trophy swords scroll home bag'.split():S(O(n).resize((128,128),Image.LANCZOS),n,88)
print(sum(os.path.getsize(f) for f in glob.glob(D+'/*'))//1024,'KB',{os.path.basename(f):os.path.getsize(f)//1024 for f in sorted(glob.glob(D+'/*'))})
