import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const HTML = fs.readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
const MA = fs.readFileSync(new URL('../site/bao-loi.js', import.meta.url), 'utf8');

// Trang giả vừa đủ cho bao-loi.js
function trang(ua = 'Mozilla/5.0 (Linux; Android 14) Chrome/140', them = {}) {
  const nghe = {}, cho = [];
  const el = (tag) => ({ tagName: tag.toUpperCase(), con: [], textContent: '', setAttribute() {}, focus() {}, appendChild(x) { this.con.push(x); x.parentNode = this; }, removeChild(x) { this.con = this.con.filter((y) => y !== x); } });
  const body = el('body');
  const document = { body, createElement: el, getElementById: (id) => body.con.find((x) => x.id === id) || null, addEventListener() {} };
  const W = { document, navigator: { userAgent: ua }, location: { reload() {} }, addEventListener: (t, f) => { nghe[t] = f; }, setTimeout: (f) => cho.push(f), ...them };
  W.window = W; vm.runInNewContext(MA, W);
  const chu = (e) => [e.textContent, ...e.con.map(chu)].join(' ');
  return { W, loi: (e) => nghe.error({ target: W, ...e }), doi: () => cho.splice(0).forEach((f) => f()), chu: () => chu(body) };
}

test('bao-loi.js nạp trước mã game và được gọi ở mọi chỗ game có thể dừng', () => {
  assert.ok(HTML.indexOf('src="bao-loi.js"') > 0 && HTML.indexOf('src="bao-loi.js"') < HTML.indexOf('<script type="module">'));
  assert.equal(HTML.split("PIK_BAO.hien('3d')").length, 2);
  assert.ok(HTML.lastIndexOf('PIK_BAO.xong()') > HTML.length * .95, 'gọi xong() ở cuối mã game');
  assert.doesNotMatch(MA, /=>|`|\b(let|const)\b/, 'giữ cú pháp cũ để máy cũ đọc được');
});
test('Không có đồ họa 3D: báo rõ, lỗi mã theo sau không đè lên', () => {
  const p = trang(); p.W.PIK_BAO.hien('3d'); p.loi({ error: Error('Error creating WebGL context.') }); p.doi();
  assert.equal(p.W.PIK_BAO.dang(), '3d'); assert.match(p.chu(), /đồ họa 3D/); assert.match(p.chu(), /Thử lại/);
});
test('Hướng dẫn theo máy: Zalo, iPhone, ứng dụng Android, máy tính', () => {
  for (const [ua, them, mong] of [['Android Chrome/140 Zalo', {}, /bằng Chrome/], ['iPhone Zalo', {}, /bằng Safari/], ['iPhone', {}, /iOS/], ['Android', { PIK_APP: {} }, /WebView/], ['Windows NT 10.0', {}, /tăng tốc phần cứng/]]) {
    const p = trang(ua, them); p.W.PIK_BAO.hien('3d'); assert.match(p.chu(), mong, ua);
  }
});
test('Tải thiếu tệp: báo khi game chưa mở, bỏ qua lỗi vặt và máy đã có lời báo riêng', () => {
  let p = trang(); p.loi({ target: { tagName: 'SCRIPT', type: 'module' } }); p.doi(); assert.equal(p.W.PIK_BAO.dang(), 'tai');
  p.W.PIK_BAO.xong(); assert.equal(p.W.PIK_BAO.dang(), '', 'game mở được thì tự ẩn');
  p = trang(); p.loi({ target: { tagName: 'LINK' } }); p.loi({ target: { tagName: 'IMG' } }); p.doi(); assert.equal(p.W.PIK_BAO.dang(), '');
  p = trang(); p.loi({ error: Error('tiện ích') }); p.W.PIK_BAO.xong(); p.doi(); assert.equal(p.W.PIK_BAO.dang(), '');
  p = trang(undefined, { PIK_MAY_CU: true }); p.loi({ error: Error('x') }); p.doi(); assert.equal(p.W.PIK_BAO.dang(), '');
});
