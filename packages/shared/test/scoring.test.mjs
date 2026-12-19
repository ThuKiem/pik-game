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

test('Nhanh, đôi: bên nhận ghi điểm thì đổi ô theo điểm đội, người đứng ô phải giao (USA Pickleball 2026, 14.A.4, 5.B.3)', () => {
  // A: 3 điểm (lẻ) nên A1 (người giao đầu của A) đứng ô trái; B đang giao. A thắng pha → 4 (chẵn): A1 về ô phải và giao.
  const even = scorePoint(dbl('fast', [3, 4], 1, 1, 'B1', ['A2', 'B1']), 0, mate);
  assert.deepEqual(even.score, [4, 4]);
  assert.equal(even.server, 0);
  assert.deepEqual(even.doubles, { num: 1, sv: 'A1', right: ['A1', 'B1'] });
  // A: 4 điểm (chẵn), A1 ô phải. A thắng pha → 5 (lẻ): A1 sang ô trái, A2 đứng ô phải và giao từ ô phải.
  const odd = scorePoint(dbl('fast', [4, 4], 1, 1, 'B1', ['A1', 'B1']), 0, mate);
  assert.deepEqual(odd.score, [5, 4]);
  assert.deepEqual(odd.doubles, { num: 1, sv: 'A2', right: ['A2', 'B1'] });
});

test('Nhanh, đôi: mọi chuỗi pha giữ đúng vị trí theo điểm; đổi giao luôn bắt đầu từ ô phải', () => {
  // người giao đầu mỗi đội: A1, B1 (ô phải lúc 0–0)
  const first = ['A1', 'B1'];
  let seed = 7;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let g = 0; g < 200; g++) {
    let s = dbl('fast', [0, 0], 0, 2, 'A1', ['A1', 'B1']);
    for (let i = 0; i < 40; i++) {
      const w = rnd() < 0.5 ? 0 : 1, r = scorePoint(s, w, mate);
      for (const t of [0, 1]) assert.equal(r.doubles.right[t] === first[t], r.score[t] % 2 === 0, `đội ${t} ở ${r.score}: người giao đầu đứng ô phải khi điểm chẵn (5.B.3)`);
      if (w !== s.server) assert.equal(r.doubles.sv, r.doubles.right[w], 'đổi giao: người đứng ô phải giao (14.A.4)');
      else assert.equal(r.doubles.sv, s.doubles.sv, 'bên giao thắng: cùng người giao tiếp');
      s = { ...s, score: r.score, server: r.server, doubles: r.doubles };
      if (r.finished) break;
    }
  }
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
