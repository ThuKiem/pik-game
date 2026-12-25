// Dấu ấn (đợt 4): đang tắt, mỗi Dấu ấn chỉ bật đúng tình huống của nó. Cân bằng đo bằng scripts/tu-do/can-bang-dau-an.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CATALOG } from '../site/world-tour-rewards.mjs';
import { DAU_AN_MO, DAU_AN, HE_GOC, taoDauAn } from '../site/dau-an.mjs';

const he = (d, k) => d.he()[k], diem = (d, a, b) => { d.hetPha(); d.tiSo(a, b); };
test('Đang tắt, đủ 4 Dấu ấn, vợt Cửa hàng, vợt gỗ và Phượng Hoàng không có', () => {
  assert.equal(DAU_AN_MO, false); assert.equal(Object.keys(DAU_AN).length, 4);
  for (const d of Object.values(DAU_AN)) assert.ok(d.ten && d.khi && d.tac);
  for (const id of ['vot-go', 'vot-song-dien', 'vot-li-xi', 'vot-phuong-hoang', undefined, null, 'constructor']) assert.equal(taoDauAn(id), null);
  const html = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8'); assert.match(html, /const DA=\{mo:DAU_AN_MO,/); assert.match(html, /if\(!DA\.mo\|\|!lcLocal\(\)\|\|S8\.fair\|\|autoP\|\|drill\)return;/);
});
test('Tỉ số: Bản lĩnh, Chốt hạ', () => {
  const v = taoDauAn('vot-vang'); assert.deepEqual(v.he(), HE_GOC); assert.equal(v.daBat(), false);
  diem(v, 9, 10); assert.equal(he(v, 'toc'), 1.05); diem(v, 10, 10); assert.equal(he(v, 'toc'), 1); diem(v, 11, 10); assert.equal(he(v, 'toc'), 1.05); assert.equal(v.daBat(), true);
  const t = taoDauAn('vot-trang-luoi'); diem(t, 4, 0); assert.equal(he(t, 'luc'), 1); diem(t, 5, 0); assert.equal(he(t, 'luc'), 1.05);
});
test('Pha bóng: Bền pha từ cú thứ 10', () => {
  const b = taoDauAn('vot-ba-muoi-ngay'); b.cham(9); assert.equal(he(b, 'toc'), 1); b.cham(10); assert.equal(he(b, 'toc'), 1.05); diem(b, 1, 0); assert.equal(he(b, 'toc'), 1);
});
test('Hứng khởi: Bài bản', () => {
  const b = taoDauAn('vot-thu-khoa'), c = { chuan: true }; assert.deepEqual([b.danh(c), b.danh(c), b.danh(c), b.danh(c), b.danh(c), b.danh(), b.danh(c), b.danh(c), b.danh(c)], [0, 0, 1, 0, 0, 0, 0, 0, 1]);
  const d = taoDauAn('vot-thu-khoa'); assert.deepEqual([d.danh(c), d.danh(c), d.danh({ ...c, dayRoi: true })], [0, 0, 0]); const v = taoDauAn('vot-vang'); assert.deepEqual([v.danh(c), v.danh(c), v.danh(c)], [0, 0, 0]);
});
test('LEGEND không có Dấu ấn riêng, chỉ mượn của vợt khác', () => {
  for (const muon of [undefined, null, 'vot-legend', 'vot-khong-co', 'vot-phuong-hoang']) assert.equal(taoDauAn('vot-legend', { muon }), null);
  const m = taoDauAn('vot-legend', { muon: 'vot-trang-luoi' }); assert.equal(m.ten, 'Chốt hạ'); diem(m, 5, 0); assert.equal(he(m, 'luc'), 1.05);
});
test('Vợt World Tour không có Dấu ấn', () => {
  for (const id of CATALOG.filter(x => x.slot === 'paddle').map(x => x.id)) assert.equal(taoDauAn(id), null, id);
});
