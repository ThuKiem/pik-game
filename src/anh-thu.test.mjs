// Ảnh thử Tủ đồ và Cửa hàng: vải có họa tiết theo từng điểm, giữ nếp tối, không tô ra ngoài mặt nạ.
import test from 'node:test';
import assert from 'node:assert/strict';
import { tintPixels } from '../site/outfit.mjs';
import { kitFabric, coverWhite } from '../site/portrait-kit.mjs';
import { catalog } from '../site/shop-catalog.mjs';

const W = 60, H = 100, mask = new Uint8ClampedArray(W * H * 4);
for (let y = 10; y < 90; y++) for (let x = 15; x < 45; x++) mask.set([85, 255, 128, 255], (y * W + x) * 4);

test('mọi bộ trang phục trong danh mục đều có họa tiết và cho màu hợp lệ', () => {
  const kits = catalog.filter(i => i.id.startsWith('bo-')); assert.ok(kits.length >= 6);
  for (const { id } of kits) {
    const paint = kitFabric(id, mask, W, H);
    for (let i = 0; i < W * H; i += 7) assert.ok(paint(i).length === 3 && paint(i).every(v => v >= 0 && v <= 255), id + ' ' + i);
  }
});
test('sọc Neon có mép mềm, không răng cưa', () => {
  const paint = kitFabric('bo-neon-dem', mask, W, H), col = [];
  for (let y = 10; y < 90; y++) col.push(paint(y * W + 30)[1]);
  assert.ok(new Set(col.map(Math.round)).size > 8);
});
test('tintPixels nhận màu theo điểm, giữ nét tối và không đụng ngoài mặt nạ', () => {
  const px = new Uint8ClampedArray([200, 200, 200, 255, 200, 200, 200, 255, 200, 200, 200, 255]);
  tintPixels(px, new Uint8ClampedArray([85, 255, 128, 255, 85, 255, 20, 255, 0, 0, 128, 255]), [i => i ? [0, 200, 0] : [200, 0, 0]]);
  assert.deepEqual([...px.slice(0, 3)], [200, 0, 0]); assert.ok(px[5] < 60 && px[4] === 0); assert.deepEqual([...px.slice(8, 11)], [200, 200, 200]);
});
test('mảng trắng của áo Minh thành vải, da và nét tối giữ nguyên', () => {
  const m = new Uint8ClampedArray(5 * 4), art = new Uint8ClampedArray([80, 80, 200, 255, 238, 238, 236, 255, 20, 20, 20, 255, 230, 180, 150, 255, 80, 80, 200, 255]);
  for (const x of [0, 4]) m.set([85, 255, 128, 255], x * 4);
  coverWhite(m, art, 5, 1); assert.equal(m[4], 85); assert.equal(m[8], 0); assert.equal(m[12], 0);
});
