/* PIK! chơi khi mất mạng (PWA). Chạy sau cai-game.js, trước mã game (thẻ script thường trong <head>).
   Viết theo ES5 như cai-game.js: tệp còn chạy trong trình duyệt nhúng cũ. Thiết kế: docs/pwa-hieu-nang.md mục 6 và 7.

   1. Kho phiên bản (bản đã cài; sw.js đọc khi mất mạng):
      - kho-pik-tep: mỗi nội dung lưu một lần, khóa /__kho/<mã băm SHA-256>. Hai phiên bản dùng chung tệp không đổi.
      - kho-pik-ban: bảng mỗi phiên bản (đường dẫn -> mã băm) và con trỏ /__kho/hien-tai. Mã phiên bản là mã băm của bảng,
        gồm cả mã băm index.html, nên hai bản cùng appVer khác nội dung là hai bản.
      - Cập nhật: ghi bảng bản mới, chép tệp đúng mã băm đang có (pik-v2, kho), tải phần thiếu (băm trước khi lưu), rồi mới
        chuyển con trỏ. Lỗi, mất mạng, hết dung lượng hay đóng trình duyệt giữa chừng thì con trỏ đứng yên: bản cũ vẫn trọn
        vẹn; lần sau làm tiếp, không tải lại tệp đã có. Sau khi chuyển: xóa nội dung không còn bản nào dùng, bỏ bản trùng
        trong pik-v2 (khi sw.js đang chạy đọc được kho).
      - Chỉ tải khi đã cài (hoặc vừa cài từ tab), đang ở trang chủ và trang đang hiện; không khi Tiết kiệm dữ liệu hay 2G.
      - Các tab cập nhật lần lượt (Web Locks). Quay lui: "kho": false trong tai-nguyen.json chép bản đang dùng về pik-v2.
   2. Năm trạng thái thống nhất (window.PIK_NGOAI_TUYEN.trang_thai), lý do chi tiết ở .ly_do:
      chua-du (chua-cai, tiet-kiem, chua-san-sang, khong-ho-tro, tat) · dang-tai (tam-dung) · san-sang ·
      mat-mang (mất mạng khi chưa tải đủ) · loi (thieu-dung-luong, tai-loi; có nút Thử lại).
      .co_ban: đang tải bản mới mà bản hiện có vẫn chơi offline được. Dòng #ntSt nằm trong Cài đặt, trên số phiên bản.
   3. Chức năng cần mạng (CAN_MANG) bấm khi mất mạng: báo ngắn, giữ nguyên màn đang ở, không đổi trạng thái game.
   Không đụng dữ liệu người chơi. localStorage: chỉ xóa khóa pik_ngoai_tuyen của #113 (không dùng nữa). */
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

var NT=W.PIK_NGOAI_TUYEN={trang_thai:'chua-du',ly_do:'dang-kiem',xong:0,tong:0,byte_xong:0,byte_tong:0,can_them:0,loi:0,ban:'',co_ban:false},
 busy=false,cai=false,t0=Date.now();
var MANG={'X-PIK-Chi-Mang':'1'}; // sw.js: không trả bản lưu thay khi mất mạng, không tự lưu (trang lưu vào kho)
// Kho (sw.js đọc khi mất mạng). Tên không bắt đầu bằng "pik-": sw.js v.112–114 xóa mọi bộ pik-* khác pik-v2,
// ngoai-tuyen.js v.113–114 đọc mọi bộ pik-*. Quay lui vì thế không xóa kho, và bản cũ không đọc nhầm kho.
var KHO_TEP='kho-pik-tep',KHO_BAN='kho-pik-ban',BASE='';
function kTep(h){return BASE+'__kho/'+h}
function kBan(id){return BASE+'__kho/ban/'+id}
function kPtr(){return BASE+'__kho/hien-tai'}
NT.chay=function(){run()};NT.san=[];
function set(k,why){NT.trang_thai=k;NT.ly_do=why||'';show()}
function err(k,why){var e=new Error(k);e.nt=k;e.why=why||'';return e}
// Đợi mọi luồng dừng trước khi nhả khóa kho, kể cả khi một luồng lỗi.
function pool(list,f,n){
 var i=0,failed=null,jobs=[];
 function take(){
  if(failed||i>=list.length)return;
  var item=list[i++];
  return Promise.resolve().then(function(){return f(item)}).then(take,function(e){failed=e||err('loi','tai-loi')});
 }
 while(jobs.length<n&&i<list.length)jobs.push(take());
 return Promise.all(jobs).then(function(){if(failed)throw failed});
}
var allowMobile=false;
function blocked(){
 var c=N.connection;
 if(c&&(c.saveData||/2g$/.test(c.effectiveType||'')))return 'tiet-kiem';
 return c&&c.type==='cellular'&&!allowMobile?'di-dong':'';
}
function lanes(c){
 if(!c||c.type==='cellular'||c.effectiveType==='3g')return 2;
 return c.type==='wifi'||c.type==='ethernet'?6:4;
}
function each(list,f){return list.reduce(function(p,x){return p.then(function(){return f(x)})},Promise.resolve())}
function readJSON(c,k){return c.match(k).then(function(r){return r?r.json():null}).then(null,function(){return null})}
function putJSON(c,k,o){return c.put(k,new Response(JSON.stringify(o),{headers:{'content-type':'application/json'}}))}
function quota(e){return e&&(e.name==='QuotaExceededError'||e.code===22)}
// chờ tới lúc ở trang chủ và trang đang hiện; trả false nếu mất mạng
function free(){return new Promise(function(res){(function w(){
 if(N.onLine===false)return res(false);
 if(onHome()&&!D.hidden){if(NT.trang_thai!=='dang-tai'||NT.ly_do)set('dang-tai');return res(true)}
 if(NT.ly_do!=='tam-dung')set('dang-tai','tam-dung');setTimeout(w,2000)})()})}
function ctl(){if(N.serviceWorker.controller)return Promise.resolve(true);
 return new Promise(function(res){var t=setTimeout(function(){res(!!N.serviceWorker.controller)},15000);
  N.serviceWorker.addEventListener('controllerchange',function(){clearTimeout(t);res(true)})})}
function hex(buf){return crypto.subtle.digest('SHA-256',buf).then(function(d){var a=new Uint8Array(d),s='';for(var i=0;i<8;i++)s+=(a[i]<16?'0':'')+a[i].toString(16);return s})}
function utf8(s){return new TextEncoder().encode(s)}
// các tab cùng cập nhật thì lần lượt (Web Locks); trình duyệt không có thì vẫn an toàn vì mọi bước ghi lặp lại được
function lock(fn){return N.locks&&N.locks.request?N.locks.request('pik-kho',function(){return fn()}):fn()}
// bộ nhớ đệm chạy (pik-*, của sw.js): url -> phản hồi; dùng để chép sang kho không cần tải lại (người dùng v.112–114)
function runtime(){var m={};return caches.keys().then(function(ns){
 return each(ns.filter(function(n){return /^pik-/.test(n)}),function(n){return caches.open(n).then(function(c){return c.matchAll()})
  .then(function(rs){rs.forEach(function(r){if(r.url&&!m[r.url])m[r.url]=r})})});
}).then(function(){return m},function(){return m})}
// phản hồi được phép lưu (như storable() của sw.js): không private, không no-store, không Vary: *
function allowed(headers){
 var cc=(headers&&headers.get('cache-control')||'').toLowerCase();
 if(/(^|[,\s])(no-store|private)([,\s=]|$)/.test(cc))return false;
 return !(headers&&(headers.get('vary')||'').split(',').some(function(v){return v.trim()==='*'}));
}
// kiểm danh sách trước khi ghi kho: không rỗng, đủ số tệp, có trang chính, đường dẫn hợp lệ và không trùng, mã băm đúng dạng,
// và bam_ds khớp các mục (danh sách không bị cắt hay sửa dở). Trả mã phiên bản (bam_ds) hoặc ném lỗi.
var PATH=/^(\.\/|[A-Za-z0-9_-][A-Za-z0-9_.-]*(\/[A-Za-z0-9_-][A-Za-z0-9_.-]*)*)$/;
function validList(j){
 var t=j&&j.tep,seen={},home=false;
 if(!Array.isArray(t)||!t.length||j.so_tep!==t.length||!/^[0-9a-f]{16}$/.test(j.bam_ds||''))return Promise.reject(err('loi','tai-loi'));
 for(var i=0;i<t.length;i++){
  var e=t[i];
  if(!Array.isArray(e)||typeof e[0]!=='string'||!PATH.test(e[0])||/(^|\/)\.\.?(\/|$)/.test(e[0].replace(/^\.\/$/,''))||/^(api|__kho)(\/|$)|^_/.test(e[0])||
   !(e[1]>=0&&e[1]%1===0)||typeof e[2]!=='string'||!/^[0-9a-f]{16}$/.test(e[2])||seen[e[0]])return Promise.reject(err('loi','tai-loi'));
  seen[e[0]]=1;if(e[0]==='./')home=true;
 }
 if(!home)return Promise.reject(err('loi','tai-loi'));
 return hex(utf8(JSON.stringify(t.map(function(e){return[e[0],e[2]]})))).then(function(x){if(x!==j.bam_ds)throw err('loi','tai-loi');return x});
}
function storeBytes(tep,it,buf,headers){
 if(!allowed(headers))return Promise.reject(err('loi','tai-loi')); // phản hồi bị cấm lưu: không đưa vào kho
 var h={'content-type':headers&&headers.get('content-type')||'application/octet-stream'};
 var et=headers&&headers.get('etag');if(et)h.etag=et;
 return tep.put(kTep(it.h),new Response(buf,{status:200,headers:h})).then(null,function(e){if(quota(e))throw err('loi','thieu-dung-luong');throw e});
}
// ---- Tải sân từng phần (H3, FIX-197). Mặc định TẮT: tải đủ 11 sân như trước. Bật bằng localStorage
// pik_san_goi = {"che":"chon","san":["cong-vien","cipu"]} (index.html ghi, chọn trong Cài đặt).
// Khi bật: tranh của sân không chọn là "tùy": bảng phiên bản vẫn ghi đủ đường dẫn và mã băm, thêm .tuy = các đường dẫn được
// phép thiếu. Có mạng mà cần tới thì sw.js tự tải đúng mã băm rồi cất vào kho. Mọi tệp khác vẫn bắt buộc đủ mới chuyển bản.
var SAN=/^san\/([a-z-]+)-(?:back|close|top|side)-(?:doc|ngang)(?:-dong)?\.(?:webp|png)$/;
function sanCua(p){var m=SAN.exec(p);return m?m[1]:''}
function chonSan(){try{var j=JSON.parse(localStorage.getItem('pik_san_goi')||'null');
 if(j&&j.che==='chon'&&Array.isArray(j.san)){var o={'cong-vien':1};j.san.forEach(function(x){if(typeof x==='string')o[x]=1});return o}}catch(_){}
 return null}
// bảng phiên bản hiện dùng có đủ mọi nội dung bắt buộc trong kho không
function complete(ban,tep,id){
 if(!id)return Promise.resolve(false);
 return Promise.all([readJSON(ban,kBan(id)),tep.keys()]).then(function(r){
  if(!r[0]||!r[0].tep)return false;
  var k={};r[1].forEach(function(q){k[q.url]=1});
  var tuy={};(r[0].tuy||[]).forEach(function(p){if(sanCua(p))tuy[p]=1});
  return r[0].tep.every(function(e){return k[kTep(e[1])]||tuy[e[0]]});
 });
}
// Công tắc quay lui ("kho": false trong tai-nguyen.json): chép phiên bản đang dùng trở lại pik-v2 theo đường dẫn
// (đúng bố cục v.114), rồi đánh dấu con trỏ tat để sw.js không dùng kho. Kho được giữ để bật lại không phải tải.
function tat(ban,tep,ptr){
 return readJSON(ban,kBan(ptr.id)).then(function(m){
  if(!m||!m.tep)return;
  return caches.open('pik-v2').then(function(rt){
   return each(m.tep,function(e){
    if(e[0]==='./')return;
    return tep.match(kTep(e[1])).then(function(r){if(r)return rt.put(new Request(BASE+e[0]),r)});
   });
  });
 }).then(function(){return putJSON(ban,kPtr(),{id:ptr.id,tat:true})});
}
// hỏi service worker đang điều khiển trang; trả lời khớp ok(data) thì trả data, không trả lời trong 3 giây thì null
function swAsk(msg,ok){return new Promise(function(res){
 var c=N.serviceWorker&&N.serviceWorker.controller,done=false;if(!c||!c.postMessage)return res(null);
 function on(e){if(e&&ok(e.data)&&!done){done=true;N.serviceWorker.removeEventListener('message',on);res(e.data)}}
 N.serviceWorker.addEventListener('message',on);
 setTimeout(function(){if(!done){done=true;N.serviceWorker.removeEventListener('message',on);res(null)}},3000);
 try{c.postMessage(msg)}catch(_){}
})}
// service worker đang điều khiển trang có đọc kho không (sw.js v.114 không trả lời: giữ nguyên pik-v2)
function swKho(){return swAsk('pik-kho?',function(d){return d==='pik-kho:1'}).then(function(d){return !!d})}
// ---- Ghim phiên bản (đợt B): trang đang chạy bản nào (sw.js ghim lúc mở trang từ kho)
var myBan=null;
function banHoi(){return swAsk({pik:'ban?'},function(d){return d&&d.pik==='ban'})}
// Chuyển sang bản mới chỉ ở thời điểm an toàn: đang ở trang chủ và trang đang hiện (không bao giờ giữa trận).
// sessionStorage chống tải lại lặp: đã tải lại vì đích này rồi thì thôi.
var doiDich='';
function doiBan(dich){
 if(!dich||doiDich===dich)return;
 try{if(sessionStorage.getItem('pik_doi_ban')===dich)return}catch(_){}
 doiDich=dich;
 (function w(){
  if(doiDich!==dich)return;
  if(onHome()&&!D.hidden){try{sessionStorage.setItem('pik_doi_ban',dich)}catch(_){}location.reload();return}
  setTimeout(w,2000);
 })();
}
// sau mỗi lần kiểm/cập nhật: con trỏ đã ở bản khác bản trang đang ghim (hoặc trang chưa ghim, như lần đầu chưa đủ kho)
// Bản đã ghim thiếu tệp trong kho (hong, sw.js trả 503 cho tệp đó thay vì trả bản khác): bản ghim là bản đang dùng thì chạy
// lại bước kiểm để tải bù (tối đa một lần mỗi phút); bản ghim đã cũ thì chuyển sang bản đang dùng ở trang chủ.
var suaLuc=0;
function kiemBan(){return banHoi().then(function(d){
 if(!d)return;myBan=d.ban;
 if(d.hong&&d.ban&&d.ban===d.hien_tai){if(!busy&&Date.now()-suaLuc>60000){suaLuc=Date.now();run()}return}
 if(d.hien_tai&&d.ban!==d.hien_tai&&(d.hong||NT.trang_thai==='san-sang'))doiBan(d.hien_tai);
})}
// Sau khi chuyển: xóa bảng và nội dung không còn phiên bản nào dùng; bỏ bản trùng trong pik-v2 khi sw.js đọc được kho.
// Chỉ dọn khi có Web Locks (cả đoạn dọn nằm trong khóa nên không tab nào đang ghi kho). Không có khóa thì KHÔNG dọn gì:
// một tab có thể liệt kê bảng rồi dừng, tab khác tạo bản mới và chuyển con trỏ, tab đầu chạy tiếp sẽ xóa nội dung bản mới
// (S4 của Codex). Cái giá: trình duyệt không có Web Locks (Chrome < 69, Firefox < 96, Safari < 15.4) giữ mãi nội dung các
// bản cũ và bản trùng trong pik-v2, dung lượng tăng theo mỗi lần cập nhật (thường chỉ phần tệp đổi).
function don(ban,tep,id){
 if(!(N.locks&&N.locks.request))return Promise.resolve();
 var keep={},hashes={};
 // giữ cả bản còn tab ghim (đợt B): nhờ sw.js bỏ ghim của tab đã đóng trước, rồi đọc các ghim còn lại
 return swAsk({pik:'don-ghim'},function(d){return d&&d.pik==='don-ghim'})
 .then(function(){return readJSON(ban,kPtr())}).then(function(p){keep[kBan(id)]=1;if(p&&p.id)keep[kBan(p.id)]=1;return ban.keys()})
 .then(function(ks){return each(ks,function(q){
  if(q.url.indexOf(BASE+'__kho/trang/')!==0)return;
  return readJSON(ban,q.url).then(function(g){if(g&&g.id&&!g.bo)keep[kBan(g.id)]=1}); // ghim "bỏ" (trang đã đóng) không giữ bản
 }).then(function(){return ks})})
 .then(function(ks){return each(ks,function(q){
  if(q.url.indexOf(BASE+'__kho/ban/')!==0)return;
  if(!keep[q.url])return ban.delete(q);
  return readJSON(ban,q.url).then(function(m){if(m&&m.tep)m.tep.forEach(function(e){hashes[kTep(e[1])]=1})});
 })})
 .then(function(){return tep.keys()}).then(function(ks){return each(ks,function(q){if(!hashes[q.url])return tep.delete(q)})})
 .then(swKho).then(function(swOk){
  if(!swOk)return;
  return readJSON(ban,kBan(id)).then(function(m){
   return caches.keys().then(function(ns){return each(ns.filter(function(n){return /^pik-/.test(n)}),function(n){
    var bo={};m.tep.forEach(function(e){if(e[0]!=='./'&&e[0]!=='tai-nguyen.json')bo[BASE+e[0]]=1});
    return caches.open(n).then(function(c){return c.keys().then(function(ks){return each(ks,function(q){if(bo[q.url])return c.delete(q)})})});
   })});
  });
 });
}

function run(force){
 if(force)cai=true; // vừa cài từ tab trình duyệt: các lần sau cũng tính là đã cài
 if(busy)return;
 if(!W.caches||!N.serviceWorker||!W.fetch||!W.Promise||!W.crypto||!crypto.subtle||!W.TextEncoder){set('chua-du','khong-ho-tro');return}
 busy=true;NT.loi=0;
 try{localStorage.removeItem('pik_ngoai_tuyen')}catch(_){} // khóa của #113, không dùng nữa
 var canDl=cai||installed();
 if(canDl)try{if(N.storage&&N.storage.persist)N.storage.persist().catch(function(){})}catch(_){}
 lock(function(){return work(canDl)}).then(null,function(e){set(e&&e.nt||'mat-mang',e&&e.why)}).then(function(){
  busy=false;allowMobile=false;
  if(NT.trang_thai==='mat-mang')setTimeout(function(){if(NT.trang_thai==='mat-mang')run()},60000);
  return kiemBan();
 }).then(null,function(){});
}
function work(canDl){
 BASE=new URL('./',D.baseURI||location.href).href;
 var ban,tep,ptr,list,idx,items=[],id='';
 // Chỉ duyệt danh sách một lần. Cập nhật đúng sân và số byte của tệp vừa xong.
 function xong(it){
  if(it.ok)return;
  it.ok=true;
  if(it.nhom)it.nhom.co=--it.nhom.thieu===0;
  if(!it.tuy){NT.xong++;NT.byte_xong+=it.b;NT.can_them-=it.b}
  show();
 }
 function prog(){var sn={};NT.xong=NT.tong=NT.byte_tong=NT.byte_xong=NT.can_them=0;items.forEach(function(it){
  if(it.s){var x=sn[it.s]||(sn[it.s]={ten:it.s,byte:0,co:true,chon:!it.tuy,thieu:0});it.nhom=x;x.byte+=it.b;if(!it.ok){x.co=false;x.thieu++}}
  if(it.tuy)return;NT.tong++;NT.byte_tong+=it.b;if(it.ok){NT.xong++;NT.byte_xong+=it.b}else NT.can_them+=it.b});
  NT.san=Object.keys(sn).map(function(k){return sn[k]});show()}
 // mất mạng (hoặc chưa lấy được danh sách): chỉ kiểm phiên bản đang dùng
 function offline(){return complete(ban,tep,ptr&&!ptr.tat&&ptr.id).then(function(ok){
  if(ok){set('san-sang');return}throw err('mat-mang')})}
 return ctl().then(function(ok){if(!ok)throw err('chua-du','chua-san-sang');
  return caches.has(KHO_BAN)}).then(function(co){
  // chưa cài và chưa có kho: không tạo kho, không tải gì
  if(!canDl&&!co)throw err('chua-du','chua-cai');
  // chưa cài nhưng đã có kho (dùng chung với bản đã cài): sw.js ghim trang vào bản trong kho, nên tab này phải giữ kho
  // theo bản mới như bản đã cài, không thì tab kẹt ở bản cũ tới khi mở bản đã cài (Trung 19/12: tab Chrome hiện v.148
  // sau khi main lên v.150). Chỉ tải phần đổi: tệp trùng mã băm lấy lại từ kho và pik-v2.
  if(co)canDl=true;
  return Promise.all([caches.open(KHO_BAN),caches.open(KHO_TEP)])})
 .then(function(c){ban=c[0];tep=c[1];return readJSON(ban,kPtr())})
 .then(function(p){ptr=p;
  return fetch('tai-nguyen.json',{cache:'no-cache',headers:MANG}).then(function(r){if(!r.ok)throw err('loi','tai-loi');return r.json()},function(e){if(e&&e.nt)throw e;return null});
 }).then(function(j){
  if(!j)return offline();
  list=j;
  if(j.kho===false){ // quay lui: trả phiên bản đang dùng về pik-v2
   if(!ptr||!ptr.id||ptr.tat){set('chua-du','tat');return}
   return complete(ban,tep,ptr.id).then(function(ok){return tat(ban,tep,ptr).then(function(){set(ok?'san-sang':'chua-du','tat')})});
  }
  // chưa cài: chỉ kiểm phiên bản đang dùng (kho có sẵn từ bản đã cài dùng chung bộ nhớ), không tải trang chính để băm
  if(!canDl)return complete(ban,tep,ptr&&!ptr.tat&&ptr.id).then(function(ok){if(ok){set('san-sang');return}throw err('chua-du','chua-cai')});
  // danh sách không hợp lệ: không ghi kho, không chuyển con trỏ, không dọn; bản đang dùng giữ nguyên
  return validList(list).then(function(x){
   id=x;NT.ban=id;
   items=list.tep.map(function(e){return{p:e[0],b:e[1],h:e[2],url:new URL(e[0],BASE).href,s:sanCua(e[0]),tuy:false}});
   NT.tong=items.length;NT.byte_tong=items.reduce(function(s,it){return s+it.b},0);
   // trang chính lấy thẳng từ mạng và phải đúng mã băm trong danh sách (trang và tài nguyên cùng một bản)
   if(ptr&&!ptr.tat&&ptr.id===id)return tep.match(kTep(items.filter(function(it){return it.p==='./'})[0].h)).then(function(hit){
   return hit?true:loadIndex();
  });
  return loadIndex();
  function loadIndex(){return fetch('./',{cache:'no-cache',headers:MANG}).then(function(r){
    if(!r.ok||!allowed(r.headers))throw err('loi','tai-loi');
    return r.arrayBuffer().then(function(b){return hex(b).then(function(x){
     if(x!==items.filter(function(it){return it.p==='./'})[0].h)throw err('loi','tai-loi'); // máy chủ đang triển khai dở
     idx={buf:b,headers:r.headers};return true})})},function(e){if(e&&e.nt)throw e;return null})}
  }).then(function(ok){if(!ok)return offline();return stage()});
 });
 function stage(){
  var cur=ptr&&!ptr.tat&&ptr.id===id;
  return tep.keys().then(function(ks){
   var k={};ks.forEach(function(q){k[q.url]=1});
   items.forEach(function(it){it.ok=!!k[kTep(it.h)]});
   return tuyChon(k);
  }).then(function(){prog();
   return complete(ban,tep,ptr&&!ptr.tat&&ptr.id);
  }).then(function(oldOk){
   NT.co_ban=!!oldOk&&!cur;
   var pend=items.filter(function(it){return!it.ok&&!it.tuy});
   if(!pend.length&&cur&&oldOk){
    // Bản đủ và không đổi: không ghi lại con trỏ hay hỏi danh sách lần hai.
    set('san-sang');
    return don(ban,tep,id).then(null,function(){});
   }
   // ghi bảng phiên bản trước khi chép/tải, để bước dọn của tab khác không xóa nội dung đang chuẩn bị
   return putJSON(ban,kBan(id),{id:id,tep:items.map(function(it){return[it.p,it.h,it.b]}),tuy:items.filter(function(it){return it.tuy}).map(function(it){return it.p}),t:Date.now()}).then(null,function(e){if(quota(e))throw err('loi','thieu-dung-luong');throw e})
   .then(function(){return copy(pend)}).then(function(){return download(items.filter(function(it){return!it.ok&&!it.tuy}))}).then(finish);
  });
 }
 // đánh dấu tranh sân không chọn. Sân mà bản đang dùng đã có trọn thì vẫn tính là đã chọn, để cập nhật không làm mất sân đã tải.
 function tuyChon(k){
  var chon=chonSan();if(!chon)return;
  return readJSON(ban,kBan(ptr&&ptr.id||'-')).then(function(m){
   var thieu={},co={};(m&&m.tep||[]).forEach(function(e){var x=sanCua(e[0]);if(x){co[x]=1;if(!k[kTep(e[1])])thieu[x]=1}});
   for(var x in co)if(!thieu[x])chon[x]=1;
   items.forEach(function(it){it.tuy=!!it.s&&!chon[it.s]});
  });
 }
 // chép phần đã có: trang chính vừa tải, và các tệp đúng mã băm đang nằm trong pik-v2 (không tốn mạng)
 function copy(pend){
  return runtime().then(function(rt){return each(pend,function(it){
   if(it.p==='./'&&idx)return storeBytes(tep,it,idx.buf,idx.headers).then(function(){xong(it)});
   var r=rt[it.url];if(!r||!allowed(r.headers))return; // mục bị cấm lưu thì tải lại (và lại bị kiểm)
   return r.arrayBuffer().then(function(b){return hex(b).then(function(x){if(x!==it.h)return;
    return storeBytes(tep,it,b,r.headers).then(function(){xong(it)})})});
  })});
 }
 function download(pend){
  if(!pend.length)return;
  if(blocked())throw err('chua-du',blocked());
  return(N.storage&&N.storage.estimate?N.storage.estimate().then(function(q){
   if(q&&q.quota&&q.quota-(q.usage||0)<NT.can_them*1.2+5242880)throw err('loi','thieu-dung-luong')},function(e){if(e&&e.nt)throw e}):Promise.resolve())
  .then(function(){set('dang-tai');return wait(t0+5000-Date.now())}) // để trang mở xong rồi mới tải
  .then(function(){return pool(pend,function(it){
   return free().then(function(on){if(!on)throw err('mat-mang');
    if(blocked())throw err('chua-du',blocked());
    return fetch(it.url,{cache:'no-cache',headers:MANG,priority:'low'})}).then(function(r){
    if(!r.ok){NT.loi++;return}
    return r.arrayBuffer().then(function(b){return hex(b).then(function(x){
     if(x!==it.h||!allowed(r.headers)){NT.loi++;return} // khác danh sách (máy chủ đang triển khai dở) hay bị cấm lưu: không lưu
     return storeBytes(tep,it,b,r.headers).then(function(){xong(it)});
    })});
   },function(e){if(e&&e.nt)throw e;throw err('mat-mang')});
  },lanes(N.connection))});
 }
 // chỉ chuyển con trỏ khi mọi nội dung của bản mới đã có trong kho (đã băm trước khi lưu)
 var stale=false;
 function finish(){
  if(NT.loi)throw err('loi','tai-loi');
  return complete(ban,tep,id).then(function(ok){
   if(!ok)throw err('loi','tai-loi');
   // ngay trước khi chuyển: máy chủ có còn phục vụ đúng bản này không (thường chỉ 304). Đã có bản khác (tab này cũ, hoặc
   // vừa triển khai) thì không chuyển, để không chuyển lùi hay chồng lên bản mới hơn tab khác vừa chuyển. Không hỏi được thì
   // vẫn chuyển: bản này đã đủ và đã xác minh.
   return fetch('tai-nguyen.json',{cache:'no-cache',headers:MANG}).then(function(r){return r.ok?r.json():null},function(){return null})
   .then(function(j){
    if(j&&j.bam_ds&&j.bam_ds!==id){stale=true;return}
    return putJSON(ban,kPtr(),{id:id}).then(null,function(e){if(quota(e))throw err('loi','thieu-dung-luong');throw e});
   });
  }).then(function(){
   // có bản mới hơn: giữ con trỏ hiện tại, lần mở sau cập nhật tiếp; không dọn
   if(stale)return readJSON(ban,kPtr()).then(function(p){return complete(ban,tep,p&&!p.tat&&p.id)}).then(function(ok){set(ok?'san-sang':'chua-du',ok?'':'chua-san-sang')});
   NT.co_ban=false;set('san-sang');
   // kiểm ghim ngay, không đợi dọn xong (dọn có thể mất vài giây): trang chưa ghim hay ghim bản cũ thì tải lại ở trang chủ
   // sớm nhất. Tải lại giữa lúc dọn không sao: lần chạy sau dọn tiếp.
   kiemBan();
   return don(ban,tep,id).then(null,function(){});
  });
 }
}

// ---- dòng trạng thái trong Cài đặt
function text(){
 var k=NT.trang_thai,why=NT.ly_do,p=NT.byte_tong?Math.floor(NT.byte_xong*100/NT.byte_tong):0,
  part=p+'% ('+mb(NT.byte_xong)+'/'+mb(NT.byte_tong)+' MB)';
 if(k==='san-sang'){var n=NT.san.filter(function(x){return x.co}).length;return n&&n<NT.san.length?'Sẵn sàng chơi offline với '+n+' trên '+NT.san.length+' sân.':'Sẵn sàng chơi offline.'}
 if(k==='dang-tai')return(NT.co_ban?'Đang tải bản mới để chơi offline: ':'Đang tải để chơi offline: ')+part+'. '+(why==='tam-dung'?'Tạm dừng trong trận, về trang chủ sẽ tải tiếp.':NT.co_ban?'Bản hiện có vẫn chơi offline được.':'Vẫn chơi được trong lúc tải.');
 if(k==='mat-mang')return NT.co_ban?'Mất mạng khi đang tải bản mới ('+p+'%). Bản hiện có vẫn chơi offline được; có mạng lại sẽ tải tiếp.':'Mất mạng khi chưa tải đủ để chơi offline ('+p+'%). Có mạng lại sẽ tải tiếp.';
 if(k==='loi')return why==='thieu-dung-luong'?'Máy không đủ dung lượng để tải đủ (cần thêm khoảng '+mb(NT.can_them)+' MB). Phần đã tải vẫn chơi được.':
  'Chưa tải được '+(NT.loi?NT.loi+' tệp':'đủ tài nguyên')+' để chơi offline.';
 if(why==='chua-cai')return'Chưa tải đủ để chơi offline. Cài game ra màn hình chính để tải sẵn'+(NT.byte_tong?' ('+mb(NT.byte_tong)+' MB)':'')+'.';
 if(why==='di-dong')return 'Đang chờ Wi-Fi để tải thêm khoảng '+mb(NT.can_them)+' MB cho chế độ offline.';
 if(why==='tiet-kiem')return'Chưa tải đủ để chơi offline: máy đang bật Tiết kiệm dữ liệu.';
 if(why==='khong-ho-tro')return'Trình duyệt này không hỗ trợ chơi offline.';
 if(why==='tat')return'Chưa tải đủ để chơi offline.';
 return'Chưa tải đủ để chơi offline. Mở lại game để tải tiếp.';
}
function show(){
 var el=D.getElementById('ntSt');if(!el)return;
 var k=NT.trang_thai;el.hidden=NT.ly_do==='dang-kiem'; // chưa kiểm xong lần đầu: chưa hiện gì
 el.className=k==='san-sang'?'ok':k==='loi'||k==='mat-mang'?'warn':'';
 el.querySelector('span').textContent=text();
 var bar=el.querySelector('i');bar.hidden=!(k==='dang-tai'||k==='mat-mang')||!NT.byte_tong;
 bar.style.setProperty('--p',(NT.byte_tong?Math.floor(NT.byte_xong*100/NT.byte_tong):0)+'%');
 var btn=el.querySelector('button');btn.hidden=k!=='loi'&&NT.ly_do!=='di-dong';
 btn.textContent=NT.ly_do==='di-dong'?'Tải bằng dữ liệu di động lần này':'Thử lại';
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
 var b=D.createElement('button');b.type='button';b.textContent='Thử lại';b.hidden=true;b.onclick=function(){allowMobile=NT.ly_do==='di-dong';run()};el.appendChild(b);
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
   toast('Cần có mạng để vào '+CAN_MANG[i][1]+'. Khi mất mạng vẫn chơi được Đấu nhanh, Đấu với máy và Học viện.');
   return;
  }
 }
},true);

W.addEventListener('load',function(){t0=Date.now();mount();run()}); // kiểm bộ nhớ đệm ngay (không tốn mạng), tải sau 5 giây
if(N.connection&&N.connection.addEventListener)N.connection.addEventListener('change',function(){if(!blocked()&&/^(di-dong|tiet-kiem)$/.test(NT.ly_do))run()});
W.addEventListener('online',function(){if(NT.trang_thai==='mat-mang'||NT.trang_thai==='loi')run()});
W.addEventListener('offline',function(){if(NT.trang_thai==='dang-tai')set('mat-mang')});
W.addEventListener('appinstalled',function(){run(true)});
// tab khác có thể đã chuyển con trỏ sang bản mới: hỏi lại khi tab được xem lại và 5 phút một lần (chỉ là thông điệp tới
// worker). Tải lại vẫn chỉ khi đang ở trang chủ (doiBan).
D.addEventListener('visibilitychange',function(){if(!D.hidden&&!busy&&NT.trang_thai==='san-sang')kiemBan()});
if(W.setInterval)W.setInterval(function(){if(!D.hidden&&!busy&&NT.trang_thai==='san-sang')kiemBan()},300000);
// khôi phục từ bfcache: ghim lại bản của trang (worker có thể đã bỏ ghim khi trang nằm trong bfcache);
// bản đó đã bị dọn thì tải lại ở thời điểm an toàn
// sw.js báo bản đã ghim thiếu tệp: hỏi lại ngay (không đợi lần kiểm sau)
if(N.serviceWorker&&N.serviceWorker.addEventListener)N.serviceWorker.addEventListener('message',function(e){if(e&&e.data&&e.data.pik==='hong')kiemBan()});
W.addEventListener('pageshow',function(e){
 if(!e||!e.persisted||!myBan)return;
 swAsk({pik:'ghim',id:myBan},function(d){return d&&d.pik==='ghim'}).then(function(d){
  if(d&&!d.ok)banHoi().then(function(x){if(x&&x.hien_tai)doiBan(x.hien_tai)});
 });
});
})();
