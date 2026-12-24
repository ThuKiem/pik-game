// Xoay màn hình (site/xoay-man.mjs): mọi màn xoay theo cách cầm máy. Trang giả, không cần trình duyệt.
import test from 'node:test';
import assert from 'node:assert/strict';
import{readFileSync}from'node:fs';
import{taoXoay,cachCam}from'../site/xoay-man.mjs';
const HTML=readFileSync(new URL('../site/index.html',import.meta.url),'utf8'),CSS=readFileSync(new URL('../site/sport-tran-dau.css',import.meta.url),'utf8');

function may({caiDat=false,khoa=true,theo=true,mayTuXoay=false}={}){
 const hen=[],m={doc:true,theo,goi:[],bao:[],gio:1000,dk:new Map()},nghe=(t,k,f)=>{m.dk.set(t+k,[...(m.dk.get(t+k)||[]),f])};
 const D={hidden:false,fullscreenEnabled:true,fullscreenElement:null,querySelectorAll:()=>[],addEventListener:(k,f)=>nghe('D',k,f),
  documentElement:{requestFullscreen:async()=>{m.goi.push('toan');D.fullscreenElement=D.documentElement;m.phat('D','fullscreenchange')}},exitFullscreen:async()=>{m.goi.push('thoat');D.fullscreenElement=null;m.phat('D','fullscreenchange')}};
 const W={document:D,navigator:{maxTouchPoints:5},performance:{now:()=>m.gio},setTimeout:(f,t)=>{hen.push([m.gio+t,f]);return hen.length},addEventListener:(k,f)=>nghe('W',k,f),
  matchMedia:q=>({get matches(){return/display-mode/.test(q)?caiDat:/coarse/.test(q)?false:m.doc},addEventListener(){}}),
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
test('vuốt Quay lại làm mất toàn màn hình: lần chạm sau xin lại hướng ngang; thoát lần nữa ngay sau đó thì thôi',async()=>{
 const m=may();await m.dung();await m.ngang();await m.cham();assert.equal(m.doc,false);await m.troi(9000);await m.vuotLai();assert.equal(m.X.cho,true);await m.troi(2000);await m.cham();assert.equal(m.doc,false);
 const n=m.goi.length;await m.cham();assert.equal(m.goi.length,n);await m.troi(1500);await m.vuotLai();assert.equal(m.X.chon,null);await m.cham();assert.equal(m.doc,true)});
test('để máy phẳng rồi cầm lại như cũ, nghiêng thoáng qua: không gọi gì thêm',async()=>{
 const m=may({caiDat:true});await m.dung();await m.ngang();const n=m.goi.length;await m.cam(.2,.3,9.8);await m.ngang();await m.cam(.4,9.2,3,200);await m.ngang();assert.equal(m.goi.length,n);assert.equal(m.doc,false)});
test('tắt trong Cài đặt thì không tự xoay; bật lại thì theo ngay cách đang cầm',async()=>{
 const m=may({theo:false,caiDat:true});await m.dung();await m.ngang();assert.deepEqual(m.goi,[]);m.theo=true;await m.ngang();assert.deepEqual(m.goi,['landscape'])});
test('máy không cho khóa hướng (iPhone): không nghe cảm biến, không báo gì',async()=>{
 const m=may({khoa:false});await m.dung();await m.ngang();await m.cham();assert.equal(m.X.tuXoay,false);assert.deepEqual(m.bao,[]);assert.deepEqual(m.goi,[]);assert.equal(m.D.fullscreenElement,null)});
test('máy có lệnh khóa mà báo không hỗ trợ: thử một lần rồi thôi, trả lại toàn màn hình',async()=>{
 const m=may();m.W.screen.orientation.lock=async()=>{throw Object.assign(Error(),{name:'NotSupportedError'})};await m.dung();await m.ngang();await m.cham();assert.equal(m.D.fullscreenElement,null);assert.equal(m.bao.length,1);await m.dung();await m.ngang();assert.equal(m.bao.length,1);assert.equal(m.X.cho,false)});
test('trang: không còn nút xoay, công tắc ở Cài đặt mặc định bật, vào và thoát trận không đụng tới hướng',()=>{
 assert.match(HTML,/taoXoay\(\{theo:\(\)=>prefs\.xoay!==false/);assert.match(HTML,/ring:true,xoay:true\}/);assert.match(HTML,/XOAY\.khung\(\$\('shopPreview'\)\)/);assert.match(HTML,/k==='xoay'&&!prefs\.xoay\)XOAY\.bo\(\)/);
 assert.doesNotMatch(HTML,/bRotateM|releaseMatchRotation|orientation\?*\.(un)?lock|nut-xoay/);assert.doesNotMatch(CSS,/bRotateM/)});
