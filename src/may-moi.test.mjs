import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('Máy mới chưa chơi không bị coi là có tiến độ riêng', () => {
  const game = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
  const src = game.match(/function accHas\(d\)\{[\s\S]*?\n\}/)[0];
  const accHas = new Function('accSum', src + ';return accHas')(() => ({ cups: 0, items: 0, drills: 0, wins: 0 }));
  assert.equal(accHas({ pik_daily: { day: '2026-12-23', prog: 0, done: false, streak: 0, last: '' }, pik_drill_paid: {} }), false);
  assert.equal(accHas({ pik_daily: { day: '2026-12-23', prog: 1, done: false, streak: 0, last: '' } }), true);
  assert.equal(accHas({ pik_daily: { prog: 0, streak: 4, last: '2026-12-22' } }), true);
  assert.equal(accHas({ pik3d: { learned: true } }), true);
  assert.equal(accHas({ pik_wt: { ev: { a: 1 } } }), true);
});
