// Dấu ấn (đợt 4): đang tắt, mỗi Dấu ấn chỉ bật đúng tình huống của nó. Cân bằng đo bằng scripts/tu-do/can-bang-dau-an.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DAU_AN_MO, DAU_AN, HE_GOC, taoDauAn } from '../site/dau-an.mjs';

const he = (d, k) => d.he()[k], diem = (d, a, b) => { d.hetPha(); d.tiSo(a, b); };
test('Đang tắt, đủ 12 Dấu ấn, vợt Cửa hàng và vợt gỗ không có', () => {
  assert.equal(DAU_AN_MO, false); assert.equal(Object.keys(DAU_AN).length, 12);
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
test('Pha bóng: Khởi động 5 pha, Bền pha từ cú thứ 10', () => {
  const k = taoDauAn('vot-binh-minh-ho-tay'); for (let i = 1; i <= 7; i++) { assert.equal(he(k, 'toc'), i <= 5 ? 1.05 : 1, 'pha ' + i); diem(k, i, 0); }
  const b = taoDauAn('vot-ba-muoi-ngay'); b.cham(9); assert.equal(he(b, 'toc'), 1); b.cham(10); assert.equal(he(b, 'toc'), 1.05); diem(b, 1, 0); assert.equal(he(b, 'toc'), 1);
});
test('Trận: Đồng đội, Sân nhà, Quen sân', () => {
  assert.equal(he(taoDauAn('vot-su-tu-bien', { doi: true }), 'tam'), 1.04); assert.equal(he(taoDauAn('vot-su-tu-bien'), 'tam'), 1);
  for (const [san, x] of [['hanoi', 1.03], ['danang', 1.03], ['lantern', 1.03], ['hcm', 1.03], ['tokyo', 1], ['park', 1]]) assert.equal(he(taoDauAn('vot-bon-mua', { san }), 'toc'), x, san);
  for (const [muc, x] of [['easy', 1], ['mid', 1], ['hard', 1.1], ['pro', 1.1]]) assert.equal(he(taoDauAn('vot-ban-do-sao', { muc }), 'giao'), x, muc);
});
test('Hứng khởi: Lấy đà, Tay êm, Bài bản', () => {
  assert.equal(taoDauAn('vot-world-tour').vao(), 1); assert.equal(taoDauAn('vot-vang').vao(), 0);
  const e = taoDauAn('vot-anh-kim-paris'); assert.equal(e.danh({ chuan: true }), 0); assert.equal(e.danh({ doSmash: true }), 1); assert.equal(e.danh({ doSmash: true, dayRoi: true }), 0);
  const b = taoDauAn('vot-thu-khoa'), c = { chuan: true }; assert.deepEqual([b.danh(c), b.danh(c), b.danh(c), b.danh(c), b.danh(c), b.danh(), b.danh(c), b.danh(c), b.danh(c)], [0, 0, 1, 0, 0, 0, 0, 0, 1]);
});
test('LEGEND mượn Dấu ấn của vợt khác, không mượn chính nó', () => {
  assert.equal(taoDauAn('vot-legend'), null); assert.equal(taoDauAn('vot-legend', { muon: 'vot-legend' }), null); assert.equal(taoDauAn('vot-legend', { muon: 'vot-world-tour' }).vao(), 1);
});
