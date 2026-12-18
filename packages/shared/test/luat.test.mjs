// Phán quyết luật dùng chung (packages/shared/src/rally.ts) đối chiếu USA Pickleball 2026 Official Rulebook.
// Chạy trên đúng tệp trang web và máy chủ tải (site/shared/pik-shared.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { COURT, PHYS, ballIn, serveIn, serveFault, callBounce, touchesKitchen, FOOT_REACH, VOLLEY_STAND, KITCHEN_STOP, LINE_MARGIN, MOMENTUM_WINDOW } from '../../../site/shared/pik-shared.js';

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

// ---- Quy ước biên (Codex, REVIEW L2 #127): đúng bằng ngưỡng là đang chạm; kiểm đúng ngưỡng và ±1 mm, hai phía
const MM = 0.001;
test('Biên vạch biên/cuối: tâm cách mép vạch đúng bán kính bóng là chạm (trong); xa thêm 1 mm là ngoài', () => {
  for (const sgn of [1, -1]) {
    for (const [x, z] of [[W / 2, 3], [0, L / 2]]) {
      const at = (e) => v(sgn * (x ? x + BR + e : 0.5), sgn * (z === 3 ? 3 : L / 2 + BR + e));
      assert.equal(ballIn(at(0)), true, `đúng ngưỡng ${x ? 'biên' : 'cuối'} ${sgn}`);
      assert.equal(ballIn(at(-MM)), true);
      assert.equal(ballIn(at(MM)), false);
    }
  }
});

test('8.C biên vạch bếp khi giao: |z| = K + bán kính là chạm vạch bếp (hỏng); +1 mm là tốt; cả hai bên giao', () => {
  for (const sx of [1, -1]) { // người giao ở ô x dấu sx, phía 0 giao sang z<0 hoặc phía 1 giao sang z>0
    for (const side of [1, -1]) {
      const p = (e) => v(-sx * 1, -side * (K + BR + e));
      assert.equal(serveFault(p(0), sx), 'kitchen', `đúng ngưỡng sx=${sx} phía=${side}`);
      assert.equal(serveFault(p(-MM), sx), 'kitchen');
      assert.equal(serveFault(p(MM), sx), null);
      assert.equal(serveIn(p(0), sx), false);
    }
  }
  // ca Codex tái hiện: serveX = 1, x = -1, z = -(K + LINE_MARGIN) phải hỏng
  assert.equal(serveIn(v(-1, -(K + LINE_MARGIN)), 1), false);
});

test('7.E biên vạch giữa: lệch sang ô sai đúng bán kính bóng là chạm vạch giữa (trong); +1 mm là sai ô; cả hai bên giao', () => {
  for (const sx of [1, -1]) {
    const p = (e) => v(sx * (BR + e), -4);
    assert.equal(serveFault(p(0), sx), null, `đúng ngưỡng sx=${sx}`);
    assert.equal(serveFault(p(-MM), sx), null);
    assert.equal(serveFault(p(MM), sx), 'court');
  }
  assert.equal(serveFault(v(-1, -(L / 2 + BR + MM)), 1), 'out');
});

test('11.A.1/11.A.3 biên chân: |z| = K + FOOT_REACH là chạm bếp; +1 mm là ra khỏi bếp; chỗ dừng tự động ngoài bếp', () => {
  for (const sgn of [1, -1]) {
    assert.equal(touchesKitchen(sgn * (K + FOOT_REACH)), true, 'đúng ngưỡng');
    assert.equal(touchesKitchen(sgn * (K + FOOT_REACH - MM)), true);
    assert.equal(touchesKitchen(sgn * (K + FOOT_REACH + MM)), false);
    assert.equal(touchesKitchen(sgn * KITCHEN_STOP), false, 'chỗ dừng tự động không tự phạt');
    assert.equal(touchesKitchen(sgn * VOLLEY_STAND), false);
  }
});

test('Bài tập giao bóng dùng cùng trọng tài với trận (serveFault), cả bài người giao và bài máy giao', () => {
  const html = fs.readFileSync(new URL('../../../site/index.html', import.meta.url), 'utf8');
  assert.match(html, /judge:p=>\(\{out:'Ra ngoài',kitchen:'Rơi vào bếp',court:'Sai ô giao'\}\)\[serveFault\(p,P\.serveX\)\]/);
  assert.match(html, /if\(serveFault\(p,AI\.serveX\)\)\{drillEnd\(null,'Máy giao hỏng'\)/);
  assert.doesNotMatch(html, /Math\.abs\(p\.z\)<=K\?'Rơi vào bếp'/, 'không còn xét tâm');
  // các ca Codex: (0.0185, -4) hợp lệ trong trận thì bài tập cũng hợp lệ; (-1, -2.15) hỏng ở cả hai
  assert.equal(serveFault(v(0.0185, -4), 1), null);
  assert.equal(serveFault(v(-1, -2.15), 1), 'kitchen');
  assert.equal(callBounce(v(0.0185, -4), 0, 0, 1, false, 1), null);
  assert.deepEqual(callBounce(v(-1, -2.15), 0, 0, 1, false, 1), { winner: 1, reason: 'Giao hỏng' });
});
