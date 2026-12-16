import {callChannel} from './calls.mjs';
const icon=d=>'<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>';
const back=icon('<path d="M20 12H4m7-7-7 7 7 7"/>');
const ball=icon('<circle cx="12" cy="12" r="10"/><path stroke-width="3" d="M9 6h0m6 2h0m-9 5h0m6 0h0m6 1h0m-7 4h0"/>');
const calls=[['mine','Bóng của tôi'],['net','Lên lưới'],['dink','Đánh Dink']];
export function mount({root,portrait,home,play,notifications,profile,connect}){
 const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('./preview.css',import.meta.url);document.head.append(css);
 const pings=document.createElement('div');pings.id='duoPing';pings.hidden=true;
 document.body.append(pings);
 let timer,ranked=true,loading=false,attempt,history=[];

 let generation=0,room=null,incomingTimer;
 const incoming=document.createElement('span');incoming.id='duoIncoming';incoming.setAttribute('role','status');incoming.hidden=true;
 pings.append(incoming);
 function announce(text,k='auto'){
  if(!notifications()||pings.hidden)return;
  clearTimeout(incomingTimer);incoming.dataset.command=k;incoming.textContent=text;incoming.hidden=false;
  incomingTimer=setTimeout(()=>incoming.hidden=true,notifications()===2?1500:400);
 }
 const channel=callChannel(k=>announce(calls.find(x=>x[0]===k)[1],k),announce);
 function disconnect(){
  generation++;attempt?.abort();attempt=null;channel.clear();clearTimeout(incomingTimer);incoming.hidden=true;
  const old=room;room=null;if(old)void old.leave(true).catch(()=>{});
 }
 const find=id=>root.querySelector('#duo'+id);
 const button=(id,fn)=>{find(id).onclick=fn};
 const avatar=()=>portrait()==='cards/moon.jpg'?'<span class="duoMoon" role="img" aria-label="Moon"></span>':'<img alt="Nhân vật của bạn" src="'+portrait()+'">';
 function stop(){disconnect();clearInterval(timer);loading=false;resetCall();pings.hidden=true;history=[];document.body.classList.remove('duoCourt')}
 function header(title){return '<header><button id="duoBack" class="rnd" aria-label="Quay lại">'+back+'</button><h1>'+title+'</h1></header>'}
 function lobby(message=''){
  stop();
  root.innerHTML='<div class="duoWrap">'+header('Đánh đôi 2v2')+
   '<div class="duoOptions"><nav><button id="duoRank" aria-pressed="'+ranked+'">Xếp hạng</button><button id="duoNormal" aria-pressed="'+!ranked+'">Đấu thường</button></nav></div>'+
   '<div class="duoTeam"><div class="duoCard">'+avatar()+'<strong></strong><span>Sẵn sàng</span></div><div class="duoCard"><strong>＋</strong><span>Ghép đồng đội</span></div></div>'+
   '<footer><p>Luật nhanh · 11 điểm</p><button id="duoFind">'+ball+'Tìm trận</button><small id="duoNote" role="status"></small></footer></div>';
  root.querySelector('.duoCard strong').textContent=profile().name;
  find('Note').textContent=message||(ranked?'Chỉ tính MMR khi đủ 4 người thật.':'Có thưởng Sao · Không tính MMR');
  button('Back',home);button('Rank',()=>{ranked=true;lobby()});button('Normal',()=>{ranked=false;lobby()});
  button('Find',queue);
 }
 async function queue(){
  if(loading)return;
  loading=true;
  const run=++generation,ab=attempt=new AbortController();
  root.innerHTML='<div class="duoWrap queue">'+header('Đang tìm đối thủ…')+
   '<div class="duoTimer">'+ball+'<span id="duoTime">00:00</span></div><div class="duoVersus"><b>Đội bạn</b><div class="duoPair"><div>'+avatar()+'</div><div>＋</div></div><i>VS</i><b>Đối thủ</b><div class="duoPair"><div>?</div><div>?</div></div></div>'+
   '<footer><small id="duoNote" role="status">Đang lấy vé…</small><button id="duoCancel">Hủy tìm</button></footer></div>';
  const start=performance.now();
  timer=setInterval(()=>{const s=Math.floor((performance.now()-start)/1000);find('Time').textContent=[Math.floor(s/60),s%60].map(n=>String(n).padStart(2,'0')).join(':')},300);
  const cancel=()=>{if(!room)lobby()};
  button('Cancel',cancel);button('Back',cancel);
  try{
   const joined=await connect(ranked?'doi_hang':'doi_thuong',profile(),ab.signal,m=>{
    if(run!==generation)return;
    if(m.reservation){
     find('Note').textContent=m.bots?'Có '+m.bots+' BOT · Không tính MMR':'Đã ghép đủ 4 người';
     find('Back').disabled=find('Cancel').disabled=true;
    }else if(m.botPlanS)find('Note').textContent='Đang ghép đội · Có thể thêm BOT sau '+m.botPlanS[0]+' giây';
   });
   if(run!==generation){void joined.leave(true);return}
   room=joined;channel.bind(room);clearInterval(timer);
   root.querySelector('h1').textContent='Đang vào sân';
   await play('fast',room,(players,order)=>{
    if(run!==generation)return;
    const slots=root.querySelectorAll('.duoPair>div');
    [0,2,1,3].forEach((i,j)=>{
     const p=players[order[i]];if(!p)return;
     const img=document.createElement('img');img.alt=p.name;img.src='av/'+p.char+'.png';
     const title=document.createElement('small');title.textContent=p.name;slots[j].replaceChildren(img,title);
    });
   });
   if(run!==generation)return;
   document.body.classList.add('duoCourt');resetCall();pings.hidden=false;room.send('ready3d',{});
  }catch(error){
   if(run!==generation)return;
   if(room){home();return}
   const msg=String(error?.message||'');
   lobby(msg.includes('busy')?'Tài khoản đang ở hàng chờ hoặc trong phòng khác.':msg.includes('lock')?'Tài khoản đang tạm khóa ghép trận.':'Không vào được phòng. Hãy kiểm tra kết nối và thử lại.');
  }
 }
 // Share the bot control's actual markup and styling, without its command handler.
 const trigger=document.getElementById('bMcmd').cloneNode(true);
 trigger.id='duoCall';trigger.hidden=false;
 trigger.setAttribute('aria-label','Gọi đồng đội');
 trigger.setAttribute('aria-controls','duoChoices');
 const options=document.createElement('div');options.id='duoChoices';
 pings.append(trigger,options);
 let feedback,gesture;
 function display(k='auto',label='Gọi đồng đội'){
  trigger.dataset.command=k;
  trigger.classList.toggle('full',notifications()===2);
  trigger.querySelector('span').textContent=notifications()===2?label:'';
 }
 function expand(open){
  if(open)incoming.hidden=true;
  options.hidden=!open;trigger.setAttribute('aria-expanded',String(open));
  for(const b of options.children)b.classList.remove('hover');
 }
 function resetCall(){trigger.classList.remove('waiting');clearTimeout(feedback);gesture=null;expand(false);display()}
 function send(k,label){
  resetCall();
  const t=performance.now();history=history.filter(n=>t-n<10000);
  if(history.length>=4||t-history.at(-1)<1500){display('auto','Chờ chút');trigger.classList.add('waiting')}
  else if(!channel.send(k)){announce('Chưa kết nối');return}
  else{history.push(t);display(k,label)}
  feedback=setTimeout(resetCall,notifications()===2?1500:400);
 }
 for(const [k,label] of calls){
  const b=document.createElement('button');b.dataset.command=k;b.textContent=label;
  b.onclick=()=>send(k,label);options.append(b)
 }
 pings.onpointerdown=e=>e.stopPropagation();
 trigger.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  gesture={id:e.pointerId,open:!options.hidden};trigger.setPointerCapture(e.pointerId);expand(true)
 };
 function target(e){return document.elementFromPoint(e.clientX,e.clientY)?.closest('#duoChoices button')}
 trigger.onpointermove=e=>{
  if(gesture?.id!==e.pointerId)return;
  const hit=target(e);for(const b of options.children)b.classList.toggle('hover',b===hit)
 };
 trigger.onpointerup=e=>{
  if(gesture?.id!==e.pointerId)return;
  const hit=target(e),opened=gesture.open;gesture=null;
  if(hit)hit.click();else expand(!opened&&trigger.contains(document.elementFromPoint(e.clientX,e.clientY)))
 };
 trigger.onpointercancel=resetCall;
 trigger.onclick=e=>{if(!e.detail)expand(options.hidden)};
 document.addEventListener('pointerdown',e=>{if(!options.hidden&&!pings.contains(e.target))expand(false)},true);
 pings.onkeydown=e=>{if(e.key==='Escape'){expand(false);trigger.focus()}};
 resetCall();
 return {lobby,stop};
}
