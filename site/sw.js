/* Service worker của PIK!: luôn lấy bản mới trên mạng trước, chỉ dùng bản lưu khi mất mạng.
   Nhờ vậy cài ra màn hình chính vẫn nhận ngay mỗi lần cập nhật (không kẹt bản cũ), và mở được khi mạng yếu/mất.
   Không đụng tới /api/*, máy chủ phòng chơi (PeerJS), Supabase, và yêu cầu có Range (âm thanh/phim). */
const CACHE='pik-v1';
const HOSTS=['cdn.jsdelivr.net','fonts.googleapis.com','fonts.gstatic.com'];
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k!==CACHE)await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||r.headers.has('range'))return;
  const u=new URL(r.url);
  const same=u.origin===self.location.origin;
  if(same?u.pathname.startsWith('/api/'):!HOSTS.includes(u.hostname))return;
  e.respondWith((async()=>{
    // trang chính: bỏ ?cai=1, ?h=... để mọi link dùng chung một bản lưu
    const key=r.mode==='navigate'?new Request(u.origin+u.pathname):r;
    try{
      const res=await fetch(r);
      if(res.ok&&(res.type==='basic'||res.type==='cors')){
        const c=res.clone();
        e.waitUntil(caches.open(CACHE).then(ca=>ca.put(key,c)).catch(()=>{}));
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
