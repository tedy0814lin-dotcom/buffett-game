// 守島平衡：每座島用幾種蓋法、不同預算，自動打 5 波，看多少錢守得住。node tests/balance.mjs
import '../defend.js';
const PADS=[[1.35,4.95],[-1.1,5.55],[-3.3,5.25],[.75,2.55],[-2.15,2.65],[5.35,3.25],[-5.35,2.75],[-2.9,.15],[1.75,.55]],{create,step,cost}=DF;
const plan={只蓋弩:['a'],只蓋砲:['b'],混搭:['a','b','c','a','b','d','a','b','d']},ORD=[4,3,0,1,2,6,5,7,8];
const build=(P,B)=>{const T=[];let m=B;for(let i=0;i<9;i++){const t=P[i%P.length];if(cost(t,1)<=m){m-=cost(t,1);T.push({t,l:1,x:PADS[ORD[i]][0],z:PADS[ORD[i]][1]})}}for(let l=2;l<4;l++)for(const o of T){const c=DF.TOWER[o.t].pr[l-1];if(o.l===l-1&&c<=m){m-=c;o.l=l}}return T};
export const play=(i,w,T,pow=1)=>{const g=create(i,w,T,pow);while(!g.end&&g.t<240)step(g,1/30);return g};
if(process.argv[1].endsWith('balance.mjs'))for(let i=1;i<6;i++)for(const k in plan){const r=[];for(let w=1;w<6;w++){let B=0;for(B=20000;B<=1800000;B+=20000)if(play(i,w,build(plan[k],B)).end===1)break;r.push(B>18e5?'守不住':B/1e4+'萬')}console.log('島',i,k,r.join(' / '),'第5波秒數',Math.round(play(i,5,build(plan[k],18e5)).t))}
