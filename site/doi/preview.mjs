import {callChannel} from './calls.mjs';
import {openParty,inviteLink,cleanCode,CODE_RE,joinError} from './party.mjs';
const icon=d=>'<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>';
const back=icon('<path d="M20 12H4m7-7-7 7 7 7"/>');
const ball=icon('<circle cx="12" cy="12" r="10"/><path stroke-width="3" d="M9 6h0m6 2h0m-9 5h0m6 0h0m6 1h0m-7 4h0"/>');
const calls=[['mine','Bóng của tôi'],['net','Lên lưới'],['dink','Đánh Dink']];
export function mount({root,portrait,home,play,notifications,profile,connect,net}){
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
 const button=(id,fn)=>{const b=find(id);if(b)b.onclick=fn};
 const avatar=()=>portrait()==='cards/moon.jpg'?'<span class="duoMoon" role="img" aria-label="Moon"></span>':'<img alt="Nhân vật của bạn" src="'+portrait()+'">';
 const face=char=>{const img=document.createElement('img');img.alt='';img.src='av/'+(/^[a-z]+$/.test(char)?char:'kens')+'.png';return img};
 // nhóm hai người đang mở (party.mjs); null khi chơi một mình
 let group=null;
 function stop(){disconnect();clearInterval(timer);loading=false;resetCall();pings.hidden=true;history=[];document.body.classList.remove('duoCourt')}
 function header(title){return '<header><button id="duoBack" class="rnd" aria-label="Quay lại">'+back+'</button><h1>'+title+'</h1></header>'}
 const modeNav=on=>'<div class="duoOptions"><nav><button id="duoRank" aria-pressed="'+on+'">Xếp hạng</button><button id="duoNormal" aria-pressed="'+!on+'">Đấu thường</button></nav>';
 function lobby(message=''){
  if(group){partyView(message);return}
  stop();
  root.innerHTML='<div class="duoWrap">'+header('Đánh đôi 2v2')+modeNav(ranked)+'</div>'+
   '<div class="duoTeam"><div class="duoCard">'+avatar()+'<strong></strong><span>Sẵn sàng</span></div><button id="duoInvite"><span>＋</span>Mời bạn</button></div>'+
   '<footer><p>Luật nhanh · 11 điểm</p><button id="duoFind">'+ball+'Tìm trận</button><button id="duoCode" class="duoLink">Nhập mã nhóm</button><small id="duoNote" role="status"></small></footer></div>';
  root.querySelector('.duoCard strong').textContent=profile().name;
  find('Note').textContent=message||(ranked?'Chỉ tính MMR khi đủ 4 người thật.':'Có thưởng Sao · Không tính MMR');
  button('Back',home);button('Rank',()=>{ranked=true;lobby()});button('Normal',()=>{ranked=false;lobby()});
  button('Find',queue);button('Invite',()=>joinGroup(''));button('Code',codeView);
 }
 function codeView(message=''){
  stop();
  root.innerHTML='<div class="duoWrap">'+header('Vào nhóm')+
   '<div class="duoOptions"><p>Nhập mã 6 ký tự bạn nhận được</p><input id="duoCodeIn" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="7" aria-label="Mã nhóm" placeholder="ABC234"></div>'+
   '<footer><button id="duoEnter">Vào nhóm</button><small id="duoNote" role="status"></small></footer></div>';
  const input=find('CodeIn');find('Note').textContent=message;
  const go=()=>{const c=cleanCode(input.value);if(!CODE_RE.test(c)){find('Note').textContent='Mã nhóm gồm 6 chữ và số.';return}joinGroup(c)};
  input.oninput=()=>{const c=cleanCode(input.value);if(c!==input.value)input.value=c};
  input.onkeydown=e=>{if(e.key==='Enter')go()};
  button('Back',()=>lobby());button('Enter',go);
  input.focus({preventScroll:true});
 }
 /** Tạo nhóm (code rỗng) hoặc vào nhóm bằng mã. */
 async function joinGroup(code){
  if(loading||group)return;
  loading=true;
  const run=++generation,ab=attempt=new AbortController();
  root.innerHTML='<div class="duoWrap">'+header(code?'Đang vào nhóm':'Đang tạo nhóm')+'<footer><small id="duoNote" role="status">Đang lấy vé…</small></footer></div>';
  button('Back',()=>{ab.abort();loading=false;lobby()});
  const g={api:null,data:null,note:'',queued:false,off:false};
  try{
   g.net=await net(ab.signal);
   g.api=await openParty({net:g.net,mode:ranked?'doi_hang':'doi_thuong',code,profile:profile(),signal:ab.signal,on:{
    party(m){g.data=m;ranked=m.mode!=='doi_thuong';if(group===g&&!g.queued)partyView();else if(group===g&&!m.queued&&g.queued){g.queued=false;partyView(g.note)}},
    queued(m){g.queued=true;g.note='';if(group===g)partyQueue(m)},
    waiting(m){if(group===g&&g.queued){const n=find('Note');if(n&&!n.dataset.fixed)n.textContent='Đang ghép · khoảng MMR ±'+m.window}},
    matched(m){if(group===g)partyMatched(g,m)},
    failed(text){g.queued=false;if(group===g)partyView(text)},
    reject(text){g.note=text;if(group===g&&!g.queued)partyView(text)},
    drop(){g.off=true;if(group===g&&!g.queued)partyView('Mất kết nối, đang nối lại…')},
    back(){g.off=false;if(group===g&&!g.queued)partyView('Đã nối lại')},
    closed(code,text){if(group!==g)return;group=null;if(!g.matched)lobby(text)}
   }});
   if(run!==generation||ab.signal.aborted){g.api.close();return}
   loading=false;attempt=null;group=g;
   if(location.hash.includes('nhom='))history2(inviteLink(g.api.code));
   partyView();
  }catch(error){
   if(run!==generation)return;
   loading=false;
   if(error?.name==='AbortError')return;
   if(code)codeView(joinError(error));else lobby(joinError(error));
  }
 }
 // đổi đuôi # của trang mà không tải lại: đường dẫn mời đã dùng thì bỏ khỏi thanh địa chỉ
 function history2(link){try{window.history.replaceState(null,'',link.replace(/,?nhom=[A-Z0-9]{6}/,''))}catch{}}
 function partyView(message=''){
  const g=group;if(!g)return lobby(message);
  stop();
  const m=g.data;
  if(!m){root.innerHTML='<div class="duoWrap">'+header('Nhóm của bạn')+'<footer><small id="duoNote" role="status">Đang tải nhóm…</small></footer></div>';button('Back',leaveGroup);return}
  const lead=m.you===m.leader,me=m.members[m.you],mate=m.members.find(x=>x.slot!==m.you);
  const isRank=m.mode==='doi_hang';
  root.innerHTML='<div class="duoWrap duoParty">'+header('Nhóm của bạn')+modeNav(isRank)+
   '<div class="duoCodeRow"><div><span>Mã nhóm</span><b id="duoCodeText"></b></div><button id="duoCopy" class="duoMini">Sao chép</button><button id="duoShare" class="duoMini">Mời</button></div></div>'+
   '<div class="duoTeam" id="duoMembers"></div>'+
   '<footer><p id="duoRule"></p><button id="duoMain"></button><div class="duoRow"><button id="duoLeave" class="duoLink">Rời nhóm</button>'+(lead?'<button id="duoDisband" class="duoLink">Hủy nhóm</button>':'')+'</div><small id="duoNote" role="status"></small></footer></div>';
  find('CodeText').textContent=m.code;
  for(const id of ['Rank','Normal']){const b=find(id);b.disabled=!lead;if(!lead)b.title='Trưởng nhóm chọn chế độ'}
  button('Rank',()=>lead&&!isRank&&g.api.send('mode',{mode:'doi_hang'}));
  button('Normal',()=>lead&&isRank&&g.api.send('mode',{mode:'doi_thuong'}));
  const box=find('Members');
  for(const x of [me,mate]){
   if(!x){
    const b=document.createElement('div');b.className='duoCard duoEmpty';
    const t=document.createElement('strong');t.textContent='Chờ bạn vào';
    const c=document.createElement('span');c.textContent='Mã '+m.code;
    b.append(Object.assign(document.createElement('i'),{textContent:'＋'}),t,c);box.append(b);continue
   }
   const card=document.createElement('div');card.className='duoCard';card.dataset.slot=x.slot;
   if(x.slot===m.you)card.insertAdjacentHTML('beforeend',avatar());else card.append(face(x.char));
   const name=document.createElement('strong');name.textContent=x.name;
   const mmr=document.createElement('small');mmr.className='duoMmr';mmr.textContent=x.mmr==null?'MMR …':'MMR đôi '+x.mmr;
   const st=document.createElement('span');
   const off=x.conn==='off';
   st.className='duoState'+(off?' off':x.ready?' on':'');
   st.textContent=off?'Mất kết nối':x.slot===m.leader?'Trưởng nhóm':x.ready?'Sẵn sàng':'Chưa sẵn sàng';
   card.append(name,mmr,st);
   if(lead&&x.slot!==m.you){
    const row=document.createElement('div');row.className='duoRow';
    const give=document.createElement('button');give.className='duoMini';give.textContent='Giao trưởng nhóm';give.disabled=off;
    give.onclick=()=>g.api.send('lead',{slot:x.slot});
    const kick=document.createElement('button');kick.className='duoMini';kick.textContent='Mời ra';
    kick.onclick=()=>g.api.send('kick',{slot:x.slot});
    row.append(give,kick);card.append(row);
   }
   box.append(card);
  }
  find('Rule').textContent=isRank?'Luật nhanh · Tính MMR khi đủ 4 người':'Luật nhanh · Có Sao, không tính MMR';
  const main=find('Main'),ready=!!mate&&mate.ready&&mate.conn==='on'&&mate.ticketOk&&me.ticketOk;
  let note=message||g.note;
  if(lead){
   main.innerHTML=ball+'Tìm trận';
   if(m.gap){main.disabled=true;note=note||'Hai bạn chênh MMR quá 400. Hãy chọn Đấu thường.'}
   else if(mate&&!ready){main.disabled=true;note=note||(mate.conn==='off'?'Đồng đội đang mất kết nối.':'Chờ đồng đội sẵn sàng.')}
   else note=note||(mate?'Đủ hai người, bấm Tìm trận.':'Gửi mã cho bạn, hoặc tìm trận một mình.');
   main.onclick=()=>{g.note='';g.api.send('find')};
  }else{
   main.textContent=me.ready?'Bỏ sẵn sàng':'Sẵn sàng';main.classList.toggle('duoOn',me.ready);
   main.onclick=()=>g.api.send('ready',{ready:!me.ready});
   note=note||(m.gap?'Hai bạn chênh MMR quá 400. Trưởng nhóm cần chọn Đấu thường.':me.ready?'Chờ trưởng nhóm bấm Tìm trận.':'Bấm Sẵn sàng khi bạn muốn vào trận.');
  }
  if(g.off){main.disabled=true;note=message||'Mất kết nối, đang nối lại…'}
  find('Note').textContent=note;g.note='';
  const link=inviteLink(m.code);
  button('Copy',async()=>{try{await navigator.clipboard.writeText(m.code);find('Note').textContent='Đã sao chép mã '+m.code}catch{find('Note').textContent='Mã nhóm: '+m.code}});
  button('Share',async()=>{
   try{if(navigator.share){await navigator.share({title:'PIK! Đánh đôi 2v2',text:'Vào nhóm đánh đôi với mình, mã '+m.code,url:link});return}}catch(e){if(e?.name==='AbortError')return}
   try{await navigator.clipboard.writeText(link);find('Note').textContent='Đã sao chép đường dẫn mời'}catch{find('Note').textContent=link}
  });
  button('Back',leaveGroup);button('Leave',leaveGroup);
  button('Disband',()=>g.api.send('disband'));
 }
 function leaveGroup(){const g=group;group=null;g?.api?.close();lobby()}
 /** Màn chờ tìm trận: chung cho người lẻ và nhóm. mate: thành viên kia của nhóm (có thể không có). */
 function queueScreen(mate,onCancel){
  root.innerHTML='<div class="duoWrap queue">'+header('Đang tìm đối thủ…')+
   '<div class="duoTimer">'+ball+'<span id="duoTime">00:00</span></div><div class="duoVersus"><b>Đội bạn</b><div class="duoPair"><div>'+avatar()+'</div><div>＋</div></div><i>VS</i><b>Đối thủ</b><div class="duoPair"><div>?</div><div>?</div></div></div>'+
   '<footer><small id="duoNote" role="status">Đang lấy vé…</small><button id="duoCancel">Hủy tìm</button></footer></div>';
  if(mate){const slot=root.querySelectorAll('.duoPair>div')[1],t=document.createElement('small');t.textContent=mate.name;slot.replaceChildren(face(mate.char),t)}
  const start=performance.now();
  clearInterval(timer);
  timer=setInterval(()=>{const s=Math.floor((performance.now()-start)/1000);const el=find('Time');if(el)el.textContent=[Math.floor(s/60),s%60].map(n=>String(n).padStart(2,'0')).join(':')},300);
  button('Cancel',onCancel);button('Back',onCancel);
 }
 function partyQueue(q){
  const g=group,m=g.data;stop();
  queueScreen(m.members.find(x=>x.slot!==m.you),()=>{if(m.you===m.leader)g.api.send('cancel')});
  const lead=m.you===m.leader;
  find('Note').textContent='Đang ghép đội · Có thể thêm BOT sau '+(q.botPlanS?.[0]??10)+' giây';
  if(!lead){find('Cancel').disabled=true;find('Back').disabled=true;const n=find('Note');n.dataset.fixed='1';n.textContent='Trưởng nhóm đang tìm trận'}
 }
 async function partyMatched(g,m){
  g.matched=true;
  const run=++generation;
  find('Note').textContent=m.bots?'Có '+m.bots+' BOT · Không tính MMR':'Đã ghép đủ 4 người';
  const b=find('Back'),c=find('Cancel');if(b)b.disabled=true;if(c)c.disabled=true;
  try{
   const joined=await g.net.client.consumeSeatReservation(m.reservation);
   group=null;g.api.close();
   if(run!==generation){void joined.leave(true);return}
   await enter(run,joined,m.rules||'fast');
  }catch(error){
   group=null;g.api.close();
   if(run!==generation)return;
   lobby('Không vào được trận. Hãy thử lại.');
  }
 }
 async function queue(){
  if(loading)return;
  loading=true;
  const run=++generation,ab=attempt=new AbortController();
  queueScreen(null,()=>{if(!room)lobby()});
  try{
   const joined=await connect(ranked?'doi_hang':'doi_thuong',profile(),ab.signal,m=>{
    if(run!==generation)return;
    if(m.reservation){
     find('Note').textContent=m.bots?'Có '+m.bots+' BOT · Không tính MMR':'Đã ghép đủ 4 người';
     find('Back').disabled=find('Cancel').disabled=true;
    }else if(m.botPlanS)find('Note').textContent='Đang ghép đội · Có thể thêm BOT sau '+m.botPlanS[0]+' giây';
   });
   if(run!==generation){void joined.leave(true);return}
   await enter(run,joined,'fast');
  }catch(error){
   if(run!==generation)return;
   if(room){home();return}
   const msg=String(error?.message||'');
   lobby(msg.includes('busy')?'Tài khoản đang ở hàng chờ hoặc trong phòng khác.':msg.includes('lock')?'Tài khoản đang tạm khóa ghép trận.':'Không vào được phòng. Hãy kiểm tra kết nối và thử lại.');
  }
 }
 /** Đã có phòng trận: dựng sân 3D, hiện bốn người theo ghế máy chủ giao, rồi báo sẵn sàng. */
 async function enter(run,joined,mode){
  room=joined;channel.bind(room);clearInterval(timer);loading=false;
  const h=root.querySelector('h1');if(h)h.textContent='Đang vào sân';
  await play(mode,room,(players,order)=>{
   if(run!==generation)return;
   const slots=root.querySelectorAll('.duoPair>div');
   [0,2,1,3].forEach((i,j)=>{
    const p=players[order[i]];if(!p||!slots[j])return;
    const img=document.createElement('img');img.alt=p.name;img.src='av/'+p.char+'.png';
    const title=document.createElement('small');title.textContent=p.name;slots[j].replaceChildren(img,title);
   });
  });
  if(run!==generation)return;
  document.body.classList.add('duoCourt');resetCall();pings.hidden=false;room.send('ready3d',{});
 }
 /** Mở từ đường dẫn mời (#…,nhom=ABC234): vào thẳng nhóm. */
 function invite(code){if(CODE_RE.test(code)&&!group)joinGroup(code)}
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
 return {lobby,stop,invite,leaveGroup,inGroup:()=>!!group};
}
