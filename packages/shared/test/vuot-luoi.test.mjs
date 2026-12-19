// Độ cao vượt lưới tối thiểu 2–5 cm mỗi cú tốt (Trung chốt 18/12/2026 sau thử nghiệm L3). Chạy trên đúng tệp trang web và máy chủ tải.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PHYS, CLR_MIN, CLR_MAX, netClr, humanShot, flight, serveContact } from '../../../site/shared/pik-shared.js';

/** Nguồn ngẫu nhiên có seed (mulberry32), như máy chủ dùng: tái lập được. */
const seeded = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

test('netClr: đều trong [2 cm, 5 cm], tái lập theo seed', () => {
  assert.deepEqual([CLR_MIN, CLR_MAX], [0.02, 0.05]);
  const r = seeded(900);
  let lo = 1, hi = 0, sum = 0;
  for (let i = 0; i < 20000; i++) { const c = netClr(r); lo = Math.min(lo, c); hi = Math.max(hi, c); sum += c; }
  assert.ok(lo >= CLR_MIN && hi <= CLR_MAX, `${lo} ${hi}`);
  assert.ok(Math.abs(sum / 20000 - 0.035) < 0.0005);
  const a = seeded(7), b = seeded(7);
  for (let i = 0; i < 50; i++) assert.equal(netClr(a), netClr(b));
  // hai đầu khoảng
  assert.equal(netClr(() => 0), CLR_MIN);
  assert.ok(Math.abs(netClr(() => 1) - CLR_MAX) < 1e-12);
});

test('humanShot: cú tốt (không hỏng) qua lưới với tâm bóng cao hơn mép ít nhất CLR_MIN, tái lập theo seed', () => {
  const { NETH, BR } = PHYS;
  let n = 0, cord = 0;
  for (let sd = 1; sd <= 300; sd++) {
    const F = { x: (sd % 5 - 2) * 0.6, y: 0.5 + (sd % 3) * 0.25, z: 5.2 + (sd % 4) * 0.4 };
    for (const kind of ['drive', 'dink', 'drop', 'lob']) {
      const q = { serve: false, kind, intent: 'giu', aim: 0, F, side: 0, level: 'easy', rand: seeded(sd), grade: { g: 'ok', sp: 0.1, aim: 0 } };
      const s = humanShot(q);
      if (s.miss || s.plan.netV) continue;
      const again = humanShot({ ...q, rand: seeded(sd) });
      assert.deepEqual(again.v, s.v, 'tái lập');
      const f = flight(F, s.v, s.w);
      if (f.netY === null) continue;
      n++;
      assert.ok(f.netY >= NETH + CLR_MIN - 1e-9, `${kind} seed ${sd}: ${f.netY - NETH}`);
      if (f.netY < NETH + BR) cord++;
    }
  }
  assert.ok(n > 600);
  // một phần cú tốt sát mép (dưới bán kính bóng): nguồn bóng sượt mép
  assert.ok(cord > 0, 'có cú sát mép');
});

test('humanShot giao bóng cũng dùng mức 2–5 cm', () => {
  const F = serveContact(0, 0);
  const s = humanShot({ serve: true, intent: 'giu', aim: 0, F, side: 0, serveX: 1, level: 'mid', rand: seeded(3) });
  const f = flight(F, s.v, s.w);
  assert.ok(f.netY >= PHYS.NETH + CLR_MIN - 1e-9);
});
