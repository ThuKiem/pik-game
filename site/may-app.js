/* PIK! chạy trong ứng dụng Android/iOS (Capacitor, thư mục app/). Trên trình duyệt tệp này không làm gì.
   Chạy trước mã game (thẻ script thường trong <head>), sau cai-game.js.
   - window.PIK_APP: {native, platform, origin, exit()}. origin là địa chỉ web thật để tạo link mời, link đăng nhập,
     gọi /api/ice, vì trong ứng dụng location.origin là https://localhost hoặc capacitor://localhost.
   - Rung: navigator.vibrate(ms) gọi Haptics (iPhone không có navigator.vibrate).
   - Xoay màn hình: WebView Android không có screen.orientation.lock(), nên lock()/unlock() gọi plugin ManHinh của vỏ ứng dụng (ManHinhPlugin.java).
   - Nút Quay lại của Android: lùi lịch sử để game tự xử lý (game đã có luồng popstate); hết lịch sử thì thu nhỏ ứng dụng.
   - Ứng dụng chuyển xuống nền: phát sự kiện 'pik:nen' để game tạm dừng trận.
   Gọi plugin bằng Capacitor.nativePromise/nativeCallback của cầu nối (không cần gói @capacitor/core trong trang). */
(function(){
'use strict';
var W=window,C=W.Capacitor;
if(!C||typeof C.isNativePlatform!=='function'||!C.isNativePlatform())return;
var has=function(p){try{return C.isPluginAvailable(p)}catch(_){return false}};
var call=function(p,m,o){try{return C.nativePromise(p,m,o||{}).catch(function(){})}catch(_){return Promise.resolve()}};
var listen=function(p,ev,f){try{C.nativeCallback(p,'addListener',{eventName:ev},function(d,err){if(!err)f(d||{})})}catch(_){}};
var app={native:true,platform:C.getPlatform(),origin:'https://pik-game.pages.dev',
 // Android: đưa ứng dụng xuống nền như nút Home (không tắt hẳn, giữ trạng thái); iOS không cho ứng dụng tự thoát.
 exit:function(){if(app.platform==='android'&&has('App'))call('App','minimizeApp')}};
W.PIK_APP=app;
if(has('Haptics'))try{Object.defineProperty(navigator,'vibrate',{configurable:true,value:function(ms){
 var n=Array.isArray(ms)?ms[0]:+ms;if(n>0)call('Haptics','impact',{style:n>=25?'MEDIUM':'LIGHT'});return true}})}catch(_){}
if(has('ManHinh')&&W.screen&&screen.orientation)try{
 Object.defineProperty(screen.orientation,'lock',{configurable:true,writable:true,value:function(h){return C.nativePromise('ManHinh','khoa',{huong:String(h)})}});
 Object.defineProperty(screen.orientation,'unlock',{configurable:true,writable:true,value:function(){call('ManHinh','khoa',{huong:''})}})}catch(_){}
if(has('App')){
 listen('App','backButton',function(d){if(d.canGoBack)history.back();else app.exit()});
 listen('App','appStateChange',function(d){if(d.isActive===false)W.dispatchEvent(new Event('pik:nen'))});
}
})();
