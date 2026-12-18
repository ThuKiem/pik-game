// Phán quyết luật dùng chung (packages/shared/src/rally.ts) đối chiếu USA Pickleball 2026 Official Rulebook.
// Chạy trên đúng tệp trang web và máy chủ tải (site/shared/pik-shared.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { COURT, PHYS, ballIn, serveIn, callBounce, touchesKitchen, FOOT_REACH, VOLLEY_STAND, LINE_MARGIN, MOMENTUM_WINDOW } from '../../../site/shared/pik-shared.js';

const { W, L, K } = COURT, BR = PHYS.BR;
const v = (x, z, y = BR) => ({ x, y, z });

test('Hằng số: mép bóng là bán kính bóng; chân cách tâm 15 cm; chỗ đứng vô lê ngoài bếp', () => {
  assert.equal(LINE_MARGIN, BR);
  assert.equal(FOOT_REACH, 0.15);
  assert.ok(VOLLEY_STAND > K + FOOT_REACH, 'đứng vô lê không chạm bếp');
  assert.ok(MOMENTUM_WINDOW > 0 && MOMENTUM_WINDOW <= 1.5);
});

test('3.A.4.f, 8.E: bóng chạm vạch biên/cuối là trong; hở ra là ngoài (cả hai phía sân)', () => {
  for (const sgn of [1, -1]) {
    assert.equal(ballIn(v(W / 2 + 0.03, sgn * 3)), true, 'tâm ngoài vạch biên 3 cm, mép bóng vẫn chạm vạch');
    assert.equal(ballIn(v(-(W / 2 + BR - 0.001), sgn * 3)), true, 'vừa chạm vạch biên trái');
    assert.equal(ballIn(v(W / 2 + 0.04, sgn * 3)), false, 'hở 3 mm: ngoài');
    assert.equal(ballIn(v(0, sgn * (L / 2 + 0.03))), true, 'chạm vạch cuối');
    assert.equal(ballIn(v(0, sgn * (L / 2 + 0.05))), false, 'hở vạch cuối');
  }
});

test('8.C: quả giao chạm vạch bếp là hỏng; qua khỏi vạch là tốt', () => {
  // người giao phía 0 ở ô phải (x > 0) giao sang phía 1, ô chéo là x < 0
  assert.equal(serveIn(v(-1, -(K + 0.02)), 1), false, 'tâm qua vạch 2 cm: mép bóng vẫn chạm vạch bếp');
  assert.equal(serveIn(v(-1, -(K + BR - 0.001)), 1), false);
  assert.equal(serveIn(v(-1, -(K + BR + 0.001)), 1), true, 'vừa hở vạch bếp');
  assert.equal(serveIn(v(-1, -K), 1), false, 'rơi trên vạch bếp');
});

test('7.E: vạch giữa thuộc ô giao nên bóng chạm vạch giữa là trong; sang hẳn ô kia là hỏng', () => {
  assert.equal(serveIn(v(0.02, -4), 1), true, 'tâm lệch sang ô sai 2 cm, mép bóng chạm vạch giữa');
  assert.equal(serveIn(v(0.05, -4), 1), false, 'sang hẳn ô sai');
  assert.equal(serveIn(v(-0.05, 4), -1), false, 'người giao phía 1 ô x<0 giao chéo sang x>0: lệch hẳn sang ô sai là hỏng');
  assert.equal(serveIn(v(0.02, 4), -1), true);
  assert.equal(serveIn(v(-1, -(L / 2 + 0.03)), 1), true, 'chạm vạch cuối ô giao');
  assert.equal(serveIn(v(-(W / 2 + 0.05), -4), 1), false, 'ra ngoài biên');
});

test('callBounce: lý do và bên thắng giữ như cũ, dùng mép bóng', () => {
  assert.deepEqual(callBounce(v(-1, -(K + 0.02)), 0, 0, 1, false, 1), { winner: 1, reason: 'Giao hỏng' });
  assert.equal(callBounce(v(-1, -(K + 0.1)), 0, 0, 1, false, 1), null);
  assert.equal(callBounce(v(W / 2 + 0.03, -3), 0, 0, 4, false, 1), null, 'chạm vạch: chơi tiếp');
  assert.deepEqual(callBounce(v(W / 2 + 0.05, -3), 0, 0, 4, false, 1), { winner: 1, reason: 'Ra ngoài' });
  assert.deepEqual(callBounce(v(0, 2), 0, 0, 4, true, 1), { winner: 1, reason: 'Chạm lưới' });
  assert.deepEqual(callBounce(v(0, -3), 0, 1, 4, false, 1), { winner: 0, reason: 'Bóng nảy 2 lần' });
});

test('11.A.1, 11.A.3: chân chạm bếp hoặc vạch bếp tính theo tâm người cộng FOOT_REACH, cả hai phía', () => {
  for (const sgn of [1, -1]) {
    assert.equal(touchesKitchen(sgn * (K - 0.5)), true, 'đứng trong bếp');
    assert.equal(touchesKitchen(sgn * (K + 0.1)), true, 'tâm sau vạch 10 cm: mũi chân trên vạch');
    assert.equal(touchesKitchen(sgn * (K + FOOT_REACH + 0.001)), false, 'cả hai chân ra khỏi bếp');
    assert.equal(touchesKitchen(sgn * VOLLEY_STAND), false);
  }
});
