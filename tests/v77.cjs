const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync(require.resolve('../site/index.html'), 'utf8').replaceAll('\r','');
function cut(a,b) {
  const i=html.indexOf(a), j=html.indexOf(b,i+a.length);
  if(i<0 || j<0) throw Error('Missing v77 source: '+a+' / '+b);
  return html.slice(i,j);
}
const line = a => cut(a,'\n');

// Only the vector operations used by the extracted core. Rotation is about Y.
class V3 {
  constructor(x=0,y=0,z=0){Object.assign(this,{x,y,z})}
  clone(){return new V3(this.x,this.y,this.z)}
  copy(p){Object.assign(this,p);return this}
  length(){return Math.hypot(this.x,this.y,this.z)}
  distanceTo(p){return this.clone().sub(p).length()}
  sub(p){return this.addScaledVector(p,-1)}
  addScaledVector(p,k){this.x+=p.x*k;this.y+=p.y*k;this.z+=p.z*k;return this}
  multiplyScalar(k){this.x*=k;this.y*=k;this.z*=k;return this}
  applyAxisAngle(_,a){const c=Math.cos(a),s=Math.sin(a),x=this.x;this.x=x*c+this.z*s;this.z=this.z*c-x*s;return this}
  toArray(){return [this.x,this.y,this.z]}
}

// Compile once. Each match gets its own mutable state and random stream.
const splitPhysics=html.includes('const {W,L,K}=COURT');
const core = [
  line(splitPhysics?'const {W,L,K}=COURT':'const W=6.1'),
  line(splitPhysics?'const {G,BR,NETH}=PHYS':'const G=9.8'),line('const CH={moon:'),
  cut('const TRAIT={','const P=makeAthlete'),
  cut('const mateOf=A=>','const nearestOf='),
  cut(splitPhysics?'function phys(':'const SUB=1/240','// ---------- game state'),
  cut('const DIFF={easy:', 'function proOpen('),
  cut('function serveSpots(', 'function setLanes('),
  cut('function aiIntent(', 'const canSmash='),
  cut('function shotTarget(', 'function missWhy('),
  cut('function shotMiss(', 'function shotSafe('),
  cut('function autoAim(', 'function gradeHit('),
  cut('function onBounce(', 'const EXPLAIN='),
  cut('function recordWinner(', '// ---------- athletes per frame'),
].join('\n');

const shared=html.includes('const r=scorePoint(') ? require('../site/shared/pik-shared.js') : {};
const factory=vm.compileFunction(core+'\n'+`
const noop=()=>{},fire=noop,dlog=noop,hint=noop,hud=noop,resetIN=noop,crowd=noop,
 sndBounce=noop,setTimeout=noop,NL=()=>0,mpRemote=()=>false,
 $=()=>({classList:{remove:noop,add:noop}}),mark={},UP=new V3(0,1,0);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),autoP=true,drill=null,now=0;
let state='rally',stT,kitchenWarn,pointWait,FETCH;
`+line('let TARGET=11;')+`
const stats={rallies:[],winners:[0,0],won:[0,0],faults:{},pFaults:{},sideouts:0,kinds:{}};
const B={p:new V3(),v:new V3(),hits:0,bounces:0,last:server};
function player(idx,i){
 const key=Object.keys(CH)[(rotation+i)%6],T=TRAIT[key],H=CH[key].h;
 // Approximate racket offsets instead of loading animation tracks.
 const contact={};
 for(const [k,x,y] of [['forehand',.4,.95],['backhand',-.4,.95],['dink',.25,.5],
 ['volley',.3,1],['bvolley',-.3,1],['smash',.2,2]])
   contact[k]={p:new V3(x,y,.4).multiplyScalar(H/1.62)};
 return {idx,T,H,contact,maxSp:3.9*T.speed,s:idx?-1:1,face:idx?0:Math.PI,holder:{position:new V3()}};
}
const P=player(0,0),AI=player(1,1),P2=player(0,2),AI2=player(1,3);
const ATH=dbl?[P,AI,P2,AI2]:[P,AI],DB={num:2,right:[P,AI],sv:ATH[server]};
function launch(A,n){
 const serve=n==='serve',human=false,d=DIFF[diff],Bc=B.p.clone(),over=0;
 let O=foe(A);
`+cut(' let intent,gr=null,ax;','totalHits++;rallyMax=')+`
 stats.kinds[kind]=(stats.kinds[kind]||0)+1;
}
function fault(A){
`+cut('  if(B.bounces===0&&Math.abs(A.holder.position.z)<K)', ' }else stats.serveRes.push')+`
}
return {B,DB,ATH,score,stats,phys,point,onBounce,predict,aiIntent,aiServe,chooseKind,shotTarget,
 aimShot,flight,inCourt,serveSpots,launch,fault,DIFF,K,W,L,BR,RCV,
 get server(){return server},get state(){return state},resume(){state='rally'}};
`,['V3','Math','diff','dbl','rules','server','score','rotation','scorePoint','COURT','PHYS','stepBall']);
function game({seed=1,diff='mid',dbl=false,rules='std',server=0,score=[0,0],rotation=0,random}={}){
  const math=Object.create(Math);
  math.random=random||(()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296});
  return factory(V3,math,diff,dbl,rules,server,score,rotation,shared.scorePoint,shared.COURT,shared.PHYS,shared.stepBall);
}
module.exports={game,V3};
