
// ================= ĐỢT 3 · BƯỚC 1: TRẬN THẬT GIỮA 2 MÁY =================
// Chủ phòng tính toàn bộ trận (bóng, luật, điểm, động tác). Máy được mời chỉ vẽ: nhận "ảnh trận" 30 lần mỗi giây
// (vị trí, hướng, tư thế từng xương, bóng, điểm), vẽ trễ 0,1 giây và nội suy giữa hai ảnh cho mượt.
// Máy được mời gửi lên: cần chạy, nút đang giữ, và điểm canh nhịp (Sớm / Chuẩn / Muộn) tự chấm theo cái mình nhìn thấy.
// Mỗi người đều thấy mình ở phía gần: máy được mời lật sân 180 độ (x -> -x, z -> -z).
const MPX={on:false,host:false,cfg:null,names:['',''],RIN:{k:null,held:false,alt:false,aim:0,j:null,g:null,as:true},
 snaps:[],evq:[],gclk:null,lastTx:0,lastRx:0,lostT:0,pend:null,bound:null,unsub:null,saved:null,ending:false,
 lastIn:'',lastInT:0,gRel:null,gSent:-1,lastHits:-1,lastLast:-1,stPrev:'',bones:{},rtt:null,rejoin:0};
window.__pik.mpx=MPX;
const MPDELAY=.1,MPHZ=1/30;
const mpRemote=A=>MPX.on&&MPX.host&&A===AI;
const r3=v=>Math.round(v*1000)/1000;
function mpSend(o){try{MP.room&&MP.room.send&&MP.room.send(o)}catch(e){}}
function mpEv(e){if(MPX.on&&MPX.host)(MPX.evOut=MPX.evOut||[]).push([r3(now),...e])}
// tư thế xương: mỗi góc quay (quaternion) nén thành 4 số nguyên 1 byte, gửi dạng base64
function mpQEnc(A){const o=A.C.order,a=new Int8Array(o.length*4);
 o.forEach((b,i)=>{const q=b.quaternion,s=q.w<0?-1:1;a[i*4]=Math.round(q.x*s*127);a[i*4+1]=Math.round(q.y*s*127);a[i*4+2]=Math.round(q.z*s*127);a[i*4+3]=Math.round(q.w*s*127)});
 let t='';const u=new Uint8Array(a.buffer);for(let i=0;i<u.length;i++)t+=String.fromCharCode(u[i]);return btoa(t)}
function mpQDec(s){const t=atob(s),a=new Int8Array(t.length);for(let i=0;i<t.length;i++)a[i]=(t.charCodeAt(i)<<24)>>24;
 const n=a.length/4,q=new Float32Array(a.length);for(let i=0;i<n;i++){const x=a[i*4]/127,y=a[i*4+1]/127,z=a[i*4+2]/127,w=a[i*4+3]/127,l=Math.hypot(x,y,z,w)||1;q[i*4]=x/l;q[i*4+1]=y/l;q[i*4+2]=z/l;q[i*4+3]=w/l}return q}
function mpAth(A){const h=A.holder.position,hp=A.C.B.Hips.position;
 return{c:A.C.key,x:r3(h.x),z:r3(h.z),y:r3(A.holder.rotation.y),hp:[r3(hp.x),r3(hp.y),r3(hp.z)],q:mpQEnc(A)}}

// ---------- vào trận ----------
function mpRoomInfo(add){if(!MP.room)return;
 const t=MP.room.send?'Mức '+DIFF[diff].name+' · Luật '+RULES[rules].name.toLowerCase()+' · Sân '+COURTS_INFO[myCourt()].name:'';
 if(MP.role==='host'&&t)add('<div class="muted" style="text-align:center;font-size:13px">'+t+'<br>Đổi mức, luật, sân ở màn Vào sân trước khi tạo phòng.</div>');
 if(MP.role==='guest'&&MP.ready)add('<div class="muted" style="text-align:center;font-size:13px">Chờ chủ phòng bấm Bắt đầu trận.</div>')}
function mpGo(){const o=mpOther();if(!o||!o.presence.ready)return;
 if(!MP.room||!MP.room.send){MP.status='Trận 2 máy chỉ chạy trên trang web riêng (pik-game.pages.dev), chưa chạy trong bản thử trên claude.ai.';renderMp();return}
 const gc=CH[o.presence.ch]?o.presence.ch:Object.keys(CH).find(k=>k!==pick.me);
 const cfg={v:1,id:Math.random().toString(36).slice(2,8),diff,rules,venue:myCourt(),hc:pick.me,gc,hn:myName().slice(0,14),gn:String(o.presence.name||CH[gc].name).slice(0,14)};
 mpSend({t:'go',cfg});mpBegin(cfg,true)}
async function mpBegin(cfg,host){
 if(!MPX.on)MPX.saved={ai:pick.ai,diff,rules};
 Object.assign(MPX,{on:true,host,cfg,acked:false,lastGo:performance.now(),snaps:[],evq:[],evOut:[],gclk:null,pend:null,lastRx:performance.now(),lostT:0,gRel:null,gSent:-1,lastHits:-1,lastLast:-1,stPrev:'',ending:false,lastIn:''});
 Object.assign(MPX.RIN,{k:null,held:false,alt:false,aim:0,j:null,g:null});
 diff=cfg.diff;rules=cfg.rules;
 pick.ai=host?cfg.gc:cfg.hc;MPX.names=host?[cfg.hn,cfg.gn]:[cfg.gn,cfg.hn];
 $('mp').hidden=true;$('mpLost').hidden=true;
 await startMatch();
 if(!MPX.on)return;
 if(!host)hint('');
 $('nA').textContent=MPX.names[1];$('nP').textContent=MPX.names[0];$('mpNetT').hidden=false;
 for(const id of['bAgain','bChange'])$(id).dataset.t0=$(id).dataset.t0||$(id).innerHTML}
onHook('start',()=>{if(!MPX.on)return;S8.kind='mp';if(!MPX.host)setVenue(MPX.cfg.venue)});
// kết thúc chế độ 2 máy, về phòng chờ (phòng vẫn mở)
function mpEnd(msg){if(!MPX.on||MPX.ending)return;MPX.ending=true;
 const s=MPX.saved;if(s){pick.ai=s.ai;diff=s.diff;rules=s.rules}
 MPX.on=false;paused=false;$('mpLost').hidden=true;$('mpNetT').hidden=true;
 for(const id of['bAgain','bChange']){const b=$(id);b.hidden=false;if(b.dataset.t0)b.innerHTML=b.dataset.t0}
 toHome();MPX.ending=false;
 if(MP.room){MP.status=msg||'';MP.sig='';show('mp');renderMp()}}
// ---------- tin nhắn ----------
function mpBind(){if(!MP.room||!MP.room.onMsg||MPX.bound===MP.room)return;MPX.bound=MP.room;MP.room.onMsg(mpOnMsg)}
{const f=mpJoin;mpJoin=async(...a)=>{const r=await f(...a);mpBind();return r}}
setInterval(mpBind,300); // người vào bằng link mời đã vào phòng trước khi khối này chạy
{const f=mpLeave;mpLeave=async()=>{MPX.bound=null;return f()}}
function mpOnMsg(d){if(!d||typeof d!=='object')return;
 if(d.t==='go'&&MP.role==='guest'&&d.cfg&&CH[d.cfg.hc]&&CH[d.cfg.gc]){if(!(MPX.on&&MPX.cfg&&MPX.cfg.id===d.cfg.id))mpBegin(d.cfg,false);return}
 if(!MPX.on)return;
 MPX.lastRx=performance.now();
 if(d.t==='bye'){mpEnd((MPX.names[1]||'Bạn')+' đã rời trận.');return}
 if(MPX.host){const R=MPX.RIN;
  if(d.t==='i'){if(d.id===MPX.cfg.id)MPX.acked=true;R.k=INTENT[d.k]?d.k:null;R.held=!!d.h;R.alt=!!d.a;R.aim=-clamp(+d.m||0,-1,1);R.j=Array.isArray(d.j)?[clamp(-d.j[0],-1,1),clamp(-d.j[1],-1,1)]:null;R.as=d.as!==false}
  else if(d.t==='g'&&d.g&&INTENT[d.g.k]){const g={g:GRADE[d.g.g]?d.g.g:'ok',k:d.g.k,alt:!!d.g.alt,sp:clamp(+d.g.sp||0,0,.6),aim:-clamp(+d.g.aim||0,-1,1)};
   if(MPX.pend&&MPX.pend.h===d.h)mpFix(g);else{g.h=d.h;R.g=g}}
  else if(d.t==='sv'&&state==='serve'&&server===1&&INTENT[d.k])doServe(d.k,-clamp(+d.m||0,-1,1))}
 else if(d.t==='s'){mpRx(d)}}

// ---------- máy chủ phòng ----------
// cú đánh của người ở máy kia: dùng điểm canh nhịp họ gửi; chưa tới thì đánh tạm theo nút đang giữ rồi chỉnh lại khi tới
function mpGrade(A){const R=MPX.RIN;
 const ST=MPX.st=MPX.st||{g:0,prov:0,fix:0,nop:0};
 if(R.g&&R.g.h===B.hits){const g=R.g;R.g=null;ST.g++;return g}
 MPX.pend={h:B.hits,t:now,Bc:B.p.clone(),n:A.swing?A.swing.n:A.plan?A.plan.n:'forehand',k:R.k,alt:R.alt,aim:R.aim};
 ST.prov++;if(R.k)return{g:'ok',k:R.k,alt:R.alt,sp:.05,aim:R.aim,prov:1};ST.nop++;
 return diff==='easy'?{g:'weak',k:'bat',sp:.35,aim:0,nop:1,prov:1}:{g:'wild',k:'tan',sp:0,aim:0,nop:1,prov:1}}
function mpFix(g){const pd=MPX.pend;MPX.pend=null;
 if(!pd||!B.live||B.last!==1||B.bounces>0||state!=='rally'||now-pd.t>.45||B.special)return;
 if(pd.k&&g.g==='ok'&&g.k===pd.k&&g.alt===pd.alt&&Math.abs(g.aim-pd.aim)<.25)return; // đúng như cú đánh tạm: giữ nguyên
 const A=AI,o=-A.s,kind=g.g==='weak'?'lob':g.g==='wild'?'drive':humanKind(A,g.k,pd.n,pd.Bc,g.alt);
 const ax=Math.abs(g.aim)>.2?g.aim:autoAim(A,true);let{tx,tz,T,w}=shotTarget(A,kind,g.k,ax,pd.Bc);
 if(kind==='drive'||kind==='smash')T/=A.T.power;
 tx+=rn()*g.sp*SPM[kind];tz+=o*rn()*g.sp*SPM[kind];
 MPX.st.fix++;const rem=Math.max(.28,T-(now-pd.t));B.v.copy(aimShot(B.p,tx,tz,rem,w,.12));B.w=w;if(B.shot)B.shot.kind=kind;
 if(B.shot)delete B.shot.weak;
 P.plan=predict(P);if(!autoP)playerMark();setHome(A,kind,pd.Bc)}
function mpHostTick(){const t=performance.now();
 if(t-MPX.lastRx>4000)mpLostTick(t);else if(MPX.lostT){MPX.lostT=0;paused=false;$('mpLost').hidden=true;clock.getDelta()}
 if(!MPX.acked&&t-MPX.lastGo>1000){MPX.lastGo=t;mpSend({t:'go',cfg:MPX.cfg})} // gửi lại lệnh vào trận tới khi máy kia nhận
 if(t-MPX.lastTx<MPHZ*1000-2)return;MPX.lastTx=t;
 if(!P.C||!AI.C)return;
 const pl=AI.plan&&!AI.plan.out&&B.live&&B.last===0?[r3(AI.plan.T),r3(AI.plan.P.x),r3(AI.plan.P.y),r3(AI.plan.P.z),AI.plan.n]:0;
 const S=ATH[server],sw=state==='serve'&&S.srv&&!S.srv.started?1:0;
 const s={t:'s',n:r3(now),st:state,sc:score.slice(),sv:server,ps:paused?1:0,
  b:[r3(B.p.x),r3(B.p.y),r3(B.p.z),r3(B.v.x),r3(B.v.y),r3(B.v.z),r3(B.w)],bl:B.live?1:0,bb:B.bounces,bh:B.hits,bt:B.last,bn:B.netted?1:0,bs:B.special||0,bvis:ball.visible?1:0,
  a:[mpAth(P),mpAth(AI)],pl,sw,sx:r3(S.serveX||0),me:[P.meter,AI.meter,P.spReady?1:0,AI.spReady?1:0],e:MPX.evOut||[]};
 MPX.evOut=[];mpSend(s)}
// chụp các việc chỉ xảy ra một lần (chữ báo, chữ nổi, tiếng, chớp sáng) để máy kia phát lại đúng lúc
{const f=say;say=(t,d)=>{if(MPX.on&&MPX.host){const g=t.replace(/^Bạn/,MPX.names[0]).replace(/^Máy/,'Bạn');t=t.replace(/^Máy/,MPX.names[1]);mpEv(['say',g,d])}f(t,d)}}
// thông báo ghi điểm và tiếng khán giả: chủ phòng gửi sang máy được mời theo góc nhìn của người đó; tên người thật thay cho "Máy"
{const f=ptCall;ptCall=(k,big,sub,gp,tt)=>{if(MPX.on){if(MPX.host)mpEv(['pt',{me:'op',op:'me',win:'lose',lose:'win'}[k]||k,big.split(' – ').reverse().join(' – '),sub,gp?1:0]);
  if(k==='op')tt=MPX.names[1]+' ghi điểm';else if(k==='lose')tt=MPX.names[1]+' thắng trận'}f(k,big,sub,gp,tt)}}
{const f=crowd;crowd=(k,w,fin)=>{if(MPX.on&&MPX.host&&w!=null)mpEv(['crowd',1-w,fin?1:0]);f(k)}}
{const f=pop;pop=(t,wp,c)=>{if(MPX.on&&MPX.host&&!String(c||'').startsWith('gr')&&c!=='cheer')mpEv(['pop',t,r3(wp.x),r3(wp.y),r3(wp.z),c||'']);f(t,wp,c)}}
{const f=snd;snd=(k,pw=1,at=null)=>{if(MPX.on&&MPX.host)mpEv(['snd',k,r3(pw),at?r3(at.x):0,at?r3(at.y):0,at?r3(at.z):0,at?1:0]);f(k,pw,at)}}
{const f=sfx;sfx=(p,v)=>{if(MPX.on&&MPX.host)mpEv(['sfx',p,v]);f(p,v)}}
{const f=flash;flash=p=>{if(MPX.on&&MPX.host)mpEv(['fl',r3(p.x),r3(p.y),r3(p.z)]);f(p)}}
{const f=spFx;spFx=(A,sp,at)=>{if(MPX.on&&MPX.host&&sp==='thunder')mpEv(['shake']);f(A,sp,at)}}
{const f=showOver;showOver=w=>{if(MPX.on&&MPX.host)mpEv(['over',w]);f(w);if(!MPX.on)return;
 $('oT').textContent=w===0?'Bạn thắng!':MPX.names[1]+' thắng';$('oS').textContent=score[0]+' – '+score[1];
 $('oSub').textContent=MPX.names[0]+' đấu '+MPX.names[1]+' · Trận 2 máy · Mức '+DIFF[diff].name+' · Luật '+RULES[rules].name.toLowerCase();
 $('bAgain').hidden=!MPX.host;$('bChange').innerHTML='Về phòng chờ';
 if(!MPX.host)$('oTip').innerHTML='<b>Đấu lại:</b> chờ chủ phòng bấm Đấu lại, trận mới tự mở.'}}
{const f=showExplain;showExplain=(k,t)=>{if(MPX.on)return;f(k,t)}}
{const f=pauseGame;pauseGame=()=>{if(!MPX.on)return f();if(!inMatch()||state==='over')return;$('pause').hidden=false;$('bRestart').hidden=true}}
{const f=resume;resume=()=>{$('bRestart').hidden=false;f()}}
{const f=toHome;toHome=()=>{if(MPX.on&&!MPX.ending){mpSend({t:'bye'});mpEnd('');return}f()}}
{const f=$('bAgain').onclick;$('bAgain').onclick=e=>{if(MPX.on){if(MPX.host){const o=mpOther();if(o)mpGo();else mpEnd((MPX.names[1]||'Bạn')+' đã rời phòng.')}return}f(e)}}
{const f=$('bChange').onclick;$('bChange').onclick=e=>{if(MPX.on){toHome();return}f(e)}}
// mất kết nối: dừng trận, chờ nối lại 60 giây
function mpLostTick(t){if(!MPX.lostT){MPX.lostT=t;if(MPX.host){paused=true;resetIN()}}
 const left=Math.max(0,60-Math.floor((t-MPX.lostT)/1000));$('mpLost').hidden=false;
 $('mpLostT').textContent='Mất kết nối với '+(MPX.names[1]||'bạn')+'. Đang chờ nối lại… '+left+' giây';
 // Chỉ nối lại khi đường truyền đã đứt thật, hoặc im quá 12 giây. Trước đây im 4 giây là bỏ đường đang chạy để nối mới,
 // nên một lần mạng khựng ngắn (hay gặp trên điện thoại) thành mất kết nối hẳn. Không chạy hai lần nối lại cùng lúc.
 const dead=MP.room&&MP.room.alive?!MP.room.alive():false;
 if(!MPX.host&&MP.api&&!MPX.rejoining&&t-MPX.rejoin>5000&&(dead||t-MPX.lastRx>12000)){MPX.rejoin=t;mpRejoin()}
 if(MPX.host&&t-MPX.lastGo>2000){MPX.lastGo=t;mpSend({t:'go',cfg:MPX.cfg})} // người kia tải lại trang thì vào lại đúng trận
 if(left<=0)mpEnd('Trận kết thúc vì mất kết nối quá 60 giây. Không tính thắng thua.')}
async function mpRejoin(){if(!MP.code||MPX.rejoining)return;MPX.rejoining=true;try{const code=MP.code;await mpLeave();MP.code=code;MP.room=await MP.api.join('pik-'+code,'guest');
 MP.unsub.push(MP.room.onPeers(ch=>{MP.peers=ch.peers.filter(p=>p.presence&&p.presence.app==='pik');mpOnPeers()}));
 clearInterval(MP.tick);MP.tick=setInterval(()=>{if(MP.room){MP.ping=Date.now();mpPresence()}},1000);mpPresence();mpBind()}catch(e){}finally{MPX.rejoining=false}}
// Giữ màn hình sáng khi đang ở phòng hoặc đang đánh 2 máy: điện thoại tự khóa màn hình thì trình duyệt ngắt kết nối.
{let wl=null,busy=false;const want=()=>!!MP.room&&document.visibilityState==='visible';
 const sync=async()=>{if(busy||!('wakeLock' in navigator))return;busy=true;try{
  if(want()&&!wl){wl=await navigator.wakeLock.request('screen');wl.addEventListener('release',()=>{wl=null})}
  else if(!want()&&wl){const w=wl;wl=null;await w.release()}}catch(e){}busy=false};
 setInterval(sync,2000);document.addEventListener('visibilitychange',sync)}

// ---------- máy được mời ----------
function mpRx(s){
 if(!Array.isArray(s.a)||s.a.length!==2||!Array.isArray(s.b))return;
 for(const a of s.a){try{a.Q=mpQDec(a.q)}catch(e){a.Q=null}}
 const L0=MPX.snaps;if(L0.length&&s.n<L0[L0.length-1].n-1)L0.length=0; // trận mới bên chủ phòng
 L0.push(s);if(L0.length>40)L0.shift();
 for(const e of s.e||[])MPX.evq.push(e);
 if(MPX.gclk==null||Math.abs(s.n-MPX.gclk)>.5)MPX.gclk=s.n;else MPX.gclk+=(s.n-MPX.gclk)*.05}
const _qa=new Q4(),_qb=new Q4();
function mpApplyAth(A,a,b,al,dt){if(!A.C||A.C.key!==a.c||!a.Q)return;const o=A.C.order;if(a.Q.length!==o.length*4)return;
 const bq=b&&b.c===a.c&&b.Q&&b.Q.length===a.Q.length?b.Q:a.Q;
 for(let i=0;i<o.length;i++){_qa.fromArray(a.Q,i*4);_qb.fromArray(bq,i*4);o[i].quaternion.slerpQuaternions(_qa,_qb,al)}
 const bb=b&&b.c===a.c?b:a,L=(x,y)=>x+(y-x)*al;
 A.C.B.Hips.position.set(L(a.hp[0],bb.hp[0]),L(a.hp[1],bb.hp[1]),L(a.hp[2],bb.hp[2]));
 const jump=Math.hypot(bb.x-a.x,bb.z-a.z)>1.5;
 A.holder.position.set(-(jump?bb.x:L(a.x,bb.x)),0,-(jump?bb.z:L(a.z,bb.z)));
 let dy=bb.y-a.y;dy=Math.atan2(Math.sin(dy),Math.cos(dy));A.holder.rotation.y=a.y+dy*al+Math.PI;
 A.holder.visible=true;if(A.C.vrm)vrmTick(A,dt)}
const MV=(x,y,z)=>new V3(-x,y,-z);
function mpEvent(e){const k=e[1];
 if(k==='say')say(e[2],e[3]);
 else if(k==='pop')pop(e[2],MV(e[3],e[4],e[5]),e[6]);
 else if(k==='snd')snd(e[2],e[3],e[7]?MV(e[4],e[5],e[6]):null);
 else if(k==='sfx')sfx(e[2],e[3]);
 else if(k==='fl')flash(MV(e[2],e[3],e[4]));
 else if(k==='shake')shakeT=.45;
 else if(k==='pt'){if(NL())ptCall(e[2],e[3],e[4],!!e[5])}
 else if(k==='crowd')crowd(e[3]&&e[2]===0?'roar':e[2]===0?'cheer':'clap');
 else if(k==='over'){state='over';showOver(1-e[2])}}
function mpGuestUpdate(dt){
 if(paused){stepCues();return}
 now+=dt;stT+=dt;
 const t=performance.now(),L0=MPX.snaps;
 if(t-MPX.lastRx>4000&&L0.length)mpLostTick(t);else if(MPX.lostT){MPX.lostT=0;$('mpLost').hidden=true}
 if(MPX.gclk!=null)MPX.gclk+=dt;
 if(L0.length&&P.C&&AI.C){
  const rt=MPX.gclk-MPDELAY;let i=L0.length-1;while(i>0&&L0[i-1].n>rt)i--;
  const a=i>0?L0[i-1]:L0[0],b=L0[i],al=b.n>a.n?clamp((rt-a.n)/(b.n-a.n),0,1):1,s=rt>=b.n?b:a;
  while(MPX.evq.length&&MPX.evq[0][0]<=rt)mpEvent(MPX.evq.shift());
  mpApplyAth(P,a.a[1],b.a[1],al,dt);mpApplyAth(AI,a.a[0],b.a[0],al,dt);
  const Lp=(k)=>a.b[k]+(b.b[k]-a.b[k])*al,bj=Math.hypot(b.b[0]-a.b[0],b.b[2]-a.b[2])>3;
  B.p.set(-(bj?b.b[0]:Lp(0)),bj?b.b[1]:Lp(1),-(bj?b.b[2]:Lp(2)));B.v.set(-s.b[3],s.b[4],-s.b[5]);B.w=s.b[6];
  B.live=!!s.bl;B.bounces=s.bb;B.hits=s.bh;B.last=s.bt===0||s.bt===1?1-s.bt:s.bt;B.netted=!!s.bn;B.special=s.bs||null;
  if(state!=='over'){if(s.st!==state){state=s.st;stT=0;if(state==='serve'&&s.sv===1)hint(diff==='easy'?'Bạn giao bóng: chạm một nút bất kỳ.':'Bạn giao bóng: nhấn rồi thả một nút.');else hint('')}}
  const sc=[s.sc[1],s.sc[0]],sv=1-s.sv;if(sc[0]!==score[0]||sc[1]!==score[1]||sv!==server){score=sc;server=sv;hud()}
  if(P.meter!==s.me[1]||P.spReady!==!!s.me[3]){P.meter=s.me[1];P.spReady=!!s.me[3];AI.meter=s.me[0];AI.spReady=!!s.me[2];meterUI()}
  P.srv=s.sw&&s.sv===1?{started:false}:null;if(P.srv)P.serveX=-s.sx;
  P.plan=s.pl?{T:now+(s.pl[0]-rt),P:MV(s.pl[1],s.pl[2],s.pl[3]),n:s.pl[4],out:false}:null;if(P.plan)P.plan.D=P.plan.P;
  // mình vừa đánh: như khi đấu với máy, bỏ nút đang giữ (chưa thả thì gửi Muộn)
  if(B.last!==MPX.lastLast||B.hits!==MPX.lastHits){
   if(B.last===0&&MPX.lastLast===1){if(IN.held&&!IN.consumed&&MPX.gSent!==MPX.lastHits)mpSendGrade(diff==='easy'?{g:'ok',sp:.08}:{g:'late',sp:.3},IN.aim,IN.alt,MPX.lastHits);resetIN()}MPX.lastLast=B.last;MPX.lastHits=B.hits;MPX.gRel=null;rallyMax=Math.max(rallyMax,B.hits);
   if(state==='rally'&&B.live&&B.last===1&&!autoP)playerMark();else mark.visible=false}
  ball.visible=!!s.bvis}
 mpGuestInput(t);
 if(TESTBOT)testBot();
 ball.position.copy(B.p);blob.visible=ball.visible;
 blob.position.set(B.p.x,.02,B.p.z);const sz=Math.max(.5,1.6-B.p.y*.35);blob.scale.setScalar(sz);blob.material.opacity=Math.max(.15,.5-B.p.y*.08);
 const ta=trail.geometry.attributes.position;ta.array.copyWithin(3,0,(trailN-1)*3);ta.array[0]=B.p.x;ta.array[1]=B.p.y;ta.array[2]=B.p.z;ta.needsUpdate=true;trail.visible=B.live;
 if(mark.visible){mark.material.opacity=.55+.3*Math.sin(now*10)}
 if(flT>0){flT-=dt;fl.scale.setScalar(1+(.25-flT)*14);fl.material.opacity=flT*4;fl.lookAt(cam.position);if(flT<=0)fl.visible=false}
 if(toastT>0){toastT-=dt;if(toastT<=0)$('toast').hidden=true}
 stepKitchen();stepCues();stepHudExtras();stepBallFx();mpNetUI()}
// gửi cần chạy và nút bấm (đã lật về hướng của chủ phòng); chấm nhịp theo những gì mình thấy
function mpGuestInput(t){
 let j=null;if(joy.on||keyVec()){const kv=keyVec()||{x:joy.x,y:joy.y};j=camMode()==='side'?[r3(kv.y),r3(-kv.x)]:[r3(kv.x),r3(kv.y)];if(!j[0]&&!j[1])j=null}
 const m={t:'i',id:MPX.cfg.id,k:IN.k,h:IN.held?1:0,a:IN.alt?1:0,m:r3(IN.held?IN.aim:IN.aimRel),j,as:assist};
 const key=JSON.stringify(m);if(key!==MPX.lastIn||t-MPX.lastInT>200){MPX.lastIn=key;MPX.lastInT=t;mpSend(m)}
 const pl=P.plan,inc=state==='rally'&&pl&&B.live&&B.last===1;
 if(inc&&MPX.gSent!==B.hits){
  if(IN.held&&!IN.consumed&&now>pl.T+.02){IN.consumed=true;mpSendGrade(diff==='easy'?{g:'ok',sp:.08}:{g:'late',sp:.3},IN.aim,IN.alt)}
  else if(!IN.held&&IN.k&&MPX.gRel!=null)mpGradeAt(MPX.gRel)}}
function mpGradeAt(rel){const pl=P.plan;if(!pl)return;const d=rel-pl.T,w=WIN[diff]*P.T.win;
 const g=diff==='easy'?{g:'ok',sp:.08}:d>.02?{g:'late',sp:.3}:d>=-w?{g:'ok',sp:.05}:{g:'early',sp:Math.min(.55,.22+(-d-w)*.6)};
 mpSendGrade(g,IN.aimRel,IN.altRel)}
function mpSendGrade(g,aim,alt,h=B.hits){dlog('MPGRADE',g.g,h,IN.k);if(!IN.k)return;MPX.gSent=h;MPX.gRel=null;
 mpSend({t:'g',h,g:{g:g.g,k:IN.k,alt:!!alt,sp:g.sp,aim:r3(aim)}});
 stats.grades[g.g]=(stats.grades[g.g]||0)+1;
 if(P.C&&P.plan)pop(GRADE[g.g],P.plan.P.clone().add(new V3(0,.25,0)),'gr '+g.g)}
{const f=release;release=()=>{if(!(MPX.on&&!MPX.host))return f();if(!IN.held)return;
 IN.held=false;IN.rel=now;IN.aimRel=IN.aim;IN.altRel=IN.alt;
 dlog('MPREL',state,server,B.last,!!P.plan,P.plan&&(now-P.plan.T).toFixed(2),IN.consumed,IN.k);
 if(state==='serve'&&server===0&&P.srv){mpSend({t:'sv',k:IN.k,m:r3(IN.aimRel)});resetIN();return}
 if(IN.consumed){IN.k=null;IN.consumed=false}
 else if(state==='rally'&&B.last===1){if(P.plan)mpGradeAt(IN.rel);else MPX.gRel=IN.rel}
 padsUI()}}
{const f=doServe;doServe=(k='giu',aim=0)=>{if(MPX.on&&!MPX.host){if(state==='serve'&&server===0&&P.srv)mpSend({t:'sv',k,m:r3(aim)});return}f(k,aim)}}
{const f=update;update=dt=>{if(MPX.on&&!MPX.host){mpGuestUpdate(dt);return}f(dt);if(MPX.on&&MPX.host){mpHostTick();mpNetUI()}}}
function mpNetUI(){const el=$('mpNetT');if(!el||el.hidden)return;const r=MP.rtt;const s=r==null?'…':r+' ms';if(el.textContent!==s){el.textContent=s;el.className=r==null?'':r<120?'good':r<250?'mid':'bad'}}
// thông báo mất kết nối, số đo độ trễ trên bảng điểm
$('stage').insertAdjacentHTML('beforeend',`<div id="mpLost" hidden><div><b id="mpLostT"></b><button id="mpLostX">Thoát trận</button></div></div><div id="mpNetT" hidden></div>`);
$('mpLostX').onclick=()=>{mpSend({t:'bye'});mpEnd('')};
document.head.insertAdjacentHTML('beforeend',`<style>
#mpLost{position:absolute;inset:0;z-index:8;display:grid;place-items:center;background:rgba(15,24,48,.55)}
#mpLost>div{background:#fff;border:3px solid var(--ink);border-radius:18px;padding:16px 18px;max-width:320px;text-align:center;display:grid;gap:12px}
#mpNetT{position:absolute;right:calc(var(--sr,0px) + 10px);bottom:calc(var(--sb) + 8px);z-index:4;font:700 12px "Be Vietnam Pro";color:#fff;background:rgba(15,24,48,.55);border-radius:999px;padding:2px 9px;pointer-events:none}
#mpNetT::before{content:"";display:inline-block;width:8px;height:8px;border-radius:50%;background:#94a3b8;margin-right:5px}
#mpNetT.good::before{background:#22c55e}#mpNetT.mid::before{background:#f59e0b}#mpNetT.bad::before{background:#dc2626}
</style>`);
window.__pik.mpdbg=()=>({IN:{k:IN.k,held:IN.held,c:IN.consumed},pl:P.plan?+(P.plan.T-now).toFixed(2):null,state,last:B.last,live:B.live,hits:B.hits});
