// Xoay màn hình dùng chung cho mọi màn (Trung 24/12/2026).
//  - Người chơi bấm nút thì đổi hướng, và hướng đó giữ nguyên khi vào trận, thoát trận, đổi màn. Chỉ đổi khi bấm lần nữa.
//  - Trình duyệt Android chỉ cho khóa hướng khi đang toàn màn hình. Vuốt Quay lại làm mất toàn màn hình thì máy tự về dọc:
//    lần chạm kế tiếp game xin lại hướng ngang. Thoát lần nữa ngay sau đó là ý của người chơi, game thôi không xin lại.
//  - Bản cài (PWA) và ứng dụng nhớ hướng ngang cho lần mở sau. Tab trình duyệt chỉ nhớ tới khi đóng tab.
//  - iPhone, iPad trên web không cho trang khóa hướng: nút chỉ cách xoay tay.
export const KHOA='pik_huong';
/** Hình trên nút: điện thoại đứng khi màn dọc, nằm khi màn ngang (CSS trong nut-sanh.css), kèm hai mũi tên xoay. */
export const HINH='<svg viewBox="0 0 24 24" aria-hidden="true"><rect class="xo-doc" x="8" y="4.5" width="8" height="15" rx="2"/><rect class="xo-ngang" x="4.5" y="8" width="15" height="8" rx="2"/><path d="M17.5 2.6A9.6 9.6 0 0 1 21.4 7M21.8 3.4 21.4 7l-3.5-.7M6.5 21.4A9.6 9.6 0 0 1 2.6 17M2.2 20.6 2.6 17l3.5.7"/></svg>';
export const nhan=doc=>doc?'Xoay ngang màn hình':'Xoay dọc màn hình';

/** @param {{W?:Window, bao:(t:string)=>void}} o bao: hiện một câu ngắn ở màn đang mở */
export function taoXoay({W=window,bao}){
 const D=W.document,manDoc=W.matchMedia('(orientation: portrait)'),gio=()=>W.performance.now();
 const rieng=!!W.PIK_APP||W.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches; // bản cài hoặc ứng dụng: khóa hướng được ngay, không cần toàn màn hình
 const khoaDuoc=()=>!!(W.screen.orientation&&W.screen.orientation.lock);
 let luot=0,bam=-1e4,chon=null,cho=false,tuMo=false,xinLai=-1e5,dong=false;
 const nho=h=>{try{const k=rieng?W.localStorage:W.sessionStorage;if(h==='landscape')k.setItem(KHOA,h);else k.removeItem(KHOA)}catch(_){}};
 const doc=()=>manDoc.matches;
 const giup=()=>bao(W.matchMedia('(pointer: coarse)').matches?'Bật tự động xoay rồi xoay thiết bị':'Máy tính không xoay được màn hình');
 function bo(){ // thôi giữ hướng: trả lại đúng như trước khi bấm
  luot++;chon=null;cho=false;nho(null);
  try{W.screen.orientation&&W.screen.orientation.unlock&&W.screen.orientation.unlock()}catch(_){}
  if(tuMo&&D.fullscreenElement===D.documentElement)D.exitFullscreen().catch(()=>{});tuMo=false}
 // Mỗi lần gọi là một lượt mới, lượt sau thay lượt trước. Không chờ mãi: requestFullscreen() hoặc lock() có máy không bao giờ trả lời.
 async function dat(h,im){
  const l=++luot;chon=h;cho=false;nho(h);
  try{
   if(!khoaDuoc())throw Error();
   if(!rieng&&!D.fullscreenElement&&D.fullscreenEnabled){
    const f=D.documentElement.requestFullscreen().then(()=>{tuMo=true});
    await Promise.race([f,new Promise(r=>W.setTimeout(r,1500))]);if(l!==luot)return}
   // Máy nhận lệnh mà màn không đổi (vài máy tính bảng): sau 3 giây chỉ cách xoay tay, nút vẫn bấm lại được.
   if(!im)W.setTimeout(()=>{if(l===luot&&!cho&&doc()!==(h==='portrait'))giup()},3000);
   await W.screen.orientation.lock(h);
  }catch(_){if(l!==luot)return;bo();if(!im)giup()}}
 function doi(){if(gio()-bam<400)return;bam=gio();xinLai=-1e5;return dat(doc()?'landscape':'portrait')} // chỉ bỏ qua bấm đúp

 // toàn màn hình vừa tắt mà không phải do game (trang đang đóng hay tải lại thì không tính)
 W.addEventListener('pagehide',()=>{dong=true});W.addEventListener('pageshow',()=>{dong=false});
 D.addEventListener('fullscreenchange',()=>{if(rieng||dong||D.fullscreenElement)return;tuMo=false;
  if(chon==='landscape'&&gio()-xinLai>5000)cho=true;else if(chon)bo()});
 const cham=e=>{if(!cho||(e.target.closest&&e.target.closest('[data-xoay]')))return;xinLai=gio();dat('landscape',true)};
 /** Nghe chạm trong một cửa sổ: trang chính, hoặc khung con cùng nguồn như Cửa hàng. */
 function nghe(w){w.addEventListener('pointerup',cham,true);
  w.document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-xoay]')){e.stopPropagation();doi()}},true)}
 D.addEventListener('visibilitychange',()=>{if(!D.hidden&&chon&&rieng&&khoaDuoc())W.screen.orientation.lock(chon).catch(()=>{})});

 const cacTrang=new Set([D]);
 function tenNut(){const t=nhan(doc());for(const d of cacTrang)d.querySelectorAll('[data-xoay]').forEach(b=>{b.setAttribute('aria-label',t);if(b.dataset.xoay!=='chu')b.title=t;else b.textContent='Hướng màn hình: '+(doc()?'Dọc':'Ngang')})}
 manDoc.addEventListener('change',tenNut);
 const maNut=(cls='')=>`<button type="button" class="nut-xoay ${cls}" data-xoay aria-label="${nhan(doc())}" title="${nhan(doc())}">${HINH}</button>`;
 /** Khung con cùng nguồn (Cửa hàng): đặt nút vào cuối thanh đầu màn mỗi lần khung tải xong. */
 function khung(f,noi,cls){f.addEventListener('load',()=>{let d;try{d=f.contentDocument}catch(_){return}const n=d&&d.querySelector(noi);if(!n||d.querySelector('[data-xoay]'))return;
  n.insertAdjacentHTML('beforeend',maNut(cls));cacTrang.forEach(x=>{if(x!==D)cacTrang.delete(x)});cacTrang.add(d);nghe(f.contentWindow);tenNut()})}

 nghe(W);
 let cu=null;try{cu=(rieng?W.localStorage:W.sessionStorage).getItem(KHOA)}catch(_){}
 if(cu==='landscape'&&khoaDuoc()){if(rieng)dat(cu,true);else{chon=cu;cho=true}}
 return{doi,dat,bo,maNut,khung,tenNut,get chon(){return chon},get cho(){return cho}}}
