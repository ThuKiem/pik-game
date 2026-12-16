// Luồng rời phòng qua WebSocket thật: rời hẳn giữa trận, không vào lại kịp, rời khi đang chờ đối thủ,
// người chờ rớt mạng, đối thủ rời phòng lúc mình đang mất mạng.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { Client } from '@colyseus/sdk';
import { startServer, config, matchMaker } from './server-under-test.mjs';
import { netPlayer, until, sleep, roomOf, cut, pair as pairAt, closeServer } from './helpers.mjs';

const SCALE = 6;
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

test('rời phòng khi đang chờ đối thủ: không ai thắng, không có kết quả, phòng đóng', async () => {
  const a = await netPlayer({ url, seed: 71, name: 'A' });
  const room = roomOf(a);
  let result = null;
  room.onResult = (r) => { result = r; };
  await a.stop(true);
  await until(() => !matchMaker.getLocalRoomById(a.room.roomId), 5000);
  assert.equal(result, null, 'không có kết quả cho trận chưa bắt đầu');
  assert.equal(room.engine.phase, 'waiting');
  assert.equal(a.events.some((e) => e.type === 'end'), false);
});

test('người chờ rớt mạng: trận chỉ bắt đầu khi đủ hai người đang kết nối; không vào lại thì người sau được vào thay', { timeout: 60_000 }, async () => {
  config.reconnectSeconds = 2;
  try {
    // A rớt mạng lúc đang chờ, B vào: chưa bắt đầu; A vào lại thì bắt đầu
    const a = await netPlayer({ url, seed: 81, name: 'A' });
    const token = a.room.reconnectionToken;
    a.room.reconnection.enabled = false;
    await a.stop(false);
    cut(a);
    await sleep(100);
    const b = await netPlayer({ url, seed: 82, name: 'B', roomId: a.room.roomId });
    await sleep(500);
    assert.equal(roomOf(b).engine.phase, 'waiting', 'chưa bắt đầu khi A còn mất mạng');
    assert.equal(b.events.length, 0);
    const a2 = await netPlayer({ url, seed: 81, name: 'A', room: await new Client(url).reconnect(token) });
    await until(() => b.events.some((e) => e.type === 'countdown'), 5000);
    await until(() => a2.room.state.phase === 'serve' || a2.room.state.phase === 'rally', 10_000);
    await a2.stop(); await b.stop();

    // C rớt mạng lúc đang chờ, D vào, C không vào lại: D tiếp tục chờ, không có kết quả, E vào thay và trận bắt đầu
    const c = await netPlayer({ url, seed: 83, name: 'C' });
    const room = roomOf(c);
    let result = null;
    room.onResult = (r) => { result = r; };
    c.room.reconnection.enabled = false;
    await c.stop(false);
    cut(c);
    await sleep(100);
    const d = await netPlayer({ url, seed: 84, name: 'D', roomId: c.room.roomId });
    await until(() => room.state.players.size === 1, 10_000);
    assert.equal(room.engine.phase, 'waiting');
    assert.equal(result, null);
    assert.equal(d.events.some((e) => e.type === 'end'), false);
    const e = await netPlayer({ url, seed: 85, name: 'E', roomId: c.room.roomId });
    await until(() => d.events.some((ev) => ev.type === 'countdown') && e.events.some((ev) => ev.type === 'countdown'), 5000);
    assert.notEqual(d.side, e.side);
    await d.stop(); await e.stop();
  } finally { config.reconnectSeconds = 20; }
});

test('đối thủ rời phòng lúc mình đang mất mạng: vào lại thì nhận kết quả thắng do bỏ trận', { timeout: 60_000 }, async () => {
  const [a, b] = await pair(91, 92);
  await until(() => a.room.state.phase === 'rally', 20_000);
  const token = b.room.reconnectionToken;
  b.room.reconnection.enabled = false;
  await b.stop(false);
  cut(b);
  await until(() => a.events.some((e) => e.type === 'pause'), 5000);
  await a.stop(true);
  const b2 = await netPlayer({ url, seed: 92, name: 'B', room: await new Client(url).reconnect(token) });
  const end = await b2.endPromise;
  assert.equal(end.forfeit, true);
  assert.equal(end.winner, b.side);
  assert.equal(end.reason, 'Đối thủ rời trận');
  assert.equal(b2.room.state.winner, b.side);
  await b2.stop();
});
