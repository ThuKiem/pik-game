// ================= ĐỢT 3 · BƯỚC 5: GIẢI NHÓM TỰ TẠO =================
// Chủ giải tạo giải, gửi mã 6 ký tự / link #giai-XXXXXX. Chưa có tài khoản: mỗi máy giữ "vé" (key) của mình trong localStorage.
// Giải lưu trên Supabase qua các hàm gt_* (supabase/giai-nhom.sql). Bảng không mở cho trang web đọc thẳng.
// Máy chủ chỉ giữ: người chơi, thứ tự bốc thăm (draw), kết quả trận. Lịch đấu, bảng xếp hạng, ai vào vòng sau đều tính ở đây (gnModel).
// Trận người với người: hai người bấm "Vào phòng đấu", game tự nối 2 máy (phòng 'g<MÃ>-<trận>'), người ở ghế a là chủ trận và ghi kết quả.
// Trận gặp máy: đánh ngay trên máy mình như Đấu với máy. Máy gặp máy: tính sẵn theo mã giải nên máy nào tính cũng ra cùng kết quả.
// Thử cục bộ: thêm "gnlocal" vào đuôi # để gọi máy chủ giả ở localhost:8766 (Postgres cục bộ).
const GN_SB=HASH.includes('gnlocal')?'http://localhost:8766':'https://hcelgesrwficvxidhgsa.supabase.co';
const GN_KEY='sb_publishable_kgkRpiU6rvYhqJYAOro7yQ_JLcBXWZ7';
const GN_FMT={rr:{name:'Vòng tròn',sub:'Ai cũng gặp nhau',min:3,max:8,sizes:[4,5,6,7,8]},ko:{name:'Loại trực tiếp',sub:'Thua là dừng',min:3,max:16,sizes:[4,8,16]},gko:{name:'Bảng + loại',sub:'Như giải lớn',min:8,max:16,sizes:[8,12,16]}};
// sân của giải: các sân game có (thứ tự hiện trên màn tạo giải, sân thêm sau tự vào cuối). cfg.court='random': mỗi trận một sân ngẫu nhiên
const GN_COURTS=[...new Set(['park','ciputra','lantern','hall',...Object.keys(COURTS_INFO)])].filter(k=>COURTS_INFO[k]);
const GRP={view:'list',code:'',T:null,mine:LS.get('pik_gn',{}),busy:false,err:'',poll:0,cur:null,play:null,saved:null,form:null,open:null,pend:LS.get('pik_gn_pend',[])};
window.__pik.gn=GRP;GRP.api=()=>({over:w=>showOver(w),gnModel,gnReport,gnPlayBot,gnEnterRoom,gnLoad,renderGn,gnGo});
const gnSave=()=>LS.set('pik_gn',GRP.mine),gnSavePend=()=>LS.set('pik_gn_pend',GRP.pend);
async function gnRpc(fn,args){
 const r=await fetch(GN_SB+'/rest/v1/rpc/'+fn,{method:'POST',headers:{'Content-Type':'application/json',apikey:GN_KEY},body:JSON.stringify(args||{})});
 const j=await r.json().catch(()=>null);
 if(!r.ok)throw Object.assign(new Error(j?.message||'Lỗi máy chủ '+r.status),{status:r.status});
 if(fn==='gt_report'&&j?.code!==args.p_code)throw new Error('Chưa nhận xác nhận kết quả');
 return j}
const gnEsc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const gnLink=c=>location.origin+location.pathname+'#giai-'+c;

// ---------- lịch đấu và xếp hạng (tính từ draw + kết quả) ----------
function gnHash(s){let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0}
// máy gặp máy: kết quả cố định theo mã giải + mã trận
function gnSim(T,k,a,b){const h=gnHash(T.code+k),to=T.cfg.to||11,lo=2+h%(to-3);return(h>>8)%2?[a,b,to,lo]:[a,b,lo,to]}
function gnRR(list,pre){ // vòng tròn kiểu xoay vòng: list là ghế theo thứ tự bốc thăm
 const a=list.slice();if(a.length%2)a.push(-1);const n=a.length,R=[];
 for(let r=0;r<n-1;r++){const ms=[];for(let i=0;i<n/2;i++){const x=a[i],y=a[n-1-i];if(x>=0&&y>=0)ms.push({k:pre+(r+1)+'-'+i,a:r%2?y:x,b:r%2?x:y})}R.push(ms);a.splice(1,0,a.pop())}
 return R}
// sân của một trận: cố định theo mã giải + mã trận nên hai máy của trận 2 máy cùng ra một sân
function gnCourt(T,k){const c=T.cfg.court;if(c==='random')return GN_COURTS[gnHash(T.code+'|san|'+k)%GN_COURTS.length];return COURTS_INFO[c]?c:GN_COURTS[0]}
const gnCourtName=T=>T.cfg.court==='random'?'Ngẫu nhiên':COURTS_INFO[T.cfg.court]?COURTS_INFO[T.cfg.court].name:'';
function gnSeedOrder(P){let o=[1];while(o.length<P){const m=o.length*2;o=o.flatMap(s=>[s,m+1-s])}return o}
function gnStand(T,slots,ms){
 const S=new Map(slots.map(s=>[s,{s,w:0,l:0,pf:0,pa:0,n:0}]));
 for(const m of ms){if(!m.res)continue;const A=S.get(m.a),B=S.get(m.b);if(!A||!B)continue;const[sa,sb]=[m.res.sa,m.res.sb];
  A.n++;B.n++;A.pf+=sa;A.pa+=sb;B.pf+=sb;B.pa+=sa;if(sa>sb){A.w++;B.l++}else{B.w++;A.l++}}
 const L=[...S.values()],h2h=(x,y)=>{const m=ms.find(m=>m.res&&((m.a===x&&m.b===y)||(m.a===y&&m.b===x)));if(!m)return 0;const wx=(m.a===x)===(m.res.sa>m.res.sb);return wx?-1:1};
 const tie=o=>L.filter(p=>p.w===o.w).length;
 return L.sort((x,y)=>y.w-x.w||(tie(x)===2?h2h(x.s,y.s):0)||(y.pf-y.pa)-(x.pf-x.pa)||y.pf-x.pf||x.s-y.s)}
const GN_KON=['Chung kết','Bán kết','Tứ kết','Vòng 1/8'];
// loại trực tiếp từ danh sách vào vòng E (độ dài lũy thừa của 2, null = ô trống)
function gnKO(E,res,pre){const st=[];let cur=E,r=0,champ=null;const total=Math.log2(E.length);
 while(cur.length>1){const ms=[],nx=[];
  for(let i=0;i<cur.length;i+=2){const a=cur[i],b=cur[i+1],k=pre+r+'-'+(i/2);
   if(a===undefined||b===undefined){nx.push(undefined);ms.push({k,a:a??null,b:b??null,wait:true});continue} // chưa biết người
   if(a===null||b===null){nx.push(a===null?b:a);continue} // được miễn đấu
   const m={k,a,b,res:res[k]||null};ms.push(m);nx.push(m.res?(m.res.sa>m.res.sb?m.res.a:m.res.b):undefined)}
  st.push({name:GN_KON[total-1-r]||'Vòng '+(r+1),ms});cur=nx;r++}
 if(cur[0]!=null)champ=cur[0];return{st,champ}}
function gnModel(T){
 const res={};for(const m of T.matches||[])res[m.k]={a:m.a,b:m.b,sa:m.sa,sb:m.sb,by:m.by};
 // kết quả lưu theo a,b lúc ghi; fix() quay về đúng chiều a,b của trận trong lịch
 const fix=m=>{const r=res[m.k];if(!r)return null;return r.a===m.a?{sa:r.sa,sb:r.sb,a:r.a,b:r.b,by:r.by}:{sa:r.sb,sb:r.sa,a:r.b,b:r.a,by:r.by}};
 const D=T.draw||[],f=T.cfg.fmt,out={stages:[],tables:[],champ:null,all:[]};
 if(!D.length)return out;
 if(f==='rr'){const R=gnRR(D,'r');R.forEach((ms,i)=>{ms.forEach(m=>m.res=fix(m));out.stages.push({name:'Lượt '+(i+1),ms})});
  const all=R.flat(),done=all.every(m=>m.res);out.tables.push({name:D.length+' người',rows:gnStand(T,D,all),up:done?1:0});
  if(done)out.champ=out.tables[0].rows[0].s}
 else if(f==='ko'){const P=Math.max(2,2**Math.ceil(Math.log2(D.length))),E=gnSeedOrder(P).map(s=>s<=D.length?D[s-1]:null);
  const ko=gnKO(E,res,'k');ko.st.forEach(s=>s.ms.forEach(m=>{if(!m.wait)m.res=fix(m)}));out.stages=ko.st;out.champ=ko.champ}
 else{const G=D.length<=11?2:4,groups=[...Array(G)].map(()=>[]);D.forEach((s,i)=>{const r=Math.floor(i/G),g=r%2?G-1-i%G:i%G;groups[g].push(s)});
  const gms=groups.map((g,gi)=>gnRR(g,'g'+gi+'-'));const rounds=Math.max(...gms.map(x=>x.length));
  for(let r=0;r<rounds;r++){const ms=gms.flatMap((x,gi)=>(x[r]||[]).map(m=>Object.assign(m,{g:gi})));ms.forEach(m=>m.res=fix(m));out.stages.push({name:'Vòng bảng · Lượt '+(r+1),ms,grp:1})}
  const allG=gms.flat(2),gdone=allG.every(m=>m.res);
  groups.forEach((g,gi)=>out.tables.push({name:'Bảng '+'ABCD'[gi],rows:gnStand(T,g,allG.filter(m=>m.g===gi)),up:gdone?2:0}));
  const top=out.tables.map(t=>t.rows.map(o=>o.s));
  const E=gdone?(G===2?[top[0][0],top[1][1],top[1][0],top[0][1]]:[top[0][0],top[1][1],top[2][0],top[3][1],top[1][0],top[0][1],top[3][0],top[2][1]]):[...Array(G*2)].map(()=>undefined);
  const ko=gnKO(E,res,'k');ko.st.forEach(s=>s.ms.forEach(m=>{if(!m.wait)m.res=fix(m)}));out.stages.push(...ko.st);out.champ=gdone?ko.champ:null}
 out.all=out.stages.flatMap(s=>s.ms.map(m=>Object.assign(m,{stage:s.name})));
 return out}
const gnP=(T,s)=>(T.players||[]).find(p=>p.slot===s)||{name:'?',ch:'moon'};
const gnMe=T=>{const m=GRP.mine[T.code];return m?m.slot:-1};
const gnIsOwner=T=>!!(GRP.mine[T.code]&&GRP.mine[T.code].owner);
const gnPlayable=m=>!m.wait&&!m.res&&m.a!=null&&m.b!=null;

// ---------- giao tiếp máy chủ ----------
async function gnLoad(code){const T=await gnRpc('gt_get',{p_code:code});if(!T)throw new Error('Không tìm thấy giải '+code+'.');GRP.T=T;return T}
function gnErr(e){GRP.err=e&&e.message?e.message:String(e);GRP.busy=false;renderGn()}
async function gnReport(T,m,sa,sb,by){
 const me=GRP.mine[T.code];if(!me)return;
 // tính trước xem trận này có làm xong giải không
 const T2b=Object.assign({},T,{matches:(T.matches||[]).filter(x=>x.k!==m.k).concat([{k:m.k,a:m.a,b:m.b,sa,sb,by:by||'play'}])}),M2=gnModel(T2b);
 const args={p_code:T.code,p_key:by==='owner'||by==='forfeit'?me.owner:me.key,p_mkey:m.k,p_a:m.a,p_b:m.b,p_sa:sa,p_sb:sb,p_by:by||'play',p_champ:M2.champ!=null?M2.champ:null};
 const same=a=>a.p_code===args.p_code&&a.p_mkey===args.p_mkey;
 try{
  const n=await gnRpc('gt_report',args);
  if(n.code===GRP.code)GRP.T=n;
  GRP.pend=GRP.pend.filter(a=>!same(a));
  gnSavePend();
  return n;
 }catch(e){
  if(!e.status||e.status>=500||[408,429].includes(e.status)){
   GRP.pend=GRP.pend.filter(a=>!same(a));
   GRP.pend.push(args);
   gnSavePend();
  }
  throw e;
 }
}
let gnSending=null;
async function gnFlush(){
 if(gnSending)return gnSending;
 gnSending=gnRetryPending();
 try{await gnSending}finally{gnSending=null}
}
async function gnRetryPending(){
 for(const result of GRP.pend.slice()){
  if(!GRP.pend.includes(result))continue;
  try{await gnRpc('gt_report',result)}
  catch{continue}
  GRP.pend=GRP.pend.filter(a=>a!==result);
  gnSavePend();
 }
}
// trận máy gặp máy đã đủ người: ghi luôn (máy chủ giữ kết quả đầu tiên)
async function gnAutoSim(){for(let i=0;i<24;i++){const T=GRP.T;if(!T||T.state!=='play'||!GRP.mine[T.code])return;
 const M=gnModel(T),m=M.all.find(m=>gnPlayable(m)&&gnP(T,m.a).bot&&gnP(T,m.b).bot);if(!m)return;
 const[,,sa,sb]=gnSim(T,m.k,m.a,m.b);try{await gnReport(T,m,sa,sb,'sim')}catch(e){return}}}

// ---------- giao diện ----------
document.head.insertAdjacentHTML('beforeend',`<style>
.gn-in{height:52px;border:3px solid var(--ink);border-radius:14px;padding:0 14px;font:700 17px "Be Vietnam Pro";background:#fff;width:100%;box-sizing:border-box;color:var(--ink)}
.gn-chips{display:flex;gap:8px;flex-wrap:wrap}.gn-chips button{min-height:40px;padding:4px 14px;border-radius:12px}.gn-chips button[aria-pressed=true]{background:var(--ink);color:#fff}
.gn-card{background:#fff;border:3px solid var(--ink);border-radius:18px;padding:12px 14px;display:flex;gap:12px;align-items:center;text-align:left;width:100%;font-weight:400}
.gn-card .ic{font-size:32px;flex:none}.gn-card b{font:800 19px/1.1 "Baloo 2";display:block}.gn-card small{font-size:12px;color:var(--mut);font-weight:600;display:block}.gn-card small.ok{color:#15803d}
.gn-card .go{margin-left:auto;font:800 13px "Be Vietnam Pro";background:var(--y);border:2px solid var(--ink);border-radius:10px;padding:4px 8px;white-space:nowrap}
.gn-card.old{opacity:.7}
.gn-code{font:800 46px/1 "Baloo 2";letter-spacing:6px;text-align:center}
.gn-slot{display:flex;align-items:center;gap:10px;padding:7px 0;border-top:2px solid var(--line)}.gn-slot:first-of-type{border-top:0}
.gn-slot img{width:40px;height:40px;border-radius:10px;border:2px solid var(--ink);object-fit:cover;object-position:50% 8%}
.gn-slot .e{width:40px;height:40px;border-radius:10px;border:3px dashed #94a3b8;box-sizing:border-box}
.gn-slot b{flex:1;font-size:15px}.gn-slot span{font-size:12px;font-weight:700;color:var(--mut)}.gn-slot .own{color:#b45309}
.gn-slot .x{min-height:30px;width:30px;padding:0;border-radius:9px;font-size:14px;border-width:2px}
.gn-m{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:6px;background:#fff;border:3px solid var(--ink);border-radius:16px;padding:8px 10px;width:100%;font-weight:400;min-height:0}
.gn-m .p{display:flex;align-items:center;gap:6px;font-weight:800;font-size:14px;min-width:0}.gn-m .p:last-child{justify-content:flex-end}.gn-m .p span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gn-m img{width:30px;height:30px;border-radius:8px;border:1.5px solid var(--ink);object-fit:cover;object-position:50% 8%;flex:none}
.gn-m .s{font:800 18px "Baloo 2";text-align:center;min-width:56px}.gn-m .p.win{color:#15803d}.gn-m .s small{display:block;font:700 10px "Be Vietnam Pro";color:var(--mut)}
.gn-m.you{box-shadow:0 0 0 3px #bfdbfe}
.gn-ed{display:flex;gap:6px;align-items:center;justify-content:center;flex-wrap:wrap;padding:6px 0 2px}.gn-ed input{width:56px;height:40px;border:3px solid var(--ink);border-radius:10px;text-align:center;font:800 18px "Baloo 2"}
.gn-ed button{min-height:38px;font-size:13px;padding:4px 10px;border-radius:10px}
.gn-my{background:#fff7d6;border:3px solid var(--ink);border-radius:18px;padding:12px;box-shadow:0 0 0 4px var(--y)}
.gn-my .h{font-size:11px;font-weight:800;color:var(--mut);text-transform:uppercase;letter-spacing:.4px}
.gn-my .gvs{display:flex;align-items:center;gap:10px;margin:6px 0 10px}.gn-my .gvs img{width:52px;height:52px;border-radius:12px;border:2px solid var(--ink);object-fit:cover;object-position:50% 8%}
.gn-my .gvs b{font:800 20px/1.1 "Baloo 2"}.gn-my .gn-st{font-size:13px;font-weight:700;color:var(--mut)}.gn-my .gn-st.on{color:#15803d}.gn-my .gn-st.on::before{content:"";display:inline-block;width:9px;height:9px;border-radius:50%;background:#22c55e;margin-right:5px}
.gn-my .cta{height:54px;font-size:20px;width:100%}
.gn-more{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.gn-more button{min-height:34px;font-size:12px;padding:2px 10px;border-radius:10px}
.gn-tog{display:flex;align-items:center;gap:10px;background:#fff;border:3px solid var(--ink);border-radius:14px;padding:8px 12px;font-weight:700;font-size:14px;text-align:left;width:100%}
.gn-tog i{margin-left:auto;width:46px;height:26px;border-radius:13px;background:#94a3b8;position:relative;flex:none}.gn-tog i::after{content:"";position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:left .15s}
.gn-tog[aria-pressed=true] i{background:#16a34a}.gn-tog[aria-pressed=true] i::after{left:23px}
.gn-tog small{display:block;font-size:11px;color:var(--mut);font-weight:600}
.gn-err{text-align:center;font-size:14px;font-weight:700;color:#b91c1c}
.gn-champ{text-align:center}.gn-champ .c{font-size:64px;line-height:1.1}.gn-champ b{font:800 24px "Baloo 2";display:block}
.gn-tabs{margin-bottom:2px}
#gnOver{display:flex;flex-direction:column;gap:10px}
</style>`);
$('home').insertAdjacentHTML('afterend',`<section class="scr" id="gn" hidden><div class="col">
 <div class="top"><button class="rnd" id="gnBack" aria-label="Quay lại"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><div class="ttl" id="gnTtl">Đánh giải</div></div>
 <div id="gnBody" style="display:flex;flex-direction:column;gap:12px;flex:1"></div>
</div></section>`);
SCR.push('gn');
$('over').querySelector('.panel').insertAdjacentHTML('beforeend','<div id="gnOver" hidden></div>');
// Màn Đánh giải: thêm ô chuyển "Đấu với máy | Giải nhóm"
const gnSegHtml=on=>`<div class="seg gn-tabs" role="radiogroup"><button role="radio" data-k="bot" aria-checked="${on==='bot'}">Đấu với máy<small>Giành cúp</small></button><button role="radio" data-k="gn" aria-checked="${on==='gn'}">Giải nhóm<small>Đánh với bạn bè</small></button></div>`;
$('tLv').insertAdjacentHTML('beforebegin',gnSegHtml('bot'));
$('tour').querySelector('.gn-tabs [data-k=gn]').onclick=()=>gnGo('list');
$('gnBack').onclick=()=>{if(GRP.view==='list')goBack('home');else gnGo('list')};
function gnGo(v,code){GRP.view=v;GRP.err='';if(code!==undefined)GRP.code=code;if(v==='list')GRP.T=null,GRP.open=null;
 if($('gn').hidden){NAV.back=NAV.cur==='tour';show('gn')}renderGn();
 if(v==='list')gnRefreshList();if(v==='tour'&&GRP.code)gnRefresh()}
{const f=show;show=function(id){f(id);$('gn').hidden=id!=='gn';if(id!=='gn')clearInterval(GRP.poll);else{clearInterval(GRP.poll);GRP.poll=setInterval(()=>{if(document.visibilityState==='visible'&&GRP.view==='tour'&&!$('gn').hidden)gnRefresh(true)},5000)}}}
{const b=$('bTour');if(b){const f=b.onclick;b.onclick=e=>{if(LS.get('pik_tour_tab','bot')==='gn')gnGo('list');else f&&f(e)}}}
async function gnRefreshList(){const codes=Object.keys(GRP.mine);if(!codes.length)return;
 try{const L=await gnRpc('gt_list',{p_codes:codes});GRP.list=L;renderGn()}catch(e){GRP.list=GRP.list||null}}
async function gnRefresh(quiet){if(!GRP.code)return;
 try{await gnFlush();const T=await gnLoad(GRP.code);GRP.err='';
  const sig=JSON.stringify([T.ver,T.players.map(p=>p.here)]);if(quiet&&sig===GRP.sig)return;GRP.sig=sig;
  renderGn();if(GRP.mine[T.code])gnAutoSim().then(()=>{if(GRP.T&&GRP.T.ver!==T.ver)renderGn()})}
 catch(e){if(!quiet)gnErr(e)}}
const gnB=()=>$('gnBody');
function gnAdd(h){gnB().insertAdjacentHTML('beforeend',h);return gnB().lastElementChild}
function gnBtn(h,fn,cls){const b=gnAdd(`<button class="${cls||''}">${h}</button>`);b.onclick=fn;return b}
function renderGn(){if($('gn').hidden)return;const B=gnB();B.innerHTML='';
 $('gnTtl').textContent=GRP.view==='list'?'Đánh giải':GRP.view==='new'?'Tạo giải nhóm':GRP.T?GRP.T.name:'Giải nhóm';
 if(GRP.view==='list')gnViewList();else if(GRP.view==='new')gnViewNew();else gnViewTour();
 if(GRP.err)B.insertAdjacentHTML('afterbegin',`<div class="gn-err">${gnEsc(GRP.err)}</div>`)}
function gnSum(T){const M=gnModel(T),me=gnMe(T),f=GN_FMT[T.cfg.fmt]||GN_FMT.rr,n=T.players.length;
 if(T.state==='cancel')return['❌','Đã hủy',''];
 if(T.state==='done'||M.champ!=null){const c=T.champ!=null?T.champ:M.champ;return[c===me?'🥇':'🏁','Đã xong · '+(c===me?'Bạn vô địch':gnEsc(gnP(T,c).name)+' vô địch'),'']}
 if(T.state==='lobby')return['⏳',f.name+' · đang chờ '+n+'/'+T.cfg.max+' người',gnIsOwner(T)?'Bạn là chủ giải':''];
 const mine=M.all.filter(m=>gnPlayable(m)&&(m.a===me||m.b===me)),dn=M.all.filter(m=>m.res).length;
 return['🏆',f.name+' · '+n+' người · '+dn+'/'+M.all.filter(m=>!m.wait).length+' trận',mine.length?'Có trận của bạn: đấu '+gnEsc(gnP(T,mine[0].a===me?mine[0].b:mine[0].a).name):'']}
function gnViewList(){
 LS.set('pik_tour_tab','gn');
 const seg=gnAdd(gnSegHtml('gn'));seg.querySelector('[data-k=bot]').onclick=()=>{LS.set('pik_tour_tab','bot');NAV.back=true;show('tour')};
 gnAdd('<div class="muted">Một người tạo giải, gửi mã cho cả nhóm. Mỗi trận hai người cùng bấm Vào phòng đấu, đánh 2 máy như Tạo phòng chơi. Kết quả tự ghi vào giải.</div>');
 const codes=Object.keys(GRP.mine).sort((a,b)=>(GRP.mine[b].t||0)-(GRP.mine[a].t||0));
 if(codes.length){gnAdd('<div class="tsec">Giải của bạn</div>');
  for(const c of codes){const T=(GRP.list||[]).find(x=>x&&x.code===c);
   const[ic,l1,l2]=T?gnSum(T):['⏳','Mã '+c,'Đang tải…'];
   const b=gnBtn(`<span class="ic">${ic}</span><span><b>${gnEsc(T?T.name:GRP.mine[c].name||c)}</b><small>${l1}</small>${l2?`<small class="ok">${l2}</small>`:''}</span><span class="go">Vào ▶</span>`,()=>gnGo('tour',c),'gn-card'+(T&&/done|cancel/.test(T.state)?' old':''))}}
 // Trung 14/12: không đẩy ô nhập mã và nút Tạo giải mới xuống đáy màn, để ngay dưới phần trên
 gnAdd('<div class="lbl" style="text-align:center;margin-top:10px">Có mã giải của bạn bè?</div>');
 const w=gnAdd('<div style="display:flex;gap:8px"><input class="gn-in" id="gnCodeIn" maxlength="6" autocomplete="off" autocapitalize="characters" placeholder="Mã giải 6 ký tự" style="letter-spacing:2px;text-align:center"><button style="flex:none">Vào</button></div>');
 const inp=w.querySelector('input'),go=w.querySelector('button');inp.value=GRP.typed||'';
 const ok=()=>/^[A-Z0-9]{6}$/.test(inp.value);go.disabled=!ok();
 inp.oninput=()=>{inp.value=inp.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);GRP.typed=inp.value;go.disabled=!ok()};
 go.onclick=()=>{if(ok())gnGo('tour',inp.value)};
 const c=gnBtn('Tạo giải mới<small>Bạn là chủ giải, mời cả nhóm</small>',()=>gnGo('new'),'cta')}
function gnViewNew(){
 const F=GRP.form=GRP.form||{name:'Giải của '+myName(),fmt:'rr',max:6,to:11,court:'ciputra',diff:DIFF[diff]?diff:'mid',bots:true};
 if(F.court!=='random'&&!COURTS_INFO[F.court])F.court=GN_COURTS[0];
 gnAdd('<div class="lbl">Tên giải</div>');const n=gnAdd('<input class="gn-in" maxlength="40">');n.value=F.name;n.oninput=()=>F.name=n.value;
 gnAdd('<div class="lbl">Thể thức</div>');const s=gnAdd('<div class="seg3t" role="radiogroup"></div>');
 for(const[k,f]of Object.entries(GN_FMT)){const b=document.createElement('button');b.setAttribute('role','radio');b.setAttribute('aria-checked',F.fmt===k);b.innerHTML=`${f.name}<small>${f.sub}</small>`;
  b.onclick=()=>{F.fmt=k;if(!f.sizes.includes(F.max))F.max=f.sizes[Math.min(1,f.sizes.length-1)];renderGn()};s.append(b)}
 const chips=(lbl,list,cur,set)=>{gnAdd(`<div class="lbl">${lbl}</div>`);const w=gnAdd('<div class="gn-chips"></div>');
  for(const[v,t]of list){const b=document.createElement('button');b.textContent=t;b.setAttribute('aria-pressed',v===cur);b.onclick=()=>{set(v);renderGn()};w.append(b)}};
 const f=GN_FMT[F.fmt];
 chips('Số người tối đa',f.sizes.map(v=>[v,String(v)]),F.max,v=>F.max=v);
 chips('Mỗi trận chạm',[[11,'11 điểm'],[15,'15 điểm'],[21,'21 điểm']],F.to,v=>F.to=v);
 chips('Sân đấu',[...GN_COURTS.map(k=>[k,COURTS_INFO[k].name]),['random','Ngẫu nhiên']],F.court,v=>F.court=v);
 chips('Mức máy hỗ trợ (và máy đánh thay)',['easy','mid','hard','pro'].filter(k=>DIFF[k]).map(k=>[k,DIFF[k].name]),F.diff,v=>F.diff=v);
 const t=gnBtn(`<span>Thiếu người thì thêm máy<small>Trận gặp máy đánh trên máy mình, như Đấu với máy</small></span><i></i>`,()=>{F.bots=!F.bots;renderGn()},'gn-tog');t.setAttribute('aria-pressed',F.bots);
 gnAdd(`<div class="muted">Luật chuẩn. Bạn vào giải với tên <b>${gnEsc(myName())}</b> và nhân vật <b>${CH[pick.me].name}</b>.</div>`);
 gnAdd('<div class="grow"></div>');
 const go=gnBtn('Tạo giải<small>Nhận mã giải để gửi nhóm</small>',async()=>{if(GRP.busy)return;const nm=(F.name||'').trim();if(!nm){GRP.err='Đặt tên giải trước đã.';renderGn();return}
  GRP.busy=true;go.disabled=true;
  try{const r=await gnRpc('gt_create',{p_name:nm,p_cfg:{fmt:F.fmt,max:F.max,to:F.to,court:F.court,diff:F.diff,bots:F.bots},p_pname:myName(),p_ch:pick.me});
   GRP.mine[r.code]={key:r.key,owner:r.owner,slot:r.slot,name:nm,t:Date.now()};gnSave();GRP.busy=false;GRP.form=null;gnGo('tour',r.code)}catch(e){gnErr(e)}},'cta')}
function gnPlayerRow(T,p,me){const own=p.slot===0;
 return `<div class="gn-slot"><img src="${AV(CH[p.ch]?p.ch:'moon')}" alt=""><b>${gnEsc(p.name)} · ${CH[p.ch]?CH[p.ch].name:''}${p.slot===me?' (bạn)':''}</b><span class="${own?'own':''}">${own?'Chủ giải':p.bot?'Máy':'✓'}</span>${gnIsOwner(T)&&!own&&T.state==='lobby'?`<button class="x" data-kick="${p.slot}" aria-label="Mời ra">✕</button>`:''}</div>`}
function gnViewTour(){const T=GRP.T;
 if(!T||T.code!==GRP.code){gnAdd('<div class="muted">Đang tải giải '+gnEsc(GRP.code)+'…</div>');return}
 const me=gnMe(T),f=GN_FMT[T.cfg.fmt]||GN_FMT.rr,info=`${f.name} · chạm ${T.cfg.to} · sân ${gnCourtName(T)}${T.cfg.court==='random'?' (mỗi trận một sân)':''} · mức ${DIFF[T.cfg.diff]?DIFF[T.cfg.diff].name:'Vừa'}`;
 if(GRP.mine[T.code])GRP.mine[T.code].name=T.name;
 if(T.state==='cancel'){gnAdd('<div class="gn-champ"><div class="c">❌</div><b>Chủ giải đã hủy giải này</b></div>');gnForget(T);return}
 if(T.state==='lobby')return gnViewLobby(T,me,info);
 const M=gnModel(T),champ=T.champ!=null?T.champ:M.champ;
 if(champ!=null){const p=gnP(T,champ);gnAdd(`<div class="gn-champ"><div class="c">${champ===me?'🥇':'🏆'}</div><b>${champ===me?'Bạn vô địch!':gnEsc(p.name)+' vô địch'}</b><div class="muted">${gnEsc(p.name)} · ${CH[p.ch]?CH[p.ch].name:''} · ${gnEsc(T.name)}</div></div>`)}
 // trận của mình
 const mine=M.all.filter(m=>gnPlayable(m)&&(m.a===me||m.b===me));
 if(mine.length){const sel=mine.find(m=>m.k===GRP.pickM)||mine[0],o=gnP(T,sel.a===me?sel.b:sel.a);
  const here=!o.bot&&o.here===sel.k;
  const box=gnAdd(`<div class="gn-my"><div class="h">Trận của bạn · ${gnEsc(sel.stage)}</div><div class="gvs"><img src="${AV(CH[o.ch]?o.ch:'moon')}" alt=""><div><b>${gnEsc(o.name)} · ${CH[o.ch]?CH[o.ch].name:''}</b><div class="gn-st ${here?'on':''}">${o.bot?'Máy đánh, bạn đánh ngay trên máy mình':here?gnEsc(o.name)+' đang chờ trong phòng đấu':'Hẹn '+gnEsc(o.name)+' rồi cùng bấm Vào phòng đấu'}</div></div></div></div>`);
  const b=document.createElement('button');b.className='cta';b.innerHTML=o.bot?`Đánh với máy<small>Chạm ${T.cfg.to} · sân ${COURTS_INFO[gnCourt(T,sel.k)].name}</small>`:`Vào phòng đấu<small>Không cần gõ mã · chạm ${T.cfg.to} · sân ${COURTS_INFO[gnCourt(T,sel.k)].name}</small>`;
  b.onclick=()=>o.bot?gnPlayBot(T,sel):gnEnterRoom(T,sel);box.append(b);
  if(mine.length>1){const w=document.createElement('div');w.className='gn-more';w.innerHTML='<span class="lbl" style="width:100%">Trận khác của bạn (đánh trận nào trước cũng được)</span>';
   for(const m of mine){if(m===sel)continue;const x=document.createElement('button');x.textContent='Đấu '+gnP(T,m.a===me?m.b:m.a).name;x.onclick=()=>{GRP.pickM=m.k;renderGn()};w.append(x)}box.append(w)}}
 else if(me<0&&champ==null)gnAdd('<div class="muted">Bạn đang xem giải này. Giải đã bắt đầu nên không vào thêm được.</div>');
 else if(champ==null)gnAdd('<div class="muted">Bạn chưa có trận nào để đánh lúc này. Chờ các trận khác xong nhé.</div>');
 for(const t of M.tables){gnAdd(`<div class="tsec">${M.tables.length>1?'Bảng xếp hạng · '+t.name:'Bảng xếp hạng'}</div>`);
  gnAdd(`<div class="gtab"><div class="gh"><span>${t.name}</span><span>T–B</span><span>HS</span></div>${t.rows.map((o,i)=>{const p=gnP(T,o.s),d=o.pf-o.pa;return `<div class="gr${i<t.up?' up':''}${o.s===me?' you':''}"><i>${i+1}</i><img src="${AV(CH[p.ch]?p.ch:'moon')}" alt=""><b>${gnEsc(p.name)}<small>${CH[p.ch]?CH[p.ch].name:''}</small></b><span>${o.w}–${o.l}</span><span>${d>0?'+':''}${d}</span></div>`}).join('')}</div>`)}
 for(const s of M.stages){if(!s.ms.length)continue;gnAdd(`<div class="tsec">${gnEsc(s.name)}</div>`);for(const m of s.ms)gnMatchRow(T,m,me)}
 gnAdd(`<div class="muted">${info}<br>Mã giải ${T.code}${gnIsOwner(T)?' · Bạn là chủ giải: chạm vào một trận để xử thắng hoặc nhập tỷ số.':''}</div>`);
 if(gnIsOwner(T)&&champ==null)gnBtn('Hủy giải',async()=>{if(GRP.confirm!=='cancel'){GRP.confirm='cancel';renderGn();return}GRP.confirm='';try{GRP.T=await gnRpc('gt_cancel',{p_code:T.code,p_owner:GRP.mine[T.code].owner});renderGn()}catch(e){gnErr(e)}},'').textContent=GRP.confirm==='cancel'?'Bấm lần nữa để hủy giải':'Hủy giải';
 if(champ!=null||me<0)gnBtn('Xóa khỏi danh sách của bạn',()=>{gnForget(T,true);gnGo('list')})}
function gnForget(T,now){if(now){delete GRP.mine[T.code];gnSave()}}
function gnMatchRow(T,m,me){
 const nm=s=>s==null?'Chưa rõ':gnEsc(gnP(T,s).name),im=s=>s==null?'<img alt="" style="background:#dbe3f0">':`<img src="${AV(CH[gnP(T,s).ch]?gnP(T,s).ch:'moon')}" alt="">`;
 const r=m.res,wa=r&&r.sa>r.sb,wb=r&&r.sb>r.sa;
 const mid=r?`${r.sa}–${r.sb}${r.by==='forfeit'?'<small>bỏ cuộc</small>':r.by==='owner'?'<small>chủ giải ghi</small>':''}`:m.wait?'<small>chờ</small>–':gnP(T,m.a).here===m.k&&gnP(T,m.b).here===m.k?'<small>đang đánh</small>–':'<small>chưa đánh</small>–';
 const el=gnAdd(`<button class="gn-m${m.a===me||m.b===me?' you':''}"><div class="p ${wa?'win':''}">${im(m.a)}<span>${nm(m.a)}</span></div><div class="s">${mid}</div><div class="p ${wb?'win':''}"><span>${nm(m.b)}</span>${im(m.b)}</div></button>`);
 if(!gnIsOwner(T)||m.wait||m.a==null||m.b==null){el.disabled=false;el.style.cursor='default';return}
 el.onclick=()=>{GRP.open=GRP.open===m.k?null:m.k;renderGn()};
 if(GRP.open!==m.k)return;
 const ed=gnAdd(`<div class="gn-ed"><input inputmode="numeric" maxlength="2" value="${r?r.sa:''}"><b>–</b><input inputmode="numeric" maxlength="2" value="${r?r.sb:''}"><button class="ybtn">Lưu tỷ số</button></div>`);
 const[ia,ib]=ed.querySelectorAll('input');
 ed.querySelector('button').onclick=async()=>{const sa=parseInt(ia.value,10),sb=parseInt(ib.value,10);if(!(sa>=0&&sb>=0&&sa!==sb)){GRP.err='Tỷ số cần hai số khác nhau.';renderGn();return}
  try{await gnReport(T,m,sa,sb,'owner');GRP.open=null;renderGn()}catch(e){gnErr(e)}};
 const fw=gnAdd('<div class="gn-ed"></div>'),to=T.cfg.to||11;
 for(const[w,l]of[[m.a,m.b],[m.b,m.a]]){const b=document.createElement('button');b.textContent=gnP(T,l).name+' bỏ cuộc';
  b.onclick=async()=>{try{await gnReport(T,m,w===m.a?to:0,w===m.a?0:to,'forfeit');GRP.open=null;renderGn()}catch(e){gnErr(e)}};fw.append(b)}}
function gnViewLobby(T,me,info){
 const link=gnLink(T.code);
 const bx=gnAdd(`<div class="mpbox"><div class="lbl">Mã giải</div><div class="gn-code">${T.code}</div><div class="mplink"></div></div>`);bx.querySelector('.mplink').textContent=link;
 const c=gnBtn('Gửi link mời<small>Chép link, dán vào nhóm Zalo</small>',async()=>{const txt='Vào giải "'+T.name+'" đánh pickleball với nhóm mình! Mã giải '+T.code+': '+link;
  try{if(navigator.share&&/Android|iPhone|iPad/i.test(navigator.userAgent)){await navigator.share({text:txt});return}await navigator.clipboard.writeText(txt);c.innerHTML='Đã chép link<small>Dán vào nhóm Zalo để gửi</small>'}catch(e){c.innerHTML='Không chép được<small>Giữ ngón tay lên link ở trên để chép</small>'}},'cta');c.style.height='54px';c.style.fontSize='20px';
 const n=T.players.length,max=T.cfg.max;
 const L=gnAdd(`<div class="mpbox"><div class="lbl">Đã vào giải · ${n}/${max}</div>${T.players.map(p=>gnPlayerRow(T,p,me)).join('')}${[...Array(Math.max(0,max-n))].map(()=>`<div class="gn-slot"><div class="e"></div><b style="color:var(--mut)">Chờ người vào</b><span>${T.cfg.bots?'Máy nếu thiếu':''}</span></div>`).join('')}</div>`);
 L.querySelectorAll('[data-kick]').forEach(b=>b.onclick=async()=>{try{GRP.T=await gnRpc('gt_leave',{p_code:T.code,p_key:GRP.mine[T.code].owner,p_slot:+b.dataset.kick});renderGn()}catch(e){gnErr(e)}});
 gnAdd(`<div class="muted">${info}</div>`);
 gnAdd('<div class="grow"></div>');
 if(me<0){if(n>=max){gnAdd('<div class="gn-err">Giải đã đủ người.</div>');return}
  gnAdd(`<div class="muted">Bạn vào giải với tên <b>${gnEsc(myName())}</b> và nhân vật <b>${CH[pick.me].name}</b>. Đổi ở Chọn nhân vật trước khi vào.</div>`);
  const j=gnBtn('Vào giải<small>'+gnEsc(T.name)+'</small>',async()=>{if(GRP.busy)return;GRP.busy=true;j.disabled=true;
   try{const r=await gnRpc('gt_join',{p_code:T.code,p_pname:myName(),p_ch:pick.me});GRP.mine[r.code]={key:r.key,slot:r.slot,name:T.name,t:Date.now()};gnSave();GRP.busy=false;await gnRefresh()}catch(e){gnErr(e)}},'cta');return}
 const mp=T.players.find(p=>p.slot===me);
 if(mp&&(mp.name!==myName()||mp.ch!==pick.me))gnBtn(`Cập nhật tên và nhân vật: ${gnEsc(myName())} · ${CH[pick.me].name}`,async()=>{try{GRP.T=await gnRpc('gt_me',{p_code:T.code,p_key:GRP.mine[T.code].key,p_pname:myName(),p_ch:pick.me});renderGn()}catch(e){gnErr(e)}});
 if(gnIsOwner(T)){const f=GN_FMT[T.cfg.fmt],nb=T.cfg.bots?Math.max(0,max-n):0,tot=n+nb,ok=tot>=f.min;
  const nm=gnModel(Object.assign({},T,{draw:[...Array(tot).keys()],players:[...T.players,...[...Array(nb)].map((_,i)=>({slot:n+i,bot:true}))],matches:[]}));
  const g=gnBtn(`Bốc thăm, bắt đầu giải<small>${ok?n+' người'+(nb?' + '+nb+' máy':'')+' · '+nm.all.filter(m=>!m.wait).length+' trận đầu':'Cần ít nhất '+f.min+' người'+(T.cfg.bots?'':' (hoặc bật thêm máy)')}</small>`,()=>gnStart(T),'cta');g.disabled=!ok}
 else{gnAdd('<div class="muted">Chờ chủ giải bốc thăm và bắt đầu.</div>');
  gnBtn('Rời giải',async()=>{try{await gnRpc('gt_leave',{p_code:T.code,p_key:GRP.mine[T.code].key,p_slot:me});delete GRP.mine[T.code];gnSave();gnGo('list')}catch(e){gnErr(e)}})}}
async function gnStart(T){if(GRP.busy)return;GRP.busy=true;
 const n=T.players.length,nb=T.cfg.bots?Math.max(0,T.cfg.max-n):0,used=new Set(T.players.map(p=>p.ch)),all=Object.keys(CH),bots=[];
 for(let i=0;i<nb;i++){const free=all.filter(k=>!used.has(k)),ch=(free.length?free:all)[rnd((free.length?free:all).length)];used.add(ch);bots.push({name:'Máy '+(i+1),ch})}
 const slots=[...T.players.map(p=>p.slot)];let s=Math.max(...slots)+1;for(let i=0;i<nb;i++)slots.push(s++);
 try{GRP.T=await gnRpc('gt_start',{p_code:T.code,p_owner:GRP.mine[T.code].owner,p_bots:bots,p_draw:shuffle(slots)});GRP.busy=false;renderGn();await gnAutoSim();renderGn()}catch(e){gnErr(e)}}

// ---------- đánh trận ----------
function gnApply(T){if(!GRP.saved)GRP.saved={ai:pick.ai,diff,rules,court:prefs.court};diff=DIFF[T.cfg.diff]?T.cfg.diff:'mid';rules='std'}
function gnRestore(){const s=GRP.saved;if(!s)return;GRP.saved=null;pick.ai=s.ai;diff=s.diff;rules=s.rules}
function gnPlayBot(T,m){const me=gnMe(T),o=gnP(T,m.a===me?m.b:m.a);gnApply(T);
 GRP.play={code:T.code,k:m.k,a:m.a,b:m.b,me,name:T.name,stage:m.stage,to:T.cfg.to,court:gnCourt(T,m.k),oname:o.name,bot:true};
 GRP.pending=true;pick.ai=CH[o.ch]?o.ch:Object.keys(CH).find(k=>k!==pick.me);autoP=false;startMatch()}
function gnEnterRoom(T,m){const me=gnMe(T),o=gnP(T,m.a===me?m.b:m.a);gnApply(T);
 GRP.cur={code:T.code,k:m.k,a:m.a,b:m.b,me,name:T.name,stage:m.stage,to:T.cfg.to,court:gnCourt(T,m.k),oname:o.name,host:m.a===me};
 MP.tab=GRP.cur.host?'host':'join';MP.sig='';show('mp');
 gnJoinRoom()}
// mã phòng cố định theo trận; chủ trận không đổi sang mã ngẫu nhiên khi mã đang bận (MP.retry đặt cao)
function gnJoinRoom(){const c=GRP.cur;if(!c)return;MP.retry=9;mpJoin('g'+c.code+'-'+c.k,c.host?'host':'guest');gnHere()}
// báo "đang chờ trong phòng đấu" mỗi 15 giây khi đang ở phòng của trận giải
function gnHere(){clearInterval(GRP.hereT);const c=GRP.cur;if(!c)return;const key=GRP.mine[c.code]&&GRP.mine[c.code].key;if(!key)return;
 const ping=()=>{if(!GRP.cur){clearInterval(GRP.hereT);return}gnRpc('gt_here',{p_code:c.code,p_key:key,p_mkey:c.k}).catch(()=>{})};ping();GRP.hereT=setInterval(ping,15000)}
function gnLeaveRoom(){const c=GRP.cur;clearInterval(GRP.hereT);if(c&&GRP.mine[c.code])gnRpc('gt_here',{p_code:c.code,p_key:GRP.mine[c.code].key,p_mkey:null}).catch(()=>{});GRP.cur=null;gnRestore()}
// phòng chờ của trận giải: thay hộp mã phòng bằng thông tin trận, bỏ hai thẻ Tạo phòng / Vào phòng
{const f=renderMp;renderMp=function(){f();const c=GRP.cur;$('mpTabs').hidden=!!c;{const t=$('mp').querySelector('.ttl');if(t)t.textContent=c?'Phòng đấu giải':'Tạo phòng chơi'}if($('mp').hidden||!c)return;
 const B=$('mpBody');if(B.querySelector('.gn-mi'))return;
 B.querySelectorAll('.mpbox').forEach(x=>{if(x.querySelector('.mpcode'))x.remove()});
 [...B.querySelectorAll('.cta')].forEach(x=>{if(/Gửi link mời/.test(x.textContent))x.remove()});
 [...B.querySelectorAll('.muted')].forEach(x=>{if(/Đổi mức, luật, sân|Tạo phòng để nhận mã|Bấm link mời/.test(x.textContent))x.remove()});
 B.insertAdjacentHTML('afterbegin',`<div class="mpbox gn-mi" style="text-align:center"><div class="lbl">${gnEsc(c.name)} · ${gnEsc(c.stage)}</div><div style="font:800 24px 'Baloo 2'">${gnEsc(myName())} đấu ${gnEsc(c.oname)}</div><div class="muted">Chạm ${c.to} · sân ${COURTS_INFO[c.court]?COURTS_INFO[c.court].name:''} · luật chuẩn${MP.room?'':'<br>'+(c.host?'Đang mở phòng đấu…':'Đang tìm '+gnEsc(c.oname)+' trong phòng đấu…')}</div></div>`);
 const st=B.querySelector('.mpst');if(st&&/Không tìm thấy phòng/.test(st.textContent))st.textContent='Chưa thấy '+c.oname+' trong phòng đấu. Nhắn '+c.oname+' mở giải và bấm Vào phòng đấu, rồi bấm Thử lại.';
 if(!MP.room&&!MP.code){[...B.children].forEach(x=>{if(!x.classList.contains('gn-mi')&&!x.classList.contains('mpst'))x.remove()});const b=document.createElement('button');b.className='cta';b.textContent='Thử lại';b.onclick=gnJoinRoom;B.append(b)}}}
{const f=$('mpBack').onclick;$('mpBack').onclick=async e=>{if(GRP.cur){const code=GRP.cur.code;await mpLeave();MP.code='';MP.status='';gnLeaveRoom();gnGo('tour',code);return}f&&f(e)}}
// chủ trận gửi lệnh vào trận: sân của giải
{const f=mpGo;mpGo=function(){if(!GRP.cur)return f();const pc=prefs.court;prefs.court=GRP.cur.court;try{f()}finally{prefs.court=pc}}}
onHook('start',()=>{const p=GRP.pending?GRP.play:(typeof MPX!=='undefined'&&MPX.on&&GRP.cur)?GRP.cur:null;GRP.pending=false;
 if(!p){if(!(typeof MPX!=='undefined'&&MPX.on))GRP.play=null;return}
 if(p===GRP.cur)GRP.play=Object.assign({},GRP.cur,{mp:true});
 TARGET=p.to||11;setVenue(p.court);if(p.bot)$('nA').textContent=p.oname;
 const tg=$('tourTag');tg.hidden=false;tg.innerHTML='<span class="tl">'+gnEsc(p.name)+' · </span>'+gnEsc(p.stage)+' · chạm '+TARGET});
// hết trận: ghi kết quả. Trận 2 máy: máy chủ trận (ghế a) ghi; máy kia tải lại giải.
{const f=showOver;showOver=w=>{f(w);const p=GRP.play,box=$('gnOver');box.hidden=true;box.innerHTML='';if(!p)return;
 const def=[$('bAgain'),$('bChange')];def.forEach(b=>b.hidden=true);$('tourOver').hidden=true;box.hidden=false;$('oTip').innerHTML='';
 if(p.mp)setTimeout(()=>{if(GRP.play===p&&MPX.on)gnMpQuiet()},1500); // chờ gói tin cuối (sự kiện hết trận) sang máy kia
 const mine=score[0],theirs=score[1],T=GRP.T&&GRP.T.code===p.code?GRP.T:null;
 $('oSub').textContent=p.name+' · '+p.stage+' · '+myName()+' đấu '+p.oname;
 const note=document.createElement('div');note.className='muted';box.append(note);
 const back=document.createElement('button');back.className='ybtn';back.textContent='Về giải';box.append(back);
 back.onclick=async()=>{const code=p.code;GRP.play=null;$('over').hidden=true;
  if(p.mp){if(MPX.on)gnMpQuiet();await mpLeave();MP.code='';MP.status='';gnLeaveRoom()}else gnRestore();
  toHome();gnGo('tour',code)};
 const meA=p.me===p.a,sa=meA?mine:theirs,sb=meA?theirs:mine;
 if(p.mp&&!p.host){note.textContent='Máy của '+p.oname+' ghi kết quả vào giải.';return}
 note.textContent='Đang ghi kết quả vào giải…';
 (async()=>{try{const t=T||await gnLoad(p.code);await gnReport(t,{k:p.k,a:p.a,b:p.b},sa,sb,'play');note.textContent='✓ Đã ghi vào '+p.name+'.'}
  catch(e){note.textContent=GRP.pend.length?'Đã lưu trên máy. Sẽ gửi lại khi mở giải.':'Không ghi được: '+e.message}})()}}
function gnMpQuiet(){const s=MPX.saved;if(s){pick.ai=s.ai;diff=s.diff;rules=s.rules}MPX.on=false;$('mpLost').hidden=true;$('mpNetT').hidden=true}
// rời trận giữa chừng (về trang chủ) thì thôi chế độ giải nhóm
{const f=toHome;toHome=function(){if(GRP.play&&!GRP.play.mp){GRP.play=null;gnRestore()}f()}}
for(const id of['bQuick','bGo','bWatch'])(b=>{if(!b)return;const f=b.onclick;b.onclick=e=>{GRP.play=null;GRP.pending=false;gnRestore();f&&f(e)}})($(id));
// mở link có #giai-XXXXXX thì vào thẳng giải
{const m=(location.hash||'').match(/giai-([A-Z0-9]{6})/i);if(m&&!HASH.startsWith('#test'))gnGo('tour',m[1].toUpperCase())}
