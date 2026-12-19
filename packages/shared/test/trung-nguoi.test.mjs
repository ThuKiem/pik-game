// Bóng trúng người (USA Pickleball 2026, 10.C.3): hình thân người và né bóng. Chạy trên đúng tệp trang web và máy chủ tải.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PHYS, BODY_R, BODY_H, bodyCross, pathHits, dodgeSpot, Trajectory } from '../../../site/shared/pik-shared.js';

const { BR } = PHYS;
const R = BODY_R + BR;
const P = (x, y, z) => ({ x, y, z });

test('bodyCross: xét theo mép bóng quanh trụ thân, trả lúc bắt đầu chạm trên đoạn', () => {
  const me = { x: 0, z: 0 };
  // bay thẳng qua tâm ở độ cao 1 m: chạm khi mép bóng tới mặt trụ
  const f = bodyCross(P(-1, 1, 0), P(1, 1, 0), me);
  assert.ok(Math.abs(f - (1 - R) / 2) < 1e-9, String(f));
  // sượt sát: cách tâm R - 1 mm thì trúng, R + 1 mm thì không
  assert.ok(bodyCross(P(-1, 1, R - 0.001), P(1, 1, R - 0.001), me) >= 0);
  assert.equal(bodyCross(P(-1, 1, R + 0.001), P(1, 1, R + 0.001), me), -1);
  // đoạn dừng trước khi tới thân
  assert.equal(bodyCross(P(-1, 1, 0), P(-R - 0.01, 1, 0), me), -1);
  // bay qua đầu: mép dưới cao hơn đỉnh thân thì không trúng
  assert.equal(bodyCross(P(-1, BODY_H + BR + 0.01, 0), P(1, BODY_H + BR + 0.01, 0), me), -1);
  assert.ok(bodyCross(P(-1, BODY_H + BR - 0.01, 0), P(1, BODY_H + BR - 0.01, 0), me) >= 0);
  // nhân vật thấp (1,16 m): bóng cao 1,3 m bay qua đầu
  assert.equal(bodyCross(P(-1, 1.3, 0), P(1, 1.3, 0), me, 1.16), -1);
  assert.ok(bodyCross(P(-1, 1.3, 0), P(1, 1.3, 0), me, 1.7) >= 0);
  // rơi từ trên đầu xuống trong trụ: trúng lúc mép bóng xuống tới đỉnh thân
  const g = bodyCross(P(0.05, 2.2, 0), P(0.05, 1.2, 0), me);
  assert.ok(Math.abs(g - (2.2 - (BODY_H + BR)) / 1) < 1e-9, String(g));
  // đã ở trong trụ từ đầu
  assert.equal(bodyCross(P(0.1, 0.5, 0.1), P(0.3, 0.5, 0.3), me), 0);
  // đứng yên ngoài trụ
  assert.equal(bodyCross(P(1, 0.5, 1), P(1, 0.5, 1), me), -1);
});

test('pathHits và dodgeSpot: đứng trên đường bóng thì bị trúng, né ngang sang chỗ gần nhất không bị trúng', () => {
  const tr = new Trajectory(P(0, 1, 6), P(0, 2.5, -18), 0);
  tr.extend(3);
  const st = tr.states.find((s) => s.p.z < -5);
  const want = { x: st.p.x, z: st.p.z };
  assert.ok(pathHits(tr, 0, 2, want));
  const d = dodgeSpot(tr, 0, 2, want);
  assert.ok(!pathHits(tr, 0, 2, d));
  assert.ok(Math.hypot(d.x - want.x, d.z - want.z) <= 0.36, 'né gần nhất (0,35 m)');
  assert.ok(d.z < 0, 'không sang sân bên kia');
  // không ở trên đường bóng thì giữ nguyên chỗ
  const away = { x: 2, z: -5 };
  assert.deepEqual(dodgeSpot(tr, 0, 2, away), away);
});
