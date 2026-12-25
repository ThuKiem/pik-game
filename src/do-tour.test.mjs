// Quà World Tour trong Tủ đồ: đủ hình, đủ chỗ mặc, quyền chỉ theo phần thưởng World Tour, chỉ số đúng luật. Điều kiện cấp quà ở world-tour-rewards.test.mjs.
import { VOT_DB } from '../site/vot-dac-biet.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { quaTour, tourWear, tourGear, NHOM, KHUNG, datKhung, BO_VO_DICH, boMau, laVoDich, macNgoaiHinh } from '../site/do-tour.mjs';
import { MU, HINH, coMu } from '../site/portrait-mu.mjs';
import { mauGiay } from '../site/portrait-shoe.mjs';
import { CATALOG, createTourRewards } from '../site/world-tour-rewards.mjs';
import { createWardrobe, slotOf, outfits } from '../site/wardrobe.mjs';
import { lookStats } from '../site/chi-so-do.mjs';
import { gearPaddles } from '../site/portrait-paddle.mjs';
import { deo } from '../site/portrait-deo.mjs';
import { catalog } from '../site/shop-catalog.mjs';
import { gearCatalog } from '../site/gia-trang-bi.mjs';
import { seasonCatalog, seasonGifts } from '../site/do-mua.mjs';

const KEYS = ['moon', 'truu', 'lyn', 'su', 'ian', 'kens', 'minh', 'lan', 'mrpick'], co = p => existsSync(new URL('../site/' + p, import.meta.url)), doc = p => readFileSync(new URL('../site/' + p, import.meta.url), 'utf8');

test('Đủ 50 món, đúng nhóm, câu cách nhận không trống, không trùng mã với đồ Cửa hàng', () => {
  assert.equal(quaTour.length, 50); assert.equal(quaTour.length, CATALOG.length);
  const dem = Object.fromEntries(NHOM.map(([k]) => [k, quaTour.filter(x => x.nhom === k).length])); assert.deepEqual(dem, { vd: 8, bo: 12, vot: 6, pk: 6, khung: 5, st: 13 });
  const cua = new Set([...catalog, ...gearCatalog, ...seasonCatalog, ...seasonGifts].map(i => i.id));
  for (const x of quaTour) { assert.ok(x.cach.length > 8 && !/undefined/.test(x.cach), x.id); assert.ok(!cua.has(x.id), x.id); assert.ok(co(`items/o/${x.id}.webp`), x.id); }
  assert.deepEqual(['mu-song-bien', 'bang-tran-sao-vang', 'mu-hoang-hon'].map(id => { const x = quaTour.find(x => x.id === id); return [x.name, x.mac]; }), [['Vớ Sóng Biển', 'vo'], ['Băng tay Sao Vàng', 'tay'], ['Kính Hoàng Hôn', 'kinh']]);
});
test('Mười hai bộ và sáu vợt có tranh cho chín người, có hình trong trận', () => {
  const neon = doc('neon-v2.mjs').match(/inTranh=\[([^\]]*)\]/)[1], vot = doc('cosmetics-3d.mjs');
  for (const { id } of tourWear.filter(x => !laVoDich(x.id))) {
    if (slotOf(id) === 'bo') { for (const k of KEYS) assert.ok(co(`full/bo/${k}-${id}.webp`), k + id); assert.ok(neon.includes(`'${id}'`) && co(`neon/vai-${id}.webp`), id); }
    else { assert.equal(slotOf(id), 'vot'); assert.ok(co(`items/${id}.webp`) && gearPaddles[id] && vot.includes(`'${id}': {`), id); }
  }
});
test('Đồ World Tour không có chỉ số, trừ bộ vô địch: vợt và giày 2 điểm, sáu món kia 1 điểm', () => {
  for (const { id } of tourWear) assert.equal(Object.values(lookStats[id] || {}).reduce((a, b) => a + b, 0), VOT_DB.some(v => v.id === id) ? 2 : !laVoDich(id) ? 0 : ['vot', 'giay'].includes(slotOf(id)) ? 2 : 1, id);
  for (const g of tourGear) { assert.equal(Object.values(g.st).reduce((a, b) => a + b, 0), laVoDich(g.id) ? 1 : 0, g.id); for (const k of KEYS) assert.ok(deo[k][g.id], k + g.id); }
  assert.deepEqual(tourGear.map(g => g.t).sort(), ['kinh', 'kinh', 'tay', 'tay', 'tay', 'tay', 'vo', 'vo']); assert.ok(co('items/mu-song-bien.webp'));
  assert.match(doc('index.html'), /gear:\(\)=>ITEMS\.filter\(i=>!giuHan\(i\.id\)&&!i\.tour\)/); // không bày ở Cửa hàng
});
test('Quyền mặc chỉ theo phần thưởng World Tour của đúng tài khoản, không theo kho máy chủ hay hồ sơ', async () => {
  let uid = 'a', coQua = new Set(); const eq = {}, id = 'ao-legend', vot = 'vot-ban-do-sao';
  const w = createWardrobe({ uid: () => uid, equipment: () => eq, save() {}, now: () => 10, tour: () => coQua, read: () => ({ now: 1000, inventory: [{ id, permanent: true }] }) });
  await w.refresh(); assert.equal(w.status(id).allowed, false); assert.equal(w.equip('moon', id), false);
  coQua = new Set([id, vot]); assert.ok(w.equip('moon', id) && w.put('moon', 'vot', vot)); assert.deepEqual(w.active('moon'), { bo: id, vot }); assert.deepEqual(await w.matchAll('moon'), { bo: id, vot });
  assert.equal(w.price(id), null); coQua = new Set(); assert.deepEqual(w.active('moon'), {}); assert.equal(await w.match('moon'), null);
  coQua = new Set([id]); uid = 'b'; assert.deepEqual(w.active('moon'), {}); uid = null; assert.equal(w.equip('moon', id), false);
  assert.equal(outfits.filter(o => /^ao-/.test(o.id)).length, 13);
});
test('Khung ảnh: gắn riêng từng nhân vật, lỗ khung trùng tâm ảnh', () => {
  assert.deepEqual(Object.keys(KHUNG).sort(), quaTour.filter(x => x.mac === 'khung').map(x => x.id).sort());
  for (const [id, k] of Object.entries(KHUNG)) { const o = datKhung(id, 10, 20, 40); assert.ok(Math.abs(o.left + k[0] * o.width - 30) < 1e-6 && Math.abs(o.top + k[1] * o.width - 40) < 1e-6, id); assert.ok(k[2] * o.width >= 20, id); }
  assert.equal(datKhung('khong-co', 0, 0, 40), null);
  const kho = {}, rw = createTourRewards({ storage: { getItem: k => kho[k] ?? null, setItem: (k, v) => { kho[k] = v; } }, owner: 'u:a', chars: KEYS });
  assert.equal(rw.wtEquip('moon', 'khung-song-hanh').why, 'chua-co');
});
test('Bộ vô địch: mỗi chặng một món, đủ tám ô của khung; mẫu đang dùng và mẫu dự phòng đều đủ hình cho chín người', () => {
  const vd = quaTour.filter(x => laVoDich(x.id)), dk = CATALOG.filter(x => laVoDich(x.id)).map(x => x.condition);
  assert.deepEqual(vd.map(x => x.mac).sort(), Object.keys(BO_VO_DICH).sort()); assert.ok(dk.every(c => c.type === 'champion')); assert.equal(new Set(dk.map(c => c.eventId)).size, 8);
  for (const [o, id] of Object.entries(BO_VO_DICH)) assert.equal(macNgoaiHinh(o) ? slotOf(id) : tourGear.find(g => g.id === id).t, o, id);
  const neon = doc('neon-v2.mjs').match(/inTranh=\[([^\]]*)\]/)[1], ba = doc('cosmetics-3d.mjs'), fx = doc('cosmetics-fx.mjs');
  for (const b of [boMau('vo-dich'), boMau('muc')]) {
    for (const id of Object.values(b)) { assert.ok(co(`items/o/${id}.webp`), id); assert.ok(lookStats[id], id); }
    for (const k of KEYS) { assert.ok(co(`full/bo/${k}-${b.bo}.webp`), k); for (const o of ['tay', 'vo', 'kinh']) assert.ok(deo[k][b[o]], k + b[o]); }
    assert.ok(neon.includes(`'${b.bo}'`) && co(`neon/vai-${b.bo}.webp`)); assert.ok(gearPaddles[b.vot] && ba.includes(`'${b.vot}': {`) && co(`items/${b.vot}.webp`)); assert.ok(mauGiay[b.giay] && ba.includes(`'${b.giay}': {`));
    assert.ok(co(`items/${b.vo}.webp`)); assert.ok(fx.includes(`'${b.bong}':[`) && co(`items/${b.bong}-hinh.webp`)); assert.ok(coMu(b.mu) && MU[b.mu] && co(`items/mu/${b.mu}.webp`)); assert.ok(deo.mrpick[b.bong]);
  }
});
test('Mũ: mỗi người một ảnh gốc đội mũ, có chỗ đặt hình và có cách đội trong trận', () => {
  const ba = doc('mu-3d.mjs');
  for (const k of KEYS) { assert.ok(co(`full/mu/${k}.webp`) && co(`full/mu/${k}-m.png`), k); assert.ok(HINH[k], k); assert.ok(new RegExp(`\\b${k}: \\{|=== '${k}'`).test(ba), k); }
});
