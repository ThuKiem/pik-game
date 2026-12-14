 ACC.cloud=null;ACC.s=null;accSaveS();ACC.sync=null;accSaveSync();ACC.view='in';ACC.msg='Đã đăng xuất. Tiến độ vẫn còn trên máy này.';accHomeBtn()}
// Không đăng nhập vẫn chơi bình thường (mọi thứ nằm trong localStorage như trước).
// Đăng nhập (email + mật khẩu, hoặc Google khi đã bật trên Supabase) thì tiến độ được lưu lên bảng pik_profile,
// đổi máy đăng nhập lại là có sao, cúp, đồ, trang phục, bài tập, vé giải nhóm. SQL: supabase/tai-khoan.sql.
// Gọi thẳng REST của Supabase Auth (/auth/v1) và PostgREST (/rest/v1), không cần thư viện.
// Link Google / thư xác nhận trả về #access_token=...: đoạn <script> nhỏ đầu trang cất vào sessionStorage 'pik_auth_cb' và xóa khỏi địa chỉ.
// Thử cục bộ: thêm "acclocal" vào đuôi # để gọi máy chủ giả ở localhost:8767.
const ACC_SB=HASH.includes('acclocal')?'http://localhost:8767':'https://hcelgesrwficvxidhgsa.supabase.co';
const ACC_KEY='sb_publishable_kgkRpiU6rvYhqJYAOro7yQ_JLcBXWZ7';
// các khóa localStorage đi theo tài khoản (không gồm khóa riêng từng máy như cỡ nút, tab đang mở, kết quả chờ gửi)
const ACC_KEYS=['pik3d','pik_wallet','pik_items','pik_looks','pik_colors','pik_equip','pik_cups','pik_wins','pik_tour','pik_tour_lvl','pik_daily','pik_drill_paid','pik_fair','pik_gn'];
const ACC_LOCAL3D=['bsz']; // trong pik3d: giữ theo máy
const ACC={s:LS.get('pik_acc',null),sync:LS.get('pik_acc_sync',null),view:'in',busy:false,err:'',msg:'',google:null,st:'',applying:false,t:0,cloud:null,del:0};
window.__pik.acc=ACC;
const accSaveS=()=>{if(ACC.s)LS.set('pik_acc',ACC.s);else store&&store.removeItem('pik_acc')};
const accSaveSync=()=>{if(ACC.sync)LS.set('pik_acc_sync',ACC.sync);else store&&store.removeItem('pik_acc_sync')};
const accEsc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const accBack=()=>location.origin+location.pathname+(HASH.includes('acclocal')?'#acclocal':'');

// ---------- lỗi máy chủ → câu tiếng Việt ----------
function accMsg(j,st){const c=String(j&&(j.error_code||j.code||j.error)||''),m=String(j&&(j.msg||j.message||j.error_description)||'');
 if(/invalid_credentials|invalid_grant/.test(c)||/Invalid login/i.test(m))return'Email hoặc mật khẩu chưa đúng.';
 if(/user_already_exists|email_exists/.test(c)||/already registered/i.test(m))return'Email này đã có tài khoản. Chuyển sang Đăng nhập nhé.';
 if(/weak_password/.test(c)||/Password should/i.test(m))return'Mật khẩu cần ít nhất 6 ký tự.';
 if(/email_address_invalid|validation_failed/.test(c)||/invalid format|Unable to validate email/i.test(m))return'Email chưa đúng, kiểm tra lại nhé.';
 if(/email_not_confirmed/.test(c))return'Email chưa xác nhận. Mở thư PIK! gửi tới hộp thư và bấm link xác nhận.';
 if(/over_email_send_rate_limit|over_request_rate_limit/.test(c)||st===429)return'Gửi nhiều quá, đợi vài phút rồi thử lại nhé.';
 if(/email_address_not_authorized/.test(c))return'Máy chủ chưa gửi được thư tới email này. Báo người làm game nhé.';
 if(/signup_disabled|email_provider_disabled/.test(c))return'Tạm thời chưa mở đăng ký bằng email.';
 if(/same_password/.test(c))return'Mật khẩu mới phải khác mật khẩu cũ.';
 if(/session_not_found|bad_jwt|refresh_token_not_found|refresh_token_already_used/.test(c)||st===401)return'Phiên đăng nhập đã hết. Đăng nhập lại nhé.';
 return m||('Lỗi máy chủ '+st)}
async function accFetch(path,o={}){
 const h=Object.assign({apikey:ACC_KEY,'Content-Type':'application/json'},o.headers||{});
 if(o.auth){await accFresh();if(!ACC.s)throw Object.assign(new Error('Phiên đăng nhập đã hết. Đăng nhập lại nhé.'),{status:401});h.Authorization='Bearer '+ACC.s.at}
 let r;try{r=await fetch(ACC_SB+path,{method:o.method||'GET',headers:h,body:o.body!==undefined?JSON.stringify(o.body):undefined,keepalive:!!o.keep})}
 catch(e){throw Object.assign(new Error('Không có mạng hoặc máy chủ không trả lời.'),{net:true})}
 const t=await r.text();let j=null;try{j=t?JSON.parse(t):null}catch(e){}
 if(!r.ok)throw Object.assign(new Error(accMsg(j,r.status)),{status:r.status,code:j&&(j.error_code||j.code)});
 return j}

// ---------- phiên đăng nhập ----------
function accTake(j){ // j: kết quả /token hoặc /signup có access_token
 const u=j.user||{};const now=Date.now()/1e3;
 ACC.s={at:j.access_token,rt:j.refresh_token,exp:+j.expires_at||Math.floor(now+(+j.expires_in||3600)),uid:u.id,email:u.email||'',prov:(u.app_metadata&&u.app_metadata.provider)||'email',meta:u.user_metadata||{}};
 accSaveS()}
let accRef=null;
function accFresh(){if(!ACC.s)return Promise.resolve();if(ACC.s.exp-Date.now()/1e3>90)return Promise.resolve();
 if(accRef)return accRef;
 accRef=(async()=>{try{const r=await fetch(ACC_SB+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:ACC_KEY,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:ACC.s.rt})});
   const j=await r.json().catch(()=>null);
   if(r.ok&&j&&j.access_token)accTake(j);
   else if(r.status>=400&&r.status<500){ACC.s=null;accSaveS();ACC.err='Phiên đăng nhập đã hết. Đăng nhập lại nhé.';accHomeBtn()}}
  catch(e){/* mất mạng: giữ phiên, thử lại sau */}
  finally{accRef=null}})();
 return accRef}
async function accSignIn(email,pw){const j=await accFetch('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password:pw}});accTake(j);await accAfterLogin()}
async function accSignUp(email,pw,name){
 const j=await accFetch('/auth/v1/signup?redirect_to='+encodeURIComponent(accBack()),{method:'POST',body:{email,password:pw,data:{name}}});
 if(j&&j.access_token){accTake(j);await accAfterLogin();return true}
 // máy chủ bật xác nhận email: chờ người dùng bấm link trong thư
 ACC.msg='Đã gửi thư xác nhận tới '+email+'. Mở thư và bấm link trong đó là xong (xem cả mục Spam).';return false}
function accGoogle(){try{sessionStorage.setItem('pik_auth_back','')}catch(e){}
 location.href=ACC_SB+'/auth/v1/authorize?provider=google&redirect_to='+encodeURIComponent(accBack())}
async function accSignOut(){const s=ACC.s;if(ACC.sync&&ACC.sync.dirty)await accPush().catch(()=>{});
 if(s)fetch(ACC_SB+'/auth/v1/logout',{method:'POST',headers:{apikey:ACC_KEY,Authorization:'Bearer '+s.at}}).catch(()=>{});
 ACC.s=null;accSaveS();ACC.sync=null;accSaveSync();ACC.view='in';ACC.msg='Đã đăng xuất. Tiến độ vẫn còn trên máy này.';accHomeBtn()}
async function accDelete(){await accFetch('/rest/v1/rpc/pik_delete_me',{method:'POST',auth:true,body:{}});
 ACC.s=null;accSaveS();ACC.sync=null;accSaveSync();ACC.view='in';ACC.msg='Đã xóa tài khoản và dữ liệu trên máy chủ. Tiến độ trên máy này vẫn giữ.';accHomeBtn()}
// link trong thư / Google trả về (đã được đoạn script đầu trang cất vào sessionStorage)
async function accCallback(){let cb=null;try{cb=sessionStorage.getItem('pik_auth_cb');sessionStorage.removeItem('pik_auth_cb')}catch(e){}
 if(!cb)return false;const q=new URLSearchParams(cb);
 if(q.get('error')||q.get('error_description')){ACC.err=/expired|invalid/i.test(q.get('error_code')||q.get('error_description')||'')?'Link đã hết hạn hoặc đã dùng rồi. Thử lại nhé.':'Đăng nhập chưa xong: '+(q.get('error_description')||q.get('error'));ACC.view='in';return true}
 const at=q.get('access_token');if(!at)return false;
 try{const u=await accFetch('/auth/v1/user',{headers:{Authorization:'Bearer '+at}});
  accTake({access_token:at,refresh_token:q.get('refresh_token'),expires_at:q.get('expires_at'),expires_in:q.get('expires_in'),user:u});
  if(q.get('type')==='recovery'){ACC.view='newpw';ACC.msg='Đặt mật khẩu mới cho '+(u.email||'tài khoản')+'.';return true}
  ACC.msg=q.get('type')==='signup'&&ACC.s.prov==='email'?'Đã xác nhận email. Chào mừng tới PIK!':'';
  await accAfterLogin();return true}
 catch(e){ACC.err=e.message;return true}}

// ---------- tiến độ: chụp, so, áp ----------
function accSnap(){const d={};for(const k of ACC_KEYS){const v=LS.get(k,undefined);if(v!==undefined)d[k]=v}
 if(d.pik3d){d.pik3d=Object.assign({},d.pik3d);for(const k of ACC_LOCAL3D)delete d.pik3d[k]}return d}
function accSum(d){d=d||{};const c=d.pik_cups||{},dr=(d.pik3d&&d.pik3d.drills)||{};
 return{stars:+d.pik_wallet||0,cups:(+c.easy||0)+(+c.mid||0)+(+c.hard||0),items:(d.pik_items||[]).length,drills:Object.values(dr).reduce((a,b)=>a+(+b||0),0),wins:+d.pik_wins||0}}
function accHas(d){
 const s=accSum(d);
 return s.stars+s.cups+s.items+s.drills+s.wins>0||!!d?.pik3d?.learned||Object.keys(d?.pik3d?.practiceHistory||{}).length>0||
  ['pik_tour','pik_gn','pik_colors','pik_daily','pik_drill_paid'].some(k=>Object.keys(d?.[k]||{}).length>0);
}
function accSumTxt(d){
 const s=accSum(d);
 const rounds=Object.values(d.pik_tour||{}).filter(t=>t?.groups).map(t=>
  (t.dbl?'Đôi':'Đơn')+' · '+(DIFF[t.lvl]?.name||'')+' · '+(t.state==='champ'?'Vô địch':TOUR_ROUNDS[t.round]?.name||'Vòng bảng'));
 return ['⭐ '+s.stars+' sao','🏆 '+s.cups+' cúp','🎒 '+s.items+' món','🎯 '+s.drills+' sao bài tập',...rounds].join(' · ');
}
function accApply(d){ACC.applying=true;try{
  const keep={};const p=LS.get('pik3d',{});for(const k of ACC_LOCAL3D)if(p[k]!==undefined)keep[k]=p[k];
  for(const k of ACC_KEYS){if(d[k]===undefined){store&&store.removeItem(k);continue}
   let v=d[k];if(k==='pik3d')v=Object.assign({},v,keep);LS.set(k,v)}}
 finally{ACC.applying=false}}
function accReload(){ACC.st='Đang mở tiến độ của tài khoản…';renderAcc();setTimeout(()=>location.reload(),350)}

// ---------- đồng bộ ----------
async function accPull(){const L=await accFetch('/rest/v1/pik_profile?select=data,updated_at,name&user_id=eq.'+ACC.s.uid,{auth:true});return L&&L[0]||null}
async function accPush(keep){if(!ACC.s||ACC.cloud)return;ACC.sync=ACC.sync||{uid:ACC.s.uid,at:null,dirty:true};
 const d=accSnap();ACC.st='Đang lưu…';renderAcc();
 try{const L=await accFetch('/rest/v1/pik_profile?on_conflict=user_id',{method:'POST',auth:true,keep,headers:{Prefer:'resolution=merge-duplicates,return=representation'},body:{user_id:ACC.s.uid,name:(prefs.name||'').trim().slice(0,40),data:d}});
  const r=L&&L[0];ACC.sync={uid:ACC.s.uid,at:r?r.updated_at:new Date().toISOString(),dirty:false};accSaveSync();ACC.st='';renderAcc();accHomeBtn()}
 catch(e){ACC.st='Chưa lưu được: '+e.message;renderAcc();if(e.status===401)accHomeBtn();throw e}}
let accTimer=0;
function accDirty(){if(!ACC.s||ACC.applying)return;ACC.sync=ACC.sync||{uid:ACC.s.uid,at:null};if(!ACC.sync.dirty){ACC.sync.dirty=true;accSaveSync()}
 clearTimeout(accTimer);accTimer=setTimeout(()=>accPush().catch(()=>{}),4000)}
{const si=Storage.prototype.setItem,ri=Storage.prototype.removeItem;
 Storage.prototype.setItem=function(k,v){si.call(this,k,v);if(this===store&&ACC_KEYS.includes(k))accDirty()};
 Storage.prototype.removeItem=function(k){ri.call(this,k);if(this===store&&ACC_KEYS.includes(k))accDirty()}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&ACC.s&&ACC.sync&&ACC.sync.dirty){clearTimeout(accTimer);accPush(true).catch(()=>{})}});
// Sau đăng nhập (và mỗi lần mở game khi đã đăng nhập): so tiến độ máy này với tài khoản.
async function accAfterLogin(atStart){if(!ACC.s)return;ACC.cloud=null;
 if(!prefs.name&&ACC.s.meta&&(ACC.s.meta.name||ACC.s.meta.full_name)){prefs.name=String(ACC.s.meta.name||ACC.s.meta.full_name).slice(0,14);savePrefs()}
 ACC.view='me';accHomeBtn();
 let row;try{row=await accPull()}catch(e){ACC.st='Chưa tải được tiến độ: '+e.message;renderAcc();return}
 const S=ACC.sync,same=S&&S.uid===ACC.s.uid,local=accSnap();
 if(!row){await accPush().catch(()=>{});return}                       // tài khoản mới: đưa tiến độ máy này lên
 if(JSON.stringify(local)===JSON.stringify(row.data)){ACC.sync={uid:ACC.s.uid,at:row.updated_at,dirty:false};accSaveSync();renderAcc();return} // giống hệt nhau
 if(same&&row.updated_at===S.at){if(S.dirty)await accPush().catch(()=>{});return} // không ai đổi trên máy khác
 if(same&&!S.dirty){accApply(row.data);ACC.sync={uid:ACC.s.uid,at:row.updated_at,dirty:false};accSaveSync();accReload();return} // máy khác mới hơn
 if(!accHas(local)){accApply(row.data);ACC.sync={uid:ACC.s.uid,at:row.updated_at,dirty:false};accSaveSync();accReload();return}
 if(!accHas(row.data)){await accPush().catch(()=>{});return}
 // cả hai bên đều có tiến độ khác nhau: để người chơi chọn
 clearTimeout(accTimer);ACC.cloud=row;ACC.view='pick';if($('acc').hidden)show('acc');renderAcc()}

// ---------- giao diện ----------
document.head.insertAdjacentHTML('beforeend',`<style>
.acc-box{background:#fff;border:3px solid var(--ink);border-radius:18px;padding:14px;display:flex;flex-direction:column;gap:10px}
.acc-in{height:52px;border:3px solid var(--ink);border-radius:14px;padding:0 14px;font:700 17px "Be Vietnam Pro";background:#fff;width:100%;box-sizing:border-box;color:var(--ink)}
.acc-pw{position:relative}.acc-pw .acc-in{padding-right:64px}.acc-pw button{position:absolute;right:6px;top:6px;height:40px;min-height:0;padding:0 10px;border:0;background:transparent;font-size:13px;color:var(--mut)}
.acc-g{display:flex;align-items:center;justify-content:center;gap:10px;background:#fff}.acc-g svg{width:22px;height:22px}
.acc-or{display:flex;align-items:center;gap:10px;font-size:13px;color:var(--mut);font-weight:700}.acc-or::before,.acc-or::after{content:"";flex:1;height:2px;background:var(--line)}
.acc-err{text-align:center;font-size:14px;font-weight:700;color:#b91c1c}.acc-msg{text-align:center;font-size:14px;font-weight:700;color:#15803d}
.acc-link{border:0;background:transparent;min-height:36px;font-size:14px;text-decoration:underline;color:var(--ink);padding:0}
.acc-me{display:flex;align-items:center;gap:12px}.acc-me img{width:56px;height:56px;border-radius:50%;border:3px solid var(--ink);background:#fff}
.acc-me b{font:800 22px/1.1 "Baloo 2";display:block}.acc-me small{font-size:13px;color:var(--mut);word-break:break-all}
.acc-st{font-size:13px;font-weight:700;color:var(--mut);text-align:center}.acc-st.ok{color:#15803d}
.acc-pick{text-align:left;font-weight:400;display:flex;flex-direction:column;gap:4px;background:#fff;border:3px solid var(--ink);border-radius:18px;padding:12px 14px;width:100%}
.acc-pick b{font:800 18px "Baloo 2"}.acc-pick small{font-size:13px;color:var(--mut)}
.acc-red{color:#b91c1c;border-color:#b91c1c}
/* Trung 14/12: nhân vật, cúp, Tủ đồ, Tài khoản, Cài đặt nằm cùng 1 hàng ở mọi cỡ màn hình.
   Hai nút đầu co theo chỗ còn lại: chữ "Chọn nhân vật" → "Nhân vật" → chỉ ảnh; "Tủ đồ" ẩn khi hẹp, chỉ còn số sao. */
#home .top{gap:clamp(5px,1.8vw,10px)}
#home .top #hAcc,#home .top #hSet{width:clamp(40px,11.5vw,48px);height:clamp(40px,11.5vw,48px);flex:none}
#home .top #hAcc svg,#home .top #hSet svg{width:clamp(19px,5.4vw,22px);height:clamp(19px,5.4vw,22px)}
#home .top #hMe,#home .top #hWal{height:clamp(44px,12.5vw,52px);min-height:0;container-type:inline-size}
#home .top .hcups{flex:none;gap:2px;font-size:clamp(15px,4.6vw,20px)}#home .top .hcups:empty{display:none}
#home .top #hMe{flex:1.25 1 0}#home .top #hMe span{font-size:clamp(13px,3.6vw,15px)}#home .top #hMe .s{display:none}
@container (max-width:150px){#home .top #hMe .l{display:none}#home .top #hMe .s{display:inline}}
@container (max-width:92px){#home .top #hMe span{display:none!important}}
/* màn hẹp mà có cúp: nút nhân vật chỉ còn ảnh, nhường chỗ cho cúp và Tủ đồ */
@media (max-width:460px){#home .top:has(.hcups:not(:empty)) #hMe{container-type:normal;flex:none;padding:0;width:clamp(44px,12.5vw,52px)}#home .top:has(.hcups:not(:empty)) #hMe span{display:none!important}}
@container (max-width:84px){#home .top #hWal small{display:none}}
#hAcc{position:relative}#hAcc svg{width:22px;height:22px}#hAcc.on::after{content:"";position:absolute;right:2px;top:2px;width:11px;height:11px;border-radius:50%;background:#22c55e;border:2px solid #fff}
</style>`);
$('home').insertAdjacentHTML('afterend',`<section class="scr" id="acc" hidden><div class="col">
 <div class="top"><button class="rnd" id="accBk" aria-label="Quay lại"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><div class="ttl">Tài khoản</div></div>
 <div id="accBody" style="display:flex;flex-direction:column;gap:12px;flex:1"></div>
</div></section>`);
SCR.push('acc');
const ACC_ICON='<svg viewBox="0 0 24 24" aria-hidden="true" style="stroke-width:2.2"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>';
{const f=renderHome;renderHome=function(){f();$('hMeName').innerHTML='<span class="l">Chọn nhân vật</span><span class="s">Nhân vật</span>'}}
if(!$('home').hidden)renderHome();
$('hSet').insertAdjacentHTML('beforebegin',`<button class="rnd" id="hAcc" aria-label="Tài khoản">${ACC_ICON}</button>`);
$('hAcc').onclick=()=>accOpen();
// Cài đặt: thêm dòng Tài khoản (chỉ khi mở từ trang chủ, không hiện trong trận)
$('tgsS').insertAdjacentHTML('beforebegin','<button id="bAccS" style="width:100%;margin-bottom:8px">Tài khoản: chưa đăng nhập</button>');
$('bAccS').onclick=()=>{$('bSetOk').click();accOpen()};
{const b=$('hSet'),f=b.onclick;b.onclick=e=>{accSetBtn();$('bAccS').hidden=false;f&&f(e)}}
{const b=$('bSetM');if(b){const f=b.onclick;b.onclick=e=>{$('bAccS').hidden=true;f&&f(e)}}}
$('accBk').onclick=()=>{if(ACC.view==='forgot'||ACC.view==='newpw'&&!ACC.s){ACC.view='in';ACC.err=ACC.msg='';renderAcc()}else if(ACC.view==='newpw'){ACC.view='me';renderAcc()}else goBack('home')};
{const f=show;show=function(id){f(id);$('acc').hidden=id!=='acc';if(id==='acc')renderAcc()}}
function accOpen(){ACC.err='';if(ACC.view!=='pick'&&ACC.view!=='newpw')ACC.view=ACC.s?'me':(ACC.view==='up'?'up':'in');if(!ACC.s)ACC.msg=ACC.msg||'';show('acc');accGoogleCheck()}
function accSetBtn(){const b=$('bAccS');if(b)b.textContent='Tài khoản: '+(ACC.s?(ACC.s.email||'đã đăng nhập'):'chưa đăng nhập')}
function accHomeBtn(){const b=$('hAcc');if(b){b.classList.toggle('on',!!ACC.s);b.setAttribute('aria-label',ACC.s?'Tài khoản: '+ACC.s.email:'Đăng nhập')}accSetBtn();renderAcc()}
// nút Google chỉ hiện khi Supabase đã bật Google
async function accGoogleCheck(){if(ACC.google!==null)return;try{const j=await accFetch('/auth/v1/settings');ACC.google=!!(j&&j.external&&j.external.google)}catch(e){ACC.google=false;setTimeout(()=>{ACC.google=null},30000);return}renderAcc()}
const accB=()=>$('accBody');
function accAdd(h){accB().insertAdjacentHTML('beforeend',h);return accB().lastElementChild}
function accRun(fn){return async()=>{if(ACC.busy)return;ACC.busy=true;ACC.err='';ACC.msg='';renderAcc();
 try{await fn()}catch(e){ACC.err=e.message}ACC.busy=false;renderAcc()}}
const accPwBox=(id,ph,ac)=>`<div class="acc-pw"><input class="acc-in" id="${id}" type="password" placeholder="${ph}" autocomplete="${ac}" minlength="6"><button type="button" data-eye="${id}">Hiện</button></div>`;
function accEyes(){accB().querySelectorAll('[data-eye]').forEach(b=>b.onclick=()=>{const i=$(b.dataset.eye),h=i.type==='password';i.type=h?'text':'password';b.textContent=h?'Ẩn':'Hiện'})}
const accVal=id=>($(id)&&$(id).value||'').trim();
function renderAcc(){if(!$('acc')||$('acc').hidden)return;const B=accB();
 // giữ chữ đang gõ khi vẽ lại
 const keep={};B.querySelectorAll('input').forEach(i=>keep[i.id]=i.value);B.innerHTML='';
 const v=ACC.view;
 if(v==='pick')accViewPick();else if(v==='newpw')accViewNewPw();else if(ACC.s)accViewMe();else if(v==='forgot')accViewForgot();else accViewIn(v==='up');
 for(const k in keep){const i=$(k);if(i&&!i.value)i.value=keep[k]}
 if(ACC.err)B.insertAdjacentHTML('afterbegin',`<div class="acc-err" role="alert">${accEsc(ACC.err)}</div>`);
 else if(ACC.msg)B.insertAdjacentHTML('afterbegin',`<div class="acc-msg" role="status">${accEsc(ACC.msg)}</div>`);
 accEyes()}
function accViewIn(up){
 accAdd(`<div class="muted" style="text-align:left">Không cần tài khoản vẫn chơi bình thường. Có tài khoản thì sao, cúp, đồ trong Tủ đồ, bài tập và giải nhóm được giữ lại khi đổi điện thoại.</div>`);
 const sg=accAdd(`<div class="seg" role="radiogroup"><button role="radio" data-k="in" aria-checked="${!up}">Đăng nhập</button><button role="radio" data-k="up" aria-checked="${up}">Đăng ký</button></div>`);
 sg.querySelectorAll('button').forEach(b=>b.onclick=()=>{ACC.view=b.dataset.k;ACC.err=ACC.msg='';renderAcc()});
 if(ACC.google){const g=accAdd(`<button class="acc-g"><svg viewBox="0 0 48 48" aria-hidden="true" style="stroke:none"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.2l7.8 6.1C12.3 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.4 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.3.8-4.7l-7.8-6.1C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.8l7.8-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.7-4.1-13.6-9.8l-7.8 6.1C6.6 42.6 14.6 48 24 48z"/></svg>Tiếp tục với Google</button>`);g.onclick=()=>{ACC.busy=true;renderAcc();accGoogle()};
  accAdd('<div class="acc-or">hoặc dùng email</div>')}
 const f=accAdd('<form class="acc-box" novalidate></form>');
 f.innerHTML=(up?`<label class="lbl" for="accName">Tên hiện trên bảng điểm</label><input class="acc-in" id="accName" maxlength="14" autocomplete="nickname" placeholder="Gõ tên của bạn" value="${accEsc(prefs.name||'')}">`:'')+
  `<label class="lbl" for="accEm">Email</label><input class="acc-in" id="accEm" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" placeholder="ban@gmail.com">
  <label class="lbl" for="accPw">Mật khẩu${up?' (ít nhất 6 ký tự)':''}</label>${accPwBox('accPw',up?'Đặt mật khẩu':'Mật khẩu',up?'new-password':'current-password')}
  <button class="cta" type="submit" ${ACC.busy?'disabled':''}>${ACC.busy?'Đang gửi…':up?'Tạo tài khoản':'Đăng nhập'}</button>`;
 f.onsubmit=e=>{e.preventDefault();const em=accVal('accEm'),pw=$('accPw').value,nm=up?accVal('accName'):'';
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)){ACC.err='Email chưa đúng, kiểm tra lại nhé.';renderAcc();return}
  if(pw.length<6){ACC.err='Mật khẩu cần ít nhất 6 ký tự.';renderAcc();return}
  if(up&&nm){prefs.name=nm;savePrefs()}
  accRun(async()=>{if(up)await accSignUp(em,pw,nm||prefs.name||'');else await accSignIn(em,pw)})()};
 if(!up){const l=accAdd('<button class="acc-link">Quên mật khẩu?</button>');l.onclick=()=>{ACC.view='forgot';ACC.err=ACC.msg='';renderAcc();const e=$('accEm');if(e)e.value=''}}}
function accViewForgot(){
 accAdd('<div class="muted" style="text-align:left">Gõ email đã đăng ký. PIK! gửi link đặt lại mật khẩu vào hộp thư của bạn.</div>');
 const f=accAdd(`<form class="acc-box" novalidate><label class="lbl" for="accEm">Email</label><input class="acc-in" id="accEm" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" placeholder="ban@gmail.com"><button class="cta" type="submit" ${ACC.busy?'disabled':''}>${ACC.busy?'Đang gửi…':'Gửi link đặt lại'}</button></form>`);
 f.onsubmit=e=>{e.preventDefault();const em=accVal('accEm');if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)){ACC.err='Email chưa đúng, kiểm tra lại nhé.';renderAcc();return}
  if(Date.now()-(ACC.rec||0)<60000){ACC.err='Vừa gửi rồi, đợi '+Math.ceil(60-(Date.now()-ACC.rec)/1000)+' giây rồi gửi lại nhé.';renderAcc();return}
  accRun(async()=>{await accFetch('/auth/v1/recover?redirect_to='+encodeURIComponent(accBack()),{method:'POST',body:{email:em}});ACC.rec=Date.now();ACC.msg='Đã gửi. Mở thư "PIK! · Đặt lại mật khẩu" trong hộp thư '+em+' (xem cả mục Spam), bấm "Đặt mật khẩu mới" rồi gõ mật khẩu mới trong game.'})()}}
function accViewNewPw(){
 const f=accAdd(`<form class="acc-box" novalidate><label class="lbl" for="accPw">Mật khẩu mới (ít nhất 6 ký tự)</label>${accPwBox('accPw','Mật khẩu mới','new-password')}<button class="cta" type="submit" ${ACC.busy?'disabled':''}>${ACC.busy?'Đang lưu…':'Lưu mật khẩu mới'}</button></form>`);
 f.onsubmit=e=>{e.preventDefault();const pw=$('accPw').value;if(pw.length<6){ACC.err='Mật khẩu cần ít nhất 6 ký tự.';renderAcc();return}
  accRun(async()=>{await accFetch('/auth/v1/user',{method:'PUT',auth:true,body:{password:pw}});ACC.view='me';await accAfterLogin();ACC.msg='Đã đổi mật khẩu.'})()}}
function accViewMe(){const s=ACC.s,nm=myName();
 accAdd(`<div class="acc-box"><div class="acc-me"><img src="${AV(pick.me)}" alt=""><div><b>${accEsc(nm)}</b><small>${accEsc(s.email)}${s.prov==='google'?' · Google':''}</small></div></div></div>`);
 const S=ACC.sync,t=S&&S.at?new Date(S.at):null;
 const st=ACC.st||(S&&S.dirty?'Có thay đổi chưa lưu, sẽ tự lưu khi có mạng.':t?'Đã lưu tiến độ lên tài khoản lúc '+t.toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'})+' ngày '+t.toLocaleDateString('vi-VN'):'Đang kiểm tra tiến độ…');
 accAdd(`<div class="acc-st ${!ACC.st&&S&&!S.dirty&&t?'ok':''}">${accEsc(st)}</div>`);
 accAdd(`<div class="muted" style="text-align:left">Tự lưu: sao, cúp, đồ và màu trang phục, bài tập, Thử thách ngày, vé giải nhóm, tên và nhân vật. Đăng nhập trên máy khác là có lại.</div>`);
 const b1=accAdd(`<button ${ACC.busy?'disabled':''}>Lưu ngay</button>`);b1.onclick=accRun(async()=>{await accPush();ACC.msg='Đã lưu.'});
 if(s.prov==='email'){const b=accAdd('<button>Đổi mật khẩu</button>');b.onclick=()=>{ACC.view='newpw';ACC.err=ACC.msg='';renderAcc()}}
 const b2=accAdd('<button>Đăng xuất</button>');b2.onclick=accRun(accSignOut);
 accAdd('<div class="grow"></div>');
 const del=Date.now()-ACC.del<8000;
 const b3=accAdd(`<button class="acc-red">${del?'Bấm lần nữa để xóa hẳn tài khoản':'Xóa tài khoản'}</button>`);
 b3.onclick=del?accRun(accDelete):()=>{ACC.del=Date.now();renderAcc();setTimeout(renderAcc,8100)};
 if(del)accAdd('<div class="muted">Xóa tài khoản trên máy chủ, không lấy lại được. Tiến độ trên máy này vẫn giữ.</div>')}
function accViewPick(){const c=ACC.cloud;if(!c){ACC.view='me';return renderAcc()}
 accAdd(`<div class="muted" style="text-align:left">Máy này và tài khoản đang có tiến độ khác nhau. Chọn một bên để dùng tiếp, bên kia sẽ bị thay.</div>`);
 const a=accAdd(`<button class="acc-pick"><b>Dùng tiến độ trên tài khoản</b><small>${accSumTxt(c.data)} · ${new Date(c.updated_at).toLocaleString("vi-VN")}</small></button>`);
 a.onclick=()=>{accApply(c.data);ACC.sync={uid:ACC.s.uid,at:c.updated_at,dirty:false};accSaveSync();ACC.cloud=null;ACC.view='me';accReload()};
 const b=accAdd(`<button class="acc-pick"><b>Dùng tiến độ trên máy này</b><small>${accSumTxt(accSnap())}</small></button>`);
 b.onclick=accRun(async()=>{ACC.cloud=null;ACC.view='me';await accPush();ACC.msg='Đã lưu tiến độ máy này lên tài khoản.'})}

// ---------- mở game ----------
accHomeBtn();
(async()=>{if(HASH.startsWith('#test'))return;
 const had=await accCallback();
 if(had){show('acc');accGoogleCheck();return}
 if(ACC.s){await accFresh();if(ACC.s)accAfterLogin(true)}})();
