// Quà World Tour trong Tủ đồ: đủ hình, đủ chỗ mặc, quyền chỉ theo phần thưởng World Tour, chỉ số đúng luật. Điều kiện cấp quà ở world-tour-rewards.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { quaTour, tourWear, tourGear, NHOM, KHUNG, datKhung } from '../site/do-tour.mjs';
import { CATALOG, createTourRewards } from '../site/world-tour-rewards.mjs';
import { createWardrobe, slotOf, outfits } from '../site/wardrobe.mjs';
import { lookStats } from '../site/chi-so-do.mjs';
import { gearPaddles } from '../site/portrait-paddle.mjs';
import { deo } from '../site/portrait-deo.mjs';
import { catalog } from '../site/shop-catalog.mjs';
import { gearCatalog } from '../site/gia-trang-bi.mjs';
import { seasonCatalog, seasonGifts } from '../site/do-mua.mjs';

const KEYS = ['moon', 'truu', 'lyn', 'su', 'ian', 'kens', 'minh', 'lan', 'mrpick'], co = p => existsSync(new URL('../site/' + p, import.meta.url)), doc = p => readFileSync(new URL('../site/' + p, import.meta.url), 'utf8');

test('Đủ 42 món, đúng nhóm, câu cách nhận không trống, không trùng mã với đồ Cửa hàng', () => {
  assert.equal(quaTour.length, 42); assert.equal(quaTour.length, CATALOG.length);
  const dem = Object.fromEntries(NHOM.map(([k]) => [k, quaTour.filter(x => x.nhom === k).length])); assert.deepEqual(dem, { bo: 12, vot: 6, pk: 6, khung: 5, st: 13 });
  const cua = new Set([...catalog, ...gearCatalog, ...seasonCatalog, ...seasonGifts].map(i => i.id));
  for (const x of quaTour) { assert.ok(x.cach.length > 8 && !/undefined/.test(x.cach), x.id); assert.ok(!cua.has(x.id), x.id); assert.ok(co(`items/o/${x.id}.webp`), x.id); }
  assert.deepEqual(['mu-song-bien', 'bang-tran-sao-vang', 'mu-hoang-hon'].map(id => { const x = quaTour.find(x => x.id === id); return [x.name, x.mac]; }), [['Vớ Sóng Biển', 'vo'], ['Băng tay Sao Vàng', 'tay'], ['Kính Hoàng Hôn', 'kinh']]);
});
test('Mười hai bộ và sáu vợt có tranh cho chín người, có hình trong trận', () => {
  const neon = doc('neon-v2.mjs').match(/inTranh=\[([^\]]*)\]/)[1], vot = doc('cosmetics-3d.mjs');
  for (const { id } of tourWear) {
    if (slotOf(id) === 'bo') { for (const k of KEYS) assert.ok(co(`full/bo/${k}-${id}.webp`), k + id); assert.ok(neon.includes(`'${id}'`) && co(`neon/vai-${id}.webp`), id); }
    else { assert.equal(slotOf(id), 'vot'); assert.ok(co(`items/${id}.webp`) && gearPaddles[id] && vot.includes(`'${id}': {`), id); }
  }
});
test('Vợt cộng 2 điểm như vợt tốt nhất ở Cửa hàng; áo và phụ kiện World Tour không có chỉ số', () => {
  for (const { id } of tourWear) assert.equal(Object.values(lookStats[id] || {}).reduce((a, b) => a + b, 0), slotOf(id) === 'vot' ? 2 : 0, id);
  for (const g of tourGear) { assert.deepEqual(g.st, {}, g.id); for (const k of KEYS) assert.ok(deo[k][g.id], k + g.id); }
  assert.deepEqual(tourGear.map(g => g.t).sort(), ['kinh', 'tay', 'tay', 'tay', 'vo']); assert.ok(co('items/mu-song-bien.webp'));
  assert.match(doc('index.html'), /gear:\(\)=>ITEMS\.filter\(i=>!giuHan\(i\.id\)&&!i\.tour\)/); // không bày ở Cửa hàng
});
test('Quyền mặc chỉ theo phần thưởng World Tour của đúng tài khoản, không theo kho máy chủ hay hồ sơ', async () => {
  let uid = 'a', coQua = new Set(); const eq = {}, id = 'ao-legend', vot = 'vot-ban-do-sao';
  const w = createWardrobe({ uid: () => uid, equipment: () => eq, save() {}, now: () => 10, tour: () => coQua, read: () => ({ now: 1000, inventory: [{ id, permanent: true }] }) });
  await w.refresh(); assert.equal(w.status(id).allowed, false); assert.equal(w.equip('moon', id), false);
  coQua = new Set([id, vot]); assert.ok(w.equip('moon', id) && w.put('moon', 'vot', vot)); assert.deepEqual(w.active('moon'), { bo: id, vot }); assert.deepEqual(await w.matchAll('moon'), { bo: id, vot });
  assert.equal(w.price(id), null); coQua = new Set(); assert.deepEqual(w.active('moon'), {}); assert.equal(await w.match('moon'), null);
  coQua = new Set([id]); uid = 'b'; assert.deepEqual(w.active('moon'), {}); uid = null; assert.equal(w.equip('moon', id), false);
  assert.equal(outfits.filter(o => /^ao-/.test(o.id)).length, 12);
});
test('Khung ảnh: gắn riêng từng nhân vật, lỗ khung trùng tâm ảnh', () => {
  assert.deepEqual(Object.keys(KHUNG).sort(), quaTour.filter(x => x.mac === 'khung').map(x => x.id).sort());
  for (const [id, k] of Object.entries(KHUNG)) { const o = datKhung(id, 10, 20, 40); assert.ok(Math.abs(o.left + k[0] * o.width - 30) < 1e-6 && Math.abs(o.top + k[1] * o.width - 40) < 1e-6, id); assert.ok(k[2] * o.width >= 20, id); }
  assert.equal(datKhung('khong-co', 0, 0, 40), null);
  const kho = {}, rw = createTourRewards({ storage: { getItem: k => kho[k] ?? null, setItem: (k, v) => { kho[k] = v; } }, owner: 'u:a', chars: KEYS });
  assert.equal(rw.wtEquip('moon', 'khung-song-hanh').why, 'chua-co');
});
