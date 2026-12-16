// Máy khách phần thưởng Ngày 4: nhiệm vụ ngày/tuần, thắng đầu ngày, quà tân thủ 7 ngày, Pickle Pass.
// API: docs/nhiem-vu-pass.md (PR #92). Máy chủ tính tiến độ, quyết định nhận và trả Sao; máy khách chỉ hiển thị và bấm nhận.
// Không tự cộng Sao, không đánh dấu đã nhận trước khi máy chủ trả ok.

export const DAY = 86400000;
const VN = 7 * 3600000;

// Câu chữ cho phản hồi ok:false (gợi ý trong docs/nhiem-vu-pass.md).
export function rewardMessage(res) {
  const r = res && res.reason;
  if (r === 'guest') return 'Gắn email cho tài khoản để nhận Sao.';
  if (r === 'tomorrow') return 'Quay lại ngày mai để nhận quà ngày ' + (res.next || '') + '.';
  if (r === 'done') return 'Bạn đã nhận đủ 7 quà tân thủ.';
  if (r === 'locked') return 'Còn ' + Math.max(0, (+res.need || 0) - (+res.xp || 0)).toLocaleString('vi-VN') + ' XP nữa.';
  if (r === 'not_done') return 'Chưa xong: ' + (res.progress ?? 0) + '/' + (res.target ?? '?') + '.';
  if (r === 'not_today') return 'Nhiệm vụ này đã qua kỳ.';
  if (r === 'no_win') return 'Thắng một trận xếp hạng hoặc gặp bot hôm nay để nhận.';
  if (r === 'no_season') return 'Mùa Pass đã kết thúc.';
  if (r === 'busy') return 'Đang nhận phần thưởng trước…';
  if (r === 'auth') return 'Đăng nhập để nhận phần thưởng.';
  if (r === 'network') return 'Mất kết nối. Bấm lại để thử, không bị nhận hai lần.';
  return (res && res.message) || 'Chưa nhận được. Thử lại nhé.';
}

// "Còn 5 giờ 12 phút", "Còn 3 ngày".
export function timeLeft(endsAt, now) {
  const ms = Math.max(0, +endsAt - now);
  if (ms >= 2 * DAY) return 'Còn ' + Math.floor(ms / DAY) + ' ngày';
  const h = Math.floor(ms / 3600000), m = Math.floor(ms % 3600000 / 60000);
  return h ? 'Còn ' + h + ' giờ ' + m + ' phút' : 'Còn ' + Math.max(1, m) + ' phút';
}

// Pass: bậc hiện tại, XP trong bậc, phần trăm thanh.
export function passProgress(pass) {
  if (!pass) return null;
  const tierXp = Math.max(1, +pass.tier_xp || 500), tiers = +pass.tiers || 30, xp = Math.max(0, +pass.xp || 0);
  const tier = Math.min(tiers, Math.floor(xp / tierXp));
  const max = tier >= tiers;
  const into = max ? tierXp : xp - tier * tierXp;
  return { tier, tiers, max, into, tierXp, pct: Math.round(into / tierXp * 100),
    claimable: (pass.rewards || []).filter(r => r.unlocked && !r.claimed && (r.stars > 0 || r.item || r.title)).length };
}

// Số phần thưởng đang chờ nhận (cho chấm đỏ trên nút vào màn).
export function pendingCount(s) {
  if (!s) return 0;
  let n = (s.quests || []).filter(q => q.done && !q.claimed).length;
  if (s.first_win && s.first_win.won && !s.first_win.claimed) n++;
  if (s.starter && s.starter.can) n++;
  const p = passProgress(s.pass);
  return n + (p ? p.claimable : 0);
}

// Trạng thái mẫu khi chưa đăng nhập (xem trước giao diện, không bấm nhận được).
export function demoState(now = Date.now()) {
  const day = new Date(Math.floor((now + VN) / DAY) * DAY).toISOString().slice(0, 10);
  const dayStart = Math.floor((now + VN) / DAY) * DAY - VN;
  const dow = (new Date(dayStart + VN).getUTCDay() + 6) % 7;
  const weekEnd = dayStart + (7 - dow) * DAY;
  const q = (id, period, title, target, progress, claimed, stars, xp) => ({ id, period, title, target, progress,
    done: progress >= target, claimed, stars, xp, endsAt: period === 'day' ? dayStart + DAY : weekEnd });
  const names = ['Băng tay Tân thủ', 'Sticker Chào sân', 'Vệt Tân thủ', 'Mũ Tân thủ', 'Ăn mừng Đập tay', 'Giày Tân thủ', 'Bộ Tân thủ'];
  const groups = ['Phụ kiện', 'Sticker', 'Hiệu ứng', 'Phụ kiện', 'Động tác', 'Giày', 'Trang phục'];
  const rewards = Array.from({ length: 30 }, (_, i) => {
    const tier = i + 1;
    const stars = tier % 6 === 0 ? 100 : 0;
    const item = !stars && tier % 3 === 0 ? 'pass-mau-' + tier : null;
    return { tier, stars, item, name: item ? 'Đồ mùa bậc ' + tier : null, title: tier === 30 ? 'Vua Pickle' : null,
      unlocked: tier <= 7, claimed: tier <= 4 };
  });
  return {
    demo: true, now, day, guest: false,
    quests: [q('d_win_1', 'day', 'Thắng 1 trận', 1, 1, false, 20, 100), q('d_play_3', 'day', 'Đánh hết 3 trận', 3, 2, false, 20, 100),
      q('d_daily', 'day', 'Hoàn thành Thử thách ngày', 1, 1, true, 20, 100),
      q('w_win_15', 'week', 'Thắng 15 trận trong tuần', 15, 6, false, 150, 300), q('w_daily_5', 'week', 'Hoàn thành 5 Thử thách ngày', 5, 3, false, 150, 300)],
    first_win: { day, stars: 20, won: true, claimed: false },
    starter: { claimed: 2, next: 3, can: true, nextAt: null,
      gifts: names.map((name, i) => ({ day: i + 1, item: 'tan-thu-' + i, name, group: groups[i] })) },
    pass: { season: 'S1', name: 'Mùa 1', startsAt: now - 9 * DAY, endsAt: now + 26 * DAY, xp: 3700, tier: 7, tiers: 30, tier_xp: 500,
      match_xp_today: 250, xp_day_cap: 600, xp_win: 100, xp_play: 50, rewards },
    wallet: { stars: 0, rev: 0 }, inv_rev: 0,
  };
}

function nextVnMidnight(now) { return Math.floor((now + VN) / DAY) * DAY + DAY - VN; }

export function createRewardsClient(opts = {}) {
  const rpc = opts.rpc;
  const getUid = opts.getUid || (() => null);
  const onWallet = opts.onWallet || (() => {});
  const nowFn = opts.nowFn || (() => Date.now());
  const state = { uid: getUid(), data: null, loaded: false, clockOffset: 0, walletRev: null, invRev: null, claiming: null, seq: 0 };

  function ensureUid() {
    const uid = getUid();
    if (uid !== state.uid) Object.assign(state, { uid, data: null, loaded: false, clockOffset: 0, walletRev: null, invRev: null, claiming: null });
    return uid;
  }
  const serverNow = () => nowFn() + state.clockOffset;

  // Ví: chỉ nhận rev không cũ hơn số đang giữ. inv_rev giữ riêng như cửa hàng.
  function applyWallet(uid, wallet, invRev) {
    if (!uid || uid !== getUid() || !wallet) return false;
    const rev = Number.isFinite(+wallet.rev) ? +wallet.rev : null;
    if (state.walletRev != null && rev != null && rev < state.walletRev) return false;
    if (rev != null) state.walletRev = rev;
    if (Number.isFinite(+invRev) && (state.invRev == null || +invRev >= state.invRev)) state.invRev = +invRev;
    onWallet(uid, { stars: Math.max(0, +wallet.stars || 0), rev });
    return true;
  }

  async function loadState() {
    const uid = ensureUid();
    if (!uid || !rpc) { state.loaded = true; return { guest: true, state }; }
    const seq = ++state.seq;
    const r = await rpc('pik_rewards_state', {}, uid);
    if (uid !== getUid() || !r) return { stale: true, state };
    // Phản hồi gửi trước mà về sau (seq cũ) hoặc ví cũ hơn số đang giữ: bỏ, không lùi trạng thái đã nhận.
    if (seq !== state.seq) return { stale: true, state };
    const rev = r.wallet && Number.isFinite(+r.wallet.rev) ? +r.wallet.rev : null;
    if (state.walletRev != null && rev != null && rev < state.walletRev) return { stale: true, state };
    if (Number.isFinite(+r.now)) state.clockOffset = +r.now - nowFn();
    state.data = r;
    state.loaded = true;
    applyWallet(uid, r.wallet, r.inv_rev);
    return { ok: true, state };
  }

  // Cập nhật tại chỗ sau khi máy chủ trả ok, để nút đổi ngay; loadState sau đó lấy số chính xác.
  function markClaimed(kind, arg, r) {
    const d = state.data;
    if (!d) return;
    if (kind === 'quest') { const q = (d.quests || []).find(x => x.id === arg); if (q) q.claimed = true; }
    if (kind === 'first_win' && d.first_win) d.first_win.claimed = true;
    if (kind === 'starter' && d.starter) {
      const day = +r.day || (d.starter.claimed + 1);
      d.starter.claimed = Math.max(d.starter.claimed, day);
      d.starter.next = day < 7 ? day + 1 : null;
      d.starter.can = false;
      d.starter.nextAt = day < 7 ? nextVnMidnight(serverNow()) : null;
    }
    if (kind === 'pass' && d.pass) { const t = (d.pass.rewards || []).find(x => x.tier === +arg); if (t) t.claimed = true; }
  }

  const CALLS = {
    quest: id => ['pik_quest_claim', { p_quest: id }],
    first_win: () => ['pik_first_win_claim', {}],
    starter: () => ['pik_starter_claim', {}],
    pass: tier => ['pik_pass_claim', { p_tier: +tier }],
  };

  // Một lần nhận tại một thời điểm. Mất mạng thì bấm lại an toàn: máy chủ trả dup, không trả Sao hai lần.
  async function claim(kind, arg) {
    const uid = ensureUid();
    if (!CALLS[kind]) throw new RangeError('Loại thưởng không hợp lệ');
    if (!uid || !rpc) return { ok: false, reason: 'auth' };
    if (state.claiming) return { ok: false, reason: 'busy' };
    const [fn, body] = CALLS[kind](arg);
    state.claiming = kind + ':' + (arg ?? '');
    try {
      const r = await rpc(fn, body, uid);
      if (uid !== getUid()) return { ok: false, stale: true };
      if (r && r.wallet) applyWallet(uid, r.wallet, r.inv_rev);
      if (r && r.ok) markClaimed(kind, arg, r);
      return { ...(r || {}), ok: !!(r && r.ok) };
    } catch (err) {
      const retryable = !!(err && (err.net || !err.status || err.status >= 500));
      return { ok: false, reason: retryable ? 'network' : 'error', retryable, message: err && err.message };
    } finally {
      state.claiming = null;
    }
  }

  return { state, serverNow, loadState, claim, applyWallet };
}
