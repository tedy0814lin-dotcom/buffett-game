// 守島：純規則（不碰畫面），game.js 播放、tests/balance.mjs 拿來測平衡。座標＝模型世界座標
(root=>{
const ROAD=/*ROAD*/[[0.0,8.61,0],[-0.02,8.34,0.27],[-0.05,8.07,0.54],[-0.09,7.81,0.8],[-0.13,7.54,1.07],[-0.15,7.28,1.34],[-0.13,7.01,1.61],[-0.04,6.76,1.88],[0.15,6.58,2.14],[0.4,6.47,2.41],[0.66,6.41,2.68],[0.93,6.38,2.94],[1.2,6.36,3.21],[1.46,6.34,3.48],[1.73,6.32,3.75],[2.0,6.29,4.02],[2.26,6.24,4.29],[2.52,6.18,4.55],[2.77,6.07,4.82],[3.0,5.95,5.09],[3.23,5.81,5.36],[3.46,5.66,5.62],[3.68,5.51,5.89],[3.88,5.33,6.16],[4.06,5.14,6.43],[4.19,4.9,6.69],[4.16,4.64,6.96],[4.02,4.41,7.23],[3.84,4.21,7.49],[3.64,4.04,7.76],[3.42,3.89,8.03],[3.19,3.75,8.3],[2.94,3.64,8.57],[2.69,3.55,8.83],[2.43,3.51,9.1],[2.16,3.51,9.37],[1.89,3.54,9.64],[1.63,3.59,9.91],[1.37,3.65,10.17],[1.11,3.71,10.44],[0.85,3.78,10.71],[0.59,3.85,10.98],[0.33,3.92,11.25],[0.07,3.98,11.52],[-0.2,4.04,11.78],[-0.46,4.08,12.05],[-0.73,4.1,12.32],[-1.0,4.11,12.59],[-1.26,4.11,12.86],[-1.53,4.11,13.12],[-1.8,4.11,13.39],[-2.07,4.11,13.66],[-2.34,4.1,13.93],[-2.6,4.08,14.2],[-2.87,4.05,14.47],[-3.13,3.99,14.73],[-3.39,3.91,15.0],[-3.62,3.78,15.27],[-3.8,3.58,15.53],[-3.92,3.34,15.8],[-4.0,3.08,16.07],[-4.05,2.82,16.34],[-4.07,2.55,16.61],[-4.07,2.29,16.87],[-4.02,2.02,17.14],[-3.92,1.78,17.41],[-3.71,1.61,17.67],[-3.46,1.54,17.94],[-3.19,1.5,18.21],[-2.92,1.49,18.48],[-2.65,1.49,18.75],[-2.39,1.49,19.01],[-2.12,1.48,19.28],[-1.85,1.47,19.55],[-1.58,1.43,19.82],[-1.32,1.39,20.09],[-1.06,1.34,20.35],[-0.79,1.29,20.62],[-0.53,1.25,20.89],[-0.26,1.2,21.16],[0.0,1.15,21.43]]/*END*/;
// 塔：價格三級、射程、傷害、冷卻；b 範圍、c 減速、d 連鎖
const TOWER={a:{n:'均線弩',d:'射得快，一次打一個',pr:[20000,30000,60000],r:2.9,dmg:10,cd:.5},
 b:{n:'爆量砲',d:'打得慢，炸一小片',pr:[40000,60000,110000],r:2.6,dmg:26,cd:1.5,sp:.95},
 c:{n:'盤整塔',d:'讓附近的敵人走不快',pr:[30000,45000,80000],r:2.4,dmg:5,cd:.8,slow:.5,st:1.5},
 d:{n:'閃崩塔',d:'電擊，連跳三個',pr:[60000,90000,160000],r:2.8,dmg:17,cd:1.1,ch:3}};
const FOE=[{n:'賣壓',hp:46,v:1.0,l:1},{n:'急殺',hp:27,v:1.75,l:1},{n:'套牢',hp:185,v:.62,l:3},{n:'黑天鵝',hp:700,v:.55,l:10}];
const LV=[1,1.75,3.1],WAVES=5,HP=10;
// 第 i 座島（1～5）第 w 波（1～5）：血量倍率與出兵表 [種類,第幾秒]
const HM=[1,1.9,3.1,4.7,6.6],BM=[1,1.35,1.75,2.2,2.75],mult=(i,w)=>HM[i-1]*(1+.13*(w-1));
function wave(i,w){const o=[];let t=0;const add=(k,n,gap)=>{for(let j=0;j<n;j++){o.push([k,t]);t+=gap}};add(0,5+w*2+i,.9);if(w>1)add(1,2+w*2,.55);if(w>2)add(2,w-1,1.9);if(w===4){add(1,6,.4);add(0,6,.6)}if(w===5){t+=1;add(3,1,2);add(0,5,.7)}return o}
const pos=d=>{const n=ROAD.length-1,L=ROAD[n][2],u=Math.max(0,Math.min(L,d));let a=0,b=n;while(b-a>1){const m=a+b>>1;ROAD[m][2]<=u?a=m:b=m}const p=ROAD[a],q=ROAD[b],k=(u-p[2])/(q[2]-p[2]||1);return[p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k,q[0]-p[0],q[1]-p[1]]};
// tw＝[{t,l,x,z}]；pow＝全塔攻擊倍率（學會的策略）
function create(i,w,tw,pow=1){return{i,w,pow,t:0,q:wave(i,w),foes:[],tw:tw.map(x=>({...x,cd:0})),hp:HP,ev:[],end:0,m:mult(i,w),id:0}}
function hurt(g,f,d){if(f.hp<=0)return;f.hp-=d;f.hit=g.t;if(f.hp<=0)g.ev.push({k:'die',x:f.x,z:f.z,f:f.k,t:g.t})}
function step(g,dt){if(g.end)return;g.t+=dt;while(g.q.length&&g.q[0][1]<=g.t){const k=g.q.shift()[0],b=FOE[k];g.foes.push({id:g.id++,k,hp:b.hp*(k===3?BM[g.i-1]:g.m),mx:b.hp*(k===3?BM[g.i-1]:g.m),d:0,s:0,x:0,z:8.6,hit:-9})}
 const L=ROAD.at(-1)[2];for(const f of g.foes){f.d+=FOE[f.k].v*dt*(f.s>g.t?.5:1);[f.x,f.z,f.dx,f.dz]=pos(f.d);if(f.d>=L&&f.hp>0){f.hp=0;f.leak=1;g.hp=Math.max(0,g.hp-FOE[f.k].l);g.ev.push({k:'leak',t:g.t})}}
 g.foes=g.foes.filter(f=>f.hp>0);
 for(const o of g.tw){o.cd-=dt;if(o.cd>0)continue;const T=TOWER[o.t],D=T.dmg*LV[o.l-1]*g.pow;let b=null;for(const f of g.foes)if(f.hp>0&&f.d>.3&&Math.hypot(f.x-o.x,f.z-o.z)<=T.r&&(!b||f.d>b.d))b=f;if(!b)continue;o.cd=T.cd;o.a=[b.x,b.z];
  const e={k:'shot',ty:o.t,x:o.x,z:o.z,tx:b.x,tz:b.z,t:g.t,l:o.l};if(T.sp){for(const f of g.foes)if(Math.hypot(f.x-b.x,f.z-b.z)<=T.sp)hurt(g,f,D*(f===b?1:.7))}
  else if(T.slow){for(const f of g.foes)if(Math.hypot(f.x-o.x,f.z-o.z)<=T.r){f.s=g.t+T.st;hurt(g,f,D)}}
  else if(T.ch){let c=b,n=T.ch,used=new Set();e.ch=[];while(c&&n--){used.add(c);hurt(g,c,D*(.75**(T.ch-1-n)));e.ch.push([c.x,c.z]);const p=c;c=null;let m=1.7;for(const f of g.foes)if(f.hp>0&&!used.has(f)){const q=Math.hypot(f.x-p.x,f.z-p.z);if(q<m){m=q;c=f}}}}
  else hurt(g,b,D);g.ev.push(e)}
 if(g.hp<=0)g.end=-1;else if(!g.q.length&&!g.foes.some(f=>f.hp>0))g.end=1}
const cost=(t,l)=>TOWER[t].pr.slice(0,l).reduce((a,b)=>a+b,0);
root.DF={ROAD,TOWER,FOE,LV,WAVES,HP,wave,create,step,cost,mult};
})(globalThis);
