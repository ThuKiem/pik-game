// Công viên · đơn vị mét, gốc ở giữa lưới. Không dùng bộ số ngẫu nhiên của trận.
export function parkArt(T, { W, L, box, std, cheer }) {
  let seed = 67331;
  const rand = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
  const g = new T.Group();
  const ink = color => new T.MeshBasicMaterial({ color });
  function surface(w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    return canvas.getContext('2d');
  }
  function texture(x) {
    const map = new T.CanvasTexture(x.canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 8;
    return map;
  }
  function oval(x, a, b, w, h, color, angle = 0) {
    x.fillStyle = color;
    x.beginPath();
    x.ellipse(a, b, w, h, angle, 0, 2 * Math.PI);
    x.fill();
  }
  // Vân hạt nhỏ và lớp màu loang của mặt sơn ngoài trời.
  function paint(w, h, base, green = false) {
    const x = surface(w, h);
    x.fillStyle = base;
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 1700; i++) {
      const r = rand() ** 3 * 36 + 1;
      oval(x, rand()*w, rand()*h, r*1.5, r, i%2 ? '#efedcc04' : '#172f5204');
    }
    const data = x.getImageData(0,0,w,h), pixels = data.data;
    for (let i = 0; i < pixels.length; i += 4) {
      const lum = (rand() + rand() - 1) * (green ? 24 : 17);
      for (let j = 0; j < 3; j++) pixels[i+j] += lum;
    }
    x.putImageData(data,0,0);
    return texture(x);
  }
  const court = paint(512,1024,'#427b96'), grass = paint(768,1024,'#648660',true);
  // Bóng đổ trên nền, chừa vùng thi đấu.
  const shade = surface(768,1024);
  shade.setTransform(768/20,0,0,1024/26,384,512);
  function shadow(x, z, w, d, opacity) {
    shade.save();
    shade.translate(x,z); shade.scale(w,d);
    const grad = shade.createRadialGradient(0,0,0,0,0,1);
    grad.addColorStop(0,'rgba(8,35,50,'+opacity+')');
    grad.addColorStop(1,'rgba(8,35,50,0)');
    shade.fillStyle = grad; shade.fillRect(-1,-1,2,2); shade.restore();
  }
  for (const side of [-1,1]) {
    for (let i=0;i<11;i++) {
      const x=side*(5.6+rand()*2), z=i*2.4-12;
      shadow(x,z,4,3,.25);
      for(let k=0;k<110;k++){
        const a=rand()*6.28,r=rand()*3.7;
        oval(shade,x+r*Math.cos(a),z+r*Math.sin(a),.08+rand()*.31,.04+rand()*.18,'#16344913',a);
      }
    }
  }
  shadow(0,11,12,4.4,.54);
  shadow(-2,-10,10,3,.24);
  for(let i=0;i<650;i++) oval(shade,rand()*14-7,8.4+rand()*3,.12+rand()*.36,.08+rand()*.22,'#0a2f4412',rand()*3);
  // Tán nhiều tầng: các chùm lá có viền sáng ở đỉnh và phía đón nắng.
  function foliage(palette) {
    const x=surface(512,384);
    for(let i=0;i<95;i++){
      const t=rand()*6.283, r=Math.sqrt(rand()), a=256+Math.cos(t)*r*188,b=200+Math.sin(t)*r*119;
      const size=32+rand()*30;
      const light=Math.max(0,Math.min(2,Math.floor((330-b)/120+rand()*.75)));
      for(let j=0;j<68;j++){
        const p=rand()*6.28,q=Math.sqrt(rand()),dx=Math.cos(p)*q,dy=Math.sin(p)*q;
        const tone=Math.max(0,Math.min(4,Math.floor(light-dy*.94-dx*.5+rand()*1.35)));
        oval(x,a+dx*size,b+dy*size*.84,5+rand()*10,3+rand()*7,palette[tone],p);
      }
    }
    return new T.MeshBasicMaterial({map:texture(x),alphaTest:.42,side:T.DoubleSide});
  }
  const leaves=[
    foliage(['#153e36','#235c46','#35815a','#659968','#a1cc65']),
    foliage(['#224b3a','#377246','#619545','#98ad6c','#cdd89b'])
  ];
  const bark=std(0x634831),twig=std(0x71573d);
  function branch(a,b,r,d,m){
    const delta=b.clone().sub(a);
    const o=new T.Mesh(new T.CylinderGeometry(d,r,delta.length(),7),m);
    o.position.copy(a).lerp(b,.5); o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
    g.add(o);
  }
  function crown(x,y,z,w,angle,m){
    const o=new T.Mesh(new T.PlaneGeometry(w,w*.75),m);
    o.position.set(x,y,z);o.rotation.set(-.18,angle,rand()*.36-.18);g.add(o);
  }
  function tree(x,z,s) {
    const root=new T.Vector3(x,0,z),fork=new T.Vector3(x+rand()*.65-.32,2.5*s,z);
    branch(root,fork,.34*s,.22*s,bark);
    for(let j=0;j<5;j++){
      const a=j*2.4+x, tip=fork.clone().add(new T.Vector3(Math.cos(a)*1.7,1.7+rand()*1.7,Math.sin(a)*1.6).multiplyScalar(s));
      const elbow=fork.clone().lerp(tip,.47);elbow.y-=.33*s;
      branch(fork,elbow,.16*s,.11*s,bark);branch(elbow,tip,.11*s,.04*s,twig);
      crown(tip.x,tip.y,tip.z,4.4*s,Math.sin(a)*.8,leaves[j%2]);
    }
    shadow(x,z,3,2,.55);
  }
  for(const sign of [-1,1]){
    for(let i=0;i<6;i++)tree(sign*((sign>0?16:12.6)+rand()*2),-14+4.3*i,.95+rand()*.53);
    for(let i=0;i<5;i++)tree(sign*(2.6+4*i),-16-rand()*4,.85+rand()*.64);
    for(let i=0;i<21;i++){
      crown(sign*(10+rand()*3),.8,-16+i*1.35,3.6,sign*1.1,leaves[i%2]);
      crown(i*1.8-18,1.2,-15+rand(),4,rand()*.5,leaves[i%2]);
    }
  }
  for(let i=0;i<15;i++) crown(i*2.5-17,3.6+rand(),-20,6,rand()*.4,leaves[i%2]);
  // Khán đài gỗ hai tầng. Để trống trục nhìn giữa sân.
  const wood=std(0x93704b),iron=std(0x304447);
  const fanMap=new T.TextureLoader().load('san/park-fans.webp');
  fanMap.colorSpace=T.SRGBColorSpace;fanMap.anisotropy=8;
  const seats=[0xdce3e7,0xb7c6cc].map(color=>new T.MeshBasicMaterial({
    map:fanMap,side:T.DoubleSide,alphaTest:.46,color
  }));
  // Mỗi phần tư ảnh là một nhóm riêng. Chừa lối đi, xếp lệch hàng sau.
  const people=[];
  function stand(x,z,ry,layout){
    const group=new T.Group();group.position.set(x,0,z);group.rotation.y=ry;g.add(group);
    const length=ry?7.6:5.6;
    shadow(x,z,ry?2:length*.76,ry?length*.76:2,.62);
    layout.forEach((arr,row)=>{
      const y=.48+row*.48, depth=-row*.94;
      box(group,length,.10,.49,wood,0,y,depth);
      box(group,length,.09,.91,iron,0,y-.43,depth+.23);
      for(const u of [-.45,0,.45])box(group,.08,y,.42,iron,u*length,y/2,depth);
      arr.forEach((id,i)=>{
        if(id<0)return;
        const h=1.54+rand()*.12;
        const geo=new T.PlaneGeometry(h*.75,h);
        const uv=geo.attributes.uv;
        for(let j=0;j<uv.count;j++)uv.setX(j,(id+(x<0?1-uv.getX(j):uv.getX(j)))/4);
        const pair=new T.Mesh(geo,seats[row]);
        pair.position.set(length*((i+.5)/arr.length-.5),y+.26,depth+.24);
        pair.rotation.order='YXZ';
        pair.rotation.set(-.22,-ry*.39+(rand()-.5)*.14,0);
        pair.userData.sway={ax:'z',ph:rand()*6.28,sp:1+rand(),amp:.009};
        group.add(pair);
        people.push([pair,y+.26,rand()*6.28]);
      });
    });
  }
  stand(-4.5,-L/2-5.12,0,[[0,1,3,2],[2,-1,0]]);
  stand(4.5,-L/2-5.12,0,[[3,2,-1,0],[1,0,3]]);
  stand(-W/2-6,-4.6,Math.PI/2,[[1,0,2,3,-1],[3,2,-1,1,0]]);
  stand(W/2+6,-4.6,-Math.PI/2,[[2,3,1,-1,0],[0,-1,2,3,1]]);
  g.userData.crowd=t=>{
    const lift=cheer();
    for(const [pair,y,phase] of people)
      pair.position.y=y+lift*.065*Math.abs(Math.sin(7*t+phase));
  };
  // Bảng quảng cáo nghiêng ngoài biên.
  const brand=surface(512,128);
  const bg=brand.createLinearGradient(0,0,512,128);
  bg.addColorStop(0,'#139b8a');bg.addColorStop(1,'#123463');
  brand.fillStyle=bg;brand.fillRect(0,0,512,128);
  brand.fillStyle='#ffffff24';brand.beginPath();brand.moveTo(0,0);brand.lineTo(126,0);brand.lineTo(56,128);brand.lineTo(0,128);brand.fill();
  brand.fillStyle='#f2f9ed';brand.font='italic 900 94px Arial, sans-serif';brand.fillText('PIK!',150,99);
  oval(brand,390,63,35,35,'#d1ff5e');
  for(let i=0;i<7;i++)oval(brand,390+(i?22:0)*Math.cos(i*Math.PI/3),63+(i?22:0)*Math.sin(i*Math.PI/3),5,5,'#175b58');
  const ad=new T.MeshBasicMaterial({map:texture(brand)});
  function board(x,z,ry){
    const o=new T.Group();o.position.set(x,.32,z);o.rotation.y=ry;g.add(o);
    box(o,2.35,.66,.08,iron,0,0,0).rotation.x=-.27;
    const face=new T.Mesh(new T.PlaneGeometry(2.3,.61),ad);face.rotation.x=-.27;face.position.z=.046;o.add(face);
    shadow(x,z,ry?.62:1.8,ry?1.68:.48,.62);
  }
  for(const sign of [-1,1]){
    for(const z of [-8,-4.65,-1.3,2.05])board(sign*6.7,z,-sign*Math.PI/2);
    board(sign*3.1,-L/2-3.59,0);
  }
  // Làm mềm rìa lớp bóng ở các góc máy cao.
  shade.resetTransform();
  shade.globalCompositeOperation='destination-in';
  for(const [w,h] of [[768,0],[0,1024]]){
    const fade=shade.createLinearGradient(0,0,w,h);
    fade.addColorStop(0,'transparent');fade.addColorStop(.075,'black');
    fade.addColorStop(.925,'black');fade.addColorStop(1,'transparent');
    shade.fillStyle=fade;shade.fillRect(0,0,768,1024);
  }
  const overlay=new T.Mesh(new T.PlaneGeometry(20,26),new T.MeshBasicMaterial({
    map:texture(shade),transparent:true,depthWrite:false,toneMapped:false
  }));
  overlay.rotation.x=-Math.PI/2;overlay.position.y=.016;g.add(overlay);
  grass.wrapS=grass.wrapT=T.RepeatWrapping;
  grass.repeat.set(16,12);
  return {g,gmap:grass,maps:{court,kit:court}};
}
