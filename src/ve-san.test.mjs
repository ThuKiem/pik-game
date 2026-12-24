// H1 (FIX-197): khi nào vẽ sân 3D. Lấy đúng hàm canVe trong site/index.html.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html = fs.readFileSync('site/index.html', 'utf8'), ma = html.slice(html.indexOf('function canVe(){'), html.indexOf('\nfunction resize(){'));
const may = o => {
  const c = { gio: 10000, state: 'menu', paused: false, duoActive: false, MPX: { on: false }, SVX: { on: false }, SCR: ['home', 'tour'], an: { home: false, tour: true, wtScreen: true }, venue: 'park', VE: { thuc: 0, cam: '' },
    cam: { fov: 40, matrixWorld: { elements: Array(16).fill(0) } }, R: { domElement: { width: 780 } }, ...o };
  c.$ = id => ({ hidden: c.an[id] }); c.performance = { now: () => c.gio }; c.danhThuc = () => { c.VE.thuc = c.gio; };
  vm.runInNewContext(ma + ';this.canVe=canVe', c); return c;
};
test('màn kín hoặc World Tour đang che: không vẽ; không màn nào che: vẽ', () => {
  assert.equal(may().canVe(), false);
  assert.equal(may({ an: { home: true, tour: true, wtScreen: false } }).canVe(), false);
  assert.equal(may({ an: { home: true, tour: true, wtScreen: true } }).canVe(), true);
});
test('trong trận, xem máy đấu: khung nào cũng vẽ', () => { for (const state of ['serve', 'rally', 'point', 'over']) assert.equal(may({ state }).canVe(), true); });
test('tạm dừng: vẽ thêm 1 giây rồi nghỉ; đổi góc máy, xoay màn thì vẽ lại', () => {
  const c = may({ state: 'rally', paused: true }); assert.equal(c.canVe(), true); c.gio += 1500; assert.equal(c.canVe(), false);
  c.cam.fov = 50; assert.equal(c.canVe(), true); c.gio += 1500; assert.equal(c.canVe(), false);
  c.R.domElement.width = 1560; assert.equal(c.canVe(), true);
});
test('trận nhiều máy không bao giờ nghỉ vẽ vì hộp tạm dừng', () => {
  for (const o of [{ duoActive: true }, { MPX: { on: true } }, { SVX: { on: true } }]) { const c = may({ state: 'rally', paused: true, ...o }); c.canVe(); c.gio += 9000; assert.equal(c.canVe(), true); }
});
// Sân Công viên (Trung 24/12): không biển chắn. Gờ đá ở mép nền chặn bóng lăn; bóng bay qua gờ nằm lại trên cỏ, người chơi lấy bóng khác.
const maBo = html.slice(html.indexOf('const GO={x:'), html.indexOf('function fetchStep(dt){'));
const lan = (venue, p, v, giay = 6) => {
  const c = { venue, W: 6.1, L: 13.41, B: { p: { ...p }, v: { ...v } } };
  vm.runInNewContext(maBo + ';this.fence=fence;this.reachable=reachable', c);
  for (let t = 0; t < giay; t += 1 / 60) {
    const { p: q, v: u } = c.B, g = Math.exp(-1.5 / 60); u.x *= g; u.z *= g; u.y -= 9.8 / 60;
    q.x += u.x / 60; q.y += u.y / 60; q.z += u.z / 60; if (q.y < .037) { q.y = .037; u.y = u.y < -.6 ? -u.y * .6 : 0; } c.fence();
  }
  return { ...c.B.p, nhat: c.reachable(c.B.p) };
};
test('Công viên: bóng lăn dừng trong gờ đá và vẫn nhặt được', () => {
  for (const sx of [-1, 1]) { const b = lan('park', { x: 3 * sx, y: .037, z: 2 }, { x: 11 * sx, y: 0, z: 1 }); assert.ok(Math.abs(b.x) <= 6.62 && b.nhat, JSON.stringify(b)); }
  const cuoi = lan('park', { x: 0, y: .037, z: -6 }, { x: .5, y: 0, z: -12 }); assert.ok(cuoi.z >= -10.32 && cuoi.nhat, JSON.stringify(cuoi));
});
test('Công viên: bóng bay qua gờ nằm trên cỏ trước lối đi, không ai chạy ra chỗ người đứng xem', () => {
  const b = lan('park', { x: 3, y: 1.4, z: 0 }, { x: 14, y: 3, z: 0 }); assert.ok(b.x > 6.9 && b.x <= 9.3 && !b.nhat, JSON.stringify(b));
  const c = lan('park', { x: 0, y: 1.4, z: -5 }, { x: 0, y: 3, z: -16 }); assert.ok(c.z < -10.6 && c.z >= -11.9 && !c.nhat, JSON.stringify(c));
});
test('sân có biển chắn giữ nguyên: bóng dừng trước biển và nhặt được', () => {
  const b = lan('wtHanoi', { x: 3, y: 1.4, z: 0 }, { x: 14, y: 3, z: 0 }); assert.ok(b.x <= 7.98 && b.nhat, JSON.stringify(b));
});
