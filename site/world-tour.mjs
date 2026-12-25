// World Tour: lõi dữ liệu và luật (Issue #122, Mùa 1 theo coordination/WORLD-TOUR-8.md). Không chạm DOM, không gọi mạng, không đụng ví Sao.
// Giao diện (world-tour-ui.*, Antigravity) gọi API của createWorldTour; phần nối trận vào index.html làm ở PR sau.
// Hợp đồng dữ liệu: https://github.com/ThuKiem/pik-game/issues/122 (bình luận "Claude nhận phần logic"), docs/world-tour.md.

export const WT_PUBLIC = true; // Trung duyệt mở 19/12 19:21. Nút sảnh chỉ sáng khi màn Tour (#139) đã đăng ký qua __pik.wt.ui

// ---- Mùa 1 (WORLD-TOUR-8.md, Trung duyệt A–D 19/12/2026): 4 chặng Việt Nam, 4 chặng quốc tế, Vừa → Khó → Pro.
// Địa điểm và độ khó đã duyệt; điểm và điều kiện chặng 5–8 là cấu hình thử cân bằng.
// pts[k] = điểm chặng khi giải kết thúc sau k trận thắng (k = 0..số vòng); pts.length = số vòng + 1.
// court: sân của chặng; courtTest: sân hiện có dùng thử khi chưa có sân quốc tế (WT5) — game chọn theo danh sách sân có thật.
// unlock: points (tổng điểm), done (đã hoàn thành chặng: kết thúc một lượt bằng thắng hoặc thua trên sân),
//         titles (danh hiệu Tour bất kỳ), titlesIntl (danh hiệu ở chặng quốc tế).
// Chặng 4 giữ ID arena-finals của lõi cũ, đổi tên Vietnam Finals. Trung 25/12: chặng 1–2 Vừa, 3–6 Khó, 7–8 Pro; Pro ở Tour không cần mở Pro ở Cúp.
export const SEASON = {
  id: 'mua-1',
  name: 'Mùa 1 · Từ sân nhà ra thế giới',
  events: [
    { id: 'cipu-open', name: 'Cipu Open', place: 'Hà Nội', region: 'vn', tier: 1, court: 'hanoi', courtTest: 'ciputra', dbl: false, diff: 'mid', size: 4, pts: [40, 70, 100], unlock: {} },
    { id: 'park-series', name: 'Park Series', place: 'Đà Nẵng', region: 'vn', tier: 2, court: 'danang', courtTest: 'park', dbl: false, diff: 'mid', size: 8, pts: [50, 110, 165, 200], unlock: { done: ['cipu-open'] } },
    { id: 'lantern-masters', name: 'Lantern Masters', place: 'Hội An', region: 'vn', tier: 3, court: 'lantern', dbl: true, diff: 'hard', size: 8, pts: [80, 180, 280, 350], unlock: { points: 235 } },
    { id: 'arena-finals', name: 'Vietnam Finals', place: 'TP.HCM', region: 'vn', tier: 4, court: 'hcm', courtTest: 'hall', dbl: false, diff: 'hard', size: 8, pts: [120, 270, 410, 500], unlock: { points: 500, titles: 1 } },
    { id: 'singapore-open', name: 'Singapore Open', place: 'Singapore', region: 'intl', tier: 5, court: 'singapore', courtTest: 'hall', dbl: true, diff: 'hard', size: 8, pts: [140, 320, 480, 600], unlock: { points: 900, done: ['arena-finals'] } },
    { id: 'tokyo-masters', name: 'Tokyo Masters', place: 'Nhật Bản', region: 'intl', tier: 6, court: 'tokyo', courtTest: 'lantern', dbl: false, diff: 'hard', size: 8, pts: [170, 400, 600, 750], unlock: { points: 1350, done: ['singapore-open'] } },
    { id: 'paris-invitational', name: 'Paris Invitational', place: 'Pháp', region: 'intl', tier: 7, court: 'paris', courtTest: 'park', dbl: true, diff: 'pro', size: 8, pts: [200, 480, 720, 900], unlock: { points: 1950, done: ['tokyo-masters'] } },
    { id: 'world-finals', name: 'World Finals', place: 'New York, Hoa Kỳ', region: 'intl', tier: 8, court: 'newyork', courtTest: 'hall', dbl: false, diff: 'pro', size: 8, pts: [250, 640, 960, 1200], unlock: { points: 2600, done: ['paris-invitational'], titlesIntl: 1 } },
  ],
};
export const MAX_POINTS = SEASON.events.reduce((n, e) => n + e.pts[e.pts.length - 1], 0); // 4.600
export const COURTS_NOW = ['park', 'hall', 'lantern', 'ciputra', 'hanoi', 'singapore', 'tokyo', 'paris', 'danang', 'hcm', 'newyork']; // sân đang có trong game (COURTS_INFO)
// Thành thạo nhân vật (đề xuất): XP mỗi trận và mốc cấp 1..5
export const MASTERY = { win: 10, loss: 3, title: 20, levels: [0, 50, 150, 300, 500] };
// Máy mạnh dần qua các vòng (cùng hệ số với Cúp: Tứ kết, Bán kết, Chung kết); vòng sớm hơn Tứ kết dùng mức Tứ kết
const RAMP = { // Trung 25/12: vòng đầu của mỗi chặng nhẹ hơn, chung kết đúng sức
  'Chung kết': { err: 1, react: 1, sp: 1, lv: 1 },
  'Bán kết': { err: 1.15, react: 1.1, sp: 0.99, lv: 0.9 },
  'Tứ kết': { err: 1.4, react: 1.25, sp: 0.96, lv: 0.75 },
};
const TO = 11; // mọi trận chạm 11 như Cúp
const BOT1 = ['Khoa', 'Vy', 'Bảo', 'Linh', 'Nam', 'Thảo', 'Quân', 'Mai', 'Tú', 'Hà', 'Phong', 'Ngân', 'Đức', 'Trâm', 'Huy', 'Yến'];
const BOT2 = ['Long', 'Hân', 'Khang', 'Trang', 'Sơn', 'Nhi', 'Toàn', 'Uyên', 'Lộc', 'Diệp', 'Vinh', 'Ánh', 'Hưng', 'My', 'Tâm', 'Quyên'];
const USED_MAX = 64;

export const storageKey = owner => 'pik_wt_v1:' + (owner && /^u:./.test(owner) ? owner : 'guest');
export const roundCount = size => Math.round(Math.log2(size));
export function roundName(size, r) {
  const left = roundCount(size) - r; // số vòng còn lại kể cả vòng r
  return left === 1 ? 'Chung kết' : left === 2 ? 'Bán kết' : left === 3 ? 'Tứ kết' : 'Vòng 1/' + 2 ** (left - 1);
}
export function masteryLevel(xp) {
  const L = MASTERY.levels; let lv = 1;
  for (let i = 0; i < L.length; i++) if (xp >= L[i]) lv = i + 1;
  return { level: lv, xp, next: lv < L.length ? L[lv] : null };
}

// ---- số ngẫu nhiên có hạt giống: cùng hạt giống → cùng nhánh đấu (tải lại không đổi đối thủ)
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const pickOf = (R, a) => a[Math.floor(R() * a.length)];
function shuffled(R, a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// ---- trạng thái lưu
function fresh() { return { v: 2, season: SEASON.id, ev: {}, run: {}, mas: {}, last: null, used: [], open: [], mates: {}, an: { gap: {}, cho: {} } }; }
// mùa thử 4 chặng (v:1, thu-1) nâng lên Mùa 1: giữ điểm, danh hiệu, hoàn thành, giải dở, thành thạo (cùng ID chặng)
function upgrade(s) { return isObj(s) && s.v === 1 && s.season === 'thu-1' ? { ...s, v: 2, season: SEASON.id, open: [], mates: {} } : s; }
const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
const num = x => (Number.isFinite(x) && x >= 0 ? x : 0);
// dữ liệu hỏng hay khác phiên bản: bỏ phần hỏng, không ném lỗi
// cả người đã thôi trong bảng bốc (thuộc tính không liệt kê, như Camille từ 26/12/2026): số lần gặp và lượt giải đang dở vẫn giữ
const moiAn = an => Object.getOwnPropertyNames(an || {});
function clean(s, chars, an = {}) { // chars: mọi mã hợp lệ, kể cả người đã thôi nằm trong danh sách chọn
  s = upgrade(s);
  if (!isObj(s) || s.v !== 2 || s.season !== SEASON.id) return fresh();
  const o = fresh(), ids = new Set(SEASON.events.map(e => e.id));
  for (const [id, e] of Object.entries(isObj(s.ev) ? s.ev : {})) if (ids.has(id) && isObj(e)) o.ev[id] = { best: num(e.best), titles: num(e.titles), done: num(e.done) };
  for (const [id, r] of Object.entries(isObj(s.run) ? s.run : {})) {
    const E = evById(id);
    if (!E || !isObj(r) || !chars.includes(r.char) || (E.dbl && (!chars.includes(r.mate) || r.mate === r.char))) continue;
    if (!Number.isInteger(r.seed) || !Number.isInteger(r.round) || r.round < 0 || r.round >= roundCount(E.size) || !Array.isArray(r.res)) continue;
    if (r.an !== undefined) { // người ẩn không còn trong bảng, vòng sai: bỏ, về đối thủ thường
      const a = r.an, ok = isObj(a) && Object.hasOwn(an, a.ma) && E.region === 'intl' && Number.isInteger(a.r) && a.r >= roundCount(E.size) - 2 && a.r < roundCount(E.size);
      if (!ok) delete r.an;
    }
    if (r.ds !== undefined && !(Array.isArray(r.ds) && r.ds.length > 3 && r.ds.every(k => chars.includes(k)))) delete r.ds;
    o.run[id] = r;
  }
  for (const [k, m] of Object.entries(isObj(s.mas) ? s.mas : {})) if (chars.includes(k) && isObj(m)) o.mas[k] = { m: num(m.m), w: num(m.w), titles: num(m.titles), xp: num(m.xp) };
  o.last = isObj(s.last) && evById(s.last.eventId) ? s.last : null;
  o.used = Array.isArray(s.used) ? s.used.filter(x => typeof x === 'string').slice(-USED_MAX) : [];
  o.open = Array.isArray(s.open) ? s.open.filter(id => ids.has(id)) : [];
  for (const [k, m] of Object.entries(isObj(s.mates) ? s.mates : {})) if (chars.includes(k) && chars.includes(m) && m !== k) o.mates[k] = m;
  if (isObj(s.an)) for (const k of moiAn(an)) {
    if (isObj(s.an.gap) && isObj(s.an.gap[k])) o.an.gap[k] = { g: num(s.an.gap[k].g), t: num(s.an.gap[k].t) };
    if (isObj(s.an.cho) && num(s.an.cho[k])) o.an.cho[k] = num(s.an.cho[k]);
  }
  return o;
}
// ---- nhân vật ẩn (Trung duyệt 25/12/2026, docs/nhan-vat-an.md). Bảng AN ở nhan-vat.mjs, truyền vào qua tham số `an`; không truyền thì không có ai.
// Chỉ ở chặng quốc tế, từ bán kết, mỗi lượt giải nhiều nhất một người. Chốt ngay lúc vào giải trong run.an = {ma, r}: tải lại không đổi,
// giải đang dở từ bản trước không có run.an nên giữ nguyên đối thủ.
export const AN_TI_LE = { nha: 0.35, khach: 0.10, luuDong: 0.5, baoHiem: 2 };
export function chonAn(E, an, cho, random) {
  if (E.region !== 'intl') return null;
  const ks = Object.keys(an || {}), nha = ks.find(k => an[k].nha === E.id), ban = roundCount(E.size) - 2;
  const r = () => (random() < 0.5 ? ban : ban + 1);
  // hai lần vào bán kết sân nhà mà chưa gặp: lần này chắc chắn gặp, ngay ở bán kết
  if (nha && num((cho || {})[nha]) >= AN_TI_LE.baoHiem) return { ma: nha, r: ban };
  const x = random();
  if (nha && x < AN_TI_LE.nha) return { ma: nha, r: r() };
  if (x >= (nha ? AN_TI_LE.nha : 0) + AN_TI_LE.khach) return null;
  const luu = ks.filter(k => !an[k].nha), khac = ks.filter(k => an[k].nha && k !== nha);
  const nhom = luu.length && (!khac.length || random() < AN_TI_LE.luuDong) ? luu : khac;
  return nhom.length ? { ma: pickOf(random, nhom), r: r() } : null;
}
const evById = id => SEASON.events.find(e => e.id === id) || null;

// ---- nhánh đấu: ô 0 là người chơi (cặp người chơi ở giải đôi). Dựng lại hoàn toàn từ hạt giống và kết quả đã có.
function slotsOf(E, run, cu) {
  const chars = run.ds || cu; // đối thủ dựng lại từ seed và danh sách này: giải mới tự mang danh sách, giải cũ dùng danh sách lúc lập
  const R = rng(run.seed), mine = E.dbl ? [run.char, run.mate] : [run.char];
  const others = chars.filter(k => !mine.includes(k)), pool = others.length ? others : chars;
  const n1 = shuffled(R, BOT1), n2 = shuffled(R, BOT2), S = [{ me: true, ch: run.char, ch2: E.dbl ? run.mate : undefined, pw: 0.5 }];
  for (let i = 1; i < E.size; i++) {
    const ch = pickOf(R, pool);
    const s = { name: n1[(i - 1) % n1.length], ch, pw: 0.3 + R() * 0.5 };
    if (E.dbl) { const p2 = pool.filter(k => k !== ch); s.name2 = n2[(i - 1) % n2.length]; s.ch2 = pickOf(R, p2.length ? p2 : pool); }
    S.push(s);
  }
  // xếp nhánh ngẫu nhiên theo hạt giống; độ khó tăng theo vòng nhờ ramp (như Cúp)
  const order = [0, ...shuffled(R, S.slice(1).map((_, i) => i + 1))];
  return { S, order, R };
}
// sơ đồ các vòng: ko[r] = các ô còn lại theo thứ tự cặp; trận của người chơi lấy từ run.res
function bracketOf(E, run, chars, opts) {
  const { S, order } = slotsOf(E, run, chars), rounds = roundCount(E.size), ko = [order], games = [];
  for (let r = 0; r < rounds && r <= run.round; r++) {
    const cur = ko[r], nx = [], gm = [], R = rng(run.seed + 7919 * (r + 1));
    for (let i = 0; i < cur.length; i += 2) {
      const a = cur[i], b = cur[i + 1];
      if (a === 0 || b === 0) { const res = run.res[r]; gm.push({ a, b, ...(res ? { w: res.won ? 0 : (a === 0 ? b : a), sa: a === 0 ? res.sa : res.sb, sb: a === 0 ? res.sb : res.sa } : {}) }); nx.push(res ? (res.won ? 0 : a === 0 ? b : a) : null); continue; }
      if (r >= run.round && !run.res[r]) { gm.push({ a, b }); nx.push(null); continue; } // vòng hiện tại: chưa mô phỏng trận máy
      const pa = S[a].pw, pb = S[b].pw, w = R() < 0.5 + (pa - pb) * 0.6 ? a : b, l = Math.floor(R() * (TO - 1));
      gm.push({ a, b, w, sa: w === a ? TO : l, sb: w === a ? l : TO }); nx.push(w);
    }
    games.push(gm);
    if (r < rounds - 1) ko.push(nx);
  }
  // người ẩn thay chỗ đối thủ của vòng đã chốt; trước vòng đó sơ đồ vẫn hiện đối thủ thường
  const a = run.an, an = opts && opts.an;
  if (a && an && an[a.ma] && run.round >= a.r && ko[a.r]) {
    const i = ko[a.r].indexOf(0), s = i < 0 ? null : ko[a.r][i ^ 1];
    if (s) S[s] = { ...S[s], name: opts.ten(a.ma), ch: a.r === rounds - 1 && an[a.ma].ck ? an[a.ma].ck : a.ma, an: a.ma, thay: { name: S[s].name, ch: S[s].ch } };
  }
  return { S, ko, games, rounds };
}
function oppOf(E, run, chars, opts) {
  const { S, ko } = bracketOf(E, run, chars, opts), cur = ko[run.round], i = cur.indexOf(0);
  return i < 0 ? null : S[cur[i ^ 1]];
}

export function createWorldTour({ storage, owner = 'guest', chars, now = () => Date.now(), random = Math.random, courts = COURTS_NOW, an = {}, tenAn = k => k, ds = chars, dsCu = chars } = {}) {
  if (!Array.isArray(chars) || !chars.length) throw new Error('world-tour: cần danh sách nhân vật');
  const key = storageKey(owner), opts = { an, ten: tenAn };
  // ds: danh sách đối thủ cho giải lập từ nay, ghi kèm vào giải. dsCu: danh sách của các giải lập trước khi có mục này.
  let mem = null, saveOk = true;
  // đọc lại trước mỗi thay đổi: tab khác có thể vừa ghi. Lần lưu trước hỏng (hết dung lượng) thì bản trong phiên mới hơn
  // bản đã lưu: dùng bản trong phiên, kẻo mất trận đang chờ hay kết quả vừa tính.
  function load() {
    if (!saveOk && mem) return mem;
    let s = null;
    try { const t = storage && storage.getItem(key); s = t ? JSON.parse(t) : null; } catch (_) { s = null; }
    mem = clean(s ?? mem, chars, an);
    return mem;
  }
  function save(s) {
    mem = s;
    try { storage && storage.setItem(key, JSON.stringify(s)); saveOk = true; } catch (_) { saveOk = false; } // thiếu dung lượng: giữ trong bộ nhớ, báo qua saveOk
    return s;
  }
  const evState = (s, id) => s.ev[id] || (s.ev[id] = { best: 0, titles: 0, done: 0 });
  const points = s => SEASON.events.reduce((n, e) => n + (s.ev[e.id] ? s.ev[e.id].best : 0), 0);
  const titles = (s, region) => SEASON.events.reduce((n, e) => n + (s.ev[e.id] && (!region || e.region === region) ? s.ev[e.id].titles : 0), 0);
  const pointsOf = (s, region) => SEASON.events.reduce((n, e) => n + (s.ev[e.id] && e.region === region ? s.ev[e.id].best : 0), 0);
  // điều kiện còn thiếu; đã mở một lần thì không khóa lại trong mùa (s.open)
  function lockInfo(s, E) {
    const u = E.unlock || {}, why = [], missing = {};
    for (const d of u.done || []) if (!(s.ev[d] && s.ev[d].done)) { why.push('Đấu xong ' + evById(d).name); (missing.done ||= []).push(d); }
    if (u.points && points(s) < u.points) { why.push('Cần ' + u.points + ' điểm (còn ' + (u.points - points(s)) + ')'); missing.points = u.points - points(s); }
    if (u.titles && titles(s) < u.titles) { why.push('Cần ' + u.titles + ' danh hiệu Tour'); missing.titles = u.titles - titles(s); }
    if (u.titlesIntl && titles(s, 'intl') < u.titlesIntl) { why.push('Cần ' + u.titlesIntl + ' cúp quốc tế (Singapore, Tokyo hoặc Paris)'); missing.titlesIntl = u.titlesIntl - titles(s, 'intl'); }
    if (s.open.includes(E.id)) return { unlocked: true, unlockReason: '', missing: {} };
    return { unlocked: !why.length, unlockReason: why.join(' · '), missing };
  }
  // ghi nhận chặng vừa đủ điều kiện để không khóa lại nếu cấu hình mùa đổi
  const markOpen = s => { for (const E of SEASON.events) if (!s.open.includes(E.id) && lockInfo(s, E).unlocked) s.open.push(E.id); };
  // chặng đang mở; sau khi tính trận so lại để báo chặng vừa mở khóa
  const openSet = s => new Set(SEASON.events.filter(e => lockInfo(s, e).unlocked).map(e => e.id));
  const newlyOpen = (s, was) => SEASON.events.filter(e => !was.has(e.id) && lockInfo(s, e).unlocked).map(e => e.id);
  const masOf = (s, ch) => s.mas[ch] || (s.mas[ch] = { m: 0, w: 0, titles: 0, xp: 0 });
  const masView = s => Object.fromEntries(chars.map(k => { const m = s.mas[k] || { m: 0, w: 0, titles: 0, xp: 0 }; return [k, { matches: m.m, wins: m.w, titles: m.titles, ...masteryLevel(m.xp) }]; }));
  const activeId = s => { let b = null; for (const [id, r] of Object.entries(s.run)) if (!b || (r.t || 0) > (s.run[b].t || 0)) b = id; return b; };
  const status = (s, E) => (s.run[E.id] ? 'dang-dau' : !lockInfo(s, E).unlocked ? 'khoa' : s.ev[E.id] && s.ev[E.id].titles ? 'vo-dich' : s.ev[E.id] && s.ev[E.id].done ? 'da-dau' : 'mo');
  function nextId(s) {
    const open = SEASON.events.filter(e => lockInfo(s, e).unlocked);
    return (open.find(e => !(s.ev[e.id] && s.ev[e.id].titles)) || open[open.length - 1] || SEASON.events[0]).id;
  }
  const courtOf = E => (courts.includes(E.court) ? E.court : E.courtTest || E.court);
  function matchCfg(E, run) {
    const opp = oppOf(E, run, dsCu, opts), rn = roundName(E.size, run.round);
    return { court: courtOf(E), courtTarget: E.court, diff: E.diff, to: TO, dbl: E.dbl, roundIdx: run.round, roundName: rn, ramp: RAMP[rn] || RAMP['Tứ kết'],
      me: run.char, mate: E.dbl ? run.mate : undefined,
      opp: opp && { name: opp.name, ch: opp.ch, ...(opp.an && run.round === run.an.r ? { an: opp.an, nha: an[opp.an].nha === E.id, que: an[opp.an].que, thay: opp.thay } : {}), ...(E.dbl ? { name2: opp.name2, ch2: opp.ch2 } : {}) } };
  }

  function wtGetSummary() {
    const s = load();
    return { season: SEASON.id, seasonName: SEASON.name, points: points(s), maxPoints: MAX_POINTS, pointsVN: pointsOf(s, 'vn'), pointsIntl: pointsOf(s, 'intl'),
      titles: titles(s), titlesVN: titles(s, 'vn'), titlesIntl: titles(s, 'intl'), activeEventId: activeId(s), nextEventId: nextId(s), mates: { ...s.mates },
      events: SEASON.events.map(E => ({ id: E.id, name: E.name, place: E.place, region: E.region, tier: E.tier, court: courtOf(E), courtTarget: E.court, dbl: E.dbl, diff: E.diff, status: status(s, E), titles: s.ev[E.id] ? s.ev[E.id].titles : 0, best: s.ev[E.id] ? s.ev[E.id].best : 0, max: E.pts[E.pts.length - 1], ...lockInfo(s, E),
        lockedChar: s.run[E.id] ? s.run[E.id].char : null, lockedMate: s.run[E.id] && E.dbl ? s.run[E.id].mate : null, roundName: s.run[E.id] ? roundName(E.size, s.run[E.id].round) : null })),
      an: Object.fromEntries(moiAn(an).filter(k => s.an.gap[k]).map(k => [k, { gap: s.an.gap[k].g, thang: s.an.gap[k].t }])), // đã gặp, đã thắng; chưa có thưởng
      mastery: masView(s), saveOk, publicOpen: WT_PUBLIC };
  }
  function wtGetEvent(id) {
    const s = load(), E = evById(id);
    if (!E) return null;
    const run = s.run[id], rounds = roundCount(E.size);
    let bracket = null, nextMatch = null;
    if (run) {
      const b = bracketOf(E, run, dsCu, opts);
      const view = i => (b.S[i].me ? { me: true, ch: b.S[i].ch, ch2: b.S[i].ch2 } : { name: b.S[i].name, ch: b.S[i].ch, name2: b.S[i].name2, ch2: b.S[i].ch2 });
      bracket = b.ko.map((slots, r) => ({ name: roundName(E.size, r), matches: (b.games[r] || []).map(g => ({ a: view(g.a), b: view(g.b), ...(g.w !== undefined ? { winner: g.w === g.a ? 'a' : 'b', sa: g.sa, sb: g.sb } : {}) })) }));
      nextMatch = matchCfg(E, run);
    }
    return { id: E.id, name: E.name, place: E.place, region: E.region, tier: E.tier, court: courtOf(E), courtTarget: E.court, dbl: E.dbl, diff: E.diff, size: E.size, rounds,
      suggestMate: E.dbl ? { ...s.mates } : null, roundNames: Array.from({ length: rounds }, (_, r) => roundName(E.size, r)),
      ...lockInfo(s, E), status: status(s, E), best: s.ev[id] ? s.ev[id].best : 0, titles: s.ev[id] ? s.ev[id].titles : 0,
      lockedChar: run ? run.char : null, lockedMate: run && E.dbl ? run.mate : null, roundIdx: run ? run.round : null,
      bracket, nextMatch, pointsTable: E.pts.slice(), rewardsPreview: null };
  }
  function wtStartEvent(id, char, mate) {
    const s = load(), E = evById(id);
    if (!E) return { ok: false, why: 'khong-co' };
    const run = s.run[id];
    if (run) return run.char === char && (!E.dbl || run.mate === mate) ? { ok: true, resumed: true } : { ok: false, why: 'dang-dau', lockedChar: run.char, lockedMate: E.dbl ? run.mate : null };
    if (!lockInfo(s, E).unlocked) return { ok: false, why: 'khoa' };
    if (!chars.includes(char) || (E.dbl && (!chars.includes(mate) || mate === char))) return { ok: false, why: 'nhan-vat' };
    s.run[id] = { id: id + '-' + now().toString(36) + '-' + Math.floor(random() * 1e6).toString(36), eventId: id, char, ...(E.dbl ? { mate } : {}),
      seed: Math.floor(random() * 2 ** 31), round: 0, res: [], pend: null, n: 0, t: now(), ds: ds.slice() };
    const nv = chonAn(E, an, s.an.cho, random);
    if (nv) s.run[id].an = nv;
    if (E.dbl) s.mates[char] = mate; // gợi ý đồng đội cũ ở giải đôi sau (Singapore mời lại cặp Hội An)
    markOpen(s);
    save(s);
    return { ok: true, resumed: false };
  }
  // lưu trận đang chờ TRƯỚC khi vào trận; token cũ (trận bỏ dở do tải lại) mất hiệu lực
  function wtPlayNextMatch(id) {
    const s = load(), E = evById(id), run = s.run[id];
    if (!E || !run) return null;
    run.n = (run.n || 0) + 1;
    const token = run.id + ':' + run.round + ':' + run.n;
    run.pend = { token, round: run.round };
    run.t = now();
    save(s);
    return { token, eventId: id, ...matchCfg(E, run) };
  }
  // người ẩn đã vào sân thật (mô hình tải được): ghi "đã gặp", một lần mỗi lượt giải
  function wtGapAn(token) {
    const s = load(), run = Object.values(s.run).find(r => r.pend && r.pend.token === token);
    if (!run || !run.an || run.round !== run.an.r) return false;
    if (!run.an.g) { run.an.g = 1; (s.an.gap[run.an.ma] ||= { g: 0, t: 0 }).g++; save(s); }
    return true;
  }
  // gặp hoặc thắng người ẩn ở Cúp Khó (index.html): dùng chung sổ đã gặp, đã thắng với World Tour, không đụng tới lượt giải nào
  function wtGhiAn(ma, thang) {
    if (!Object.hasOwn(an || {}, ma)) return null;
    const s = load(), x = (s.an.gap[ma] ||= { g: 0, t: 0 });
    if (thang) x.t++; else x.g++;
    save(s);
    return { gap: x.g, thang: x.t };
  }
  // kết thúc lượt giải: đếm số lần vào tới bán kết sân nhà mà chưa gặp chủ nhà (bảo hiểm lần thứ ba)
  function demCho(s, E, run) {
    const nha = Object.keys(an).find(k => an[k].nha === E.id);
    if (!nha || run.round < roundCount(E.size) - 2) return;
    if (run.an && run.an.g && run.an.ma === nha) delete s.an.cho[nha]; else s.an.cho[nha] = num(s.an.cho[nha]) + 1;
  }
  // một kết quả chỉ tính một lần: token phải khớp trận đang chờ và chưa từng dùng
  function wtFinishMatch(token, kq) {
    const s = load();
    if (typeof token !== 'string' || s.used.includes(token)) return null;
    const id = Object.keys(s.run).find(k => s.run[k].pend && s.run[k].pend.token === token);
    if (!id) return null;
    const was = openSet(s), E = evById(id), run = s.run[id], r = run.round, rounds = roundCount(E.size), won = !!(kq && kq.won);
    const sa = num(kq && kq.sa), sb = num(kq && kq.sb), rn = roundName(E.size, r);
    run.res[r] = { won, sa, sb };
    run.pend = null;
    s.used = [...s.used, token].slice(-USED_MAX);
    const ev = evState(s, id), oldBest = ev.best;
    const champ = won && r === rounds - 1, ended = !won || champ, wins = won ? r + 1 : r;
    ev.best = Math.max(ev.best, E.pts[wins]);
    const mas = masOf(s, run.char), lv0 = masteryLevel(mas.xp).level;
    const xp = (won ? MASTERY.win : MASTERY.loss) + (champ ? MASTERY.title : 0);
    mas.m++; if (won) mas.w++; if (champ) mas.titles++; mas.xp += xp;
    if (champ) ev.titles++;
    if (won && run.an && run.an.g && run.an.r === r) (s.an.gap[run.an.ma] ||= { g: 1, t: 0 }).t++;
    if (ended) { ev.done = 1; demCho(s, E, run); delete s.run[id]; } else { run.round++; run.t = now(); }
    const unlocked = newlyOpen(s, was);
    markOpen(s);
    const res = { eventId: id, eventName: E.name, won, sa, sb, roundName: rn, status: champ ? 'vo-dich' : won ? 'tiep' : 'dung',
      pointsGained: ev.best - oldBest, best: ev.best, points: points(s),
      mastery: { char: run.char, xpGained: xp, ...masteryLevel(mas.xp), levelUp: masteryLevel(mas.xp).level > lv0 },
      unlocked, next: champ || !won ? { eventId: nextId(s) } : { eventId: id, roundName: roundName(E.size, run.round) } };
    s.last = res;
    save(s);
    return res;
  }
  // bỏ giải: điểm theo các vòng đã thắng đã được tính sau mỗi trận; chỉ đánh dấu đã đấu nếu có ít nhất một trận
  function wtAbandonEvent(id) {
    const s = load(), E = evById(id), run = s.run[id];
    if (!E || !run) return null;
    // Mùa 1: bỏ giải giữ điểm đã đạt, không cấp hoàn thành mới (không mở chặng cần 'đấu xong'), không xóa hoàn thành đã có
    const was = openSet(s), ev = evState(s, id);
    demCho(s, E, run);
    delete s.run[id];
    const unlocked = newlyOpen(s, was);
    markOpen(s);
    const res = { eventId: id, eventName: E.name, won: false, roundName: roundName(E.size, run.round), status: 'bo', pointsGained: 0, best: ev.best, points: points(s),
      mastery: { char: run.char, xpGained: 0, ...masteryLevel((s.mas[run.char] || { xp: 0 }).xp), levelUp: false }, unlocked, next: { eventId: nextId(s) } };
    s.last = res;
    save(s);
    return res;
  }
  const wtGetLastResult = () => load().last;
  return { key, wtGetSummary, wtGetEvent, wtStartEvent, wtPlayNextMatch, wtGapAn, wtGhiAn, wtFinishMatch, wtAbandonEvent, wtGetLastResult };
}
