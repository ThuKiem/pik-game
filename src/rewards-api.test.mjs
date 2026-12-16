import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRewardsClient, rewardMessage, timeLeft, passProgress, pendingCount, demoState, DAY } from '../site/rewards-api.mjs';

const T = 1797400000000;
const base = () => ({
  now: T, day: '2026-12-17', week: '2026-12-14', guest: false,
  quests: [
    { id: 'd_win_1', period: 'day', title: 'Thắng 1 trận', target: 1, progress: 1, done: true, claimed: false, stars: 20, xp: 100, endsAt: T + DAY / 2 },
    { id: 'd_play_3', period: 'day', title: 'Đánh hết 3 trận', target: 3, progress: 1, done: false, claimed: false, stars: 20, xp: 100, endsAt: T + DAY / 2 },
    { id: 'w_daily_5', period: 'week', title: 'Hoàn thành 5 Thử thách ngày', target: 5, progress: 5, done: true, claimed: false, stars: 150, xp: 300, endsAt: T + 3 * DAY },
  ],
  first_win: { day: '2026-12-17', stars: 20, won: true, claimed: false },
  starter: { claimed: 2, next: 3, can: true, nextAt: null, gifts: [] },
  pass: { season: 'S1', name: 'Mùa 1', xp: 1250, tier: 2, tiers: 30, tier_xp: 500, match_xp_today: 200, xp_day_cap: 600,
    rewards: [{ tier: 1, stars: 0, item: 'p1', unlocked: true, claimed: false }, { tier: 2, stars: 0, item: null, title: null, unlocked: true, claimed: false },
      { tier: 3, stars: 0, item: 'p3', unlocked: false, claimed: false }] },
  wallet: { stars: 340, rev: 9 }, inv_rev: 5,
});

test('Mã giao diện không gọi hàm chỉ dành cho máy chủ', () => {
  for (const f of ['../site/rewards-api.mjs', '../site/rewards/index.html']) {
    const src = fs.readFileSync(new URL(f, import.meta.url), 'utf8');
    for (const fn of ['pik_inventory_grant', 'pik_reward_pay', 'pik_pass_setup', 'pik_star_apply']) assert.equal(src.includes(fn), false, f + ' gọi ' + fn);
  }
});

test('loadState áp giờ máy chủ, ví và đếm phần thưởng chờ nhận', async () => {
  const wallets = [];
  const rw = createRewardsClient({ getUid: () => 'u1', nowFn: () => T + 5 * DAY, onWallet: (u, w) => wallets.push(w),
    rpc: async fn => { assert.equal(fn, 'pik_rewards_state'); return base(); } });
  await rw.loadState();
  assert.equal(rw.serverNow(), T);
  assert.deepEqual(wallets, [{ stars: 340, rev: 9 }]);
  // 2 nhiệm vụ xong + thắng đầu ngày + quà tân thủ + 1 bậc Pass có đồ (bậc 2 trống không tính)
  assert.equal(pendingCount(rw.state.data), 5);
  assert.equal(passProgress(rw.state.data.pass).into, 250);
  assert.equal(passProgress(rw.state.data.pass).pct, 50);
});

test('Phản hồi trạng thái cũ về muộn không lùi số dư hay trạng thái đã nhận', async () => {
  let n = 0, release;
  const rw = createRewardsClient({ getUid: () => 'u1', rpc: async (fn) => {
    if (fn === 'pik_rewards_state') {
      if (++n === 1) { await new Promise(r => { release = r; }); return { ...base(), wallet: { stars: 340, rev: 9 } }; }
      const s = base(); s.quests[0].claimed = true; s.wallet = { stars: 360, rev: 10 }; return s;
    }
  } });
  const slow = rw.loadState();
  await rw.loadState();
  release();
  assert.equal((await slow).stale, true);
  assert.equal(rw.state.data.quests[0].claimed, true);
  assert.equal(rw.state.walletRev, 10);
  assert.equal(rw.applyWallet('u1', { stars: 1, rev: 8 }), false);
});

test('Nhận thưởng: chỉ đánh dấu khi máy chủ trả ok, chặn bấm chồng, mất mạng bấm lại an toàn', async () => {
  const calls = [];
  let mode = 'net', release;
  const rw = createRewardsClient({ getUid: () => 'u1', rpc: async (fn, body) => {
    calls.push([fn, body]);
    if (fn === 'pik_rewards_state') return base();
    if (mode === 'net') { const e = new Error('Không có mạng'); e.net = true; throw e; }
    if (mode === 'slow') await new Promise(r => { release = r; });
    if (mode === 'no') return { ok: false, reason: 'not_done', progress: 1, target: 3, wallet: { stars: 340, rev: 9 }, inv_rev: 5 };
    return { ok: true, kind: 'quest', stars: 20, xp: 100, wallet: { stars: 360, rev: 10 }, inv_rev: 5, dup: mode === 'dup' };
  } });
  await rw.loadState();
  let r = await rw.claim('quest', 'd_win_1');
  assert.equal(r.ok, false); assert.equal(r.reason, 'network'); assert.equal(r.retryable, true);
  assert.equal(rw.state.data.quests[0].claimed, false);
  mode = 'slow';
  const p = rw.claim('quest', 'd_win_1');
  assert.equal((await rw.claim('first_win')).reason, 'busy');
  release();
  r = await p;
  assert.equal(r.ok, true);
  assert.equal(rw.state.data.quests[0].claimed, true);
  assert.equal(rw.state.walletRev, 10);
  mode = 'dup';
  assert.equal((await rw.claim('quest', 'd_win_1')).dup, true);
  mode = 'no';
  r = await rw.claim('quest', 'd_play_3');
  assert.equal(r.ok, false);
  assert.equal(rewardMessage(r), 'Chưa xong: 1/3.');
  assert.equal(rw.state.data.quests[1].claimed, false);
  assert.deepEqual(calls.filter(c => c[0] === 'pik_quest_claim').map(c => c[1]), Array(4).fill(null).map((_, i) => ({ p_quest: i < 3 ? 'd_win_1' : 'd_play_3' })));
});

test('Quà tân thủ và bậc Pass cập nhật tại chỗ; gọi đúng hàm và tham số', async () => {
  const calls = [];
  const rw = createRewardsClient({ getUid: () => 'u1', nowFn: () => T, rpc: async (fn, body) => {
    calls.push(fn);
    if (fn === 'pik_rewards_state') return base();
    if (fn === 'pik_starter_claim') return { ok: true, day: 3, item: 'tan-thu-vet-bong', wallet: { stars: 340, rev: 9 }, inv_rev: 6 };
    if (fn === 'pik_pass_claim') { assert.deepEqual(body, { p_tier: 1 }); return { ok: true, tier: 1, item: 'p1', wallet: { stars: 340, rev: 9 }, inv_rev: 7 }; }
  } });
  await rw.loadState();
  await rw.claim('starter');
  const s = rw.state.data.starter;
  assert.equal(s.claimed, 3); assert.equal(s.next, 4); assert.equal(s.can, false);
  assert.ok(s.nextAt > T && s.nextAt <= T + DAY);
  assert.equal(new Date(s.nextAt + 7 * 3600000).getUTCHours(), 0); // 0 giờ Việt Nam
  await rw.claim('pass', '1');
  assert.equal(rw.state.data.pass.rewards[0].claimed, true);
  assert.equal(rw.state.invRev, 7);
  assert.deepEqual(calls, ['pik_rewards_state', 'pik_starter_claim', 'pik_pass_claim']);
});

test('Đổi tài khoản giữa chừng: bỏ phản hồi của tài khoản cũ', async () => {
  let uid = 'u1', release;
  const rw = createRewardsClient({ getUid: () => uid, rpc: async fn => {
    if (fn === 'pik_rewards_state') return base();
    await new Promise(r => { release = r; });
    return { ok: true, wallet: { stars: 999, rev: 50 }, inv_rev: 9 };
  } });
  await rw.loadState();
  const p = rw.claim('first_win');
  uid = 'u2';
  release();
  assert.equal((await p).stale, true);
  assert.equal(rw.state.walletRev, 9);
});

test('Chưa đăng nhập: không gọi máy chủ, có bản xem trước', async () => {
  const rw = createRewardsClient({ getUid: () => null, rpc: async () => { throw new Error('không được gọi'); } });
  assert.equal((await rw.loadState()).guest, true);
  assert.equal((await rw.claim('starter')).reason, 'auth');
  const d = demoState(T);
  assert.equal(d.quests.filter(q => q.period === 'day').length, 3);
  assert.equal(d.quests.filter(q => q.period === 'week').length, 2);
  assert.equal(d.starter.gifts.length, 7);
  assert.equal(d.pass.rewards.length, 30);
  assert.equal(d.pass.rewards.reduce((a, r) => a + r.stars, 0), 500);
});

test('Câu chữ và đồng hồ', () => {
  assert.equal(rewardMessage({ reason: 'guest' }), 'Gắn email cho tài khoản để nhận Sao.');
  assert.equal(rewardMessage({ reason: 'tomorrow', next: 4 }), 'Quay lại ngày mai để nhận quà ngày 4.');
  assert.equal(rewardMessage({ reason: 'locked', xp: 1250, need: 1500 }), 'Còn 250 XP nữa.');
  assert.equal(timeLeft(T + 3 * DAY + 5, T), 'Còn 3 ngày');
  assert.equal(timeLeft(T + 5 * 3600000 + 12 * 60000, T), 'Còn 5 giờ 12 phút');
  assert.equal(timeLeft(T + 1000, T), 'Còn 1 phút');
  assert.equal(passProgress({ xp: 99999, tier_xp: 500, tiers: 30, rewards: [] }).max, true);
});
