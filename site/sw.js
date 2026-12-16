/* Service worker của PIK!: luôn lấy bản mới trên mạng trước, chỉ dùng bản lưu khi mất mạng.
   Nhờ vậy cài ra màn hình chính vẫn nhận ngay mỗi lần cập nhật (không kẹt bản cũ), và mở được khi mạng yếu/mất.
   Không đụng tới /api/*, máy chủ phòng chơi (PeerJS, Colyseus), Supabase, và yêu cầu có Range (âm thanh/phim).
   Không lưu: yêu cầu có Authorization, phản hồi Cache-Control no-store/private, phản hồi Vary: *.
   Giữ tối đa MAX mục; quá thì xóa mục lâu chưa dùng nhất. Đổi CACHE thì bản lưu cũ bị xóa khi service worker mới chạy. */
const CACHE='pik-v2';
const MAX=200;
const HOSTS=['cdn.jsdelivr.net','fonts.googleapis.com','fonts.gstatic.com'];
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k!==CACHE)await caches.delete(k);
  await self.clients.claim();
})()));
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
/** Xóa mục cũ nhất khi quá MAX (keys() theo thứ tự thêm vào; put lại thì xóa trước để mục lên cuối). */
async function trim(ca){
  const keys=await ca.keys();
  for(let i=0;i<keys.length-MAX;i++)await ca.delete(keys[i]);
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
        e.waitUntil(caches.open(CACHE).then(async ca=>{await ca.delete(key);await ca.put(key,c);await trim(ca)}).catch(()=>{}));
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
