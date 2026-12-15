// Phòng Colyseus qua WebSocket thật: hai máy khách giả lập (@colyseus/sdk) chơi hết trận,
// gửi ý định không hợp lệ, rớt mạng rồi vào lại, và rời hẳn.
// Đồng hồ trọng tài được tua nhanh (PIK_TIME_SCALE) để một trận chạy trong vài chục giây.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { Client } from '@colyseus/sdk';
import { startServer, config, matchMaker } from './server-under-test.mjs';
import { netPlayer, until, sleep } from './helpers.mjs';

const SCALE = 6;
let srv, url;
before(async () => {
  config.timeScale = SCALE;
  config.seed = 7;
  config.reconnectSeconds = 20;
  srv = await startServer({ port: 0 });
  url = `http://localhost:${srv.port}`;
});
after(async () => { await srv.close(); });

async function pair(seedA = 11, seedB = 12, opts = {}) {
  const a = await netPlayer({ url, seed: seedA, name: 'A', ...opts });
  const b = await netPlayer({ url, seed: seedB, name: 'B', roomId: a.room.roomId, ...opts });
  return [a, b];
}
const roomOf = (p) => matchMaker.getLocalRoomById(p.room.roomId);
/** Cắt kết nối như mất sóng (mã 4010: được phép vào lại), giống nút "Thử rớt mạng" của trang thử. */
const cut = (p) => p.room.connection.transport.ws.close(4010);

test('trang thử và đường kiểm tra sống được phục vụ cùng cổng', async () => {
  for (const p of ['/', '/client.js', '/colyseus.js', '/shared/pik-shared.js', '/health']) {
    const r = await fetch(url + p);
    assert.equal(r.status, 200, p);
  }
});

test('hai máy khách qua mạng (trễ 150 ms khứ hồi) chơi hết trận và nhận cùng lượt giao, tỷ số, kết quả', { timeout: 120_000 }, async () => {
  srv.gs.simulateLatency(150 / SCALE);
  const [a, b] = await pair();
  const room = roomOf(a);
  let result = null;
  room.onResult = (r) => { result = r; };
  const [ea, eb] = await Promise.all([a.endPromise, b.endPromise]);
  srv.gs.simulateLatency(0);
  assert.deepEqual(ea, eb);
  assert.equal(ea.forfeit, false);
  // cùng chuỗi sự kiện, cùng thứ tự
  assert.deepEqual(a.events, b.events);
  const serves = a.events.filter((e) => e.type === 'serve');
  const points = a.events.filter((e) => e.type === 'point');
  assert.ok(points.length >= 11);
  assert.equal(serves.length, points.length, 'mỗi điểm bắt đầu bằng một lượt giao');
  // lượt giao sau mỗi điểm đúng như máy chủ báo trong sự kiện point
  for (let i = 1; i < serves.length; i++) {
    assert.equal(serves[i].server, points[i - 1].server);
    assert.deepEqual(serves[i].score, points[i - 1].score);
  }
  assert.deepEqual(points.at(-1).score, ea.score);
  // trạng thái đồng bộ khớp kết quả
  await until(() => a.room.state.phase === 'ended' && b.room.state.phase === 'ended');
  for (const p of [a, b]) {
    assert.equal(p.room.state.score0, ea.score[0]);
    assert.equal(p.room.state.score1, ea.score[1]);
    assert.equal(p.room.state.winner, ea.winner);
  }
  // kết quả trọng tài (để ghi MMR và Sao ở bước sau)
  assert.ok(result);
  assert.deepEqual(result.score, ea.score);
  assert.equal(result.winner, ea.winner);
  assert.equal(result.points.length, points.length);
  // đồng hồ tua nhanh 6 lần nên độ rung của bộ hẹn giờ cũng bị nhân lên; cho phép rất ít cú tới trễ
  const late = [...a.rejects, ...b.rejects].filter((r) => ['stale', 'future', 'too-fast', 'out-of-reach'].includes(r.reason));
  assert.ok(late.length <= Math.max(2, 0.03 * (result.hits[0] + result.hits[1])), JSON.stringify(late));
  await a.stop(); await b.stop();
});

test('máy khách không tự báo được điểm: tin nhắn lạ, ý định sai và gửi dồn đều bị từ chối', { timeout: 60_000 }, async () => {
  const [a, b] = await pair(21, 22);
  a.stopped = true; b.stopped = true; // tự điều khiển
  await until(() => a.room.state.phase === 'serve', 10_000);
  const server = a.room.state.server === a.side ? a : b;
  const recv = server === a ? b : a;
  for (const [type, msg] of [['point', { winner: recv.side }], ['score', { score0: 11 }], ['end', {}], ['setScore', [11, 0]]]) recv.room.send(type, msg);
  recv.room.send('serve', { k: 'giu' });
  recv.room.send('hit', { t: 0, kind: 'drive' });
  server.room.send('hit', { t: 'x', kind: 'smash' });
  await until(() => recv.rejects.length >= 6 && server.rejects.length >= 1);
  assert.deepEqual(recv.rejects.slice(0, 4).map((r) => r.reason), Array(4).fill('unknown-message'));
  assert.ok(recv.rejects.some((r) => r.type === 'serve' && r.reason === 'not-server'));
  assert.ok(recv.rejects.some((r) => r.type === 'hit' && r.reason === 'not-rally'));
  assert.ok(server.rejects.some((r) => r.reason === 'bad-input'));
  // gửi dồn hơn 60 tin một giây: phần dư bị bỏ
  for (let i = 0; i < 200; i++) recv.room.send('hit', { t: 0, kind: 'drive' });
  await until(() => recv.rejects.some((r) => r.reason === 'rate-limit'));
  await sleep(200);
  assert.ok(recv.rejects.filter((r) => r.type === 'hit').length <= 62);
  assert.equal(a.room.state.score0 + a.room.state.score1, 0, 'tỷ số không đổi');
  await a.stop(); await b.stop();
});

test('phòng chỉ nhận hai người', async () => {
  const [a, b] = await pair(31, 32);
  const c = new Client(url);
  await assert.rejects(c.joinById(a.room.roomId, {}));
  await a.stop(); await b.stop();
});

test('rớt mạng giữa trận: phòng tạm dừng, máy tự vào lại, giao lại với tỷ số cũ và chơi tiếp tới hết trận', { timeout: 120_000 }, async () => {
  const [a, b] = await pair(41, 42);
  // chờ vài điểm rồi cắt mạng của A giữa một pha đang đánh
  // cắt ngay sau một cú đánh, lúc trọng tài đang xét pha bóng
  await until(() => {
    const eng = roomOf(a)?.engine;
    return a.events.filter((e) => e.type === 'point').length >= 3 && eng.phase === 'rally' && eng.lastLaunch && eng.now - eng.lastLaunch.t < 0.25;
  }, 60_000, 1);
  const score = [a.room.state.score0, a.room.state.score1];
  const drops = [];
  a.room.onDrop(() => drops.push('drop'));
  a.room.onReconnect(() => drops.push('reconnect'));
  cut(a); // như mất sóng
  await until(() => b.events.some((e) => e.type === 'pause'), 5000, 5);
  await until(() => drops.includes('reconnect'), 15_000);
  await until(() => b.events.some((e) => e.type === 'resume'), 5000);
  const resume = b.events.find((e) => e.type === 'resume');
  assert.equal(resume.replay, true);
  const replay = b.events.find((e) => e.type === 'serve' && e.replay);
  assert.deepEqual(replay.score, score, 'giao lại với tỷ số lúc rớt');
  assert.ok(a.welcome.length >= 2, 'máy vào lại nhận lại thông tin phòng');
  assert.equal(a.welcome.at(-1).side, a.side, 'vào lại đúng phía cũ');
  const [ea, eb] = await Promise.all([a.endPromise, b.endPromise]);
  assert.deepEqual(ea, eb);
  assert.equal(ea.forfeit, false);
  // sau khi vào lại, hai máy nhận cùng chuỗi sự kiện
  const tail = (p) => p.events.slice(p.events.findIndex((e) => e.type === 'serve' && e.replay));
  assert.deepEqual(tail(a), tail(b));
  await a.stop(); await b.stop();
});

test('tải lại trang: vào lại bằng mã vào lại từ một máy khách mới', { timeout: 60_000 }, async () => {
  const [a, b] = await pair(51, 52);
  await until(() => a.room.state.phase === 'serve' || a.room.state.phase === 'rally', 20_000);
  const token = a.room.reconnectionToken;
  a.room.reconnection.enabled = false;
  await a.stop(false);
  cut(a);
  await until(() => b.events.some((e) => e.type === 'pause'), 5000);
  const fresh = new Client(url);
  const room2 = await fresh.reconnect(token);
  const welcome = await new Promise((r) => room2.onMessage('welcome', r));
  assert.equal(welcome.side, a.side);
  await until(() => b.events.some((e) => e.type === 'resume'), 5000);
  await room2.leave(true);
  await b.stop();
});

test('rời hẳn hoặc không vào lại kịp: đối thủ thắng do bỏ trận', { timeout: 60_000 }, async () => {
  config.reconnectSeconds = 1;
  try {
    const [a, b] = await pair(61, 62);
    await until(() => a.room.state.phase === 'rally', 20_000);
    a.room.reconnection.enabled = false;
    await a.stop(false);
    cut(a);
    const end = await b.endPromise;
    assert.equal(end.forfeit, true);
    assert.equal(end.winner, b.side);
    assert.equal(end.reason, 'Đối thủ rời trận');
    await b.stop();

    // rời phòng chủ động
    const [c, d] = await pair(63, 64);
    await until(() => c.room.state.phase === 'serve' || c.room.state.phase === 'rally', 20_000);
    await c.stop(true);
    const end2 = await d.endPromise;
    assert.equal(end2.forfeit, true);
    assert.equal(end2.winner, d.side);
    await d.stop();
  } finally { config.reconnectSeconds = 20; }
});
