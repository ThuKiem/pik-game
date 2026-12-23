const seats=['A1','B1','A2','B2'];
export function viewFor(me){
 const side=me[0]==='A'?0:1,f=side?-1:1;
 const order=[me,seats[1-side],me[0]+(me[1]==='1'?'2':'1'),seats[3-side]];
 return {side,f,order,pair:a=>[a[side],a[1-side]],team:i=>i===side?0:1,
  local:p=>({x:p.x*f,y:p.y,z:p.z*f})};
}
// Ghế đủ để vào sân: người đang nối, hoặc người đã rớt (off) hay bỏ trận (gone) mà BOT đã cầm ghế.
// Ghế còn chờ người thật vào lần đầu (máy chủ gửi conn 'off' với controller 'human') vẫn phải chờ.
export const seatReady=p=>p.conn==='on'||(p.controller==='bot'&&(p.conn==='off'||p.conn==='gone'));
export function roster(rows,characters){
 const players={};
 for(const p of rows){
  if(!seats.includes(p.seat)||!seatReady(p))continue;
  const char=characters.includes(p.char)?p.char:'kens';
  const name=String(p.name??'').replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,24)||p.seat;
  players[p.seat]={name,char};
 }
 return players;
}
// Màn kết quả 2v2: tên và nhân vật theo roster online của ghế (ghế BOT thay vẫn giữ tên người đã ngồi).
// Thiếu dữ liệu thì name là nhãn trung tính và char là null (không lấy nhân vật của chế độ đánh với máy).
export function overLabels(c){
 const p=c?.players||{},o=c?.order||[];
 const at=(k,label)=>{const x=k&&p[k];return x&&x.name?{name:x.name,char:x.char||null}:{name:label,char:null}};
 return {me:at(o[0]||c?.me,'Bạn'),mate:at(o[2],'Đồng đội'),opp:at(o[1],'Đối thủ'),opp2:at(o[3],'Đối thủ')};
}
const profileOf=p=>({seat:p.seat,name:p.name,char:p.char,conn:p.conn,controller:p.controller});
export function court(room,Trajectory,events){
 const ms=()=>performance.now()/1000,buffers=new Map();
 function liveSeats(){
  const m=room.state?.seats;if(!m||typeof m.values!=='function')return null;
  const a=Array.from(m.values(),profileOf);return a.length?a:null;
 }
 // Khi chưa vào sân, tin seat/control vẫn cập nhật ghế trong snapshot (để danh sách không đứng ở bản cũ).
 function patchSeat(k,e){
  const row=c.snapshot?.seats?.find(p=>p.seat===e.seat);if(!row)return;
  if(k==='seat'&&e.conn)row.conn=e.conn;
  if(k==='control'&&e.controller)row.controller=e.controller;
 }
 let offset=null,best=Infinity,rtt=0,scale=1,seq=-1,ready=false,closed=false,syncing=false;
 const c={room,duo:true,opp:{name:''},phase:'waiting',left:false,tr:null,score:[0,0],sent:{move:0,hit:0,serve:0},rejects:[],
  now:()=>offset===null?0:ms()*scale+offset,synced:()=>offset!==null,
  move:(x,z)=>send('move',{x:x*c.f,z:z*c.f,t:c.now()}),
  hit:(t,kind,aim,rel)=>send('hit',{t,kind,aim:aim*c.f,rel}),
  serve:(k,aim)=>send('serve',{k,aim:aim*c.f}),
  leave:()=>{stop();return Promise.resolve()},stop,
  // Danh sách ghế mới nhất khi chưa vào sân: trạng thái phòng đang có (luôn mới, không phụ thuộc
  // việc onStateChange hay welcome tới trước), rồi bản từ onStateChange, rồi snapshot của welcome.
  seatList:()=>liveSeats()||c.profiles||c.snapshot?.seats||[],
  // Hỏi lại máy chủ khi danh sách ghế đứng yên (máy chủ trả welcome khi trận chưa bắt đầu).
  resync:()=>{if(!closed&&!c.left)room.send('sync',{})},
  start(){ready=true;if(c.snapshot)restore(c.snapshot);ping()},
  ballAt(t){
   if(!c.tr)return null;
   const e=c.launch,el=Math.max(0,t-e.t),s=c.tr.at(el);
   return {...s,bounces:c.tr.bouncesBefore(el),by:e.by,actor:e.actor,hits:e.hits,seq:e.seq,el};
  },
  oppAt(t,index){
   const a=buffers.get(c.order[index]);if(!a?.length)return null;
   while(a.length>2&&a[1].t<t)a.shift();
   const [p,q]=a;if(!q||t<=p.t)return p;
   const k=Math.min(1,(t-p.t)/Math.max(.001,q.t-p.t));
   return {x:p.x+(q.x-p.x)*k,z:p.z+(q.z-p.z)*k};
  }};
 function send(type,data){
  if(closed||c.left||c.phase==='ended'||(c.bot&&type in c.sent))return false;
  room.send(type,data);if(type in c.sent)c.sent[type]++;return true;
 }
 const ping=()=>send('ping',{c:ms()});
 // máy chủ đứng đồng hồ khi tạm dừng hoặc chờ người: lúc chạy lại phải lấy giờ mới ngay, nếu không cú đánh bị từ chối vì "future"
 function chinhGio(t){if(typeof t!=='number')return;offset=t+(rtt/2-ms())*scale;best=Infinity;for(let i=0;i<3;i++)setTimeout(ping,i*60)}
 const timer=setInterval(ping,600);
 function stop(){closed=true;c.left=true;clearInterval(timer)}
 function on(k,f){room.onMessage(k,m=>{if(!closed)f(m)})}
 function score(e){
  c.score=c.pair(e.score);
  if(e.serverSeat){c.server=c.team(e.servingSide);c.serverSeat=e.serverSeat;c.serverNumber=e.serverNumber;
   c.right=c.pair(e.right);c.receiverSeat=e.receiverSeat}
 }
 function restore(s){
  seq=s.seq;syncing=false;c.bot=s.seats.find(p=>p.seat===c.me)?.controller==='bot';buffers.clear();score(s);c.tr=null;c.phase=s.phase;c.assigned=s.assignedSeat;
  if(s.phase==='serve')apply('serve',{...s,pos:Object.fromEntries(s.seats.map(p=>[p.seat,p]))});
  else if(s.phase==='rally'&&s.ball){apply('launch',{...s.ball,t:s.ball.t0,seq:s.seq});if(s.assignedSeat)apply('assign',{seat:s.assignedSeat})}
  else events.hold(c);
 }
 function apply(k,e){
  if(k==='control'&&e.seat===c.me){c.bot=e.controller==='bot';events.notice(c.bot?'BOT đang thay bạn':'')}
  if(k==='control'||k==='seat')return;
  if(e.score)score(e);
  if(k==='assign'){c.assigned=e.seat;events.assign(c,e);return}
  if(k==='countdown'){c.phase=k;c.countdown=e;return}
  if(k==='resume'){events.notice('');return}
  if(k==='launch'){
   c.phase='rally';c.assigned=null;
   const l=c.launch={...e,by:c.team(e.team),actor:c.order.indexOf(e.by),p:c.local(e.p),v:c.local(e.v)};
   c.tr=new Trajectory(l.p,l.v,l.w);events.launch(l);return;
  }
  c.tr=null;c.launch=null;c.assigned=null;
  if(k==='serve'){
   buffers.clear();c.phase=k;c.serveEv={...e,score:c.score,server:c.server};events.serve(c,c.serveEv);
  }else if(k==='point'){c.phase=k;events.point(c,e)}
  else if(k==='pause'){c.phase='paused';events.hold(c);events.notice('Tạm dừng · Đang chờ kết nối lại')}
  else if(k==='end'){c.phase='ended';events.end({...e,winner:c.team(e.winner),score:c.score})}
 }
 on('welcome',m=>{
  Object.assign(c,viewFor(m.mySeat),{me:m.mySeat,matchId:m.matchId,kind:m.kind,rules:m.rules,snapshot:m.snapshot});
  scale=m.scale||1;offset=m.snapshot.serverTime-ms()*scale;best=Infinity;
  if(ready){events.notice('');restore(m.snapshot);if(m.snapshot.phase==='waiting')room.send('ready3d',{})}ping();
 });
 on('pong',m=>{
  const t=ms(),r=t-m.c;rtt=r;if(r>best*1.5){best*=1.15;return} // mạng chậm hẳn đi thì vài mẫu sau lại nhận
  best=Math.min(best,r);offset=m.t+(r/2-t)*scale;
 });
 on('snapshot',s=>{if(!ready){if(c.snapshot)c.snapshot=s;return}if(s.seq>=seq)restore(s)});
 for(const k of ['control','seat','serve','launch','assign','point','pause','resume','end','countdown'])on(k,e=>{
  if(k==='resume'||k==='countdown')chinhGio(e.t);
  if(!ready){if(k==='seat'||k==='control')patchSeat(k,e);return}
  if(e.seq<seq||(e.seq===seq&&k!=='end'))return;
  if(e.seq>seq+1&&!syncing){syncing=true;send('sync',{})}
  seq=e.seq;apply(k,e);
 });
 on('reject',m=>{if(!ready)return;c.rejects.push(m);if(c.rejects.length>20)c.rejects.shift();events.reject(m)});
 on('result',r=>{
  if(c.result||r.matchId!==c.matchId||r.mySeat!==c.me)return;
  c.result=r;events.result(r);
 });
 on('cancel',()=>events.quit('Phòng đã hủy'));
 room.onStateChange(s=>{
  if(closed||!c.me)return;
  if(!ready)c.profiles=Array.from(s.seats.values(),profileOf);
  const t=c.now();
  s.seats.forEach((p,key)=>{
   if(key===c.me&&!c.bot)return;
   const a=buffers.get(key)||[];a.push({...c.local(p),t});if(a.length>30)a.shift();buffers.set(key,a);
  });
 });
 room.reconnection.minUptime=0;
 room.onDrop(()=>{if(!closed&&ready&&c.phase!=='ended'){c.left=true;c.phase='paused';c.tr=null;events.hold(c);events.notice('Đang nối lại…')}});
 room.onReconnect(()=>{if(!closed&&c.phase!=='ended'){c.left=false;best=Infinity;ping();send('sync',{})}});
 room.onLeave(()=>{if(!closed){stop();if(c.phase!=='ended')events.quit('Đã rời phòng');else if(!c.result)events.pending?.()}});
 return c;
}
