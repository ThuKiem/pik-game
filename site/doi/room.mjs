// Phòng riêng 2v2 (pik_doi_phong): tạo hoặc vào bằng mã, bốn ô hai đội, BOT, luật, đấu lại cùng phòng.
// Xem docs/danh-doi-2v2.md mục 6a. Máy chủ quyết định; tệp này chỉ gửi ý định và báo trạng thái cho giao diện.
import {joinError} from './party.mjs';

/** Đường dẫn mời vào phòng riêng: giữ cờ thử của trang, thay mã cũ. */
export function roomLink(code,loc=location){
 const flags=loc.hash.replace(/^#/,'').split(',').filter(x=>x&&!/^(nhom|phong)=/.test(x));
 return loc.origin+loc.pathname+'#'+[...flags,'phong='+code].join(',');
}
/** Mã phòng riêng trong đuôi # của trang. */
export function roomFromHash(hash=location.hash){
 const m=hash.match(/(?:^#|,)phong=([A-Za-z0-9]{6})(?:,|$)/);
 return m?m[1].toUpperCase():'';
}
/** Lời báo khi vào phòng không được. */
export function roomJoinError(error){
 const msg=String(error?.message||error||'');
 if(/room-busy/.test(msg))return 'Phòng đang đấu. Chờ trận xong rồi vào lại.';
 if(/room-full/.test(msg))return 'Phòng đã đủ 4 người.';
 if(/is locked/.test(msg))return 'Phòng đã đủ 4 người hoặc đang đấu.';
 if(/not found|invalid|4212|no rooms/i.test(msg))return 'Mã phòng không đúng hoặc phòng đã đóng.';
 return joinError(error).replace('nhóm khác','phòng khác');
}
/** Lời cho lý do chưa bắt đầu được (máy chủ gửi kèm mã trong ngoặc vuông). */
export function startError(reason){
 const r=String(reason||'');
 if(r.includes('[slots]'))return 'Còn chỗ trống. Mời thêm bạn hoặc thêm BOT.';
 if(r.includes('[offline]'))return 'Có người đang mất kết nối.';
 if(r.includes('[not-ready]'))return 'Chờ mọi người bấm Sẵn sàng.';
 return r.replace(/^\[[\w-]+\]\s*/,'')||'Chưa bắt đầu được.';
}
/** Mã đóng kết nối phòng riêng. */
export function roomCloseText(code){
 return code===4007?'Chủ phòng đã mời bạn ra khỏi phòng.':code===4008?'Phòng đã được hủy.':'Bạn đã rời phòng.';
}
export const LEVEL_NAMES={easy:'Dễ',mid:'Vừa',hard:'Khó',pro:'Chuyên'};

/**
 * Mở phòng riêng (tạo mới khi không có mã). net = {client, ticket(mode, signal)}.
 * on: {room(m), matched(m), failed(text), reject(text), drop(), back(), closed(code, text)}.
 */
export async function openRoom({net,code,profile,signal,on,rejoin}){
 signal?.throwIfAborted();
 let room;
 if(rejoin)room=await net.client.reconnect(rejoin); // tải lại trang: nối lại chỗ cũ
 else{
  const token=await net.ticket('doi_ban',signal);
  signal?.throwIfAborted();
  const opts={ticket:token,name:profile.name,char:profile.char,wait3d:true};
  room=code?await net.client.joinById(code,opts):await net.client.create('pik_doi_phong',opts);
 }
 if(signal?.aborted){room.leave(true).catch(()=>{});signal.throwIfAborted()}
 let open=true,expired='';
 const send=(type,data={})=>{if(!open)return false;try{room.send(type,data);return true}catch{return false}};
 room.onMessage('room',m=>open&&on.room?.(m));
 room.onMessage('matched',m=>open&&on.matched?.(m));
 room.onMessage('match-failed',m=>open&&on.failed?.(m?.reason||'Máy chủ chưa tạo được trận. Thử lại.'));
 room.onMessage('cancel',m=>{expired=m?.reason||'Phòng đã đóng.'});
 room.onMessage('reject',m=>{if(open&&m?.type==='start')on.reject?.(startError(m.reason))});
 room.onDrop(()=>open&&on.drop?.());
 room.onReconnect(()=>open&&on.back?.());
 room.onLeave(code=>{if(!open)return;open=false;on.closed?.(code,expired||roomCloseText(code))});
 return {room,send,code:room.roomId,close(){if(!open)return;open=false;room.leave(true).catch(()=>{})}};
}
