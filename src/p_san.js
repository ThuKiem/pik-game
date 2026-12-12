// ---- sân đấu (bước 9): Công viên, Nhà thi đấu, Phố đèn lồng, Ciputra ----
// Mặt sân (kích thước, vạch, lưới) giữ nguyên ở mọi sân; chỉ đổi màu sân, trời, ánh sáng và cảnh xung quanh.
// Hàng rào / vách chắn luôn đặt ở x=±(W/2+5), z=-(L/2+4) vì bóng chết dừng ở đó (hàm fence()).
// "Ciputra" là tên thương hiệu thật: cần hỏi chủ thương hiệu hoặc đổi tên trước khi lên App Store / CH Play.
const VEN={},venSky=[];let venue='';
const COURTS_INFO={
 park:{name:'Công viên',ic:'🌳',sub:'Ngoài trời, nắng nhẹ'},
 hall:{name:'Nhà thi đấu',ic:'🏟️',sub:'Trong nhà, có khán đài'},
 lantern:{name:'Phố đèn lồng',ic:'🏮',sub:'Buổi tối, phố cổ'},
 ciputra:{name:'Ciputra',ic:'🏡',sub:'Khu đô thị, biệt thự'}};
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
function tree(g,x,z,s=1,cols=[0x4fae4a,0x3d9a44,0x63bf58],i=0){const t=new THREE.Mesh(new THREE.CylinderGeometry(.18*s,.25*s,2*s,8),std(0x6b4a2a,1));t.position.set(x,s,z);g.add(t);const c=new THREE.Mesh(new THREE.IcosahedronGeometry((1.6+(i%3)*.4)*s,1),std(cols[i%cols.length],1));c.position.set(x,3.1*s,z);c.castShadow=true;g.add(c)}
// cửa sổ: một InstancedMesh cho cả cảnh
function windows(g,list,mat,w=.7,h=.9){const im=new THREE.InstancedMesh(new THREE.PlaneGeometry(w,h),mat,list.length),o=new THREE.Object3D();list.forEach(([x,y,z,ry],i)=>{o.position.set(x,y,z);o.rotation.set(0,ry,0);o.updateMatrix();im.setMatrixAt(i,o.matrix)});g.add(im);return im}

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
 const step=std(0x9aa4b4,.8),seatCols=[0xe4572e,0x2f6fb8,0xf5b301,0x22a06b,0xffffff,0x8b5cf6,0x1d1f33],fans=[];
 const stand=(cx,cz,len,ry,rows)=>{for(let r=0;r<rows;r++){const d=1.1,h=.55,off=r*d;const lx=cx+Math.sin(ry)*off,lz=cz+Math.cos(ry)*off;box(g,len,h*(r+1),d,step,lx,h*(r+1)/2,lz,ry);
   for(let s=0;s<len/.75-1;s++){if(((s*7+r*13)%10)<3)continue;const u=-len/2+.6+s*.75;fans.push([lx+Math.cos(ry)*u,h*(r+1)+.42,lz-Math.sin(ry)*u,(s*5+r*3)%seatCols.length])}}};
 stand(-(W/2+8.5),0,L+6,-Math.PI/2,6);stand(W/2+8.5,0,L+6,Math.PI/2,6);stand(0,-(L/2+8),W+14,Math.PI,5);
 {const geo=new THREE.CapsuleGeometry(.2,.35,3,8),cnt=fans.length,im=new THREE.InstancedMesh(geo,std(0xffffff,.8),cnt),hd=new THREE.InstancedMesh(new THREE.SphereGeometry(.15,10,8),std(0xe0b48c,.8),cnt),o=new THREE.Object3D(),c=new THREE.Color();
  fans.forEach(([x,y,z,k],i)=>{o.position.set(x,y,z);o.updateMatrix();im.setMatrixAt(i,o.matrix);c.setHex(seatCols[k]);im.setColorAt(i,c);o.position.y+=.42;o.updateMatrix();hd.setMatrixAt(i,o.matrix);c.setHex([0xe0b48c,0xc68e62,0x8d5a3b,0xf1cfa8][i%4]);hd.setColorAt(i,c)});
  g.add(im,hd);g.userData.fans=[im,hd,fans]}
 return{g,sky:[[0,'#cfd6e0'],[1,'#cfd6e0']],fog:[0xd6dce6,35,90],hemi:[0xffffff,0x9a7a5a,1.25],sun:[0xffffff,2.2,2,16,5],ground:0xc8955a,surr:0xb9844c,court:0x2b63a8,kit:0x3473bd,exp:1.0}};

// ---- Phố đèn lồng: buổi tối, dãy nhà phố cổ, dây đèn lồng, mặt đường lát gạch ----
VEN.lantern=()=>{const g=new THREE.Group();
 chainFence(g,'#2a1c14',0x2a1c14,2.2);
 const walls=[0xf2c14e,0xe8a33d,0xd9774b,0xf0d48a,0xc9a26b,0xe5b15f],roof=std(0x5a2a22,.9),winM=new THREE.MeshBasicMaterial({color:0xffc56b}),wins=[];
 // dãy nhà: cuối sân và hai bên
 const row=(cx,cz,len,ry,seed)=>{let u=-len/2;let i=seed;while(u<len/2){const w=3.4+(i%3)*.8,h=6+((i*5)%4)*1.6,d=6;const cu=u+w/2,x=cx+Math.cos(ry)*cu,z=cz-Math.sin(ry)*cu;
   const b=box(g,w-.1,h,d,std(walls[i%walls.length],.9),x+Math.sin(ry)*d/2,h/2,z+Math.cos(ry)*d/2,ry);
   // mái ngói chéo
   const rf=new THREE.Mesh(new THREE.CylinderGeometry(.01,d*.62,1.6,4,1),roof);rf.scale.set(w/d*1.35,1,1);rf.rotation.y=ry+Math.PI/4;rf.position.set(x+Math.sin(ry)*d/2,h+.8,z+Math.cos(ry)*d/2);g.add(rf);
   for(let fy=1.6;fy<h-1;fy+=2.4)for(const fu of[-w/4,w/4])if(((i+fy*3+fu)|0)%4!==0)wins.push([x+Math.cos(ry)*fu-Math.sin(ry)*.02,fy,z-Math.sin(ry)*fu-Math.cos(ry)*.02,ry]);
   u+=w;i++}};
 row(0,-(L/2+11),46,0,0);row(-(W/2+12),0,46,-Math.PI/2,2);row(W/2+12,0,46,Math.PI/2,4);
 // mặt trước nhà quay vào sân: cửa sổ nằm ở mặt gần sân
 windows(g,wins.map(([x,y,z,ry])=>[x,y,z,ry+Math.PI]),winM,.8,1.1);
 // cột đèn và dây đèn lồng nối giữa các cột (quanh sân, không vắt ngang trên sân)
 const pole=std(0x2a1c14,.6,.3),lan=[new THREE.MeshBasicMaterial({color:0xff4a3a}),new THREE.MeshBasicMaterial({color:0xffb52e})],geo=new THREE.SphereGeometry(.28,12,10);
 const pts=[[-W/2-7.5,-L/2-7.5],[-W/2-7.5,-2],[-W/2-7.5,6],[W/2+7.5,6],[W/2+7.5,-2],[W/2+7.5,-L/2-7.5]],PH=6.5;
 for(const[x,z]of pts){const p=new THREE.Mesh(new THREE.CylinderGeometry(.09,.12,PH,8),pole);p.position.set(x,PH/2,z);g.add(p)}
 const glow=new THREE.SpriteMaterial({map:glowTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
 const wire=(a,b)=>{const n=14,line=[];for(let k=0;k<=n;k++){const t=k/n,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,y=PH-.2-Math.sin(t*Math.PI)*1.4;line.push(new THREE.Vector3(x,y,z));
   if(k>0&&k<n){const l=new THREE.Mesh(geo,lan[k%2]);l.scale.y=1.25;l.position.set(x,y-.4,z);g.add(l);const s=new THREE.Sprite(glow);s.scale.set(1.6,1.6,1);s.position.copy(l.position);g.add(s)}}
  g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(line),new THREE.LineBasicMaterial({color:0x1a120c})))};
 for(let k=0;k<pts.length-1;k++)wire(pts[k],pts[k+1]);
 // dây đèn ngang phố phía xa, cao hơn hẳn đường bóng
 wire([-W/2-12,-L/2-10],[W/2+12,-L/2-10]);
 // trăng
 const moon=new THREE.Mesh(new THREE.CircleGeometry(4,32),new THREE.MeshBasicMaterial({color:0xfff2c4,fog:false}));moon.position.set(-30,48,-110);moon.lookAt(0,0,0);g.add(moon);
 return{g,sky:[[0,'#0a1230'],[.42,'#1d2350'],[.5,'#3b2f5c'],[1,'#3b2f5c']],fog:[0x2a2448,30,120],hemi:[0x8a8ad0,0x3a2a20,.75],sun:[0xffd9a8,2.1,3,15,6],ground:0x5b4e4a,surr:0x8a3e2e,court:0x1d7a72,kit:0x23918a,exp:1.1}};

// ---- Ciputra: khu đô thị ngoài trời, hàng cây, biệt thự, nhà cao tầng ở xa ----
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
  for(const wx of[-3,0,3])box(v,1.6,1.8,.06,glass,wx,1.7,3.52);for(const wx of[-2.8,-.6,1.6])box(v,1.4,1.6,.06,glass,wx,4.8,2.62);
  box(v,9,.12,1.2,vw,0,3.1,4.1);};
 for(const x of[-24,-12,0,12,24])villa(x,-(L/2+20),0);
 villa(-(W/2+18),-2,Math.PI/2);villa(-(W/2+18),12,Math.PI/2);villa(W/2+18,-2,-Math.PI/2);villa(W/2+18,12,-Math.PI/2);
 // nhà cao tầng ở xa (sương làm mờ)
 const tw=[std(0xb9c6d4,.6,.2),std(0xa7b7c8,.6,.2),std(0xc9d3dd,.6,.2)];
 for(let i=0;i<9;i++){const h=22+((i*7)%5)*7,w=7+(i%3)*2,x=-56+i*14,z=-78-((i*3)%4)*6;const t=box(g,w,h,w,tw[i%3],x,h/2,z);
  for(let y=3;y<h-1;y+=3)box(g,w+.05,.25,w+.05,std(0x8ea2b8,.5,.3),x,y,z)}
 // cột đèn đường
 const lp=std(0x2b2f36,.5,.5);for(let x=-30;x<=30;x+=10){const p=new THREE.Mesh(new THREE.CylinderGeometry(.07,.09,5,8),lp);p.position.set(x,2.5,-(L/2+7.6));g.add(p);box(g,.9,.12,.25,lp,x+.35,5,-(L/2+7.6))}
 return{g,sky:[[0,'#2f86e0'],[.44,'#a8d8f8'],[.52,'#f1f8ff'],[1,'#f1f8ff']],fog:[0xe4f0fa,45,150],hemi:[0xffffff,0x6f9a6a,1.15],sun:[0xfff1d8,2.7,-7,15,8],ground:0x7cc46a,surr:0x2f7d4f,court:0x4659b8,kit:0x5469c8,exp:1.05}};
}

// trời dùng chung, đổi màu theo sân
const skyMat=new THREE.MeshBasicMaterial({side:THREE.BackSide,fog:false}),skyMesh=new THREE.Mesh(new THREE.SphereGeometry(150,32,16),skyMat);scene.add(skyMesh);
const hemiL=new THREE.HemisphereLight(0xffffff,0x5f8f6a,1.1);scene.add(hemiL);
function setVenue(k){if(!VEN[k])k='park';if(k===venue)return;
 for(const key in VEN)if(VEN[key].built)VEN[key].built.g.visible=false;
 const v=VEN[k].built||(VEN[k].built=VEN[k]());if(!v.g.parent)scene.add(v.g);v.g.visible=true;venue=k;
 if(!v.skyT){const c=document.createElement('canvas');c.width=4;c.height=256;const x=c.getContext('2d'),gr=x.createLinearGradient(0,0,0,256);for(const[p,col]of v.sky)gr.addColorStop(p,col);x.fillStyle=gr;x.fillRect(0,0,4,256);v.skyT=new THREE.CanvasTexture(c);v.skyT.colorSpace=THREE.SRGBColorSpace}
 skyMat.map=v.skyT;skyMat.needsUpdate=true;
 scene.fog.color.setHex(v.fog[0]);scene.fog.near=v.fog[1];scene.fog.far=v.fog[2];
 hemiL.color.setHex(v.hemi[0]);hemiL.groundColor.setHex(v.hemi[1]);hemiL.intensity=v.hemi[2];
 sun.color.setHex(v.sun[0]);sun.intensity=v.sun[1];sun.position.set(v.sun[2],v.sun[3],v.sun[4]);
 ground.material.color.setHex(v.ground);courtM.surr.material.color.setHex(v.surr);courtM.court.material.color.setHex(v.court);courtM.kit.material.color.setHex(v.kit);
 R.toneMappingExposure=v.exp}
