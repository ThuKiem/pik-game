// Ví dụ đầu vào/đầu ra của scorePoint, chạy trên đúng tệp trang web tải (site/shared/pik-shared.js).
// Bảng ví dụ đầy đủ: docs/shared/scoring.md. Codex có thể thay bằng bộ kiểm thử riêng.
import test from 'node:test';
import assert from 'node:assert/strict';
import { scorePoint, hasWon, isGamePoint } from '../../../site/shared/pik-shared.js';

const MATE = { A1: 'A2', A2: 'A1', B1: 'B2', B2: 'B1' };
const mate = p => (p == null ? null : MATE[p]);
const single = (rules, score, server) => ({ rules, target: 11, score, server });
const dbl = (rules, score, server, num, sv, right) => ({ rules, target: 11, score, server, doubles: { num, sv, right } });

test('Chuẩn, đơn: bên giao thắng pha thì được điểm, giữ giao', () => {
  const r = scorePoint(single('std', [3, 5], 0), 0, mate);
  assert.equal(r.kind, 'point');
  assert.deepEqual(r.score, [4, 5]);
  assert.equal(r.server, 0);
});

test('Chuẩn, đơn: bên nhận thắng pha thì đổi giao, điểm giữ nguyên', () => {
  const r = scorePoint(single('std', [3, 5], 0), 1, mate);
  assert.equal(r.kind, 'side-out');
  assert.deepEqual(r.score, [3, 5]);
  assert.equal(r.server, 1);
});

test('Nhanh, đơn: bên giao hay bên nhận thắng pha đều được điểm, bên thắng giao tiếp', () => {
  assert.deepEqual(scorePoint(single('fast', [3, 5], 0), 0, mate), { kind: 'point', winner: 0, score: [4, 5], server: 0, doubles: null, finished: false, gamePoint: false });
  assert.deepEqual(scorePoint(single('fast', [3, 5], 0), 1, mate), { kind: 'point', winner: 1, score: [3, 6], server: 1, doubles: null, finished: false, gamePoint: false });
});

test('Đầu trận đôi 0-0-2: đội giao trước thua pha là đổi giao ngay', () => {
  const r = scorePoint(dbl('std', [0, 0], 0, 2, 'A1', ['A1', 'B1']), 1, mate);
  assert.equal(r.kind, 'side-out');
  assert.equal(r.server, 1);
  assert.deepEqual(r.doubles, { num: 1, sv: 'B1', right: ['A1', 'B1'] });
});

test('Chuẩn, đôi: người giao thứ nhất thua pha thì đồng đội giao tiếp, rồi mới đổi giao', () => {
  const s = dbl('std', [2, 4], 1, 1, 'B1', ['A1', 'B1']);
  const r = scorePoint(s, 0, mate);
  assert.equal(r.kind, 'second-server');
  assert.equal(r.server, 1);
  assert.deepEqual(r.score, [2, 4]);
  assert.deepEqual(r.doubles, { num: 2, sv: 'B2', right: ['A1', 'B1'] });
  const r2 = scorePoint({ ...s, doubles: r.doubles }, 0, mate);
  assert.equal(r2.kind, 'side-out');
  assert.equal(r2.server, 0);
  assert.deepEqual(r2.doubles, { num: 1, sv: 'A1', right: ['A1', 'B1'] });
});

test('Đôi: bên giao ghi điểm thì người giao đổi ô với đồng đội và giao tiếp', () => {
  for (const rules of ['std', 'fast']) {
    const r = scorePoint(dbl(rules, [2, 4], 1, 1, 'B1', ['A1', 'B1']), 1, mate);
    assert.equal(r.kind, 'point');
    assert.deepEqual(r.score, [2, 5]);
    assert.deepEqual(r.doubles, { num: 1, sv: 'B1', right: ['A1', 'B2'] });
  }
});

test('Nhanh, đôi: bên nhận ghi điểm thì người đứng đúng ô theo điểm giao (chẵn phải, lẻ trái)', () => {
  const even = scorePoint(dbl('fast', [3, 4], 1, 1, 'B1', ['A1', 'B1']), 0, mate);
  assert.deepEqual(even.score, [4, 4]);
  assert.equal(even.server, 0);
  assert.deepEqual(even.doubles, { num: 1, sv: 'A1', right: ['A1', 'B1'] });
  const odd = scorePoint(dbl('fast', [4, 4], 1, 2, 'B2', ['A1', 'B1']), 0, mate);
  assert.deepEqual(odd.doubles, { num: 1, sv: 'A2', right: ['A1', 'B1'] });
});

test('Hết trận ở 11 khi hơn 2 điểm; 11–10 chưa hết, có điểm quyết định', () => {
  const end = scorePoint(single('std', [10, 8], 0), 0, mate);
  assert.equal(end.finished, true);
  assert.equal(end.gamePoint, false);
  const close = scorePoint(single('fast', [10, 9], 1), 0, mate);
  assert.deepEqual(close.score, [11, 9]);
  assert.equal(close.finished, true);
  const deuce = scorePoint(single('fast', [10, 10], 0), 0, mate);
  assert.equal(deuce.finished, false);
  assert.equal(deuce.gamePoint, true);
  assert.equal(hasWon([12, 10], 0, 11), true);
  assert.equal(isGamePoint([9, 9], 11), false);
});

test('Không đổi đối tượng đầu vào', () => {
  const s = dbl('fast', [3, 4], 1, 1, 'B1', ['A1', 'B1']);
  const copy = structuredClone(s);
  scorePoint(s, 0, mate);
  assert.deepEqual(s, copy);
});
