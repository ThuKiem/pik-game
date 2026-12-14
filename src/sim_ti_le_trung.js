// Đo tỉ lệ trúng của người chơi theo mức (Trung 14/12): chạy `node src/sim_ti_le_trung.js` từ thư mục gốc.
// Lấy thẳng hàm vật lý, shotTarget và mô hình bóng hỏng trong site/index.html, bắn thử từ cuối sân, giữa sân, vạch bếp.
const fs=require('fs');
class V3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}clone(){return new V3(this.x,this.y,this.z)}multiplyScalar(k){this.x*=k;this.y*=k;this.z*=k;return this}
 addScaledVector(v,k){this.x+=v.x*k;this.y+=v.y*k;this.z+=v.z*k;return this}length(){return Math.hypot(this.x,this.y,this.z)}toArray(){return[this.x,this.y,this.z]}}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));const rn=()=>(Math.random()+Math.random()+Math.random()-1.5)/.5;
const W=6.1,L=13.41,K=2.13;let drill=null,diff='mid',autoP=false;const MPX={on:false},isHard=()=>diff==='hard'||diff==='pro';
const SPM={drive:2,dink:1,drop:1.3,lob:1.6,smash:1.5,short:1,slice:1.5,serve:1.4};
{const s=fs.readFileSync(__dirname+'/../site/index.html','utf8'),i=s.indexOf('const G=9.8,BR=.037'),j=s.indexOf('const VZONE'),a=s.indexOf('function shotTarget('),b=s.indexOf('function aimBase(A){'),c=s.indexOf('const DIFF='),d=s.indexOf('const isHard='),e1=s.indexOf('// Trung 14/12: giao bóng có chấm nhịp'),e2=s.indexOf('function sbarUI(){');
 (0,eval)('var __x=1');globalThis.__src=(s.slice(i,j)+'\n'+s.slice(a,b)+'\n'+s.slice(c,d)+'\n'+s.slice(e1,e2)).split('\n').filter(l=>!l.includes('THREE')).join('\n').replace(/^const /gm,'var ')}
eval(__src);
const A={s:1,serveX:1};
function land(F,v,w){const st={p:F.clone(),v:v.clone(),w,netted:false};let hit=null;for(let i=0;i<1200&&!hit;i++)phys(st,1/120,p=>{hit=p;return true});return{hit,netted:st.netted}}
function one(lv,g,kind,F){diff=lv;
 const aim=Math.random()<.4?0:(Math.random()<.5?-1:1)*(.25+Math.random()*.75);
 const gr={g,aim,ov:0,sp:g==='ok'?.05:g==='late'?.3:.4,e:g==='early'?Math.random()*.25:0};
 const ax=Math.abs(aim)>.2?aim:straightAx(F);let{tx,tz,T,w}=shotTarget(A,kind,'giu',ax,F);const o=-1;
 tx+=rn()*gr.sp*SPM[kind];tz+=o*rn()*gr.sp*SPM[kind];if(g==='ok'&&kind==='drive')T*=.93;
 const why=missWhy(kind,gr),q={tx,tz,T,w};if(why)shotMiss(why,kind,o,F,q,aim);else shotSafe(q,o);
 const v=q.netV||aimShot(F,q.tx,q.tz,q.T,q.w,.12);const r=land(F,v,q.w);
 const inn=r.hit&&!r.netted&&r.hit.z<0&&inCourt(r.hit,.0);
 return{inn,why,consistent:why?!inn:inn}}
const spots={base:new V3(0.6,.85,6.0),mid:new V3(-.8,.8,4.0),kit:new V3(.4,.6,2.5)};
const kinds={base:['drive','drop','lob','slice'],mid:['drive','drop','slice'],kit:['dink','drive','lob']};
for(const lv of['mid','hard','pro'])for(const g of['ok','early','late']){let n=0,inn=0,bad=0;
 for(const sp in spots)for(const k of kinds[sp])for(let i=0;i<300;i++){const r=one(lv,g,k,spots[sp]);n++;if(r.inn)inn++;if(!r.consistent)bad++}
 console.log(lv,g,'trúng',(inn/n*100).toFixed(1)+'%','không khớp',bad)}
// over-slide
for(const ov of [0.1,0.3,0.5]){diff='hard';let m=0;for(let i=0;i<4000;i++)if(missWhy('drive',{g:'ok',aim:1,ov})==='wide')m++;console.log('ov',ov,'hard wide',(m/40).toFixed(1)+'%')}
// máy: DIFF.err (lệch lớn) và AIMISS (hỏng thêm), bắn từ cùng các chỗ
for(const lv of['easy','mid','hard','pro']){diff=lv;let n=0,inn=0;
 for(const sp in spots)for(const k of kinds[sp])for(let i=0;i<300;i++){const F=spots[sp],ax=(Math.random()-.5)*1.8,o=-1;let{tx,tz,T,w}=shotTarget(A,k,'giu',ax,F);
  const e=DIFF[lv].err*(k==='smash'?.5:1);if(Math.random()<e){tx+=(Math.random()<.5?-1:1)*(1.2+Math.random()*1.2);tz+=o*(Math.random()*1.6)}else{tx+=(Math.random()-.5)*.6;tz+=o*(Math.random()-.5)*.6}
  const q={tx,tz,T,w};if(Math.random()<(AIMISS[lv]||0))shotMiss(['long','net','wide'][Math.floor(Math.random()*3)],k,o,F,q,ax);
  const r=land(F,q.netV||aimShot(F,q.tx,q.tz,q.T,q.w,.12),q.w);n++;if(r.hit&&!r.netted&&r.hit.z<0&&inCourt(r.hit,0))inn++}
 console.log('máy',lv,'trúng',(inn/n*100).toFixed(1)+'%')}
// giao bóng (Khó, Pro): ô giao chéo bên trái người giao (serveX>0), giao từ cuối sân
for(const lv of['hard','pro'])for(const g of['ok','early','late']){diff=lv;let n=0,inn=0,bad=0;
 for(const k of['giu','tan','bat'])for(let i=0;i<600;i++){const F=new V3(1.2,.9,6.6),o=-1;let{tx,tz,T,w}=shotTarget(A,'serve',k,0,F);const sp={giu:.05,tan:.12,bat:.14}[k];tx+=rn()*sp*1.4;tz+=o*rn()*sp*1.4;
  const why=serveMissWhy({g,ov:0},k),q={tx,tz,T,w};if(why)shotMiss(why,'serve',o,F,q,0);const r=land(F,q.netV||aimShot(F,q.tx,q.tz,q.T,q.w,.12),q.w);
  const ok=r.hit&&!r.netted&&r.hit.z<-K&&inCourt(r.hit,.02)&&Math.sign(r.hit.x)!==Math.sign(A.serveX);n++;if(ok)inn++;if(!!why===ok)bad++}
 console.log('giao',lv,g,'vào',(inn/n*100).toFixed(1)+'%','không khớp',bad)}
