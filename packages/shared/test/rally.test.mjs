// Ví dụ cho phần cú đánh và trọng tài pha bóng (rally.ts), chạy trên đúng tệp trang web tải.
// So khớp từng số với site/index.html v.83: node scripts/compare-shot-v83.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { COURT, Trajectory, callBounce, serveSpots, serveContact, humanShot, sideSign, planContact, RALLY_DT } from '../../../site/shared/pik-shared.js';

const fixed = (...xs) => { let i = 0; return () => xs[i++ % xs.length]; };

test('vị trí giao: điểm chẵn giao từ ô phải, bên nhận đứng chéo', () => {
  const a = serveSpots(0, 0), b = serveSpots(0, 1), c = serveSpots(1, 0);
  assert.equal(a.serveX, 1); assert.equal(b.serveX, -1); assert.equal(c.serveX, -1);
  assert.ok(a.serverPos.z > COURT.L / 2 && a.receiverPos.z < -COURT.L / 2);
  assert.equal(a.receiverPos.x, -a.serveX);
  assert.equal(sideSign(0), 1); assert.equal(sideSign(1), -1);
  assert.equal(serveContact(0, 0).y, 0.95);
});

test('trọng tài một lần nảy: giao hỏng, ra ngoài, nảy hai lần, chạm lưới', () => {
  const inBox = { x: -1, y: 0.037, z: -4 };
  assert.equal(callBounce(inBox, 0, 0, 1, false, 1), null, 'giao chéo vào ô hợp lệ');
  assert.deepEqual(callBounce({ x: 1, y: 0.037, z: -4 }, 0, 0, 1, false, 1), { winner: 1, reason: 'Giao hỏng' }, 'giao thẳng không chéo');
  assert.deepEqual(callBounce({ x: -1, y: 0.037, z: -1.5 }, 0, 0, 1, false, 1), { winner: 1, reason: 'Giao hỏng' }, 'giao vào vùng bếp');
  assert.deepEqual(callBounce({ x: 0, y: 0.037, z: -8 }, 0, 0, 3, false, 1), { winner: 1, reason: 'Ra ngoài' });
  assert.deepEqual(callBounce({ x: 0, y: 0.037, z: -3 }, 0, 1, 3, false, 1), { winner: 0, reason: 'Bóng nảy 2 lần' });
  assert.deepEqual(callBounce({ x: 0, y: 0.037, z: 2 }, 0, 0, 3, true, 1), { winner: 1, reason: 'Chạm lưới' });
  assert.deepEqual(callBounce({ x: 0, y: 0.037, z: 2 }, 0, 0, 3, false, 1), { winner: 1, reason: 'Lỗi' });
});

test('đường bay giống hệt nhau khi tính lại từ cùng một cú (máy chủ và máy khách cùng thấy)', () => {
  const F = serveContact(0, 0);
  const shot = humanShot({ serve: true, intent: 'giu', aim: 0, F, side: 0, serveX: 1, level: 'mid', rand: fixed(0.4, 0.7, 0.2, 0.9) });
  const a = new Trajectory(F, shot.v, shot.w), b = new Trajectory(F, shot.v, shot.w);
  b.extend(3);
  for (const t of [0, 0.31, 0.9, 1.7, 2.5]) assert.deepEqual(a.at(t), b.at(t));
  assert.deepEqual(a.bouncesBefore(3), b.bounces.filter((x) => x.dt <= 3 + 1e-9));
  assert.ok(Math.abs(a.bounces[0].dt / RALLY_DT - Math.round(a.bounces[0].dt / RALLY_DT)) < 1e-9, 'lần nảy ghi theo bước 1/120 giây');
});

test('quả giao an toàn rơi vào ô giao chéo; người nhận tìm được chỗ đón sau khi bóng nảy', () => {
  // độ tản 0 và không hỏng (rand cố định giữa khoảng)
  const F = serveContact(0, 0);
  const shot = humanShot({ serve: true, intent: 'giu', aim: 0, F, side: 0, serveX: 1, level: 'mid', rand: fixed(0.5) });
  const tr = new Trajectory(F, shot.v, shot.w);
  tr.extend(4);
  const first = tr.bounces[0];
  assert.ok(first.p.z < -COURT.K && first.p.x < 0, JSON.stringify(first.p));
  assert.equal(callBounce(first.p, 0, 0, 1, false, 1), null);
  const recv = serveSpots(0, 0).receiverPos;
  const plan = planContact(tr, 1, 1, recv, 4.2, 0.12, 0, true);
  assert.ok(plan);
  assert.equal(plan.volley, false, 'trả giao phải chờ bóng nảy');
  assert.ok(plan.dt > first.dt);
});
