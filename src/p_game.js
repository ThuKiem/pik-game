// ================= MATCH =================
const V3=THREE.Vector3,UP=new V3(0,1,0),Q4=THREE.Quaternion,clamp=THREE.MathUtils.clamp;
const ss=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const rn=()=>(Math.random()+Math.random()+Math.random()-1.5)/.5; // ~ normal, sd 1
const HASH=location.hash,DBGLOG=HASH.includes('log'),TESTBOT=HASH.includes('bot');
const dlog=(...a)=>{if(DBGLOG)console.log(...a)};
const ONCE=['forehand','volley','smash','backhand','bvolley','dink'],STROKES=ONCE,GROUND={forehand:1,backhand:1,dink:1};
const clips={};
for(const[name,c]of Object.entries(data.clips)){
 const times=Array.from({length:c.n},(_,i)=>i*c.dt),tracks=[];
 JN.forEach((j,ji)=>tracks.push(new THREE.QuaternionKeyframeTrack(j.name+'.quaternion',times,c.q[ji].flat())));
 tracks.push(new THREE.VectorKeyframeTrack('Hips.position',times,c.root.flatMap(p=>[0,p[1],0])));
 clips[name]=new THREE.AnimationClip(name,c.dt*(c.n-1),tracks);
}
function makeAthlete(idx){
 const root=new THREE.Group();root.scale.setScalar(.01);
 const holder=new THREE.Group();holder.add(root);scene.add(holder);
 const bones={};for(const j of JD){if(j.end)continue;const b=new THREE.Bone();b.name=j.name;b.position.fromArray(j.off);bones[j.name]=b;(j.parent?bones[j.parent]:root).add(b)}
 const mixer=new THREE.AnimationMixer(root),actions={};
 for(const n in clips){const a=mixer.clipAction(clips[n]);actions[n]=a;if(ONCE.includes(n)){a.setLoop(THREE.LoopOnce);a.clampWhenFinished=true}}
 const A={idx,s:idx===0?1:-1,face:idx===0?Math.PI:0,root,holder,bones,mixer,actions,cur:null,curName:'',C:null,contact:{},vel:new V3(),yawT:0,swing:null,plan:null,react:0,home:new V3(),srv:null,reach:null};
 mixer.addEventListener('finished',e=>{if(e.action===A.cur){A.swing=null;play(A,'ready',.3)}});
 return A;
}
function play(A,n,fade=.25){const a=A.actions[n];if(A.cur===a&&!ONCE.includes(n))return a;
 a.reset();a.setEffectiveTimeScale(1);a.setEffectiveWeight(1);a.play();
 if(A.cur&&A.cur!==a)A.cur.crossFadeTo(a,fade,false);else a.fadeIn(fade);A.cur=a;A.curName=n;return a}
const _hq=new Q4(),_v=new V3(),Qs={},Wq=new Map();
for(const j of JN)Qs[j.name]=new Q4();
function sync(A){
 const C=A.C;if(!C)return;
 A.holder.updateMatrixWorld(true);A.holder.getWorldQuaternion(_hq).invert();
 for(const j of JN)A.bones[j.name].getWorldQuaternion(Qs[j.name]).premultiply(_hq);
 const D={};for(const t in C.corr){const c=C.corr[t];D[t]=Qs[c.src].clone().multiply(c.CR)}
 if(C.B.Spine)D.Spine=Qs.Hips.clone().slerp(Qs.Chest,1/3).multiply(C.B.Spine.userData.restW);
 if(C.B.Spine1)D.Spine1=Qs.Hips.clone().slerp(Qs.Chest,2/3).multiply(C.B.Spine1.userData.restW);
 Wq.clear();
 for(const b of C.order){const pw=b===C.B.Hips?C.hipsParentW:Wq.get(b.parent);let d=D[C.nm.get(b)];
  if(!d)d=pw.clone().multiply(b.userData.restQ);Wq.set(b,d);b.quaternion.copy(pw).invert().multiply(d)}
 A.bones.Hips.getWorldPosition(_v);A.holder.worldToLocal(_v);
 C.B.Hips.position.set(C.hipsRest.x,_v.y*C.k,C.hipsRest.z).applyMatrix4(C.hipsParentInv);
}
function measure(A){
 const hp=A.holder.position.clone(),hr=A.holder.rotation.y;
 for(const n of STROKES){
  A.mixer.stopAllAction();const a=A.actions[n];a.reset();a.setEffectiveWeight(1);a.play();A.mixer.setTime(data.clips[n].hit);
  A.holder.position.set(0,0,0);A.holder.rotation.y=0;sync(A);A.holder.updateMatrixWorld(true);
  const p=new V3();A.C.padG.userData.face.getWorldPosition(p);A.contact[n]={p};a.stop();
 }
 A.mixer.stopAllAction();A.holder.position.copy(hp);A.holder.rotation.y=hr;A.cur=null;
}
async function setAthChar(A,key){
 if(!cache[key])cache[key]=await buildChar(key);
 if(A.C)A.holder.remove(A.C.wrap);A.C=cache[key];A.holder.add(A.C.wrap);applyLook(A.C);
 measure(A);play(A,'ready',0);
 A.T=TRAIT[key];A.maxSp=3.9*A.T.speed;A.runSp=data.clips.run.speed/100*A.C.k;A.H=CH[key].h;A.meter=0;A.spReady=false;
}
// character traits (plan: reach, run speed, power, and one special shot each)
const TRAIT={
 truu:{reach:1.12,speed:1.0,power:1.12,win:1,bar:[90,60,90],sp:'thunder',spName:'Thunder Smash',spDesc:'Đầy Hứng khởi thì cú Tấn công kế tiếp nhanh hơn 30%.',note:'Tay dài, đánh mạnh nhất'},
 moon:{reach:1.0,speed:1.03,power:1.0,win:1.4,bar:[65,72,65],sp:'perfect',spName:'Perfect Shot',spDesc:'Vòng nhịp rộng hơn, dễ Chuẩn. Đầy Hứng khởi thì cú kế tiếp rơi đúng góc xa.',note:'Nhanh, dễ Chuẩn'},
 lyn:{reach:.93,speed:1.15,power:.93,win:1,vreflex:.55,bar:[54,92,45],sp:'flash',spName:'Flash Volley',spDesc:'Phản xạ Volley nhanh ở lưới. Đầy Hứng khởi thì cú đánh kế tiếp ở gần lưới cắm chéo góc rất nhanh.',note:'Chạy rất nhanh, vô lê giỏi'},
 su:{reach:.82,speed:1.08,power:.86,win:1,bar:[35,78,32],sp:'lowdink',spName:'Net Dink',spDesc:'Đầy Hứng khởi thì cú Giữ bóng kế tiếp là quả Dink sát lưới, nảy rất thấp.',note:'Nhỏ nhất, bỏ nhỏ khéo'}};
const P=makeAthlete(0),AI=makeAthlete(1),ATH=[P,AI];

// ---------- arm IK (two bones) on the character rig ----------
function setWorldQ(b,qw){const pq=b.parent.getWorldQuaternion(new Q4());b.quaternion.copy(pq.invert().multiply(qw));b.updateMatrixWorld(true)}
function rotTo(b,from,to){if(from.lengthSq()<1e-10||to.lengthSq()<1e-10)return;const r=new Q4().setFromUnitVectors(from.normalize(),to.normalize());setWorldQ(b,r.multiply(b.getWorldQuaternion(new Q4())))}
function ik2(up,lo,hand,T,pole,wgt,handQ){
 if(wgt<=.001)return;
 const q0u=up.quaternion.clone(),q0l=lo.quaternion.clone(),q0h=hand.quaternion.clone();
 const S=up.getWorldPosition(new V3()),E=lo.getWorldPosition(new V3()),Wr=hand.getWorldPosition(new V3());
 const a=S.distanceTo(E),b=E.distanceTo(Wr),d=T.clone().sub(S);
 const c=clamp(d.length(),Math.abs(a-b)+.01,(a+b)*.999);d.normalize();
 const pv=pole.clone().sub(S);pv.addScaledVector(d,-pv.dot(d));if(pv.lengthSq()<1e-8)pv.set(0,-1,0);pv.normalize();
 const ca=clamp((a*a+c*c-b*b)/(2*a*c),-1,1),sa=Math.sqrt(1-ca*ca);
 const E2=S.clone().addScaledVector(d,a*ca).addScaledVector(pv,a*sa),W2=S.clone().addScaledVector(d,c);
 rotTo(up,E.clone().sub(S),E2.clone().sub(S));
 const E3=lo.getWorldPosition(new V3()),W3=hand.getWorldPosition(new V3());
 rotTo(lo,W3.sub(E3),W2.sub(E3));
 if(handQ)setWorldQ(hand,handQ);
 if(wgt<.999){up.quaternion.copy(q0u.slerp(up.quaternion,wgt));lo.quaternion.copy(q0l.slerp(lo.quaternion,wgt));hand.quaternion.copy(q0h.slerp(hand.quaternion,wgt))}
 up.updateMatrixWorld(true);
}
const dirW=(A,v)=>v.clone().applyQuaternion(A.holder.quaternion);
const ptW=(A,v)=>A.holder.localToWorld(v.clone());

// ---------- underhand drop serve: the ball is held in the left hand, dropped, and hit below the waist ----------
const SAXIS=new V3(-1,0,0); // holder-local swing axis: forward is +z, so rotating about -x swings the arm down then forward
function planServe(S){
 S.holder.updateMatrixWorld(true);
 const Bn=S.C.B,wp=n=>Bn[n].getWorldPosition(new V3()),loc=p=>S.holder.worldToLocal(p);
 const sR=loc(wp('RightArm')),sL=loc(wp('LeftArm'));
 const aR=wp('RightArm').distanceTo(wp('RightForeArm'))+wp('RightForeArm').distanceTo(wp('RightHand'));
 const aL=wp('LeftArm').distanceTo(wp('LeftForeArm'))+wp('LeftForeArm').distanceTo(wp('LeftHand'));
 const Lp=S.C.padG.userData.face.getWorldPosition(new V3()).distanceTo(wp('RightHand'));
 const Hh=S.H;
 let wl=new V3(-.03*Hh,.62*Hh+.06,.2*Hh);const vL=wl.clone().sub(sL);if(vL.length()>aL*.95)wl=sL.clone().add(vL.setLength(aL*.95));
 const H=wl.clone().add(new V3(0,-.06,0));
 const fwd=new V3(0,0,1);let h=.27*Hh/1.62,Pc,dc,wc;
 for(let k=0;k<12;k++){Pc=H.clone().add(new V3(0,-h,0));const straight=Pc.clone().sub(sR).normalize();let ok=false;
  for(let j=0;j<=6;j++){const d=new V3(0,-.82,.57).normalize().lerp(straight,j/6).normalize(),w=Pc.clone().addScaledVector(d,-Lp);if(w.distanceTo(sR)<=aR*.97){dc=d;wc=w;ok=true;break}}
  if(ok)break;if(k===11||h<=.13){dc=straight;wc=Pc.clone().addScaledVector(dc,-Lp);break}h=Math.max(.12,h-.03)}
 const nc=fwd.clone().addScaledVector(dc,-fwd.dot(dc)).normalize();
 return{planned:true,started:false,released:false,hit:false,t:0,w0:0,k:'giu',aim:0,wl,H,Pc,dc,nc,rel:wc.clone().sub(sR),h,drop:Math.sqrt(2*h/G),tc:.8,trel:0};
}
function serveTheta(t,tc){const t0=tc-.35,t1=t0+.709;if(t<t0)return -.35-1.1*ss(t/t0);if(t<t1)return -1.45+2.95*ss((t-t0)/(t1-t0));return 1.5}
const _padInv=new Q4();
function postIK(A){
 const S=A.srv,rc=A.reach;if(!A.C)return;
 const Bn=A.C.B;
 if(S&&S.planned){
  const t=S.t,ramp=Math.min(1,S.w0/.3);
  const wR=(S.started?(t<S.tc+.45?1:Math.max(0,1-(t-S.tc-.45)/.3)):1)*ramp;
  const wL=!S.released?ramp:Math.max(0,1-(t-S.trel-.12)/.3);
  const th=S.started?serveTheta(t,S.tc):-.35,rq=new Q4().setFromAxisAngle(SAXIS,th);
  const sRw=Bn.RightArm.getWorldPosition(new V3());
  const wrist=sRw.clone().add(dirW(A,S.rel.clone().applyQuaternion(rq)));
  const d=dirW(A,S.dc.clone().applyQuaternion(rq)),n=dirW(A,S.nc.clone().applyQuaternion(rq)),y=d.clone().negate(),z=new V3().crossVectors(n,y);
  const padQ=new Q4().setFromRotationMatrix(new THREE.Matrix4().makeBasis(n,y,z));
  const handQ=padQ.multiply(_padInv.copy(A.C.padG.quaternion).invert());
  ik2(Bn.RightArm,Bn.RightForeArm,Bn.RightHand,wrist,sRw.clone().add(dirW(A,new V3(-.3,-.25,-.5))),wR,handQ);
  const sLw=Bn.LeftArm.getWorldPosition(new V3());
  ik2(Bn.LeftArm,Bn.LeftForeArm,Bn.LeftHand,ptW(A,S.wl),sLw.clone().add(dirW(A,new V3(.4,-.5,.05))),wL,null);
 }
 if(rc){
  const left=rc.Tc-now,w=left>0?ss(1-left/.3):Math.max(0,1+left/.22);
  if(left<-.22)A.reach=null;
  else if(w>.01&&rc.d.lengthSq()>1e-4){
   const cr=clamp(-rc.d.y-.42,0,.3)*w;if(cr>.01)crouch(A,cr);
   // move the paddle face by d; if the arm cannot reach, tilt the paddle toward the ball (head lower than the wrist for low balls)
   const Wr=Bn.RightHand.getWorldPosition(new V3()),E=Bn.RightForeArm.getWorldPosition(new V3()),Sh=Bn.RightArm.getWorldPosition(new V3()),hq=Bn.RightHand.getWorldQuaternion(new Q4());
   const Fc=A.C.padG.userData.face.getWorldPosition(new V3()),Lp=Fc.distanceTo(Wr),u=Fc.clone().sub(Wr).normalize(),Fd=Fc.addScaledVector(rc.d,w);
   const aR=Sh.distanceTo(E)+E.distanceTo(Wr),toB=Fd.clone().sub(Sh).normalize();let uj=u,wj=Fd.clone().addScaledVector(u,-Lp);
   for(let j=1;j<=8&&wj.distanceTo(Sh)>aR*.98;j++){uj=u.clone().lerp(toB,j/8).normalize();wj=Fd.clone().addScaledVector(uj,-Lp)}
   const hq2=new Q4().setFromUnitVectors(u,uj).multiply(hq);
   ik2(Bn.RightArm,Bn.RightForeArm,Bn.RightHand,wj,E,1,hq2);
  }
 }
}
// bend the knees: lower the hips and keep both feet planted
function crouch(A,c){const Bn=A.C.B,ft=[],legs=[['LeftUpLeg','LeftLeg','LeftFoot'],['RightUpLeg','RightLeg','RightFoot']];
 for(const[u,l,f]of legs)ft.push([Bn[f].getWorldPosition(new V3()),Bn[f].getWorldQuaternion(new Q4()),Bn[l].getWorldPosition(new V3())]);
 const hw=Bn.Hips.getWorldPosition(new V3());hw.y-=c;Bn.Hips.parent.updateWorldMatrix(true,false);Bn.Hips.position.copy(Bn.Hips.parent.worldToLocal(hw));Bn.Hips.updateMatrixWorld(true);
 const fw=dirW(A,new V3(0,0,1));
 legs.forEach(([u,l,f],i)=>ik2(Bn[u],Bn[l],Bn[f],ft[i][0],ft[i][2].clone().addScaledVector(fw,.5),1,ft[i][1]))}
function postIK2(A){if(!A.C||state==='menu')return;
 const t=now-(A.split||-9);if(state==='rally'&&t<.32&&!(A.swing&&!A.swing.done))crouch(A,.07*Math.sin(Math.PI*t/.32));
 // head follows the ball
 const hd=A.C.B.Head;if(!hd)return;const hp=hd.getWorldPosition(new V3()),to=B.p.clone().sub(hp);if(to.lengthSq()<.04)return;to.normalize();
 const fw=dirW(A,new V3(0,-.15,1)).normalize(),ang=fw.angleTo(to),k=ang>1.1?1.1/ang:1;
 const q=new Q4().slerp(new Q4().setFromUnitVectors(fw,to),k*.75);A.lookQ=(A.lookQ||new Q4()).slerp(q,.25);
 setWorldQ(hd,A.lookQ.clone().multiply(hd.getWorldQuaternion(new Q4())))}
function ballInHand(A){const p=A.C.B.LeftHand.getWorldPosition(new V3());p.y-=.06;B.p.copy(p);B.v.set(0,0,0)}

// ---------- ball physics: gravity, air drag, spin ----------
const G=9.8,BR=.037,NETH=.89,KD=.035,KM=.0018;
const ball=new THREE.Mesh(new THREE.SphereGeometry(.045,20,14),new THREE.MeshStandardMaterial({color:0xe4f532,roughness:.5,emissive:0x3a4400}));ball.castShadow=true;scene.add(ball);
const blob=new THREE.Mesh(new THREE.CircleGeometry(.06,20),new THREE.MeshBasicMaterial({color:0x10182a,transparent:true,opacity:.45,depthWrite:false}));blob.rotation.x=-Math.PI/2;scene.add(blob);
const mark=new THREE.Mesh(new THREE.RingGeometry(.16,.24,32),new THREE.MeshBasicMaterial({color:0xffd23f,transparent:true,opacity:.85,depthWrite:false,side:THREE.DoubleSide}));mark.rotation.x=-Math.PI/2;mark.visible=false;scene.add(mark);
const trailN=14,trail=new THREE.Line(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(trailN*3),3)),new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.55}));trail.frustumCulled=false;scene.add(trail);
const B={p:new V3(0,1,5),v:new V3(),w:0,live:false,held:null,drop:false,last:0,bounces:0,netted:false,hits:0};
const SUB=1/240;
function phys(s,dt,onBounce){ // s:{p,v,w,netted}
 let t=0;while(t<dt-1e-9){const h=Math.min(SUB,dt-t);t+=h;
  const z0=s.p.z,sp=s.v.length(),vh=Math.hypot(s.v.x,s.v.z),w=s.w||0;
  s.v.multiplyScalar(1-KD*sp*h);s.v.y-=(G+KM*w*vh)*h;s.p.addScaledVector(s.v,h);
  if(!s.netted&&Math.sign(z0)!==Math.sign(s.p.z)&&Math.abs(s.p.x)<W/2+.3&&s.p.y<NETH+BR){s.netted=true;s.p.z=z0>0?BR:-BR;s.v.z*=-.15;s.v.x*=.3;s.v.y=Math.min(s.v.y,0)}
  if(s.p.y<BR&&s.v.y<0){s.p.y=BR;s.v.y=-s.v.y*(w<-35?.4:.63);const f=.78+clamp(w*.0012,-.1,.08);s.v.x*=f;s.v.z*=f;s.w=w*.4;if(s.v.y<.35)s.v.y=0;if(onBounce&&onBounce(s.p.clone()))return}}
}
const inCourt=(p,m=0)=>Math.abs(p.x)<=W/2+m&&Math.abs(p.z)<=L/2+m;
function shotVel(from,tgt,T){const v=new V3((tgt.x-from.x)/T,0,(tgt.z-from.z)/T);v.y=(tgt.y-from.y+.5*G*T*T)/T;return v}
function flight(from,v,w){const s={p:from.clone(),v:v.clone(),w,netted:true};let t=0,netY=null,hit=null;
 for(let i=0;i<500&&!hit;i++){const z0=s.p.z;phys(s,1/120,p=>{hit=p;return true});t+=1/120;if(netY===null&&Math.sign(z0)!==Math.sign(s.p.z))netY=s.p.y}
 return{p:hit||s.p,t,netY}}
// solve the launch velocity so the ball (with drag and spin) lands on the target, clearing the net
function aimShot(from,tx,tz,T,w=0,clr=.12){let v;
 for(let k=0;k<7;k++){v=shotVel(from,new V3(tx,BR,tz),T);let r;
  for(let i=0;i<9;i++){r=flight(from,v,w);const ex=tx-r.p.x,ez=tz-r.p.z;if(Math.hypot(ex,ez)<.04&&Math.abs(r.t-T)<.03)break;v.x+=ex/r.t;v.z+=ez/r.t;v.y+=G*(T-r.t)/2}
  if(r.netY!==null&&r.netY<NETH+clr){T*=1.08;continue}break}
 return v}

// ---------- prediction: where & when the receiver should meet the ball ----------
function predict(A,noV){
 const spM=A===AI?DIFF[diff].sp:1,rx=(A===AI||autoP)?DIFF[diff].react:0;
 const reach=(n,pt,t)=>standFor(A,n,pt).distanceTo(A.holder.position)/(A.maxSp*spM)+rx*(n==='volley'?.5*(A.T.vreflex||1):1)+({volley:.12*(A.T.vreflex||1),smash:.3,forehand:.45}[n])<t;
 if(!B.live||B.last===A.idx)return null;
 const s={p:B.p.clone(),v:B.v.clone(),w:B.w,netted:B.netted};let bc=0,t=0,prevY=s.p.y,prevZ=s.p.z,res=null,outFlag=false;
 const allowV=B.hits>=3&&!noV,hf=A.contact.forehand.p.y,hs=A.contact.smash.p.y,hT=hf-.35*A.H/1.62;let c1=null,c2=null;
 for(let i=0;i<360&&!res;i++){
  const dt=1/120;let bounced=false;
  phys(s,dt,p=>{if(p.z*A.s>0){bc++;bounced=true;if(bc===1&&!inCourt(p,.02))outFlag=true}else{res={none:true}}return false});
  t+=dt;if(s.netted&&s.p.z*A.s<=0.05){return null}
  const onSide=s.p.z*A.s>.3,desc=s.v.y<0;
  if(outFlag)return{out:true,bounce:s.p.clone()};
  if(onSide&&bc===0&&allowV){
   if(desc&&prevY>=hs&&s.p.y<hs&&Math.abs(s.p.z)>2.2&&reach('smash',s.p,t))res={n:'smash',P:s.p.clone(),t};
   else{const lineZ=A.holder.position.z+A.contact.volley.p.clone().applyAxisAngle(UP,A.face).z;
    if((prevZ-lineZ)*(s.p.z-lineZ)<=0&&s.p.y>.35&&s.p.y<hs+.25&&Math.abs(s.p.z)>K-.3&&reach('volley',s.p,t))res={n:s.p.y>hs-.15?'smash':'volley',P:s.p.clone(),t}}
  }
  if(onSide&&bc===1&&!bounced){ // groundstroke: first chance at about waist height, or later (lower) if that one cannot be reached
   if(desc&&!c1&&((prevY>=hT&&s.p.y<hT)||(prevY<hT&&s.p.y>=.25)))c1={n:'forehand',P:s.p.clone(),t};
   if(desc&&c1&&s.p.y>=.3)c2={n:'forehand',P:s.p.clone(),t};
  }
  if(c1&&(bc>=2||(desc&&s.p.y<.3)||i===359)){res=reach('forehand',c1.P,c1.t)||!c2?c1:c2;break}
  if(bc>=2)return null;
  prevY=s.p.y;prevZ=s.p.z;
 }
 if(!res||res.none)return null;
 res.n=pickStroke(A,res.n,res.P);res.D=standFor(A,res.n,res.P);res.T=now+res.t;
 return res;
}
function pickStroke(A,n,Pt){const h=A.holder.position,d=c=>standFor(A,c,Pt).distanceTo(h);
 if(n==='forehand'){if(Pt.y<.72*A.H/1.62&&Math.abs(Pt.z)<K+1.3&&d('dink')<d('forehand')+.6)return'dink';return d('backhand')<d('forehand')-.25?'backhand':'forehand'}
 if(n==='volley')return d('bvolley')<d('volley')-.25?'bvolley':'volley';return n}
function standFor(A,n,Pt){const off=A.contact[n].p.clone().applyAxisAngle(UP,A.face);const D=Pt.clone().sub(off);D.y=0;return D}
function bouncePoint(){const s={p:B.p.clone(),v:B.v.clone(),w:B.w,netted:B.netted};let bp=null;for(let i=0;i<300&&!bp;i++)phys(s,1/120,p=>{bp=p;return true});return bp}

// ---------- game state ----------
const DIFF={easy:{name:'Dễ',sp:.78,err:.26,react:.42,deep:.55},mid:{name:'Vừa',sp:.93,err:.13,react:.24,deep:.75},hard:{name:'Khó',sp:1.06,err:.05,react:.1,deep:.9}};
let diff='mid',assist=true,autoP=false,rules='std';
const RULES={std:{name:'Chuẩn',d:'Chỉ bên giao được điểm, thua pha thì đổi giao'},fast:{name:'Nhanh',d:'Pha nào cũng tính điểm'}};
const newStats=()=>({specials:[0,0],pFaults:{},sideouts:0,faults:{},res:[],miss:0,far:0,grades:{},kinds:{},rallies:[],serves:0,serveRes:[]});
let stats=newStats();let pointWait=1.7;const seenRule=new Set(),hintN={};
let now=0,state='menu',stT=0,server=0,score=[0,0],rallyMax=0,totalHits=0;
let TARGET=11;
// đợt 2: điểm báo tin để các chế độ mới (giải, thử thách) theo dõi trận mà không sửa code trận
const HOOKS={},onHook=(e,f)=>(HOOKS[e]=HOOKS[e]||[]).push(f),fire=(e,...a)=>(HOOKS[e]||[]).forEach(f=>f(...a));
// three intents: the game picks the actual shot from the situation and names it
const INTENT={giu:{name:'Giữ bóng',col:0x1d4ed8,css:'#1d4ed8'},tan:{name:'Tấn công',col:0xc2410c,css:'#c2410c'},bat:{name:'Bất ngờ',col:0x7e22ce,css:'#7e22ce'}};
const SHOTNAME={dink:'Dink',drop:'Drop',drive:'Drive',lob:'Lob',smash:'Smash',short:'Angle',serve:'Serve'};
const SERVENAME={giu:'Deep serve',tan:'Power serve',bat:'Angle serve'};
const PAIR={giu:['dink','drop'],tan:['drive','smash'],bat:['short','lob']};
const SHOTINT={dink:'giu',drop:'giu',drive:'tan',smash:'tan',lob:'bat',short:'bat'};
const SPM={drive:2,dink:1,drop:1.3,lob:1.6,smash:1.5,short:1,serve:1.4};
const WIN={easy:.6,mid:.14,hard:.09};
const GRADE={ok:'Chuẩn!',early:'Sớm',late:'Muộn',weak:'Đỡ vụng',wild:'Lệch hướng'};
function pos(A,x,z){A.holder.position.set(x,0,z);A.vel.set(0,0,0);A.holder.rotation.y=A.face;A.yawT=A.face}
function serveSpots(){const S=ATH[server],R=ATH[1-server],even=score[server]%2===0,xs=(even?1:-1)*(server===0?1:-1)*1.0;
 return{S,R,xs,even,sp:new V3(xs,0,S.s*(L/2+.35)),rp:new V3(-xs,0,R.s*(L/2+.25))}}
function setupServe(){
 state='serve';stT=0;B.live=false;B.netted=false;B.bounces=0;B.hits=0;B.drop=false;B.w=0;mark.visible=false;
 const{S,R,xs,sp,rp,even}=serveSpots();
 pos(S,sp.x,sp.z);pos(R,rp.x,rp.z);
 for(const A of ATH){A.swing=null;A.plan=null;A.reach=null;A.srv=null;A.walkTo=null;play(A,'ready',.2)}
 S.serveX=xs;S.srv={planned:false,started:false,released:false,hit:false,t:0,w0:0};B.held=S;
 resetIN();hud();
 say(server===0?(autoP?'Máy (bạn) giao bóng':'Bạn giao bóng'):'Máy giao bóng',1.2);
 if(!autoP){
  if(server===0){if((hintN.srvhow||0)<2)ruleHint('srvhow',diff==='easy'?'Giao bóng: chạm một nút bất kỳ, hoặc chờ 2 giây máy tự giao.':'Giao bóng: nhấn rồi thả một nút. Giữ bóng giao an toàn, Tấn công giao sâu, Bất ngờ giao góc.');
   else ruleHint('side','Bạn giao từ ô bên '+(even?'PHẢI (điểm của bạn chẵn)':'TRÁI (điểm của bạn lẻ)')+', chéo sang ô đối diện.')}
  else ruleHint('b1','Bóng giao phải nảy rồi mới được đánh.')}
}
function ruleHint(key,t){const lim=diff==='hard'?1:99;hintN[key]=(hintN[key]||0)+1;if(hintN[key]<=lim)hint(t);else hint('')}
function hint(t){const el=$('hint');el.textContent=t;el.hidden=!t}
const LEAD={forehand:.55,volley:.42,smash:.6,backhand:.55,bvolley:.42,dink:.42};
function startSwing(A,n){A.swing={n,done:false};A.yawT=A.face;A.vel.multiplyScalar(.5);const a=play(A,n,.1);
 const left=A.plan?Math.max(.05,A.plan.T-now):LEAD[n];a.time=Math.max(0,data.clips[n].hit-left);
 A.reach={d:new V3(),Tc:A.plan?A.plan.T:now+left,frozen:false}}
function doServe(k='giu',aim=0){const S=ATH[server];if(state!=='serve'||!S.srv||S.srv.started)return;
 if(!S.srv.planned)S.srv=planServe(S);Object.assign(S.srv,{started:true,t:0,k,aim});if(S===P&&!autoP){hint('');resetIN()}}
function aiIntent(A,lvl=diff){const O=ATH[1-A.idx],oz=Math.abs(O.holder.position.z),az=Math.abs(A.holder.position.z),r=Math.random();
 if(lvl==='easy')return r<.65?'giu':r<.92?'tan':'bat';
 if(lvl==='mid'){if(az<4)return r<.55?'giu':r<.88?'tan':'bat';return r<.4?'giu':r<.88?'tan':'bat'}
 if(oz<3.2&&r<.22)return'bat';if(az<4)return r<.62?'giu':'tan';if(oz>5)return r<.5?'giu':r<.9?'tan':'bat';return r<.35?'giu':'tan'}
function aiServe(){const r=Math.random();if(diff==='easy')return'giu';if(diff==='mid')return r<.75?'giu':'tan';return r<.5?'giu':r<.85?'tan':'bat'}
function chooseKind(A,intent,n,F){
 const O=ATH[1-A.idx],oz=Math.abs(O.holder.position.z),fz=Math.abs(F.z);
 if(n==='smash'&&intent!=='giu'&&F.y>1.45*A.H/1.62)return'smash';
 if(intent==='giu')return fz<K+1.3?'dink':'drop';
 if(intent==='tan')return'drive';
 return oz<4.5?'lob':'short';
}
const canSmash=(A,F)=>F.y>1.15*A.H/1.62;
function humanKind(A,k,n,F,alt){if(diff==='easy')return chooseKind(A,k,n,F);
 const m=PAIR[k][alt?1:0];return m==='smash'&&!canSmash(A,F)?'drive':m}
function recShot(A){const pl=A.plan;if(!pl||pl.out)return null;const F=pl.P,O=ATH[1-A.idx],oz=Math.abs(O.holder.position.z),fz=Math.abs(F.z);
 if(B.hits===1)return{k:'tan',alt:false};
 if(F.y>1.3*A.H/1.62&&fz<6)return{k:'tan',alt:true};
 if(fz<K+1.3)return oz<4.5?{k:'giu',alt:false}:{k:'bat',alt:false};
 return oz<4.5?{k:'giu',alt:true}:{k:'tan',alt:false}}
function shotTarget(A,kind,intent,ax,F,rnd=true){
 const R=()=>rnd?Math.random():.5,o=-A.s,fz=Math.abs(F.z);let tx,tz,T,w;
 switch(kind){
  case'serve':{const sx=-Math.sign(A.serveX||1);
   if(intent==='tan'){tx=sx*W/4+ax*.6;tz=o*(L/2-.75-R()*.5);T=1.12;w=40}
   else if(intent==='bat'){tx=sx*(W/2-.5);tz=o*(K+.9+R()*.6);T=1.3;w=0}
   else{tx=sx*W/4+ax*.6;tz=o*(K+(L/2-K)*(.5+R()*.25));T=1.45;w=10}
   tx=sx*clamp(tx*sx,.35,W/2-.35);break}
  case'drive':tx=ax*W*.4;tz=o*(L/2-1-R()*1.6);T=(fz+Math.abs(tz))/15+.06;w=60;break;
  case'dink':tx=ax*W*.32;tz=o*(K*.45+R()*K*.4);T=Math.max(.85,fz*.11+.55);w=-15;break;
  case'drop':tx=ax*W*.32;tz=o*(K*.5+R()*K*.45);T=fz/7+.6;w=-20;break;
  case'lob':tx=ax*W*.35;tz=o*(L/2-.9-R()*.9);T=1.55+R()*.25;w=25;break;
  case'smash':tx=ax*W*.38;tz=o*(3+R()*2.5);T=(fz+Math.abs(tz))/22+.05;w=40;break;
  default:{const sg=Math.abs(ax)>.15?Math.sign(ax):(R()<.5?-1:1);tx=sg*W*.4;tz=o*(K+.3+R()*.6);T=Math.max(.8,fz/8+.5);w=-25}
 }
 return{tx,tz,T,w}}
function aimBase(A){const away=clamp(-ATH[1-A.idx].holder.position.x/(W/2)*.9,-1,1);return diff==='hard'?0:diff==='mid'?away*.6:away}
function autoAim(A,human){const O=ATH[1-A.idx],away=clamp(-O.holder.position.x/(W/2)*.9,-1,1);
 if(human&&diff==='hard')return(Math.random()-.5)*.4;
 if(human&&diff==='mid')return away*.6+(Math.random()-.5)*.5;
 return clamp(away+(Math.random()-.5)*(human?.4:.8),-1,1)}
function gradeHit(){
 // không bấm: Dễ đỡ vụng (bổng yếu), Vừa đỡ lệch hướng ra ngoài, Khó không vung vợt (xem moveAth)
 if(!IN.k&&!drill)return diff==='easy'?{g:'weak',k:'bat',sp:.35,aim:0}:{g:'wild',k:'tan',sp:0,aim:0};
 if(!IN.k)return{g:'auto',k:diff==='easy'?aiIntent(P,'mid'):'giu',sp:diff==='easy'?.1:.26,aim:0};
 const alt=IN.held?IN.alt:IN.altRel;
 if(diff==='easy'){const a=IN.held?IN.aim:IN.aimRel;if(IN.held)IN.consumed=true;return{g:'ok',k:IN.k,alt,sp:.08,aim:a}}
 if(IN.held){IN.consumed=true;return{g:'late',k:IN.k,alt,sp:.3,aim:IN.aim}}
 const dt=IN.rel-now,w=WIN[diff]*P.T.win;
 if(dt>=-w&&dt<=.02)return{g:'ok',k:IN.k,alt,sp:.05,aim:IN.aimRel};
 return{g:'early',k:IN.k,alt,sp:Math.min(.55,.22+(-dt-w)*.6),aim:IN.aimRel}
}
function setHome(A,kind,F){let z;
 if(kind==='serve')z=L/2-.25;
 else if(B.hits===2)z=K+.45;
 else if(kind==='dink'||kind==='drop'||kind==='short')z=K+.45;
 else if(kind==='lob')z=Math.abs(F.z)<4.5?K+.9:L/2-2.2;
 else z=Math.abs(F.z)<4.5?K+.6:L/2-2.4;
 A.home.set(clamp(F.x*.4,-1.2,1.2),0,A.s*z)}
function hitBall(A,n){
 const F=new V3();A.C.padG.userData.face.getWorldPosition(F);
 const serve=n==='serve',O=ATH[1-A.idx],d=DIFF[diff],human=A===P&&!autoP;
 const Bc=B.p.clone();let over=0;
 if(!serve){
  if(!B.live||B.last===A.idx)return false;
  over=A.plan?clamp(now-A.plan.T,0,.05):0;Bc.addScaledVector(B.v,-over);
  const res=F.distanceTo(Bc);stats.res.push(+res.toFixed(2));
  const lim=(human?(!IN.k&&diff==='easy'&&!drill?.5:diff==='easy'||assist?.6:.45):.55)*A.T.reach; // không bấm thì với kém hơn
  dlog('HIT',A.idx,n,'y',Bc.y.toFixed(2),'alt',IN.altRel,'res',res.toFixed(2),'D',A.plan?A.plan.D.distanceTo(A.holder.position).toFixed(2):'-','reach',A.reach?A.reach.d.length().toFixed(2):'-','dy',(F.y-Bc.y).toFixed(2),'yaw',(A.holder.rotation.y-A.face).toFixed(2),'over',over.toFixed(3));
  if(res>lim){stats.miss++;dlog('MISS',A.idx,n,res.toFixed(2));A.plan=null;return false}
  if(B.bounces===0&&Math.abs(A.holder.position.z)<K){B.live=false;point(1-A.idx,'Vô lê trong vùng bếp');return true}
 }else stats.serveRes.push(+F.distanceTo(Bc).toFixed(2));
 B.held=null;B.drop=false;
 let intent,gr=null,ax;
 if(serve){intent=A.srv.k;ax=human&&Math.abs(A.srv.aim)>.2?A.srv.aim:0}
 else if(human){gr=gradeHit();intent=gr.k;ax=Math.abs(gr.aim)>.2?gr.aim:autoAim(A,true);stats.grades[gr.g]=(stats.grades[gr.g]||0)+1}
 else{intent=B.shot&&B.shot.weak?'tan':aiIntent(A);ax=autoAim(A,false); // bóng đỡ vụng thì máy đập
  if(A.spReady){const sp=A.T.sp,r=Math.random();if(sp==='thunder'&&r<.7)intent='tan';else if(sp==='lowdink'&&r<.7)intent='giu'}}
 const kind=serve?'serve':human&&gr.g==='weak'?'lob':human&&gr.g==='wild'?'drive':human&&gr.g!=='auto'?humanKind(A,intent,n,Bc,gr.alt):chooseKind(A,intent,n,Bc);
 let{tx,tz,T,w}=shotTarget(A,kind,intent,ax,Bc);const o=-A.s;let clr=.12;
 if(drill&&A===AI&&serve&&drill.cur().feed)({tx,tz,T,w}=drillFeed());
 if(gr&&gr.g==='weak'){tx=ax*W*.25;tz=o*(K+.5+Math.random()*1.8);T=1.6+Math.random()*.25;w=0} // đỡ vụng: bóng bổng cao, rơi giữa sân
 if(gr&&gr.g==='wild'){const sg=Math.random()<.5?-1:1;tx=sg*(W/2+.9+Math.random()*1.2);tz=o*(L/2-2.5+Math.random()*2);T=.95+Math.random()*.2;w=20} // lệch hướng: bóng bay ra ngoài biên dọc
 if(kind==='drive'||kind==='smash'||(serve&&intent==='tan'))T/=A.T.power;
 if(kind==='dink'&&A.T.sp==='lowdink'){T*=.94;w=-28}
 // Hứng khởi: a full meter turns the next fitting shot into the character's special
 let special=null;
 if(A.spReady&&!serve&&!drill){const sp=A.T.sp,O2=ATH[1-A.idx];
  if(sp==='thunder'&&(kind==='drive'||kind==='smash')){special=sp;T*=.7;w=80}
  else if(sp==='perfect'){special=sp;tx=clamp(-Math.sign(O2.holder.position.x||1)*W*.42,-W/2+.3,W/2-.3);if(kind==='drive'||kind==='lob')tz=o*(L/2-.5)}
  else if(sp==='flash'&&(n==='volley'||n==='bvolley'||Math.abs(Bc.z)<K+1.2)){special=sp;tx=(Math.random()<.5?-1:1)*W*.44;tz=o*(K+.6+Math.random()*1.2);T=Math.max(.32,T*.7);w=40}
  else if(sp==='lowdink'&&(kind==='dink'||kind==='drop')){special=sp;tz=o*(K*.35+Math.random()*K*.25);T*=.9;w=-45;clr=.035}}
 if(special||(drill&&A===AI)){}
 else if(human){const sp=serve?{giu:.05,tan:.12,bat:.14}[intent]:gr.sp;tx+=rn()*sp*SPM[kind];tz+=o*rn()*sp*SPM[kind];if(gr&&gr.g==='ok'&&(kind==='drive'||kind==='smash'))T*=.93}
 else{const e=d.err*(kind==='smash'?.5:kind==='serve'?.4:1);if(Math.random()<e){tx+=(Math.random()<.5?-1:1)*(1.2+Math.random()*1.2);tz+=o*(Math.random()*1.6)}else{tx+=(Math.random()-.5)*.6;tz+=o*(Math.random()-.5)*.6}}
 B.v.copy(aimShot(Bc,tx,tz,T,w,clr));B.shot={kind,from:Bc.toArray().map(v=>+v.toFixed(2)),tx:+tx.toFixed(2),tz:+tz.toFixed(2),T:+T.toFixed(2),v:B.v.toArray().map(v=>+v.toFixed(2))};B.w=w;if(gr&&gr.g==='weak')B.shot.weak=1;B.p.copy(Bc);if(over>0)phys(B,over,null);if(drill)drillHit(A,kind,gr,Bc,w);
 B.live=true;B.last=A.idx;B.bounces=0;B.netted=false;B.hits++;if(drill&&A===AI&&drill.cur().feed)B.hits=Math.max(B.hits,3);totalHits++;rallyMax=Math.max(rallyMax,B.hits);
 stats.kinds[kind]=(stats.kinds[kind]||0)+1;if(serve)stats.serves++;
 // fill the meter: a Chuẩn for the player; for the computer, a chance by level
 if(special){A.spReady=false;A.meter=0;stats.specials[A.idx]++;spFx(A,special,Bc)}
 else if(!drill&&!serve&&!A.spReady&&((human&&gr&&gr.g==='ok')||(!human&&Math.random()<{easy:.3,mid:.45,hard:.6}[diff]))){A.meter++;if(A.meter>=5){A.meter=5;A.spReady=true;if(A===P&&!autoP)hint('Hứng khởi đầy! '+A.T.spName+': '+A.T.spDesc)}}
 B.special=special;B.tHit=now;meterUI();fire('hit',A,kind,n,gr,special);
 if(state==='serve'){state='rally'}
 if(!autoP&&!drill){
  if(O===P&&B.hits===2)ruleHint('b2','Bóng trả giao cũng phải nảy rồi mới được đánh.');
  else if(O===P&&B.hits>=3&&kitchenWarn===0&&(hintN.tim||0)<3)ruleHint('tim',diff==='easy'?'Chạm một nút để chọn kiểu đánh, hoặc cứ để nhân vật tự đánh.':'Nhấn giữ một nút khi bóng bay tới, thả ra lúc vợt sáng nhất.');
  else if((A===P&&B.hits<=2)||(A===P&&kitchenWarn===0))hint('')}
 if(A===P&&!autoP&&prefs.vib&&navigator.vibrate)try{navigator.vibrate(kind==='smash'?30:15)}catch(e){}
 flash(Bc);sfx(kind==='smash'?1.6:kind==='drive'?1.25:1);
 // show what happened: the shot's name over the hitter, and the timing grade at the paddle
 const ic=serve?intent:SHOTINT[kind];
 pop(SHOTNAME[kind],A.holder.position.clone().add(new V3(0,A.H+.35,0)),'shot '+ic);
 if(human&&gr&&gr.g!=='auto')pop(GRADE[gr.g],Bc.clone().add(new V3(0,.25,0)),'gr '+gr.g);
 if(A.reach)A.reach.frozen=true;
 if(A===P)resetIN();else if(O===P&&!IN.held)IN.k=null;
 padsUI();
 A.plan=null;O.plan=drill&&O===AI?null:predict(O);O.react=now+(O===AI||autoP?d.react:0);O.split=now;
 dlog('PLAN',O.idx,O.plan?JSON.stringify({n:O.plan.n,out:O.plan.out,t:O.plan.t&&+O.plan.t.toFixed(2)}):null,'kind',kind);
 if(O===P&&!autoP){const bp=bouncePoint();if(bp&&bp.z>0){mark.position.set(bp.x,.03,bp.z);mark.visible=true}else mark.visible=false}else mark.visible=false;
 if(!(drill&&A===AI))setHome(A,kind,Bc);
 return true;
}
function onBounce(p){
 if(drill)return drillBounce(p);
 if(state!=='rally')return;
 sfx(.55,.04);
 const side=p.z>0?0:1;
 if(side===B.last){point(1-B.last,B.netted?'Chạm lưới':'Lỗi');return true}
 B.bounces++;
 if(B.bounces===1){
  let ok=inCourt(p,.02);
  if(ok&&B.hits===1){const S=ATH[B.last];ok=Math.abs(p.z)>K&&Math.sign(p.x)!==Math.sign(S.serveX)}
  if(!ok){dlog('FAULT',B.last,B.hits,p.x.toFixed(2),p.z.toFixed(2),'sx',(ATH[B.last].serveX||0));point(side,B.hits===1?'Giao hỏng':'Ra ngoài');return true}
 }else{point(B.last,'Bóng nảy 2 lần');return true}
}
const EXPLAIN={'Vô lê trong vùng bếp':'Lỗi vùng bếp: không được đánh bóng chưa nảy khi đang đứng trong vùng bếp, tức vùng sát lưới.',
 'Giao hỏng':'Giao hỏng: bóng giao phải bay chéo, qua khỏi vùng bếp và rơi trong ô giao đối diện.',
 'Ra ngoài':'Ra ngoài: bóng rơi ngoài vạch sân thì người đánh quả đó mất pha bóng.',
 'Lỗi':'Bóng không qua lưới thì người đánh mất pha bóng.','Chạm lưới':'Bóng không qua lưới thì người đánh mất pha bóng.',
 'Bóng nảy 2 lần':'Bóng chỉ được nảy một lần bên sân mình. Nảy lần thứ hai là mất pha bóng.',
 sideout:'Luật chuẩn: chỉ bên giao mới được điểm. Bên nhận thắng pha thì giành quyền giao, điểm không đổi.'};
const EXTITLE={'Vô lê trong vùng bếp':'Lỗi vùng bếp','Giao hỏng':'Giao hỏng','Ra ngoài':'Bóng ra ngoài','Lỗi':'Bóng không qua lưới','Chạm lưới':'Bóng không qua lưới','Bóng nảy 2 lần':'Bóng nảy 2 lần',sideout:'Đổi giao'};
function point(w,why){
 if(drill){drillEnd(false,why);return}
 fire('point',w,why);dlog('PT',w,why,'hits',B.hits,'t',now.toFixed(2),why==='Chạm lưới'?JSON.stringify(B.shot):'');
 state='point';stT=0;B.live=false;mark.visible=false;kitchenWarn=0;stats.rallies.push(B.hits);
 stats.faults[why]=(stats.faults[why]||0)+1;if(w===1)stats.pFaults[why]=(stats.pFaults[why]||0)+1;
 let ex='',exKey=why;if(!autoP&&EXPLAIN[why]&&!seenRule.has(why)){seenRule.add(why);ex=EXPLAIN[why]}
 if(rules==='std'&&w!==server){server=w;stats.sideouts++;say('Đổi giao · '+why,1.6);
  if(!autoP&&!seenRule.has('sideout')&&!ex){seenRule.add('sideout');ex=EXPLAIN.sideout;exKey='sideout'}}
 else{score[w]++;server=w;say((w===0?'Bạn ghi điểm':'Máy ghi điểm')+' · '+why,1.6)}
 hint('');pointWait=1.7;hud();resetIN();{const q=serveSpots();q.S.walkTo=q.sp;q.R.walkTo=q.rp}
 if(!autoP&&w===0&&diff==='easy')pop(['Giỏi lắm!','Hay quá!','Tuyệt!'][score[0]%3],P.holder.position.clone().add(new V3(0,P.H+.9,0)),'cheer');
 if(score[w]>=TARGET&&score[w]-score[1-w]>=2){state='over';setTimeout(()=>showOver(w),1200)}
 else if(ex&&!HASH.startsWith('#test'))setTimeout(()=>{if(state==='point')showExplain(exKey,ex)},700)
}
// ---------- athletes per frame ----------
function moveAth(A,dt){
 const h=A.holder.position;let want=new V3();
 const swinging=!!(A.swing&&!A.swing.done);
 if(state==='rally'||state==='serve'||state==='point'){
  let target=null;
  if(state==='rally'){
   const human=A===P&&!autoP;
   if(A.plan&&!A.plan.out&&now>=A.react){target=A.plan.D}
   else if(!A.plan||A.plan.out){target=A.home}
   if(human){
    if(joy.on||keyVec()){const kv=keyVec()||{x:joy.x,y:joy.y};want.set(kv.x,0,kv.y).multiplyScalar(A.maxSp);if(want.length()>A.maxSp)want.setLength(A.maxSp);target=null}
    else if(!assist&&!(A.plan&&A.plan.out))target=null;
   }
  }
  if(target&&A.plan&&target===A.plan.D&&!GROUND[A.plan.n]&&Math.abs(target.z)<K+.08){target=target.clone();target.z=A.s*(K+.08)}
  if(state==='point'&&A.walkTo&&stT>.9)target=A.walkTo;
  if(target){const d=target.clone().sub(h);d.y=0;const dist=d.length();const sp=Math.min(state==='point'?1.9:A.maxSp*(A===AI?DIFF[diff].sp:1),dist*5);if(dist>.03)want.copy(d.setLength(sp))}
 }
 if(swinging){ // lunge: close the last gap so the paddle meets the ball where it really is
  want.set(0,0,0);
  if(A.plan&&A.plan.D){const tz=!GROUND[A.plan.n]&&Math.abs(A.plan.D.z)<K+.08?A.s*(K+.08):A.plan.D.z;
   const d=new V3(A.plan.D.x-h.x,0,tz-h.z),left=Math.max(.06,A.plan.T-now),sp=Math.min(A.maxSp*1.4*(A===AI?DIFF[diff].sp:1),d.length()/left);if(d.length()>.01)want.copy(d.setLength(sp))}
  if(A.reach&&!A.reach.frozen&&A.plan){const exp=A.contact[A.swing.n].p.clone().applyAxisAngle(UP,A.face).add(h);A.reach.d.copy(A.plan.P).sub(exp);const rd=A.reach.d;rd.y=clamp(rd.y,-.85,.4);const hz=Math.hypot(rd.x,rd.z),hm=.5*A.T.reach;if(hz>hm){rd.x*=hm/hz;rd.z*=hm/hz}A.reach.Tc=A.plan.T}
 }
 if(A.srv&&A.srv.started&&!A.srv.hit)want.set(0,0,0);
 const acc=1-Math.exp(-dt*(swinging?16:10));A.vel.lerp(want,acc);
 h.addScaledVector(A.vel,dt);
 if(A.s>0){h.z=clamp(h.z,.35,L/2+4.5)}else{h.z=clamp(h.z,-L/2-4.5,-.35)}
 h.x=clamp(h.x,-W/2-2.2,W/2+2.2);
 const sp=A.vel.length();
 if(!swinging){
  const inFollow=ONCE.includes(A.curName)&&A.cur.isRunning();
  const side=state==='rally'&&sp>.45&&sp<2.6&&Math.abs(A.vel.x)>Math.abs(A.vel.z)*1.4;
  if(side){const a=play(A,'shuffle',inFollow?.3:.2);a.setEffectiveTimeScale(clamp(sp/1.5,.7,1.6));A.yawT=A.face}
  else if(sp>.45){const a=play(A,'run',inFollow?.3:.2);a.setEffectiveTimeScale(clamp(sp/A.runSp,.55,1.9));
   const back=state!=='point'&&A.vel.z*A.s>0&&Math.abs(A.vel.x)<sp*.5;A.yawT=back?A.face:Math.atan2(A.vel.x,A.vel.z)}
  else{if(!inFollow)play(A,'ready',.25);A.yawT=A.face}
 }
 let dy=A.yawT-A.holder.rotation.y;dy=Math.atan2(Math.sin(dy),Math.cos(dy));A.holder.rotation.y+=dy*Math.min(1,dt*12);
 // swing trigger
 if(state==='rally'&&!swinging&&A.plan&&!A.plan.out&&B.live&&B.last!==A.idx){
  const left=A.plan.T-now,lead=LEAD[A.plan.n];
  if(left<=lead){const lim=((A===P&&!autoP)?(assist?1.5:1.1):1.45)*A.T.reach;const dd=A.plan.D.distanceTo(h);
   if(A===P&&!autoP&&!drill&&diff==='hard'&&!IN.k){} // Khó: không bấm thì không vung vợt
   else if(dd<lim)startSwing(A,A.plan.n);else{stats.far++;dlog('FAR',A.idx,A.plan.n,dd.toFixed(2));A.plan=!GROUND[A.plan.n]?predict(A,true):null}}
 }
 if(A.swing&&!A.swing.done&&A.cur&&A.curName===A.swing.n&&A.cur.time>=data.clips[A.swing.n].hit){A.swing.done=true;hitBall(A,A.swing.n);A.swing=null}
}
// ---------- input: hold an intent, slide to aim, release when the paddle glows ----------
const IN={k:null,held:false,t0:0,x0:0,y0:0,aim:0,rel:-9,aimRel:0,pid:null,consumed:false,alt:false,altRel:false};
function resetIN(){IN.k=null;IN.held=false;IN.aim=0;IN.aimRel=0;IN.rel=-9;IN.consumed=false;IN.alt=IN.altRel=false;padsUI()}
function press(k,x,y=0){if(state==='menu'||state==='over'||autoP||paused)return;audioOn();IN.k=k;IN.held=true;IN.t0=now;IN.x0=x;IN.y0=y;IN.aim=0;IN.alt=false;IN.consumed=false;padsUI()}
// slide onto another button to switch intent; swipe up (Medium/Hard) for the button's second shot; sideways to aim
function aimMove(x,y){if(!IN.held)return;
 for(const b of document.querySelectorAll('#pads .it')){if(b.dataset.k===IN.k)continue;const r=b.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
  if(Math.hypot(x-cx,y-cy)<r.width*.42){IN.k=b.dataset.k;IN.x0=x;IN.y0=y;IN.aim=0;IN.alt=false;padsUI();return}}
 IN.aim=clamp((x-IN.x0)/70,-1,1);
 if(diff!=='easy'&&state!=='serve'){const dy=y-IN.y0;if(!IN.alt&&dy<-30)IN.alt=true;else if(IN.alt&&dy>-14)IN.alt=false}}
function release(){if(!IN.held)return;IN.held=false;IN.rel=now;IN.aimRel=IN.aim;IN.altRel=IN.alt;
 if(IN.consumed){IN.k=null;IN.consumed=false}
 else if(state==='serve'&&server===0&&P.srv&&!P.srv.started)doServe(IN.k,IN.aimRel);
 padsUI()}
function padsUI(){$('pads').classList.toggle('act',!!IN.k);document.querySelectorAll('#pads .it').forEach(b=>{b.classList.toggle('on',IN.held&&IN.k===b.dataset.k);b.classList.toggle('sel',!IN.held&&IN.k===b.dataset.k)})}
const joy={on:false,x:0,y:0,id:null,ox:0,oy:0};
const keys=new Set(),KEYI={j:'giu',k:'tan',l:'bat'};
addEventListener('keydown',e=>{const kk=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(kk)&&state!=='menu')e.preventDefault();keys.add(kk);
 if(e.repeat)return;if(kk==='escape'&&inMatch()){paused?resume():pauseGame();return}if(paused)return;if(kk===' '&&state==='serve'&&server===0)doServe('giu');if(KEYI[kk])press(KEYI[kk],0)});
addEventListener('keyup',e=>{const kk=e.key.toLowerCase();keys.delete(kk);if(KEYI[kk]&&IN.held&&IN.k===KEYI[kk]){const kv=keyVec();IN.aim=kv?Math.sign(kv.x):0;release()}});
function keyVec(){let x=0,y=0;if(keys.has('arrowleft')||keys.has('a'))x--;if(keys.has('arrowright')||keys.has('d'))x++;if(keys.has('arrowup')||keys.has('w'))y--;if(keys.has('arrowdown')||keys.has('s'))y++;if(!x&&!y)return null;const l=Math.hypot(x,y);return{x:x/l,y:y/l}}
const jz=$('joyzone'),jk=$('joyknob'),jb=$('joybase');
jz.addEventListener('pointerdown',e=>{if(joy.id!==null)return;joy.id=e.pointerId;jz.setPointerCapture(e.pointerId);const r=jz.getBoundingClientRect();joy.ox=e.clientX;joy.oy=e.clientY;joy.on=true;
 jb.classList.remove('rest');jb.style.left=(e.clientX-r.left)+'px';jb.style.top=(e.clientY-r.top)+'px';jk.style.transform='translate(-50%,-50%)';audioOn()});
jz.addEventListener('pointermove',e=>{if(e.pointerId!==joy.id)return;let dx=e.clientX-joy.ox,dy=e.clientY-joy.oy;const R=46,l=Math.hypot(dx,dy);if(l>R){dx*=R/l;dy*=R/l}
 joy.x=dx/R;joy.y=dy/R;if(Math.hypot(joy.x,joy.y)<.18){joy.x=joy.y=0}jk.style.transform=`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px))`});
const jEnd=e=>{if(e.pointerId!==joy.id)return;joy.id=null;joy.on=false;joy.x=joy.y=0;jb.classList.add('rest');jb.style.left=jb.style.top='';jk.style.transform='translate(-50%,-50%)'};
jz.addEventListener('pointerup',jEnd);jz.addEventListener('pointercancel',jEnd);
document.querySelectorAll('#pads .it').forEach(b=>{
 b.addEventListener('pointerdown',e=>{e.preventDefault();if(IN.pid!==null)return;b.setPointerCapture(e.pointerId);IN.pid=e.pointerId;press(b.dataset.k,e.clientX,e.clientY)});
 b.addEventListener('pointermove',e=>{if(e.pointerId===IN.pid)aimMove(e.clientX,e.clientY)});
 const up=e=>{if(e.pointerId!==IN.pid)return;IN.pid=null;release()};
 b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('lostpointercapture',up)});
// ---------- sound ----------
let AC=null;function audioOn(){if(!AC){try{AC=new AudioContext()}catch(e){}}else if(AC.state==='suspended')AC.resume()}
function sfx(pitch=1,vol=.12){if(!AC||AC.state!=='running'||!prefs.sound)return;const o=AC.createOscillator(),g=AC.createGain();o.type='triangle';o.frequency.value=520*pitch;g.gain.setValueAtTime(vol,AC.currentTime);g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+.09);o.connect(g).connect(AC.destination);o.start();o.stop(AC.currentTime+.1)}
// ---------- HUD ----------
function hud(){$('sP').textContent=score[0];$('sA').textContent=score[1];$('srvP').hidden=server!==0;$('srvA').hidden=server!==1;
 $('callL').textContent=rules==='std'?'Gọi điểm':'Luật nhanh';$('call').textContent=rules==='std'?score[server]+' – '+score[1-server]:'Đến 11'}
let toastT=0;function say(t,d){const el=$('toast');el.textContent=t;el.hidden=false;toastT=d}
function pop(text,wp,cls){const v=wp.clone().project(cam);if(v.z>1||Math.abs(v.x)>1.1||Math.abs(v.y)>1.1)return;const el=document.createElement('div');el.className='pop '+(cls||'');el.textContent=text;el.style.left=((v.x+1)/2*100)+'%';el.style.top=((1-v.y)/2*100)+'%';$('pops').append(el);setTimeout(()=>el.remove(),1000)}
const kGlow=new THREE.Mesh(new THREE.PlaneGeometry(W,K),new THREE.MeshBasicMaterial({color:0xff3355,transparent:true,opacity:0,depthWrite:false}));kGlow.rotation.x=-Math.PI/2;kGlow.position.set(0,.02,K/2);kGlow.visible=false;scene.add(kGlow);let kitchenWarn=0;
function stepKitchen(){const on=(!!drill&&!!drill.cur().kitchen&&state==='rally')||!autoP&&state==='rally'&&B.live&&B.last===1&&B.bounces===0&&B.hits>=2&&Math.abs(P.holder.position.z)<K;kGlow.visible=on;if(on){kGlow.material.opacity=.28+.18*Math.sin(now*12);if(!kitchenWarn){kitchenWarn=1;ruleHint('kit','Đang trong vùng bếp: lùi ra sau vạch, hoặc chờ bóng nảy rồi mới đánh.')}}else if(kitchenWarn&&state==='rally'&&B.bounces>0){kitchenWarn=0;hint(drill?drill.cur().say:'')}}
const fl=new THREE.Mesh(new THREE.RingGeometry(.05,.12,24),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,side:THREE.DoubleSide}));fl.visible=false;scene.add(fl);let flT=0;
function flash(p){fl.position.copy(p);fl.visible=true;flT=.25}
// timing and aim cues for the player: paddle glow, contact ring at the feet, aim arrow with target ring
const glowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.4,'rgba(255,255,255,.6)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t})();
const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xfff3b0,transparent:true,depthWrite:false}));glow.visible=false;glow.renderOrder=5;scene.add(glow);
const cRing=new THREE.Mesh(new THREE.RingGeometry(.2,.26,32),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.8,depthWrite:false,side:THREE.DoubleSide}));cRing.rotation.x=-Math.PI/2;cRing.visible=false;scene.add(cRing);
const arrowG=new THREE.Group(),arrowGeo=new THREE.PlaneGeometry(1,1);arrowGeo.rotateX(-Math.PI/2);arrowGeo.translate(0,0,.5);
const arrowM=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.7,depthWrite:false,side:THREE.DoubleSide});const arrowBody=new THREE.Mesh(arrowGeo,arrowM);arrowG.add(arrowBody);arrowG.visible=false;scene.add(arrowG);
const tRing=new THREE.Mesh(new THREE.RingGeometry(.22,.34,32),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9,depthWrite:false,side:THREE.DoubleSide}));tRing.rotation.x=-Math.PI/2;tRing.visible=false;scene.add(tRing);
function stepCues(){
 const human=!autoP&&state!=='menu'&&P.C;let gi=0,col=IN.k?INTENT[IN.k].col:0xfff3b0;
 const incoming=human&&state==='rally'&&P.plan&&!P.plan.out&&B.live&&B.last===1;
 if(incoming){const d=Math.abs(P.plan.T-now);gi=Math.max(0,1-d/.6);gi*=gi}
 if(human&&state==='serve'&&server===0&&IN.held)gi=.55;
 glow.visible=gi>.02;if(glow.visible){P.C.padG.userData.face.getWorldPosition(glow.position);glow.material.opacity=Math.min(1,gi*1.1);glow.scale.setScalar(.3+.45*gi);glow.material.color.set(col)}
 cRing.visible=!!incoming;if(incoming){cRing.position.set(P.plan.P.x,.035,P.plan.P.z);cRing.scale.setScalar(1+.15*Math.sin(now*9))}
 const aiming=human&&IN.held&&(incoming||(state==='serve'&&server===0));
 arrowG.visible=false;tRing.visible=pathDots.visible=!!aiming;
 let kind=null;
 if(human&&IN.held){const k=IN.k,from=incoming?P.plan.P.clone():P.holder.position.clone().add(new V3(0,.6,0));
  kind=state==='serve'?'serve':humanKind(P,k,P.plan?P.plan.n:'forehand',from,IN.alt);
  if(aiming){const ax=Math.abs(IN.aim)>.2?IN.aim:state==='serve'?0:aimBase(P);
   const key=kind+k+Math.round(ax*10)+from.x.toFixed(1)+from.z.toFixed(1);
   if(key!==PV.key||now-PV.t>.25){PV.key=key;PV.t=now;previewPath(from,kind,k,ax)}
   pathDots.material.color.set(INTENT[k].col).lerp(new THREE.Color(0xffffff),.55);tRing.material.color.set(INTENT[k].col)}}
 const rec=human&&incoming&&diff!=='hard'&&!IN.held?(drill&&DREC[drill.id]&&!drill.learn?DREC[drill.id]:recShot(P)):null;
 shotUI(kind,rec);
}
// predicted flight of the shot being held: a dotted line to where it lands
const pathDots=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(36*3),3)),new THREE.PointsMaterial({map:glowTex,size:.2,transparent:true,opacity:.8,depthWrite:false}));
pathDots.visible=false;pathDots.renderOrder=4;pathDots.frustumCulled=false;scene.add(pathDots);
const PV={key:'',t:-9};
function previewPath(from,kind,k,ax){const t=shotTarget(P,kind,k,ax,from,false);let T=t.T;if(kind==='drive'||kind==='smash'||(kind==='serve'&&k==='tan'))T/=P.T.power;
 const s={p:from.clone(),v:aimShot(from,t.tx,t.tz,T,t.w,.12),w:t.w,netted:true},pts=[from.clone()];let hit=null;
 for(let i=0;i<720&&!hit;i++){phys(s,1/120,q=>{hit=q;return true});if(i%3===2)pts.push(s.p.clone())}
 const end=hit||s.p,arr=pathDots.geometry.attributes.position.array,n=36;
 for(let i=0;i<n;i++){const q=pts[Math.min(pts.length-1,Math.round(i*(pts.length-1)/(n-1)))];arr[i*3]=q.x;arr[i*3+1]=q.y;arr[i*3+2]=q.z}
 pathDots.geometry.attributes.position.needsUpdate=true;tRing.position.set(end.x,.045,end.z)}
// the held shot's name above the thumb (with the swipe-up alternative), and the "Nên" suggestion
const SU={key:''};
function shotUI(kind,rec){const pk=$('pk'),rc=$('rec');
 const key=(IN.held?IN.k+kind+IN.alt:'')+'|'+(rec?rec.k+rec.alt:'')+diff;if(key===SU.key)return;SU.key=key;
 const pr=$('pads').getBoundingClientRect(),at=k=>{const r=document.querySelector('#pads .it.'+k).getBoundingClientRect();return{x:clamp(r.left+r.width/2-pr.left,64,pr.width-64),y:r.top-pr.top}};
 document.querySelectorAll('#pads .it').forEach(b=>b.classList.toggle('rec',!!rec&&rec.k===b.dataset.k));
 if(IN.held&&kind){const k=IN.k,p=at(k);let rows;
  if(kind==='serve')rows=[[SERVENAME[k],1]];
  else if(diff==='easy')rows=[[SHOTNAME[kind],1]];
  else{const[a,b]=PAIR[k],bad=b==='smash'&&kind!=='smash'&&IN.alt;
   rows=bad?[[SHOTNAME[b]+' ✕',0],[SHOTNAME[a],1]]:IN.alt?[[SHOTNAME[b],1],[SHOTNAME[a]+' ↓',0]]:[[SHOTNAME[b]+' ↑',0],[SHOTNAME[a],1]]}
  pk.innerHTML=rows.map(([t,on])=>`<div class="${on?'s':'o'}">${t}</div>`).join('');
  pk.style.left=p.x+'px';pk.style.top=(p.y-(diff==='easy'||kind==='serve'?10:52))+'px';pk.hidden=false}
 else pk.hidden=true;
 if(rec){const p=at(rec.k),nm=diff==='easy'?SHOTNAME[chooseKind(P,rec.k,P.plan.n,P.plan.P)]:SHOTNAME[PAIR[rec.k][rec.alt?1:0]]+(rec.alt?' ↑':'');
  rc.textContent='Nên: '+nm;rc.style.left=p.x+'px';rc.style.top=(p.y-12)+'px';rc.hidden=false}
 else rc.hidden=true}
// ---------- screens: home, pick, setup, pause, explanation, result ----------
const store=(()=>{try{return window.localStorage}catch(e){return null}})();
const prefs=Object.assign({name:'',me:'moon',ai:'truu',diff:'mid',rules:'std',assist:true,sound:true,vib:false},(()=>{try{return JSON.parse((store&&store.getItem('pik3d'))||'{}')}catch(e){return{}}})());
function savePrefs(){try{store&&store.setItem('pik3d',JSON.stringify(prefs))}catch(e){}}
let pick={me:CH[prefs.me]?prefs.me:'moon',ai:CH[prefs.ai]?prefs.ai:'truu'};if(pick.ai===pick.me)pick.ai=Object.keys(CH).find(x=>x!==pick.me);
diff=DIFF[prefs.diff]?prefs.diff:'mid';rules=RULES[prefs.rules]?prefs.rules:'std';assist=prefs.assist!==false;
let paused=false;
const IMG=k=>'cards/'+k+'.jpg',SCR=['home','pick','setup','prac'];
const myName=()=>(prefs.name||'').trim()||CH[pick.me].name;
const srvBox=new THREE.Mesh(new THREE.PlaneGeometry(W/2,L/2-K),new THREE.MeshBasicMaterial({color:0xffd23f,transparent:true,opacity:.28,depthWrite:false}));srvBox.rotation.x=-Math.PI/2;srvBox.visible=false;scene.add(srvBox);
function show(id){for(const x of SCR)$(x).hidden=x!==id;if(id==='home')renderHome();if(id==='pick')renderPick();if(id==='setup')renderSetup();if(id==='prac')renderPrac()}
function renderHome(){const c=CH[pick.me];$('hMeImg').src=IMG(pick.me);$('hMeName').textContent=(prefs.name||'').trim()||'Đặt tên';$('hBig').src=IMG(pick.me);$('hBig').alt=c.name;$('hHero').textContent=myName()+' · '+c.age;
 $('qSub').textContent=c.name+' đấu '+CH[pick.ai].name+' · '+DIFF[diff].name+' · Luật '+RULES[rules].name.toLowerCase()}
function renderPick(){const g=$('cards');
 if(!g.children.length)for(const[k,c]of Object.entries(CH)){const b=document.createElement('button');b.className='card';b.dataset.k=k;b.innerHTML=`<img src="${IMG(k)}" alt=""><b>${c.name}</b><span>${c.age} · ${String(c.h).replace('.',',')} m</span>`;
  b.onclick=()=>{pick.me=k;if(pick.ai===k)pick.ai=Object.keys(CH).find(x=>x!==k);renderPick()};g.append(b)}
 g.querySelectorAll('.card').forEach(b=>{const me=b.dataset.k===pick.me;b.setAttribute('aria-pressed',me);b.querySelector('b').textContent=me?myName():CH[b.dataset.k].name});
 {const T=TRAIT[pick.me],lab=['Tầm với','Tốc độ','Lực'];$('trait').innerHTML=`<div class="th">${myName()}<span>${T.note}</span></div><div class="bars">${T.bar.map((v,i)=>`<span>${lab[i]}</span><div class="bar"><i style="width:${v}%"></i></div>`).join('')}</div><p><b>Cú đặc biệt: ${T.spName}.</b> ${T.spDesc}</p>`}
 const n=$('nameIn');if(document.activeElement!==n)n.value=prefs.name||'';$('nameN').textContent=n.value.length+'/14'}
$('nameIn').addEventListener('input',e=>{prefs.name=e.target.value.slice(0,14);savePrefs();renderPick()});
function renderSetup(){$('vsMe').src=IMG(pick.me);$('vsMeN').textContent=myName();$('vsAi').src=IMG(pick.ai);$('vsAiN').textContent=CH[pick.ai].name;
 const o=$('opp');o.innerHTML='';
 for(const[k,c]of Object.entries(CH)){if(k===pick.me)continue;const b=document.createElement('button');b.setAttribute('aria-pressed',k===pick.ai);b.innerHTML=`<img class="av" src="${IMG(k)}" width="32" height="32" alt="">${c.name}`;b.onclick=()=>{pick.ai=k;renderSetup()};o.append(b)}
 $('lvls').querySelectorAll('.lv').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===diff));
 $('rulesSeg').querySelectorAll('button').forEach(b=>b.setAttribute('aria-checked',b.dataset.k===rules))}
$('lvls').querySelectorAll('.lv').forEach(b=>b.onclick=()=>{diff=b.dataset.k;rules=diff==='easy'?'fast':'std';renderSetup()});
$('rulesSeg').querySelectorAll('button').forEach(b=>b.onclick=()=>{rules=b.dataset.k;renderSetup()});
function savePick(){Object.assign(prefs,{me:pick.me,ai:pick.ai,diff,rules});savePrefs()}
document.querySelectorAll('[data-back]').forEach(b=>b.onclick=()=>{savePick();show(b.dataset.back)});
$('hMe').onclick=()=>show('pick');$('bVsAI').onclick=()=>show('pick');$('bPickNext').onclick=()=>{savePick();show('setup')};
$('bQuick').onclick=()=>{autoP=false;startMatch()};
$('bGo').onclick=()=>{savePick();autoP=false;startMatch()};
$('bWatch').onclick=()=>{savePick();autoP=true;startMatch()};
// switches (same values in pause and settings)
const TOG=[['assist','Hỗ trợ chạy'],['sound','Âm thanh'],['vib','Rung khi đánh']];
function syncToggles(){document.querySelectorAll('.tg').forEach(b=>b.setAttribute('aria-checked',!!prefs[b.dataset.k]))}
for(const el of[$('tgsP'),$('tgsS')])for(const[k,t]of TOG){const b=document.createElement('button');b.className='tg';b.setAttribute('role','switch');b.dataset.k=k;b.innerHTML=t+'<i aria-hidden="true"></i>';
 b.onclick=()=>{prefs[k]=!prefs[k];if(k==='assist')assist=prefs.assist;if(k==='sound'&&prefs.sound)audioOn();savePrefs();syncToggles()};el.append(b)}
syncToggles();
$('hSet').onclick=()=>{$('settings').hidden=false};$('bSetOk').onclick=()=>{$('settings').hidden=true};
// pause
const inMatch=()=>state!=='menu'&&!$('hud').hidden;
function pauseGame(){if(!inMatch()||state==='over')return;paused=true;resetIN();$('pause').hidden=false}
function resume(){for(const id of['pause','how','explain'])$(id).hidden=true;paused=false;clock.getDelta()}
$('bPause').onclick=pauseGame;$('bResume').onclick=resume;
$('bRestart').onclick=()=>{resume();drill?startDrill(drill.id):startMatch()};
$('bHow').onclick=()=>{$('how').hidden=false};$('bHowOk').onclick=()=>{$('how').hidden=true};
$('bExit').onclick=()=>toHome();
function toHome(){state='menu';hint('');endDrillUI();for(const o of['dres','dsheet'])$(o).hidden=true;kGlow.visible=false;srvBox.visible=false;mark.visible=false;
 for(const id of['over','pause','explain','how','hud','pads','joyzone','fanT','kidN'])$(id).hidden=true;resetIN();paused=false;show('home')}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&inMatch()&&!paused&&!autoP)pauseGame()});
// first fault of each kind: a short card that pauses the match
function showExplain(key,text){paused=true;resetIN();$('exT').textContent=EXTITLE[key]||'Luật';$('exD').textContent=text;$('exK').hidden=key!=='Vô lê trong vùng bếp';
 $('exS').textContent=(server===0?'Bạn':'Máy')+' giao bóng tiếp. '+(rules==='std'?'Điểm gọi: '+score[server]+' – '+score[1-server]+'.':'Tỉ số '+score[0]+' – '+score[1]+'.');$('explain').hidden=false}
$('bExOk').onclick=resume;
async function startMatch(){
 audioOn();endDrillUI();for(const x of SCR)$(x).hidden=true;for(const id of['over','pause','explain','how','settings','dres','dsheet'])$(id).hidden=true;paused=false;
 $('loading').hidden=false;$('loading').textContent='Đang tải '+CH[pick.me].name+' và '+CH[pick.ai].name+'…';
 for(const A of ATH)A.holder.visible=false; // ẩn khi đang tải, tránh hiện ở giữa lưới
 await Promise.all([setAthChar(P,pick.me),setAthChar(AI,pick.ai)]);
 $('loading').hidden=true;$('nP').textContent=autoP?CH[pick.me].name+' (máy)':myName();$('nA').textContent=CH[pick.ai].name;
 score=[0,0];server=0;rallyMax=0;stats=newStats();hint('');
 $('hud').hidden=false;$('pads').hidden=autoP;$('pads').classList.toggle('kids',diff==='easy');$('joyzone').hidden=autoP||diff==='easy';
 TARGET=11;fire('start');
 setupServe();meterUI();for(const A of ATH)A.holder.visible=true;
}
function showOver(w){
 $('over').hidden=false;$('oT').textContent=autoP?CH[w===0?pick.me:pick.ai].name+' thắng':w===0?'Bạn thắng!':'Máy thắng';
 $('oMe').src=IMG(pick.me);$('oAi').src=IMG(pick.ai);$('oS').textContent=score[0]+' – '+score[1];
 $('oSub').textContent=myName()+' đấu '+CH[pick.ai].name+' · Mức '+DIFF[diff].name+' · Luật '+RULES[rules].name.toLowerCase();
 $('oR').textContent=rallyMax;$('oOk').textContent=stats.grades.ok||0;$('oK').textContent=stats.pFaults['Vô lê trong vùng bếp']||0;
 $('oTip').innerHTML='<b>Gợi ý lần sau:</b> '+tip();
 fire('over',w);
}
function tip(){const f=stats.pFaults,g=stats.grades,k=f['Vô lê trong vùng bếp']||0;
 if(autoP)return'Đến lượt bạn: bấm Đổi nhân vật hoặc mức rồi Vào sân.';
 if(k>=2)return k+' lần bạn vô lê trong vùng bếp. Đứng sau vạch khi bóng chưa nảy.';
 if((g.early||0)>(g.ok||0)&&(g.early||0)>=3)return'Bạn hay thả nút sớm. Chờ vợt sáng nhất rồi mới thả.';
 if((g.late||0)>(g.ok||0)&&(g.late||0)>=3)return'Bạn hay giữ nút quá lâu. Thả ra ngay lúc vợt sáng nhất.';
 if((f['Ra ngoài']||0)>=3)return'Bóng ra ngoài '+f['Ra ngoài']+' lần. Khi bóng khó, chọn Giữ bóng cho an toàn.';
 if((f['Bóng nảy 2 lần']||0)>=3)return'Bạn để bóng nảy 2 lần '+f['Bóng nảy 2 lần']+' lần. Bật Hỗ trợ chạy, hoặc chọn Bất ngờ để đánh bổng khi máy lên lưới.';
 if(diff!=='hard')return'Thử mức '+(diff==='easy'?'Vừa':'Khó')+' để có thử thách mới.';
 return'Trận hay! Thử nhân vật khác để cảm nhận tầm với khác.'}
$('bAgain').onclick=()=>startMatch();$('bChange').onclick=()=>{toHome();show('setup')};
function stepHudExtras(){
 const hs=!autoP&&state==='serve'&&server===0&&!!P.srv&&!P.srv.started;
 if($('fanT').hidden===hs)$('fanT').hidden=!hs;
 srvBox.visible=hs;if(hs){srvBox.position.set(-Math.sign(P.serveX)*W/4,.016,-(K+(L/2-K)/2));srvBox.material.opacity=.2+.1*Math.sin(now*5)}
 const kn=diff==='easy'&&!autoP&&state==='rally'&&B.last===1&&stats.rallies.length<4;if($('kidN').hidden===kn)$('kidN').hidden=!kn;
}
if(!HASH.startsWith('#test'))show('home');
window.__pik={showOver,showExplain,score:v=>{score=v;hud()},stats:()=>stats};


// ---------- special shot effects and the Hứng khởi meter ----------
let shakeT=0;
function spFx(A,sp,at){pop(A.T.spName+'!',at.clone().add(new V3(0,.9,0)),'cheer sp');sfx(2.2,.16);if(sp==='thunder')shakeT=.45}
const BALLC={thunder:0xfff070,perfect:0xffffff,flash:0x9ef0ff,lowdink:0xffb3e6};
function stepBallFx(){const c=B.special&&B.live?BALLC[B.special]:null;ball.material.emissive.set(c?c:0x3a4400);ball.material.emissiveIntensity=c?.9:1;trail.material.color.set(c||0xffffff);trail.material.opacity=c?.95:.55;ball.scale.setScalar(c?1.25:1)}
function meterUI(){const el=$('meter');const show=!autoP&&state!=='menu'&&!drill;if(el.hidden===show)el.hidden=!show;if(!show||!P.T)return;
 el.classList.toggle('full',!!P.spReady);el.querySelectorAll('i').forEach((p,i)=>p.classList.toggle('on',i<P.meter));el.title=P.T.spName}
// ---------- camera ----------
const look=new V3(0,1,0);cam.position.set(0,4,L/2+6);
function stepCam(dt){
 const h=P.holder.position,k=1-Math.exp(-dt*3.2),portrait=stage.clientHeight>stage.clientWidth;
 const tgtFov=portrait?64:44;if(Math.abs(cam.fov-tgtFov)>.1){cam.fov=tgtFov;cam.updateProjectionMatrix()}
 let p,l;
 if(state==='menu'){const a=now*.12;p=new V3(Math.sin(a)*11,5.5,Math.cos(a)*11);l=new V3(0,.6,0)}
 else if(portrait){const z=Math.max(h.z,L/2-1.6);p=new V3(h.x*.85,5.6,z+5.2);l=new V3(h.x*.85,0,z-3.4)}
 else{const z=Math.max(h.z,L/2-1.2);p=new V3(h.x*.45,3.6,z+5.2);l=new V3(h.x*.3,.5,z-8.5)}
 if(HASH.includes('side')&&state!=='menu'){p=new V3(h.x-3.4,1.25,h.z-1.2);l=new V3(h.x,.85,h.z-.2);cam.position.copy(p);look.copy(l)}
 cam.position.lerp(p,k);look.lerp(l,k);cam.lookAt(look);
 if(shakeT>0){shakeT-=dt;cam.position.x+=(Math.random()-.5)*shakeT*.5;cam.position.y+=(Math.random()-.5)*shakeT*.5}
}
function resize(){const w=stage.clientWidth,h=stage.clientHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
new ResizeObserver(resize).observe(stage);resize();

// ---------- serve timeline ----------
function stepServe(A,dt){const S=A.srv;if(!S)return;S.w0+=dt;
 if(!S.planned&&stT>.3&&state==='serve')A.srv=planServe(A);
 if(S.started)S.t+=dt}
function serveEvents(A){const S=A.srv;if(!S||!S.started)return;
 if(!S.released&&S.t>=S.tc-S.drop){S.released=true;S.trel=S.t;B.held=null;B.drop=true;B.v.set(0,0,0);B.w=0}
 if(!S.hit&&S.t>=S.tc){S.hit=true;hitBall(A,'serve')}
 if(S.t>S.tc+.8)A.srv=null}
{const m=HASH.match(/stop=(\w+)/);if(m){const k=m[1];window.__stopAt=()=>{if(now<4)return false;
 if(k==='walk')return state==='point'&&stT>1.5;
 if(k==='split')return state==='rally'&&P.split&&now-P.split>.14&&now-P.split<.2&&!P.swing;
 if(k==='special')return !!B.special&&state==='rally'&&B.hits>0&&now-(B.tHit||0)<.15;
 return state==='rally'&&P.swing&&P.swing.n===k&&P.plan&&Math.abs(P.plan.T-now)<.02}}}
if(HASH.includes('stopdone'))window.__stopAt=()=>state==='over';
if(HASH.includes('stopaim'))window.__stopAt=()=>IN.held&&state==='rally'&&P.plan&&P.plan.T-now<.1&&now>8;
function testBot(){
 const pickI=()=>drill&&!drill.learn&&drill.cur().use.length<3?drill.cur().use[0]:['giu','giu','tan','tan','bat'][Math.floor(Math.random()*5)];
 if(state==='serve'&&server===0&&P.srv&&!P.srv.started&&stT>1){press(pickI(),0);IN.aim=(Math.random()-.5)*2;release()}
 if(state==='rally'&&P.plan&&!P.plan.out&&B.live&&B.last===1){
  if(!IN.held&&!IN.k&&now>P.plan.T-.5){press(pickI(),0);IN.alt=diff!=='easy'&&(drill&&!drill.learn?['drop','lob','smash'].includes(drill.id):Math.random()<.35);testBot.j=(Math.random()-.5)*.3}
  if(IN.held&&!IN.consumed&&now>=P.plan.T-.05+testBot.j){IN.aim=(Math.random()-.5)*2;release()}}
}
// ---------- practice: 9 skill drills fed by the computer, and the 60-second basics lesson ----------
let drill=null;
const r1=()=>Math.random(),pm=()=>Math.random()<.5?-1:1;
// zones on the far side (z<0): [x0,x1,z0,z1]
const ZFULL=[-W/2,W/2,-L/2,0],ZKIT=[-W/2,W/2,-K,0],ZDEEP=[-W/2,W/2,-L/2,-(L/2-2)];
const inZ=(p,z)=>p.x>=z[0]-.03&&p.x<=z[1]+.03&&p.z>=z[2]-.03&&p.z<=z[3]+.03;
const feedT=t=>t*(diff==='easy'?1.15:diff==='hard'?.9:1);
const FEED={
 dink:()=>({tx:(r1()-.5)*2.2,tz:K*(.45+.35*r1()),T:feedT(1.05+.15*r1()),w:-15}),
 deep:()=>({tx:(r1()-.5)*2.4,tz:L/2-1.4-.6*r1(),T:feedT(1.3),w:10}),
 mid:()=>({tx:(r1()-.5)*2.4,tz:L/2-2.4-.6*r1(),T:feedT(1.25),w:10}),
 body:()=>({tx:P.holder.position.x+(r1()-.5)*.8,tz:K+2.6,T:feedT(.82),w:20}),
 high:()=>({tx:(r1()-.5)*1.2,tz:K+3.6+r1()*.6,T:feedT(2.1),w:0}),
};
const KITCHEN=[[.3,K+.3],[-.2,-(K+.3)]],BASE=[[0,L/2-.5],[0,-(K+.4)]];
const DRILLS=[
 {id:'serve',en:'Serve',vi:'Giao bóng',use:['giu','tan','bat'],serve:0,zone:()=>[P.serveX>0?-W/2:0,P.serveX>0?0:W/2,-L/2,-K],
  ai:'Đứng nhận ở cuối sân.',you:'Giao 10 quả, thử cả 3 kiểu giao.',win:'Bóng qua vùng bếp, rơi trong ô giao chéo.',say:'Nhấn rồi thả một nút để giao chéo sang ô vàng.',
  judge:p=>!inCourt(p,.02)?'Ra ngoài':Math.abs(p.z)<=K?'Rơi vào bếp':Math.sign(p.x)===Math.sign(P.serveX)?'Sai ô giao':''},
 {id:'ret',en:'Return',vi:'Trả giao',use:['giu','tan','bat'],serve:1,zone:()=>ZDEEP,
  ai:'Giao 10 quả.',you:'Để bóng nảy rồi trả thật sâu.',win:'Bóng rơi trong 2 m cuối sân đối diện.',say:'Chờ bóng giao nảy rồi trả sâu vào dải vàng cuối sân.',
  judge:p=>!inCourt(p,.02)?'Ra ngoài':Math.abs(p.z)<L/2-2?'Chưa đủ sâu':''},
 {id:'dink',en:'Dink',vi:'Bỏ nhỏ',use:['giu'],at:KITCHEN,feed:'dink',zone:()=>ZKIT,
  ai:'Đứng ở vạch bếp, dink sang.',you:'Đứng ở vạch bếp, giữ Giữ bóng, thả lúc vợt sáng.',win:'Bóng rơi vào vùng bếp đối diện, bạn không bước vào bếp.',say:'Giữ nút Giữ bóng, thả lúc vợt sáng. Bóng phải rơi trong vùng vàng.',
  judge:p=>!inCourt(p,.02)?'Ra ngoài':Math.abs(p.z)>K?'Dài quá vùng bếp':''},
 {id:'drop',en:'Drop',vi:'Thả bóng',use:['giu'],at:BASE,feed:'deep',zone:()=>ZKIT,
  ai:'Đứng ở lưới, đánh sâu về cuối sân.',you:'Đứng cuối sân, giữ Giữ bóng rồi vuốt lên (Drop).',win:'Bóng rơi vào vùng bếp đối diện.',say:'Từ cuối sân: giữ Giữ bóng, vuốt lên chọn Drop, cho bóng rơi vào vùng vàng.',
  judge:p=>!inCourt(p,.02)?'Ra ngoài':Math.abs(p.z)>K?'Chưa rơi vào bếp':''},
 {id:'drive',en:'Drive',vi:'Đánh mạnh',use:['tan'],at:[[0,L/2-1.2],[0,-(L/2-1)]],feed:'mid',zone:()=>ZFULL,
  ai:'Bắn bóng tới giữa sân.',you:'Giữ Tấn công, thả lúc vợt sáng.',win:'Bóng bay thấp sát lưới và rơi trong sân.',say:'Giữ Tấn công. Bóng phải bay thấp qua lưới và rơi trong sân.',
  judge:p=>drill.kind!=='drive'&&drill.kind!=='smash'?'Chưa phải cú Drive':!inCourt(p,.02)?'Ra ngoài':(drill.netY??9)>NETH+.6?'Bóng bay cao quá':''},
 {id:'lob',en:'Lob',vi:'Đánh bổng',use:['bat'],at:KITCHEN,feed:'dink',zone:()=>ZDEEP,
  ai:'Đứng sát lưới.',you:'Giữ Bất ngờ rồi vuốt lên (Lob).',win:'Bóng bay qua đầu máy, rơi trong 2 m cuối sân.',say:'Giữ Bất ngờ, vuốt lên chọn Lob, cho bóng qua đầu máy rơi vào dải vàng.',
  judge:p=>drill.kind!=='lob'?'Chưa phải cú Lob':!inCourt(p,.02)?'Ra ngoài':Math.abs(p.z)<L/2-2?'Chưa đủ sâu':''},
 {id:'volley',en:'Volley',vi:'Vô lê',use:['giu','tan'],at:[[0,K+.35],[0,-(L/2-1.5)]],feed:'body',zone:()=>ZFULL,
  ai:'Bắn bóng nhanh vào người.',you:'Đứng sau vạch bếp, chặn bóng trước khi nảy.',win:'Bóng rơi trong sân, bạn không bước vào bếp.',say:'Bóng tới nhanh: đánh trước khi bóng nảy, đừng bước vào vùng bếp.',
  judge:p=>!inCourt(p,.02)?'Ra ngoài':''},
 {id:'smash',en:'Smash',vi:'Đập bóng',use:['tan'],at:[[0,K+1.6],[0,-(L/2-1)]],feed:'high',zone:()=>ZFULL,
  ai:'Bắn bóng bổng cao.',you:'Giữ Tấn công rồi vuốt lên (Smash).',win:'Đập trúng và bóng rơi trong sân.',say:'Bóng bổng: giữ Tấn công, vuốt lên chọn Smash, thả lúc vợt sáng.',
  judge:p=>!inCourt(p,.02)?'Ra ngoài':drill.kind!=='smash'?'Chưa phải cú Smash':''},
 {id:'timing',en:'Timing',vi:'Canh nhịp',use:['giu','tan','bat'],at:[[0,L/2-1.2],[0,-(L/2-1)]],feed:'mid',zone:()=>ZFULL,
  ai:'Bắn bóng đều tay.',you:'Thả nút đúng lúc vợt sáng nhất.',win:'Được Chuẩn và bóng rơi trong sân.',say:'Nút nào cũng được. Thả đúng lúc vợt sáng nhất để được Chuẩn.',
  judge:p=>!inCourt(p,.02)?'Ra ngoài':drill.grade!=='ok'?'Chưa Chuẩn':''},
];
const DREC={dink:{k:'giu',alt:false},drop:{k:'giu',alt:true},drive:{k:'tan',alt:false},lob:{k:'bat',alt:true},smash:{k:'tan',alt:true}};
const DBY=Object.fromEntries(DRILLS.map(d=>[d.id,d]));
const LEARN=[
 {move:[1.3,K+2.6],say:'Kéo cần bên trái để chạy tới vòng vàng.'},
 {...DBY.serve,say:'Giao bóng: nhấn rồi thả nút Giữ bóng.'},
 {...DBY.dink,say:'Bóng tới: giữ Giữ bóng, thả lúc vợt sáng nhất.'},
 {...DBY.dink,say:'Lần nữa. Trượt ngón trái phải lúc giữ để chọn hướng.'},
 {...DBY.dink,say:'Giữ nút rồi vuốt lên để đổi Dink thành Drop.',use:['giu']},
 {...DBY.dink,say:'Giữ Giữ bóng rồi trượt sang Tấn công để Drive.',use:['giu','tan']},
 {kitchen:true,say:'Vùng bếp đỏ: đứng trong đó thì không được đánh bóng chưa nảy. Xong rồi!'},
];
const zoneM=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:0xffd23f,transparent:true,opacity:.32,depthWrite:false}));
zoneM.rotation.x=-Math.PI/2;zoneM.visible=false;zoneM.renderOrder=2;scene.add(zoneM);let zoneT=0;
const zoneE=new THREE.Group(),zoneEM=new THREE.MeshBasicMaterial({color:0xffd23f,depthWrite:false});for(let i=0;i<4;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),zoneEM);m.rotation.x=-Math.PI/2;zoneE.add(m)}zoneE.visible=false;scene.add(zoneE);
function zoneShow(){const d=drill&&drill.cur();if(!d||!d.zone){zoneM.visible=zoneE.visible=false;return}const z=d.zone();
 zoneM.scale.set(z[1]-z[0],z[3]-z[2],1);zoneM.position.set((z[0]+z[1])/2,.025,(z[2]+z[3])/2);zoneM.material.color.set(0xffd23f);zoneM.visible=zoneE.visible=true;
 const t=.09,e=zoneE.children,cx=(z[0]+z[1])/2,cz=(z[2]+z[3])/2,w=z[1]-z[0],dz=z[3]-z[2];
 e[0].scale.set(w,t,1);e[0].position.set(cx,.03,z[2]+t/2);e[1].scale.set(w,t,1);e[1].position.set(cx,.03,z[3]-t/2);
 e[2].scale.set(t,dz,1);e[2].position.set(z[0]+t/2,.03,cz);e[3].scale.set(t,dz,1);e[3].position.set(z[1]-t/2,.03,cz);zoneEM.color.set(0xffd23f)}
function stepZone(dt){if(!zoneM.visible)return;if(zoneT>0){zoneT-=dt;if(zoneT<=0){zoneM.material.color.set(0xffd23f);zoneEM.color.set(0xffd23f)}}zoneM.material.opacity=zoneT>0?.6:.4+.1*Math.sin(now*4)}
function spotsFor(d){if(d.move||d.kitchen)return{p:new V3(.3,0,K+.4),a:new V3(-.2,0,-(K+.3))};
 if(d.serve!==undefined){server=d.serve;score=[drill.n,drill.n];const q=serveSpots();return d.serve===0?{p:q.sp,a:q.rp,xs:q.xs}:{p:q.rp,a:q.sp,xs:q.xs}}
 return{p:new V3(d.at[0][0],0,d.at[0][1]),a:new V3(d.at[1][0],0,d.at[1][1])}}
async function startDrill(id){
 audioOn();for(const x of SCR)$(x).hidden=true;for(const o of['over','pause','explain','how','settings','dsheet','dres'])$(o).hidden=true;paused=false;autoP=false;
 const learn=id==='learn';if(learn)diff='mid';
 $('loading').hidden=false;$('loading').textContent='Đang tải '+CH[pick.me].name+'…';
 for(const A of ATH)A.holder.visible=false; // ẩn khi đang tải, tránh hiện ở giữa lưới
 await Promise.all([setAthChar(P,pick.me),setAthChar(AI,pick.ai)]);$('loading').hidden=true;
 stats=newStats();rallyMax=0;rules='fast';
 drill={id,n:0,ok:0,res:[],total:learn?LEARN.length:10,learn,cur(){return learn?LEARN[Math.min(this.n,LEARN.length-1)]:DBY[id]},wait:0};
 document.body.classList.add('drilling');$('hud').hidden=true;$('dh').hidden=false;$('pads').hidden=false;$('pads').classList.toggle('kids',diff==='easy');$('joyzone').hidden=diff==='easy';
 meterUI();dlog('HIT HS',P.contact.smash.p.toArray().map(v=>v.toFixed(2)).join(','),P.contact.forehand.p.y.toFixed(2),P.contact.volley.p.y.toFixed(2));drillBall();for(const A of ATH)A.holder.visible=true}
function drillBall(){const d=drill.cur();
 state='serve';stT=0;B.live=false;B.netted=false;B.bounces=0;B.hits=0;B.drop=false;B.w=0;B.special=null;mark.visible=false;kitchenWarn=0;
 for(const A of ATH){A.swing=null;A.plan=null;A.reach=null;A.srv=null;A.walkTo=null;play(A,'ready',.2)}
 const s=spotsFor(d);pos(P,s.p.x,s.p.z);pos(AI,s.a.x,s.a.z);AI.home.copy(s.a);P.home.copy(s.p);
 if(d.serve===undefined){server=1;AI.serveX=-1}else ATH[server].serveX=s.xs;
 drill.netY=null;drill.kind=null;drill.grade=null;
 if(d.move||d.kitchen){state='rally';B.held=AI;mark.position.set(d.move?d.move[0]:0,.03,d.move?d.move[1]:K/2);mark.visible=!!d.move;
  if(d.kitchen){kGlow.visible=true;kGlow.material.opacity=.35}}
 else{const S=ATH[server];S.srv={planned:false,started:false,released:false,hit:false,t:0,w0:0};B.held=S}
 resetIN();hint(d.say);zoneShow();drillUI()}
function drillTick(dt){const d=drill.cur();stepZone(dt);
 if(state==='rally'&&d.move){P.home.copy(P.holder.position);const g=new V3(d.move[0],0,d.move[1]);
  if(P.holder.position.distanceTo(g)<.6||(HASH.startsWith('#test')&&stT>2)||stT>12)drillEnd(true,'')}
 if(state==='rally'&&d.kitchen&&stT>3.5){kGlow.visible=false;drillEnd(true,'')}
 if(state==='point'&&stT>drill.wait&&(ATH.every(A=>!A.walkTo||A.walkTo.distanceTo(A.holder.position)<.3)||stT>drill.wait+3)){
  if(drill.n>=drill.total)drillFinish();else drillBall()}}
// the computer's feed replaces its serve target in a drill
function drillFeed(){const f=FEED[drill.cur().feed]();f.tx=clamp(f.tx,-W/2+.3,W/2-.3);return f}
function drillHit(A,kind,gr,Bc,w){if(A===P){drill.kind=kind;drill.grade=gr?gr.g:null;drill.netY=flight(Bc,B.v,w).netY}}
function drillBounce(p){
 if(state!=='rally')return;sfx(.55,.04);const d=drill.cur(),side=p.z>0?0:1;
 if(B.last===1){
  if(side===1){drillEnd(null,'Máy đưa hỏng');return true}
  B.bounces++;
  if(B.bounces===1&&B.hits===1&&d.serve===1){const ok=inCourt(p,.02)&&Math.abs(p.z)>K&&Math.sign(p.x)!==Math.sign(AI.serveX);if(!ok){drillEnd(null,'Máy giao hỏng');return true}}
  else if(B.bounces===1&&!inCourt(p,.3)){drillEnd(null,'Máy đưa hỏng');return true}
  if(d.id==='volley'&&!drill.learn){drillEnd(false,'Bóng đã nảy, phải chặn trước');return true}
  if(B.bounces>=2){drillEnd(false,'Chưa đánh tới bóng');return true}
  return}
 if(side===0){drillEnd(false,B.netted?'Chạm lưới':'Không qua lưới');return true}
 const why=d.judge?d.judge(p):'';drillEnd(!why,why);return true}
function drillEnd(ok,why){if(state!=='rally'&&state!=='serve')return;dlog('DRILL',ok,why,drill.kind,B.p.x.toFixed(2),B.p.z.toFixed(2));
 state='point';stT=0;B.live=false;mark.visible=false;hint('');resetIN();for(const A of ATH){A.plan=null}
 if(ok===null){say(why+' · đưa lại',1.2);drill.wait=1.1;return}
 drill.n++;if(ok)drill.ok++;drill.res.push(!!ok);
 if(drill.learn){if(!LEARN[drill.n-1].move&&!LEARN[drill.n-1].kitchen)say(ok?'Tốt lắm!':'Không sao, '+why.toLowerCase(),1.3);drill.wait=.9}
 else{say(ok?'Trúng!':'Trượt · '+why,1.4);zoneM.material.color.set(ok?0x22c55e:0xef4444);zoneEM.color.set(ok?0x22c55e:0xef4444);zoneT=.9;drill.wait=1.4}
 sfx(ok?1.8:.7,.1);drillUI();
 if(drill.n<drill.total){const s=spotsFor(drill.cur());P.walkTo=s.p;AI.walkTo=s.a}}
const starsOf=n=>n>=9?3:n>=7?2:n>=5?1:0;
function drillFinish(){state='over';zoneM.visible=zoneE.visible=false;hint('');
 if(drill.learn){prefs.learned=true;savePrefs();$('drT').textContent='Xong bài học!';$('drS').innerHTML='';$('drM').textContent='Giờ thử từng bài kỹ năng, hoặc vào đấu với máy.';$('drD').innerHTML=''}
 else{const st=starsOf(drill.ok),d=DBY[drill.id];prefs.drills=prefs.drills||{};const best=prefs.drills[drill.id]||0;if(st>best){prefs.drills[drill.id]=st;savePrefs()}fire('drill',drill.id,st);
  $('drT').textContent=d.en+' · '+drill.ok+'/10';$('drS').innerHTML=[0,1,2].map(i=>`<span class="${i<st?'f':''}">★</span>`).join('');
  $('drM').textContent=st===3?'Tuyệt! Đủ 3 sao.':st>0?'Được '+st+' sao. Cần '+(st===1?7:9)+' quả trúng cho sao kế tiếp.':'Cần 5 quả trúng để có 1 sao. Thử lại nhé.';
  $('drD').innerHTML=drill.res.map(x=>`<i class="${x?'ok':'no'}"></i>`).join('')}
 $('dres').hidden=false}
function drillUI(){const d=drill.cur(),L2=drill.learn;
 $('dhN').textContent=L2?'Basics':DBY[drill.id].en;$('dhV').textContent=L2?'Học chơi 60 giây':DBY[drill.id].vi;
 $('dhC').textContent=(L2?'Bước ':'Bóng ')+Math.min(drill.n+1,drill.total)+'/'+drill.total;
 $('dhS').textContent=L2?'':'Trúng '+drill.ok+(drill.ok<9?' · cần '+(drill.ok<5?5:drill.ok<7?7:9)+' để có '+'★'.repeat(drill.ok<5?1:drill.ok<7?2:3):' · ★★★');
 $('dhD').innerHTML=Array.from({length:drill.total},(_,i)=>`<i class="${i<drill.res.length?(drill.res[i]?'ok':'no'):i===drill.n?'now':''}"></i>`).join('');
 const use=d.use||['giu','tan','bat'];document.querySelectorAll('#pads .it').forEach(b=>b.classList.toggle('off',!use.includes(b.dataset.k)))}
function endDrillUI(){drill=null;document.body.classList.remove('drilling');zoneM.visible=zoneE.visible=false;$('dh').hidden=true;document.querySelectorAll('#pads .it').forEach(b=>b.classList.remove('off'))}
// practice menu
const DICON={
 serve:'<path d="M14 40 Q31 2 50 30" stroke="#ffd23f" stroke-width="3.5" fill="none" stroke-dasharray="4 4"/><circle cx="14" cy="40" r="5" fill="#e8f542" stroke="#1d1f33" stroke-width="1.5"/>',
 ret:'<path d="M50 6 Q30 8 14 38" stroke="#fff" stroke-width="3" fill="none" stroke-dasharray="4 4"/><path d="M14 38 Q30 12 52 34" stroke="#ffd23f" stroke-width="3.5" fill="none"/>',
 dink:'<path d="M18 38 Q30 14 42 30" stroke="#ffd23f" stroke-width="3.5" fill="none"/>',
 drop:'<path d="M8 40 Q30 -8 44 30" stroke="#ffd23f" stroke-width="3.5" fill="none"/>',
 drive:'<path d="M8 36 Q30 18 56 14" stroke="#ffd23f" stroke-width="4" fill="none"/>',
 lob:'<path d="M10 40 Q32 -22 56 14" stroke="#ffd23f" stroke-width="3.5" fill="none"/>',
 volley:'<path d="M54 10 L22 30" stroke="#fff" stroke-width="3" stroke-dasharray="4 4"/><path d="M22 30 L50 24" stroke="#ffd23f" stroke-width="3.5"/>',
 smash:'<path d="M18 4 L46 36" stroke="#ffd23f" stroke-width="4.5"/><path d="M40 36 L46 36 L46 30" stroke="#ffd23f" stroke-width="3" fill="none"/>',
 timing:'<circle cx="31" cy="24" r="15" fill="none" stroke="#ffd23f" stroke-width="3.5"/><circle cx="31" cy="24" r="6" fill="#22c55e"/>'};
const dIcon=k=>`<svg class="ic" viewBox="0 0 62 44" aria-hidden="true"><rect x="1" y="1" width="60" height="42" rx="8" fill="#2f78bf"/><line x1="31" y1="1" x2="31" y2="43" stroke="#fff" stroke-opacity=".35" stroke-width="2"/><rect x="25" y="1" width="12" height="42" fill="#fff" fill-opacity=".12"/>${DICON[k]}</svg>`;
const starRow=n=>`<span class="st">${[0,1,2].map(i=>`<span class="${i<n?'f':''}">★</span>`).join('')}</span>`;
function renderPrac(){const got=prefs.drills||{};
 $('pLv').querySelectorAll('button').forEach(b=>b.setAttribute('aria-checked',b.dataset.k===diff));
 $('learnOk').textContent=prefs.learned?'Xong ✓':'Học trước';
 $('drills').innerHTML=DRILLS.map(d=>`<button class="dr" data-id="${d.id}">${dIcon(d.id)}<b>${d.en}</b><small>${d.vi}</small>${starRow(got[d.id]||0)}</button>`).join('');
 $('drills').querySelectorAll('.dr').forEach(b=>b.onclick=()=>openSheet(b.dataset.id));
 $('pTot').textContent='★ '+DRILLS.reduce((s,d)=>s+(got[d.id]||0),0)+' / 27'}
// court sketch for the sheet: you on the left, the machine on the right
function sheetSvg(d){const X=z=>165-z*(145/(L/2)),Y=x=>75+x*(57/(W/2));
 const s=spotsFor(d),z=d.zone(),zx0=Math.min(X(z[2]),X(z[3])),zx1=Math.max(X(z[2]),X(z[3]));
 return`<svg class="mini" viewBox="0 0 330 150" aria-hidden="true"><rect x="20" y="18" width="290" height="114" fill="#2f78bf" stroke="#fff" stroke-width="3"/><rect x="${X(K)}" y="18" width="${X(-K)-X(K)}" height="114" fill="#fff" fill-opacity=".14"/>
 <rect x="${zx0}" y="${Y(z[0])}" width="${zx1-zx0}" height="${Y(z[1])-Y(z[0])}" fill="#ffd23f" fill-opacity=".5" stroke="#ffd23f" stroke-width="3" stroke-dasharray="6 4"/>
 <line x1="165" y1="10" x2="165" y2="140" stroke="#1d1f33" stroke-width="5"/>
 <circle cx="${X(s.p.z)}" cy="${Y(s.p.x)}" r="11" fill="#ffd23f" stroke="#1d1f33" stroke-width="3"/><text x="${X(s.p.z)}" y="${Y(s.p.x)+27}" text-anchor="middle" font-family="Be Vietnam Pro" font-weight="700" font-size="11" fill="#fff">Bạn</text>
 <rect x="${X(s.a.z)-11}" y="${Y(s.a.x)-11}" width="22" height="22" rx="5" fill="#fff" stroke="#1d1f33" stroke-width="3"/><text x="${X(s.a.z)}" y="${Y(s.a.x)+27}" text-anchor="middle" font-family="Be Vietnam Pro" font-weight="700" font-size="11" fill="#fff">Máy</text></svg>`}
let sheetId=null;
function openSheet(id){const d=DBY[id];sheetId=id;const n=(prefs.drills||{})[id]||0;
 $('dsT').innerHTML=`${d.en} <small>${d.vi} · nút ${d.use.map(k=>INTENT[k].name).join(', ')}</small>`;
 $('dsB').innerHTML=sheetSvg(d)+`<dl class="kv"><dt>Máy làm gì</dt><dd>${d.ai}</dd><dt>Bạn làm gì</dt><dd>${d.you}</dd><dt>Thành công khi</dt><dd>${d.win}</dd></dl>
 <div class="goal">${[5,7,9].map((g,i)=>`<div class="${n>i?'got':''}">${g} trúng<span>${'★'.repeat(i+1)}</span></div>`).join('')}</div>`;
 $('dsheet').hidden=false}
$('bPrac').onclick=()=>show('prac');
$('pLv').querySelectorAll('button').forEach(b=>b.onclick=()=>{diff=b.dataset.k;prefs.diff=diff;savePrefs();renderPrac()});
$('bLearn').onclick=()=>startDrill('learn');
$('dsGo').onclick=()=>{$('dsheet').hidden=true;startDrill(sheetId)};$('dsX').onclick=()=>{$('dsheet').hidden=true};
$('drAgain').onclick=()=>{$('dres').hidden=true;startDrill(drill?drill.id:'dink')};
$('drOther').onclick=()=>{$('dres').hidden=true;toHome();show('prac')};
$('bPause2').onclick=pauseGame;
$('drHome').onclick=()=>toHome();
// ---------- loop ----------
function update(dt){
 if(paused){stepCues();return}
 now+=dt;stT+=dt;
 const inGame=state!=='menu'&&P.C&&AI.C;
 if(inGame){if(TESTBOT&&!autoP)testBot();for(const A of ATH)stepServe(A,dt)}
 for(const A of ATH){if(!A.C)continue;A.mixer.update(dt);sync(A);postIK(A);postIK2(A)}
 if(inGame){
  if(B.held&&B.held.C)ballInHand(B.held);
  for(const A of ATH)serveEvents(A);
  for(const A of ATH)moveAth(A,dt);
  if(state==='serve'){
   const S=ATH[server];if(S.srv&&!S.srv.started){const ai=server===1||autoP;if(stT>(ai?1.3:diff==='easy'?2:6))doServe(ai?aiServe():'giu')}
  }
  if(B.live)phys(B,dt,onBounce);else if(B.drop)phys(B,dt,null);
  if(drill)drillTick(dt);
  else if(state==='point'&&stT>pointWait&&(ATH.every(A=>!A.walkTo||A.walkTo.distanceTo(A.holder.position)<.3)||stT>pointWait+3.5))setupServe();
  if(state==='rally'&&B.live&&(Math.abs(B.p.z)>L/2+9||Math.abs(B.p.x)>W/2+9)){point(B.bounces?B.last:1-B.last,'Ra ngoài')}
  if(state==='point'){B.v.multiplyScalar(Math.exp(-dt*1.5));phys(B,dt,null)}
 }
 ball.position.copy(B.p);ball.visible=state!=='menu';blob.visible=ball.visible;
 blob.position.set(B.p.x,.02,B.p.z);const s=Math.max(.5,1.6-B.p.y*.35);blob.scale.setScalar(s);blob.material.opacity=Math.max(.15,.5-B.p.y*.08);
 const a=trail.geometry.attributes.position;a.array.copyWithin(3,0,(trailN-1)*3);a.array[0]=B.p.x;a.array[1]=B.p.y;a.array[2]=B.p.z;a.needsUpdate=true;trail.visible=B.live;
 if(mark.visible){mark.material.opacity=.55+.3*Math.sin(now*10)}
 if(flT>0){flT-=dt;fl.scale.setScalar(1+(.25-flT)*14);fl.material.opacity=flT*4;fl.lookAt(cam.position);if(flT<=0)fl.visible=false}
 if(toastT>0){toastT-=dt;if(toastT<=0)$('toast').hidden=true}
 stepKitchen();stepCues();stepHudExtras();stepBallFx();
}
const clock=new THREE.Clock();
const avg=a=>a.length?+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(2):0;
window.__dbg=()=>({hint:$('hint').hidden?'-':$('hint').textContent.slice(0,30),drill:drill?{id:drill.id,n:drill.n,ok:drill.ok,res:drill.res.map(Number).join('')}:null,state,score,rules,totalHits,rallyMax,specials:stats.specials,meter:ATH.map(A=>A.meter),sideouts:stats.sideouts,faults:stats.faults,now:now.toFixed(1),
 res:{n:stats.res.length,avg:avg(stats.res),max:Math.max(0,...stats.res),over30:stats.res.filter(x=>x>.3).length},miss:stats.miss,far:stats.far,
 grades:stats.grades,kinds:stats.kinds,rally:{n:stats.rallies.length,avg:avg(stats.rallies)},serve:{n:stats.serves,res:avg(stats.serveRes),max:Math.max(0,...stats.serveRes)}});
if(!HASH.startsWith('#test')){(function frame(){const dt=Math.min(.05,clock.getDelta());update(dt);stepCam(dt);R.render(scene,cam);requestAnimationFrame(frame)})()}
else{const[,steps,mode,dif,rl,me,ai]=HASH.split(',');autoP=mode!=='human'&&!mode.startsWith('drill');diff=dif||'mid';rules=rl||'std';if(me&&CH[me])pick.me=me;if(ai&&CH[ai]&&ai!==pick.me)pick.ai=ai;if(mode.startsWith('drill'))await startDrill(mode.split(':')[1]);else await startMatch();
 const N=+steps||600;for(let i=0;i<N;i++){update(1/60);stepCam(1/60);if(window.__stopAt&&window.__stopAt())break}for(let i=0;i<60;i++)stepCam(1/60);(function f(){R.render(scene,cam);requestAnimationFrame(f)})();console.log('DBG',JSON.stringify(window.__dbg()),P.holder.position.toArray().map(v=>v.toFixed(2)).join(' '))}
}
