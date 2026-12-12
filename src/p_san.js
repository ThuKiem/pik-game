// ---- sân đấu (bước 9): Công viên, Nhà thi đấu, Phố đèn lồng, Cipu ----
// Mặt sân (kích thước, vạch, lưới) giữ nguyên ở mọi sân; chỉ đổi màu sân, trời, ánh sáng và cảnh xung quanh.
// Hàng rào / vách chắn luôn đặt ở x=±(W/2+5), z=-(L/2+4) vì bóng chết dừng ở đó (hàm fence()).
// Tên hiển thị "Cipu" (13/12, anh Trung đổi từ Ciputra vì Ciputra là tên thương hiệu thật). Mã nội bộ vẫn là 'ciputra' để giữ lựa chọn đã lưu.
const VEN={},groundTex={};let venCheer=0;let venue='';
const COURTS_INFO={
 park:{name:'Công viên',ic:'🌳',sub:'Ngoài trời, nắng nhẹ'},
 hall:{name:'Nhà thi đấu',ic:'🏟️',sub:'Trong nhà, có khán đài'},
 lantern:{name:'Phố đèn lồng',ic:'🏮',sub:'Buổi tối, phố cổ'},
 ciputra:{name:'Cipu',ic:'🏡',sub:'Khu đô thị, biệt thự'}};
{
const box=(g,w,h,d,m,x,y,z,ry=0)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x,y,z);b.rotation.y=ry;g.add(b);return b};
const glowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,230,170,1)');gr.addColorStop(.35,'rgba(255,170,80,.45)');gr.addColorStop(1,'rgba(255,140,60,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t})();
// lưới mắt cáo cho hàng rào
const meshTex=(col,a)=>{const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d');x.strokeStyle=col;x.globalAlpha=a;x.lineWidth=2;x.beginPath();x.moveTo(0,0);x.lineTo(32,32);x.moveTo(32,0);x.lineTo(0,32);x.stroke();const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t};
// ba mặt hàng rào (cuối sân bên kia, hai bên); mặt phía người chơi ở sau camera nên không vẽ
const fenceSides=[[W+10,0,-L/2-4,0],[L+8,-W/2-5,0,Math.PI/2],[L+8,W/2+5,0,Math.PI/2]];
function chainFence(g,col,postCol,h=3){const t=meshTex(col,1);
 for(const[w,x,z,ry]of fenceSides){const tt=t.clone();tt.needsUpdate=true;tt.repeat.set(w/.32,h/.32);const f=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:tt,transparent:true,alphaTest:.25,side:THREE.DoubleSide,color:0xffffff}));f.position.set(x,h/2,z);f.rotation.y=ry;g.add(f);
  const n=Math.round(w/2.6),pm=std(postCol,.5,.5);for(let i=0;i<=n;i++){const u=-w/2+i*w/n,p=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,h+.1,8),pm);p.position.set(x+Math.cos(ry)*u,(h+.1)/2,z-Math.sin(ry)*u);g.add(p)}
  const top=box(g,w,.06,.06,pm,x,h,z,ry)}}
// cây tròn kiểu hoạt hình
function tree(g,x,z,s=1,cols=[0x4fae4a,0x3d9a44,0x63bf58],i=0){const t=new THREE.Mesh(new THREE.CylinderGeometry(.18*s,.25*s,2*s,8),std(0x6b4a2a,1));t.position.set(x,s,z);g.add(t);const c=new THREE.Mesh(new THREE.IcosahedronGeometry((1.6+(i%3)*.4)*s,1),std(cols[((i%cols.length)+cols.length)%cols.length],1));c.position.set(x,3.1*s,z);c.castShadow=true;g.add(c)}
// cửa sổ: một InstancedMesh cho cả cảnh
function windows(g,list,mat,w=.7,h=.9){const im=new THREE.InstancedMesh(new THREE.PlaneGeometry(w,h),mat,list.length),o=new THREE.Object3D();list.forEach(([x,y,z,ry],i)=>{o.position.set(x,y,z);o.rotation.set(0,ry,0);o.updateMatrix();im.setMatrixAt(i,o.matrix)});g.add(im);return im}

// ---- chi tiết dùng chung ----
const cTex=(w,h,draw,rep)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep[0],rep[1])}return t};
const textTex=(txt,bg,fg,w=256,h=64,font='800 40px "Baloo 2",sans-serif')=>cTex(w,h,(x)=>{x.fillStyle=bg;x.fillRect(0,0,w,h);x.fillStyle=fg;x.font=font;x.textAlign='center';x.textBaseline='middle';x.fillText(txt,w/2,h/2+2)});
function plane(g,w,h,mat,x,y,z,ry=0){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);m.position.set(x,y,z);m.rotation.y=ry;g.add(m);return m}
// ghế băng chờ của vận động viên, giỏ bóng, bình nước
function courtside(g,x,z,ry){const s=new THREE.Group();s.position.set(x,0,z);s.rotation.y=ry;g.add(s);
 const wd=std(0x8a5a32,.8),mt=std(0x30343c,.5,.5);box(s,2.4,.08,.45,wd,0,.48,0);box(s,2.4,.4,.06,wd,0,.75,-.22);for(const u of[-1.05,1.05]){box(s,.06,.48,.4,mt,u,.24,0)}
 const bag=box(s,.7,.3,.3,std(0x2f6fb8,.7),-.6,.67,0);box(s,.12,.28,.12,std(0xe4f532,.5),.5,.66,.05);
 const bk=new THREE.Mesh(new THREE.CylinderGeometry(.25,.22,.55,12,1,true),new THREE.MeshStandardMaterial({color:0x333a44,wireframe:true}));bk.position.set(1.7,.28,.1);s.add(bk);
 const bm=std(0xe4f532,.6);for(let i=0;i<7;i++){const b=new THREE.Mesh(new THREE.SphereGeometry(.037,8,6),bm);b.position.set(1.7+Math.cos(i*2.4)*.12,.5+(i%2)*.04,.1+Math.sin(i*2.4)*.12);s.add(b)}
 const jug=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.42,14),std(0xe4572e,.5));jug.position.set(-1.6,.21,.1);s.add(jug);return s}
// người đứng/ngồi đơn giản (khán giả, người đi dạo)
const skinCols=[0xe0b48c,0xc68e62,0x8d5a3b,0xf1cfa8];
// người: thân, đầu, tóc, chân gộp một lưới tô màu theo đỉnh; hai tay tách riêng để giơ lên khi cổ vũ (3 lần vẽ mỗi người)
const PERSON_M=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8});
const colGeo=(geo,hex,x=0,y=0,z=0,rx=0,sy=1)=>{const gg=(geo.index?geo.toNonIndexed():geo.clone());gg.scale(1,sy,1);if(rx)gg.rotateX(rx);gg.translate(x,y,z);const c=new THREE.Color(hex),n=gg.attributes.position.count,a=new Float32Array(n*3);for(let k=0;k<n;k++){a[k*3]=c.r;a[k*3+1]=c.g;a[k*3+2]=c.b}gg.setAttribute('color',new THREE.BufferAttribute(a,3));return gg};
function person(g,x,z,col,sit=false,i=0,y0=0){const p=new THREE.Group();p.position.set(x,y0,z);g.add(p);const yb=(sit?.55:1)*.3;
 p.rotation.y=Math.atan2(-x,-z);
 const legC=sit?0x2a3346:[0x2a3346,0x6b5b45,0x1d1f33][i%3],legG=new THREE.CapsuleGeometry(.075,.42,2,5),parts=[
  colGeo(new THREE.CapsuleGeometry(.19,.38,2,7),col,0,yb+.6,0),colGeo(new THREE.SphereGeometry(.14,8,6),skinCols[i%4],0,yb+1.04,0),
  colGeo(new THREE.SphereGeometry(.15,8,4,0,Math.PI*2,0,Math.PI/2),[0x1d1a18,0x3b2a1e,0x111111][i%3],0,yb+1.07,0)];
 for(const s of[-1,1]){if(sit){parts.push(colGeo(legG,legC,s*.1,yb+.3,.22,Math.PI/2),colGeo(legG,legC,s*.1,yb*.5,.45,0,.8))}else parts.push(colGeo(legG,legC,s*.1,.3,0))}
 p.add(new THREE.Mesh(mergeGeometries(parts,false),PERSON_M));
 const armG=colGeo(new THREE.CapsuleGeometry(.055,.3,2,5),col,0,-.17,0),arms=[];
 for(const s of[-1,1]){const a=new THREE.Mesh(armG,PERSON_M);a.position.set(s*.24,yb+.78,0);a.rotation.z=s*.12;p.add(a);arms.push([a,s])}
 p.userData.pp={y0,arms,ph:i*1.9,fan:i%3!==0};return p}
// xe máy dựng bên đường
function moto(g,x,z,ry,col){const m=new THREE.Group();m.position.set(x,0,z);m.rotation.y=ry;g.add(m);const tr=std(0x1a1a1a,.8),c=std(col,.4,.3);
 for(const u of[-.62,.62]){const w=new THREE.Mesh(new THREE.TorusGeometry(.27,.08,8,16),tr);w.position.set(0,.3,u);w.rotation.y=Math.PI/2;m.add(w)}
 box(m,.28,.3,1.05,c,0,.55,0);box(m,.3,.12,.6,std(0x222222,.7),0,.76,-.15);box(m,.06,.5,.06,tr,0,.85,.5);box(m,.6,.05,.05,tr,0,1.08,.52);box(m,.3,.25,.12,c,0,.8,.62);return m}
// xe hơi nhỏ
function car(g,x,z,ry,col){const m=new THREE.Group();m.position.set(x,0,z);m.rotation.y=ry;g.add(m);const c=std(col,.35,.4),gl=new THREE.MeshStandardMaterial({color:0x223344,roughness:.1,metalness:.5}),tr=std(0x151515,.8);
 box(m,1.75,.6,4.1,c,0,.6,0);box(m,1.55,.55,2.1,gl,0,1.15,-.2);box(m,1.5,.08,2,c,0,1.45,-.2);
 for(const[a,b]of[[-.85,1.3],[.85,1.3],[-.85,-1.3],[.85,-1.3]]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.33,.33,.22,14),tr);w.rotation.z=Math.PI/2;w.position.set(a,.33,b);m.add(w)}
 box(m,.3,.12,.04,new THREE.MeshBasicMaterial({color:0xfff6d0}),-.6,.7,2.06);box(m,.3,.12,.04,new THREE.MeshBasicMaterial({color:0xfff6d0}),.6,.7,2.06);return m}
// mây (không bị sương làm mờ)
function cloud(g,x,y,z,s){const m=new THREE.MeshBasicMaterial({color:0xffffff,fog:false,transparent:true,opacity:.92}),c=new THREE.Group();c.position.set(x,y,z);c.scale.setScalar(s);c.lookAt(0,y,0);c.userData.drift=.6+s*.2;g.add(c);
 for(const[a,b,r]of[[0,0,3],[2.8,-.6,2.2],[-2.9,-.7,2.3],[1.2,1.4,2.2],[-1.3,1.1,2]]){const p=new THREE.Mesh(new THREE.CircleGeometry(r,20),m);p.position.set(a,b,0);c.add(p)}return c}
// vân mặt đất
Object.assign(groundTex,{
 wood:()=>cTex(256,256,(x,w,h)=>{for(let i=0;i<16;i++){const v=200+((i*37)%30);x.fillStyle=`rgb(${v},${v*.72|0},${v*.45|0})`;x.fillRect(0,i*16,w,16);x.fillStyle='rgba(90,55,25,.35)';x.fillRect(0,i*16,w,1.5);const o=(i*97)%w;x.fillRect(o,i*16,1.5,16);x.fillRect((o+128)%w,i*16,1.5,16)}},[60,60]),
 brick:()=>cTex(128,128,(x,w,h)=>{x.fillStyle='#3a3036';x.fillRect(0,0,w,h);for(let r=0;r<8;r++)for(let c=0;c<4;c++){const v=72+((r*5+c*11)%5)*7;x.fillStyle=`rgb(${v+10},${v-4},${v})`;x.fillRect(c*32+(r%2)*16+1,r*16+1,30,14)}},[90,90]),
 grass:()=>cTex(64,64,(x,w,h)=>{x.fillStyle='#8fd27a';x.fillRect(0,0,w,h);x.fillStyle='#7cc46a';x.fillRect(0,0,w/2,h)},[50,1])});

// ---- chuyển động nhẹ của cảnh: khán giả nhún và giơ tay khi có điểm, đèn lồng và cờ đung đưa, mây trôi ----
function crowdInst(g,fans){const n=fans.length,o=new THREE.Object3D(),c=new THREE.Color(),q=new THREE.Quaternion(),e=new THREE.Euler();
 const mk=(geo,col)=>{const m=new THREE.InstancedMesh(geo,std(col,.8),n);m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);g.add(m);return m};
 const armG=new THREE.CapsuleGeometry(.055,.3,2,5);armG.translate(0,-.17,0);
 const hairG=new THREE.SphereGeometry(.155,8,4,0,Math.PI*2,0,Math.PI/2);
 const P={torso:mk(new THREE.CapsuleGeometry(.19,.3,2,7),0xffffff),head:mk(new THREE.SphereGeometry(.14,8,6),0xffffff),hair:mk(hairG,0xffffff),aL:mk(armG,0xffffff),aR:mk(armG,0xffffff)};
 const hairCols=[0x1d1a18,0x3b2a1e,0x5a3c22,0x111111,0x8a6a3a];
 fans.forEach((f,i)=>{f.ry=Math.atan2(-f[0],-f[2]);f.ph=i*1.37;f.fan=(i*7)%5!==0;c.setHex(f[3]);P.torso.setColorAt(i,c);P.aL.setColorAt(i,c);P.aR.setColorAt(i,c);c.setHex(skinCols[i%4]);P.head.setColorAt(i,c);c.setHex(hairCols[(i*3)%5]);P.hair.setColorAt(i,c)});
 const put=(m,i,x,y,z,ry,rz=0)=>{o.position.set(x,y,z);o.rotation.set(0,ry,rz);o.updateMatrix();m.setMatrixAt(i,o.matrix)};
 const upd=t=>{for(let i=0;i<n;i++){const f=fans[i],ch=f.fan?venCheer:0,bob=Math.sin(t*1.6+f.ph)*.012+ch*Math.abs(Math.sin(t*8+f.ph))*.16,x=f[0],y=f[1]+bob,z=f[2],ry=f.ry,cx=Math.cos(ry),sx=-Math.sin(ry);
   put(P.torso,i,x,y,z,ry);put(P.head,i,x,y+.42,z,ry);put(P.hair,i,x,y+.45,z,ry);
   const up=.12+ch*(2.5+Math.sin(t*10+f.ph)*.3);put(P.aL,i,x-cx*.24,y+.2,z-sx*.24,ry,-up);put(P.aR,i,x+cx*.24,y+.2,z+sx*.24,ry,up)}
  for(const k in P)P[k].instanceMatrix.needsUpdate=true};
 upd(0);for(const k in P)P[k].instanceColor.needsUpdate=true;g.userData.crowd=upd}
function venAnim(v,t,dt){const g=v.g;if(g.userData.crowd&&(venCheer>0||((t*30)|0)%2===0))g.userData.crowd(t);
 if(!g.userData.list){const L=[];g.traverse(o=>{if(o.userData.sway||o.userData.drift||o.userData.pp)L.push(o)});g.userData.list=L}
 for(const o of g.userData.list){const u=o.userData;
  if(u.sway)o.rotation[u.sway.ax||'z']=Math.sin(t*(u.sway.sp||1.3)+u.sway.ph)*u.sway.amp;
  if(u.drift){o.position.x+=dt*u.drift;if(o.position.x>110)o.position.x=-110}
  if(u.pp){const ch=u.pp.fan?venCheer:0;o.position.y=u.pp.y0+ch*Math.abs(Math.sin(t*8+u.pp.ph))*.12;for(const[a,s]of u.pp.arms)a.rotation.z=s*(.12+ch*2.4)}}}
{let last=performance.now()/1000;(function vt(){const now=performance.now()/1000,dt=Math.min(.05,now-last);last=now;venCheer=Math.max(0,venCheer-dt*.45);
 const v=venue&&VEN[venue]&&VEN[venue].built;if(v)venAnim(v,now,dt);requestAnimationFrame(vt)})()}

// ---- Công viên (sân cũ) ----
VEN.park=()=>{const g=new THREE.Group();
 const fm=new THREE.MeshStandardMaterial({color:0x1e5a3a,transparent:true,opacity:.45,side:THREE.DoubleSide});
 for(const[w,x,z,ry]of fenceSides){const f=new THREE.Mesh(new THREE.PlaneGeometry(w,3),fm);f.position.set(x,1.5,z);f.rotation.y=ry;g.add(f)}
 const post=std(0x5a646a,.5,.5);for(let i=-3;i<=3;i++){const p=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,3.1,8),post);p.position.set(i*2.6,1.55,-L/2-4);g.add(p)}
 for(let i=0;i<26;i++){const a=i/26*Math.PI*2,r=17+(i*7)%9;tree(g,Math.cos(a)*r*.75,Math.sin(a)*r,1,undefined,i)}
 return{g,sky:[[0,'#3d8fe0'],[.45,'#9fd2f6'],[.52,'#e8f5ff'],[1,'#e8f5ff']],fog:[0xdff0fb,40,140],hemi:[0xffffff,0x5f8f6a,1.1],sun:[0xfff3e0,2.6,6,14,9],ground:0x6fb86a,surr:0x3f8f5a,court:0x2f6fb8,kit:0x3a7cc6,exp:1.05}};

// ---- Nhà thi đấu: sàn gỗ, vách chắn thấp, khán đài hai bên và cuối sân, đèn trần ----
VEN.hall=()=>{const g=new THREE.Group(),HX=19,HZ=27,HH=13;
 const wall=std(0xe6ebf2,.9),band=std(0x2f6fb8,.8),dark=std(0x30384a,.8);
 // tường, trần
 box(g,HX*2,HH,.3,wall,0,HH/2,-HZ);box(g,HX*2,HH,.3,wall,0,HH/2,HZ);box(g,.3,HH,HZ*2,wall,-HX,HH/2,0);box(g,.3,HH,HZ*2,wall,HX,HH/2,0);
 box(g,HX*2-.4,2.2,.1,band,0,1.1,-HZ+.2);box(g,.1,2.2,HZ*2-.4,band,-HX+.2,1.1,0);box(g,.1,2.2,HZ*2-.4,band,HX-.2,1.1,0);
 const ceil=new THREE.Mesh(new THREE.PlaneGeometry(HX*2,HZ*2),std(0x8d98a8,.9));ceil.rotation.x=Math.PI/2;ceil.position.y=HH;g.add(ceil);
 // dầm và đèn trần
 const beam=std(0x5d6776,.6,.4),lampM=new THREE.MeshBasicMaterial({color:0xfffbe8});
 for(let z=-HZ+3;z<HZ;z+=6)box(g,HX*2,.5,.35,beam,0,HH-.4,z);
 for(let z=-12;z<=12;z+=6)for(const x of[-5,0,5])box(g,1.8,.12,.9,lampM,x,HH-.7,z);
 // bảng điểm lớn cuối sân
 box(g,8,3.2,.3,dark,0,8.2,-HZ+.4);const sc=box(g,7.4,2.6,.05,new THREE.MeshBasicMaterial({color:0x14324f}),0,8.2,-HZ+.6);
 {const c=document.createElement('canvas');c.width=512;c.height=180;const x=c.getContext('2d');x.fillStyle='#14324f';x.fillRect(0,0,512,180);x.fillStyle='#e4f532';x.font='800 110px "Baloo 2",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('PIK!',256,96);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;sc.material=new THREE.MeshBasicMaterial({map:t})}
 // vách chắn thấp ở đúng chỗ hàng rào
 const brd=std(0x1d3f78,.6),brdT=std(0xffffff,.6);
 for(const[w,x,z,ry]of fenceSides){box(g,w,.9,.08,brd,x,.45,z,ry);box(g,w,.08,.1,brdT,x,.92,z,ry)}
 // khán đài: bậc + khán giả (InstancedMesh)
 const step=std(0x9aa4b4,.8),seatCols=[0xe4572e,0x2f6fb8,0xf5b301,0x22a06b,0xffffff,0x8b5cf6,0x1d1f33],fans=[],seats=[];
 const stand=(cx,cz,len,ry,rows)=>{for(let r=0;r<rows;r++){const d=1.1,h=.55,off=r*d;const lx=cx+Math.sin(ry)*off,lz=cz+Math.cos(ry)*off;box(g,len,h*(r+1),d,step,lx,h*(r+1)/2,lz,ry);
   for(let s=0;s<len/.75-1;s++){const u=-len/2+.6+s*.75,sx=lx+Math.cos(ry)*u,sz=lz-Math.sin(ry)*u;seats.push([sx,h*(r+1),sz,ry]);if(((s*7+r*13)%10)<3)continue;fans.push([sx,h*(r+1)+.42,sz,seatCols[(s*5+r*3)%seatCols.length]])}}};
 stand(-(W/2+8.5),0,L+6,-Math.PI/2,6);stand(W/2+8.5,0,L+6,Math.PI/2,6);stand(0,-(L/2+8),W+14,Math.PI,5);
 // ghế có lưng tựa (cả ghế trống) và khán giả
 {const sg=new THREE.BoxGeometry(.5,.1,.42);sg.translate(0,.05,.04);const bg=new THREE.BoxGeometry(.5,.45,.06);bg.translate(0,.3,.24);
  const si=new THREE.InstancedMesh(sg,std(0x1f4ea0,.6),seats.length),bi=new THREE.InstancedMesh(bg,std(0x1f4ea0,.6),seats.length),o=new THREE.Object3D();
  seats.forEach(([x,y,z,ry],i)=>{o.position.set(x,y,z);o.rotation.set(0,ry+Math.PI,0);o.updateMatrix();si.setMatrixAt(i,o.matrix);bi.setMatrixAt(i,o.matrix)});g.add(si,bi)}
 crowdInst(g,fans);
 // bảng quảng cáo trên vách chắn (mặt quay vào sân)
 {const t=cTex(512,64,(x,w,h)=>{x.fillStyle='#1d3f78';x.fillRect(0,0,w,h);x.font='800 40px "Baloo 2",sans-serif';x.textBaseline='middle';const it=[['PIK!','#e4f532'],['PICKLEBALL','#ffffff']];let u=40;for(const[s,c]of it){x.fillStyle=c;x.fillText(s,u,h/2+3);u+=x.measureText(s).width+34}},[1,1]);
  for(const[w,x,z,ry]of fenceSides){const tt=t.clone();tt.wrapS=THREE.RepeatWrapping;tt.repeat.set(Math.round(w/5),1);tt.needsUpdate=true;const face=ry===0?0:x<0?Math.PI/2:-Math.PI/2,nx=Math.sin(face)*.05,nz=Math.cos(face)*.05;plane(g,w,.72,new THREE.MeshBasicMaterial({map:tt}),x+nx,.45,z+nz,face)}}
 // ô cửa kính cao trên tường hai bên và cuối sân
 {const wm=new THREE.MeshBasicMaterial({color:0xbfe3ff}),l=[];for(let z=-HZ+4;z<HZ-2;z+=4){l.push([-HX+.17,10.2,z,Math.PI/2]);l.push([HX-.17,10.2,z,-Math.PI/2])}for(let x=-HX+3;x<HX-2;x+=4)if(Math.abs(x)>5)l.push([x,10.6,-HZ+.17,0]);windows(g,l,wm,2.6,1.6)}
 // cờ treo dọc tường
 {const cols=[0xe4572e,0xf5b301,0x22a06b,0x2f6fb8,0x8b5cf6];let i=0;for(let z=-18;z<=18;z+=6)for(const s of[-1,1]){const fl=plane(g,1.4,3.2,new THREE.MeshStandardMaterial({color:cols[i++%5],side:THREE.DoubleSide,roughness:.9}),s*(HX-.25),6.4,z,s<0?Math.PI/2:-Math.PI/2);fl.rotation.order='YXZ';fl.userData.sway={ph:i,amp:.05,sp:.7,ax:'x'}}}
 // lan can trước khán đài
 {const rl=std(0xd0d6de,.4,.6);for(const s of[-1,1])box(g,.05,.05,L+6,rl,s*(W/2+8),1.6,0);box(g,W+14,.05,.05,rl,0,1.6,-(L/2+7.5))}
 // ghế trọng tài sát lưới (ngoài đường chạy) và hai băng ghế chờ
 {const ch=new THREE.Group();ch.position.set(W/2+3.9,0,0);g.add(ch);const mt=std(0x30343c,.5,.5);for(const[a,b]of[[-.3,-.3],[.3,-.3],[-.3,.3],[.3,.3]])box(ch,.05,1.6,.05,mt,a,.8,b);box(ch,.7,.06,.7,std(0x2f6fb8,.7),0,1.6,0);box(ch,.7,.6,.06,std(0x2f6fb8,.7),.32,1.9,0,Math.PI/2);
  person(ch,0,0,0x1d1f33,true,1,1.08)}
 courtside(g,-(W/2+4.2),-3,Math.PI/2);courtside(g,-(W/2+4.2),3,Math.PI/2);
 // biển lối ra, đồng hồ
 plane(g,1.6,.5,new THREE.MeshBasicMaterial({map:textTex('LỐI RA','#13a34a','#ffffff')}),HX-.2,3,-HZ+2,-Math.PI/2);plane(g,1.6,.5,new THREE.MeshBasicMaterial({map:textTex('LỐI RA','#13a34a','#ffffff')}),-HX+.2,3,-HZ+2,Math.PI/2);
 {const ck=new THREE.Mesh(new THREE.CircleGeometry(.8,24),new THREE.MeshBasicMaterial({map:cTex(128,128,(x)=>{x.fillStyle='#fff';x.beginPath();x.arc(64,64,62,0,7);x.fill();x.lineWidth=6;x.strokeStyle='#1d1f33';x.stroke();x.lineWidth=5;x.beginPath();x.moveTo(64,64);x.lineTo(64,22);x.moveTo(64,64);x.lineTo(92,74);x.stroke()})}));ck.position.set(-9,8.2,-HZ+.2);g.add(ck)}
 // quầng sáng dưới đèn trần
 {const gm=new THREE.SpriteMaterial({map:glowTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,color:0xbfd8ff,opacity:.5});for(let z=-12;z<=12;z+=6)for(const x of[-5,0,5]){const s=new THREE.Sprite(gm);s.scale.set(4,2,1);s.position.set(x,HH-1,z);g.add(s)}}
 return{g,sky:[[0,'#cfd6e0'],[1,'#cfd6e0']],fog:[0xd6dce6,35,90],hemi:[0xffffff,0x9a7a5a,1.25],sun:[0xffffff,2.2,2,16,5],ground:0xffffff,gtex:'wood',rough:.42,surr:0xb9844c,court:0x2b63a8,kit:0x3473bd,exp:1.0}};

// ---- Phố đèn lồng: buổi tối, dãy nhà phố cổ, dây đèn lồng, mặt đường lát gạch ----
VEN.lantern=()=>{const g=new THREE.Group();
 chainFence(g,'#2a1c14',0x2a1c14,2.2);
 const walls=[0xf2c14e,0xe8a33d,0xd9774b,0xf0d48a,0xc9a26b,0xe5b15f],roof=std(0x5a2a22,.9),winM=new THREE.MeshBasicMaterial({color:0xffc56b}),wins=[];
 // dãy nhà: cuối sân và hai bên
 // chi tiết mặt tiền: cửa hàng sáng đèn, biển hiệu, mái hiên, ban công
 const SHOPS=['Phở','Cà phê','Bánh mì','Trà đá','Tạp hóa','Kem','Nhà sách','Hoa tươi','Bún chả','Chè','Áo dài','Đèn lồng'],signCols=[['#c62828','#ffe082'],['#1f4e8c','#ffffff'],['#f5b301','#5a2a22'],['#2e7d32','#fff8e1'],['#6a1b9a','#ffe082']];
 const shopM=new THREE.MeshBasicMaterial({color:0xffb867}),doorM=std(0x4a2c1a,.8),awnCols=[0xc62828,0x2e7d32,0x1f4e8c,0xf5b301],rail=std(0x2a1c14,.6,.3);
 const deco=(x,z,w,h,ry,nx,nz,tx,tz,i)=>{const fx=x+nx*.04,fz=z+nz*.04;
  if(i%3!==2){plane(g,w*.62,2.2,shopM,fx,1.2,fz,ry);const sc=signCols[i%signCols.length];plane(g,w*.8,.7,new THREE.MeshBasicMaterial({map:textTex(SHOPS[i%SHOPS.length],sc[0],sc[1])}),x+nx*.08,2.85,z+nz*.08,ry)}
  else plane(g,1.1,2.2,doorM,fx,1.1,fz,ry);
  box(g,w-.1,.16,.22,std(0xf6ead2,.8),x+nx*.08,3.35,z+nz*.08,ry);box(g,w+.1,.22,.35,std(0xf6ead2,.8),x+nx*.1,h-.1,z+nz*.1,ry);box(g,w-.1,.5,.06,std(0x5a4236,.9),x+nx*.03,.25,z+nz*.03,ry);
  const aw=box(g,w*.85,.06,1.1,std(awnCols[i%4],.8),x+nx*.55,2.45,z+nz*.55,ry);aw.rotation.x=0;aw.rotateX(.28);
  if(h>7){box(g,w*.7,.1,.7,rail,x+nx*.35,4.15,z+nz*.35,ry);box(g,w*.7,.5,.04,rail,x+nx*.7,4.45,z+nz*.7,ry);
   for(let k=0;k<5;k++){const p=new THREE.Mesh(new THREE.SphereGeometry(.18,8,6),std(0x3f9a4a,1));p.position.set(x+nx*.5+tx*(k-2)*w*.15,4.35,z+nz*.5+tz*(k-2)*w*.15);g.add(p)}}};
 // dãy nhà: mặt tiền (trục +z của nhà) quay vào sân; t = hướng dọc dãy, n = hướng vào sân
 const row=(cx,cz,len,ry,seed)=>{const tx=Math.cos(ry),tz=-Math.sin(ry),nx=Math.sin(ry),nz=Math.cos(ry),d=6;let u=-len/2,i=seed;
  while(u<len/2){const w=3.4+(i%3)*.8,h=6+((i*5)%4)*1.6,cu=u+w/2,x=cx+tx*cu,z=cz+tz*cu;
   box(g,w-.1,h,d,std(walls[i%walls.length],.9),x-nx*d/2,h/2,z-nz*d/2,ry);deco(x,z,w,h,ry,nx,nz,tx,tz,i);
   const rf=new THREE.Mesh(new THREE.CylinderGeometry(.01,d*.62,1.6,4,1),roof);rf.scale.set(w/d*1.35,1,1);rf.rotation.y=ry+Math.PI/4;rf.position.set(x-nx*d/2,h+.8,z-nz*d/2);g.add(rf);
   for(let fy=4.4;fy<h-.9;fy+=2.4)for(const fu of[-w/4,w/4])wins.push([x+tx*fu+nx*.03,fy,z+tz*fu+nz*.03,ry]);
   u+=w;i++}};
 row(0,-(L/2+12),52,0,0);row(-(W/2+16),-4,40,Math.PI/2,2);row(W/2+16,-4,40,-Math.PI/2,4);
 windows(g,wins.filter((_,k)=>k%5!==2),winM,.8,1.1);windows(g,wins.filter((_,k)=>k%5===2),std(0x3a2a20,.9),.8,1.1);
 // khung cửa sổ và cánh cửa chớp hai bên (InstancedMesh)
 {const frM=std(0x3a2414,.8),shM=[std(0x2e7d6b,.8),std(0x2f5f9e,.8)],o=new THREE.Object3D(),
   fr=new THREE.InstancedMesh(new THREE.PlaneGeometry(.98,1.28),frM,wins.length),sh=[0,1].map(k=>new THREE.InstancedMesh(new THREE.BoxGeometry(.4,1.2,.04),shM[k],wins.length*2));
  const cnt=[0,0];wins.forEach(([x,y,z,ry],k)=>{const nx=Math.sin(ry),nz=Math.cos(ry),tx=Math.cos(ry),tz=-Math.sin(ry);o.rotation.set(0,ry,0);o.position.set(x-nx*.01,y,z-nz*.01);o.updateMatrix();fr.setMatrixAt(k,o.matrix);
   const m=sh[k%2];for(const s of[-1,1]){o.position.set(x+tx*s*.7+nx*.02,y,z+tz*s*.7+nz*.02);o.rotation.set(0,ry+s*.25,0);o.updateMatrix();m.setMatrixAt(cnt[k%2]++,o.matrix)}});
  sh.forEach((m,k)=>m.count=cnt[k]);g.add(fr,...sh)}
 // cột đèn và dây đèn lồng nối giữa các cột (quanh sân, không vắt ngang trên sân)
 const pole=std(0x2a1c14,.6,.3),lan=[new THREE.MeshBasicMaterial({color:0xff4a3a}),new THREE.MeshBasicMaterial({color:0xffb52e}),new THREE.MeshBasicMaterial({color:0xff7a2e})];
 // đèn lồng phình giữa, có chóp gỗ trên dưới và tua
 const lanG=new THREE.LatheGeometry(Array.from({length:11},(_,j)=>{const y=-.35+j*.07;return new THREE.Vector2(.07+.24*Math.sin(Math.PI*j/10),y)}),16),capG=new THREE.CylinderGeometry(.09,.11,.06,12),capM=std(0x3a2414,.7);
 const poolM=new THREE.MeshBasicMaterial({map:glowTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.55}),poolG=new THREE.PlaneGeometry(5,5);poolG.rotateX(-Math.PI/2);
 const pts=[[-W/2-8,0],[-W/2-8,-L/2-8],[W/2+8,-L/2-8],[W/2+8,0]],PH=6.5;
 for(const[x,z]of pts){const p=new THREE.Mesh(new THREE.CylinderGeometry(.09,.12,PH,8),pole);p.position.set(x,PH/2,z);g.add(p)}
 const glow=new THREE.SpriteMaterial({map:glowTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
 // mỗi dây đèn là một nhóm đung đưa quanh trục của dây; đèn trên dây được gộp lại, quầng sáng vẽ bằng một Points
 const glowM=new THREE.PointsMaterial({map:glowTex,size:1.8,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
 const wire=(a,b)=>{const n=14,line=[],gp=[],wg=new THREE.Group(),mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,top=PH-.2;wg.position.set(mx,top,mz);g.add(wg);
  wg.userData.sway={ph:mx*.7+mz*.3,amp:.05,sp:.9,ax:Math.abs(b[0]-a[0])>Math.abs(b[1]-a[1])?'x':'z'};
  for(let k=0;k<=n;k++){const t=k/n,x=a[0]+(b[0]-a[0])*t-mx,z=a[1]+(b[1]-a[1])*t-mz,y=-Math.sin(t*Math.PI)*1.4;line.push(new THREE.Vector3(x,y,z));
   if(k>0&&k<n){box(wg,.012,.22,.012,capM,x,y-.11,z);const l=new THREE.Mesh(lanG,lan[k%3]);l.position.set(x,y-.55,z);wg.add(l);
    for(const cy of[-.2,-.9]){const c=new THREE.Mesh(capG,capM);c.position.set(x,y+cy,z);wg.add(c)}box(wg,.03,.25,.03,lan[k%3],x,y-1.06,z);gp.push(new THREE.Vector3(x,y-.55,z));
    if(k%3===1){const pool=new THREE.Mesh(poolG,poolM);pool.position.set(x+mx,.03,z+mz);g.add(pool)}}}
  wg.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(line),new THREE.LineBasicMaterial({color:0x1a120c})));
  wg.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(gp),glowM));bakeStatic(wg)};
 for(let k=0;k<pts.length-1;k++)wire(pts[k],pts[k+1]);
 // dây đèn ngang phố phía xa, cao hơn hẳn đường bóng
 wire([-W/2-14,-L/2-11],[W/2+14,-L/2-11]);wire([-W/2-14,-L/2-11],[-W/2-14,8]);wire([W/2+14,-L/2-11],[W/2+14,8]);
 // ghế nhựa, bàn thấp, người ngồi xem dọc hai bên ngoài hàng rào
 {const cols=[0xd32f2f,0x1e88e5,0xd32f2f,0xfbc02d],tab=std(0x9e9e9e,.6);let i=0;
  for(const s of[-1,1])for(let z=-8;z<=4;z+=3.2){const bx=s*(W/2+6.6);box(g,.7,.45,.7,tab,bx,.22,z);
   for(const[a,b]of[[-.7,0],[.7,0],[0,.75]]){const st=box(g,.38,.32,.38,std(cols[(i++)%4],.5),bx+a,.16,z+b);if((i*7)%3!==0)person(g,bx+a,z+b,[0xffffff,0x2f6fb8,0xe4572e,0x22a06b,0xf5b301][i%5],true,i,-.05)}}}
 // xe máy dựng ở góc phố
 {const mc=[0xc62828,0x1e88e5,0xeeeeee,0x212121,0x2e7d32];for(let k=0;k<6;k++)moto(g,-(W/2+10)+k*.9,-(L/2+8.5),.25,mc[k%5]);for(let k=0;k<5;k++)moto(g,(W/2+7)+k*.9,-(L/2+8.5),-.25,mc[(k+2)%5])}
 // xe đẩy bán hàng rong
 {const cg=new THREE.Group();cg.position.set(W/2+10.5,0,2);cg.rotation.y=-Math.PI/2;g.add(cg);box(cg,1.6,.9,.8,std(0x8d6e63,.8),0,.75,0);box(cg,1.9,.08,1,std(0xc62828,.8),0,2,0);for(const u of[-.8,.8])box(cg,.05,1.1,.05,rail,u,1.45,.4);
  for(const u of[-.6,.6]){const w=new THREE.Mesh(new THREE.TorusGeometry(.25,.05,6,14),rail);w.position.set(u,.25,.42);cg.add(w)}plane(cg,1.2,.36,new THREE.MeshBasicMaterial({map:textTex('Bắp nướng','#c62828','#ffe082')}),0,1.7,.41);person(g,W/2+9.6,2,0x795548,false,2)}
 // dây điện vắt giữa các mái
 {const wl=new THREE.LineBasicMaterial({color:0x111111});for(let k=0;k<3;k++){const pts=[];for(let t=0;t<=20;t++){const x=-30+t*3;pts.push(new THREE.Vector3(x,9+k*.4-Math.sin(t/20*Math.PI)*.8,-(L/2+11.5)))}g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),wl))}}
 // sao
 {const n=400,pos=new Float32Array(n*3);for(let k=0;k<n;k++){const a=Math.random()*Math.PI*2,e=.15+Math.random()*1.2;pos[k*3]=Math.cos(a)*Math.cos(e)*140;pos[k*3+1]=Math.sin(e)*140;pos[k*3+2]=Math.sin(a)*Math.cos(e)*140}
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(pos,3));g.add(new THREE.Points(sg,new THREE.PointsMaterial({color:0xffffff,size:.6,fog:false,transparent:true,opacity:.85})))}
 // trăng
 const moon=new THREE.Mesh(new THREE.CircleGeometry(4,32),new THREE.MeshBasicMaterial({color:0xfff2c4,fog:false}));moon.position.set(-30,48,-110);moon.lookAt(0,0,0);g.add(moon);
 return{g,sky:[[0,'#0a1230'],[.42,'#1d2350'],[.5,'#3b2f5c'],[1,'#3b2f5c']],fog:[0x2a2448,30,120],hemi:[0x8a8ad0,0x3a2a20,.75],sun:[0xffd9a8,2.1,3,15,6],ground:0xffffff,gtex:'brick',surr:0x6e3328,court:0x1d7a72,kit:0x23918a,exp:1.1}};

// ---- Cipu (mã ciputra): khu đô thị ngoài trời, hàng cây, biệt thự, nhà cao tầng ở xa ----
VEN.ciputra=()=>{const g=new THREE.Group();
 chainFence(g,'#1c2226',0x1c2226,3);
 // đường nội khu và vỉa hè quanh sân
 const road=new THREE.Mesh(new THREE.PlaneGeometry(120,6),std(0x5d6168,.95));road.rotation.x=-Math.PI/2;road.position.set(0,.004,-(L/2+9));g.add(road);
 // hàng cây tán tròn được cắt tỉa hai bên đường
 for(let x=-40;x<=40;x+=5){tree(g,x,-(L/2+6.2),.8,[0x3f9a4a,0x4aa652],(x/5)|0);tree(g,x+2.5,-(L/2+12),.8,[0x3f9a4a,0x4aa652],(x/5+1)|0)}
 for(let z=-8;z<=14;z+=5)for(const s of[-1,1])tree(g,s*(W/2+7.5),z,.85,[0x3f9a4a,0x4aa652],(z/5+s+3)|0);
 // biệt thự trắng mái xám sau hàng cây
 const vw=std(0xf4f1ea,.8),vr=std(0x4a525c,.7),glass=new THREE.MeshStandardMaterial({color:0x7fb2d6,roughness:.15,metalness:.3}),wins=[];
 const villa=(x,z,ry)=>{const v=new THREE.Group();v.position.set(x,0,z);v.rotation.y=ry;g.add(v);
  box(v,9,3.2,7,vw,0,1.6,0);box(v,7,3,6,vw,-.6,4.7,-.4);box(v,9.6,.3,7.6,vr,0,3.3,0);
  const r=new THREE.Mesh(new THREE.CylinderGeometry(.01,5.2,2.2,4,1),vr);r.scale.set(1.25,1,1);r.rotation.y=Math.PI/4;r.position.set(-.6,7.3,-.4);v.add(r);
  for(const wx of[-3,3])box(v,1.6,1.8,.06,glass,wx,1.7,3.52);for(const wx of[-2.8,-.6,1.6])box(v,1.4,1.6,.06,glass,wx,4.8,2.62);
  box(v,9,.12,1.2,vw,0,3.1,4.1);
  // khung cửa, cột hiên, lan can ban công, cửa chính, ống khói, bậc thềm
  const tr=std(0x3b3f46,.6,.3);for(const wx of[-3,3]){box(v,1.75,.08,.1,tr,wx,2.64,3.54);box(v,1.75,.08,.1,tr,wx,.78,3.54);box(v,.06,1.8,.08,tr,wx,1.7,3.56)}
  for(const wx of[-2.8,-.6,1.6]){box(v,1.55,.08,.1,tr,wx,5.64,2.64);box(v,.06,1.6,.08,tr,wx,4.8,2.66)}
  for(const cx of[-4.2,4.2]){const c=new THREE.Mesh(new THREE.CylinderGeometry(.14,.16,3,12),vw);c.position.set(cx,1.5,4.55);v.add(c)}
  for(let k=0;k<=24;k++)box(v,.04,.5,.04,tr,-4.4+k*.367,3.45,4.65);box(v,9,.05,.06,tr,0,3.72,4.65);
  box(v,1.2,2.3,.08,std(0x6b4a2a,.7),-4.1+8.2*.5,1.15,3.53);box(v,2.4,.15,.8,std(0xd8d2c4,.9),.0,.07,4.9);
  box(v,.7,1.4,.7,std(0xb0a89a,.9),2.4,8,-1.5);};
 for(const x of[-24,-12,0,12,24])villa(x,-(L/2+20),0);
 villa(-(W/2+18),-2,Math.PI/2);villa(-(W/2+18),12,Math.PI/2);villa(W/2+18,-2,-Math.PI/2);villa(W/2+18,12,-Math.PI/2);
 // nhà cao tầng ở xa (sương làm mờ)
 const twT=cTex(64,64,(x,w,hh)=>{x.fillStyle='#c4d0dc';x.fillRect(0,0,w,hh);x.fillStyle='#6f8fb0';for(let r=0;r<4;r++)for(let c=0;c<4;c++)x.fillRect(c*16+3,r*16+4,10,9)}),tw=[0,1,2].map(k=>{const t=twT.clone();t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2+k,8);t.needsUpdate=true;return new THREE.MeshStandardMaterial({map:t,roughness:.6,metalness:.1,color:[0xffffff,0xe6edf5,0xf3f6fa][k]})});
 for(let i=0;i<9;i++){const h=22+((i*7)%5)*7,w=7+(i%3)*2,x=-56+i*14,z=-78-((i*3)%4)*6;const t=box(g,w,h,w,tw[i%3],x,h/2,z);
  box(g,w*.6,2,w*.6,std(0x8ea2b8,.5,.3),x,h+1,z)}
 // cột đèn đường
 const lp=std(0x2b2f36,.5,.5);for(let x=-30;x<=30;x+=10){const p=new THREE.Mesh(new THREE.CylinderGeometry(.07,.09,5,8),lp);p.position.set(x,2.5,-(L/2+7.6));g.add(p);box(g,.9,.12,.25,lp,x+.35,5,-(L/2+7.6))}
 // hàng rào cây xén thấp ngoài hàng rào lưới, bồn hoa
 {const hg=std(0x2f7d3a,1);box(g,W+12,.9,.8,hg,0,.45,-(L/2+4.8));for(const s of[-1,1])box(g,.8,.9,L+8,hg,s*(W/2+5.8),.45,0);
  const fl=[0xe4572e,0xf5b301,0xffffff,0xd946ef,0xff8fab],fg=new THREE.SphereGeometry(.13,6,5);let i=0;
  for(const s of[-1,1])for(let z=-L/2;z<=L/2;z+=.45){const m=new THREE.Mesh(fg,std(fl[(i++)%5],.8));m.position.set(s*(W/2+6.35),.18,z+((i*7)%3)*.1);g.add(m)}
  for(let x=-W/2-5;x<=W/2+5;x+=.45){const m=new THREE.Mesh(fg,std(fl[(i++)%5],.8));m.position.set(x,.18,-(L/2+5.35));g.add(m)}}
 // ghế đá công viên và người đi dạo, trẻ con chơi
 for(const s of[-1,1])for(const z of[-6,1,7]){const b=new THREE.Group();b.position.set(s*(W/2+7.3),0,z);b.rotation.y=s<0?Math.PI/2:-Math.PI/2;g.add(b);box(b,1.8,.08,.5,std(0xb0a89a,.9),0,.45,0);box(b,1.8,.4,.06,std(0xb0a89a,.9),0,.75,-.24);for(const u of[-.7,.7])box(b,.12,.45,.45,std(0x8a8378,.9),u,.22,0)}
 person(g,-(W/2+7.3),-6.2,0xe4572e,true,0);person(g,-(W/2+7.3),-5.6,0x2f6fb8,true,1);person(g,W/2+7.3,1,0xf5b301,true,2);
 person(g,-8,-(L/2+9.5),0xffffff,false,3);person(g,-7.4,-(L/2+9.3),0xd946ef,false,0);person(g,12,-(L/2+8.8),0x22a06b,false,1);
 courtside(g,W/2+4.2,-3,-Math.PI/2);
 // xe hơi đỗ bên đường
 {const cc=[0xffffff,0x1d1f33,0xc62828,0x9aa4b4,0x2f6fb8];[-20,-11,9,18,27].forEach((x,k)=>car(g,x,-(L/2+10.6),Math.PI/2,cc[k]))}
 // mây
 for(const[x,y,z,s]of[[-40,40,-120,2.2],[10,48,-125,2.8],[55,36,-110,2],[-75,30,-80,1.8],[80,44,-70,2.2]])cloud(g,x,y,z,s);
 // vỉa hè, cổng, tường rào thấp và cây cảnh cho biệt thự
 {const sw=std(0xd8d2c4,.9);const walk=new THREE.Mesh(new THREE.PlaneGeometry(120,2),sw);walk.rotation.x=-Math.PI/2;walk.position.set(0,.006,-(L/2+13.2));g.add(walk);
  const wl=std(0xf4f1ea,.8),gate=std(0x2b2f36,.5,.5);for(const x of[-24,-12,0,12,24]){box(g,4,1,.2,wl,x-3.2,.5,-(L/2+15));box(g,4,1,.2,wl,x+3.2,.5,-(L/2+15));box(g,2.4,1.5,.08,gate,x,.75,-(L/2+15));
   const pt=new THREE.Mesh(new THREE.CylinderGeometry(.35,.28,.6,12),std(0x8d6e63,.8));pt.position.set(x+1.6,.3,-(L/2+14.3));g.add(pt);const pl=new THREE.Mesh(new THREE.ConeGeometry(.45,1.4,10),std(0x2e7d32,1));pl.position.set(x+1.6,1.2,-(L/2+14.3));g.add(pl)}}
 // đèn đường sáng
 {const lm=new THREE.MeshBasicMaterial({color:0xfff6d0});for(let x=-30;x<=30;x+=10)box(g,.5,.06,.2,lm,x+.55,4.93,-(L/2+7.6))}
 return{g,sky:[[0,'#2f86e0'],[.44,'#a8d8f8'],[.52,'#f1f8ff'],[1,'#f1f8ff']],fog:[0xe4f0fa,45,150],hemi:[0xffffff,0x6f9a6a,1.15],sun:[0xfff1d8,2.7,-7,15,8],ground:0xffffff,gtex:'grass',surr:0x2f7d4f,court:0x4659b8,kit:0x5469c8,exp:1.05}};
}

// gộp các khối đứng yên cùng chất liệu thành một lưới để điện thoại vẽ ít lần hơn (đèn lồng, cờ, mây, người, khán giả vẫn tách riêng để chuyển động)
function bakeStatic(g){g.updateMatrixWorld(true);const groups=new Map(),dead=[],inv=g.matrixWorld.clone().invert(),mw=new THREE.Matrix4();
 const moving=o=>{for(let p=o;p&&p!==g;p=p.parent)if(p.userData.sway||p.userData.pp||p.userData.drift)return true;return false};
 g.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.isSprite||moving(o)||Array.isArray(o.material))return;const m=o.material;
  const key=[m.type,m.color&&m.color.getHex(),m.roughness,m.metalness,m.map&&m.map.uuid,m.transparent,m.opacity,m.side,m.alphaTest,m.wireframe,m.fog,m.blending,o.castShadow,o.receiveShadow].join('|');
  if(!groups.has(key))groups.set(key,{m,cast:o.castShadow,recv:o.receiveShadow,geos:[]});
  let geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();for(const a of Object.keys(geo.attributes))if(!['position','normal','uv'].includes(a))geo.deleteAttribute(a);
  if(!geo.attributes.uv)return;geo.applyMatrix4(mw.multiplyMatrices(inv,o.matrixWorld));groups.get(key).geos.push(geo);dead.push(o)});
 for(const o of dead)o.parent.remove(o);
 let n=0;for(const{m,cast,recv,geos}of groups.values()){const mg=mergeGeometries(geos,false);if(!mg)continue;const mesh=new THREE.Mesh(mg,m);mesh.castShadow=cast;mesh.receiveShadow=recv;g.add(mesh);n++}
 return n}
// trời dùng chung, đổi màu theo sân
const skyMat=new THREE.MeshBasicMaterial({side:THREE.BackSide,fog:false}),skyMesh=new THREE.Mesh(new THREE.SphereGeometry(150,32,16),skyMat);scene.add(skyMesh);
const hemiL=new THREE.HemisphereLight(0xffffff,0x5f8f6a,1.1);scene.add(hemiL);
function setVenue(k){if(!VEN[k])k='park';if(k===venue)return;
 for(const key in VEN)if(VEN[key].built)VEN[key].built.g.visible=false;
 const v=VEN[k].built||(VEN[k].built=VEN[k]());if(!v.baked){v.baked=true;bakeStatic(v.g)}if(!v.g.parent)scene.add(v.g);v.g.visible=true;venue=k;
 if(!v.skyT){const c=document.createElement('canvas');c.width=4;c.height=256;const x=c.getContext('2d'),gr=x.createLinearGradient(0,0,0,256);for(const[p,col]of v.sky)gr.addColorStop(p,col);x.fillStyle=gr;x.fillRect(0,0,4,256);v.skyT=new THREE.CanvasTexture(c);v.skyT.colorSpace=THREE.SRGBColorSpace}
 skyMat.map=v.skyT;skyMat.needsUpdate=true;
 scene.fog.color.setHex(v.fog[0]);scene.fog.near=v.fog[1];scene.fog.far=v.fog[2];
 hemiL.color.setHex(v.hemi[0]);hemiL.groundColor.setHex(v.hemi[1]);hemiL.intensity=v.hemi[2];
 sun.color.setHex(v.sun[0]);sun.intensity=v.sun[1];sun.position.set(v.sun[2],v.sun[3],v.sun[4]);
 if(v.gtex&&!v.gmap)v.gmap=groundTex[v.gtex]();ground.material.map=v.gmap||null;ground.material.roughness=v.rough||1;ground.material.needsUpdate=true;ground.material.color.setHex(v.ground);courtM.surr.material.color.setHex(v.surr);courtM.court.material.color.setHex(v.court);courtM.kit.material.color.setHex(v.kit);
 R.toneMappingExposure=v.exp}
