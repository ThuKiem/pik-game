// Xếp hạng 1v1, phần không cần mạng: công thức MMR, bậc hạng, độ khó bot, hàng chờ (đồng hồ giả) và kho trong bộ nhớ.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { signTicket, verifyTicket, TicketLedger, TICKET_TTL } from '../src/ticket.ts';
import {
  RankedQueue, MemoryStore, rateMatch, eloGain, tierOf, botLevelFor, MMR_START,
} from '../src/index.ts';

// Cùng bảng số với supabase/test/xep-hang.test.mjs (hàm SQL phải ra đúng các số này).
export const ELO_CASES = [
  // [MMR người thắng, MMR người thua, MMR sau của người thắng, MMR sau của người thua]
  [1000, 1000, 1016, 984],
  [1200, 1000, 1208, 992],
  [1000, 1200, 1024, 1176],
  [1500, 900, 1501, 899],
  [900, 1500, 931, 1469],
  [1000, 10, 1001, 9],
  [1000, 0, 1001, 0],
];

test('MMR theo Elo, K = 32: thắng người mạnh hơn được nhiều hơn, không xuống dưới 0', () => {
  assert.equal(MMR_START, 1000);
  for (const [w, l, wa, la] of ELO_CASES) {
    const r = rateMatch(w, l);
    assert.deepEqual([r.winner.after, r.loser.after], [wa, la], `${w} thắng ${l}`);
    assert.equal(r.winner.delta, wa - w);
    assert.equal(r.loser.delta, la - l);
  }
  assert.ok(eloGain(2000, 0) >= 1, 'người thắng luôn được ít nhất 1');
});

test('bậc hạng và độ khó của bot theo MMR', () => {
  assert.equal(tierOf(1000), 'Bronze');
  assert.equal(tierOf(1100), 'Silver');
  assert.equal(tierOf(1399), 'Gold');
  assert.equal(tierOf(1700), 'Master');
  assert.equal(botLevelFor(1000), 'easy');
  assert.equal(botLevelFor(1100), 'mid');
  assert.equal(botLevelFor(1300), 'hard');
  assert.equal(botLevelFor(1600), 'pro');
});

test('hàng chờ: ghép ngay người gần MMR, chọn người gần nhất', () => {
  const q = new RankedQueue();
  q.join({ uid: 'a', name: 'A', mmr: 1000 }, 0);
  q.join({ uid: 'b', name: 'B', mmr: 1090 }, 0);
  q.join({ uid: 'c', name: 'C', mmr: 1020 }, 0);
  const out = q.tick(0);
  assert.equal(out.length, 1);
  assert.equal(out[0].kind, 'pair');
  assert.deepEqual([out[0].a.uid, out[0].b.uid].sort(), ['a', 'c']);
  assert.ok(q.has('b') && q.size === 1, 'người còn lại vẫn chờ');
  assert.deepEqual(q.tick(0), [], 'không ghép một người hai lần');
});

test('hàng chờ: chênh MMR lớn thì chờ, khoảng chấp nhận nới thêm 100 mỗi 10 giây', () => {
  const q = new RankedQueue({ botAfter: 1000 });
  q.join({ uid: 'a', name: 'A', mmr: 1000 }, 0);
  q.join({ uid: 'b', name: 'B', mmr: 1250 }, 0);
  assert.deepEqual(q.tick(9.9), []);
  assert.deepEqual(q.tick(19.9), [], 'sau 10 giây khoảng là ±200, chưa đủ 250');
  const out = q.tick(20);
  assert.equal(out.length, 1, 'sau 20 giây khoảng là ±300');
  // người mới vào thì khoảng của họ còn hẹp: cả hai bên phải cùng chấp nhận
  const q2 = new RankedQueue({ botAfter: 1000 });
  q2.join({ uid: 'a', name: 'A', mmr: 1000 }, 0);
  q2.join({ uid: 'b', name: 'B', mmr: 1250 }, 30);
  assert.deepEqual(q2.tick(30), []);
  assert.equal(q2.tick(50).length, 1);
});

test('hàng chờ: không có ai thì bot vào sau 25 giây; rời hàng chờ thì không được ghép', () => {
  const q = new RankedQueue();
  q.join({ uid: 'a', name: 'A', mmr: 1000 }, 0);
  q.join({ uid: 'z', name: 'Z', mmr: 2000 }, 5);
  assert.deepEqual(q.tick(24.9), []);
  const out = q.tick(25);
  assert.deepEqual(out.map((p) => [p.kind, p.a.uid]), [['bot', 'a']]);
  assert.ok(q.leave('z'));
  assert.deepEqual(q.tick(100), []);
  assert.equal(q.size, 0);
  assert.ok(q.join({ uid: 'a', name: 'A', mmr: 1000 }, 0));
  assert.equal(q.join({ uid: 'a', name: 'A', mmr: 1000 }, 3), false, 'vào lại khi đang chờ thì giữ chỗ cũ');
  assert.equal(q.entries()[0].since, 0);
});

const rec = (over = {}) => ({
  matchId: 'm1', mode: 'ranked', roomId: 'r', players: [{ uid: 'a' }, { uid: 'b' }],
  winner: 0, score: [11, 5], forfeit: false, reason: '', duration: 120, rallies: 16, ...over,
});

test('kho: một mã trận chỉ đổi MMR một lần, gọi lại trả kết quả cũ', async () => {
  const s = new MemoryStore();
  const o1 = await s.recordMatch(rec());
  assert.equal(o1.dup, false);
  assert.deepEqual(o1.players.map((p) => p.delta), [16, -16]);
  const all = await Promise.all([s.recordMatch(rec()), s.recordMatch(rec()), s.recordMatch(rec({ winner: 1 }))]);
  for (const o of all) { assert.equal(o.dup, true); assert.deepEqual(o.players.map((p) => p.delta), [16, -16]); }
  assert.equal(await s.getMmr('a'), 1016);
  assert.equal(await s.getMmr('b'), 984);
  assert.equal(s.rating('a').rankedPlayed, 1);
  assert.equal(s.matches.size, 1);
});

test('kho: trận có bot không đổi MMR, kể cả khi người chơi thua hay bỏ trận', async () => {
  const s = new MemoryStore();
  s.rating('a').mmr = 1300;
  for (const [i, over] of [{ winner: 0 }, { winner: 1 }, { winner: 1, forfeit: true }].entries()) {
    const o = await s.recordMatch(rec({ matchId: 'b' + i, players: [{ uid: 'a' }, { bot: 'hard' }], ...over }));
    assert.equal(o.vsBot, true);
    assert.deepEqual(o.players.map((p) => p.delta), [0, 0]);
    assert.equal(o.players[0].before, 1300);
    assert.equal(o.players[0].after, 1300);
  }
  assert.equal(await s.getMmr('a'), 1300);
  assert.equal(s.rating('a').rankedPlayed, 0);
  assert.equal(s.rating('a').botPlayed, 3);
});

// ---------- vé vào trận ----------

test('vé vào trận: ký và kiểm, sai chữ ký, hết hạn, lệch đồng hồ, dùng lại', () => {
  const K = 'k'.repeat(40), now = 2_000_000_000;
  const t = signTicket({ sub: 'u1' }, K, now);
  const c = verifyTicket(t, K, 'ranked', now + 1);
  assert.equal(c.sub, 'u1');
  assert.equal(c.exp - c.iat, TICKET_TTL);
  assert.throws(() => verifyTicket(t, 'x'.repeat(40), 'ranked', now), /chữ ký/);
  assert.throws(() => verifyTicket(t, K, 'casual', now), /chế độ/);
  assert.throws(() => verifyTicket(t, K, 'ranked', now + TICKET_TTL + 31), /hết hạn/);
  assert.doesNotThrow(() => verifyTicket(t, K, 'ranked', now + TICKET_TTL + 29), 'cho lệch đồng hồ 30 giây');
  assert.throws(() => verifyTicket(t, K, 'ranked', now - 31), /tương lai/);
  assert.throws(() => verifyTicket(signTicket({ sub: 'u1', exp: now + 3600 }, K, now), K, 'ranked', now), /thời hạn/);
  assert.throws(() => verifyTicket(signTicket({ sub: 'a b' }, K, now), K, 'ranked', now), /mã người chơi/);
  assert.throws(() => verifyTicket(null, K, 'ranked', now), /thiếu vé/);
  const L = new TicketLedger();
  assert.equal(L.use(c, now), true);
  assert.equal(L.use(c, now), false);
  assert.equal(L.use(verifyTicket(signTicket({ sub: 'u1' }, K, now), K, 'ranked', now), now), true);
  // hết hạn thì xóa khỏi sổ
  L.use(c, now + TICKET_TTL + 60);
  assert.ok(L.size <= 2);
});
