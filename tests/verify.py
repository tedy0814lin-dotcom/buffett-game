"""驗證：題庫答案重算、實戰索引一致性、練習題鍵、進出場圖的背離條件。用法：python3 tests/verify.py（需 playwright）"""
import http.server, json, os, sys, threading, functools
from playwright.sync_api import sync_playwright
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
class H(http.server.SimpleHTTPRequestHandler):
    log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()

# 重算每一題：用與出題相同的 SMA／狀態函式，對照題庫存的答案 r[5]
BANK = r"""async()=>{await need('I');const bad=[],cnt={};const add=(k,r,why)=>bad.push([k,r.slice(0,6),why]);
const chk=(ch,r,exp,note)=>{const k=ch+'/'+(r[2]??'');cnt[k]=(cnt[k]||0)+1;if(exp!==r[5])add(k,r,note+' exp='+exp)};
for(const ch of ['1','2','3','5','6']){for(const r of BK[ch]){const[x,k,sub,p1,p2,ans]=r;if(!S[x]||k<60||k>=S[x].cl.length){add(ch,r,'index out of range');continue}const s=pre(S[x]);
  try{const q=mkQ(ch,r);if(!q.t||!q.e)add(ch,r,'no t/e');if(q.o&&(ans<0||ans>=q.o.length))add(ch,r,'ans out of range')}catch(e){add(ch,r,'THROW '+e.message);continue}
  const c=s.cl[k],a=s.m20[k],b=s.m60[k],ap=s.m20[k-5],bp=s.m60[k-5];
  if(ch==='1'){if(sub===0)chk(ch,r,c>a?0:1,'');if(sub===1){const v=(a/ap-1)*100;chk(ch,r,v>.8?0:v<-.8?2:Math.abs(v)<=.25?1:-1,'v='+v.toFixed(3))}if(sub===2)chk(ch,r,a>b?0:1,'');if(sub===3)chk(ch,r,c>b?0:1,'')}
  if(ch==='2'&&sub===0){const[g,d]=crosses(s,k,8);chk(ch,r,g>0?0:d>0?1:2,'g'+g+'d'+d)}
  if(ch==='3')chk(ch,r,stt(c,a,b,ap,bp),'');
  if(ch==='6'){const[g,d]=crosses(s,k,40),n=g+d;if(sub===0)chk(ch,r,n>=3?3:n,'n'+n);else chk(ch,r,n<=1?0:n>=3?1:-1,'n'+n)}
  if(ch==='5'&&sub===0){const tg=Math.max(...s.h.slice(k-19,k+1)),rr=(tg-c)/(c-b);chk(ch,r,rr<1?0:rr<=2?1:2,'rr'+rr.toFixed(3))}
  if(ch==='5'&&sub!==0){const n=p1?60:20,[cap,rk]=p2,stop=Math.floor(s.cl.slice(k-n+1,k+1).reduce((u,v)=>u+v,0)/n),risk=Math.floor(cap*rk/100),sh=Math.floor(risk/((c-stop)/100));cnt['5/num']=(cnt['5/num']||0)+1;if(!(Math.abs(sh-ans)<=1))add('5/num',r,'sh='+sh)}
}}
for(const r of BK['7']){const k='7/'+r[3];cnt[k]=(cnt[k]||0)+1;let q;try{q=q7(r)}catch(e){add(k,r,'THROW '+e.message);continue}
  const m=q.e.match(/日線：(\S+)；1 小時：(\S+)；15 分：([^。<]+)/);if(!m){add(k,r,'no explain');continue}const st=[1,2,3].map(i=>SN.indexOf(m[i]));let exp;
  if(r[3]<3)exp=st[r[3]];else if(r[3]===3)exp=st[0]===st[1]&&st[0]===0?0:st[0]===st[1]&&st[0]===1?1:2;else exp=st.every(v=>v===0)?0:st.every(v=>v===1)?1:2;
  if(exp!==r[5])add(k,r,'exp='+exp+' st='+st)}
// 實戰索引：每筆 [盤中檔序, 日序] 都要對得到資料，且日線對應存在
let b8=0;for(const[ii,di]of BK['8']){const s=I[ii]&&ip(I[ii]);if(!s||di>=s.ud.length||!S[s.di]||dayCount(S[s.di],s.ud[di])<60)b8++}
if(b8)add('8',[0],'實戰索引壞掉 '+b8+' 筆');
return{cnt,bad,n8:BK['8'].length}}"""

# 練習題鍵：買第二個單元後，舊題仍「已答過」、新單元的題不被誤判；舊存檔鍵會遷移
DRILL = r"""()=>{const out=[],sr=COURSES.find(c=>c.id==='sr').parts.map(p=>p.id);
P.own={[sr[0]]:1};P.dq={sr0:1,sr1:1};const a=drillQs('sr').map(q=>[q.key,!!P.dq[q.key]]);P.own={[sr[0]]:1,[sr[1]]:1};const b=drillQs('sr').map(q=>[q.key,!!P.dq[q.key]]);
if(JSON.stringify(a)!==JSON.stringify([[sr[0]+'.0',true],[sr[0]+'.1',true]]))out.push('遷移後鍵錯誤 '+JSON.stringify(a));
if(JSON.stringify(b)!==JSON.stringify([[sr[0]+'.0',true],[sr[1]+'.0',false]]))out.push('買第二單元後判定錯位 '+JSON.stringify(b));
if(P.dq.sr0||P.dq.sr1)out.push('舊鍵未清除');return out}"""

# 圖解：MACD 背離圖必須真的背離（頂：價更高、DIF 更低；底相反），且有進場／停損／目標
FIGS = r"""()=>{const out=[],P_=COURSES.flatMap(c=>c.parts).find(p=>p.id==='macd1'),pg=P_.s.filter(x=>/背離：進場/.test(x.t||''));if(pg.length!==2)out.push('MACD 進出場頁數 '+pg.length);
for(const x of pg){const top=/頂/.test(x.t),f=x.f,l=f.l[0],d=f.sb.s[0].a,[a,pa,b,pb]=l;if(top?!(pb>pa&&d[b]<d[a]):!(pb<pa&&d[b]>d[a]))out.push(x.t+' 不是背離');if(!f.t||f.t.s2<0)out.push(x.t+' 沒有進場／目標');if(!/不適用/.test(x.b))out.push(x.t+' 缺不適用')}
for(const id of['kd1','rsi1']){const n=COURSES.flatMap(c=>c.parts).find(p=>p.id===id).s.filter(x=>/進出場/.test(x.t||''));if(!n.length)out.push(id+' 缺進出場圖');for(const x of n)if(!x.f.t||x.f.t.s2<0||!/不適用/.test(x.b))out.push(id+' 進出場圖不完整')}
return out}"""

# 角色：反派連到的課程要存在、5 名反派＋呆頭魚、內嵌 SVG 不含 id（多個並存不衝突）
CHARS_ = r"""()=>{const o=[];for(const v of VIL)if(!CBY[v[5]])o.push('課程不存在 '+v[5]);if(VIL.length!==5||!CAV.daitouyu)o.push('角色數量不對');if(Object.values(CAV).some(s=>/ id=|url\(#/.test(s)))o.push('SVG 含 id');
const r=vilHint({hold:0,wide:0,ed:0,run:0,th:.06,ap:.5});if(!/梭哈河馬/.test(r))o.push('提醒規則：大部位應指向梭哈河馬');if(!/凹凹熊/.test(vilHint({hold:1,run:0,th:.06,ed:0,ap:.05})))o.push('提醒規則：抱到到期應指向凹凹熊');return o}"""

# 遊戲層：獎盃、寶箱、買策略、蓋塔／升級／拆塔的錢、留本金、守島解鎖、島的出題規則
GAME = r"""async()=>{const o=[],eq=(a,b,m)=>JSON.stringify(a)===JSON.stringify(b)||o.push(m+' '+JSON.stringify(a)+' 應為 '+JSON.stringify(b));P.bst={n:5,R:7.26,w:3,l:2};P.bstc={n:1,R:-1.1,w:0,l:1};eq(cups(),62,'獎盃');eq(rank(),'看圖學徒','稱號');P.bst.R=-9;eq(cups(),0,'獎盃下限');
const l0=level().l;P.bst.n=500;if(!(level().l>l0)||level().p<0||level().p>=1)o.push('等級');P.dc={d:'2000-01-01',n:9,o:1};eq([dc().n,dc().o],[0,0],'寶箱換日');const w=P.w;A.chest();eq(P.w,w,'沒滿 3 題不能開');dc().n=3;A.chest();const g=OV.querySelector('.gt');g.click();g.click();eq(P.w,w+DC,'寶箱只給一次');ovx();A.chest();if(OV.classList.contains('on'))o.push('同一天可再開');
for(const c of COURSES)if(!ART[c.id]||!tier(c))o.push('缺卡面 '+c.id);P.own={};P.w=1e6;A.bp('kd1');eq([P.own.kd1,P.w,pow()],[1,1e6-prc(CBY.kd,PM.kd1),1.03],'購買');ovx();
delete P.isl;P.w=1e5;home();eq(isl().at,1,'舊存檔補島');A.bld('3,a');A.bld('3,b');eq([tws(),P.w],[[{p:3,t:'a',l:1}],8e4],'蓋塔不能疊');A.upg('3');eq([tws()[0].l,P.w],[2,5e4],'升級');A.bld('4,b');eq([tws().length,P.w],[2,1e4],'剛好留 1 萬');A.bld('0,a');eq(tws().length,2,'要留本金');A.sel('3');eq([tws().length,P.w],[1,1e4+4e4],'拆塔退八成');
P.isl={at:1,un:1,tw:{},wv:{1:4},nw:0};const T=PADS.map((q,i)=>({t:'adbacbdab'[i],l:3,x:q[0],z:q[1]})),run=(i,w,T)=>{const g=DF.create(i,w,T);while(!g.end&&g.t<300)DF.step(g,1/60);return g};const G1=run(1,5,T);eq(G1.end,1,'滿塔守住第 1 島');eq(run(1,5,T.slice(0,1).map(x=>({...x,l:1}))).end,-1,'一座塔守不住');eq(run(5,5,T).end,1,'滿塔守得住王城');
const m=P.w;home();defEnd({g:G1,i:1,w:5});eq([isl().un,wv(1),P.w-m,isl().nw],[2,5,15000,1],'解鎖');defEnd({g:G1,i:1,w:5});eq(P.w-m,15000,'獎勵只領一次');A.sail('4');eq(isl().at,1,'沒解鎖不能去');ovx();A.sail('2');eq(isl().at,2,'前往');
await need('I');P.isl.un=5;P.bm='tw';P.w=1e5;for(const at of[4,5]){P.isl.at=at;P.bcur=null;await A.prac();const c=P.bcur.c,h=await(await fetch('data/h/'+c.code+'.json')).json();ip(h);const D=h.D,x=dayCount(D,Math.floor(Date.parse(c.date)/864e5)),ch=Math.abs(D.cl[x-1]/D.cl[x-2]-1);if(!(ch>=.05))o.push('火山題前一天漲跌 '+ch);if(at===5)eq([P.bcur.ap,document.querySelector('#bap').disabled],[.02,true],'王城停損')}
P.isl.at=1;await A.prac();eq(P.bcur.is,1,'換島要換題');
A.mus();eq(P.nomu,1,'關音樂');A.mus();eq(P.nomu,0,'開音樂');
{const n=P.bst.n,t=()=>P.bcur.c.st||0;A.bnone();await A.bgo();const a=t();eq([P.bcur.no,P.bst.n-n,a>0,P.bcur.done],[1,1,true,true],'送出後走到結算那根');A.bmore();eq([P.bcur.done,P.bcur.no,t()],[false,1,a],'同一張圖繼續做');A.bnone();await A.bgo();eq([P.bcur.no,P.bst.n-n,t()>a],[2,1,true],'第二單只算同一題')}return o}"""

fails = []
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_context(viewport={'width': 390, 'height': 844}).new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html')
    r = pg.evaluate(BANK); print('題庫筆數', json.dumps(r['cnt'], ensure_ascii=False), '實戰', r['n8'])
    fails += [f'題庫 {x}' for x in r['bad'][:10]] + (['題庫錯誤共 %d 筆' % len(r['bad'])] if len(r['bad']) > 10 else [])
    fails += ['練習題 ' + x for x in pg.evaluate(DRILL)] + ['圖解 ' + x for x in pg.evaluate(FIGS)] + ['角色 ' + x for x in pg.evaluate(CHARS_)] + ['遊戲 ' + x for x in pg.evaluate(GAME)] + ['console ' + e for e in errs]
    b.close()
print('\n'.join(fails) or '全部通過'); sys.exit(1 if fails else 0)
