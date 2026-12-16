// Phòng Colyseus qua WebSocket thật: hai máy khách giả lập (@colyseus/sdk) chơi hết trận,
// gửi ý định không hợp lệ, rớt mạng rồi vào lại. Luồng rời phòng ở roi-phong.test.mjs.
// Đồng hồ trọng tài được tua nhanh (PIK_TIME_SCALE) để một trận chạy trong vài chục giây.
// Ca trễ ở tốc độ đồng hồ thật: do-tre-that.mjs (npm run test:do-tre -w @pik/server).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { Client } from '@colyseus/sdk';
import { startServer, config } from './server-under-test.mjs';
import { until, sleep, roomOf, cut, pair as pairAt, closeServer } from './helpers.mjs';
import { latencyCase } from './latency-case.mjs';
import { RATE_LIMIT, rateLimit } from '../src/index.ts';

// Timer thô trên Windows: giới hạn hệ số tua, giữ nguyên ngưỡng kiểm độ trễ.
const SCALE = process.platform === 'win32' ? 2 : 6;
let srv, url;
before(async () => {
  config.timeScale = SCALE;
  config.seed = 7;
  config.reconnectSeconds = 20;
  srv = await startServer({ port: 0 });
  url = `http://localhost:${srv.port}`;
});
after(async () => { await closeServer(srv); });

const pair = (seedA, seedB, opts) => pairAt(url, seedA, seedB, opts);

test('trang thử và đường kiểm tra sống được phục vụ cùng cổng', async () => {
  for (const p of ['/', '/client.js', '/colyseus.js', '/shared/pik-shared.js', '/health']) {
    const r = await fetch(url + p);
    assert.equal(r.status, 200, p);
  }
});

test('hai máy khách qua mạng (trễ 150 ms khứ hồi) chơi hết trận và nhận cùng lượt giao, tỷ số, kết quả', { timeout: 240_000 }, async () => {
  const { late, hits, dropped, sentHits, gotHits } = await latencyCase({ srv, url, scale: SCALE });
  // giới hạn tin tính theo giờ trận: tua đồng hồ không làm phòng bỏ lệnh nào (trước khi sửa mất khoảng 15% hit)
  assert.equal(dropped, 0, 'không có reject rate-limit');
  assert.equal(gotHits, sentHits, 'mọi lệnh hit máy khách gửi đều tới trọng tài');
  // Đồng hồ tua nhanh nên độ rung của bộ hẹn giờ cũng bị nhân lên; cho phép rất ít cú tới trễ.
  // Trên máy có bộ hẹn giờ thô (Windows mặc định khoảng 15,6 ms) mức rung này vượt ngưỡng: khi đó xem do-tre-that.mjs.
  assert.ok(late.length <= Math.max(2, 0.03 * hits), JSON.stringify(late));
});

test('máy khách không tự báo được điểm: tin nhắn lạ, ý định sai và gửi dồn đều bị từ chối', { timeout: 60_000 }, async () => {
  const [a, b] = await pair(21, 22);
  try {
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
    // gửi dồn vượt giới hạn tin mỗi giây: phần dư bị bỏ. Giới hạn 60 tin/giây giờ trận, đồng hồ tua SCALE lần
    // nên giờ thật là rateLimit() = 60 × SCALE. Tắt ping và chờ hết cửa sổ cũ để cả loạt nằm trong một cửa sổ 1 giây.
    const lim = rateLimit();
    assert.equal(lim, RATE_LIMIT * SCALE);
    clearInterval(recv.pingTimer);
    await sleep(1100);
    const before = recv.rejects.length;
    for (let i = 0; i < lim + 140; i++) recv.room.send('hit', { t: 0, kind: 'drive' });
    await until(() => recv.rejects.some((r) => r.type === 'hit' && r.reason === 'rate-limit'));
    await sleep(300);
    const burst = recv.rejects.slice(before);
    const limited = burst.filter((r) => r.reason === 'rate-limit');
    // phản hồi có giới hạn: một reject chung '*' và một reject cho cú đánh đầu tiên bị bỏ (kèm t), không phải 140 tin
    assert.deepEqual(limited, [{ type: '*', reason: 'rate-limit' }, { type: 'hit', reason: 'rate-limit', t: 0 }]);
    assert.equal(burst.length, lim + 2, 'mỗi tin được nhận có đúng một reject (not-rally), phần bị bỏ chỉ thêm 2 tin');
    assert.equal(a.room.state.score0 + a.room.state.score1, 0, 'tỷ số không đổi');
  } finally { await a.stop(); await b.stop(); }
});

test('phòng chỉ nhận hai người', async () => {
  const [a, b] = await pair(31, 32);
  try {
    const c = new Client(url);
    await assert.rejects(c.joinById(a.room.roomId, {}));
  } finally { await a.stop(); await b.stop(); }
});

test('rớt mạng giữa trận: phòng tạm dừng, máy tự vào lại, giao lại với tỷ số cũ và chơi tiếp tới hết trận', { timeout: 120_000 }, async () => {
  const [a, b] = await pair(41, 42);
  try {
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
    // welcome gửi riêng cho máy vào lại; máy chủ xếp nó sau lúc nhận lại kết nối nên có thể tới A chậm hơn
    // tin resume phát cho B một chút (đo được khoảng 0,5 ms, CI từng thất bại vì kiểm ngay lúc B nhận resume).
    await until(() => a.welcome.length >= 2, 5000);
    assert.equal(a.welcome.at(-1).side, a.side, 'vào lại đúng phía cũ');
    const [ea, eb] = await Promise.all([a.endPromise, b.endPromise]);
    assert.deepEqual(ea, eb);
    assert.equal(ea.forfeit, false);
    // sau khi vào lại, hai máy nhận cùng chuỗi sự kiện
    const tail = (p) => p.events.slice(p.events.findIndex((e) => e.type === 'serve' && e.replay));
    assert.deepEqual(tail(a), tail(b));
  } finally { await a.stop(); await b.stop(); }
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

test('phòng 3D chỉ đếm ngược khi cả hai đã tải xong, ready trùng không thay người còn lại', async () => {
  const a = await new Client(url).create('pik_1v1', { wait3d: true });
  const b = await new Client(url).joinById(a.roomId, { wait3d: true });
  try {
    const room = roomOf({ room: a });
    a.send('ready3d', {});
    a.send('ready3d', {});
    await sleep(150);
    assert.equal(room.engine.phase, 'waiting');
    room.engine.advance(16);
    assert.deepEqual(room.engine.score, [0, 0]);
    b.send('ready3d', {});
    await until(() => room.engine.phase === 'countdown');
    assert.deepEqual(room.engine.score, [0, 0]);
  } finally { await Promise.all([a.leave(), b.leave()]); }
});
