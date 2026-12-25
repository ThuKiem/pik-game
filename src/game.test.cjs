const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync('site/index.html', 'utf8');

test('Tải nhân vật một lần khi có hai yêu cầu và thử lại sau lỗi', async () => {
  let calls=0;
  const ctx={cache:{},async buildChar(key){
    calls++;
    if(calls===1)throw Error('offline');
    return {key};
  }};
  vm.runInNewContext(section('const pendingChars=', 'async function buildChar('),ctx);
  await assert.rejects(ctx.loadCharacter('moon'), /offline/);
  const [a,b]=await Promise.all([ctx.loadCharacter('moon'),ctx.loadCharacter('moon')]);
  assert.equal(a,b);
  assert.equal(await ctx.loadCharacter('moon'),a);
  assert.equal(calls,2);
});

test('Cần tăng liên tục từ vùng chết và đạt hết tốc ở nửa cần', () => {
  const joy = {x:0,y:0};
  const ctx = {joy};
  vm.runInNewContext(section('function stickV()', 'function keyVec()'), ctx);
  for (const x of [0,.18,.19,.34,.5,1]) {
    joy.x=x;
    assert.ok(Math.abs(ctx.stickV().x-Math.max(0,Math.min(1,(x-.18)/.32)))<1e-6);
  }
  joy.x=.3;
  joy.y=.4;
  assert.equal(ctx.stickV().y,.8);
});

test('Đồng đội giữ khoảng cách khi bị ép sát biên', () => {
  const ctx = {
    _dh:{copy(home){Object.assign(this,home)}}, W:6.1, B:{live:false}, P2:{},
    mateOf:()=>({holder:{position:{x:2.6}}}), clamp:(x,a,b)=>Math.max(a,Math.min(b,x))
  };
  vm.runInNewContext(section('function dHome(', 'function moveAth('), ctx);
  const target=ctx.dHome({home:{x:2.5},lane:1});
  assert.ok(Math.abs(target.x-1.5)<.001);
});

// Chạy đúng các hàm của bản phát hành với dữ liệu máy và máy chủ giả lập.
function section(start, end) {
  const from = html.indexOf(start);
  const to = html.indexOf(end, from);
  assert.ok(from >= 0 && to > from, start);
  return html.slice(from, to);
}

test('Giải cũ thiếu đồng đội vẫn giữ vòng và kết quả', () => {
  const saved = {dbl:true, groups:[], round:2};
  const ctx = {
    tours:{dmid:saved}, T2:{dbl:true}, CH:{moon:{}, lyn:{}}, chonDuoc:k=>['moon','lyn'].includes(k),
    pick:{me:'moon'}, saveTours(){}, tKey:()=>'dmid'
  };
  vm.runInNewContext(section('function tourOf(', 'const slotName'), ctx);
  assert.equal(ctx.tourOf('mid').mate, 'lyn');
  ctx.pick.me = 'lyn';
  assert.equal(ctx.tourOf('mid').mate, 'moon');
  assert.equal(saved.round, 2);
});

test('Tiến độ máy và tài khoản khác nhau: không còn màn hỏi người chơi (Trung 23/12), xem src/tai-khoan.test.mjs', () => {
  assert.doesNotMatch(html, /accViewPick|Dùng tiến độ trên máy này|view='pick'/);
});

test('Gửi lại đồng thời, lỗi 503 rồi thành công', async () => {
  let calls = 0;
  const ctx = {
    GRP:{pend:[{p_code:'A'}]}, gnSavePend(){},
    async gnRpc(){ if (++calls === 1) throw Error('503'); return {code:'A'}; }
  };
  vm.runInNewContext(section('let gnSending=', '// trận máy gặp máy'), ctx);
  await Promise.all([ctx.gnFlush(), ctx.gnFlush()]);
  assert.equal(calls, 1);
  assert.equal(ctx.GRP.pend.length, 1);
  await ctx.gnFlush();
  assert.equal(ctx.GRP.pend.length, 0);
});

test('Pha thắng khi nhận giao chỉ thành điểm ở Luật Nhanh', () => {
  const stats = {won:[0,0], winners:[0,0]};
  const ctx = {stats, B:{hits:2,last:0,lastA:2}, P2:2, server:1, rules:'std'};
  vm.runInNewContext(section('function recordWinner', 'function point('), ctx);
  ctx.recordWinner(0);
  assert.deepEqual(stats.won,[0,0]);
  ctx.server = 0;
  ctx.recordWinner(0);
  ctx.rules = 'fast';
  ctx.server = 1;
  ctx.recordWinner(0);
  assert.deepEqual(stats.won,[0,2]);
  assert.deepEqual(stats.winners,[0,3]);
});

test('Học viện không thưởng Sao, 12 bài lẻ cũ đã bỏ nhưng Học chơi vẫn có khung dink và serve', () => {
  assert.ok(!/STAR\.earn\('drill'/.test(html));
  assert.ok(!/const D?DRILLS=|id="drills"|prefs\.pLv/.test(html));
  assert.match(html,/const KHUNG=\{serve:/);
  for(const [,ten] of html.matchAll(/\.\.\.KHUNG\.(\w+)/g))assert.ok(['dink','serve'].includes(ten),ten);
});

test('Tạm dừng, tiếp tục và tập lại khi chỉ thanh luyện tập đang hiện',()=>{
  const ui={}, $=id=>ui[id]??={hidden:true}, calls=[];
  const ctx={$,state:'serve',drill:{id:'serve'},paused:false,clock:{getDelta(){}},
    resetIN(){},syncToggles(){},endDrillUI(){ctx.drill=null;calls.push('end')},
    startDrill(id){calls.push(id)},startMatch(){calls.push('match')}};
  vm.runInNewContext(section('const inMatch=','const helpTabs=')+
    html.match(/\$\('bPause2'\).onclick=pauseGame;/)[0],ctx);
  $('dh').hidden=false;
  $('bPause2').onclick();
  assert.equal(ctx.paused,true);
  assert.equal($('pause').hidden,false);
  $('bResume').onclick();
  assert.equal(ctx.paused,false);
  assert.equal($('pause').hidden,true);
  ctx.state='over';
  $('bPause2').onclick();
  assert.equal(ctx.paused,false);
  ctx.state='rally';
  $('bPause2').onclick();
  $('bRestart').onclick();
  assert.deepEqual(calls,['end','serve']);
  assert.equal(ctx.paused,false);
  $('dh').hidden=true;
  $('bPause').onclick();
  assert.equal(ctx.paused,false);
  $('hud').hidden=false;
  $('bPause').onclick();
  assert.equal(ctx.paused,true);
});

test('Âm thanh: mọi tiếng tạo tại máy, hợp lệ, không vỡ và mỗi cú đánh một tiếng riêng',async()=>{
  const A=await import('../site/am-thanh.mjs'),sr=48000;
  for(const id of A.TIENG){const x=A.tongHop(sr,id,1);let m=0;for(const v of x){assert.ok(Number.isFinite(v),id);m=Math.max(m,Math.abs(v))}
    assert.ok(m>.1&&m<=.93,id+' '+m);assert.ok(Math.abs(x[x.length-1])<.02,id+' cụt đuôi')}
  // cao độ chính của từng cú khác nhau rõ (đếm năng lượng từng tần số)
  const dinh=id=>{const x=A.tongHop(sr,id,1);let b=0,f0=0;for(let f=300;f<3000;f+=10){let c=0,s=0;for(let i=0;i<x.length;i++){c+=x[i]*Math.cos(6.283185*f*i/sr);s+=x[i]*Math.sin(6.283185*f*i/sr)}const p=c*c+s*s;if(p>b){b=p;f0=f}}return f0};
  const d=['lob','dink','slice','drive','smash'].map(k=>dinh(A.TIENG_DANH[k]));for(let i=1;i<d.length;i++)assert.ok(d[i]>d[i-1]*1.03,d.join(' '));
  for(const k of ['dink','drop','drive','lob','smash','short','slice','serve'])assert.ok(A.TIENG.includes(A.TIENG_DANH[k]),k);
  for(const [,sp] of html.match(/const BALLC=\{([^}]*)\}/)[1].matchAll(/(\w+):0x/g))assert.ok(A.CHIEU.includes(sp)&&A.TIENG.includes(sp),'chiêu '+sp);
  for(const [,ten] of html.matchAll(/sfx\([^()]*?,'(\w+)'\)/g))assert.ok(A.TIENG.includes(ten),ten);
});

test('Âm thanh: đủ 11 sân, mỗi sân một khung cảnh riêng; không có nhạc nền hay nhạc chào sân (Trung 24/12)',async()=>{
  const A=await import('../site/am-thanh.mjs');
  const san=[...html.match(/const COURTS_INFO=\{([\s\S]*?)\}\};/)[1].matchAll(/^ (\w+):\{name/gm)].map(m=>m[1]);
  assert.equal(san.length,11);assert.deepEqual(Object.keys(A.SAN).sort(),san.sort());
  for(const k of san){const S=A.SAN[k];for(const t of [...S.diem,S.nay])assert.ok(A.TIENG.includes(t),t);assert.equal(S.chao,undefined)}
  assert.equal(new Set(san.map(k=>JSON.stringify(A.SAN[k].nen))).size,11);
  assert.deepEqual(A.SAN.park.khan,{nguoi:6}); // Công viên không khán đài (Trung 24/12)
  for(const v of A.taoNen(A.SAN.danang.nen,7))assert.ok(Math.abs(v)<=.81);
  // chỉ Đà Nẵng có sóng: nền sân khác nhấp nhô chậm sẽ nghe nhầm thành sóng (Trung 25/12)
  for(const k of san){const x=A.taoNen(A.SAN[k].nen,7),n=x.length,sr=A.NEN_SR,e=[];for(let t=0;t<n;t+=sr/4){let q=0;for(let i=0;i<sr;i++)q+=x[(t+i)%n]**2;e.push(q)}
    const d=10*Math.log10(Math.max(...e)/Math.min(...e));assert.ok(k==='danang'?d>8:d<5,k+' '+d.toFixed(1)+' dB')}
  assert.ok(A.SAN.hall.khan.mp3<=.5&&A.SAN.hall.vang<=.2); // Nhà thi đấu không ồn (Trung 25/12)
  for(const t of Object.values(A.BAM))assert.ok(A.TIENG.includes(t),t);
  for(const [,m] of html.match(/const AM_MAN=\{([^}]*)\}/)[1].matchAll(/:'(\w+)'/g))assert.ok(A.BAM[m],m);
  assert.ok(!/Nhạc nền/.test(html));assert.ok(fs.existsSync('site/sfx/crowd-clap.mp3'));
});

test('Lối chơi: Xoáy và Tay đập đổi lần nảy đầu, Vua bao sân lao người có hồi chiêu', () => {
  const ctx={W:6.1,L:13.41,P:{},B:{},ATH:[],hooks:{},onHook(k,f){(this.hooks[k]=this.hooks[k]||[]).push(f)}};
  ctx.onHook=ctx.onHook.bind(ctx);
  vm.runInNewContext(section('function lcKick(', '// Bậc thầy Kitchen: vòng canh nhịp'),ctx);
  const T=(spin,passive={})=>({T:{spin,passive}});
  assert.equal(ctx.lcKick(T(1),'drive'),0); // Toàn diện + Cân bằng: như v.94
  assert.equal(ctx.lcKick(T(1),'dink'),0);
  assert.equal(JSON.stringify(ctx.lcKick(T(1.04,{driveKick:1.1}),'drive')),'[1.1,1.04]');
  assert.equal(JSON.stringify(ctx.lcKick(T(1.04),'dink').map(v=>+v.toFixed(2))),'[0.96,1]');
  assert.equal(ctx.lcKick(T(1.04),'lob'),0);
  const A={T:{passive:{dive:.35,diveCooldown:2}},diveCd:0};ctx.ATH.push(A);
  const corner={x:2.8,z:-1},mid={x:0,z:-3};
  assert.equal(ctx.lcDive(A,.2,mid),false); // không phải góc chết
  assert.equal(ctx.lcDive(A,.5,corner),false); // quá xa
  assert.equal(ctx.lcDive(A,.2,corner),true);
  assert.equal(ctx.lcDive(A,.2,corner),false); // cùng pha
  ctx.hooks.point.forEach(f=>f());
  assert.equal(ctx.lcDive(A,.2,corner),false); // pha kế tiếp vẫn nghỉ
  ctx.hooks.point.forEach(f=>f());
  assert.equal(ctx.lcDive(A,.2,corner),true);
  assert.equal(ctx.lcDive({T:{passive:{pingBoost:true}},diveCd:0},.1,corner),false);
});

test('Tab Lối chơi ghi dòng chỉ số theo đúng thứ tự, dấu trừ thật và bỏ chỉ số không đổi', () => {
  const code = section('const LCN=', 'const LCD=') + section('const lcPct=', 'const lcSame=') + ';({lcTxt,lcPct})';
  const {lcTxt, lcPct} = vm.runInNewContext(code, {});
  assert.equal(lcTxt({control:-0.06, power:0.06, spin:0.04, agility:-0.04}), 'Lực +6% · Kiểm soát −6% · Xoáy +4% · Nhanh tay −4%');
  assert.equal(lcTxt({speed:0.05, power:-0.03, agility:-0.02}), 'Lực −3% · Tốc chạy +5% · Nhanh tay −2%');
  assert.equal(lcTxt({}), 'Không đổi chỉ số');
  assert.equal(lcTxt({power:0}), 'Không đổi chỉ số');
  assert.equal(lcPct(0.1), '+10%');
  assert.equal(lcPct(-0.1), '−10%');
});
