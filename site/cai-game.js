/* Cài game PIK! ra màn hình chính (PWA).
   - Android Chrome/Samsung/Edge: bắt sự kiện beforeinstallprompt, nút "Cài game" mở hộp cài của máy (1 chạm + xác nhận).
   - iPhone/iPad: Safari không cho trang tự cài, nên hiện hướng dẫn có hình (Chia sẻ > Thêm vào MH chính).
   - Mở trong Zalo/Messenger/Facebook...: Android mở sang Chrome bằng intent, iPhone thử mở sang Safari (x-safari-https), kèm hướng dẫn tay.
   - Link cài riêng để gửi bạn bè: https://pik-game.pages.dev/?cai=1 (mở là hiện bảng cài).
   Tệp chạy trước mã game (thẻ script thường trong <head>), nên phần đổi ?h=... thành #... xong trước khi game đọc location.hash. */
(function(){
'use strict';
var W=window,D=document,N=navigator,UA=N.userAgent||'';
// --- 1. Link chuyển từ trình duyệt trong app sang Chrome/Safari mang mã phòng trong ?h=..., trả lại thành #... cho game đọc
var Q=new URLSearchParams(location.search),AUTO=Q.has('cai');
if(Q.has('h')||Q.has('cai')){
 var h=Q.get('h');Q.delete('h');Q.delete('cai');
 var qs=Q.toString();
 try{history.replaceState(history.state,'',location.pathname+(qs?'?'+qs:'')+(h?'#'+h.replace(/^#/,''):location.hash))}catch(_){}
}
var TEST=(location.hash||'').indexOf('#test')===0;
// Trong ứng dụng Android/iOS (Capacitor, app/): mã web nằm sẵn trong ứng dụng, không cần service worker, kiểm bản mới hay nút cài.
var APP=!!(W.Capacitor&&typeof W.Capacitor.isNativePlatform==='function'&&W.Capacitor.isNativePlatform());
var PUB=APP?'https://pik-game.pages.dev/':location.origin+location.pathname;

function onHome(){var h=D.getElementById('home');return h&&!h.hidden&&!D.querySelector('.cg-bg:not([hidden])')}
// --- 2. Service worker: mạng trước, bộ nhớ đệm chỉ dùng khi mất mạng, nên không bao giờ kẹt bản cũ
// --- 2b. Bản đã cài (mở từ biểu tượng) thường chạy ngầm nhiều giờ, mở lại không tải lại trang nên không thấy bản mới.
// Mỗi lần quay lại app (và 5 phút một lần) hỏi máy chủ dấu phiên bản của trang (ETag); đổi thì tải lại khi đang ở trang chủ.
(function(){
 if(TEST||APP)return;
 var tag=null,pend=false,t0=0;
 function sig(r){return r.headers.get('etag')||r.headers.get('last-modified')||r.headers.get('content-length')}
 function check(){
  if(D.hidden||Date.now()-t0<20000)return;t0=Date.now();
  fetch(location.pathname,{method:'HEAD',cache:'no-cache'}).then(function(r){var s=r.ok&&sig(r);if(!s)return;if(tag===null)tag=s;else if(s!==tag)pend=true;if(pend&&onHome())location.reload()}).catch(function(){});
 }
 W.addEventListener('load',function(){setTimeout(check,3000)});
 D.addEventListener('visibilitychange',function(){if(!D.hidden){if(pend&&onHome())location.reload();else check()}});
 setInterval(function(){if(pend&&onHome())location.reload();else check()},300000);
})();

if('serviceWorker' in N&&(location.protocol==='https:'||location.hostname==='localhost')&&!TEST&&!APP)
 W.addEventListener('load',function(){N.serviceWorker.register('sw.js').catch(function(){})});

// --- 2c. Tải sẵn để chơi khi mất mạng (bản đã cài ra màn hình chính, hoặc ngay sau khi vừa cài).
// Danh sách: tai-nguyen.json (scripts/tai-nguyen.mjs): Three.js, mọi nhân vật, sân, âm thanh, ảnh. Service worker lưu từng tệp.
// - Không bắt chờ: tải nền từng tệp một; chỉ tải khi đang ở trang chủ và trang đang hiện, vào trận thì tạm dừng
//   (không tranh mạng với trận online). Mất mạng thì dừng, có mạng lại (hoặc mở lại game) thì tải tiếp từ chỗ dở.
// - Không tải lại tệp không đổi: tệp đã lưu được hỏi lại bằng ETag (If-None-Match), máy chủ trả 304 thì giữ bản đã lưu.
//   Chỉ hỏi lại khi số phiên bản (appVer) đổi; cùng phiên bản thì tệp đã xác nhận được bỏ qua.
// - Thiếu dung lượng: kiểm trước bằng storage.estimate; lưu không được thì dừng, bản đã lưu vẫn dùng được
//   (sw.js không xóa bộ tài nguyên này để nhường chỗ). Xin lưu trữ bền để trình duyệt không tự xóa.
// - Bỏ qua khi bật Tiết kiệm dữ liệu hoặc mạng 2G. Không đụng dữ liệu người chơi; chỉ ghi khóa pik_ngoai_tuyen.
// - Trạng thái cho kiểm thử: window.PIK_NGOAI_TUYEN. Dòng trạng thái hiện trong Cài đặt (#ntSt).
var NT=W.PIK_NGOAI_TUYEN={trang_thai:'khong-cai',xong:0,tong:0,byte_xong:0,byte_tong:0,can_them:0,loi:0},ntBusy=false,ntCai=false;
function ntGet(){try{return JSON.parse(localStorage.getItem('pik_ngoai_tuyen'))||{}}catch(_){return{}}}
function ntPut(o){try{localStorage.setItem('pik_ngoai_tuyen',JSON.stringify(o))}catch(_){}}
function ntWait(ms){return new Promise(function(r){setTimeout(r,ms)})}
function ntSet(k){NT.trang_thai=k;ntShow()}
function ntHas(u){return caches.match(u).then(function(r){return r||null},function(){return null})}
// chờ tới lúc ở trang chủ và trang đang hiện; trả false nếu mất mạng
function ntFree(){return new Promise(function(res){(function w(){
 if(N.onLine===false)return res(false);
 if(onHome()&&!D.hidden){if(NT.trang_thai!=='dang-tai')ntSet('dang-tai');return res(true)}
 if(NT.trang_thai!=='tam-dung')ntSet('tam-dung');setTimeout(w,2000)})()})}
function ntCtl(){if(N.serviceWorker.controller)return Promise.resolve(true);
 return new Promise(function(res){var t=setTimeout(function(){res(!!N.serviceWorker.controller)},15000);
  N.serviceWorker.addEventListener('controllerchange',function(){clearTimeout(t);res(true)})})}
// sw.js lưu trong lúc trả phản hồi: chờ một chút cho bản lưu xuất hiện
function ntStored(u){var n=0;return(function p(){return ntHas(u).then(function(r){return r||++n>20?!!r:ntWait(150).then(p)})})()}
function ntErr(k){var e=new Error(k);e.nt=k;return e}
function ntOne(it){
 var et=it.old&&it.old.headers.get('etag'),o=et?{cache:'no-store',headers:{'If-None-Match':et}}:{cache:'no-cache'};
 return fetch(it.url,o).then(function(r){
  if(r.status===304)return;
  if(!r.ok){var e=new Error('http '+r.status);e.http=r.status;throw e}
  return r.arrayBuffer().then(function(){return ntStored(it.url)}).then(function(ok){if(!ok)throw ntErr('thieu-dung-luong')});
 });
}
function ntRun(force){
 if(force)ntCai=true; // vừa cài từ tab trình duyệt: các lần tải tiếp cũng tính là đã cài
 if(TEST||APP||ntBusy)return;
 if(!(ntCai||installed())){ntSet('khong-cai');return}
 if(!W.caches||!N.serviceWorker||!W.fetch){ntSet('khong-ho-tro');return}
 var c=N.connection;if(c&&(c.saveData||/2g$/.test(c.effectiveType||''))){ntSet('tiet-kiem');return}
 ntBusy=true;NT.loi=0;
 try{if(N.storage&&N.storage.persist)N.storage.persist().catch(function(){})}catch(_){}
 var ver=((D.getElementById('appVer')||{}).textContent||'').trim(),st=ntGet(),items=[];
 if(st.v!==ver||!st.da)st={v:ver,da:{}};
 var base=D.baseURI||location.href;
 function prog(){NT.xong=0;NT.byte_xong=0;items.forEach(function(it){if(it.ok){NT.xong++;NT.byte_xong+=it.b}});ntShow()}
 function step(i){
  if(i>=items.length)return Promise.resolve();
  var it=items[i];if(it.ok)return step(i+1);
  return ntFree().then(function(on){if(!on)throw ntErr('mat-mang');return ntOne(it)}).then(function(){
   it.ok=true;st.da[it.p]=1;ntPut(st);prog();return step(i+1);
  },function(e){
   if(e&&e.nt)throw e;
   if(e&&e.http){NT.loi++;return step(i+1)} // tệp lỗi phía máy chủ: bỏ qua, lần mở sau thử lại
   throw ntErr('mat-mang');               // đứt mạng giữa chừng
  });
 }
 ntCtl().then(function(ok){if(!ok)throw ntErr('chua-san-sang');return fetch('tai-nguyen.json',{cache:'no-cache'})})
 .then(function(r){if(!r.ok)throw ntErr('loi');return r.json()})
 .then(function(j){
  items=(j.tep||[]).map(function(e){return{p:e[0],b:+e[1]||0,url:new URL(e[0],base).href}});
  NT.tong=items.length;NT.byte_tong=items.reduce(function(s,it){return s+it.b},0);
  return Promise.all(items.map(function(it){return ntHas(it.url).then(function(r){it.old=r;it.ok=!!(r&&st.da[it.p])})}));
 }).then(function(){
  prog();NT.can_them=0;items.forEach(function(it){if(!it.old)NT.can_them+=it.b});
  if(NT.can_them&&N.storage&&N.storage.estimate)return N.storage.estimate().then(function(q){
   if(q&&q.quota&&q.quota-(q.usage||0)<NT.can_them*1.2+5242880)throw ntErr('thieu-dung-luong')},function(){});
 }).then(function(){return step(0)})
 .then(function(){if(NT.loi)ntSet('loi');else{st.xong=1;ntPut(st);ntSet('xong')}},
  function(e){ntSet(e&&e.nt||'mat-mang')})
 .then(function(){ntBusy=false;if(NT.trang_thai==='mat-mang')setTimeout(function(){if(NT.trang_thai==='mat-mang')ntRun()},60000)});
}
function ntMB(b){return(b/1048576).toFixed(1).replace('.',',')}
function ntShow(){
 var el=D.getElementById('ntSt');if(!el)return;
 var k=NT.trang_thai,p=NT.byte_tong?Math.floor(NT.byte_xong*100/NT.byte_tong):0,
  part=p+'% ('+ntMB(NT.byte_xong)+'/'+ntMB(NT.byte_tong)+' MB)',
  T={'dang-tai':'Đang tải để chơi offline: '+part+'. Vẫn chơi được trong lúc tải.',
   'tam-dung':'Tải để chơi offline: '+part+'. Tạm dừng trong trận, về trang chủ sẽ tải tiếp.',
   'mat-mang':'Tải để chơi offline: '+part+'. Chờ có mạng để tải tiếp.',
   'thieu-dung-luong':'Máy không đủ dung lượng để tải đủ (cần thêm khoảng '+ntMB(NT.can_them)+' MB). Phần đã tải vẫn chơi được.',
   'tiet-kiem':'Đang bật Tiết kiệm dữ liệu nên chưa tải sẵn để chơi offline.',
   'loi':'Còn '+NT.loi+' tệp chưa tải được, lần mở sau sẽ thử lại.',
   'chua-san-sang':'Đang chuẩn bị chơi offline, mở lại game để tải tiếp.',
   'xong':'Sẵn sàng chơi offline.'};
 el.hidden=!T[k];if(!T[k])return;
 el.className=k==='xong'?'ok':/thieu|tiet|loi/.test(k)?'warn':'';
 el.firstChild.textContent=T[k];
 el.lastChild.hidden=k==='xong'||!NT.byte_tong;el.lastChild.style.setProperty('--p',p+'%');
}
function ntMount(){
 if(D.getElementById('ntSt'))return;
 var v=D.getElementById('appVer'),at=v&&v.closest&&v.closest('p');if(!at)return;
 var css=D.createElement('style');
 css.textContent=':root{--nt-fg:#475569;--nt-ok:#15803d;--nt-warn:#b45309;--nt-track:#e2e8f0;--nt-fill:#0ea5e9;--nt-size:12px;--nt-gap:6px;--nt-bar:4px;--nt-radius:4px}'+
  '#ntSt{margin:var(--nt-gap) 0 0;text-align:center;font-size:var(--nt-size);line-height:1.4;font-weight:600;color:var(--nt-fg)}'+
  '#ntSt.ok{color:var(--nt-ok)}#ntSt.warn{color:var(--nt-warn)}'+
  '#ntSt i{display:block;height:var(--nt-bar);margin-top:4px;border-radius:var(--nt-radius);background:linear-gradient(90deg,var(--nt-fill) var(--p,0%),var(--nt-track) var(--p,0%))}'+
  '#ntSt i[hidden]{display:none}';
 D.head.appendChild(css);
 var el=D.createElement('p');el.id='ntSt';el.hidden=true;el.setAttribute('role','status');el.setAttribute('aria-live','polite');
 el.appendChild(D.createElement('span'));el.appendChild(D.createElement('i'));
 at.parentNode.insertBefore(el,at);ntShow();
}
if(!TEST&&!APP){
 W.addEventListener('load',function(){ntMount();setTimeout(ntRun,5000)});
 W.addEventListener('online',function(){if(/mat-mang|loi/.test(NT.trang_thai))ntRun()});
 W.addEventListener('appinstalled',function(){ntRun(true)});
}

// --- 3. Nhận diện máy
var IOS=/iPad|iPhone|iPod/.test(UA)||(N.platform==='MacIntel'&&N.maxTouchPoints>1);
var AND=/Android/i.test(UA);
var MOBILE=IOS||AND;
var INAPP=/FBAN|FBAV|FB_IAB|FBIOS|Messenger|Instagram|Zalo|Line\/|TikTok|musical_ly|BytedanceWebview|MicroMessenger|Snapchat|Twitter|LinkedInApp|GSA\//i.test(UA)||(AND&&/; wv\)/.test(UA));
var IOS_OTHER=IOS&&/CriOS|FxiOS|EdgiOS|OPiOS|YaBrowser/.test(UA); // Chrome/Firefox/Edge trên iPhone
var SAFV=+((UA.match(/Version\/(\d+)/)||[])[1]||0);   // Safari 26 = iOS 26: nút Chia sẻ nằm trong menu ⋯
function installed(){return APP||(W.matchMedia&&(matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||matchMedia('(display-mode: minimal-ui)').matches))||N.standalone===true}
var bip=null,done=false,has=false; // has: Chrome báo game đã cài trên máy này (chỉ xóa lối tắt thì vẫn tính là đã cài)
W.addEventListener('beforeinstallprompt',function(e){e.preventDefault();bip=e;refresh()});
W.addEventListener('appinstalled',function(){done=true;bip=null;try{localStorage.setItem('pik_cai','1')}catch(_){}refresh();if(sheet&&!sheet.hidden)render()});
if(N.getInstalledRelatedApps)N.getInstalledRelatedApps().then(function(a){has=(a||[]).some(function(x){return x.platform==='webapp'});if(has&&sheet&&!sheet.hidden&&!bip)render()}).catch(function(){});
W.PIK_INSTALL={open:function(){open()},can:function(){return!installed()}};
if(installed()||TEST)return;

// --- 4. Giao diện
var css='\
.cg-chip:not([hidden]){display:flex!important}\
.cg-chip{align-items:center;justify-content:center;gap:8px;width:100%;margin:0 0 10px;background:#ffd23f!important;font:800 16px "Be Vietnam Pro",sans-serif;border-radius:16px}\
.cg-chip svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}\
.cg-bg{position:fixed;inset:0;z-index:9000;background:rgba(10,16,34,.62);display:flex;align-items:flex-end;justify-content:center;padding:12px;padding-bottom:calc(12px + env(safe-area-inset-bottom,0px))}\
.cg-bg[hidden]{display:none!important}\
.cg{width:100%;max-width:420px;max-height:calc(100% - 8px);overflow:auto;background:#fff;color:#1d1f33;border:3px solid #1d1f33;border-radius:22px;box-shadow:0 6px 0 #1d1f33;padding:16px 16px 14px;font:15px/1.45 "Be Vietnam Pro",system-ui,sans-serif;position:relative}\
.cg h2{margin:0 34px 4px 0;font:800 22px/1.15 "Baloo 2",system-ui,sans-serif;display:flex;align-items:center;gap:10px}\
.cg h2 img{width:46px;height:46px;border-radius:12px;border:2px solid #1d1f33;flex:none}\
.cg p{margin:6px 0}\
.cg .cg-x{position:absolute;top:10px;right:10px;width:36px;height:36px;min-height:0;padding:0;border-radius:50%;font-size:18px;line-height:1}\
.cg .cg-go{width:100%;min-height:54px;margin-top:10px;background:#ff7a2e;color:#fff;font:800 19px "Baloo 2",sans-serif;border-radius:16px;box-shadow:0 4px 0 #1d1f33}\
.cg .cg-go:active{transform:translateY(3px);box-shadow:0 1px 0 #1d1f33}\
.cg .cg-2{width:100%;margin-top:8px;background:#fff}\
.cg .cg-lt{width:100%;margin-top:8px;border:0;background:none;color:#4b5570;font-weight:600;min-height:36px}\
.cg ol{margin:8px 0 2px;padding:0;list-style:none;counter-reset:s}\
.cg li{counter-increment:s;display:flex;gap:10px;align-items:center;padding:8px 0;border-top:1px dashed #dbe3f0}\
.cg li:first-child{border-top:0}\
.cg li:before{content:counter(s);flex:none;width:28px;height:28px;border-radius:50%;background:#1d4ed8;color:#fff;display:grid;place-items:center;font:800 15px "Baloo 2",sans-serif}\
.cg .ic{display:inline-grid;place-items:center;vertical-align:middle;min-width:30px;height:30px;padding:0 6px;border:2px solid #1d1f33;border-radius:9px;background:#f2f6ff;margin:0 2px;font-weight:800}\
.cg .ic svg{width:20px;height:20px;fill:none;stroke:#1d4ed8;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}\
.cg .row{display:flex;align-items:center;gap:8px;border:2px solid #1d1f33;border-radius:12px;padding:6px 10px;background:#f7f9fc;margin-top:4px;font-weight:700}\
.cg .row .tg{margin-left:auto;width:38px;height:22px;border-radius:12px;background:#34c759;position:relative}\
.cg .row .tg:after{content:"";position:absolute;right:2px;top:2px;width:18px;height:18px;border-radius:50%;background:#fff}\
.cg .note{font-size:13px;color:#4b5570;margin-top:8px}\
.cg .ok{font:800 18px "Baloo 2",sans-serif;color:#15803d}\
.cg-bg.top{align-items:flex-start;padding-top:calc(12px + env(safe-area-inset-top,0px));padding-bottom:84px}\
.cg-arrow{position:fixed;z-index:9001;display:flex;flex-direction:column;align-items:center;line-height:1;pointer-events:none;color:#ffd23f;animation:cgb 1s ease-in-out infinite}\
.cg-arrow b{font-size:44px;filter:drop-shadow(0 2px 0 #1d1f33)}\
.cg-arrow i{font:800 14px "Be Vietnam Pro",sans-serif;font-style:normal;color:#fff;background:#1d1f33;border-radius:10px;padding:3px 8px;margin:2px 0}\
.cg-arrow.dn{left:50%;bottom:calc(6px + env(safe-area-inset-bottom,0px));transform:translateX(-50%)}\
.cg-arrow.dnr{right:12px;bottom:calc(6px + env(safe-area-inset-bottom,0px))}\
.cg-arrow.upr{right:14px;top:6px}\
@keyframes cgb{0%,100%{translate:0 0}50%{translate:0 8px}}\
.cg-arrow.upr{animation-name:cgu}@keyframes cgu{0%,100%{translate:0 0}50%{translate:0 -8px}}';
var SHARE='<span class="ic" aria-label="nút Chia sẻ"><svg viewBox="0 0 24 24"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M6 11H5v9h14v-9h-1"/></svg></span>';
var PLUS='<span class="ic" aria-label="dấu cộng"><svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg></span>';
var MORE='<span class="ic" aria-label="nút ba chấm">⋯</span>',DOTS='<span class="ic" aria-label="nút ba chấm dọc">⋮</span>';
var DLI='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v11M7.5 9.5 12 14l4.5-4.5M5 17v3h14v-3"/></svg>';
var sheet,box,arrow,chip;
function el(t,c,h){var e=D.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e}
function build(){
 if(sheet)return;
 var st=el('style');st.textContent=css;D.head.appendChild(st);
 sheet=el('div','cg-bg');sheet.hidden=true;sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true');sheet.setAttribute('aria-label','Cài game PIK!');
 box=el('div','cg');sheet.appendChild(box);D.body.appendChild(sheet);
 arrow=el('div','cg-arrow');arrow.hidden=true;arrow.setAttribute('aria-hidden','true');D.body.appendChild(arrow);
 sheet.addEventListener('click',function(e){if(e.target===sheet)close(true)});
 // chạm trong bảng không lọt xuống game (game gắn lại mục lịch sử sau mỗi lần chạm)
 ['pointerdown','touchstart','touchend','pointerup'].forEach(function(t){sheet.addEventListener(t,function(e){e.stopPropagation()},{passive:true})});
}
function shareLink(){return PUB+'?cai=1'}
function plainLink(){return PUB+'?cai=1'+(location.hash&&location.hash.length>1?'&h='+encodeURIComponent(location.hash.slice(1)):'')}
function openChrome(){ // Android: thoát trình duyệt trong app sang Chrome, giữ mã phòng
 var u=plainLink().replace(/^https?:\/\//,'');
 location.href='intent://'+u+'#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url='+encodeURIComponent('https://'+u)+';end';
}
function openSafari(){location.href='x-safari-'+plainLink()}
function copyLink(btn){
 var t=plainLink();
 var ok=function(){btn.textContent='Đã chép link ✓'};
 if(N.clipboard&&N.clipboard.writeText)N.clipboard.writeText(t).then(ok,function(){prompt('Chép link này:',t)});else prompt('Chép link này:',t);
}
function sendFriends(){
 var d={title:'PIK!',text:'Chơi pickleball 3D với mình! Bấm link là cài được game:',url:shareLink()};
 if(N.share)N.share(d).catch(function(){});else{try{N.clipboard.writeText(d.text+' '+d.url)}catch(_){}alert('Đã chép link cài game, dán vào Zalo/Messenger gửi bạn bè nhé.')}
}
function head(){return '<button class="cg-x" aria-label="Đóng">✕</button><h2><img src="icons/icon-192.png" alt="">Cài PIK! ra màn hình chính</h2>'}
function render(){
 build();arrow.hidden=true;arrow.className='cg-arrow';
 var h=head(),a='';
 if(done){
  h+='<p class="ok">Đã cài xong!</p><p>Biểu tượng <b>PIK!</b> đã nằm trên màn hình chính. Lần sau bấm vào đó để chơi toàn màn hình, không cần mở trình duyệt.</p><button class="cg-go" data-a="x">Chơi tiếp</button>';
 }else if(INAPP&&AND){
  h+='<p>Bạn đang mở trong ứng dụng (Zalo, Messenger...). Ở đây không cài được, cần mở bằng <b>Chrome</b>.</p><button class="cg-go" data-a="chrome">Mở bằng Chrome</button>'+
   '<p class="note">Nếu nút không chạy: bấm '+DOTS+' ở góc trên, chọn <b>Mở bằng trình duyệt</b>. Sang Chrome bảng cài sẽ hiện lại.</p><button class="cg-2" data-a="copy">Chép link</button>';
 }else if(INAPP&&IOS){
  h+='<p>Bạn đang mở trong ứng dụng (Zalo, Messenger...). iPhone chỉ cài được từ <b>Safari</b>.</p><button class="cg-go" data-a="safari">Mở bằng Safari</button>'+
   '<p class="note">Nếu nút không chạy: bấm '+MORE+' hoặc biểu tượng la bàn ở góc, chọn <b>Mở bằng Safari</b> (hoặc <b>Mở trong trình duyệt</b>). Hoặc chép link rồi dán vào Safari.</p><button class="cg-2" data-a="copy">Chép link</button>';
  a='upr';
 }else if(IOS){
  var sh=IOS_OTHER?'Bấm '+SHARE+' <b>Chia sẻ</b> ở thanh địa chỉ (góc trên bên phải)':SAFV>=26?'Bấm '+MORE+' ở thanh dưới, rồi bấm '+SHARE+' <b>Chia sẻ</b>':'Bấm '+SHARE+' <b>Chia sẻ</b> ở thanh dưới màn hình';
  h+='<p>Làm 3 bước, mất 10 giây:</p><ol>'+
   '<li><span>'+sh+'</span></li>'+
   '<li><span>Kéo xuống, chọn '+PLUS+' <b>Thêm vào MH chính</b></span></li>'+
   '<li><span>Để bật <b>Mở dưới dạng ứng dụng web</b> rồi bấm <b>Thêm</b> ở góc trên<div class="row">Mở dưới dạng ứng dụng web<span class="tg"></span></div></span></li></ol>'+
   '<p class="note">iPhone không cho trang web tự cài, nên cần 3 bước tay này (Apple chặn). Cài xong bấm biểu tượng PIK! để chơi toàn màn hình. Biểu tượng PIK! giữ tiến độ riêng, không chung với lúc chơi trong Safari.</p>';
  a=IOS_OTHER?'upr':(SAFV>=26?'dnr':'dn');
 }else if(has&&!bip){
  h+='<p class="ok">PIK! đã được cài trên máy này.</p>'+(AND?
   '<p>Nếu bạn chỉ xóa biểu tượng ngoài màn hình chính thì game vẫn còn. Để có lại biểu tượng: vào <b>Cài đặt</b> của máy, chọn <b>Ứng dụng</b>, tìm <b>PIK!</b>, bấm <b>Gỡ cài đặt</b>. Sau đó mở lại link này, nút "Cài game" sẽ hiện ra.</p>':
   '<p>Bấm <b>Mở trong ứng dụng</b> ở cuối thanh địa chỉ để chơi.</p><p>Nếu bạn chỉ xóa biểu tượng ngoài màn hình nền thì game vẫn còn trong Chrome. Muốn có lại biểu tượng: gõ <b>chrome://apps</b> vào thanh địa chỉ, nhấp phải vào PIK!, chọn <b>Tạo lối tắt</b>. Hoặc chọn <b>Xóa khỏi Chrome</b> rồi mở lại link này để cài lại từ đầu.</p>');
 }else if(bip){
  h+='<p>Bấm nút dưới, rồi bấm <b>Cài đặt</b> trong hộp hiện ra. Biểu tượng PIK! sẽ có ngay trên màn hình chính, chơi toàn màn hình như ứng dụng.</p><button class="cg-go" data-a="install">'+DLI.replace('<svg','<svg style="width:22px;height:22px;vertical-align:-4px;fill:none;stroke:#fff;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round"')+' Cài game</button>';
 }else if(AND){
  h+='<p>Làm 2 bước:</p><ol><li><span>Bấm '+DOTS+' ở góc trên bên phải trình duyệt</span></li><li><span>Chọn <b>Cài đặt ứng dụng</b> hoặc <b>Thêm vào màn hình chính</b>, rồi bấm <b>Cài đặt</b></span></li></ol>'+
   '<p class="note">Trên Chrome, nút "Cài game" 1 chạm sẽ hiện sau vài giây. Nếu menu chỉ có <b>Mở PIK!</b> thì game đã cài rồi: muốn cài lại biểu tượng thì vào Cài đặt của máy > Ứng dụng > PIK! > Gỡ cài đặt, rồi mở lại link này.</p>';
  a='upr';
 }else{
  h+='<p>Mở link này trên điện thoại để cài game ra màn hình chính. Trên máy tính dùng Chrome hoặc Edge: bấm biểu tượng cài ở cuối thanh địa chỉ.</p><p class="note">Nếu thanh địa chỉ có nút <b>Mở trong ứng dụng</b> thì game đã cài rồi, bấm nút đó để chơi. Muốn có lại biểu tượng ngoài màn hình nền: gõ <b>chrome://apps</b>, nhấp phải vào PIK!, chọn <b>Tạo lối tắt</b>.</p>';
 }
 if(!done)h+='<button class="cg-2" data-a="send">Gửi link cài game cho bạn bè</button><button class="cg-lt" data-a="later">Để sau, chơi luôn</button>';
 box.innerHTML=h;
 sheet.classList.toggle('top',a==='dn'||a==='dnr');
 if(a&&!sheet.hidden){arrow.innerHTML=a==='upr'?'<b>⬆</b><i>bấm ở đây</i>':'<i>bấm ở đây</i><b>⬇</b>';arrow.classList.add(a);arrow.hidden=false}
 box.querySelectorAll('[data-a],.cg-x').forEach(function(b){b.onclick=function(){act(b.getAttribute('data-a')||'x',b)}});
}
function act(k,b){
 if(k==='install'&&bip){var e=bip;bip=null;e.prompt();(e.userChoice||Promise.resolve({})).then(function(r){if(r&&r.outcome==='accepted'){done=true;try{localStorage.setItem('pik_cai','1')}catch(_){}}render();refresh()});return}
 if(k==='chrome')return openChrome();
 if(k==='safari')return openSafari();
 if(k==='copy')return copyLink(b);
 if(k==='send')return sendFriends();
 close(k==='later'||k==='x');
}
function open(){build();sheet.hidden=false;render()}
function close(skip){if(!sheet)return;sheet.hidden=true;arrow.hidden=true;if(skip&&!done)try{localStorage.setItem('pik_cai_skip',String(Date.now()))}catch(_){}}
W.addEventListener('keydown',function(e){if(e.key==='Escape'&&sheet&&!sheet.hidden){e.stopPropagation();close(true)}},true);
// nút Back của Android: đóng bảng cài trước
W.addEventListener('popstate',function(e){if(sheet&&!sheet.hidden){close(true);e.stopImmediatePropagation();try{history.pushState({pik:1},'')}catch(_){}}},true);

// nút vàng "Cài game ra màn hình chính" ở trang chủ, ngay trên nút Học chơi / Đấu nhanh
function refresh(){
 if(!chip)return;
 chip.hidden=done||installed()||!(MOBILE||bip);
 if(sheet&&!sheet.hidden&&!done)render();
}
function boot(){
 var at=D.getElementById('bNew')||D.getElementById('bQuick');
 if(at&&!chip){chip=el('button','cg-chip',DLI+'<span>Cài game ra màn hình chính</span>');chip.id='hCai';chip.onclick=function(){open()};at.parentNode.insertBefore(chip,at)}
 refresh();
 // tự mở bảng: link ?cai=1, hoặc lần đầu mở trên điện thoại (không phải link vào phòng/giải), "Để sau" thì 3 ngày mới nhắc lại
 var room=/pik-|giai-/i.test(location.hash||''),skip=0;
 try{skip=+localStorage.getItem('pik_cai_skip')||0}catch(_){}
 if(AUTO||(MOBILE&&!room&&Date.now()-skip>3*864e5))setTimeout(function(){if(!installed())open()},AUTO?400:1500);
}
if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',boot);else boot();
})();
