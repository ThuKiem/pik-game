// Kết nối Cửa hàng v.89 với API máy chủ (docs/cua-hang-may-chu.md).
// Máy chủ quyết định giá, thời hạn thuê, tiến độ sở hữu và số dư Sao.
// Không gọi pik_inventory_grant từ máy khách; không tự trừ Sao trước khi máy chủ xác nhận.

import { catalog as fallbackCatalog, dailyIds as fallbackDailyIds, DAY } from './shop-catalog.mjs';

export function makeBuyKey() {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID().replaceAll('-', '');
    }
  } catch {}
  return ('k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 14) + Math.random().toString(36).slice(2, 8)).slice(0, 32);
}

export function formatShopError(res, fmt = (n) => '★ ' + Number(n || 0).toLocaleString('vi-VN')) {
  const reason = res && res.reason;
  if (reason === 'short') return 'Còn thiếu ' + fmt(res.need) + '.';
  if (reason === 'owned') return 'Đã sở hữu vĩnh viễn.';
  if (reason === 'too_long') return 'Chỉ giữ tối đa 60 ngày, gia hạn sau nhé.';
  if (reason === 'price_changed') {
    const next = res.quote && Number.isFinite(+res.quote.cost) ? fmt(res.quote.cost) : 'mức mới';
    return 'Giá đã đổi thành ' + next + ', bấm lại để xác nhận mua.';
  }
  if (reason === 'season') return 'Món này đã hết mùa bán.';
  if (reason === 'closed') return 'Mùa này đã đóng.';
  if (reason === 'not_done') return 'Mới thắng ' + (res.progress || 0) + '/' + res.target + ' trận trong mùa.';
  if (reason === 'busy') return 'Đang xử lý giao dịch trước…';
  if (reason === 'auth') return 'Đăng nhập để thuê hoặc mua đồ trong cửa hàng.';
  return (res && res.message) || 'Không thể hoàn tất giao dịch. Thử lại nhé.';
}

export function entryStatus(entry, nowMs) {
  if (!entry) return { kind: 'none', label: '', warn: false, daysLeft: null, rentPaid: 0, left: null };
  const rentPaid = Math.max(0, +entry.rentPaid || 0);
  const left = entry.left != null ? Math.max(0, +entry.left) : null;
  if (entry.permanent) {
    return { kind: 'permanent', label: 'Vĩnh viễn', warn: false, daysLeft: null, rentPaid, left: 0 };
  }
  const expiresAt = entry.expiresAt != null ? +entry.expiresAt : null;
  const active = entry.active != null ? !!entry.active : (expiresAt != null && expiresAt > nowMs);
  if (active && expiresAt != null) {
    // Đồng hồ máy khách trễ hơn máy chủ vài phần giây: bớt một phút để vừa thuê 7 ngày không ghi thành 8 ngày.
    const daysLeft = Math.max(1, Math.ceil((expiresAt - nowMs - 60000) / DAY));
    return { kind: 'active', label: 'Còn ' + daysLeft + ' ngày', warn: daysLeft <= 3, daysLeft, rentPaid, left };
  }
  return { kind: 'expired', label: 'Đã hết hạn', warn: true, daysLeft: 0, rentPaid, left };
}

export function createShopClient(opts = {}) {
  const rpc = opts.rpc;
  const getUid = opts.getUid || (() => null);
  const onWallet = opts.onWallet || (() => {});
  const onLegacy = opts.onLegacy || (() => {});
  const genKey = opts.genKey || makeBuyKey;
  const nowFn = opts.nowFn || (() => Date.now());
  const storage = opts.storage || null;
  const STORE_KEY = 'pik_shop_pending_keys';

  let pendingKeys = {};
  try {
    if (storage) pendingKeys = JSON.parse(storage.getItem(STORE_KEY) || '{}') || {};
  } catch { pendingKeys = {}; }

  const savePending = () => {
    try { if (storage) storage.setItem(STORE_KEY, JSON.stringify(pendingKeys)); } catch {}
  };

  const state = {
    uid: getUid(),
    loaded: false,
    loading: false,
    buying: false,
    clockOffset: 0,
    deals: { ids: fallbackDailyIds(nowFn()), pct: 20, endsAt: null },
    renew: { pct: 10, beforeDays: 3, afterDays: 7 },
    maxDays: 60,
    catalog: fallbackCatalog.slice(),
    gear: null,
    seasons: null, // null: chưa hỏi máy chủ; []: không có mùa nào hoặc máy chủ chưa có bán theo mùa
    inventory: {},
    legacy: { item: [], color: [] },
    stars: 0,
    walletRev: null,
    invRev: null,
  };

  // lượt của tài khoản: yêu cầu cũ của người trước về muộn không được mở khóa nút mua của người sau
  let luot = 0;

  function resetForUid(uid) {
    luot++;
    state.loading = false;
    state.uid = uid;
    state.loaded = false;
    state.buying = false;
    state.clockOffset = 0;
    state.inventory = {};
    state.seasons = null;
    state.legacy = { item: [], color: [] };
    state.stars = 0;
    state.walletRev = null;
    state.invRev = null;
  }

  function ensureUid() {
    const uid = getUid();
    if (uid !== state.uid) resetForUid(uid);
    return uid;
  }

  function serverNow() {
    return nowFn() + state.clockOffset;
  }

  // Kiểm tra rev ví độc lập: bỏ phản hồi cũ của chính tài khoản này hoặc sai tài khoản.
  function applyWallet(uid, wallet) {
    if (!uid || uid !== getUid() || !wallet) return false;
    const rev = Number.isFinite(+wallet.rev) ? +wallet.rev : null;
    if (state.walletRev != null && rev != null && rev < state.walletRev) return false;
    state.stars = Math.max(0, +wallet.stars || 0);
    if (rev != null) state.walletRev = rev;
    onWallet(uid, { stars: state.stars, rev: state.walletRev });
    return true;
  }

  // Kiểm tra inv_rev tủ đồ độc lập: bỏ dữ liệu tủ đồ cũ về muộn.
  function applyInventoryList(uid, list, invRev, legacy) {
    if (!uid || uid !== getUid()) return false;
    const rev = Number.isFinite(+invRev) ? +invRev : null;
    if (state.invRev != null && rev != null && rev < state.invRev) return false;
    const next = {};
    for (const row of list || []) {
      if (row && row.id) next[row.id] = row;
    }
    state.inventory = next;
    if (rev != null) state.invRev = rev;
    if (legacy && typeof legacy === 'object') {
      state.legacy = {
        item: Array.isArray(legacy.item) ? legacy.item.slice() : [],
        color: Array.isArray(legacy.color) ? legacy.color.slice() : [],
      };
      onLegacy(uid, state.legacy);
    }
    return true;
  }

  function applyInventoryEntry(uid, entry, invRev) {
    if (!uid || uid !== getUid() || !entry || !entry.id) return false;
    const rev = Number.isFinite(+invRev) ? +invRev : null;
    if (state.invRev != null && rev != null && rev < state.invRev) return false;
    state.inventory = { ...state.inventory, [entry.id]: entry };
    if (rev != null) state.invRev = rev;
    return true;
  }

  async function loadState() {
    const uid = ensureUid();
    if (!uid || !rpc) {
      state.loaded = true;
      return { guest: true, state };
    }
    const l = luot;
    state.loading = true;
    try {
      const r = await rpc('pik_shop_state', {}, uid);
      if (uid !== getUid() || !r) return { stale: true, state };
      if (Number.isFinite(+r.now)) state.clockOffset = +r.now - nowFn();
      if (r.deals && Array.isArray(r.deals.ids)) state.deals = r.deals;
      if (r.renew) state.renew = r.renew;
      if (Number.isFinite(+r.maxDays)) state.maxDays = +r.maxDays;
      if (Array.isArray(r.catalog) && r.catalog.length) state.catalog = r.catalog;
      state.gear = Array.isArray(r.gear) ? r.gear : []; // giá trang bị; máy chủ chưa mở bán thì rỗng
      state.seasons = Array.isArray(r.seasons) ? r.seasons : [];
      applyWallet(uid, r.wallet);
      applyInventoryList(uid, r.inventory, r.inv_rev, r.legacy);
      state.loaded = true;
      return { ok: true, state };
    } finally {
      if (l === luot) state.loading = false;
    }
  }

  async function quoteItem(itemId, term) {
    const uid = ensureUid();
    if (!uid || !rpc) return { ok: false, reason: 'auth' };
    const r = await rpc('pik_shop_quote', { p_item: itemId, p_term: term }, uid);
    if (uid !== getUid()) return { ok: false, stale: true };
    return { ok: true, quote: r };
  }

  async function buyItem(itemId, term, maxCost) {
    const uid = ensureUid();
    if (!uid || !rpc) return { ok: false, reason: 'auth' };
    if (state.buying) return { ok: false, reason: 'busy' };

    const txId = uid + ':' + itemId + ':' + term;
    const key = pendingKeys[txId] || genKey();
    pendingKeys[txId] = key;
    savePending();

    const l = luot;
    state.buying = true;
    try {
      const body = { p_item: itemId, p_term: term, p_key: key };
      if (Number.isFinite(+maxCost)) body.p_max_cost = +maxCost;
      const r = await rpc('pik_shop_buy', body, uid);

      // Đã đổi tài khoản trong lúc chờ: bỏ phản hồi, giữ nguyên trạng thái tài khoản mới.
      if (uid !== getUid()) return { ok: false, stale: true };

      // Có phản hồi dứt khoát từ máy chủ -> xóa khóa chờ thử lại.
      delete pendingKeys[txId];
      savePending();

      if (r && r.wallet) applyWallet(uid, r.wallet);
      if (r && r.ok) {
        if (r.entry) applyInventoryEntry(uid, r.entry, r.inv_rev);
        return { ...r, ok: true, dup: !!r.dup, keyUsed: key };
      }

      if (r && r.reason === 'owned') {
        await loadState().catch(() => {});
      }
      return { ...(r || {}), ok: false, keyUsed: key };
    } catch (err) {
      // Mất mạng hoặc lỗi máy chủ 5xx: GIỮ LẠI ĐÚNG KHÓA p_key CŨ để lần thử lại không trừ trùng!
      const retryable = !!(err && (err.net || !err.status || err.status >= 500));
      if (!retryable) {
        delete pendingKeys[txId];
        savePending();
      }
      return {
        ok: false,
        reason: retryable ? 'network' : 'error',
        retryable,
        keyUsed: key,
        message: (err && err.message) || 'Mất kết nối máy chủ. Bấm thử lại để tiếp tục giao dịch.',
      };
    } finally {
      if (l === luot) state.buying = false;
    }
  }

  // Nhận món tặng của mùa. Máy chủ tự đếm trận thắng và chỉ cấp một lần, nên gửi lại sau khi mất mạng là an toàn.
  async function claimGift(eventId) {
    const uid = ensureUid();
    if (!uid || !rpc) return { ok: false, reason: 'auth' };
    if (state.buying) return { ok: false, reason: 'busy' };
    const l = luot;
    state.buying = true;
    try {
      const r = await rpc('pik_event_claim', { p_event: eventId }, uid);
      if (uid !== getUid()) return { ok: false, stale: true };
      if (r && r.wallet) applyWallet(uid, r.wallet);
      const s = (state.seasons || []).find(x => x.id === eventId);
      if (r && r.ok) {
        if (r.entry) applyInventoryEntry(uid, r.entry, r.inv_rev);
        if (s) s.claimed = true;
      } else if (s && r && Number.isFinite(+r.progress)) s.progress = +r.progress;
      return { ...(r || {}), ok: !!(r && r.ok) };
    } catch (err) {
      return { ok: false, reason: 'error', message: (err && err.message) || 'Mất kết nối máy chủ. Bấm nhận lại nhé.' };
    } finally {
      if (l === luot) state.buying = false;
    }
  }

  return {
    state,
    claimGift,
    serverNow,
    loadState,
    quoteItem,
    buyItem,
    applyWallet,
    applyInventoryList,
    applyInventoryEntry,
    getPendingKey: (itemId, term) => pendingKeys[(getUid() || '') + ':' + itemId + ':' + term] || null,
  };
}
