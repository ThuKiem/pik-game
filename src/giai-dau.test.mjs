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
    setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {},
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
var CH={moon:{name:'Moon'},lynh:{name:'Lynh'},binh:{name:'Bình'},kai:{name:'Kai'},su:{name:'Su'},minh:{name:'Minh'},lan:{name:'Lan'},mrpick:{name:'Mr. Pick'}},NV=Object.keys(CH),NV_GOC=NV,chonDuoc=k=>typeof k==='string'&&Object.prototype.propertyIsEnumerable.call(CH,k);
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

// ---------- Đợt 2: khôi phục mốc điểm, bỏ cuộc, xử vắng, chuyển quyền, phân xử thay, báo lượt ----------
test('GD2 khôi phục mốc điểm đơn và đôi cho cả chủ trận và khách, không về 0–0 khi vào lại', async () => {
  for (const host of [true, false]) {
    const g = taoGame();
    vm.runInContext("var server=0,P={id:'P'},P2={id:'P2'},AI={id:'AI'},AI2={id:'AI2'},DB={sv:P,num:2,right:[P,AI]};function hud(){}DBLQ.push(()=>MPX.on?!!(MPX.cfg&&MPX.cfg.dbl):undefined);", g);
    const moc = { phien: 1, buoc: 14, sa: 8, sb: 5, giao: 1, ct: { sv: 1, dn: 2, ra: 1, rb: 0, hm: 'lynh', gm: 'kai' } };
    g.T = { ...GIAI({ dbl: true }), sv: 2, moc: [{ k: 'k0-1', phien: 1, a: 1, b: 2, chung: moc }] };
    const slot = host ? 1 : 2;
    doc(g, `GRP.mine={AB3DEF:{key:'k${slot}',slot:${slot}}};GRP.T=T;GRP.cur={code:'AB3DEF',k:'k0-1',a:1,b:2,me:${slot},phien:1,name:'G',stage:'Bán kết',to:15,court:'hall',oname:'kia',host:${host},dbl:true}`);
    if (host) {
      doc(g, 'MP.room={send(){}};mpGo()');
      assert.equal(g.guiDi[0].cfg.moc.sa, 8);
      assert.equal(g.guiDi[0].cfg.moc.sb, 5);
      assert.equal(g.guiDi[0].cfg.hm, 'lynh');
      assert.equal(g.guiDi[0].cfg.gm, 'kai');
    }
    doc(g, `MPX.on=true;MPX.host=${host};MPX.cfg={moc:${JSON.stringify(moc)},dbl:1};startMatch()`);
    await cho();
    assert.deepEqual(thuan(doc(g, 'score')), host ? [8, 5] : [5, 8]);
    assert.equal(doc(g, 'server'), host ? 1 : 0);
    assert.equal(doc(g, 'DB.num'), 2);
    assert.equal(doc(g, 'DB.sv.id'), host ? 'AI2' : 'P2');
    assert.equal(doc(g, 'DB.right[0].id'), host ? 'P2' : 'P');
    assert.equal(doc(g, 'DB.right[1].id'), host ? 'AI' : 'AI2');
  }
});

test('GD2 trận gặp máy: ẩn Chơi lại, ưu tiên mốc máy chủ kể cả khi xóa localStorage và đồng bộ lại mốc máy khi mất mạng', async () => {
  const g = taoGame();
  vm.runInContext("var server=0;function pauseGame(){$('bRestart').hidden=false;$('pause').hidden=false}", g);
  // nạp lại đoạn móc pauseGame vì pauseGame vừa mới được khai báo
  vm.runInContext("const _fp=pauseGame;pauseGame=()=>{_fp();if(GRP.play&&$('bRestart'))$('bRestart').hidden=true}", g);
  g.T = { ...GIAI(), sv: 2, moc: [{ k: 'k0-0', phien: 1, a: 0, b: 3, chung: { buoc: 10, sa: 4, sb: 7, giao: 1, ct: { me: 'moon' } } }] };
  g.may = () => ({ phien: 1, chung: { buoc: 10, sa: 4, sb: 7, giao: 1 } });
  doc(g, "GRP.mine={AB3DEF:{key:'k0',owner:'o',slot:0}};GRP.T=T;GRP.locMoc={};gnPlayBot(T,gnModel(T).all.find(m=>m.k==='k0-0'))");
  await cho(); await cho();
  assert.deepEqual(thuan(doc(g, 'score')), [4, 7]);
  assert.equal(doc(g, 'server'), 1);
  doc(g, 'pauseGame()');
  assert.equal(g.$('bRestart').hidden, true);
  // mất mạng đánh lên 5-7 trên máy rồi mở lại: mốc local (buoc 11) > mốc máy chủ (buoc 10) -> đánh tiếp 5-7 và đẩy lên máy chủ
  g.goi.length = 0;
  doc(g, "GRP.locMoc={'AB3DEF|k0-0':{phien:1,buoc:11,sa:5,sb:7,giao:0,ct:{me:'moon'}}};gnPlayBot(T,gnModel(T).all.find(m=>m.k==='k0-0'))");
  await cho(); await cho();
  assert.deepEqual(thuan(doc(g, 'score')), [5, 7]);
  assert.ok(g.goi.some(([fn, a]) => fn === 'gt_moc_luu' && a.p_buoc === 11 && a.p_sa === 5 && a.p_sb === 7));
});

test('GD2 tự chốt sau 30 giây khi mốc chung khớp tỷ số cuối hoặc báo vắng quá hạn; thiếu mốc chung thì vẫn chờ', async () => {
  const g = taoGame();
  const luc = s => new Date(Date.now() - s * 1000).toISOString();
  const chay = async extra => {
    g.goi.length = 0;
    g.T = { ...GIAI(), sv: 2, now: new Date().toISOString(), han: { tu_chot: 30 }, ...extra };
    g.may = () => g.T;
    await vm.runInContext("GRP.chot={};GRP.clk=0;GRP.mine={AB3DEF:{key:'k1',slot:1}};gnTuChot(T)", g);
    return g.goi.map(x => x[0]);
  };
  // Người thắng báo 15-9 nhưng KHÔNG có mốc chung khớp -> không gọi gt_quet_han
  assert.deepEqual(await chay({ bao: [{ k: 'k0-1', s: 1, a: 1, b: 2, sa: 15, sb: 9, kieu: 'play', luc: luc(40) }] }), []);
  // Người thắng báo 15-9 VÀ mốc chung khớp 15-9, quá 32s -> gọi gt_quet_han
  assert.deepEqual(await chay({
    bao: [{ k: 'k0-1', s: 1, a: 1, b: 2, sa: 15, sb: 9, kieu: 'play', luc: luc(35) }],
    moc: [{ k: 'k0-1', phien: 1, a: 1, b: 2, chung: { buoc: 24, sa: 15, sb: 9, giao: 0 } }],
  }), ['gt_quet_han']);
  // Chưa đủ 32s -> chưa gọi
  assert.deepEqual(await chay({
    bao: [{ k: 'k0-1', s: 1, a: 1, b: 2, sa: 15, sb: 9, kieu: 'play', luc: luc(20) }],
    moc: [{ k: 'k0-1', phien: 1, a: 1, b: 2, chung: { buoc: 24, sa: 15, sb: 9, giao: 0 } }],
  }), []);
  // Báo vắng quá hạn -> gọi gt_quet_han
  assert.deepEqual(await chay({
    vang: [{ k: 'k0-1', a: 1, b: 2, bao_slot: 1, han: luc(5) }],
  }), ['gt_quet_han']);
});

test('GD2 chuyển quyền chủ giải và điều kiện người trung lập phân xử thay', () => {
  const g = taoGame();
  const now = Date.now(), iso = s => new Date(now - s * 1000).toISOString();
  const T = {
    ...GIAI(), sv: 2, owner_slot: 2, han: { cho_xac_nhan: 1800, cho_chu_xu: 1800 },
    bao: [
      { k: 'k0-1', s: 1, a: 1, b: 2, sa: 15, sb: 9, kieu: 'play', luc: iso(60) },
      { k: 'k0-1', s: 2, a: 1, b: 2, sa: 9, sb: 15, kieu: 'play', luc: iso(50) },
      { k: 'k0-0', s: 0, a: 0, b: 3, sa: 15, sb: 4, kieu: 'play', luc: iso(2000) },
    ],
  };
  g.T = T;
  const M = doc(g, 'gnModel')(T);
  const mOwn = M.all.find(m => m.k === 'k0-1'); // chủ giải mới là ghế 2, đang đánh trận này
  const mOther = M.all.find(m => m.k === 'k0-0'); // chủ giải ghế 2 trung lập ở trận này
  // Kiểm tra quyền chủ giải theo owner_slot=2 (không còn cứng ghế 0)
  doc(g, "GRP.mine={AB3DEF:{key:'k0',owner:'o',slot:0}}");
  assert.equal(doc(g, 'gnIsOwner(T)'), false);
  doc(g, "GRP.mine={AB3DEF:{key:'k2',slot:2}}");
  assert.equal(doc(g, 'gnIsOwner(T)'), true);
  assert.equal(doc(g, 'gnOwnerKey(T)'), 'k2');
  assert.equal(doc(g, 'gnTrungLap')(T, mOwn), false);
  assert.equal(doc(g, 'gnTrungLap')(T, mOther), true);
  // Ghế 0 (người chơi thật trung lập) được phân xử thay trận của chủ giải (ghế 2) NGAY KHI có tranh chấp
  const coXu = doc(g, 'gnCoTheXuThay');
  assert.equal(coXu(T, mOwn, 0, now), true);
  assert.equal(coXu(T, mOwn, 1, now), false); // người trong trận không được phân xử
  assert.equal(coXu(T, mOwn, 3, now), false); // máy không được phân xử
  // Trận chủ giải trung lập: người trung lập ghế 1 chưa được xử thay khi mới quá hạn xác nhận 200s (cần thêm 1800s cho chủ giải)
  assert.equal(coXu(T, mOther, 1, now), false);
  assert.equal(coXu(T, mOther, 1, now + 2000 * 1000), true);
});

test('GD2 báo lượt ưu tiên đúng thứ tự khẩn cấp cho sảnh và danh sách giải', () => {
  const g = taoGame();
  const now = Date.now(), future = s => new Date(now + s * 1000).toISOString();
  const alertOf = doc(g, 'gnAlertOf'), bestAlert = doc(g, 'gnBestAlert');
  const mine = {
    T1: { key: 'k', slot: 1 },
    T2: { key: 'k', slot: 1 },
    T3: { key: 'k', slot: 1 },
  };
  const T1 = { ...GIAI(), code: 'T1', sv: 2 }; // có trận thường
  const T2 = { ...GIAI(), code: 'T2', sv: 2, players: GIAI().players.map(p => p.slot === 2 ? { ...p, here: 'k0-1' } : p) }; // đối thủ đang chờ trong phòng
  const T3 = { ...GIAI(), code: 'T3', sv: 2, vang: [{ k: 'k0-1', a: 1, b: 2, bao_slot: 2, han: future(300) }] }; // bị đối thủ báo vắng
  assert.match(alertOf(T1, mine, now).label, /Tới lượt/);
  assert.equal(alertOf(T1, mine, now).urgent, false);
  assert.match(alertOf(T2, mine, now).label, /đang chờ vào trận/);
  assert.equal(alertOf(T2, mine, now).urgent, true);
  assert.match(alertOf(T3, mine, now).label, /báo vắng/);
  assert.equal(bestAlert([T1, T2, T3], mine, now).code, 'T3'); // báo vắng ưu tiên cao nhất
  assert.equal(bestAlert([T1, T2], mine, now).code, 'T2'); // đối thủ đang chờ ưu tiên hơn trận thường
});

test('GD2 bỏ cuộc lưu tỷ số thực tế qua gt_bo và phát hiện xung đột 2 tab', async () => {
  const g = taoGame();
  g.T = { ...GIAI(), sv: 2 };
  g.may = (fn) => {
    if (fn === 'gt_here_v2') throw new Error('trận đang mở ở thiết bị hoặc tab khác');
    return g.T;
  };
  doc(g, "GRP.mine={AB3DEF:{key:'k1',slot:1}};GRP.T=T");
  await vm.runInContext("gnBoCuoc(T,{k:'k0-1',a:1,b:2,phien:1},8,4,'bận đột xuất')", g);
  assert.deepEqual(g.goi.find(([f]) => f === 'gt_bo')[1], {
    p_code: 'AB3DEF', p_key: 'k1', p_mkey: 'k0-1', p_phien: 1, p_thuc_a: 8, p_thuc_b: 4, p_ly_do: 'bận đột xuất',
  });
  // Mở 2 tab: gt_here_v2 báo lỗi thiết bị/tab khác -> tự rời phòng và ghi thông báo lỗi
  g.fetch = async (u, o) => {
    const fn = u.split('/').pop();
    if (fn === 'gt_here_v2') return { ok: false, status: 400, json: async () => ({ message: 'trận đang mở ở thiết bị hoặc tab khác' }) };
    return { ok: true, status: 200, json: async () => g.T };
  };
  doc(g, "GRP.cur={code:'AB3DEF',k:'k0-1',a:1,b:2,me:1};gnHere()");
  await cho(); await cho();
  assert.equal(doc(g, 'GRP.cur'), null);
  assert.match(doc(g, 'GRP.err'), /thiết bị hoặc tab khác/);
});

// ---------- Đợt 3: Thiết kế 04, luật Nhanh 11, bảng phụ xét hòa vòng tròn ----------
test('GD3-1 hòa 3 người vòng tròn: giải mới (tb=mini, sv>=3) xét bảng phụ giữa nhóm hòa, giải cũ giữ nguyên thứ tự cũ', () => {
  const g = taoGame();
  const base = {
    code: 'RR3WAY', name: 'Hòa 3 người', state: 'play', draw: [0, 1, 2, 3],
    players: [0, 1, 2, 3].map(s => ({ slot: s, name: 'N' + s, ch: 'moon' })),
    matches: [
      { k: 'r1-0', a: 0, b: 3, sa: 11, sb: 9 },   // 0 +2
      { k: 'r2-1', a: 3, b: 1, sa: 0, sb: 11 },   // 1 +11
      { k: 'r3-1', a: 2, b: 3, sa: 11, sb: 8 },   // 2 +3
      { k: 'r3-0', a: 0, b: 1, sa: 11, sb: 5 },   // 0 +6, 1 -6
      { k: 'r1-1', a: 1, b: 2, sa: 11, sb: 9 },   // 1 +2, 2 -2
      { k: 'r2-0', a: 2, b: 0, sa: 12, sb: 10 },  // 2 +2, 0 -2 -> bảng phụ {0,1,2}: 0(+4) > 2(0) > 1(-4); tổng: 1(+7) > 0(+6) > 2(+3)
    ],
  };
  const mCu = doc(g, 'gnModel')({ ...base, sv: 3, cfg: { fmt: 'rr', max: 4, to: 11 } });
  const mTruocSql = doc(g, 'gnModel')({ ...base, sv: 2, cfg: { fmt: 'rr', max: 4, to: 11, tb: 'mini' } });
  const mMoi = doc(g, 'gnModel')({ ...base, sv: 3, cfg: { fmt: 'rr', max: 4, to: 11, tb: 'mini' } });
  assert.equal(mCu.champ, 1);
  assert.equal(mTruocSql.champ, 1); // khi máy chủ chưa lên sv 3, web vẫn khớp máy chủ cũ
  assert.equal(mMoi.champ, 0);
  assert.deepEqual(thuan(mMoi.tables[0].rows.map(r => r.s)), [0, 2, 1, 3]);
});

test('GD3-2 luật Nhanh 11 (cfg.rules=fast) áp dụng đúng vào trận giải và khôi phục lại luật cũ sau trận', async () => {
  const g = taoGame();
  doc(g, "rules='std'");
  await vaoTranMay(g, { rules: 'fast', to: 11 });
  assert.equal(doc(g, 'rules'), 'fast');
  doc(g, 'gnRestore()');
  assert.equal(doc(g, 'rules'), 'std');
  // Giải cũ không có cfg.rules vẫn giữ luật Chuẩn
  doc(g, "rules='fast'");
  await vaoTranMay(g, { to: 11 });
  assert.equal(doc(g, 'rules'), 'std');
  doc(g, 'gnRestore()');
  assert.equal(doc(g, 'rules'), 'fast');
});

test('GD3-3 giao diện Thiết kế 04 (site/tour/giai-dau-ui.mjs): đủ 9 nhân vật gồm Mr. Pick và các màn chính', async () => {
  const ui = await import(pathToFileURL(path.join(path.dirname(TEP), 'tour/giai-dau-ui.mjs')));
  // Đủ 9 nhân vật kể cả Mr. Pick
  for (const ch of ['moon', 'lan', 'su', 'minh', 'ian', 'lyn', 'kens', 'truu', 'camille', 'mrpick']) {
    assert.ok(ui.HINH[ch], 'thiếu số đo HINH cho ' + ch);
    assert.match(ui.gdToanHtml(ch), new RegExp(`full/${ch}\\.webp`));
    assert.match(ui.gdAvHtml(ch), new RegExp(`av/${ch}\\.png`));
  }
  assert.equal(ui.gdCleanCode('a1i0lo-pkb247'), 'APKB24'); // loại bỏ I, L, O, 0, 1
  const g = taoGame();
  const baseCtx = {
    myName: 'Hà', myChar: 'moon',
    chMap: { moon: { name: 'Moon' }, su: { name: 'Su' }, lan: { name: 'Lan' }, mrpick: { name: 'Mr. Pick' } },
    courtsInfo: { park: { name: 'Công viên' }, ciputra: { name: 'Cipu' } },
    gnCourts: ['park', 'ciputra'],
    diffMap: { easy: { name: 'Dễ' }, mid: { name: 'Vừa' }, hard: { name: 'Khó' } },
    avFn: () => '', modelFn: doc(g, 'gnModel'), meFn: () => 0, ownerSlotFn: () => 0, isOwnerFn: () => true,
    trungLapFn: () => true, coTheXuThayFn: () => false, alertOfFn: () => null,
    fmtSecFn: s => s + 's', conFn: () => 120, linkFn: c => 'https://pik/#giai-' + c, layoutK: 'doc',
  };
  // Sảnh trống: đưa Tạo giải nhanh và Tôi có mã giải lên đầu
  const hEmpty = ui.buildGroupHtml({ ...baseCtx, view: 'list', mine: {}, list: [] });
  assert.match(hEmpty, /Rủ bạn tranh cúp/);
  assert.match(hEmpty, /Tạo giải nhanh/);
  assert.match(hEmpty, /Tôi có mã giải/);
  // Sảnh có trận đối thủ đã vào + lời mời đến lúc đang đấu: 1 bấm Vào trận
  const Tlive = { ...GIAI({ rules: 'fast', tb: 'mini' }), sv: 3, players: [{ slot: 0, name: 'Hà', ch: 'moon' }, { slot: 1, name: 'Chi', ch: 'su' }, { slot: 2, name: 'Dũng', ch: 'lan' }, { slot: 3, name: 'Bình', ch: 'mrpick', here: 'k0-0' }] };
  const hHome = ui.buildGroupHtml({ ...baseCtx, view: 'list', mine: { AB3DEF: { slot: 0, key: 'k', t: 1 } }, list: [Tlive], invited: { code: 'KE9668' } });
  assert.match(hHome, /Vào trận/);
  assert.match(hHome, /data-a="quickPlay"/);
  assert.match(hHome, /Lời mời đến lúc bạn đang đấu/);
  // Tạo giải nhanh mặc định Nhanh 11 + công bố luật hòa 10-10 + công bằng trang bị
  const hNew = ui.buildGroupHtml({ ...baseCtx, view: 'new', form: { name: 'Cúp cuối tuần', fmt: 'ko', max: 4, to: 11, court: 'park', diff: 'mid', bots: false, dbl: false, rules: 'fast' } });
  assert.match(hNew, /Nhanh 11 · mặc định/);
  assert.match(hNew, /Hòa 10–10/);
  assert.match(hNew, /không cộng chỉ số/);
  // Sơ đồ 8 người: dọc dùng tab vòng đấu, ngang/PC vẽ cả nhánh
  const T8 = { code: 'T8KO88', name: 'Giải 8', state: 'play', sv: 3, draw: [0, 1, 2, 3, 4, 5, 6, 7], cfg: { fmt: 'ko', max: 8, to: 11, rules: 'fast' }, players: [...Array(8)].map((_, i) => ({ slot: i, name: 'P' + i, ch: 'moon' })), matches: [] };
  const hDoc8 = ui.buildGroupHtml({ ...baseCtx, view: 'tour', T: T8, layoutK: 'doc' });
  const hPc8 = ui.buildGroupHtml({ ...baseCtx, view: 'tour', T: T8, layoutK: 'ngangto' });
  assert.match(hDoc8, /aria-label="Vòng đấu"/);
  assert.match(hPc8, /class="gd-nhanh"/);
  // Màn Cúp cá nhân giữ 3 mức Dễ/Vừa/Khó, công tắc Đơn/Đôi và thông báo khóa Pro
  const hCup = ui.buildCupHtml({
    lvl: 'mid', dbl: false, detail: false, bang: 0, proOpen: false, cups: { easy: 1 },
    tour: { lvl: 'mid', dbl: false, state: 'play', round: 1, retry: 1, mate: 'lan', slots: [{ me: true, ch: 'moon', name: 'Hà' }, { ch: 'su', name: 'Su' }], gres: [], res: [[], [], []] },
    chMap: baseCtx.chMap, courts: { park: 'Công viên' },
    tourLv: { easy: { name: 'Dễ', cup: 'Cúp đồng' }, mid: { name: 'Vừa', cup: 'Cúp bạc' }, hard: { name: 'Khó', cup: 'Cúp vàng' } },
    tourRounds: [{ name: 'Lượt 1' }, { name: 'Lượt 2' }], tourCourt: ['park', 'park'],
    standingsFn: () => [], oppSlotFn: () => 1, slotNameFn: () => 'Su', slotChFn: () => 'su',
    meAvFn: () => '', avFn: () => '', tourOfFn: () => ({ state: 'play', round: 0, retry: 1 }), myName: 'Hà', layoutK: 'doc',
  });
  assert.match(hCup, /Cúp bạc/);
  assert.match(hCup, /Mức Pro đang khóa/);
  assert.match(hCup, /Đôi cùng máy/);
});

// ---------- Đợt 4 (2.1): Phân hạng đầy đủ, Lịch sử nhóm & Cúp truyền tay, Ảnh chia sẻ, Bảng tỷ số trực tiếp ----------
test('GD4-1 thể thức Phân hạng đầy đủ 8 người (12 trận, 3 vòng): đủ thứ hạng 1-8 và không đóng giải sớm', () => {
  const g = taoGame();
  const T = {
    code: 'PH8888', name: 'Phân hạng 8', state: 'play', sv: 4, draw: [0, 1, 2, 3, 4, 5, 6, 7],
    cfg: { fmt: 'ph', max: 8, to: 11, rules: 'fast', che_do: 'nhanh' },
    players: [0, 1, 2, 3, 4, 5, 6, 7].map(s => ({ slot: s, name: 'N' + s, ch: 'moon' })),
    matches: [
      { k: 'p0-0', a: 0, b: 7, sa: 11, sb: 4 },
      { k: 'p0-1', a: 3, b: 4, sa: 11, sb: 6 },
      { k: 'p0-2', a: 1, b: 6, sa: 11, sb: 5 },
      { k: 'p0-3', a: 2, b: 5, sa: 11, sb: 8 },
      { k: 'p1-0', a: 0, b: 3, sa: 11, sb: 7 },
      { k: 'p1-1', a: 1, b: 2, sa: 11, sb: 9 },
      { k: 'p1-2', a: 7, b: 4, sa: 5, sb: 11 },
      { k: 'p1-3', a: 6, b: 5, sa: 11, sb: 3 },
      { k: 'p2-0', a: 0, b: 1, sa: 11, sb: 8 }, // Chung kết xong trước
      { k: 'p2-1', a: 3, b: 2, sa: 11, sb: 6 },
      { k: 'p2-2', a: 4, b: 6, sa: 11, sb: 9 },
    ],
  };
  let M = doc(g, 'gnModel')(T);
  assert.equal(M.all.length, 12);
  assert.equal(M.champ, null); // còn p2-3 tranh hạng 7-8
  T.matches.push({ k: 'p2-3', a: 7, b: 5, sa: 6, sb: 11 });
  M = doc(g, 'gnModel')(T);
  assert.equal(M.champ, 0);
  assert.deepEqual(thuan(M.ranks), [0, 1, 3, 2, 4, 6, 5, 7]);
});

test('GD4-2 lịch sử nhóm, cúp truyền tay, đối đầu H2H và bảng tỷ số trực tiếp', async () => {
  const ls = await import(pathToFileURL(path.join(path.dirname(TEP), 'tour/nhom-lich-su.mjs')));
  const g = taoGame(), modelFn = doc(g, 'gnModel');
  const mkT = (code, nhom, tIso, win0, win1) => ({
    code, name: 'Cúp cuối tuần', state: 'done', draw: [0, 1, 2, 3], updated: tIso,
    cfg: { fmt: 'ko', max: 4, to: 11, nhom_id: nhom },
    players: [{ slot: 0, name: 'Hà', ch: 'moon' }, { slot: 1, name: 'Bình', ch: 'lan' }, { slot: 2, name: 'Chi', ch: 'su' }, { slot: 3, name: 'Dũng', ch: 'minh' }],
    matches: [
      { k: 'k0-0', a: 0, b: 3, sa: 11, sb: 5 },
      { k: 'k0-1', a: 1, b: 2, sa: 11, sb: 7 },
      { k: 'k1-0', a: 0, b: 1, sa: win0, sb: win1 },
    ],
  });
  const res = ls.computeGroupHistory([
    mkT('G1AAAA', 'NHOM1', '2026-12-20T10:00:00Z', 8, 11),  // Bình vô địch lần 1
    mkT('G2BBBB', 'NHOM1', '2026-12-22T10:00:00Z', 11, 7),  // Hà vô địch lần 2
    mkT('G3CCCC', 'NHOM1', '2026-12-24T10:00:00Z', 11, 9),  // Hà vô địch lần 3 -> giữ cúp 2 lần liền
  ], modelFn, 'Hà');
  assert.equal(res.totalTours, 3);
  assert.equal(res.groups.length, 1);
  assert.equal(res.groups[0].cupHolder.name, 'Hà');
  assert.equal(res.groups[0].cupHolder.streak, 2);
  assert.equal(res.groups[0].cupHolder.totalTitles, 2);
  const vsBinh = res.h2h.find(x => x.name === 'Bình');
  assert.deepEqual([vsBinh.w, vsBinh.l], [2, 1]);

  // Bảng tỷ số trực tiếp
  const now = Date.parse('2026-12-25T12:00:00Z');
  const Tlive = {
    code: 'LIVE11', name: 'Đang đánh', state: 'play', draw: [0, 1, 2, 3], cfg: { fmt: 'ko', max: 4, to: 11 },
    players: [{ slot: 0, name: 'Hà', ch: 'moon', here: 'k0-0' }, { slot: 1, name: 'Bình', ch: 'lan' }, { slot: 2, name: 'Chi', ch: 'su' }, { slot: 3, name: 'Dũng', ch: 'minh', here: 'k0-0' }],
    matches: [],
    moc: [
      { k: 'k0-0', a: 0, b: 3, phien: 1, chung: { sa: 7, sb: 5, giao: 0, buoc: 12 }, updated: '2026-12-25T11:59:45Z' },
      { k: 'k0-1', a: 1, b: 2, phien: 1, chung: { sa: 2, sb: 1, giao: 1, buoc: 3 }, updated: '2026-12-25T11:40:00Z' }, // quá 5 phút -> không hiện trực tiếp
    ],
  };
  const live = ls.findLiveMatches(Tlive, modelFn(Tlive), now);
  assert.equal(live.length, 1);
  assert.deepEqual([live[0].k, live[0].sa, live[0].sb], ['k0-0', 7, 5]);
});

test('GD4-3 ảnh chia sẻ và giao diện Đợt 4 (Phân hạng, Giải tự do, Trực tiếp, Cúp truyền tay)', async () => {
  const sc = await import(pathToFileURL(path.join(path.dirname(TEP), 'tour/share-card.mjs')));
  const ui = await import(pathToFileURL(path.join(path.dirname(TEP), 'tour/giai-dau-ui.mjs')));
  const g = taoGame(), modelFn = doc(g, 'gnModel');
  const T = {
    code: 'PH9999', name: 'Giải 8 bạn', state: 'done', champ: 0, draw: [0, 1, 2, 3, 4, 5, 6, 7],
    cfg: { fmt: 'ph', max: 8, to: 11, rules: 'fast', che_do: 'tu_do' },
    players: [0, 1, 2, 3, 4, 5, 6, 7].map(s => ({ slot: s, name: 'P' + s, ch: 'moon' })),
    matches: [
      { k: 'p0-0', a: 0, b: 7, sa: 11, sb: 4 }, { k: 'p0-1', a: 3, b: 4, sa: 11, sb: 6 },
      { k: 'p0-2', a: 1, b: 6, sa: 11, sb: 5 }, { k: 'p0-3', a: 2, b: 5, sa: 11, sb: 8 },
      { k: 'p1-0', a: 0, b: 3, sa: 11, sb: 7 }, { k: 'p1-1', a: 1, b: 2, sa: 11, sb: 9 },
      { k: 'p1-2', a: 7, b: 4, sa: 5, sb: 11 }, { k: 'p1-3', a: 6, b: 5, sa: 11, sb: 3 },
      { k: 'p2-0', a: 0, b: 1, sa: 11, sb: 8 }, { k: 'p2-1', a: 3, b: 2, sa: 11, sb: 6 },
      { k: 'p2-2', a: 4, b: 6, sa: 11, sb: 9 }, { k: 'p2-3', a: 7, b: 5, sa: 6, sb: 11 },
    ],
  };
  const sm = sc.buildShareModel(T, modelFn(T), { cupStreak: 2, seriesCount: 3 });
  assert.equal(sm.champName, 'P0');
  assert.equal(sm.podium.length, 3);
  assert.match(sm.cupBadge, /giữ 2 lần liên tiếp/);
  const baseCtx = {
    myName: 'P0', myChar: 'moon', chMap: { moon: { name: 'Moon' } }, courtsInfo: { park: { name: 'Công viên' } },
    gnCourts: ['park'], diffMap: { mid: { name: 'Vừa' } }, avFn: () => '', modelFn, meFn: () => 0, ownerSlotFn: () => 0,
    isOwnerFn: () => true, trungLapFn: () => true, coTheXuThayFn: () => false, alertOfFn: () => null,
    fmtSecFn: s => s + 's', conFn: () => 0, linkFn: c => '#' + c, layoutK: 'doc',
  };
  const hAdv = ui.buildGroupHtml({ ...baseCtx, view: 'new', sub: 'advanced', form: { name: 'T', fmt: 'ph', max: 8, to: 11, court: 'park', diff: 'mid', bots: false, dbl: false, rules: 'fast', che_do: 'tu_do' } });
  assert.match(hAdv, /Phân hạng đầy đủ/);
  assert.match(hAdv, /Giải tự do · nhiều ngày/);
  const hWin = ui.buildGroupHtml({ ...baseCtx, view: 'tour', T });
  assert.match(hWin, /Bảng xếp hạng 1–8/);
  assert.match(hWin, /Chia sẻ ảnh kết quả/);
  const hLive = ui.buildGroupHtml({ ...baseCtx, view: 'tour', T: { ...T, state: 'play', champ: null, matches: [] }, liveMatches: [{ k: 'p0-0', stage: 'Vòng 1', pa: T.players[0], pb: T.players[7], sa: 6, sb: 4, giao: 0 }] });
  assert.match(hLive, /Đang diễn ra trực tiếp/);
  assert.match(hLive, /6–4/);
});
