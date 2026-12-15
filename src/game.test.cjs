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
    clearTimeout, accTimer:0, $:()=>({hidden:false})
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

function legacyProfileHarness(initial = {}) {
  const values = new Map(Object.entries(initial).map(([key,value]) => [key,JSON.stringify(value)]));
  const ctx = {
    LS: {
      get(key, fallback) { return values.has(key) ? JSON.parse(values.get(key)) : fallback; },
      set(key, value) { values.set(key, JSON.stringify(value)); }
    },
    store: { removeItem(key) { values.delete(key); } },
    ACC: { applying: false }
  };
  const keys = html.match(/^const ACC_KEYS=.*;$/m)[0];
  const local = html.match(/^const ACC_LOCAL3D=.*;/m)[0];
  vm.runInNewContext(keys + '\n' + local + '\n' +
    section('function accSnap(', 'function accReload('), ctx);
  return { ...ctx, read: key => ctx.LS.get(key) };
}

const legacyFixture = {
  pik_wallet: 312,
  pik_items: ['ao-doi', 'giay-bam'],
  pik_equip: { vot: 'vot-go', ao: 'ao-doi', giay: 'giay-bam', pk: [] },
  pik_colors: { owned: ['red'] },
  pik3d: { bsz: 'l', learned: true, drills: { dmid: 2 } },
  pik_cups: { hard: 1 },
  unrelated: 'device'
};

test('Sao lưu v.82 giữ ví, đồ, trang bị và tiến độ, bỏ cỡ nút riêng của máy', () => {
  const game = legacyProfileHarness(legacyFixture);
  const saved = JSON.parse(JSON.stringify(game.accSnap()));
  assert.deepEqual(saved, {
    pik_wallet: 312,
    pik_items: ['ao-doi', 'giay-bam'],
    pik_equip: { vot: 'vot-go', ao: 'ao-doi', giay: 'giay-bam', pk: [] },
    pik_colors: { owned: ['red'] },
    pik3d: { learned: true, drills: { dmid: 2 } },
    pik_cups: { hard: 1 }
  });
  assert.equal(game.read('pik3d').bsz, 'l');
});

test('Khôi phục hồ sơ v.82 giữ cỡ nút tại máy đích, áp đúng số dư và đồ từ bản sao', () => {
  const source = legacyProfileHarness(legacyFixture);
  const target = legacyProfileHarness({
    pik_wallet: 900, pik_items: ['cu'], pik3d: { bsz: 's' }, pik_wins: 4, unrelated: 'target'
  });
  target.accApply(JSON.parse(JSON.stringify(source.accSnap())));
  assert.equal(target.read('pik_wallet'), 312);
  assert.deepEqual(target.read('pik_items'), legacyFixture.pik_items);
  assert.deepEqual(target.read('pik_equip'), legacyFixture.pik_equip);
  assert.deepEqual(target.read('pik3d'), { bsz: 's', learned: true, drills: { dmid: 2 } });
  assert.equal(target.read('pik_wins'), undefined);
  assert.equal(target.read('unrelated'), 'target');
});
