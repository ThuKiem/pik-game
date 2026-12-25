// World Tour · phần thưởng Mùa 1 (WT3, Issue #122). Hợp đồng do Codex xác nhận trên #122 ngày 19/12/2026.
// Danh mục và mốc theo coordination/WORLD-TOUR-8.md mục 6–8, là CẤU HÌNH THỬ chờ Trung duyệt.
// Không chạm DOM, không gọi mạng, không ghi ví Sao. Chỉ số của tám món vô địch nằm ở chi-so-do.mjs. Hình và cách mặc: do-tour.mjs nối theo id và slot. Ba món đội đầu cũ đổi thành vớ, băng tay, kính (24/12/2026), giữ mã để ai đã nhận không mất món.
// Chỉ nhận kết quả hợp lệ từ lõi WT1 (site/world-tour.mjs): lượt bỏ giải, mất kết nối hay tải lại giữa trận không cấp gì.

import { SEASON } from './world-tour.mjs';

const EV = SEASON.events;
const VN = EV.filter(e => e.region === 'vn').map(e => e.id);
const ALL = EV.map(e => e.id);
const DBL = EV.filter(e => e.dbl).map(e => e.id);
const byId = id => EV.find(e => e.id === id) || null;

// slot: chỗ mặc riêng từng nhân vật; null = vật sưu tập (Hộ chiếu, huy hiệu), không mặc.
// condition.type:
//   firstMatch: đấu xong một trận ở chặng (kể cả thua)    firstWin: thắng một trận ở chặng
//   reachFinal: vào chung kết chặng                        champion: vô địch chặng
//   firstTitle: danh hiệu Tour đầu tiên                    firstIntlTitle: danh hiệu quốc tế đầu tiên
//   playAll / champAll (region?): đấu xong một trận / vô địch ở mọi chặng (trong vùng)
//   pairWinAllDbl / pairChampAllDbl: cùng một cặp (không kể thứ tự) thắng một trận / vô địch ở cả 3 giải đôi
//   comeback (n): thắng n trận Tour khác nhau sau khi bị dẫn ≥ COMEBACK điểm
export const COMEBACK = 5;
// Mẫu của bộ vô địch, là đuôi mã của tám món. 'vo-dich': xanh đêm, viền vàng (Trung chọn 25/12/2026). 'muc': mực nước trên nền trắng, bộ dự phòng đã đủ hình,
// đổi giá trị này là cả game chuyển sang; ai đã vô địch chặng nào vẫn có món của chặng đó vì quà tính lại theo danh hiệu.
export const MAU_BO = 'vo-dich';
const it = (id, name, kind, slot, condition, rarity = 'thuong') => ({ id, name, kind, slot, eventId: condition.eventId || null, condition, rarity });
const ev = (type, eventId) => ({ type, eventId });

export const CATALOG = Object.freeze([
  // mục 7: ba mốc mỗi chặng (vô địch TP.HCM và New York trùng mục 6, 8: một vật phẩm, không cấp trùng)
  it('nhan-ho-guom', 'Nhãn dán Hồ Gươm', 'sticker', null, ev('firstMatch', 'cipu-open')),
  it('bang-co-tay-la-sau', 'Băng cổ tay Lá Sấu', 'accessory', 'wrist', ev('firstWin', 'cipu-open')),
  it('vot-binh-minh-ho-tay', 'Vợt Bình Minh Hồ Tây', 'paddle', 'paddle', ev('champion', 'cipu-open'), 'hiem'),
  it('buu-thiep-cau-rong', 'Bưu thiếp Cầu Rồng', 'postcard', null, ev('firstMatch', 'park-series')),
  it('mu-song-bien', 'Vớ Sóng Biển', 'accessory', 'socks', ev('firstWin', 'park-series')),
  it('tui-vot-rong-song-han', 'Túi vợt Rồng Sông Hàn', 'bag', 'bag', ev('champion', 'park-series'), 'hiem'),
  it('nhan-hoa-dang', 'Nhãn dán Hoa Đăng', 'sticker', null, ev('firstMatch', 'lantern-masters')),
  it('khung-den-long', 'Khung ảnh Đèn Lồng', 'frame', 'frame', ev('firstWin', 'lantern-masters')),
  it('ao-dem-pho-hoi', 'Bộ Đêm Phố Hội', 'outfit', 'outfit', ev('champion', 'lantern-masters'), 'hiem'),
  it('buu-thiep-bach-dang', 'Bưu thiếp Bến Bạch Đằng', 'postcard', null, ev('firstMatch', 'arena-finals')),
  it('bang-tran-sao-vang', 'Băng tay Sao Vàng', 'accessory', 'wrist', ev('firstWin', 'arena-finals')),
  it('ao-tuyen-viet-nam', 'Bộ tuyển Việt Nam', 'outfit', 'outfit', ev('champion', 'arena-finals'), 'hiem'),
  it('nhan-vinh-sang', 'Nhãn dán Vịnh Sáng', 'sticker', null, ev('firstMatch', 'singapore-open')),
  it('khan-ngoc-bich', 'Khăn thể thao Ngọc Bích', 'accessory', 'wrist', ev('firstWin', 'singapore-open')),
  it('vot-su-tu-bien', 'Vợt Sư Tử Biển', 'paddle', 'paddle', ev('champion', 'singapore-open'), 'hiem'),
  it('buu-thiep-tokyo-dem', 'Bưu thiếp Tokyo Đêm', 'postcard', null, ev('firstMatch', 'tokyo-masters')),
  it('khung-neon', 'Khung ảnh Neon', 'frame', 'frame', ev('firstWin', 'tokyo-masters')),
  it('ao-tia-chop-tokyo', 'Bộ Tia Chớp Tokyo', 'outfit', 'outfit', ev('champion', 'tokyo-masters'), 'hiem'),
  it('nhan-thap-eiffel', 'Nhãn dán Tháp Eiffel', 'sticker', null, ev('firstMatch', 'paris-invitational')),
  it('mu-hoang-hon', 'Kính Hoàng Hôn', 'accessory', 'glasses', ev('firstWin', 'paris-invitational')),
  it('vot-anh-kim-paris', 'Vợt Ánh Kim Paris', 'paddle', 'paddle', ev('champion', 'paris-invitational'), 'hiem'),
  it('buu-thiep-dai-lo', 'Bưu thiếp Đại Lộ', 'postcard', null, ev('firstMatch', 'world-finals')),
  it('khung-anh-den', 'Khung ảnh Ánh Đèn', 'frame', 'frame', ev('firstWin', 'world-finals')),
  // bộ đăng quang World Finals = cúp vàng + trang phục nhà vô địch (mục 6, 7, 8)
  it('cup-vang', 'Cúp vàng World Finals', 'trophy', null, ev('champion', 'world-finals'), 'huyen-thoai'),
  it('ao-nha-vo-dich', 'Bộ Nhà vô địch', 'outfit', 'outfit', ev('champion', 'world-finals'), 'huyen-thoai'),
  // mục 6
  it('huy-chuong-dau-tien', 'Huy chương đầu tiên', 'medal', null, { type: 'firstTitle' }),
  it('vot-world-tour', 'Vợt World Tour', 'paddle', 'paddle', { type: 'firstIntlTitle' }, 'hiem'),
  it('danh-hieu-legend', 'Danh hiệu LEGEND', 'title', null, { type: 'champAll' }, 'huyen-thoai'),
  // mục 7: sáu vật phẩm đặc biệt
  it('ho-chieu-bac', 'Hộ chiếu Bạc', 'passport', null, { type: 'playAll', region: 'vn' }, 'hiem'),
  it('vot-bon-mua', 'Vợt Bốn Mùa', 'paddle', 'paddle', { type: 'champAll', region: 'vn' }, 'hiem'),
  it('khung-song-hanh', 'Khung Song Hành', 'frame', 'frame', { type: 'pairWinAllDbl' }, 'hiem'),
  it('huy-hieu-nguoc-dong', 'Huy hiệu Ngược Dòng', 'badge', null, { type: 'comeback', n: 1 }, 'hiem'),
  it('vot-ban-do-sao', 'Vợt Bản Đồ Sao', 'paddle', 'paddle', { type: 'playAll' }, 'hiem'),
  it('hao-quang-legend', 'Khung Hào Quang LEGEND', 'frame', 'frame', { type: 'champAll' }, 'huyen-thoai'),
  // mục 8: trang phục (bốn bộ trùng mục 7 đã có ở trên)
  it('ao-binh-minh-ho-tay', 'Bộ Bình Minh Hồ Tây', 'outfit', 'outfit', ev('firstMatch', 'cipu-open')),
  it('ao-rong-song-han', 'Bộ Rồng Sông Hàn', 'outfit', 'outfit', ev('reachFinal', 'park-series')),
  it('ao-ngoc-vinh', 'Bộ Ngọc Vịnh', 'outfit', 'outfit', ev('firstWin', 'singapore-open')),
  it('ao-hoang-hon-paris', 'Bộ Hoàng Hôn Paris', 'outfit', 'outfit', ev('reachFinal', 'paris-invitational')),
  it('ao-phuong-hoang', 'Bộ Phượng Hoàng', 'outfit', 'outfit', { type: 'comeback', n: 3 }, 'huyen-thoai'),
  it('ao-song-kiem', 'Bộ Song Kiếm', 'outfit', 'outfit', { type: 'pairChampAllDbl' }, 'huyen-thoai'),
  it('ao-tam-mien', 'Bộ Tám Miền', 'outfit', 'outfit', { type: 'playAll' }, 'hiem'),
  it('ao-legend', 'Bộ LEGEND', 'outfit', 'outfit', { type: 'champAll' }, 'huyen-thoai'),
  // bộ vô địch: mỗi chặng một món mang hoa văn của nơi tổ chức, đủ tám chặng thành một bộ (Trung chốt 25/12/2026). Chỉ số và thưởng đủ bộ: chi-so-do.mjs
  it('vo-' + MAU_BO, 'Vớ Sen Hồ Tây', 'accessory', 'socks', ev('champion', 'cipu-open'), 'hiem'),
  it('mu-' + MAU_BO, 'Mũ Cầu Rồng', 'accessory', 'hat', ev('champion', 'park-series'), 'hiem'),
  it('bang-' + MAU_BO, 'Băng tay Đèn Lồng', 'accessory', 'wrist', ev('champion', 'lantern-masters'), 'hiem'),
  it('kinh-' + MAU_BO, 'Kính Bến Thành', 'accessory', 'glasses', ev('champion', 'arena-finals'), 'hiem'),
  it('bong-' + MAU_BO, 'Bóng Hoa Lan', 'ball', 'ball', ev('champion', 'singapore-open'), 'hiem'),
  it('giay-' + MAU_BO, 'Giày Phú Sĩ', 'shoes', 'shoes', ev('champion', 'tokyo-masters'), 'hiem'),
  it('vot-' + MAU_BO, 'Vợt Tháp Eiffel', 'paddle', 'paddle', ev('champion', 'paris-invitational'), 'huyen-thoai'),
  it('ao-' + MAU_BO, 'Bộ Nữ Thần Tự Do', 'outfit', 'outfit', ev('champion', 'world-finals'), 'huyen-thoai'),
].map(Object.freeze));
export const SLOTS = Object.freeze(['outfit', 'paddle', 'frame', 'socks', 'glasses', 'wrist', 'bag', 'shoes', 'ball', 'hat']);
const CAT = new Map(CATALOG.map(x => [x.id, x]));

export const rewardsKey = owner => 'pik_wtr_v1:' + (owner && /^u:./.test(owner) ? owner : 'guest');
const TOKENS_MAX = 512;
const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
const strs = (a, ok) => (Array.isArray(a) ? [...new Set(a.filter(x => typeof x === 'string' && (!ok || ok(x))))] : []);
const pairKey = (a, b) => [a, b].sort().join('+');

function fresh() { return { v: 1, season: SEASON.id, owned: {}, seen: [], eq: {}, applied: [], played: [], won: [], finals: [], champs: [], pairs: {}, comebacks: [] }; }
function clean(s, chars) {
  if (!isObj(s) || s.v !== 1 || s.season !== SEASON.id) return fresh();
  const o = fresh(), evOk = id => ALL.includes(id);
  for (const [id, t] of Object.entries(isObj(s.owned) ? s.owned : {})) if (CAT.has(id)) o.owned[id] = Number.isFinite(t) ? t : 0;
  o.seen = strs(s.seen, id => CAT.has(id));
  for (const [ch, m] of Object.entries(isObj(s.eq) ? s.eq : {})) {
    if (!chars.includes(ch) || !isObj(m)) continue;
    for (const [slot, id] of Object.entries(m)) if (SLOTS.includes(slot) && o.owned[id] && CAT.get(id).slot === slot) (o.eq[ch] ||= {})[slot] = id;
  }
  o.applied = strs(s.applied).slice(-TOKENS_MAX);
  for (const k of ['played', 'won', 'finals', 'champs']) o[k] = strs(s[k], evOk);
  for (const [k, p] of Object.entries(isObj(s.pairs) ? s.pairs : {})) {
    const [a, b] = k.split('+');
    if (chars.includes(a) && chars.includes(b) && a !== b && isObj(p)) o.pairs[pairKey(a, b)] = { w: strs(p.w, id => DBL.includes(id)), c: strs(p.c, id => DBL.includes(id)) };
  }
  o.comebacks = strs(s.comebacks).slice(-TOKENS_MAX);
  return o;
}

export function createTourRewards({ storage, owner = 'guest', chars, now = () => Date.now() } = {}) {
  if (!Array.isArray(chars) || !chars.length) throw new Error('world-tour-rewards: cần danh sách nhân vật');
  const key = rewardsKey(owner);
  let mem = null, saveOk = true;
  function load() {
    if (!saveOk && mem) return mem; // lần lưu trước hỏng: bản trong phiên mới hơn bản đã lưu
    let s = null;
    try { const t = storage && storage.getItem(key); s = t ? JSON.parse(t) : null; } catch (_) { s = null; }
    mem = clean(s ?? mem, chars);
    return mem;
  }
  function save(s) {
    mem = s;
    try { storage && storage.setItem(key, JSON.stringify(s)); saveOk = true; } catch (_) { saveOk = false; }
    return s;
  }
  const add = (a, x) => { if (!a.includes(x)) a.push(x); };
  const bestPair = (s, k) => Object.values(s.pairs).reduce((m, p) => Math.max(m, p[k].length), 0);
  // tiến độ từng điều kiện từ dữ liệu đã ghi
  function prog(s, c) {
    const inR = id => !c.region || byId(id).region === c.region, pool = c.region ? VN : ALL;
    switch (c.type) {
      case 'firstMatch': return [+s.played.includes(c.eventId), 1];
      case 'firstWin': return [+s.won.includes(c.eventId), 1];
      case 'reachFinal': return [+s.finals.includes(c.eventId), 1];
      case 'champion': return [+s.champs.includes(c.eventId), 1];
      case 'firstTitle': return [Math.min(1, s.champs.length), 1];
      case 'firstIntlTitle': return [Math.min(1, s.champs.filter(id => byId(id).region === 'intl').length), 1];
      case 'playAll': return [s.played.filter(inR).length, pool.length];
      case 'champAll': return [s.champs.filter(inR).length, pool.length];
      case 'pairWinAllDbl': return [bestPair(s, 'w'), DBL.length];
      case 'pairChampAllDbl': return [bestPair(s, 'c'), DBL.length];
      case 'comeback': return [Math.min(c.n, s.comebacks.length), c.n];
      default: return [0, 1];
    }
  }
  // cấp mọi vật phẩm đã đủ điều kiện mà chưa có; trả id mới (một trận có thể đạt nhiều mốc)
  function grant(s) {
    const out = [];
    for (const x of CATALOG) {
      if (s.owned[x.id]) continue;
      const [cur, tgt] = prog(s, x.condition);
      if (cur >= tgt) { s.owned[x.id] = now(); out.push(x.id); }
    }
    return out;
  }

  const wtGetCatalog = () => CATALOG.map(x => ({ id: x.id, name: x.name, kind: x.kind, slot: x.slot, eventId: x.eventId, condition: { ...x.condition }, rarity: x.rarity }));
  function wtGetRewards(char) {
    const s = load();
    const progress = Object.fromEntries(CATALOG.map(x => { const [current, target] = prog(s, x.condition); return [x.id, { current: Math.min(current, target), target }]; }));
    const ownedIds = CATALOG.filter(x => s.owned[x.id]).map(x => x.id);
    return { ownedIds, unseenIds: ownedIds.filter(id => !s.seen.includes(id)), equipped: { ...(chars.includes(char) && s.eq[char] || {}) }, progress, saveOk, champs: s.champs.length, comebacks: s.comebacks.length };
  }
  function wtEquip(char, id) {
    const s = load(), x = CAT.get(id);
    if (!chars.includes(char)) return { ok: false, why: 'nhan-vat' };
    if (!x) return { ok: false, why: 'khong-co' };
    if (!x.slot) return { ok: false, why: 'khong-mac-duoc' };
    if (!s.owned[id]) return { ok: false, why: 'chua-co' };
    (s.eq[char] ||= {})[x.slot] = id;
    save(s);
    return { ok: true };
  }
  function wtUnequip(char, slot) {
    const s = load();
    if (!chars.includes(char)) return { ok: false, why: 'nhan-vat' };
    if (!SLOTS.includes(slot)) return { ok: false, why: 'slot' };
    if (s.eq[char]) { delete s.eq[char][slot]; if (!Object.keys(s.eq[char]).length) delete s.eq[char]; }
    save(s);
    return { ok: true };
  }
  function wtMarkSeen(ids) {
    const s = load();
    if (!Array.isArray(ids)) return { ok: false, why: 'ids' };
    for (const id of ids) if (s.owned[id]) add(s.seen, id);
    save(s);
    return { ok: true };
  }
  // Sau một kết quả hợp lệ của WT1: token = token của wtPlayNextMatch, match = cấu hình trận (me, mate),
  // result = trả về của wtFinishMatch, summary = wtGetSummary() sau trận, maxDeficit = điểm bị dẫn lớn nhất trong trận (nếu game đo).
  // Gọi lại với cùng token (kể cả sau tải lại) không cấp gì thêm.
  function wtApplyResult({ token, match, result, summary, maxDeficit } = {}) {
    const s = load();
    if (typeof token !== 'string' || !token || !isObj(result) || !byId(result.eventId)) return { newIds: [], saveOk, why: 'khong-hop-le' };
    if (result.status === 'bo') return { newIds: [], saveOk, why: 'bo-giai' };
    if (s.applied.includes(token)) return { newIds: [], saveOk, why: 'da-tinh' };
    const id = result.eventId, E = byId(id), won = !!result.won, champ = result.status === 'vo-dich';
    add(s.played, id);
    if (won) add(s.won, id);
    if (result.roundName === 'Chung kết' || (won && result.next && result.next.roundName === 'Chung kết')) add(s.finals, id);
    if (champ) add(s.champs, id);
    if (E.dbl && isObj(match) && chars.includes(match.me) && chars.includes(match.mate) && match.me !== match.mate) {
      const k = pairKey(match.me, match.mate), p = s.pairs[k] || (s.pairs[k] = { w: [], c: [] });
      if (won) add(p.w, id);
      if (champ) add(p.c, id);
    }
    if (won && Number.isFinite(maxDeficit) && maxDeficit >= COMEBACK) add(s.comebacks, token);
    // đối soát thêm từ summary của WT1 (chỉ thứ chứng minh được)
    if (isObj(summary)) absorb(s, summary);
    s.applied = [...s.applied, token].slice(-TOKENS_MAX);
    const newIds = grant(s);
    save(s);
    return { newIds, saveOk };
  }
  // ghi nhận từ summary của WT1: best > 0 là đã đấu xong ít nhất một trận (bỏ trước trận đầu không có điểm),
  // best > pts[0] là đã thắng một trận, best ≥ pts[số vòng - 1] là đã vào chung kết, titles > 0 là vô địch.
  // Không suy cặp đôi hay trận lội ngược dòng: summary không có số liệu đó.
  function absorb(s, summary) {
    for (const e of Array.isArray(summary.events) ? summary.events : []) {
      const E = byId(e && e.id);
      if (!E) continue;
      const best = Number.isFinite(e.best) ? e.best : 0, rounds = E.pts.length - 1;
      if (best > 0) add(s.played, E.id);
      if (best > E.pts[0]) add(s.won, E.id);
      if (best >= E.pts[rounds - 1]) add(s.finals, E.id);
      if ((Number.isFinite(e.titles) && e.titles > 0) || e.status === 'vo-dich') add(s.champs, E.id);
    }
  }
  // mở lại sau sự cố (lưu hỏng, đổi máy cùng dữ liệu WT1): khôi phục quà thiếu có bằng chứng trong summary
  function wtReconcile(summary) {
    const s = load();
    if (!isObj(summary)) return { newIds: [], saveOk };
    absorb(s, summary);
    const newIds = grant(s);
    save(s);
    return { newIds, saveOk };
  }
  return { key, wtGetCatalog, wtGetRewards, wtEquip, wtUnequip, wtMarkSeen, wtApplyResult, wtReconcile };
}
