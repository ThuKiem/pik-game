// Phong cách chơi + lõi vợt (Ngày 4), chạy trên đúng tệp trang web tải (site/shared/pik-shared.js). Tài liệu: docs/loi-choi.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PLAYSTYLES, PADDLE_MODELS, STAT_KEYS, STAT_CAP, DEFAULT_BUILD, normalizeBuild, buildShift, applyBuild, isFairShift } from '../../../site/shared/pik-shared.js';

// TRAIT của v.94 (site/index.html)
const TRAIT = {
  truu: { reach: 1.12, speed: 1.0, power: 1.12, win: 1 }, moon: { reach: 1.0, speed: 1.03, power: 1.0, win: 1.4 },
  lyn: { reach: 0.90, speed: 1.05, power: 0.93, win: 1, vreflex: 0.75 }, su: { reach: 0.92, speed: 1.16, power: 0.86, win: 1 },
  ian: { reach: 0.97, speed: 1.04, power: 0.96, win: 1.15 }, kens: { reach: 1.08, speed: 1.07, power: 1.06, win: 1 },
};
const ALL = Object.keys(PLAYSTYLES).flatMap(s => Object.keys(PADDLE_MODELS).map(p => ({ playstyle: s, paddle: p })));

test('đủ 4 phong cách × 3 lõi vợt = 12 tổ hợp', () => {
  assert.deepEqual(Object.keys(PLAYSTYLES).sort(), ['allcourt', 'banger', 'dinker', 'speedster']);
  assert.deepEqual(Object.keys(PADDLE_MODELS).sort(), ['balanced', 'control', 'power']);
  assert.equal(ALL.length, 12);
});

test('mỗi phong cách và mỗi lõi: phần cộng bằng phần trừ, trong biên', () => {
  for (const x of [...Object.values(PLAYSTYLES), ...Object.values(PADDLE_MODELS)]) assert.ok(isFairShift(x.shift), x.id);
});

test('ghép 12 tổ hợp: mỗi chỉ số trong ±10%, tổng vẫn bằng 0', () => {
  for (const b of ALL) {
    const s = buildShift(b);
    for (const k of STAT_KEYS) assert.ok(Math.abs(s[k]) <= STAT_CAP + 1e-9, `${b.playstyle}/${b.paddle} ${k}=${s[k]}`);
    assert.ok(Math.abs(STAT_KEYS.reduce((a, k) => a + s[k], 0)) < 1e-9, `${b.playstyle}/${b.paddle}`);
  }
  assert.deepEqual(buildShift({ playstyle: 'banger', paddle: 'power' }), { power: 0.1, control: -0.1, spin: 0.04, speed: 0, agility: -0.04 });
  assert.deepEqual(buildShift({ playstyle: 'dinker', paddle: 'control' }), { power: -0.1, control: 0.1, spin: 0, speed: -0.04, agility: 0.04 });
});

test('hồ sơ cũ, dữ liệu hỏng, mã lạ → Toàn diện + Cân bằng', () => {
  for (const raw of [undefined, null, 1, 'x', [], {}, { playstyle: 'god' }, { playstyle: '__proto__', paddle: 'toString' }])
    assert.deepEqual(normalizeBuild(raw), DEFAULT_BUILD);
  assert.deepEqual(normalizeBuild({ playstyle: 'dinker' }), { playstyle: 'dinker', paddle: 'balanced' });
});

test('Toàn diện + Cân bằng giữ từng bit chỉ số gốc v.94 của cả 6 nhân vật, có hay không có đồ', () => {
  for (const [k, base] of Object.entries(TRAIT)) {
    const t = applyBuild(base, DEFAULT_BUILD);
    for (const f of ['power', 'win', 'speed', 'reach']) assert.ok(Object.is(t[f], base[f]), k + ' ' + f);
    assert.equal(t.vreflex, base.vreflex);
    assert.equal(t.spin, 1); assert.equal(t.volley, 1);
    // cách tính đồ của v.94: T.x *= 1 + đồ; vreflex = (vreflex||1)*(1-đồ)
    const it = { power: 0.05, win: 0.08, speed: 0.04, reach: 0.03, vreflex: 0.05, hype: 0.1 };
    const u = applyBuild(base, DEFAULT_BUILD, it);
    assert.ok(Object.is(u.power, base.power * (1 + it.power)));
    assert.ok(Object.is(u.win, base.win * (1 + it.win)));
    assert.ok(Object.is(u.speed, base.speed * (1 + it.speed)));
    assert.ok(Object.is(u.reach, base.reach * (1 + it.reach)));
    assert.ok(Object.is(u.vreflex, (base.vreflex || 1) * (1 - it.vreflex)));
    assert.equal(u.hype, 0.1);
  }
});

test('cộng phần trăm trước rồi nhân một lần vào TRAIT, không đổi đặc tính gốc (Truu, Su, Moon)', () => {
  const truu = applyBuild(TRAIT.truu, { playstyle: 'banger', paddle: 'power' });
  assert.ok(Math.abs(truu.power - 1.12 * 1.10) < 1e-12); // không phải 1.12 × 1.06 × 1.04
  assert.equal(TRAIT.truu.power, 1.12);
  const su = applyBuild(TRAIT.su, { playstyle: 'speedster', paddle: 'balanced' });
  assert.ok(Math.abs(su.speed - 1.16 * 1.05) < 1e-12);
  const moon = applyBuild(TRAIT.moon, { playstyle: 'dinker', paddle: 'control' });
  assert.ok(Math.abs(moon.win - 1.4 * 1.10) < 1e-12);
  // so với nhân vật gốc, mọi tổ hợp đổi mỗi chỉ số không quá ±10%
  for (const [k, base] of Object.entries(TRAIT)) for (const b of ALL) {
    const t = applyBuild(base, b);
    for (const f of ['power', 'win', 'speed']) assert.ok(Math.abs(t[f] / base[f] - 1) <= STAT_CAP + 1e-12, `${k} ${b.playstyle}/${b.paddle} ${f}`);
    assert.ok(Math.abs(t.spin - 1) <= STAT_CAP && Math.abs(t.volley - 1) <= STAT_CAP);
  }
});

test('đồ v77 cộng vào cùng phần trăm (không nhân chồng); Đấu công bằng (không đồ) chỉ còn lối chơi', () => {
  const t = applyBuild(TRAIT.truu, { playstyle: 'banger', paddle: 'power' }, { power: 0.1 });
  assert.ok(Math.abs(t.power - 1.12 * 1.2) < 1e-12);
  assert.equal(t.shift.power, 0.2);
  const fair = applyBuild(TRAIT.truu, { playstyle: 'banger', paddle: 'power' }, {});
  assert.equal(fair.shift.power, 0.1);
});

test('nội tại: chỉ Tay đập, Bậc thầy Kitchen, Vua bao sân đổi lối đánh; Vua bao sân có hồi chiêu', () => {
  assert.equal(applyBuild(TRAIT.ian, { playstyle: 'banger', paddle: 'balanced' }).passive.driveKick, 1.1);
  assert.equal(applyBuild(TRAIT.ian, { playstyle: 'dinker', paddle: 'balanced' }).passive.smashRingLead, 0.15);
  const sp = applyBuild(TRAIT.ian, { playstyle: 'speedster', paddle: 'balanced' }).passive;
  assert.equal(sp.dive, 0.35); assert.equal(sp.diveCooldown, 2);
  assert.deepEqual(applyBuild(TRAIT.ian, DEFAULT_BUILD).passive, { pingBoost: true });
});
