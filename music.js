// 背景音樂：原創曲，用合成音即時演奏，不用下載檔案。地圖＝古風小鎮、守島＝史詩戰鼓、其他畫面（看圖）＝深夜 Lo-fi
(()=>{
const hz=n=>440*2**((n-69)/12);// n 是 MIDI 音高，60＝中央 C
// 一個音：lp 低通、det 音分、q 尾端收音秒數（0＝自然衰減）
function V(o,t,n,d,g,{ty='triangle',a=.008,lp=0,det=0,q=0}={}){const s=AC.createOscillator(),v=AC.createGain();s.type=ty;s.frequency.value=hz(n);s.detune.value=det;v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+a);
  if(q){v.gain.setValueAtTime(g,t+Math.max(a,d-q));v.gain.linearRampToValueAtTime(0,t+d)}else v.gain.exponentialRampToValueAtTime(.0004,t+d);
  let e=s;if(lp){e=AC.createBiquadFilter();e.frequency.value=lp;s.connect(e)}e.connect(v).connect(o);s.start(t);s.stop(t+d+.05)}
let nb;function N(o,t,d,g,ty,f,q=.7){if(nb?.x!==AC){const b=AC.createBuffer(1,AC.sampleRate,AC.sampleRate),c=b.getChannelData(0);for(let i=0;i<c.length;i++)c[i]=Math.random()*2-1;nb={x:AC,b}}
  const n=AC.createBufferSource(),F=AC.createBiquadFilter(),v=AC.createGain();n.buffer=nb.b;n.loop=true;F.type=ty;F.frequency.value=f;F.Q.value=q;v.gain.setValueAtTime(g,t);v.gain.exponentialRampToValueAtTime(.0004,t+d);n.connect(F).connect(v).connect(o);n.start(t,Math.random()*.8);n.stop(t+d+.02)}
const K=(o,t,g,f)=>{const s=AC.createOscillator(),v=AC.createGain();s.frequency.setValueAtTime(f*3,t);s.frequency.exponentialRampToValueAtTime(f,t+.11);v.gain.setValueAtTime(g,t);v.gain.exponentialRampToValueAtTime(.0005,t+.26);s.connect(v).connect(o);s.start(t);s.stop(t+.3)};
const R=(o,t,n,d,g)=>{V(o,t,n,d,g,{ty:'sine'});V(o,t,n+12,d*.6,g*.22,{ty:'sine'});V(o,t,n+28,.09,g*.1,{ty:'sine'})};
// 每首：b 拍速、g 音量、lp／dl／fb 整首的低通和回音、bar(o,t,q,i) 排第 i 小節（q＝一拍幾秒）
const MUS={
map:{b:84,g:1.5,lp:2100,dl:.31,fb:.24,bar(o,t,q,i){const e=q/2,B=i%8,c={D:[0,7,12,15],B:[-4,3,8,15],F:[3,10,15,19],C:[-2,5,10,14]}['DBFCDBCD'[B]].map(n=>n+50),m=['5..4.3.1','3...4.3.','5..7.5.3','4.......','5..4.3.5','8..7.6.5','4..5.4.2','1.......'][B];
  V(o,t,c[0],e*7,.05,{ty:'sine',a:e*2.4});for(const n of c.slice(1))V(o,t,n,e*8,.014,{a:e*2.8});
  for(let k=0;k<8;k++){V(o,t+e*k,c[[0,2,1,3][k%4]]+12,e*2.2,.026,{a:.012});const x=i%16<8&&[,0,2,3,5,7,8,10,12][m[k]];if(x!==false&&x!=null){V(o,t+e*k,62+x,e*3.5,.06,{a:.012});V(o,t+e*k,74+x,e*1.6,.014,{ty:'sine',a:.012})}}}},
def:{b:84,g:.75,dl:.536,fb:.2,bar(o,t,q,i){const e=q/2,[r,...c]=[[38,57,62,65],[34,58,62,65],[31,55,58,62],[33,57,61,64]][i%4];
  for(const n of[r,r+12,...c])for(const det of[-6,6])V(o,t,n,q*4,.018,{ty:'sawtooth',a:.35,lp:850,det,q:.4});
  for(let k=0;k<8;k++)V(o,t+e*k,r+12+(k%4===2?7:k%4===3?12:0),.2,.05,{ty:'sawtooth',lp:700});
  for(const[k,g]of[[0,.42],[3,.26],[6,.32],[7,.18]])K(o,t+e*k,g,48);if(i%4===3)for(let k=0;k<4;k++)K(o,t+q*3+q*k/4,.14+.05*k,62);N(o,t+q*2,.18,.03,'bandpass',900,.6);
  for(const[b,n,d]of[[[0,62,1.5],[1.5,65,.5],[2,69,2]],[[0,70,1.5],[1.5,69,.5],[2,65,2]],[[0,67,1],[1,70,1],[2,74,1.5],[3.5,72,.5]],[[0,69,3.5]],[[0,74,1.5],[1.5,72,.5],[2,69,2]],[[0,70,1],[1,74,1],[2,77,2]],[[0,74,1.5],[1.5,70,.5],[2,67,2]],[[0,64,1],[1,61,1],[2,69,2]]][i%8])for(const det of[-4,4])V(o,t+q*b,n,q*d*.98,.034,{ty:'sawtooth',a:.06,lp:1500,det,q:.12})}},
prac:{b:74,g:.55,dl:.608,fb:.2,bar(o,t,q,i){const s=q*.08,[r,...c]=[[50,65,69,72,76],[43,65,69,71,76],[48,64,67,71,74],[45,64,67,71,72]][i%4];
  c.forEach((n,k)=>{R(o,t+k*.022,n,2.2,.05);R(o,t+q*2.5+s+k*.018,n,1.4,.032)});V(o,t,r,1.3,.16,{ty:'sine',a:.02});V(o,t+q*2.5+s,r+7,.8,.11,{ty:'sine',a:.02});
  K(o,t,.26,45);K(o,t+q*1.5+s,.12,45);K(o,t+q*2,.22,45);for(const b of[1,3])N(o,t+q*b,.13,.085,'bandpass',1900,.8);for(let k=0;k<8;k++)N(o,t+q*k/2+(k%2?s:0),.045,k%2?.016:.026,'highpass',7500);
  if(i%16<8)['76.79...74.','..71.74....','71...74.76.','...72......','79.76..74..','...76.71...','74...71.67.','.69........'][i%8].split('.').forEach((n,p)=>n&&R(o,t+q*p/2+(p%2?s:0),+n,1.1,.055))}}};
let mk='',G0,mt=0,mi=0;
const bus=m=>{const g=AC.createGain(),d=AC.createDelay(),f=AC.createGain();let e=g;g.gain.value=0;if(m.lp){e=AC.createBiquadFilter();e.frequency.value=m.lp;g.connect(e)}d.delayTime.value=m.dl;f.gain.value=m.fb;e.connect(AC.destination);e.connect(d).connect(f).connect(d);f.connect(AC.destination);return g},
  off=()=>P.mute||P.nomu,vol=()=>G0&&G0.gain.setTargetAtTime(off()?0:MUS[mk].g,AC.currentTime,.12);
function tick(){if(!AC||AC.state!=='running'||off()||document.hidden)return;const w=D_?'def':$('#isl')?'map':'prac',m=MUS[w],now=AC.currentTime;
  if(w!==mk){const old=G0;if(old){old.gain.setTargetAtTime(0,now,.12);setTimeout(()=>old.disconnect(),4e3)}mk=w;G0=bus(m);mt=mi=0;vol()}
  if(mt<now)mt=now+.12;while(mt<now+.6){m.bar(G0,mt,60/m.b,mi++);mt+=240/m.b}}
setInterval(tick,200);
document.addEventListener('visibilitychange',()=>AC&&(document.hidden?AC.suspend():AC.resume()));// 切到別的 App 就停
A.mus=()=>{P.nomu=P.nomu?0:1;save();vol();toast(P.nomu?'背景音樂關了':'背景音樂開了')};
globalThis.BGM={MUS,bus,vol,now:()=>({mk,mi,g:G0?+G0.gain.value.toFixed(2):null})}})();
