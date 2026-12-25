import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { VOT_DB, tienDoVot, votDaCo, trangLuoi } from '../site/vot-dac-biet.mjs';
import { DAU_AN, DAU_AN_MO } from '../site/dau-an.mjs';
import { CATALOG } from '../site/world-tour-rewards.mjs';
import { tourWear } from '../site/do-tour.mjs';
import { createWardrobe, slotOf } from '../site/wardrobe.mjs';
import { lookStats } from '../site/chi-so-do.mjs';
import { gearPaddles } from '../site/portrait-paddle.mjs';

const co = d => votDaCo(tienDoVot(d));
test('Dấu ấn: Vợt vàng và ba vợt đặc biệt; LEGEND, Phượng Hoàng và vợt World Tour không có, không mã nào trùng', () => {
  const tour = CATALOG.filter(x => x.slot === 'paddle').map(x => x.id), moi = VOT_DB.map(v => v.id);
  assert.deepEqual(['vot-vang', ...moi.filter(id => !['vot-legend', 'vot-phuong-hoang'].includes(id))].sort(), Object.keys(DAU_AN).sort());
  assert.equal(moi.filter(id => tour.includes(id)).length, 0);
});
test('mỗi vợt nhận đúng một mốc, chưa tới mốc thì chưa có', () => {
  assert.deepEqual(co({}), []);
  assert.deepEqual(co({ champs: 7, comebacks: 4, tong: 29 }), []);
  assert.deepEqual(co({ champs: 8 }), ['vot-legend']);
  assert.deepEqual(co({ comebacks: 5 }), ['vot-phuong-hoang']);
  assert.deepEqual(co({ tn: true }), ['vot-thu-khoa']);
  assert.deepEqual(co({ tong: 30 }), ['vot-ba-muoi-ngay']);
  assert.deepEqual(co({ items: ['vot-trang-luoi', 'vot-vang'] }), ['vot-trang-luoi']);
});
test('tiến độ không vượt mốc; món đã nhận vĩnh viễn thì giữ dù số đếm mất', () => {
  assert.deepEqual(tienDoVot({ comebacks: 12 })['vot-phuong-hoang'], { current: 5, target: 5 });
  assert.deepEqual(tienDoVot({ tong: 12.9 })['vot-ba-muoi-ngay'], { current: 12, target: 30 });
  assert.deepEqual(co({ tong: 0, items: ['vot-ba-muoi-ngay'] }), ['vot-ba-muoi-ngay']);
  assert.deepEqual(tienDoVot({ champs: NaN, comebacks: -3, tong: 'x' })['vot-legend'], { current: 0, target: 8 });
});
test('Trắng Lưới: thắng 11–0 với máy ở mức Khó hoặc Pro', () => {
  const t = { thang: true, ta: 11, ban: 0, muc: 'hard' };
  assert.ok(trangLuoi(t)); assert.ok(trangLuoi({ ...t, muc: 'pro' }));
  for (const x of [{ muc: 'mid' }, { muc: 'easy' }, { ban: 1 }, { ta: 7 }, { thang: false }]) assert.ok(!trangLuoi({ ...t, ...x }), JSON.stringify(x));
});
test('có đủ hình, màu viền, 2 điểm chỉ số và chỗ trong danh mục vợt', () => {
  for (const { id } of VOT_DB) {
    for (const p of ['items/', 'items/o/']) assert.ok(existsSync(new URL(`../site/${p}${id}.webp`, import.meta.url)), p + id);
    assert.ok(gearPaddles[id], id); assert.equal(Object.values(lookStats[id]).reduce((a, b) => a + b, 0), 2, id);
    assert.equal(slotOf(id), 'vot'); assert.ok(tourWear.some(x => x.id === id));
  }
});
test('quyền cầm vợt do game hỏi lúc đó, không nằm ở kho máy chủ', async () => {
  let qua = new Set(); const eq = {}, w = createWardrobe({ uid: () => 'a', read: async () => ({ now: 0, inventory: [{ id: 'vot-legend', permanent: true }] }), equipment: () => eq, save() {}, now: () => 0, tour: () => qua });
  await w.refresh(); assert.equal(w.status('vot-legend').allowed, false);
  qua = new Set(['vot-legend']); assert.equal(w.status('vot-legend').allowed, true);
});
test('đang mở, và game chỉ đếm, cấp và hiện năm vợt khi công tắc Dấu ấn mở', () => {
  assert.equal(DAU_AN_MO, true);
  const s = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
  for (const x of ['if(DA.mo)votVao(q)', 'function dsTour(){return DA.mo?', 'function votNhan(id){if(!DA.mo||', 'if(DA.mo){s.tong=', 'function votMoi(){if(!DA.mo)']) assert.ok(s.includes(x), x);
});
