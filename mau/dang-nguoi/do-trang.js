// chạy trong trang: dựng hình thân từng nhân vật rồi đo mỗi khung hình
(()=>{const X=window.__x,T=X.THREE,V=T.Vector3,M4=T.Matrix4,nmz=n=>n.replace(/^mixamorig[:_]?/,'');
const TOR=['Hips','Spine','Spine1','Spine2'],EXT=['LeftShoulder','RightShoulder'];
const pct=(a,q)=>{if(!a.length)return 0;const b=Array.from(a).sort((x,y)=>x-y);return b[Math.min(b.length-1,Math.floor(q*b.length))]};
function hinh(C){if(C.__h)return C.__h;const H={},body=C.meshes.find(m=>(m.userData.pbr.name||'')!=='dau')||C.meshes[0],dau=C.meshes.find(m=>(m.userData.pbr.name||'')==='dau');
 const doc=o=>{const p=o.geometry.attributes.position,si=o.geometry.attributes.skinIndex,sw=o.geometry.attributes.skinWeight,ix=o.geometry.index.array,P=[],D=[],B=o.skeleton.bones.map(b=>nmz(b.name));for(let i=0;i<p.count;i++){P.push(new V().fromBufferAttribute(p,i).applyMatrix4(o.bindMatrix));let m=0,k=0;for(let c=0;c<4;c++){const w=sw.getComponent(i,c);if(w>m){m=w;k=si.getComponent(i,c)}}D.push(B[k])}return{P,D,ix}};
 const b=doc(body),inv={};body.skeleton.bones.forEach((q,i)=>inv[nmz(q.name)]=body.skeleton.boneInverses[i].clone());H.inv=inv;const rest={};for(const n in inv)rest[n]=new V().setFromMatrixPosition(inv[n].clone().invert());H.rest=rest;
 let sd=1;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
 const mau=(d,loc,dens=2.2e4)=>{const O=[];for(let f=0;f<d.ix.length;f+=3){const[i,j,k]=[d.ix[f],d.ix[f+1],d.ix[f+2]];if(!loc(d.D[i],d.P[i])||!loc(d.D[j],d.P[j])||!loc(d.D[k],d.P[k]))continue;const A=d.P[i],e1=d.P[j].clone().sub(A),e2=d.P[k].clone().sub(A),ar=e1.clone().cross(e2).length()/2,n=Math.min(60,Math.ceil(ar*dens*4));for(let q=0;q<n;q++){let u=rnd(),v=rnd();if(u+v>1){u=1-u;v=1-v}O.push(A.clone().addScaledVector(e1,u).addScaledVector(e2,v))}}return O};
 // bảng bán kính quanh trục đứng
 const bang=(S,ny,nt,q)=>{const ys=S.map(p=>p.y),y0=pct(ys,.002),y1=pct(ys,.998),c=[],R=[];for(let i=0;i<ny;i++){const a=y0+(y1-y0)*i/ny,b=y0+(y1-y0)*(i+1)/ny,s=S.filter(p=>p.y>=a&&p.y<b);const xs=s.map(p=>p.x),zs=s.map(p=>p.z);c.push(s.length>6?[(pct(xs,.02)+pct(xs,.98))/2,(pct(zs,.02)+pct(zs,.98))/2]:null);const r=Array.from({length:nt},()=>[]);if(c[i])for(const p of s){const dx=p.x-c[i][0],dz=p.z-c[i][1];r[Math.floor((Math.atan2(dx,dz)/Math.PI/2+1)*nt)%nt].push(Math.hypot(dx,dz))}R.push(r.map(v=>v.length?pct(v,q):NaN))}
  for(let i=0;i<ny;i++)if(!c[i]){let j=i;while(j>0&&!c[j])j--;if(!c[j])j=c.findIndex(Boolean);c[i]=c[j];R[i]=R[j]}
  for(const r of R){if(r.every(Number.isNaN)){r.fill(0);continue}for(let t=0;t<nt;t++)if(Number.isNaN(r[t])){let a=1,b=1;while(Number.isNaN(r[(t-a+nt)%nt]))a++;while(Number.isNaN(r[(t+b)%nt]))b++;r[t]=-(r[(t-a+nt)%nt]*b+r[(t+b)%nt]*a)/(a+b)}for(let t=0;t<nt;t++)r[t]=Math.abs(r[t])}
  return{y0,y1,ny,nt,c,R}};
 const mt=mau(b,n=>TOR.includes(n)||EXT.includes(n));H.tor=bang(mt,44,36,.97);H.rng={};for(const n of TOR){const y=b.P.filter((p,i)=>b.D[i]===n).map(p=>p.y);H.rng[n]=[pct(y,.04),pct(y,.96)]}H.rng.Spine2[1]=Math.min(H.rng.Spine2[1],rest.LeftArm.y+.01);
 const hd=dau?doc(dau):b;H.head=bang(mau(hd,(n,p)=>dau?p.y>rest.Head.y-.03&&!/^mi/.test(n):n==='Head',9e3),30,36,.95);H.headRest=rest.Head;
 // tay chân: bảng quanh trục xương
 const chi=(n,a,e,q)=>{const A=rest[a],E=rest[e],ax=E.clone().sub(A),L=ax.length();ax.normalize();const u=Math.abs(ax.z)<.9?new V(0,0,1):new V(1,0,0);u.addScaledVector(ax,-u.dot(ax)).normalize();const w=ax.clone().cross(u),nt=12,nn=10,R=Array.from({length:nn},()=>Array.from({length:nt},()=>[]));for(const p of mau(b,m=>m===n)){const d=p.clone().sub(A),t=d.dot(ax)/L;if(t<0||t>=1)continue;const x=d.dot(u),y=d.dot(w);R[Math.floor(t*nn)][Math.floor((Math.atan2(x,y)/Math.PI/2+1)*nt)%nt].push(Math.hypot(x,y))}
  const all=R.flat(2),md=pct(all,.5);return{n,A,ax,u,w,L,nt,nn,R:R.map(r=>r.map(v=>v.length?pct(v,q):md)),tb:R.map(r=>pct(r.flat(),.5)||md)}};
 H.chi={};for(const s of['Left','Right']){H.chi[s+'UpLeg']=chi(s+'UpLeg',s+'UpLeg',s+'Leg',.5);H.chi[s+'Leg']=chi(s+'Leg',s+'Leg',s+'Foot',.6);H.chi[s+'Arm']=chi(s+'Arm',s+'Arm',s+'ForeArm',.6);H.chi[s+'ForeArm']=chi(s+'ForeArm',s+'ForeArm',s+'Hand',.6)}
 // điểm bàn chân để đo chạm đất
 H.foot={};for(const s of['Left','Right']){const q=b.P.map((p,i)=>[p,b.D[i]]).filter(([p,n])=>n===s+'Foot'||n===s+'ToeBase');q.sort((a,c)=>a[0].y-c[0].y);H.foot[s]=q.filter((_,i)=>i%Math.max(1,Math.floor(q.length/50))===0).map(([p,n])=>[p,n])}
 // ngọn tóc
 H.toc=[];if(dau){const q=hd.P.map((p,i)=>[p,hd.D[i]]).filter(([p,n])=>/^toc/.test(n)||n==='Head');const ys=q.map(a=>a[0].y);const y=rest.Neck.y+.02;H.toc=q.filter(([p])=>p.y<y).filter((_,i)=>i%7===0)}
 H.dauSk=dau&&{inv:Object.fromEntries(dau.skeleton.bones.map((q,i)=>[nmz(q.name),[q,dau.skeleton.boneInverses[i]]]))};
 return C.__h=H}
const _m=new M4();
function khung(A){const C=A.C,H=hinh(C),MX={},s=C.wrap.scale.x;const mx=n=>MX[n]||(MX[n]=new M4().multiplyMatrices(C.B[n].matrixWorld,H.inv[n])),ix={},iv=n=>ix[n]||(ix[n]=mx(n).clone().invert()),w=n=>C.B[n].getWorldPosition(new V());
 const tra=(B,p)=>{if(p.y<B.y0||p.y>=B.y1)return null;const i=Math.min(B.ny-1,Math.floor((p.y-B.y0)/(B.y1-B.y0)*B.ny)),dx=p.x-B.c[i][0],dz=p.z-B.c[i][1];const f=(Math.atan2(dx,dz)/Math.PI/2+1)*B.nt-.5,t0=Math.floor(f),k=f-t0;return B.R[i][(t0+B.nt)%B.nt]*(1-k)+B.R[i][(t0+1)%B.nt]*k-Math.hypot(dx,dz)};
 const dTor=(p,r)=>{let S=0,n=0;for(const b of TOR){const q=p.clone().applyMatrix4(iv(b)),g=H.rng[b];if(q.y<g[0]||q.y>g[1])continue;const d=tra(H.tor,q);if(d!==null){S+=d;n++}}return n?S/n*s+r:-9};
 const dHead=(p,r)=>{const d=tra(H.head,p.clone().applyMatrix4(iv('Head')));return d===null?-9:d*s+r};
 const dChi=(n,p,r)=>{const c=H.chi[n],q=p.clone().applyMatrix4(iv(n)).sub(c.A),t=q.dot(c.ax)/c.L;if(t<0||t>=1)return-9;const x=q.dot(c.u),y=q.dot(c.w);return(c.R[Math.floor(t*c.nn)][Math.floor((Math.atan2(x,y)/Math.PI/2+1)*c.nt)%c.nt]-Math.hypot(x,y))*s+r};
 return{C,H,s,mx,w,dTor,dHead,dChi}}
const deg=57.29578;
window.doKhung=A=>{const K=khung(A),{C,H,s,w,dTor,dHead,dChi,mx}=K,o={},hq=A.holder.quaternion.clone().invert(),loc=v=>v.clone().applyQuaternion(hq);
 const hip=w('Hips'),neck=w('Neck'),tr=loc(neck.clone().sub(hip));o.nghiengTruoc=Math.atan2(tr.z,tr.y)*deg;o.nghiengBen=Math.atan2(tr.x,tr.y)*deg;
 const hu=loc(new V(0,1,0).transformDirection(mx('Head')));o.dauBen=Math.atan2(hu.x,Math.hypot(hu.y,hu.z))*deg;o.dauTruoc=Math.atan2(hu.z,hu.y)*deg;
 // đầu so với ngực
 {const q=new T.Quaternion().setFromRotationMatrix(new M4().extractRotation(mx('Spine2'))).invert().multiply(new T.Quaternion().setFromRotationMatrix(new M4().extractRotation(mx('Head'))));o.coXoay=2*Math.acos(Math.min(1,Math.abs(q.w)))*deg}
 const LF=w('LeftFoot'),RF=w('RightFoot'),mid=LF.clone().add(RF).multiplyScalar(.5);const cb=loc(hip.clone().sub(mid));o.lechTam=Math.hypot(cb.x,cb.z)/A.H*100;o.lechTamBen=cb.x/A.H*100;
 // hông, vai nghiêng
 const pl=w('LeftUpLeg').sub(w('RightUpLeg')),sh=w('LeftArm').sub(w('RightArm'));o.hongNghieng=Math.abs(Math.atan2(pl.y,Math.hypot(pl.x,pl.z)))*deg;o.vaiNghieng=Math.abs(Math.atan2(sh.y,Math.hypot(sh.x,sh.z)))*deg;
 // xoắn cẳng tay, bắp tay quanh trục so với dáng nghỉ
 const xoan=(cha,con,a,b)=>{const q=new T.Quaternion().setFromRotationMatrix(new M4().extractRotation(mx(cha))).invert().multiply(new T.Quaternion().setFromRotationMatrix(new M4().extractRotation(mx(con)))),ax=H.rest[b].clone().sub(H.rest[a]).normalize(),d=q.x*ax.x+q.y*ax.y+q.z*ax.z;let t=2*Math.atan2(d,q.w)*deg;if(t>180)t-=360;if(t<-180)t+=360;return Math.abs(t)};
 for(const[S,k]of[['Right','P'],['Left','T']]){o['xoanCoTay'+k]=xoan(S+'ForeArm',S+'Hand',S+'ForeArm',S+'Hand');const a=w(S+'ForeArm').sub(w(S+'Arm')),b=w(S+'Hand').sub(w(S+'ForeArm'));o['khuyu'+k]=a.angleTo(b)*deg;const t=w(S+'Leg').sub(w(S+'UpLeg')),c=w(S+'Foot').sub(w(S+'Leg'));o['goi'+k]=t.angleTo(c)*deg;
  // gối gập sai hướng: điểm gối phải ở phía trước đường hông tới cổ chân
  const mid2=w(S+'UpLeg').lerp(w(S+'Foot'),t.length()/(t.length()+c.length())),kn=loc(w(S+'Leg').sub(mid2)),ft=loc(w(S+'ToeBase').sub(w(S+'Foot')));ft.y=0;ft.normalize();const kh=new V(kn.x,0,kn.z);o['goiNguoc'+k]=o['goi'+k]>12?-kh.dot(ft)*100:0;o['goiVeo'+k]=o['goi'+k]>12?Math.abs(kh.dot(new V(ft.z,0,-ft.x)))*100:0}
 // ---- đâm xuyên (cm)
 const xu=(t,v,at)=>{if(!(t in o)||v*100>o[t]){o[t]=v*100;o['_'+t]=at}};for(const k of['tayPThan','tayTThan','tayDau','tayDui','votThan','votDau','votDui','votTayT','chanChan','khuyuThan','tocVai','datChim','datHo'])o[k]=-99;
 for(const[S,k]of[['Right','P'],['Left','T']]){const E=w(S+'ForeArm'),W=w(S+'Hand'),M=C.B[S+'HandMiddle1']?w(S+'HandMiddle1'):W,U=w(S+'Arm'),rf=H.chi[S+'ForeArm'].tb;
  const pts=[[E.clone().lerp(W,.35),rf[3]*s,'cẳng'],[E.clone().lerp(W,.65),rf[6]*s,'cẳng'],[E.clone().lerp(W,.95),rf[9]*s,'cổ tay'],[W.clone().lerp(M,.5),.022*A.H/1.62,'bàn tay'],[M,.018*A.H/1.62,'ngón']];
  for(const[p,r,n]of pts){xu('tay'+k+'Than',dTor(p,r),n);xu('tayDau',dHead(p,r),S+n);xu('tayDui',Math.max(dChi('LeftUpLeg',p,r),dChi('RightUpLeg',p,r)),S+n)}
  xu('khuyuThan',dTor(E,H.chi[S+'ForeArm'].tb[0]*s),S)}
 const fc=C.padG.userData.face,fm=fc.matrixWorld,W=w('RightHand'),F=new V().setFromMatrixPosition(fm),pt=[[F,'tâm']];for(let i=0;i<16;i++){const a=i/16*Math.PI*2;pt.push([new V(Math.cos(a)*10.4,Math.sin(a)*13.4,0).applyMatrix4(fm),'mép'+i]);if(i%2===0)pt.push([new V(Math.cos(a)*5.5,Math.sin(a)*7,0).applyMatrix4(fm),'giữa'+i])}const bt=new V(0,18,0).applyMatrix4(fm);pt.push([bt,'cán']);
 for(const[p,n]of pt){xu('votThan',dTor(p,.006),n);xu('votDau',dHead(p,.006),n);xu('votDui',Math.max(dChi('LeftUpLeg',p,.006),dChi('RightUpLeg',p,.006),dChi('LeftLeg',p,.006),dChi('RightLeg',p,.006)),n);xu('votTayT',Math.max(dChi('LeftForeArm',p,.006),dChi('LeftArm',p,.006)),n)}
 for(const[a,b]of[['Left','Right'],['Right','Left']]){const Kn=w(a+'Leg'),Ft=w(a+'Foot'),To=w(a+'ToeBase');for(const t of[.2,.5,.8])xu('chanChan',dChi(b+'Leg',Kn.clone().lerp(Ft,t),H.chi[a+'Leg'].tb[Math.floor(t*10)]*s),a+t);for(const t of[.3,.8])xu('chanChan',dChi(b+'Leg',Ft.clone().lerp(To,t),.03),a+'bàn')}
 let lo=9,cao=0;for(const S of['Left','Right']){let y=9;for(const[p,n]of H.foot[S])y=Math.min(y,p.clone().applyMatrix4(mx(n)).y);lo=Math.min(lo,y)}o.datChim=-lo*100;o.datHo=lo*100;
 if(H.toc.length&&H.dauSk)for(const[p,n]of H.toc){const[b,iv]=H.dauSk.inv[n];const q=p.clone().applyMatrix4(iv).applyMatrix4(b.matrixWorld);xu('tocVai',dTor(q,0),n)}
 // giật: gia tốc điểm (cm mỗi khung bình phương) so với người, chỉ tính trong cùng một động tác
 {const tt=Object.entries(A.actions).filter(([n,a])=>a.isScheduled()&&a.getEffectiveWeight()>.02).map(([n,a])=>n+a.getEffectiveWeight().toFixed(2)+'@'+a.time.toFixed(2)).join(',')+(A.srv?' srv'+(A.srv.planned?1:0)+(A.srv.started?1:0)+' '+(A.srv.t-A.srv.tc).toFixed(2):'')+(A.reach?' reach '+A.reach.d.length().toFixed(2)+' cham'+(A._cham||0).toFixed(2):'')+(A.drib?' drib':'');const hp=A.holder.position,L=A.__g||(A.__g={}),q=A.holder.quaternion.clone().invert();for(const[k,p]of[['Đầu',w('Head').addScaledVector(new V(0,.2,.1).applyQuaternion(C.B.Head.getWorldQuaternion(new T.Quaternion())),1)],['TayT',w('LeftHand')],['TayP',w('RightHand')],['Vợt',F.clone()],['Chân',LF.clone()],['ChânP',RF.clone()],['Hông',hip.clone()],['Khuỷu',w('LeftForeArm')]]){const r=p.sub(hp).applyQuaternion(q),h=L[k]||(L[k]=[]);h.push(r);if(h.length>3)h.shift();const d=h.length>2&&A.__k===C.key?h[2].clone().addScaledVector(h[1],-2).add(h[0]).length()*100:0;o['giat'+k]=d;o['_giat'+k]=(A.__tr||'')+' > '+tt}A.__tr=tt;A.__k=C.key}
 o.dongTac=A.srv&&A.srv.planned?(A.srv.started?'giao':'chờ giao'):A.drib?'đập bóng':X.FETCH&&X.FETCH.C===A&&X.FETCH.ph!=='roll'?'nhặt bóng':A.curName;return o};
window.chupDang=A=>({key:A.C.key,q:A.C.order.map(b=>b.quaternion.toArray()),p:A.C.B.Hips.position.toArray(),h:[A.holder.position.toArray(),A.holder.rotation.y],b:X.B.p.toArray(),s:A.s,dau:A.C.dau?[...A.C.dau.toc].map(t=>t.b.quaternion.toArray()):null});
window.NGUONG=null;
window.batDau=()=>{const KQ=window.KQ={};let fr=0;window.__do=(A,dt)=>{if(A===X.P)fr++;if(!A.C||X.state==='menu')return;A.holder.updateMatrixWorld(true);const o=doKhung(A),k=A.C.key;const S=KQ[k]=KQ[k]||{n:0,m:{}};S.n++;for(const t in o){if(t[0]==='_'||t==='dongTac')continue;const M=S.m[t]=S.m[t]||{};const L=M[o.dongTac]=M[o.dongTac]||{v:[],x:[]};const v=o[t];L.v.push(Math.round(v*10)/10);const DX=/^(tay|vot|khuyuThan|toc|dat|chan)/.test(t),av=DX?v:Math.abs(v),G=e=>DX?e.v:Math.abs(e.v);const c=L.x.find(e=>Math.abs(e.fr-fr)<45);if(c){if(av>G(c)){c.v=v;c.fr=fr;c.at=o['_'+t];c.snap=chupDang(A)}}else if(L.x.length<2||av>Math.min(...L.x.map(G))){L.x.push({v,fr,at:o['_'+t],snap:chupDang(A)});L.x.sort((a,b)=>G(b)-G(a));L.x.length=Math.min(2,L.x.length)}}}};
})();
