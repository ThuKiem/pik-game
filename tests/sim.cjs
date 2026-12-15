const {game,V3}=require('./v77.cjs');
const levels=['easy','mid','hard','pro'];
function scenario(id){
  if(!Number.isInteger(id)||id<0||id>=1000)throw Error('id: 0..999');
  const group=id<960?Math.floor(id/60):id-960;
  const special=id<960?'regular':['deuce','middle','kitchen','power'][Math.floor(group/10)];
  return {id,seed:770000+id,diff:levels[group%4],dbl:special==='middle'||!!(group&4),
    rules:group&8?'fast':'std',server:id%2,rotation:Math.floor(id/2)%6,special};
}
function match(config){
  const {diff,dbl,special}=config;
  const g=game({...config,score:special==='deuce'?[10,10]:[0,0]});
  const {B,stats}=g;
  const d=g.DIFF[diff];
  let seconds=0;
  while(g.state!=='over'){
    if(stats.rallies.length>=500)throw Error('500 rallies, id '+config.id);
    g.resume();
    const {S,R,sp,rp,xs,mates}=g.serveSpots();
    for(const [a,p] of [[S,sp],[R,rp],...mates])a.holder.position.copy(p);
    S.serveX=xs;
    S.srv={k:special==='power'?'tan':g.aiServe()};
    Object.assign(B,{hits:0,shot:null,p:new V3(xs,.9,S.s*g.L/2)});
    g.launch(S,'serve');
    while(g.state==='rally'){
      if(B.hits>250)throw Error('250 hits, id '+config.id);
      const options=B.hits===1?[R]:g.ATH.filter(a=>a.idx!==B.last);
      // Reach approximation: move at rated speed after reaction time.
      const plans=[];
      for(const a of options){
        const pos=a.holder.position;
        if(B.hits>=3 && special==='middle')pos.x=Math.sign(pos.x)*.35;
        if(B.hits>=3 && special==='kitchen')pos.z=a.s*(g.K+.25);
        const plan=g.predict(a,false);
        if(!plan?.D)continue;
        const distance=pos.distanceTo(plan.D);
        const travel=Math.max(0,plan.t-d.react)*a.maxSp*d.sp;
        if(distance<=travel+.55*a.T.reach)plans.push({a,plan,travel,distance});
      }
      const best=plans.sort((a,b)=>a.plan.t-b.plan.t||a.distance-b.distance)[0];
      const frames=best?Math.round(best.plan.t*120):720;
      for(let i=0;i<frames&&g.state==='rally';i++){
        g.phys(B,1/120,g.onBounce);
        seconds+=1/120;
      }
      if(g.state!=='rally')break;
      if(!best)throw Error('No bounce, id '+config.id);
      const {a,plan,travel,distance}=best;
      const pos=a.holder.position;
      if(distance)pos.addScaledVector(plan.D.clone().sub(pos),Math.min(1,travel/distance));
      if(g.fault(a))break;
      if(B.hits<3&&!B.bounces)throw Error('Premature volley, id '+config.id);
      g.launch(a,plan.n);
    }
  }
  const [x,y]=g.score;
  if(Math.max(x,y)<11||Math.abs(x-y)<2||!Number.isFinite(seconds))throw Error('Invalid finish '+config.id);
  return {...config,score:g.score,firstWon:(x>y?0:1)===config.server,
    rallies:stats.rallies.length,longest:Math.max(...stats.rallies),
    flightSeconds:+seconds.toFixed(2),kinds:stats.kinds,faults:stats.faults};
}
if(require.main===module){
  const arg=process.argv[2];
  const ids=arg==='--all'?Array.from({length:1000},(_,i)=>i):
    arg===undefined?Array.from({length:16},(_,i)=>i*60+i%2):[Number(arg)];
  for(const id of ids)console.log(JSON.stringify(match(scenario(id))));
}
module.exports={scenario,match};
