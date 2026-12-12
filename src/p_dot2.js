
// ================= ĐỢT 2 · BƯỚC 6: ĐÁNH GIẢI =================
// Giải là sơ đồ nhánh 8 tay vợt (khuôn chung cho 4/8/16). Người chơi đánh 3 trận của mình, trận máy với máy tính nhanh.
// Mọi dữ liệu lưu trên máy: pik_tour (giải đang dở theo từng hạng), pik_cups (số cúp), pik_wallet (ví sao), pik_items (vật phẩm nhận được).
const LS={get(k,d){try{const v=store&&store.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{store&&store.setItem(k,JSON.stringify(v))}catch(e){}}};
const TOUR_ROUNDS=[{name:'Tứ kết',to:7,err:1.15,react:1.12},{name:'Bán kết',to:7,err:1,react:1},{name:'Chung kết',to:11,err:.88,react:.9}];
const TOUR_LV={easy:{name:'Giải Dễ',cup:'Cúp đồng',ic:'🥉',stars:5},mid:{name:'Giải Vừa',cup:'Cúp bạc',ic:'🥈',stars:10},hard:{name:'Giải Khó',cup:'Cúp vàng',ic:'🥇',stars:15}};
const COURTS={park:'Công viên'}; // bước 9 thêm: hall 'Nhà thi đấu', lantern 'Phố đèn lồng', ciputra 'Ciputra'
const TOUR_COURT=['park','park','park']; // bước 9 đổi thành park, lantern, hall
const BOTNAMES=['Khoa','Vy','Bảo','Linh','Nam','Thảo','Quân','Mai','Tú','Hà','Phong','Ngân','Đức','Trâm','Huy','Yến'];
const RARE={id:'vot-vang',name:'Vợt vàng'};
const T2={pending:false,playing:false,lvl:LS.get('pik_tour_lvl','mid'),saved:null};
let tours=LS.get('pik_tour',{}),cups=LS.get('pik_cups',{easy:0,mid:0,hard:0}),wallet=LS.get('pik_wallet',0),items=LS.get('pik_items',[]);
const saveTours=()=>LS.set('pik_tour',tours);
const rnd=n=>Math.floor(Math.random()*n),shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const DIFF0=JSON.parse(JSON.stringify(DIFF));

// ---- khuôn giải: slots theo thứ tự sơ đồ, res[vòng][trận] = {a,b,sa,sb,w} ----
function newTour(lvl){
 const all=Object.keys(CH),others=shuffle(all.filter(k=>k!==pick.me)).slice(0,3).sort((a,b)=>CH[a].h-CH[b].h);
 while(others.length<3)others.push(all[rnd(all.length)]);
 const names=shuffle(BOTNAMES.slice()),any=()=>all[rnd(all.length)];
 // người chơi ở ô 0; đường đi: ô 1 (yếu) -> thắng cặp 2-3 (ô 2) -> thắng nửa dưới (ô 4). Đối thủ mạnh dần.
 const chs=[null,others[0],others[1],any(),others[2],any(),any(),any()];
 const slots=chs.map((c,i)=>i===0?{me:true}:{name:names[i],ch:c});
 return{lvl,size:8,slots,round:0,retry:1,res:[[],[],[]],state:'play',made:Date.now()};
}
function tourOf(lvl){if(!tours[lvl]||!tours[lvl].slots)tours[lvl]=newTour(lvl),saveTours();return tours[lvl]}
const slotName=(t,i)=>t.slots[i].me?myName():t.slots[i].name;
const slotCh=(t,i)=>t.slots[i].me?pick.me:t.slots[i].ch;
// ô của đối thủ ở vòng r: vòng 0 là ô 1; vòng 1 là người thắng cặp 2-3; vòng 2 là người thắng nửa 4-7
function oppSlot(t,r){if(r===0)return 1;if(r===1)return t.res[0][1]?t.res[0][1].w:2;return t.res[1][1]?t.res[1][1].w:4}
function simScore(to){const l=rnd(to-1);return[to,l]}
// sau khi người chơi thắng vòng r, tính các trận máy với máy của vòng đó (kết quả theo đường đã định: ô 2 và ô 4 đi tiếp)
function simRound(t,r){const to=TOUR_ROUNDS[r].to,m=(a,b,w)=>{const[x,y]=simScore(to);return{a,b,w,sa:w===a?x:y,sb:w===a?y:x}};
 if(r===0){t.res[0][1]=m(2,3,2);t.res[0][2]=m(4,5,4);t.res[0][3]=m(6,7,Math.random()<.5?6:7)}
 if(r===1){t.res[1][1]=m(4,t.res[0][3].w,4)}}

// ---- vào trận của giải ----
function tourPlay(){const t=tourOf(T2.lvl);if(t.state!=='play')return;
 if(!T2.saved)T2.saved={ai:pick.ai,diff,rules};
 const o=oppSlot(t,t.round);pick.ai=slotCh(t,o);diff=t.lvl;rules='std';
 T2.pending=true;autoP=false;startMatch()}
function restoreFromTour(){T2.playing=false;T2.pending=false;
 for(const k of Object.keys(DIFF0))Object.assign(DIFF[k],DIFF0[k]);
 if(T2.saved){pick.ai=T2.saved.ai;diff=T2.saved.diff;rules=T2.saved.rules;T2.saved=null}}
onHook('start',()=>{
 const again=T2.playing&&!T2.pending; // bấm Chơi lại trong lúc tạm dừng: vẫn là trận giải
 T2.playing=T2.pending||again;T2.pending=false;
 for(const k of Object.keys(DIFF0))Object.assign(DIFF[k],DIFF0[k]);
 $('tourTag').hidden=!T2.playing;
 if(!T2.playing)return;
 const t=tourOf(T2.lvl),R=TOUR_ROUNDS[t.round],o=oppSlot(t,t.round);
 TARGET=R.to;DIFF[diff].err=DIFF0[diff].err*R.err;DIFF[diff].react=DIFF0[diff].react*R.react;
 $('nA').textContent=slotName(t,o);
 $('tourTag').textContent=R.name+' · chạm '+R.to;
});
onHook('over',w=>{
 const box=$('tourOver'),def=[$('bAgain'),$('bChange')];
 if(!T2.playing){box.hidden=true;def.forEach(b=>b.hidden=false);return}
 def.forEach(b=>b.hidden=true);box.hidden=false;box.innerHTML='';
 const t=tourOf(T2.lvl),r=t.round,R=TOUR_ROUNDS[r],o=oppSlot(t,r),L=TOUR_LV[t.lvl],won=w===0;
 t.res[r][0]={a:0,b:o,w:won?0:o,sa:score[0],sb:score[1]};
 $('oSub').textContent=R.name+' · '+L.name+' · '+slotName(t,o)+' ('+CH[slotCh(t,o)].name+')';
 const btn=(txt,cls,fn)=>{const b=document.createElement('button');b.textContent=txt;if(cls)b.className=cls;b.onclick=fn;box.append(b);return b};
 if(won&&r===2){
  t.state='champ';cups[t.lvl]=(cups[t.lvl]||0)+1;wallet+=L.stars;LS.set('pik_cups',cups);LS.set('pik_wallet',wallet);
  let extra='';if(t.lvl==='hard'&&!items.includes(RARE.id)){items.push(RARE.id);LS.set('pik_items',items);extra='<br>Vật phẩm hiếm: <b>'+RARE.name+'</b> (dùng ở Tủ đồ, bước 8)'}
  $('oT').textContent='Vô địch!';
  box.insertAdjacentHTML('beforeend',`<div class="tcup">${L.ic}</div><div class="trw">${L.cup} · ${L.name}<br>Thưởng: <b>★ ${L.stars}</b> vào ví sao (đang có ★ ${wallet})${extra}</div>`);
  if(t.lvl!=='hard')btn('Thử '+TOUR_LV[t.lvl==='easy'?'mid':'hard'].name,'ybtn',()=>{T2.lvl=t.lvl==='easy'?'mid':'hard';LS.set('pik_tour_lvl',T2.lvl);toTour()});
  btn('Về sơ đồ giải','',()=>toTour());
 }else if(won){
  simRound(t,r);t.round++;const N=TOUR_ROUNDS[t.round];
  $('oT').textContent='Vào '+N.name+'!';
  box.insertAdjacentHTML('beforeend',`<div class="trw">Gặp <b>${slotName(t,oppSlot(t,t.round))}</b> (${CH[slotCh(t,oppSlot(t,t.round))].name}) · chạm ${N.to} điểm</div>`);
  btn('Vòng tiếp: '+N.name,'ybtn',()=>tourPlay());btn('Về sơ đồ giải','',()=>toTour());
 }else if(t.retry>0){
  t.retry--;t.res[r][0]=null;
  $('oT').textContent='Thua '+R.name;
  box.insertAdjacentHTML('beforeend',`<div class="trw">Còn <b>1 lần đánh lại</b> vòng này. Thua lần nữa thì dừng giải.</div>`);
  btn('Đánh lại '+R.name,'ybtn',()=>tourPlay());btn('Về sơ đồ giải','',()=>toTour());
 }else{
  t.state='out';$('oT').textContent='Dừng ở '+R.name;
  box.insertAdjacentHTML('beforeend',`<div class="trw">Hết lượt đánh lại. Giải kết thúc, kết quả các vòng đã thắng vẫn giữ trong sơ đồ.</div>`);
  btn('Giải mới','ybtn',()=>{tours[t.lvl]=newTour(t.lvl);saveTours();toTour()});btn('Về sơ đồ giải','',()=>toTour());
 }
 saveTours();
});
function toTour(){$('over').hidden=true;toHome();show('tour')}

// ---- các nút cũ: rời chế độ giải ----
for(const id of['bQuick','bGo','bWatch','bAgain'])(b=>{const f=b.onclick;b.onclick=e=>{if(id!=='bAgain'||!T2.playing)restoreFromTour();f&&f(e)}})($(id));
{const f=toHome;toHome=function(){restoreFromTour();f()}}

// ---- giao diện: CSS, màn sơ đồ giải, nút trang chủ ----
document.head.insertAdjacentHTML('beforeend',`<style>
.trow{display:flex;align-items:center;gap:12px;background:#fff;border:3px solid var(--ink);border-radius:18px;padding:10px 12px;position:relative}
.trow+.trow{margin-top:18px}.trow+.trow::before{content:"";position:absolute;left:38px;top:-21px;width:4px;height:18px;background:var(--ink)}
.trow img{width:54px;height:54px;border-radius:12px;object-fit:cover;object-position:50% 8%;border:2px solid var(--ink);background:#fff;flex:none}
.trow .l{flex:1}.trow .r{font-size:11px;font-weight:700;color:var(--mut);text-transform:uppercase;letter-spacing:.4px}
.trow .o{font:800 19px/1.1 "Baloo 2"}.trow .o small{font:600 12px "Be Vietnam Pro";color:var(--mut)}.trow .c{font-size:12px;color:var(--mut);font-weight:600}
.trow .s{font:800 18px "Baloo 2";white-space:nowrap}
.trow.done{background:#dcfce7}.trow.lost{background:#fee2e2}.trow.cur{background:#fff7d6;box-shadow:0 0 0 4px var(--y)}.trow.lock{opacity:.55}
.tsub{font-size:12px;color:var(--mut);font-weight:600;margin:4px 0 0 66px}
.thead{text-align:center}.thead .ic{font-size:46px;line-height:1.1}.thead b{display:block;font:800 21px "Baloo 2"}.thead span{font-size:12px;font-weight:600;color:var(--mut)}
.seg3t{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border:3px solid var(--ink);border-radius:16px;overflow:hidden;background:#fff}
.seg3t button{border:0;border-radius:0;min-height:54px;line-height:1.15;border-right:3px solid var(--ink)}.seg3t button:last-child{border-right:0}
.seg3t small{display:block;font-size:11px;font-weight:600}.seg3t button[aria-checked=true]{background:var(--y)}
.tcup{font-size:72px;text-align:center;line-height:1.1}.trw{text-align:center;font-size:15px;line-height:1.5}
.hcups{display:flex;gap:4px;font-size:20px}.hcups span{position:relative}.hcups i{position:absolute;right:-4px;bottom:-4px;font:800 10px "Be Vietnam Pro";background:var(--ink);color:#fff;border-radius:8px;padding:0 4px;font-style:normal}
.ttag{position:absolute;right:calc(62px + var(--sr));top:calc(64px + var(--st));z-index:4;background:rgba(29,31,51,.78);color:#fff;font-size:12px;font-weight:700;border-radius:999px;padding:3px 12px;pointer-events:none}
.mode.new{position:relative}.mode.new::after{content:"MỚI";position:absolute;top:-8px;right:-4px;background:#dc2626;color:#fff;font-size:10px;padding:1px 6px;border-radius:8px;border:2px solid var(--ink)}
</style>`);
$('home').insertAdjacentHTML('afterend',`<section class="scr" id="tour" hidden><div class="col">
 <div class="top"><button class="rnd" data-back="home" id="tBack" aria-label="Quay lại"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><div class="ttl">Đánh giải</div></div>
 <div class="seg3t" role="radiogroup" aria-label="Hạng giải" id="tLv"></div>
 <div class="thead" id="tHead"></div>
 <div id="tPath"></div>
 <div class="grow"></div>
 <div class="muted" id="tNote" style="text-align:center;font-size:13px"></div>
 <button class="cta" id="tGo"></button>
</div></section>`);
$('over').querySelector('.panel').insertAdjacentHTML('beforeend','<div id="tourOver" hidden style="display:flex;flex-direction:column;gap:10px"></div>');
$('hud').insertAdjacentHTML('beforeend','<div class="ttag" id="tourTag" hidden></div>');
$('tBack').onclick=()=>show('home');
SCR.push('tour');
{const b=[...document.querySelectorAll('#home .mode')].find(x=>x.textContent.startsWith('Đánh giải'));b.id='bTour';b.disabled=false;b.classList.add('new');b.onclick=()=>show('tour')}
$('hMe').insertAdjacentHTML('afterend','<div class="hcups" id="hCups"></div>');
{const f=show;show=function(id){f(id);if(id==='tour'&&!$('tour').hidden)renderTour();if(id==='tour')for(const x of SCR)if(x!=='tour')$(x).hidden=true;if(id==='home')renderTourHome()}}
function renderTourHome(){
 $('hCups').innerHTML=['easy','mid','hard'].filter(k=>cups[k]).map(k=>`<span title="${TOUR_LV[k].cup}">${TOUR_LV[k].ic}${cups[k]>1?'<i>'+cups[k]+'</i>':''}</span>`).join('');
 const t=tours[T2.lvl];$('bTour').innerHTML='Đánh giải<small>'+(t&&t.state==='play'&&(t.round>0||t.retry<1)?'Vòng '+TOUR_ROUNDS[t.round].name+' · '+TOUR_LV[t.lvl].name:'3 vòng · giành cúp')+'</small>'}
function renderTour(){
 const t=tourOf(T2.lvl),L=TOUR_LV[t.lvl];
 $('tLv').innerHTML='';
 for(const k of['easy','mid','hard']){const b=document.createElement('button');b.setAttribute('role','radio');b.setAttribute('aria-checked',k===T2.lvl);
  b.innerHTML=`${DIFF[k].name}<small>${TOUR_LV[k].cup}${cups[k]?' ✓':''}</small>`;b.onclick=()=>{T2.lvl=k;LS.set('pik_tour_lvl',k);renderTour()};$('tLv').append(b)}
 $('tHead').innerHTML=`<div class="ic">${L.ic}</div><b>${L.name}</b><span>Luật chuẩn · 8 tay vợt · thua được đánh lại 1 lần</span>`;
 const p=$('tPath');p.innerHTML='';
 TOUR_ROUNDS.forEach((R,r)=>{
  const res=t.res[r][0],known=r<=t.round||t.state!=='play',o=oppSlot(t,r);
  let cls='lock',right='🔒';
  if(res&&res.w===0){cls='done';right='✓ '+res.sa+'–'+res.sb}
  else if(res){cls='lost';right='✗ '+res.sa+'–'+res.sb}
  else if(r===t.round&&t.state==='play'){cls='cur';right='▶'}
  const who=known&&!(r>t.round&&t.state==='play')?`${slotName(t,o)} <small>${CH[slotCh(t,o)].name}</small>`:'Chưa rõ';
  const img=who==='Chưa rõ'?'':`<img src="${IMG(slotCh(t,o))}" alt="">`;
  p.insertAdjacentHTML('beforeend',`<div class="trow ${cls}">${img||'<img alt="" style="background:#dbe3f0">'}<div class="l"><div class="r">${R.name} · ${R.to} điểm</div><div class="o">${who}</div><div class="c">Sân ${COURTS[TOUR_COURT[r]]}</div></div><div class="s">${right}</div></div>`);
  const others=t.res[r].slice(1).filter(Boolean);
  if(others.length)p.insertAdjacentHTML('beforeend',`<div class="tsub">Nhánh khác: ${others.map(m=>`${slotName(t,m.w)} thắng ${slotName(t,m.w===m.a?m.b:m.a)} ${Math.max(m.sa,m.sb)}–${Math.min(m.sa,m.sb)}`).join(' · ')}</div>`);
 });
 const go=$('tGo');
 if(t.state==='play'){const R=TOUR_ROUNDS[t.round],o=oppSlot(t,t.round);go.innerHTML=`<span>Vào trận ${R.name}</span><small>${CH[pick.me].name} đấu ${slotName(t,o)} (${CH[slotCh(t,o)].name})</small>`;go.onclick=tourPlay;
  $('tNote').textContent=t.retry>0?'Còn 1 lần đánh lại':'Hết lượt đánh lại: thua vòng này là dừng giải'}
 else{go.innerHTML=`<span>Giải mới</span><small>${t.state==='champ'?'Bạn đã vô địch '+L.name:'Bốc lại đối thủ'}</small>`;go.onclick=()=>{tours[t.lvl]=newTour(t.lvl);saveTours();renderTour()};
  $('tNote').textContent=t.state==='champ'?L.cup+' đã vào tủ cúp ở trang chủ':'Giải đã dừng'}
}
if(!HASH.startsWith('#test'))renderTourHome();
window.__pik.tour={target:()=>TARGET,T2,tours:()=>tours,cups:()=>cups,wallet:()=>wallet,newTour,simRound};

// ================= ĐỢT 2 · BƯỚC 7: THỬ THÁCH NGÀY =================
// Mỗi ngày (theo giờ trên máy) một nhiệm vụ trong DAILY. Thứ tự: ngày thứ d dùng nhiệm vụ (d*7)%10, đi hết 10 nhiệm vụ trong 10 ngày.
// Lưu pik_daily: {day, prog, done, streak, last}. Xong được ★3; mỗi 7 ngày liên tiếp thêm 1 vật phẩm.
const DAILY=[
 {id:'ok5',t:'5 cú Chuẩn liên tiếp',n:5,go:'mid',u:'Chuẩn liên tiếp',note:'Đấu với máy hoặc Đánh giải, mức Vừa hoặc Khó'},
 {id:'win3',t:'Thắng mà máy không quá 3 điểm',n:1,go:'quick',u:'',note:'Trận bất kỳ với máy, kể cả trận giải'},
 {id:'rally12',t:'Một pha bóng 12 chạm',n:12,go:'quick',u:'Chạm trong pha',note:'Trận bất kỳ với máy'},
 {id:'volley3',t:'Thắng 3 pha bằng vô lê',n:3,go:'quick',u:'Pha thắng bằng vô lê',note:'Cú cuối của pha là vô lê của bạn'},
 {id:'dink8',t:'8 cú Dink liên tiếp không hỏng',n:8,go:'quick',u:'Dink liên tiếp',note:'Trong trận: Dink liền nhau, không đánh cú khác xen giữa'},
 {id:'drop2',t:'Đạt 2 sao bài Drop',n:1,go:'drop',u:'',note:'Luyện tập, bài Drop (Thả bóng)'},
 {id:'smash3',t:'Thắng 3 pha bằng Smash',n:3,go:'quick',u:'Pha thắng bằng Smash',note:'Cú cuối của pha là Smash của bạn'},
 {id:'serve5',t:'Giao 5 quả liên tiếp không hỏng',n:5,go:'quick',u:'Giao tốt liên tiếp',note:'Trận bất kỳ với máy'},
 {id:'sp2',t:'Dùng cú đặc biệt 2 lần',n:2,go:'quick',u:'Cú đặc biệt',note:'Đầy thanh Hứng khởi thì cú hợp kế tiếp thành cú đặc biệt'},
 {id:'winmid',t:'Thắng một trận mức Vừa hoặc Khó',n:1,go:'mid',u:'',note:'Đấu với máy hoặc Đánh giải'}];
const DREWARD=3,STREAK_ITEMS=[{id:'ao-doi',name:'Áo đội'},{id:'bang-tay',name:'Băng tay'},{id:'giay-bam',name:'Giày bám sân'}];
const dayKey=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const dayNum=k=>Math.round(new Date(k+'T12:00:00').getTime()/864e5);
function dailyState(){const k=dayKey();let s=LS.get('pik_daily',null);if(!s||s.day!==k){s={day:k,prog:0,done:false,streak:s?s.streak||0:0,last:s?s.last||'':''};LS.set('pik_daily',s)}return s}
const dailyTask=()=>{const m=HASH.match(/daily=(\w+)/);return m?DAILY.find(x=>x.id===m[1]):DAILY[(((dayNum(dayKey())*7)%DAILY.length)+DAILY.length)%DAILY.length]};
function liveStreak(s){if(!s.last)return 0;const d=dayNum(s.day)-dayNum(s.last);return d<=1?s.streak:0}
const D7={run:0,sp:0,pendServe:false,last:{},justDone:false,tagT:null};
function dailyAdd(v,abs){const s=dailyState(),T=dailyTask();if(s.done||autoP)return;
 const before=s.prog;s.prog=abs?Math.max(s.prog,v):s.prog+v;if(s.prog===before)return;
 if(s.prog>=T.n){s.prog=T.n;s.done=true;
  const y=dayNum(s.day)-dayNum(s.last||'2000-01-01');s.streak=y===1?(s.streak||0)+1:1;s.last=s.day;
  wallet+=DREWARD;LS.set('pik_wallet',wallet);let extra='';
  if(s.streak%7===0){const it=STREAK_ITEMS.find(x=>!items.includes(x.id));if(it){items.push(it.id);LS.set('pik_items',items);extra=' · '+it.name}else{wallet+=10;LS.set('pik_wallet',wallet);extra=' · thêm ★10'}}
  D7.justDone='Hoàn thành thử thách: '+T.t+' · ★'+DREWARD+extra;dailyTag('✓ '+D7.justDone,3.5)}
 else if(T.u)dailyTag(T.u+' '+s.prog+'/'+T.n,2.2);
 LS.set('pik_daily',s)}
function dailyTag(t,sec){const el=$('dailyTag');if(!el||$('hud').hidden)return;el.textContent=t;el.hidden=false;clearTimeout(D7.tagT);D7.tagT=setTimeout(()=>el.hidden=true,sec*1000)}
// chuỗi "liên tiếp" chỉ tính trong một trận; tiến độ cao nhất của ngày được giữ
onHook('start',()=>{document.querySelectorAll('#over .dDone').forEach(x=>x.remove());D7.run=0;D7.pendServe=false;D7.justDone=false;$('dailyTag').hidden=true});
onHook('hit',(A,kind,n,gr,special)=>{if(autoP||drill)return;const T=dailyTask().id;
 if(A===AI){if(D7.pendServe&&T==='serve5'){D7.run++;dailyAdd(D7.run,true)}D7.pendServe=false;return}
 D7.last={kind,n};
 if(kind==='serve'){D7.pendServe=true;return}
 if(T==='ok5'&&gr&&diff!=='easy'){if(gr.g==='ok'){D7.run++;dailyAdd(D7.run,true)}else D7.run=0}
 if(T==='dink8'){if(kind==='dink'){D7.run++;dailyAdd(D7.run,true)}else D7.run=0}
 if(T==='sp2'&&special)dailyAdd(1)});
onHook('point',(w,why)=>{if(autoP||drill)return;const T=dailyTask().id,mine=B.last===0;
 if(T==='rally12')dailyAdd(B.hits,true);
 if(T==='serve5'&&D7.pendServe){if(w===1&&mine&&B.hits===1)D7.run=0;else{D7.run++;dailyAdd(D7.run,true)}D7.pendServe=false}
 if(T==='dink8'&&w===1&&mine&&D7.last.kind==='dink')D7.run=0;
 if(w===0&&mine&&T==='volley3'&&(D7.last.n==='volley'||D7.last.n==='bvolley'))dailyAdd(1);
 if(w===0&&mine&&T==='smash3'&&D7.last.kind==='smash')dailyAdd(1)});
onHook('over',w=>{if(autoP)return;const T=dailyTask().id;
 if(w===0&&T==='win3'&&score[1]<=3)dailyAdd(1);
 if(w===0&&T==='winmid'&&diff!=='easy')dailyAdd(1);
 if(D7.justDone){$('over').querySelector('.panel').querySelector('#oSub').insertAdjacentHTML('afterend',`<div class="dDone">✓ ${D7.justDone.replace(/[<>&]/g,'')}</div>`);D7.justDone=false}});
onHook('drill',(id,st)=>{document.querySelectorAll('#dres .dDone').forEach(x=>x.remove());if(dailyTask().id==='drop2'&&id==='drop'&&st>=2)dailyAdd(1);if(D7.justDone){$('drM').insertAdjacentHTML('afterend',`<div class="dDone">✓ ${D7.justDone}</div>`);D7.justDone=false}});

// ---- giao diện: nút ở trang chủ, bảng thử thách, dòng tiến độ trong trận ----
document.head.insertAdjacentHTML('beforeend',`<style>
.dDone{background:#7e22ce;color:#fff;border:3px solid var(--ink);border-radius:14px;padding:8px 12px;font-weight:700;font-size:14px;text-align:center}
.dtag{position:absolute;right:calc(62px + var(--sr));top:calc(92px + var(--st));z-index:4;background:#7e22ce;color:#fff;font-size:13px;font-weight:700;border-radius:999px;padding:4px 12px;border:2px solid #fff;pointer-events:none}
.dhd{display:flex;justify-content:space-between;font-size:12px;font-weight:700;color:#7e22ce}
.dtt{font:800 24px/1.1 "Baloo 2";text-align:center}
.dbar{height:16px;border:2px solid var(--ink);border-radius:9px;background:#e2e8f0;overflow:hidden}.dbar i{display:block;height:100%;background:#22c55e}
.dft{display:flex;justify-content:space-between;font-size:14px;font-weight:700}
.mode.daily{border-color:#7e22ce;box-shadow:inset 0 0 0 2px #7e22ce}.mode.daily.ok{background:#f3e8ff}
</style>`);
$('hud').insertAdjacentHTML('beforeend','<div class="dtag" id="dailyTag" hidden></div>');
$('over').insertAdjacentHTML('afterend',`<div class="ov" id="dsh" hidden><div class="panel">
 <div class="dhd"><span id="dshD"></span><span id="dshS"></span></div>
 <div class="dtt" id="dshT"></div><div class="muted" id="dshN" style="text-align:center"></div>
 <div class="dbar"><i id="dshB"></i></div>
 <div class="dft"><span id="dshP"></span><span id="dshR"></span></div>
 <div class="muted" style="font-size:12px;text-align:center">Nhiệm vụ đổi lúc 0 giờ. Làm đủ 7 ngày liền được thêm 1 vật phẩm.</div>
 <button class="ybtn" id="dshGo">Chơi ngay</button><button id="dshX">Đóng</button></div></div>`);
{const b=[...document.querySelectorAll('#home .mode')].find(x=>x.textContent.startsWith('Thử thách ngày'));b.id='bDaily';b.disabled=false;b.classList.add('daily');b.onclick=openDaily}
$('dshX').onclick=()=>{$('dsh').hidden=true};
function renderDailyHome(){const s=dailyState(),T=dailyTask(),b=$('bDaily');b.classList.toggle('ok',s.done);
 const sh=T.t.length>22?T.t.slice(0,21)+'…':T.t;b.innerHTML='Thử thách ngày<small>'+(s.done?'✓ Xong hôm nay':sh+(T.n>1?' · '+s.prog+'/'+T.n:''))+'</small>'}
function openDaily(){const s=dailyState(),T=dailyTask(),st=liveStreak(s);
 const [y,m,d]=s.day.split('-');$('dshD').textContent='THỬ THÁCH HÔM NAY · '+(+d)+'/'+(+m);$('dshS').textContent=st?'🔥 '+st+' ngày liền':'';
 $('dshT').textContent=T.t;$('dshN').textContent=T.note;$('dshB').style.width=(s.prog/T.n*100)+'%';
 $('dshP').textContent=s.done?'✓ Đã xong':T.n>1?s.prog+' / '+T.n:'Chưa xong';$('dshR').textContent='Thưởng ★ '+DREWARD;
 $('dshGo').hidden=s.done;$('dshGo').onclick=()=>{$('dsh').hidden=true;
  if(T.go==='drop'){show('prac');openSheet('drop');return}
  restoreFromTour();if(T.go==='mid'&&diff==='easy'){diff='mid';rules='std'}autoP=false;startMatch()};
 $('dsh').hidden=false}
{const f=show;show=function(id){f(id);if(id==='home')renderDailyHome()}}
if(!HASH.startsWith('#test'))renderDailyHome();
window.__pik.daily={state:dailyState,task:dailyTask,add:dailyAdd,DAILY};

// ================= ĐỢT 2 · BƯỚC 7b: PHÒNG CHƠI 2 MÁY (phần 1: phòng chờ, kết nối) =================
// Dùng kênh "room" của trang chơi thử: mỗi phòng là một tên "pik-<mã 4 số>". Chỉ dùng presence (ai mở link cũng gửi được).
// Thử trên máy không có claude.ai: thêm "mplocal" vào đuôi # để dùng BroadcastChannel giữa các tab.
const MP_LINK='https://claude.ai/artifact/1n27nxGbnWAE1RUtV34Gti';
const MP={room:null,api:null,code:'',role:'',ready:false,peers:[],rtt:null,ping:0,wave:0,unsub:[],status:''};
function bcRoom(name){ // giả lập room cho kiểm thử cục bộ
 const bc=new BroadcastChannel('pikmp-'+name),me='p'+Math.random().toString(36).slice(2,8);let pres={},others={},fns=[];
 const fire=()=>{const list=[{peer:me,isMe:true,presence:pres},...Object.entries(others).map(([peer,p])=>({peer,isMe:false,presence:p}))];fns.forEach(f=>f({peers:list}))};
 bc.onmessage=e=>{const d=e.data;if(d.bye)delete others[d.peer];else others[d.peer]=d.p;if(d.hello)bc.postMessage({peer:me,p:pres});fire()};
 bc.postMessage({peer:me,p:pres,hello:1});
 return{name,presence(p){for(const k in p){if(p[k]===null)delete pres[k];else pres[k]=p[k]}bc.postMessage({peer:me,p:pres});setTimeout(fire);return Promise.resolve()},
  onPeers(f){fns.push(f);setTimeout(fire);return()=>{}},leave(){bc.postMessage({peer:me,bye:1});bc.close();return Promise.resolve()},connected:()=>true}}
// Ngoài claude.ai (trang web riêng, sau này là app): hai máy nối thẳng bằng WebRTC qua PeerJS, không cần tài khoản.
// Chủ phòng giữ mã "pikgame-pik-<mã>" trên máy chủ giới thiệu của PeerJS; người vào nối thẳng tới mã đó.
const IN_CLAUDE=!!(window.claude&&window.claude.use);
let PJ=null;
function loadPeerJs(){if(PJ)return PJ;PJ=new Promise((res,rej)=>{if(window.Peer)return res();const sc=document.createElement('script');
 sc.src=HASH.includes('pjlocal')?'/pj/peerjs.min.js':'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';sc.onload=()=>res();sc.onerror=()=>{PJ=null;rej({code:'nolib'})};document.head.append(sc)});return PJ}
async function peerRoom(name,role){
 await loadPeerJs();
 const opts=HASH.includes('pjlocal')?{host:location.hostname,port:9000,path:'/'}:{},id='pikgame-'+name;
 const peer=role==='host'?new window.Peer(id,opts):new window.Peer(undefined,opts);
 await new Promise((res,rej)=>{peer.on('open',res);peer.on('error',e=>rej({code:e.type==='unavailable-id'?'taken':e.type||'error'}));setTimeout(()=>rej({code:'timeout'}),12000)});
 let pres={};const conns=new Map(),others={},fns=[],me=peer.id;
 const fire=()=>{const list=[{peer:me,isMe:true,presence:pres},...Object.entries(others).map(([p,v])=>({peer:p,isMe:false,presence:v}))];fns.forEach(f=>f({peers:list}))};
 const attach=c=>{c.on('open',()=>{conns.set(c.peer,c);c.send({p:pres});fire()});c.on('data',d=>{if(d&&typeof d==='object'&&d.p&&typeof d.p==='object'){others[c.peer]=d.p;fire()}});
  c.on('close',()=>{conns.delete(c.peer);delete others[c.peer];fire()});c.on('error',()=>{})};
 if(role==='host')peer.on('connection',attach);
 else{const c=peer.connect(id,{serialization:'json'});attach(c);
  await new Promise((res,rej)=>{c.on('open',res);peer.on('error',e=>rej({code:e.type==='peer-unavailable'?'nohost':e.type||'error'}));setTimeout(()=>rej({code:'nohost'}),12000)}).catch(e=>{peer.destroy();throw e})}
 return{name,presence(p){for(const k in p){if(p[k]===null)delete pres[k];else pres[k]=p[k]}for(const c of conns.values()){try{c.send({p:pres})}catch(e){}}setTimeout(fire);return Promise.resolve()},
  onPeers(f){fns.push(f);setTimeout(fire);return()=>{}},leave(){peer.destroy();return Promise.resolve()},connected:()=>!peer.destroyed}}
async function mpApi(){if(MP.api!==null)return MP.api;
 if(HASH.includes('mplocal'))return MP.api={join:async n=>bcRoom(n)};
 if(!IN_CLAUDE)return MP.api={join:(n,role)=>peerRoom(n,role)};
 try{MP.api=await Promise.race([window.claude.use('room'),new Promise(r=>setTimeout(()=>r(null),8000))])}catch(e){MP.api=null}
 return MP.api}
const mpLink=c=>IN_CLAUDE?MP_LINK+'#pik-'+c:location.origin+location.pathname+'#pik-'+c;
const mpCodeOk=c=>/^\d{4}$/.test(c);
async function mpJoin(code,role){
 await mpLeave();MP.code=code;MP.role=role;MP.ready=role==='host';MP.status='Đang kết nối…';renderMp();
 const api=await mpApi();
 if(!api){MP.status='Phòng chơi chỉ dùng được khi mở link chơi thử trên claude.ai và đã đăng nhập.';MP.code='';renderMp();return}
 try{MP.room=await api.join('pik-'+code,role)}catch(e){const c=e&&e.code;
  if(c==='taken'&&role==='host'&&(MP.retry=(MP.retry||0)+1)<4)return mpJoin(String(1000+Math.floor(Math.random()*9000)),'host');
  MP.status=c==='nohost'?'Không tìm thấy phòng '+code+'. Kiểm tra lại mã, hoặc chủ phòng chưa mở phòng.':c==='nolib'||c==='network'||c==='server-error'||c==='timeout'?'Không nối được mạng phòng chơi. Kiểm tra mạng rồi thử lại.':'Không vào được phòng ('+(c||'lỗi')+'). Thử lại sau.';
  MP.code='';MP.sig='';renderMp();return}
 MP.retry=0;
 MP.status='';mpPresence();
 MP.unsub.push(MP.room.onPeers(ch=>{MP.peers=ch.peers.filter(p=>p.presence&&p.presence.app==='pik');mpOnPeers();renderMp()},e=>{MP.status='Mất kết nối phòng ('+e.code+').';renderMp()}));
 clearInterval(MP.tick);MP.tick=setInterval(()=>{if(MP.room){MP.ping=Date.now();mpPresence()}},1000);
 renderMp()}
async function mpLeave(){clearInterval(MP.tick);MP.unsub.forEach(f=>{try{f()}catch(e){}});MP.unsub=[];if(MP.room){try{await MP.room.leave()}catch(e){}}MP.room=null;MP.peers=[];MP.rtt=null;MP.pongFor=null}
function mpPresence(){if(!MP.room)return;
 MP.room.presence({app:'pik',v:1,role:MP.role,name:myName().slice(0,14),ch:pick.me,ready:MP.ready,ping:MP.ping||0,pong:MP.pongFor||0,wave:MP.wave}).catch(()=>{})}
function mpOther(){return MP.peers.find(p=>!p.isMe)}
function mpOnPeers(){const o=mpOther();if(!o)return;const pr=o.presence;
 // đo độ trễ: mình gửi ping (giờ của mình), máy kia trả lại đúng số đó trong pong
 if(pr.pong&&pr.pong===MP.ping&&MP.lastPong!==pr.pong){MP.lastPong=pr.pong;const r=Date.now()-pr.pong;MP.rtt=MP.rtt==null?r:Math.round(MP.rtt*.6+r*.4)}
 if(pr.ping&&pr.ping!==MP.pongFor){MP.pongFor=pr.ping;mpPresence()}
 if(pr.wave&&pr.wave!==MP.seenWave){if(MP.seenWave!==undefined)mpWaveFx(pr.name);MP.seenWave=pr.wave}}
function mpWaveFx(n){const el=$('mpWaveFx');el.textContent='👋 '+String(n||'Bạn').slice(0,14)+' vẫy tay';el.hidden=false;clearTimeout(MP.wt);MP.wt=setTimeout(()=>el.hidden=true,1500)}

document.head.insertAdjacentHTML('beforeend',`<style>
.mpbox{background:#fff;border:3px solid var(--ink);border-radius:18px;padding:14px}
.mpcode{font:800 52px/1 "Baloo 2";letter-spacing:8px;text-align:center;margin:6px 0}
.mplink{font-size:12px;background:#f1f5f9;border-radius:10px;padding:8px;text-align:center;word-break:break-all;user-select:all}
.mpwho{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:2px solid var(--line)}.mpwho:first-of-type{border-top:0}
.mpwho img{width:44px;height:44px}.mpwho b{flex:1;font-size:16px}.mpwho .r{font-size:13px;font-weight:800;color:#16a34a}.mpwho .w{color:var(--mut)}
.mpwho .dots{width:44px;height:44px;border-radius:50%;border:3px dashed #94a3b8}
.mpin{display:flex;gap:8px;justify-content:center}.mpin input{width:100%;max-width:220px;height:60px;border:3px solid var(--ink);border-radius:14px;text-align:center;font:800 34px "Baloo 2";letter-spacing:10px}
.mpnet{text-align:center;font-size:14px;font-weight:700}.mpnet i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px;background:#94a3b8}
.mpnet.good i{background:#22c55e}.mpnet.mid i{background:#f59e0b}.mpnet.bad i{background:#dc2626}
#mp .cta:disabled{opacity:.45;background:#e2e8f0}
.mpst{text-align:center;font-size:14px;font-weight:600;color:#b45309}
.mpwave{position:fixed;left:50%;top:30%;transform:translateX(-50%);z-index:9;background:var(--ink);color:#fff;font:800 24px "Baloo 2";padding:12px 22px;border-radius:999px}
</style>`);
$('home').insertAdjacentHTML('afterend',`<section class="scr" id="mp" hidden><div class="col">
 <div class="top"><button class="rnd" id="mpBack" aria-label="Quay lại"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><div class="ttl">Tạo phòng chơi</div></div>
 <div class="seg" role="radiogroup" id="mpTabs"><button role="radio" data-k="host">Tạo phòng<small>Nhận mã gửi bạn</small></button><button role="radio" data-k="join">Vào phòng<small>Có mã hoặc link</small></button></div>
 <div id="mpBody" style="display:flex;flex-direction:column;gap:12px"></div>
 <div class="grow"></div>
 <div class="muted" id="mpFoot" style="font-size:12px;text-align:center"></div>
</div></section>`);
document.body.insertAdjacentHTML('beforeend','<div class="mpwave" id="mpWaveFx" hidden></div>');
SCR.push('mp');MP.tab='host';$('mpFoot').textContent=IN_CLAUDE?'Bản thử trên claude.ai: mỗi người cần đăng nhập Claude và được chia sẻ link. Mỗi lần có bản mới, phòng đang mở sẽ bị xóa.':'Hai máy nối thẳng với nhau qua mạng, không cần tài khoản. Một số mạng 4G hoặc wifi công ty có thể chặn, khi đó thử đổi mạng.';
$('mpBack').onclick=async()=>{await mpLeave();MP.code='';MP.status='';show('home')};
$('mpTabs').querySelectorAll('button').forEach(b=>b.onclick=async()=>{if(MP.tab===b.dataset.k)return;await mpLeave();MP.code='';MP.status='';MP.tab=b.dataset.k;renderMp()});
{const b=[...document.querySelectorAll('#home .mode')].find(x=>x.textContent.startsWith('Online'));b.id='bMp';b.disabled=false;b.classList.add('new');b.innerHTML='Tạo phòng chơi<small>Gửi mã, đánh với bạn</small>';b.onclick=()=>{MP.sig='';show('mp');renderMp()}}
function mpWho(pr,me,role){const ch=CH[pr.ch]?pr.ch:'moon';const d=document.createElement('div');d.className='mpwho';
 d.innerHTML=`<img class="av" alt=""><b></b><span class="r"></span>`;d.querySelector('img').src=IMG(ch);
 d.querySelector('b').textContent=String(pr.name||'Người chơi').slice(0,14)+' · '+CH[ch].name+(me?' (bạn)':'');
 const r=d.querySelector('.r');r.textContent=role==='host'?'Chủ phòng':pr.ready?'✓ Sẵn sàng':'Chưa sẵn sàng';if(role!=='host'&&!pr.ready)r.className='r w';return d}
function mpNet(){const net=$('mpNet');if(!net)return;const o=mpOther();
 if(o&&MP.rtt!=null){net.className='mpnet '+(MP.rtt<150?'good':MP.rtt<300?'mid':'bad');net.querySelector('span').textContent='Kết nối '+(MP.rtt<150?'tốt':MP.rtt<300?'tạm':'chậm')+' · '+MP.rtt+' ms (đi và về)'}
 else{net.className='mpnet';net.querySelector('span').textContent=o?'Đang đo kết nối…':'Chưa có ai để đo kết nối'}}
function renderMp(){if($('mp').hidden)return;
 // chỉ vẽ lại khi có gì đổi, để nút không bị thay giữa lúc đang bấm
 const sig=JSON.stringify([MP.tab,MP.code,MP.role,MP.ready,MP.status,!!MP.room,MP.peers.map(p=>[p.isMe,p.presence.role,p.presence.name,p.presence.ch,p.presence.ready]),!!mpOther()]);
 if(sig===MP.sig){mpNet();return}MP.sig=sig;
 $('mpTabs').querySelectorAll('button').forEach(b=>b.setAttribute('aria-checked',b.dataset.k===MP.tab));
 const B=$('mpBody');B.innerHTML='';const add=h=>{B.insertAdjacentHTML('beforeend',h);return B.lastElementChild};
 if(MP.status)add('<div class="mpst"></div>').textContent=MP.status;
 if(!MP.room){
  if(MP.tab==='host'){add('<div class="muted" style="text-align:center">Tạo phòng để nhận mã 4 số và link mời gửi qua Zalo.</div>');
   const b=add('<button class="cta">Tạo phòng</button>');b.onclick=()=>mpJoin(String(1000+Math.floor(Math.random()*9000)),'host')}
  else{add('<div class="lbl" style="text-align:center">Nhập mã phòng</div>');const w=add('<div class="mpin"><input id="mpCodeIn" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="____"></div>');
   const inp=w.querySelector('input');inp.value=MP.typed||'';inp.oninput=()=>{inp.value=inp.value.replace(/\D/g,'').slice(0,4);MP.typed=inp.value;go.disabled=!mpCodeOk(inp.value)};
   const go=add('<button class="cta">Vào phòng</button>');go.disabled=!mpCodeOk(inp.value);go.onclick=()=>{if(mpCodeOk(inp.value))mpJoin(inp.value,'guest')};
   add('<div class="muted" style="text-align:center;font-size:13px">Bấm link mời thì vào thẳng phòng, không cần gõ mã.</div>')}
  return}
 const link=mpLink(MP.code);
 const bx=add(`<div class="mpbox"><div class="lbl">Mã phòng</div><div class="mpcode"></div><div class="mplink"></div></div>`);bx.querySelector('.mpcode').textContent=MP.code;bx.querySelector('.mplink').textContent=link;
 if(MP.role==='host'){const c=add('<button class="cta">Gửi link mời</button>');c.onclick=async()=>{try{await navigator.clipboard.writeText('Vào đánh pickleball với mình! Mã phòng '+MP.code+': '+link);c.innerHTML='<span>Đã chép link</span><small>Dán vào Zalo để gửi bạn</small>'}catch(e){c.innerHTML='<span>Không chép được</span><small>Giữ ngón tay lên link ở trên để chép</small>'}}}
 const lst=add('<div class="mpbox"><div class="lbl">Trong phòng</div></div>');
 const me=MP.peers.find(p=>p.isMe),o=mpOther();
 const host=MP.peers.find(p=>p.presence.role==='host'),guest=MP.peers.find(p=>p.presence.role==='guest');
 const order=[host,guest].filter(Boolean);
 for(const p of order)lst.append(mpWho(p.presence,p.isMe,p.presence.role));
 if(order.length<2){const d=document.createElement('div');d.className='mpwho';d.innerHTML=`<div class="dots"></div><b class="w" style="color:#94a3b8">${MP.role==='host'?'Đang chờ bạn…':'Đang chờ chủ phòng…'}</b>`;lst.append(d)}
 if(MP.peers.length>2)add('<div class="mpst">Phòng đang có hơn 2 người. Trận chỉ dành cho 2 người đầu tiên.</div>');
 add('<div class="mpnet" id="mpNet"><i></i><span></span></div>');mpNet();
 if(o){const w=add('<button>👋 Vẫy tay</button>');w.onclick=()=>{MP.wave=Date.now();mpPresence();w.textContent='👋 Đã vẫy'}}
 if(MP.role==='guest'){const r=add('<button class="cta"></button>');r.innerHTML=MP.ready?'<span>✓ Đã sẵn sàng</span><small>Bấm để bỏ</small>':'<span>Sẵn sàng</span><small>'+CH[pick.me].name+' · đổi nhân vật ở trang chủ</small>';r.onclick=()=>{MP.ready=!MP.ready;mpPresence();renderMp()}}
 else{const ok=o&&o.presence.ready;const s=add('<button class="cta"></button>');s.disabled=!ok;s.innerHTML='<span>Bắt đầu trận</span><small>'+(ok?'Bạn đã sẵn sàng':'Chờ bạn bấm Sẵn sàng')+'</small>';
  s.onclick=()=>{MP.status='Đã kết nối được! Phần trận đấu giữa hai máy có ở bản sau. Bản này để thử vào phòng và đo kết nối.';renderMp()}}
}
// mở link có #pik-1234 thì vào thẳng phòng
{const m=(location.hash||'').match(/pik-(\d{4})/);if(m&&!HASH.startsWith('#test')){MP.tab='join';MP.sig='';show('mp');mpJoin(m[1],HASH.includes('mphost')?'host':'guest')}}
window.__pik.mp=MP;
