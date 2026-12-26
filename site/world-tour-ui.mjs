// Giao diện nhận dữ liệu và thao tác từ bên gọi.
// actions.example: bản thử (dữ liệu mẫu). actions.play/start/abandon: chơi thật qua window.__pik.wt (index.html, world-tour-app.mjs).
// Trung 21/12: phương án 2 (31 ảnh mẫu): nền phong cảnh theo thành phố, thẻ kính mờ, tab viên thuốc xanh đậm có sao,
// nút cam đỏ, hộ chiếu ô màu với con dấu vàng, màn "Chiến thắng!". Ảnh nền và ảnh sân vẽ bằng Gemini (san/wt-*.jpg).
import {CH,nha} from './nhan-vat.mjs';
const kit=['Bình Minh Hồ Tây','Rồng Sông Hàn','Đêm Phố Hội','Tuyển Việt Nam','Ngọc Vịnh','Tia Chớp Tokyo','Hoàng Hôn Paris','Nhà vô địch thế giới'];
const anhCup=k=>nha(k)+'san/wt-thang-'+encodeURIComponent(k)+(['camille','serene','ren','marcus','luiza'].includes(k)?'.webp':'.png'), anhThe=k=>nha(k)+'cards/'+encodeURIComponent(k)+'.jpg'; // ảnh thắng, ảnh thẻ
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const number=n=>Number(n).toLocaleString('vi-VN');
const seq=n=>String(n).padStart(2,'0');
const caption=e=>e.roundName||(!e.unlocked?'Chưa mở':e.titles?'Vô địch':e.best?'Đã đấu':'Có thể đấu');
// sắc của nhãn trạng thái: chưa mở xám, vô địch vàng, đang đấu một vòng viền xanh, có thể đấu xanh đậm
const tone=e=>e.roundName?'run':!e.unlocked?'lock':e.titles?'win':'ok';
const lockIc='<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/></svg>';
// ảnh nền theo thành phố của chặng (tier 1..8); bản đồ Việt Nam, bản đồ quốc tế và hộ chiếu có ảnh riêng
const BG=['ha-noi','da-nang','hoi-an','tp-hcm','singapore','tokyo','paris','new-york'];
const starIc='<svg class="wt-star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2l2.9 6.1 6.7.8-4.9 4.6 1.3 6.6L12 17l-6 3.3 1.3-6.6-4.9-4.6 6.7-.8z"/></svg>';
const backIc='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.5 5l-7 7 7 7"/></svg>';
const route=[
 [[27,17.35],[27,38.53],[27,54.71],[27,77.06]],
 // Singapore, Tokyo, Paris, New York: tọa độ thật trên bản đồ Miller (san/world-tour-world.svg)
 [[75.5,61.8],[85.5,41.3],[47.3,32.2],[26.1,38]]
];

export function mountTour(root,initial,actions,opts={}){
 let origin='map',model=initial, result=null, page='map', region=0, chosen, pick={}, sure=false, note='';
 const live=typeof actions.play==='function',chars=actions.chars||[];
 const nameOf=k=>chars.find(c=>c.key===k)?.name||CH[k]?.name||k;
 const current=()=>model.events.find(e=>e.id===chosen);
 function reset(summary){
   model=summary;result=null;page='map';
   chosen=model.activeEventId||model.nextEventId||model.events[0].id;
   region=current().tier>4?1:0;
 }
 reset(initial);
 if(opts.result&&model.events.some(e=>e.id===opts.result.eventId)){result=opts.result;chosen=result.eventId;region=current().tier>4?1:0;page='result'}
 const tab=(id,label,active,star)=>`<button data-action="${id}" aria-pressed="${active}">${star&&active?starIc:''}${label}</button>`;
 const chip=e=>`<b class="wt-chip ${tone(e)}">${tone(e)==='lock'?lockIc:''}${esc(caption(e))}</b>`;
 function board(){
   const stages=model.events.slice(region*4,region*4+4);
   const coords=route[region];
   const paths=region?coords.slice(1).map(([x,y],i)=>{
     const [a,b]=coords[i];
     return `<path d="M${a} ${b} Q${(a+x)/2+5} ${(b+y)/2-10} ${x} ${y}" class="${stages[i+1].unlocked?'lit':''}"/>`;
   }).join(''):'';
   // máy bay giữa chặng Tokyo – Paris, hướng theo đường bay
   const plane=region?(()=>{const [[a,b],[x,y]]=[coords[1],coords[2]];return `<i class="wt-plane" aria-hidden="true" style="left:${(a+x)/2+2.5}%;top:${(b+y)/2-5}%;transform:scaleX(${x<a?-1:1}) rotate(${Math.round(Math.atan2(y-b,x<a?a-x:x-a)*57.3)}deg)"></i>`})():'';
   return `<div class="wt-board">
    <div class="wt-switch">${tab('vn','Việt Nam',!region)}${tab('world','Quốc tế',!!region)}</div>
    <div aria-label="${region?'Các chặng quốc tế':'Việt Nam, Quần đảo Hoàng Sa và Quần đảo Trường Sa'}" role="group" class="wt-map ${region?'world':'vn'}">
     <div class="wt-san"><svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">${paths}</svg>${plane}
     ${stages.map((e,i)=>`<button data-event="${esc(e.id)}" class="pin ${!region||coords[i][0]>50?'west':''} ${e.unlocked?'open':''} ${e.titles?'win':''}" style="--x:${coords[i][0]};--y:${coords[i][1]}" aria-pressed="${chosen===e.id}" aria-label="${esc(e.city+' · '+caption(e))}"><i>${seq(e.tier)}</i><span>${esc(e.city)}</span></button>`).join('')}</div>
     ${region&&!stages.some(e=>e.unlocked)?`<div class="wt-lockmap"><b>${lockIc}</b><span>${esc(stages[0].unlockReason)}</span></div>`:''}
    </div></div>`;
 }
 function rows(){
   return `<div class="wt-rows" data-cuon="ds">${model.events.map(e=>`<button data-event="${esc(e.id)}" aria-pressed="${e.id===chosen}" class="${tone(e)}"><i>${seq(e.tier)}</i><span>${esc(e.name)}<small>${esc(e.city)} · ${e.dbl?'Đôi':'Đơn'} · ${esc(e.level)}</small></span><strong class="wt-mark ${tone(e)}">${tone(e)==='lock'?lockIc:''}${esc(caption(e))}</strong></button>`).join('')}</div>`;
 }
 function card(e,room){
   // ảnh bìa: tranh sân của từng chặng (Trung vẽ bằng Gemini, 21/12), cùng thứ tự với ảnh nền
   const art='san/wt-san-'+(BG[e.tier-1]||'ha-noi')+'.jpg';
   const crew=[e.lockedChar,e.lockedMate].filter(Boolean);
   const running=e.status==='dang-dau'&&e.lockedChar;
   const buttons=room&&live?liveButtons(e,running):room?(actions.example&&e.id===model.activeEventId&&!result?
    '<button class="wt-go" data-action="sample">Xem kết quả mẫu ›</button>':
    '<button class="wt-go" data-action="back">Quay lại</button>'):
    (e.unlocked?'<button class="wt-go" data-action="room">Phòng giải ›</button>':'<button class="wt-go locked" data-action="room" aria-label="Chưa mở · Xem điều kiện">'+lockIc+'Chưa mở</button>');
   const rounds=['Tứ kết','Bán kết','Á quân','Vô địch'].slice(-e.pointsTable.length);
   const cover=`<div class="wt-cover" data-tier="${e.tier}"><div class="wt-pic" style="--art:url(${art})"><b>${seq(e.tier)} / 08 <em>·</em> ${esc(e.city)}</b>${!e.unlocked?`<i class="wt-cover-lock">${lockIc}</i>`:''}</div>
     <div class="wt-ten"><h2>${esc(e.name)}</h2><span>${e.dbl?'Đôi':'Đơn'} · ${esc(e.level)} · ${2**(e.pointsTable.length-1)} ${e.dbl?'cặp':'tay vợt'}</span></div></div>`;
   const info=`<div class="wt-between">${chip(e)}<span><em aria-hidden="true">✦</em> Kỷ lục <strong>${number(e.best)} / ${number(e.max)}</strong></span></div>
     ${!e.unlocked?`<p class="wt-why">${esc(e.unlockReason)}</p>`:''}
     ${crew.length?`<div class="wt-crew">${crew.map(k=>`<img alt="" src="${anhThe(k)}">`).join('')}<strong>${esc(crew.map(nameOf).join(' & '))}</strong><small>Đã chốt đội hình${lockIc}</small></div>`:''}`;
   if(!room)return `<article class="wt-card" aria-live="polite">${cover}<div class="wt-detail">${info}${buttons}</div></article>`;
   // phòng giải: phần xem (ảnh, tình trạng, điểm) và phần làm (chọn người, nút). Màn ngang đặt cạnh nhau, màn dọc xếp chồng.
   const chon=live&&e.unlocked&&!running;
   const diem=`<div class="wt-table">${e.pointsTable.map((p,i)=>`<div class="${e.best>=p?'got':''}"><small>${rounds[i]}</small>${number(p)}</div>`).join('')}</div><ul class="wt-notes"><li>Điểm mùa chỉ tính kỷ lục cao nhất ở mỗi chặng.</li><li>Trang phục dự kiến · ${kit[e.tier-1]}</li></ul>`;
   return `<article class="wt-card room${chon?' chon':''}${e.dbl?' doi':''}" aria-live="polite"><div class="wt-ve">${cover}<div class="wt-detail">${info}${chon?diem:''}</div></div>
    <div class="wt-act">${chon?picker(e):diem}
     ${note?`<p class="wt-note" role="status">${esc(note)}</p>`:''}
     ${buttons}
    </div></article>`;
 }
 // chơi thật: chọn tay vợt (và đồng đội ở giải đôi), bắt đầu, vào trận, bỏ giải
 function choose(e){
   if(!chars.some(c=>c.key===pick.char))pick.char=chars.some(c=>c.key===actions.defaultChar)?actions.defaultChar:chars[0]?.key;
   if(e.dbl&&(!pick.mate||pick.mate===pick.char)){const m=(model.mates||{})[pick.char];pick.mate=m&&m!==pick.char&&chars.some(c=>c.key===m)?m:chars.find(c=>c.key!==pick.char)?.key}
 }
 function picker(e){
   choose(e);
   const row=(attr,sel,skip)=>`<div class="wt-pick">${chars.filter(c=>c.key!==skip).map(c=>`<button data-${attr}="${esc(c.key)}" aria-pressed="${sel===c.key}"><img alt="" src="${anhThe(c.key)}"><span>${esc(c.name)}</span></button>`).join('')}</div>`;
   return `<div class="wt-picks" data-cuon="chon"><small class="wt-pick-ttl">Chọn tay vợt · chốt cho cả giải</small>${row('char',pick.char)}${e.dbl?`<small class="wt-pick-ttl">Chọn đồng đội</small>${row('mate',pick.mate,pick.char)}`:''}</div>`;
 }
 function liveButtons(e,running){
   if(!e.unlocked)return '<button class="wt-go" data-action="back">Quay lại</button>';
   if(running)return `<button class="wt-go" data-action="play">Vào trận · ${esc(e.roundName||'')} ›</button><button class="wt-quit${sure?' sure':''}" data-action="abandon">${sure?'Bấm lần nữa để bỏ giải này':'Bỏ giải'}</button>`;
   return `<button class="wt-go" data-action="start">Bắt đầu giải ›</button>`;
 }
 // con dấu hộ chiếu: dấu tròn vàng "Vô địch" khi có cúp, dấu xanh ngọc "Đã tham dự" khi đã đấu
 function seal(win){
   const c=win?'gold':'teal';
   const ticks=Array.from({length:24},(_,i)=>{const t=i*Math.PI/12;return `M${(50+44*Math.cos(t)).toFixed(1)} ${(50+44*Math.sin(t)).toFixed(1)}L${(50+47.5*Math.cos(t)).toFixed(1)} ${(50+47.5*Math.sin(t)).toFixed(1)}`}).join('');
   return `<svg class="wt-seal ${c}" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42" class="ring"/><path d="${ticks}" class="ring"/><circle cx="50" cy="50" r="34" class="thin"/>
    <path class="star" d="M50 20l2 4.2 4.6.6-3.3 3.2.8 4.6-4.1-2.2-4.1 2.2.8-4.6-3.3-3.2 4.6-.6zM36 25l1.2 2.4 2.7.4-2 1.9.5 2.6-2.4-1.3-2.4 1.3.5-2.6-2-1.9 2.7-.4zM64 25l1.2 2.4 2.7.4-2 1.9.5 2.6-2.4-1.3-2.4 1.3.5-2.6-2-1.9 2.7-.4z"/>
    <path class="band" d="M8 44h84l-5 7 5 7H8l5-7z"/><text x="50" y="55">${win?'Vô địch':'Đã tham dự'}</text>
    <path class="star" d="M42 70l1.2 2.4 2.7.4-2 1.9.5 2.6-2.4-1.3-2.4 1.3.5-2.6-2-1.9 2.7-.4zM58 70l1.2 2.4 2.7.4-2 1.9.5 2.6-2.4-1.3-2.4 1.3.5-2.6-2-1.9 2.7-.4z"/></svg>`;
 }
 function passport(){
   const any=model.events.some(e=>e.best>0);
   return `<div class="wt-pass"><div class="wt-dau"><span class="wt-wings" aria-hidden="true">${starIc}</span><h2>Hộ chiếu mùa 1</h2><p>${model.events.filter(e=>e.best>0).length} / 8 sân đã thi đấu</p>${actions.qua?`<button class="wt-qua-nut" data-action="qua">${starIc}Quà đã có <b>${actions.qua.co}/${actions.qua.tong}</b> ›</button>`:''}</div><div class="wt-o">${model.events.map(e=>`<button data-event="${esc(e.id)}" class="t${e.tier} ${e.titles?'stamped win':e.best?'stamped':''}" aria-label="${esc(e.city+' · '+(e.titles?'Vô địch':e.best?'Đã tham dự':'Chưa có dấu'))}"><i>${seq(e.tier)}</i><b>${esc(e.city)}</b>${e.best?seal(!!e.titles):any?'':'<span class="wt-frame" aria-hidden="true"></span>'}${e.best?'':'<small>Chưa có dấu</small>'}</button>`).join('')}</div></div>`;
 }
 function finish(){
   const e=current(),champ=result.status==='vo-dich',who=result.mastery?.char||e.lockedChar||actions.defaultChar||'moon';
   const best=result.best??e.best,gain=champ?'Vô địch':result.won?'Thắng '+result.roundName:result.roundName;
   return `<article class="wt-finish${result.won?'':' lost'}">
    <h3 class="${result.won?'':'lost'}" aria-label="${result.won?'Chiến thắng':'Kết thúc trận'}"><span aria-hidden="true">${result.won?'Chiến thắng!':'Kết thúc trận'}</span></h3>
    <div class="wt-hero${result.won?' cup':''}" aria-hidden="true">${result.won?`<img alt="" class="cup" src="${anhCup(who)}" onerror="this.parentNode.classList.remove('cup');this.className='';this.src='${anhThe(who)}'">`:`<img alt="" src="${anhThe(who)}">`}${champ?'<em class="wt-badge">VÔ ĐỊCH</em>':''}</div>
    <div class="wt-res"><b>${esc(e.name)} · ${esc(result.roundName)}</b>
     <span class="wt-gain">+ ${esc(gain)} +${result.pointsGained} điểm</span>
     ${result.pointsGained>0?`<span class="wt-best">★ Kỷ lục mới: ${number(best)} / ${number(e.max)} ★</span>`:''}
     <div class="wt-line"><span class="who">${esc(nameOf(who))}</span><h2><b>${result.sa}</b> – ${result.sb}</h2><span>Đối thủ</span></div>
     <p>+${result.pointsGained} điểm mùa${result.mastery?` · +${result.mastery.xpGained} XP`:''}</p></div>
    <div class="wt-nut">${result.unlocked.map(id=>`<button data-event="${esc(id)}">Đã mở · ${esc(model.events.find(e=>e.id===id)?.name)} ›</button>`).join('')}
    <button class="wt-go" data-action="room">${result.status==='tiep'?'Xem vòng tiếp theo ›':'Tiếp tục ›'}</button></div></article>`;
 }
 let veTruoc='';
 function draw(){
   const nav=['map','list','passport'].includes(page);
   const bg=page==='passport'?'ho-chieu':page==='map'&&region?'the-gioi':BG[current().tier-1]||'ha-noi';
   const night=['hoi-an','singapore','tokyo','paris','new-york'].includes(bg);
   // cùng màn thì giữ chỗ đang cuộn (chọn tay vợt không bị nhảy), sang màn khác thì về đầu trang
   const cung=veTruoc===page,cu={};
   if(cung)root.querySelectorAll('[data-cuon]').forEach(el=>{cu[el.dataset.cuon]=el.scrollTop});
   root.innerHTML=`<section class="wt-app wt-p-${page}${night?' night':''}" style="--bg:url(san/wt-bg-${bg}.jpg)">
    <div class="wt-top"><header><button class="wt-back" data-action="${nav?'exit':'back'}" aria-label="Quay lại">${backIc}</button>
     <div class="wt-title"><small><b>PIK!</b> ✦ MÙA 01 <i aria-hidden="true">✦</i></small><h1>WORLD <em>TOUR</em></h1></div>
     <div class="wt-score">${starIc}<span><b><strong>${number(model.points)}</strong> điểm</b><small>${model.titles} danh hiệu</small></span></div>
    </header>
    ${nav?`<nav>${tab('map','Bản đồ',page==='map',1)}${tab('list','Danh sách',page==='list',1)}${tab('passport','Hộ chiếu',page==='passport',1)}</nav>`:''}</div>
    <div class="wt-body">
    ${page==='passport'?passport():page==='result'?finish():page==='room'?card(current(),true):`<div class="wt-grid">${page==='map'?board():rows()}${card(current(),false)}</div>`}
    ${actions.example?`<footer>Bản thử · Dữ liệu mẫu <button data-action="reset">Đặt lại</button></footer>`:''}
    </div>
   </section>`;
   if(!cung)root.scrollTop=0;
   root.querySelectorAll('[data-cuon]').forEach(el=>{
     if(cu[el.dataset.cuon])el.scrollTop=cu[el.dataset.cuon];
     else{const c=el.querySelector('[aria-pressed=true]');if(c&&c.offsetTop+c.offsetHeight>el.clientHeight)el.scrollTop=c.offsetTop-(el.clientHeight-c.offsetHeight)/2}
   });
   veTruoc=page;
 }
 function click(ev){
   const b=ev.target.closest('button');if(!b)return;
   const a=b.dataset.action;
   if(a!=='abandon')sure=false;
   if(a&&a!=='start'&&a!=='abandon')note='';
   if(b.dataset.char||b.dataset.mate){
     if(b.dataset.char){pick.char=b.dataset.char;if(pick.mate===pick.char)pick.mate=null}else pick.mate=b.dataset.mate;
     note='';
   }else if(a==='start'){
     const e=current();choose(e);const out=actions.start(e.id,pick.char,e.dbl?pick.mate:undefined);
     model=out.summary||model;
     if(out.ok)return actions.play(e.id);
     note=out.why==='dang-dau'?'Giải này đang dở với đội hình khác.':out.why==='khoa'?'Chặng này chưa mở.':'Chưa bắt đầu được giải này.';
   }else if(a==='play')return actions.play(current().id);
   else if(a==='abandon'){
     if(!sure)sure=true;else{sure=false;model=actions.abandon(current().id)||model;note='Đã bỏ giải. Điểm và danh hiệu đã có vẫn giữ nguyên.'}
   }else if(b.dataset.event){note='';
     chosen=b.dataset.event;region=current().tier>4?1:0;
     if(page!=='map'){origin=page==='result'?'map':page;page='room';}
   }else if(a==='exit')return actions.exit();
   else if(a==='qua')return actions.qua?.mo();
   else if(a==='reset')reset(actions.reset());
   else if(a==='sample'){
     const out=actions.example();result=out.result;model=out.summary;page='result';
   }else if(a==='vn'||a==='world'){
     region=Number(a==='world');
     chosen=model.events.slice(region*4,region*4+4).find(e=>e.roundName)?.id||model.events[region*4].id;
   }else if(a==='room'){origin=['map','list','passport'].includes(page)?page:'map';page='room'}
   else page=a==='back'?origin:a;
   draw();
   root.querySelectorAll('button').forEach(el=>{
     if((a&&el.dataset.action===a)||(b.dataset.event&&el.dataset.event===chosen))el.focus({preventScroll:true});
   });
 }
 root.addEventListener('click',click);draw();
 return ()=>{root.removeEventListener('click',click);root.replaceChildren()};
}
