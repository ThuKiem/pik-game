// Ảnh thử Tủ đồ và Cửa hàng: vải có họa tiết theo từng điểm, giữ nếp tối, không tô ra ngoài mặt nạ.
import test from 'node:test';
import assert from 'node:assert/strict';
import { tintPixels } from '../site/outfit.mjs';
import { kitFabric, wholeShirt } from '../site/portrait-kit.mjs';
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
test('vải khác màu: đổi màu lẻ thì giữ nguyên, mặc bộ thì đổi theo', () => {
  const gray = () => new Uint8ClampedArray([200, 200, 200, 255]), m = new Uint8ClampedArray([20, 255, 128, 255]);
  const a = gray(); tintPixels(a, m, ['#ff0000']); assert.equal(a[1], 200);
  const b = gray(); wholeShirt(m); tintPixels(b, m, ['#ff0000']); assert.equal(b[1], 0);
});

test('sọc trắng trên áo: trộn đúng phần trắng với màu áo, mặc bộ của Minh thì lấp vệt nối', () => {
  const ve = (m, mau) => { const p = new Uint8ClampedArray([9, 9, 9, 255]); tintPixels(p, new Uint8ClampedArray(m), [mau]); return [...p]; };
  assert.deepEqual(ve([42, 240, 255, 255], '#ff0000'), [240, 240, 240, 255]);   // lõi sọc giữ trắng
  assert.deepEqual(ve([42, 240, 0, 255], '#ff0000'), [255, 0, 0, 255]);         // hết sọc là màu áo
  const [r, g, b] = ve([42, 240, 128, 255], '#ff0000'); assert.ok(r > 240 && g > 110 && g < 130 && g === b);
  const m = new Uint8ClampedArray([85, 255, 120, 255, 42, 240, 200, 255, 20, 255, 124, 255]);
  wholeShirt(m, 3); assert.deepEqual([m[0], m[4], m[8]], [85, 42, 85]);
  wholeShirt(m, 3, true); assert.equal(m[4], 85); assert.ok(m[6] >= 118 && m[6] <= 126);
});
