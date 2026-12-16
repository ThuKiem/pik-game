// Phòng riêng 2v2 pik_doi_phong (PR phòng riêng). Xem docs/danh-doi-2v2.md mục 6a.
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { Client } from '@colyseus/sdk';
import { startServer, matchMaker } from './server-under-test.mjs';
import { queue2, resetQueue2, privateRoom, signTicket, doubles } from '../src/index.ts';
import { until as until0, sleep, closeServer } from './helpers.mjs';
const until = async (c, ms) => { try { await until0(c, ms); } catch (e) { throw new Error('hết giờ chờ: ' + c.toString().slice(0, 120)); } };

const SECRET = 'y'.repeat(40);
let srv, url;
before(async () => {
  srv = await startServer({ port: 0, doubles: true, ticketSecret: SECRET });
  url = `http://localhost:${srv.port}`;
});
after(async () => { await closeServer(srv); });
beforeEach(() => {
  resetQueue2();
  queue2.createMatchRoom = (id) => matchMaker.createRoom('pik_doi_tran', { matchId: id });
});

const tk = (uid, mode = 'doi_ban') => signTicket({ sub: uid, mode }, SECRET);
const TYPES = ['room', 'matched', 'match-failed', 'reject', 'cancel'];
async function room(uid, code) {
  const opts = { ticket: tk(uid), name: uid, char: 'kens' };
  const r = code ? await new Client(url).joinById(code, opts) : await new Client(url).create('pik_doi_phong', opts);
  const p = { room: r, msgs: [], uid, closed: null };
  for (const t of TYPES) r.onMessage(t, (m) => p.msgs.push({ ...m, of: m?.type, type: t }));
  r.onLeave((c) => { p.closed = c; });
  return p;
}
const last = (p, t) => p.msgs.filter((m) => m.type === t).at(-1);
const view = (p) => last(p, 'room');
const kinds = (p) => view(p)?.slots.map((s) => (s.kind === 'human' ? s.name : s.kind));
const rejected = (p, code) => p.msgs.some((m) => m.type === 'reject' && String(m.reason).includes(code));
async function leaveAll(ps) { for (const p of ps) await p.room.leave().catch(() => {}); }

test('phòng riêng: mã 6 ký tự, vào bằng mã, 4 ô hai đội, đổi ô, chủ phòng thêm và bỏ BOT, chọn độ khó và luật; người thứ 5 bị từ chối', { timeout: 30_000 }, async () => {
  const ps = [];
  try {
    const a = await room('pa'); ps.push(a);
    assert.match(a.room.roomId, /^[A-HJKMNP-Z2-9]{6}$/);
    const b = await room('pb', a.room.roomId); ps.push(b);
    await until(() => kinds(a)?.join() === 'pa,pb,empty,empty');
    assert.equal(view(b).you, 1);
    assert.equal(view(b).host, 0);
    // đổi sang đội B
    b.room.send('seat', { slot: 3 });
    await until(() => kinds(a)?.join() === 'pa,empty,empty,pb');
    // không phải chủ phòng: không thêm BOT
    b.room.send('bot', { slot: 1 });
    await sleep(150);
    assert.equal(kinds(a).join(), 'pa,empty,empty,pb');
    a.room.send('bot', { slot: 1 });
    a.room.send('bot', { slot: 2 });
    await until(() => kinds(a)?.join() === 'pa,bot,bot,pb');
    a.room.send('bot', { slot: 2, on: false });
    await until(() => kinds(a)?.join() === 'pa,bot,empty,pb');
    // độ khó vượt trần máy chủ bị bỏ qua
    a.room.send('level', { level: 'pro' });
    a.room.send('level', { level: 'easy' });
    await until(() => view(a)?.level === 'easy');
    assert.equal(view(a).maxLevel, doubles.maxBot);
    // đổi luật: người khác phải sẵn sàng lại
    b.room.send('ready', { ready: true });
    await until(() => view(a)?.slots[3].ready === true);
    a.room.send('rules', { rules: 'std' });
    await until(() => view(a)?.rules === 'std' && view(a).slots[3].ready === false);
    // đủ người: người vào sau thay một BOT; người thứ 5 bị từ chối
    const c = await room('pc', a.room.roomId); ps.push(c);
    await until(() => kinds(a)?.join() === 'pa,bot,pc,pb');
    const d = await room('pd', a.room.roomId); ps.push(d);
    await until(() => kinds(a)?.join() === 'pa,pd,pc,pb');
    await assert.rejects(room('pe', a.room.roomId), /room-full|locked|full/);
  } finally { await leaveAll(ps); }
});

test('phòng riêng: chặn bắt đầu khi còn chỗ trống, chưa sẵn sàng; bắt đầu thì trận loại ban, đúng luật, đúng ghế, không MMR; về phòng rồi đấu lại cùng mã', { timeout: 30_000 }, async () => {
  const ps = [];
  try {
    const a = await room('sa'); ps.push(a);
    const b = await room('sb', a.room.roomId); ps.push(b);
    await until(() => view(a)?.slots[1].kind === 'human');
    b.room.send('seat', { slot: 2 });
    a.room.send('rules', { rules: 'std' });
    await until(() => view(a)?.slots[2].kind === 'human' && view(a).rules === 'std');
    a.room.send('start');
    await until(() => rejected(a, 'slots'));
    a.room.send('fill');
    await until(() => kinds(a)?.join() === 'sa,bot,sb,bot');
    assert.match(view(a).blocker, /not-ready/);
    a.room.send('start');
    await until(() => rejected(a, 'not-ready'));
    b.room.send('ready', { ready: true });
    await until(() => view(a)?.blocker === '');
    a.room.send('start');
    await until(() => last(a, 'matched') && last(b, 'matched'), 5000);
    const [ma, mb] = [last(a, 'matched'), last(b, 'matched')];
    assert.deepEqual([ma.kind, ma.rules, ma.bots, ma.mmrCounted, ma.round], ['ban', 'std', 2, false, 1]);
    assert.equal(ma.mySeat, 'A1');
    assert.equal(mb.mySeat, 'B1');
    await until(() => view(a)?.phase === 'playing');
    // đang đấu: không ai vào phòng được
    await assert.rejects(room('sc', a.room.roomId), /room-busy|locked/);
    // vào trận bằng chỗ đã giữ
    const ra = await new Client(url).consumeSeatReservation(ma.reservation);
    const w = await new Promise((r) => ra.onMessage('welcome', r));
    assert.equal(w.mySeat, 'A1');
    ps.push({ room: ra });
    // về phòng: chủ phòng về, đồng đội về và muốn đấu lại
    a.room.send('back', {});
    await sleep(100);
    assert.equal(view(a).phase, 'playing', 'chờ người còn ở trận');
    assert.equal(view(a).slots[2].away, true);
    b.room.send('back', { again: true });
    await until(() => view(a)?.phase === 'lobby');
    assert.equal(view(a).slots[2].ready, true);
    assert.equal(view(a).code, a.room.roomId);
    a.room.send('start');
    await until(() => last(b, 'matched')?.round === 2, 5000);
  } finally { await leaveAll(ps); }
});

test('phòng riêng: phòng trận đóng thì mọi người tự về phòng', { timeout: 30_000 }, async () => {
  const ps = [];
  const old = privateRoom.watchMs;
  try {
    const a = await room('wa'); ps.push(a);
    a.room.send('fill');
    await until(() => kinds(a)?.join() === 'wa,bot,bot,bot');
    a.room.send('start');
    await until(() => last(a, 'matched'), 5000);
    await until(() => view(a)?.phase === 'playing');
    // đóng phòng trận (như khi trận xong 10 giây)
    const id = last(a, 'matched').reservation.roomId ?? last(a, 'matched').reservation.room?.roomId;
    await matchMaker.getLocalRoomById(id)?.disconnect();
    await until(() => view(a)?.phase === 'lobby', 6000);
  } finally { privateRoom.watchMs = old; await leaveAll(ps); }
});

test('phòng riêng: mời ra 4007, giao chủ phòng, chủ phòng rời thì người còn lại làm chủ; hủy phòng 4008 và trả tài khoản', { timeout: 30_000 }, async () => {
  const ps = [];
  try {
    const a = await room('ka'); ps.push(a);
    const b = await room('kb', a.room.roomId); ps.push(b);
    const c = await room('kc', a.room.roomId); ps.push(c);
    await until(() => view(a)?.slots[2].kind === 'human');
    a.room.send('kick', { slot: 2 });
    await until(() => c.closed === 4007);
    await until(() => view(a)?.slots[2].kind === 'empty');
    // tài khoản bị mời ra được vào lại phòng khác ngay
    const c2 = await room('kc'); ps.push(c2);
    await c2.room.leave();
    a.room.send('lead', { slot: 1 });
    await until(() => view(b)?.host === 1 && view(a).host === 1);
    await b.room.leave();
    await until(() => view(a)?.host === 0 && view(a).slots[1].kind === 'empty');
    const d = await room('kd', a.room.roomId); ps.push(d);
    await until(() => view(d));
    a.room.send('disband');
    await until(() => a.closed === 4008 && d.closed === 4008);
    const again = await room('ka'); ps.push(again);
  } finally { await leaveAll(ps); }
});

test('phòng riêng: rớt mạng thì giữ chỗ và đồng đội về chưa sẵn sàng; chủ phòng rớt vẫn giữ quyền; quá hạn thì rời phòng và chuyển quyền', { timeout: 30_000 }, async () => {
  const ps = [];
  const old = queue2.partyRejoinS;
  queue2.partyRejoinS = 1;
  try {
    const a = await room('da'); ps.push(a);
    const b = await room('db', a.room.roomId); ps.push(b);
    b.room.send('ready', { ready: true });
    await until(() => view(a)?.slots[1].ready === true);
    const tokenA = a.room.reconnectionToken;
    a.room.connection.close(4999);
    await until(() => view(b)?.slots[0].conn === 'off');
    assert.equal(view(b).host, 0, 'chủ phòng rớt mạng vẫn giữ quyền');
    assert.match(view(b).blocker, /^\[slots\]/);
    const back = await new Client(url).reconnect(tokenA);
    const a2 = { room: back, msgs: [] };
    for (const t of TYPES) back.onMessage(t, (m) => a2.msgs.push({ ...m, of: m?.type, type: t }));
    ps.push(a2);
    await until(() => view(b)?.slots[0].conn === 'on');
    assert.equal(view(b).host, 0, 'nối lại thì vẫn là chủ phòng');
    a2.room.connection.close(4999);
    await until(() => view(b)?.slots[0].kind === 'empty', 4000);
    assert.equal(view(b).host, 1, 'quá hạn thì quyền chủ phòng sang người đang có mặt');
    const free = await room('da'); ps.push(free);
  } finally { queue2.partyRejoinS = old; await leaveAll(ps); }
});

test('phòng riêng chỉ nhận vé doi_ban; một tài khoản không vừa ở phòng riêng vừa ở nhóm', { timeout: 30_000 }, async () => {
  const ps = [];
  try {
    await assert.rejects(new Client(url).create('pik_doi_phong', { ticket: tk('ta', 'doi_hang') }), /\[ticket\]/);
    const a = await room('ta'); ps.push(a);
    await assert.rejects(new Client(url).create('pik_doi_nhom', { ticket: tk('ta', 'doi_hang') }), /\[busy\]/);
    await assert.rejects(room('ta'), /\[busy\]/);
  } finally { await leaveAll(ps); }
});
