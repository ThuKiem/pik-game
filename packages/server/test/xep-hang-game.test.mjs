// Trọn luồng xếp hạng từ game ở môi trường thử: đăng nhập → lấy vé → vào hàng chờ → ghép trận → đánh → ghi kết quả đúng một lần.
// Chạy chính mã của game (đoạn tài khoản và đoạn "XẾP HẠNG THỬ" cắt từ site/index.html) trong vm, gọi Supabase giả qua HTTP
// (test/gia-supabase-http.mjs) và máy chủ trận thật qua WebSocket. Phần đánh trận làm như trang trận của máy chủ:
// nhận chỗ đã giữ từ link #seat= rồi để AutoPlayer chơi hết trận. Đồng hồ trận tua nhanh 6 lần như xep-hang.test.mjs.
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@colyseus/sdk';
import { startServer, config } from './server-under-test.mjs';
import { netPlayer, until, closeServer } from './helpers.mjs';
import { ranked, resetQueue, MemoryStore } from '../src/index.ts';
import { startFakeSupabase, ACCOUNTS, PASSWORD } from './gia-supabase-http.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const html = fs.readFileSync(path.join(here, '../../../site/index.html'), 'utf8');
function section(start, end) {
  const from = html.indexOf(start), to = html.indexOf(end, from);
  assert.ok(from >= 0 && to > from, start);
  return html.slice(from, to);
}
const ACC_CODE = section('function accMsg(', 'let accRef=null;');
const XH_CODE = section('// ===XẾP HẠNG THỬ: LUỒNG===', '// ===XẾP HẠNG THỬ HẾT===');

const SECRET = 'khoa-thu-ve-vao-tran-chi-de-kiem-thu-game-0123456789';
const [AN, BINH, CHUA] = ACCOUNTS;
let srv, url, sb, store;

before(async () => {
  config.timeScale = 6;
  config.seed = 7;
  ranked.tickMs = 100;
  sb = await startFakeSupabase({ secret: SECRET });
  srv = await startServer({ port: 0, ranked: true, ticketSecret: SECRET });
  url = `http://localhost:${srv.port}`;
});
after(async () => { ranked.requireVerified = false; try { await closeServer(srv); } finally { await sb.close(); } });
beforeEach(() => {
  store = new MemoryStore();
  ranked.store = store;
  ranked.requireVerified = false;
  ranked.seatSeconds = 20;
  resetQueue({ botAfter: 3600 });
});

/** Một bản game: đoạn tài khoản và đoạn xếp hạng của site/index.html trong vm, nối Supabase giả và máy chủ trận. */
function game({ name = 'Người chơi', joinGate = null } = {}) {
  // joinGate: hàm trả về Promise; có thì lệnh vào hàng chờ vẫn gửi tới máy chủ ngay nhưng game chỉ nhận kết quả khi Promise xong
  // (giả lập mạng chậm để kiểm lúc người chơi rời màn khi đang vào hàng).
  class SlowClient extends Client {
    async joinOrCreate(...args) { const p = super.joinOrCreate(...args); await joinGate(); return p; }
  }
  // Đuôi # không có xhlocal để bỏ qua phần dựng màn hình (DOM); địa chỉ máy chủ trận đặt thẳng vào XH.url ở dưới.
  const ctx = vm.createContext({
    ACC: { s: null }, ACC_SB: sb.url, ACC_KEY: 'khoa-cong-khai-gia', accFresh: async () => {}, accSaveS() {},
    HASH: '#acclocal', location: { hostname: 'localhost' }, window: { Colyseus: { Client: joinGate ? SlowClient : Client } }, myName: () => name,
    fetch, URL, AbortController, setTimeout, clearTimeout, setInterval, clearInterval, console,
  });
  vm.runInContext(ACC_CODE + '\n' + XH_CODE, ctx);
  const g = {
    ctx,
    run: (code) => vm.runInContext(code, ctx),
    renders: 0,
    opened: null,
    async login(email) {
      // như accSignIn của game: lấy phiên bằng mật khẩu
      ctx.accTake(await ctx.accFetch('/auth/v1/token?grant_type=password', { method: 'POST', body: { email, password: PASSWORD } }));
      assert.equal(ctx.ACC.s.email, email);
    },
  };
  // Màn hình là DOM, không có trong vm: thay hàm vẽ và hàm mở trang trận, giữ nguyên luồng.
  ctx.xhRender = () => { g.renders++; };
  ctx.xhOpenMatch = (m) => { g.opened = ctx.xhMatchUrl(g.run('XH.url'), m.reservation); };
  ctx.xhTimer = () => {};
  g.run(`XH.url=${JSON.stringify(url)}`);
  g.state = () => g.run('({st:XH.st,msg:XH.msg,queued:XH.queued,m:XH.m})');
  return g;
}

/** Làm như trang trận của máy chủ (packages/server/public/client.js): đọc chỗ đã giữ từ #seat= rồi vào phòng trận. */
async function playFromLink(link, seed) {
  const hash = new URL(link).hash;
  const m = hash.match(/^#seat=(.+)$/);
  assert.ok(m, 'link trang trận có #seat=');
  assert.ok(link.startsWith(url + '/'), 'link mở trên máy chủ trận');
  const reservation = JSON.parse(decodeURIComponent(m[1]));
  const room = await new Client(url).consumeSeatReservation(reservation);
  const ratings = [];
  room.onMessage('rating', (r) => ratings.push(r));
  room.onMessage('cancel', () => {});
  const p = await netPlayer({ url, seed, room });
  p.ratings = ratings;
  return p;
}

test('xhServer: chỉ mở với cờ thử, địa chỉ lấy từ danh sách cố định, luôn tắt trên trang chính thức', () => {
  const g = game();
  assert.equal(g.ctx.xhServer('', 'localhost'), '');
  assert.equal(g.ctx.xhServer('#acclocal', 'localhost'), '');
  assert.equal(g.ctx.xhServer('#acclocal,xhlocal', 'localhost'), 'http://localhost:2567');
  assert.equal(g.ctx.xhServer('#xhlocal', 'thu.pik-game.pages.dev'), 'http://localhost:2567');
  assert.equal(g.ctx.xhServer('#xhlocal', 'pik-game.pages.dev'), '', 'bản chính thức không mở xếp hạng');
  assert.equal(g.ctx.xhServer('#xhlocal=https://la.example', 'localhost'), 'http://localhost:2567', 'không lấy địa chỉ từ link');
  assert.equal(g.ctx.xhRatingText({ vsBot: false, before: 1000, after: 1016, delta: 16, tier: 'Bronze' }), 'MMR 1000 → 1016 (+16) · Bậc Đồng');
  assert.equal(g.ctx.xhRatingText({ vsBot: true, before: 1000, after: 1000, delta: 0, tier: 'Bronze' }), 'Trận gặp máy: MMR giữ nguyên 1000.');
});

test('chưa đăng nhập thì không lấy vé, không vào hàng chờ', async () => {
  const g = game();
  await g.ctx.xhStart();
  assert.equal(g.state().st, 'idle');
  assert.match(g.state().msg, /Đăng nhập để chơi xếp hạng/);
  assert.equal(sb.tickets, 0);
});

test('trọn luồng: đăng nhập, lấy vé, ghép trận, đánh hết trận, ghi kết quả và MMR đúng một lần', async () => {
  const a = game({ name: 'An' }), b = game({ name: 'Bình' });
  await a.login(AN.email);
  await b.login(BINH.email);
  const t0 = sb.tickets;
  await a.ctx.xhStart();
  await until(() => a.state().st === 'queue');
  assert.deepEqual({ ...a.state().queued }, { mmr: 1000, tier: 'Bronze', botAfter: 3600 });
  await b.ctx.xhStart();
  await until(() => a.opened && b.opened, 10_000);
  assert.equal(sb.tickets - t0, 2, 'mỗi người một vé');
  for (const g of [a, b]) assert.equal(g.state().st, 'match');
  assert.equal(a.state().m.opponent.name, 'Bình');
  assert.equal(b.state().m.opponent.name, 'An');
  assert.notEqual(a.state().m.side, b.state().m.side);
  assert.equal(a.state().m.vsBot, false);
  // game đã rời hàng chờ sau khi được ghép
  await until(() => !ranked.queue.has(AN.id) && !ranked.queue.has(BINH.id));

  const [pa, pb] = await Promise.all([playFromLink(a.opened, 21), playFromLink(b.opened, 22)]);
  const [ea] = await Promise.all([pa.endPromise, pb.endPromise]);
  await until(() => pa.ratings.length && pb.ratings.length, 10_000);
  // đợi thêm một chút: không có lần ghi hay tin rating thứ hai
  await new Promise((r) => setTimeout(r, 500));
  assert.equal(store.calls, 1, 'kho được gọi ghi đúng một lần');
  assert.equal(store.matches.size, 1);
  const [rec] = [...store.matches.values()];
  assert.deepEqual(rec.rec.players.map((s) => s.uid).sort(), [AN.id, BINH.id].sort(), 'mã người chơi lấy từ vé, không lấy từ máy khách');
  const winner = ea.winner === pa.side ? AN : BINH, loser = winner === AN ? BINH : AN;
  assert.equal(store.rating(winner.id).mmr, 1016);
  assert.equal(store.rating(loser.id).mmr, 984);
  assert.equal(pa.ratings.length, 1);
  assert.equal(pb.ratings.length, 1);
  const ra = pa.ratings[0];
  assert.equal(ra.delta, winner === AN ? 16 : -16);
  assert.equal(a.ctx.xhRatingText(ra), winner === AN ? 'MMR 1000 → 1016 (+16) · Bậc Đồng' : 'MMR 1000 → 984 (-16) · Bậc Đồng');
  await pa.stop(); await pb.stop();
});

test('rời hàng chờ từ game rồi vào lại bằng vé mới', async () => {
  const a = game();
  await a.login(AN.email);
  await a.ctx.xhStart();
  await until(() => a.state().st === 'queue');
  a.ctx.xhCancel();
  await until(() => !ranked.queue.has(AN.id));
  await a.ctx.xhStart();
  await until(() => a.state().st === 'queue');
  assert.ok(ranked.queue.has(AN.id));
  a.ctx.xhCancel();
  await until(() => !ranked.queue.has(AN.id));
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

test('quay lại khi đang lấy vé: bỏ yêu cầu lấy vé, không vào hàng chờ, vào lại được ngay', async () => {
  const a = game();
  await a.login(AN.email);
  let open;
  sb.ticketGate = new Promise((r) => { open = r; });
  const t0 = sb.tickets, w0 = sb.ticketsWaiting, ab0 = sb.ticketsAborted;
  try {
    const started = a.ctx.xhStart();
    await until(() => sb.ticketsWaiting === w0 + 1);
    assert.equal(a.state().st, 'busy');
    a.ctx.xhCancel();
    assert.equal(a.state().st, 'idle');
    // game bỏ yêu cầu ngay, không đợi máy chủ tài khoản trả lời
    let ended = false;
    started.finally(() => { ended = true; });
    await until(() => ended, 3000);
    await sleep(200);
    open();
    await until(() => sb.ticketsAborted === ab0 + 1);
  } finally { open(); sb.ticketGate = null; }
  assert.equal(sb.tickets, t0, 'yêu cầu đã bỏ không nhận vé');
  await sleep(300);
  assert.equal(a.state().st, 'idle');
  assert.equal(a.state().msg, '', 'không báo lỗi cho lượt người chơi tự bỏ');
  assert.ok(!ranked.queue.has(AN.id));
  await a.ctx.xhStart();
  await until(() => a.state().st === 'queue');
  a.ctx.xhCancel();
  await until(() => !ranked.queue.has(AN.id));
});

test('quay lại khi đang vào hàng: vào hàng xong muộn thì game đóng kết nối, máy chủ bỏ lượt chờ', async () => {
  let open, joins = 0;
  const gate = new Promise((r) => { open = r; });
  const a = game({ joinGate: () => { joins++; return gate; } });
  await a.login(AN.email);
  const started = a.ctx.xhStart();
  // máy chủ đã nhận người chơi vào hàng, game chưa biết
  await until(() => joins === 1 && ranked.queue.has(AN.id));
  assert.equal(a.state().st, 'busy');
  a.ctx.xhCancel();
  open();
  await started;
  await until(() => !ranked.queue.has(AN.id));
  await sleep(300);
  assert.equal(a.state().st, 'idle');
  assert.equal(a.state().queued, null, 'tin queued của lượt đã bỏ không làm game hiện đang chờ');
  assert.equal(a.state().msg, '');
  // người vào sau không bị ghép với lượt đã bỏ
  const b = game({ name: 'Bình' });
  await b.login(BINH.email);
  await b.ctx.xhStart();
  await until(() => b.state().st === 'queue');
  await sleep(500);
  assert.equal(b.state().st, 'queue');
  assert.equal(b.opened, null);
  b.ctx.xhCancel();
  await until(() => !ranked.queue.has(BINH.id));
});

test('tài khoản chưa xác nhận email: mặc định vẫn vào được; bật requireVerified thì bị từ chối kèm lý do', async () => {
  const c = game();
  await c.login(CHUA.email);
  await c.ctx.xhStart();
  await until(() => c.state().st === 'queue');
  c.ctx.xhCancel();
  await until(() => !ranked.queue.has(CHUA.id));

  ranked.requireVerified = true;
  await c.ctx.xhStart();
  assert.equal(c.state().st, 'idle');
  assert.match(c.state().msg, /Không vào được hàng chờ: .*cần xác nhận email/);
  assert.ok(!ranked.queue.has(CHUA.id));
  // tài khoản đã xác nhận vẫn vào được khi bật
  const a = game();
  await a.login(AN.email);
  await a.ctx.xhStart();
  await until(() => a.state().st === 'queue');
  a.ctx.xhCancel();
  await until(() => !ranked.queue.has(AN.id));
});

test('không nối được máy chủ trận thì game báo lỗi và cho vào hàng lại', async () => {
  const a = game();
  await a.login(AN.email);
  a.run(`XH.url='http://localhost:1'`);
  await a.ctx.xhStart();
  assert.equal(a.state().st, 'idle');
  assert.match(a.state().msg, /^Không vào được hàng chờ: /);
});

test('thưởng: nhận một lần, chạm trần, lý do không thưởng và ví trả lời muộn', () => {
  const ctx = vm.createContext({ WAL: { srv: { uid:'a', rev:3, stars:30 } },
    walSet(uid,w) { if (uid !== 'a') return false; ctx.WAL.srv = {uid,...w}; return true; },
    walShow() {} });
  vm.runInContext(section('function xhReward(', '// ===XẾP HẠNG THỬ: MÀN==='),ctx);
  for (const n of [3,6,8,10,14,18,20]) assert.equal(ctx.xhReward({ stars:n, starsWant:n }), '+'+n+' ★');
  assert.match(ctx.xhReward({ stars:2, starsWant:20 }), /trần/);
  for (const reason of ['forfeit','short','idle','unverified','new_account','pair_limit'])
    assert.ok(ctx.xhReward({stars:0,starsReason:reason}));
  ctx.xhWallet('a', {rev:4, stars:50});
  ctx.xhWallet('a', {rev:4, stars:88});
  ctx.xhWallet('a', {rev:3, stars:30});
  ctx.xhWallet('b', {rev:5, stars:99});
  ctx.xhWallet('a', {rev:6, stars:-1});
  assert.equal(ctx.WAL.srv.stars,50);
});
