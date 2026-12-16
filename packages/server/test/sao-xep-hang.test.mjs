// Thưởng Sao cho trận xếp hạng và trận gặp bot (Ngày 3): luật trong rewards.ts và kho trong bộ nhớ.
// Cùng bảng số với supabase/test/mua-xep-hang.test.mjs (hàm SQL pik_match_star_rule phải ra đúng các số này).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MemoryStore, matchStarRule, applyMatchCap, vnDay, STAR_RULES, matchRecordOf } from '../src/index.ts';

const CASES = JSON.parse(readFileSync(new URL('../../../supabase/test/sao-tran-cases.json', import.meta.url), 'utf8'));

test('luật thưởng khớp bảng chung với SQL', () => {
  for (const [vsBot, bot, won, forfeit, duration, rallies, strokes, verified, played, pairToday, want, reason] of CASES.rule) {
    const got = matchStarRule({ vsBot, bot, won, forfeit, duration, rallies, strokes, verified, played, pairToday });
    assert.deepEqual(got, { want, reason }, JSON.stringify({ vsBot, bot, won, forfeit, duration, rallies, strokes, verified, played, pairToday }));
  }
  for (const [want, today, stars, capped] of CASES.cap) assert.deepEqual(applyMatchCap(want, today), { stars, capped });
});

test('ngày Việt Nam đổi lúc 17:00 UTC', () => {
  assert.equal(vnDay(Date.UTC(2026, 11, 16, 16, 59)), '2026-12-16');
  assert.equal(vnDay(Date.UTC(2026, 11, 16, 17, 0)), '2026-12-17');
});

let n = 0;
const rec = (over = {}) => ({
  matchId: 'm' + (++n), mode: 'ranked', roomId: 'r', players: [{ uid: 'a' }, { uid: 'b' }],
  winner: 0, score: [11, 5], forfeit: false, reason: '', duration: 120, rallies: 16, strokes: [12, 10], ...over,
});
const ready = (s, ...uids) => { for (const u of uids) Object.assign(s.account(u), { verified: true, aiMatches: 10 }); };

test('kho: thắng +20, thua đánh hết +8, ghi lại cùng mã trận không cộng thêm', async () => {
  const s = new MemoryStore(); ready(s, 'a', 'b');
  const r = rec();
  const o = await s.recordMatch(r);
  assert.deepEqual(o.players.map((p) => [p.stars, p.starsReason, p.tier]), [[20, 'win', 'Bronze'], [8, 'loss', 'Bronze']]);
  assert.deepEqual(o.players.map((p) => p.wallet), [{ stars: 20, rev: 1 }, { stars: 8, rev: 1 }]);
  const again = await Promise.all([s.recordMatch(r), s.recordMatch({ ...r, winner: 1 })]);
  for (const x of again) { assert.equal(x.dup, true); assert.deepEqual(x.players.map((p) => p.stars), [20, 8]); }
  assert.deepEqual([s.wallet('a').stars, s.wallet('b').stars], [20, 8]);
});

test('kho: bỏ trận 0 Sao, bên kia vẫn được thắng nếu trận đủ điều kiện; trận ngắn thì cả hai 0', async () => {
  const s = new MemoryStore(); ready(s, 'a', 'b');
  const o = await s.recordMatch(rec({ winner: 1, forfeit: true }));
  assert.deepEqual(o.players.map((p) => [p.stars, p.starsReason]), [[0, 'forfeit'], [20, 'win']]);
  const q = await s.recordMatch(rec({ winner: 1, forfeit: true, duration: 20, rallies: 2 }));
  assert.deepEqual(q.players.map((p) => [p.stars, p.starsReason]), [[0, 'forfeit'], [0, 'short']]);
});

test('kho: gặp bot thưởng như đấu AI, MMR không đổi, không cần xác minh', async () => {
  const s = new MemoryStore();
  const lv = { easy: 6, mid: 10, hard: 14, pro: 18 };
  for (const [bot, want] of Object.entries(lv)) {
    const o = await s.recordMatch(rec({ players: [{ bot }, { uid: 'g' }], winner: 1 }));
    const me = o.players[1];
    assert.deepEqual([me.stars, me.starsReason, me.delta], [want, 'win', 0]);
  }
  const l = await s.recordMatch(rec({ players: [{ uid: 'g' }, { bot: 'pro' }], winner: 1 }));
  assert.deepEqual([l.players[0].stars, l.players[0].starsReason], [STAR_RULES.botLoss, 'loss']);
  assert.equal(await s.getMmr('g'), 1000);
});

test('kho: chưa xác minh hoặc chưa đủ 10 trận thì xếp hạng 0 Sao, MMR vẫn tính', async () => {
  const s = new MemoryStore();
  Object.assign(s.account('a'), { verified: true, aiMatches: 9 });
  const o = await s.recordMatch(rec());
  assert.deepEqual(o.players.map((p) => p.starsReason), ['new_account', 'unverified']);
  assert.deepEqual(o.players.map((p) => p.delta), [16, -16]);
  // trận vừa rồi là trận thứ 10 của a: trận sau có thưởng
  const o2 = await s.recordMatch(rec());
  assert.deepEqual(o2.players.map((p) => p.stars), [20, 0]);
});

test('kho: cùng cặp từ trận thứ 4 trong ngày 0 Sao; sang ngày mới tính lại', async () => {
  const s = new MemoryStore(); ready(s, 'a', 'b');
  let t = Date.UTC(2026, 11, 16, 3); s.clock = () => t;
  const got = [];
  for (let i = 0; i < 5; i++) got.push((await s.recordMatch(rec({ players: i % 2 ? [{ uid: 'b' }, { uid: 'a' }] : [{ uid: 'a' }, { uid: 'b' }] }))).players.map((p) => p.stars).join('/'));
  assert.deepEqual(got, ['20/8', '20/8', '20/8', '0/0', '0/0']);
  t += 24 * 3600 * 1000;
  assert.deepEqual((await s.recordMatch(rec())).players.map((p) => p.stars), [20, 8]);
});

test('kho: trần 200 Sao từ trận mỗi ngày, lần cuối cộng phần còn lại', async () => {
  const s = new MemoryStore();
  let t = Date.UTC(2026, 11, 16, 3); s.clock = () => t;
  let last, prev;
  for (let i = 0; i < 13; i++) { prev = last; last = await s.recordMatch(rec({ players: [{ uid: 'c' }, { bot: 'pro' }] })); }
  assert.deepEqual([prev.players[0].stars, prev.players[0].starsWant], [2, 18], '11 × 18 = 198, trận thứ 12 chỉ còn 2');
  assert.equal(s.wallet('c').stars, 200);
  assert.deepEqual([last.players[0].stars, last.players[0].starsWant], [0, 18]);
  t += 24 * 3600 * 1000;
  last = await s.recordMatch(rec({ players: [{ uid: 'c' }, { bot: 'pro' }] }));
  assert.equal(last.players[0].stars, 18);
});

test('kho: đứng im (dưới 3 cú đánh trả) 0 Sao', async () => {
  const s = new MemoryStore(); ready(s, 'a', 'b');
  const o = await s.recordMatch(rec({ strokes: [2, 9] }));
  assert.deepEqual(o.players.map((p) => [p.stars, p.starsReason]), [[0, 'idle'], [8, 'loss']]);
});

// ---------- hồi quy theo review của Codex (PR #90) ----------

test('hồi quy: bỏ ngay 10 trận bot không mở được thưởng xếp hạng; trận ngắn hay đứng im cũng không tính', async () => {
  const s = new MemoryStore();
  for (const u of ['a', 'b']) s.account(u).verified = true;
  for (let i = 0; i < 10; i++) await s.recordMatch(rec({ players: [{ uid: 'a' }, { bot: 'easy' }], winner: 1, forfeit: true, duration: 5, rallies: 0, strokes: [0, 0] }));
  for (let i = 0; i < 4; i++) await s.recordMatch(rec({ players: [{ uid: 'a' }, { bot: 'easy' }], duration: 40 }));
  for (let i = 0; i < 4; i++) await s.recordMatch(rec({ players: [{ uid: 'a' }, { bot: 'easy' }], strokes: [1, 9] }));
  assert.equal(s.rating('a').botPlayed, 18);
  assert.equal(s.account('a').qualified, 0);
  Object.assign(s.account('b'), { aiMatches: 10 });
  let o = await s.recordMatch(rec());
  assert.deepEqual([o.players[0].stars, o.players[0].starsReason], [0, 'new_account']);
  // trận vừa rồi hợp lệ (đánh hết, đủ dài): tính là 1; thêm 9 trận bot hợp lệ là đủ 10
  for (let i = 0; i < 9; i++) await s.recordMatch(rec({ players: [{ uid: 'a' }, { bot: 'easy' }] }));
  o = await s.recordMatch(rec({ players: [{ uid: 'a' }, { uid: 'c' }] }));
  assert.deepEqual([o.players[0].stars, o.players[0].starsReason], [20, 'win']);
});

test('hồi quy: thời lượng 59,96 giây không làm tròn thành 60, trận không được thưởng', async () => {
  const s = new MemoryStore(); ready(s, 'a', 'b');
  const result = (duration) => ({ winner: 0, score: [11, 7], forfeit: false, reason: '', duration, points: Array(12).fill({}), strokes: [9, 9] });
  const seats = [{ uid: 'a', name: 'A' }, { uid: 'b', name: 'B' }];
  const r1 = matchRecordOf('dur-5996', 'phong', seats, result(59.96));
  assert.equal(r1.duration, 59.96);
  assert.deepEqual((await s.recordMatch(r1)).players.map((p) => p.starsReason), ['short', 'short']);
  const r2 = matchRecordOf('dur-6000', 'phong', seats, result(60));
  assert.deepEqual((await s.recordMatch(r2)).players.map((p) => p.stars), [20, 8]);
});
