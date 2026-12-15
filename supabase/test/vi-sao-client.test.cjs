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
  section("const STAR={remote:null,", "window.__pik.star=STAR;"),
  section("function accSnap(){", "function accReload("),
  section("// ===VÍ SAO BẮT ĐẦU===", "// ===VÍ SAO HẾT==="),
].join('\n');

// máy chủ giả: cùng luật với migration (khóa chống trùng, số Sao do máy chủ tính, không đủ thì không trừ)
function fakeServer() {
  const S = { stars: 0, open: false, keys: new Set(), calls: [], down: false };
  const AMT = { drill: 1, daily: 3, daily_streak: 10, ai_win: { easy: 1, mid: 2, hard: 3, pro: 4 }, tour_champ: { easy: 5, mid: 10, hard: 15 } };
  const PRICE = { 'item:vot-sam': 30, 'item:bong-sang': 10, 'color:xla': 8 };
  S.fetch = async (p, o) => {
    S.calls.push({ p, body: o.body });
    if (S.down) throw Object.assign(new Error('Không có mạng'), { net: true });
    const b = o.body || {};
    if (p.endsWith('pik_wallet_open')) { const n = !S.open; S.open = true; return { stars: S.stars, new: n }; }
    if (p.endsWith('pik_star_earn')) {
      const k = b.p_reason === 'drill' ? 'drill:' + b.p_ref : b.p_reason.startsWith('daily') ? b.p_reason : b.p_reason + ':' + b.p_key;
      if (S.keys.has(k)) return { stars: S.stars, delta: 0, dup: true };
      const a = AMT[b.p_reason]; const n = typeof a === 'number' ? a : a[b.p_ref];
      S.keys.add(k); S.stars += n; return { stars: S.stars, delta: n };
    }
    if (p.endsWith('pik_star_spend')) {
      const k = b.p_kind + ':' + b.p_id, pr = PRICE[k];
      if (S.keys.has('buy:' + k)) return { ok: true, owned: true, stars: S.stars, price: pr };
      if (S.stars < pr) return { ok: false, short: true, stars: S.stars, price: pr };
      S.keys.add('buy:' + k); S.stars -= pr; return { ok: true, stars: S.stars, price: pr };
    }
    throw new Error('đường lạ ' + p);
  };
  return S;
}
function game({ local = {}, signedIn = 'u1', server = fakeServer() } = {}) {
  const mem = new Map(Object.entries(local).map(([k, v]) => [k, JSON.stringify(v)]));
  const LS = { get(k, d) { return mem.has(k) ? JSON.parse(mem.get(k)) : d; }, set(k, v) { mem.set(k, JSON.stringify(v)); } };
  const store = { removeItem: k => mem.delete(k) };
  const ctx = {
    LS, store, mem, HASH: '', wallet: LS.get('pik_wallet', 0), shown: [],
    ACC: { s: signedIn ? { uid: signedIn } : null, applying: false, msg: '' },
    accFetch: server.fetch, crypto: require('node:crypto'), document: { addEventListener() {} },
    window: { __pik: {} }, $: () => null, renderWal() {}, renderLocker() {}, toast8() {},
  };
  vm.runInNewContext(CODE + '\nthis.STAR=STAR;this.WAL=WAL;this.walAttach=walAttach;this.walOpen=walOpen;this.walFlush=walFlush;' +
    'this.accSnap=accSnap;this.accApply=accApply;this.accClean=accClean;this.ACC_KEYS=ACC_KEYS;' +
    'this.getWallet=()=>wallet;', ctx);
  return { ctx, server, mem };
}
const tick = () => new Promise(r => setTimeout(r, 0));

test('chưa đăng nhập: Sao cộng trừ trên máy như v.82', async () => {
  const { ctx } = game({ local: { pik_wallet: 20 }, signedIn: null });
  ctx.walAttach();
  ctx.STAR.earn('ai_win', 'mid', 2);
  assert.equal(ctx.getWallet(), 22);
  assert.equal(ctx.LS.get('pik_wallet'), 22);
  assert.equal(JSON.stringify(await ctx.STAR.spend('item', 'vot-sam', 30)), '{"ok":false,"short":true}');
  assert.equal(JSON.stringify(await ctx.STAR.spend('item', 'bong-sang', 10)), '{"ok":true}');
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
  // nhận Sao: máy chỉ báo nguồn, không gửi số Sao, không ghi ví khách
  ctx.STAR.earn('ai_win', 'hard', 3);
  ctx.STAR.earn('drill', 'dink:1', 1);
  await ctx.WAL.busy; await tick(); await ctx.WAL.busy;
  const sent = server.calls.filter(c => c.p.endsWith('pik_star_earn')).map(c => c.body);
  assert.equal(sent.length, 2);
  for (const b of sent) assert.deepEqual(Object.keys(b).sort(), ['p_key', 'p_reason', 'p_ref']);
  assert.equal(ctx.getWallet(), 4);
  assert.equal(ctx.LS.get('pik_wallet'), 57);
  assert.deepEqual(ctx.LS.get('pik_wallet_srv'), { uid: 'u1', stars: 4 });
});

test('đăng nhập lại: hiện đúng số dư máy chủ, kể cả khi mất mạng', async () => {
  const server = fakeServer(); server.open = true; server.stars = 42;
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
  const server = fakeServer(); server.open = true; server.stars = 9;
  const { ctx } = game({ server, local: { pik_wallet: 3 } });
  ctx.walAttach(); await ctx.walOpen();
  assert.ok(!ctx.ACC_KEYS.includes('pik_wallet'));
  const old = { pik_wallet: 99999, pik_items: ['vot-carbon', 'giay-bam'], pik_equip: { vot: 'vot-carbon', pk: [] },
    pik_cups: { easy: 1 }, pik_tour: { mid: { round: 2 } }, pik3d: { drills: { dink: 3 } }, pik_drill_paid: { dink: 3 } };
  assert.equal('pik_wallet' in ctx.accClean(old), false);
  ctx.accApply(old);
  assert.equal(ctx.LS.get('pik_wallet'), 3);              // ví khách không bị máy cũ ghi đè
  assert.equal(ctx.getWallet(), 9);                       // số hiện vẫn là số máy chủ
  assert.deepEqual(ctx.LS.get('pik_items'), old.pik_items);
  assert.deepEqual(ctx.LS.get('pik_equip'), old.pik_equip);
  assert.deepEqual(ctx.LS.get('pik_tour'), old.pik_tour);
  assert.deepEqual(ctx.LS.get('pik3d').drills, { dink: 3 });
  // ghi hồ sơ lên: không có Sao
  assert.equal('pik_wallet' in ctx.accSnap(), false);
  assert.deepEqual(ctx.accSnap().pik_items, old.pik_items);
});

test('mất mạng: Sao vừa nhận chờ gửi lại đúng một lần với cùng khóa', async () => {
  const server = fakeServer(); server.open = true;
  const { ctx } = game({ server });
  ctx.walAttach(); await ctx.walOpen();
  server.down = true;
  ctx.STAR.earn('ai_win', 'pro', 4);
  await ctx.WAL.busy;
  assert.equal(ctx.WAL.q.length, 1);
  assert.equal(ctx.getWallet(), 4);                       // hiện tạm, còn chờ máy chủ
  const key = ctx.WAL.q[0].key;
  assert.match(key, /^[A-Za-z0-9_-]{8,64}$/);
  server.down = false;
  await ctx.walFlush(); await ctx.walFlush();             // gửi hai lần: máy chủ chỉ cộng một
  assert.equal(ctx.WAL.q.length, 0);
  assert.equal(server.stars, 4);
  assert.equal(ctx.getWallet(), 4);
  const keys = server.calls.filter(c => c.p.endsWith('pik_star_earn')).map(c => c.body.p_key);
  assert.ok(keys.every(k => k === key));
});

test('đổi đồ khi đã đăng nhập: máy chủ trừ, thiếu Sao thì không cho món', async () => {
  const server = fakeServer(); server.open = true; server.stars = 12;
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
  assert.match(off.msg, /Cần có mạng/);
});

test('đăng xuất: quay về ví khách trên máy', async () => {
  const server = fakeServer(); server.open = true; server.stars = 30;
  const { ctx } = game({ server, local: { pik_wallet: 7 } });
  ctx.walAttach(); await ctx.walOpen();
  assert.equal(ctx.getWallet(), 30);
  ctx.ACC.s = null; ctx.walAttach();
  assert.equal(ctx.STAR.remote, null);
  assert.equal(ctx.getWallet(), 7);
  ctx.STAR.earn('daily', null, 3);
  assert.equal(ctx.LS.get('pik_wallet'), 10);
  assert.equal(server.stars, 30);
});

test('mọi chỗ cộng trừ Sao trong game đi qua STAR', () => {
  const game = section('<script type="module">', '// ===TÀI KHOẢN BẮT ĐẦU===');
  const direct = [...game.matchAll(/wallet\s*[-+]=/g)].map(m => game.slice(m.index - 110, m.index + 30));
  // chỉ còn: hai nhánh ví khách trong STAR và addStars (cộng sao bài tập cũ một lần lúc mở game, trước khi gắn ví máy chủ)
  assert.equal(direct.length, 3, direct.join('\n---\n'));
  assert.ok(direct.every(s => /STAR\.remote|addStars/.test(s)), direct.join('\n---\n'));
});
