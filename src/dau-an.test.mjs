// Dấu ấn (đợt 4): đang tắt, mỗi Dấu ấn chỉ bật đúng tình huống của nó. Cân bằng đo bằng scripts/tu-do/can-bang-dau-an.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CATALOG } from '../site/world-tour-rewards.mjs';
import { DAU_AN_MO, DAU_AN, HE_GOC, taoDauAn } from '../site/dau-an.mjs';

const he = (d, k) => d.he()[k], diem = (d, a, b) => { d.hetPha(); d.tiSo(a, b); };
test('Đang tắt, đủ 6 Dấu ấn, vợt Cửa hàng và vợt gỗ không có', () => {
  assert.equal(DAU_AN_MO, false); assert.equal(Object.keys(DAU_AN).length, 6);
  for (const d of Object.values(DAU_AN)) assert.ok(d.ten && d.khi && d.tac);
  for (const id of ['vot-go', 'vot-song-dien', 'vot-li-xi', undefined, null, 'constructor']) assert.equal(taoDauAn(id), null);
  const html = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8'); assert.match(html, /const DA=\{mo:DAU_AN_MO,/); assert.match(html, /if\(!DA\.mo\|\|!lcLocal\(\)\|\|S8\.fair\|\|autoP\|\|drill\)return;/);
});
test('Tỉ số: Bản lĩnh, Ngược dòng, Chốt hạ', () => {
  const v = taoDauAn('vot-vang'); assert.deepEqual(v.he(), HE_GOC); assert.equal(v.daBat(), false);
  diem(v, 9, 10); assert.equal(he(v, 'toc'), 1.05); diem(v, 10, 10); assert.equal(he(v, 'toc'), 1); diem(v, 11, 10); assert.equal(he(v, 'toc'), 1.05); assert.equal(v.daBat(), true);
  const p = taoDauAn('vot-phuong-hoang'); diem(p, 2, 4); assert.equal(he(p, 'chuan'), 1); diem(p, 2, 5); assert.equal(he(p, 'chuan'), 1.08); diem(p, 3, 5); assert.equal(he(p, 'chuan'), 1);
  const t = taoDauAn('vot-trang-luoi'); diem(t, 4, 0); assert.equal(he(t, 'luc'), 1); diem(t, 5, 0); assert.equal(he(t, 'luc'), 1.05);
});
test('Pha bóng: Bền pha từ cú thứ 10', () => {
  const b = taoDauAn('vot-ba-muoi-ngay'); b.cham(9); assert.equal(he(b, 'toc'), 1); b.cham(10); assert.equal(he(b, 'toc'), 1.05); diem(b, 1, 0); assert.equal(he(b, 'toc'), 1);
});
test('Hứng khởi: Bài bản', () => {
  assert.equal(taoDauAn('vot-vang').vao(), 0);
  const b = taoDauAn('vot-thu-khoa'), c = { chuan: true }; assert.deepEqual([b.danh(c), b.danh(c), b.danh(c), b.danh(c), b.danh(c), b.danh(), b.danh(c), b.danh(c), b.danh(c)], [0, 0, 1, 0, 0, 0, 0, 0, 1]);
});
test('LEGEND có sẵn Quen sân, hoặc mượn Dấu ấn của vợt đặc biệt khác', () => {
  for (const muon of [null, 'vot-legend', 'vot-khong-co']) for (const [muc, x] of [['easy', 1], ['mid', 1], ['hard', 1.1], ['pro', 1.1]]) assert.equal(he(taoDauAn('vot-legend', { muc, muon }), 'giao'), x, muc);
  const m = taoDauAn('vot-legend', { muc: 'pro', muon: 'vot-phuong-hoang' }); diem(m, 0, 3); assert.equal(he(m, 'chuan'), 1.08); assert.equal(he(m, 'giao'), 1);
});
test('Vợt World Tour không có Dấu ấn', () => {
  for (const id of CATALOG.filter(x => x.slot === 'paddle').map(x => x.id)) assert.equal(taoDauAn(id, { doi: true, san: 'hanoi', muc: 'pro' }), null, id);
});
