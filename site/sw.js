/* Service worker của PIK!: luôn lấy bản mới trên mạng trước, chỉ dùng bản lưu khi mất mạng.
   Nhờ vậy cài ra màn hình chính vẫn nhận ngay mỗi lần cập nhật (không kẹt bản cũ), và mở được khi mạng yếu/mất.
   Không đụng tới /api/*, máy chủ phòng chơi (PeerJS, Colyseus), Supabase, và yêu cầu có Range (âm thanh/phim).
   Không lưu: yêu cầu có Authorization, phản hồi Cache-Control no-store/private, phản hồi Vary: *.
   Giữ tối đa MAX mục; quá thì xóa mục lâu chưa dùng nhất (put ghi đè và đưa mục lên cuối keys()).
   Ghi lỗi (ví dụ QuotaExceededError) thì giữ bản lưu cũ của mục đó, nhường chỗ bằng cách xóa vài mục cũ khác.
   Trang chính luôn được giữ: không bị xóa khi quá MAX hay khi nhường chỗ, và được chép trước tiên khi đổi CACHE.
   Bộ tài nguyên offline (tai-nguyen.json) không bị xóa khi nhường chỗ, và chỉ bị xóa sau mục khác khi quá MAX.
   Yêu cầu có header X-PIK-Chi-Mang (tải sẵn của ngoai-tuyen.js) mất mạng thì báo lỗi, không trả bản lưu thay.
   Đổi CACHE: khi service worker mới chạy, chép các mục còn được phép lưu sang CACHE mới rồi mới xóa bản cũ,
   để mất mạng ngay sau khi cập nhật vẫn mở được. Chép lỗi thì chỉ giữ trang chính hợp lệ của bản cũ. */
const CACHE='pik-v2';
const MAX=400; // danh sách offline mỗi sân nền tranh thêm khoảng 17 tệp
const FREE=20; // số mục cũ xóa để nhường chỗ khi ghi bị hết hạn mức
const HOSTS=['cdn.jsdelivr.net','fonts.googleapis.com','fonts.gstatic.com'];
self.addEventListener('install',()=>self.skipWaiting());
const isOld=k=>k!==CACHE&&/^pik-/.test(k);
self.addEventListener('activate',e=>e.waitUntil((async()=>{

  const olds=(await caches.keys()).filter(isOld);
  try{await migrate(olds)}catch(_){}
  // Phục hồi: không chép được trang chính thì giữ một bản cũ chỉ còn trang chính hợp lệ (xóa không cần hạn mức);
  // mọi mục khác của bản cũ bị xóa. Bản này bị dọn khi trang chính ghi được vào CACHE.
  let keep=!(await (await caches.open(CACHE)).match(new Request(self.location.origin+'/')));
  for(const k of olds){
    if(keep&&await onlyHome(k)){keep=false;continue}
    await caches.delete(k);
  }
  await self.clients.claim();
})()));
/** Trang chính hợp lệ của bản lưu cũ: mọi request trang chính đã lưu phải qua handles() (không Authorization, không Range...)
    và phản hồi phải storable(). Có request không hợp lệ thì coi như không có. */
async function oldHome(old){
  const origin=self.location.origin,home=origin+'/';
  const qs=(await old.keys()).filter(q=>q.url===home);
  if(!qs.length||!qs.every(q=>handles(q,origin)))return null;
  const res=await old.match(qs[0]);
  return res&&storable(res)?res:null;
}
/** Xóa mọi mục của bản lưu name trừ trang chính hợp lệ; trả true nếu còn trang chính hợp lệ. */
async function onlyHome(name){
  const home=self.location.origin+'/',old=await caches.open(name);
  if(!(await oldHome(old)))return false;
  for(const q of await old.keys())if(q.url!==home)await old.delete(q);
  return true;
}
/** Tìm bản lưu khi mất mạng: chỉ trong CACHE; riêng trang chính có thể lấy từ bản cũ đã lọc ở activate. */
async function lookup(req){
  const hit=await (await caches.open(CACHE)).match(req,{ignoreVary:true});
  if(hit||req.url!==self.location.origin+'/')return hit;
  for(const k of (await caches.keys()).filter(isOld)){
    const res=await oldHome(await caches.open(k));
    if(res)return res;
  }
}
/** Chép mục của bản lưu cũ sang CACHE mới. Chỉ chép mục vẫn qua handles() và storable() (không private, no-store,
    Authorization, /api/, máy lạ). Trang chính chép trước tiên; còn chỗ thì chép các mục mới dùng gần nhất, tổng tối đa MAX.
    Hết hạn mức khi chép trang chính: nhường chỗ rồi thử lại một lần. Lỗi ở mục khác: dừng, bản cũ vẫn bị xóa sau đó. */
async function migrate(olds){
  if(!olds.length)return;
  const origin=self.location.origin,home=origin+'/';
  const ca=await caches.open(CACHE);
  const have=new Set((await ca.keys()).map(q=>q.url));
  const picks=new Map(); // url -> {req, cache}; bản cũ đứng sau ghi đè bản cũ đứng trước
  for(const name of olds){
    const old=await caches.open(name),keys=await old.keys();
    const bad=new Set(keys.filter(q=>!handles(q,origin)).map(q=>q.url)); // url có request không hợp lệ: bỏ cả url
    for(const req of keys){
      if(have.has(req.url)||bad.has(req.url))continue;
      picks.delete(req.url);picks.set(req.url,{req,old});
    }
  }
  const fresh=async p=>{const res=await p.old.match(p.req);return res&&storable(res)?res:null};
  const h=picks.get(home);picks.delete(home);
  if(h){
    const res=await fresh(h);
    if(res)try{await ca.put(h.req,res)}catch(err){
      if(err&&err.name==='QuotaExceededError'){
        await evict(ca,FREE,home);
        const again=await fresh(h);
        if(again)try{await ca.put(h.req,again)}catch(_){}
      }
      return;
    }
  }
  let room=MAX-(await ca.keys()).length;
  const rest=[];
  for(const p of [...picks.values()].reverse()){ // mới dùng gần nhất trước
    if(room<=0)break;
    const res=await fresh(p);
    if(res){rest.push([p.req,res]);room--}
  }
  for(const [req,res] of rest.reverse()){ // ghi lại theo thứ tự cũ -> mới để giữ thứ tự lâu chưa dùng
    try{await ca.put(req,res)}catch(_){break}
  }
  await trim(ca);
}
/** Yêu cầu này có đi qua service worker không. */
function handles(r,origin){
  if(r.method!=='GET'||r.headers.has('range')||r.headers.has('authorization'))return false;
  const u=new URL(r.url);
  if(u.origin===origin)return !u.pathname.startsWith('/api/');
  return u.protocol==='https:'&&HOSTS.includes(u.hostname);
}
/** Phản hồi này có được lưu để dùng khi mất mạng không. */
function storable(res){
  if(!res.ok||res.status===206||(res.type!=='basic'&&res.type!=='cors'))return false;
  const cc=(res.headers.get('cache-control')||'').toLowerCase();
  if(/\b(no-store|private)\b/.test(cc))return false;
  return (res.headers.get('vary')||'').trim()!=='*';
}
/** Bộ tài nguyên chơi offline (tai-nguyen.json đã lưu, do cai-game.js tải trước): tập url cần giữ. */
async function offlineSet(ca){
  try{
    const r=await ca.match(new Request(self.location.origin+'/tai-nguyen.json'));
    const j=r&&await r.json();
    const set=new Set((j&&Array.isArray(j.tep)?j.tep:[]).map(e=>new URL(Array.isArray(e)?e[0]:e,self.location.origin+'/').href));
    if(set.size)set.add(self.location.origin+'/tai-nguyen.json'); // giữ cả danh sách, không thì lần sau không biết giữ gì
    return set;
  }catch(_){return new Set()}
}
/** Xóa mục cũ nhất khi quá MAX (keys() theo thứ tự ghi; put ghi đè thì mục lên cuối). Không xóa trang chính;
    xóa mục ngoài bộ tài nguyên offline trước, chỉ đụng tới bộ đó khi vẫn quá MAX. */
async function trim(ca){
  const home=self.location.origin+'/';
  const keys=await ca.keys();
  if(keys.length<=MAX)return;
  const keep=await offlineSet(ca),others=keys.filter(q=>q.url!==home);
  const order=[...others.filter(q=>!keep.has(q.url)),...others.filter(q=>keep.has(q.url))];
  for(let i=0;i<keys.length-MAX&&i<order.length;i++)await ca.delete(order[i]);
}
/** Xóa n mục cũ nhất để nhường chỗ, trừ trang chính, trừ url keep và trừ bộ tài nguyên offline đang dùng:
    hết dung lượng thì thà không lưu được mục mới còn hơn làm hỏng bản chơi offline đã tải đủ. */
async function evict(ca,n,keep){
  const home=self.location.origin+'/',off=await offlineSet(ca);
  const k=(await ca.keys()).filter(q=>q.url!==keep&&q.url!==home&&!off.has(q.url));
  for(const q of k.slice(0,n))await ca.delete(q);
}
/** Lưu res vào key. Không xóa bản cũ trước khi ghi: put thất bại thì bản cũ vẫn dùng được khi mất mạng. */
async function save(key,res){
  const ca=await caches.open(CACHE);
  const prev=await ca.match(key,{ignoreVary:true});
  try{await ca.put(key,res)}
  catch(err){
    // Trình duyệt nào lỡ xóa mục cũ khi ghi lỗi thì đặt lại bản cũ.
    if(prev&&!(await ca.match(key,{ignoreVary:true})))try{await ca.put(key,prev)}catch(_){}
    if(err&&err.name==='QuotaExceededError')await evict(ca,FREE,key.url); // giữ trang chính
    return;
  }
  await trim(ca);
  if(key.url===self.location.origin+'/')for(const k of (await caches.keys()).filter(isOld))await caches.delete(k);
}
// ---- Kho phiên bản (ngoai-tuyen.js dựng, docs/pwa-hieu-nang.md mục 7): chơi offline bằng đúng một phiên bản trọn gói.
// kho-pik-tep: mỗi nội dung một mục, khóa /__kho/<mã băm>. kho-pik-ban: bảng từng phiên bản (/__kho/ban/<id>) và con trỏ
// /__kho/hien-tai {id, tat}. Tên không bắt đầu bằng "pik-": sw.js v.112–114 xóa mọi bộ pik-* khác pik-v2 khi kích hoạt,
// ngoai-tuyen.js v.113–114 đọc mọi bộ pik-*, nên quay lui không xóa kho và bản cũ không đọc nhầm kho.
// Con trỏ tat:true (công tắc "kho": false trong tai-nguyen.json, xem ngoai-tuyen.js) thì sw.js bỏ qua kho, làm như v.114.
const KHO_TEP='kho-pik-tep',KHO_BAN='kho-pik-ban';
let khoMemo=null; // {id, map đường dẫn -> mã băm}
async function khoActive(){
  try{
    if(!(await caches.has(KHO_BAN)))return null; // chưa có kho: không tạo
    const b=await caches.open(KHO_BAN);
    const p=await b.match(new Request(self.location.origin+'/__kho/hien-tai'));
    const ptr=p&&await p.json();
    if(!ptr||ptr.tat||!ptr.id)return null;
    if(khoMemo&&khoMemo.id===ptr.id)return khoMemo;
    const m=await b.match(new Request(self.location.origin+'/__kho/ban/'+ptr.id));
    const j=m&&await m.json();
    if(!j||!Array.isArray(j.tep))return null;
    khoMemo={id:ptr.id,map:new Map(j.tep.map(e=>[e[0],e[1]]))};
    return khoMemo;
  }catch(_){return null}
}
function khoPath(u){const p=u.pathname.replace(/^\//,'');return p===''||p==='index.html'?'./':p}
async function fromKho(path){
  const a=await khoActive(),h=a&&a.map.get(path);
  if(!h)return null;
  try{return (await (await caches.open(KHO_TEP)).match(new Request(self.location.origin+'/__kho/'+h)))||null}catch(_){return null}
}
// tệp đã có trong phiên bản đang dùng của kho thì không lưu thêm vào CACHE (mỗi nội dung một bản).
// Trang chính và tai-nguyen.json vẫn lưu: logic trang chính và bảo vệ bộ tài nguyên ở trên dựa vào chúng.
// ---- Ghim phiên bản theo trang (đợt B, docs/pwa-hieu-nang.md mục 8). Mỗi trang (client) mở khi kho có con trỏ hợp lệ
// được ghim vào bản đó: trang chính và mọi tệp trong danh sách của trang lấy từ đúng bản đó trong kho, cả khi có mạng,
// nên triển khai mới giữa trận, tệp tải muộn hay mạng chập chờn không trộn bản. Ghim lưu bền ở kho-pik-ban
// /__kho/trang/<clientId> = {id, t} (worker khởi động lại vẫn đọc được). Kho tắt (tat) hay chưa có: không ghim, mạng trước.
// Chỉ dùng bản trong kho cho trang chính khi ghim được VÀ đã ghi bền ghim (C1, C2 của Codex): không có resultingClientId
// (trình duyệt không hỗ trợ) hay ghi ghim lỗi (thiếu dung lượng) thì trang không ghim, mạng trước như đợt A.
// Trang đã ghim chỉ nhận nội dung đúng mã băm của bản đã ghim (C3, C4): tệp trong danh sách mà kho mất thì tìm lại theo mã
// băm (pik-v2, rồi mạng); không có thì trả lỗi 503 và báo trang (trang sửa kho hoặc chuyển bản ở trang chủ), không bao giờ
// trả bản khác. Trang đóng: ghim thành "bỏ" (bo) chứ không xóa ngay, để trang quay lại từ bfcache sau khi bảng đã bị dọn
// vẫn bị nhận ra là trang đã ghim (không lấy nhầm bản mới); ghim bỏ không giữ bản khi dọn và bị xóa sau 24 giờ.
const ghimMemo=new Map(),banMemo=new Map();
const kTrang=cid=>new Request(self.location.origin+'/__kho/trang/'+encodeURIComponent(cid));
const kTep=h=>new Request(self.location.origin+'/__kho/'+h);
async function banMap(id,fresh){
  if(!fresh&&banMemo.has(id))return banMemo.get(id);
  try{
    const m=await (await caches.open(KHO_BAN)).match(new Request(self.location.origin+'/__kho/ban/'+id));
    const j=m&&await m.json();
    const map=j&&Array.isArray(j.tep)?new Map(j.tep.map(e=>[e[0],e[1]])):null;
    if(map)banMemo.set(id,map);else banMemo.delete(id);
    return map;
  }catch(_){return null}
}
// ghi ghim; chỉ nhớ (memo) khi đã ghi bền xong. Trả true/false.
async function ghim(cid,id){
  if(!cid||!id)return false;
  try{await (await caches.open(KHO_BAN)).put(kTrang(cid),new Response(JSON.stringify({id,t:Date.now()}),{headers:{'content-type':'application/json'}}))}
  catch(_){return false}
  ghimMemo.set(cid,{id,bo:false});return true;
}
// ghim của trang: {id, bo} hay null (trang không ghim)
async function ghimOf(cid){
  if(!cid)return null;
  if(ghimMemo.has(cid))return ghimMemo.get(cid);
  try{
    if(!(await caches.has(KHO_BAN)))return null;
    const r=await (await caches.open(KHO_BAN)).match(kTrang(cid));
    const j=r&&await r.json();
    const g=j&&j.id?{id:j.id,bo:!!j.bo}:null;
    ghimMemo.set(cid,g);return g;
  }catch(_){return null}
}
// trang đang gửi yêu cầu nên còn sống: ghim đã "bỏ" mà bảng còn thì ghim lại
async function ghimSong(cid){
  const g=await ghimOf(cid);
  if(g&&g.bo&&(await banMap(g.id,true))&&(await ghim(cid,g.id)))return ghimMemo.get(cid);
  return g;
}
async function tepBam(h){try{return (await (await caches.open(KHO_TEP)).match(kTep(h)))||null}catch(_){return null}}
async function fromBan(id,path){
  const m=await banMap(id),h=m&&m.get(path);
  return h?tepBam(h):null;
}
async function bamOf(buf){const a=new Uint8Array(await crypto.subtle.digest('SHA-256',buf));let s='';for(let i=0;i<8;i++)s+=(a[i]<16?'0':'')+a[i].toString(16);return s}
// tệp của bản đã ghim bị mất khỏi kho: tìm lại đúng mã băm h trong pik-v2 rồi trên mạng; đúng thì trả và cất lại vào kho
async function timLai(h,key,r,e){
  const thu=async res=>{
    if(!res||!res.ok||!storable(res))return null;
    const buf=await res.arrayBuffer();if((await bamOf(buf))!==h)return null;
    const hd={'content-type':res.headers.get('content-type')||'application/octet-stream'};
    const et=res.headers.get('etag');if(et)hd.etag=et;
    e.waitUntil((async()=>(await caches.open(KHO_TEP)).put(kTep(h),new Response(buf.slice(0),{status:200,headers:hd})))().catch(()=>{}));
    return new Response(buf,{status:200,headers:hd});
  };
  try{const x=await thu(await lookup(key));if(x)return x}catch(_){}
  try{return await thu(await fetch(r))}catch(_){return null}
}
// báo trang: bản đã ghim thiếu tệp (trang hỏi lại 'ban?' rồi sửa kho hay chuyển bản ở trang chủ)
function baoHong(cid,e,tuy){
  if(!tuy)e.waitUntil((async()=>{const c=cid&&await self.clients.get(cid);if(c)c.postMessage({pik:'hong'})})().catch(()=>{}));
  return new Response('',{status:503,statusText:'PIK: thieu tep cua ban da ghim',headers:{'x-pik-loi':'thieu-tep'}});
}
// bản đã ghim có đủ bảng và nội dung trong kho không
// Tranh sân "tùy" (tải sân từng phần, ngoai-tuyen.js, mặc định tắt) được phép thiếu: có mạng thì timLai tải đúng mã băm.
const SAN_TUY=/^san\/[a-z-]+-(back|close|top|side)-(doc|ngang)(-dong)?\.(webp|png)$/;
async function banTuy(id){
  try{const m=await (await caches.open(KHO_BAN)).match(new Request(self.location.origin+'/__kho/ban/'+id)),j=m&&await m.json();
    return new Set(j&&Array.isArray(j.tuy)?j.tuy.filter(p=>SAN_TUY.test(p)):[])}catch(_){return new Set()}
}
async function banDu(id){
  const m=await banMap(id,true);if(!m)return false;const tuy=await banTuy(id);
  try{const ks=new Set((await (await caches.open(KHO_TEP)).keys()).map(q=>q.url));return [...m].every(([p,h])=>ks.has(kTep(h).url)||tuy.has(p))}catch(_){return false}
}
// trang đã đóng (không còn trong clients.matchAll) quá 60 giây: ghim thành "bỏ"; ghim bỏ quá 24 giờ thì xóa
async function boGhimCu(){
  if(!(await caches.has(KHO_BAN)))return;
  const live=new Set((await self.clients.matchAll({includeUncontrolled:true,type:'window'})).map(c=>c.id));
  const b=await caches.open(KHO_BAN),pre=self.location.origin+'/__kho/trang/';
  for(const q of await b.keys()){
    if(!q.url.startsWith(pre))continue;
    const cid=decodeURIComponent(q.url.slice(pre.length));
    if(live.has(cid))continue;
    const r=await b.match(q),j=r&&await r.json().catch(()=>null);
    if(j&&!j.bo&&Date.now()-j.t<60000)continue;
    if(j&&j.id&&!j.bo){await b.put(q,new Response(JSON.stringify({id:j.id,t:Date.now(),bo:true}),{headers:{'content-type':'application/json'}}));ghimMemo.delete(cid);continue}
    if(j&&j.bo&&Date.now()-j.t<86400000)continue;
    await b.delete(q);ghimMemo.delete(cid);
  }
}
// ngoai-tuyen.js hỏi: worker có đọc kho không (trước khi bỏ bản trùng; sw v.114 không trả lời); trang đang ghim bản nào,
// bản đó còn đủ không (hong) và con trỏ đang ở đâu; ghim lại sau khi khôi phục (bfcache); bỏ ghim của trang đã đóng trước khi dọn kho.
self.addEventListener('message',e=>{
  const d=e.data,src=e.source;if(!src)return;
  if(d==='pik-kho?'){src.postMessage('pik-kho:1');return}
  if(!d||typeof d!=='object')return;
  const job=(async()=>{
    if(d.pik==='ban?'){const g=await ghimSong(src.id),a=await khoActive();
      src.postMessage({pik:'ban',ban:g?g.id:'',hien_tai:a?a.id:'',hong:!!(g&&!(await banDu(g.id)))})}
    else if(d.pik==='ghim'){const ok=!!(d.id&&(await khoActive())&&(await banMap(d.id,true))&&(await ghim(src.id,d.id)));src.postMessage({pik:'ghim',ok})}
    else if(d.pik==='don-ghim'){await boGhimCu().catch(()=>{});src.postMessage({pik:'don-ghim'})}
  })();
  if(e.waitUntil)e.waitUntil(job.catch(()=>{}));
});
async function inKho(u){const p=khoPath(u);if(p==='./'||p==='tai-nguyen.json')return false;const a=await khoActive();return !!(a&&a.map.has(p))}
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(!handles(r,self.location.origin))return;
  const u=new URL(r.url);
  const tai=!!r.headers.get('x-pik-chi-mang'); // tải sẵn của ngoai-tuyen.js
  e.respondWith((async()=>{
    // trang chính: bỏ ?cai=1, ?h=... để mọi link dùng chung một bản lưu
    const key=r.mode==='navigate'?new Request(u.origin+u.pathname):r;
    if(!tai){
      // ghim: mở trang chính lấy từ bản đang dùng của kho (không chờ mạng) và ghim trang mới vào bản đó;
      // tệp của trang đã ghim lấy từ đúng bản đã ghim. Kho tắt hay chưa có (khoActive null): như cũ.
      const a=await khoActive();
      if(a&&r.mode==='navigate'&&khoPath(u)==='./'){
        // chỉ khi ghim được và đã ghi bền ghim; không thì mạng trước (trang chính và tệp cùng một nguồn)
        const res=e.resultingClientId&&await fromBan(a.id,'./');
        if(res&&await ghim(e.resultingClientId,a.id))return res;
      }else if(a&&r.mode!=='navigate'){
        const g=await ghimSong(e.clientId);
        if(g){
          const p=khoPath(u),m=await banMap(g.id);
          if(m){
            const h=m.get(p);
            if(h)return (await tepBam(h))||(await timLai(h,key,r,e))||baoHong(e.clientId,e,SAN_TUY.test(p)&&(await banTuy(g.id)).has(p));
            // ngoài danh sách của bản đã ghim: như cũ (mạng trước)
          }else if(a.map.has(p))return baoHong(e.clientId,e); // bảng đã bị dọn: không biết mã băm, không trả bản khác
        }
      }
    }
    try{
      const res=await fetch(r);
      if(storable(res)){
        const c=res.clone();
        e.waitUntil((async()=>{
          // tải sẵn khi kho đang dùng: trang tự lưu vào kho. Kho tắt (quay lui) hay chưa có: lưu như v.114,
          // để trang v.114 chạy cùng sw này trong lúc chuyển giao vẫn lưu được.
          if(tai?await khoActive():await inKho(u))return;
          await save(key,c);
        })().catch(()=>{}));
      }
      return res;
    }catch(err){
      // tải sẵn cần biết mạng có thật sự trả bản mới không, nên không trả bản lưu thay
      if(tai)throw err;
      // mất mạng: tệp thuộc phiên bản đang dùng của kho lấy từ kho, để trang và tài nguyên cùng một phiên bản
      const k=await fromKho(khoPath(u));
      if(k)return k;
      const hit=await lookup(key);
      if(hit)return hit;
      if(r.mode==='navigate'){const home=(await fromKho('./'))||(await lookup(new Request(u.origin+'/')));if(home)return home}
      throw err;
    }
  })());
});
