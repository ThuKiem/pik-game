/* Cài game PIK! ra màn hình chính (PWA).
   - Android Chrome / Windows Chrome / Windows Edge: ưu tiên nút "Cài ngay" 1 chạm khi có beforeinstallprompt; có hướng dẫn thủ công riêng từng nền tảng.
   - iPhone Safari / iPad Safari: tách hướng dẫn riêng (thanh dưới vs góc trên phải).
   - Zalo / Messenger / Facebook...: hướng dẫn mở bằng Chrome/Safari và chép liên kết.
   - Link cài riêng: https://pik-game.pages.dev/?cai=1 (mở là hiện bảng cài).
   Tệp chạy trước mã game (thẻ script thường trong <head>), nên phần đổi ?h=... thành #... xong trước khi game đọc location.hash. */
(function(){
'use strict';
var W=window,D=document,N=navigator,UA=N.userAgent||'';
// --- 1. Link chuyển từ trình duyệt trong app sang Chrome/Safari mang mã phòng trong ?h=..., trả lại thành #... cho game đọc
var Q=new URLSearchParams(location.search),AUTO=Q.has('cai'),INV_H=Q.get('h')||'';
if(Q.has('h')||Q.has('cai')){
 var h=Q.get('h');Q.delete('h');Q.delete('cai');
 var qs=Q.toString();
 try{history.replaceState(history.state,'',location.pathname+(qs?'?'+qs:'')+(h?'#'+h.replace(/^#/,''):location.hash))}catch(_){}
}
var TEST=(location.hash||'').indexOf('#test')===0;
// Trong ứng dụng Android/iOS (Capacitor, app/): mã web nằm sẵn trong ứng dụng, không cần service worker, kiểm bản mới hay nút cài.
var APP=!!((W.PIK_APP&&W.PIK_APP.native)||(W.Capacitor&&typeof W.Capacitor.isNativePlatform==='function'&&W.Capacitor.isNativePlatform()));
var PUB=APP?'https://pik-game.pages.dev/':location.origin+location.pathname;

// --- 2. Service worker: mạng trước, bộ nhớ đệm chỉ dùng khi mất mạng, nên không bao giờ kẹt bản cũ
// --- 2b. Bản đã cài (mở từ biểu tượng) thường chạy ngầm nhiều giờ, mở lại không tải lại trang nên không thấy bản mới.
// Mỗi lần quay lại app (và 5 phút một lần) hỏi máy chủ dấu phiên bản của trang (ETag); đổi thì tải lại khi đang ở trang chủ.
(function(){
 if(TEST||APP)return;
 var tag=null,pend=false,t0=0;
 function sig(r){return r.headers.get('etag')||r.headers.get('last-modified')||r.headers.get('content-length')}
 function onHome(){var h=D.getElementById('home');return h&&!h.hidden&&!D.querySelector('.cg-bg:not([hidden])')}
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

// --- 3. Nhận diện nền tảng & trạng thái cài đặt
var IPAD=/iPad/.test(UA)||(N.platform==='MacIntel'&&N.maxTouchPoints>1);
var IPHONE=/iPhone|iPod/.test(UA);
var IOS=IPAD||IPHONE;
var AND=/Android/i.test(UA);
var MOBILE=IOS||AND;
var EDGE=/Edg\/|EdgA\/|EdgiOS\//.test(UA);
var INAPP=/FBAN|FBAV|FB_IAB|FBIOS|Messenger|Instagram|Zalo|Line\/|TikTok|musical_ly|BytedanceWebview|MicroMessenger|Snapchat|Twitter|LinkedInApp|GSA\//i.test(UA)||(AND&&/; wv\)/.test(UA));
var IOS_OTHER=IOS&&/CriOS|FxiOS|EdgiOS|OPiOS|YaBrowser/.test(UA);
var SAFV=+((UA.match(/Version\/(\d+)/)||[])[1]||0); // Safari 26 = iOS 26: nút Chia sẻ nằm trong menu ⋯

function isNative(){return APP||!!(W.PIK_APP&&W.PIK_APP.native)}
function installed(){
 if(isNative()||N.standalone===true)return true;
 return !!(W.matchMedia&&(
  matchMedia('(display-mode: standalone)').matches||
  matchMedia('(display-mode: fullscreen)').matches||
  matchMedia('(display-mode: minimal-ui)').matches||
  matchMedia('(display-mode: window-controls-overlay)').matches
 ));
}
function remembered(){try{return localStorage.getItem('pik_cai')==='1'}catch(_){return false}}
function setRemembered(on){try{if(on)localStorage.setItem('pik_cai','1');else localStorage.removeItem('pik_cai')}catch(_){}}

var bip=null,done=false,has=false;
function likelyInstalled(){return !bip&&(done||has||remembered())}

W.addEventListener('beforeinstallprompt',function(e){
 e.preventDefault();
 bip=e;done=false;has=false;
 setRemembered(false);
 refresh();
});
W.addEventListener('appinstalled',function(){
 done=true;bip=null;
 setRemembered(true);
 refresh();
 if(sheet&&!sheet.hidden)render();
});
if(N.getInstalledRelatedApps&&!TEST&&!APP){
 N.getInstalledRelatedApps().then(function(a){
  has=(a||[]).some(function(x){return x.platform==='webapp'});
  refresh();
 }).catch(function(){});
}

W.PIK_INSTALL={
 open:function(){if(!installed())open()},
 can:function(){return !installed()},
 state:function(){return {installed:installed(),bip:!!bip,done:done,has:has,remembered:remembered(),likelyInstalled:likelyInstalled()}}
};

function hideSettingsEntry(){
 var b=D.getElementById('bCaiS');
 if(b)b.hidden=true;
}
if(installed()||TEST){
 if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',hideSettingsEntry);else hideSettingsEntry();
 return;
}

// --- 4. Giao diện (toàn bộ hình thức dùng CSS variables theo docs/kien-truc.md)
var css='\
:root{\
 --cg-ink:var(--ink,#1d1f33);\
 --cg-mut:var(--mut,#4b5570);\
 --cg-bg:#fff;\
 --cg-sub:#f7f9fc;\
 --cg-ic-bg:#f2f6ff;\
 --cg-line:var(--line,#dbe3f0);\
 --cg-y:var(--y,#ffd23f);\
 --cg-accent:#ff7a2e;\
 --cg-accent-ink:#fff;\
 --cg-blue:var(--giu,#1d4ed8);\
 --cg-ok:#15803d;\
 --cg-tg:#34c759;\
 --cg-scrim:rgba(10,16,34,.62);\
 --cg-font:"Be Vietnam Pro",system-ui,sans-serif;\
 --cg-head-font:"Baloo 2",system-ui,sans-serif;\
 --cg-fs:15px;\
 --cg-fs-sm:13px;\
 --cg-fs-btn:15px;\
 --cg-fs-cta:19px;\
 --cg-fs-h2:21px;\
 --cg-fs-ok:18px;\
 --cg-tap:44px;\
 --cg-cta-h:52px;\
 --cg-bw:3px;\
 --cg-bw-sm:2px;\
 --cg-rad-card:14px;\
 --cg-rad-btn:12px;\
 --cg-rad-ic:9px;\
 --cg-rad-full:999px;\
 --cg-pad:16px;\
 --cg-pad-sm:10px;\
 --cg-gap:10px;\
 --cg-gap-sm:8px;\
 --cg-sh:0 6px 0 var(--cg-ink);\
 --cg-sh-btn:0 4px 0 var(--cg-ink);\
 --cg-sh-act:0 1px 0 var(--cg-ink);\
 --cg-z:9000;\
 --cg-z-arrow:9001;\
}\
.cg-chip:not([hidden]){display:flex!important}\
.cg-chip{align-items:center;justify-content:center;gap:var(--cg-gap-sm);width:100%;min-height:var(--cg-tap);margin:0 0 var(--cg-gap);background:var(--cg-y)!important;color:var(--cg-ink);font:800 var(--cg-fs-btn) var(--cg-font);border-radius:var(--cg-rad-btn)}\
.cg-chip svg,.cg-ico{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;flex:none}\
.cg-bg{position:fixed;inset:0;z-index:var(--cg-z);background:var(--cg-scrim);display:flex;align-items:flex-end;justify-content:center;padding:calc(var(--cg-pad-sm) + var(--st,env(safe-area-inset-top,0px))) calc(var(--cg-pad-sm) + var(--sr,env(safe-area-inset-right,0px))) calc(var(--cg-pad-sm) + var(--sb,env(safe-area-inset-bottom,0px))) calc(var(--cg-pad-sm) + var(--sl,env(safe-area-inset-left,0px)))}\
.cg-bg[hidden]{display:none!important}\
.cg{zoom:var(--tls,1);width:100%;max-width:420px;max-height:100%;overflow:auto;background:var(--cg-bg);color:var(--cg-ink);border:var(--cg-bw) solid var(--cg-ink);border-radius:var(--cg-rad-card);box-shadow:var(--cg-sh);padding:var(--cg-pad);font:var(--cg-fs)/1.45 var(--cg-font);position:relative}\
.cg-in{display:grid;gap:var(--cg-gap)}\
.cg-body{display:grid;gap:var(--cg-gap-sm)}\
.cg-acts{display:grid;gap:var(--cg-gap-sm)}\
.cg h2{margin:0 calc(var(--cg-tap) + var(--cg-gap-sm)) 0 0;font:800 var(--cg-fs-h2)/1.15 var(--cg-head-font);display:flex;align-items:center;gap:var(--cg-gap)}\
.cg h2 img{width:var(--cg-tap);height:var(--cg-tap);border-radius:var(--cg-rad-btn);border:var(--cg-bw-sm) solid var(--cg-ink);flex:none}\
.cg p{margin:0}\
.cg .cg-x{position:absolute;top:var(--cg-pad-sm);right:var(--cg-pad-sm);width:var(--cg-tap);height:var(--cg-tap);min-width:var(--cg-tap);min-height:var(--cg-tap);padding:0;border-radius:50%;font-size:18px;line-height:1;display:grid;place-items:center}\
.cg .cg-go{width:100%;min-height:var(--cg-cta-h);background:var(--cg-accent);color:var(--cg-accent-ink);font:800 var(--cg-fs-cta) var(--cg-head-font);border-radius:var(--cg-rad-btn);box-shadow:var(--cg-sh-btn);display:flex;align-items:center;justify-content:center;gap:var(--cg-gap-sm)}\
.cg .cg-go:active{transform:translateY(3px);box-shadow:var(--cg-sh-act)}\
.cg .cg-2{width:100%;min-height:var(--cg-tap);background:var(--cg-bg);color:var(--cg-ink);border-radius:var(--cg-rad-btn);font:700 var(--cg-fs-btn) var(--cg-font)}\
.cg .cg-lt{width:100%;min-height:var(--cg-tap);border:0;background:none;color:var(--cg-mut);font:700 var(--cg-fs-btn) var(--cg-font);border-radius:var(--cg-rad-btn)}\
.cg ol{margin:0;padding:0;list-style:none;counter-reset:s}\
.cg li{counter-increment:s;display:flex;gap:var(--cg-gap);align-items:center;padding:var(--cg-gap-sm) 0;border-top:1px dashed var(--cg-line)}\
.cg li:first-child{border-top:0;padding-top:2px}\
.cg li:before{content:counter(s);flex:none;width:26px;height:26px;border-radius:50%;background:var(--cg-blue);color:var(--cg-accent-ink);display:grid;place-items:center;font:800 14px var(--cg-head-font)}\
.cg .ic{display:inline-grid;place-items:center;vertical-align:middle;min-width:28px;height:28px;padding:0 6px;border:var(--cg-bw-sm) solid var(--cg-ink);border-radius:var(--cg-rad-ic);background:var(--cg-ic-bg);margin:0 2px;font-weight:800}\
.cg .ic svg{width:18px;height:18px;fill:none;stroke:var(--cg-blue);stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}\
.cg .row{display:flex;align-items:center;gap:var(--cg-gap-sm);border:var(--cg-bw-sm) solid var(--cg-ink);border-radius:var(--cg-rad-btn);padding:5px var(--cg-pad-sm);background:var(--cg-sub);margin-top:4px;font-weight:700}\
.cg .row .tg{margin-left:auto;flex:none;padding:0;min-height:0;width:36px;height:20px;border-radius:var(--cg-rad-full);background:var(--cg-tg);position:relative}\
.cg .row .tg:after{content:"";position:absolute;right:2px;top:2px;width:16px;height:16px;border-radius:50%;background:var(--cg-bg)}\
.cg .note{font-size:var(--cg-fs-sm);color:var(--cg-mut)}\
.cg .ok{font:800 var(--cg-fs-ok) var(--cg-head-font);color:var(--cg-ok)}\
.cg-bg.top{align-items:flex-start;padding-bottom:calc(76px + var(--sb,env(safe-area-inset-bottom,0px)))}\
.cg-arrow{position:fixed;z-index:var(--cg-z-arrow);display:flex;flex-direction:column;align-items:center;line-height:1;pointer-events:none;color:var(--cg-y);animation:cgb 1s ease-in-out infinite}\
.cg-arrow b{font-size:40px;filter:drop-shadow(0 2px 0 var(--cg-ink))}\
.cg-arrow i{font:800 var(--cg-fs-sm) var(--cg-font);font-style:normal;color:var(--cg-accent-ink);background:var(--cg-ink);border-radius:var(--cg-rad-ic);padding:3px 8px;margin:2px 0}\
.cg-arrow.dn{left:50%;bottom:calc(6px + env(safe-area-inset-bottom,0px));transform:translateX(-50%)}\
.cg-arrow.dnr{right:calc(12px + env(safe-area-inset-right,0px));bottom:calc(6px + env(safe-area-inset-bottom,0px))}\
.cg-arrow.upr{right:calc(14px + env(safe-area-inset-right,0px));top:calc(6px + env(safe-area-inset-top,0px));animation-name:cgu}\
@keyframes cgb{0%,100%{translate:0 0}50%{translate:0 8px}}\
@keyframes cgu{0%,100%{translate:0 0}50%{translate:0 -8px}}\
@media (orientation:landscape) and (max-height:440px){\
 .cg-bg{align-items:center}\
 .cg{max-width:540px;padding:var(--cg-pad-sm) var(--cg-pad)}\
 .cg-in{grid-template-columns:1.25fr 1fr;align-items:start;column-gap:var(--cg-pad);row-gap:var(--cg-gap-sm)}\
 .cg-body{gap:6px}\
 .cg-acts{padding-top:calc(var(--cg-tap) + 4px);gap:6px}\
 .cg h2{font-size:18px;margin-right:0}\
 .cg h2 img{width:36px;height:36px}\
 .cg{font-size:var(--cg-fs-sm);line-height:1.35}\
 .cg li{padding:4px 0}\
 .cg .cg-go{min-height:var(--cg-tap);font-size:17px}\
 .cg .note{font-size:12px}\
}';

var SHARE='<span class="ic" aria-label="nút Chia sẻ"><svg viewBox="0 0 24 24"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M6 11H5v9h14v-9h-1"/></svg></span>';
var PLUS='<span class="ic" aria-label="dấu cộng"><svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg></span>';
var MORE='<span class="ic" aria-label="nút ba chấm">⋯</span>',DOTS='<span class="ic" aria-label="nút ba chấm dọc">⋮</span>';
var DLI='<svg class="cg-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v11M7.5 9.5 12 14l4.5-4.5M5 17v3h14v-3"/></svg>';
var sheet,box,arrow,chip,styled=false;

function el(t,c,h){var e=D.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e}
function ensureStyle(){
 if(styled)return;
 styled=true;
 var st=el('style');st.textContent=css;D.head.appendChild(st);
}
function build(){
 if(sheet)return;
 ensureStyle();
 sheet=el('div','cg-bg');sheet.hidden=true;sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true');sheet.setAttribute('aria-label','Cài PIK!');
 box=el('div','cg');sheet.appendChild(box);D.body.appendChild(sheet);
 arrow=el('div','cg-arrow');arrow.hidden=true;arrow.setAttribute('aria-hidden','true');D.body.appendChild(arrow);
 sheet.addEventListener('click',function(e){if(e.target===sheet)close(true)});
 ['pointerdown','touchstart','touchend','pointerup'].forEach(function(t){sheet.addEventListener(t,function(e){e.stopPropagation()},{passive:true})});
}
function shareLink(){return PUB+'?cai=1'}
function plainLink(){return PUB+'?cai=1'+(location.hash&&location.hash.length>1?'&h='+encodeURIComponent(location.hash.slice(1)):'')}
function openChrome(){
 var u=plainLink().replace(/^https?:\/\//,'');
 location.href='intent://'+u+'#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url='+encodeURIComponent('https://'+u)+';end';
}
function openSafari(){location.href='x-safari-'+plainLink()}
function copyLink(btn){
 var t=plainLink();
 var ok=function(){btn.textContent='Đã chép liên kết ✓'};
 if(N.clipboard&&N.clipboard.writeText)N.clipboard.writeText(t).then(ok,function(){prompt('Chép liên kết này:',t)});else prompt('Chép liên kết này:',t);
}
function sendFriends(){
 var d={title:'PIK!',text:'Chơi pickleball 3D với mình! Bấm link là cài được game:',url:shareLink()};
 if(N.share)N.share(d).catch(function(){});else{try{N.clipboard.writeText(d.text+' '+d.url)}catch(_){}alert('Đã chép liên kết cài game, dán vào Zalo/Messenger gửi bạn bè nhé.')}
}
function head(){return '<h2><img src="icons/icon-192.png" alt="">Cài PIK!</h2>'}

function render(){
 build();arrow.hidden=true;arrow.className='cg-arrow';
 var body=head(),acts='',a='';
 var already=likelyInstalled();

 if(done){
  body+='<p class="ok">Đã cài xong!</p><p>Biểu tượng <b>PIK!</b> đã nằm trên màn hình chính. Lần sau bấm vào đó để mở toàn màn hình.</p>';
  acts='<button class="cg-go" data-a="x">Chơi tiếp</button>';
 }else if(INAPP&&AND){
  body+='<p>Đang mở trong ứng dụng (Zalo, Messenger, Facebook...).</p><ol>'+
   '<li><span>Bấm <b>Mở bằng Chrome</b> (hoặc bấm '+DOTS+' góc trên → <b>Mở bằng trình duyệt</b>)</span></li>'+
   '<li><span>Sang Chrome, bấm <b>Cài ngay</b> để hoàn tất</span></li></ol>';
  acts='<button class="cg-go" data-a="chrome">Mở bằng Chrome</button><button class="cg-2" data-a="copy">Chép liên kết</button>';
 }else if(INAPP&&IOS){
  body+='<p>Đang mở trong ứng dụng (Zalo, Messenger, Facebook...).</p><ol>'+
   '<li><span>Bấm <b>Mở bằng Safari</b> (hoặc bấm '+MORE+' / la bàn ở góc → <b>Mở bằng Safari</b>)</span></li>'+
   '<li><span>Sang Safari, làm 3 bước thêm ra màn hình chính</span></li></ol>';
  acts='<button class="cg-go" data-a="safari">Mở bằng Safari</button><button class="cg-2" data-a="copy">Chép liên kết</button>';
  a='upr';
 }else if(bip){
  body+='<p>Bấm <b>Cài ngay</b> rồi xác nhận <b>Cài đặt</b>. Biểu tượng <b>PIK!</b> sẽ nằm sẵn trên màn hình, mở toàn màn hình và chơi ổn định hơn.</p>';
  acts='<button class="cg-go" data-a="install">'+DLI+'<span>Cài ngay</span></button>';
 }else if(IPAD){
  body+='<p>Cài trên <b>iPad Safari</b> (3 bước):</p><ol>'+
   '<li><span>Bấm '+SHARE+' <b>Chia sẻ</b> ở thanh trên bên phải</span></li>'+
   '<li><span>Chọn '+PLUS+' <b>Thêm vào MH chính</b></span></li>'+
   '<li><span>Bấm <b>Thêm</b> ở góc trên bên phải</span></li></ol>';
  a='upr';
 }else if(IPHONE){
  var sh=IOS_OTHER?'Bấm '+SHARE+' <b>Chia sẻ</b> ở thanh địa chỉ (góc trên phải)':SAFV>=26?'Bấm '+MORE+' ở thanh dưới → '+SHARE+' <b>Chia sẻ</b>':'Bấm '+SHARE+' <b>Chia sẻ</b> ở thanh dưới màn hình';
  body+='<p>Cài trên <b>iPhone Safari</b> (3 bước):</p><ol>'+
   '<li><span>'+sh+'</span></li>'+
   '<li><span>Chọn '+PLUS+' <b>Thêm vào MH chính</b></span></li>'+
   '<li><span>Giữ bật <b>Mở dưới dạng ứng dụng web</b> → bấm <b>Thêm</b><div class="row">Mở dưới dạng ứng dụng web<span class="tg"></span></div></span></li></ol>';
  a=IOS_OTHER?'upr':(SAFV>=26?'dnr':'dn');
 }else if(AND){
  if(already)body+='<p class="ok">PIK! có thể đã cài trên máy này.</p><p class="note">Nếu thiếu biểu tượng: vào <b>Cài đặt máy → Ứng dụng → PIK! → Gỡ cài đặt</b>, rồi mở lại trang để cài lại.</p>';
  body+='<p>Cài trên <b>Android Chrome</b> (2 bước):</p><ol>'+
   '<li><span>Bấm '+DOTS+' ở góc trên bên phải Chrome</span></li>'+
   '<li><span>Chọn <b>Cài đặt ứng dụng</b> (hoặc <b>Thêm vào màn hình chính</b>) → <b>Cài đặt</b></span></li></ol>';
  a='upr';
 }else if(EDGE){
  if(already)body+='<p class="ok">PIK! có thể đã cài trên Edge.</p><p class="note">Mở <b>edge://apps</b> để mở nhanh, tạo lối tắt hoặc gỡ bản cũ nếu muốn cài lại.</p>';
  body+='<p>Cài trên <b>Windows Edge</b> (2 bước):</p><ol>'+
   '<li><span>Bấm biểu tượng <b>Cài đặt ứng dụng</b> ở cuối thanh địa chỉ</span></li>'+
   '<li><span>Hoặc bấm '+MORE+' (góc trên phải) → <b>Ứng dụng</b> → <b>Cài đặt trang này dưới dạng ứng dụng</b></span></li></ol>';
 }else{
  if(already)body+='<p class="ok">PIK! có thể đã cài trên Chrome.</p><p class="note">Mở <b>chrome://apps</b> để mở nhanh, nhấp phải chọn <b>Tạo lối tắt</b> hoặc gỡ nếu muốn cài lại.</p>';
  body+='<p>Cài trên <b>Windows Chrome</b> (2 bước):</p><ol>'+
   '<li><span>Bấm biểu tượng <b>Cài đặt</b> ở cuối thanh địa chỉ</span></li>'+
   '<li><span>Hoặc bấm '+DOTS+' (góc trên phải) → <b>Truyền, lưu và chia sẻ</b> → <b>Cài đặt trang dưới dạng ứng dụng</b></span></li></ol>';
 }

 if(!done){
  if(!INAPP)acts+='<button class="cg-2" data-a="send">Gửi liên kết cài cho bạn bè</button>';
  acts+='<button class="cg-lt" data-a="later">Để sau, chơi luôn</button>';
 }
 box.innerHTML='<button class="cg-x" aria-label="Đóng">✕</button><div class="cg-in"><div class="cg-body">'+body+'</div><div class="cg-acts">'+acts+'</div></div>';
 sheet.classList.toggle('top',a==='dn'||a==='dnr');
 if(a&&!sheet.hidden){arrow.innerHTML=a==='upr'?'<b>⬆</b><i>bấm ở đây</i>':'<i>bấm ở đây</i><b>⬇</b>';arrow.classList.add(a);arrow.hidden=false}
 box.querySelectorAll('[data-a],.cg-x').forEach(function(b){b.onclick=function(){act(b.getAttribute('data-a')||'x',b)}});
}

function act(k,b){
 if(k==='install'&&bip){
  var e=bip;bip=null;
  e.prompt();
  (e.userChoice||Promise.resolve({})).then(function(r){
   if(r&&r.outcome==='accepted'){done=true;setRemembered(true)}
   render();refresh();
  });
  return;
 }
 if(k==='chrome')return openChrome();
 if(k==='safari')return openSafari();
 if(k==='copy')return copyLink(b);
 if(k==='send')return sendFriends();
 close(k==='later'||k==='x');
}
function open(){build();sheet.hidden=false;render()}
function close(skip){
 if(!sheet)return;
 sheet.hidden=true;arrow.hidden=true;
 if(skip&&!done)try{localStorage.setItem('pik_cai_skip',String(Date.now()))}catch(_){}
}
W.addEventListener('keydown',function(e){if(e.key==='Escape'&&sheet&&!sheet.hidden){e.stopPropagation();close(true)}},true);
W.addEventListener('popstate',function(e){if(sheet&&!sheet.hidden){close(true);e.stopImmediatePropagation();try{history.pushState({pik:1},'')}catch(_){}}},true);

function inMatchContext(){
 var h=D.getElementById('home'),acc=D.getElementById('accountSettings'),st=D.getElementById('settings');
 if(h&&h.hidden)return true;
 if(st&&!st.hidden&&acc&&acc.hidden)return true;
 return false;
}
function canAutoOpen(){
 var h=D.getElementById('home');
 if(!h||h.hidden)return false;
 if(D.querySelector('.scr:not(#home):not([hidden]),.ov:not([hidden])'))return false;
 if(D.body&&(D.body.classList.contains('duoCourt')||D.body.classList.contains('drilling')))return false;
 if(sheet&&!sheet.hidden)return false;
 return true;
}

function refresh(){
 var inst=installed();
 if(chip)chip.hidden=inst||likelyInstalled();
 var sb=D.getElementById('bCaiS');
 if(sb){
  sb.hidden=inst||inMatchContext();
  if(!inst)sb.textContent=bip?'Cài PIK! ngay':likelyInstalled()?'Cài ứng dụng PIK! (hướng dẫn)':'Cài ứng dụng PIK!';
 }
 if(sheet&&!sheet.hidden&&!done)render();
}

function boot(){
 if(installed()){hideSettingsEntry();return}
 ensureStyle();
 var at=D.getElementById('bNew')||D.getElementById('bQuick');
 if(at&&!chip){
  chip=el('button','cg-chip',DLI+'<span>Cài PIK!</span>');
  chip.id='hCai';
  chip.onclick=function(){open()};
  at.parentNode.insertBefore(chip,at);
 }
 var sb=D.getElementById('bCaiS');
 if(sb){
  sb.onclick=function(){
   var st=D.getElementById('settings');
   if(st)st.hidden=true;
   open();
  };
 }
 refresh();
 // Ưu tiên link mời phòng/nhóm/giải trước (kể cả khi có ?cai=1&h=...).
 // Tự mở bảng: ?cai=1 (không có link mời), hoặc mobile lần đầu trên trang chủ (nghỉ 7 ngày sau khi bấm Để sau). Không tự bật trên desktop.
 var room=/pik-|giai-|nhom=|phong=/i.test((location.hash||'')+' '+INV_H),skip=0;
 try{skip=+localStorage.getItem('pik_cai_skip')||0}catch(_){}
 if(!room&&AUTO){
  setTimeout(function(){if(!installed()&&canAutoOpen())open()},400);
 }else if(!room&&MOBILE&&!likelyInstalled()&&Date.now()-skip>7*864e5){
  setTimeout(function(){if(!installed()&&!likelyInstalled()&&canAutoOpen())open()},1500);
 }
}
if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',boot);else boot();
})();
