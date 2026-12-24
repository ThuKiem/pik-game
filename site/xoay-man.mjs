// Xoay màn hình ở mọi màn (Trung 24/12/2026): tự xoay theo cách người chơi cầm máy, không cần nút.
//  - Cầm ngang thì mọi màn chuyển ngang, dựng đứng thì về dọc, kể cả khi máy đang tắt tự động xoay. Để máy phẳng trên bàn thì giữ nguyên.
//  - Nút trong trận (#bRotateM) vẫn dùng được. Hướng đã chọn giữ nguyên khi thoát trận, đổi màn; chỉ đổi khi bấm lại hoặc cầm máy sang hướng khác.
//  - Tab trình duyệt Android chỉ cho khóa hướng khi đang toàn màn hình, mà toàn màn hình cần một cái chạm: game chờ lần chạm kế tiếp.
//    Vuốt Quay lại làm mất toàn màn hình thì cũng xin lại ở lần chạm sau. Thoát lần nữa ngay sau đó là ý của người chơi, game thôi không xin.
//  - iPhone, iPad trên web không cho trang khóa hướng: màn hình xoay theo cài đặt tự động xoay của máy, nút trong trận chỉ cách xoay tay.
export const KHOA='pik_huong';
export const nhan=doc=>doc?'Xoay ngang màn hình':'Xoay dọc màn hình';
/** Cách cầm máy, từ gia tốc trọng trường theo trục của máy (x: cạnh ngắn, y: cạnh dài). '' là để phẳng, nghiêng dở hoặc đang lắc mạnh. */
export function cachCam(x,y,z){const g=Math.hypot(x,y,z);if(!(g>7&&g<13)||Math.abs(z)>g*.85)return'';
 const a=Math.atan2(Math.abs(x),Math.abs(y))*180/Math.PI;return a<30?'portrait':a>60?'landscape':''}
const GIU=450,CHO_MAY=900; // cầm yên bao lâu mới tính là đổi hướng; chờ máy tự xoay trước khi game ra tay (ms)

/** @param {{W?:Window, bao:(t:string)=>void, theo:()=>boolean}} o bao: hiện một câu ngắn ở màn đang mở; theo: có tự xoay theo cách cầm máy không */
export function taoXoay({W=window,bao,theo=()=>true}){
 const D=W.document,manDoc=W.matchMedia('(orientation: portrait)'),camTay=W.matchMedia('(pointer: coarse)').matches,gio=()=>W.performance.now();
 const rieng=!!W.PIK_APP||W.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches; // bản cài hoặc ứng dụng: khóa hướng được ngay, không cần toàn màn hình
 const khoaDuoc=()=>!!(W.screen.orientation&&W.screen.orientation.lock);
 let luot=0,bam=-1e4,chon=null,cho=false,tuMo=false,xinLai=-1e5,dong=false;
 const nho=h=>{try{const k=rieng?W.localStorage:W.sessionStorage;if(h==='landscape'&&!theo())k.setItem(KHOA,h);else k.removeItem(KHOA)}catch(_){}}; // tự xoay thì cách cầm máy quyết định, không cần nhớ
 const doc=()=>manDoc.matches;
 const giup=()=>bao(camTay?'Bật tự động xoay rồi xoay thiết bị':'Máy tính không xoay được màn hình');
 function bo(){ // thôi giữ hướng: trả lại đúng như trước khi xoay
  luot++;chon=null;cho=false;nho(null);
  try{W.screen.orientation&&W.screen.orientation.unlock&&W.screen.orientation.unlock()}catch(_){}
  if(tuMo&&D.fullscreenElement===D.documentElement)D.exitFullscreen().catch(()=>{});tuMo=false}
 // Mỗi lần gọi là một lượt mới, lượt sau thay lượt trước. Không chờ mãi: requestFullscreen() hoặc lock() có máy không bao giờ trả lời.
 async function dat(h,im){
  const l=++luot;chon=h;cho=false;nho(h);
  try{
   if(!khoaDuoc())throw Error();
   if(!rieng&&!D.fullscreenElement&&D.fullscreenEnabled){
    tuMo=true; // ghi trước: có máy vào toàn màn hình mà không trả lời
    await Promise.race([D.documentElement.requestFullscreen(),new Promise(r=>W.setTimeout(r,1500))]);if(l!==luot)return}
   // Máy nhận lệnh mà màn không đổi (vài máy tính bảng): sau 3 giây chỉ cách xoay tay, nút vẫn bấm lại được.
   if(!im)W.setTimeout(()=>{if(l===luot&&!cho&&doc()!==(h==='portrait'))giup()},3000);
   await W.screen.orientation.lock(h);
  }catch(_){if(l!==luot)return;bo();if(!im)giup()}}
 function doi(){if(gio()-bam<400)return;bam=gio();xinLai=-1e5;return dat(doc()?'landscape':'portrait')} // nút trong trận; chỉ bỏ qua bấm đúp

 // toàn màn hình vừa tắt mà không phải do game (trang đang đóng hay tải lại thì không tính)
 W.addEventListener('pagehide',()=>{dong=true});W.addEventListener('pageshow',()=>{dong=false});
 D.addEventListener('fullscreenchange',()=>{if(rieng||dong||D.fullscreenElement)return;tuMo=false;
  if(chon==='landscape'&&gio()-xinLai>5000)cho=true;else if(chon)bo()});
 const cham=e=>{if(!cho||(e.target.closest&&e.target.closest('#bRotateM')))return;xinLai=gio();dat('landscape',true)};
 const nghe=w=>w.addEventListener('pointerup',cham,true);
 /** Khung con cùng nguồn (Cửa hàng): chạm trong khung cũng tính. */
 function khung(f){f.addEventListener('load',()=>{try{nghe(f.contentWindow)}catch(_){}})}
 D.addEventListener('visibilitychange',()=>{if(!D.hidden&&chon&&rieng&&khoaDuoc())W.screen.orientation.lock(chon).catch(()=>{})});

 // ---- tự xoay theo cách cầm máy: chỉ làm khi người chơi vừa đổi cách cầm và máy không tự xoay
 let cam=null,thu='',tu=0,lanCam=0;
 const mayNgang=()=>{const o=W.screen.orientation;return!!o&&typeof o.angle==='number'&&/^landscape/.test(o.type)===(o.angle%180===0)}; // máy tính bảng có cạnh dài nằm ngang
 function theoCam(h){
  // dựng đứng máy: trả màn hình lại cho máy là đủ; máy đang khóa ngang thì bản cài tự khóa dọc
  if(h==='portrait'){bo();W.setTimeout(()=>{if(cam===h&&!doc()&&!chon&&rieng)dat(h,true)},CHO_MAY);return}
  if(rieng||D.fullscreenElement){dat(h,true);return}
  if(D.fullscreenEnabled){chon=h;cho=true;xinLai=-1e5;bao('Chạm vào màn hình để xoay ngang')}}
 function giaToc(e){const a=e.accelerationIncludingGravity;if(!a||a.x==null||D.hidden||!theo())return;
  let h=cachCam(a.x,a.y,a.z);if(h&&mayNgang())h=h==='portrait'?'landscape':'portrait';
  const t=gio();if(h!==thu){thu=h;tu=t;return}if(!h||h===cam||t-tu<GIU)return;
  cam=h;const l=++lanCam;if(cho&&chon!==h)bo();
  W.setTimeout(()=>{if(l===lanCam&&theo()&&doc()!==(h==='portrait'))theoCam(h)},CHO_MAY)}
 const tuXoay=camTay&&khoaDuoc();if(tuXoay)W.addEventListener('devicemotion',giaToc);

 nghe(W);
 let cu=null;try{cu=(rieng?W.localStorage:W.sessionStorage).getItem(KHOA)}catch(_){}
 if(cu==='landscape'&&khoaDuoc()&&!theo()){if(rieng)dat(cu,true);else{chon=cu;cho=true}}
 return{doi,dat,bo,khung,doc,tuXoay,get chon(){return chon},get cho(){return cho}}}
