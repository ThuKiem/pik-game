// Cloudflare Pages (chế độ _worker.js): chỉ chạy cho /api/* (xem _routes.json), mọi trang khác phục vụ tĩnh như cũ.
// /api/ice trả danh sách máy chủ STUN/TURN cho Tạo phòng chơi. TURN của Cloudflare miễn phí 1.000 GB/tháng.
// Cần 2 biến môi trường trong Cloudflare Pages: TURN_KEY_ID và TURN_KEY_API_TOKEN (mục Secrets). Thiếu thì chỉ trả STUN.
const STUN=[{urls:['stun:stun.cloudflare.com:3478','stun:stun.l.google.com:19302']}];
// Ứng dụng Android/iOS (app/, Capacitor) chạy ở các địa chỉ này và gọi /api/ice từ đó, nên được phép đọc phản hồi.
const APP_ORIGINS=['https://localhost','capacitor://localhost'];
const json=(o,st=200,origin='')=>new Response(JSON.stringify(o),{status:st,headers:{'content-type':'application/json','cache-control':'no-store',vary:'Origin',
 ...(APP_ORIGINS.includes(origin)?{'access-control-allow-origin':origin}:{})}});
export default{async fetch(req,env){
 const u=new URL(req.url);
 const origin=req.headers.get('origin')||'',out=(o,st)=>json(o,st,origin);
 if(u.pathname==='/api/ice'){
  // bỏ khoảng trắng, xuống dòng, dấu ` lỡ dán theo mã
  const id=String(env.TURN_KEY_ID||'').replace(/[\s`'"]/g,''),tok=String(env.TURN_KEY_API_TOKEN||'').replace(/[\s`'"]/g,'');
  if(!id||!tok)return out({iceServers:STUN,turn:false,why:'chua-cai-turn'});
  try{const r=await fetch('https://rtc.live.cloudflare.com/v1/turn/keys/'+id+'/credentials/generate-ice-servers',
    {method:'POST',headers:{authorization:'Bearer '+tok,'content-type':'application/json'},body:JSON.stringify({ttl:21600})});
   if(!r.ok)return out({iceServers:STUN,turn:false,why:'turn-'+r.status,idLen:id.length,tokLen:tok.length});
   const j=await r.json();const list=[].concat(j.iceServers||[]);
   return out({iceServers:list.length?list:STUN,turn:list.some(s=>[].concat(s.urls).some(x=>/^turns?:/.test(x)))})}
  catch(e){return out({iceServers:STUN,turn:false,why:'loi'})}}
 return env.ASSETS.fetch(req)}};
