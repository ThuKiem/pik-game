// Máy trong trận với máy (Trung 25/12): bóng dễ gần như không hỏng, bị ép mới hỏng nhiều; Khó, Pro có cách đánh riêng.
import test from 'node:test';
import assert from 'node:assert/strict';
import { AI_LEVELS, COURT, OFFLINE_LEVELS, PHYS, missBy, missChance, missShape, offlineLevels, pickAim, pickIntent, pickPlay, pressureOf, rampLevel } from '../../../site/shared/pik-shared.js';

const seq = (...xs) => { const f = () => { f.n++; return xs.shift(); }; f.n = 0; return f; };
const de = { speed: 4, time: 1.2, effort: 0, y: 0.8, stretch: 0.05 }, ep = { speed: 21, time: 0.45, effort: 0.9, y: 0.35, stretch: 0.7 };

test('bảng mức: Dễ không đổi, Vừa có sức của Khó cũ, bảng của bot xếp hạng giữ nguyên', () => {
  assert.equal(OFFLINE_LEVELS.easy, AI_LEVELS.easy);
  for (const k of ['sp', 'react', 'deep', 'iq', 'read', 'arm', 'pw']) assert.equal(OFFLINE_LEVELS.mid[k], AI_LEVELS.hard[k]);
  assert.equal(OFFLINE_LEVELS.mid.name, 'Vừa');
  assert.ok(OFFLINE_LEVELS.hard.sp <= AI_LEVELS.hard.sp && OFFLINE_LEVELS.pro.sp <= AI_LEVELS.pro.sp);
  const d = offlineLevels(); d.pro.missEasy = 1; assert.notEqual(OFFLINE_LEVELS.pro.missEasy, 1);
});

test('mức càng cao càng ít hỏng, ở cả bóng dễ lẫn khi bị ép', () => {
  for (const p of [0, 0.3, 0.6, 1]) {
    const [m, h, pr] = ['mid', 'hard', 'pro'].map(l => missChance(OFFLINE_LEVELS[l], 'drive', p));
    assert.ok(m > h && h > pr, `ép ${p}: ${m} ${h} ${pr}`);
  }
  assert.ok(missChance(OFFLINE_LEVELS.hard, 'drive', pressureOf(de)) < 0.012);
  assert.ok(missChance(OFFLINE_LEVELS.pro, 'drive', pressureOf(de)) < 0.006);
  assert.ok(missChance(OFFLINE_LEVELS.hard, 'drive', pressureOf(ep)) > 0.15);
});

test('mức bị ép: 0 khi bóng dễ, tăng theo từng yếu tố, lao người là 1', () => {
  assert.equal(pressureOf(de), 0);
  for (const k of ['speed', 'time', 'effort', 'y', 'stretch']) assert.ok(pressureOf({ ...de, [k]: ep[k] }) > 0, k);
  assert.ok(pressureOf(ep) > 0.85 && pressureOf(ep) <= 1);
  assert.equal(pressureOf({ ...de, lunge: true }), 1);
});

test('khi hỏng thì hỏng sát: ngay dưới mép lưới, hoặc ngoài vạch không quá nửa mét', () => {
  for (const r of [0, 0.5, 0.999]) {
    const y = missBy('net', () => r); assert.ok(y < PHYS.NETH - PHYS.BR && y > PHYS.NETH - 0.25);
    for (const k of ['long', 'wide']) { const x = missBy(k, () => r); assert.ok(x > PHYS.BR && x <= 0.5); }
  }
  for (const r of [0, 0.3, 0.6, 0.99]) { assert.notEqual(missShape('lob', de, 0.5, () => r), 'net'); assert.notEqual(missShape('dink', de, 0.5, () => r), 'long'); }
});

test('chọn cú: Vừa như Khó cũ; bóng cao thì đập; bị ép thì Khó hay đỡ bổng, Pro đỡ thấp', () => {
  const c = { oz: 3, az: 3, y: 0.6, pressure: 0 };
  for (const r of [0.1, 0.3, 0.7, 0.95]) assert.equal(pickPlay('mid', c, seq(r)).intent, pickIntent('hard', 3, 3, seq(r)));
  const cao = { ...c, y: 1.4 };
  assert.equal(pickPlay('hard', cao, seq(0.79)).kind, 'smash'); assert.equal(pickPlay('hard', cao, seq(0.81)).intent, 'giu');
  assert.equal(pickPlay('pro', cao, seq(0.95)).kind, 'smash');
  const bi = { ...c, pressure: 0.8 };
  assert.equal(pickPlay('hard', bi, seq(0.3)).kind, 'lob'); assert.equal(pickPlay('pro', bi, seq(0.4)).intent, 'giu');
  assert.equal(pickPlay('pro', { ...c, az: 6 }, seq(0.7)).body, true);
  for (const l of ['easy', 'mid', 'hard', 'pro']) { const f = seq(0.5, 0.5); pickPlay(l, c, f); assert.equal(f.n, 1); }
});

test('hướng: Pro luôn về chỗ trống, đối thủ đứng giữa thì ép góc; luôn trong -1…1', () => {
  const p = { intent: 'tan' };
  for (const r of [0, 0.5, 0.99]) { assert.ok(pickAim('pro', 0.8, -0.9, p, 0, seq(r, 0.5)) > 0.6); assert.ok(Math.abs(pickAim('pro', 0, 0, p, 0, seq(r, 0.5))) > 0.45); }
  assert.ok(pickAim('hard', 0.8, -0.9, p, 0, seq(0.5, 0.5)) > 0.6);
  assert.ok(Math.abs(pickAim('pro', 0.9, 0.2, { intent: 'tan', body: true }, 0, seq(0, 0.5)) - 0.2) < 0.01);
  assert.ok(Math.abs(pickAim('pro', 1, 0, p, 0, seq(0, 1))) <= 1);
});

test('theo vòng: vòng đầu nhẹ hơn, không vòng nào vượt sức gốc (trừ Dễ giữ cách cũ)', () => {
  for (const l of ['mid', 'hard', 'pro']) {
    const D = OFFLINE_LEVELS[l], a = rampLevel(D, { err: 1.5, react: 1.35, sp: 0.94, lv: 0.6 }), z = rampLevel(D, { err: 0.8, react: 0.85, sp: 1.04, lv: 1.1 });
    assert.ok(a.missForced > D.missForced && a.sp < D.sp && a.iq < D.iq);
    assert.equal(z.missForced, D.missForced); assert.equal(z.sp, D.sp);
  }
  assert.ok(rampLevel(OFFLINE_LEVELS.easy, { err: 0.8 }).err < OFFLINE_LEVELS.easy.err);
  assert.ok(COURT.W > 0);
});
