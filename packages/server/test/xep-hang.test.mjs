// Xếp hạng 1v1 qua WebSocket thật: hàng chờ, ghép đôi, bot lấp chỗ, ghi kết quả và MMR.
// Kiểm: kết quả và MMR chỉ ghi đúng một lần (hết trận bình thường, rớt mạng rồi vào lại, rời phòng,
// tin nhắn giả báo kết quả, gọi ghi lặp lại, kho lỗi phải thử lại), và trận gặp bot không làm đổi MMR.
// Đồng hồ trận tua nhanh 6 lần như room.test.mjs.
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { Client } from '@colyseus/sdk';
import { startServer, config } from './server-under-test.mjs';
import { netPlayer, until, sleep, roomOf, cut } from './helpers.mjs';
import { ranked, resetQueue, MemoryStore, ROOM_QUEUE, ROOM_RANKED } from '../src/index.ts';

const SCALE = 6;
let srv, url, store;
before(async () => {
  config.timeScale = SCALE;
  config.seed = 7;
  config.reconnectSeconds = 20;
  ranked.tickMs = 100;
  srv = await startServer({ port: 0 });
  url = `http://localhost:${srv.port}`;
});
after(async () => { await srv.close(); });
beforeEach(() => {
  store = new MemoryStore();
  ranked.store = store;
  ranked.seatSeconds = 20;
  ranked.retries = [50, 50, 50];
  resetQueue({ botAfter: 3600 });
});

let n = 0;
const uid = () => `u${process.pid}_${++n}`;

/** Vào hàng chờ, đợi được ghép rồi vào phòng trận bằng chỗ đã giữ. */
async function queue(id, { seed = 1, mmr, join = true } = {}) {
  if (mmr != null) store.rating(id).mmr = mmr;
  const client = new Client(url);
  const q = await client.joinOrCreate(ROOM_QUEUE, { uid: id, name: id });
  const out = { id, client, q, queued: null };
  q.onMessage('queued', (m) => { out.queued = m; });
  out.matched = new Promise((r) => q.onMessage('matched', r));
  out.play = async () => {
    const m = await out.matched;
    await q.leave(true);
    if (!join) return { m };
    const room = await client.consumeSeatReservation(m.reservation);
    const ratings = [], cancels = [];
    room.onMessage('rating', (x) => ratings.push(x));
    room.onMessage('cancel', (x) => cancels.push(x));
    const p = await netPlayer({ url, seed, room });
    p.ratings = ratings; p.cancels = cancels;
    p.m = m;
    return p;
  };
  return out;
}
async function pairUp(a = uid(), b = uid(), opts = {}) {
  const qa = await queue(a, { seed: 31, ...opts.a });
  const qb = await queue(b, { seed: 32, ...opts.b });
  const [pa, pb] = await Promise.all([qa.play(), qb.play()]);
  return [pa, pb];
}
const mmr = (id) => store.rating(id).mmr;

test('hai người vào hàng chờ được ghép vào cùng một phòng trận; máy khách không tự tạo hay chen vào phòng xếp hạng', { timeout: 30_000 }, async () => {
  const [a, b] = await pairUp();
  assert.equal(a.room.roomId, b.room.roomId);
  assert.equal(a.m.vsBot, false);
  assert.notEqual(a.m.side, b.m.side);
  const r = roomOf(a);
  assert.equal(r.roomName, ROOM_RANKED);
  // máy khách tự tạo phòng xếp hạng: bị từ chối
  await assert.rejects(new Client(url).create(ROOM_RANKED, { matchId: 'gia' }));
  // người lạ vào bằng mã phòng: phòng đã khóa
  await assert.rejects(new Client(url).joinById(a.room.roomId, { seat: 'x' }));
  // cùng tài khoản vào hàng chờ hai lần: lần sau bị từ chối
  const c = uid();
  const q1 = await queue(c);
  await assert.rejects(new Client(url).joinOrCreate(ROOM_QUEUE, { uid: c }));
  await q1.q.leave(true);
  await a.stop(); await b.stop();
});

test('đánh hết trận: kết quả và MMR ghi đúng một lần; gọi ghi lặp lại và trọng tài báo hết trận lần nữa không ghi thêm', { timeout: 120_000 }, async () => {
  const [a, b] = await pairUp();
  await Promise.all([a.endPromise, b.endPromise]);
  const r = roomOf(a);
  await until(() => r.outcome, 5000);
  const ev = a.ended;
  const W = ev.winner === a.side ? a : b, L = W === a ? b : a;
  assert.equal(ev.forfeit, false);
  assert.equal(store.calls, 1);
  assert.equal(store.matches.size, 1);
  const [rec] = [...store.matches.values()].map((x) => x.rec);
  assert.deepEqual(rec.score, ev.score);
  assert.equal(rec.winner, ev.winner);
  await until(() => W.ratings.length && L.ratings.length, 5000);
  assert.deepEqual(W.ratings.map((x) => x.delta), [16]);
  assert.deepEqual(L.ratings.map((x) => x.delta), [-16]);
  const ids = rec.players.map((p) => p.uid);
  assert.equal(mmr(ids[ev.winner]), 1016);
  assert.equal(mmr(ids[1 - ev.winner]), 984);

  // lặp lại mọi đường ghi: không có lần ghi thứ hai
  r.engine.forfeit(0, 'thử'); r.flush();
  const again = await Promise.all([r.record(r.result), r.record(r.result)]);
  assert.ok(again.every((o) => o === r.outcome));
  r.finish(r.result); await r.recording;
  assert.equal(store.calls, 1, 'phòng chỉ gọi kho một lần');
  // gọi thẳng kho với cùng mã trận: trùng, MMR không đổi
  const dup = await store.recordMatch(rec);
  assert.equal(dup.dup, true);
  assert.equal(mmr(ids[ev.winner]), 1016);
  assert.equal(mmr(ids[1 - ev.winner]), 984);
  assert.equal(store.rating(ids[0]).rankedPlayed, 1);
  // hai bên rời phòng sau khi hết trận: không có gì thêm
  await a.stop(); await b.stop();
  await sleep(200);
  assert.equal(store.matches.size, 1);
  assert.equal(W.ratings.length + L.ratings.length, 2);
});

test('rớt mạng giữa trận rồi vào lại và đánh tới hết trận: chỉ ghi một lần', { timeout: 150_000 }, async () => {
  const [a, b] = await pairUp();
  await until(() => a.events.filter((e) => e.type === 'point').length >= 2, 60_000);
  cut(a);
  await until(() => a.welcome.length >= 2, 20_000);
  await Promise.all([a.endPromise, b.endPromise]);
  assert.equal(a.ended.forfeit, false);
  const r = roomOf(b);
  await until(() => r.outcome && a.ratings.length && b.ratings.length, 5000);
  assert.equal(store.calls, 1);
  assert.equal(store.matches.size, 1);
  assert.equal(a.ratings.length + b.ratings.length, 2);
  const total = [...store.ratings.values()].reduce((s, x) => s + x.rankedPlayed, 0);
  assert.equal(total, 2, 'mỗi người một trận');
  await a.stop(); await b.stop();
});

test('đang mất mạng thì đối thủ rời phòng: ghi một lần lúc đó; vào lại nhận kết quả và MMR, không ghi thêm', { timeout: 60_000 }, async () => {
  const [a, b] = await pairUp();
  await until(() => a.events.some((e) => e.type === 'serve'), 20_000);
  const token = a.room.reconnectionToken, side = a.side;
  a.room.reconnection.enabled = false;
  await a.stop(false);
  cut(a);
  const r = roomOf(b);
  await until(() => r.engine.phase === 'paused', 5000);
  await b.stop(true);
  await until(() => r.outcome, 5000);
  assert.equal(store.calls, 1);
  // vào lại bằng mã vào lại (như tải lại trang): nhận lại kết quả và MMR
  const room2 = await new Client(url).reconnect(token);
  const ratings = [];
  room2.onMessage('rating', (x) => ratings.push(x));
  const a2 = await netPlayer({ url, seed: 31, room: room2 });
  a2.ratings = ratings;
  const end = await a2.endPromise;
  assert.equal(end.forfeit, true);
  assert.equal(end.winner, side);
  await until(() => a2.ratings.length === 1, 5000);
  assert.equal(a2.ratings[0].delta, 16);
  assert.equal(store.calls, 1);
  assert.equal(store.matches.size, 1);
  await a2.stop();
});

test('rời phòng giữa trận: người rời thua do bỏ trận, ghi một lần; người còn lại rời sau cũng không ghi thêm', { timeout: 60_000 }, async () => {
  const [a, b] = await pairUp();
  await until(() => a.events.some((e) => e.type === 'serve'), 20_000);
  await a.stop(true);
  await b.endPromise;
  assert.equal(b.ended.forfeit, true);
  assert.equal(b.ended.winner, b.side);
  const r = roomOf(b);
  await until(() => r.outcome, 5000);
  await until(() => b.ratings.length === 1, 5000);
  assert.equal(b.ratings[0].delta, 16);
  await b.stop(true);
  await sleep(300);
  assert.equal(store.calls, 1);
  const [{ rec }] = [...store.matches.values()];
  assert.equal(rec.forfeit, true);
  const loser = rec.players[1 - rec.winner].uid;
  assert.equal(mmr(loser), 984);
});

test('máy khách gửi tin giả báo kết quả hay MMR: bị từ chối, không có gì được ghi', { timeout: 60_000 }, async () => {
  const [a, b] = await pairUp();
  await until(() => a.events.some((e) => e.type === 'serve'), 20_000);
  for (const type of ['end', 'result', 'rating', 'score', 'point', 'forfeit']) {
    a.room.send(type, { winner: a.side, score: [11, 0], delta: 500 });
  }
  await until(() => a.rejects.filter((x) => x.reason === 'unknown-message').length >= 6, 5000);
  await sleep(300);
  assert.equal(store.calls, 0);
  assert.equal(roomOf(a).engine.phase === 'ended', false);
  await a.stop(true); await b.endPromise;
  await until(() => roomOf(b).outcome, 5000);
  assert.equal(store.calls, 1);
  await b.stop();
});

test('kho báo lỗi hai lần: phòng thử lại với cùng mã trận, MMR chỉ đổi một lần', { timeout: 60_000 }, async () => {
  store.failNext = 2;
  const [a, b] = await pairUp();
  await until(() => a.events.some((e) => e.type === 'serve'), 20_000);
  await a.stop(true); await b.endPromise;
  const r = roomOf(b);
  await until(() => r.outcome, 5000);
  assert.equal(r.recordCalls, 3);
  assert.equal(store.calls, 3);
  assert.equal(store.matches.size, 1);
  assert.deepEqual([...store.ratings.values()].map((x) => x.mmr).sort(), [1016, 984].sort());
  await until(() => b.ratings.length === 1, 5000);
  await b.stop();
});

test('một bên không vào phòng trận: trận bị hủy, không có kết quả, không đổi MMR', { timeout: 30_000 }, async () => {
  ranked.seatSeconds = 1;
  const qa = await queue(uid(), { seed: 41 });
  const qb = await queue(uid(), { seed: 42, join: false });
  const [a] = await Promise.all([qa.play(), qb.play()]);
  await until(() => a.cancels.length === 1, 10_000);
  await sleep(200);
  assert.equal(store.calls, 0);
  assert.ok([...store.ratings.values()].every((x) => x.mmr === 1000 && x.rankedPlayed === 0));
  await a.stop(false);
});

test('không có ai: bot vào lấp chỗ, đánh hết trận; MMR không đổi, kết quả ghi một lần và ghi rõ là gặp bot', { timeout: 150_000 }, async () => {
  resetQueue({ botAfter: 0.5 });
  const id = uid();
  const qa = await queue(id, { seed: 51, mmr: 1300 });
  const a = await qa.play();
  assert.equal(a.m.vsBot, true);
  assert.equal(a.m.opponent.bot, 'hard', 'MMR 1300 gặp bot mức Khó');
  assert.equal(qa.queued.mmr, 1300);
  const r = roomOf(a);
  const bot = r.state.players.get('bot');
  assert.equal(bot.isBot, true);
  assert.notEqual(bot.side, a.side);
  await a.endPromise;
  assert.equal(a.ended.forfeit, false);
  await until(() => r.outcome && a.ratings.length, 5000);
  const pts = a.events.filter((e) => e.type === 'point').length;
  assert.ok(pts >= 11, 'bot đánh thật, trận đủ điểm');
  assert.ok(r.result.hits[r.bot.side] > 0, 'bot có đánh bóng');
  assert.equal(r.bot.auto.sent > 0, true);
  assert.deepEqual(a.ratings, [{ vsBot: true, before: 1300, after: 1300, delta: 0, tier: 'Gold' }]);
  assert.equal(mmr(id), 1300);
  assert.equal(store.rating(id).rankedPlayed, 0);
  assert.equal(store.rating(id).botPlayed, 1);
  assert.equal(store.calls, 1);
  const [{ rec, out }] = [...store.matches.values()];
  assert.equal(out.vsBot, true);
  assert.deepEqual(rec.players[r.bot.side], { bot: 'hard', name: 'Máy (Khó)' });
  // ghi lặp lại: vẫn một lần, MMR vẫn vậy
  await r.record(r.result);
  assert.equal(store.calls, 1);
  assert.equal(mmr(id), 1300);
  await a.stop();
});

test('bỏ trận khi gặp bot: thua nhưng MMR không đổi', { timeout: 30_000 }, async () => {
  resetQueue({ botAfter: 0.2 });
  const id = uid();
  const a = await (await queue(id, { seed: 61 })).play();
  const r = roomOf(a);
  await until(() => a.events.some((e) => e.type === 'serve'), 20_000);
  await a.stop(true);
  await until(() => r.outcome, 5000);
  assert.equal(r.result.forfeit, true);
  assert.equal(r.result.winner, r.bot.side);
  assert.equal(mmr(id), 1000);
  assert.equal(store.rating(id).botPlayed, 1);
  assert.equal(store.calls, 1);
});
