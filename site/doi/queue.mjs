/** A cancelled attempt never opens a room, even if the network responds late. */
export async function joinDoubles({client,ticket,mode,profile,signal,status}){
 const leave=r=>r.leave(true).catch(()=>{});
 signal.throwIfAborted();
 const token=await ticket(mode,signal);
 signal.throwIfAborted();
 const q=await client.joinOrCreate('pik_doi_cho',{ticket:token,name:profile.name,char:profile.char,wait3d:true});
 if(signal.aborted){await leave(q);signal.throwIfAborted()}
 const match=await new Promise((resolve,reject)=>{
  let done=false;
  function finish(m,error){
   if(done)return;
   done=true;signal.removeEventListener('abort',abort);
   if(error)reject(error);else resolve(m);
   void leave(q);
  }
  const abort=()=>finish(null,signal.reason);
  signal.addEventListener('abort',abort,{once:true});
  q.onMessage('queued',m=>{if(!done)status(m)});
  q.onMessage('waiting',m=>{if(!done)status(m)});
  q.onMessage('matched',m=>finish(m));
  q.onMessage('match-failed',()=>finish(null,new Error('Không tạo được trận. Hãy tìm lại.')));
  q.onLeave(()=>finish(null,new Error('Đã rời hàng chờ.')));
 });
 signal.throwIfAborted();
 status(match);
 const room=await client.consumeSeatReservation(match.reservation);
 if(signal.aborted){await leave(room);signal.throwIfAborted()}
 return room;
}

export function resultText(r){
 if(!r)return 'Đang chờ máy chủ ghi kết quả…';
 if(r.cancelled)return 'Trận đã hủy';
 const mmr=r.mmr?'MMR đôi '+r.mmr.after+' ('+(r.mmr.delta>0?'+':'')+r.mmr.delta+')':r.note||'Không tính MMR';
 const reasons={short:'Trận quá ngắn',idle:'Chưa đủ cú trả bóng',absent:'Vắng mặt quá lâu',abandon:'Đã bỏ trận',unverified:'Cần xác nhận email',new_account:'Cần 10 trận hợp lệ',same_opp:'Đã gặp đối thủ 3 lần hôm nay'};
 const note=r.stars<r.starsWant?'Đạt trần Sao hôm nay':reasons[r.starsReason];
 return [mmr,'+'+r.stars+' ★',note,r.reduced?'Giảm trừ MMR do đồng đội bỏ sớm':''].filter(Boolean).join(' · ');
}
