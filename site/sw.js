/* Service worker của PIK!: luôn lấy bản mới trên mạng trước, chỉ dùng bản lưu khi mất mạng.
   Nhờ vậy cài ra màn hình chính vẫn nhận ngay mỗi lần cập nhật (không kẹt bản cũ), và mở được khi mạng yếu/mất.
   Không đụng tới /api/*, máy chủ phòng chơi (PeerJS, Colyseus), Supabase, và yêu cầu có Range (âm thanh/phim).
   Không lưu: yêu cầu có Authorization, phản hồi Cache-Control no-store/private, phản hồi Vary: *.
   Giữ tối đa MAX mục; quá thì xóa mục lâu chưa dùng nhất (put ghi đè và đưa mục lên cuối keys()).
   Ghi lỗi (ví dụ QuotaExceededError) thì giữ bản lưu cũ của mục đó, nhường chỗ bằng cách xóa vài mục cũ khác.
   Đổi CACHE: khi service worker mới chạy, chép các mục còn được phép lưu sang CACHE mới rồi mới xóa bản cũ,
   để mất mạng ngay sau khi cập nhật vẫn mở được. */
const CACHE='pik-v2';
const MAX=200;
const HOSTS=['cdn.jsdelivr.net','fonts.googleapis.com','fonts.gstatic.com'];
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const olds=(await caches.keys()).filter(k=>k!==CACHE&&/^pik-/.test(k));
  try{await migrate(olds)}catch(_){}
  for(const k of olds)await caches.delete(k);
  await self.clients.claim();
})()));
/** Chép mục của bản lưu cũ sang CACHE mới (bỏ mục không còn được phép lưu, không đè mục đã có), tối đa MAX. */
async function migrate(olds){
  if(!olds.length)return;
  const ca=await caches.open(CACHE);
  for(const name of olds){
    const old=await caches.open(name);
    for(const req of await old.keys()){
      if((await ca.keys()).length>=MAX)return;
      if(!handles(req,self.location.origin)||await ca.match(req))continue;
      const res=await old.match(req);
      if(res&&storable(res))try{await ca.put(req,res)}catch(_){return}
    }
  }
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
/** Xóa mục cũ nhất khi quá MAX (keys() theo thứ tự ghi; put ghi đè thì mục lên cuối). */
async function trim(ca){
  const keys=await ca.keys();
  for(let i=0;i<keys.length-MAX;i++)await ca.delete(keys[i]);
}
const FREE=20; // số mục cũ xóa để nhường chỗ khi ghi bị hết hạn mức
/** Lưu res vào key. Không xóa bản cũ trước khi ghi: put thất bại thì bản cũ vẫn dùng được khi mất mạng. */
async function save(key,res){
  const ca=await caches.open(CACHE);
  const prev=await ca.match(key,{ignoreVary:true});
  try{await ca.put(key,res)}
  catch(err){
    // Trình duyệt nào lỡ xóa mục cũ khi ghi lỗi thì đặt lại bản cũ.
    if(prev&&!(await ca.match(key,{ignoreVary:true})))try{await ca.put(key,prev)}catch(_){}
    if(err&&err.name==='QuotaExceededError'){
      const home=self.location.origin+'/'; // giữ trang chính: thiếu nó thì không mở được khi mất mạng
      const k=(await ca.keys()).filter(q=>q.url!==key.url&&q.url!==home);
      for(const q of k.slice(0,FREE))await ca.delete(q);
    }
    return;
  }
  await trim(ca);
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
      const hit=await caches.match(key,{ignoreVary:true});
      if(hit)return hit;
      if(r.mode==='navigate'){const home=await caches.match(new Request(u.origin+'/'));if(home)return home}
      throw err;
    }
  })());
});
