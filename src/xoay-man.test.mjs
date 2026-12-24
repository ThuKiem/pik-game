// Xoay màn hình (site/xoay-man.mjs): giữ hướng đã chọn ở mọi màn, chỉ đổi khi người chơi bấm. Trang giả, không cần trình duyệt.
import test from 'node:test';
import assert from 'node:assert/strict';
import{readFileSync}from'node:fs';
import{taoXoay,KHOA,nhan}from'../site/xoay-man.mjs';
const HTML=readFileSync(new URL('../site/index.html',import.meta.url),'utf8'),WT=readFileSync(new URL('../site/world-tour-ui.mjs',import.meta.url),'utf8');

function may({caiDat=false,khoa=true,nho={}}={}){
 const m={doc:true,goi:[],bao:[],gio:1000,dk:new Map()},nghe=(t,k,f)=>{m.dk.set(t+k,[...(m.dk.get(t+k)||[]),f])};
 const kho=o=>({getItem:k=>o[k]??null,setItem:(k,v)=>{o[k]=v},removeItem:k=>{delete o[k]}});m.tab={...nho};m.may={...nho};
 const D={hidden:false,fullscreenEnabled:true,fullscreenElement:null,querySelectorAll:()=>[],addEventListener:(k,f)=>nghe('D',k,f),
  documentElement:{requestFullscreen:async()=>{m.goi.push('toan');D.fullscreenElement=D.documentElement;m.phat('D','fullscreenchange')}},exitFullscreen:async()=>{m.goi.push('thoat');D.fullscreenElement=null;m.phat('D','fullscreenchange')}};
 const W={document:D,performance:{now:()=>m.gio},setTimeout:()=>0,localStorage:kho(m.may),sessionStorage:kho(m.tab),addEventListener:(k,f)=>nghe('W',k,f),
  matchMedia:q=>({get matches(){return/display-mode/.test(q)?caiDat:/coarse/.test(q)?true:m.doc},addEventListener(){}}),
  screen:{orientation:khoa?{lock:async h=>{m.goi.push(h);m.doc=h==='portrait'},unlock:()=>{m.goi.push('mo');m.doc=true}}:{}}};
 m.phat=(t,k,e={})=>{for(const f of m.dk.get(t+k)||[])f(e)};m.D=D;m.W=W;
 m.cham=async()=>{m.phat('W','pointerup',{target:{closest:()=>null}});await cho()};
 m.vuotLai=async()=>{D.fullscreenElement=null;m.doc=true;m.phat('D','fullscreenchange');await cho()};
 m.X=taoXoay({W,bao:t=>m.bao.push(t)});return m}
const cho=()=>new Promise(r=>setImmediate(()=>setImmediate(r)));
const bam=async m=>{m.gio+=1000;await m.X.doi();await cho()};

test('bấm nút: toàn màn hình rồi khóa ngang; bấm lại thì về dọc; không tự mở khóa',async()=>{
 const m=may();await bam(m);assert.deepEqual(m.goi,['toan','landscape']);assert.equal(m.doc,false);await bam(m);assert.deepEqual(m.goi,['toan','landscape','portrait']);assert.equal(m.doc,true);assert.ok(!m.goi.includes('mo'))});
test('vuốt Quay lại làm mất toàn màn hình: lần chạm sau xin lại hướng ngang, chỉ một lần',async()=>{
 const m=may();await bam(m);m.gio+=9000;await m.vuotLai();assert.equal(m.X.cho,true);m.gio+=2000;await m.cham();assert.equal(m.doc,false);const n=m.goi.length;await m.cham();assert.equal(m.goi.length,n);
 m.gio+=1500;await m.vuotLai();assert.equal(m.X.chon,null);await m.cham();assert.equal(m.doc,true)});
test('đang chọn dọc mà thoát toàn màn hình thì thôi, không xin lại',async()=>{
 const m=may();await bam(m);await bam(m);m.gio+=9000;await m.vuotLai();const n=m.goi.filter(x=>x!=='mo').length;await m.cham();assert.equal(m.goi.filter(x=>x!=='mo').length,n);assert.equal(m.X.chon,null)});
test('tab trình duyệt nhớ trong tab, bản cài nhớ trên máy và khóa ngay khi mở',async()=>{
 const m=may();await bam(m);assert.equal(m.tab[KHOA],'landscape');assert.equal(m.may[KHOA],undefined);await bam(m);assert.equal(m.tab[KHOA],undefined);
 const t=may({nho:{[KHOA]:'landscape'}});await cho();assert.deepEqual(t.goi,[]);assert.equal(t.X.cho,true);await t.cham();assert.equal(t.doc,false);
 const c=may({caiDat:true,nho:{[KHOA]:'landscape'}});await cho();assert.deepEqual(c.goi,['landscape']);await bam(c);assert.deepEqual(c.goi,['landscape','portrait']);assert.equal(c.may[KHOA],undefined)});
test('máy không cho khóa hướng (iPhone): chỉ cách xoay tay, không giữ gì',async()=>{
 const m=may({khoa:false});await bam(m);assert.equal(m.bao.length,1);assert.match(m.bao[0],/xoay thiết bị/);assert.equal(m.X.chon,null);assert.deepEqual(m.tab,{});assert.equal(m.D.fullscreenElement,null)});
test('trang gắn nút ở sảnh, đầu mỗi màn, Cửa hàng, World Tour, Cài đặt; rời trận không trả hướng',()=>{
 assert.match(HTML,/id="bRotateM" data-xoay/);assert.match(HTML,/id="bXoayS"[^>]*data-xoay="chu"/);assert.match(HTML,/\$\('hSet'\)\.insertAdjacentHTML\('beforebegin',XOAY\.maNut/);
 assert.match(HTML,/XOAY\.khung\(\$\('shopPreview'\)/);assert.match(WT,/PIK_XOAY\?\.maNut\(\)/);assert.doesNotMatch(HTML,/releaseMatchRotation|orientation\?*\.unlock/);assert.notEqual(nhan(true),nhan(false))});
