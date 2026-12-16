// Hàng chờ đôi và nhóm mời bạn (Ngày 5, PR 3).
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { Client } from '@colyseus/sdk';
import { startServer, matchMaker } from './server-under-test.mjs';
import { DoublesQueue, queue2, resetQueue2, runQueue2, memoryStore2, signTicket, doubles, MemoryStore2 } from '../src/index.ts';
import { until, sleep, closeServer } from './helpers.mjs';

// ---------- lớp hàng chờ thuần ----------

const solo = (uid, mmr, mode = 'doi_hang') => ({ id: uid, mode, party: false, members: [{ uid, name: uid, mmr }] });
const pair = (id, a, b, mode = 'doi_hang') => ({ id, mode, party: true, members: [{ uid: id + 'a', name: id + 'a', mmr: a }, { uid: id + 'b', name: id + 'b', mmr: b }] });
const uids = (t) => t.members.map((m) => m.uid).sort();

test('MMR tìm đối thủ của cặp = 60% người cao + 40% người thấp; cặp xếp hạng chênh quá 400 không vào được', () => {
  const q = new DoublesQueue();
  assert.equal(q.groupMmr({ members: [{ mmr: 1000 }, { mmr: 1400 }] }), 0.6 * 1400 + 0.4 * 1000);
  assert.equal(q.join(pair('p', 1000, 1401), 0), false);
  assert.equal(q.join(pair('p', 1000, 1401, 'doi_thuong'), 0), true, 'chơi thường được');
  assert.equal(q.join(pair('r', 1000, 1400), 0), true);
  assert.equal(q.join(solo('pa', 1000), 0), false, 'một uid chỉ một chỗ');
});

test('đủ 4 người: cặp gặp cặp trước; bốn người lẻ thì cao nhất + thấp nhất gặp hai người giữa', () => {
  const q = new DoublesQueue();
  q.join(pair('p1', 1000, 1000), 0); q.join(solo('s1', 1000), 0); q.join(solo('s2', 1000), 0); q.join(pair('p2', 1010, 990), 0);
  const [m] = q.tick(0);
  assert.equal(m.bots, 0);
  assert.deepEqual(m.teams.map(uids), [['p1a', 'p1b'], ['p2a', 'p2b']]);
  assert.equal(m.teams[0].party, 'p1');
  assert.equal(q.size, 2);
  const q2 = new DoublesQueue();
  for (const [u, r] of [['a', 1000], ['b', 1030], ['c', 1060], ['d', 1090]]) q2.join(solo(u, r), 0);
  const [m2] = q2.tick(0);
  assert.deepEqual(m2.teams.map(uids), [['a', 'd'], ['b', 'c']]);
  // cặp + hai người lẻ: hai người lẻ thành một đội
  const q3 = new DoublesQueue();
  q3.join(pair('p', 1000, 1000), 0); q3.join(solo('x', 1000), 0); q3.join(solo('y', 1000), 0);
  assert.deepEqual(q3.tick(0)[0].teams.map(uids), [['pa', 'pb'], ['x', 'y']]);
});

test('khoảng MMR nới ±100/200/300/400 ở giây 0/8/15/20; xếp hạng và thường không ghép chung', () => {
  const q = new DoublesQueue();
  const g = { since: 0 };
  assert.deepEqual([0, 7.9, 8, 15, 20, 60].map((t) => q.windowOf(g, t)), [100, 100, 200, 300, 400, 400]);
  const q2 = new DoublesQueue();
  for (const [u, r] of [['a', 1000], ['b', 1000], ['c', 1150], ['d', 1150]]) q2.join(solo(u, r), 0);
  assert.equal(q2.tick(7).length, 0);
  assert.equal(q2.tick(8).length, 1, 'giây 8: chênh 150 ≤ 200');
  const q3 = new DoublesQueue();
  q3.join(solo('a', 1000), 0); q3.join(solo('b', 1000), 0); q3.join(solo('c', 1000, 'doi_thuong'), 0); q3.join(solo('d', 1000, 'doi_thuong'), 0);
  assert.equal(q3.tick(0).length, 0);
});

test('lịch bot: 3 + 1 từ giây 10, 2 + 2 từ giây 20 (hai người lẻ chia hai đội), 1 + 3 từ giây 25', () => {
  const q = new DoublesQueue();
  for (const u of ['a', 'b', 'c']) q.join(solo(u, 1000), 0);
  assert.equal(q.tick(9.9).length, 0);
  const [m] = q.tick(10);
  assert.equal(m.bots, 1);
  assert.deepEqual(m.teams.map((t) => t.members.length), [2, 1]);
  const q2 = new DoublesQueue();
  q2.join(solo('a', 1000), 0); q2.join(solo('b', 1000), 0);
  assert.equal(q2.tick(19.9).length, 0);
  const [m2] = q2.tick(20);
  assert.deepEqual(m2.teams.map(uids), [['a'], ['b']], 'chia hai đội');
  assert.equal(m2.bots, 2);
  const q3 = new DoublesQueue();
  q3.join(pair('p', 1000, 1000), 0);
  assert.equal(q3.tick(19.9).length, 0);
  const [m3] = q3.tick(20);
  assert.deepEqual([m3.teams[0].members.length, m3.teams[1].members.length, m3.bots], [2, 0, 2], 'cặp gặp hai bot (giây 20)');
  const q4 = new DoublesQueue();
  q4.join(solo('z', 1000), 0);
  assert.equal(q4.tick(24.9).length, 0);
  assert.equal(q4.tick(25)[0].bots, 3);
});

// ---------- phòng qua WebSocket ----------

const SECRET = 'x'.repeat(40);
let srv, url;
before(async () => {
  srv = await startServer({ port: 0, doubles: true, ticketSecret: SECRET });
  url = `http://localhost:${srv.port}`;
});
after(async () => { await closeServer(srv); });
beforeEach(() => {
  resetQueue2();
  queue2.now = () => performance.now() / 1000;
  queue2.createMatchRoom = (id) => matchMaker.createRoom('pik_doi_tran', { matchId: id });
  memoryStore2.mmr.clear(); memoryStore2.locks.clear();
});

const tk = (uid, mode = 'doi_hang') => signTicket({ sub: uid, mode }, SECRET);
async function joinQ(uid, mode, extra = {}) {
  const room = await new Client(url).joinOrCreate('pik_doi_cho', { ticket: tk(uid, mode), name: uid, ...extra });
  const p = { room, msgs: [] };
  for (const t of ['queued', 'waiting', 'matched', 'match-failed', 'reject']) room.onMessage(t, (m) => p.msgs.push({ type: t, ...m }));
  return p;
}
const got = (p, t) => p.msgs.find((m) => m.type === t);

test('bốn người vào hàng: ghép, mỗi người nhận ghế riêng và vào được trận bằng chỗ đã giữ; không lộ mã giữ chỗ người khác', { timeout: 30_000 }, async () => {
  const ps = [];
  for (const u of ['u1', 'u2', 'u3', 'u4']) ps.push(await joinQ(u, 'doi_hang'));
  await until(() => ps.every((p) => got(p, 'queued')));
  await runQueue2();
  await until(() => ps.every((p) => got(p, 'matched')), 5000);
  const ms = ps.map((p) => got(p, 'matched'));
  assert.deepEqual(ms.map((m) => m.mySeat).sort(), ['A1', 'A2', 'B1', 'B2']);
  assert.ok(ms.every((m) => m.kind === 'hang' && m.bots === 0 && m.mmrCounted));
  const tokens = ms.map((m) => m.reservation.options?.seat ?? m.reservation.sessionId);
  for (const m of ms) for (const t of tokens) if (t !== (m.reservation.options?.seat ?? m.reservation.sessionId)) assert.ok(!JSON.stringify(m).includes(t));
  const rooms = await Promise.all(ms.map((m) => new Client(url).consumeSeatReservation(m.reservation)));
  const live = matchMaker.getLocalRoomById(rooms[0].roomId);
  await until(() => live.engine.phase !== 'waiting', 5000);
  assert.ok(rooms.every((r) => r.roomId === rooms[0].roomId));
  assert.deepEqual(ms.map((m, i) => live.seats[m.mySeat].sessionId === rooms[i].sessionId), [true, true, true, true]);
  assert.equal(live.kind, 'hang');
  // hết trận: ghi kho đúng một lần, mỗi người nhận result của riêng mình
  const results = rooms.map(() => []);
  rooms.forEach((r, i) => r.onMessage('result', (m) => results[i].push(m)));
  for (const r of rooms) for (const t of ['end', 'seat', 'control', 'serve', 'countdown', 'launch', 'assign', 'point', 'pause', 'resume', 'snapshot', 'welcome', 'pong']) r.onMessage(t, () => {});
  live.engine.forfeit(1);
  live.flush();
  await until(() => results.every((x) => x.length === 1), 5000);
  await live.record();
  assert.equal(live.recordCalls, 1);
  assert.deepEqual(results.map((x) => x[0].mySeat), ms.map((m) => m.mySeat));
  for (const [i, x] of results.entries()) assert.equal(x[0].won, ms[i].mySeat[0] === 'A');
  assert.ok(results.every((x) => x[0].mmr && x[0].kind === 'hang'));
  for (const r of rooms) await r.leave(true);
  for (const p of ps) await p.room.leave().catch(() => {});
});

test('người bỏ trận 0 Sao, vẫn trừ MMR; kho lỗi một lần thì thử lại, kết quả chỉ ghi một lần và mỗi người còn lại nhận một result', { timeout: 30_000 }, async () => {
  const DEF = { store: doubles.store, retries: doubles.retries };
  const mem = new MemoryStore2();
  let calls = 0;
  doubles.store = { getMmr2: (u) => mem.getMmr2(u), lockedUntil: (u) => mem.lockedUntil(u), record2: async (p) => { if (++calls === 1) throw new Error('mạng lỗi'); return mem.record2(p); } };
  doubles.retries = [20];
  const ps = [];
  try {
    for (const u of ['v1', 'v2', 'v3', 'v4']) ps.push(await joinQ(u, 'doi_hang'));
    await until(() => ps.every((p) => got(p, 'queued')));
    await runQueue2();
    await until(() => ps.every((p) => got(p, 'matched')), 5000);
    const ms = ps.map((p) => got(p, 'matched'));
    const rooms = await Promise.all(ms.map((m) => new Client(url).consumeSeatReservation(m.reservation)));
    const live = matchMaker.getLocalRoomById(rooms[0].roomId);
    await until(() => live.engine.phase !== 'waiting', 5000);
    const results = rooms.map(() => []);
    rooms.forEach((r, i) => r.onMessage('result', (m) => results[i].push(m)));
    for (const r of rooms) for (const t of ['end', 'seat', 'control', 'serve', 'countdown', 'launch', 'assign', 'point', 'pause', 'resume', 'snapshot', 'welcome', 'pong']) r.onMessage(t, () => {});
    // người ở ghế B2 chủ động thoát giữa trận, rồi đội B (còn B1) thua
    const iB2 = ms.findIndex((m) => m.mySeat === 'B2');
    await rooms[iB2].leave(true);
    await until(() => live.seats.B2.abandoned, 5000);
    live.engine.forfeit(1);
    live.flush();
    const stay = rooms.map((_, i) => i).filter((i) => i !== iB2);
    await until(() => stay.every((i) => results[i].length === 1), 5000);
    const out = await live.record();
    assert.equal(calls, 2, 'lần đầu lỗi, lần hai ghi được');
    assert.equal(live.recordCalls, 2);
    assert.equal((await mem.record2({ id: live.matchId })).dup, true, 'kho đã có trận này, ghi lại thì trùng');
    await sleep(100);
    assert.deepEqual(stay.map((i) => results[i].length), [1, 1, 1], 'mỗi người còn lại nhận đúng một result');
    assert.equal(results[iB2].length, 0, 'người đã rời không nhận gì');
    for (const i of stay) assert.equal(results[i][0].mySeat, ms[i].mySeat);
    const b2 = out.seats.find((s) => s.seat === 'B2');
    assert.deepEqual([b2.abandoned, b2.stars, b2.stars_reason, b2.counts], [true, 0, 'abandon', false]);
    assert.ok(b2.mmr_delta < 0, 'người bỏ trận vẫn trừ MMR');
    const msgB2 = live.resultFor('B2');
    assert.deepEqual([msgB2.won, msgB2.abandoned, msgB2.stars, msgB2.starsReason], [false, true, 0, 'abandon']);
    for (const i of stay) assert.notEqual(results[i][0].starsReason, 'abandon');
    for (const i of stay) await rooms[i].leave(true);
  } finally {
    Object.assign(doubles, DEF);
    for (const p of ps) await p.room.leave().catch(() => {});
  }
});

test('hai tab cùng tài khoản, vé dùng lại, vé sai chế độ, đang bị khóa: đều bị từ chối có mã', { timeout: 30_000 }, async () => {
  const a = await joinQ('dup', 'doi_hang');
  await assert.rejects(joinQ('dup', 'doi_thuong'), /\[busy\]/);
  const t = tk('re');
  const r1 = await new Client(url).joinOrCreate('pik_doi_cho', { ticket: t });
  await r1.leave();
  await assert.rejects(new Client(url).joinOrCreate('pik_doi_cho', { ticket: t }), /\[ticket-reused\]/);
  await assert.rejects(new Client(url).joinOrCreate('pik_doi_cho', { ticket: signTicket({ sub: 'x1' }, SECRET) }), /\[ticket\]/);
  memoryStore2.locks.set('lk', Date.now() + 300_000);
  await assert.rejects(joinQ('lk', 'doi_hang'), /\[locked\]/);
  await a.room.leave();
  // hủy rồi vào lại bằng vé mới
  await sleep(50);
  const b = await joinQ('dup', 'doi_hang');
  await until(() => got(b, 'queued'));
  await b.room.leave();
});

test('không tạo được phòng trận: mọi người nhận match-failed và vào hàng lại được ngay; người hủy giữa chừng không nhận trận', { timeout: 30_000 }, async () => {
  queue2.createMatchRoom = async () => { throw new Error('giả lỗi'); };
  const ps = [];
  for (const u of ['f1', 'f2', 'f3', 'f4']) ps.push(await joinQ(u, 'doi_thuong'));
  await until(() => ps.every((p) => got(p, 'queued')));
  await runQueue2();
  await until(() => ps.every((p) => got(p, 'match-failed')), 5000);
  assert.equal(queue2.q.size, 0);
  const again = await joinQ('f1', 'doi_thuong');
  await until(() => got(again, 'queued'));
  await again.room.leave();
  // phản hồi muộn: tạo phòng chậm, một người hủy trong lúc đó
  queue2.createMatchRoom = async (id) => { await sleep(300); return matchMaker.createRoom('pik_doi_tran', { matchId: id }); };
  const qs = [];
  for (const u of ['g1', 'g2', 'g3', 'g4']) qs.push(await joinQ(u, 'doi_thuong'));
  await until(() => qs.every((p) => got(p, 'queued')));
  const run = runQueue2();
  await sleep(50);
  await qs[0].room.leave();
  await run;
  await until(() => qs.slice(1).every((p) => got(p, 'matched')), 5000);
  assert.ok(!got(qs[0], 'matched'));
  for (const p of qs.slice(1)) await p.room.leave().catch(() => {});
});

test('chờ lâu: hai người lẻ có bot, chia hai đội, báo BOT và không tính MMR trước trận', { timeout: 30_000 }, async () => {
  let fake = 1000;
  queue2.now = () => fake;
  const a = await joinQ('l1', 'doi_hang');
  const b = await joinQ('l2', 'doi_hang');
  await until(() => got(a, 'queued') && got(b, 'queued'));
  fake += 20;
  await runQueue2();
  await until(() => got(a, 'matched') && got(b, 'matched'), 5000);
  const m = got(a, 'matched');
  assert.equal(m.kind, 'hang_bot');
  assert.equal(m.bots, 2);
  assert.equal(m.mmrCounted, false);
  assert.ok(m.seats.filter((s) => s.bot).every((s) => s.name.startsWith('BOT')));
  const teams = ['l1', 'l2'].map((u) => m.seats.find((s) => s.name === u).seat[0]);
  assert.notEqual(teams[0], teams[1], 'hai người lẻ chia hai đội');
  await a.room.leave(); await b.room.leave();
});

async function party(uid, mode = 'doi_hang', roomId) {
  const opts = { ticket: tk(uid, mode), name: uid };
  const room = roomId ? await new Client(url).joinById(roomId, opts) : await new Client(url).create('pik_doi_nhom', opts);
  const p = { room, msgs: [] };
  for (const t of ['party', 'queued', 'waiting', 'matched', 'match-failed', 'reject', 'party-need-ticket']) room.onMessage(t, (m) => p.msgs.push({ type: t, ...m }));
  return p;
}
const last = (p, t) => p.msgs.filter((m) => m.type === t).at(-1);
/** Đồng đội bấm Sẵn sàng (chủ nhóm luôn sẵn sàng), chờ chủ nhóm thấy đủ người sẵn sàng. */
async function allReady(lead, ...mates) {
  for (const m of mates) m.room.send('ready', { ready: true });
  await until(() => last(lead, 'party')?.members.length === mates.length + 1 && last(lead, 'party').members.every((x) => x.ready));
}

test('mời bạn: cặp tự lập luôn cùng đội khi gặp hai người lẻ; người thứ ba có vé sai chế độ được yêu cầu lấy vé mới', { timeout: 30_000 }, async () => {
  const lead = await party('pa');
  const fr = await party('pb', 'doi_hang', lead.room.roomId);
  await until(() => last(lead, 'party')?.members.length === 2);
  assert.equal(last(fr, 'party').you, 1);
  await allReady(lead, fr);
  const s1 = await joinQ('so1', 'doi_hang');
  const s2 = await joinQ('so2', 'doi_hang');
  lead.room.send('find', {});
  await until(() => got(lead, 'queued') && got(fr, 'queued'));
  await runQueue2();
  await until(() => got(lead, 'matched') && got(fr, 'matched') && got(s1, 'matched'), 5000);
  const m = got(lead, 'matched');
  const seatOf = (u) => m.seats.find((s) => s.name === u);
  assert.equal(seatOf('pa').seat[0], seatOf('pb').seat[0], 'cặp tự lập cùng đội');
  assert.equal(seatOf('pa').party, lead.room.roomId);
  assert.equal(seatOf('so1').party, null);
  await s1.room.leave(); await s2.room.leave();
  // vé sai chế độ
  const l2 = await party('qa', 'doi_hang');
  const f2 = await party('qb', 'doi_thuong', l2.room.roomId);
  await until(() => last(l2, 'party')?.members.length === 2);
  await until(() => f2.msgs.some((x) => x.type === 'party-need-ticket'));
  f2.room.send('ready', { ready: true });
  await until(() => last(l2, 'party')?.members[1].ready);
  l2.room.send('find', {});
  await until(() => f2.msgs.some((x) => x.type === 'party-need-ticket'));
  f2.room.send('ticket', { ticket: tk('qb', 'doi_hang') });
  await until(() => last(l2, 'party')?.members.every((x) => x.ticketOk));
  await l2.room.leave(); await f2.room.leave();
});

test('phòng bạn bè: chọn luật Chuẩn, ba người chọn đội, bot lấp chỗ, không tính MMR', { timeout: 30_000 }, async () => {
  const a = await party('fa', 'doi_ban');
  const b = await party('fb', 'doi_ban', a.room.roomId);
  const c = await party('fc', 'doi_ban', a.room.roomId);
  await until(() => last(a, 'party')?.members.length === 3);
  a.room.send('mode', { mode: 'doi_ban', rules: 'std' });
  c.room.send('team', { team: 1 });
  await until(() => last(a, 'party')?.members[2].team === 1 && last(a, 'party').rules === 'std');
  await allReady(a, b, c);
  a.room.send('find', {});
  await until(() => [a, b, c].every((p) => got(p, 'matched')), 5000);
  const m = got(c, 'matched');
  assert.deepEqual([m.kind, m.rules, m.bots, m.mmrCounted], ['ban', 'std', 1, false]);
  assert.equal(m.mySeat[0], 'B');
  assert.equal(got(a, 'matched').mySeat[0], 'A');
});

// ---------- ba lỗi chặn gộp: hủy hoặc rời lúc máy chủ đang đọc MMR; nhóm 4 người đổi chế độ rồi quay lại ----------

/** Kho đọc MMR chậm: mỗi lần getMmr2 chờ tới khi gọi open(). Trả { calls, open, restore }. */
function slowMmr() {
  const def = queue2.store;
  let release; const gate = new Promise((r) => (release = r));
  const s = { calls: 0, open: () => release(), restore: () => { queue2.store = def; } };
  queue2.store = { lockedUntil: (u) => def.lockedUntil(u), getMmr2: async (u) => { s.calls++; await gate; return def.getMmr2(u); } };
  return s;
}
const inQueue = (...uids) => uids.filter((u) => queue2.q.hasUid(u));

test('chủ nhóm hủy tìm lúc máy chủ đang đọc MMR: nhóm không vào hàng chờ; bấm tìm lại thì vào được', { timeout: 30_000 }, async () => {
  const slow = slowMmr();
  const ps = [];
  try {
    const lead = await party('ca'); ps.push(lead);
    const fr = await party('cb', 'doi_hang', lead.room.roomId); ps.push(fr);
    await allReady(lead, fr);
    lead.room.send('find', {});
    await until(() => slow.calls === 2);
    lead.room.send('cancel', {});
    await sleep(100);
    slow.open();
    await sleep(200);
    assert.deepEqual(inQueue('ca', 'cb'), [], 'đã hủy thì không ai vào hàng chờ');
    assert.ok(!got(lead, 'queued') && !got(fr, 'queued'), 'không ai nhận queued');
    assert.equal(last(lead, 'party').queued, false);
    // nhóm vẫn dùng được: tìm lại thì vào hàng
    lead.room.send('find', {});
    await until(() => got(lead, 'queued') && got(fr, 'queued'));
    assert.deepEqual(inQueue('ca', 'cb'), ['ca', 'cb']);
  } finally {
    slow.open(); slow.restore();
    for (const p of ps) await p.room.leave().catch(() => {});
  }
});

test('đồng đội rời nhóm lúc máy chủ đang đọc MMR: người đã rời không bị ghép, chủ nhóm không vào hàng với cặp cũ', { timeout: 30_000 }, async () => {
  const slow = slowMmr();
  const ps = [];
  try {
    const lead = await party('la'); ps.push(lead);
    const fr = await party('lb', 'doi_hang', lead.room.roomId); ps.push(fr);
    await allReady(lead, fr);
    lead.room.send('find', {});
    await until(() => slow.calls === 2);
    await fr.room.leave();
    await until(() => last(lead, 'party')?.members.length === 1);
    slow.open();
    await sleep(200);
    assert.deepEqual(inQueue('la', 'lb'), [], 'không ai vào hàng chờ bằng lần tìm cũ');
    assert.ok(!got(lead, 'queued'));
    // người đã rời tự vào hàng lẻ được, cùng hai người khác và chủ nhóm tìm lại: ghép trận chỉ có người đang có mặt
    const solo = [await joinQ('lb', 'doi_hang'), await joinQ('lc', 'doi_hang'), await joinQ('ld', 'doi_hang')];
    ps.push(...solo);
    lead.room.send('find', {});
    await until(() => got(lead, 'queued') && solo.every((p) => got(p, 'queued')));
    assert.equal(queue2.q.groups().find((g) => g.id === lead.room.roomId).members.length, 1, 'nhóm vào hàng chỉ còn chủ nhóm');
    await runQueue2();
    await until(() => got(lead, 'matched') && solo.every((p) => got(p, 'matched')), 5000);
    const names = got(lead, 'matched').seats.map((s) => s.name);
    assert.deepEqual(names.filter((n) => n === 'lb'), ['lb'], 'lb chỉ có một ghế (của chính mình ở hàng lẻ)');
    assert.equal(got(lead, 'matched').bots, 0);
  } finally {
    slow.open(); slow.restore();
    for (const p of ps) await p.room.leave().catch(() => {});
  }
});

test('nhóm 4 người: phòng bạn bè, chuyển sang xếp hạng rồi quay lại: mỗi đội 2 người, cả 4 nhận trận', { timeout: 30_000 }, async () => {
  const ps = [];
  try {
    const a = await party('ga', 'doi_ban'); ps.push(a);
    for (const u of ['gb', 'gc', 'gd']) ps.push(await party(u, 'doi_ban', a.room.roomId));
    await until(() => last(a, 'party')?.members.length === 4);
    assert.deepEqual(last(a, 'party').members.map((m) => m.team), [0, 0, 1, 1]);
    a.room.send('mode', { mode: 'doi_hang' });
    await until(() => last(a, 'party')?.mode === 'doi_hang');
    assert.deepEqual(last(a, 'party').members.map((m) => m.team), [0, 0, 0, 0], 'xếp hạng: một đội');
    a.room.send('mode', { mode: 'doi_ban' });
    await until(() => last(a, 'party')?.mode === 'doi_ban');
    const teams = last(a, 'party').members.map((m) => m.team);
    assert.deepEqual([teams.filter((t) => t === 0).length, teams.filter((t) => t === 1).length], [2, 2], 'quay lại phòng bạn bè: mỗi đội 2 người');
    await allReady(a, ...ps.slice(1));
    a.room.send('find', {});
    await until(() => ps.every((p) => got(p, 'matched')), 5000);
    const ms = ps.map((p) => got(p, 'matched'));
    assert.ok(ms.every((m) => m.reservation), 'cả 4 người đều có chỗ giữ');
    assert.deepEqual(ms.map((m) => m.mySeat).sort(), ['A1', 'A2', 'B1', 'B2']);
    assert.equal(ms[0].bots, 0);
  } finally {
    for (const p of ps) await p.room.leave().catch(() => {});
  }
});

// ---------- nhóm hai người: mã mời, sẵn sàng, trưởng nhóm, rớt mạng (PR nhóm bạn) ----------

test('nhóm: mã 6 ký tự dễ đọc, đủ 2 người thì người thứ ba bị từ chối, mã sai hoặc nhóm đã hủy báo lỗi', { timeout: 30_000 }, async () => {
  const ps = [];
  try {
    const a = await party('na'); ps.push(a);
    assert.match(a.room.roomId, /^[A-HJKMNP-Z2-9]{6}$/);
    await until(() => last(a, 'party'));
    assert.equal(last(a, 'party').code, a.room.roomId);
    assert.equal(last(a, 'party').max, 2);
    const b = await party('nb', 'doi_hang', a.room.roomId); ps.push(b);
    await assert.rejects(party('nc', 'doi_hang', a.room.roomId), /party-full/);
    await assert.rejects(party('nd', 'doi_hang', 'ZZZZZZ'), (e) => !!e);
    // hủy nhóm: cả hai bị đóng 4008, mã không vào được nữa
    const codes = [];
    a.room.onLeave((c) => codes.push(c)); b.room.onLeave((c) => codes.push(c));
    a.room.send('disband', {});
    await until(() => codes.length === 2);
    assert.deepEqual(codes, [4008, 4008]);
    await assert.rejects(party('ne', 'doi_hang', a.room.roomId), (e) => !!e);
    // tài khoản đã được trả: vào hàng lẻ được ngay
    const q = await joinQ('na', 'doi_hang'); ps.push(q);
    await until(() => got(q, 'queued'));
  } finally { for (const p of ps) await p.room.leave().catch(() => {}); }
});

test('nhóm: đồng đội chưa sẵn sàng thì không tìm được; MMR từng người và cờ chênh 400 hiện trước khi tìm', { timeout: 30_000 }, async () => {
  const ps = [];
  try {
    memoryStore2.mmr.set('ra', 1000); memoryStore2.mmr.set('rb', 1450);
    const a = await party('ra'); ps.push(a);
    const b = await party('rb', 'doi_hang', a.room.roomId); ps.push(b);
    await until(() => last(a, 'party')?.members.length === 2);
    await until(() => last(a, 'party').members.every((m) => m.mmr != null));
    const p = last(a, 'party');
    assert.deepEqual(p.members.map((m) => [m.mmr, m.ready, m.conn]), [[1000, true, 'on'], [1450, false, 'on']]);
    assert.equal(p.gap, true, 'xếp hạng: chênh 450 > 400');
    a.room.send('find', {});
    await until(() => a.msgs.some((x) => String(x.reason).includes('not-ready')));
    b.room.send('ready', { ready: true });
    await until(() => last(a, 'party').members[1].ready);
    a.room.send('find', {});
    await until(() => a.msgs.some((x) => String(x.reason).includes('pair-gap')));
    assert.deepEqual(inQueue('ra', 'rb'), []);
    // đổi sang thường: đồng đội phải sẵn sàng lại và lấy vé mới; không còn cờ chênh
    a.room.send('mode', { mode: 'doi_thuong' });
    await until(() => last(a, 'party')?.mode === 'doi_thuong');
    assert.equal(last(a, 'party').gap, false);
    assert.equal(last(a, 'party').members[1].ready, false);
    await until(() => got(a, 'party-need-ticket') && got(b, 'party-need-ticket'));
    a.room.send('ticket', { ticket: tk('ra', 'doi_thuong') });
    b.room.send('ticket', { ticket: tk('rb', 'doi_thuong') });
    b.room.send('ready', { ready: true });
    await until(() => last(a, 'party').members.every((m) => m.ticketOk && m.ready));
    a.room.send('find', {});
    await until(() => got(a, 'queued') && got(b, 'queued'));
    assert.deepEqual(inQueue('ra', 'rb'), ['ra', 'rb']);
  } finally { for (const p of ps) await p.room.leave().catch(() => {}); }
});

test('nhóm: chuyển trưởng nhóm; trưởng nhóm rời thì người còn lại làm trưởng nhóm và tìm trận được', { timeout: 30_000 }, async () => {
  const ps = [];
  try {
    const a = await party('ta'); ps.push(a);
    const b = await party('tb', 'doi_hang', a.room.roomId); ps.push(b);
    await allReady(a, b);
    b.room.send('lead', { slot: 0 }); // không phải trưởng nhóm: bỏ qua
    a.room.send('lead', { slot: 1 });
    await until(() => last(b, 'party')?.you === 0);
    assert.equal(last(a, 'party').you, 1);
    assert.equal(last(a, 'party').members[1].ready, false, 'đổi trưởng nhóm: người kia xác nhận lại');
    await a.room.leave();
    await until(() => last(b, 'party')?.members.length === 1);
    assert.equal(last(b, 'party').you, 0);
    b.room.send('find', {});
    await until(() => got(b, 'queued'));
  } finally { for (const p of ps) await p.room.leave().catch(() => {}); }
});

test('nhóm: rớt mạng lúc đang tìm thì dừng tìm; trưởng nhóm rớt thì chuyển quyền; vào lại kịp giữ chỗ, quá hạn thì rời nhóm', { timeout: 30_000 }, async () => {
  const ps = [];
  const old = queue2.partyRejoinS;
  queue2.partyRejoinS = 1;
  try {
    const a = await party('da'); ps.push(a);
    const b = await party('db', 'doi_hang', a.room.roomId); ps.push(b);
    await allReady(a, b);
    a.room.send('find', {});
    await until(() => got(a, 'queued') && got(b, 'queued'));
    // trưởng nhóm rớt (mất kết nối, không chủ động rời)
    const tokenA = a.room.reconnectionToken;
    a.room.connection.close(4999);
    await until(() => last(b, 'party')?.you === 0 && last(b, 'party').members[1]?.conn === 'off');
    assert.equal(last(b, 'party').queued, false, 'đang tìm thì dừng');
    assert.deepEqual(inQueue('da', 'db'), []);
    // vào lại kịp
    const back = await new Client(url).reconnect(tokenA);
    const a2 = { room: back, msgs: [] };
    for (const t of ['party', 'reject']) back.onMessage(t, (m) => a2.msgs.push({ type: t, ...m }));
    ps.push(a2);
    await until(() => last(b, 'party')?.members[1]?.conn === 'on');
    assert.equal(last(a2, 'party')?.you, 1, 'về lại làm thành viên');
    // đồng đội rớt quá hạn: rời nhóm, tài khoản được trả
    a2.room.connection.close(4999);
    await until(() => last(b, 'party')?.members[1]?.conn === 'off');
    await until(() => last(b, 'party')?.members.length === 1, 4000);
    const q = await joinQ('da', 'doi_hang'); ps.push(q);
    await until(() => got(q, 'queued'));
  } finally {
    queue2.partyRejoinS = old;
    for (const p of ps) await p.room.leave().catch(() => {});
  }
});

test('nhóm ghép thành công: hai người cùng đội trên trận, vào được bằng chỗ đã giữ, đúng ghế của mình', { timeout: 30_000 }, async () => {
  const ps = [];
  try {
    const a = await party('ma'); ps.push(a);
    const b = await party('mb', 'doi_hang', a.room.roomId); ps.push(b);
    await allReady(a, b);
    ps.push(await joinQ('mc', 'doi_hang'), await joinQ('md', 'doi_hang'));
    a.room.send('find', {});
    await until(() => got(a, 'queued') && got(b, 'queued'));
    await runQueue2();
    await until(() => got(a, 'matched') && got(b, 'matched'), 5000);
    const [ma, mb] = [got(a, 'matched'), got(b, 'matched')];
    assert.equal(ma.mySeat[0], mb.mySeat[0], 'cùng đội');
    assert.notEqual(ma.mySeat, mb.mySeat);
    for (const [p, m] of [[a, ma], [b, mb]]) {
      const r = await new Client(url).consumeSeatReservation(m.reservation);
      const w = await new Promise((res) => r.onMessage('welcome', res));
      assert.equal(w.mySeat, m.mySeat);
      ps.push({ room: r });
    }
  } finally { for (const p of ps) await p.room.leave().catch(() => {}); }
});

test('nhóm tìm trận khi không có ai ở hàng chờ lẻ: phòng nhóm tự chạy nhịp ghép, có BOT sau khi chờ, cả hai nhận trận cùng đội', { timeout: 30_000 }, async () => {
  const ps = [];
  const old = { ...queue2.q.o };
  try {
    resetQueue2({ botPlan: [[0.5, 2]] });
    const a = await party('na', 'doi_thuong'); ps.push(a);
    const b = await party('nb', 'doi_thuong', a.room.roomId); ps.push(b);
    await allReady(a, b);
    a.room.send('find', {});
    await until(() => got(a, 'matched') && got(b, 'matched'), 8000);
    const [ma, mb] = [got(a, 'matched'), got(b, 'matched')];
    assert.equal(ma.mySeat[0], mb.mySeat[0], 'cùng đội');
    assert.equal(ma.bots, 2);
  } finally {
    resetQueue2(old);
    for (const p of ps) await p.room.leave().catch(() => {});
  }
});
