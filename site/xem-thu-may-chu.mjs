// BẢN XEM THỬ, KHÔNG GỘP: máy chủ giả chạy trong trang (chép từ scripts/tu-do/gia-lap.mjs).
import { dailyIds, quote, DAY, catalog } from './shop-catalog.mjs';
import { gearCatalog } from './gia-trang-bi.mjs';
import { seasons, seasonCatalog, localSeasons } from './do-mua.mjs';
const trial = false, ban = [...catalog, ...gearCatalog, ...seasonCatalog];
// Máy chủ giả: cùng công thức giá với shop-catalog.mjs, chống trừ lặp theo khóa giao dịch như SQL thật.
// mua = false: máy chủ chưa có bán theo mùa. mua = số: giờ đóng của mọi mùa (thật thì để trống, bán mãi). user().wins là số trận đã thắng trong mùa.
export function fakeServer({ stars = 100000, now = Date.now, mua = true } = {}) {
  const users = new Map(), log = [];
  const user = uid => {
    if (!users.has(uid)) users.set(uid, { stars, rev: 1, invRev: 1, inv: {}, done: new Map(), wins: 0, claimed: {}, profile: null, at: null });
    return users.get(uid);
  };
  const row = (id, e) => ({ id, permanent: !!e.permanent, expiresAt: e.permanent ? null : e.expiresAt, active: !!e.permanent || e.expiresAt > now(),
    rentPaid: e.rentPaid || 0, left: Math.max(0, (ban.find(x => x.id === id)?.buy || 0) - (e.rentPaid || 0)) });
  const dsMua = () => localSeasons(now(), Number.isFinite(mua) ? seasons.map(s => ({ ...s, to: mua })) : seasons);
  const hetMua = id => { const m = seasonCatalog.find(i => i.id === id)?.season; return !!m && !dsMua().some(s => s.id === m); };
  const S = {
    users, user, log, drop: 0, down: false,
    give(uid, id, entry = { permanent: true }) { const u = user(uid); u.inv[id] = { rentPaid: 0, ...entry }; u.invRev++; },
    rpc(uid, fn, b = {}) {
      const u = user(uid), deals = dailyIds(now()), wallet = () => ({ stars: u.stars, rev: u.rev });
      log.push([fn, uid, b]);
      if (fn === 'pik_shop_state') return { now: now(), deals: { ids: deals, pct: 20, endsAt: now() + DAY }, catalog, gear: gearCatalog, wallet: wallet(),
        ...mua && { seasons: dsMua().map(s => ({ ...s, progress: Math.min(s.target, u.wins), claimed: !!u.claimed[s.id] })) },
        inventory: Object.entries(u.inv).map(([id, e]) => row(id, e)), inv_rev: u.invRev, legacy: { item: [], color: [] } };
      if (fn === 'pik_wallet_open') return { ...wallet(), owned: { item: [], color: [] } };
      if (fn === 'pik_star_spend') throw Error('không có món này'); // đường mua cũ đã khóa (20261224150000_gia_trang_bi.sql)
      if (fn === 'pik_event_claim') {
        const s = seasons.find(x => x.id === b.p_event);
        if (!u.claimed[s.id] && u.wins < s.target) return { ok: false, reason: 'not_done', progress: u.wins, target: s.target, wallet: wallet(), inv_rev: u.invRev };
        if (!u.claimed[s.id]) { u.claimed[s.id] = 1; u.inv[s.gift] = { permanent: true }; u.invRev++; }
        return { ok: true, event: s.id, item: s.gift, entry: row(s.gift, u.inv[s.gift]), wallet: wallet(), inv_rev: u.invRev };
      }
      if (trial && catalog.slice(30).some(x => x.id === b.p_item)) throw Error('preview_only');
      const item = ban.find(x => x.id === b.p_item);
      if (fn === 'pik_shop_quote' && hetMua(item.id)) throw Error('Món này đã hết mùa bán.');
      if (fn === 'pik_shop_quote') return { item: item.id, term: b.p_term, ...(quote(item, b.p_term, now(), deals, u.inv[item.id]) || { owned: true }) };
      if (fn === 'pik_shop_buy') {
        if (u.done.has(b.p_key)) return { ...u.done.get(b.p_key), dup: true, wallet: wallet() };
        const q = quote(item, b.p_term, now(), deals, u.inv[item.id]);
        if (!q) return { ok: false, reason: 'owned', wallet: wallet() };
        if (hetMua(item.id)) return { ok: false, reason: 'season', wallet: wallet() };
        if (b.p_max_cost != null && q.cost > b.p_max_cost) return { ok: false, reason: 'price_changed', quote: { item: item.id, term: b.p_term, ...q }, wallet: wallet() };
        if (q.blocked) return { ok: false, reason: 'too_long', wallet: wallet() };
        if (u.stars < q.cost) return { ok: false, reason: 'short', need: q.cost - u.stars, wallet: wallet() };
        u.stars -= q.cost; u.rev++; u.invRev++;
        u.inv[item.id] = { permanent: q.permanent, expiresAt: q.expiresAt, rentPaid: (u.inv[item.id]?.rentPaid || 0) + q.cost };
        const r = { ok: true, cost: q.cost, permanent: q.permanent, entry: row(item.id, u.inv[item.id]), inv_rev: u.invRev };
        u.done.set(b.p_key, r);
        return { ...r, wallet: wallet() };
      }
      return {};
    },
  };
  return S;
}

