// Mọi màn tự xoay theo cách người chơi cầm máy, không có nút xoay (Trung 24/12/2026).
//  - Cầm ngang thì chuyển ngang, dựng đứng thì về dọc, trong trận hay ngoài trận, kể cả khi máy đang tắt tự động xoay.
//    Để máy phẳng trên bàn hoặc nghiêng thoáng qua thì giữ nguyên. Máy đang bật tự động xoay thì để máy tự làm.
//  - Đổi màn, vào trận, thoát trận không đụng tới hướng.
//  - Tab trình duyệt Android chỉ cho khóa hướng khi đang toàn màn hình, mà toàn màn hình cần một cái chạm: game chờ lần chạm kế tiếp.
//    Vuốt Quay lại làm mất toàn màn hình thì cũng xin lại ở lần chạm sau. Thoát lần nữa ngay sau đó là ý của người chơi, game thôi không xin.
//  - iPhone, iPad trên web không cho trang khóa hướng: màn hình xoay theo cài đặt tự động xoay của máy.
/** Cách cầm máy, từ gia tốc trọng trường theo trục của máy (x: cạnh ngắn, y: cạnh dài). '' là để phẳng, nghiêng dở hoặc đang lắc mạnh. */
export function cachCam(x,y,z){const g=Math.hypot(x,y,z);if(!(g>7&&g<13)||Math.abs(z)>g*.85)return'';
 const a=Math.atan2(Math.abs(x),Math.abs(y))*180/Math.PI;return a<30?'portrait':a>60?'landscape':''}
const GIU=450,CHO_MAY=900; // cầm yên bao lâu mới tính là đổi hướng; chờ máy tự xoay trước khi game ra tay (ms)

/** @param {{W?:Window, bao:(t:string)=>void, theo:()=>boolean}} o bao: hiện một câu ngắn ở màn đang mở; theo: công tắc trong Cài đặt */
export function taoXoay({W=window,bao,theo=()=>true}){
 const D=W.document,manDoc=W.matchMedia('(orientation: portrait)'),gio=()=>W.performance.now();
 const rieng=!!W.PIK_APP||W.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches; // bản cài hoặc ứng dụng: khóa hướng được ngay, không cần toàn màn hình
 const tuXoay=W.navigator.maxTouchPoints>0&&!!(W.screen.orientation&&W.screen.orientation.lock); // không hỏi (pointer: coarse): có máy Android trả lời sai (máy ảo API 34)
 let luot=0,chon=null,cho=false,tuMo=false,xinLai=-1e5,dong=false,hong=false;
 const doc=()=>manDoc.matches;
 /** Thôi giữ hướng: trả màn hình lại cho máy, thoát toàn màn hình nếu do game mở. */
 function bo(){luot++;chon=null;cho=false;
  try{W.screen.orientation.unlock()}catch(_){}
  if(tuMo&&D.fullscreenElement===D.documentElement)D.exitFullscreen().catch(()=>{});tuMo=false}
 // Mỗi lần gọi là một lượt mới, lượt sau thay lượt trước. Không chờ mãi: requestFullscreen() hoặc lock() có máy không bao giờ trả lời.
 async function dat(h){
  const l=++luot;chon=h;cho=false;
  try{
   if(!rieng&&!D.fullscreenElement&&D.fullscreenEnabled){
    tuMo=true; // ghi trước: có máy vào toàn màn hình mà không trả lời
    await Promise.race([D.documentElement.requestFullscreen(),new Promise(r=>W.setTimeout(r,1500))]);if(l!==luot)return}
   await W.screen.orientation.lock(h);
  }catch(e){if(e&&e.name==='NotSupportedError')hong=true;if(l===luot)bo()}} // máy có lệnh mà không cho dùng: thôi hẳn, không nhắc chạm mãi

 // toàn màn hình vừa tắt mà không phải do game (trang đang đóng hay tải lại thì không tính)
 W.addEventListener('pagehide',()=>{dong=true});W.addEventListener('pageshow',()=>{dong=false});
 D.addEventListener('fullscreenchange',()=>{if(rieng||dong||D.fullscreenElement)return;tuMo=false;
  if(chon==='landscape'&&gio()-xinLai>5000)cho=true;else if(chon)bo()});
 const cham=()=>{if(cho){xinLai=gio();dat('landscape')}},nghe=w=>w.addEventListener('pointerup',cham,true);
 /** Khung con cùng nguồn (Cửa hàng): chạm trong khung cũng tính. */
 function khung(f){f.addEventListener('load',()=>{try{nghe(f.contentWindow)}catch(_){}})}
 D.addEventListener('visibilitychange',()=>{if(!D.hidden&&chon&&rieng)W.screen.orientation.lock(chon).catch(()=>{})});

 // chỉ ra tay khi người chơi vừa đổi cách cầm và máy không tự xoay
 let cam=null,thu='',tu=0,lanCam=0;
 const mayNgang=()=>{const o=W.screen.orientation;return typeof o.angle==='number'&&/^landscape/.test(o.type)===(o.angle%180===0)}; // máy tính bảng có cạnh dài nằm ngang
 function theoCam(h){
  // dựng đứng máy: trả màn hình lại cho máy là đủ; máy đang khóa ngang thì bản cài tự khóa dọc
  if(h==='portrait'){bo();W.setTimeout(()=>{if(cam===h&&!doc()&&!chon&&rieng)dat(h)},CHO_MAY)}
  else if(rieng||D.fullscreenElement)dat(h);
  else if(D.fullscreenEnabled){chon=h;cho=true;bao('Chạm vào màn hình để xoay ngang')}}
 function giaToc(e){const a=e.accelerationIncludingGravity;if(!a||a.x==null||D.hidden||hong)return;if(!theo()){cam=null;thu='';return}
  let h=cachCam(a.x,a.y,a.z);if(h&&mayNgang())h=h==='portrait'?'landscape':'portrait';
  const t=gio();if(h!==thu){thu=h;tu=t;return}if(!h||h===cam||t-tu<GIU)return;
  cam=h;const l=++lanCam;if(cho&&chon!==h)bo();
  W.setTimeout(()=>{if(l===lanCam&&theo()&&doc()!==(h==='portrait'))theoCam(h)},CHO_MAY)}
 const V=W.localStorage.getItem('pik_thu_cb')||'dm';W.__cb={v:V,n:0,loi:''};
 const dem=e=>{W.__cb.n++;giaToc(e)};
 if(V==='dm')W.addEventListener('devicemotion',dem);
 if(V==='acc')try{const c=new W.Accelerometer({frequency:5});c.addEventListener('reading',()=>dem({accelerationIncludingGravity:c}));c.addEventListener('error',e=>{W.__cb.loi=e.error.name});c.start()}catch(e){W.__cb.loi='ném '+e.name}
 nghe(W);
 return{bo,khung,tuXoay,get chon(){return chon},get cho(){return cho}}}
