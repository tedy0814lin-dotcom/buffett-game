# 顯示字型：Noto Sans TC（OFL）只留網站標題／按鈕用到的字
import re,subprocess,os
R='/home/claude/buffett-game/';t=''.join(open(R+f).read() for f in('index.html','blind.js','chars.js','game.js','defend.js') if os.path.exists(R+f))
n=subprocess.run(['node','-e',"const fs=require('fs');const s=['courses1.js','courses2.js'].map(f=>fs.readFileSync('"+R+"'+f,'utf8')).join('');console.log(new Function(s+';return COURSES.map(c=>c.n+c.parts.map(p=>p.n+p.s.map(x=>x.t||\"\").join(\"\")).join(\"\")).join(\"\")')())"],capture_output=True,text=True).stdout
ch=set(re.sub(r'\s','',t+n))|set(map(chr,range(32,127)))|set('＋－×÷％，。、！？：；（）「」％＄')
open('ch.txt','w').write(''.join(sorted(ch)));print(len(ch),'字')
subprocess.run('fonttools varLib.instancer font/NotoSansTC_wght.ttf wght=800 -o font/n800.ttf -q',shell=True) if not os.path.exists('font/n800.ttf') else 0
subprocess.run(['pyftsubset','font/n800.ttf','--text-file=ch.txt','--flavor=woff2','--output-file='+R+'img/head.woff2','--layout-features=kern'],check=True);print(os.path.getsize(R+'img/head.woff2'))
