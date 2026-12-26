// Dáng người (Trung 24/12/2026): chỉnh cử động sau khi chuyển động tác quay từ người thật sang từng nhân vật.
// Chỉ đổi hình nhìn thấy. Điểm chạm bóng của lối chơi (A.contact) vẫn đo từ động tác gốc, và mặt vợt vẫn tới đúng quả bóng.
//   dangThan: thân không đổ quá mức, hai chân rộng và chạm đất
//   dangDau:  đầu nhìn theo bóng trong giới hạn của cổ, không ngoẹo
//   dangTay:  cẳng tay, bàn tay, vợt không chìm vào thân, đùi, đầu; xoắn cổ tay chia bớt cho cẳng tay
const RAD=Math.PI/180;
const kep=(x,a,b)=>x<a?a:x>b?b:x;
/** Nén góc: trong ±a giữ nguyên, phần vượt nhân k, không quá m. */
export function nen(x,a,k,m){const v=Math.abs(x);return v<=a?x:Math.sign(x)*Math.min(m,a+(v-a)*k)}
/** Độ nghiêng mong muốn của thân (độ): trước/sau và sang bên. sanSang: 0..1, đang đứng chờ. */
export function nghieng(truoc,ben,sanSang=0){
 const t=truoc>14?14+(truoc-14)*.4:truoc<-5?Math.max(-12,-5+(truoc+5)*.35):truoc;
 return{truoc:t+(Math.max(t,9)-t)*sanSang,ben:nen(ben,5,.3,13)}}
/** Góc cổ mong muốn (độ): ngang so với ngực, và cúi/ngửa so với phương ngang. */
export function gocCo(ngang,doc,nguc){return{ngang:kep(ngang,nguc-60,nguc+60),doc:kep(doc,-32,38)}}
/** Góc xoắn liên tục: chọn vòng gần khung hình trước nhất để cẳng tay không lật khi qua 180 độ. */
export function lienTuc(goc,truoc){const v=Math.PI*2;return goc+Math.round(((truoc||0)-goc)/v)*v}

const qn=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
/** Khép vòng lặp: khung cuối của đoạn quay lệch khung đầu (cẳng tay tới 91 độ) nên mỗi vòng người lại giật một cái.
 *  Chia đều phần lệch cho cả đoạn để khung cuối trùng khung đầu. q: danh sách [x,y,z,w]. */
export function khepVong(q){q=q.map(v=>{const l=Math.hypot(...v);return v.map(x=>x/l)});const n=q.length-1,c=q[n];let d=qn(q[0],[-c[0],-c[1],-c[2],c[3]]);if(d[3]<0)d=d.map(v=>-v);
 const g=Math.acos(Math.min(1,d[3])),s=Math.sin(g);if(s<1e-5)return q;
 return q.map((v,i)=>{const k=i/n,m=Math.sin(g*k)/s;return qn([d[0]*m,d[1]*m,d[2]*m,Math.cos(g*k)],v)})}
/** Như trên cho một dãy số (độ cao hông). */
export function khepSo(y){const n=y.length-1,d=y[0]-y[n];return y.map((v,i)=>v+d*i/n)}

const THAN=['Hips','Spine','Spine1','Spine2'],NY=24,NT=24;
const RONG={ready:.205,shuffle:.125,stroke:.105}; // khoảng cách hai cổ chân tối thiểu theo chiều cao người

// Dáng chân riêng lúc đứng chờ (Trung 26/12/2026): thân, tay, vợt giữ như mọi người, chỉ đổi từ hông xuống.
//   rong: hai cổ chân cách nhau, so: chân phải đặt trước (âm: đặt sau), hong: hông đưa sang trái (đều theo chiều cao người);
//   nghieng: hông trái nhô cao, chung: gối chùng, mui: mũi chân trái, phải mở ra, goi: gối trái, phải mở ra (âm: khép vào), got: gót chân phải nhấc lên (độ)
export const KIEU={camille:{rong:.06,so:-.075,hong:.024,nghieng:7,chung:.004,mui:[8,4],goi:[4,-16],got:32}};
KIEU['camille-ck']=KIEU.camille;

export function taoDang(T,{ik2,setWorldQ,STROKES}){
 const V=T.Vector3,Q=T.Quaternion,M4=T.Matrix4,ten=n=>n.replace(/^mixamorig[:_]?/,''),UP=new V(0,1,0);
 const vt=(b,o=new V())=>o.setFromMatrixPosition(b.matrixWorld);

 // ---------- hình thân: bảng bán kính quanh trục thân, đầu, đùi, đo một lần từ lưới của nhân vật ----------
 function hinhThan(C){
  const laDau=m=>((m.userData.pbr||m.material).name||'')==='dau',body=C.meshes.find(m=>!laDau(m))||C.meshes[0],dau=C.meshes.find(laDau),inv={},nghi={};
  body.skeleton.bones.forEach((b,i)=>{const n=ten(b.name);inv[n]=body.skeleton.boneInverses[i].clone();nghi[n]=new V().setFromMatrixPosition(inv[n].clone().invert())});
  if(!nghi.Hips||!nghi.Spine2||!nghi.LeftUpLeg||!nghi.LeftFoot||!nghi.RightHand)return null;
  const doc=(o,f)=>{const g=o.geometry.attributes,p=g.position,si=g.skinIndex,sw=g.skinWeight,B=o.skeleton.bones.map(b=>ten(b.name)),v=new V();
   for(let i=0;i<p.count;i++){let m=-1,k=0;for(let c=0;c<4;c++){const w=sw.getComponent(i,c);if(w>m){m=w;k=si.getComponent(i,c)}}f(B[k],v.fromBufferAttribute(p,i).applyMatrix4(o.bindMatrix))}};
  const than=[],dui={Left:[],Right:[]},de={Left:[],Right:[]},ct={},dv=[];for(const n of THAN)ct[n]=[];
  doc(body,(n,v)=>{
   if(ct[n]){ct[n].push(v.y);than.push([v.x,v.y,v.z])}else if(n==='LeftShoulder'||n==='RightShoulder')than.push([v.x,v.y,v.z]);
   else if(n==='Head'&&!dau)dv.push([v.x,v.y,v.z]);
   for(const s of['Left','Right']){if(n===s+'UpLeg')dui[s].push([v.x,v.y,v.z]);if(n===s+'Foot'||n===s+'ToeBase')de[s].push([v.x,v.y,v.z,n])}});
  if(dau)doc(dau,(n,v)=>{if(!/^mi\d/.test(n)&&v.y>nghi.Head.y-.03)dv.push([v.x,v.y,v.z])});
  const pt=(a,q)=>{const b=a.slice().sort((x,y)=>x-y);return b.length?b[Math.min(b.length-1,Math.floor(q*b.length))]:0};
  // bảng quanh trục đứng (tọa độ dáng nghỉ, mặt nhìn +z)
  const bang=S=>{const ys=S.map(p=>p[1]),y0=pt(ys,.004),y1=pt(ys,.996),o=Array.from({length:NY},()=>[]);for(const p of S){const i=Math.floor((p[1]-y0)/(y1-y0)*NY);if(i>=0&&i<NY)o[i].push(p)}
   const c=new Float32Array(NY*2),R=new Float32Array(NY*NT).fill(-1);let cu=null;
   for(let i=0;i<NY;i++){const s=o[i];if(s.length>5){const xs=s.map(p=>p[0]),zs=s.map(p=>p[2]);cu=[(pt(xs,.02)+pt(xs,.98))/2,(pt(zs,.02)+pt(zs,.98))/2]}if(!cu)cu=[0,0];c[i*2]=cu[0];c[i*2+1]=cu[1];
    for(const p of s){const x=p[0]-cu[0],z=p[2]-cu[1],t=Math.floor((Math.atan2(x,z)/Math.PI/2+1)*NT)%NT;R[i*NT+t]=Math.max(R[i*NT+t],Math.hypot(x,z))}}
   // ô trống: nội suy quanh vòng, hết thì lấy hàng bên cạnh
   for(let i=0;i<NY;i++){const r=R.subarray(i*NT,i*NT+NT),co=r.some(v=>v>=0);if(!co)continue;const g=Array.from(r);for(let t=0;t<NT;t++)if(g[t]<0){let a=1,b=1;while(g[(t-a+NT*2)%NT]<0)a++;while(g[(t+b)%NT]<0)b++;r[t]=(g[(t-a+NT*2)%NT]*b+g[(t+b)%NT]*a)/(a+b)}}
   for(let i=0;i<NY;i++)if(R[i*NT]<0){let k=1;while(k<NY&&!(R[Math.max(0,i-k)*NT]>=0||R[Math.min(NY-1,i+k)*NT]>=0))k++;const j=R[Math.max(0,i-k)*NT]>=0?Math.max(0,i-k):Math.min(NY-1,i+k);R.copyWithin(i*NT,j*NT,j*NT+NT)}
   return{y0,y1,c,R}};
  const H={inv,nghi,than:bang(than),dau:dv.length>50?bang(dv):null,khoang:{},dui:{},de:{}};
  for(const n of THAN)H.khoang[n]=[pt(ct[n],.03),pt(ct[n],.97)];H.khoang.Spine2[1]=Math.min(H.khoang.Spine2[1],nghi.LeftArm.y+.015);
  // đùi: bán kính trung vị theo đoạn (váy, quần rộng không tính là đùi)
  for(const s of['Left','Right']){const a=nghi[s+'UpLeg'],e=nghi[s+'Leg'],x=e.clone().sub(a),L=x.length();x.normalize();const r=Array.from({length:6},()=>[]);for(const p of dui[s]){const d=new V(p[0],p[1],p[2]).sub(a),t=d.dot(x)/L;if(t>=0&&t<1)r[Math.floor(t*6)].push(d.addScaledVector(x,-d.dot(x)).length())}
   H.dui[s]={a,x,L,r:r.map(v=>pt(v,.5)||.05)};
   // đế giày: vài điểm thấp nhất ở mũi, gót, hai mép
   const q=de[s],y=Math.min(...q.map(p=>p[1])),d=q.filter(p=>p[1]<y+.014),lay=f=>d.reduce((m,p)=>f(p)>f(m)?p:m,d[0]);H.de[s]=[lay(p=>p[2]),lay(p=>-p[2]),lay(p=>p[0]),lay(p=>-p[0]),lay(p=>-p[1])].map(p=>[new V(p[0],p[1],p[2]),p[3]]);H.de[s].cao=nghi[s+'Foot'].y-y}
  // ngọn của từng lọn tóc (xương toc0..n của đầu rời), tọa độ theo xương của lọn đó
  H.toc=[];if(dau){const ds={};doc(dau,(n,v)=>{if(/^toc\d/.test(n))(ds[n]=ds[n]||[]).push(v.clone())});dau.skeleton.bones.forEach((b,i)=>{const q=ds[b.name];if(!q||q.length<12)return;q.sort((x,y)=>x.y-y.y);// ngọn, và ba điểm sát người nhất ở nửa dưới của lọn
   const lay=[q.slice(0,Math.max(4,Math.floor(q.length*.06)))],y0=q[0].y,y1=q[q.length-1].y;for(let k=0;k<3;k++){const a=y0+(y1-y0)*k*.2,g=q.filter(v=>v.y>=a&&v.y<a+(y1-y0)*.2);if(g.length>5){g.sort((u,w)=>Math.hypot(u.x,u.z)-Math.hypot(w.x,w.z));lay.push(g.slice(0,Math.ceil(g.length*.08)))}}
   H.toc.push({b,p:lay.map(g=>g.reduce((c,v)=>c.add(v),new V()).multiplyScalar(1/g.length).applyMatrix4(dau.skeleton.boneInverses[i]))})})}
  const d=(a,b)=>nghi[a].distanceTo(nghi[b]);H.tiLe=(.6*d('Spine','Spine1')+.85*d('Spine1','Spine2')+d('Spine2','Neck'))/nghi.Hips.distanceTo(nghi.Neck);
  H.taySo=pt([d('LeftForeArm','LeftHand')],.5)*.115;
  return H}

 // ---------- khung tọa độ của một người trong khung hình này ----------
 const _m=new M4(),_v=new V(),_n=new V(),_a=new V(),_b=new V(),_q=new Q(),_r=new Q();
 const mx=(C,H,n,o)=>o.multiplyMatrices(C.B[n].matrixWorld,H.inv[n]);
 const W=(A,n)=>{const a=A.actions[n];return a&&a.isScheduled()&&a.enabled?a.getEffectiveWeight():0};
 function trong(A){let r=W(A,'ready'),s=W(A,'shuffle'),c=W(A,'run'),d=0;for(const n of STROKES)d+=W(A,n);const t=r+s+c+d||1;return{ready:r/t,shuffle:s/t,run:c/t,stroke:d/t}}
 function deThap(C,H,s){let y=1e9;for(const[p,n]of H.de[s])y=Math.min(y,_v.copy(p).applyMatrix4(mx(C,H,n,_m)).y);return y}

 /** Đo độ hở chân của động tác chạy (gọi trong measure, lúc nhân vật đứng ở gốc tọa độ). */
 function doChay(A,sync,T0){const H=A.C.than;if(!H)return;const a=A.actions.run;a.reset();a.setEffectiveWeight(1);a.play();let y=1e9;for(let i=0;i<14;i++){A.mixer.setTime(T0*i/14);sync(A);A.holder.updateMatrixWorld(true);y=Math.min(y,deThap(A.C,H,'Left'),deThap(A.C,H,'Right'))}a.stop();H.hoChay=y}

 const _qg=new Q(),_xg=new V(1,0,0),_t=new V(),_t2=new V(),_u=new V(),_f=new V(),_hq=new Q(),_hi=new Q();
 // ---------- thân và chân ----------
 function dangThan(A,dt){
  const C=A.C,H=C.than;if(!H)return;const Bn=C.B,w=trong(A);A._dangW=w;C.wrap.updateMatrixWorld(true);
  const mat=C.padG.userData.face;if(A.reach){A._F0=(A._F0||new V());mat.getWorldPosition(A._F0)}
  _hq.copy(A.holder.quaternion);_hi.copy(_hq).invert();
  // 1. thân: hông tới cổ
  const kd=w.ready>.02&&KIEU[C.key],hong=vt(Bn.Hips),co=vt(Bn.Neck),co0=co.y;_t.copy(co).sub(hong).applyQuaternion(_hi);const f=Math.atan2(_t.z,_t.y)/RAD,s=Math.atan2(_t.x,_t.y)/RAD,g=nghieng(f,s,w.ready);
  if(Math.abs(g.truoc-f)+Math.abs(g.ben-s)>.3){
   _t2.set(Math.tan(g.ben*RAD),1,Math.tan(g.truoc*RAD)).normalize();_q.setFromUnitVectors(_t.normalize(),_t2);
   let goc=2*Math.acos(Math.min(1,Math.abs(_q.w)));_a.set(_q.x,_q.y,_q.z).multiplyScalar(_q.w<0?-1:1).normalize().applyQuaternion(_hq);goc=Math.min(goc/H.tiLe,1.1);
   // cùng một trục xoay nên mỗi đốt chỉ cần nhân thêm phần của mình
   for(const[n,k]of[['Spine',.6],['Spine1',.25],['Spine2',.15]]){const b=Bn[n];if(!b)continue;b.parent.getWorldQuaternion(_r);_q.setFromAxisAngle(_b.copy(_a).applyQuaternion(_r.invert()),goc*k);b._dq=_q.clone()}
   for(const n of['Spine','Spine1','Spine2'])if(Bn[n]&&Bn[n]._dq){Bn[n].quaternion.premultiply(Bn[n]._dq);Bn[n]._dq=null}
   Bn.Spine.updateMatrixWorld(true)}
  // dáng riêng: hông trái nhô cao, đốt sống dưới bù lại nên từ ngực lên không đổi
  if(kd){_a.set(0,0,1).applyQuaternion(_hq);for(const[n,k]of[['Hips',1],['Spine',-1]]){const b=Bn[n];b.parent.getWorldQuaternion(_r);b.quaternion.premultiply(_q.setFromAxisAngle(_b.copy(_a).applyQuaternion(_r.invert()),kd.nghieng*k*w.ready*RAD));b.updateMatrixWorld(true)}}
  // 2. chân: chạm đất, rộng vừa đủ, đứng chờ thì hai bàn chân đặt phẳng và hơi mở ra ngoài
  const yL=deThap(C,H,'Left'),yR=deThap(C,H,'Right'),nen0=A.holder.position.y,ho=(Math.min(yL,yR)-nen0)*(1-w.run)+(H.hoChay||0)*w.run;
  A._ho=A._ho===undefined?ho:ho+(A._ho-ho)*Math.exp(-dt*30);
  const chan={};for(const S of['Left','Right'])chan[S]={p:vt(Bn[S+'Foot']),q:Bn[S+'Foot'].getWorldQuaternion(new Q()),goi:vt(Bn[S+'Leg']),y:S==='Left'?yL:yR};
  _u.copy(vt(Bn.LeftUpLeg)).sub(vt(Bn.RightUpLeg)).setY(0).normalize();if(w.ready>0){_v.set(1,0,0).applyQuaternion(_hq);_u.lerp(_v,w.ready).normalize()}
  _f.crossVectors(_u,UP).normalize(); // phía trước của hông
  const L=chan.Left.p,R=chan.Right.p,giua=L.clone().add(R).multiplyScalar(.5),d=L.clone().sub(R),ngang=d.dot(_u),doc=d.dot(_f),can=A.H*((kd?kd.rong:RONG.ready)*w.ready+RONG.shuffle*w.shuffle+RONG.stroke*w.stroke);
  let ngang2=Math.max(ngang,can),doc2=doc*(1-.62*w.ready);if(kd){ngang2+=(can-ngang2)*w.ready;doc2+=(-kd.so*A.H-doc2)*w.ready}const lech=hong.clone().sub(giua);const kx=.85*w.ready+.35*w.shuffle+.3*w.stroke,kz=.8*w.ready;
  giua.addScaledVector(_u,lech.dot(_u)*kx).addScaledVector(_f,(lech.dot(_f)+.012*A.H)*kz);if(kd)giua.addScaledVector(_u,-kd.hong*A.H*w.ready);
  const doi=Math.abs(ngang2-ngang)>.002||w.ready>.02||(kx>0&&Math.abs(lech.dot(_u)*kx)>.002);
  let ha=A._ho;
  if(doi){
   const cL=L.y,cR=R.y;L.copy(giua).addScaledVector(_u,ngang2/2).addScaledVector(_f,doc2/2).setY(cL);R.copy(giua).addScaledVector(_u,-ngang2/2).addScaledVector(_f,-doc2/2).setY(cR);
   L.y-=A._ho;R.y-=A._ho;
   if(w.ready>.02)for(const S of['Left','Right']){const c=chan[S],m=S==='Left'?1:-1;c.p.y+=(nen0+H.de[S].cao*C.tiLeThan-c.p.y)*w.ready;
    _q.setFromAxisAngle(UP,m*(kd?kd.mui[m>0?0:1]:13)*RAD).multiply(_hq);_r.copy(_q);if(kd){if(m<0&&kd.got)_r.multiply(_qg.setFromAxisAngle(_xg,kd.got*RAD));_q.setFromAxisAngle(UP,m*kd.goi[m>0?0:1]*RAD).multiply(_hq)}_r.multiply(Bn[S+'Foot'].userData.restW);c.q.slerp(_r,w.ready);c.goi.lerp(_v.copy(vt(Bn[S+'UpLeg'])).lerp(c.p,.5).addScaledVector(_a.set(0,0,1).applyQuaternion(_q),.4),w.ready)}
   // hạ hông cho gối chùng tự nhiên, và để hai chân với tới chỗ đứng mới
   let hg=0,n=0,cao=-9;for(const S of['Left','Right']){const u=vt(Bn[S+'UpLeg'],_a),dai=u.distanceTo(vt(Bn[S+'Leg'],_b))+_b.distanceTo(vt(Bn[S+'Foot'],_v)),r=dai*(.985-(kd?kd.chung:.045)*w.ready),x=Math.hypot(u.x-chan[S].p.x,u.z-chan[S].p.z),y=Math.sqrt(Math.max(.01,r*r-x*x));const t=u.y-A._ho-chan[S].p.y-y;hg=Math.max(hg,w.ready>.5?-9:0,t);n+=t;if(!(kd&&kd.got&&S==='Right'))cao=Math.max(cao,t)}
   hg=w.ready>.5?Math.max(0,n/2):Math.max(0,hg);if(kd)hg+=(kep(cao,-.18*A.H,.2*A.H)-hg)*w.ready; // nâng hông cho chân trụ duỗi thẳng
   A._hg=A._hg===undefined?hg:hg+(A._hg-hg)*Math.exp(-dt*9);ha+=kd?A._hg:Math.max(A._hg,hg*.6)}
  else{A._hg=(A._hg||0)*Math.exp(-dt*9);L.y-=A._ho;R.y-=A._ho;ha+=A._hg}
  if(Math.abs(ha)>5e-4||doi){hong.y-=ha;Bn.Hips.position.copy(Bn.Hips.parent.worldToLocal(hong));Bn.Hips.updateMatrixWorld(true);
   if(doi||Math.abs(ha-A._ho)>5e-4)for(const S of['Left','Right']){const c=chan[S];c.goi.y-=ha;const cuc=c.goi.clone().addScaledVector(_f,.25),mui=Bn[S+'ToeBase'];if(w.ready>.02&&mui&&mui.userData.restQ){mui.quaternion.slerp(mui.userData.restQ,w.ready);mui.updateMatrixWorld(true)}
    ik2(Bn[S+'UpLeg'],Bn[S+'Leg'],Bn[S+'Foot'],c.p,cuc,1,c.q);
    // mũi hay gót còn dưới mặt sân thì nhấc cổ chân đúng bằng phần chìm
    const chim=nen0-deThap(C,H,S);if(chim>.006){c.p.y+=chim;ik2(Bn[S+'UpLeg'],Bn[S+'Leg'],Bn[S+'Foot'],c.p,cuc,1,c.q)}}}
  A.dTut=co0-vt(Bn.Neck,_v).y; // cổ đã thấp xuống bao nhiêu: thế chờ hạ tay và vợt theo, không che mặt
  if(A.reach){A.dF=(A.dF||new V());mat.getWorldPosition(A.dF);A.dF.subVectors(A._F0,A.dF)}}

 // ---------- đầu: nhìn theo bóng ----------
 const huong=(b,H,n,o)=>b.getWorldQuaternion(o).multiply(_r.copy(b.userData.restW).invert()); // độ xoay so với dáng nghỉ
 const _qc=new Q(),_qh=new Q(),_z=new V(),_x1=new V(1,0,0);
 function dangDau(A,bong,dt){
  const Bn=A.C.B,hd=Bn.Head,ck=Bn.Neck,ng=Bn.Spine2;if(!hd||!ck||!ng)return false;
  const p=vt(hd,_a);_v.copy(bong).sub(p);if(_v.lengthSq()<.04)return true;_hi.copy(A.holder.quaternion).invert();_v.applyQuaternion(_hi).normalize();
  huong(ng,null,null,_qc);_z.set(0,0,1).applyQuaternion(_qc).applyQuaternion(_hi);const nguc=Math.atan2(_z.x,_z.z)/RAD;
  let y=Math.atan2(_v.x,_v.z)/RAD;while(y-nguc>180)y-=360;while(y-nguc<-180)y+=360;if(Math.abs(y-nguc)>125)y=nguc; // bóng ở sau lưng: nhìn thẳng theo ngực
  const g=gocCo(y*.85,(Math.asin(kep(_v.y,-1,1))/RAD+6)*.8,nguc),k=1-Math.exp(-dt*14);
  A._nh=A._nh||[g.ngang,g.doc];A._nh[0]+=(g.ngang-A._nh[0])*k;A._nh[1]+=(g.doc-A._nh[1])*k;A._nh[0]=kep(A._nh[0],nguc-66,nguc+66);
  _qh.setFromAxisAngle(UP,A._nh[0]*RAD).multiply(_q.setFromAxisAngle(_x1,-A._nh[1]*RAD)).premultiply(A.holder.quaternion);
  const goc=_qc.angleTo(_qh)/RAD;if(goc>68)_qh.copy(_q.copy(_qc).slerp(_qh,68/goc));
  setWorldQ(ck,_q.copy(_qc).slerp(_qh,.45).multiply(ck.userData.restW).clone());setWorldQ(hd,_q.copy(_qh).multiply(hd.userData.restW).clone());return true}

 // ---------- độ chìm của một điểm vào thân, đùi, đầu; n: hướng đẩy ra ----------
 const _mi=new M4(),_p=new V(),_kq={d:0,n:new V()};
 const tra=(B,p,o)=>{if(p.y<B.y0||p.y>=B.y1)return false;const i=Math.min(NY-1,Math.floor((p.y-B.y0)/(B.y1-B.y0)*NY)),x=p.x-B.c[i*2],z=p.z-B.c[i*2+1],f=(Math.atan2(x,z)/Math.PI/2+1)*NT-.5,t=Math.floor(f),k=f-t,r=B.R[i*NT+t%NT]*(1-k)+B.R[i*NT+(t+1)%NT]*k,l=Math.hypot(x,z);o.d=r-l;l>1e-5?o.n.set(x/l,0,z/l):o.n.set(0,0,1);return true};
 function khungTinh(A){const C=A.C,H=C.than,K={C,H,s:C.tiLeThan,m:{},i:{}};K.M=n=>K.m[n]||(K.m[n]=mx(C,H,n,new M4()));K.I=n=>K.i[n]||(K.i[n]=K.M(n).clone().invert());return K}
 const _o={d:0,n:new V()};
 function chimThan(K,p,r,o){let d=0,c=0;o.n.set(0,0,0);for(const b of THAN){const g=K.H.khoang[b];_p.copy(p).applyMatrix4(K.I(b));if(_p.y<g[0]||_p.y>g[1]||!tra(K.H.than,_p,_o))continue;d+=_o.d;c++;o.n.add(_o.n.transformDirection(K.M(b)))}if(!c)return-1;o.n.normalize();return o.d=d/c*K.s+r}
 function chimDau(K,p,r,o){if(!K.H.dau)return-1;_p.copy(p).applyMatrix4(K.I('Head'));if(!tra(K.H.dau,_p,_o))return-1;o.n.copy(_o.n).transformDirection(K.M('Head'));return o.d=_o.d*K.s+r}
 function chimDui(K,p,r,o){let best=-1;for(const S of['Left','Right']){const c=K.H.dui[S];_p.copy(p).applyMatrix4(K.I(S+'UpLeg')).sub(c.a);const t=_p.dot(c.x)/c.L;if(t<0||t>=1)continue;_p.addScaledVector(c.x,-t*c.L);const l=_p.length(),d=(c.r[Math.min(5,Math.floor(t*6))]-l)*K.s+r;if(d>best){best=d;l>1e-5?o.n.copy(_p).multiplyScalar(1/l):o.n.set(0,0,1);o.n.transformDirection(K.M(S+'UpLeg'))}}return o.d=best}

 // ---------- tay và vợt không xuyên người ----------
 const VIEN=[];for(let i=0;i<10;i++){const a=i/10*Math.PI*2;VIEN.push(new V(Math.cos(a)*10.4,Math.sin(a)*13.4,0))}VIEN.push(new V(0,0,0),new V(0,17,0));
 const _E=new V(),_W=new V(),_K=new V(),_d=new V(),_best=new V(),_c1={d:0,n:new V()},_c2={d:0,n:new V()};
 function mot(A,K,S,dt,giu){ // S: Left | Right; giu: 0..1, đang chạm bóng thì giữ nguyên vợt
  const Bn=A.C.B,U=Bn[S+'Arm'],F=Bn[S+'ForeArm'],Hd=Bn[S+'Hand'],Md=Bn[S+'HandMiddle1'];if(!U||!F||!Hd)return;
  const k=A.H/1.62,rt=K.H.taySo*K.s+.012*k,key='_day'+S,D=A[key]||(A[key]={w:new V(),e:new V()});
  const tat=Math.exp(-dt*7);D.w.multiplyScalar(tat*(1-giu));D.e.multiplyScalar(tat);
  const W0=vt(Hd),q0=Hd.getWorldQuaternion(new Q()),lam=()=>{const e=vt(F,_E),cuc=e.clone().addScaledVector(D.e,5);ik2(U,F,Hd,_W.copy(W0).add(D.w).clone(),cuc,1,q0)};
  if(D.w.lengthSq()+D.e.lengthSq()>1e-6)lam();
  for(let it=0;it<4;it++){
   vt(F,_E);vt(Hd,_W);Md?vt(Md,_K):_K.copy(_W);let te=0,ne=null,tw=0;_best.set(0,0,0);
   const thu=(p,r,o,ham,ho)=>{const d=ham(K,p,r,o)-ho;return d};
   // khuỷu và nửa trên cẳng tay: xoay khuỷu ra ngoài
   for(const t of[0,.3]){const d=thu(_p2.copy(_E).lerp(_W,t),rt*(t?1:.35),_c1,chimThan,.004);if(d>te){te=d;ne=_c1.n.clone()}}
   for(const[p,r]of[[_p2.copy(_E).lerp(_W,.65).clone(),rt],[_p2.copy(_E).lerp(_W,.95).clone(),rt*.9],[_p2.copy(_W).lerp(_K,.55).clone(),.021*k],[_K,.017*k]]){
    let d=thu(p,r,_c1,chimThan,.002);if(d>tw){tw=d;_best.copy(_c1.n)}d=thu(p,r,_c1,chimDui,.004);if(d>tw){tw=d;_best.copy(_c1.n)}d=thu(p,r,_c1,chimDau,.004);if(d>tw){tw=d;_best.copy(_c1.n)}}
   if(S==='Right'&&giu<.95){const fm=A.C.padG.userData.face.matrixWorld;for(const v of VIEN){_p2.copy(v).applyMatrix4(fm);for(const h of[chimThan,chimDui,chimDau]){const d=thu(_p2,.012,_c1,h,0)*(1-giu);if(d>tw){tw=d;_best.copy(_c1.n)}}}}
   if(te<=.003&&tw<=.003)break;
   if(tw>.003)D.w.addScaledVector(_best,Math.min(tw,.12)*1.05*(1-giu));if(te>.003)D.e.addScaledVector(ne,Math.min(te,.1));
   const l=D.w.length(),m=.22*k;if(l>m)D.w.multiplyScalar(m/l);const l2=D.e.length();if(l2>.14*k)D.e.multiplyScalar(.14*k/l2);
   lam()}}
 const _p2=new V(),_ax=new V();
 // xoắn bàn tay so với cẳng tay: cẳng tay nhận 55% để cổ tay không vặn như giẻ
 function chiaXoan(A,S){const Bn=A.C.B,F=Bn[S+'ForeArm'],Hd=Bn[S+'Hand'];if(!F||!Hd)return;_ax.copy(Hd.position).normalize();
  _q.copy(Hd.quaternion).multiply(_r.copy(Hd.userData.restQ).invert());const d=_q.x*_ax.x+_q.y*_ax.y+_q.z*_ax.z;const key='_xo'+S;let t=lienTuc(2*Math.atan2(d,_q.w),A[key]);if(Math.abs(t)>Math.PI*1.25)t-=Math.sign(t)*Math.PI*2;A[key]=t;
  const g=kep(t*.55,-1.6,1.6);F.quaternion.multiply(_q.setFromAxisAngle(_ax,g));Hd.quaternion.premultiply(_q.setFromAxisAngle(_ax,-g))}
 function dangTay(A,dt,giu=0){if(!A.C.than)return;const K=khungTinh(A);mot(A,K,'Right',dt,giu);mot(A,K,'Left',dt,A._cam?1:0);chiaXoan(A,'Right');chiaXoan(A,'Left')}

 // ---------- ngọn tóc không chìm vào vai, lưng (gọi sau phần tóc đung đưa) ----------
 const _g=new V(),_g2=new V();
 function dangToc(A){const H=A.C.than;if(!H||!H.toc.length)return;const K=khungTinh(A);
  for(const t of H.toc){t.b.updateWorldMatrix(false,false);for(let it=0;it<4;it++){_g.setFromMatrixPosition(t.b.matrixWorld);let d=.004;for(const q of t.p){_a.copy(q).applyMatrix4(t.b.matrixWorld);if(chimThan(K,_a,.008,_c2)>d){d=_c2.d;_c1.d=d;_c1.n.copy(_c2.n);_p2.copy(_a)}}if(d<=.004)break;
   _a.copy(_p2).sub(_g);const L=_a.length();if(L<.02)break;_g2.copy(_p2).addScaledVector(_c1.n,Math.min(_c1.d,.12)).sub(_g).normalize();
   _q.setFromUnitVectors(_a.normalize(),_g2);t.b.getWorldQuaternion(_r).premultiply(_q);t.b.parent.getWorldQuaternion(_q).invert();t.b.quaternion.copy(_q.multiply(_r));t.b.updateWorldMatrix(false,false)}}}

 return{dangToc,hinhThan,doChay,dangThan,dangDau,dangTay,trong,khungTinh,chimThan,chimDau,chimDui}}
