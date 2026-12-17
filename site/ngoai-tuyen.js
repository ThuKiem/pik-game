/* PIK! chơi khi mất mạng (PWA). Chạy sau cai-game.js, trước mã game (thẻ script thường trong <head>).
   Viết theo ES5 như cai-game.js: tệp còn chạy trong trình duyệt nhúng cũ.

   1. Tải sẵn tài nguyên trong tai-nguyen.json (scripts/tai-nguyen.mjs): Three.js, mọi nhân vật, sân, âm thanh, ảnh.
      Service worker (sw.js) lưu từng tệp và không xóa bộ này để nhường chỗ.
      - Chỉ tải khi game đã cài ra màn hình chính (hoặc vừa cài từ tab trình duyệt), không bật Tiết kiệm dữ liệu, không phải mạng 2G.
      - Không bắt chờ: tải nền từng tệp; chỉ tải khi đang ở trang chủ và trang đang hiện, vào trận thì tạm dừng.
      - Mất mạng thì dừng; có mạng lại, hoặc mở lại game, thì tải tiếp từ chỗ dở (tiến độ lưu theo phiên bản).
      - Không tải lại tệp không đổi: khi appVer đổi, tệp đã lưu được hỏi lại bằng ETag (If-None-Match), 304 thì giữ bản cũ.
      - Thiếu dung lượng: kiểm trước bằng storage.estimate; lưu không được thì dừng, bản đã lưu vẫn dùng được.
      - Chỉ báo "Sẵn sàng" sau khi kiểm lại từng tệp có trong bộ nhớ đệm và service worker đang điều khiển trang.
   2. Năm trạng thái thống nhất (window.PIK_NGOAI_TUYEN.trang_thai), lý do chi tiết ở .ly_do:
      chua-du (chua-cai, tiet-kiem, chua-san-sang, khong-ho-tro) · dang-tai (tam-dung) · san-sang ·
      mat-mang (mất mạng khi chưa tải đủ) · loi (thieu-dung-luong, tai-loi; có nút Thử lại).
      Dòng trạng thái #ntSt nằm trong Cài đặt, ngay trên số phiên bản.
   3. Chức năng cần mạng (CAN_MANG) bấm khi mất mạng: báo ngắn, giữ nguyên màn đang ở, không đổi trạng thái game.
   Dữ liệu người chơi không bị đụng tới; tệp chỉ ghi khóa pik_ngoai_tuyen. */
(function(){
'use strict';
var W=window,D=document,N=navigator;
var TEST=(location.hash||'').indexOf('#test')===0;
var APP=!!(W.Capacitor&&typeof W.Capacitor.isNativePlatform==='function'&&W.Capacitor.isNativePlatform());
if(TEST||APP)return;

// Chức năng cần mạng, theo ID nút (ổn định, không theo chữ trên nút)
var CAN_MANG=[
 ['bMp','Tạo phòng chơi'],
 ['bOnl','Xếp hạng'],
 ['hAcc','Tài khoản'],
 ['bAccS','Tài khoản']
];

function installed(){var m=W.matchMedia;return !!(m&&(m('(display-mode: standalone)').matches||m('(display-mode: fullscreen)').matches||m('(display-mode: minimal-ui)').matches))||N.standalone===true}
function onHome(){var h=D.getElementById('home');return !!h&&!h.hidden&&!D.querySelector('.cg-bg:not([hidden])')}
function wait(ms){return new Promise(function(r){setTimeout(r,ms)})}
function mb(b){return(b/1048576).toFixed(1).replace('.',',')}

var NT=W.PIK_NGOAI_TUYEN={trang_thai:'chua-du',ly_do:'dang-kiem',xong:0,tong:0,byte_xong:0,byte_tong:0,can_them:0,loi:0},busy=false,cai=false,t0=Date.now();
function getSt(){try{return JSON.parse(localStorage.getItem('pik_ngoai_tuyen'))||{}}catch(_){return{}}}
function putSt(o){try{localStorage.setItem('pik_ngoai_tuyen',JSON.stringify(o))}catch(_){}}
function set(k,why){NT.trang_thai=k;NT.ly_do=why||'';show()}
function has(u){return caches.match(u).then(function(r){return r||null},function(){return null})}
function err(k,why){var e=new Error(k);e.nt=k;e.why=why||'';return e}
// chờ tới lúc ở trang chủ và trang đang hiện; trả false nếu mất mạng.
// quiet: chỉ hỏi lại tệp đã có (đổi phiên bản), không đổi trạng thái đang hiện (vẫn "Sẵn sàng").
function free(quiet){return new Promise(function(res){(function w(){
 if(N.onLine===false)return res(false);
 if(onHome()&&!D.hidden){if(!quiet&&(NT.trang_thai!=='dang-tai'||NT.ly_do))set('dang-tai');return res(true)}
 if(!quiet&&NT.ly_do!=='tam-dung')set('dang-tai','tam-dung');setTimeout(w,2000)})()})}
function ctl(){if(N.serviceWorker.controller)return Promise.resolve(true);
 return new Promise(function(res){var t=setTimeout(function(){res(!!N.serviceWorker.controller)},15000);
  N.serviceWorker.addEventListener('controllerchange',function(){clearTimeout(t);res(true)})})}
// sw.js lưu trong lúc trả phản hồi: chờ một chút cho bản lưu xuất hiện
function stored(u){var n=0;return(function p(){return has(u).then(function(r){return r||++n>20?!!r:wait(150).then(p)})})()}
function one(it){
 var et=it.old&&it.old.headers.get('etag'),o=et?{cache:'no-store',headers:{'If-None-Match':et}}:{cache:'no-cache'};
 return fetch(it.url,o).then(function(r){
  if(r.status===304)return;
  if(!r.ok){var e=new Error('http '+r.status);e.http=r.status;throw e}
  return r.arrayBuffer().then(function(){return stored(it.url)}).then(function(ok){if(!ok)throw err('loi','thieu-dung-luong')});
 });
}
// kiểm lại: mọi tệp trong danh sách (và chính danh sách) có trong bộ nhớ đệm, service worker đang điều khiển trang
function verify(items,base){
 if(!N.serviceWorker.controller||!items.length)return Promise.resolve(false);
 return Promise.all([stored(new URL('tai-nguyen.json',base).href)].concat(items.map(function(it){return has(it.url)})))
  .then(function(rs){return rs.every(Boolean)});
}

function run(force){
 if(force)cai=true; // vừa cài từ tab trình duyệt: các lần sau cũng tính là đã cài
 if(busy)return;
 if(!W.caches||!N.serviceWorker||!W.fetch||!W.Promise){set('chua-du','khong-ho-tro');return}
 busy=true;NT.loi=0;
 var canDl=cai||installed();
 if(canDl)try{if(N.storage&&N.storage.persist)N.storage.persist().catch(function(){})}catch(_){}
 var ver=((D.getElementById('appVer')||{}).textContent||'').trim(),st=getSt(),items=[],base=D.baseURI||location.href,miss=0;
 if(st.v!==ver||!st.da)st={v:ver,da:{}};
 function prog(){NT.xong=0;NT.byte_xong=0;items.forEach(function(it){if(it.ok||it.old){NT.xong++;NT.byte_xong+=it.b}});show()}
 function step(i){
  if(i>=items.length)return Promise.resolve();
  var it=items[i];if(it.ok)return step(i+1);
  var dl=!it.old; // tải mới (thiếu) hay chỉ hỏi lại tệp đã có
  return free(!dl&&!miss).then(function(on){
   if(!on)throw err(miss?'mat-mang':'san-sang');
   return one(it)}).then(function(){
   it.ok=true;st.da[it.p]=1;putSt(st);if(dl)miss--;prog();return step(i+1);
  },function(e){
   if(e&&e.nt)throw e;
   if(e&&e.http){NT.loi++;return step(i+1)} // lỗi phía máy chủ: bỏ qua, lần sau thử lại
   throw err(miss?'mat-mang':'san-sang');    // đứt mạng giữa chừng
  });
 }
 ctl().then(function(ok){if(!ok)throw err('chua-du','chua-san-sang');return fetch('tai-nguyen.json',{cache:'no-cache'})})
 .then(function(r){if(!r.ok)throw err('loi','tai-loi');return r.json()},function(e){if(e&&e.nt)throw e;throw err('mat-mang')})
 .then(function(j){
  items=(j.tep||[]).map(function(e){return{p:e[0],b:+e[1]||0,url:new URL(e[0],base).href}});
  NT.tong=items.length;NT.byte_tong=items.reduce(function(s,it){return s+it.b},0);
  return Promise.all(items.map(function(it){return has(it.url).then(function(r){it.old=r;it.ok=!!(r&&st.da[it.p])})}));
 }).then(function(){
  miss=0;NT.can_them=0;items.forEach(function(it){if(!it.old){miss++;NT.can_them+=it.b}});prog();
  // đủ tệp: báo sẵn sàng sau khi kiểm lại; còn hỏi lại tệp đổi phiên bản thì làm nền, không đổi trạng thái
  if(!miss)return verify(items,base).then(function(ok){if(!ok)throw err('chua-du','chua-san-sang');set('san-sang')});
  if(!canDl)throw err('chua-du','chua-cai');
  var c=N.connection;if(c&&(c.saveData||/2g$/.test(c.effectiveType||'')))throw err('chua-du','tiet-kiem');
  if(N.onLine===false)throw err('mat-mang');
  if(N.storage&&N.storage.estimate)return N.storage.estimate().then(function(q){
   if(q&&q.quota&&q.quota-(q.usage||0)<NT.can_them*1.2+5242880)throw err('loi','thieu-dung-luong')},function(e){if(e&&e.nt)throw e});
 }).then(function(){
  if(!canDl)return; // chưa cài: chỉ kiểm, không tải hay hỏi lại
  var c=N.connection;if(c&&(c.saveData||/2g$/.test(c.effectiveType||'')))return;
  if(miss)set('dang-tai');
  return wait(t0+5000-Date.now()).then(function(){return step(0)}); // để trang mở xong rồi mới tải
 }).then(function(){
  if(NT.loi)throw err('loi','tai-loi');
  return verify(items,base).then(function(ok){if(!ok)throw err(miss?'loi':'chua-du',miss?'tai-loi':'chua-san-sang');st.xong=1;putSt(st);set('san-sang')});
 }).then(null,function(e){
  var k=e&&e.nt||'mat-mang';
  if(k==='san-sang')return verify(items,base).then(function(ok){set(ok?'san-sang':'chua-du',ok?'':'chua-san-sang')});
  set(k,e&&e.why);
 }).then(function(){
  busy=false;
  if(NT.trang_thai==='mat-mang')setTimeout(function(){if(NT.trang_thai==='mat-mang')run()},60000);
 });
}

// ---- dòng trạng thái trong Cài đặt
function text(){
 var k=NT.trang_thai,why=NT.ly_do,p=NT.byte_tong?Math.floor(NT.byte_xong*100/NT.byte_tong):0,
  part=p+'% ('+mb(NT.byte_xong)+'/'+mb(NT.byte_tong)+' MB)';
 if(k==='san-sang')return'Sẵn sàng chơi offline.';
 if(k==='dang-tai')return'Đang tải để chơi offline: '+part+'. '+(why==='tam-dung'?'Tạm dừng trong trận, về trang chủ sẽ tải tiếp.':'Vẫn chơi được trong lúc tải.');
 if(k==='mat-mang')return'Mất mạng khi chưa tải đủ để chơi offline ('+p+'%). Có mạng lại sẽ tải tiếp.';
 if(k==='loi')return why==='thieu-dung-luong'?'Máy không đủ dung lượng để tải đủ (cần thêm khoảng '+mb(NT.can_them)+' MB). Phần đã tải vẫn chơi được.':
  'Chưa tải được '+(NT.loi?NT.loi+' tệp':'đủ tài nguyên')+' để chơi offline.';
 if(why==='chua-cai')return'Chưa tải đủ để chơi offline. Cài game ra màn hình chính để tải sẵn'+(NT.byte_tong?' ('+mb(NT.byte_tong)+' MB)':'')+'.';
 if(why==='tiet-kiem')return'Chưa tải đủ để chơi offline: máy đang bật Tiết kiệm dữ liệu.';
 if(why==='khong-ho-tro')return'Trình duyệt này không hỗ trợ chơi offline.';
 return'Chưa tải đủ để chơi offline. Mở lại game để tải tiếp.';
}
function show(){
 var el=D.getElementById('ntSt');if(!el)return;
 var k=NT.trang_thai;el.hidden=NT.ly_do==='dang-kiem'; // chưa kiểm xong lần đầu: chưa hiện gì
 el.className=k==='san-sang'?'ok':k==='loi'||k==='mat-mang'?'warn':'';
 el.querySelector('span').textContent=text();
 var bar=el.querySelector('i');bar.hidden=!(k==='dang-tai'||k==='mat-mang')||!NT.byte_tong;
 bar.style.setProperty('--p',(NT.byte_tong?Math.floor(NT.byte_xong*100/NT.byte_tong):0)+'%');
 el.querySelector('button').hidden=k!=='loi';
}
var CSS=':root{--nt-fg:#475569;--nt-ok:#15803d;--nt-warn:#b45309;--nt-track:#e2e8f0;--nt-fill:#0ea5e9;--nt-size:12px;--nt-gap:6px;--nt-bar:4px;--nt-radius:4px;'+
 '--nt-btn-bg:#fff;--nt-btn-fg:#0f172a;--nt-btn-border:#cbd5e1;--nt-toast-bg:rgba(15,23,42,.92);--nt-toast-fg:#fff;--nt-toast-size:14px;--nt-toast-radius:12px;--nt-toast-pad:10px 14px;--nt-toast-bottom:24px}'+
 '#ntSt{margin:var(--nt-gap) 0 0;text-align:center;font-size:var(--nt-size);line-height:1.4;font-weight:600;color:var(--nt-fg)}'+
 '#ntSt.ok{color:var(--nt-ok)}#ntSt.warn{color:var(--nt-warn)}'+
 '#ntSt i{display:block;height:var(--nt-bar);margin-top:4px;border-radius:var(--nt-radius);background:linear-gradient(90deg,var(--nt-fill) var(--p,0%),var(--nt-track) var(--p,0%))}'+
 '#ntSt button{margin:4px auto 0;display:block;min-height:32px;padding:0 12px;font:inherit;border-radius:var(--nt-radius);border:1px solid var(--nt-btn-border);background:var(--nt-btn-bg);color:var(--nt-btn-fg)}'+
 '#ntSt i[hidden],#ntSt button[hidden],#ntSt[hidden],#ntToast[hidden]{display:none}'+
 '#ntToast{position:fixed;left:50%;bottom:calc(var(--nt-toast-bottom) + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:2147483000;max-width:min(92vw,420px);'+
 'padding:var(--nt-toast-pad);border-radius:var(--nt-toast-radius);background:var(--nt-toast-bg);color:var(--nt-toast-fg);font-size:var(--nt-toast-size);line-height:1.4;text-align:center;pointer-events:none}';
function mount(){
 if(!D.getElementById('ntCss')){var css=D.createElement('style');css.id='ntCss';css.textContent=CSS;D.head.appendChild(css)}
 if(D.getElementById('ntSt'))return;
 var v=D.getElementById('appVer'),at=v&&v.closest&&v.closest('p');if(!at)return;
 var el=D.createElement('p');el.id='ntSt';el.setAttribute('role','status');el.setAttribute('aria-live','polite');
 el.appendChild(D.createElement('span'));el.appendChild(D.createElement('i'));
 var b=D.createElement('button');b.type='button';b.textContent='Thử lại';b.hidden=true;b.onclick=function(){run()};el.appendChild(b);
 at.parentNode.insertBefore(el,at);show();
}

// ---- chức năng cần mạng: báo ngắn khi mất mạng, không rời màn đang ở
var toastT=0;
function toast(msg){
 var el=D.getElementById('ntToast');
 if(!el){el=D.createElement('div');el.id='ntToast';el.setAttribute('role','status');el.setAttribute('aria-live','polite');D.body.appendChild(el)}
 el.textContent=msg;el.hidden=false;clearTimeout(toastT);toastT=setTimeout(function(){el.hidden=true},3500);
}
D.addEventListener('click',function(e){
 if(N.onLine!==false||!e.target||!e.target.closest)return;
 for(var i=0;i<CAN_MANG.length;i++){
  var b=D.getElementById(CAN_MANG[i][0]);
  if(b&&b.contains(e.target)){
   e.preventDefault();e.stopImmediatePropagation();
   toast('Cần có mạng để vào '+CAN_MANG[i][1]+'. Khi mất mạng vẫn chơi được Đấu nhanh, Đấu với máy và Luyện tập.');
   return;
  }
 }
},true);

W.addEventListener('load',function(){t0=Date.now();mount();run()}); // kiểm bộ nhớ đệm ngay (không tốn mạng), tải sau 5 giây
W.addEventListener('online',function(){if(NT.trang_thai==='mat-mang'||NT.trang_thai==='loi')run()});
W.addEventListener('offline',function(){if(NT.trang_thai==='dang-tai')set('mat-mang')});
W.addEventListener('appinstalled',function(){run(true)});
})();
