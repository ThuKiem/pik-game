// Hướng màn hình (site/xoay-man.mjs): xoay theo cách cầm máy, giữ ngang trong trận, ba mức trong Cài đặt. Trang giả, không cần trình duyệt.
import test from 'node:test';
import assert from 'node:assert/strict';
import{readFileSync}from'node:fs';
import{taoXoay,cachCam,GIU}from'../site/xoay-man.mjs';
const HTML=readFileSync(new URL('../site/index.html',import.meta.url),'utf8'),CSS=readFileSync(new URL('../site/sport-tran-dau.css',import.meta.url),'utf8');
const PLUGIN=readFileSync(new URL('../app/android/app/src/main/java/dev/pages/pikgame/ManHinhPlugin.java',import.meta.url),'utf8');
const cho=()=>new Promise(r=>setImmediate(()=>setImmediate(r)));

// Máy giả. mayTuXoay: điện thoại đang bật tự động xoay (xoay ngay khi đổi thế, trừ lúc bị khóa). caiDat: bản cài.
function may({caiDat=false,khoa=true,muc='auto',mayTuXoay=false,ua='Android'}={}){
 const hen=[],m={doc:true,muc,tran:0,ban:false,goi:[],bao:[],gio:1000,dk:new Map(),khoa:null,the:'portrait',camBien:true},nghe=(t,k,f)=>{m.dk.set(t+k,[...(m.dk.get(t+k)||[]),f])};
 const xoay=doc=>{if(m.doc===doc)return;m.doc=doc;m.phat('M','change')};
 // màn hình thật sự nằm hướng nào: theo khóa, không khóa thì theo máy
 const theoMay=()=>xoay(m.khoa?m.khoa.startsWith('portrait'):mayTuXoay?m.the==='portrait':true);
 const D={hidden:false,fullscreenEnabled:true,fullscreenElement:null,addEventListener:(k,f)=>nghe('D',k,f),
  documentElement:{requestFullscreen:async()=>{m.goi.push('toan');D.fullscreenElement=D.documentElement;m.phat('D','fullscreenchange')}},exitFullscreen:async()=>{m.goi.push('thoat');m.matToan()}};
 const O=khoa?{get type(){return m.doc?'portrait-primary':'landscape-primary'},get angle(){return m.doc?0:90},lock:async h=>{if(!caiDat&&!D.fullscreenElement)throw Object.assign(Error(),{name:'SecurityError'});m.goi.push(h);m.khoa=h;theoMay()},unlock:()=>{m.goi.push('mo');m.khoa=null;theoMay()}}:{};
 const W={document:D,navigator:{maxTouchPoints:5,userAgent:ua,userActivation:{isActive:false}},performance:{now:()=>m.gio},setTimeout:(f,t)=>{hen.push([m.gio+t,f])},setInterval:(f,t)=>{const lap=()=>{f();hen.push([m.gio+t,lap])};hen.push([m.gio+t,lap])},addEventListener:(k,f)=>nghe('W',k,f),
  matchMedia:q=>({get matches(){return/display-mode/.test(q)?caiDat:m.doc},addEventListener:(k,f)=>nghe('M',k,f)}),screen:{orientation:O}};
 m.phat=(t,k,e={})=>{for(const f of m.dk.get(t+k)||[])f(e)};m.D=D;m.W=W;m.O=O;
 m.matToan=()=>{D.fullscreenElement=null;m.khoa=null;m.phat('D','fullscreenchange');theoMay()};
 // một cái chạm: thả tay, rồi bấm; viec là việc của nút được bấm. Cái chạm còn hiệu lực 5 giây.
 m.cham=async viec=>{m.phat('W','pointerup');W.navigator.userActivation.isActive=true;const l=m.lucCham=m.gio;hen.push([m.gio+5000,()=>{if(m.lucCham===l)W.navigator.userActivation.isActive=false}]);m.phat('W','click');if(viec)viec();await m.troi(100)};
 m.vuotLai=async()=>{m.matToan();await m.troi(400)};
 m.troi=async t=>{const toi=m.gio+t;for(;;){hen.sort((a,b)=>a[0]-b[0]);if(!hen.length||hen[0][0]>toi)break;const[g,f]=hen.shift();m.gio=Math.max(m.gio,g);f();await cho()}m.gio=toi;await cho()};
 m.cam=async(x,y,z,t=GIU+300)=>{for(let i=0;i<t;i+=50){if(Math.abs(z)<8)m.the=Math.abs(y)>Math.abs(x)?'portrait':'landscape';theoMay();if(m.camBien)m.phat('W','devicemotion',{accelerationIncludingGravity:{x,y,z}});await m.troi(50)}await m.troi(300)};
 m.ngang=t=>m.cam(9.7,.5,1,t);m.dung=t=>m.cam(.4,9.2,3,t);m.phang=t=>m.cam(.2,.3,9.8,t);
 m.vao=()=>m.cham(()=>{m.tran=1});m.dungTran=()=>m.cham(()=>{m.tran=2});m.tiep=()=>m.cham(()=>{m.tran=1});m.ra=()=>m.cham(()=>{m.tran=0});
 m.X=taoXoay({W,bao:t=>m.bao.push(t),muc:()=>m.muc,tran:()=>m.tran,ban:()=>m.ban});return m}
const KIEU=[['bản cài, máy tắt tự xoay',{caiDat:true}],['bản cài, máy bật tự xoay',{caiDat:true,mayTuXoay:true}],['tab, máy tắt tự xoay',{}],['tab, máy bật tự xoay',{mayTuXoay:true}]];

test('cách cầm máy: dọc, ngang, bỏ qua khi để phẳng, nghiêng dở hoặc lắc',()=>{
 assert.equal(cachCam(.4,9.2,3),'portrait');assert.equal(cachCam(-9.7,.5,1),'landscape');assert.equal(cachCam(9.7,-.5,1),'landscape');assert.equal(cachCam(6.9,.8,6.9),'landscape');
 assert.equal(cachCam(.2,.3,9.8),'');assert.equal(cachCam(6.9,6.9,0),'');assert.equal(cachCam(8.5,4.9,0),'');assert.equal(cachCam(12,3,2),'');assert.equal(cachCam(5,5,1),'');assert.equal(cachCam(0,0,0),'')});

for(const[ten,o]of KIEU){
 test(`trong trận, ${ten}: vào bằng màn dọc, cầm ngang giữ yên thì sang ngang rồi giữ ngang tới hết trận`,async()=>{
  const m=may(o);await m.dung();await m.vao();assert.equal(m.doc,true);await m.ngang();assert.equal(m.doc,false);assert.deepEqual(m.bao,[]);
  for(let i=0;i<4;i++){await m.dung();assert.equal(m.doc,false);await m.cam(6,6,3);await m.phang();await m.ngang(300)}assert.equal(m.doc,false);assert.equal(m.khoa,'landscape-primary');
  const n=m.goi.length;await m.dung();await m.ngang();assert.equal(m.goi.length,n)});
 test(`trong trận, ${ten}: đang dọc mà xóc, nghiêng thoáng qua thì vẫn dọc`,async()=>{
  const m=may(o);await m.dung();await m.vao();for(const t of[200,500,900,1300]){await m.ngang(t);assert.equal(m.doc,true);await m.dung(400)}for(let i=0;i<30;i++)await m.cam(i%2?13:9.7,i%3,2,100);assert.equal(m.doc,true)});
 test(`trong trận, ${ten}: đang có bóng thì chờ hết pha mới xoay; cầm dọc lại trước đó thì thôi`,async()=>{
  const m=may(o);await m.dung();await m.vao();m.ban=true;await m.ngang();await m.ngang();assert.equal(m.doc,true);m.ban=false;await m.troi(300);assert.equal(m.doc,false);
  const k=may(o);await k.dung();await k.vao();k.ban=true;await k.ngang();await k.dung(300);k.ban=false;await k.troi(300);assert.equal(k.doc,true)});
 test(`trong trận, ${ten}: tạm dừng thì xoay lại được, vào tiếp thì giữ hướng mới`,async()=>{
  const m=may(o);await m.dung();await m.vao();await m.ngang();await m.dungTran();await m.ngang();assert.equal(m.doc,false);await m.dung();assert.equal(m.doc,true);await m.tiep();await m.ngang(600);await m.dung(300);assert.equal(m.doc,true);
  await m.dungTran();await m.ngang();assert.equal(m.doc,false);await m.tiep();await m.dung();assert.equal(m.doc,false)});
 test(`Cài đặt Dọc, ${ten}: trong trận không bao giờ sang ngang`,async()=>{
  const m=may({...o,muc:'portrait'});await m.dung();await m.vao();await m.ngang();assert.equal(m.doc,true);await m.dungTran();await m.ngang();assert.equal(m.doc,true)});
 test(`Cài đặt Ngang, ${ten}: chọn là sang ngang, trong và ngoài trận đều giữ ngang`,async()=>{
  const m=may(o);await m.dung();await m.cham(()=>{m.muc='landscape'});assert.equal(m.doc,false);await m.dung();assert.equal(m.doc,false);await m.vao();await m.dung();assert.equal(m.doc,false);await m.ra();await m.dung();assert.equal(m.doc,false);
  await m.cham(()=>{m.muc='auto'});await m.dung();assert.equal(m.doc,true)})}

test('bản cài, ngoài trận: đổi hẳn cách cầm mới xoay, xóc hay nghiêng ngắn thì không, kể cả khi máy bật tự xoay',async()=>{
 for(const mayTuXoay of[false,true]){const m=may({caiDat:true,mayTuXoay});await m.dung();await m.ngang(1000);await m.dung(400);assert.equal(m.doc,true);await m.ngang();assert.equal(m.doc,false);await m.phang();assert.equal(m.doc,false);await m.dung(1000);await m.ngang(400);assert.equal(m.doc,false);await m.dung();assert.equal(m.doc,true)}});
test('bản cài, máy bật tự xoay: vừa mở game đã giữ khóa, không đợi cầm yên',async()=>{
 const m=may({caiDat:true,mayTuXoay:true});await m.dung(100);await m.ngang(1000);assert.equal(m.doc,true)});
test('tab, máy tắt tự xoay, ngoài trận: cầm ngang thì nhắc chạm một cái rồi mới ngang; dựng đứng thì thoát toàn màn hình',async()=>{
 const m=may();await m.dung();await m.ngang();assert.deepEqual(m.goi,[]);assert.deepEqual(m.bao,['Chạm vào màn hình để xoay ngang']);await m.cham();assert.deepEqual(m.goi,['toan','landscape']);await m.dung();assert.equal(m.doc,true);assert.equal(m.D.fullscreenElement,null);
 await m.ngang();await m.dung();assert.equal(m.X.cho,false);const n=m.goi.length;await m.cham();assert.equal(m.goi.length,n)});
test('tab, máy bật tự xoay, ngoài trận: để máy tự làm, không nhắc, không đòi toàn màn hình',async()=>{
 const m=may({mayTuXoay:true});await m.dung();await m.ngang();await m.dung();await m.ngang();await m.cham();assert.equal(m.doc,false);assert.deepEqual(m.goi,[]);assert.deepEqual(m.bao,[])});
test('tab: vào trận là toàn màn hình, về Sảnh thì trả lại',async()=>{
 const m=may();await m.dung();await m.vao();assert.deepEqual(m.goi,['toan','portrait-primary']);await m.ra();assert.equal(m.D.fullscreenElement,null);assert.equal(m.khoa,null)});
test('tab: vào trận mà cái chạm hết hiệu lực thì lần chạm kế tiếp trong trận mới khóa, không hiện câu nhắc',async()=>{
 const m=may();await m.dung();m.tran=1;await m.troi(500);assert.deepEqual(m.goi,[]);assert.equal(m.X.cho,true);assert.deepEqual(m.bao,[]);await m.cham();assert.equal(m.khoa,'portrait-primary')});
test('tab, trong trận: vuốt Quay lại làm mất toàn màn hình thì lần chạm sau ngang lại; thoát lần nữa ngay sau đó thì thôi, trận sau lại khóa',async()=>{
 const m=may();await m.dung();await m.vao();await m.ngang();await m.troi(9000);await m.vuotLai();assert.equal(m.X.cho,true);await m.troi(2000);await m.cham();assert.equal(m.doc,false);
 await m.troi(1500);await m.vuotLai();assert.equal(m.X.cho,false);await m.cham();await m.troi(6000);await m.cham();assert.equal(m.D.fullscreenElement,null);await m.ra();await m.dung();await m.vao();assert.ok(m.D.fullscreenElement)});
test('người đã tắt công tắc cũ: ngoài trận máy tự quyết, trong trận đã ngang thì vẫn giữ ngang',async()=>{
 const m=may({muc:'may',caiDat:true});await m.dung();await m.ngang();assert.deepEqual(m.goi,[]);
 const k=may({muc:'may',caiDat:true,mayTuXoay:true});await k.dung();await k.vao();await k.ngang();assert.equal(k.doc,false);await k.dung();assert.equal(k.doc,false);await k.dungTran();await k.dung();assert.equal(k.doc,true)});
test('không có cảm biến: dọc thì để máy quyết, đã ngang trong trận thì giữ',async()=>{
 const m=may({caiDat:true,mayTuXoay:true});m.camBien=false;await m.vao();await m.ngang();assert.equal(m.doc,false);await m.dung();assert.equal(m.doc,false);await m.ra();await m.dung();assert.equal(m.doc,true)});
test('máy không khóa được đúng chiều thì khóa theo hướng chung',async()=>{
 const m=may({caiDat:true}),cu=m.O.lock;m.O.lock=async h=>{if(h.includes('-'))throw Object.assign(Error(),{name:'NotSupportedError'});return cu(h)};await m.dung();await m.vao();await m.ngang();assert.equal(m.doc,false);await m.dung();assert.equal(m.doc,false);assert.equal(m.khoa,'landscape')});
test('máy không cho khóa hướng (iPhone) và máy tính có màn cảm ứng: không đụng tới, không báo gì',async()=>{
 for(const o of[{khoa:false},{ua:'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}]){const m=may(o);await m.dung();await m.ngang();await m.vao();await m.ngang();assert.equal(m.X.tuXoay,false);assert.deepEqual(m.bao,[]);assert.deepEqual(m.goi,[]);assert.equal(m.D.fullscreenElement,null)}});
test('máy có lệnh khóa mà báo không hỗ trợ: thử một lần rồi thôi, trả lại toàn màn hình',async()=>{
 const m=may();m.O.lock=async()=>{throw Object.assign(Error(),{name:'NotSupportedError'})};await m.dung();await m.vao();assert.equal(m.D.fullscreenElement,null);const n=m.goi.length;await m.cham();await m.ngang();await m.cham();assert.equal(m.goi.length,n);assert.deepEqual(m.bao,[])});
test('trang: không còn nút xoay, Cài đặt có ba mức mặc định Tự động, plugin của ứng dụng hiểu đủ các hướng',()=>{
 assert.match(HTML,/taoXoay\(\{muc:/);assert.match(HTML,/ring:true,huong:'auto'\}/);assert.match(HTML,/XOAY\.khung\(\$\('shopPreview'\)\)/);
 for(const[k,t]of[['auto','Tự động'],['doc','Dọc'],['ngang','Ngang']])assert.match(HTML,new RegExp(`role="radio" data-k="${k}">${t}<`));
 for(const h of['landscape','portrait','landscape-primary','landscape-secondary','portrait-primary','portrait-secondary'])assert.ok(PLUGIN.includes(`"${h}".equals(huong)`),h);
 assert.doesNotMatch(HTML,/bRotateM|releaseMatchRotation|orientation\?*\.(un)?lock|nut-xoay|data-k=xoay/);assert.doesNotMatch(CSS,/bRotateM/)});
