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

// cây tán lá xum xuê: thân, vài nhánh và nhiều chùm lá
function leafyTree(g,x,z,s=1,i=0){const t=new THREE.Group();t.position.set(x,0,z);t.scale.setScalar(s);t.rotation.y=i*1.3;g.add(t);
 const bark=std(0x6b4a2a,1),lc=[0x4c9e3e,0x5fb04a,0x3f8a36,0x6cbc52];
 const tr=new THREE.Mesh(new THREE.CylinderGeometry(.22,.34,3,8),bark);tr.position.y=1.5;t.add(tr);
 for(const a of[0,2.1,4.2]){const b=new THREE.Mesh(new THREE.CylinderGeometry(.08,.14,1.6,6),bark);b.position.set(Math.cos(a)*.45,3.3,Math.sin(a)*.45);b.rotation.set(Math.sin(a)*.6,0,-Math.cos(a)*.6);t.add(b)}
 const bl=[[0,4.6,0,1.7],[1.2,4.1,.3,1.2],[-1.1,4.2,-.4,1.25],[.3,4.3,1.1,1.15],[-.2,4.0,-1.2,1.1],[.5,5.5,-.3,1.15],[-.6,5.3,.5,1.0]];
 bl.forEach(([a,b,c,r],k)=>{const m=new THREE.Mesh(new THREE.IcosahedronGeometry(r,1),std(lc[(k+i)%4],1));m.position.set(a,b,c);m.castShadow=k===0;t.add(m)});return t}
// ---- đồ vật chi tiết dùng chung (14/12): ống nối hai điểm, khối bo góc ----
const UPV=new THREE.Vector3(0,1,0);
function rod(g,a,b,r,m,seg=6){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),c=new THREE.Mesh(new THREE.CylinderGeometry(r,r,A.distanceTo(B),seg),m);c.position.copy(A).add(B).multiplyScalar(.5);c.quaternion.setFromUnitVectors(UPV,B.sub(A).normalize());g.add(c);return c}
const rbCache={};
function rbGeo(w,h,d,r){const k=[w,h,d,r].join();if(rbCache[k])return rbCache[k];const b=Math.min(r,w/2,h/2,d/2)*.7,sw=w-2*b,sh=h-2*b,rc=Math.max(.001,Math.min(r-b,sw/2-.001,sh/2-.001)),s=new THREE.Shape(),x0=-sw/2,y0=-sh/2,x1=sw/2,y1=sh/2;
 s.moveTo(x0+rc,y0);s.lineTo(x1-rc,y0);s.quadraticCurveTo(x1,y0,x1,y0+rc);s.lineTo(x1,y1-rc);s.quadraticCurveTo(x1,y1,x1-rc,y1);s.lineTo(x0+rc,y1);s.quadraticCurveTo(x0,y1,x0,y1-rc);s.lineTo(x0,y0+rc);s.quadraticCurveTo(x0,y0,x0+rc,y0);
 const geo=new THREE.ExtrudeGeometry(s,{depth:Math.max(.001,d-2*b),bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:2,curveSegments:3});geo.translate(0,0,-(d-2*b)/2);return rbCache[k]=geo}
function rbox(g,w,h,d,r,m,x,y,z,ry=0){const b=new THREE.Mesh(rbGeo(w,h,d,r),m);b.position.set(x,y,z);b.rotation.y=ry;g.add(b);return b}
// ghế trọng tài kiểu ghế cao sân tennis: 4 chân choãi có giằng, thang leo phía sau, bậc để chân, đệm ngồi, tựa lưng, tay vịn; ngoài trời có ô che; trọng tài ngồi trên ghế
// mặt trước ghế (trục +z) quay vào sân. o: fr màu khung, met độ kim loại, seat màu đệm, umb màu ô (0 = không ô), ump màu áo trọng tài (0 = không có người)
function refChair(g,x,z,ry,o={}){const ch=new THREE.Group();ch.position.set(x,0,z);ch.rotation.y=ry;g.add(ch);
 const H=1.85,fm=std(o.fr??0xd9dee5,.35,o.met??.6),sm=std(o.seat??0x2f6fb8,.6),dk=std(0x23262c,.7,.2),rub=dk;
 const B=.56,T=.34,lx=(y,s)=>s*(B+(T-B)*y/H);
 for(const sx of[-1,1])for(const sz of[-1,1]){rod(ch,[sx*B,0,sz*B],[sx*T,H,sz*T],.032,fm,8);const f=new THREE.Mesh(new THREE.CylinderGeometry(.05,.055,.05,8),rub);f.position.set(sx*B,.025,sz*B);ch.add(f)}
 // giằng ngang hai bên và mặt trước; mặt sau là thang
 for(const y of[.5,1.12])for(const s of[-1,1]){rod(ch,[lx(y,s),y,lx(y,1)],[lx(y,s),y,lx(y,-1)],.02,fm);if(y<1)rod(ch,[lx(y,-1),y,lx(y,1)],[lx(y,1),y,lx(y,1)],.02,fm)}
 for(const s of[-1,1])rod(ch,[lx(.5,s),.5,lx(.5,1)],[lx(1.12,s),1.12,lx(1.12,-1)],.014,fm);
 for(const y of[.32,.64,.96,1.28,1.6]){const w=lx(y,1)*2;rbox(ch,w+.02,.035,.1,.012,dk,0,y,lx(y,-1)-.02)}
 // bậc để chân phía trước, đỡ bằng hai thanh
 const FY=H-.48;rbox(ch,.62,.04,.3,.015,dk,0,FY,lx(FY,1)+.12);for(const s of[-1,1])rod(ch,[s*.27,FY-.02,lx(FY,1)+.25],[s*lx(FY-.25,1),FY-.25,lx(FY-.25,1)],.016,fm);
 // mặt ghế, đệm, tựa lưng, tay vịn
 rbox(ch,.8,.05,.76,.02,fm,0,H+.02,0);rbox(ch,.66,.1,.58,.045,sm,0,H+.09,.03);
 for(const s of[-1,1])rod(ch,[s*.31,H,-.33],[s*.33,H+.82,-.4],.022,fm);rbox(ch,.7,.42,.09,.04,sm,0,H+.52,-.39).rotation.x=-.12;rod(ch,[-.34,H+.8,-.41],[.34,H+.8,-.41],.02,fm);
 for(const s of[-1,1]){rod(ch,[s*.37,H+.02,.3],[s*.37,H+.3,.3],.018,fm);rod(ch,[s*.37,H+.3,.3],[s*.37,H+.3,-.38],.018,fm);rbox(ch,.07,.045,.5,.02,dk,s*.37,H+.33,-.02)}
 // ô che nắng: cột sau lưng, mái nón tám múi có diềm
 if(o.umb){const um=new THREE.MeshStandardMaterial({color:o.umb,roughness:.8,side:THREE.DoubleSide}),um2=std(o.umb2??0xffffff,.8);
  rod(ch,[0,H-.2,-.47],[0,H+1.62,-.47],.022,fm);rod(ch,[0,H+.3,-.47],[0,H+.3,-.4],.02,fm);
  const c=new THREE.Mesh(new THREE.ConeGeometry(1.05,.42,8,1,true),um);c.position.set(0,H+1.48,-.3);ch.add(c);
  const v=new THREE.Mesh(new THREE.CylinderGeometry(1.05,1.05,.12,8,1,true),new THREE.MeshStandardMaterial({color:o.umb2??0xffffff,roughness:.8,side:THREE.DoubleSide}));v.position.set(0,H+1.21,-.3);ch.add(v);
  const t=new THREE.Mesh(new THREE.SphereGeometry(.05,8,6),um2);t.position.set(0,H+1.72,-.3);ch.add(t)}
 // bảng ghi chép kẹp trên tay vịn
 rbox(ch,.2,.02,.27,.01,std(0x9a6234,.75),.37,H+.37,.12).rotation.z=.1;
 // trọng tài: ngồi giữa ghế, đội mũ lưỡi trai trắng, không cổ vũ
 if(o.ump){ch.updateMatrixWorld(true);const p=ch.localToWorld(new THREE.Vector3(0,0,-.22)),pp=person(g,p.x,p.z,o.ump,true,3,H-.22);
  const cap=mergeGeometries([colGeo(new THREE.SphereGeometry(.155,10,5,0,Math.PI*2,0,Math.PI/2),o.cap??0xffffff,0,1.24,0),colGeo(new THREE.CylinderGeometry(.13,.13,.015,10,1,false,-Math.PI/2,Math.PI),o.cap??0xffffff,0,1.245,.1)],false);pp.add(new THREE.Mesh(cap,PERSON_M))}
 return ch}
// ---- chi tiết dùng chung ----
const cTex=(w,h,draw,rep)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep[0],rep[1])}return t};
const textTex=(txt,bg,fg,w=256,h=64,font='800 40px "Baloo 2",sans-serif')=>cTex(w,h,(x)=>{x.fillStyle=bg;x.fillRect(0,0,w,h);x.fillStyle=fg;x.font=font;x.textAlign='center';x.textBaseline='middle';x.fillText(txt,w/2,h/2+2)});
function plane(g,w,h,mat,x,y,z,ry=0){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);m.position.set(x,y,z);m.rotation.y=ry;g.add(m);return m}
// ghế băng chờ của vận động viên: ghế thanh gỗ khung sắt, túi thể thao, khăn, bình nước, thùng nước, giỏ bóng, hai cây vợt dựng
const ballTex=cTex(64,32,(x,w,h)=>{x.fillStyle='#e4f532';x.fillRect(0,0,w,h);x.fillStyle='#9fae1e';for(let i=0;i<10;i++){x.beginPath();x.arc((i*13+(i%2)*6)%w,6+(i%3)*10,2.2,0,7);x.fill()}});
const ballM=new THREE.MeshStandardMaterial({map:ballTex,roughness:.55}),ballG=new THREE.SphereGeometry(.037,7,5);
const padG=(()=>{const s=new THREE.Shape(),w=.2,h=.27,r=.06,y0=.13;s.moveTo(-w/2+r,y0);s.lineTo(w/2-r,y0);s.quadraticCurveTo(w/2,y0,w/2,y0+r);s.lineTo(w/2,y0+h-r);s.quadraticCurveTo(w/2,y0+h,w/2-r,y0+h);s.lineTo(-w/2+r,y0+h);s.quadraticCurveTo(-w/2,y0+h,-w/2,y0+h-r);s.lineTo(-w/2,y0+r);s.quadraticCurveTo(-w/2,y0,-w/2+r,y0);const g=new THREE.ExtrudeGeometry(s,{depth:.016,bevelEnabled:false,curveSegments:4});g.translate(0,0,-.008);return g})();
function paddle(g,x,y,z,ry,rx,col,grip=0x1d1f33){const p=new THREE.Group();p.position.set(x,y,z);p.rotation.set(rx,ry,0,'YXZ');g.add(p);p.add(new THREE.Mesh(padG,std(col,.5)));
 const e=new THREE.Mesh(new THREE.CylinderGeometry(.017,.017,.135,8),std(grip,.8));e.position.y=.07;p.add(e);const c=new THREE.Mesh(new THREE.CylinderGeometry(.02,.02,.012,8),std(grip,.8));c.position.y=.006;p.add(c);return p}
function bottle(g,x,y,z,col){const pr=[[0,0],[.034,0],[.036,.01],[.036,.16],[.028,.19],[.017,.205],[.017,.215]].map(([a,b])=>new THREE.Vector2(a,b)),b=new THREE.Mesh(new THREE.LatheGeometry(pr,12),std(col,.25));b.position.set(x,y,z);g.add(b);const c=new THREE.Mesh(new THREE.CylinderGeometry(.02,.02,.03,10),std(0x23262c,.7,.2));c.position.set(x,y+.225,z);g.add(c);return b}
function courtside(g,x,z,ry,o={}){const s=new THREE.Group();s.position.set(x,0,z);s.rotation.y=ry;g.add(s);
 const wd=std(o.wood??0x9a6234,.75),mt=std(0x30343c,.45,.6);
 for(const k of[0,1,2])rbox(s,2.4,.045,.13,.02,wd,0,.47,-.15+k*.15);for(const y of[.7,.86])rbox(s,2.4,.11,.04,.02,wd,0,y,-.27);
 for(const u of[-1.08,1.08]){rod(s,[u,0,.18],[u,.45,.18],.022,mt);rod(s,[u,0,-.22],[u,.93,-.3],.022,mt);rod(s,[u,.44,.2],[u,.44,-.25],.02,mt);rod(s,[u,.45,.18],[u,.63,.18],.018,mt);rod(s,[u,.63,.2],[u,.63,-.28],.018,mt)}
 rod(s,[-1.08,.12,-.02],[1.08,.12,-.02],.016,mt);
 // túi thể thao có quai và dây kéo
 const bagM=std(o.bag??0x2f6fb8,.7),bag=new THREE.Mesh(new THREE.CapsuleGeometry(.15,.42,4,12),bagM);bag.rotation.z=Math.PI/2;bag.scale.set(1,1,.85);bag.position.set(-.55,.645,-.02);s.add(bag);
 rbox(s,.5,.014,.02,.006,std(0x23262c,.7,.2),-.55,.795,-.02);for(const u of[-.68,-.42]){const h=new THREE.Mesh(new THREE.TorusGeometry(.07,.011,6,12,Math.PI),std(0x23262c,.7,.2));h.position.set(u,.79,-.02);h.rotation.y=Math.PI/2;s.add(h)}
 for(const u of[-.84,-.26]){const r=new THREE.Mesh(new THREE.TorusGeometry(.12,.018,6,14),std(0x23262c,.7,.2));r.position.set(u,.645,-.02);r.rotation.y=Math.PI/2;r.scale.set(.85,1,1);s.add(r)}
 // khăn vắt trên lưng ghế
 const twT=cTex(64,64,(x,w,h)=>{x.fillStyle=o.towel??'#7ec8e3';x.fillRect(0,0,w,h);x.fillStyle='rgba(255,255,255,.85)';x.fillRect(0,6,w,5);x.fillRect(0,h-11,w,5);x.fillStyle='rgba(0,0,0,.06)';for(let i=0;i<w;i+=3)x.fillRect(i,0,1,h)}),tw=new THREE.MeshStandardMaterial({map:twT,roughness:1});rbox(s,.36,.42,.016,.006,tw,.3,.72,-.305);rbox(s,.36,.016,.1,.006,tw,.3,.93,-.27);rbox(s,.36,.3,.016,.006,tw,.3,.8,-.235);
 // bình nước trên ghế
 bottle(s,.72,.495,.02,o.btl??0x45b3ff);bottle(s,.84,.495,-.08,0xe4572e);
 // thùng nước có nắp, quai và vòi
 const jug=new THREE.Mesh(new THREE.CylinderGeometry(.17,.16,.36,16),std(0xe4572e,.45));jug.position.set(-1.55,.18,.1);s.add(jug);const lid=new THREE.Mesh(new THREE.CylinderGeometry(.175,.175,.06,16),std(0xffffff,.5));lid.position.set(-1.55,.39,.1);s.add(lid);
 const hd=new THREE.Mesh(new THREE.TorusGeometry(.1,.014,6,12,Math.PI),std(0xffffff,.5));hd.position.set(-1.55,.42,.1);s.add(hd);rbox(s,.05,.05,.07,.015,std(0xffffff,.5),-1.55,.08,.28);
 // giỏ bóng lưới sắt bốn chân, đầy bóng
 {const bx=1.65,bz=.15,wm=std(0x2b2f36,.45,.6);for(const a of[0,1,2,3]){const c=Math.cos(a*Math.PI/2+Math.PI/4),n=Math.sin(a*Math.PI/2+Math.PI/4);rod(s,[bx+c*.26,0,bz+n*.26],[bx+c*.2,.36,bz+n*.2],.012,wm)}
  for(const y of[.36,.6,.85]){const r=new THREE.Mesh(new THREE.TorusGeometry(.21,.008,5,20),wm);r.rotation.x=Math.PI/2;r.position.set(bx,y,bz);s.add(r)}
  for(let k=0;k<12;k++){const a=k/12*Math.PI*2;rod(s,[bx+Math.cos(a)*.21,.36,bz+Math.sin(a)*.21],[bx+Math.cos(a)*.21,.85,bz+Math.sin(a)*.21],.006,wm,4)}
  for(const sd of[-1,1]){const h=new THREE.Mesh(new THREE.TorusGeometry(.08,.01,5,10,Math.PI),wm);h.position.set(bx,.85,bz+sd*.21);s.add(h)}
  let k=0;for(let y=.4;y<.82;y+=.065)for(let i=0;i<(y>.75?6:9);i++){const a=i*2.39+k,rr=.06+((i*7+k)%3)*.05;const m=new THREE.Mesh(ballG,ballM);m.position.set(bx+Math.cos(a)*rr,y,bz+Math.sin(a)*rr);s.add(m);k++}}
 // hai cây vợt dựng vào ghế
 paddle(s,-.05,0,.39,.15,-.42,o.pad1??0xe4572e);paddle(s,.22,0,.38,-.1,-.44,o.pad2??0x22b5b0);
 return s}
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
// xe máy tay ga dựng bên đường: yếm trước, sàn để chân, thân sau tròn, yên, tay lái có gương, đèn
function moto(g,x,z,ry,col){const m=new THREE.Group();m.position.set(x,0,z);m.rotation.y=ry;g.add(m);const tr=std(0x1a1a1a,.8),c=std(col,.35,.3),dk=std(0x23262c,.6,.3),hub=std(0xb8bec6,.35,.7);
 for(const u of[-.6,.6]){const w=new THREE.Mesh(new THREE.TorusGeometry(.22,.07,8,18),tr);w.position.set(0,.29,u);w.rotation.y=Math.PI/2;m.add(w);const h=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,.07,12),hub);h.rotation.z=Math.PI/2;h.position.set(0,.29,u);m.add(h)}
 rod(m,[0,.29,.6],[0,.98,.46],.025,hub);rbox(m,.32,.6,.07,.035,c,0,.7,.44).rotation.x=-.22;rbox(m,.28,.07,.5,.03,dk,0,.36,.02);
 const rb=new THREE.Mesh(new THREE.CapsuleGeometry(.16,.4,4,10),c);rb.rotation.x=Math.PI/2+.12;rb.scale.set(1,1,1.1);rb.position.set(0,.58,-.42);m.add(rb);
 rbox(m,.25,.09,.62,.04,dk,0,.8,-.35);rbox(m,.22,.14,.14,.05,c,0,1,.47);rod(m,[-.32,1.02,.47],[.32,1.02,.47],.016,dk);for(const s of[-1,1]){rod(m,[s*.27,1.02,.47],[s*.25,1.13,.45],.008,dk);const mr=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.012,10),dk);mr.rotation.x=Math.PI/2;mr.position.set(s*.25,1.15,.45);m.add(mr)}
 const hl=new THREE.Mesh(new THREE.CircleGeometry(.055,10),new THREE.MeshBasicMaterial({color:0xfff6d0}));hl.position.set(0,1.01,.545);m.add(hl);box(m,.14,.05,.03,new THREE.MeshBasicMaterial({color:0xd32f2f}),0,.66,-.86);
 const fd=new THREE.Mesh(new THREE.TorusGeometry(.25,.035,4,12,Math.PI*.8),c);fd.rotation.set(0,Math.PI/2,Math.PI*.1);fd.position.set(0,.3,.6);m.add(fd);return m}
// xe hơi: thân bo tròn theo dáng xe con, kính liền, cột giữa, bánh có mâm, đèn trước sau, gương
const carGeo=(()=>{const P=[[-2.05,.3],[2.02,.3],[2.08,.55],[2.03,.74],[1.85,.84],[.95,.9],[.35,1.36],[-.95,1.4],[-1.6,1.02],[-2.0,.92],[-2.08,.62]],s=new THREE.Shape();s.moveTo(...P[0]);for(const p of P.slice(1))s.lineTo(...p);
 const g=new THREE.ExtrudeGeometry(s,{depth:1.56,bevelEnabled:true,bevelThickness:.07,bevelSize:.07,bevelSegments:3,curveSegments:2});g.translate(0,0,-.78);g.rotateY(-Math.PI/2);return g})();
const carGlass=(()=>{const P=[[.86,.93],[.34,1.32],[-.93,1.35],[-1.55,1.0]],s=new THREE.Shape();s.moveTo(...P[0]);for(const p of P.slice(1))s.lineTo(...p);const g=new THREE.ExtrudeGeometry(s,{depth:1.72,bevelEnabled:false});g.translate(0,0,-.86);g.rotateY(-Math.PI/2);return g})();
const carGlM=new THREE.MeshStandardMaterial({color:0x1c2a38,roughness:.1,metalness:.6}),carTr=std(0x151515,.8),carRim=std(0xc4cad2,.3,.8),carHL=new THREE.MeshBasicMaterial({color:0xfff6d0}),carTL=std(0xb3121b,.4);
function car(g,x,z,ry,col){const m=new THREE.Group();m.position.set(x,0,z);m.rotation.y=ry;g.add(m);const c=std(col,.3,.45);
 m.add(new THREE.Mesh(carGeo,c));const gl=new THREE.Mesh(carGlass,carGlM);gl.position.y=.02;m.add(gl);box(m,1.78,.42,.12,c,0,1.15,.3);box(m,1.78,.42,.1,c,0,1.15,-.35);
 for(const[a,b]of[[-.82,1.32],[.82,1.32],[-.82,-1.3],[.82,-1.3]]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.33,.33,.24,16),carTr);w.rotation.z=Math.PI/2;w.position.set(a,.33,b);m.add(w);const r=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.25,12),carRim);r.rotation.z=Math.PI/2;r.position.set(a,.33,b);m.add(r)}
 for(const s of[-1,1]){rbox(m,.36,.12,.06,.03,carHL,s*.55,.68,2.12);rbox(m,.34,.12,.06,.03,carTL,s*.58,.78,-2.13);rbox(m,.14,.1,.18,.03,c,s*.92,1.0,.95)}
 box(m,1.2,.18,.04,std(0x23262c,.5),0,.46,2.15);box(m,.5,.13,.02,std(0xf4f4f2,.5),0,.5,-2.14);return m}
// mây (không bị sương làm mờ)
function cloud(g,x,y,z,s){const m=new THREE.MeshBasicMaterial({color:0xffffff,fog:false,transparent:true,opacity:.92}),c=new THREE.Group();c.position.set(x,y,z);c.scale.setScalar(s);c.lookAt(0,y,0);c.userData.drift=.6+s*.2;g.add(c);
 for(const[a,b,r]of[[0,0,3],[2.8,-.6,2.2],[-2.9,-.7,2.3],[1.2,1.4,2.2],[-1.3,1.1,2]]){const p=new THREE.Mesh(new THREE.CircleGeometry(r,20),m);p.position.set(a,b,0);c.add(p)}return c}
// vân mặt đất
Object.assign(groundTex,{
 wood:()=>cTex(256,256,(x,w,h)=>{for(let i=0;i<16;i++){const v=222+((i*37)%24);x.fillStyle=`rgb(${v},${v*.74|0},${v*.48|0})`;x.fillRect(0,i*16,w,16);x.fillStyle='rgba(90,55,25,.35)';x.fillRect(0,i*16,w,1.5);const o=(i*97)%w;x.fillRect(o,i*16,1.5,16);x.fillRect((o+128)%w,i*16,1.5,16)}},[40,46]),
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
 // hàng rào lưới xanh đậm: cuối sân cao có lưới chắn gió, hai bên phía xa cao, phía gần thấp dần
 const fc='#1f4d34',fcol=0x1f4d34,mt=meshTex(fc,1),post=std(fcol,.5,.4);
 const fence=(w,hgt,x,z,ry,wind)=>{const t=mt.clone();t.needsUpdate=true;t.repeat.set(w/.32,hgt/.32);const f=new THREE.Mesh(new THREE.PlaneGeometry(w,hgt),new THREE.MeshStandardMaterial({map:t,transparent:true,alphaTest:.25,side:THREE.DoubleSide}));f.position.set(x,hgt/2,z);f.rotation.y=ry;g.add(f);
  if(wind){const s=new THREE.Mesh(new THREE.PlaneGeometry(w,hgt*.62),new THREE.MeshStandardMaterial({color:0x2a5c40,transparent:true,opacity:.55,side:THREE.DoubleSide}));s.position.set(x,hgt*.45,z);s.rotation.y=ry;g.add(s)}
  const n=Math.max(1,Math.round(w/2.6));for(let i=0;i<=n;i++){const u=-w/2+i*w/n,p=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,hgt+.1,8),post);p.position.set(x+Math.cos(ry)*u,(hgt+.1)/2,z-Math.sin(ry)*u);g.add(p)}box(g,w,.06,.06,post,x,hgt,z,ry)};
 fence(W+10,3,0,-L/2-4,0,true);
 for(const s of[-1,1]){const x=s*(W/2+5),ry=Math.PI/2;fence(6,3,x,-L/2-1,ry,true);fence(L+8-6,1.3,x,(L+8-6)/2-L/2-4+6,ry,false)}
 // cây tán lá lớn, bãi cỏ, lối đi uốn lượn
 const lawn=new THREE.Mesh(new THREE.PlaneGeometry(200,200),std(0x7cc05e,1));lawn.rotation.x=-Math.PI/2;lawn.position.y=.002;g.add(lawn);
 {const pts=[];for(let k=0;k<=40;k++){const t=k/40;pts.push(new THREE.Vector3(-40+t*80,0,-(L/2+9)-Math.sin(t*Math.PI*2)*2.5))}const curve=new THREE.CatmullRomCurve3(pts),geo=new THREE.TubeGeometry(curve,80,1,4,false);geo.scale(1,.02,1);const path=new THREE.Mesh(geo,std(0xd9d2c3,.9));path.position.y=.01;g.add(path)}
 {const pts=[];for(let k=0;k<=20;k++){const t=k/20;pts.push(new THREE.Vector3(W/2+8+Math.sin(t*Math.PI)*2.2,0,-(L/2+9)+t*22))}const geo=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),40,.9,4,false);geo.scale(1,.02,1);const p=new THREE.Mesh(geo,std(0xd9d2c3,.9));p.position.y=.01;g.add(p)}
 [[-12,-14,1.25],[-6,-19,1.05],[2,-22,1],[9,-19,1.1],[15,-14,1.2],[-14,-4,1.3],[-15,6,1.1],[16,-2,1.3],[17,9,1.1],[-24,-20,1.2],[24,-22,1.1],[-3,-30,1],[30,-6,1.2],[-30,0,1.2]].forEach(([x,z,s],i)=>leafyTree(g,x,z,s,i));
 // bồn hoa có bờ đá, ghế công viên, đèn đường cổ
 {const sw=std(0xa9a294,.9),fl=[0xe4572e,0xf5b301,0xd946ef,0xffffff,0x9b7bff],fg=new THREE.SphereGeometry(.14,6,5);const bed=new THREE.Mesh(new THREE.CylinderGeometry(2.4,2.4,.55,20,1,true,Math.PI*.1,Math.PI*.9),sw);bed.position.set(-(W/2+8),.27,-6);g.add(bed);
  const soil=new THREE.Mesh(new THREE.CircleGeometry(2.3,20,Math.PI*.1,Math.PI*.9),std(0x4a7a3a,1));soil.rotation.x=-Math.PI/2;soil.position.set(-(W/2+8),.5,-6);g.add(soil);
  for(let k=0;k<26;k++){const a=Math.PI*.1+k/26*Math.PI*.9,r=.6+(k*7%5)*.33,m=new THREE.Mesh(fg,std(fl[k%5],.8));m.position.set(-(W/2+8)+Math.cos(a)*r,.62+(k%2)*.1,-6-Math.sin(a)*r);g.add(m)}}
 const pbench=(x,z,ry)=>{const b=new THREE.Group();b.position.set(x,0,z);b.rotation.y=ry;g.add(b);const wd=std(0x8a5a32,.8),ir=std(0x26292e,.5,.4);for(const y of[.45,.5])box(b,1.8,.05,.22,wd,0,y-.02,y===.45?-.1:.12);for(const y of[.7,.85])box(b,1.8,.1,.04,wd,0,y,-.24);for(const u of[-.75,.75]){box(b,.06,.45,.5,ir,u,.22,0);box(b,.06,.5,.06,ir,u,.7,-.24)}return b};
 pbench(-(W/2+9.5),-12,0.3);
 {const lp=std(0x1d2026,.5,.5),lg=new THREE.MeshBasicMaterial({color:0xfff4d6});for(const[x,z]of[[W/2+6.4,-(L/2+5)],[-(W/2+7),3]]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.06,.1,3.4,8),lp);p.position.set(x,1.7,z);g.add(p);const hd=new THREE.Mesh(new THREE.CylinderGeometry(.2,.13,.45,6),lg);hd.position.set(x,3.6,z);g.add(hd);const c=new THREE.Mesh(new THREE.ConeGeometry(.28,.22,6),lp);c.position.set(x,3.95,z);g.add(c)}}
 // vòi nước uống
 {const s=std(0x9aa3ad,.4,.5);box(g,.35,1,.35,s,W/2+7.4,.5,-1.5);box(g,.6,.12,.45,s,W/2+7.1,.95,-1.5)}
 // sân chơi trẻ em: cầu trượt, xích đu, bập bênh
 {const pg=new THREE.Group();pg.position.set(W/2+13,0,-12);pg.rotation.y=-.5;g.add(pg);const sand=new THREE.Mesh(new THREE.CircleGeometry(5,24),std(0xe7cf9a,1));sand.rotation.x=-Math.PI/2;sand.position.y=.015;pg.add(sand);
  const r=std(0xe4572e,.6),y=std(0xf5b301,.6),b=std(0x2f8be0,.6),gn=std(0x22a06b,.6);for(const[a,c]of[[-.7,-.7],[.7,-.7],[-.7,.7],[.7,.7]])box(pg,.12,2.4,.12,b,a-1.5,1.2,c);box(pg,1.6,.12,1.6,y,-1.5,1.6,0);
  const rf=new THREE.Mesh(new THREE.ConeGeometry(1.3,1,4),r);rf.rotation.y=Math.PI/4;rf.position.set(-1.5,2.9,0);pg.add(rf);const sl=box(pg,.7,.06,2.6,y,-1.5,.85,1.9);sl.rotation.x=.62;box(pg,.06,.25,2.6,y,-1.85,1,1.9).rotation.x=.62;box(pg,.06,.25,2.6,y,-1.15,1,1.9).rotation.x=.62;
  for(const u of[1.3,3.3]){const l=box(pg,.1,2.3,.1,gn,u,1.1,-.7);l.rotation.x=.25;const l2=box(pg,.1,2.3,.1,gn,u,1.1,.7);l2.rotation.x=-.25}box(pg,2.2,.1,.1,gn,2.3,2.2,0);for(const u of[1.8,2.8]){box(pg,.02,1.5,.02,std(0x555555,.5,.5),u,1.4,0);box(pg,.45,.06,.25,r,u,.62,0)}
  box(pg,2.4,.1,.3,y,0,.45,3.2).rotation.z=.18;box(pg,.3,.4,.3,b,0,.2,3.2)}
 // người chạy bộ trên lối đi
 person(g,W/2+9.2,-5,0xe4572e,false,1);person(g,W/2+9.8,-7.2,0x22b5b0,false,2);person(g,-(W/2+9.6),-12.2,0x2f6fb8,true,3);
 // ghế chờ có túi và giỏ bóng
 refChair(g,-(W/2+1.6),.6,Math.PI/2,{fr:0x2e6b45,met:.2,seat:0xf5b301,umb:0x2e6b45,umb2:0xf5b301,ump:0x2f6fb8});
 courtside(g,W/2+3.9,2.4,-Math.PI/2);{const bag=new THREE.Mesh(new THREE.CapsuleGeometry(.2,.5,3,10),std(0xc9cdd6,.7));bag.rotation.z=Math.PI/2;bag.position.set(W/2+3.9,.72,1.6);g.add(bag)}
 return{g,skyImg:'san/troi-ngay.jpg',sky:[[0,'#3d8fe0'],[.45,'#9fd2f6'],[.52,'#e8f5ff'],[1,'#e8f5ff']],fog:[0xdff0fb,45,150],hemi:[0xffffff,0x5f8f6a,1.15],sun:[0xfff3e0,2.6,6,14,9],ground:0x7cc05e,surr:0x3f8f5a,court:0x2f6db8,kit:0x5c9fdc,exp:1.05}};

// ---- Nhà thi đấu: sàn gỗ, vách chắn thấp, khán đài hai bên và cuối sân, đèn trần ----
VEN.hall=()=>{const g=new THREE.Group(),HX=19,HZ=22,WH=9,RISE=6;
 // ---- vòm mái: trần ván gỗ cong, dầm gỗ cong, xà thép, dải đèn LED ----
 const R=(HX*HX+RISE*RISE)/(2*RISE),cy=WH+RISE-R,A=Math.asin(HX/R),archY=x=>cy+Math.sqrt(R*R-x*x);
 const woodT=cTex(256,64,(x,w,h)=>{for(let i=0;i<16;i++){const v=150+((i*37)%5)*9;x.fillStyle=`rgb(${v},${v*.68|0},${v*.42|0})`;x.fillRect(i*16,0,16,h);x.fillStyle='rgba(60,35,15,.45)';x.fillRect(i*16,0,1.5,h)}},[6,4]);
 const ceil=new THREE.Mesh(new THREE.CylinderGeometry(R,R,HZ*2,48,1,true,Math.PI-A,2*A),new THREE.MeshStandardMaterial({map:woodT,roughness:.75,side:THREE.DoubleSide}));ceil.geometry.rotateX(Math.PI/2);ceil.position.y=cy;g.add(ceil);
 const glu=std(0x9a5f2c,.6);for(let z=-HZ+2;z<=HZ-2;z+=5){const b=new THREE.Mesh(new THREE.TorusGeometry(R-.35,.38,6,40,2*A),glu);b.rotation.z=Math.PI/2-A;b.position.set(0,cy,z);g.add(b);
  for(const s of[-1,1]){const c=box(g,.7,WH,.7,glu,s*(HX-.4),WH/2,z)}}
 const steel=std(0x69727e,.4,.6);for(let k=-3;k<=3;k++){const f=k/3.4*A,x=R*Math.sin(f);box(g,.14,.14,HZ*2,steel,x,archY(x)-.55,0)}
 const led=new THREE.MeshBasicMaterial({color:0xffffff});for(const k of[-2.5,-1.5,-.5,.5,1.5,2.5]){const x=R*Math.sin(k/3.4*A);for(let z=-HZ+3;z<HZ-3;z+=5)box(g,.22,.06,3.4,led,x,archY(x)-.75,z+1.25)}
 {const gm=new THREE.SpriteMaterial({map:glowTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,color:0xdfeaff,opacity:.35});for(const k of[-1.5,.5,2.5]){const x=R*Math.sin(k/3.4*A);for(let z=-HZ+4;z<HZ-3;z+=10){const s=new THREE.Sprite(gm);s.scale.set(5,2.5,1);s.position.set(x,archY(x)-1.2,z);g.add(s)}}}
 // đèn chụp tròn treo giữa các dải đèn
 {const sh=std(0x30343c,.5,.5),bulb=new THREE.MeshBasicMaterial({color:0xfff6dc});for(const k of[-2,0,2]){const x=R*Math.sin(k/3.4*A);for(let z=-HZ+5.5;z<HZ-3;z+=10){const y=archY(x)-1.6;const c=new THREE.Mesh(new THREE.CylinderGeometry(.25,.5,.5,14,1,true),sh);c.position.set(x,y,z);g.add(c);const d=new THREE.Mesh(new THREE.CircleGeometry(.45,14),bulb);d.rotation.x=Math.PI/2;d.position.set(x,y-.24,z);g.add(d);box(g,.03,archY(x)-y,.03,sh,x,(archY(x)+y)/2,z)}}}
 // ---- tường: chân tường xanh, dải kính trên cao, đầu hồi có cửa kính vòm ----
 const winT=cTex(128,128,(x,w,h)=>{const gr=x.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#1a2b5c');gr.addColorStop(1,'#2d4a86');x.fillStyle=gr;x.fillRect(0,0,w,h);x.fillStyle='rgba(255,255,255,.08)';x.beginPath();x.moveTo(10,h);x.lineTo(60,0);x.lineTo(80,0);x.lineTo(30,h);x.fill();x.fillStyle='#1c1f26';x.fillRect(0,0,w,6);x.fillRect(0,0,6,h);x.fillRect(w/2-2,0,4,h)},[1,1]);
 const winM=new THREE.MeshBasicMaterial({map:winT}),blue=std(0x24508f,.7),blueL=std(0x3a6db0,.7),trim=std(0xd7dde6,.6);
 for(const s of[-1,1]){const ry=s<0?Math.PI/2:-Math.PI/2;plane(g,HZ*2,5.6,blue,s*HX*.999,2.8,0,ry);
  const t=winT.clone();t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(HZ*2/2.6,1);t.needsUpdate=true;plane(g,HZ*2,3.4,new THREE.MeshBasicMaterial({map:t}),s*HX*.998,7.3,0,ry);box(g,.3,.25,HZ*2,trim,s*(HX-.1),5.6,0);box(g,.3,.25,HZ*2,trim,s*(HX-.1),9,0)}
 for(const e of[-1,1]){const sh=new THREE.Shape();sh.moveTo(-HX,0);sh.lineTo(HX,0);sh.lineTo(HX,WH);for(let k=0;k<=24;k++){const x=HX-k*2*HX/24;sh.lineTo(x,archY(x))}sh.lineTo(-HX,0);
  const w=new THREE.Mesh(new THREE.ShapeGeometry(sh),blue);w.position.z=e*HZ;if(e>0)w.rotation.y=Math.PI;g.add(w);
  const ws=new THREE.Shape(),X0=13,Y0=9.2;ws.moveTo(-X0,Y0);ws.lineTo(X0,Y0);for(let k=0;k<=20;k++){const x=X0-k*2*X0/20;ws.lineTo(x,Math.min(archY(x)-.9,archY(x*1.15)-.9))}
  const t=winT.clone();t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1/2.4,1/2.2);t.needsUpdate=true;const wg=new THREE.Mesh(new THREE.ShapeGeometry(ws),new THREE.MeshBasicMaterial({map:t}));wg.position.z=e*(HZ-.05);if(e>0)wg.rotation.y=Math.PI;g.add(wg);
  box(g,HX*2,.3,.3,trim,0,Y0-.1,e*(HZ-.15))}
 // ---- tầng trên: hành lang có lan can kính và đèn âm trần ----
 {const lg=std(0x2c5c9e,.6),rail=std(0xc9d0da,.4,.6),glass=new THREE.MeshStandardMaterial({color:0x9fc3e6,transparent:true,opacity:.35,roughness:.1}),dl=new THREE.MeshBasicMaterial({color:0xfff6dc}),dots=[];
  for(const s of[-1,1]){box(g,2.6,.5,HZ*2,lg,s*(HX-1.3),4.6,0);box(g,.06,.9,HZ*2,glass,s*(HX-2.6),5.3,0);box(g,.08,.08,HZ*2,rail,s*(HX-2.6),5.8,0);for(let z=-HZ+2;z<HZ;z+=3)dots.push([s*(HX-1.3),4.34,z])}
  const im=new THREE.InstancedMesh(new THREE.CircleGeometry(.16,10),dl,dots.length),o=new THREE.Object3D();dots.forEach(([x,y,z],i)=>{o.position.set(x,y,z);o.rotation.set(Math.PI/2,0,0);o.updateMatrix();im.setMatrixAt(i,o.matrix)});g.add(im)}
 // cửa thoát hiểm dưới khán đài cuối sân
 for(const x of[-13,13]){box(g,2,2.4,.1,std(0x46536a,.6,.3),x,1.2,-HZ+.1);plane(g,.9,.3,new THREE.MeshBasicMaterial({color:0x22c55e}),x,2.7,-HZ+.17)}
 // ---- bảng điện tử lớn (hình trang trí, không có chữ) ----
 {const t=cTex(512,256,(x,w,h)=>{x.fillStyle='#10131c';x.fillRect(0,0,w,h);x.strokeStyle='#3a4256';x.lineWidth=3;x.strokeRect(4,4,w-8,h-8);x.strokeRect(4,4,w-8,34);x.strokeRect(4,38,110,h-42);x.strokeRect(w-114,38,110,h-42);
   const c=['#ff5a6e','#2ee6c5','#ffc542','#8b6cff','#45b3ff'];x.lineWidth=7;[[60,90,28,0],[60,170,22,1],[w-60,170,26,2],[w-60,90,22,3]].forEach(([a,b,r,k])=>{x.strokeStyle=c[k];x.beginPath();x.arc(a,b,r,0,4.2);x.stroke()});
   x.fillStyle=c[1];x.fillRect(170,120,170,16);x.fillStyle=c[2];x.fillRect(310,120,40,16);x.fillStyle=c[4];x.fillRect(150,190,120,10);x.fillStyle=c[0];x.fillRect(320,70,60,10);x.fillStyle=c[3];x.fillRect(330,90,40,8);
   for(let k=0;k<5;k++){x.fillStyle=c[k];x.fillRect(320+k*14,210-k*10,10,10+k*10)}for(let k=0;k<6;k++){x.fillStyle=c[k%5];x.save();x.translate(16+k*14,8);x.transform(1,0,-.6,1,0,0);x.fillRect(0,0,9,24);x.restore();x.save();x.translate(w-110+k*14,8);x.transform(1,0,-.6,1,0,0);x.fillRect(0,0,9,24);x.restore()}
   x.fillStyle=c[1];x.fillRect(200,14,90,12);x.fillStyle=c[2];x.fillRect(300,14,20,12)});
  box(g,10.4,4.9,.4,std(0x1c1f26,.5,.4),0,6.9,-HZ+1.2);plane(g,10,4.5,new THREE.MeshBasicMaterial({map:t}),0,6.9,-HZ+1.41);for(const x of[-4,4])box(g,.05,archY(x)-9.3,.05,std(0x30343c,.5,.5),x,(archY(x)+9.3)/2,-HZ+1.2)}
 {const t=winT.clone();t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(HX*2/2.6,1);t.needsUpdate=true;for(const e of[-1,1])plane(g,HX*2,3.4,new THREE.MeshBasicMaterial({map:t}),0,7.3,e*(HZ-.06),e<0?0:Math.PI)}
 // ---- cờ hoa văn hình học treo dưới dầm ----
 {const pats=[['#e4572e','#ffffff','#2f6fb8'],['#22a06b','#f5b301','#2f6fb8'],['#f07c2a','#ffffff','#e4572e'],['#f5b301','#e4572e','#2f6fb8']];let i=0;
  for(let z=-HZ+4.5;z<=HZ-6;z+=10)for(const s of[-1,1]){const p=pats[i++%4],t=cTex(64,160,(x,w,h)=>{x.fillStyle=p[0];x.fillRect(0,0,w,h);x.fillStyle=p[1];x.beginPath();x.moveTo(0,h*.15);x.lineTo(w,h*.55);x.lineTo(w,h*.75);x.lineTo(0,h*.35);x.fill();x.fillStyle=p[2];x.beginPath();x.moveTo(0,h*.55);x.lineTo(w,h);x.lineTo(0,h);x.fill()});
   const hg=new THREE.Group();hg.position.set(s*(HX-2.4),archY(HX-2.4)-.9,z);hg.userData.sway={ph:i,amp:.04,sp:.6,ax:'x'};g.add(hg);const f=plane(hg,1.5,3.6,new THREE.MeshStandardMaterial({map:t,side:THREE.DoubleSide,roughness:.9}),0,-1.8,0,s<0?Math.PI/2:-Math.PI/2);box(hg,.06,.06,1.7,steel,0,0,0)}}
 // ---- vách đệm xanh đậm có đường may (ở đúng chỗ hàng rào bóng dừng) ----
 {const pad=std(0x1e3a6e,.75),seam=std(0x142a52,.8);for(const[w,x,z,ry]of fenceSides){box(g,w,1.1,.3,pad,x,.55,z,ry);const n=Math.round(w/2.2);for(let k=1;k<n;k++){const u=-w/2+k*w/n;box(g,.04,1.1,.32,seam,x+Math.cos(ry)*u,.55,z-Math.sin(ry)*u,ry)}}}
 // ---- khán đài: ghế nhựa nhiều màu theo khối, lối đi bậc thang có tay vịn, khán giả ----
 const step=std(0x9aa4b4,.8),stepE=std(0xc2c9d4,.7),rail=std(0xc9d0da,.4,.6),blockCols=[0xe5483b,0xf07c2a,0xf6c431,0x2fae66,0x22b5b0,0x2f8be0],shirt=[0xe4572e,0x2f6fb8,0xf5b301,0x22a06b,0xffffff,0x8b5cf6,0xf07c2a,0x45b3ff],fans=[],seats=[];
 const stand=(cx,cz,len,ry,rows,seed)=>{const d=1,hh=.5,tx=Math.cos(ry),tz=-Math.sin(ry),nx=Math.sin(ry),nz=Math.cos(ry),per=Math.floor(len/.62);
  for(let r=0;r<rows;r++){const lx=cx+nx*r*d,lz=cz+nz*r*d,y=hh*(r+1);box(g,len,y,d,step,lx,y/2,lz,ry);box(g,len,.06,.12,stepE,lx-nx*.45,y+.01,lz-nz*.45,ry);
   for(let s=0;s<per;s++){if(s%8===7)continue;const u=-len/2+.31+s*.62,sx=lx+tx*u,sz=lz+tz*u,b=Math.floor(s/8);seats.push([sx,y,sz,ry,blockCols[(b*2+seed+(r>3?1:0))%6]]);
    if(((s*7+r*13+seed*5)%10)<5)fans.push([sx,y+.42,sz,shirt[(s*5+r*3+seed)%shirt.length]])}}
  for(let s=7;s<per;s+=8){const u=-len/2+.31+s*.62;for(const o of[-.28,.28]){const a=new THREE.Vector3(cx+tx*(u+o),hh+.9,cz+tz*(u+o)),b=new THREE.Vector3(cx+tx*(u+o)+nx*(rows-1)*d,hh*rows+.9,cz+tz*(u+o)+nz*(rows-1)*d),m=a.clone().add(b).multiplyScalar(.5),L2=a.distanceTo(b);
    const rb=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,L2,6),rail);rb.position.copy(m);rb.lookAt(b);rb.rotateX(Math.PI/2);g.add(rb)}}};
 stand(-(W/2+5.5),0,L+7,-Math.PI/2,7,0);stand(W/2+5.5,0,L+7,Math.PI/2,7,3);stand(0,-(L/2+5.2),W+9,Math.PI,6,1);
 {const sg=new THREE.BoxGeometry(.5,.1,.42);sg.translate(0,.05,.04);const bg=new THREE.BoxGeometry(.5,.45,.06);bg.translate(0,.3,.24);
  const si=new THREE.InstancedMesh(sg,std(0xffffff,.5),seats.length),bi=new THREE.InstancedMesh(bg,std(0xffffff,.5),seats.length),o=new THREE.Object3D(),c=new THREE.Color();
  seats.forEach(([x,y,z,ry,col],i)=>{o.position.set(x,y,z);o.rotation.set(0,ry+Math.PI,0);o.updateMatrix();si.setMatrixAt(i,o.matrix);bi.setMatrixAt(i,o.matrix);c.setHex(col);si.setColorAt(i,c);bi.setColorAt(i,c)});g.add(si,bi)}
 crowdInst(g,fans);
 // ---- ghế trọng tài cạnh cột lưới; ghế chờ có túi, bình nước, giỏ bóng ----
 refChair(g,-(W/2+1.6),.6,Math.PI/2,{fr:0xc4ccd6,seat:0x1e3a6e,ump:0x1d2440});
 for(const z of[-3.2,3.2]){courtside(g,W/2+3.9,z,-Math.PI/2);const bag=new THREE.Mesh(new THREE.CapsuleGeometry(.2,.5,3,10),std(z<0?0x2a3346:0xe6e8ee,.7));bag.rotation.z=Math.PI/2;bag.position.set(W/2+3.4,.2,z+.6);g.add(bag)}
 return{g,sky:[[0,'#2a3f6a'],[1,'#2a3f6a']],fog:[0xc8d4e6,40,110],hemi:[0xffffff,0xb07a45,1.3],sun:[0xfff8ee,2.4,2,16,5],ground:0xffffff,gtex:'wood',rough:.42,surrHide:true,court:0x2d78c8,kit:0x55b4ea,exp:1.02}};

// ---- Phố đèn lồng: buổi tối, dãy nhà phố cổ, dây đèn lồng, mặt đường lát gạch ----
VEN.lantern=()=>{const g=new THREE.Group();
 chainFence(g,'#15171c',0x15171c,1.5);
 // ngói âm dương: các rãnh ngói chạy dọc mái
 const tileT=cTex(64,64,(x,w,h)=>{x.fillStyle='#8a3a28';x.fillRect(0,0,w,h);for(let i=0;i<4;i++){const gr=x.createLinearGradient(i*16,0,i*16+16,0);gr.addColorStop(0,'#5e2418');gr.addColorStop(.5,'#a44a32');gr.addColorStop(1,'#5e2418');x.fillStyle=gr;x.fillRect(i*16,0,16,h)}x.fillStyle='rgba(40,15,8,.5)';for(let j=0;j<4;j++)x.fillRect(0,j*16,w,2)},[3.5,2]);
 const roofM=new THREE.MeshStandardMaterial({map:tileT,roughness:.85}),eave=std(0xf3e6c8,.8),lanS=[new THREE.MeshBasicMaterial({color:0xff5a3c}),new THREE.MeshBasicMaterial({color:0xffc23a})],bloomM=[0xe0408a,0xf06aa8,0xd12f72].map(c=>std(c,.9)),leafM=std(0x3f8a3a,.9);
 const walls=[0xf0c04a,0xe9b23c,0xf2cf6a,0xe5a83a,0xd9b45a,0xf4c95c],roof=std(0x5a2a22,.9),winM=new THREE.MeshBasicMaterial({color:0xffc56b}),wins=[];
 // dãy nhà: cuối sân và hai bên
 // chi tiết mặt tiền: cửa hàng sáng đèn, biển hiệu, mái hiên, ban công
 const SHOPS=['Phở','Cà phê','Bánh mì','Trà đá','Tạp hóa','Kem','Nhà sách','Hoa tươi','Bún chả','Chè','Áo dài','Đèn lồng'],signCols=[['#c62828','#ffe082'],['#1f4e8c','#ffffff'],['#f5b301','#5a2a22'],['#2e7d32','#fff8e1'],['#6a1b9a','#ffe082']];
 const shopM=new THREE.MeshBasicMaterial({color:0xffb867}),doorM=std(0x4a2c1a,.8),awnCols=[0xc62828,0x2e7d32,0x1f4e8c,0xf5b301],rail=std(0x2a1c14,.6,.3);
 const deco=(x,z,w,h,ry,nx,nz,tx,tz,i)=>{const fx=x+nx*.04,fz=z+nz*.04;
  if(i%3!==2){plane(g,w*.62,2.2,shopM,fx,1.2,fz,ry);const sc=signCols[i%signCols.length];plane(g,w*.8,.7,new THREE.MeshBasicMaterial({map:textTex(SHOPS[i%SHOPS.length],sc[0],sc[1])}),x+nx*.08,2.85,z+nz*.08,ry)}
  else plane(g,1.1,2.2,doorM,fx,1.1,fz,ry);
  box(g,w-.1,.16,.22,std(0xf6ead2,.8),x+nx*.08,3.35,z+nz*.08,ry);box(g,w+.1,.22,.35,std(0xf6ead2,.8),x+nx*.1,h-.1,z+nz*.1,ry);box(g,w-.1,.5,.06,std(0x5a4236,.9),x+nx*.03,.25,z+nz*.03,ry);
  const aw=box(g,w*.85,.06,1.1,std(awnCols[i%4],.8),x+nx*.55,2.45,z+nz*.55,ry);aw.rotation.x=0;aw.rotateX(.28);
  if(h>6){box(g,w*.7,.1,.7,rail,x+nx*.35,4.15,z+nz*.35,ry);box(g,w*.7,.5,.04,rail,x+nx*.7,4.45,z+nz*.7,ry);
   for(let k=0;k<5;k++){const p=new THREE.Mesh(new THREE.SphereGeometry(.18,8,6),std(0x3f9a4a,1));p.position.set(x+nx*.5+tx*(k-2)*w*.15,4.35,z+nz*.5+tz*(k-2)*w*.15);g.add(p)}}};
 // mặt tiền nhà phố vẽ bằng Gemini (anh Trung gửi 13/12): site/san/pho-mat-tien.jpg; 3 tông màu khác nhau để dãy nhà không lặp
 const facT=new THREE.TextureLoader().load('san/pho-mat-tien.jpg');facT.colorSpace=THREE.SRGBColorSpace;facT.anisotropy=4;
 const facadeM=[0xffffff,0xffe2c2,0xf4f0d8].map(c=>new THREE.MeshStandardMaterial({map:facT,color:c,roughness:.9,emissive:0x3a2410,emissiveMap:facT,emissiveIntensity:.55}));
 // dãy nhà: mặt tiền (trục +z của nhà) quay vào sân; t = hướng dọc dãy, n = hướng vào sân
 const row=(cx,cz,len,ry,seed)=>{const tx=Math.cos(ry),tz=-Math.sin(ry),nx=Math.sin(ry),nz=Math.cos(ry),d=6;let u=-len/2,i=seed;
  while(u<len/2){const w=3.6+(i%3)*.8,h=5.6+((i*5)%3)*1.0,cu=u+w/2,x=cx+tx*cu,z=cz+tz*cu;
   box(g,w-.1,h,d,std(walls[i%walls.length],.9),x-nx*d/2,h/2,z-nz*d/2,ry);plane(g,w-.1,h,facadeM[i%facadeM.length],x+nx*.02,h/2,z+nz*.02,ry);
   // mái ngói hai mái, chìa ra trước mặt tiền
   for(const sgn of[1,-1]){
    const rf=box(g,w+.5,.14,d*.62,roofM,x-nx*(sgn>0?d*.22:d*.78),h+.85,z-nz*(sgn>0?d*.22:d*.78),ry);rf.rotateX(sgn*.52)}
   box(g,w+.5,.18,.18,eave,x+nx*.55,h+.08,z+nz*.55,ry);box(g,w+.3,.25,.12,std(0x6e2a1c,.8),x-nx*d/2,h+1.75,z-nz*d/2,ry);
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
 const pole=std(0x6b4a2a,.8),lan=[new THREE.MeshBasicMaterial({color:0xff4a3a}),new THREE.MeshBasicMaterial({color:0xffb52e}),new THREE.MeshBasicMaterial({color:0xff7a2e})];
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
 // ghế nhựa đẩu kiểu quán trà đá (mặt vuông bo góc, thân loe, lỗ cầm giữa mặt), bàn nhôm thấp có cốc trà, ấm và đĩa hạt dưa
 {const cols=[0xd32f2f,0x1e88e5,0xd32f2f,0xfbc02d],tab=std(0xb8bec6,.35,.6),stG=new THREE.CylinderGeometry(.16,.2,.28,4,1);stG.rotateY(Math.PI/4);
  const holeM=std(0x15171c,.9),teaM=std(0xc98b2f,.3),potM=std(0xf2efe6,.4),seedM=std(0x3a2a20,.9);let i=0;
  const stool=(x,z,col)=>{const m=std(col,.45),b=new THREE.Mesh(stG,m);b.position.set(x,.14,z);g.add(b);rbox(g,.34,.035,.34,.014,m,x,.29,z);box(g,.11,.006,.035,holeM,x,.31,z)};
  for(const s of[-1,1])for(let z=-8;z<=4;z+=3.2){const bx=s*(W/2+6.6);
   rbox(g,.66,.03,.66,.03,tab,bx,.44,z);for(const a of[-1,1])for(const c of[-1,1])rod(g,[bx+a*.27,0,z+c*.27],[bx+a*.29,.43,z+c*.29],.014,tab);rod(g,[bx-.28,.14,z],[bx+.28,.14,z],.01,tab);
   for(const[a,c]of[[-.16,-.12],[.14,-.16],[.18,.12]]){const t=new THREE.Mesh(new THREE.CylinderGeometry(.032,.026,.085,8),teaM);t.position.set(bx+a,.5,z+c);g.add(t)}
   const pot=new THREE.Mesh(new THREE.SphereGeometry(.075,10,8),potM);pot.scale.y=.85;pot.position.set(bx-.05,.52,z+.12);g.add(pot);rod(g,[bx+.01,.52,z+.12],[bx+.1,.57,z+.12],.012,potM);
   const pl=new THREE.Mesh(new THREE.CylinderGeometry(.1,.08,.02,12),potM);pl.position.set(bx+.05,.47,z-.02);g.add(pl);const sd=new THREE.Mesh(new THREE.SphereGeometry(.07,8,4,0,Math.PI*2,0,Math.PI/2),seedM);sd.scale.y=.35;sd.position.set(bx+.05,.48,z-.02);g.add(sd);
   for(const[a,b]of[[-.7,0],[.7,0],[0,.75]]){stool(bx+a,z+b,cols[(i++)%4]);if((i*7)%3!==0)person(g,bx+a,z+b,[0xffffff,0x2f6fb8,0xe4572e,0x22a06b,0xf5b301][i%5],true,i,-.05)}}}
 // ghế trọng tài cạnh cột lưới, ghế chờ có giỏ bóng
 refChair(g,W/2+1.6,.6,-Math.PI/2,{fr:0x4a2c1a,met:0,seat:0xc62828,ump:0xf5f0e6,cap:0xc62828});
 courtside(g,W/2+3.9,3.4,-Math.PI/2);
 // cột điện gỗ phía xa
 for(const x of[-9,9]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.12,.15,10,8),std(0x4a3626,.9));p.position.set(x,5,-(L/2+10.5));g.add(p);box(g,1.6,.1,.1,std(0x4a3626,.9),x,9.4,-(L/2+10.5))}
 // xe máy dựng ở góc phố
 {const mc=[0xc62828,0x1e88e5,0xeeeeee,0x212121,0x2e7d32];for(let k=0;k<6;k++)moto(g,-(W/2+10)+k*.9,-(L/2+8.5),.25,mc[k%5]);for(let k=0;k<5;k++)moto(g,(W/2+7)+k*.9,-(L/2+8.5),-.25,mc[(k+2)%5])}
 // xe đẩy bán hàng rong
 {const cg=new THREE.Group();cg.position.set(W/2+10.5,0,2);cg.rotation.y=-Math.PI/2;g.add(cg);box(cg,1.6,.9,.8,std(0x8d6e63,.8),0,.75,0);box(cg,1.9,.08,1,std(0xc62828,.8),0,2,0);for(const u of[-.8,.8])box(cg,.05,1.1,.05,rail,u,1.45,.4);
  for(const u of[-.6,.6]){const w=new THREE.Mesh(new THREE.TorusGeometry(.25,.05,6,14),rail);w.position.set(u,.25,.42);cg.add(w)}plane(cg,1.2,.36,new THREE.MeshBasicMaterial({map:textTex('Bắp nướng','#c62828','#ffe082')}),0,1.7,.41);person(g,W/2+9.6,2,0x795548,false,2)}
 // dây điện vắt giữa các mái
 {const wl=new THREE.LineBasicMaterial({color:0x111111});for(let k=0;k<3;k++){const pts=[];for(let t=0;t<=20;t++){const x=-30+t*3;pts.push(new THREE.Vector3(x,9+k*.4-Math.sin(t/20*Math.PI)*.8,-(L/2+11.5)))}g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),wl))}}
 return{g,skyImg:'san/troi-dem.jpg',sky:[[0,'#0a1230'],[.42,'#1d2350'],[.5,'#3b2f5c'],[1,'#3b2f5c']],fog:[0x2a2448,30,120],hemi:[0xb8b0e8,0x6a4430,1.05],sun:[0xffd9a8,2.4,3,15,6],ground:0xffffff,gtex:'brick',surr:0x8a3a32,court:0x1b8577,kit:0x3aa596,exp:1.18}};

// ---- Cipu (mã ciputra): khu đô thị ngoài trời, hàng cây, biệt thự, nhà cao tầng ở xa ----
VEN.ciputra=()=>{const g=new THREE.Group();
 chainFence(g,'#1c2226',0x1c2226,1.9);
 // đường nội khu và vỉa hè quanh sân
 const road=new THREE.Mesh(new THREE.PlaneGeometry(120,6),std(0x5d6168,.95));road.rotation.x=-Math.PI/2;road.position.set(0,.004,-(L/2+9));g.add(road);
 // hàng cây tán tròn được cắt tỉa hai bên đường
 for(let x=-36;x<=36;x+=9){leafyTree(g,x+4.5,-(L/2+7.4),.78,(x/9+9)|0);leafyTree(g,x,-(L/2+12.2),.72,(x/9+12)|0)}
 for(let z=-10;z<=14;z+=8)for(const s of[-1,1])leafyTree(g,s*(W/2+11.5),z,.85,(z/4+s+5)|0);
 // biệt thự trắng mái xám sau hàng cây
 const vw=std(0xf4f1ea,.8),vr=std(0x4a525c,.7),glass=new THREE.MeshStandardMaterial({color:0x7fb2d6,roughness:.15,metalness:.3}),wins=[];
 // mặt tiền biệt thự vẽ bằng Gemini (anh Trung gửi 13/12): site/san/biet-thu-mat-tien.jpg dán lên khối nhà 14 x 6,2 m, mái dốc bốn phía màu xám đậm
 const vT=new THREE.TextureLoader().load('san/biet-thu-mat-tien.jpg');vT.colorSpace=THREE.SRGBColorSpace;vT.anisotropy=4;
 const vFront=new THREE.MeshStandardMaterial({map:vT,roughness:.8,emissive:0x3a3020,emissiveMap:vT,emissiveIntensity:.25});
 const villa=(x,z,ry)=>{const v=new THREE.Group();v.position.set(x,0,z);v.rotation.y=ry;g.add(v);const VW=14,VH=6.2,VD=8;
  box(v,VW,VH,VD,vw,0,VH/2,0);plane(v,VW,VH,vFront,0,VH/2,VD/2+.02);box(v,VW+.6,.3,VD+.6,std(0x2b2f36,.6),0,VH+.1,0);
  const r=new THREE.Mesh(new THREE.CylinderGeometry(.01,(VW/2+.3)*Math.SQRT2,2.8,4,1),vr);r.rotation.y=Math.PI/4;r.scale.set(1,1,(VD/2+.3)/(VW/2+.3));r.position.set(0,VH+1.65,0);v.add(r)};


 for(const x of[-30,-15,0,15,30])villa(x,-(L/2+21),0);
 villa(-(W/2+19),-4,Math.PI/2);villa(-(W/2+19),12,Math.PI/2);villa(W/2+19,-4,-Math.PI/2);villa(W/2+19,12,-Math.PI/2);
 // nhà cao tầng ở xa (sương làm mờ)
 // mặt tòa nhà cao tầng vẽ bằng Gemini (anh Trung gửi 13/12): site/san/thap-mat-tien.jpg, một ô ảnh = 4 tầng, rộng khoảng 12 m
 const twT=new THREE.TextureLoader().load('san/thap-mat-tien.jpg');twT.colorSpace=THREE.SRGBColorSpace;twT.wrapS=twT.wrapT=THREE.RepeatWrapping;
 for(let i=0;i<4;i++){const h=26+((i*7)%3)*8,w=8+(i%2)*2,x=[-26,-14,6,44][i],z=-58-((i*3)%3)*6;const t=twT.clone();t.repeat.set(w/12,h/12);t.needsUpdate=true;
  box(g,w,h,w,new THREE.MeshStandardMaterial({map:t,roughness:.7,color:[0xffffff,0xf2f5fa,0xfafafa,0xeef2f8][i]}),x,h/2,z);box(g,w+.4,.6,w+.4,std(0xa8b4c2,.6),x,h+.3,z);box(g,w*.5,1.6,w*.5,std(0x8ea2b8,.5,.3),x,h+1.4,z)}
 // cột đèn đường
 const lp=std(0x1d2026,.5,.5),lg=new THREE.MeshBasicMaterial({color:0xfff4d6});for(let x=-27;x<=27;x+=9){const p=new THREE.Mesh(new THREE.CylinderGeometry(.06,.11,3.6,8),lp);p.position.set(x,1.8,-(L/2+8.3));g.add(p);const hd=new THREE.Mesh(new THREE.CylinderGeometry(.22,.14,.5,6),lg);hd.position.set(x,3.85,-(L/2+8.3));g.add(hd);const cap=new THREE.Mesh(new THREE.ConeGeometry(.3,.25,6),lp);cap.position.set(x,4.22,-(L/2+8.3));g.add(cap)}
 // hàng rào cây xén thấp ngoài hàng rào lưới, bồn hoa
 {const hT=cTex(128,128,(x,w,h)=>{x.fillStyle='#2f7d3a';x.fillRect(0,0,w,h);for(let i=0;i<900;i++){const v=(i*9301+49297)%233280/233280,u=(i*4561+1237)%1000/1000;x.fillStyle=['#256b30','#3b9146','#1f5f2a','#47a052'][i%4];x.beginPath();x.ellipse(v*w,u*h,3+(i%3),2,(i%7),0,7);x.fill()}},[1,1]),hg=new THREE.MeshStandardMaterial({map:hT,roughness:1});rbox(g,W+12,1.3,.9,.3,hg,0,.65,-(L/2+4.8));for(const s of[-1,1])rbox(g,.9,1.3,L+8,.3,hg,s*(W/2+5.8),.65,0);
  const fl=[0xe4572e,0xf5b301,0xffffff,0xd946ef,0xff8fab],fg=new THREE.SphereGeometry(.13,6,5);let i=0;
  for(const s of[-1,1])for(let z=-L/2;z<=L/2;z+=.45){const m=new THREE.Mesh(fg,std(fl[(i++)%5],.8));m.position.set(s*(W/2+6.35),.18,z+((i*7)%3)*.1);g.add(m)}
  for(let x=-W/2-5;x<=W/2+5;x+=.45){const m=new THREE.Mesh(fg,std(fl[(i++)%5],.8));m.position.set(x,.18,-(L/2+5.35));g.add(m)}}
 // ghế đá công viên và người đi dạo, trẻ con chơi
 for(const s of[-1,1])for(const z of[-6,1,7]){const b=new THREE.Group();b.position.set(s*(W/2+7.3),0,z);b.rotation.y=s<0?Math.PI/2:-Math.PI/2;g.add(b);box(b,1.8,.08,.5,std(0xb0a89a,.9),0,.45,0);box(b,1.8,.4,.06,std(0xb0a89a,.9),0,.75,-.24);for(const u of[-.7,.7])box(b,.12,.45,.45,std(0x8a8378,.9),u,.22,0)}
 person(g,-(W/2+7.3),-6.2,0xe4572e,true,0);person(g,-(W/2+7.3),-5.6,0x2f6fb8,true,1);person(g,W/2+7.3,1,0xf5b301,true,2);
 person(g,-8,-(L/2+9.5),0xffffff,false,3);person(g,-7.4,-(L/2+9.3),0xd946ef,false,0);person(g,12,-(L/2+8.8),0x22a06b,false,1);
 courtside(g,W/2+3.9,2.2,-Math.PI/2);refChair(g,-(W/2+1.6),.6,Math.PI/2,{fr:0xf4f4f2,met:.3,seat:0x3a3f8f,umb:0x1f3b63,umb2:0xffffff,ump:0xffffff,cap:0x1f3b63});
 // xe hơi đỗ bên đường
 {const cc=[0xffffff,0x1d1f33,0xc62828,0x9aa4b4,0x2f6fb8];[-20,-11,9,18,27].forEach((x,k)=>car(g,x,-(L/2+10.6),Math.PI/2,cc[k]))}
 // mây
 // vỉa hè, cổng, tường rào thấp và cây cảnh cho biệt thự
 {const sw=std(0xd8d2c4,.9);const walk=new THREE.Mesh(new THREE.PlaneGeometry(120,2),sw);walk.rotation.x=-Math.PI/2;walk.position.set(0,.006,-(L/2+13.2));g.add(walk);
  const wl=std(0xf4f1ea,.8),gate=std(0x2b2f36,.5,.5);for(const x of[-30,-15,0,15,30]){box(g,4,1,.2,wl,x-3.2,.5,-(L/2+15));box(g,4,1,.2,wl,x+3.2,.5,-(L/2+15));box(g,2.4,1.5,.08,gate,x,.75,-(L/2+15));
   const pt=new THREE.Mesh(new THREE.CylinderGeometry(.35,.28,.6,12),std(0x8d6e63,.8));pt.position.set(x+1.6,.3,-(L/2+14.3));g.add(pt);const pl=new THREE.Mesh(new THREE.ConeGeometry(.45,1.4,10),std(0x2e7d32,1));pl.position.set(x+1.6,1.2,-(L/2+14.3));g.add(pl)}}
 // đèn đường sáng
 
 return{g,skyImg:'san/troi-ngay.jpg',sky:[[0,'#2f86e0'],[.44,'#a8d8f8'],[.52,'#f1f8ff'],[1,'#f1f8ff']],fog:[0xe4f0fa,45,150],hemi:[0xffffff,0x6f9a6a,1.15],sun:[0xfff1d8,2.7,-7,15,8],ground:0xffffff,gtex:'grass',surr:0x3c8655,court:0x5656b4,kit:0x8b8bd8,exp:1.05}};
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
const skyMat=new THREE.MeshBasicMaterial({side:THREE.BackSide,fog:false,toneMapped:false}),skyGeoG=new THREE.SphereGeometry(150,48,24),skyMesh=new THREE.Mesh(skyGeoG,skyMat);skyMesh.rotation.y=Math.PI/2;scene.add(skyMesh);
// ảnh trời 2:1 (Gemini): ép dải mây xuống gần chân trời để camera trong trận thấy được (dòng 68% ảnh = chân trời, 22% = 50° cao); đường nối hai mép nằm sau camera
const skyGeoI=(()=>{const g=new THREE.SphereGeometry(150,48,48),P=g.attributes.position,U=g.attributes.uv;for(let i=0;i<P.count;i++){const e=Math.asin(Math.max(-1,Math.min(1,P.getY(i)/150)))*180/Math.PI;const t=e>=50?.22*(90-e)/40:e>=0?.68-.46*e/50:Math.min(1,.68+.32*(-e)/30);U.setY(i,1-t)}return g})();
const skyImgs={};function skyImgTex(src,v){if(skyImgs[src])return skyImgs[src];const t=new THREE.TextureLoader().load(src,()=>{if(venue&&VEN[venue].built===v)skyMat.needsUpdate=true});t.colorSpace=THREE.SRGBColorSpace;t.wrapT=THREE.ClampToEdgeWrapping;t.anisotropy=4;return skyImgs[src]=t}
const hemiL=new THREE.HemisphereLight(0xffffff,0x5f8f6a,1.1);scene.add(hemiL);
function setVenue(k){if(!VEN[k])k='park';if(k===venue)return;
 for(const key in VEN)if(VEN[key].built)VEN[key].built.g.visible=false;
 const v=VEN[k].built||(VEN[k].built=VEN[k]());if(!v.baked){v.baked=true;bakeStatic(v.g)}if(!v.g.parent)scene.add(v.g);v.g.visible=true;venue=k;
 if(!v.skyT){const c=document.createElement('canvas');c.width=4;c.height=256;const x=c.getContext('2d'),gr=x.createLinearGradient(0,0,0,256);for(const[p,col]of v.sky)gr.addColorStop(p,col);x.fillStyle=gr;x.fillRect(0,0,4,256);v.skyT=new THREE.CanvasTexture(c);v.skyT.colorSpace=THREE.SRGBColorSpace}
 skyMat.map=v.skyImg?skyImgTex(v.skyImg,v):v.skyT;skyMesh.geometry=v.skyImg?skyGeoI:skyGeoG;skyMat.needsUpdate=true;
 scene.fog.color.setHex(v.fog[0]);scene.fog.near=v.fog[1];scene.fog.far=v.fog[2];
 hemiL.color.setHex(v.hemi[0]);hemiL.groundColor.setHex(v.hemi[1]);hemiL.intensity=v.hemi[2];
 sun.color.setHex(v.sun[0]);sun.intensity=v.sun[1];sun.position.set(v.sun[2],v.sun[3],v.sun[4]);
 if(v.gtex&&!v.gmap)v.gmap=groundTex[v.gtex]();ground.material.map=v.gmap||null;ground.material.roughness=v.rough||1;ground.material.needsUpdate=true;ground.material.color.setHex(v.ground);courtM.surr.visible=!v.surrHide;if(v.surr)courtM.surr.material.color.setHex(v.surr);courtM.court.material.color.setHex(v.court);courtM.kit.material.color.setHex(v.kit);
 R.toneMappingExposure=v.exp}
setVenue('park');
