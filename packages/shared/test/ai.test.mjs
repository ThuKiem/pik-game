// Ví dụ cho quyết định của máy ở lõi dùng chung. Chạy: node --test "packages/shared/test/*.test.mjs"
import test from 'node:test';
import assert from 'node:assert/strict';
import { AI_LEVELS, aiLevels, pickIntent, pickServe, pickKind } from '../../../site/shared/pik-shared.js';

// Nguồn ngẫu nhiên trả lần lượt các số cho trước và đếm số lần lấy.
function seq(...xs) {
  const f = () => { f.n++; return xs.shift(); };
  f.n = 0;
  return f;
}

test('bảng độ khó (Trung 19/12: Khó cũ thành Vừa, Khó và Pro mạnh hơn), đóng băng, bản sao sửa được', () => {
  assert.deepEqual(Object.keys(AI_LEVELS), ['easy', 'mid', 'hard', 'pro']);
  assert.deepEqual({ ...AI_LEVELS.easy }, { name: 'Dễ', sp: .78, err: .26, react: .42, deep: .55, iq: .25, read: .1 });
  assert.deepEqual({ ...AI_LEVELS.mid }, { name: 'Vừa', sp: 1.06, err: .05, react: .1, deep: .9, iq: 1, read: .8 });
  assert.deepEqual({ ...AI_LEVELS.hard }, { name: 'Khó', sp: 1.18, err: .015, react: .05, deep: .96, iq: 1.3, read: .97, arm: 1.14, pw: 1.1 });
  assert.deepEqual({ ...AI_LEVELS.pro }, { name: 'Pro', sp: 1.24, err: .005, react: .03, deep: .98, iq: 1.45, read: .98, arm: 1.22, pw: 1.16 });
  assert.ok(Object.isFrozen(AI_LEVELS) && Object.values(AI_LEVELS).every(Object.isFrozen));
  const d = aiLevels();
  d.hard.err = 1; // Đánh giải đổi số theo vòng
  assert.equal(AI_LEVELS.hard.err, .015);
  assert.equal(aiLevels().hard.err, .015);
  assert.equal(JSON.stringify(aiLevels()), JSON.stringify(AI_LEVELS));
});

test('giao: luôn lấy đúng một số ngẫu nhiên, Dễ luôn giữ bóng', () => {
  for (const r of [0, .5, .99]) {
    const f = seq(r);
    assert.equal(pickServe('easy', f), 'giu');
    assert.equal(f.n, 1);
  }
  assert.deepEqual([.74, .75].map(r => pickServe('mid', seq(r))), ['giu', 'tan']);
  for (const lvl of ['hard', 'pro']) assert.deepEqual([.49, .5, .84, .85].map(r => pickServe(lvl, seq(r))), ['giu', 'tan', 'tan', 'bat']);
});

test('ý định Dễ và Vừa theo ngưỡng, Vừa đổi khi máy cách lưới từ 4 m', () => {
  assert.deepEqual([.64, .65, .91, .92].map(r => pickIntent('easy', 0, 0, seq(r))), ['giu', 'tan', 'tan', 'bat']);
  assert.deepEqual([.54, .55, .87, .88].map(r => pickIntent('mid', 9, 3.9, seq(r))), ['giu', 'tan', 'tan', 'bat']);
  assert.deepEqual([.39, .4, .87, .88].map(r => pickIntent('mid', 9, 4, seq(r))), ['giu', 'tan', 'tan', 'bat']);
});

test('ý định Khó và Pro theo vị trí hai bên, mức lạ chơi như Khó', () => {
  for (const lvl of ['hard', 'pro', 'khac']) {
    const f = seq(.21);
    assert.equal(pickIntent(lvl, 3.1, 3, f), 'bat'); // đối thủ sát lưới: hay đánh bất ngờ
    assert.equal(f.n, 1);
    assert.equal(pickIntent(lvl, 3.2, 3, seq(.21)), 'giu');
    assert.deepEqual([.61, .62].map(r => pickIntent(lvl, 9, 3.9, seq(r))), ['giu', 'tan']);
    assert.deepEqual([.49, .5, .89, .9].map(r => pickIntent(lvl, 5.1, 4, seq(r))), ['giu', 'tan', 'tan', 'bat']);
    assert.deepEqual([.34, .35].map(r => pickIntent(lvl, 5, 4, seq(r))), ['giu', 'tan']);
  }
});

test('chọn cú: đập, dink/drop theo khoảng cách tới lưới, lob/short theo đối thủ', () => {
  const h = 1.62;
  assert.equal(pickKind('tan', 'smash', { y: 1.46, z: 2 }, 2, h), 'smash');
  assert.equal(pickKind('tan', 'smash', { y: 1.45, z: 2 }, 2, h), 'drive');
  assert.equal(pickKind('giu', 'smash', { y: 2, z: 2 }, 2, h), 'dink');
  assert.equal(pickKind('tan', 'forehand', { y: 3, z: 2 }, 2, h), 'drive');
  assert.equal(pickKind('giu', 'forehand', { z: 3.42 }, 0, h), 'dink'); // không đọc F.y khi không phải đập
  assert.equal(pickKind('giu', 'forehand', { z: -3.43 }, 0, h), 'drop');
  assert.equal(pickKind('bat', 'forehand', { z: 5 }, 4.49, h), 'lob');
  assert.equal(pickKind('bat', 'forehand', { z: 5 }, 4.5, h), 'short');
});
