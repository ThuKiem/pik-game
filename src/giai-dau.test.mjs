// Đợt 0 của Giải đấu 2.0 (docs/giai-dau-2-dot-0.md): mỗi lỗi đã tái hiện có một bài kiểm giữ lại.
// Từ Đợt 1 thêm các bài GD1: hai máy cùng xác nhận kết quả.
// Chạy đúng các hàm trong site/index.html, chỉ thay trình duyệt, máy chủ và cảnh 3D bằng bản giả.
// GD_GOC=đường dẫn tới một bản index.html khác: chạy cùng bộ kiểm trên bản đó để so trước và sau.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TEP = path.resolve(process.env.GD_GOC || fileURLToPath(new URL('../site/index.html', import.meta.url)));
const docTep = f => fs.readFileSync(f, 'utf8').replaceAll('\r\n', '\n'); // Windows lấy tệp về có thể đổi dấu xuống dòng
const HTML = docTep(TEP);
const CSS = docTep(path.join(path.dirname(TEP), 'sport-man-con.css'));
const SANH = await import(pathToFileURL(path.join(path.dirname(TEP), 'sanh-sport.mjs')));

function doan(dau, cuoi) {
  const a = HTML.indexOf(dau), b = HTML.indexOf(cuoi, a);
  assert.ok(a >= 0 && b > a, 'không thấy đoạn ' + dau);
  return HTML.slice(a, b);
}
const dong = dau => doan(dau, '\n');

// ---------- game giả: đủ để vào trận, tạm dừng, chơi lại, hết trận ----------
function taoGame() {
  const nut = {};
  const the = () => ({
    hidden: false, innerHTML: '', textContent: '', dataset: {}, style: {}, children: [], onclick: null,
    append() {}, remove() {}, setAttribute() {}, insertAdjacentHTML() {},
    querySelector: () => the(), querySelectorAll: () => [],
  });
  const luu = {}, goi = [];
  const ctx = {
    console, Math, JSON, Date, Promise, Error, Object, Array, Map, Set, String, Number, parseInt,
    setTimeout: () => 0, setInterval: () => 0, clearInterval() {},
    HASH: '', PUB: '', SCR: [], NAV: { back: false, cur: '' }, location: { hash: '', pathname: '/' }, navigator: {},
    document: { visibilityState: 'visible', createElement: the, body: { classList: { toggle() {} } } },
    LS: { get: (k, d) => (k in luu ? JSON.parse(luu[k]) : d), set: (k, v) => { luu[k] = JSON.stringify(v); } },
    $: id => (nut[id] ??= the()),
    goi, luu, may: null, // may(fn, args): máy chủ giả
    fetch: async (url, o) => {
      const fn = url.split('/').pop(), args = JSON.parse(o.body); goi.push([fn, args]);
      const j = await ctx.may(fn, args); return { ok: true, status: 200, json: async () => j };
    },
  };
  ctx.window = { __pik: {}, PIK_APP: false };
  vm.createContext(ctx);
  vm.runInContext(`
var pick={me:'moon',ai:'binh',mate:'lynh',ai2:'kai'},diff='easy',rules='fast',prefs={court:'beach',dbl:false};
var CH={moon:{name:'Moon'},lynh:{name:'Lynh'},binh:{name:'Bình'},kai:{name:'Kai'},su:{name:'Su'},minh:{name:'Minh'},lan:{name:'Lan'},mrpick:{name:'Mr. Pick'}};
var DIFF={easy:{name:'Dễ'},mid:{name:'Vừa'},hard:{name:'Khó'}},RULES={std:{name:'Chuẩn'},fast:{name:'Nhanh'}};
var COURTS_INFO={park:{name:'Công viên'},ciputra:{name:'Cipu'},lantern:{name:'Phố đèn lồng'},hall:{name:'Nhà thi đấu'},beach:{name:'Bãi biển'}};
var drill=null,autoP=false,duoActive=false,dbl=false,score=[0,0],TARGET=11,state='menu',san='';
var T2={playing:false,pending:false},WTX={on:false,pending:false},SVX={on:false},MP={tab:'',sig:'',status:'',code:'',room:null};
var MPX={on:false,saved:null,cfg:null,host:false,stopFx(){}};
var rnd=n=>Math.floor(Math.random()*n),shuffle=a=>a.slice().reverse(),myName=()=>'Hà',TOUR_FAKE=0;
function setVenue(k){san=k}
function goBack(){}var show=function(id){NAV.cur=id},renderMp=function(){},mpLeave=async()=>{MPX.on=false},mpJoin=()=>{};
var guiDi=[],soLuu=[],mpOther=()=>({presence:{ready:true,ch:'su',name:'Chi'}}),mpDblCfg=()=>({dbl:0}),avatarCode=()=>undefined,mpSend=o=>guiDi.push(o),mpBegin=()=>soLuu.push(prefs.court),myCourt=()=>prefs.court;
var showOver=function(){state='over'},toHome=function(){state='menu'};
${dong("const HOOKS={}")}
${dong('const DBLQ=[]')}
${doan('const wantDbl=', '\n')}
${dong('const lcLocal=')}
${doan('function mpGo(){', '// Trung 14/12: phòng 2 máy')}
onHook('start',()=>setVenue(prefs.court));
// như startMatch thật: hỏi đơn hay đôi, tải nhân vật (cộng chỉ số lần 1), rồi mới chạy các móc 'start'
var tran=[];async function startMatch(){const t={cong:[]};tran.push(t);dbl=t.dbl=wantDbl();t.cong.push(lcLocal());await 0;score=[0,0];TARGET=11;state='play';fire('start');t.cham=TARGET;t.san=san;t.cong.push(lcLocal())}
`, ctx);
  vm.runInContext(doan('const GN_SB=', '// ---------- giao diện ----------').replaceAll('\nconst ', '\nvar ').replace(/^const /, 'var '), ctx);
  vm.runInContext('function renderGn(){}function gnGo(v,c){GRP.view=v;GRP.code=c||GRP.code}async function gnRefresh(){}', ctx);
  vm.runInContext(doan('// chỉ một máy báo và người báo', 'function gnPlayerRow('), ctx);
  vm.runInContext(doan('async function gnStart(T)', '// ---------- đánh trận ----------'), ctx);
  vm.runInContext(doan('function gnApply(T)', '// mở link có #giai-'), ctx);
  ctx.nut = nut;
  return ctx;
}
const GIAI = (cfg = {}) => ({
  code: 'AB3DEF', name: 'Cúp cuối tuần', state: 'play', ver: 1, draw: [0, 1, 2, 3], matches: [],
  cfg: { fmt: 'ko', max: 4, to: 15, court: 'lantern', diff: 'hard', bots: true, ...cfg },
  players: [{ slot: 0, name: 'Hà', ch: 'moon' }, { slot: 1, name: 'Chi', ch: 'su' }, { slot: 2, name: 'Dũng', ch: 'kai' }, { slot: 3, name: 'Máy 1', ch: 'minh', bot: true }],
});
const thuan = x => JSON.parse(JSON.stringify(x)); // mảng tạo trong máy ảo có nguyên mẫu khác, chép ra để so
const cho = () => new Promise(r => setImmediate(r));
async function vaoTranMay(g, cfg) {
  g.T = GIAI(cfg);
  vm.runInContext("GRP.mine={AB3DEF:{key:'k',owner:'o',slot:0}};GRP.T=T;gnPlayBot(T,gnModel(T).all.find(m=>m.a===0&&m.b===3))", g);
  await cho(); await cho();
}
const doc = (g, bt) => vm.runInContext(bt, g);

// ---------- 1. Cúp đôi đang đánh dở không hiện ở sảnh ----------
test('GD0-1 sảnh tìm thấy giải đang đánh dở ở mọi mức, đơn và đôi, theo đúng khóa game ghi', () => {
  const g = vm.createContext({ tourKey: SANH.tourKey });
  vm.runInContext(dong('const tKey=').replace('const', 'var'), g);
  for (const lvl of ['easy', 'mid', 'hard']) for (const dbl of [false, true]) {
    const tours = { [g.tKey(lvl, dbl)]: { lvl, dbl, groups: true, state: 'play', round: 2, retry: 1 } };
    for (const [pl, pd] of [[lvl, dbl], ['mid', false], ['hard', true]]) {
      const cup = SANH.findActiveCup(tours, pl, pd, []);
      assert.ok(cup, `không thấy giải ${lvl} ${dbl ? 'đôi' : 'đơn'}`);
      assert.deepEqual([cup.lvl, cup.dbl, cup.key], [lvl, dbl, g.tKey(lvl, dbl)]);
    }
  }
});
test('GD0-1b đơn và đôi cùng mức giữ tiến độ riêng', () => {
  const tours = { mid: { lvl: 'mid', groups: true, state: 'play', round: 1, retry: 1 }, dmid: { lvl: 'mid', dbl: true, groups: true, state: 'play', round: 4, retry: 1 } };
  assert.equal(SANH.findActiveCup(tours, 'mid', false).round, 1);
  assert.equal(SANH.findActiveCup(tours, 'mid', true).round, 4);
});

// ---------- 2. Tạo giải nhóm không thấy ô đang chọn ----------
test('GD0-2 ô đang chọn ở Tạo giải nhóm có màu riêng, mạnh hơn quy tắc nút chung của màn', () => {
  const chung = CSS.match(/^(:is\(#prac[^{]*\) button) \{background:/m);
  const chon = CSS.match(/^(#gn \.gn-chips button\[aria-pressed=true\]) \{([^}]*)\}/m);
  assert.ok(chung && chon, 'thiếu quy tắc cho ô đang chọn');
  const manh = s => [(s.match(/#[\w-]+/g) || []).length ? 1 : 0, (s.match(/\.[\w-]+|\[[^\]]+\]/g) || []).length];
  assert.ok(manh(chon[1])[0] >= manh(chung[1])[0] && manh(chon[1])[1] > manh(chung[1])[1]);
  assert.match(chon[2], /var\(--mc-lime\)/); assert.match(chon[2], /color:var\(--mc-on\)/);
});

// ---------- 3. Ghế trống giữa sảnh (phần máy khách; phần máy chủ ở supabase/test/giai-nhom.test.mjs) ----------
test('GD0-3 bốc thăm gửi đúng các ghế đang có, kể cả khi người ở giữa đã rời', async () => {
  for (const [ghe, max, can] of [[[0, 1, 2], 3, [0, 1, 2]], [[0, 2, 3], 3, [0, 2, 3]], [[0, 2], 4, [0, 2, 3, 4]], [[0, 1], 4, [0, 1, 2, 3]]]) {
    const g = taoGame(), T = g.T = { ...GIAI({ max }), state: 'lobby', players: ghe.map(slot => ({ slot, name: 'N' + slot, ch: 'moon' })) };
    g.may = () => ({ ...T, state: 'play', draw: [], players: [] });
    await vm.runInContext("GRP.mine={AB3DEF:{key:'k',owner:'o',slot:0}};gnStart(T)", g);
    const a = g.goi.find(x => x[0] === 'gt_start')[1];
    assert.deepEqual([...a.p_draw].sort((x, y) => x - y), can);
    assert.equal(a.p_bots.length, max - ghe.length);
  }
});

// ---------- 4. Sân tự chọn ----------
test('GD0-4 trận Giải nhóm không đổi sân tự chọn, kể cả khi lưu cài đặt đúng lúc vào trận hai máy', async () => {
  const g = taoGame();
  await vaoTranMay(g);
  assert.equal(g.san, 'lantern'); assert.equal(g.prefs.court, 'beach');
  doc(g, "toHome();startMatch()"); await cho();
  assert.equal(g.san, 'beach');
  doc(g, "MP.room={send(){}};GRP.cur={court:'hall'};mpGo()");
  assert.equal(g.guiDi[0].cfg.venue, 'hall'); // khách nhận đúng sân của giải
  assert.deepEqual([...g.soLuu], ['beach']); // lúc đang vào trận, cài đặt vẫn là sân người chơi chọn
  assert.equal(g.prefs.court, 'beach');
});

// ---------- 5. Chơi lại khi tạm dừng ----------
test('GD0-5 bấm Chơi lại khi tạm dừng vẫn là trận của giải: đúng điểm chạm, sân, đơn/đôi và ghi kết quả vào giải', async () => {
  for (const dbl of [false, true]) {
    const g = taoGame(); g.prefs.dbl = !dbl; // cài đặt chơi thường ngược với giải
    await vaoTranMay(g, { dbl });
    doc(g, 'startMatch()'); await cho();
    assert.deepEqual(thuan(g.tran.map(t => [t.dbl, t.cham, t.san])), [[dbl, 15, 'lantern'], [dbl, 15, 'lantern']]);
    g.may = () => GIAI();
    doc(g, 'score=[15,9];showOver(0)'); await cho();
    const a = g.goi.find(x => x[0] === 'gt_report')?.[1];
    assert.ok(a, 'kết quả không được ghi vào giải');
    assert.deepEqual([a.p_mkey, a.p_sa, a.p_sb], ['k0-0', 15, 9]);
  }
});
test('GD0-5b rời giải nhóm rồi mới đánh trận khác thì không dính giải nhóm', async () => {
  for (const vao of ['', 'WTX.on=true;', 'T2.playing=true;', 'autoP=true;', "drill={id:'dink'};", 'SVX.on=true;', 'duoActive=true;', 'MPX.on=true;']) {
    const g = taoGame(); g.prefs.dbl = true;
    await vaoTranMay(g);
    doc(g, (vao ? '' : 'toHome();') + vao + 'startMatch()'); await cho();
    assert.equal(doc(g, 'GRP.play'), null, vao || 'về trang chủ');
    assert.equal(g.tran.at(-1).dbl, true);
    assert.equal(g.tran.at(-1).cham, 11);
  }
});

// ---------- 6. Công bằng chỉ số ----------
test('GD0-6 trận gặp máy của giải nhóm không cộng chỉ số đồ, kể cả khi quyền đồ thuê tải xong giữa trận hay chơi lại', async () => {
  const g = taoGame();
  assert.equal(doc(g, 'lcLocal()'), true); // trận thường: có cộng
  await vaoTranMay(g);
  doc(g, 'startMatch()'); await cho();
  assert.deepEqual(thuan(g.tran.flatMap(t => t.cong)), [false, false, false, false]);
  doc(g, 'toHome()');
  assert.equal(doc(g, 'lcLocal()'), true);
});
test('GD0-6b trận hai máy của giải nhóm: chủ phòng và khách đều không cộng chỉ số', async () => {
  for (const host of [true, false]) {
    const g = taoGame(); g.host = host;
    doc(g, "GRP.cur={code:'AB3DEF',court:'hall',to:15,host,name:'G',stage:'Bán kết'};MPX.on=true;MPX.host=host;startMatch()"); await cho();
    assert.deepEqual(thuan(g.tran[0].cong), [false, false]);
    assert.equal(doc(g, 'GRP.play.mp'), true);
  }
});

// ---------- 7. Đội hình đã chọn ----------
test('GD0-7 sau trận Giải nhóm, đối thủ, đồng đội, mức và luật trở về như trước', async () => {
  const truoc = g => [g.pick.ai, g.pick.ai2, g.pick.mate, g.diff, g.rules];
  const a = taoGame(), a0 = truoc(a);
  await vaoTranMay(a, { dbl: true });
  a.pick.mate = 'lan'; // fixDblPick đổi đồng đội khi trùng nhân vật với đối thủ
  doc(a, 'toHome()');
  assert.deepEqual(truoc(a), a0);
  const b = taoGame(), b0 = truoc(b); b.T = GIAI({ dbl: true });
  doc(b, "GRP.mine={AB3DEF:{key:'k',slot:1}};gnEnterRoom(T,gnModel(T).all.find(m=>m.a===1))");
  // mpBegin của khách: giữ đội hình đang có rồi nhận đồng đội do chủ phòng xếp
  doc(b, "MPX.saved={ai:pick.ai,ai2:pick.ai2,mate:pick.mate,diff,rules};MPX.on=true;pick.mate='lan';pick.ai2='minh';gnMpQuiet();gnLeaveRoom()");
  assert.deepEqual(truoc(b), b0);
});

// ---------- Đợt 1 (docs/giai-dau-2-dot-1.md): hai máy cùng xác nhận kết quả ----------
test('GD1 sửa tỷ số vòng trước: kết quả cũ không được gán cho cặp mới', () => {
  const g = taoGame(), M = doc(g, 'gnModel'), T = GIAI(); // k0-0: 0 gặp 3, k0-1: 1 gặp 2
  T.matches = [{ k: 'k0-0', a: 0, b: 3, sa: 11, sb: 5 }, { k: 'k0-1', a: 1, b: 2, sa: 11, sb: 5 }, { k: 'k1-0', a: 0, b: 1, sa: 11, sb: 9 }];
  assert.equal(M(T).champ, 0);
  T.matches[0] = { k: 'k0-0', a: 0, b: 3, sa: 5, sb: 11 }; // chủ giải sửa: ghế 3 mới là người vào Chung kết
  const ck = M(T).all.find(m => m.k === 'k1-0');
  assert.deepEqual([ck.a, ck.b, ck.res], [3, 1, null]); // 3 gặp 1 chưa đánh
  assert.equal(M(T).champ, null);
});
test('GD1 người đã rời hoặc bị mời ra không được xem là đang ngồi ghế cũ', () => {
  const g = taoGame(); g.T = GIAI(); const me = slot => vm.runInContext(`GRP.mine={AB3DEF:{key:'k',slot:${slot}}};gnMe(T)`, g);
  assert.deepEqual([me(1), me(3), me(4)], [1, -1, -1]); // ghế 3 nay là máy, ghế 4 đã bỏ (máy chủ không cấp lại ghế)
});

// máy chủ mới thu nhỏ: hai người của trận k0-1 (ghế 1 và 2), chốt khi hai báo cáo giống nhau. Bản thật ở supabase/giai-nhom-dot-1.sql.
function mayChu(sv = true) {
  const T = { ...GIAI(), bao: [] }; if (sv) T.sv = 1; const ve = { k0: 0, k1: 1, k2: 2, o: 0 };
  const ra = () => JSON.parse(JSON.stringify(T));
  return { T, goi: (fn, a) => {
    if (fn === 'gt_report') {
      const s = ve[a.p_key], x = { k: a.p_mkey, s, a: a.p_a, b: a.p_b, sa: a.p_sa, sb: a.p_sb, kieu: 'play', luc: new Date().toISOString() };
      if (T.matches.some(m => m.k === x.k)) return ra();
      T.bao = T.bao.filter(b => b.s !== s || b.k !== x.k).concat(x); const L = T.bao.filter(b => b.k === x.k);
      if (!sv || L.length > 1 && L[0].sa === L[1].sa && L[0].sb === L[1].sb) { T.matches.push({ k: x.k, a: x.a, b: x.b, sa: x.sa, sb: x.sb, by: 'play' }); T.bao = T.bao.filter(b => b.k !== x.k); }
      T.ver++;
    }
    if (fn === 'gt_lai') T.bao.push({ k: a.p_mkey, s: ve[a.p_key], a: 1, b: 2, sa: null, sb: null, kieu: 'lai' });
    return ra();
  } };
}
function haiMay(sv) {
  const S = mayChu(sv), nhip = [];
  const M = [1, 2].map(slot => { const g = taoGame(); g.may = S.goi; g.setTimeout = f => { nhip.push(f); return 0; }; g.T = JSON.parse(JSON.stringify(S.T)); g.host = slot === 1;
    g.nut.gnOver = Object.assign(g.$('gnOver'), { chu: [], append(n) { this.chu.push(n); } });
    vm.runInContext(`GRP.mine={AB3DEF:{key:'k${slot}',slot:${slot}}};GRP.code='AB3DEF';GRP.T=T;MPX.on=true;MPX.host=host;GRP.cur={code:'AB3DEF',k:'k0-1',a:1,b:2,me:${slot},name:'G',stage:'Bán kết',to:15,court:'hall',oname:'kia',host};startMatch()`, g); return g; });
  const loi = g => g.nut.gnOver.chu.findLast(n => n.className === 'muted').textContent;
  return { S, M, nhip, loi };
}
test('GD1 hết trận cả hai máy đều gửi tỷ số theo góc nhìn của mình, máy chủ mới chốt', async () => {
  const { S, M: [a, b], nhip, loi } = haiMay(); await cho();
  doc(a, 'score=[15,9];showOver(0)'); for (let i = 0; i < 6; i++) await cho();
  assert.equal(S.T.matches.length, 0); assert.match(loi(a), /Đang chờ máy của kia xác nhận/);
  doc(b, 'score=[9,15];showOver(1)'); for (let i = 0; i < 6; i++) await cho();
  assert.deepEqual(S.T.matches.map(m => [m.k, m.a, m.b, m.sa, m.sb]), [['k0-1', 1, 2, 15, 9]]); assert.match(loi(b), /✓ Đã ghi/);
  for (const f of nhip.splice(0)) f(); for (let i = 0; i < 8; i++) await cho(); // máy kia đang chờ thấy ngay kết quả đã chốt
  assert.match(loi(a), /✓ Đã ghi/);
});
test('GD1 hai máy báo khác nhau thì báo rõ cho người chơi, chưa ghi', async () => {
  const { S, M: [a, b], loi } = haiMay(); await cho();
  doc(a, 'score=[15,9];showOver(0)'); for (let i = 0; i < 6; i++) await cho();
  doc(b, 'score=[8,15];showOver(1)'); for (let i = 0; i < 6; i++) await cho();
  assert.equal(S.T.matches.length, 0); assert.match(loi(b), /khác nhau/);
});
test('GD1 máy chủ cũ (chưa chạy SQL Đợt 1): vẫn ghi được như trước', async () => {
  const { S, M: [a, b], loi } = haiMay(false); await cho();
  for (const [g, d] of [[a, '[15,9]'], [b, '[9,15]']]) { doc(g, `score=${d};showOver(0)`); for (let i = 0; i < 6; i++) await cho(); assert.match(loi(g), /✓ Đã ghi/); }
  assert.equal(S.T.matches.length, 1);
});
test('GD1 máy kia vừa chốt làm giải xong, máy này gửi sau bị từ chối: vẫn báo đã ghi nếu đúng tỷ số', async () => {
  const g = taoGame(), T = g.T = GIAI(), xong = { ...T, state: 'done', matches: [{ k: 'k0-1', a: 1, b: 2, sa: 15, sb: 9 }] };
  g.fetch = async u => u.endsWith('gt_report') ? { ok: false, status: 400, json: async () => ({ message: 'giải không đang đánh' }) } : { ok: true, status: 200, json: async () => xong };
  const gui = (a, b, sa, sb) => vm.runInContext(`GRP.mine={AB3DEF:{key:'k2',slot:2}};gnReport(T,{k:'k0-1',a:${a},b:${b}},${sa},${sb},'play')`, g);
  assert.equal((await gui(1, 2, 15, 9)).state, 'done'); assert.equal((await gui(2, 1, 9, 15)).state, 'done');
  await assert.rejects(gui(1, 2, 15, 7), /không đang đánh/); assert.equal(doc(g, 'GRP.pend.length'), 0);
});
test('GD1 báo cáo để dành: máy chủ từ chối thì bỏ, mất mạng thì giữ lại', async () => {
  const g = taoGame(); let ma = 503;
  g.fetch = async () => ({ ok: false, status: ma, json: async () => ({ message: 'x' }) });
  doc(g, "GRP.pend=[{p_code:'AB3DEF',p_mkey:'k0-1'}]"); await vm.runInContext('gnFlush()', g); assert.equal(doc(g, 'GRP.pend.length'), 1);
  ma = 400; await vm.runInContext('gnFlush()', g); assert.equal(doc(g, 'GRP.pend.length'), 0);
});
test('GD1 trận đang chờ xác nhận không hiện là trận chưa đánh, và báo cáo của cặp cũ không dính vào cặp mới', () => {
  const g = taoGame(), M = doc(g, 'gnModel'), choi = doc(g, 'gnPlayable'), T = GIAI(); T.sv = 1;
  T.bao = [{ k: 'k0-1', s: 2, a: 1, b: 2, sa: 11, sb: 15, kieu: 'play' }, { k: 'k0-0', s: 1, a: 1, b: 3, sa: 15, sb: 0, kieu: 'play' }];
  const x = M(T).all.find(m => m.k === 'k0-1'), y = M(T).all.find(m => m.k === 'k0-0');
  assert.deepEqual([x.cho, choi(x), thuan(x.bao)], ['mot', false, { 2: { sa: 11, sb: 15, kieu: 'play' } }]);
  assert.deepEqual([y.cho, choi(y)], [undefined, true]);
});
test('GD1 chủ giải không phân xử trận của chính mình trên máy chủ mới; trận khác thì gửi kèm lý do', async () => {
  const g = taoGame(); g.T = { ...GIAI(), sv: 1 }; g.may = () => g.T;
  vm.runInContext("GRP.mine={AB3DEF:{key:'k0',owner:'o',slot:0}}", g);
  const tl = doc(g, 'gnTrungLap'); assert.deepEqual([tl(g.T, { a: 0, b: 3 }), tl(g.T, { a: 1, b: 2 }), tl(GIAI(), { a: 0, b: 3 })], [false, true, true]);
  await vm.runInContext("gnReport(T,{k:'k0-1',a:1,b:2},15,3,'owner','ghi nhầm')", g);
  await vm.runInContext("gnReport(T,{k:'k0-0',a:0,b:3},0,15,'forfeit')", g);
  assert.deepEqual(g.goi.map(([f, a]) => [f, a.p_owner || a.p_key, a.p_by, a.p_ly_do]), [['gt_xu', 'o', 'owner', 'ghi nhầm'], ['gt_report', 'k0', 'forfeit', undefined]]);
});
test('GD1 tự nhờ máy chủ chốt khi người báo nhận thua và máy kia im quá lâu', async () => {
  const g = taoGame(), luc = s => new Date(Date.now() - s * 1000).toISOString(), chay = async b => { g.goi.length = 0; g.T = { ...GIAI(), sv: 1, bao: [{ k: 'k0-1', s: 1, a: 1, b: 2, kieu: 'play', ...b }] }; g.may = () => g.T; g.Date = Date; await vm.runInContext("GRP.chot={};GRP.mine={AB3DEF:{key:'k3',slot:2}};gnTuChot(T)", g); return g.goi.map(x => x[0]); };
  assert.deepEqual(await chay({ sa: 3, sb: 15, luc: luc(70) }), ['gt_chot']);
  assert.deepEqual(await chay({ sa: 3, sb: 15, luc: luc(20) }), []);
  assert.deepEqual(await chay({ sa: 15, sb: 3, luc: luc(700) }), []);
});
test('GD1 hình đại diện: gửi lên giải một lần, máy khác thấy hình của mình; máy chủ cũ thì không gửi', async () => {
  const g = taoGame(); vm.runInContext("var meCode=()=>'v1-a',meAv=()=>'toi',avatarSrc=(ch,c)=>c?'hinh:'+c:'av/'+ch,AV=ch=>'av/'+ch;GRP.mine={AB3DEF:{key:'k1',slot:1}}", g);
  vm.runInContext(doan('const gnAv=', '// gửi mã hình').replace('const', 'var'), g); vm.runInContext(doan('async function gnGuiAv', '// chỉ một máy báo'), g);
  g.T = { ...GIAI(), sv: 1 }; g.may = () => g.T; await vm.runInContext('gnGuiAv(T)', g); await vm.runInContext('gnGuiAv(T)', g);
  assert.deepEqual(g.goi.map(([f, a]) => [f, a.p_key, a.p_av]), [['gt_av', 'k1', 'v1-a']]);
  g.T = GIAI(); doc(g, 'GRP.daAv=null'); await vm.runInContext('gnGuiAv(T)', g); assert.equal(g.goi.length, 1);
  const av = doc(g, 'gnAv'); assert.deepEqual([av({ slot: 1, ch: 'su' }, 1), av({ slot: 2, ch: 'kai', av: 'v1-b' }, 1), av({ slot: 3, ch: 'kai' }, 1)], ['toi', 'hinh:v1-b', 'av/kai']);
});
