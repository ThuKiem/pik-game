// Xoay màn hình (site/xoay-man.mjs): mọi màn xoay theo cách cầm máy, hướng đã chọn giữ nguyên khi đổi màn. Trang giả, không cần trình duyệt.
import test from 'node:test';
import assert from 'node:assert/strict';
import{readFileSync}from'node:fs';
import{taoXoay,cachCam,KHOA,nhan}from'../site/xoay-man.mjs';
const HTML=readFileSync(new URL('../site/index.html',import.meta.url),'utf8');

function may({caiDat=false,khoa=true,nho={},theo=true,mayTuXoay=false}={}){
 const hen=[],m={doc:true,theo,goi:[],bao:[],gio:1000,dk:new Map()},nghe=(t,k,f)=>{m.dk.set(t+k,[...(m.dk.get(t+k)||[]),f])};
 const kho=o=>({getItem:k=>o[k]??null,setItem:(k,v)=>{o[k]=v},removeItem:k=>{delete o[k]}});m.tab={...nho};m.may={...nho};
 const D={hidden:false,fullscreenEnabled:true,fullscreenElement:null,querySelectorAll:()=>[],addEventListener:(k,f)=>nghe('D',k,f),
  documentElement:{requestFullscreen:async()=>{m.goi.push('toan');D.fullscreenElement=D.documentElement;m.phat('D','fullscreenchange')}},exitFullscreen:async()=>{m.goi.push('thoat');D.fullscreenElement=null;m.phat('D','fullscreenchange')}};
 const W={document:D,performance:{now:()=>m.gio},setTimeout:(f,t)=>{hen.push([m.gio+t,f]);return hen.length},localStorage:kho(m.may),sessionStorage:kho(m.tab),addEventListener:(k,f)=>nghe('W',k,f),
  matchMedia:q=>({get matches(){return/display-mode/.test(q)?caiDat:/coarse/.test(q)?true:m.doc},addEventListener(){}}),
  screen:{orientation:khoa?{lock:async h=>{m.goi.push(h);m.doc=h==='portrait'},unlock:()=>{m.goi.push('mo');m.doc=true}}:{}}};
 m.phat=(t,k,e={})=>{for(const f of m.dk.get(t+k)||[])f(e)};m.D=D;m.W=W;
 m.cham=async()=>{m.phat('W','pointerup',{target:{closest:()=>null}});await cho()};
 m.vuotLai=async()=>{D.fullscreenElement=null;m.doc=true;m.phat('D','fullscreenchange');await cho()};
 // cho thời gian trôi: chạy các việc đã hẹn
 m.troi=async t=>{const toi=m.gio+t;for(;;){hen.sort((a,b)=>a[0]-b[0]);if(!hen.length||hen[0][0]>toi)break;const[g,f]=hen.shift();m.gio=Math.max(m.gio,g);f();await cho()}m.gio=toi;await cho()};
 // cầm máy theo một kiểu trong t mili giây; mayTuXoay: điện thoại đang bật tự động xoay
 m.cam=async(x,y,z,t=600)=>{for(let i=0;i<=t;i+=50){m.phat('W','devicemotion',{accelerationIncludingGravity:{x,y,z}});await m.troi(50)}if(mayTuXoay&&m.X.chon===null)m.doc=Math.abs(y)>Math.abs(x);await m.troi(1000)};
 m.ngang=()=>m.cam(9.7,.5,1);m.dung=()=>m.cam(.4,9.2,3);
 m.X=taoXoay({W,bao:t=>m.bao.push(t),theo:()=>m.theo});return m}
const cho=()=>new Promise(r=>setImmediate(()=>setImmediate(r)));
const bam=async m=>{m.gio+=1000;await m.X.doi();await cho()};

test('bấm nút: toàn màn hình rồi khóa ngang; bấm lại thì về dọc; không tự mở khóa',async()=>{
 const m=may();await bam(m);assert.deepEqual(m.goi,['toan','landscape']);assert.equal(m.doc,false);await bam(m);assert.deepEqual(m.goi,['toan','landscape','portrait']);assert.equal(m.doc,true);assert.ok(!m.goi.includes('mo'))});
test('vuốt Quay lại làm mất toàn màn hình: lần chạm sau xin lại hướng ngang, chỉ một lần',async()=>{
 const m=may();await bam(m);m.gio+=9000;await m.vuotLai();assert.equal(m.X.cho,true);m.gio+=2000;await m.cham();assert.equal(m.doc,false);const n=m.goi.length;await m.cham();assert.equal(m.goi.length,n);
 m.gio+=1500;await m.vuotLai();assert.equal(m.X.chon,null);await m.cham();assert.equal(m.doc,true)});
test('đang chọn dọc mà thoát toàn màn hình thì thôi, không xin lại',async()=>{
 const m=may();await bam(m);await bam(m);m.gio+=9000;await m.vuotLai();const n=m.goi.filter(x=>x!=='mo').length;await m.cham();assert.equal(m.goi.filter(x=>x!=='mo').length,n);assert.equal(m.X.chon,null)});
test('cách cầm máy: dọc, ngang, bỏ qua khi để phẳng, nghiêng dở hoặc lắc mạnh',()=>{
 assert.equal(cachCam(.4,9.2,3),'portrait');assert.equal(cachCam(-9.7,.5,1),'landscape');assert.equal(cachCam(9.7,-.5,1),'landscape');
 assert.equal(cachCam(.2,.3,9.8),'');assert.equal(cachCam(6.9,6.9,0),'');assert.equal(cachCam(20,3,2),'');assert.equal(cachCam(0,0,0),'')});
test('bản cài, máy tắt tự động xoay: cầm ngang thì khóa ngang, dựng đứng thì trả lại',async()=>{
 const m=may({caiDat:true});await m.dung();assert.deepEqual(m.goi,[]);await m.ngang();assert.deepEqual(m.goi,['landscape']);assert.equal(m.doc,false);await m.ngang();assert.deepEqual(m.goi,['landscape']);
 await m.cam(.2,.3,9.8);assert.equal(m.doc,false);await m.dung();assert.deepEqual(m.goi,['landscape','mo']);assert.equal(m.doc,true)});
test('tab trình duyệt: cầm ngang thì chờ một cái chạm rồi mới toàn màn hình và khóa ngang; dựng đứng thì thoát',async()=>{
 const m=may();await m.dung();await m.ngang();assert.deepEqual(m.goi,[]);assert.match(m.bao[0],/Chạm vào màn hình/);await m.cham();assert.deepEqual(m.goi,['toan','landscape']);await m.dung();assert.equal(m.doc,true);assert.equal(m.D.fullscreenElement,null);
 await m.ngang();await m.dung();assert.equal(m.X.cho,false);const n=m.goi.length;await m.cham();assert.equal(m.goi.length,n)});
test('máy đang bật tự động xoay thì game không chen vào',async()=>{
 const m=may({mayTuXoay:true});await m.dung();await m.ngang();await m.dung();await m.ngang();assert.deepEqual(m.goi,[]);assert.deepEqual(m.bao,[])});
test('đang cầm đứng mà bấm nút ngang: giữ ngang, không bị kéo về dọc; đổi cách cầm mới đổi',async()=>{
 const m=may();await m.dung();await bam(m);assert.equal(m.doc,false);await m.dung();await m.cam(6.9,6.9,0);await m.dung();assert.equal(m.doc,false);await m.ngang();assert.equal(m.doc,false);await m.dung();assert.equal(m.doc,true)});
test('tắt trong Cài đặt: không tự xoay, và nhớ hướng ngang đã chọn bằng nút',async()=>{
 const m=may({theo:false,caiDat:true});await m.dung();await m.ngang();assert.deepEqual(m.goi,[]);await bam(m);assert.equal(m.may[KHOA],'landscape');
 const c=may({theo:false,caiDat:true,nho:{[KHOA]:'landscape'}});await cho();assert.deepEqual(c.goi,['landscape']);await bam(c);assert.equal(c.may[KHOA],undefined);
 const t=may({theo:false,nho:{[KHOA]:'landscape'}});await cho();assert.equal(t.X.cho,true);await t.cham();assert.equal(t.doc,false)});
test('máy không cho khóa hướng (iPhone): chỉ cách xoay tay, không giữ gì',async()=>{
 const m=may({khoa:false});await bam(m);assert.equal(m.bao.length,1);assert.match(m.bao[0],/xoay thiết bị/);assert.equal(m.X.chon,null);assert.deepEqual(m.tab,{});assert.equal(m.D.fullscreenElement,null)});
test('trang: rời trận không trả hướng, công tắc ở Cài đặt mặc định bật, không thêm nút ngoài trận',()=>{
 assert.match(HTML,/taoXoay\(\{theo:\(\)=>prefs\.xoay!==false/);assert.match(HTML,/ring:true,xoay:true\}/);assert.match(HTML,/XOAY\.khung\(\$\('shopPreview'\)\)/);
 assert.doesNotMatch(HTML,/releaseMatchRotation|orientation\?*\.unlock|nut-xoay/);assert.notEqual(nhan(true),nhan(false))});
