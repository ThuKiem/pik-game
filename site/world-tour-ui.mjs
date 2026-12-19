// Giao diện nhận dữ liệu và thao tác từ bên gọi.
const kit=['Bình Minh Hồ Tây','Rồng Sông Hàn','Đêm Phố Hội','Tuyển Việt Nam','Ngọc Vịnh','Tia Chớp Tokyo','Hoàng Hôn Paris','Nhà vô địch thế giới'];
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const number=n=>Number(n).toLocaleString('vi-VN');
const seq=n=>String(n).padStart(2,'0');
const caption=e=>e.roundName||(!e.unlocked?'Chưa mở':e.titles?'Vô địch':e.best?'Đã đấu':'Có thể đấu');
const route=[
 [[27,17.35],[27,38.53],[27,54.71],[27,77.06]],
 [[81,58],[91,36],[46,27],[13,44]]
];

export function mountTour(root,initial,actions){
 let origin='map',model=initial, result=null, page='map', region=0, chosen;
 const current=()=>model.events.find(e=>e.id===chosen);
 function reset(summary){
   model=summary;result=null;page='map';
   chosen=model.activeEventId||model.nextEventId||model.events[0].id;
   region=current().tier>4?1:0;
 }
 reset(initial);
 const tab=(id,label,active)=>`<button data-action="${id}" aria-pressed="${active}">${label}</button>`;
 function board(){
   const stages=model.events.slice(region*4,region*4+4);
   const coords=route[region];
   const paths=region?coords.slice(1).map(([x,y],i)=>{
     const [a,b]=coords[i];
     return `<path d="M${a} ${b} Q${(a+x)/2+5} ${(b+y)/2-10} ${x} ${y}" class="${stages[i+1].unlocked?'lit':''}"/>`;
   }).join(''):'';
   return `<div class="wt-board">
    <div class="wt-switch">${tab('vn','Việt Nam',!region)}${tab('world','Quốc tế',!!region)}</div>
    <div aria-label="${region?'Các chặng quốc tế':'Việt Nam, Quần đảo Hoàng Sa và Quần đảo Trường Sa'}" role="group" class="wt-map ${region?'world':'vn'}">
     <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">${paths}</svg>
     ${stages.map((e,i)=>`<button data-event="${esc(e.id)}" class="pin ${!region||coords[i][0]>50?'west':''} ${e.unlocked?'open':''}" style="left:${coords[i][0]}%;top:${coords[i][1]}%" aria-pressed="${chosen===e.id}" aria-label="${esc(e.city+' · '+caption(e))}"><i>${seq(e.tier)}</i><span>${esc(e.city)}</span></button>`).join('')}
    </div></div>`;
 }
 function rows(){
   return `<div class="wt-rows">${model.events.map(e=>`<button data-event="${esc(e.id)}" aria-pressed="${e.id===chosen}"><i>${seq(e.tier)}</i><span>${esc(e.name)}<small>${esc(e.city)} · ${e.dbl?'Đôi':'Đơn'} · ${esc(e.level)}</small></span><strong>${esc(caption(e))}</strong></button>`).join('')}</div>`;
 }
 function card(e,room){
   const art=['ciputra','park','lantern','hall'].includes(e.court)?'courts/'+e.court+'.jpg':'san/troi-dem.jpg';
   const crew=[e.lockedChar,e.lockedMate].filter(Boolean);
   const buttons=room?(actions.example&&e.id===model.activeEventId&&!result?
    '<button class="wt-go" data-action="sample">Xem kết quả mẫu ›</button>':
    '<button class="wt-go" data-action="back">Quay lại</button>'):
    '<button class="wt-go" data-action="room">'+(e.unlocked?'Phòng giải':'Xem điều kiện')+' ›</button>';
   return `<article class="wt-card" aria-live="polite">
    <div class="wt-cover" data-tier="${e.tier}" style="background-image:linear-gradient(0deg,#092833ed,#10374403 94%),url(${art})">
     <b>${seq(e.tier)} / 08　·　${esc(e.city)}</b>
     <h2>${esc(e.name)}</h2><span>${e.dbl?'Đôi':'Đơn'} · ${esc(e.level)} · ${2**(e.pointsTable.length-1)} ${e.dbl?'cặp':'tay vợt'}</span>
    </div>
    <div class="wt-detail">
     <div class="wt-between"><b>${esc(caption(e))}</b><span>Kỷ lục <strong>${number(e.best)} / ${number(e.max)}</strong></span></div>
     ${!e.unlocked?`<p>${esc(e.unlockReason)}</p>`:''}
     ${crew.length?`<div class="wt-crew">${crew.map(k=>`<img alt="" src="av/${encodeURIComponent(k)}.png">`).join('')}<strong>${esc(crew.join(' & '))}</strong><small>Đã chốt đội hình</small></div>`:''}
     ${room?`<div class="wt-table">${e.pointsTable.map((p,i)=>`<div><small>${['Tứ kết','Bán kết','Á quân','Vô địch'].slice(-e.pointsTable.length)[i]}</small>${number(p)}</div>`).join('')}</div><p>Điểm mùa chỉ tính kỷ lục cao nhất ở mỗi chặng.</p><small>Trang phục dự kiến · ${kit[e.tier-1]}</small>`:''}
     ${buttons}
    </div></article>`;
 }
 function passport(){
   return `<div class="wt-pass"><h2>Hộ chiếu mùa 1</h2><p>${model.events.filter(e=>e.best>0).length} / 8 sân đã thi đấu</p><div>${model.events.map(e=>`<button data-event="${esc(e.id)}" class="${e.best?'stamped':''}"><i>${seq(e.tier)}</i>${esc(e.city)}<small>${e.titles?'★ Vô địch':e.best?'Đã tham dự':'Chưa có dấu'}</small></button>`).join('')}</div></div>`;
 }
 function finish(){
   return `<article class="wt-finish"><b>${esc(result.roundName)} · ${esc(current().name)}</b><h2>${result.sa} – ${result.sb}</h2><h3>${result.won?'Chiến thắng':'Kết thúc trận'}</h3><p>+${result.pointsGained} điểm mùa · +${result.mastery.xpGained} XP</p>
    ${result.unlocked.map(id=>`<button data-event="${esc(id)}">Đã mở · ${esc(model.events.find(e=>e.id===id)?.name)} ›</button>`).join('')}
    <button class="wt-go" data-action="room">Xem vòng tiếp theo ›</button></article>`;
 }
 function draw(){
   const nav=['map','list','passport'].includes(page);
   root.innerHTML=`<section class="wt-app">
    <header><button data-action="${nav?'exit':'back'}" aria-label="Quay lại">‹</button>
     <div><small>PIK!  ✦  MÙA 01</small><h1>WORLD <em>TOUR</em></h1></div>
     <div class="wt-score"><strong>${number(model.points)}</strong> điểm<br>${model.titles} danh hiệu</div>
    </header>
    ${nav?`<nav>${tab('map','Bản đồ',page==='map')}${tab('list','Danh sách',page==='list')}${tab('passport','Hộ chiếu',page==='passport')}</nav>`:''}
    ${page==='passport'?passport():page==='result'?finish():page==='room'?card(current(),true):`<div class="wt-grid">${page==='map'?board():rows()}${card(current(),false)}</div>`}
    ${actions.example?`<footer>Bản thử · Dữ liệu mẫu <button data-action="reset">Đặt lại</button></footer>`:''}
   </section>`;
 }
 function click(ev){
   const b=ev.target.closest('button');if(!b)return;
   const a=b.dataset.action;
   if(b.dataset.event){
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
