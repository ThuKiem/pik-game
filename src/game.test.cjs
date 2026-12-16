const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync('site/index.html', 'utf8');

test('Call It cần cả đánh và nhường, các bài khác giữ ngưỡng cũ', () => {
  const ctx={};
  vm.runInNewContext(section('const starsOf=', 'function practiceProgress('),ctx);
  const grade=(returns,leaves)=>ctx.drillStars({id:'dcall',returns,leaves,ok:returns+leaves});
  assert.equal(grade(0,5),0);
  assert.equal(grade(5,0),0);
  assert.equal(grade(3,2),1);
  assert.equal(grade(4,3),2);
  assert.equal(grade(5,4),3);
  assert.equal(ctx.drillStars({id:'dmid',ok:5}),1);
});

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

test('Kỷ lục riêng từng bài và mức, so sánh với lượt gần nhất', () => {
  const ctx={prefs:{},DIFF:{mid:{name:'Vừa'},hard:{name:'Khó'}}};
  vm.runInNewContext(section('function practiceProgress(', 'function drillFinish('),ctx);
  const track=ctx.practiceProgress;
  assert.match(track('ddink','mid',8),/8\/10/);
  assert.match(track('ddink','mid',3),/8\/10 · -5/);
  assert.match(track('ddink','mid',5),/8\/10 · \+2/);
  assert.match(track('ddink','hard',1),/1\/10/);
  assert.match(track('dmid','mid',0),/0\/10/);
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
    tours:{dmid:saved}, T2:{dbl:true}, CH:{moon:{}, lyn:{}},
    pick:{me:'moon'}, saveTours(){}, tKey:()=>'dmid'
  };
  vm.runInNewContext(section('function tourOf(', 'const slotName'), ctx);
  assert.equal(ctx.tourOf('mid').mate, 'lyn');
  ctx.pick.me = 'lyn';
  assert.equal(ctx.tourOf('mid').mate, 'moon');
  assert.equal(saved.round, 2);
});

test('Hai bản cùng số sao nhưng khác vòng phải hỏi người chơi', async () => {
  const snapshot = round => ({pik_wallet:5, pik_tour:{mid:{round}}});
  const ctx = {
    prefs:{name:'Test'}, ACC:{s:{uid:'test'}}, accHomeBtn(){}, renderAcc(){},
    accPull:async()=>({data:snapshot(0)}), accSnap:()=>snapshot(2),
    clearTimeout, accTimer:0, $:()=>({hidden:false}),
    ACC_KEYS:['pik_tour'], walAttach(){}, walOpen:async()=>({stars:0}), walFlush(){} // v.83: ví Sao máy chủ
  };
  vm.runInNewContext(section('function accSum(d)', 'function accApply') +
    section('async function accAfterLogin', '// ---------- giao diện'), ctx);
  await ctx.accAfterLogin();
  assert.equal(ctx.ACC.view, 'pick');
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

test('Ngưỡng sao của mọi bài tập', () => {
  const stars = vm.runInNewContext(section('const starsOf=', 'function drillFinish')+'starsOf');
  assert.deepEqual([0,4,5,6,7,8,9,10].map(stars),[0,0,1,1,2,2,3,3]);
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

test('Tạo âm thanh bóng tại máy và chỉ tải tệp khán giả có sẵn',()=>{
  const files=[],samples=[];
  const ctx={AC:{sampleRate:44100,createBuffer(){return {copyToChannel(data){
    samples.push(data.some(v=>v!==0)&&data.every(Number.isFinite));
  }}}},fetch(url){files.push(url);return Promise.resolve({ok:false})}};
  vm.runInNewContext(section('const SND={}', 'function snd(kind')+
    section('let CROWD=null;', 'function crowd(kind)')+'sndInit();sndInit();',ctx);
  assert.deepEqual(files,['sfx/crowd-clap.mp3']);
  assert.ok(fs.existsSync('site/'+files[0]));
  assert.equal(samples.length,16);
  assert.ok(samples.every(Boolean));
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
