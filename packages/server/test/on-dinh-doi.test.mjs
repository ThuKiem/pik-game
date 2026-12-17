// Ổn định phòng chờ 2v2 (nhóm pik_doi_nhom, phòng riêng pik_doi_phong): giới hạn tin, hủy ở từng bước,
// rớt mạng nhiều người, và không còn sót phòng, chỗ giữ tài khoản, mã mời hay hàng chờ sau mọi tình huống.
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { Client } from '@colyseus/sdk';
import { startServer, matchMaker } from './server-under-test.mjs';
import { queue2, resetQueue2, signTicket, lobbyRate, lobbyLeftovers } from '../src/index.ts';
import { until as until0, sleep, closeServer } from './helpers.mjs';
const until = async (c, ms) => { try { await until0(c, ms); } catch { throw new Error('hết giờ chờ: ' + c.toString().slice(0, 120)); } };

const SECRET = 'z'.repeat(40);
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

const tk = (uid, mode) => signTicket({ sub: uid, mode }, SECRET);
const TYPES = ['party', 'room', 'queued', 'waiting', 'matched', 'match-failed', 'reject', 'cancel', 'party-need-ticket'];
async function open(kind, uid, code, mode = kind === 'pik_doi_phong' ? 'doi_ban' : 'doi_hang') {
  const opts = { ticket: tk(uid, mode), name: uid, char: 'kens' };
  const r = code ? await new Client(url).joinById(code, opts) : await new Client(url).create(kind, opts);
  const p = { room: r, msgs: [], closed: null };
  for (const t of TYPES) r.onMessage(t, (m) => p.msgs.push({ ...m, of: m?.type, type: t }));
  r.onLeave((c) => { p.closed = c; });
  return p;
}
const last = (p, t) => p.msgs.filter((m) => m.type === t).at(-1);
const limited = (p) => p.msgs.filter((m) => m.type === 'reject' && m.reason === 'rate-limit').length;
async function leaveAll(ps) { for (const p of ps) await p.room.leave().catch(() => {}); }
/** Phòng chờ còn mở (nhóm, phòng riêng, hàng chờ lẻ) theo matchMaker. */
async function lobbies() {
  const all = await matchMaker.query({});
  return all.filter((r) => ['pik_doi_nhom', 'pik_doi_phong', 'pik_doi_cho'].includes(r.name)).length;
}
/** Chờ tới khi không còn phòng chờ, chỗ giữ, mã hay hàng chờ (tối đa 8 giây); báo phần còn sót. */
async function clean() {
  let left;
  for (let i = 0; i < 80; i++) {
    left = { rooms: await lobbies(), ...lobbyLeftovers() };
    if (!left.rooms && !left.holders && !left.codes && !left.queued) return;
    await sleep(100);
  }
  assert.fail('còn sót sau 8 giây: ' + JSON.stringify(left));
}

test('gửi dồn ở nhóm và phòng riêng: tối đa 10 tin mỗi giây, phần dư bị bỏ, một lời báo mỗi giây; giây sau chạy lại', { timeout: 30_000 }, async () => {
  const ps = [];
  try {
    // nhóm: bạn bấm Sẵn sàng 40 lần liền; trạng thái cuối chỉ theo 10 tin đầu (số chẵn → chưa sẵn sàng)
    const a = await open('pik_doi_nhom', 'ra'); ps.push(a);
    const b = await open('pik_doi_nhom', 'rb', a.room.roomId); ps.push(b);
    await until(() => last(a, 'party')?.members.length === 2);
    for (let i = 0; i < 40; i++) b.room.send('ready', { ready: i % 2 === 0 });
    await sleep(400);
    assert.equal(limited(b), 1, 'một lời báo cho cả loạt gửi dồn');
    assert.equal(last(a, 'party').members[1].ready, false, '10 tin đầu: sẵn sàng rồi bỏ, 5 lần');
    await sleep(700);
    b.room.send('ready', { ready: true });
    await until(() => last(a, 'party').members[1].ready === true);

    // phòng riêng: chủ phòng bấm đổi luật 30 lần liền; tin thứ 11 trở đi bị bỏ
    const h = await open('pik_doi_phong', 'rc'); ps.push(h);
    await until(() => last(h, 'room'));
    for (let i = 0; i < 30; i++) h.room.send('rules', { rules: i % 2 ? 'fast' : 'std' });
    await sleep(400);
    assert.equal(limited(h), 1);
    assert.equal(last(h, 'room').rules, 'fast', 'tin thứ 10 (fast) là tin cuối được nhận');
    // người khác trong cùng phòng không bị ảnh hưởng
    const g = await open('pik_doi_phong', 'rd', h.room.roomId); ps.push(g);
    g.room.send('ready', { ready: true });
    await until(() => last(h, 'room').slots[1]?.ready === true);
    assert.equal(limited(g), 0);
  } finally { await leaveAll(ps); }
  await clean();
});

test('nhóm: hủy tìm ở mọi bước (vừa bấm, đang chờ, ngay trước khi ghép) không để sót ai ở hàng chờ', { timeout: 60_000 }, async () => {
  const ps = [];
  try {
    const a = await open('pik_doi_nhom', 'ca'); ps.push(a);
    const b = await open('pik_doi_nhom', 'cb', a.room.roomId); ps.push(b);
    b.room.send('ready', { ready: true });
    await until(() => last(a, 'party')?.members[1]?.ready === true);
    // 1) bấm tìm rồi hủy ngay (máy chủ còn đang đọc MMR)
    a.room.send('find', {}); a.room.send('cancel', {});
    await sleep(300);
    assert.equal(queue2.q.size, 0);
    assert.equal(last(a, 'party').queued, false);
    // 2) đã vào hàng chờ rồi hủy
    a.room.send('find', {});
    await until(() => last(a, 'party')?.queued === true);
    assert.equal(queue2.q.size, 1);
    a.room.send('cancel', {});
    await until(() => last(a, 'party')?.queued === false);
    assert.equal(queue2.q.size, 0);
    // 3) đang chờ thì đồng đội rời: dừng tìm, nhóm còn một người
    a.room.send('find', {});
    await until(() => last(a, 'party')?.queued === true);
    await b.room.leave();
    await until(() => last(a, 'party')?.members.length === 1 && last(a, 'party').queued === false);
    assert.equal(queue2.q.size, 0);
    // 4) tìm lại một mình rồi rời phòng khi đang chờ: hàng chờ trống, tài khoản được trả
    a.room.send('find', {});
    await until(() => last(a, 'party')?.queued === true);
    await a.room.leave();
  } finally { await leaveAll(ps); }
  await clean();
});

test('phòng riêng: ba người rớt cùng lúc rồi vào lại; một người không về thì quá hạn mới rời; phòng đóng hẳn khi hết người', { timeout: 60_000 }, async () => {
  const ps = [];
  const old = queue2.partyRejoinS;
  queue2.partyRejoinS = 1;
  try {
    const a = await open('pik_doi_phong', 'da'); ps.push(a);
    const others = [];
    for (const u of ['db', 'dc', 'dd']) { const p = await open('pik_doi_phong', u, a.room.roomId); ps.push(p); others.push(p); }
    await until(() => last(a, 'room')?.slots.every((s) => s.kind === 'human'));
    const tokens = others.map((p) => p.room.reconnectionToken);
    for (const p of others) p.room.connection.close(4999);
    await until(() => last(a, 'room').slots.filter((s) => s.conn === 'off').length === 3);
    assert.match(last(a, 'room').blocker, /^\[offline\]/);
    // hai người về kịp, người thứ ba không
    for (const t of tokens.slice(0, 2)) {
      const r = await new Client(url).reconnect(t);
      const p = { room: r, msgs: [] }; for (const k of TYPES) r.onMessage(k, (m) => p.msgs.push({ ...m, type: k })); ps.push(p);
    }
    await until(() => last(a, 'room').slots[3].kind === 'empty', 4000);
    assert.deepEqual(last(a, 'room').slots.map((s) => s.conn ?? s.kind), ['on', 'on', 'on', 'empty']);
    // người không về đã được trả tài khoản: vào phòng mới được ngay
    const back = await open('pik_doi_phong', 'dd'); ps.push(back);
  } finally { queue2.partyRejoinS = old; await leaveAll(ps); }
  await clean();
});

test('không sót gì sau một loạt tình huống: tạo, vào, mời ra, hủy, rời, rớt quá hạn, bắt đầu trận rồi hủy phòng', { timeout: 90_000 }, async () => {
  const old = queue2.partyRejoinS;
  queue2.partyRejoinS = 1;
  const ps = [];
  try {
    // nhóm: mời ra, hủy nhóm
    const a = await open('pik_doi_nhom', 'la'); ps.push(a);
    const b = await open('pik_doi_nhom', 'lb', a.room.roomId); ps.push(b);
    await until(() => last(a, 'party')?.members.length === 2);
    a.room.send('kick', { slot: 1 });
    await until(() => b.closed === 4007);
    a.room.send('disband', {});
    await until(() => a.closed === 4008);
    // nhóm: người duy nhất rớt mạng và không về
    const c = await open('pik_doi_nhom', 'lc'); ps.push(c);
    c.room.connection.close(4999);
    // phòng riêng: chủ phòng rời, người còn lại thành chủ rồi rời
    const d = await open('pik_doi_phong', 'ld'); ps.push(d);
    const e = await open('pik_doi_phong', 'le', d.room.roomId); ps.push(e);
    await until(() => last(e, 'room')?.slots[1]?.kind === 'human');
    await d.room.leave();
    await until(() => last(e, 'room')?.host === 1);
    await e.room.leave();
    // phòng riêng: bắt đầu trận với 2 BOT, rồi hủy phòng khi đang đấu
    const f = await open('pik_doi_phong', 'lf'); ps.push(f);
    const g = await open('pik_doi_phong', 'lg', f.room.roomId); ps.push(g);
    await until(() => last(f, 'room')?.slots[1]?.kind === 'human');
    f.room.send('fill', {}); g.room.send('ready', { ready: true });
    await until(() => last(f, 'room')?.blocker === '');
    f.room.send('start', {});
    await until(() => last(f, 'matched') && last(g, 'matched'));
    const rv = last(f, 'matched').reservation, matchId = rv.roomId ?? rv.room?.roomId;
    assert.ok(matchId, 'có mã phòng trận');
    f.room.send('disband', {});
    await until(() => f.closed === 4008 && g.closed === 4008);
    // trận đã tạo vẫn chạy riêng (người chơi chưa vào sân): đóng nó để kiểm phần phòng chờ
    await matchMaker.getLocalRoomById(matchId)?.disconnect();
  } finally { queue2.partyRejoinS = old; await leaveAll(ps); }
  await clean();
  assert.deepEqual(lobbyLeftovers(), { holders: 0, codes: 0, queued: 0 });
});
