// Đồ theo mùa: danh sách món, giá, hình, chỉ số và luồng nhận quà của máy khách. Phần SQL ở supabase/test/ban-theo-mua.test.mjs.
import { deo } from '../site/portrait-deo.mjs';
import { coVe, anhVe } from '../site/portrait-ve.mjs';
import { hinhMon, moiNguoi } from '../site/shop-art.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { seasons, seasonCatalog, seasonGifts, phuKienMua, localSeasons } from '../site/do-mua.mjs';
import { catalog, dailyIds, quote } from '../site/shop-catalog.mjs';
import { gearCatalog } from '../site/gia-trang-bi.mjs';
import { slotOf } from '../site/wardrobe.mjs';
import { lookStats } from '../site/chi-so-do.mjs';
import { createShopClient, formatShopError } from '../site/shop-api.mjs';

const KEYS = ['moon', 'truu', 'lyn', 'su', 'ian', 'kens', 'minh', 'lan', 'camille'], co = p => existsSync(new URL('../site/' + p, import.meta.url)), doc = p => readFileSync(new URL('../site/' + p, import.meta.url), 'utf8');

test('Món theo mùa không trùng mã cũ, không vào ưu đãi ngày, giá cao hơn món thường 50%', () => {
  const cu = new Set([...catalog, ...gearCatalog].map(i => i.id));
  for (const i of [...seasonCatalog, ...seasonGifts]) assert.ok(!cu.has(i.id), i.id);
  for (let d = 0; d < 60; d++) assert.ok(!dailyIds(seasons[0].from + d * 86400000).some(id => seasonCatalog.some(i => i.id === id)));
  // Mũ chưa có món thường trong Cửa hàng: giá riêng Trung duyệt 26/12/2026.
  const thuong = { 'Trang phục': 'bo-cipu', 'Vợt': 'vot-la-dua', 'Giày': 'giay-may-trang', 'Băng tay': 'bang-song', 'Vớ': 'vo-song', 'Kính': 'kinh-song' }, moi = [...catalog, ...gearCatalog];
  for (const i of seasonCatalog) {
    const g = i.group === 'Mũ' ? { week: 120, month: 350 } : moi.find(x => x.id === thuong[i.group]); assert.equal(i.week, g.week * 1.5, i.id); assert.equal(i.month, g.month * 1.5, i.id); assert.equal(i.buy, i.month * 3, i.id);
    assert.equal(quote(i, 'week', seasons[0].from, [], {}).cost, i.week);
  }
});
const THEM = { 'mua-dong-2027': ['Giày', 'Mũ', 'Băng tay', 'Kính', 'Vớ'], 'tet-2027': ['Giày', 'Mũ', 'Băng tay', 'Kính', 'Vớ'] }; // hai bộ đủ tám món (kể cả vệt tặng): Sương Núi, Cánh Mai
test('Mỗi mùa có một bộ, một vợt, một quà và phụ kiện cùng bộ nếu có; mở đúng ngày giờ Việt Nam, không có ngày đóng', () => {
  for (const s of seasons) {
    assert.deepEqual(seasonCatalog.filter(i => i.season === s.id).map(i => i.group), ['Trang phục', 'Vợt', ...THEM[s.id] || []]); assert.ok(seasonGifts.some(g => g.id === s.gift));
    const co = (t, to = s.to) => localSeasons(t, [{ ...s, to }]).some(x => x.id === s.id), het = s.from + 86400000;
    assert.ok(co(s.from) && !co(s.from - 1) && co(s.from + 3650 * 86400000)); // bán mãi
    assert.ok(co(het - 1, het) && !co(het, het)); // mùa có hạn thì đóng đúng giờ
  }
  assert.equal(new Date(seasons[0].from).toISOString(), '2026-12-23T17:00:00.000Z'); // 0 giờ 24/12 giờ Việt Nam
  assert.ok(localSeasons(seasons.at(-1).from).every(s => s.open && s.endsAt === null));
  // Mùa chưa tới ngày thì không lên Cửa hàng: Giáng Sinh và Năm Mới mở 24/12, Mùa Đông 26/12 (mở sớm, trước là 11/1), Tết 27/12 (mở sớm, trước là 23/1), Xuân 1/3, Hè 1/6, Trung Thu 1/9, Halloween 15/10/2027.
  assert.deepEqual(seasons.map(s => localSeasons(s.from).length), [2, 2, 3, 4, 5, 6, 7, 8]); assert.equal(localSeasons(seasons[2].from - 1).length, 2); assert.equal(localSeasons(seasons[3].from - 1).length, 3);
});
test('Đủ hình thẻ, tranh mặc của chín người, mặt vợt, họa tiết trong trận', () => {
  for (const i of [...seasonCatalog, ...seasonGifts]) assert.ok(co('items/o/' + i.id + '.webp'), i.id);
  const neon = doc('neon-v2.mjs'), vot = doc('cosmetics-3d.mjs'), fx = doc('cosmetics-fx.mjs'), tranh = doc('portrait-205.mjs');
  for (const { id } of seasonCatalog) {
    if (slotOf(id) === 'bo') { for (const k of KEYS) assert.ok(coVe(id, k) ? co(`full/${anhVe(k)}`) : co(`full/bo/${k}-${id}.webp`), k + id); assert.ok(neon.includes(`'${id}'`) && tranh.includes(`'${id}'`), id); }
    else if (slotOf(id) === 'giay') { assert.ok(vot.includes(`'${id}': {`) && doc('portrait-shoe.mjs').includes(`'${id}':{`), id); assert.equal(Object.values(lookStats[id]).reduce((a, b) => a + b, 0), 2, id); }
    else if (slotOf(id) === 'mu') { assert.ok(co('items/mu/' + id + '.webp') && doc('portrait-mu.mjs').includes(`'${id}': {`), id); assert.deepEqual(Object.values(lookStats[id]), [1], id); }
    else if (phuKienMua.some(i => i.id === id)) assert.equal(slotOf(id), null, id);
    else { assert.equal(slotOf(id), 'vot'); assert.ok(co('items/' + id + '.webp') && vot.includes(`'${id}': {`), id); assert.equal(Object.values(lookStats[id]).reduce((a, b) => a + b, 0), 2, id); }
  }
  for (const g of seasonGifts.filter(g => g.group === 'Vệt bóng')) { assert.ok(fx.includes(`'${g.id}': {`), g.id); assert.equal(slotOf(g.id), 'vet'); }
  const inTranh = neon.match(/inTranh=\[([^\]]*)\]/)[1].match(/bo-[\w-]+/g); for (const id of inTranh) assert.ok(co(`neon/vai-${id}.webp`), id); // bộ in tranh lớn cần tấm vải cho trận
  for (const g of seasonGifts.filter(g => g.group === 'Bóng')) { assert.ok(fx.includes(`'${g.id}'`) && tranh.includes(`'${g.id}':[`), g.id); assert.equal(slotOf(g.id), 'bong'); }
  const deo = doc('portrait-deo.mjs');
  for (const g of [...seasonGifts, ...phuKienMua].filter(g => ['Vớ', 'Băng tay', 'Kính'].includes(g.group))) { // nằm ở Vật phẩm, 1 điểm chỉ số, không có giá, đeo được trên cả chín người
    const m = doc('index.html').match(new RegExp(`\\{id:'${g.id}'[^}]*\\}[^}]*\\}`))[0]; assert.match(m, { 'Vớ': /t:'vo'.*speed:1/, 'Băng tay': /t:'tay'.*vreflex:1/, 'Kính': /t:'kinh'.*win:1/ }[g.group], g.id); assert.doesNotMatch(m, /price:/); if (g.id.endsWith('canh-mai')) for (const k of KEYS) assert.ok(coVe(g.id, k) || deo.match(new RegExp(`^ ${k}: .*"${g.id}":`, 'm')), g.id + k); // Cánh Mai có tranh vẽ riêng cho từng người
    else assert.equal(deo.split(`"${g.id}":`).length - 1, KEYS.length + 5, g.id); // thêm Mr.Pick và bốn người ẩn vẽ sẵn đồ
   
    if (g.group !== 'Kính') assert.ok(co(`items/deo/${g.id}.webp`), g.id); // tấm vải trong trận
    if (g.group === 'Vớ' && seasonGifts.includes(g)) assert.ok(m.includes('ong:1') && co(`items/${g.id}.webp`), g.id);
  }
});
test('Nhận quà: máy chủ quyết định, chưa đủ thì báo số trận, nhận xong vào tủ đồ, đổi tài khoản giữa chừng thì bỏ', async () => {
  let uid = 'a', tra; const goi = [], mua = () => localSeasons(seasons[0].from);
  const shop = createShopClient({ getUid: () => uid, nowFn: () => seasons[0].from, rpc: async (fn, b) => { goi.push([fn, b]); return fn === 'pik_shop_state' ? { now: seasons[0].from, catalog, inventory: [], inv_rev: 1, wallet: { stars: 5, rev: 1 }, seasons: mua() } : tra(); } });
  assert.equal(shop.state.seasons, null); await shop.loadState(); assert.equal(shop.state.seasons.length, 2);
  const s = seasons[0]; tra = () => ({ ok: false, reason: 'not_done', progress: 3, target: 5, wallet: { stars: 5, rev: 1 }, inv_rev: 1 });
  let r = await shop.claimGift(s.id); assert.equal(formatShopError(r), 'Mới thắng 3/5 trận trong mùa.'); assert.equal(shop.state.seasons[0].progress, 3);
  tra = () => ({ ok: true, item: s.gift, entry: { id: s.gift, permanent: true, active: true }, wallet: { stars: 5, rev: 1 }, inv_rev: 2 });
  r = await shop.claimGift(s.id); assert.ok(r.ok && shop.state.inventory[s.gift]?.permanent && shop.state.seasons[0].claimed); assert.deepEqual(goi.at(-1), ['pik_event_claim', { p_event: s.id }]);
  tra = () => { uid = 'b'; return { ok: true, item: 'x' }; }; assert.ok((await shop.claimGift(seasons[1].id)).stale);
  uid = 'a'; tra = () => { throw Error('mất mạng'); }; assert.equal((await shop.claimGift(seasons[1].id)).reason, 'error'); assert.equal(shop.state.buying, false);
});
test('Máy chủ chưa có bán theo mùa: danh sách mùa rỗng', async () => {
  const shop = createShopClient({ getUid: () => 'a', nowFn: () => seasons[0].from, rpc: async () => ({ now: seasons[0].from, catalog, inventory: [], inv_rev: 1, wallet: { stars: 0, rev: 1 } }) });
  await shop.loadState(); assert.deepEqual(shop.state.seasons, []);
});
test('Bộ Cánh Mai: mỗi người một áo, một mũ riêng; có vải trong trận, hình trong ô, mặt nạ xoá khớp tờ gộp', () => {
  const neon = doc('neon-v2.mjs'); assert.ok(moiNguoi.has('bo-tet') && moiNguoi.has('mu-canh-mai') && co('items/mat/vot-li-xi.webp'));
  for (const k of KEYS) { assert.ok(co(`neon/vai-bo-tet-${k}.webp`) && neon.includes(`'${k}'`), k); for (const id of moiNguoi) { assert.equal(hinhMon(id, k), `items/o/${id}-${k}.webp`); assert.ok(co(hinhMon(id, k)), id + k); } }
  for (const k of KEYS.filter(k => coVe('bo-tet', k))) for (const id of ['giay-canh-mai', 'vo-canh-mai', 'bang-canh-mai']) assert.ok(coVe(id, k) || k === 'camille', id + k);
  assert.equal(coVe('mu-canh-mai', 'ian'), false); // băng đô của Lynh lẩn trong tóc, dùng cách vẽ chung
  assert.equal(coVe('bo-tet', 'mrpick'), false); assert.equal(coVe(undefined, 'moon'), false);
});

test('Kính Cánh Mai: hai dáng nam nữ, tròng trong thấy mắt, đủ trên tranh và trong trận', () => {
  assert.notEqual(hinhMon('kinh-canh-mai', 'moon'), hinhMon('kinh-canh-mai', 'truu')); assert.ok(co(hinhMon('kinh-canh-mai', 'moon')) && co(hinhMon('kinh-canh-mai', 'truu')));
  assert.match(doc('index.html'), /chatKinh\([^;]*id==='kinh-basic'\|\|id==='kinh-canh-mai'\)/); // chỉ hai món này tròng trong, món khác vẫn đặc
  for (const k of KEYS) {
    assert.ok(deo[k]['kinh-canh-mai']?.length, k); const b = readFileSync(new URL(`../site/kinh-${k}.glb`, import.meta.url)), n = b.readUInt32LE(12), g = JSON.parse(b.subarray(20, 20 + n)), v = g.bufferViews[g.images[0].bufferView], w = b.subarray(28 + n + (v.byteOffset || 0));
    assert.ok(g.meshes.some(m => m.name === 'kinh-canh-mai'), k); assert.equal(w.toString('latin1', 12, 16), 'VP8X', k); assert.ok(w[20] & 0x10, k + ': ảnh phải có kênh trong suốt');
  }
});
