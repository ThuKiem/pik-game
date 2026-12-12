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
function person(g,x,z,col,sit=false,i=0,y0=0){const p=new THREE.Group();p.position.set(x,y0,z);g.add(p);const h=sit?.55:1;
 const b=new THREE.Mesh(new THREE.CapsuleGeometry(.2,.45,3,8),std(col,.8));b.position.y=h*.3+.55;p.add(b);
 const hd=new THREE.Mesh(new THREE.SphereGeometry(.15,10,8),std(skinCols[i%4],.8));hd.position.y=h*.3+1.02;p.add(hd);
 const hair=new THREE.Mesh(new THREE.SphereGeometry(.155,10,6,0,Math.PI*2,0,Math.PI/2),std(0x1d1a18,.9));hair.position.y=h*.3+1.04;p.add(hair);
 if(!sit)for(const s of[-1,1]){const l=new THREE.Mesh(new THREE.CapsuleGeometry(.08,.45,3,6),std(0x2a3346,.8));l.position.set(s*.1,.3,0);p.add(l)}return p}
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
function cloud(g,x,y,z,s){const m=new THREE.MeshBasicMaterial({color:0xffffff,fog:false,transparent:true,opacity:.92}),c=new THREE.Group();c.position.set(x,y,z);c.scale.setScalar(s);c.lookAt(0,y,0);g.add(c);
 for(const[a,b,r]of[[0,0,3],[2.8,-.6,2.2],[-2.9,-.7,2.3],[1.2,1.4,2.2],[-1.3,1.1,2]]){const p=new THREE.Mesh(new THREE.CircleGeometry(r,20),m);p.position.set(a,b,0);c.add(p)}return c}
// vân mặt đất
const groundTex={
 wood:()=>cTex(256,256,(x,w,h)=>{for(let i=0;i<16;i++){const v=200+((i*37)%30);x.fillStyle=`rgb(${v},${v*.72|0},${v*.45|0})`;x.fillRect(0,i*16,w,16);x.fillStyle='rgba(90,55,25,.35)';x.fillRect(0,i*16,w,1.5);const o=(i*97)%w;x.fillRect(o,i*16,1.5,16);x.fillRect((o+128)%w,i*16,1.5,16)}},[60,60]),
 brick:()=>cTex(128,128,(x,w,h)=>{x.fillStyle='#3a3036';x.fillRect(0,0,w,h);for(let r=0;r<8;r++)for(let c=0;c<4;c++){const v=72+((r*5+c*11)%5)*7;x.fillStyle=`rgb(${v+10},${v-4},${v})`;x.fillRect(c*32+(r%2)*16+1,r*16+1,30,14)}},[90,90]),
 grass:()=>cTex(64,64,(x,w,h)=>{x.fillStyle='#8fd27a';x.fillRect(0,0,w,h);x.fillStyle='#7cc46a';x.fillRect(0,0,w/2,h)},[50,1])};
