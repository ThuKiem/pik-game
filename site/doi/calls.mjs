/** A room owns its listeners. Late messages from a previous court are ignored. */
export function callChannel(onCall,onState){
 let active=null,online=false;
 function bind(room){
  const token={room};
  active=token;online=true;
  const current=fn=>value=>{if(active===token)fn(value)};
  const state=(up,text)=>{online=up;onState(text)};
  room.onMessage('callout',current(m=>{
   if(online&&['mine','net','dink'].includes(m?.k))onCall(m.k);
  }));
  room.onMessage('reject',current(m=>{if(m?.type==='callout')onState('Chờ chút')}));
  room.onDrop(current(()=>state(false,'Đang nối lại')));
  room.onReconnect(current(()=>state(true,'Đã nối lại')));
  const finish=text=>{active=null;state(false,text)};
  room.onLeave(current(()=>finish('Đã rời phòng')));
  room.onMessage('end',current(()=>finish('Hết trận')));
  room.onMessage('cancel',current(()=>finish('Đã hủy phòng')));
 }
 return {bind,clear(){active=null;online=false},send(k){
  if(!online||!active)return false;
  try{active.room.send('callout',{k});return true}catch{return false}
 }};
}
