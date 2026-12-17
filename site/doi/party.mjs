// Nhóm hai người (pik_doi_nhom): tạo bằng mã, vào bằng mã hoặc đường dẫn, sẵn sàng, chuyển trưởng nhóm, tìm trận cùng nhau.
// Xem docs/danh-doi-2v2.md mục 6. Máy chủ là bên quyết định; tệp này chỉ gửi ý định và báo trạng thái cho giao diện.

/** Mã nhóm 6 ký tự (bỏ 0/O, 1/I/L để đọc qua điện thoại). */
export const CODE_RE=/^[A-HJKMNP-Z2-9]{6}$/;
export function cleanCode(text){return String(text||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6)}

/** Đường dẫn mời: giữ cờ thử của trang (acclocal, xhlocal, doi), thay mã nhóm cũ. */
export function inviteLink(code,loc=location){
 const flags=loc.hash.replace(/^#/,'').split(',').filter(x=>x&&!/^(nhom|phong)=/.test(x));
 return loc.origin+loc.pathname+'#'+[...flags,'nhom='+code].join(',');
}
/** Mã nhóm trong đuôi # của trang (nếu mở từ đường dẫn mời). */
export function codeFromHash(hash=location.hash){
 const m=hash.match(/(?:^#|,)nhom=([A-Za-z0-9]{6})(?:,|$)/);
 return m?cleanCode(m[1]):'';
}

/** Lời tiếng Việt cho lỗi khi vào nhóm. */
export function joinError(error){
 const msg=String(error?.message||error||'');
 if(/party-full/.test(msg))return msg.includes('đang tìm')?'Nhóm đang tìm trận, chờ một chút rồi thử lại.':'Nhóm đã đủ người.';
 if(/is locked/.test(msg))return 'Nhóm đã đủ người hoặc đang tìm trận.';
 if(/busy/.test(msg))return 'Tài khoản đang ở hàng chờ, nhóm khác hoặc một tab khác.';
 if(/\[locked\]/.test(msg))return 'Tài khoản đang tạm khóa ghép trận.';
 if(/unverified/.test(msg))return 'Cần xác nhận email trước khi chơi xếp hạng.';
 if(/not found|invalid|4212|no rooms/i.test(msg))return 'Mã nhóm không đúng hoặc nhóm đã hết hạn.';
 if(/đăng nhập|login/i.test(msg))return 'Hãy đăng nhập lại.';
 return 'Không vào được nhóm. Hãy kiểm tra kết nối và thử lại.';
}
/** Lời cho lý do máy chủ từ chối tìm trận. */
export function findError(reason){
 const r=String(reason||'');
 if(r.includes('pair-gap'))return 'Hai bạn chênh MMR quá 400. Hãy chọn Đấu thường.';
 if(r.includes('not-ready'))return 'Đồng đội chưa sẵn sàng.';
 if(r.includes('offline'))return 'Đồng đội đang mất kết nối.';
 if(r.includes('locked'))return 'Có người đang tạm khóa ghép trận.';
 if(r.includes('unverified'))return 'Cần xác nhận email trước khi chơi xếp hạng.';
 return r.replace(/^\[[\w-]+\]\s*/,'')||'Chưa tìm được trận.';
}
/** Mã đóng kết nối của nhóm. */
export function closeText(code){
 return code===4007?'Trưởng nhóm đã mời bạn ra khỏi nhóm.':code===4008?'Nhóm đã được hủy.':'Bạn đã rời nhóm.';
}

/**
 * Mở nhóm (tạo mới khi không có mã). net = {client, ticket(mode, signal)}.
 * on: {party(m), queued(m), waiting(m), matched(m), failed(text), reject(text), drop(), back(), closed(code, text)}.
 * Trả {room, send}: mọi lệnh gửi qua send để bỏ qua khi phòng đã đóng.
 */
export async function openParty({net,mode,code,profile,signal,on,rejoin}){
 signal?.throwIfAborted();
 let room;
 if(rejoin)room=await net.client.reconnect(rejoin); // tải lại trang: nối lại chỗ cũ, máy chủ còn giữ chỗ rejoinS giây
 else{
  const token=await net.ticket(mode,signal);
  signal?.throwIfAborted();
  const opts={ticket:token,name:profile.name,char:profile.char,wait3d:true};
  room=code?await net.client.joinById(code,opts):await net.client.create('pik_doi_nhom',opts);
 }
 if(signal?.aborted){room.leave(true).catch(()=>{});signal.throwIfAborted()}
 let open=true,expired='';
 const send=(type,data={})=>{if(!open)return false;try{room.send(type,data);return true}catch{return false}};
 room.onMessage('party',m=>open&&on.party?.(m));
 room.onMessage('queued',m=>open&&on.queued?.(m));
 room.onMessage('waiting',m=>open&&on.waiting?.(m));
 room.onMessage('matched',m=>open&&on.matched?.(m));
 room.onMessage('match-failed',m=>open&&on.failed?.(m?.reason||'Máy chủ chưa tạo được trận. Thử lại.'));
 room.onMessage('cancel',m=>{expired=m?.reason||'Nhóm đã hết hạn.'});
 room.onMessage('reject',m=>{if(open&&m?.type==='find')on.reject?.(findError(m.reason));else if(open&&m?.type==='ticket')on.reject?.('Không lấy được vé mới. Hãy thử lại.')});
 // trưởng nhóm đổi chế độ: tự xin vé đúng chế độ rồi gửi lại
 room.onMessage('party-need-ticket',async m=>{
  try{const t=await net.ticket(m.mode,signal);send('ticket',{ticket:t})}
  catch{if(open)on.reject?.('Không lấy được vé mới. Hãy thử lại.')}
 });
 room.onDrop(()=>open&&on.drop?.());
 room.onReconnect(()=>open&&on.back?.());
 room.onLeave(code=>{if(!open)return;open=false;on.closed?.(code,expired||closeText(code))});
 return {room,send,code:room.roomId,close(){if(!open)return;open=false;room.leave(true).catch(()=>{})}};
}
