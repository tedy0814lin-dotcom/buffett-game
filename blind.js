// 實戰：盤感盲測式。停在盤中 → 三週期看圖 → 畫線/多框/空框 → 送出才掀開之後走勢
(()=>{
const TFS=['1D','1H','5m'],EMPTY=()=>({'1D':[],'1H':[],'5m':[]}),OPEN={'1D':[110,130],'1H':[110,130],'5m':[130,170]},SHOW={'1D':260,'1H':160,'5m':250},FD=10,FD1=30,FDX=250,CF=7,CFX=180;// 之後走勢：台股 FD 個交易日、加密前 CF 天用 5m、之後到 CFX 天用 1H（拉長才不會常常到期被強制平倉）
document.head.insertAdjacentHTML('beforeend',`<style>
#fg{flex:1;min-height:0;position:relative;touch-action:none;user-select:none;-webkit-user-select:none}#fg canvas{position:absolute;inset:0;width:100%;height:100%;border:0;border-radius:0}
.bh{display:flex;align-items:center;gap:5px;padding:5px 8px;font-size:12px;white-space:nowrap;flex-wrap:wrap;row-gap:4px}.bh b{font-size:15px}.bh .sp{flex:1}
.bh button,.btb button{padding:5px 10px;font-size:12px;border-width:2px;box-shadow:2px 2px 0 #0d0f1a;flex:none;min-width:34px}.btb{display:flex;gap:4px;overflow-x:auto;padding:2px 6px 4px;white-space:nowrap;align-items:center}
.btb button.on,.bh button.on{background:var(--ac);color:var(--pt)}.bf{height:3.6em;overflow:hidden;padding:4px 8px;font-size:12px;line-height:1.5;display:flex;gap:8px;align-items:center;justify-content:space-between}.bf .t{flex:1}
.bh select{flex:none;width:auto;background:var(--s1);color:var(--tx);border:2px solid #e5e7eb;box-shadow:2px 2px 0 #0d0f1a;font:inherit;padding:5px 2px}#st .u,#bi b.u{color:#00e676}#st .d,#bi b.d{color:#ff9f1c}#bi small.mut{color:#38bdf8;font-weight:700;font-size:12px}@media (max-width:640px){.bf{height:auto;min-height:3.6em;flex-wrap:wrap}.btb{flex-wrap:wrap;overflow:visible;row-gap:4px}.btb button{padding:4px 7px;font-size:11px;min-width:0}.bh{font-size:11px}.bh b{font-size:13px}}.rvi{display:flex;justify-content:space-between;align-items:center;width:100%;text-align:left;margin:0 0 6px;padding:10px 12px}.rvi span{display:flex;flex-direction:column;gap:2px}.rvi span:last-child{align-items:flex-end}.rvi small{font-size:11px;opacity:.8}.rvi .u{color:#00e676}.rvi .d{color:#ff9f1c}.zm{position:absolute;right:62px;bottom:8px;display:flex;gap:6px;z-index:2}.zm button{width:34px;height:34px;padding:0}
</style>`);
let ST={n:0,R:0,w:0,l:0},B=null,cv,cx,GX,drag=null,pinch=null,raf=0;const ptr=new Map();
const wallet=()=>G.prac?P.w:G.eq,money=v=>(v>=0?'+':'−')+NT(Math.abs(v));
// ---- 加密：K線即時抓幣安公開資料（歷史不變），題目只存 {sym,cutT}，回顧時重抓；與台股各自一套題目/統計/回顧，資金共用 ----
let M='tw';const RU=()=>G&&G.prac&&!(B&&B.rv)?rule():{},CR=()=>M==='cr',X=()=>CR()?32:1,KEY=()=>CR()?{st:'bstc',cur:'bcurc',h:'gs2hc'}:{st:'bst',cur:'bcur',h:'gs2h'},dp=v=>v.toFixed(B&&B.c&&B.c.dp||2);
const CU='#3b6ef5',CD='#b5b5b5';const EMAS=[[12,'#e8457c'],[45,'#1fa971'],[144,'#f26b1d'],[169,'#e0561a'],[288,'#e3a52b'],[338,'#c98a12']];
const COINS=[['BTC',1502928e6],['ETH',1502928e6],['BNB',1509926.4e6],['SOL',1597104e6],['XRP',1525392e6],['DOGE',1562284.8e6],['ADA',1523923.2e6],['AVAX',1600732.8e6],['LINK',1547596.8e6],['LTC',1513123.2e6],['TRX',1528675.2e6],['DOT',1597708.8e6],['BCH',1574899.2e6],['ATOM',1556496e6],['NEAR',1602633.6e6],['UNI',1600300.8e6],['AAVE',1602720e6],['ETC',1528761.6e6],['XLM',1527724.8e6],['HBAR',1569715.2e6],['SUI',1683072e6],['INJ',1603238.4e6],['OP',1654041.6e6]];
// 任何一份卡住整頁就會一直轉：每份 5 秒沒好就換主機同時再抓，誰先到用誰；20 秒都不行丟 1（連不上）
async function kl(sym,iv,q){let ok=0;const w=s=>new Promise(r=>setTimeout(r,s*1e3)),one=async([s,h])=>{await w(s);if(ok)throw 0;const r=await fetch(`https://${h}/api/v3/klines?symbol=${sym}USDT&interval=${iv}&${q}`,{signal:AbortSignal.timeout?.((20-s)*1e3)});if(!r.ok)throw 0;return(await r.json()).map(k=>[k[0],+k[1],+k[2],+k[3],+k[4],+k[5]])};
  try{const d=await Promise.any([[0,'data-api.binance.vision'],[5,'api.binance.com'],[10,'data-api.binance.vision']].map(one));ok=1;const e=$('#crn');if(e)e.textContent=Math.min(+e.dataset.m,+e.textContent+1);return d}catch(e){throw 1}}
// h4：加密的第一個週期用 4H；以前存的題目沒有 h4，照舊抓日 K（不然畫過的線會對不上）
async function buildCr(sym,cutT,h4=1){
  if(!sym){const R=RU(),Cs=R.cr?COINS.slice(0,2):COINS,c=Cs[Math.floor(Math.random()*Cs.length)],lo=c[1]+420*864e5,hi=Date.now()-(CFX+2)*864e5;sym=c[0];let a=lo,z=hi;
    // 火山、王城：先抓日 K，挑前一天漲跌 8% 以上的日子
    if(R.big){const d=(await kl(sym,'1d',`endTime=${Math.floor(lo+Math.random()*(hi-lo))}&limit=1000`)).filter(x=>x[0]>lo&&Math.abs(x[4]/x[1]-1)>=.08);if(d.length){a=d[Math.floor(Math.random()*d.length)][0]+864e5;z=a+72e6}}
    cutT=Math.floor((a+Math.random()*(z-a))/3e5)*3e5}
  const H=36e5,D=864e5,BD=h4?4*H:D,bn=h4?CF*6:CF,h0=Math.floor(cutT/H)*H,d0=Math.floor(cutT/BD)*BD,row=x=>x.slice(1);
  const mg=(...a)=>[...new Map(a.flat().map(x=>[x[0],x])).values()].sort((x,y)=>x[0]-y[0]);
  const he=Math.ceil((cutT+CF*D+1)/H)*H,nh=Math.ceil(CFX*24/1000),[d0s,h0s,p]=await Promise.all([kl(sym,h4?'4h':'1d',`endTime=${d0+bn*BD}&limit=${796+bn}`),kl(sym,'1h',`endTime=${h0+CF*24*H}&limit=${800+CF*24}`),kl(sym,'5m',`endTime=${cutT}&limit=800`)]);
  const far9=()=>Promise.all([h4?[]:kl(sym,'1d',`startTime=${d0}&limit=${CFX+1}`),...Array.from({length:nh},(_,i)=>kl(sym,'1h',`startTime=${h0+i*1000*H}&limit=1000`)),...Array.from({length:Math.ceil(CF*288/1000)},(_,i)=>kl(sym,'5m',`startTime=${cutT+3e5+i*3e8}&limit=1000`))]);
  const di=d0s.findIndex(x=>x[0]===d0),hi=h0s.findIndex(x=>x[0]===h0);
  if(p.length<300||p.at(-1)[0]!==cutT||di<0||hi<0)throw 0;
  const agg=s=>{const r=p.filter(x=>x[0]>=s);return[r[0][1],Math.max(...r.map(x=>x[2])),Math.min(...r.map(x=>x[3])),r.at(-1)[4],r.reduce((a,x)=>a+x[5],0)]},
    iso=new Date(cutT+8*H).toISOString(),p0=p.at(-1)[4],ref={name:sym,code:'USDT',sym,cutT,h4,date:iso.slice(0,10),tm:iso.slice(11,16)};
  const c={...ref,ref,dp:p0>=100?2:p0>=10?3:p0>=1?4:5,live:{'1D':d0s.slice(0,di).map(row).concat([agg(d0)]),'1H':h0s.slice(0,hi).map(row).concat([agg(h0)]),'5m':p.map(row)},L:{'1D':di+1,'1H':hi+1,'5m':p.length},fd:[],last0:p0,d0:d0/D};
  // c.rdy：後面走勢的載入（好了變 0，成功得 1）；失敗記在 c.bad（1 連不上、0 資料不完整），再呼叫 c.more() 可重抓
  c.more=()=>c.rdy=far9().then(([dx,...xs])=>{const d=mg(d0s,dx),h=mg(h0s,...xs.slice(0,nh)).filter(x=>x[0]<=h0+CFX*D),f=mg(...xs.slice(nh)).filter(x=>x[0]<he);if(f.length<CF*260||f[0][0]-cutT>9e5)throw 0;
    const q=h.filter(x=>x[0]>=d0);c.full={'1D':h4?d0s.slice(0,di).map(row).concat(aggRows(q.map(row),q.map(x=>Math.floor(x[0]/BD)))):d.map(row),'1H':h.map(row),'5m':p.concat(f).map(row)};c.f5=f.concat(h.filter(x=>x[0]>=he)).map(row);c.n5=f.length;c.rdy=0;return 1}).catch(e=>{c.bad=e===1?1:0;c.rdy=0;return 0});
  c.more();return c}
// 要用到後面走勢時（下一根、送出）先等它載好
async function fut(){const c=B.c;if(c.f5||!c.more)return 1;toast('後面的 K 線還在載入…',9e3);const ok=await(c.rdy||c.more());toast(ok?'載好了':c.bad?'連不上幣安，請再按一次':'這題資料不完整，換一題');if(B?.c!==c)return 0;if(!ok&&!c.bad)start();return ok}
// 玩這題時先把下一題抓好，按下一題就不用等
let NX=0,NXI=0;const warm=async c=>{await c.rdy;if(NXI!==isl().at)NX=0;if(!NX&&c.f5&&(NXI=isl().at))NX=(async()=>{for(let i=0;i<3;i++)try{const n=await buildCr();if(await n.rdy)return n}catch(e){if(e===1)break}return 0})()};
const LOAD=m=>'<div class="card" id="crl" style="margin:40px 12px;text-align:center"><div class="fl">'+dty()+'</div>載入幣安歷史K線… <b id="crn" data-m="'+m+'">0</b>/'+m+'</div><div class="row"><button data-a="bretry">太久了，重新抓</button><button data-a="bm" data-v="tw">改玩台股</button></div>',
  fail=()=>{document.body.classList.remove('bare','bt');view(`<div class="card">連不上幣安資料（網路或地區限制），請稍後再試。</div><div class="row"><button class="p" data-a="bretry">重試</button><button data-a="bm" data-v="tw">改玩台股</button><button data-a="home">返回</button></div>`)};
const hyd0=async(c,all)=>c.sym?crc(c.sym,c.cutT,all,c.h4||0):c.h1?(r=>r&&r.last0===c.last0?r:0)(build1(c,await getH(c.code).catch(()=>null)||{ud:[]})):c.ii!=null?(r=>r&&r.last0===c.last0?r:0)(build(c)):c,hyd=async(c,all)=>{const r=await hyd0(c,all||c.st);if(r&&r.f5)for(let i=0;i<(c.st||0);i++)stp(r);return r};
// 下一根：把未來第一根 5m 搬進目前看得到的資料，1H／1D 的最後一根合併或新開一根
// 下一根 5m 會不會開新的 1H／1D（不消耗資料）
const nb=c=>{if(c.fm==null){const t=(c.t??c.cutT)+3e5;return{'5m':1,'1H':t%36e5===0,'1D':t%(c.h4?144e5:864e5)===0}}const d=c.fd[0]!==c.d0;return{'5m':1,'1H':c.h1||d||Math.floor(c.fm[0]/60)!==Math.floor(c.m0/60),'1D':d}};
// 加密前 7 天一步 5m，n5 用完後一步 1H
function stp(c){const hr=c.n5===0;if(c.f5.length<=(c.h1?2:12))return 0;if(c.n5)c.n5--;const b=c.f5.shift(),cr=c.fm==null;let nh,nd;
  if(cr){c.t=(c.t??c.cutT)+3e5;nh=c.t%36e5===0;nd=c.t%(c.h4?144e5:864e5)===0;if(hr)c.t+=33e5}else{const m=c.fm.shift(),d=c.fd.shift();nd=d!==c.d0;nh=c.h1||nd||Math.floor(m/60)!==Math.floor(c.m0/60);c.m0=m;c.d0=d}
  if(!c.h1&&!hr){c.L['5m']++;c.live['5m'].push(b)}for(const[v,n]of[['1H',nh],['1D',nd]]){const r=c.live[v];if(n){r.push(b.slice());c.L[v]++}else{const x=r[r.length-1]=r[r.length-1].slice();x[1]=Math.max(x[1],b[1]);x[2]=Math.min(x[2],b[2]);x[3]=b[3];x[4]+=b[4]}}
  c.last0=b[3];if(c.ref)c.ref.st=(c.ref.st||0)+1;return 1}// 題目只存參照，打開時重建（舊格式整包存的原樣用）
async function crc(sym,cutT,all,h4){view(LOAD(all?11:3));document.body.classList.remove('bare','bt');if(!sym&&NX&&NXI===isl().at&&G.prac){const q=NX;NX=0;const c=await q;if(!$('#crl'))return 0;if(c)return c}
  for(let i=0;i<3;i++){const n=$('#crn');if(n)n.textContent=0;try{const c=await buildCr(sym,cutT,h4);if(all&&!await c.rdy)throw c.bad;return $('#crl')?c:0}catch(e){if(!$('#crl'))return 0;if(e===1)break}}fail();return 0}
function aggRows(rows,keys){const out=[];let last=null;for(let i=0;i<rows.length;i++){const r=rows[i];if(keys[i]!==last){out.push(r.slice());last=keys[i]}else{const o=out[out.length-1];if(r[1]>o[1])o[1]=r[1];if(r[2]<o[2])o[2]=r[2];o[3]=r[3];o[4]+=r[4]}}return out}
// 避免重複：最近出過的日期（同一天各股走勢常很像）和股票先不出，試不到才放寬
const SEEN=()=>{try{return JSON.parse(localStorage.gsSeen||'{"d":[],"s":[]}')}catch(e){return{d:[],s:[]}}};
// 台股出題：434 檔，每檔一個檔案（近 2 年 1H＋10 年日 K），出題時才下載那一檔；那天若在 5m 資料範圍內就出 5m 題
let HIX;const HC={};
const getH=async c=>HC[c]||(HC[c]=fetch('data/h/'+c+'.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(x=>{ip(x);return x}).catch(e=>{delete HC[c];throw e}));
async function pickTW(){if(!HIX)HIX=await (await fetch('data/h/index.json')).json();const sn=SEEN(),big=RU().big;
  for(let n=0;n<40;n++){const[code]=HIX[Math.floor(Math.random()*HIX.length)];if(n<30&&sn.s.includes(code))continue;
    let h;try{h=await getH(code)}catch(e){continue}
    for(let m=0;m<(big?250:20);m++){const nd=h.ud.length,dj=60+Math.floor(Math.random()*(nd-FD1-61)),day=h.ud[dj];if(m<15&&sn.d.includes(day))continue;if(big){const x=dayCount(h.D,day);if(!(x>1&&Math.abs(h.D.cl[x-1]/h.D.cl[x-2]-1)>=.05))continue}
      const ii=I.findIndex(x=>x.c===code),s=ii>=0?ip(I[ii]):null,k=s?s.ud.indexOf(day):-1;
      const c=k>=20&&k<s.ud.length-FD?build({ii,dj:k,co:-1}):build1({code,dj,co:-1},h);if(!c)continue;
      sn.d=[day,...sn.d].slice(0,300);sn.s=[code,...sn.s].slice(0,Math.floor(HIX.length*.6));try{localStorage.gsSeen=JSON.stringify(sn)}catch(e){}return c}}return null}
function build1(sp,s){const nd=s.ud.length,dj=sp.dj;if(dj<1||dj+FD1>=nd)return null;
  const end=k=>k+1<nd?s.dstart[s.ud[k+1]]:s.t.length,a=s.dstart[s.ud[dj]],len=end(dj)-a;if(len<2)return null;
  const co=sp.co>=0?sp.co:Math.floor(Math.random()*(len-1)),cut=a+co,fEnd=end(Math.min(nd-1,dj+FDX)),h0=Math.max(0,cut-800),row=i=>[s.o[i]/100,s.h[i]/100,s.l[i]/100,s.cl[i]/100,s.v[i]];
  const rh=[];for(let i=h0;i<fEnd;i++)rh.push(row(i));const LH=cut-h0+1;
  const D=s.D,day=s.ud[dj],dh=dayCount(D,day),Dr=i=>[D.o[i]/100,D.h[i]/100,D.l[i]/100,D.cl[i]/100,D.v[i]];if(dh<60||D.t[dh]!==day)return null;
  const hist=[];for(let i=Math.max(0,dh-180);i<dh;i++)hist.push(Dr(i));
  let hi=-1e9,lo=1e9,sv=0,tv=0;for(let i=a;i<=cut;i++){hi=Math.max(hi,s.h[i]/100);lo=Math.min(lo,s.l[i]/100);sv+=s.v[i]}for(let i=a;i<end(dj);i++)tv+=s.v[i];
  const liveD=hist.concat([[s.o[a]/100,hi,lo,s.cl[cut]/100,D.v[dh]*sv/(tv||1)]]),fullD=hist.slice();
  for(let k=dj;k<=Math.min(nd-1,dj+FDX);k++){const ix=dayCount(D,s.ud[k]);if(D.t[ix]===s.ud[k])fullD.push(Dr(ix))}
  const f=[],fd=[],fm=[];for(let i=cut+1;i<fEnd;i++){f.push(row(i));fd.push(s.day[i]);fm.push(s.mod[i])}
  const r={h1:1,name:s.n,code:s.c,date:new Date(day*864e5).toISOString().slice(0,10),tm:String(Math.floor(s.mod[cut]/60)+1).padStart(2,'0')+':00',
    live:{'1D':liveD,'1H':rh.slice(0,LH),'5m':[]},full:{'1D':fullD,'1H':rh,'5m':[]},L:{'1D':liveD.length,'1H':LH,'5m':0},f5:f,fd,fm,m0:s.mod[cut],last0:s.cl[cut]/100,d0:day};
  r.ref={h1:1,dj,co,name:r.name,code:r.code,date:r.date,tm:r.tm,last0:r.last0};return r}
function build(sp){const sn=SEEN();for(let n=0;n<(sp?1:200);n++){
  const ii=sp?sp.ii:Math.floor(Math.random()*I.length),s=ip(I[ii]),nd=s.ud.length;if(nd<FD+30)continue;
  const dj=sp?sp.dj:20+Math.floor(Math.random()*(nd-FD-20));if(!sp&&n<150&&(sn.d.includes(s.ud[dj])||(n<100&&sn.s.includes(ii))))continue;
  const end=k=>k+1<nd?s.dstart[s.ud[k+1]]:s.t.length,a=s.dstart[s.ud[dj]],len=end(dj)-a;if(len<30)continue;
  const co=sp&&sp.co>=0?sp.co:Math.floor(Math.random()*Math.min(44,len-8)),cut=a+6+co,fEnd=end(dj+FD),i0=Math.max(0,cut-359),row=i=>[s.o[i]/100,s.h[i]/100,s.l[i]/100,s.cl[i]/100,s.v[i]];
  const r5=[];for(let i=i0;i<fEnd;i++)r5.push(row(i));const L5=cut-i0+1;
  const h0=Math.max(0,cut-1300),rh=[],kh=[];for(let i=h0;i<fEnd;i++){rh.push(row(i));kh.push(s.day[i]*100+Math.floor(s.mod[i]/60))}
  const fullH=aggRows(rh,kh),liveH=aggRows(rh.slice(0,cut-h0+1),kh.slice(0,cut-h0+1));
  const D=S[s.di],day=s.ud[dj],dh=dayCount(D,day),Dr=i=>[D.o[i]/100,D.h[i]/100,D.l[i]/100,D.cl[i]/100,D.v[i]];if(dh<60)continue;
  const hist=[];for(let i=Math.max(0,dh-180);i<dh;i++)hist.push(Dr(i));
  let hi=-1e9,lo=1e9,sv=0,tv=0;for(let i=a;i<=cut;i++){hi=Math.max(hi,s.h[i]/100);lo=Math.min(lo,s.l[i]/100);sv+=s.v[i]}for(let i=a;i<end(dj);i++)tv+=s.v[i];
  const dv=D.t[dh]===day?D.v[dh]:tv*2,liveD=hist.concat([[s.o[a]/100,hi,lo,s.cl[cut]/100,dv*sv/(tv||1)]]),fullD=hist.slice();
  for(let k=dj;k<=dj+FD;k++){const dd=s.ud[k],ix=dayCount(D,dd);if(D.t[ix]===dd)fullD.push(Dr(ix));else{let o,h=-1e9,l=1e9,c,v=0;for(let i=s.dstart[dd];i<end(k);i++){if(o==null)o=s.o[i]/100;h=Math.max(h,s.h[i]/100);l=Math.min(l,s.l[i]/100);c=s.cl[i]/100;v+=s.v[i]*2}fullD.push([o,h,l,c,v])}}
  const f=[],fd=[];const fm=[];for(let i=cut+1;i<fEnd;i++){f.push(row(i));fd.push(s.day[i]);fm.push(s.mod[i])}
  const r={name:s.n,code:s.c,date:new Date(s.ud[dj]*864e5).toISOString().slice(0,10),tm:String(Math.floor(s.mod[cut]/60)).padStart(2,'0')+':'+String(s.mod[cut]%60).padStart(2,'0'),
    live:{'1D':liveD,'1H':liveH,'5m':r5.slice(0,L5)},full:{'1D':fullD,'1H':fullH,'5m':r5},L:{'1D':liveD.length,'1H':liveH.length,'5m':L5},f5:f,fd,fm,m0:s.mod[cut],last0:s.cl[cut]/100,d0:s.day[cut]};r.ref={ii,dj,co,name:r.name,code:r.code,date:r.date,tm:r.tm,last0:r.last0};if(!sp){sn.d=[s.ud[dj],...sn.d].slice(0,Math.max(3,Math.floor((nd-FD-20)*.7)));sn.s=[ii,...sn.s].slice(0,Math.floor(I.length*.6));try{localStorage.gsSeen=JSON.stringify(sn)}catch(e){}}return r}
  return null}
// 送出後圖只走到出場那根（L0＝送出時的根數），後面還蓋著，可以繼續做；按「看後面」或回顧才整張掀開
const bars=(v=B.view)=>B.rv||B.all?B.c.full[v]:B.c.live[v],liveN=(v=B.view)=>(B.L0||B.c.L)[v],D=()=>B.dr[B.view];
// 股數＝打到停損時虧掉本金的 ap%（多單平分）；不限部位大小（遊戲當作可融資），跳空可能虧超過設定
const qty=(e,s,n)=>{const q=wallet()*B.ap/n/(Math.abs(e-s)||1e9)/X();return CR()?q:Math.floor(q)};
const ps=()=>TFS.flatMap(v=>B.dr[v].filter(d=>d.k==='L'||d.k==='S'));
// 實戰進度存檔：統計與目前這題（含畫線、是否已送出），退出再進來接著做
// 回顧：每題送出後存進 gs2h（最多 500 題，超過容量就丟最舊）
const hist=()=>{try{return JSON.parse(localStorage[KEY().h]||'[]')}catch(e){return[]}};
function hpush(){const h=hist(),{c,dr,res,ap,none}=B;h.unshift({c:c.ref||c,dr,res,ap,none,g:G.prac?'實戰':'股神挑戰',t:Date.now()});h.length=Math.min(h.length,500);while(h.length){try{localStorage[KEY().h]=JSON.stringify(h);break}catch(e){h.pop()}}}
function keep(){if(!G||!G.prac||!B||B.rv)return;const{c,dr,done,res,none,ap,mk,view,win,L0,all,no}=B,k=KEY();P[k.st]=ST;if(!rule().cr)P.bm=M;P[k.cur]={c:c.ref||c,dr,done,res,none,ap,mk,view,win,L0,all,no,is:isl().at};try{save()}catch(e){delete P[k.cur];save()}}
async function start(){const c=CR()?await crc():G.prac?await pickTW():build();if(!c)return CR()?0:toast('資料不足，請稍後再試');B={c,mk:1,view:'1D',dr:EMPTY(),win:{},sel:-1,tool:'move',pend:null,done:false,none:false,ap:RU().cap||B?.ap||.1,sub:''};open0();if(CR())warm(c)}
function open0(){const z=Math.max(.45,Math.min(1,innerWidth/900));for(const v of TFS)B.win[v]={s:Math.max(0,B.c.L[v]-OPEN[v][0]*z),n:OPEN[v][1]*z};keep();render()}
function render(){const f=!G.prac,vs=wallet();
  const tb=(k,t,c='')=>`<button data-a="bt" data-v="${k}" id="t${k}" class="${c}">${t}</button>`;
  view(`<div id="bw"><div class="tp"><div class="bh"><button class="xx" data-a="home" aria-label="離開">✕</button>${!G.prac||B.rv?'':'<button data-a="bm" data-v="tw" id="mtw">台股</button><button data-a="bm" data-v="cr" id="mcr">加密</button>'}<b id="qn">${B.rv?`回顧 ${B.rv}`:f?`第 ${G.n+1}/${NB} 題`:''}</b><button data-a="brv">回顧</button><span id="st"></span></div>
<div class="bk"><select id="bap" aria-label="停損佔本金" onchange="A.bap(this.value)">${[100,50,25,20,10,5,2].map(v=>`<option value="${v/100}" style="color:${v>=25?'#d08a80':v>=10?'#d2ad62':'#7fb394'}">停損＝本金 ${v}%</option>`).join('')}</select><button data-a="bnx" id="bnx">下一根 ▶</button><button data-a="bnone" id="bno">不做</button><button class="p" data-a="bgo" id="bgo">送出</button></div>
<div class="btb">${TFS.map(v=>`<button data-a="bv" data-v="${v}" id="v${v}">${{'1D':B.c.h4?'4H':'日','1H':'1H','5m':'5m'}[v]}</button>`).join('')}<i class="gp"></i>${[['move','移動'],['line','／'],['h','─'],['rect','▭'],['vp','量分布']].map(([k,t])=>tb(k,t)).join('')}</div>
<div class="btb">${tb('L','做多','up')}${tb('S','做空','dn')}<i class="gp"></i><button data-a="bmk" data-v="1" id="mk1">市價</button><button data-a="bmk" data-v="0" id="mk0">限價</button><i class="gp"></i><button data-a="bdel" title="刪掉選到的">刪</button><button data-a="bclr" title="清掉這個週期全部">清</button><button data-a="bsub" id="bsb">副圖</button></div></div>
<div id="fg"><canvas id="cv"></canvas><div class="zm"><button data-a="bz" data-v="1" aria-label="縮小">−</button><button data-a="bz" data-v="-1" aria-label="放大">＋</button></div></div><div class="bf"><div class="t" id="bi"></div></div></div>`);
  document.body.classList.add('bare','bt');cv=$('#cv');cx=cv.getContext('2d');RO.disconnect();RO.observe($('#fg'));bind();ui();draw()}
function stat(){const t=ST.w+ST.l,el=$('#st');if(el)el.innerHTML=`<span class="wr">勝率 ${t?Math.round(ST.w/t*100):0}%<br>${ST.w}勝${ST.l}敗</span><span class="wr"><b class="${ST.R>=0?'u':'d'}">${ST.R>=0?'+':'−'}${Math.abs(ST.R).toFixed(1)}R</b><br><b>${wallet()>=1e6?NT(wallet()/1e4)+'萬':NT(wallet())}</b></span>`}
function ui(){stat();const d=B.done;if(G.prac&&!B.rv){const n=(B.no||0)+(d?0:1);$('#qn').innerHTML=`第 ${ST.n+(B.no?0:1)} 題${n>1?`<small>第 ${n} 單</small>`:''}`}$('#bw').classList.toggle('dn',d);{const t=$('#mtw');if(t){t.classList.toggle('on',!CR());$('#mcr').classList.toggle('on',CR())}}$('#bap').value=B.ap;$('#bap').style.color=B.ap>=.25?'#d08a80':B.ap>=.1?'#d2ad62':'#7fb394';$('#bap').disabled=d||!!RU().cap;$('#bno').classList.toggle('on',B.none);$('#bno').disabled=d;$('#bnx').disabled=d;$('#bnx').style.display=d?'none':'';$('#bgo').disabled=d||!(B.none||ps().length);$('#bgo').style.display=d?'none':'';
  for(const v of TFS)$('#v'+v).classList.toggle('on',B.view===v);$('#v5m').style.display=no5()?'none':'';for(const t of['move','line','h','rect','L','S','vp'])$('#t'+t).classList.toggle('on',B.tool===t);{const sd=D()[B.sel],m=sd&&(sd.k==='L'||sd.k==='S')?sd.m?1:0:B.mk;$('#mk1').classList.toggle('on',m===1);$('#mk0').classList.toggle('on',m===0)}$('#bsb').textContent='副圖'+({kd:' KD',macd:' MACD',rsi:' RSI'}[B.sub]||'');info()}
function info(){const a=ps(),sd=D()[B.sel],p=sd&&(sd.k==='L'||sd.k==='S')?sd:a[a.length-1],el=$('#bi');if(B.done){const r=B.res,one=q=>q.R==null?'限價沒成交':`${q.k==='L'?'做多':'做空'} ${q.status} ${q.R>=0?'+':''}${q.R.toFixed(2)}R`;el.innerHTML=(r.status==='不做'?`你選擇不做。之後 ${CR()?CF+' 天':FD+' 個交易日'}收盤 ${r.move>=0?'+':''}${r.move.toFixed(2)}%`:`<b class="${r.money>=0?'u':'d'}">${r.list.map(one).join('；')}${r.list.some(q=>q.R!=null)?'　NT$ '+money(r.money):''}</b>`)+`　<small class="mut">${B.c.name} ${B.c.code}　${B.c.date}</small> ${B.rv?'<button class="p" data-a="brv">返回列表</button>':`${more()?'<span class="ax"><button class="p" data-a="bmore">繼續做這張</button><button data-a="ball">看後面</button><button data-a="bnext">下一題</button></span>':`<button class="p" data-a="bnext">${!G.prac&&G.n>=NB?'看總結':'下一題'}</button>`}`}`;return}
  if(B.none){el.textContent='這題不做（按送出看之後走勢）';return}
  if(!p){el.textContent='';return}
  const sh=qty(p.e,p.s,a.length),ls=sh*X()*Math.abs(p.e-p.s),gn=sh*X()*Math.abs(p.t-p.e);
  el.innerHTML=`${p.k==='L'?'做多':'做空'} 約 ${CR()?+sh.toPrecision(3)+' '+B.c.sym:NT(sh)+' 股'}${a.length>1?`（共 ${a.length} 單，風險平分）`:''}<br>停損 <span class="d">−${NT(ls)}</span><br>止盈 <span class="u">+${NT(gn)}</span>`}
const RO=new ResizeObserver(()=>draw());
function draw(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;paint()})}
function paint(){if(!B||!cv||!cv.isConnected)return;const W=cv.clientWidth,H=cv.clientHeight,dpr=devicePixelRatio||1;if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}cx.setTransform(dpr,0,0,dpr,0,0);
  const cs=getComputedStyle(document.body),bg=cs.getPropertyValue('--cv').trim()||'#0f1316';cx.fillStyle=bg;cx.fillRect(0,0,W,H);
  const Bs=bars(),w=B.win[B.view],L=liveN(),pad=56,top=18,vh=H*.11,
    ck=B.view+'|'+B.sub+'|'+B.done+!!B.all+'|'+L,CC=(B.ch=B.ch||{})[ck]||(B.ch[ck]=(()=>{const F={o:Bs.slice(0,L).map(r=>r[0]),h:Bs.slice(0,L).map(r=>r[1]),l:Bs.slice(0,L).map(r=>r[2]),c:Bs.slice(0,L).map(r=>r[3])};globalThis.__sub=B.sub;const ma=n=>{const a=new Float64Array(Bs.length).fill(NaN);let s=0;for(let k=0;k<Bs.length;k++){s+=Bs[k][3];if(k>=n)s-=Bs[k-n][3];if(k>=n-1)a[k]=s/n}return a};const ema=n=>{const a=new Float64Array(Bs.length),k=2/(n+1);let e=Bs[0][3];for(let i=0;i<Bs.length;i++){e=i?e+(Bs[i][3]-e)*k:e;a[i]=e}return a};return{T:tools(F,L),ls:CR()?EMAS.map(([n,c])=>[ema(n),c]):[[ma(20),C20],[ma(60),C60]]}})()),T=CC.T,sbH=T.sub?H*.2:0,bot=vh+8+sbH,cw=(W-pad)/w.n;
  const a0=Math.max(0,Math.floor(w.s)),aE=Math.min(Bs.length,Math.ceil(w.s+w.n)),pg=B.an?Math.min(1,(performance.now()-B.an.t)/B.an.d):1,a1=pg<1&&aE>L?Math.max(a0,Math.ceil(L+(aE-L)*pg)):aE;let lo=1e15,hi=-1e15,vmax=0;
  for(let k=a0;k<aE;k++){lo=Math.min(lo,Bs[k][2]);hi=Math.max(hi,Bs[k][1]);vmax=Math.max(vmax,Bs[k][4])}if(!isFinite(lo)){lo=90;hi=110}const m=(hi-lo)*.08;lo-=m;hi+=m;
  const X=k=>(k-w.s+.5)*cw,Y=p=>top+(hi-p)/(hi-lo)*(H-top-bot),K=x=>x/cw+w.s-.5,P=y=>hi-(y-top)/(H-top-bot)*(hi-lo);GX={X,Y,K,P,W,H,pad,cw};
  cx.font='11px system-ui';cx.lineWidth=1;cx.textAlign='left';
  for(let k=0;k<=6;k++){const p=lo+(hi-lo)*k/6,y=Y(p);cx.strokeStyle='rgba(120,130,150,.18)';cx.beginPath();cx.moveTo(0,y);cx.lineTo(W-pad,y);cx.stroke();cx.fillStyle='#8b95a7';cx.fillText(dp(p),W-pad+4,y+4)}
  if(B.done||true){const x=X(L-.5);if(Bs.length>L){cx.fillStyle='rgba(245,158,11,.07)';cx.fillRect(x,0,X(Bs.length-.5)-x,H)}cx.strokeStyle=Bs.length>L?'#c8953f':'rgba(255,255,255,.2)';cx.setLineDash([4,4]);cx.beginPath();cx.moveTo(x,0);cx.lineTo(x,H);cx.stroke();cx.setLineDash([])}
  for(const z of T.zones||[]){const x0=X(z.i0)-cw/2,x1=X(Math.min(z.i1,L-1))+cw/2;cx.fillStyle=z.c;cx.fillRect(x0,Y(z.hi),x1-x0,Math.max(2,Y(z.lo)-Y(z.hi)));cx.fillStyle='#e5e7eb';cx.fillText(z.t||'',x0+3,Y(z.hi)+9)}
  for(let k=a0;k<a1;k++){const b=Bs[k],x=X(k),up=b[3]>=b[0],f=k>=L,col=(up?(CR()?CU:UP):(CR()?CD:DN))+(f?'88':'');cx.strokeStyle=cx.fillStyle=col;cx.beginPath();cx.moveTo(x,Y(b[1]));cx.lineTo(x,Y(b[2]));cx.stroke();
    cx.fillRect(x-Math.max(.5,cw*.36),Math.min(Y(b[0]),Y(b[3])),Math.max(1,cw*.72),Math.max(1,Math.abs(Y(b[0])-Y(b[3]))));cx.fillStyle=(up?(CR()?CU:UP):(CR()?CD:DN))+'55';const vv=vmax?b[4]/vmax*(vh-4):0;cx.fillRect(x-Math.max(.5,cw*.36),H-vv,Math.max(1,cw*.72),vv)}
  cx.save();cx.beginPath();cx.rect(0,0,W-pad,H);cx.clip();cx.lineWidth=1.5;
  if(!(RU().noma&&!B.done))for(const[a,col]of CC.ls){cx.strokeStyle=col;cx.beginPath();let on=0;for(let k=a0;k<a1;k++){if(!isFinite(a[k]))continue;const x=X(k),y=Y(a[k]);on?cx.lineTo(x,y):cx.moveTo(x,y);on=1}cx.stroke()}
  for(const e of T.ov||[]){cx.strokeStyle=e.c;cx.lineWidth=1.2;cx.beginPath();let on=0;for(let k=a0;k<Math.min(a1,L);k++){const v=e.a[k];if(!isFinite(v)){on=0;continue}on?cx.lineTo(X(k),Y(v)):cx.moveTo(X(k),Y(v));on=1}cx.stroke()}
  for(const l of T.lines||[]){cx.strokeStyle=cx.fillStyle=l.c;cx.setLineDash([5,3]);cx.beginPath();cx.moveTo(X(l.i0||0),Y(l.p));cx.lineTo(W-pad,Y(l.p));cx.stroke();cx.setLineDash([]);cx.fillText(l.t||'',X(l.i0||0)+3,Y(l.p)-5)}
  cx.restore();
  if(T.sub){const sb=T.sub,y0=H-vh-8-sbH,hh=sbH-4;let lo2=sb.lo,hi2=sb.hi;if(lo2==null){lo2=1e15;hi2=-1e15;for(const s of sb.series)for(let k=a0;k<Math.min(a1,L);k++){const v=s.a[k];if(isFinite(v)){lo2=Math.min(lo2,v);hi2=Math.max(hi2,v)}}if(sb.hist)for(let k=a0;k<Math.min(a1,L);k++){const v=sb.hist[k];if(isFinite(v)){lo2=Math.min(lo2,v);hi2=Math.max(hi2,v)}}const q=(hi2-lo2)*.1||1;lo2-=q;hi2+=q}
    const Ys=v=>y0+hh-(v-lo2)/(hi2-lo2)*hh;cx.save();cx.beginPath();cx.rect(0,y0,W-pad,hh);cx.clip();cx.strokeStyle='rgba(120,130,150,.35)';cx.strokeRect(0,y0,W-pad,hh);
    for(const lv of sb.levels||[]){cx.setLineDash([3,3]);cx.beginPath();cx.moveTo(0,Ys(lv));cx.lineTo(W-pad,Ys(lv));cx.stroke();cx.setLineDash([])}
    if(sb.hist)for(let k=a0;k<Math.min(a1,L);k++){const v=sb.hist[k];if(!isFinite(v))continue;cx.fillStyle=v>=0?UP+'99':DN+'99';cx.fillRect(X(k)-Math.max(.5,cw*.3),Math.min(Ys(0),Ys(v)),Math.max(1,cw*.6),Math.abs(Ys(v)-Ys(0)))}
    for(const s of sb.series){cx.strokeStyle=s.c;cx.lineWidth=1.3;cx.beginPath();let on=0;for(let k=a0;k<Math.min(a1,L);k++){const v=s.a[k];if(!isFinite(v)){on=0;continue}on?cx.lineTo(X(k),Ys(v)):cx.moveTo(X(k),Ys(v));on=1}cx.stroke()}
    cx.restore();cx.fillStyle='#cbd5e1';cx.fillText(sb.t,4,y0+11)}
  const last=B.c.last0??Bs[L-1][3];cx.fillStyle='#c8953f';cx.fillRect(W-pad,Y(last)-8,pad,16);cx.fillStyle='#111';cx.fillText(dp(last),W-pad+4,Y(last)+4);
  cx.save();cx.beginPath();cx.rect(0,0,W-pad,H);cx.clip();D().forEach((d,k)=>shape(d,k===B.sel));cx.restore();
  if(B.pend){cx.fillStyle='#c8953f';cx.beginPath();cx.arc(X(B.pend[0]),Y(B.pend[1]),5,0,7);cx.fill()}
  const tf=`${{'1D':B.c.h4?'4 小時':'日線','1H':'1 小時','5m':'5 分'}[B.view]}${Bs.length>L?'（淡色＝之後走勢）':''}`,pc=RU().noma&&!B.done?[[tf+'　均線藏起來了','#e5e7eb']]:CR()?[[tf+'　EMA','#e5e7eb'],...EMAS.map(([n,c])=>[' '+n,c])]:[[tf+'　MA20 黃・MA60 青','#e5e7eb']],ws=pc.map(([t])=>cx.measureText(t).width);cx.textAlign='left';cx.fillStyle='rgba(0,0,0,.55)';cx.fillRect(8,6,ws.reduce((a,b)=>a+b,0)+10,18);let lx=12;pc.forEach(([t,c],i)=>{cx.fillStyle=c;cx.fillText(t,lx,19);lx+=ws[i]});
  if(B.an){if(pg<1)draw();else{const f=B.an.f;B.an=0;f()}}}
function handles(d){const{X,Y}=GX;if(d.k==='h')return[['p',46,Y(d.p)]];if(d.k==='line'||d.k==='rect')return[['a',X(d.a[0]),Y(d.a[1])],['b',X(d.b[0]),Y(d.b[1])]];if(d.k==='vp')return[['x0',X(d.x0),GX.H/2],['x1',X(d.x1),GX.H/2]];
  const xm=(X(d.x0)+X(d.x1))/2;return[['e',X(d.x0),Y(d.e)],['t',xm,Y(d.t)],['s',xm,Y(d.s)],['w',X(d.x1),Y(d.e)]]}
function shape(d,on){const{X,Y}=GX;cx.lineWidth=on?2:1.5;
  if(d.k==='h'){const y=Y(d.p);cx.strokeStyle=on?'#ffd24a':'#c8953f';cx.setLineDash([6,4]);cx.beginPath();cx.moveTo(0,y);cx.lineTo(GX.W-GX.pad,y);cx.stroke();cx.setLineDash([]);return}
  if(d.k==='line'){cx.strokeStyle='#5aa9ff';cx.beginPath();cx.moveTo(X(d.a[0]),Y(d.a[1]));cx.lineTo(X(d.b[0]),Y(d.b[1]));cx.stroke()}
  else if(d.k==='rect'){const x=Math.min(X(d.a[0]),X(d.b[0])),y=Math.min(Y(d.a[1]),Y(d.b[1]));cx.fillStyle='rgba(155,123,255,.15)';cx.strokeStyle='#9b7bff';cx.fillRect(x,y,Math.abs(X(d.a[0])-X(d.b[0])),Math.abs(Y(d.a[1])-Y(d.b[1])));cx.strokeRect(x,y,Math.abs(X(d.a[0])-X(d.b[0])),Math.abs(Y(d.a[1])-Y(d.b[1])))}
  else if(d.k==='vp')vp(d);
  else{const x0=X(d.x0),x1=X(d.x1),ye=Y(d.e),yt=Y(d.t),ys=Y(d.s),r=Math.abs(d.e-d.s),rr=r?Math.abs(d.t-d.e)/r:0,L=d.k==='L';cx.fillStyle='rgba(110,132,160,.26)';cx.fillRect(x0,Math.min(ye,yt),x1-x0,Math.abs(yt-ye));cx.fillStyle='rgba(185,150,115,.28)';cx.fillRect(x0,Math.min(ye,ys),x1-x0,Math.abs(ys-ye));
    cx.strokeStyle='#e5e7eb';cx.beginPath();cx.moveTo(x0,ye);cx.lineTo(x1,ye);cx.stroke();cx.font='12px system-ui';const tx=Math.max(4,x0+4);cx.fillStyle='#e5e7eb';cx.fillText(`${L?"做多":"做空"}${d.m?"・市價":""}  1 : ${rr.toFixed(2)}`,tx,ye+(L?14:-6));
    cx.fillStyle='#b4c8de';cx.fillText(`止盈 ${dp(d.t)}（${(Math.abs(d.t-d.e)/d.e*100).toFixed(2)}%）`,tx,yt+(L?-6:14));cx.fillStyle='#d8c2a6';cx.fillText(`停損 ${dp(d.s)}（${(r/d.e*100).toFixed(2)}%）`,tx,ys+(L?14:-6))}
  if(on){cx.fillStyle='#c8953f';for(const[,x,y]of handles(d)){cx.beginPath();cx.arc(x,y,7,0,7);cx.fill()}}}
function vp(d){const{X,Y}=GX,Bs=bars(),a=Math.max(0,Math.round(Math.min(d.x0,d.x1))),b=Math.min(Bs.length-1,Math.round(Math.max(d.x0,d.x1)));if(b<=a)return;let lo=1e15,hi=-1e15;for(let k=a;k<=b;k++){lo=Math.min(lo,Bs[k][2]);hi=Math.max(hi,Bs[k][1])}
  const N=24,st=(hi-lo)/N||1,v=new Array(N).fill(0);for(let k=a;k<=b;k++){const[,h,l,,vol]=Bs[k],i0=Math.max(0,Math.floor((l-lo)/st)),i1=Math.min(N-1,Math.floor((h-lo)/st));for(let j=i0;j<=i1;j++)v[j]+=vol/(i1-i0+1)}
  const mx=Math.max(...v)||1,poc=v.indexOf(mx),tot=v.reduce((x,y)=>x+y,0),va=new Set([poc]);let acc=mx,u=poc,dn=poc;while(acc<tot*.7&&(u<N-1||dn>0)){const vu=u<N-1?v[u+1]:-1,vd=dn>0?v[dn-1]:-1;if(vu>=vd){u++;acc+=vu;va.add(u)}else{dn--;acc+=vd;va.add(dn)}}
  const x0=X(a)-GX.cw/2,ww=(X(b)-X(a)+GX.cw)*.7;cx.fillStyle='rgba(255,255,255,.06)';cx.fillRect(x0,Y(hi),X(b)-X(a)+GX.cw,Y(lo)-Y(hi));
  for(let j=0;j<N;j++){const y1=Y(lo+st*(j+1)),y0=Y(lo+st*j);cx.fillStyle=j===poc?'rgba(245,158,11,.8)':va.has(j)?'rgba(90,169,255,.5)':'rgba(90,169,255,.25)';cx.fillRect(x0,y1+1,v[j]/mx*ww,Math.max(1,y0-y1-2))}
  const yp=Y(lo+st*(poc+.5));cx.strokeStyle='#c8953f';cx.beginPath();cx.moveTo(x0,yp);cx.lineTo(X(b)+GX.cw/2,yp);cx.stroke();cx.fillStyle='#c8953f';cx.fillText('POC '+dp(lo+st*(poc+.5)),x0+3,yp-3)}
// ---- 手勢（同盤感盲測）----
const pt=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
function hit(x,y){const ds=D();if(B.sel>=0&&ds[B.sel])for(const[h,hx,hy]of handles(ds[B.sel]))if(Math.hypot(hx-x,hy-y)<22)return[B.sel,h];
  for(let k=ds.length-1;k>=0;k--){const d=ds[k],{X,Y}=GX;if(d.k==='h'){if(Math.abs(Y(d.p)-y)<16)return[k,'body'];continue}
    if(d.k==='line'){const ax=X(d.a[0]),ay=Y(d.a[1]),bx=X(d.b[0]),by=Y(d.b[1]),L2=(bx-ax)**2+(by-ay)**2||1,t=Math.max(0,Math.min(1,((x-ax)*(bx-ax)+(y-ay)*(by-ay))/L2));if(Math.hypot(ax+t*(bx-ax)-x,ay+t*(by-ay)-y)<14)return[k,'body']}
    else{let x0,x1,y0,y1;if(d.k==='rect'){x0=X(d.a[0]);x1=X(d.b[0]);y0=Y(d.a[1]);y1=Y(d.b[1])}else if(d.k==='vp'){x0=X(d.x0);x1=X(d.x1);y0=0;y1=GX.H}else{x0=X(d.x0);x1=X(d.x1);y0=Y(d.t);y1=Y(d.s)}
      if(x>=Math.min(x0,x1)-6&&x<=Math.max(x0,x1)+6&&y>=Math.min(y0,y1)-6&&y<=Math.max(y0,y1)+6)return[k,'body']}}return null}
function bind(){cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);const[x,y]=pt(e);ptr.set(e.pointerId,[x,y]);
  if(ptr.size===2){const[p1,p2]=[...ptr.values()];pinch={d:Math.abs(p1[0]-p2[0])||1,n:B.win[B.view].n,c:GX.K((p1[0]+p2[0])/2)};drag=null;return}
  const k=GX.K(x),p=GX.P(y);
  if(B.tool!=='move'&&!B.done){if(B.tool==='h'){D().push({k:'h',p:+p.toFixed(6)});B.sel=D().length-1;sync();return}
    if(B.tool==='L'||B.tool==='S'){const r=(GX.P(0)-GX.P(GX.H))*.06,sg=B.tool==='L'?1:-1;const lp=B.c.last0;const w=B.win[B.view],bw=Math.max(8,w.n*.25),x1=Math.min(k+bw,w.s+w.n-1.5);D().push({k:B.tool,m:1,x0:Math.min(k,x1-bw),x1,e:lp,s:+(lp-sg*r).toFixed(6),t:+(lp+sg*2*r).toFixed(6)});B.sel=D().length-1;if(!B.mk)setM(D()[B.sel],0);B.tool='move';sync();return}
    if(!B.pend){B.pend=[k,p];draw();return}const a=B.pend;B.pend=null;D().push(B.tool==='vp'?{k:'vp',x0:a[0],x1:k}:{k:B.tool,a,b:[k,p]});B.sel=D().length-1;B.tool='move';sync();return}
  const h=B.done?null:hit(x,y);if(h){B.sel=h[0];const s=D()[h[0]];if(s.k==='L'||s.k==='S')s.ed=(s.ed||0)+1;drag={k:h[0],h:h[1],x,y,o:JSON.parse(JSON.stringify(D()[h[0]]))};draw();return}B.sel=-1;drag={pan:true,x,s:B.win[B.view].s};draw()};
 cv.onpointermove=e=>{if(!ptr.has(e.pointerId))return;const[x,y]=pt(e);ptr.set(e.pointerId,[x,y]);
  if(pinch&&ptr.size===2){const[p1,p2]=[...ptr.values()],d=Math.abs(p1[0]-p2[0])||1,w=B.win[B.view],n=Math.max(25,Math.min(bars().length+80,pinch.n*pinch.d/d));w.s=pinch.c-(pinch.c-w.s)*n/w.n;w.n=n;draw();return}
  if(!drag)return;const w=B.win[B.view];if(drag.pan){w.s=Math.max(-20,Math.min(bars().length+40-w.n,drag.s-(x-drag.x)/GX.cw));draw();return}
  const d=D()[drag.k],o=drag.o,dk=(x-drag.x)/GX.cw,dp=GX.P(y)-GX.P(drag.y),h=drag.h;
  if(d.k==='h')d.p=+(o.p+dp).toFixed(6);else if(d.k==='line'||d.k==='rect'){if(h==='a'||h==='body')d.a=[o.a[0]+dk,o.a[1]+dp];if(h==='b'||h==='body')d.b=[o.b[0]+dk,o.b[1]+dp]}
  else if(d.k==='vp'){if(h!=='x1')d.x0=o.x0+dk;if(h!=='x0')d.x1=o.x1+dk}
  else{const L=d.k==='L';if(h==='body'||h==='e')d.m=0;if(h==='body'){d.x0=o.x0+dk;d.x1=o.x1+dk;d.e=o.e+dp;d.s=o.s+dp;d.t=o.t+dp}else if(h==='w')d.x1=Math.max(d.x0+3,o.x1+dk);
    else if(h==='e'){const ne=o.e+dp;if(L?(ne>d.s&&ne<d.t):(ne<d.s&&ne>d.t))d.e=ne;d.x0=Math.min(d.x1-3,o.x0+dk)}
    else if(h==='t'){const v=o.t+dp;if(L?v>d.e:v<d.e)d.t=v}else if(h==='s'){const v=o.s+dp;if(L?v<d.e:v>d.e)d.s=v}for(const q of['e','s','t'])d[q]=+d[q].toFixed(6)}
  draw();ui()};
 cv.onpointerup=cv.onpointercancel=e=>{ptr.delete(e.pointerId);if(ptr.size<2)pinch=null;if(drag)keep();drag=null};
 cv.onwheel=e=>{e.preventDefault();zoom(e.deltaY>0?1.15:1/1.15,GX.K(pt(e)[0]))}}
// 送出後的視窗：只拉到最晚出場那根（上限 SHOW），避免之後走勢太長圖太擠
function fit(){const c=B.c;if(B.L0){for(const v of TFS){const n=liveN(v),ex=c.L[v]-n;B.win[v]={s:Math.max(0,n-50),n:60+Math.max(8,Math.min(SHOW[v],bars(v).length-n,B.all?ex+60:ex))}}return}
  const xs=(B.res.list||[]).map(q=>q.R==null?0:q.ex??1e9),u=i=>c.n5&&i>c.n5?c.n5+(i-c.n5)*12:i,x5=xs.length?u(Math.max(...xs))+20:ndi(c)+20,fr=Math.min(1,x5/u(c.f5.length));for(const v of TFS){const n=c.L[v],fut=c.full[v].length-n;B.win[v]={s:Math.max(0,n-50),n:50+Math.min(SHOW[v],Math.max(8,v==='5m'?Math.min(fut,x5):Math.ceil(fut*fr)))+10}}}
function zoom(f,c){const w=B.win[B.view],n=Math.max(25,Math.min(bars().length+80,w.n*f));c=c??w.s+w.n*.7;w.s=c-(c-w.s)*n/w.n;w.n=n;draw()}
const sync=()=>{ui();draw();keep()},no5=()=>B.c.h1||B.c.n5===0&&!B.done,more=()=>G.prac&&!B.rv&&!B.all&&B.L0&&B.c.f5.length>(B.c.h1?30:100);
// ---- 結算（盲測邏輯：5 分K、同根先算停損；成本依遊戲）----
function evalTrade(){const a=ps(),c=B.c;if(B.none||!a.length){return{status:'不做',move:(c.f5[ndi(c)-1][3]/c.last0-1)*100}}const list=a.map(p=>ev1(p,a.length));return{list,money:list.reduce((x,r)=>x+(r.money||0),0)}}
// 限價單等 FD 個交易日（加密 CF 天）沒碰到就取消，跟「不做」看到的長度一樣，才不會洩漏更後面的走勢
// 之後走勢多抓了資料（按下一根會吃掉前面的），結算：5m 題 FD 天；1H 題最多 FDX 天（約一年），碰到止盈止損才結束
// 「不做」看的那根：台股 FD 天後、加密 CF 天後
const ndi=c=>c.n5==null?flim(c,FD):Math.min(c.f5.length,c.n5+Math.max(0,Math.round(CF*24-c.n5/12)));
const flim=(c,m=c.h1?FDX:FD)=>{if(!c.fd||!c.fd.length)return c.f5.length;let n=0,d=c.d0;for(let i=0;i<c.fd.length;i++){if(c.fd[i]!==d){d=c.fd[i];if(++n>m)return i}}return c.fd.length};
function ev1(p,n){const c=B.c,L=p.k==='L',sg=L?1:-1,f=c.f5.slice(0,flim(c)).map(b=>L?b:[-b[0],-b[2],-b[1],-b[3]]),fd=c.fd,e=p.e*sg,s=p.s*sg,t=p.t*sg,last=c.last0*sg,rk=e-s,lim=e<=last,mk=!!p.m||Math.abs(e/last-1)<.0015;let k=-1,px=e;
  if(mk){k=0;px=f[0][0]}else for(let j=0,m=Math.min(f.length,ndi(c));j<m;j++){const b=f[j];if(lim?b[2]<=e:b[1]>=e){k=j;px=lim?Math.min(e,b[0]):Math.max(e,b[0]);break}}
  if(k<0)return{k:p.k,status:'未觸發',R:null};
  const fin=(v,j,why)=>{const inn=px*sg,out=v*sg,sh=qty(p.e,p.s,n),same=fd[k]===fd[j],sell=L?out*sh:inn*sh,gross=(out-inn)*sg*sh*X(),cost=CR()?(inn+out)*sh*X()*.0005:fee(inn*sh)+fee(out*sh)+sell*(same?.0015:.003),raw=gross-cost,m=raw>0?raw*mod().gm:raw*mod().lm;
    return{k:p.k,status:why,R:(v-px)/rk-(CR()?.001:same?.00435:.00585)*Math.abs(px)/rk,money:m,bars:j-k,ex:j,inn,out}};
  for(let j=k;j<f.length;j++){const b=f[j];if(b[2]<=s)return fin(j===k?s:Math.min(s,b[0]),j,'停損');if(b[1]>=t&&(j>k||b[0]<t))return fin(j===k?t:Math.max(t,b[0]),j,'止盈')}
  const j=f.length-1;return fin(f[j][3],j,'到期平倉')}
// ---- 動作 ----
const A_=window.A||A;
A_.bv=v=>{if(v==='5m'&&no5())return;B.view=v;B.sel=-1;B.pend=null;sync()};A_.bt=v=>{B.tool=v;B.pend=null;ui();$('#fg')};
A_.bdel=()=>{if(B.done||B.sel<0)return;D().splice(B.sel,1);B.sel=-1;sync()};A_.bclr=()=>{if(B.done||!D().length)return;B.dr[B.view]=[];B.sel=-1;sync()};
A_.bz=v=>zoom(+v>0?1.3:1/1.3);
A_.bsub=()=>{const Ls=['',...['kd','macd','rsi'].filter(k=>own(k+'1'))],i=Ls.indexOf(B.sub);B.sub=Ls[(i+1)%Ls.length];if(Ls.length===1)toast('買 KD／MACD／RSI 策略可開副圖');sync()};
const setM=(d,m)=>{const lp=B.c.last0;d.m=m;d.e=+(m?lp:(lp+d.s)/2).toFixed(6)};
A_.bmk=v=>{B.mk=+v;const d=D()[B.sel];if(d&&(d.k==='L'||d.k==='S')&&!B.done)setM(d,B.mk);sync()};
A_.bap=v=>{if(!RU().cap)B.ap=+v;sync()};
A_.bnx=async()=>{if(B.done||!await fut())return;const c=B.c;if(c.n5===0&&B.view==='5m'){B.view='1H';toast('5m 走完了，接下來一次一根 1H')}const v=B.view,o={...c.L};if(!stp(c))return toast('已到最後');while(!nb(c)[v]&&stp(c));for(const k of TFS){const w=B.win[k];if(c.L[k]>o[k]&&w.s+w.n>=o[k]-1)w.s+=c.L[k]-o[k]}for(const d of ps())if(d.m)d.e=c.last0;keep();sync()};
A_.bnone=()=>{if(B.done)return;B.none=!B.none;sync()};
A_.bgo=async()=>{if(B.done||!(B.none||ps().length)||!await fut()||B.done)return;const r=evalTrade();B.res=r;B.done=true;const m=r.money||0,c0=cups(),r0=rank(),first=!B.no;B.no=(B.no||0)+1;if(first)ST.n++;for(const q of r.list||[])if(q.R!=null){ST.R+=q.R;q.R>0?ST.w++:ST.l++}
  if(G.prac){P.w=Math.max(0,P.w+m);save()}else{G.eq+=m;G.log.push({n:B.c.name+' '+B.c.code,d:B.c.date,pnl:m});G.n++}
  hpush();if(G.prac){const c=B.c,go=r.list?Math.max(...r.list.map(q=>q.R==null?ndi(c):q.ex+1)):ndi(c);B.L0={...c.L};for(let i=0;i<go&&stp(c);i++);}else B.all=1;
  fit();const has=v=>B.dr[v].some(d=>d.k==='L'||d.k==='S');if(!has(B.view))B.view=TFS.find(has)||B.view;B.sel=-1;
  keep();if(G.prac&&first){dc().n++;save()}
  const me=B,R=(r.list||[]).reduce((a,q)=>a+(q.R||0),0),hit=(r.list||[]).some(q=>q.R!=null);B.an={t:performance.now(),d:matchMedia('(prefers-reduced-motion:reduce)').matches?0:1100,f(){if(B!==me)return;ui();result({none:B.none,miss:!B.none&&!hit,R,money:m,move:r.move??0,c0,r0,prac:G.prac});vhint()}};
  $('#bw').classList.add('dn');$('#bi').innerHTML='<span>走勢揭曉中…</span><button data-a="bskip">跳過</button>';draw()};
A_.bskip=()=>{if(B.an){B.an.d=1;draw()}};
// 虧損時：用最大虧損那筆的紀錄請反派出來提醒（chars.js）
function vhint(){const a=ps(),w=(B.res.list||[]).map((q,i)=>[q,a[i]]).filter(x=>x[0].money<0).sort((x,y)=>x[0].money-y[0].money)[0];if(!w)return;const[q,p]=w,b=B.c.live['1D'][liveN('1D')-6];
  $('#fg').insertAdjacentHTML('beforeend',vilHint({hold:q.status!=='停損',wide:Math.abs(p.t-p.e)<.5*Math.abs(p.e-p.s),ed:p.ed||0,run:p.k==='L'&&b?p.e/b[3]-1:0,th:CR()?.12:.06,ap:B.ap}))}
// 同一張圖再做一單：留著自己畫的線，拿掉做完的單；看後面＝整張掀開，這張就不能再做
A_.bmore=()=>{if(!B.done||!more())return;if(P.w<5000)return A_.prac();$('#rs')?.remove();for(const v of TFS)B.dr[v]=B.dr[v].filter(d=>d.k!=='L'&&d.k!=='S');Object.assign(B,{done:false,none:false,res:null,L0:0,sel:-1,tool:'move',pend:null});if(B.view==='5m'&&no5())B.view='1H';open0()};
A_.ball=()=>{if(!B.done||!more())return;B.all=1;fit();sync()};
A_.bnext=()=>{if(!G.prac&&G.n>=NB)return A_.final();start()};
A_.brv=()=>{const h=hist();if(G&&!G.prac&&G.n<NB)return toast('股神挑戰進行中，結束後再回顧');
  view(`<div class="hd"><b>回顧・${CR()?'加密':'台股'}（最近 ${h.length} 題）</b><button data-a="brx">匯出紀錄</button><a href="#" class="qx" data-a="prac">回實戰</a></div>${h.length?h.map((x,i)=>{const m=x.res.money||0,R=(x.res.list||[]).reduce((a,q)=>a+(q.R||0),0);return`<button class="rvi" data-a="brvo" data-v="${i}"><span><b>${x.c.name} ${x.c.code}</b><small>${x.c.date} ${x.c.tm}・${x.g}・${new Date(x.t).toLocaleDateString('zh-TW')}</small></span><span>${x.none||!x.res.list?'<i class="mut">不做</i>':`<b class="${m>=0?'u':'d'}">${R>=0?'+':''}${R.toFixed(2)}R</b><small class="${m>=0?'u':'d'}">NT$ ${money(m)}</small>`}</span></button>`}).join(''):'<div class="card">還沒有做過的題目</div>'}`);document.body.classList.remove('bare','bt')};
// 台股＋加密的作答紀錄存成檔案，給回測分析盤感用
A_.brx=()=>{const g=k=>{try{return JSON.parse(localStorage[k]||'[]')}catch(e){return[]}},d={v:1,tw:g('gs2h'),cr:g('gs2hc'),st:{tw:P.bst,cr:P.bstc}};if(!d.tw.length&&!d.cr.length)return toast('還沒有紀錄');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(d)],{type:'application/json'}));a.download=`盤感紀錄_${new Date().toISOString().slice(0,10)}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1e4);toast(`已匯出 台股 ${d.tw.length} 題、加密 ${d.cr.length} 題`)};
A_.brvo=async i=>{const x=hist()[+i];if(!x)return;if(!x.c.sym&&x.c.ii!=null)await need('I');const c=await hyd(x.c,1);if(!c)return x.c.sym?0:toast('這題的資料已更新，無法重現');G={prac:1};ST=P[KEY().st]||ST;B={...x,c,rv:`${x.c.name} ${x.c.code}`,done:true,sel:-1,tool:'move',pend:null,sub:'',mk:1,view:TFS.find(v=>x.dr[v].some(d=>d.k==='L'||d.k==='S'))||'5m',win:{}};fit();render()};
async function enter(){const k=KEY();G={prac:1};ST=P[k.st]||{n:0,R:0,w:0,l:0};if(!CR())await need('I');const s=P[k.cur];if(s&&(s.is||1)===isl().at){const c=await hyd(s.c,s.done);if(c){B={...s,all:s.all||s.done&&!s.L0,c,sel:-1,tool:'move',pend:null,sub:''};render();if(CR())warm(c);return}if(CR())return;delete P[k.cur]}B=null;await start()}
A_.prac=async()=>{tab('prac');if(P.w<5000)return view(`<div class="card">資金不足 NT$5,000，無法下單。</div><button class="p" data-a="rb" style="width:100%">破產重來：資金回到 NT$${NT(me().w0)}（已買的策略保留）</button>`);M=rule().cr?'cr':P.bm||'tw';await enter()};
A_.bm=async m=>{if(m===M&&B&&!B.rv)return;if(rule().cr&&m!=='cr')return toast('礦坑只出比特幣和以太幣');if(G&&G.prac&&B&&!B.rv)keep();B=null;M=m;P.bm=m;save();await enter()};A_.bretry=()=>enter();
A_.rb=()=>{P.w=me().w0;save();$('#wl').textContent=' NT$ '+NT(P.w);A_.prac()};
A_.fight=async()=>{M='tw';await need('I');ST={n:0,R:0,w:0,l:0};P.b.tries++;save();G={eq:CAP0,cap:CAP0,n:0,log:[]};B=null;start()};
})();
