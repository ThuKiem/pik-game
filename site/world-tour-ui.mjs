// Giao diện nhận dữ liệu và thao tác từ bên gọi.
// actions.example: bản thử (dữ liệu mẫu). actions.play/start/abandon: chơi thật qua window.__pik.wt (index.html, world-tour-app.mjs).
// Trung 20/12: vẽ lại theo bộ mẫu "tem thư" (31 ảnh): đầu trang xanh đậm, nền giấy kem, nút đỏ cam kiểu vé, hộ chiếu đóng dấu.
const kit=['Bình Minh Hồ Tây','Rồng Sông Hàn','Đêm Phố Hội','Tuyển Việt Nam','Ngọc Vịnh','Tia Chớp Tokyo','Hoàng Hôn Paris','Nhà vô địch thế giới'];
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const number=n=>Number(n).toLocaleString('vi-VN');
const seq=n=>String(n).padStart(2,'0');
const caption=e=>e.roundName||(!e.unlocked?'Chưa mở':e.titles?'Vô địch':e.best?'Đã đấu':'Có thể đấu');
// sắc của nhãn trạng thái: chưa mở xám, vô địch vàng, đang đấu một vòng viền xanh, có thể đấu xanh đậm
const tone=e=>e.roundName?'run':!e.unlocked?'lock':e.titles?'win':'ok';
const lockIc='<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/></svg>';
const backIc='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
const route=[
 [[27,17.35],[27,38.53],[27,54.71],[27,77.06]],
 // Singapore, Tokyo, Paris, New York: tọa độ thật trên bản đồ Miller (san/world-tour-world.svg)
 [[75.5,61.8],[85.5,41.3],[47.3,32.2],[26.1,38]]
];

export function mountTour(root,initial,actions,opts={}){
 let origin='map',model=initial, result=null, page='map', region=0, chosen, pick={}, sure=false, note='';
 const live=typeof actions.play==='function',chars=actions.chars||[];
 const nameOf=k=>chars.find(c=>c.key===k)?.name||k;
 const current=()=>model.events.find(e=>e.id===chosen);
 function reset(summary){
   model=summary;result=null;page='map';
   chosen=model.activeEventId||model.nextEventId||model.events[0].id;
   region=current().tier>4?1:0;
 }
 reset(initial);
 if(opts.result&&model.events.some(e=>e.id===opts.result.eventId)){result=opts.result;chosen=result.eventId;region=current().tier>4?1:0;page='result'}
 const tab=(id,label,active)=>`<button data-action="${id}" aria-pressed="${active}">${label}</button>`;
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
     <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">${paths}</svg>${plane}
     ${stages.map((e,i)=>`<button data-event="${esc(e.id)}" class="pin ${!region||coords[i][0]>50?'west':''} ${e.unlocked?'open':''} ${e.titles?'win':''}" style="left:${coords[i][0]}%;top:${coords[i][1]}%" aria-pressed="${chosen===e.id}" aria-label="${esc(e.city+' · '+caption(e))}"><i>${seq(e.tier)}</i><span>${esc(e.city)}</span></button>`).join('')}
    </div></div>`;
 }
 function rows(){
   return `<div class="wt-rows">${model.events.map(e=>`<button data-event="${esc(e.id)}" aria-pressed="${e.id===chosen}" class="${tone(e)}"><i>${seq(e.tier)}</i><span>${esc(e.name)}<small>${esc(e.city)} · ${e.dbl?'Đôi':'Đơn'} · ${esc(e.level)}</small></span><strong class="wt-mark ${tone(e)}">${tone(e)==='lock'?lockIc:''}${esc(caption(e))}</strong></button>`).join('')}</div>`;
 }
 function card(e,room){
   // ảnh bìa: sân Việt Nam dùng ảnh sân thật; bốn chặng quốc tế dùng tranh riêng (Singapore theo mẫu, ba sân còn lại vẽ cùng kiểu)
   const intl=['singapore','tokyo','paris','newyork'].find(k=>k===e.courtTarget)||({'singapore-open':'singapore','tokyo-masters':'tokyo','paris-invitational':'paris','world-finals':'newyork'})[e.id];
   const art=intl?'san/wt-'+intl+'.jpg':['ciputra','park','lantern','hall'].includes(e.court)?'courts/'+e.court+'.jpg':'san/troi-dem.jpg';
   const crew=[e.lockedChar,e.lockedMate].filter(Boolean);
   const running=e.status==='dang-dau'&&e.lockedChar;
   const buttons=room&&live?liveButtons(e,running):room?(actions.example&&e.id===model.activeEventId&&!result?
    '<button class="wt-go" data-action="sample">Xem kết quả mẫu ›</button>':
    '<button class="wt-go" data-action="back">Quay lại</button>'):
    '<button class="wt-go" data-action="room">'+(e.unlocked?'Phòng giải':'Xem điều kiện')+' ›</button>';
   const rounds=['Tứ kết','Bán kết','Á quân','Vô địch'].slice(-e.pointsTable.length);
   return `<article class="wt-card${room?' room':''}" aria-live="polite">
    <div class="wt-cover" data-tier="${e.tier}" style="background-image:linear-gradient(0deg,#0b1a30e6,#0b1a3000 62%),url(${art})">
     <b>${seq(e.tier)} / 08 <em>·</em> ${esc(e.city)}</b>
     <h2>${esc(e.name)}</h2><span>${e.dbl?'Đôi':'Đơn'} · ${esc(e.level)} · ${2**(e.pointsTable.length-1)} ${e.dbl?'cặp':'tay vợt'}</span>
    </div>
    <div class="wt-detail">
     <div class="wt-between">${chip(e)}<span>Kỷ lục <strong>${number(e.best)} / ${number(e.max)}</strong></span></div>
     ${!e.unlocked?`<p class="wt-why">${esc(e.unlockReason)}</p>`:''}
     ${crew.length?`<div class="wt-crew">${crew.map(k=>`<img alt="" src="av/${encodeURIComponent(k)}.png">`).join('')}<strong>${esc(crew.map(nameOf).join(' & '))}</strong><small>${lockIc}Đã chốt đội hình</small></div>`:''}
     ${room?`<div class="wt-table">${e.pointsTable.map((p,i)=>`<div class="${e.best>=p?'got':''}"><small>${rounds[i]}</small>${number(p)}</div>`).join('')}</div><ul class="wt-notes"><li>Điểm mùa chỉ tính kỷ lục cao nhất ở mỗi chặng.</li><li>Trang phục dự kiến · ${kit[e.tier-1]}</li></ul>`:''}
     ${room&&live&&e.unlocked&&!running?picker(e):''}
     ${note&&room?`<p class="wt-note" role="status">${esc(note)}</p>`:''}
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
   const row=(attr,sel,skip)=>`<div class="wt-pick">${chars.filter(c=>c.key!==skip).map(c=>`<button data-${attr}="${esc(c.key)}" aria-pressed="${sel===c.key}"><img alt="" src="av/${encodeURIComponent(c.key)}.png"><span>${esc(c.name)}</span></button>`).join('')}</div>`;
   return `<small class="wt-pick-ttl">Chọn tay vợt · chốt cho cả giải</small>${row('char',pick.char)}${e.dbl?`<small class="wt-pick-ttl">Chọn đồng đội</small>${row('mate',pick.mate,pick.char)}`:''}`;
 }
 function liveButtons(e,running){
   if(!e.unlocked)return '<button class="wt-go" data-action="back">Quay lại</button>';
   if(running)return `<button class="wt-go" data-action="play">Vào trận · ${esc(e.roundName||'')} ›</button><button class="wt-quit${sure?' sure':''}" data-action="abandon">${sure?'Bấm lần nữa để bỏ giải này':'Bỏ giải'}</button>`;
   return `<button class="wt-go" data-action="start">Bắt đầu giải ›</button>`;
 }
 // con dấu hộ chiếu: mực đỏ khi vô địch (bốn kiểu viền thay nhau), mực xanh ngọc hình chữ nhật khi mới tham dự
 function stamp(e){
   const cap=esc(String(e.city).toUpperCase()),n=seq(e.tier);
   if(!e.titles)return `<svg class="wt-stamp" viewBox="0 0 120 84" aria-hidden="true"><rect x="5" y="5" width="110" height="74" rx="8"/><rect x="10" y="10" width="100" height="64" rx="5" class="thin"/><text x="60" y="31" class="big">${cap}</text><text x="60" y="48" class="mid">${n}</text><path d="M88 61h16l-3.5 3.5h-12.5zM95 57l4.5 4h-5.5z" class="fill"/><text x="50" y="66" class="sm">${esc(e.city)}</text></svg>`;
   const k=e.tier%4,id='wt-arc'+e.tier;
   const ring=k===2?`<path class="edge" d="${Array.from({length:36},(_,i)=>{const a=i*Math.PI/18,r=i%2?45:49;return (i?'L':'M')+(60+r*Math.cos(a)).toFixed(1)+' '+(60+r*Math.sin(a)).toFixed(1)}).join('')}Z"/>`:k===0?'<rect class="edge" x="8" y="22" width="104" height="76" rx="14"/><rect class="thin" x="14" y="28" width="92" height="64" rx="10"/>':'<circle class="edge" cx="60" cy="60" r="48"/>';
   const arc=k===0?'':`<circle class="thin" cx="60" cy="60" r="${k===2?38:41}"/><circle class="thin" cx="60" cy="60" r="27"/><path id="${id}" d="M27 60a33 33 0 0 1 66 0" fill="none" stroke="none"/><text class="arc"${cap.length>7?' style="font-size:7.5px;letter-spacing:0"':''}><textPath href="#${id}" startOffset="50%">VÔ ĐỊCH · ${cap}</textPath></text>`;
   const side=k===1?'<path class="fill" d="M14 66l6-4 2 7zM106 66l-6-4-2 7z"/>':k===3?'<path class="thin" d="M17 52q-6 10 2 22M103 52q6 10-2 22"/>':'';
   return `<svg class="wt-stamp win" viewBox="0 0 120 120" aria-hidden="true">${ring}${arc}${side}${k===0?`<text x="60" y="47" class="arc">VÔ ĐỊCH · ${cap}</text>`:''}<text x="60" y="${k===0?71:69}" class="big">${n}</text><text x="60" y="${k===0?87:82}" class="sm">${esc(e.city)}</text></svg>`;
 }
 function passport(){
   return `<div class="wt-pass"><h2>Hộ chiếu mùa 1</h2><p>${model.events.filter(e=>e.best>0).length} / 8 sân đã thi đấu</p><div>${model.events.map(e=>`<button data-event="${esc(e.id)}" class="${e.titles?'stamped win':e.best?'stamped':''}" aria-label="${esc(e.city+' · '+(e.titles?'Vô địch':e.best?'Đã tham dự':'Chưa có dấu'))}">${e.best?stamp(e):`<i>${seq(e.tier)}</i>${esc(e.city)}`}<small>${e.titles?'★ Vô địch':e.best?'Đã tham dự':'Chưa có dấu'}</small></button>`).join('')}</div></div>`;
 }
 function finish(){
   return `<article class="wt-finish"><b>${esc(result.roundName)} · ${esc(current().name)}</b><h2>${result.sa} – ${result.sb}</h2><h3 class="${result.won?'':'lost'}">${result.won?'Chiến thắng':'Kết thúc trận'}</h3><p>+${result.pointsGained} điểm mùa${result.mastery?` · +${result.mastery.xpGained} XP`:''}</p>
    ${result.unlocked.map(id=>`<button data-event="${esc(id)}">Đã mở · ${esc(model.events.find(e=>e.id===id)?.name)} ›</button>`).join('')}
    <button class="wt-go" data-action="room">${result.status==='tiep'?'Xem vòng tiếp theo ›':'Về phòng giải ›'}</button></article>`;
 }
 function draw(){
   const nav=['map','list','passport'].includes(page);
   root.innerHTML=`<section class="wt-app wt-p-${page}">
    <header><button class="wt-back" data-action="${nav?'exit':'back'}" aria-label="Quay lại">${backIc}</button>
     <div><small>PIK! ✦ MÙA 01</small><h1>WORLD <em>TOUR</em></h1></div>
     <div class="wt-score"><strong>${number(model.points)}</strong> điểm<br>${model.titles} danh hiệu</div>
    </header>
    <div class="wt-body">
    ${nav?`<nav>${tab('map','Bản đồ',page==='map')}${tab('list','Danh sách',page==='list')}${tab('passport','Hộ chiếu',page==='passport')}</nav>`:''}
    ${page==='passport'?passport():page==='result'?finish():page==='room'?card(current(),true):`<div class="wt-grid">${page==='map'?board():rows()}${card(current(),false)}</div>`}
    ${actions.example?`<footer>Bản thử · Dữ liệu mẫu <button data-action="reset">Đặt lại</button></footer>`:''}
    </div>
   </section>`;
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
   else if(a==='reset')reset(actions.reset());
   else if(a==='sample'){
     const out=actions.example();result=out.result;model=out.summary;page='result';
   }else if(a==='vn'||a==='world'){
     region=Number(a==='world');
     chosen=model.events.slice(region*4,region*4+4).find(e=>e.roundName)?.id||model.events[region*4].id;
   }else if(a==='room'){origin='map';page='room'}
   else page=a==='back'?origin:a;
   draw();
   root.querySelectorAll('button').forEach(el=>{
     if((a&&el.dataset.action===a)||(b.dataset.event&&el.dataset.event===chosen))el.focus({preventScroll:true});
   });
 }
 root.addEventListener('click',click);draw();
 return ()=>{root.removeEventListener('click',click);root.replaceChildren()};
}
