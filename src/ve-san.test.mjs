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
