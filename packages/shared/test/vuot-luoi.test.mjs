// Độ cao vượt lưới tối thiểu của cú tốt: cấu hình A 12 cm, B 2–5 cm, C theo loại cú (Trung duyệt thử 19/12/2026). Chạy trên đúng tệp trang web và máy chủ tải.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PHYS, CLR_MIN, CLR_MAX, CLR_DEFAULT, netClr, shotClr, humanShot, flight, serveContact } from '../../../site/shared/pik-shared.js';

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

test('shotClr: A 12 cm; B 2–5 cm mọi cú; C drive/smash 2–5, slice 5–8, còn lại 12 cm; luôn lấy đúng một số ngẫu nhiên', () => {
  const kinds = ['serve', 'drive', 'smash', 'slice', 'dink', 'drop', 'lob', 'short'];
  const want = {
    A: () => [0.12, 0.12],
    B: () => [0.02, 0.05],
    C: (k) => (k === 'drive' || k === 'smash' ? [0.02, 0.05] : k === 'slice' ? [0.05, 0.08] : [0.12, 0.12]),
  };
  for (const mode of ['A', 'B', 'C']) for (const k of kinds) {
    let calls = 0;
    const r = seeded(11), rc = () => { calls++; return r(); };
    for (let i = 0; i < 500; i++) {
      const c = shotClr(k, rc, mode), [lo, hi] = want[mode](k);
      assert.ok(c >= lo - 1e-12 && c <= hi + 1e-12, `${mode} ${k} ${c}`);
    }
    assert.equal(calls, 500, `${mode} ${k}: mỗi cú đúng một số`);
  }
  assert.equal(CLR_DEFAULT, 'C'); // Trung chốt C ngày 19/12/2026
});

test('humanShot với nguồn ngẫu nhiên riêng clrRand: đổi cấu hình không làm lệch chuỗi rand chính; C giữ dink 12 cm, drive 2–5 cm', () => {
  const { NETH } = PHYS;
  const F = { x: 0.4, y: 0.7, z: 5.6 };
  for (const kind of ['drive', 'dink', 'drop', 'slice']) {
    const nexts = [];
    for (const mode of ['A', 'B', 'C']) {
      const rand = seeded(42), clrRand = seeded(99);
      const s = humanShot({ serve: false, kind, intent: 'giu', aim: 0, F, side: 0, level: 'easy', rand, clrRand, clrMode: mode, grade: { g: 'ok', sp: 0.1, aim: 0 } });
      nexts.push(rand());
      const f = flight(F, s.v, s.w);
      if (f.netY === null) continue;
      const lo = mode === 'A' || (mode === 'C' && (kind === 'dink' || kind === 'drop')) ? 0.12 : mode === 'C' && kind === 'slice' ? 0.05 : 0.02;
      assert.ok(f.netY >= NETH + lo - 1e-9, `${mode} ${kind}: ${f.netY - NETH}`);
    }
    assert.ok(nexts.every((x) => x === nexts[0]), `${kind}: chuỗi rand chính như nhau ở A/B/C`);
  }
});
