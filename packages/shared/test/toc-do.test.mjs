// L4 (Trung duyệt A+B+C 18/12/2026): tốc độ chạy +10%, lao người vươn thêm LUNGE, hồi phục; cùng giới hạn cho người và Bot.
import test from 'node:test';
import assert from 'node:assert/strict';
import { RUN_BASE, RUN_L4, LUNGE, LUNGE_REC, LUNGE_SLOW, LUNGE_SLOWBALL, LUNGE_SPREAD, Trajectory, planContact, humanShot, flight } from '../../../site/shared/pik-shared.js';

const seeded = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

test('hằng số L4: +10% tốc độ, lao 0,5 m, hồi phục 0,45 s ở 50% tốc độ', () => {
  assert.equal(RUN_BASE, 3.9);
  assert.equal(RUN_L4, 1.1);
  assert.deepEqual([LUNGE, LUNGE_REC, LUNGE_SLOW], [0.5, 0.45, 0.5]);
  assert.ok(LUNGE_SLOWBALL > 1 && LUNGE_SPREAD > 0);
});

test('planContact: không kịp với tầm thường nhưng kịp khi vươn thêm LUNGE thì trả kế hoạch lao; không bật lao thì như cũ', () => {
  // bóng drive sang sân bên 1, nảy trong sân; người đứng lệch ngang để chỉ thiếu một bước
  const tr = new Trajectory({ x: 0, y: 1, z: 5.5 }, { x: 1.6, y: 3, z: -14 }, 0);
  tr.extend(3);
  const b = tr.bounces.find((x) => x.p.z < 0);
  assert.ok(b && Math.abs(b.p.x) < 3.05);
  let found = false;
  for (let off = 1.5; off <= 5 && !found; off += 0.05) {
    const pos = { x: b.p.x - off, z: b.p.z - 0.5 };
    const normal = planContact(tr, 1, 5, pos, 4, 0.1, 0, false);
    const withL = planContact(tr, 1, 5, pos, 4, 0.1, 0, false, LUNGE);
    const reachN = normal && Math.max(0, Math.hypot(normal.P.x - pos.x, normal.P.z - pos.z) - 0.9) / 4 + 0.1 <= normal.dt;
    if (!reachN && withL && withL.lunge) {
      found = true;
      // không bật lao: vẫn trả chỗ gần nhất (như trước L4), không gắn cờ lao
      assert.ok(!normal || !normal.lunge);
      assert.ok(Math.hypot(withL.P.x - pos.x, withL.P.z - pos.z) - 0.9 - LUNGE <= 4 * (withL.dt - 0.1) + 1e-9);
    }
  }
  assert.ok(found, 'có chỗ đứng chỉ kịp khi lao');
});

test('humanShot lao người: bóng chậm hơn (T × LUNGE_SLOWBALL) và lệch hơn; không lao thì như cũ', () => {
  const F = { x: 1.5, y: 0.6, z: 5.8 };
  const q = (lunge, sd) => humanShot({ serve: false, kind: 'drive', intent: 'tan', aim: 0, F, side: 0, level: 'easy', rand: seeded(sd), clrRand: seeded(sd + 1), grade: { g: 'ok', sp: 0.05, aim: 0 }, lunge });
  let slower = 0, n = 0, dev0 = 0, dev1 = 0;
  for (let sd = 1; sd <= 200; sd++) {
    const a = q(false, sd), b = q(true, sd);
    if (a.plan.netV || b.plan.netV) continue;
    n++;
    if (fl(b).t > fl(a).t) slower++;
    dev0 += Math.hypot(fl(a).p.x - a.plan.tx, 0);
    dev1 += Math.abs(b.plan.tx - a.plan.tx);
  }
  function fl(s) { return flight(F, s.v, s.w); }
  assert.ok(n > 150);
  assert.ok(slower / n > 0.8, `${slower}/${n}`); // đa số chậm hơn; điểm nhắm lệch nên vài cú gần hơn
  assert.ok(dev1 / n > 0.2, 'điểm nhắm lệch thêm');
  // không lao: đúng như lời gọi cũ (không thêm số ngẫu nhiên)
  const r1 = seeded(9), r2 = seeded(9);
  const a = humanShot({ serve: false, kind: 'drive', intent: 'tan', aim: 0, F, side: 0, level: 'easy', rand: r1, grade: { g: 'ok', sp: 0.05, aim: 0 } });
  const b = humanShot({ serve: false, kind: 'drive', intent: 'tan', aim: 0, F, side: 0, level: 'easy', rand: r2, grade: { g: 'ok', sp: 0.05, aim: 0 }, lunge: false });
  assert.deepEqual(a.v, b.v);
  assert.equal(r1(), r2());
});
