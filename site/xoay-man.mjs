// Hướng màn hình: tự xoay theo cách cầm máy, không có nút xoay (Trung 24/12/2026), và không xoay nhầm khi máy chỉ bị xóc (Trung 27/12/2026).
//  - Ngoài trận: cầm hẳn ngang hoặc dọc và giữ yên GIU mili giây mới xoay, kể cả khi máy đang tắt tự động xoay. Để phẳng, nghiêng dở hoặc lắc thì giữ nguyên.
//  - Trong trận: đang dọc thì cầm ngang và giữ yên là sang ngang, đang có bóng thì chờ hết pha. Đã ngang thì giữ ngang tới khi tạm dừng hoặc hết trận.
//  - Cài đặt, Hướng màn hình: Tự động, Dọc hoặc Ngang. Dọc và Ngang thì giữ đúng hướng đó ở mọi màn.
//  - Bản cài (APK, PWA) khóa được ngay nên game luôn giữ khóa, máy không tự xoay chen vào. Tab trình duyệt Android chỉ cho khóa khi đang toàn màn hình,
//    mà toàn màn hình cần một cái chạm: bấm vào trận là cái chạm đó, còn lại thì chờ lần chạm kế tiếp. Ngoài trận, tab để máy tự xoay như thường.
//    Vuốt Quay lại làm mất toàn màn hình thì lần chạm sau xin lại. Thoát lần nữa ngay sau đó là ý của người chơi, game thôi không xin.
//  - iPhone, iPad trên web không cho trang khóa hướng: màn hình xoay theo cài đặt của máy.
/** Cách cầm máy, từ gia tốc trọng trường theo trục của máy (x: cạnh ngắn, y: cạnh dài). '' là để phẳng, nghiêng dở hoặc đang lắc. */
export function cachCam(x,y,z){const g=Math.hypot(x,y,z);if(!(g>8&&g<11.8)||Math.abs(z)>g*.85)return'';
 const a=Math.atan2(Math.abs(x),Math.abs(y))*180/Math.PI;return a<25?'portrait':a>65?'landscape':''}
export const GIU=1500; // giữ yên một thế liền từng này mili giây mới tính là đổi cách cầm

/** @param {{W?:Window, bao:(t:string)=>void, muc?:()=>string, tran?:()=>number, ban?:()=>boolean}} o
 *  bao: hiện một câu ngắn ở màn đang mở; muc: 'auto', 'portrait', 'landscape', hoặc 'may' (máy tự quyết, chỉ giữ ngang trong trận);
 *  tran: 0 ngoài trận, 1 đang đánh, 2 tạm dừng hoặc hết trận; ban: đang có bóng, đừng xoay lúc này */
export function taoXoay({W=window,bao,muc=()=>'auto',tran=()=>0,ban=()=>false}){
 const D=W.document,manDoc=W.matchMedia('(orientation: portrait)'),gio=()=>W.performance.now(),O=W.screen.orientation;
 const rieng=!!W.PIK_APP||W.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches; // bản cài hoặc ứng dụng: khóa hướng được ngay, không cần toàn màn hình
 const tuXoay=W.navigator.maxTouchPoints>0&&!!(O&&O.lock)&&!/Windows|Macintosh|CrOS/.test(W.navigator.userAgent||''); // không hỏi (pointer: coarse): có máy Android trả lời sai (máy ảo API 34). Máy tính có màn cảm ứng không xoay
 const nay=()=>manDoc.matches?'portrait':'landscape';
 // khoa: lệnh khóa đang giữ ('' là không) · cho: chờ một cái chạm · thoi: thôi xin cho tới khi hướng muốn có đổi khác
 let luot=0,khoa='',cho=false,tuMo=false,xinLai=-1e5,dong=false,hong=false,thoi=false,dau='',dungLoai=true,matToan=-1e5;
 let cam='',thu='',tu=0,song=false,ngangTran=false,tranCu=0,loai='';
 /** Thôi giữ hướng: trả màn hình lại cho máy; hetToan: thoát cả toàn màn hình nếu do game mở. */
 function bo(hetToan){if(khoa){luot++;khoa='';try{O.unlock()}catch(_){}}cho=false;
  if(hetToan&&tuMo){tuMo=false;if(D.fullscreenElement===D.documentElement)D.exitFullscreen().catch(()=>{})}}
 // Mỗi lần gọi là một lượt mới, lượt sau thay lượt trước. Không chờ mãi: requestFullscreen() hoặc lock() có máy không bao giờ trả lời.
 async function dat(k,tay){
  const l=++luot;khoa=k;cho=false;let mo=false;
  try{
   if(!rieng&&!D.fullscreenElement){
    tuMo=mo=true; // ghi trước: có máy vào toàn màn hình mà không trả lời
    await Promise.race([D.documentElement.requestFullscreen(),new Promise(r=>W.setTimeout(r,1500))]);if(l!==luot)return;mo=false}
   await O.lock(k);
  }catch(e){
   if(l!==luot)return;
   if(mo&&!tay){khoa='';tuMo=false;cho=true;matToan=gio();return} // cái chạm vừa rồi hết hiệu lực: chờ cái sau
   if(k.includes('-')&&(rieng||D.fullscreenElement)){dungLoai=false;khoa='';return xem()} // không khóa được đúng chiều thì khóa theo hướng chung
   if(e&&e.name==='NotSupportedError')hong=true; // máy có lệnh mà không cho dùng: thôi hẳn, không nhắc chạm mãi
   bo(true);thoi=true}}

 /** Hướng màn hình nên có lúc này; '' là để máy tự quyết. */
 function muon(m,t){
  if(m==='portrait'||m==='landscape')return m;
  const theo=m!=='may'&&song; // có cảm biến thì game quyết, không thì máy quyết
  if(t===1){if(nay()==='landscape'||theo&&cam==='landscape'&&thu!=='portrait'&&!ban())ngangTran=true;return ngangTran?'landscape':theo?'portrait':''}
  return theo?cam||nay():''}
 /** Đặt màn hình theo hướng muốn có. Gọi lại bao nhiêu lần cũng được, chỉ ra lệnh khi có gì đổi. */
 function xem(){
  if(!tuXoay||hong||dong||D.hidden)return;
  const m=muc(),t=tran();
  if(t!==tranCu){if(t!==1)ngangTran=false;if(tranCu===1&&cam&&thu!==cam)cam=nay();tranCu=t} // vừa tạm dừng mà không cầm yên thì khoan xoay
  const h=muon(m,t),lech=h&&h!==nay(),toan=rieng||!!D.fullscreenElement,d=m+(t?1:0)+h;
  if(d!==dau){dau=d;thoi=false}
  if(t!==1||lech||!h)loai='';else if(!loai)loai=O.type||''; // trong trận khóa đúng chiều đang có, khỏi lật ngược khi nằm chơi
  if(!h||!rieng&&!t&&h==='portrait'&&m==='auto')return bo(!t);
  if(!toan&&t!==1&&!lech){cho=false;return}
  const k=dungLoai&&loai.startsWith(h+'-')?loai:h;
  if(thoi||khoa===k)return;
  if(toan)return void dat(k);
  if(!D.fullscreenEnabled)return;
  const vuaCham=W.navigator.userActivation&&W.navigator.userActivation.isActive;
  if(vuaCham&&gio()-matToan>1000)return void dat(k);
  if(!cho){cho=true;if(lech&&gio()-matToan>1000)bao('Chạm vào màn hình để xoay '+(h==='portrait'?'dọc':'ngang'))}}

 // toàn màn hình vừa tắt mà không phải do game (trang đang đóng hay tải lại thì không tính)
 W.addEventListener('pagehide',()=>{dong=true});W.addEventListener('pageshow',()=>{dong=false});
 D.addEventListener('fullscreenchange',()=>{if(rieng||dong||D.fullscreenElement)return;luot++;khoa='';cho=false; // hết toàn màn hình thì trình duyệt cũng bỏ khóa
  if(!tuMo)return;tuMo=false;matToan=gio();if(gio()-xinLai<5000)thoi=true;else W.setTimeout(xem,300)});
 manDoc.addEventListener('change',()=>{if(!khoa&&gio()-matToan>2000){cam=nay();tu=gio()}W.setTimeout(xem,0)}); // máy tự xoay lúc game không giữ: đó là cách cầm mới
 const cham=()=>{if(cho){cho=false;matToan=-1e5;xinLai=gio();const t=tran(),h=muon(muc(),t);if(h&&(t===1||h!==nay()))dat(h,true)}};
 const nghe=w=>{w.addEventListener('pointerup',cham,true);w.addEventListener('click',()=>W.setTimeout(xem,0),true)}; // bấm nút vào trận, tạm dừng, Cài đặt: xem lại ngay khi cái chạm còn hiệu lực
 /** Khung con cùng nguồn (Cửa hàng): chạm trong khung cũng tính. */
 function khung(f){f.addEventListener('load',()=>{try{nghe(f.contentWindow)}catch(_){}})}
 D.addEventListener('visibilitychange',()=>{thu='';if(!D.hidden&&khoa&&rieng)O.lock(khoa).catch(()=>{})});

 const mayNgang=()=>typeof O.angle==='number'&&/^landscape/.test(O.type)===(O.angle%180===0); // máy tính bảng có cạnh dài nằm ngang
 function giaToc(e){const a=e.accelerationIncludingGravity;if(!a||a.x==null||D.hidden||hong)return;
  let h=cachCam(a.x,a.y,a.z);if(h&&mayNgang())h=h==='portrait'?'landscape':'portrait';
  const t=gio();if(h!==thu){thu=h;tu=t}else if(h&&h!==cam&&t-tu>=GIU)cam=h;
  if(!song){song=true;xem()}}
 if(tuXoay){W.addEventListener('devicemotion',giaToc);nghe(W);W.setInterval(xem,200)}
 return{xem,khung,tuXoay,get chon(){return khoa.split('-')[0]||null},get khoa(){return khoa},get cho(){return cho},get cam(){return cam},get tran(){return tran()},get ban(){return ban()}}}
