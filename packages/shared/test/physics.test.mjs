// Ví dụ cho vật lý bóng của lõi dùng chung. Chạy: node --test "packages/shared/test/*.test.mjs"
import test from 'node:test';
import assert from 'node:assert/strict';
import { COURT, PHYS, stepBall } from '../../../site/shared/pik-shared.js';

const ball = (p, v, extra = {}) => ({ p: { ...p }, v: { ...v }, ...extra });

test('hệ số và kích thước sân giữ đúng v77', () => {
  // hệ số v77 giữ nguyên; L3 thêm hệ số mép lưới (USA Pickleball 2026, 13.A)
  assert.deepEqual({ ...PHYS }, { G: 9.8, BR: 0.037, NETH: 0.89, KD: 0.035, KM: 0.0018, SUB: 1 / 240, CORD_E: 0.35, CORD_T: 0.7, CORD_X: 0.8 });
  assert.deepEqual({ ...COURT }, { W: 6.1, L: 13.41, K: 2.13 });
  assert.ok(Object.isFrozen(PHYS) && Object.isFrozen(COURT));
});

test('dt bằng 0 không đổi gì', () => {
  const s = ball({ x: 1, y: 2, z: 3 }, { x: 4, y: 5, z: 6 }, { w: 10 });
  stepBall(s, 0);
  assert.deepEqual(s, ball({ x: 1, y: 2, z: 3 }, { x: 4, y: 5, z: 6 }, { w: 10 }));
});

test('một bước con: cản gió rồi trọng lực rồi dời vị trí', () => {
  const s = ball({ x: 0, y: 1, z: 5 }, { x: 0, y: 0, z: -10 });
  stepBall(s, PHYS.SUB);
  const h = PHYS.SUB, k = 1 - PHYS.KD * 10 * h;
  assert.equal(s.v.z, -10 * k);
  assert.equal(s.v.y, -PHYS.G * h);
  assert.equal(s.p.z, 5 + s.v.z * h);
  assert.equal(s.p.y, 1 + s.v.y * h);
});

test('thả rơi thì nảy, báo bản sao điểm nảy ở mặt sân, dừng khi hàm báo trả true', () => {
  const s = ball({ x: 0.5, y: 1, z: 3 }, { x: 0, y: 0, z: 0 });
  const seen = [];
  stepBall(s, 2, p => { seen.push(p); p.y = 99; return true; });
  assert.equal(seen.length, 1);
  assert.equal(seen[0].x, 0.5);
  assert.equal(s.p.y, PHYS.BR); // sửa bản sao không ảnh hưởng bóng
  assert.ok(s.v.y > 0, 'bóng bật lên');
  assert.equal(s.w, 0);
});

test('backspin mạnh (w < -35) nảy thấp hơn', () => {
  const drop = w => { const s = ball({ x: 0, y: 1, z: 3 }, { x: 0, y: 0, z: 0 }, { w }); stepBall(s, 2, () => true); return s.v.y; };
  assert.ok(drop(-40) < drop(-30));
});

test('bóng thấp đi qua mặt lưới thì dính lưới', () => {
  const s = ball({ x: 0, y: 0.5, z: 0.05 }, { x: 2, y: 0, z: -20 });
  stepBall(s, 1 / 60);
  assert.equal(s.netted, true);
  assert.ok(s.v.z > 0, 'bật ngược lại');
});

test('bóng cao qua lưới thì không chạm lưới', () => {
  const s = ball({ x: 0, y: 1.5, z: 0.05 }, { x: 0, y: 0, z: -20 });
  stepBall(s, 1 / 60);
  assert.ok(!s.netted);
  assert.ok(s.p.z < 0);
});
