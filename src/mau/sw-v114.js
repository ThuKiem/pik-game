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
const MAX=200;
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
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(!handles(r,self.location.origin))return;
  const u=new URL(r.url);
  e.respondWith((async()=>{
    // trang chính: bỏ ?cai=1, ?h=... để mọi link dùng chung một bản lưu
    const key=r.mode==='navigate'?new Request(u.origin+u.pathname):r;
    try{
      const res=await fetch(r);
      if(storable(res)){
        const c=res.clone();
        e.waitUntil(save(key,c).catch(()=>{}));
      }
      return res;
    }catch(err){
      // ngoai-tuyen.js tải sẵn bằng header này: cần biết mạng có thật sự trả bản mới không, nên không trả bản lưu thay
      if(r.headers.get('x-pik-chi-mang'))throw err;
      const hit=await lookup(key);
      if(hit)return hit;
      if(r.mode==='navigate'){const home=await lookup(new Request(u.origin+'/'));if(home)return home}
      throw err;
    }
  })());
});
