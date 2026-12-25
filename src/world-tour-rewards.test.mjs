// World Tour · phần thưởng (WT3): site/world-tour-rewards.mjs nối với lõi WT1 site/world-tour.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createWorldTour, SEASON } from '../site/world-tour.mjs';
import { createTourRewards, CATALOG, SLOTS, COMEBACK, rewardsKey } from '../site/world-tour-rewards.mjs';

const CHARS = ['moon', 'truu', 'lyn', 'su', 'ian', 'kens'];
function mem(init = {}) {
  const m = new Map(Object.entries(init));
  return { m, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
}
let clock = 1_700_000_000_000;
const now = () => (clock += 1000);
// một hồ sơ: lõi WT1 + phần thưởng, cùng bộ nhớ và owner
function profile(storage = mem(), owner = 'guest') {
  const wt = createWorldTour({ storage, owner, chars: CHARS, now });
  const rw = createTourRewards({ storage, owner, chars: CHARS, now });
  // đánh một trận rồi báo phần thưởng; deficit: điểm bị dẫn lớn nhất
  function play(id, won, deficit) {
    const m = wt.wtPlayNextMatch(id), r = wt.wtFinishMatch(m.token, { won, sa: won ? 11 : 6, sb: won ? 6 : 11 });
    const a = rw.wtApplyResult({ token: m.token, match: m, result: r, summary: wt.wtGetSummary(), maxDeficit: deficit });
    return { m, r, a };
  }
  const start = (id, char = 'moon', mate) => wt.wtStartEvent(id, char, SEASON.events.find(e => e.id === id).dbl ? (mate || 'kens') : undefined);
  function champ(id, char, mate) { start(id, char, mate); const ids = []; let x; do { x = play(id, true); ids.push(...x.a.newIds); } while (x.r.status === 'tiep'); return ids; }
  return { storage, wt, rw, play, start, champ };
}

test('WT3-1 danh mục: id duy nhất, slot hợp lệ, chặng có thật, mỗi chặng đủ ba mốc; trùng mục 6–8 chỉ một vật phẩm', () => {
  const ids = CATALOG.map(x => x.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const x of CATALOG) {
    assert.ok(x.slot === null || SLOTS.includes(x.slot), x.id);
    if (x.eventId) assert.ok(SEASON.events.some(e => e.id === x.eventId), x.id);
    assert.ok(['thuong', 'hiem', 'huyen-thoai'].includes(x.rarity));
  }
  for (const E of SEASON.events) for (const t of ['firstMatch', 'firstWin', 'champion'])
    assert.ok(CATALOG.some(x => x.condition.type === t && x.condition.eventId === E.id), E.id + ' ' + t);
  // Trang phục tuyển Việt Nam (mục 6, 7, 8), Đêm Phố Hội, Tia Chớp Tokyo: mỗi bộ một id
  for (const name of ['tuyển Việt Nam', 'Đêm Phố Hội', 'Tia Chớp Tokyo']) assert.equal(CATALOG.filter(x => x.name.includes(name)).length, 1, name);
  const rw = createTourRewards({ storage: mem(), chars: CHARS });
  assert.deepEqual(rw.wtGetCatalog().map(x => x.id), ids);
  assert.deepEqual(Object.keys(rw.wtGetCatalog()[0]).sort(), ['condition', 'eventId', 'id', 'kind', 'name', 'rarity', 'slot']);
});

test('WT3-2 thua bán kết Cipu lần đầu: nhãn dán Hồ Gươm và bộ Bình Minh Hồ Tây; thi lại vô địch: băng cổ tay, vợt, huy chương, vớ của bộ vô địch; không cấp lại', () => {
  const P = profile();
  P.start('cipu-open');
  assert.deepEqual(P.play('cipu-open', false).a.newIds.sort(), ['ao-binh-minh-ho-tay', 'nhan-ho-guom']);
  const got = P.champ('cipu-open', 'lyn');
  assert.deepEqual(got.sort(), ['bang-co-tay-la-sau', 'huy-chuong-dau-tien', 'vo-vo-dich', 'vot-binh-minh-ho-tay']);
  assert.deepEqual(P.champ('cipu-open', 'su'), [], 'vô địch lại không cấp trùng');
  const r = P.rw.wtGetRewards('moon');
  assert.equal(r.ownedIds.length, 6); assert.deepEqual(r.unseenIds.sort(), r.ownedIds.slice().sort()); assert.deepEqual(r.equipped, {});
});

test('WT3-3 chống cộng trùng: gọi lại cùng token, kể cả sau tải lại; lượt bỏ giải và kết quả lạ không cấp', () => {
  const S = mem(), P = profile(S);
  P.start('cipu-open');
  const m = P.wt.wtPlayNextMatch('cipu-open'), r = P.wt.wtFinishMatch(m.token, { won: true, sa: 11, sb: 3 });
  const a1 = P.rw.wtApplyResult({ token: m.token, match: m, result: r, summary: P.wt.wtGetSummary() });
  assert.deepEqual(a1.newIds.sort(), ['ao-binh-minh-ho-tay', 'bang-co-tay-la-sau', 'nhan-ho-guom']);
  assert.deepEqual(P.rw.wtApplyResult({ token: m.token, match: m, result: r }).why, 'da-tinh');
  const again = createTourRewards({ storage: S, chars: CHARS }); // tải lại trang
  assert.deepEqual(again.wtApplyResult({ token: m.token, match: m, result: r }), { newIds: [], saveOk: true, why: 'da-tinh' });
  const ab = P.wt.wtAbandonEvent('cipu-open');
  assert.equal(P.rw.wtApplyResult({ token: 'bo-1', result: ab }).why, 'bo-giai');
  assert.equal(P.rw.wtApplyResult({ token: 'x', result: { eventId: 'la' } }).why, 'khong-hop-le');
  assert.equal(P.rw.wtApplyResult({}).why, 'khong-hop-le');
  assert.equal(P.rw.wtGetRewards('moon').ownedIds.length, 3);
});

test('WT3-4 mặc đồ: chỉ đồ đã có và mặc được; riêng từng nhân vật; không tự mặc khi nhận; tháo khôi phục chỗ trống', () => {
  const P = profile();
  P.champ('cipu-open');
  assert.deepEqual(P.rw.wtGetRewards('moon').equipped, {}, 'không tự mặc');
  assert.deepEqual(P.rw.wtEquip('moon', 'vot-binh-minh-ho-tay'), { ok: true });
  assert.deepEqual(P.rw.wtEquip('lyn', 'ao-binh-minh-ho-tay'), { ok: true });
  assert.deepEqual(P.rw.wtEquip('moon', 'nhan-ho-guom'), { ok: false, why: 'khong-mac-duoc' });
  assert.deepEqual(P.rw.wtEquip('moon', 'ao-tuyen-viet-nam'), { ok: false, why: 'chua-co' });
  assert.deepEqual(P.rw.wtEquip('pikachu', 'vot-binh-minh-ho-tay'), { ok: false, why: 'nhan-vat' });
  assert.deepEqual(P.rw.wtEquip('moon', 'khong-co'), { ok: false, why: 'khong-co' });
  assert.deepEqual(P.rw.wtGetRewards('moon').equipped, { paddle: 'vot-binh-minh-ho-tay' });
  assert.deepEqual(P.rw.wtGetRewards('lyn').equipped, { outfit: 'ao-binh-minh-ho-tay' });
  assert.deepEqual(P.rw.wtUnequip('moon', 'paddle'), { ok: true });
  assert.deepEqual(P.rw.wtGetRewards('moon').equipped, {});
  assert.deepEqual(P.rw.wtUnequip('moon', 'canh'), { ok: false, why: 'slot' });
  P.rw.wtMarkSeen(['vot-binh-minh-ho-tay', 'ao-tuyen-viet-nam']);
  const r = P.rw.wtGetRewards('moon');
  assert.ok(!r.unseenIds.includes('vot-binh-minh-ho-tay')); assert.ok(r.ownedIds.includes('vot-binh-minh-ho-tay'), 'đã xem vẫn sở hữu');
});

test('WT3-5 đi trọn mùa: mọi vật phẩm có điều kiện từ kết quả đều nhận đủ; một trận đạt nhiều mốc; New York cấp cả vợt World Tour và bộ đăng quang nếu là cúp quốc tế đầu tiên', () => {
  const Q = profile();
  for (const E of SEASON.events.slice(0, 7)) Q.champ(E.id, 'moon', 'kens');
  const last = Q.champ('world-finals', 'moon');
  assert.ok(last.includes('cup-vang') && last.includes('ao-nha-vo-dich') && last.includes('danh-hieu-legend') && last.includes('hao-quang-legend') && last.includes('ao-legend'),
    'trận cuối đạt nhiều mốc: ' + last.join(','));
  const own = Q.rw.wtGetRewards('moon').ownedIds;
  const needsExtra = CATALOG.filter(x => x.condition.type === 'comeback').map(x => x.id);
  assert.deepEqual(CATALOG.map(x => x.id).filter(id => !own.includes(id)).sort(), needsExtra.sort(), 'chỉ thiếu mốc cần số liệu lội ngược dòng');
  // New York là cúp quốc tế đầu tiên (World Finals đã mở trong dữ liệu WT1)
  const S = mem({ 'pik_wt_v1:guest': JSON.stringify({ v: 2, season: 'mua-1', ev: {}, run: {}, mas: {}, last: null, used: [], open: ['world-finals'], mates: {} }) });
  const N = profile(S);
  const ny = N.champ('world-finals', 'su');
  assert.ok(ny.includes('vot-world-tour') && ny.includes('cup-vang') && ny.includes('ao-nha-vo-dich') && ny.includes('huy-chuong-dau-tien'),
    'cúp quốc tế đầu tiên + vô địch World Finals + danh hiệu đầu tiên cùng một trận: ' + ny.join(','));
});

test('WT3-6 Song Hành và Song Kiếm theo cùng một cặp, không kể thứ tự; đổi cặp thì không tính', () => {
  const S = mem({ 'pik_wt_v1:guest': JSON.stringify({ v: 2, season: 'mua-1', ev: {}, run: {}, mas: {}, last: null, used: [], open: ['lantern-masters', 'singapore-open', 'paris-invitational'], mates: {} }) });
  const P = profile(S);
  P.start('lantern-masters', 'moon', 'su'); P.play('lantern-masters', true); P.play('lantern-masters', false);
  P.start('singapore-open', 'su', 'moon'); const s1 = P.play('singapore-open', true); P.play('singapore-open', false);
  assert.ok(!s1.a.newIds.includes('khung-song-hanh'));
  P.start('paris-invitational', 'lyn', 'moon'); P.play('paris-invitational', true); P.play('paris-invitational', false);
  assert.equal(P.rw.wtGetRewards('moon').progress['khung-song-hanh'].current, 2, 'cặp khác không cộng');
  P.start('paris-invitational', 'moon', 'su'); const s3 = P.play('paris-invitational', true);
  assert.ok(s3.a.newIds.includes('khung-song-hanh'), 'Song Hành ở trận thắng thứ ba của cùng cặp');
  assert.ok(!P.rw.wtGetRewards('moon').ownedIds.includes('ao-song-kiem'));
  P.play('paris-invitational', true); P.play('paris-invitational', true);
  P.start('lantern-masters', 'su', 'moon'); while (P.play('lantern-masters', true).r.status === 'tiep');
  P.start('singapore-open', 'moon', 'su'); let last; do last = P.play('singapore-open', true); while (last.r.status === 'tiep');
  assert.ok(last.a.newIds.includes('ao-song-kiem'));
});

test('WT3-7 Ngược Dòng (1 trận) và Phượng Hoàng (3 trận khác nhau) theo maxDeficit; thua hay thiếu số liệu không tính', () => {
  const P = profile();
  P.start('cipu-open');
  assert.ok(!P.play('cipu-open', false, 8).a.newIds.includes('huy-hieu-nguoc-dong'), 'thua không tính');
  P.start('cipu-open'); assert.ok(!P.play('cipu-open', true).a.newIds.includes('huy-hieu-nguoc-dong'), 'không có số liệu');
  assert.ok(!P.play('cipu-open', true, COMEBACK - 1).a.newIds.includes('huy-hieu-nguoc-dong'), 'dẫn 4 chưa đủ');
  P.start('cipu-open'); assert.ok(P.play('cipu-open', true, COMEBACK).a.newIds.includes('huy-hieu-nguoc-dong'));
  P.play('cipu-open', true, 6);
  assert.equal(P.rw.wtGetRewards('moon').progress['ao-phuong-hoang'].current, 2);
  P.start('cipu-open'); assert.ok(P.play('cipu-open', true, 7).a.newIds.includes('ao-phuong-hoang'));
});

test('WT3-8 đối soát: khôi phục quà thiếu có bằng chứng trong summary WT1; không suy cặp hay lội ngược dòng', () => {
  const S = mem(), P = profile(S);
  P.start('lantern-masters', 'moon', 'su');
  // giả lập: kết quả WT1 đã lưu nhưng trình duyệt tắt trước khi báo phần thưởng
  const raw = { v: 2, season: 'mua-1', ev: { 'cipu-open': { best: 100, titles: 1, done: 1 }, 'park-series': { best: 165, titles: 0, done: 1 }, 'lantern-masters': { best: 180, titles: 0, done: 1 } },
    run: {}, mas: {}, last: null, used: [], open: [], mates: {} };
  S.setItem('pik_wt_v1:guest', JSON.stringify(raw));
  const rw = createTourRewards({ storage: S, chars: CHARS });
  const got = rw.wtReconcile(createWorldTour({ storage: S, chars: CHARS }).wtGetSummary()).newIds.sort();
  assert.deepEqual(got, ['ao-binh-minh-ho-tay', 'ao-rong-song-han', 'bang-co-tay-la-sau', 'buu-thiep-cau-rong', 'huy-chuong-dau-tien', 'khung-den-long', 'mu-song-bien', 'nhan-ho-guom', 'nhan-hoa-dang', 'vo-vo-dich', 'vot-binh-minh-ho-tay'].sort());
  assert.deepEqual(rw.wtReconcile(createWorldTour({ storage: S, chars: CHARS }).wtGetSummary()).newIds, [], 'đối soát lại không cấp trùng');
  assert.equal(rw.wtGetRewards('moon').progress['khung-song-hanh'].current, 0, 'không suy cặp');
  assert.equal(rw.wtGetRewards('moon').progress['huy-hieu-nguoc-dong'].current, 0);
});

test('WT3-9 khách và tài khoản tách biệt; hết dung lượng giữ trong phiên; dữ liệu hỏng không ném lỗi; không đụng ví, cửa hàng, DOM', () => {
  const S = mem({ pik_wallet: '42', pik_items: '[]' });
  const g = profile(S), u = profile(S, 'u:abc');
  g.champ('cipu-open');
  assert.equal(g.rw.key, 'pik_wtr_v1:guest'); assert.equal(u.rw.key, 'pik_wtr_v1:u:abc'); assert.equal(rewardsKey('lạ'), 'pik_wtr_v1:guest');
  assert.equal(u.rw.wtGetRewards('moon').ownedIds.length, 0);
  assert.equal(S.m.get('pik_wallet'), '42'); assert.equal(S.m.get('pik_items'), '[]');
  // hết dung lượng
  let full = false;
  const Q = { getItem: k => S.getItem(k), setItem: (k, v) => { if (full) throw Object.assign(new Error('q'), { name: 'QuotaExceededError' }); S.setItem(k, v); } };
  const wt = createWorldTour({ storage: S, owner: 'u:q', chars: CHARS, now }), rw = createTourRewards({ storage: Q, owner: 'u:q', chars: CHARS, now });
  wt.wtStartEvent('cipu-open', 'moon'); full = true;
  const m = wt.wtPlayNextMatch('cipu-open'), r = wt.wtFinishMatch(m.token, { won: true, sa: 11, sb: 2 });
  const a = rw.wtApplyResult({ token: m.token, match: m, result: r });
  assert.equal(a.saveOk, false); assert.equal(rw.wtGetRewards('moon').ownedIds.length, 3, 'giữ trong phiên');
  full = false; rw.wtMarkSeen([]);
  assert.equal(createTourRewards({ storage: S, owner: 'u:q', chars: CHARS }).wtGetRewards('moon').ownedIds.length, 3, 'lần lưu sau ghi đủ');
  for (const bad of ['{', 'null', '[]', '{"v":1,"season":"khac"}', '{"v":1,"season":"mua-1","owned":{"la":1,"nhan-ho-guom":"x"},"eq":{"moon":{"paddle":"nhan-ho-guom"}},"pairs":{"a+b":{}}}'])
    assert.doesNotThrow(() => createTourRewards({ storage: mem({ 'pik_wtr_v1:guest': bad }), chars: CHARS }).wtGetRewards('moon'), bad);
  const src = fs.readFileSync(new URL('../site/world-tour-rewards.mjs', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
  for (const bad of ['document', 'window', 'localStorage', 'fetch(', 'pik_wallet', 'pik_items', 'STAR', 'earn(']) assert.ok(!src.includes(bad), bad);
});
