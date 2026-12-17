// Phòng đôi 2v2 qua WebSocket thật (Ngày 5, PR 2): bốn máy khách giả lập, đồng hồ trọng tài tua nhanh.
// Đánh hết trận ở trễ 150 ms khứ hồi; seq liền mạch và sync trả snapshot; gọi đồng đội chỉ tới đồng đội;
// rớt mạng: dừng rồi về kịp, bot thay rồi trả quyền ở lượt giao kế, lần rớt thứ ba, hai người rớt cùng lúc,
// chủ động thoát là bỏ trận, cả đội vắng thì thua, hai đội cùng vắng thì hủy; kết quả chỉ phát một lần.
import { test, before, after, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { Client } from '@colyseus/sdk';
import { startServer, matchMaker } from './server-under-test.mjs';
import { doubles, doublesFromEnv } from '../src/index.ts';
import { RATE_LIMIT2, rateLimit2 } from '../src/doubles-room.ts';
import { until, sleep, cut, LATE, closeServer, track } from './helpers.mjs';
import { netSeat, four, EVENTS2 } from './helpers2.mjs';

const SCALE = process.platform === 'win32' ? 2 : 6;
const DEF = { ...doubles };
let srv, url;
before(async () => {
  doubles.timeScale = SCALE;
  srv = await startServer({ port: 0, doubles: true });
  url = `http://localhost:${srv.port}`;
});
after(async () => { await closeServer(srv); });
afterEach(() => { Object.assign(doubles, DEF, { timeScale: SCALE }); srv.gs.simulateLatency(0); });

const roomOf = (p) => matchMaker.getLocalRoomById(p.room.roomId);
const stopAll = async (ps) => { for (const p of ps) await p.stop(); };
/** Rớt hẳn (không tự nối lại). Trả mã vào lại. */
function hardCut(p) { const token = p.room.reconnectionToken; p.room.reconnection.enabled = false; p.stopped = true; cut(p); return token; }
async function rejoin(token) {
  const c = new Client(url);
  const room = await c.reconnect(token);
  const q = { room, events: [], welcome: [] };
  room.onMessage('welcome', (m) => q.welcome.push(m));
  for (const t of EVENTS2) room.onMessage(t, (e) => q.events.push(e));
  for (const t of ['snapshot', 'result', 'reject', 'pong', 'callout', 'cancel']) room.onMessage(t, () => {});
  q.stop = async () => { try { await room.leave(true); } catch {} };
  return track(q);
}
const inRally = (p) => until(() => p.room.state.phase === 'rally', 30_000);

test('cờ thử: không bật thì không có phòng đôi; PIK_ENV=production luôn tắt', async () => {
  assert.equal(doublesFromEnv({}), false);
  assert.equal(doublesFromEnv({ PIK_2V2: '1' }), true);
  assert.equal(doublesFromEnv({ PIK_2V2: '1', PIK_ENV: 'production' }), false);
  await assert.rejects(new Client(url).create('pik_doi_tran', { matchId: 'doan-bua' }), /seat|không tạo được/);
});

test('bốn máy qua mạng (trễ 150 ms khứ hồi) đánh hết trận: cùng chuỗi sự kiện, seq liền mạch, kết quả phát một lần', { timeout: 300_000 }, async () => {
  srv.gs.simulateLatency(150 / SCALE);
  const ps = await four(url);
  try {
    assert.deepEqual(ps.map((p) => p.seat), ['A1', 'B1', 'A2', 'B2']);
    const room = roomOf(ps[0]);
    let outcomes = 0;
    room.onOutcome = () => { outcomes++; };
    const lags = [];
    let hitsIn = 0;
    const hit = room.engine.hit.bind(room.engine);
    room.engine.hit = (s, m) => { hitsIn++; if (room.engine.phase === 'rally' && typeof m?.t === 'number') lags.push(room.engine.now - m.t); return hit(s, m); };
    // giữa trận xin lại trạng thái đầy đủ
    await until(() => ps[0].events.filter((e) => e.type === 'point').length >= 3, 120_000);
    ps[1].room.send('sync', {});
    ps[1].room.send('sync', {});
    await until(() => ps[1].snapshots.length >= 1);
    const ends = await Promise.all(ps.map((p) => p.endPromise));
    await sleep(300);
    for (const p of ps.slice(1)) assert.deepEqual(p.events, ps[0].events, 'cùng chuỗi sự kiện ' + p.seat);
    for (const e of ends) assert.deepEqual(e, ends[0]);
    assert.ok(ends[0].winner === 0 || ends[0].winner === 1);
    assert.equal(ps[0].events.filter((e) => e.type === 'end').length, 1);
    assert.equal(outcomes, 1);
    const seqs = ps[0].events.map((e) => e.seq);
    for (let i = 0; i < seqs.length; i++) assert.equal(seqs[i], i + 1, 'seq liền mạch');
    // snapshot không lộ mã giữ chỗ hay uid, và seq không vượt sự kiện đã phát
    const snap = ps[1].snapshots[0];
    assert.ok(!JSON.stringify(snap).includes('thu-'), 'không có mã giữ chỗ');
    assert.equal(snap.seats.length, 4);
    assert.ok(snap.seats.every((s) => s.style === 'toan-dien' && s.core === 'can-bang'));
    assert.ok(snap.seq <= seqs.length);
    assert.ok(ps[1].rejects.some((r) => r.type === 'sync' && r.reason === 'rate-limit'), 'sync tối đa 1 lần/giây');
    // tỷ số theo point khớp kết quả
    const pts = ps[0].events.filter((e) => e.type === 'point');
    assert.deepEqual(pts.at(-1).score, ends[0].score);
    const late = ps.flatMap((p) => p.rejects).filter((r) => LATE.includes(r.reason));
    const hits = room.outcome.result.points.reduce((s, p) => s + p.hits, 0);
    assert.ok(late.length <= Math.max(3, 0.03 * hits), JSON.stringify(late));
    // không mất lệnh đánh nào vì giới hạn tin (đồng hồ tua nhanh vẫn giữ 60 tin mỗi giây giờ trận)
    assert.deepEqual(ps.flatMap((p) => p.rejects).filter((r) => r.type === '*'), [], 'không máy nào bị giới hạn tin');
    const hitsOut = ps.reduce((s, p) => s + p.auto.auto.sent, 0);
    assert.equal(hitsIn, hitsOut, 'mọi lệnh hit máy khách gửi đều tới trọng tài');
    const sorted = lags.sort((a, b) => a - b);
    console.log(`4 máy, trễ 150 ms: ${pts.length} pha, ${hits} cú (${(hits / pts.length).toFixed(2)} cú/pha), hit gửi ${hitsOut}, tới trọng tài ${hitsIn}, ${late.length} cú bị từ chối vì trễ, hit tới máy chủ trễ p50 ${Math.round(sorted[sorted.length >> 1] * 1000)} ms, max ${Math.round(sorted.at(-1) * 1000)} ms (giờ trận)`);
  } finally { await stopAll(ps); }
});

test('gửi dồn vượt giới hạn tin mỗi giây: phần dư bị bỏ, phản hồi chỉ một reject chung và một reject cho cú đánh bị bỏ', { timeout: 60_000 }, async () => {
  const ps = await four(url, { play: false });
  try {
    const p = ps[1];
    await until(() => p.room.state.phase === 'serve', 20_000);
    const lim = rateLimit2();
    assert.equal(lim, RATE_LIMIT2 * SCALE);
    clearInterval(p.pingTimer);
    await sleep(1100); // cửa sổ mới, cả loạt nằm trong 1 giây
    const before = p.rejects.length;
    for (let i = 0; i < lim + 140; i++) p.room.send('hit', { t: 0.5, kind: 'drive' });
    await until(() => p.rejects.some((r) => r.type === 'hit' && r.reason === 'rate-limit'));
    await sleep(300);
    const burst = p.rejects.slice(before);
    assert.deepEqual(burst.filter((r) => r.reason === 'rate-limit'), [{ type: '*', reason: 'rate-limit' }, { type: 'hit', reason: 'rate-limit', t: 0.5 }]);
    assert.equal(burst.length, lim + 2, 'mỗi tin được nhận có đúng một reject, phần bị bỏ chỉ thêm 2 tin');
    assert.equal(ps[0].room.state.score0 + ps[0].room.state.score1, 0, 'tỷ số không đổi');
  } finally { await stopAll(ps); }
});

test('gọi đồng đội: chỉ đồng đội nhận; tối đa 1 lần/1,5 giây và 4 lần/10 giây; ping vẫn là đo mạng', { timeout: 60_000 }, async () => {
  const ps = await four(url, { play: false });
  try {
    const [a1, b1, a2, b2] = ps;
    a1.room.send('callout', { k: 'mine' });
    a1.room.send('callout', { k: 'net' });
    a1.room.send('callout', { k: 'ping' });
    await until(() => a2.callouts.length === 1 && a1.rejects.length >= 2);
    await sleep(200);
    assert.equal(a2.callouts[0].seat, 'A1');
    assert.equal(a2.callouts[0].k, 'mine');
    assert.equal(b1.callouts.length + b2.callouts.length + a1.callouts.length, 0, 'đối thủ và chính mình không nhận');
    assert.deepEqual(a1.rejects.map((r) => r.reason).sort(), ['callout-kind', 'callout-rate']);
    // 4 lần/10 giây
    const wall = doubles.wall;
    let fake = Date.now();
    doubles.wall = () => fake;
    try {
      for (let i = 0; i < 6; i++) { fake += 1600; a2.room.send('callout', { k: 'dink' }); await sleep(30); }
      await until(() => a1.callouts.length >= 4);
      await sleep(200);
      assert.equal(a1.callouts.length, 4);
    } finally { doubles.wall = wall; }
  } finally { await stopAll(ps); }
});

test('rớt mạng rồi về trong 5 giây: dừng, giao lại pha dở, không có bot', { timeout: 120_000 }, async () => {
  const ps = await four(url);
  try {
    await inRally(ps[0]);
    const score = [ps[0].room.state.score0, ps[0].room.state.score1];
    const token = hardCut(ps[2]);
    await until(() => ps[0].events.some((e) => e.type === 'pause'), 5000);
    const q = await rejoin(token);
    await until(() => ps[0].events.some((e) => e.type === 'serve' && e.replay), 5000);
    const sv = ps[0].events.find((e) => e.type === 'serve' && e.replay);
    assert.deepEqual(sv.score, score);
    assert.ok(!ps[0].events.some((e) => e.type === 'control'), 'không có bot vào thay');
    assert.equal(q.welcome[0].mySeat, 'A2');
    assert.equal(q.welcome[0].snapshot.seats.find((s) => s.seat === 'A2').conn, 'on');
    await q.room.leave(true);
  } finally { await stopAll(ps); }
});

test('không về kịp: bot vào thay, giao lại pha dở; về rồi thì quyền chỉ trả ở lượt giao kế tiếp', { timeout: 120_000 }, async () => {
  doubles.pauseS = 0.5;
  const ps = await four(url);
  try {
    await inRally(ps[0]);
    const token = hardCut(ps[2]);
    await until(() => ps[0].events.some((e) => e.type === 'control' && e.seat === 'A2' && e.controller === 'bot'), 5000);
    const ctl = ps[0].events.find((e) => e.type === 'control');
    assert.equal(ctl.why, 'drop');
    assert.equal(ctl.bot, 'easy', 'bot theo MMR (1.000 → Dễ), tối đa Vừa');
    await until(() => ps[0].events.some((e) => e.type === 'serve' && e.replay), 5000);
    const q = await rejoin(token);
    q.room.send('serve', { k: 'giu', aim: 0 });
    const n0 = ps[0].events.length;
    await until(() => ps[0].events.some((e, i) => i >= n0 && e.type === 'control' && e.why === 'back'), 60_000);
    const i = ps[0].events.findIndex((e, j) => j >= n0 && e.type === 'control' && e.why === 'back');
    assert.equal(ps[0].events[i + 1].type, 'serve', 'trả quyền ngay trước lượt giao kế tiếp');
    const room = roomOf(ps[0]);
    assert.equal(room.engine.controller.A2, 'human');
    await q.room.leave(true);
  } finally { await stopAll(ps); }
});

test('hai người rớt cùng lúc dùng chung một lần dừng; lần rớt thứ ba thì bot vào ngay', { timeout: 120_000 }, async () => {
  doubles.pauseS = 0.5;
  const ps = await four(url);
  try {
    await inRally(ps[0]);
    const room = roomOf(ps[0]);
    const tA = hardCut(ps[2]);
    const tB = hardCut(ps[3]);
    await until(() => ps[0].events.filter((e) => e.type === 'control').length === 2, 5000);
    assert.equal(ps[0].events.filter((e) => e.type === 'pause').length, 1, 'một lần dừng');
    assert.equal(ps[0].events.filter((e) => e.type === 'serve' && e.replay).length, 1, 'pha dở chỉ giao lại một lần');
    // A2 vào lại rồi rớt thêm hai lần: lần thứ ba bot vào ngay, không dừng
    room.seats.A2.drops = 2;
    const q = await rejoin(tA);
    await until(() => room.seats.A2.conn === 'on');
    q.room.reconnection.enabled = false;
    const pauses = ps[0].events.filter((e) => e.type === 'pause').length;
    q.room.connection.transport.ws.close(4010);
    await until(() => room.seats.A2.drops === 3, 5000);
    await sleep(300);
    assert.equal(ps[0].events.filter((e) => e.type === 'pause').length, pauses, 'không dừng thêm');
    assert.equal(room.engine.controller.A2, 'bot');
    void tB;
  } finally { await stopAll(ps); }
});

test('chủ động thoát là bỏ trận: bot đánh tới hết, end ghi ghế bỏ trận; người bỏ không vào lại được', { timeout: 300_000 }, async () => {
  const ps = await four(url);
  try {
    await inRally(ps[0]);
    const token = ps[3].room.reconnectionToken;
    await ps[3].stop(true);
    await until(() => ps[0].events.some((e) => e.type === 'control' && e.why === 'abandon'), 5000);
    assert.ok(ps[0].events.some((e) => e.type === 'seat' && e.seat === 'B2' && e.conn === 'gone'));
    const end = await ps[0].endPromise;
    assert.deepEqual(end.abandoned, ['B2']);
    assert.equal(end.forfeit, false, 'đội vẫn còn người, đánh tới hết trận');
    await assert.rejects(new Client(url).reconnect(token));
    const r = roomOf(ps[0]).outcome.result;
    assert.ok(r.stats.B2.botHits > 0, 'cú của bot tách riêng');
  } finally { await stopAll(ps.slice(0, 3)); }
});

test('cả đội vắng 60 giây thì đội đó thua', { timeout: 120_000 }, async () => {
  doubles.pauseS = 0.3; doubles.teamAbsentS = 1.5; doubles.absentS = 60;
  const ps = await four(url);
  try {
    await inRally(ps[0]);
    hardCut(ps[1]); hardCut(ps[3]); // B1, B2
    const end = await ps[0].endPromise;
    assert.deepEqual([end.winner, end.forfeit, end.reason], [0, true, 'Đội bạn rời trận']);
  } finally { await stopAll(ps); }
});

test('hai đội cùng vắng: hủy trận (đọc trên máy chủ)', { timeout: 60_000 }, async () => {
  doubles.pauseS = 0.3; doubles.teamAbsentS = 1.5;
  const ps = await four(url);
  const room = roomOf(ps[0]);
  try {
    await inRally(ps[0]);
    for (const p of ps) hardCut(p);
    await until(() => room.engine.phase === 'ended', 10_000);
    assert.equal(room.engine.winner, -1);
    assert.equal(room.outcome.result.cancelled, true);
  } finally { await stopAll(ps); }
});

test('một người và ba bot đánh hết trận; bot từ đầu có nhãn BOT', { timeout: 300_000 }, async () => {
  const p = await netSeat(url, { seed: 5, name: 'Một', bots: 3 });
  try {
    assert.equal(p.seat, 'A1');
    const snap = p.welcome[0].snapshot;
    assert.deepEqual(snap.seats.filter((s) => s.controller === 'bot').map((s) => [s.seat, s.bot, s.name]), [['A2', 'mid', 'BOT Vừa'], ['B1', 'mid', 'BOT Vừa'], ['B2', 'mid', 'BOT Vừa']]);
    const end = await p.endPromise;
    assert.ok(end.winner === 0 || end.winner === 1);
  } finally { await p.stop(); }
});

// ---------- vào sân (PR #106 đợt 3): máy tải chậm, hỏi lại danh sách ghế, rời lúc chờ ----------
const W3 = { extra: { wait3d: true } };

test('máy tải sân quá lâu: bot cầm ghế đó và trận bắt đầu; máy tải xong thì lấy lại ghế ở điểm sau', { timeout: 120_000 }, async () => {
  doubles.loadS = 1;
  const ps = await four(url, W3);
  try {
    const room = roomOf(ps[0]);
    for (const p of ps.slice(0, 3)) p.room.send('ready3d', {});
    await sleep(300);
    assert.equal(room.engine.phase, 'waiting', 'còn một máy đang tải: chưa bắt đầu');
    await until(() => room.engine.phase !== 'waiting', 10_000);
    const late = ps[3].seat;
    assert.equal(room.engine.controller[late], 'bot');
    await until(() => ps[0].events.some((e) => e.type === 'control' && e.seat === late && e.controller === 'bot' && e.why === 'load'), 5_000);
    ps[3].room.send('ready3d', {});
    await until(() => room.engine.controller[late] === 'human', 60_000);
    await until(() => ps[0].events.some((e) => e.type === 'control' && e.seat === late && e.controller === 'human' && e.why === 'back'), 5_000);
  } finally { await stopAll(ps); }
});

test('trận chưa bắt đầu: xin sync thì nhận lại welcome có ghế của mình và danh sách ghế mới nhất', { timeout: 30_000 }, async () => {
  const a = await netSeat(url, { seed: 21, name: 'An', ...W3 });
  try {
    await until(() => a.welcome.length === 1);
    const b = await netSeat(url, { seed: 22, name: 'Bình', roomId: a.room.roomId, ...W3 });
    try {
      a.room.send('sync', {});
      await until(() => a.welcome.length === 2);
      const w = a.welcome[1];
      assert.equal(w.mySeat, a.seat);
      assert.equal(w.snapshot.phase, 'waiting');
      assert.equal(w.snapshot.seats.find((s) => s.seat === b.seat).conn, 'on', 'thấy người vào sau mình');
      assert.equal(a.snapshots.length, 0, 'không gửi snapshot khi trận chưa bắt đầu');
    } finally { await b.stop(); }
  } finally { await a.stop(); }
});

test('rời phòng trận lúc còn chờ, đã quá giờ chờ vào: hủy trận ngay, không treo phòng', { timeout: 30_000 }, async () => {
  doubles.seatSeconds = 0.5;
  const ps = await four(url, W3);
  const id = ps[0].room.roomId;
  const codes = [];
  for (const p of ps.slice(0, 3)) p.room.onLeave((c) => codes.push(c));
  try {
    await sleep(800);
    assert.equal(roomOf(ps[0]).engine.phase, 'waiting');
    await ps[3].stop();
    await until(() => codes.length === 3, 5_000);
    await until(async () => !(await matchMaker.query({ roomId: id })).length, 5_000);
  } finally { await stopAll(ps); }
});
