
// ================= ĐỢT 2 · BƯỚC 6: ĐÁNH GIẢI =================
const LS={get(k,d){try{const v=store&&store.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{store&&store.setItem(k,JSON.stringify(v))}catch(e){}}};
// Giải 16 tay vợt: vòng bảng (4 bảng × 4 người, đánh vòng tròn, sân Cipu), mọi trận chạm 11, nhất và nhì bảng vào Tứ kết.
// Chặng t.round: 0–2 là 3 lượt vòng bảng, 3–5 là Tứ kết, Bán kết, Chung kết. Đánh lại 1 lần chỉ dùng ở vòng loại trực tiếp.
const TOUR_ROUNDS=[{name:'Vòng bảng · Lượt 1',sh:'Lượt 1',to:11,err:1.25,react:1.18,g:true},{name:'Vòng bảng · Lượt 2',sh:'Lượt 2',to:11,err:1.2,react:1.15,g:true},{name:'Vòng bảng · Lượt 3',sh:'Lượt 3',to:11,err:1.15,react:1.12,g:true},
 {name:'Tứ kết',to:11,err:1.1,react:1.06},{name:'Bán kết',to:11,err:1,react:1},{name:'Chung kết',to:11,err:.88,react:.9}];
const NG=3; // số lượt vòng bảng
const TOUR_LV={easy:{name:'Giải Dễ',cup:'Cúp đồng',ic:'🥉',stars:5},mid:{name:'Giải Vừa',cup:'Cúp bạc',ic:'🥈',stars:10},hard:{name:'Giải Khó',cup:'Cúp vàng',ic:'🥇',stars:15}};
const COURTS=Object.fromEntries(Object.entries(COURTS_INFO).map(([k,v])=>[k,v.name]));
const TOUR_COURT=['ciputra','ciputra','ciputra','park','lantern','hall']; // Vòng bảng ở Cipu, Tứ kết Công viên, Bán kết Phố đèn lồng, Chung kết Nhà thi đấu
const GN=['A','B','C','D'];
const GDAY=[[[0,1],[2,3]],[[0,2],[1,3]],[[0,3],[1,2]]]; // lịch vòng tròn trong bảng (vị trí 0 là hạt giống đầu bảng)
const BOTNAMES=['Khoa','Vy','Bảo','Linh','Nam','Thảo','Quân','Mai','Tú','Hà','Phong','Ngân','Đức','Trâm','Huy','Yến'];
const RARE={id:'vot-vang',name:'Vợt vàng'};
const T2={pending:false,playing:false,lvl:LS.get('pik_tour_lvl','mid'),saved:null};
let tours=LS.get('pik_tour',{}),cups=LS.get('pik_cups',{easy:0,mid:0,hard:0}),wallet=LS.get('pik_wallet',0),items=LS.get('pik_items',[]);
const saveTours=()=>LS.set('pik_tour',tours);
const rnd=n=>Math.floor(Math.random()*n),shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const DIFF0=JSON.parse(JSON.stringify(DIFF));

// ---- khuôn giải: slots 0–15 (bảng A là 0–3, người chơi ô 0), pw = sức mạnh ẩn để mô phỏng trận máy với máy ----
// gres: các trận vòng bảng {a,b,sa,sb,w,d}; ko[r] = danh sách ô còn lại theo thứ tự sơ đồ ở vòng loại r; res[r] = các trận vòng loại r.
function newTour(lvl){
 const all=Object.keys(CH),names=shuffle(BOTNAMES.slice());
 // bảng của người chơi: 3 nhân vật khác nhau, đối thủ mạnh dần qua 3 lượt
 const mine=shuffle(all.filter(k=>k!==pick.me)).slice(0,3).sort((a,b)=>CH[a].h-CH[b].h);
 while(mine.length<3)mine.push(all[rnd(all.length)]);
 const slots=[{me:true,pw:.5}];
 for(let i=1;i<16;i++){
  let ch;if(i<4)ch=mine[i-1];else{const g=Math.floor(i/4)*4,used=slots.slice(g,i).map(s=>s.ch),free=all.filter(k=>!used.includes(k));ch=free.length?free[rnd(free.length)]:all[rnd(all.length)]}
  slots.push({name:names[i-1],ch,pw:i<4?.3+.12*i+Math.random()*.1:.3+Math.random()*.5});
 }
 return{lvl,size:16,groups:true,slots,round:0,retry:1,gres:[],ko:[],res:[[],[],[]],state:'play',made:Date.now()};
}
function tourOf(lvl){if(!tours[lvl]||!tours[lvl].groups)tours[lvl]=newTour(lvl),saveTours();return tours[lvl]}
const slotName=(t,i)=>t.slots[i].me?myName():t.slots[i].name;
const slotCh=(t,i)=>t.slots[i].me?pick.me:t.slots[i].ch;
const grpOf=i=>Math.floor(i/4);
// ô của đối thủ ở chặng r
function oppSlot(t,r){if(r<NG)return GDAY[r][0][1];const k=t.ko[r-NG];if(!k)return null;const i=k.indexOf(0);return i<0?null:k[i^1]}
function simScore(to){const l=rnd(to-1);return[to,l]}
function simMatch(t,a,b,to){const pa=t.slots[a].pw,pb=t.slots[b].pw,w=Math.random()<.5+(pa-pb)*.6?a:b,[x,y]=simScore(to);return{a,b,w,sa:w===a?x:y,sb:w===a?y:x}}
// bảng xếp hạng: thắng nhiều hơn → nếu 2 người bằng nhau thì xét đối đầu → hiệu số điểm → điểm ghi được
function standings(t,g){
 const S=[0,1,2,3].map(j=>({s:g*4+j,w:0,l:0,pf:0,pa:0,n:0}));const by=s=>S[s-g*4];
 for(const m of t.gres)if(grpOf(m.a)===g){const A=by(m.a),B=by(m.b);A.n++;B.n++;A.pf+=m.sa;A.pa+=m.sb;B.pf+=m.sb;B.pa+=m.sa;if(m.w===m.a){A.w++;B.l++}else{B.w++;A.l++}}
 const h2h=(x,y)=>{const m=t.gres.find(m=>(m.a===x&&m.b===y)||(m.a===y&&m.b===x));return m?(m.w===x?-1:1):0};
 const tie=s=>S.filter(o=>o.w===s.w).length;
 return S.sort((x,y)=>y.w-x.w||(tie(x)===2?h2h(x.s,y.s):0)||(y.pf-y.pa)-(x.pf-x.pa)||y.pf-x.pf||x.s-y.s);
}
// sau trận của người chơi ở lượt d: mô phỏng các trận còn lại của lượt đó ở cả 4 bảng
function simGroupDay(t,d){for(let g=0;g<4;g++)for(const[x,y]of GDAY[d]){const a=g*4+x,b=g*4+y;if(a===0)continue;const m=simMatch(t,a,b,TOUR_ROUNDS[d].to);m.d=d;t.gres.push(m)}}
// hết vòng bảng: Tứ kết nhất A–nhì B, nhất C–nhì D (nửa trên), nhất B–nhì A, nhất D–nhì C (nửa dưới); hai người cùng bảng chỉ gặp lại ở Chung kết
function makeKO(t){const st=[0,1,2,3].map(g=>standings(t,g).map(o=>o.s));t.ko=[[st[0][0],st[1][1],st[2][0],st[3][1],st[1][0],st[0][1],st[3][0],st[2][1]]]}
// sau khi người chơi thắng vòng loại r (0..2): tính các trận máy với máy cùng vòng, lập danh sách vòng sau
function simRound(t,r){const k=t.ko[r],to=TOUR_ROUNDS[NG+r].to,nx=[];
 for(let i=0;i<k.length;i+=2){if(k[i]===0||k[i+1]===0){nx.push(0);continue}const m=simMatch(t,k[i],k[i+1],to);t.res[r].push(m);nx.push(m.w)}
 if(nx.length>1)t.ko[r+1]=nx}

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
 $('tourTag').innerHTML=(R.sh?'<span class="tl">'+R.name.slice(0,-R.sh.length)+'</span>'+R.sh:R.name)+' · chạm '+R.to; // màn ngang chỉ hiện "Lượt 2 · chạm 11" cho vừa bảng tỷ số
});
const tblMini=(t,g)=>standings(t,g).map((o,i)=>`<div class="${i<2?'up':''}${t.slots[o.s].me?' you':''}">${i+1}. ${slotName(t,o.s)} ${o.w}–${o.l}</div>`).join('');
onHook('over',w=>{
 const box=$('tourOver'),def=[$('bAgain'),$('bChange')];
 if(!T2.playing){box.hidden=true;def.forEach(b=>b.hidden=false);return}
 def.forEach(b=>b.hidden=true);box.hidden=false;box.innerHTML='';
 const t=tourOf(T2.lvl),r=t.round,R=TOUR_ROUNDS[r],o=oppSlot(t,r),L=TOUR_LV[t.lvl],won=w===0;
 $('oSub').textContent=R.name+' · '+L.name+' · '+slotName(t,o)+' · '+CH[slotCh(t,o)].name;
 const btn=(txt,cls,fn)=>{const b=document.createElement('button');b.textContent=txt;if(cls)b.className=cls;b.onclick=fn;box.append(b);return b};
 const vsTxt=(s,to)=>`Gặp <b>${slotName(t,s)}</b> · ${CH[slotCh(t,s)].name} · chạm ${to} điểm`;
 if(R.g){ // vòng bảng: thắng hay thua đều sang lượt sau, không đánh lại
  t.gres.push({a:0,b:o,w:won?0:o,sa:score[0],sb:score[1],d:r});simGroupDay(t,r);t.round++;
  if(t.round<NG){
   $('oT').textContent=(won?'Thắng ':'Thua ')+R.sh;
   box.insertAdjacentHTML('beforeend',`<div class="tmini">${tblMini(t,0)}</div><div class="trw">${won?'':'Vòng bảng không đánh lại, vẫn còn cơ hội vào Tứ kết. '}${vsTxt(oppSlot(t,t.round),TOUR_ROUNDS[t.round].to)}</div>`);
   btn('Vòng bảng · '+TOUR_ROUNDS[t.round].sh,'ybtn',()=>tourPlay());btn('Về sơ đồ giải','',()=>toTour());
  }else{
   makeKO(t);const st=standings(t,0),pos=st.findIndex(x=>x.s===0);
   if(pos<2){const N=TOUR_ROUNDS[NG];
    $('oT').textContent=(pos===0?'Nhất':'Nhì')+' bảng A!';
    box.insertAdjacentHTML('beforeend',`<div class="tmini">${tblMini(t,0)}</div><div class="trw">Vào Tứ kết. ${vsTxt(oppSlot(t,NG),N.to)}</div>`);
    btn('Vào Tứ kết','ybtn',()=>tourPlay());btn('Về sơ đồ giải','',()=>toTour());
   }else{
    t.state='out';$('oT').textContent='Dừng ở vòng bảng';
    box.insertAdjacentHTML('beforeend',`<div class="tmini">${tblMini(t,0)}</div><div class="trw">Xếp thứ ${pos+1} bảng A, chỉ nhất và nhì bảng vào Tứ kết.</div>`);
    btn('Giải mới','ybtn',()=>{tours[t.lvl]=newTour(t.lvl);saveTours();toTour()});btn('Về sơ đồ giải','',()=>toTour());
   }
  }
  saveTours();return;
 }
 const k=r-NG;
 t.res[k]=t.res[k].filter(m=>m.a!==0);t.res[k].unshift({a:0,b:o,w:won?0:o,sa:score[0],sb:score[1]});
 if(won&&k===2){
  t.state='champ';cups[t.lvl]=(cups[t.lvl]||0)+1;wallet+=L.stars;LS.set('pik_cups',cups);LS.set('pik_wallet',wallet);
  let extra='';if(t.lvl==='hard'&&!items.includes(RARE.id)){items.push(RARE.id);LS.set('pik_items',items);extra='<br>Vật phẩm hiếm: <b>'+RARE.name+'</b> (dùng ở Tủ đồ, bước 8)'}
  $('oT').textContent='Vô địch!';
  box.insertAdjacentHTML('beforeend',`<div class="tcup">${L.ic}</div><div class="trw">${L.cup} · ${L.name}<br>Thưởng: <b>★ ${L.stars}</b> vào ví sao (đang có ★ ${wallet})${extra}</div>`);
  if(t.lvl!=='hard')btn('Thử '+TOUR_LV[t.lvl==='easy'?'mid':'hard'].name,'ybtn',()=>{T2.lvl=t.lvl==='easy'?'mid':'hard';LS.set('pik_tour_lvl',T2.lvl);toTour()});
  btn('Về sơ đồ giải','',()=>toTour());
 }else if(won){
  simRound(t,k);t.round++;const N=TOUR_ROUNDS[t.round];
  $('oT').textContent='Vào '+N.name+'!';
  box.insertAdjacentHTML('beforeend',`<div class="trw">${vsTxt(oppSlot(t,t.round),N.to)}</div>`);
  btn('Vòng tiếp: '+N.name,'ybtn',()=>tourPlay());btn('Về sơ đồ giải','',()=>toTour());
 }else if(t.retry>0){
  t.retry--;t.res[k].shift();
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
.trow .o{font:800 18px/1.15 "Baloo 2";display:flex;flex-wrap:wrap;gap:0 6px;align-items:baseline}.trow .o b{font-weight:800}.trow .o .ch{color:#3b5b8c}.trow .o span{color:var(--mut)}
.tsec{font:800 13px "Be Vietnam Pro";text-transform:uppercase;letter-spacing:.5px;color:var(--mut);margin:6px 0 8px}
.gtab{background:#fff;border:3px solid var(--ink);border-radius:16px;overflow:hidden;margin-bottom:14px}
.gtab .gh,.gtab .gr{display:grid;grid-template-columns:18px 30px 1fr 44px 40px;align-items:center;gap:6px;padding:4px 10px}
.gtab .gh{grid-template-columns:1fr 44px 40px;background:var(--ink);color:#fff;font:800 13px "Be Vietnam Pro";padding:5px 10px}
.gtab .gh span+span,.gtab .gr span{text-align:center}.gtab .gr+.gr{border-top:1px solid #e3e8f1}
.gtab .gr i{font-style:normal;font-weight:700;color:var(--mut);font-size:13px}.gtab .gr span{font-weight:700;font-size:14px}
.gtab .gr img{width:28px;height:28px;border-radius:8px;object-fit:cover;object-position:50% 8%;border:1.5px solid var(--ink);display:block}
.gtab .gr b{font-size:15px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.gtab .gr b small{font-weight:600;color:var(--mut);font-size:12px;margin-left:6px}
.gtab .gr.up{background:#ecfdf3}.gtab .gr.you b{color:#1d4ed8}
.gmore{margin:14px 0 4px}.gmore summary{font-weight:700;cursor:pointer;margin-bottom:10px}
.tmini{text-align:center;font-size:14px;font-weight:600;line-height:1.5}.tmini .up{color:#15803d}.tmini .you{font-weight:800}.trow .c{font-size:12px;color:var(--mut);font-weight:600}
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
$('tBack').onclick=()=>goBack('home');
SCR.push('tour');
{const b=[...document.querySelectorAll('#home .mode')].find(x=>x.textContent.startsWith('Đánh giải'));b.id='bTour';b.disabled=false;b.classList.add('new');b.onclick=()=>show('tour')}
$('hMe').insertAdjacentHTML('afterend','<div class="hcups" id="hCups"></div>');
{const f=show;show=function(id){f(id);if(id==='tour'&&!$('tour').hidden)renderTour();if(id==='tour')for(const x of SCR)if(x!=='tour')$(x).hidden=true;if(id==='home')renderTourHome()}}
function renderTourHome(){
 $('hCups').innerHTML=['easy','mid','hard'].filter(k=>cups[k]).map(k=>`<span title="${TOUR_LV[k].cup}">${TOUR_LV[k].ic}${cups[k]>1?'<i>'+cups[k]+'</i>':''}</span>`).join('');
 const t=tours[T2.lvl];$('bTour').innerHTML='Đánh giải<small>'+(t&&t.groups&&t.state==='play'&&(t.round>0||t.retry<1)?TOUR_ROUNDS[t.round].name+' · '+TOUR_LV[t.lvl].name:'Vòng bảng + 3 vòng · giành cúp')+'</small>'}
// thẻ một trận của người chơi: tên đối thủ và nhân vật cùng cỡ chữ, cách nhau dấu chấm
function tRow(t,r,res,cls,right){
 const R=TOUR_ROUNDS[r],o=res?res.b:oppSlot(t,r),known=o!=null&&(r<=t.round||t.state!=='play');
 const who=known?`<b>${slotName(t,o)}</b><span>·</span><b class="ch">${CH[slotCh(t,o)].name}</b>`:'<b class="ch">Chưa rõ</b>';
 const img=known?`<img src="${AV(slotCh(t,o))}" alt="">`:'<img alt="" style="background:#dbe3f0">';
 return `<div class="trow ${cls}">${img}<div class="l"><div class="r">${R.name} · ${R.to} điểm</div><div class="o">${who}</div><div class="c">Sân ${COURTS[TOUR_COURT[r]]}</div></div><div class="s">${right}</div></div>`}
function rowState(t,r,res){if(res&&res.w===0)return['done','✓ '+res.sa+'–'+res.sb];if(res)return['lost','✗ '+res.sa+'–'+res.sb];if(r===t.round&&t.state==='play')return['cur','▶'];return['lock','🔒']}
function gTable(t,g){
 const st=standings(t,g),played=t.gres.some(m=>grpOf(m.a)===g);
 return `<div class="gtab"><div class="gh"><span>Bảng ${GN[g]}</span><span>T–B</span><span>HS</span></div>${st.map((o,i)=>{const d=o.pf-o.pa;return `<div class="gr${i<2&&played?' up':''}${t.slots[o.s].me?' you':''}"><i>${played?i+1:''}</i><img src="${AV(slotCh(t,o.s))}" alt=""><b>${slotName(t,o.s)}<small>${CH[slotCh(t,o.s)].name}</small></b><span>${o.w}–${o.l}</span><span>${d>0?'+':''}${d}</span></div>`}).join('')}</div>`}
function renderTour(){
 const t=tourOf(T2.lvl),L=TOUR_LV[t.lvl];
 $('tLv').innerHTML='';
 for(const k of['easy','mid','hard']){const b=document.createElement('button');b.setAttribute('role','radio');b.setAttribute('aria-checked',k===T2.lvl);
  b.innerHTML=`${DIFF[k].name}<small>${TOUR_LV[k].cup}${cups[k]?' ✓':''}</small>`;b.onclick=()=>{T2.lvl=k;LS.set('pik_tour_lvl',k);renderTour()};$('tLv').append(b)}
 $('tHead').innerHTML=`<div class="ic">${L.ic}</div><b>${L.name}</b><span>Luật chuẩn · 16 tay vợt · 4 bảng · nhất, nhì bảng vào Tứ kết</span>`;
 const p=$('tPath');p.innerHTML='<div class="tsec">Vòng bảng · sân '+COURTS[TOUR_COURT[0]]+'</div>'+gTable(t,0);
 for(let r=0;r<NG;r++){const res=t.gres.find(m=>m.a===0&&m.d===r),[cls,right]=rowState(t,r,res);p.insertAdjacentHTML('beforeend',tRow(t,r,res,cls,right))}
 p.insertAdjacentHTML('beforeend',`<details class="gmore"><summary>Xem bảng B, C, D</summary>${[1,2,3].map(g=>gTable(t,g)).join('')}</details><div class="tsec">Loại trực tiếp</div>`);
 for(let k=0;k<3;k++){const r=NG+k,res=t.res[k].find(m=>m.a===0),[cls,right]=rowState(t,r,res);
  p.insertAdjacentHTML('beforeend',tRow(t,r,res,cls,right));
  const others=t.res[k].filter(m=>m.a!==0);
  if(others.length)p.insertAdjacentHTML('beforeend',`<div class="tsub">Nhánh khác: ${others.map(m=>`${slotName(t,m.w)} thắng ${slotName(t,m.w===m.a?m.b:m.a)} ${Math.max(m.sa,m.sb)}–${Math.min(m.sa,m.sb)}`).join(' · ')}</div>`)}
 const go=$('tGo');
 if(t.state==='play'){const R=TOUR_ROUNDS[t.round],o=oppSlot(t,t.round);go.innerHTML=`<span>Vào trận: ${R.name}</span><small>${myName()} đấu ${slotName(t,o)} · ${CH[slotCh(t,o)].name}</small>`;go.onclick=tourPlay;
  $('tNote').textContent=t.round<NG?'Vòng bảng không đánh lại · Vòng loại trực tiếp được đánh lại 1 lần':t.retry>0?'Còn 1 lần đánh lại':'Hết lượt đánh lại: thua vòng này là dừng giải'}
 else{go.innerHTML=`<span>Giải mới</span><small>${t.state==='champ'?'Bạn đã vô địch '+L.name:'Bốc lại bảng đấu'}</small>`;go.onclick=()=>{tours[t.lvl]=newTour(t.lvl);saveTours();renderTour()};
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
  D7.justDone='Hoàn thành thử thách: '+T.t+' · ★'+DREWARD+extra;dailyTag('✓ '+D7.justDone,3.5,1)}
 else if(T.u)dailyTag(T.u+' '+s.prog+'/'+T.n,2.2);
 LS.set('pik_daily',s)}
function dailyTag(t,sec,done){const el=$('dailyTag');if(!el||$('hud').hidden||NL()<(done?1:2))return;el.textContent=t;el.hidden=false;clearTimeout(D7.tagT);D7.tagT=setTimeout(()=>el.hidden=true,sec*1000)}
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
.dtag{max-width:100%;background:#7e22ce;color:#fff;font-size:12px;font-weight:700;border-radius:999px;padding:2px 10px;border:2px solid #fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dhd{display:flex;justify-content:space-between;font-size:12px;font-weight:700;color:#7e22ce}
.dtt{font:800 24px/1.1 "Baloo 2";text-align:center}
.dbar{height:16px;border:2px solid var(--ink);border-radius:9px;background:#e2e8f0;overflow:hidden}.dbar i{display:block;height:100%;background:#22c55e}
.dft{display:flex;justify-content:space-between;font-size:14px;font-weight:700}
.mode.daily{border-color:#7e22ce;box-shadow:inset 0 0 0 2px #7e22ce}.mode.daily.ok{background:#f3e8ff}
</style>`);
$('notes').insertAdjacentHTML('beforeend','<div class="dtag" id="dailyTag" hidden></div>');
$('over').insertAdjacentHTML('afterend',`<div class="ov" id="dsh" hidden><div class="panel hx"><button class="px" data-c="dshX" aria-label="Đóng"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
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
 const mf=[];bc.onmessage=e=>{const d=e.data;if(d.m){mf.forEach(f=>f(d.m,d.peer));return}if(d.bye)delete others[d.peer];else others[d.peer]=d.p;if(d.hello)bc.postMessage({peer:me,p:pres});fire()};
 bc.postMessage({peer:me,p:pres,hello:1});
 return{name,presence(p){for(const k in p){if(p[k]===null)delete pres[k];else pres[k]=p[k]}bc.postMessage({peer:me,p:pres});setTimeout(fire);return Promise.resolve()},
  onPeers(f){fns.push(f);setTimeout(fire);return()=>{}},leave(){bc.postMessage({peer:me,bye:1});bc.close();return Promise.resolve()},connected:()=>true,
  send(m){bc.postMessage({peer:me,m})},onMsg(f){mf.push(f);return()=>{const i=mf.indexOf(f);if(i>=0)mf.splice(i,1)}}}}
// Ngoài claude.ai (trang web riêng, sau này là app): hai máy nối thẳng bằng WebRTC qua PeerJS, không cần tài khoản.
// Chủ phòng giữ mã "pikgame-pik-<mã>" trên máy chủ giới thiệu của PeerJS; người vào nối thẳng tới mã đó.
// Hai mạng khác nhau (nhất là 4G) cần máy chủ trung chuyển TURN: lấy từ /api/ice (site/_worker.js, Cloudflare TURN).
// Máy chủ TURN miễn phí có sẵn của PeerJS đã chết (13/12/2026) nên không dùng cấu hình mặc định của PeerJS nữa.
const IN_CLAUDE=!!(window.claude&&window.claude.use);
let PJ=null,ICE=null;
function loadPeerJs(){if(PJ)return PJ;PJ=new Promise((res,rej)=>{if(window.Peer)return res();const sc=document.createElement('script');
 sc.src=HASH.includes('pjlocal')?'/pj/peerjs.min.js':'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';sc.onload=()=>res();sc.onerror=()=>{PJ=null;rej({code:'nolib'})};document.head.append(sc)});return PJ}
const ICE_STUN=[{urls:['stun:stun.cloudflare.com:3478','stun:stun.l.google.com:19302']}];
function iceServers(){if(ICE)return ICE;
 ICE=(async()=>{if(HASH.includes('pjlocal')&&!HASH.includes('ice'))return{list:ICE_STUN,turn:false};
  try{const ac=new AbortController(),t=setTimeout(()=>ac.abort(),5000);const r=await fetch('/api/ice',{signal:ac.signal,cache:'no-store'});clearTimeout(t);
   const j=r.ok?await r.json():null;
   if(j&&Array.isArray(j.iceServers)&&j.iceServers.length){
    // bỏ cổng 53: trình duyệt chặn cổng này, để lại chỉ làm chậm việc dò đường
    const list=j.iceServers.map(s=>Object.assign({},s,{urls:[].concat(s.urls).filter(u=>!/:53(\?|$)/.test(u))})).filter(s=>s.urls.length);
    if(!j.turn)ICE=null;return{list,turn:!!j.turn}}}catch(e){}
  ICE=null;return{list:ICE_STUN,turn:false}})();
 return ICE}
async function peerRoom(name,role,say){
 say=say||(()=>{});
 const[,ice]=await Promise.all([loadPeerJs(),iceServers()]);MP.turn=ice.turn;
 const opts=Object.assign(HASH.includes('pjlocal')?{host:location.hostname,port:9000,path:'/'}:{},{config:{iceServers:ice.list}}),id='pikgame-'+name;
 let waiter=null;const wake=(k,e)=>{if(waiter)waiter(k,e)};
 const peer=role==='host'?new window.Peer(id,opts):new window.Peer(undefined,opts);
 peer.on('error',e=>{if(HASH.includes('log'))console.log('MP peer error',e.type);wake('err',e)});
 await new Promise((res,rej)=>{const t=setTimeout(()=>{waiter=null;rej({code:'timeout'})},15000);
  peer.on('open',()=>{clearTimeout(t);waiter=null;res()});
  waiter=(k,e)=>{clearTimeout(t);waiter=null;rej({code:e.type==='unavailable-id'?'taken':e.type||'error'})}}).catch(e=>{peer.destroy();throw e});
 let pres={};const conns=new Map(),others={},fns=[],mf=[],me=peer.id;
 const fire=()=>{const list=[{peer:me,isMe:true,presence:pres},...Object.entries(others).map(([p,v])=>({peer:p,isMe:false,presence:v}))];fns.forEach(f=>f({peers:list}))};
 const attach=c=>{c.on('open',()=>{conns.set(c.peer,c);c.send({p:pres});fire()});c.on('data',d=>{if(d&&typeof d==='object'&&d.m){mf.forEach(f=>f(d.m,c.peer));return}if(d&&typeof d==='object'&&d.p&&typeof d.p==='object'){others[c.peer]=d.p;fire()}});
  c.on('close',()=>{if(conns.get(c.peer)===c){conns.delete(c.peer);delete others[c.peer];fire()}});c.on('error',()=>{})};
 // Mất nối với máy chủ giới thiệu (điện thoại chuyển sang Zalo để gửi mã, khóa màn hình, đổi mạng): tự nối lại giữ nguyên mã phòng.
 // Hai máy đã vào phòng thì vẫn nói chuyện thẳng với nhau, không cần máy chủ này.
 const reconnect=()=>{if(!peer.destroyed&&peer.disconnected){try{peer.reconnect()}catch(e){}}};
 peer.on('disconnected',()=>setTimeout(reconnect,800));
 const onVis=()=>{if(document.visibilityState==='visible')reconnect()};document.addEventListener('visibilitychange',onVis);
 const keep=setInterval(reconnect,5000);
 if(role==='host')peer.on('connection',attach);
 else{
  // Người vào phòng: thử lại nhiều lần trong khoảng 45 giây, vì chủ phòng có thể đang ở Zalo (trình duyệt tạm dừng trang).
  const end=Date.now()+45000;let lastWhy='nohost',tries=0,iceFails=0;
  try{for(;;){tries++;
   const c=peer.connect(id,{serialization:'json',reliable:true});attach(c);
   const why=await new Promise(res=>{let done=false;const fin=k=>{if(done)return;done=true;clearTimeout(t);clearInterval(iv);waiter=null;res(k)};
    const t=setTimeout(()=>fin(c.peerConnection&&/checking|new/.test(c.peerConnection.iceConnectionState)?'ice':'slow'),15000);
    const iv=setInterval(()=>{const pc=c.peerConnection;if(pc){if(pc.iceConnectionState==='failed')fin('ice');else if(pc.iceConnectionState==='checking')say('Đã thấy phòng '+name.slice(4)+', đang nối hai máy với nhau…')}},300);
    c.on('open',()=>fin('ok'));
    waiter=(k,e)=>{if(e&&e.type==='peer-unavailable')fin('nohost');else if(e&&(e.type==='network'||e.type==='server-error'||e.type==='socket-error'||e.type==='socket-closed'))fin('net')}});
   if(HASH.includes('log'))console.log('MP join try',tries,why);
   if(why==='ok')break;
   try{c.close()}catch(e){}
   lastWhy=why;if(why==='ice')iceFails++;
   if(Date.now()>end||iceFails>=2)throw{code:lastWhy==='ice'||lastWhy==='slow'?'ice':lastWhy};
   say(why==='nohost'?'Chưa thấy phòng '+name.slice(4)+'. Đang chờ chủ phòng mở lại game… (lần '+tries+')':why==='net'?'Mạng chập chờn, đang nối lại…':'Hai máy chưa nối được, đang thử lại… (lần '+tries+')');
   reconnect();await new Promise(r=>setTimeout(r,why==='nohost'?2500:1000))}}
  catch(e){clearInterval(keep);document.removeEventListener('visibilitychange',onVis);peer.destroy();throw e}}
 return{name,presence(p){for(const k in p){if(p[k]===null)delete pres[k];else pres[k]=p[k]}for(const c of conns.values()){try{c.send({p:pres})}catch(e){}}setTimeout(fire);return Promise.resolve()},
  // còn nối thẳng với máy kia không (đường truyền mở và chưa hỏng)
  alive:()=>!peer.destroyed&&[...conns.values()].some(c=>c.open&&!(c.peerConnection&&/failed|closed/.test(c.peerConnection.iceConnectionState))),
  onPeers(f){fns.push(f);setTimeout(fire);return()=>{}},leave(){clearInterval(keep);document.removeEventListener('visibilitychange',onVis);peer.destroy();return Promise.resolve()},connected:()=>!peer.destroyed,
  send(m){for(const c of conns.values()){try{c.send({m})}catch(e){}}},onMsg(f){mf.push(f);return()=>{const i=mf.indexOf(f);if(i>=0)mf.splice(i,1)}}}}
async function mpApi(){if(MP.api!==null)return MP.api;
 if(HASH.includes('mplocal'))return MP.api={join:async n=>bcRoom(n)};
 if(!IN_CLAUDE)return MP.api={join:(n,role,say)=>peerRoom(n,role,say)};
 try{MP.api=await Promise.race([window.claude.use('room'),new Promise(r=>setTimeout(()=>r(null),8000))])}catch(e){MP.api=null}
 return MP.api}
const mpLink=c=>IN_CLAUDE?MP_LINK+'#pik-'+c:location.origin+location.pathname+'#pik-'+c;
const mpCodeOk=c=>/^\d{4}$/.test(c);
async function mpJoin(code,role){
 await mpLeave();MP.code=code;MP.role=role;MP.ready=role==='host';MP.status='Đang kết nối…';renderMp();
 const api=await mpApi();
 if(!api){MP.status='Phòng chơi chỉ dùng được khi mở link chơi thử trên claude.ai và đã đăng nhập.';MP.code='';renderMp();return}
 try{MP.room=await api.join('pik-'+code,role,m=>{if(MP.code===code&&!MP.room){MP.status=m;renderMp()}})}catch(e){const c=e&&e.code;
  if(c==='taken'&&role==='host'&&(MP.retry=(MP.retry||0)+1)<4)return mpJoin(String(1000+Math.floor(Math.random()*9000)),'host');
  MP.status=c==='nohost'?'Không tìm thấy phòng '+code+'. Kiểm tra lại mã. Chủ phòng cần mở game và để yên ở màn hình phòng.':c==='ice'?(MP.turn?'Hai máy không nối được với nhau qua mạng. Thử lại, hoặc đổi sang wifi khác.':'Hai máy không nối thẳng được (hay gặp khi một máy dùng 4G). Thử cho cả hai máy dùng chung một wifi.'):c==='nolib'||c==='network'||c==='server-error'||c==='socket-error'||c==='timeout'||c==='net'?'Không nối được mạng phòng chơi. Kiểm tra mạng rồi thử lại.':'Không vào được phòng ('+(c||'lỗi')+'). Thử lại sau.';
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
SCR.push('mp');MP.tab='host';$('mpFoot').textContent=IN_CLAUDE?'Bản thử trên claude.ai: mỗi người cần đăng nhập Claude và được chia sẻ link. Mỗi lần có bản mới, phòng đang mở sẽ bị xóa.':'Hai máy nối thẳng với nhau qua mạng, không cần tài khoản. Nếu vào không được, thử cho hai máy dùng chung một wifi.';
$('mpBack').onclick=async()=>{await mpLeave();MP.code='';MP.status='';goBack('home')};
$('mpTabs').querySelectorAll('button').forEach(b=>b.onclick=async()=>{if(MP.tab===b.dataset.k)return;await mpLeave();MP.code='';MP.status='';MP.tab=b.dataset.k;renderMp()});
{const b=[...document.querySelectorAll('#home .mode')].find(x=>x.textContent.startsWith('Online'));b.id='bMp';b.disabled=false;b.classList.add('new');b.innerHTML='Tạo phòng chơi<small>Gửi mã, đánh với bạn</small>';b.onclick=()=>{MP.sig='';show('mp');renderMp()}}
function mpWho(pr,me,role){const ch=CH[pr.ch]?pr.ch:'moon';const d=document.createElement('div');d.className='mpwho';
 d.innerHTML=`<img class="av" alt=""><b></b><span class="r"></span>`;d.querySelector('img').src=AV(ch);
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
  s.onclick=()=>mpGo()}
 mpRoomInfo(add)
}
// mở link có #pik-1234 thì vào thẳng phòng
{const m=(location.hash||'').match(/pik-(\d{4})/);if(m&&!HASH.startsWith('#test')){MP.tab='join';MP.sig='';show('mp');mpJoin(m[1],HASH.includes('mphost')?'host':'guest')}}
window.__pik.mp=MP;

// ================= ĐỢT 2 · BƯỚC 8: VẬT PHẨM, SAO, TỦ ĐỒ ==========// Danh mục là bảng dữ liệu: thêm món chỉ cần thêm một dòng. t: vot | bong | pk (phụ kiện). st: chỉ số cộng (0.05 = +5%).
// Món tăng chỉ số chỉ nhận bằng sao hoặc mốc; xu (đợt 3) chỉ mua đồ trang trí.
const ITEMS=[
 {id:'vot-go',t:'vot',name:'Vợt gỗ Classic',st:{},price:0,col:'#d8b27a',pat:'wood',desc:'Vợt có sẵn'},
 {id:'vot-song',t:'vot',name:'Vợt Sóng Biển',st:{power:.03},price:15,col:'#38bdf8',pat:'wave'},
 {id:'vot-carbon',t:'vot',name:'Vợt carbon',st:{power:.05},price:20,col:'#334155',pat:'weave'},
 {id:'vot-huong',t:'vot',name:'Vợt Hướng Dương',st:{reach:.03},price:25,col:'#86efac',pat:'sun'},
 {id:'vot-sam',t:'vot',name:'Vợt Sấm Sét',st:{speed:.04},price:30,col:'#4c1d95',pat:'bolt'},
 {id:'vot-nham',t:'vot',name:'Vợt mặt nhám',st:{win:.08},price:25,col:'#0f9d7a',pat:'grid'},
 {id:'vot-vang',t:'vot',name:'Vợt vàng',st:{power:.05,win:.05},how:'Vô địch Giải Khó',col:'#f5b800',pat:'gold',rare:1},
 {id:'bong-sang',t:'bong',name:'Bóng phát sáng',st:{},price:10,col:'#d9ff3d',desc:'Chỉ đổi hình: bóng sáng, vệt sáng theo bóng'},
 {id:'giay-bam',t:'giay',name:'Giày bám sân',st:{speed:.05},price:15,col:'#ef4444',ic:'giay'},
 {id:'bang-tran',t:'pk',name:'Băng trán',st:{reach:.04},price:15,col:'#2563eb',ic:'tran'},
 {id:'bang-tay',t:'pk',name:'Băng tay',st:{vreflex:.05},price:15,col:'#f97316',ic:'tay'},
 {id:'ao-doi',t:'ao',name:'Áo đội',st:{hype:.10},price:20,col:'#7c3aed',ic:'ao'}];
const STN={power:'Lực',win:'Khoảng Chuẩn',speed:'Tốc độ chạy',reach:'Tầm với',vreflex:'Phản xạ vô lê',hype:'Hứng khởi nạp nhanh'};
const ICAP=.10,TABS8=[['vot','Vợt'],['bong','Bóng'],['pk','Phụ kiện'],['mau','Màu đồ']];
const IT=id=>ITEMS.find(x=>x.id===id),owned=id=>{const i=IT(id);return !!i&&(i.price===0||items.includes(id))};
const S8={equip:(e=>{e.pk=e.pk||[];for(const[id,t]of[['giay-bam','giay'],['ao-doi','ao']]){const k=e.pk.indexOf(id);if(k>=0){e.pk.splice(k,1);e[t]=id}}return e})(LS.get('pik_equip',{vot:'vot-go',bong:null,giay:null,ao:null,pk:[]})),fair:LS.get('pik_fair',false),tab:'vot',filt:'all',kind:'',aiIds:[],msg:''};
const eqIds=(e=S8.equip)=>[e.vot,e.bong,e.giay,e.ao,...(e.pk||[])].filter(Boolean);
function statsOf(ids){const s={};for(const id of ids){const it=IT(id);if(it)for(const k in it.st)s[k]=Math.min(ICAP,(s[k]||0)+it.st[k])}return s}
const statTxt=s=>Object.keys(s).map(k=>STN[k]+' +'+Math.round(s[k]*100)+'%').join(' · ');
const saveEq=()=>LS.set('pik_equip',S8.equip),addStars=n=>{wallet+=n;LS.set('pik_wallet',wallet)};
// sao luyện tập: mỗi sao lần đầu đạt được cộng vào ví (sao đã có từ trước được cộng một lần)
{let paid=LS.get('pik_drill_paid',null);if(!paid){paid=Object.assign({},prefs.drills||{});addStars(Object.values(paid).reduce((a,b)=>a+b,0));LS.set('pik_drill_paid',paid)}
 onHook('drill',(id,st)=>{const prev=paid[id]||0;if(st>prev){addStars(st-prev);paid[id]=st;LS.set('pik_drill_paid',paid);toast8('★ +'+(st-prev)+' vào ví sao')}})}
// thắng máy: 1, 2, 3 sao theo mức (giải đã có thưởng riêng)
onHook('start',()=>{S8.kind=T2.playing?'tour':drill?'drill':autoP?'watch':'match';const e=$('s8Over');if(e)e.remove()});
onHook('over',w=>{if(S8.kind!=='match'||w!==0)return;const n={easy:1,mid:2,hard:3}[diff]||1;addStars(n);
 $('over').querySelector('.panel').insertAdjacentHTML('beforeend',`<div id="s8Over" class="s8o">★ +${n} vào ví sao · đang có ★ ${wallet}</div>`)});
// cú đánh làm đầy Hứng khởi: Áo đội cho thêm cơ hội nạp nhanh
onHook('hit',A=>{const m0=A._m8||0;if(A.T&&A.T.hype&&A.meter>m0&&A.meter<5&&Math.random()<A.T.hype*3){A.meter++;if(A.meter>=5){A.meter=5;A.spReady=true}meterUI()}A._m8=A.meter});
onHook('start',()=>{P._m8=0;AI._m8=0});
// áp chỉ số + hình món đồ khi dựng nhân vật vào sân
function aiLoadout(){ // Giải Khó: máy mang cùng số món tăng chỉ số như người chơi
 const t=T2.playing&&tours[T2.lvl];if(!t||t.lvl!=='hard'||S8.fair)return[];
 const n=eqIds().filter(id=>Object.keys(IT(id).st).length).length,pool=shuffle(ITEMS.filter(i=>Object.keys(i.st).length&&!i.rare)),out=[];let v=0,pk=0;
 const used={};for(const i of pool){if(out.length>=n)break;if((used[i.t]||0)<(i.t==='pk'?3:1)){used[i.t]=(used[i.t]||0)+1;out.push(i.id)}}return out}
{const f=setAthChar;setAthChar=async function(A,key){await f(A,key);applyItems(A)}}
function applyItems(A){
 const ids=A===P?eqIds():(A===AI?(S8.aiIds=aiLoadout()):[]),s=S8.fair?{}:statsOf(ids),T=Object.assign({},TRAIT[A.C.key]);
 T.power*=1+(s.power||0);T.win*=1+(s.win||0);T.reach*=1+(s.reach||0);T.speed*=1+(s.speed||0);if(s.vreflex)T.vreflex=(T.vreflex||1)*(1-s.vreflex);T.hype=s.hype||0;
 A.T=T;A.maxSp=3.9*T.speed;dress(A.C,ids);if(A===P)ballLook(ids.includes('bong-sang'))}
const BALL0={e:ball.material.emissive.getHex(),tc:trail.material.color.getHex()};
function ballLook(on){S8.glow=on;ball.material.emissive.set(on?0x9cff00:BALL0.e);ball.material.emissiveIntensity=on?.8:1;trail.material.color.set(on?0xd9ff3d:BALL0.tc);trail.material.opacity=on?.9:.55}
{const f=meterUI;meterUI=function(){f();if(S8.glow&&!B.special)ballLook(true)}}
// gắn món lên xương nhân vật: kích thước theo mét, đặt theo tư thế hiện tại
function attachW(bone,mesh,posW,quatW){bone.add(mesh);bone.updateMatrixWorld(true);const ws=bone.getWorldScale(new V3()).x;mesh.scale.setScalar(1/ws);
 mesh.position.copy(bone.worldToLocal(posW.clone()));mesh.quaternion.copy(bone.getWorldQuaternion(new Q4()).invert().multiply(quatW))}
const mat8=c=>new THREE.MeshToonMaterial({color:c,gradientMap:grad});
// món đeo trên người là lưới "bọc da" gắn cứng vào một xương (trọng số 1), nên đi theo đúng da nhân vật khi chuyển động
function boneVerts(c,bn,minW){const sk=c.meshes[0],sb=sk.skeleton,bi=sb.bones.indexOf(c.B[bn]),g=sk.geometry,P0=g.attributes.position,SI=g.attributes.skinIndex,SW=g.attributes.skinWeight;
 const M=new THREE.Matrix4().multiplyMatrices(sb.boneInverses[bi],sk.bindMatrix),v=new V3(),pts=[];
 for(let i=0;i<P0.count;i++){let w=0;for(let k=0;k<4;k++)if(SI.getComponent(i,k)===bi)w+=SW.getComponent(i,k);if(w>minW){v.fromBufferAttribute(P0,i).applyMatrix4(M);pts.push(v.clone())}}
 return{pts,M,bi,sk}}
function sliceR(pts,o,ax,half,q){const rs=[];for(const p of pts){const d=p.clone().sub(o),y=d.dot(ax);if(Math.abs(y)<half)rs.push(d.addScaledVector(ax,-y).length())}rs.sort((a,b)=>a-b);return rs[Math.floor(rs.length*q)]||0}
function skinWear(c,bv,geo,o,ax,col){geo.applyQuaternion(new Q4().setFromUnitVectors(new V3(0,0,1),ax));geo.translate(o.x,o.y,o.z);geo.applyMatrix4(bv.M.clone().invert());
 const n=geo.attributes.position.count,si=new Uint16Array(n*4),sw=new Float32Array(n*4);for(let i=0;i<n;i++){si[i*4]=bv.bi;sw[i*4]=1}
 geo.setAttribute('skinIndex',new THREE.BufferAttribute(si,4));geo.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4));
 const sk=bv.sk,m=new THREE.SkinnedMesh(geo,mat8(col));m.position.copy(sk.position);m.quaternion.copy(sk.quaternion);m.scale.copy(sk.scale);m.frustumCulled=false;m.castShadow=true;
 sk.parent.add(m);m.bind(sk.skeleton,sk.bindMatrix);return m}
// chỉnh riêng theo nhân vật (tóc buộc, mũ lưỡi trai làm đo lệch): y = độ cao trên đầu, q = lấy bán kính theo phân vị
const HB={moon:{y:.6,q:.3},lyn:{y:.6,q:.45},su:{y:.6,q:.45}};
function headBand(c){const H=HB[c.key]||{y:.6,q:.55};const bv=boneVerts(c,'Head',.85),up=c.B.HeadTop_End.position.clone().normalize();let top=0;for(const q of bv.pts)top=Math.max(top,q.dot(up));
 const o=up.clone().multiplyScalar(top*H.y),r=(sliceR(bv.pts,o,up,top*.05,H.q)||top*.4)*1.04;const g=new THREE.TorusGeometry(r,r*.085,8,40);g.scale(1,1,1.9);return skinWear(c,bv,g,o,up,'#2563eb')}
function wristBand(c){const bv=boneVerts(c,'LeftForeArm',.6),ax=c.B.LeftHand.position.clone(),L=ax.length();ax.normalize();const o=ax.clone().multiplyScalar(L*.82);
 const r=(sliceR(bv.pts,o,ax,L*.08,.8)||L*.12)*1.05;return skinWear(c,bv,new THREE.CylinderGeometry(r,r,L*.2,20,1,true).rotateX(Math.PI/2),o,ax,'#f97316')}
function dress(c,ids){
 c.dress8=c.dress8||{};c.wrap.updateMatrixWorld(true);const wp=n=>c.B[n].getWorldPosition(new V3());
 // vợt: đổi màu mặt vợt
 const v=IT(ids.find(id=>IT(id)&&IT(id).t==='vot')||'vot-go');const face=c.padG.userData.face.children[0]||c.padG.userData.face;
 if(!c.dress8.pm){c.dress8.pm=new THREE.MeshStandardMaterial({roughness:.45});c.padG.userData.face.traverse(o=>{if(o.isMesh&&o.material===M.pad)o.material=c.dress8.pm})}
 c.dress8.pm.color.set(v.col);c.dress8.pm.metalness=v.rare?.55:0;c.dress8.pm.roughness=v.rare?.3:.45;c.dress8.pm.emissive.set(v.rare?0x3a2a00:0);
 if(c.vrm)return;
 // băng trán quanh đầu
 if(!c.dress8.tran)c.dress8.tran=headBand(c);
 c.dress8.tran.visible=ids.includes('bang-tran');
 // băng tay ở cổ tay trái (tay phải cầm vợt)
 if(!c.dress8.tay){c.dress8.tay=wristBand(c);c.dress8.tay.material.side=THREE.DoubleSide}
 c.dress8.tay.visible=ids.includes('bang-tay');
 for(const k of['tran','tay'])c.dress8[k].material.color.set(IT(k==='tran'?'bang-tran':'bang-tay').col)}
// ---- giao diện Tủ đồ (vẽ lại theo bản thiết kế Gemini 12/12) ----
const NAVY='#1d1f33';
const padSvg=(c,pat)=>{const P={wave:`<clipPath id="cw"><rect x="12" y="4" width="24" height="28" rx="9"/></clipPath><g clip-path="url(#cw)"><path d="M8 12q6-4 12 0t12 0t12 0v6q-6-4-12 0t-12 0t-12 0z" fill="#fb7185"/><path d="M8 18q6-4 12 0t12 0t12 0v6q-6-4-12 0t-12 0t-12 0z" fill="#fde047"/><path d="M8 24q6-4 12 0t12 0t12 0v6q-6-4-12 0t-12 0t-12 0z" fill="#34d399"/></g>`,
 bolt:`<path d="M26 8l-7 11h5l-3 9 8-12h-5l3-8z" fill="#facc15" stroke="${NAVY}" stroke-width="1.2"/>`,
 sun:`<circle cx="24" cy="17" r="6" fill="#f59e0b"/><g stroke="#f59e0b" stroke-width="2"><path d="M24 7v3M24 24v3M14 17h3M31 17h3M17 10l2 2M29 22l2 2M31 10l-2 2M19 22l-2 2"/></g>`,
 grid:`<g fill="${NAVY}" opacity=".35">${[0,1,2,3,4].map(r=>[0,1,2,3].map(k=>`<circle cx="${16.5+k*5}" cy="${8+r*5}" r="1"/>`).join('')).join('')}</g>`,
 weave:`<g stroke="#64748b" stroke-width="1" opacity=".7"><path d="M12 10l24 14M12 18l20 12M16 4l20 12M12 24l12 7"/><path d="M36 10L12 24M36 18L16 30M32 4L12 16"/></g>`,
 gold:`<path d="M18 9l2 4 4 1-4 1-2 4-2-4-4-1 4-1z" fill="#fff"/>`}[pat]||`<path d="M16 9q4-3 9-2" stroke="#fff" stroke-width="2" opacity=".6" fill="none"/>`;
 return`<svg viewBox="0 0 48 48"><rect x="21" y="30" width="6" height="15" rx="2.5" fill="${NAVY}"/><rect x="20" y="29" width="8" height="4" rx="1" fill="#475569"/><rect x="12" y="4" width="24" height="28" rx="9" fill="${c}"/>${P}<rect x="12" y="4" width="24" height="28" rx="9" fill="none" stroke="${NAVY}" stroke-width="2.6"/></svg>`};
const ICO={vot:(c,i)=>padSvg(c,i&&i.pat),
 bong:c=>`<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="16" fill="${c}" stroke="${NAVY}" stroke-width="2.6"/><g fill="${NAVY}" opacity=".75"><circle cx="18" cy="17" r="2.2"/><circle cx="27" cy="15" r="2.2"/><circle cx="33" cy="22" r="2.2"/><circle cx="23" cy="24" r="2.2"/><circle cx="15" cy="26" r="2.2"/><circle cx="29" cy="31" r="2.2"/><circle cx="20" cy="33" r="2.2"/></g><path d="M14 16q4-6 11-6" stroke="#fff" stroke-width="2.4" fill="none" opacity=".7"/></svg>`,
 giay:c=>`<svg viewBox="0 0 48 48"><path d="M5 31c0-7 3-15 9-16l3 4 4-2 3 4 4-1 3 3c6 1 12 3 12 8v3H5z" fill="${c}" stroke="${NAVY}" stroke-width="2.6" stroke-linejoin="round"/><path d="M13 20l9 5M17 17l8 5" stroke="#fff" stroke-width="2"/><rect x="4" y="33" width="40" height="6" rx="3" fill="#fff" stroke="${NAVY}" stroke-width="2.6"/></svg>`,
 ao:c=>`<svg viewBox="0 0 48 48"><path d="M17 6l-11 8 4 8 5-3v23h18V19l5 3 4-8-11-8c-1 4-4 6-7 6s-6-2-7-6z" fill="${c}" stroke="${NAVY}" stroke-width="2.6" stroke-linejoin="round"/><text x="24" y="35" font-size="12" font-weight="800" text-anchor="middle" fill="#fff" font-family="Baloo 2,sans-serif">7</text></svg>`,
 tank:c=>`<svg viewBox="0 0 48 48"><path d="M16 5c0 6 3 9 8 9s8-3 8-9h4c0 6-1 9 2 13v25H10V18c3-4 2-7 2-13z" fill="${c}" stroke="${NAVY}" stroke-width="2.6" stroke-linejoin="round"/><path d="M12 36h24" stroke="#64748b" stroke-width="3"/></svg>`,
 tran:c=>`<svg viewBox="0 0 48 48"><ellipse cx="24" cy="26" rx="17" ry="8" fill="none" stroke="${NAVY}" stroke-width="9"/><ellipse cx="24" cy="26" rx="17" ry="8" fill="none" stroke="${c}" stroke-width="5.5"/><ellipse cx="24" cy="20" rx="17" ry="8" fill="none" stroke="${NAVY}" stroke-width="2.6" opacity="0"/></svg>`,
 tay:c=>`<svg viewBox="0 0 48 48"><path d="M10 16h28v16H10z" fill="${c}" stroke="${NAVY}" stroke-width="2.6"/><ellipse cx="24" cy="16" rx="14" ry="5" fill="${c}" stroke="${NAVY}" stroke-width="2.6"/><ellipse cx="24" cy="16" rx="9" ry="2.6" fill="#e2e8f0" stroke="${NAVY}" stroke-width="2"/><path d="M12 24h24" stroke="#fff" stroke-width="2" opacity=".6"/></svg>`};
// hình món đồ vẽ bằng Gemini (site/items/*.png); món chưa có hình dùng SVG
const IMG8=new Set(['vot-go','vot-song','vot-huong','vot-sam','vot-carbon','vot-nham','vot-vang','bong-sang','giay-bam','bang-tran','bang-tay','ao-doi']);
const icoOf=i=>IMG8.has(i.id)?`<img class="ic8" src="items/${i.id}.png" alt="" draggable="false">`:(ICO[i.ic||i.t]||ICO.vot)(i.col,i);
const SLOTN={vot:1,bong:1,giay:1,ao:1,pk:3},TABT={vot:['vot'],bong:['bong'],pk:['giay','ao','pk']};
document.head.insertAdjacentHTML('beforeend',`<style>
.wal{display:flex;align-items:center;gap:4px;min-height:40px;padding:0 14px;border-radius:999px;font:800 17px "Baloo 2";background:#fff}
#home .top .grow{display:none}#home .top #hMe,#home .top #hWal{flex:1 1 0;min-width:0;height:52px;min-height:52px;border-radius:16px;justify-content:center;padding:0 10px}#home .top #hMe span{white-space:nowrap;font-size:clamp(13px,3.6vw,15px)}#home .top #hMe{flex:1.6 1 0}#home .top #hWal{flex:1 1 0;padding:0 6px;gap:3px;white-space:nowrap}#home .top #hMe{gap:5px;padding:0 6px}#home .top #hMeImg{width:32px;height:32px}#home .top #hWal small{font:700 14px "Be Vietnam Pro";color:var(--ink)}
.wal small{font:600 12px "Be Vietnam Pro";color:var(--mut)}.wal .st{color:#f5b800;-webkit-text-stroke:1px var(--ink);font-size:18px}
#locker{background:linear-gradient(#cfe6f7,#e7f1fa 45%,#dfeaf5)}#locker .col{gap:8px}
.lk-top{display:flex;align-items:center;gap:8px}.lk-top .rnd{background:#fff}.lk-top .rnd svg{stroke:var(--ink)}
.lk-ttl{flex:1;text-align:center;font:800 30px/1 "Baloo 2";color:#fff;-webkit-text-stroke:2.2px var(--ink);paint-order:stroke fill;letter-spacing:1px;text-shadow:0 3px 0 var(--ink)}
.lk-hero{display:grid;grid-template-columns:74px 1fr 74px;gap:6px;align-items:center;min-height:300px}
.lk-col{display:flex;flex-direction:column;gap:9px;justify-content:center}
.slot{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;background:#fff;border:3px solid var(--ink);border-radius:16px;padding:5px 3px 4px;min-height:70px;box-shadow:0 3px 0 var(--ink);font:800 10px/1.1 "Be Vietnam Pro";text-transform:uppercase;letter-spacing:.2px;color:var(--ink);text-align:center}
.slot svg,.slot .ic8{width:42px;height:42px;flex:none}.slot.empty{background:rgba(255,255,255,.65)}.slot.empty .e{width:34px;height:34px;border-radius:10px;border:2px dashed #94a3b8}
.slot small{font:600 9px/1.1 "Be Vietnam Pro";text-transform:none;color:var(--mut);max-width:66px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lk-stage{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:300px}
.lk-stage img{position:relative;z-index:2;height:270px;width:auto;max-width:100%;object-fit:contain;margin-bottom:-26px}
#lkImg.art{height:286px;margin-bottom:-18px}.lk-3d{position:absolute;top:4px;right:0;z-index:3;min-height:30px;padding:0 10px;border-radius:999px;font:800 13px 'Baloo 2';border:2px solid var(--ink);background:#fff;box-shadow:0 2px 0 var(--ink)}
.lk-pod{width:92%;height:54px;border-radius:50%;background:radial-gradient(ellipse at 50% 40%,#8fd16a,#5aa63e 70%);border:3px solid var(--ink);box-shadow:0 7px 0 #6b4f2a,0 7px 0 3px var(--ink);position:relative;z-index:1}
.lk-pod::before,.lk-pod::after{content:"";position:absolute;top:18%;bottom:18%;width:3px;background:#f1f5f9;border-radius:2px;transform:skewX(-14deg)}.lk-pod::before{left:28%}.lk-pod::after{right:28%;transform:skewX(14deg)}
.lk-st{position:relative;z-index:3;margin-top:-14px;background:#fff;border:3px solid var(--ink);border-radius:999px;padding:4px 14px;font:800 13px "Be Vietnam Pro";box-shadow:0 3px 0 var(--ink);text-align:center;max-width:100%}
.lk-st.off{color:var(--mut);font-weight:700}
.lk-panel{background:#fff;border:3px solid var(--ink);border-radius:0 0 22px 22px;margin-top:-3px;padding:10px;flex:1;display:flex;flex-direction:column;min-height:0;box-shadow:0 4px 0 var(--ink)}
.lk-tabs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:0;align-items:end}
.lk-tabs button{border:3px solid var(--ink);border-bottom:0;border-radius:16px 16px 0 0;min-height:44px;font:800 17px "Baloo 2";background:#f1f5f9;margin-right:-3px;padding:4px 2px}
.lk-tabs button:last-child{margin-right:0}.lk-tabs button[aria-checked=true]{background:var(--y);min-height:50px;position:relative;z-index:2}
.lk-f{display:flex;gap:6px;justify-content:center;margin-bottom:8px}.lk-f button{min-height:30px;padding:0 12px;border-radius:999px;font-size:12px;border-width:2px}.lk-f button[aria-pressed=true]{background:var(--ink);color:#fff}
.lk-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;overflow-y:auto;min-height:150px;flex:1;align-content:start;padding:4px 4px 8px}
.it8{display:flex;flex-direction:column;align-items:center;gap:1px;padding:8px 6px 22px;border-radius:18px;background:#fff;border:3px solid var(--ink);box-shadow:0 3px 0 var(--ink);text-align:center;min-height:150px;position:relative;margin-bottom:10px}
.it8 svg,.it8 .ic8{width:84px;height:84px;flex:none}.it8 b{font:800 17px/1.1 "Baloo 2"}.it8 span{font-size:12px;font-weight:600;color:#334155;line-height:1.2}
.it8 i{position:absolute;left:50%;bottom:-13px;transform:translateX(-50%);font-style:normal;font:800 15px "Baloo 2";border:3px solid var(--ink);border-radius:10px;padding:0 12px;background:var(--y);white-space:nowrap;display:flex;align-items:center;gap:3px}
.it8 i.use{background:#f1f5f9}.it8 i.lockt{background:#e2e8f0;font-size:11px;padding:2px 8px}
.it8.on{background:#fffbea;border-color:#f5b800;box-shadow:0 0 0 2px var(--ink),0 3px 0 2px var(--ink)}
.it8 .dd,.pal .dd{display:inline-block;margin-top:4px;background:#bef264;border:2px solid #4d7c0f;color:#365314;border-radius:8px;font:800 11px "Be Vietnam Pro";padding:1px 8px;text-transform:uppercase}
.it8.lock{opacity:.6}.it8.rare::after{content:"HIẾM";position:absolute;top:-9px;right:-4px;background:#b45309;color:#fff;font-size:10px;padding:1px 6px;border-radius:8px;border:2px solid var(--ink)}
.lk-msg{text-align:center;font-size:13px;font-weight:700;color:#b91c1c;min-height:0}
.lk-sheet{position:fixed;inset:0;background:rgba(15,18,35,.55);display:flex;align-items:flex-end;justify-content:center;z-index:40}
.lk-sheet .p{background:#fff;border:3px solid var(--ink);border-radius:24px 24px 0 0;padding:18px 18px calc(18px + var(--sb,0px));width:min(480px,100%);display:flex;flex-direction:column;gap:10px;text-align:center}
.lk-sheet svg{width:84px;height:84px;margin:0 auto}.lk-sheet b{font:800 22px "Baloo 2"}
.lk-foot{display:flex;justify-content:center;align-items:center;gap:8px}
.lk-tog{flex:1;max-width:320px;justify-content:space-between;display:flex;align-items:center;gap:12px;background:#fff;border:3px solid var(--ink);border-radius:16px;min-height:52px;padding:0 12px 0 16px;font:800 17px "Baloo 2";box-shadow:0 3px 0 var(--ink)}
.lk-tog i{box-sizing:border-box;width:52px;height:30px;border-radius:999px;background:#cbd5e1;position:relative;flex:none;border:3px solid var(--ink)}
.lk-tog i::after{content:"";box-sizing:border-box;position:absolute;top:2px;left:2px;width:20px;height:20px;border-radius:50%;background:#fff;border:2px solid var(--ink);transition:left .15s}
.lk-tog[aria-checked=true] i{background:var(--y)}.lk-tog[aria-checked=true] i::after{left:24px}
.lk-info{width:52px;height:52px;flex:none;min-height:0;padding:0;border-radius:50%;font:800 17px "Baloo 2"}
.s8o{text-align:center;font-weight:800;font-size:14px;color:#a16207}
.toast8{position:fixed;left:50%;top:calc(110px + var(--st,0px));transform:translateX(-50%);background:var(--ink);color:#fff;font-weight:800;font-size:14px;border-radius:999px;padding:6px 16px;z-index:50;pointer-events:none}
</style>`);
function toast8(t){const d=document.createElement('div');d.className='toast8';d.textContent=t;document.body.append(d);setTimeout(()=>d.remove(),2200)}
$('tour').insertAdjacentHTML('afterend',`<section class="scr" id="locker" hidden><div class="col">
 <div class="lk-top"><button class="rnd" id="lkBack" aria-label="Quay lại"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><div class="lk-ttl">TỦ ĐỒ</div><div class="wal" id="lkWal"></div></div>
 <div class="lk-hero"><div class="lk-col" id="lkL"></div><div class="lk-stage"><img id="lkImg" alt=""><button id="lk3d" class="lk-3d" hidden>3D</button><div class="lk-pod"></div><div class="lk-st" id="lkSt"></div></div><div class="lk-col" id="lkR"></div></div>
 <div><div class="lk-tabs" role="radiogroup" aria-label="Loại món" id="lkTabs"></div>
 <div class="lk-panel"><div class="lk-f" id="lkF"></div><div class="lk-grid" id="lkGrid"></div><div class="lk-msg" id="lkMsg"></div></div></div>
 <div class="lk-foot"><button class="lk-tog" role="switch" id="lkFair">Đấu công bằng<i></i></button><button class="lk-info" id="lkInfo" aria-label="Giải thích">i</button></div>
</div></section>`);
SCR.push('locker');
let lkBack='home';$('lkBack').onclick=()=>goBack(lkBack);
$('lkInfo').onclick=()=>{const d=document.createElement('div');d.className='lk-sheet';d.innerHTML=`<div class="p"><b>Tủ đồ</b><div style="text-align:left;font-size:14px;line-height:1.5">Mỗi chỉ số cộng tối đa +10%.<br><b>Đấu công bằng</b>: tắt hết chỉ số vật phẩm khi đấu, chỉ giữ hình.<br>Kiếm sao: luyện tập, Thử thách ngày, thắng máy (★1 đến ★3), vô địch giải.</div><button class="cta" data-a="no">Đã hiểu</button></div>`;d.onclick=ev=>{if(ev.target===d||ev.target.closest('button'))d.remove()};document.body.append(d)};
$('hCups').insertAdjacentHTML('afterend','<button class="wal" id="hWal" aria-label="Tủ đồ"></button>');
$('hWal').onclick=()=>{lkBack='home';show('locker')};
{const tl=[...document.querySelectorAll('#setup .tile')].find(x=>x.textContent.startsWith('Vật phẩm'));if(tl){tl.id='suItems';tl.disabled=false;tl.onclick=()=>{lkBack='setup';show('locker')}}}
$('lkFair').onclick=()=>{S8.fair=!S8.fair;LS.set('pik_fair',S8.fair);renderLocker()};
{const f=show;show=function(id){f(id);if(id==='locker'){for(const x of SCR)$(x).hidden=x!=='locker';renderLocker()}if(id==='home')renderWal();if(id==='setup')renderSuItems()}}
function renderWal(){$('hWal').innerHTML='<span class="st">★</span> '+wallet+' <small>Tủ đồ</small>'}
function renderSuItems(){const tl=$('suItems');if(!tl)return;const ids=eqIds().filter(id=>id!=='vot-go'),s=statsOf(eqIds());
 tl.innerHTML=`<span>Vật phẩm</span><b>${ids.length?ids.length+' món':'Chưa mang'}</b><span>${S8.fair?'Đấu công bằng':statTxt(s)||'Bấm để mở Tủ đồ'}</span>`}
function slotHtml(lbl,id,tab){const i=id&&IT(id);return`<button class="slot${i?'':' empty'}" data-tab="${tab}">${i?icoOf(i):'<div class="e"></div>'}${lbl}${i?'<small>'+i.name+'</small>':''}</button>`}
const STI={power:'💪',win:'🎯',speed:'👟',reach:'🏓',vreflex:'⚡',hype:'🔥'};
function renderLocker(){
 $('lkWal').innerHTML='<span class="st">★</span> '+wallet;const e=S8.equip;
 $('lkL').innerHTML=slotHtml('Vợt',e.vot,'vot')+slotHtml('Bóng',e.bong,'bong')+slotHtml('Giày',e.giay,'pk');
 $('lkR').innerHTML=slotHtml('Áo',e.ao,'pk')+[0,1,2].map(k=>slotHtml('Phụ kiện '+(k+1),e.pk[k],'pk')).join('');
 document.querySelectorAll('#locker .slot').forEach(b=>b.onclick=()=>{S8.tab=b.dataset.tab;renderLocker()});
 const s=statsOf(eqIds()),st=$('lkSt');st.className='lk-st'+(S8.fair||!statTxt(s)?' off':'');
 st.textContent=S8.fair?'Đấu công bằng: chỉ đổi hình':Object.keys(s).length?Object.keys(s).map(k=>STI[k]+' '+STN[k]+' +'+Math.round(s[k]*100)+'%').join(' · '):'Chưa cộng chỉ số';
 $('lkFair').setAttribute('aria-checked',S8.fair);
 const tb=$('lkTabs');tb.innerHTML='';for(const[k,n]of TABS8){const b=document.createElement('button');b.setAttribute('role','radio');b.setAttribute('aria-checked',S8.tab===k);b.textContent=n;b.onclick=()=>{S8.tab=k;S8.msg='';renderLocker()};tb.append(b)}
 const fb=$('lkF');fb.innerHTML='';fb.hidden=S8.tab==='mau';for(const[k,n]of[['all','Tất cả'],['own','Đã có'],['not','Chưa có']]){const b=document.createElement('button');b.setAttribute('aria-pressed',S8.filt===k);b.textContent=n;b.onclick=()=>{S8.filt=k;renderLocker()};fb.append(b)}
 const g=$('lkGrid');g.innerHTML='';$('lkMsg').textContent=S8.msg;lookPreview();
 if(S8.tab==='mau')return;
 for(const i of ITEMS.filter(i=>TABT[S8.tab].includes(i.t))){const own=owned(i.id);if(S8.filt==='own'&&!own||S8.filt==='not'&&own)continue;
  const on=eqIds().includes(i.id);
  const tag=on?'':own?'<i class="use">Dùng</i>':i.price?'<i><span class="st">★</span> '+i.price+'</i>':'<i class="lockt">🔒 '+i.how+'</i>';
  const b=document.createElement('button');b.className='it8'+(on?' on':'')+(!own&&!i.price?' lock':'')+(i.rare?' rare':'');
  b.innerHTML=`${icoOf(i)}<b>${i.name}</b><span>${statTxt(i.st)||i.desc||'Chỉ đổi hình'}</span>${on?'<em class="dd">Đang dùng</em>':''}${tag}`;b.onclick=()=>tapItem(i);g.append(b)}}
function tapItem(i){S8.msg='';const e=S8.equip;
 if(owned(i.id)){
  if(i.t==='pk'){const k=e.pk.indexOf(i.id);if(k>=0)e.pk.splice(k,1);else if(e.pk.length>=3){S8.msg='Đã đủ 3 phụ kiện. Bấm một món đang dùng để tháo ra.'}else e.pk.push(i.id)}
  else if(i.t==='vot')e.vot=i.id;
  else e[i.t]=e[i.t]===i.id?null:i.id;
  saveEq();renderLocker();return}
 if(!i.price){S8.msg='Món này nhận được khi '+i.how.toLowerCase()+'.';renderLocker();return}
 const d=document.createElement('div');d.className='lk-sheet';const can=wallet>=i.price;
 d.innerHTML=`<div class="p">${icoOf(i)}<b>${i.name}</b><div>${statTxt(i.st)||i.desc||''}</div><div class="muted">${can?'Đổi ★ '+i.price+' lấy món này? Còn lại ★ '+(wallet-i.price)+'.':'Cần ★ '+i.price+', anh đang có ★ '+wallet+'. Chơi thêm để kiếm sao.'}</div>
  ${can?'<button class="cta" data-a="buy">Đổi ★ '+i.price+'</button>':''}<button data-a="no">${can?'Thôi':'Đóng'}</button></div>`;
 d.onclick=ev=>{const a=ev.target.closest('button')?.dataset.a;if(ev.target===d||a==='no')d.remove();
  if(a==='buy'){wallet-=i.price;LS.set('pik_wallet',wallet);items.push(i.id);LS.set('pik_items',items);d.remove();tapItem(i);toast8('Đã có '+i.name)}};
 document.body.append(d)}
if(!HASH.startsWith('#test'))renderWal();
window.__pik.items={S8,ITEMS,eqIds,statsOf,wallet:()=>wallet,setWallet:n=>{wallet=n;LS.set('pik_wallet',n)},give:id=>{items.push(id);LS.set('pik_items',items)},P:()=>P.T,AI:()=>AI.T,dressOf:()=>P.C&&P.C.dress8,three:()=>({cam,P,AI,ball})};

// ================= BƯỚC 8 (tiếp): MÀU ÁO, QUẦN, GIÀY =================
// Tách vùng trên ảnh bề mặt theo xương: tam giác gắn với bàn chân là giày, hông và chân là quần/váy, thân và bắp tay là áo.
// Trong mỗi vùng chỉ đổi các điểm gần màu chính của vùng (giữ viền, sọc, chữ, da), giữ độ sáng tối của nếp vải.
const COLORS=[
 {id:'do',name:'Đỏ',hex:'#d62f3a',how:'free'},{id:'cam',name:'Cam',hex:'#f27a1f',how:'free'},{id:'vang',name:'Vàng',hex:'#f4c430',how:'free'},
 {id:'xla',name:'Xanh lá',hex:'#2f9e55',price:8},{id:'ngoc',name:'Ngọc',hex:'#2ec4b6',price:8},{id:'xdu',name:'Xanh dương',hex:'#2b59c3',price:8},
 {id:'tim',name:'Tím',hex:'#7b4bd1',xu:1},{id:'hong',name:'Hồng',hex:'#f06aa8',xu:1},
 {id:'trang',name:'Trắng',hex:'#f3f4f6',how:'free'},{id:'den',name:'Đen',hex:'#25262e',how:'free'},{id:'navy',name:'Xanh navy',hex:'#1f2a55',price:8},{id:'kem',name:'Kem',hex:'#efe3c8',price:8}];
// bộ phối màu theo các kiểu đồ pickleball đang phổ biến (pastel, phối khối màu, cổ điển sân tennis, neon...)
const PALS=[
 {id:'pastel',name:'Pastel',c:['#9ee6cf','#c9b6f2','#ffffff'],how:'free'},
 {id:'khoi',name:'Phối khối',c:['#2b59c3','#f27a1f','#ffffff'],how:'free'},
 {id:'clb',name:'Câu lạc bộ',c:['#ffffff','#1f2a55','#ffffff'],how:'free'},
 {id:'retro',name:'Sân cổ điển',c:['#efe3c8','#2f6b4f','#efe3c8'],how:'free'},
 {id:'neon',name:'Neon',c:['#c6f432','#25262e','#c6f432'],m:'win10',mt:'Thắng 10 trận với máy'},
 {id:'hoanghon',name:'Hoàng hôn',c:['#ff7a6b','#1f2a55','#ffd7c2'],m:'cup',mt:'Vô địch một giải bất kỳ'},
 {id:'daiduong',name:'Đại dương',c:['#2ec4b6','#e9dcc0','#2b59c3'],m:'drill10',mt:'Đạt 10 sao luyện tập'},
 {id:'tet',name:'Tết',c:['#d62f3a','#f4c430','#d62f3a'],m:'streak7',mt:'7 ngày Thử thách liền'}];
const ZN=[['shirt','Áo'],['bottom','Quần / váy'],['shoes','Giày']];
let looks=LS.get('pik_looks',{}),wins=LS.get('pik_wins',0),ownC=LS.get('pik_colors',[]);
onHook('over',w=>{if(S8.kind==='match'&&w===0){wins++;LS.set('pik_wins',wins)}});
const colOwned=c=>c.how==='free'||ownC.includes(c.id);
function palOpen(p){if(p.how==='free')return true;const d=LS.get('pik_daily',{}),ds=Object.values(prefs.drills||{}).reduce((a,b)=>a+b,0);
 return {win10:wins>=10,cup:(cups.easy+cups.mid+cups.hard)>0,drill10:ds>=10,streak7:(d.streak||0)>=7}[p.m]}
const ZREF={hand:['LeftHand','RightHand'],head:['Head','Neck']};
// ranh giới vùng theo chiều cao từng nhân vật (đo trên mô hình đứng thẳng): eo, gấu quần/váy, cổ giày
const HZ8={moon:{w:.615,hem:.43,sh:.095},truu:{w:.505,hem:.35,sh:.085},lyn:{w:.535,hem:.37,sh:.09},su:{w:.49,hem:.32,sh:.09},ian:{w:.545,hem:.45,sh:.072},kens:{w:.49,hem:.32,sh:.085}};
const ZB={shoes:['LeftFoot','RightFoot','LeftToeBase','RightToeBase','LeftToe_End','RightToe_End'],bottom:['Hips','LeftUpLeg','RightUpLeg','LeftLeg','RightLeg'],shirt:['Spine','Spine1','Spine2','LeftShoulder','RightShoulder','LeftArm','RightArm']};
const rgb2hsl=(r,g,b)=>{const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2;let h=0,s=0;if(mx!==mn){const d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;h/=6}return[h,s,l]};
const hue2=(p,q,t)=>{if(t<0)t+=1;if(t>1)t-=1;return t<1/6?p+(q-p)*6*t:t<.5?q:t<2/3?p+(q-p)*(2/3-t)*6:p};
const hsl2rgb=(h,s,l)=>{if(!s)return[l,l,l];const q=l<.5?l*(1+s):l+s-l*s,p=2*l-q;return[hue2(p,q,h+1/3),hue2(p,q,h),hue2(p,q,h-1/3)]};
const isSkin=(h,s,l)=>h>.01&&h<.12&&s>.12&&s<.75&&l>.45&&l<.88;
// chuẩn bị một lần cho mỗi nhân vật: bản đồ vùng + màu chính của từng vùng
function lookPrep(c){if(c.look8)return c.look8;
 // VRoid (.vrm): lưới thân (Body) là lưới lớn nhất, gồm cả tóc; chất liệu MToon có thêm ảnh màu bóng đổ (shadeMultiplyTexture) cần tô cùng
 const sk=c.vrm?c.meshes.reduce((a,m)=>m.geometry.attributes.position.count>a.geometry.attributes.position.count?m:a):c.meshes[0],mat=[].concat(sk.material)[0],mp=mat.map||sk.userData.pbr.map,img=mp.image,W=img.width,H=img.height;
 const cv=document.createElement('canvas');cv.width=W;cv.height=H;const cx=cv.getContext('2d',{willReadFrequently:true});cx.drawImage(img,0,0);const src=cx.getImageData(0,0,W,H);
 const S=512,zc=document.createElement('canvas');zc.width=zc.height=S;const zx=zc.getContext('2d');zx.fillStyle='#000';zx.fillRect(0,0,S,S);
 const g=sk.geometry,uv=g.attributes.uv,SI=g.attributes.skinIndex,SW=g.attributes.skinWeight,ix=g.index,bones=sk.skeleton.bones;
 const zOf={};for(const z in ZB)for(const n of ZB[z])if(c.B[n])zOf[bones.indexOf(c.B[n])]=z;bones.forEach((b,i)=>{const n=c.nm.get(b)||'';if(/Hand/.test(n))zOf[i]='hand';else if(/^(Head|Neck)/.test(n))zOf[i]='head'});const ZCOL={shirt:'#f00',bottom:'#0f0',shoes:'#00f',hand:'#ff0',head:'#0ff'};
 const vb=i=>{let best=-1,bw=0;for(let k=0;k<4;k++){const w=SW.getComponent(i,k);if(w>bw){bw=w;best=SI.getComponent(i,k)}}return best};
 // vùng theo chiều cao lúc dựng (0 chân, 1 đỉnh đầu): giày < sh, quần/váy từ hem tới eo w, áo trên eo; tay trên theo áo, cẳng tay và bàn tay bỏ qua
 const ps=g.attributes.position;let ax=1,mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];for(let i=0;i<ps.count;i++)for(let a=0;a<3;a++){const v=ps.getComponent(i,a);if(v<mn[a])mn[a]=v;if(v>mx[a])mx[a]=v}
 {let e=0;for(let a=0;a<3;a++)if(mx[a]-mn[a]>e){e=mx[a]-mn[a];ax=a}}const hOf=i=>(ps.getComponent(i,ax)-mn[ax])/(mx[ax]-mn[ax]),HZ=HZ8[c.key]||{w:.53,hem:.38,sh:.09};
 const armI=new Set(),foreI=new Set();bones.forEach((b,i)=>{const n=c.nm.get(b)||'';if(/^(Left|Right)(Arm|Shoulder)$/.test(n))armI.add(i);else if(/ForeArm/.test(n))foreI.add(i)});
 const vz=i=>{const bi=vb(i),z0=zOf[bi];if(c.vrm){const bn=bones[bi]?bones[bi].name:'';if(/Hair/.test(bn))return'head';if(/Skirt/.test(bn))return'bottom';if(/Tops|Bust/.test(bn))return'shirt'}if(z0==='hand'||z0==='head')return z0;if(foreI.has(bi))return null;if(armI.has(bi))return'shirt';const h=hOf(i);return h<HZ.sh?'shoes':h<HZ.hem?null:h<HZ.w?'bottom':'shirt'};
 const n=ix?ix.count:uv.count;
 for(let t=0;t<n;t+=3){const a=ix?ix.getX(t):t,b=ix?ix.getX(t+1):t+1,d=ix?ix.getX(t+2):t+2;const za=vz(a),zb=vz(b),zd=vz(d);const z=za===zb||za===zd?za:zb===zd?zb:za;if(!z)continue;
  zx.fillStyle=ZCOL[z];zx.beginPath();zx.moveTo(uv.getX(a)*S,uv.getY(a)*S);zx.lineTo(uv.getX(b)*S,uv.getY(b)*S);zx.lineTo(uv.getX(d)*S,uv.getY(d)*S);zx.closePath();zx.fill();zx.strokeStyle=ZCOL[z];zx.lineWidth=1.5;zx.stroke()}
 const zd=zx.getImageData(0,0,S,S).data,zone=new Uint8Array(W*H),hist={shirt:[],bottom:[],shoes:[]},ref={hand:new Map(),head:new Map()},ZK=['','shirt','bottom','shoes'];
 const fk=(h,s,l)=>s<.15?'n'+Math.round(l*8):'c'+(Math.round(h*24)%24)+'_'+Math.round(s*4)+'_'+Math.round(l*5);
 const px=(x,y)=>{const p=(y*W+x)*4;return rgb2hsl(src.data[p]/255,src.data[p+1]/255,src.data[p+2]/255)};
 const zAt=(x,y)=>{const q=((y*S/H|0)*S+(x*S/W|0))*4,r=zd[q],g2=zd[q+1],b=zd[q+2];return r>128&&g2>128&&b<128?'hand':r<128&&g2>128&&b>128?'head':r>128?1:g2>128?2:b>128?3:0};
 for(let y=0;y<H;y+=4)for(let x=0;x<W;x+=4){const z=zAt(x,y);if(z==='hand'||z==='head'){const k=fk(...px(x,y));ref[z].set(k,(ref[z].get(k)||0)+1)}}
 const top=(m,n,skip)=>[...m].filter(([k])=>!(skip&&skip.has(k))).sort((a,b)=>b[1]-a[1]).slice(0,n).map(a=>a[0]);
 const skinK=new Set(top(new Map([...ref.hand].filter(([k])=>k[0]==='c')),9)),hairK=new Set(top(ref.head,2,skinK)),bad=new Set([...skinK,...hairK]);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const zi=zAt(x,y);if(typeof zi!=='number'||!zi)continue;const hs=px(x,y),k=fk(...hs);if((skinK.has(k)&&chr(hs[1],hs[2])<.42)||(zi===1&&hairK.has(k)))continue;zone[y*W+x]=zi;if(((x+y)&7)===0)hist[ZK[zi]].push(hs)}
 const base={};for(const z in hist){const cnt=new Map();for(const[h,s,l]of hist[z]){const k=chr(s,l)<.1?'n'+Math.round(l*5):'c'+Math.round(h*18)%18;cnt.set(k,(cnt.get(k)||0)+1)}
  const srt=[...cnt].sort((a,b)=>b[1]-a[1]),mk=k=>{const mem=hist[z].filter(([h,s,l])=>(chr(s,l)<.1?'n'+Math.round(l*5):'c'+Math.round(h*18)%18)===k);
   const ls=mem.map(m=>m[2]).sort((a,b)=>a-b),hs=mem.map(m=>m[0]).sort((a,b)=>a-b);return{neutral:!!k&&k[0]==='n',h:hs[hs.length>>1]||0,l:ls[ls.length>>1]||.5,key:k,n:mem.length}};
  base[z]=mk(srt[0]&&srt[0][0]);
  // vải hai màu chính (áo Kens trắng chuyển xanh): giữ cả màu thứ hai nếu đủ nhiều và khác hẳn
  if(srt[1]&&srt[1][1]>srt[0][1]*.3&&srt[1][0][0]!==srt[0][0][0])base[z].alt=mk(srt[1][0])}
 base.skin=[...skinK];base.hair=[...hairK];
 let sh=null;const smp=c.vrm&&mat.shadeMultiplyTexture;if(smp&&smp.image){const si=smp.image,cv2=document.createElement('canvas');cv2.width=W;cv2.height=H;const cx2=cv2.getContext('2d',{willReadFrequently:true});cx2.drawImage(si,0,0,W,H);sh={cv:cv2,cx:cx2,src:cx2.getImageData(0,0,W,H),map:smp,tex:null}}
 return c.look8={W,H,cv,cx,src,zone,base,tex:null,sk,mat,mp,sh}}
const chr=(s,l)=>(1-Math.abs(2*l-1))*s;
function inBase(b,h,s,l){const C=chr(s,l);if(b.neutral)return C<.14&&Math.abs(l-b.l)<(b.l>.6?.5:.3);if(C<.08)return false;let d=Math.abs(h-b.h);d=Math.min(d,1-d);return d<.095}
function applyLook8(c,lk){const L=lookPrep(c);const out=L.cx.createImageData(L.W,L.H),o=out.data,s=L.src.data;o.set(s);
 const SH=L.sh,so=SH&&L.cx.createImageData(L.W,L.H),sd=SH&&SH.src.data;if(SH)so.data.set(sd);
 const tgt={};for(const[z]of ZN)if(lk&&lk[z])tgt[z]=rgb2hsl(...[1,3,5].map(i=>parseInt(lk[z].substr(i,2),16)/255));
 if(Object.keys(tgt).length){const ZK=['','shirt','bottom','shoes'];
  for(let i=0;i<L.zone.length;i++){const zi=L.zone[i];if(!zi)continue;let z=ZK[zi];const p=i*4,hs=rgb2hsl(s[p]/255,s[p+1]/255,s[p+2]/255);
   let b=L.base[z];if(!inBase(b,...hs)){if(b.alt&&inBase(b.alt,...hs))b=b.alt;else continue}
   const t=tgt[z];if(!t)continue;const nl=Math.min(.97,Math.max(.03,t[2]+(hs[2]-b.l)*.55));const r=hsl2rgb(t[0],t[1],nl);o[p]=r[0]*255;o[p+1]=r[1]*255;o[p+2]=r[2]*255;
   if(SH){const q=so.data,hq=rgb2hsl(sd[p]/255,sd[p+1]/255,sd[p+2]/255),r2=hsl2rgb(t[0],t[1],Math.min(.97,Math.max(.03,t[2]+(hq[2]-b.l)*.55)));q[p]=r2[0]*255;q[p+1]=r2[1]*255;q[p+2]=r2[2]*255}}}
 L.cx.putImageData(out,0,0);if(SH)SH.cx.putImageData(so,0,0);
 if(c.vrm){const mk=(cv,m0)=>{const t=new THREE.CanvasTexture(cv);t.flipY=m0.flipY;t.colorSpace=m0.colorSpace;t.wrapS=m0.wrapS;t.wrapT=m0.wrapT;t.anisotropy=4;return t};
  if(!L.tex){L.tex=mk(L.cv,L.mp);L.mat.map=L.tex;if(SH){SH.tex=mk(SH.cv,SH.map);L.mat.shadeMultiplyTexture=SH.tex}L.mat.needsUpdate=true}else{L.tex.needsUpdate=true;if(SH)SH.tex.needsUpdate=true}
  return}
 if(!L.tex){L.tex=new THREE.CanvasTexture(L.cv);const m0=c.meshes[0].userData.pbr.map;L.tex.flipY=m0.flipY;L.tex.colorSpace=m0.colorSpace;L.tex.wrapS=m0.wrapS;L.tex.wrapT=m0.wrapT;L.tex.anisotropy=4;
  for(const o2 of c.meshes){o2.userData.toon.map=L.tex;o2.userData.pbr.map=L.tex;o2.userData.toon.needsUpdate=o2.userData.pbr.needsUpdate=true}}
 L.tex.needsUpdate=true}
function lookFor(A){if(A===P)return looks[A.C.key]||null;if(T2.playing){const p=PALS[rnd(PALS.length)];return{shirt:p.c[0],bottom:p.c[1],shoes:p.c[2]}}return null}
{const f=applyItems;applyItems=function(A){f(A);const lk=lookFor(A);if(lk||A.C.look8)applyLook8(A.C,lk)}}
// ---- thẻ Màu đồ trong Tủ đồ (xem trước bằng ảnh chụp nhân vật 3D) ----
document.head.insertAdjacentHTML('beforeend',`<style>
.lk-mau{grid-column:1/-1;display:flex;flex-direction:column;gap:10px}
.lk-mau h4{margin:0;font:800 15px "Baloo 2";display:flex;justify-content:space-between;align-items:center}.lk-mau h4 button{min-height:30px;padding:0 10px;font-size:12px;border-width:2px}
.sw{display:flex;gap:7px;flex-wrap:wrap}.sw button{width:38px;height:38px;min-height:0;padding:0;border-radius:50%;position:relative;border-width:3px}
.sw button[aria-pressed=true]{box-shadow:0 0 0 3px var(--y)}.sw button i{position:absolute;right:-6px;bottom:-6px;font:800 9px "Be Vietnam Pro";background:var(--ink);color:#fff;border-radius:8px;padding:1px 4px;font-style:normal;white-space:nowrap}
.pals{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:10px}.pal{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 6px 8px;border-radius:16px;font-size:12px;border:3px solid var(--ink);background:#fff;box-shadow:0 3px 0 var(--ink)}.pal img{width:100%;max-width:120px;aspect-ratio:1;object-fit:contain}.pal b{background:color-mix(in srgb,var(--pc) 28%,#fff);border:2px solid var(--ink);border-radius:999px;padding:1px 10px;font:800 13px 'Baloo 2'}.pal.on{background:#ecfdf5;border-color:#16a34a}.pal .dd{position:absolute;top:6px;left:6px}
.ic8{width:100%;height:100%;object-fit:contain;display:block}
.pal small{font-size:10px;color:var(--mut);font-weight:600;line-height:1.1}.pal.lock{opacity:.55}
#lkImg.prev{object-fit:contain;background:linear-gradient(#cfe6ff,#e9f5e1)}
</style>`);
{const f=renderLocker;renderLocker=function(){f();if(S8.tab==='mau')renderMau()}}
function curLook(){return looks[pick.me]||{}}
function setLook(z,hex){const l=Object.assign({},curLook());if(hex)l[z]=hex;else delete l[z];if(Object.keys(l).length)looks[pick.me]=l;else delete looks[pick.me];LS.set('pik_looks',looks);renderLocker()}
function renderMau(){const g=$('lkGrid');g.innerHTML='';const w=document.createElement('div');w.className='lk-mau';g.append(w);const lk=curLook();
 w.insertAdjacentHTML('beforeend','<h4>Bộ phối màu</h4>');const pg=document.createElement('div');pg.className='pals';
 {const on=!Object.keys(lk).length,b=document.createElement('button');b.className='pal'+(on?' on':'');
  b.innerHTML=`<img src="${FULL.has(pick.me)?artSrc(pick.me):IMG(pick.me)}" alt="" draggable="false"><b style="--pc:#cbd5e1">Mặc định</b>${on?'<em class="dd">Đang dùng</em>':''}`;
  b.onclick=()=>{delete looks[pick.me];LS.set('pik_looks',looks);renderLocker()};pg.append(b)}
 for(const p of PALS){const open=palOpen(p),b=document.createElement('button');b.className='pal'+(open?'':' lock');
  const on=lk.shirt===p.c[0]&&lk.bottom===p.c[1]&&lk.shoes===p.c[2];if(on)b.classList.add('on');
  b.innerHTML=`<img src="items/pal-${p.id}.png" alt="" draggable="false"><b style="--pc:${p.c[0]==='#ffffff'?p.c[1]:p.c[0]}">${p.name}</b>${open?'':'<small>🔒 '+p.mt+'</small>'}${on?'<em class="dd">Đang dùng</em>':''}`;
  b.onclick=()=>{if(!open){S8.msg='Mở bộ này khi: '+p.mt.toLowerCase()+'.';renderLocker();return}looks[pick.me]={shirt:p.c[0],bottom:p.c[1],shoes:p.c[2]};LS.set('pik_looks',looks);renderLocker()};pg.append(b)}
 w.append(pg);
 w.insertAdjacentHTML('beforeend','<h4 style="margin-top:4px">Tự chọn từng màu</h4>');
 for(const[z,zn]of ZN){w.insertAdjacentHTML('beforeend',`<h4>${zn}<button data-z="${z}">Màu gốc</button></h4>`);w.lastElementChild.querySelector('button').onclick=()=>setLook(z,null);
  const row=document.createElement('div');row.className='sw';
  for(const c of COLORS){const b=document.createElement('button');b.style.background=c.hex;b.title=c.name;b.setAttribute('aria-label',c.name);b.setAttribute('aria-pressed',lk[z]===c.hex);
   if(!colOwned(c))b.innerHTML=c.xu?'<i>xu</i>':'<i>★'+c.price+'</i>';b.onclick=()=>tapColor(c,z);row.append(b)}w.append(row)}
w.insertAdjacentHTML('beforeend','<div class="muted" style="font-size:12px;text-align:center">Màu riêng cho từng nhân vật, đổi cả trên ảnh và trong trận. Màu chỉ đổi hình, không đổi chỉ số. Tím và Hồng mua bằng xu ở đợt 3.</div>')}
function tapColor(c,z){S8.msg='';if(colOwned(c)){setLook(z,c.hex);return}
 if(c.xu){S8.msg='Màu '+c.name+' mua bằng xu, có ở đợt 3.';renderLocker();return}
 const fake={id:'mau-'+c.id,name:'Màu '+c.name,st:{},price:c.price,desc:'Dùng được cho áo, quần và giày của mọi nhân vật',col:c.hex,ic:'ao'};
 const d=document.createElement('div');d.className='lk-sheet';const can=wallet>=c.price;
 d.innerHTML=`<div class="p">${icoOf(fake)}<b>${fake.name}</b><div>${fake.desc}</div><div class="muted">${can?'Đổi ★ '+c.price+'? Còn lại ★ '+(wallet-c.price)+'.':'Cần ★ '+c.price+', anh đang có ★ '+wallet+'.'}</div>${can?'<button class="cta" data-a="buy">Đổi ★ '+c.price+'</button>':''}<button data-a="no">${can?'Thôi':'Đóng'}</button></div>`;
 d.onclick=ev=>{const a=ev.target.closest('button')?.dataset.a;if(ev.target===d||a==='no')d.remove();if(a==='buy'){wallet-=c.price;LS.set('pik_wallet',wallet);ownC.push(c.id);LS.set('pik_colors',ownC);d.remove();setLook(z,c.hex)}};document.body.append(d)}
// xem trước: dựng nhân vật vào một cảnh nhỏ, chụp ra ảnh
let pv=null;
const FULL_OK=['moon','truu','lyn','su','ian','kens'];
// đổi màu áo, quần, giày ngay trên ảnh vẽ. full/<key>-m.png (tạo bằng src/tach_vung_ao.py):
// R = vùng (85 áo, 170 quần/váy, 255 giày), G = độ phủ (mép mịn), B = 128 + độ đậm nhạt so với màu gốc. Giữ nếp vải, đổi sắc theo màu chọn.
const artImg={},artOut={};
function loadI(u){return artImg[u]||(artImg[u]=new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=u}))}
function hex2hsl(h){const r=parseInt(h.slice(1,3),16)/255,g=parseInt(h.slice(3,5),16)/255,b=parseInt(h.slice(5,7),16)/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,c=mx-mn;
 let hh=0;if(c){hh=mx===r?((g-b)/c+6)%6:mx===g?(b-r)/c+2:(r-g)/c+4;hh/=6}const s=c?c/(1-Math.abs(2*l-1)):0;return[hh,s,l]}
const artSrc=k=>'full/'+k+'.webp';
async function artLook(key,lk){const ks=lk?['shirt','bottom','shoes'].map(z=>lk[z]||''):['','',''],id=key+ks.join();
 if(!ks.some(Boolean))return artSrc(key);if(artOut[id])return artOut[id];
 const [im,mk]=await Promise.all([loadI(artSrc(key)),loadI('full/'+key+'-m.png')]);if(!im||!mk)return artSrc(key);
 const w=im.naturalWidth,h=im.naturalHeight,cv=document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d',{willReadFrequently:true});
 x.drawImage(mk,0,0);const M=x.getImageData(0,0,w,h).data;x.clearRect(0,0,w,h);x.drawImage(im,0,0);const D=x.getImageData(0,0,w,h),P=D.data;
 const T=ks.map(c=>c?hex2hsl(c):null),hue=(p,q,t)=>{t=(t%1+1)%1;return t<1/6?p+(q-p)*6*t:t<.5?q:t<2/3?p+(q-p)*(2/3-t)*6:p};
 for(let i=0;i<P.length;i+=4){const z=Math.round(M[i]/85)-1;if(z<0||!T[z]||!M[i+1])continue;
  const c=M[i+1]/255,dl=(M[i+2]-128)/127,[th,ts,tl]=T[z],nl=Math.min(1,Math.max(0,tl+dl*.55)),q=nl<.5?nl*(1+ts):nl+ts-nl*ts,p=2*nl-q;
  P[i]=P[i]*(1-c)+hue(p,q,th+1/3)*255*c;P[i+1]=P[i+1]*(1-c)+hue(p,q,th)*255*c;P[i+2]=P[i+2]*(1-c)+hue(p,q,th-1/3)*255*c}
 x.putImageData(D,0,0);return artOut[id]=cv.toDataURL('image/webp',.92)}
// ảnh toàn thân vẽ bằng Gemini (site/full/<key>.png): hiện mặc định; nút 3D hoặc tab Màu đồ cho xem nhân vật 3D mặc đúng đồ
const FULL=new Set(FULL_OK);
async function lookPreview(){const key=pick.me,img=$('lkImg'),tg=$('lk3d'),art=FULL.has(key)&&!/v3d/.test(HASH); // anh Trung 13/12: chỉ hiện ảnh vẽ, bỏ xem 3D (#v3d: xem 3D để kiểm tra màu trong trận)
 if(tg)tg.hidden=true;
 img.classList.toggle('art',art);if(art){img.dataset.k='';const u=await artLook(key,looks[key]);if(pick.me===key)img.src=u;return}
 if(img.dataset.k!==key){img.src=IMG(key);img.dataset.k=key}
 if(!cache[key])cache[key]=await buildChar(key);const c=cache[key];if(!c.wrap.parent||c.wrap.parent.type==='Scene'){}dress(c,eqIds());
 if(!pv){pv={sc:new THREE.Scene(),cam:new THREE.PerspectiveCamera(30,.8,.1,20),rt:new THREE.WebGLRenderTarget(256,320,{samples:4})};pv.sc.add(new THREE.HemisphereLight(0xffffff,0x8899aa,2.2));const dl=new THREE.DirectionalLight(0xffffff,1.6);dl.position.set(1,3,4);pv.sc.add(dl)}
 applyLook8(c,looks[key]||null);const par=c.wrap.parent,pp=c.wrap.position.clone(),pq=c.wrap.quaternion.clone();pv.sc.add(c.wrap);c.wrap.position.set(0,0,0);c.wrap.quaternion.identity();c.wrap.updateMatrixWorld(true);
 const h=CH[key].h;pv.cam.position.set(0,h*.55,h*2.5);pv.cam.lookAt(0,h*.5,0);
 const old=R.getRenderTarget();R.setRenderTarget(pv.rt);R.setClearColor(0x000000,0);R.clear();R.render(pv.sc,pv.cam);const buf=new Uint8Array(256*320*4);R.readRenderTargetPixels(pv.rt,0,0,256,320,buf);R.setRenderTarget(old);
 pv.sc.remove(c.wrap);if(par){par.add(c.wrap);c.wrap.position.copy(pp);c.wrap.quaternion.copy(pq)}
 const cv=document.createElement('canvas');cv.width=256;cv.height=320;const x=cv.getContext('2d'),id=x.createImageData(256,320);for(let y=0;y<320;y++)id.data.set(buf.subarray((319-y)*1024,(320-y)*1024),y*1024);x.putImageData(id,0,0);
 if(!$('locker').hidden&&!img.classList.contains('art'))img.src=cv.toDataURL()}
window.__pik.items.looks=()=>looks;window.__pik.items.lookPrep=k=>cache[k]&&lookPrep(cache[k]).base;
// ---- chọn sân (bước 9) ----
// Trận thường, Thử thách ngày và bài tập dùng sân đã chọn (prefs.court); trận giải dùng sân của vòng (TOUR_COURT).
{const m=HASH.match(/court=(\w+)/);if(m&&COURTS_INFO[m[1]])prefs.court=m[1]}
const myCourt=()=>COURTS_INFO[prefs.court]?prefs.court:'park';
onHook('point',()=>{venCheer=1});window.__cheer=()=>{venCheer=1};
onHook('start',()=>{let k=myCourt();if(T2.playing){const t=tourOf(T2.lvl);if(t&&TOUR_COURT[t.round])k=TOUR_COURT[t.round]}setVenue(k)});
{const f=startDrill;startDrill=async id=>{setVenue(myCourt());return f(id)}}
function courtUI(){$('courtN').textContent=COURTS_INFO[myCourt()].name}
function renderCourtPick(){const L=$('cpL');L.innerHTML='';
 for(const[k,v]of Object.entries(COURTS_INFO)){const b=document.createElement('button');b.setAttribute('aria-pressed',k===myCourt());
  b.innerHTML=`<img alt="" src="courts/${k}.jpg"><span><b>${v.ic} ${v.name}</b><small>${v.sub}</small></span>`;
  b.onclick=()=>{prefs.court=k;savePrefs();courtUI();$('courtPick').hidden=true};L.append(b)}}
$('bCourt').onclick=()=>{renderCourtPick();$('courtPick').hidden=false};$('cpX').onclick=()=>{$('courtPick').hidden=true};
courtUI();
// biểu tượng nhân vật (Gemini) cạnh tên trên bảng tỉ số
onHook('start',()=>{for(const[id,k,pre]of[['nP',pick.me,1],['nA',pick.ai,0]]){const n=$(id);if(!n)continue;let im=n.parentNode.querySelector('img.hav');
 if(!im){im=document.createElement('img');im.className='hav';im.alt='';pre?n.before(im):n.after(im)}im.src=AV(k)}});
document.head.insertAdjacentHTML('beforeend','<style>.hav{width:22px;height:22px;border-radius:50%;flex:none;align-self:center}</style>');
