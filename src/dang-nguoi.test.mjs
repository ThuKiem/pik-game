// Dáng người (site/dang-nguoi.mjs): các hàm số thuần và chỗ nối vào vòng lặp của game.
import test from 'node:test';
import assert from 'node:assert/strict';
import{readFileSync}from'node:fs';
import{inflateSync}from'node:zlib';
import{nen,nghieng,gocCo,lienTuc,khepVong,khepSo,KIEU}from'../site/dang-nguoi.mjs';

const HTML=readFileSync(new URL('../site/index.html',import.meta.url),'utf8');
const DONG=JSON.parse(readFileSync(new URL('../site/clips.json',import.meta.url),'utf8')).clips;
const goc=(a,b)=>2*Math.acos(Math.min(1,Math.abs(a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3])/Math.hypot(...a)/Math.hypot(...b)))*180/Math.PI;

test('thân nghiêng sang bên không quá 13 độ, trong 5 độ thì giữ nguyên',()=>{
 for(let x=-60;x<=60;x+=.5){const v=nen(x,5,.3,13);assert.ok(Math.abs(v)<=13);if(Math.abs(x)<=5)assert.equal(v,x);if(x)assert.equal(Math.sign(v),Math.sign(x))}
 let truoc=-99;for(let x=-60;x<=60;x+=.5){const v=nen(x,5,.3,13);assert.ok(v>=truoc);truoc=v}});

test('thân: ngửa không quá 12 độ, đứng chờ thì hơi chúi tới, không gãy khúc ở ngưỡng',()=>{
 for(let f=-60;f<=60;f+=.5){assert.ok(nghieng(f,0).truoc>=-12);assert.ok(nghieng(f,0,1).truoc>8.999)}
 for(let f=-60;f<60;f+=.25)assert.ok(Math.abs(nghieng(f+.25,0).truoc-nghieng(f,0).truoc)<=.2501)});

test('đầu quay không quá 60 độ so với ngực, ngửa không quá 32, cúi không quá 38',()=>{
 for(const nguc of[-90,0,70])for(let y=-200;y<=200;y+=5){const g=gocCo(y,y,nguc);assert.ok(Math.abs(g.ngang-nguc)<=60);assert.ok(g.doc>=-32&&g.doc<=38)}});

test('góc xoắn cẳng tay không nhảy vòng khi qua 180 độ',()=>{
 let t=0;for(let a=0;a<12;a+=.1){const g=Math.atan2(Math.sin(a),Math.cos(a)),v=lienTuc(g,t);assert.ok(Math.abs(v-t)<.2);t=v}});

test('ba động tác lặp (chờ, bước ngang, chạy) khép kín: khung cuối trùng khung đầu, không thêm cú giật',()=>{
 for(const n of['ready','shuffle','run'])for(const q of DONG[n].q){
  const k=khepVong(q);assert.equal(k.length,q.length);assert.ok(goc(k[0],k[k.length-1])<.05,n);
  const them=goc(q[0],q[q.length-1])/(q.length-1);
  for(let i=1;i<q.length;i++){assert.ok(Math.abs(Math.hypot(...k[i])-1)<.01);assert.ok(goc(k[i-1],k[i])<=goc(q[i-1],q[i])+them+.1)}}
 assert.deepEqual(khepSo([1,2,5]),[1,0,1])});

test('đoạn quay gốc của sáu cú đánh giữ nguyên: điểm chạm của lối chơi không đổi',()=>{
 assert.match(HTML,/lap=!ONCE\.includes\(name\)/);
 assert.match(HTML,/lap\?khepVong\(c\.q\[ji\]\):c\.q\[ji\]/)});

test('game gọi phần dáng người đúng thứ tự trong mỗi khung hình',()=>{
 const i=HTML.indexOf('A.mixer.update(dt);sync(A);A._cham=0;');assert.ok(i>0);const d=HTML.slice(i,i+260);
 const vt=['DANG.dangThan(A,dt)','postIK(A)','postIK2(A)','dangXong(A,dt)','dauTick(A,dt)','DANG.dangToc(A)'].map(s=>d.indexOf(s));
 assert.ok(vt.every((v,j)=>v>0&&(!j||v>vt[j-1])),String(vt))});

test('dáng chân riêng: chỉ Camille, trong giới hạn khớp, và chỉ có tác dụng lúc đứng chờ',()=>{
 assert.deepEqual(Object.keys(KIEU),['camille','camille-ck']);assert.equal(KIEU['camille-ck'],KIEU.camille);
 for(const k of Object.values(KIEU)){assert.ok(k.rong>=.05&&k.rong<=.205);assert.ok(Math.abs(k.so)<=.1&&Math.abs(k.hong)<=.03);assert.ok(Math.abs(k.nghieng)<=10);assert.ok(k.got>=0&&k.got<=40);assert.ok([...k.mui,...k.goi].every(v=>Math.abs(v)<=20))}
 const MA=readFileSync(new URL('../site/dang-nguoi.mjs',import.meta.url),'utf8');assert.match(MA,/kd=w\.ready>\.02&&KIEU\[C\.key\]/)});

test('Camille 3D: lưới đã cân đối đúng một lần, xương và khớp như cũ, tệp không phình',()=>{
 const b=readFileSync(new URL('../site/camille.glb',import.meta.url)),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n)),bin=b.subarray(28+n);
 assert.equal(j.asset.extras.canDoi,1);assert.ok(b.length<1.1e6,b.length);assert.equal(j.skins[0].joints.length,78);
 // chiều dài cánh tay, cẳng tay, đùi, ống chân: đổi là đổi điểm chạm bóng
 const a=j.accessors[j.skins[0].inverseBindMatrices],o=(j.bufferViews[a.bufferView].byteOffset||0)+(a.byteOffset||0),vt={};
 j.skins[0].joints.forEach((q,i)=>{const m=Array.from({length:16},(_,c)=>bin.readFloatLE(o+i*64+c*4));vt[j.nodes[q].name.replace(/^mixamorig[:_]?/,'')]=[0,1,2].map(r=>-(m[r*4]*m[12]+m[r*4+1]*m[13]+m[r*4+2]*m[14]))});
 const dai=(x,y)=>+Math.hypot(...vt[x].map((v,i)=>v-vt[y][i])).toFixed(4);
 assert.deepEqual([dai('RightArm','RightForeArm'),dai('RightForeArm','RightHand'),dai('RightUpLeg','RightLeg'),dai('RightLeg','RightFoot')],[.1559,.1241,.2541,.2546])});

test('Camille: dải váy lót ở đầu đùi nằm trong mặt nạ vải, mặc bộ nào cũng đổi màu theo',()=>{
 // hai điểm giữa dải lót trên ảnh da (đùi trái, đùi phải), kèm một điểm da ở giữa đùi không được dính vải
 const b=readFileSync(new URL('../site/neon/camille.mask.png',import.meta.url));let o=8,r=0,c=0,sau=0,kieu=0;const dl=[];
 while(o<b.length){const n=b.readUInt32BE(o),t=b.toString('latin1',o+4,o+8),d=b.subarray(o+8,o+8+n);if(t==='IHDR'){r=d.readUInt32BE(0);c=d.readUInt32BE(4);sau=d[8];kieu=d[9]}if(t==='IDAT')dl.push(d);o+=12+n}
 assert.deepEqual([r,c,sau,kieu],[1024,1024,8,2]);const z=inflateSync(Buffer.concat(dl)),w=r*3,a=Buffer.alloc(w*c);
 for(let y=0;y<c;y++){const f=z[y*(w+1)];for(let x=0;x<w;x++){const L=x>2?a[y*w+x-3]:0,U=y?a[(y-1)*w+x]:0,C=x>2&&y?a[(y-1)*w+x-3]:0,p=L+U-C,pa=Math.abs(p-L),pb=Math.abs(p-U),pc=Math.abs(p-C);
  a[y*w+x]=z[y*(w+1)+1+x]+[0,L,U,(L+U)>>1,pa<=pb&&pa<=pc?L:pb<=pc?U:C][f]}}
 const vai=([x,y])=>a[(y*r+x)*3+1];assert.deepEqual([[442,174],[674,733]].map(q=>vai(q)>200),[true,true]);assert.deepEqual([[438,274],[752,832]].map(vai),[0,0])});
