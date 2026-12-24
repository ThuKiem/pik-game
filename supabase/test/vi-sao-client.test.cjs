// Kiểm phần máy khách của ví Sao (v.83) trong site/index.html, không cần trình duyệt hay máy chủ:
// lấy đúng các đoạn mã của game rồi chạy trong vm với LS và accFetch giả.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const html = fs.readFileSync(path.join(__dirname, '../../site/index.html'), 'utf8');

function section(start, end) {
  const from = html.indexOf(start);
  const to = html.indexOf(end, from);
  assert.ok(from >= 0 && to > from, start);
  return html.slice(from, to);
}
const CODE = [
  section("const ACC_KEYS=", "\n"),
  section("const ACC_LOCAL3D=", "\n"),
  section("const ACC_WT=", "\n"),
  section("const accChu=", "\n"),
  section("const STAR={remote:null,", "window.__pik.star=STAR;"),
  section("function accSnap(){", "// Khóa ghi tới lúc tải lại trang"),
  section("// ===VÍ SAO BẮT ĐẦU===", "// ===VÍ SAO HẾT==="),
].join('\n');

// máy chủ giả: cùng luật với migration (khóa chống trùng, số Sao do máy chủ tính, không đủ thì không trừ, sổ món đã mua),
// mỗi tài khoản một ví. Như accFetch thật: lấy phiên đang đăng nhập sau bước làm mới phiên (S.fresh), từ chối khi
// yêu cầu thuộc tài khoản khác (o.uid), rồi máy chủ xử lý theo tài khoản của phiên đó.
// S.gate: giữ phản hồi lại (yêu cầu đã tới máy chủ, phản hồi về muộn); S.gateOn: chỉ giữ phản hồi của một hàm. S.drop: máy chủ xử lý xong nhưng phản hồi bị mất.
function fakeServer() {
  const S = { users: {}, calls: [], down: false, drop: 0, gate: null, gateOn: null, fresh: null, acc: null };
  const AMT = { drill: 1, daily: 3, daily_streak: 10, ai_win: { easy: 1, mid: 2, hard: 3, pro: 4 }, tour_champ: { easy: 5, mid: 10, hard: 15 } };
  const PRICE = { 'item:vot-sam': 30, 'item:bong-sang': 10, 'color:xla': 8 };
  S.of = uid => S.users[uid] || (S.users[uid] = { stars: 0, rev: 0, open: false, keys: new Set(), own: { item: [], color: [] } });
  S.run = (u, p, b) => {
    if (p.endsWith('pik_wallet_open')) { const n = !u.open; u.open = true; return { stars: u.stars, rev: u.rev, new: n, owned: JSON.parse(JSON.stringify(u.own)) }; }
    u.open = true;
    if (p.endsWith('pik_star_earn')) {
      const k = b.p_reason === 'drill' ? 'drill:' + b.p_ref : b.p_reason.startsWith('daily') ? b.p_reason : b.p_reason + ':' + b.p_key;
      if (u.keys.has(k)) return { stars: u.stars, rev: u.rev, delta: 0, dup: true };
      const a = AMT[b.p_reason]; const n = typeof a === 'number' ? a : a[b.p_ref];
      u.keys.add(k); u.stars += n; u.rev++; return { stars: u.stars, rev: u.rev, delta: n };
    }
    if (p.endsWith('pik_star_spend')) {
      const k = b.p_kind + ':' + b.p_id, pr = PRICE[k];
      if (u.keys.has('buy:' + k)) return { ok: true, owned: true, stars: u.stars, rev: u.rev, price: pr };
      if (u.stars < pr) return { ok: false, short: true, stars: u.stars, rev: u.rev, price: pr };
      u.keys.add('buy:' + k); u.own[b.p_kind].push(b.p_id); u.stars -= pr; u.rev++; return { ok: true, stars: u.stars, rev: u.rev, price: pr };
    }
    throw new Error('đường lạ ' + p);
  };
  S.fetch = async (p, o) => {
    if (S.fresh) await S.fresh;
    const s = S.acc.s;
    if (!s) throw Object.assign(new Error('Phiên đăng nhập đã hết.'), { status: 401 });
    if (o.uid && s.uid !== o.uid) throw Object.assign(new Error('Đã đổi tài khoản.'), { status: 401, stale: true });
    S.calls.push({ p, uid: s.uid, sentFor: o.uid, body: o.body });
    if (S.down) throw Object.assign(new Error('Không có mạng'), { net: true });
    const r = S.run(S.of(s.uid), p, o.body || {});
    if (S.gate && (!S.gateOn || p.endsWith(S.gateOn))) await S.gate;
    if (S.drop > 0) { S.drop--; throw Object.assign(new Error('Không có mạng'), { net: true }); }
    return r;
  };
  return S;
}
// cổng giữ phản hồi: g.open() cho phản hồi về
function gate() { let open; const p = new Promise(r => { open = r; }); p.open = open; return p; }
function game({ local = {}, signedIn = 'u1', server = fakeServer() } = {}) {
  const mem = new Map(Object.entries(local).map(([k, v]) => [k, JSON.stringify(v)]));
  // lịch sử đang mở trên máy là của người đang đăng nhập (accAfterLogin đã mở xong)
  const chu = uid => uid ? mem.set('pik_luu_cua', JSON.stringify(uid)) : mem.delete('pik_luu_cua');
  chu(signedIn);
  const LS = { get(k, d) { return mem.has(k) ? JSON.parse(mem.get(k)) : d; }, set(k, v) { mem.set(k, JSON.stringify(v)); } };
  const store = { removeItem: k => mem.delete(k) };
  const on = {};
  const ctx = {
    LS, store, mem, on, HASH: '', wallet: LS.get('pik_wallet', 0), notes: [],
    ACC: { s: signedIn ? { uid: signedIn } : null, applying: false, msg: '' },
    accFetch: server.fetch, crypto: require('node:crypto'),
    document: { visibilityState: 'visible', addEventListener(t, f) { on[t] = f; } },
    window: { __pik: {}, addEventListener(t, f) { on[t] = f; } }, $: () => null, loiGhi() {}, renderWal() {}, renderLocker() {},
    toast8(t) { ctx.notes.push(t); },
  };
  server.acc = ctx.ACC;
  vm.runInNewContext(CODE + '\nthis.STAR=STAR;this.WAL=WAL;this.walAttach=walAttach;this.walOpen=walOpen;this.walFlush=walFlush;' +
    'this.walSync=walSync;this.accSnap=accSnap;this.accApply=accApply;this.accClean=accClean;this.ACC_KEYS=ACC_KEYS;' +
    'this.getWallet=()=>wallet;', ctx);
  // như game: đổi tài khoản = phiên mới rồi gắn lại ví
  ctx.login = uid => { ctx.ACC.s = uid ? { uid } : null; chu(uid); ctx.walAttach(); };
  return { ctx, server, mem };
}
const tick = () => new Promise(r => setTimeout(r, 0));
const settle = async ctx => { for (let i = 0; i < 5; i++) { await tick(); if (ctx.WAL.busy) await ctx.WAL.busy; } };
const J = v => JSON.stringify(v);
const srv = ctx => { const v = ctx.LS.get('pik_wallet_srv'); return v && J({ uid: v.uid, stars: v.stars }); };

test('chưa đăng nhập: Sao cộng trừ trên máy như v.82', async () => {
  const { ctx } = game({ local: { pik_wallet: 20 }, signedIn: null });
  ctx.walAttach();
  ctx.STAR.earn('ai_win', 'mid', 2);
  assert.equal(ctx.getWallet(), 22);
  assert.equal(ctx.LS.get('pik_wallet'), 22);
  assert.equal(J(await ctx.STAR.spend('item', 'vot-sam', 30)), '{"ok":false,"short":true}');
  assert.equal(J(await ctx.STAR.spend('item', 'bong-sang', 10)), '{"ok":true}');
  assert.equal(ctx.LS.get('pik_wallet'), 12);
});

test('đăng nhập lần đầu: ví máy chủ từ 0, ví khách trên máy để yên', async () => {
  const { ctx, server } = game({ local: { pik_wallet: 57 } });
  ctx.walAttach();
  const r = await ctx.walOpen();
  assert.equal(r.new, true);
  assert.equal(ctx.getWallet(), 0);
  assert.equal(ctx.LS.get('pik_wallet'), 57);
  assert.match(ctx.ACC.msg, /bắt đầu từ ★ 0/);
  await ctx.walFlush(); await ctx.walFlush();              // như lúc đăng nhập: gửi hàng chờ rỗng không làm kẹt lần gửi sau
  assert.equal(ctx.WAL.busy, null);
  // nhận Sao: máy chỉ báo nguồn, không gửi số Sao, không ghi ví khách
  ctx.STAR.earn('ai_win', 'hard', 3);
  ctx.STAR.earn('drill', 'dink:1', 1);
  await settle(ctx);
  const sent = server.calls.filter(c => c.p.endsWith('pik_star_earn'));
  assert.equal(sent.length, 2);
  for (const c of sent) assert.equal(J(Object.keys(c.body).sort()), '["p_key","p_reason","p_ref"]');
  assert.ok(server.calls.every(c => c.sentFor === 'u1'));    // mọi yêu cầu ví đều gắn tài khoản
  assert.equal(ctx.getWallet(), 4);
  assert.equal(ctx.LS.get('pik_wallet'), 57);
  assert.equal(srv(ctx), '{"uid":"u1","stars":4}');
});

test('đăng nhập lại: hiện đúng số dư máy chủ, kể cả khi mất mạng', async () => {
  const server = fakeServer(); Object.assign(server.of('u1'), { open: true, stars: 42 });
  const { ctx } = game({ server, local: { pik_wallet: 5 } });
  ctx.walAttach(); await ctx.walOpen();
  assert.equal(ctx.getWallet(), 42);
  // mở lại game không có mạng: dùng số máy chủ đã lưu, không lấy ví khách
  const g2 = game({ server, local: { pik_wallet: 5, pik_wallet_srv: { uid: 'u1', stars: 42 } } });
  server.down = true;
  g2.ctx.walAttach();
  await assert.rejects(g2.ctx.walOpen());
  assert.equal(g2.ctx.getWallet(), 42);
  // người khác đăng nhập trên máy này: không thấy số của u1
  const g3 = game({ server, signedIn: 'u2', local: { pik_wallet_srv: { uid: 'u1', stars: 42 } } });
  g3.ctx.walAttach();
  assert.equal(g3.ctx.getWallet(), 0);
});

test('đồng bộ hồ sơ từ máy cũ không đổi số dư; đồ và tiến độ vẫn áp', async () => {
  const server = fakeServer(); Object.assign(server.of('u1'), { open: true, stars: 9 });
  const { ctx } = game({ server, local: { pik_wallet: 3 } });
  ctx.walAttach(); await ctx.walOpen();
  assert.ok(!ctx.ACC_KEYS.includes('pik_wallet'));
  const old = { pik_wallet: 99999, pik_items: ['vot-carbon', 'giay-bam'], pik_equip: { vot: 'vot-carbon', pk: [] },
    pik_cups: { easy: 1 }, pik_tour: { mid: { round: 2 } }, pik3d: { drills: { dink: 3 } }, pik_drill_paid: { dink: 3 } };
  assert.equal('pik_wallet' in ctx.accClean(old), false);
  ctx.accApply(old);
  assert.equal(ctx.LS.get('pik_wallet'), 3);              // ví khách không bị máy cũ ghi đè
  assert.equal(ctx.getWallet(), 9);                       // số hiện vẫn là số máy chủ
  assert.equal(J(ctx.LS.get('pik_items')), J(old.pik_items));
  assert.equal(J(ctx.LS.get('pik_equip')), J(old.pik_equip));
  assert.equal(J(ctx.LS.get('pik_tour')), J(old.pik_tour));
  assert.equal(J(ctx.LS.get('pik3d').drills), '{"dink":3}');
  // ghi hồ sơ lên: không có Sao
  assert.equal('pik_wallet' in ctx.accSnap(), false);
  assert.equal(J(ctx.accSnap().pik_items), J(old.pik_items));
});

test('mạng trở lại khi game vẫn mở: khoản chờ tự gửi đúng một lần, số chờ hiện riêng', async () => {
  const server = fakeServer(); Object.assign(server.of('u1'), { open: true, stars: 5 });
  const { ctx } = game({ server });
  ctx.walAttach(); await ctx.walOpen();
  assert.equal(typeof ctx.on.online, 'function');           // game nghe sự kiện có mạng lại
  server.down = true;
  ctx.STAR.earn('ai_win', 'pro', 4);                       // thắng trận hợp lệ khi mất mạng
  await settle(ctx);
  assert.equal(ctx.WAL.q.length, 1);
  assert.equal(ctx.getWallet(), 5);                        // số dư đã xác nhận, không cộng tạm
  assert.equal(ctx.STAR.pend, 4);                          // số chờ gửi hiện riêng
  const key = ctx.WAL.q[0].key;
  assert.match(key, /^[A-Za-z0-9_-]{8,64}$/);
  // mạng trở lại, vẫn cùng tab: tự gửi, không cần đổi tab hay mở lại game
  server.down = false;
  ctx.on.online(); await settle(ctx);
  ctx.on.online(); await settle(ctx);                      // sự kiện lặp lại: không cộng thêm
  assert.equal(ctx.WAL.q.length, 0);
  assert.equal(server.of('u1').stars, 9);
  assert.equal(ctx.getWallet(), 9); assert.equal(ctx.STAR.pend, 0);
  const keys = server.calls.filter(c => c.p.endsWith('pik_star_earn')).map(c => c.body.p_key);
  assert.ok(keys.length >= 1 && keys.every(k => k === key));
});

test('phản hồi nhận Sao bị mất: gửi lại cùng khóa, máy chủ cộng một lần', async () => {
  const server = fakeServer(); Object.assign(server.of('u1'), { open: true });
  const { ctx } = game({ server });
  ctx.walAttach(); await ctx.walOpen();
  server.drop = 1;                                          // máy chủ đã cộng, phản hồi không về
  ctx.STAR.earn('ai_win', 'mid', 2);
  await settle(ctx);
  assert.equal(server.of('u1').stars, 2);
  assert.equal(ctx.WAL.q.length, 1); assert.equal(ctx.getWallet(), 0); assert.equal(ctx.STAR.pend, 2);
  ctx.on.online(); await settle(ctx);
  const earns = server.calls.filter(c => c.p.endsWith('pik_star_earn'));
  assert.equal(earns.length, 2); assert.equal(earns[0].body.p_key, earns[1].body.p_key);
  assert.equal(server.of('u1').stars, 2);
  assert.equal(ctx.getWallet(), 2); assert.equal(ctx.STAR.pend, 0); assert.equal(ctx.WAL.q.length, 0);
});

test('đổi đồ khi đã đăng nhập: máy chủ trừ, thiếu Sao thì không cho món', async () => {
  const server = fakeServer(); Object.assign(server.of('u1'), { open: true, stars: 12 });
  const { ctx } = game({ server, local: { pik_wallet: 500 } });
  ctx.walAttach(); await ctx.walOpen();
  const no = await ctx.STAR.spend('item', 'vot-sam', 30);
  assert.equal(no.ok, false);
  assert.equal(ctx.getWallet(), 12);
  assert.equal(ctx.LS.get('pik_wallet'), 500);            // ví khách không dùng được để đổi
  const yes = await ctx.STAR.spend('item', 'bong-sang', 10);
  assert.equal(yes.ok, true);
  assert.equal(ctx.getWallet(), 2);
  server.down = true;
  const off = await ctx.STAR.spend('color', 'xla', 8);
  assert.equal(off.ok, false);
  assert.match(off.msg, /Mất mạng/);
});

test('mua đúng bằng giá, phản hồi bị mất: món về tủ, máy khác cũng có, số dư 0, trừ một lần', async () => {
  const server = fakeServer(); Object.assign(server.of('u1'), { open: true, stars: 30 });
  const { ctx } = game({ server, local: { pik_items: ['vot-carbon'] } });
  ctx.walAttach(); await ctx.walOpen();
  server.drop = 1;
  const r = await ctx.STAR.spend('item', 'vot-sam', 30);
  assert.equal(r.ok, false);                              // máy chưa biết kết quả nên chưa cấp món
  assert.equal(server.of('u1').stars, 0);                 // nhưng máy chủ đã trừ
  assert.equal(J(ctx.LS.get('pik_items')), '["vot-carbon"]');
  // có mạng lại: hỏi máy chủ, thêm món đã trả dù số dư 0 thấp hơn giá
  ctx.on.online(); await settle(ctx);
  assert.equal(J(ctx.LS.get('pik_items')), '["vot-carbon","vot-sam"]');
  assert.equal(ctx.getWallet(), 0);
  assert.ok(ctx.notes.some(t => /thêm lại 1 món/.test(t)));
  // thiết bị thứ hai đăng nhập cùng tài khoản: món có, số dư 0
  const g2 = game({ server, local: { pik_items: ['vot-carbon'] } });
  g2.ctx.walAttach(); await g2.ctx.walOpen();
  assert.equal(J(g2.ctx.LS.get('pik_items')), '["vot-carbon","vot-sam"]');
  assert.equal(g2.ctx.getWallet(), 0);
  // bấm mua lại: máy chủ báo đã có, không trừ lần nữa
  const again = await g2.ctx.STAR.spend('item', 'vot-sam', 30);
  assert.equal(again.ok, true); assert.equal(server.of('u1').stars, 0);
  // hồ sơ từ máy cũ ghi đè danh sách đồ: lần mở ví sau thêm lại món đã trả
  g2.ctx.accApply({ pik_items: ['vot-carbon'] });
  await g2.ctx.walOpen();
  assert.equal(J(g2.ctx.LS.get('pik_items')), '["vot-carbon","vot-sam"]');
  assert.equal(server.calls.filter(c => c.p.endsWith('pik_star_spend')).length, 2);
});

test('đổi tài khoản lúc mở ví còn chờ: số của A không hiện, không lưu dưới B', async () => {
  const server = fakeServer();
  Object.assign(server.of('A'), { open: true, stars: 42 }); Object.assign(server.of('B'), { open: true, stars: 7 });
  const { ctx } = game({ server, signedIn: 'A' });
  ctx.walAttach();
  server.gate = gate();
  const pA = ctx.walOpen();                               // yêu cầu của A đã gửi, phản hồi về muộn
  await tick();
  ctx.login('B');
  const g = server.gate; server.gate = null;
  await ctx.walOpen();                                     // B mở ví xong trước
  assert.equal(ctx.getWallet(), 7);
  g.open(); assert.equal(await pA, null);                  // phản hồi 42 của A về sau
  assert.equal(ctx.getWallet(), 7);
  assert.equal(srv(ctx), '{"uid":"B","stars":7}');
  assert.ok(server.calls.every(c => c.uid === c.sentFor));
});

test('đổi tài khoản hoặc đăng xuất lúc nhận Sao, mua đồ còn chờ', async () => {
  const server = fakeServer();
  Object.assign(server.of('A'), { open: true, stars: 30 }); Object.assign(server.of('B'), { open: true, stars: 1 });
  const { ctx } = game({ server, signedIn: 'A', local: { pik_items: [] } });
  ctx.walAttach(); await ctx.walOpen();
  // A thắng trận, phản hồi về muộn; trong lúc đó đổi sang B
  server.gate = gate();
  ctx.STAR.earn('ai_win', 'mid', 2); await tick();
  let g = server.gate; server.gate = null;
  ctx.login('B'); await ctx.walOpen();
  assert.equal(ctx.getWallet(), 1);
  g.open(); await settle(ctx);
  assert.equal(server.of('A').stars, 32); assert.equal(server.of('B').stars, 1);
  assert.equal(ctx.getWallet(), 1);
  assert.equal(srv(ctx), '{"uid":"B","stars":1}');
  assert.equal(ctx.WAL.q.length, 0);                       // máy chủ đã nhận cho A, không gửi lại cho B
  // A mua vợt, phản hồi về muộn; trong lúc đó đổi sang B: không cấp vợt cho B
  ctx.login('A'); await ctx.walOpen();
  server.gate = gate();
  const sp = ctx.STAR.spend('item', 'vot-sam', 30); await tick();
  ctx.login('B'); g = server.gate; server.gate = null; g.open();
  const r = await sp;
  assert.equal(r.ok, false); assert.match(r.msg, /đổi tài khoản/);
  assert.equal(J(ctx.LS.get('pik_items')), '[]');
  assert.equal(ctx.getWallet(), 0);                        // B chưa mở ví: không hiện số 2 của A
  assert.equal(srv(ctx), '{"uid":"A","stars":32}'); // số cũ của A, không ghi dưới B
  // A đăng nhập lại: vợt đã trả hiện lại, số dư của A đúng
  ctx.login('A'); await ctx.walOpen();
  assert.equal(J(ctx.LS.get('pik_items')), '["vot-sam"]'); assert.equal(ctx.getWallet(), 2);
  // làm mới phiên xong thì đã là B: không gửi yêu cầu của A bằng phiên của B
  server.fresh = gate();
  const sp2 = ctx.STAR.spend('color', 'xla', 8); await tick();
  ctx.login('B'); const f = server.fresh; server.fresh = null; f.open();
  assert.equal((await sp2).ok, false);
  assert.equal(server.calls.filter(c => c.p.endsWith('pik_star_spend') && c.body.p_id === 'xla').length, 0);
  // khoản chờ của A (mất mạng) không gửi khi B đăng nhập, gửi khi A quay lại
  ctx.login('A'); server.down = true;
  ctx.STAR.earn('tour_champ', 'easy', 5); await settle(ctx);
  ctx.login('B'); server.down = false;
  ctx.on.online(); await settle(ctx);
  assert.equal(server.of('B').stars, 1); assert.equal(ctx.STAR.pend, 0); assert.equal(ctx.WAL.q.length, 1);
  ctx.login('A'); ctx.on.online(); await settle(ctx);
  assert.equal(server.of('A').stars, 7); assert.equal(ctx.getWallet(), 7); assert.equal(ctx.WAL.q.length, 0);
  // đăng xuất lúc mở ví còn chờ: về ví khách, không lưu số của A
  server.gate = gate();
  const pA = ctx.walOpen(); await tick();
  ctx.login(null); g = server.gate; server.gate = null; g.open();
  assert.equal(await pA, null);
  assert.equal(ctx.getWallet(), 0); assert.equal(ctx.STAR.pend, 0);
  assert.equal(srv(ctx), '{"uid":"A","stars":7}');
  assert.ok(server.calls.every(c => c.uid === c.sentFor));
});

test('cùng tài khoản: phản hồi mở ví cũ về chậm không đè số dư mới hơn', async () => {
  const server = fakeServer(); Object.assign(server.of('u1'), { open: true });
  const { ctx } = game({ server });
  ctx.walAttach();
  server.gateOn = 'pik_wallet_open'; server.gate = gate();
  const pOpen = ctx.walOpen();                              // máy chủ đọc ★ 0, phản hồi về chậm
  await tick();
  ctx.STAR.earn('ai_win', 'mid', 2); await settle(ctx);    // trong lúc đó máy chủ xác nhận thưởng trận thắng
  assert.equal(server.of('u1').stars, 2);
  assert.equal(ctx.getWallet(), 2); assert.equal(ctx.STAR.pend, 0);
  server.gate.open(); server.gate = null; server.gateOn = null;
  await pOpen;                                              // phản hồi cũ (★ 0) về sau
  assert.equal(ctx.getWallet(), 2);
  assert.equal(srv(ctx), '{"uid":"u1","stars":2}');
  // mở lại game không có mạng: số đã lưu vẫn là 2
  const g2 = game({ server, local: { pik_wallet_srv: ctx.LS.get('pik_wallet_srv') } });
  g2.ctx.walAttach(); assert.equal(g2.ctx.getWallet(), 2);
  // ngược lại: thưởng gửi trước nhưng về sau một lần mở ví mới hơn: vẫn giữ số mới nhất
  server.gateOn = 'pik_star_earn'; server.gate = gate();
  ctx.STAR.earn('ai_win', 'hard', 3); await tick();         // máy chủ cộng (★ 5), phản hồi về chậm
  await ctx.walOpen();                                      // mở ví đọc ★ 5
  assert.equal(ctx.getWallet(), 5);
  server.gate.open(); server.gate = null; server.gateOn = null; await settle(ctx);
  assert.equal(ctx.getWallet(), 5); assert.equal(srv(ctx), '{"uid":"u1","stars":5}');
  // mua đồ cũng vậy: phản hồi mở ví cũ không trả lại số trước khi trừ
  server.gateOn = 'pik_wallet_open'; server.gate = gate();
  const pOld = ctx.walOpen(); await tick();                 // đọc ★ 5
  const r = await ctx.STAR.spend('color', 'xla', 8);
  assert.equal(r.ok, false);                                // chưa đủ 8: không trừ
  server.of('u1').stars += 5; server.of('u1').rev++;        // (nạp thử 5 phía máy chủ: ★ 10)
  assert.equal((await ctx.STAR.spend('color', 'xla', 8)).ok, true);
  assert.equal(ctx.getWallet(), 2);
  server.gate.open(); server.gate = null; server.gateOn = null; await pOld;
  assert.equal(ctx.getWallet(), 2); assert.equal(srv(ctx), '{"uid":"u1","stars":2}');
});

test('đăng xuất: quay về ví khách trên máy', async () => {
  const server = fakeServer(); Object.assign(server.of('u1'), { open: true, stars: 30 });
  const { ctx } = game({ server, local: { pik_wallet: 7 } });
  ctx.walAttach(); await ctx.walOpen();
  assert.equal(ctx.getWallet(), 30);
  ctx.login(null);
  assert.equal(ctx.STAR.remote, null);
  assert.equal(ctx.getWallet(), 7);
  ctx.STAR.earn('daily', null, 3);
  assert.equal(ctx.LS.get('pik_wallet'), 10);
  assert.equal(server.of('u1').stars, 30);
});

test('mọi chỗ cộng trừ Sao trong game đi qua STAR; mọi yêu cầu ví gắn tài khoản', () => {
  const game = section('<script type="module">', '// ===TÀI KHOẢN BẮT ĐẦU===');
  const direct = [...game.matchAll(/wallet\s*[-+]=/g)].map(m => game.slice(m.index - 110, m.index + 30));
  // chỉ còn: hai nhánh ví khách trong STAR và addStars (cộng sao bài tập cũ một lần lúc mở game, trước khi gắn ví máy chủ)
  assert.equal(direct.length, 3, direct.join('\n---\n'));
  assert.ok(direct.every(s => /STAR\.remote|addStars/.test(s)), direct.join('\n---\n'));
  // Từ v.256 trang bị thuê, mua ở Cửa hàng (pik_shop_buy, máy chủ trừ Sao và giữ kho): game không còn chỗ nào tự đổi món bằng Sao.
  // STAR.spend, STAR.own còn lại cho ví: trả lại món tài khoản đã đổi theo giá cũ.
  assert.equal([...game.matchAll(/STAR\.spend\(/g)].length, 0);
  assert.equal([...game.matchAll(/STAR\.own\(/g)].length, 0);
  const wal = section('// ===VÍ SAO BẮT ĐẦU===', '// ===VÍ SAO HẾT===');
  const calls = [...wal.matchAll(/accFetch\([^)]*\)/g)].map(m => m[0]);
  assert.equal(calls.length, 3);
  assert.ok(calls.every(c => /auth:true,uid,/.test(c)), calls.join('\n'));
  assert.match(html, /if\(o\.uid&&ACC\.s\.uid!==o\.uid\)throw/);
});

test('hai tab cùng máy: khoản chờ của tab kia không bị ghi đè, không gửi lại khoản đã xong', async () => {
  const server = fakeServer();
  const { ctx } = game({ local: {}, server });
  ctx.walAttach(); await settle(ctx); server.down = true;
  ctx.LS.set('pik_star_q', [{ uid: 'u1', reason: 'ai_win', ref: 'mid', key: 'tab-kia', n: 2 }]);
  ctx.STAR.earn('ai_win', 'mid', 2); await settle(ctx);
  const q = ctx.LS.get('pik_star_q', []);
  assert.equal(q.length, 2); assert.ok(q.some(x => x.key === 'tab-kia'));
  server.down = false; await ctx.walFlush(); await settle(ctx);
  assert.deepEqual(ctx.LS.get('pik_star_q', []), []); assert.equal(ctx.WAL.q.length, 0);
});

test('đã đăng nhập nhưng chưa mở được tiến độ tài khoản: món của tài khoản không vào tủ khách, không cho đổi đồ', async () => {
  const { ctx, server, mem } = game({ local: { pik_items: ['mu-khach'] } }); mem.delete('pik_luu_cua');
  server.of('u1').own.item.push('bong-sang'); server.of('u1').stars = 100;
  ctx.walAttach(); await ctx.walOpen(); assert.deepEqual(ctx.LS.get('pik_items'), ['mu-khach']);
  const r = await ctx.STAR.spend('item', 'vot-sam', 30); assert.equal(r.ok, false); assert.equal(server.of('u1').stars, 100);
});
