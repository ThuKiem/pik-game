// Dáng người (site/dang-nguoi.mjs): các hàm số thuần và chỗ nối vào vòng lặp của game.
import test from 'node:test';
import assert from 'node:assert/strict';
import{readFileSync}from'node:fs';
import{nen,nghieng,gocCo,lienTuc,khepVong,khepSo}from'../site/dang-nguoi.mjs';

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
