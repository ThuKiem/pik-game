// Bóng chạm lưới (USA Pickleball 2026, 13.A): mép lưới, thân lưới, qua sạch. Chạy trên đúng tệp trang web và máy chủ tải.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PHYS, COURT, stepBall, callBounce, Trajectory } from '../../../site/shared/pik-shared.js';

const { NETH, BR, SUB } = PHYS;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// stepBall trước L3 (v77): mọi lần qua mặt lưới thấp hơn NETH + BR đều rơi lại. Ngoài dải mép lưới, bản mới phải trùng từng bit.
function oldStep(s, dt, onBounce) {
  const { G, KD, KM } = PHYS, { W } = COURT, p = s.p, v = s.v;
  let t = 0;
  while (t < dt - 1e-9) {
    const h = Math.min(SUB, dt - t); t += h;
    const z0 = p.z, sp = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z), vh = Math.hypot(v.x, v.z), w = s.w || 0, drag = 1 - KD * sp * h;
    v.x *= drag; v.y *= drag; v.z *= drag; v.y -= (G + KM * w * vh) * h;
    p.x += v.x * h; p.y += v.y * h; p.z += v.z * h;
    if (!s.netted && Math.sign(z0) !== Math.sign(p.z) && Math.abs(p.x) < W / 2 + 0.3 && p.y < NETH + BR) { s.netted = true; p.z = z0 > 0 ? BR : -BR; v.z *= -0.15; v.x *= 0.3; v.y = Math.min(v.y, 0); }
    if (p.y < BR && v.y < 0) { p.y = BR; v.y = -v.y * (w < -35 ? 0.4 : 0.63); const f = 0.78 + clamp(w * 0.0012, -0.1, 0.08); v.x *= f; v.z *= f; s.w = w * 0.4; if (v.y < 0.35) v.y = 0; if (onBounce && onBounce({ x: p.x, y: p.y, z: p.z })) return; }
  }
}
// bóng bắn ngang qua lưới, tâm cao hơn mép k bán kính lúc qua; dir = -1: từ phía 0 sang phía 1
function shoot(k, speed, dir = -1, step = stepBall) {
  const s = { p: { x: 0.5, y: NETH + k * BR, z: -dir * 0.02 }, v: { x: 0, y: 0, z: dir * speed }, w: 0, netted: false };
  let land = null; step(s, 3, (p) => { land = p; return true });
  return { s, land };
}

test('Ngoài dải mép lưới (tâm thấp hơn mép, hoặc cao hơn từ một bán kính): trùng từng bit bản trước L3', () => {
  let seed = 11; const R = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  let n = 0;
  for (let i = 0; i < 3000; i++) {
    for (const k of [-3 + R() * 2.9, 1.2 + R() * 3]) {
      const sp = 3 + R() * 20, dir = R() < 0.5 ? -1 : 1;
      const a = shoot(k, sp, dir, oldStep), b = shoot(k, sp, dir);
      assert.deepEqual(b, a); n++;
    }
  }
  assert.equal(n, 6000);
});

test('13.A: chạm mép phần trên thì bóng qua, chạm thấp thì rơi lại; hai chiều sân', () => {
  for (const dir of [-1, 1]) {
    for (const sp of [4, 8, 15]) {
      const hi = shoot(0.9, sp, dir), lo = shoot(0.3, sp, dir), mid = shoot(0, sp, dir);
      assert.equal(hi.s.netted, true); assert.ok(hi.land.z * dir > 0, `0,9 bán kính, ${sp} m/s: qua`);
      assert.ok(lo.land.z * dir < 0, '0,3 bán kính: rơi lại'); assert.ok(mid.land.z * dir < 0, 'ngang mép: rơi lại');
      // qua mép lưới thì chậm hơn qua sạch
      const clean = shoot(1.2, sp, dir);
      assert.equal(clean.s.netted, false);
    }
  }
  // bóng sượt lưới bị mất tốc độ ngang
  const s = { p: { x: 0, y: NETH + 0.9 * BR, z: 0.02 }, v: { x: 2, y: 0, z: -10 }, w: 0, netted: false };
  stepBall(s, SUB * 2);
  assert.ok(Math.abs(s.v.z) < 10 * 0.8 && Math.abs(s.v.x) < 2);
});

test('13.A: quả giao chạm mép lưới vẫn sống; rơi đúng ô giao là hợp lệ, rơi vào bếp là giao hỏng, rơi lại là Chạm lưới', () => {
  // người giao phía 0 ở ô phải (serveX = 1) giao chéo sang ô x < 0 phía 1
  const sx = 1;
  let valid = null, kitchen = null, back = null;
  for (let sp = 3; sp <= 20 && !(valid && kitchen && back); sp += 0.25) {
    for (const k of [0.3, 0.9]) {
      const s = { p: { x: -0.6, y: NETH + k * BR, z: 0.02 }, v: { x: -0.4, y: 0, z: -sp }, w: 0, netted: false };
      let land = null; stepBall(s, 3, (p) => { land = p; return true });
      const call = callBounce(land, 0, 0, 1, !!s.netted, sx);
      if (land.z > 0) back = back || call;
      else if (call === null) valid = valid || { sp, land };
      else if (call.reason === 'Giao hỏng' && Math.abs(land.z) <= COURT.K) kitchen = kitchen || call;
    }
  }
  assert.ok(valid, 'có quả giao chạm mép rơi đúng ô giao: hợp lệ, chơi tiếp');
  assert.ok(kitchen, 'có quả giao chạm mép rơi vào bếp: giao hỏng'); assert.deepEqual(kitchen, { winner: 1, reason: 'Giao hỏng' });
  assert.deepEqual(back, { winner: 1, reason: 'Chạm lưới' });
});

test('Máy chủ (Trajectory) và game (stepBall) cho cùng điểm nảy với bóng chạm mép lưới', () => {
  for (const k of [0, 0.3, 0.6, 0.9]) for (const dir of [-1, 1]) {
    const from = { x: 0.3, y: NETH + k * BR, z: -dir * 0.02 }, v = { x: 0.5, y: 0, z: dir * 9 };
    const s = { p: { ...from }, v: { ...v }, w: 0, netted: false };
    let land = null; stepBall(s, 3, (p) => { land = p; return true });
    const tr = new Trajectory(from, v, 0); tr.extend(3);
    assert.deepEqual(tr.bounces[0].p, land, `k=${k} dir=${dir}`);
    assert.equal(tr.at(tr.bounces[0].dt).netted, true);
  }
});

test('Codex #128: xét theo độ cao nội suy tại mặt lưới, cả bóng đi lên lẫn đi xuống, hai chiều', () => {
  for (const dir of [-1, 1]) {
    // ca Codex: p = (0, NETH + 0,030, ±0,005), v = (0, 3, ∓8), một bước con. Tâm tại mặt lưới cao hơn mép 31,85 mm < BR,
    // cuối bước 42,31 mm > BR: trước đây bị bỏ qua
    const up = { p: { x: 0, y: NETH + 0.03, z: -dir * 0.005 }, v: { x: 0, y: 3, z: dir * 8 }, w: 0, netted: false };
    stepBall(up, SUB);
    assert.equal(up.netted, true, `đi lên, chiều ${dir}`);
    // đi xuống: cuối bước thấp hơn mép + BR nhưng tâm tại mặt lưới cao hơn mép + BR thì qua sạch
    const down = { p: { x: 0, y: NETH + BR + 0.004, z: -dir * 0.005 }, v: { x: 0, y: -3, z: dir * 8 }, w: 0, netted: false };
    stepBall(down, SUB);
    assert.equal(down.netted, false, `đi xuống qua sạch, chiều ${dir}`);
    // đi xuống, tâm tại mặt lưới trong dải mép
    const graze = { p: { x: 0, y: NETH + 0.032, z: -dir * 0.005 }, v: { x: 0, y: -3, z: dir * 8 }, w: 0, netted: false };
    stepBall(graze, SUB);
    assert.equal(graze.netted, true, `đi xuống sượt mép, chiều ${dir}`);
  }
});
