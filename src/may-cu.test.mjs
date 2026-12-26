// D3 (FIX-197): máy không nạp được importmap phải thấy lời nhắn, máy đủ mới thì không bị báo nhầm.
import test from 'node:test'; import assert from 'node:assert/strict'; import vm from 'node:vm'; import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
const MA = /<script>(\/\* Máy quá cũ[\s\S]*?)<\/script>/.exec(html)[1];
function chay(ua, supports, app) {
  const e = { textContent: 'Đang tải…' }, w = { PIK_APP: app, HTMLScriptElement: supports === undefined ? function () {} : Object.assign(function () {}, { supports: () => supports }) };
  vm.runInNewContext(MA, { window: w, navigator: { userAgent: ua }, document: { addEventListener: (k, f) => f(), getElementById: () => e } }); return e.textContent;
}
const CR = n => `Mozilla/5.0 (Linux; Android 11) AppleWebKit/537.36 Chrome/${n}.0.0.0 Mobile Safari/537.36`, IP = v => `Mozilla/5.0 (iPhone; CPU iPhone OS ${v} like Mac OS X) AppleWebKit/605.1.15 Version/15.0 Mobile Safari/604.1`;
test('máy cũ: iOS 15, WebView 83, Chrome 80 thấy đúng lời nhắn', () => {
  assert.match(chay(IP('15_7')), /iOS 16\.4/); assert.match(chay(IP('16_3'), false), /iOS 16\.4/);
  assert.match(chay(CR(83), undefined, {}), /WebView/); assert.match(chay(CR(80)), /Trình duyệt này quá cũ/);
});
test('máy đủ mới không bị báo nhầm, kể cả Chrome 89 đến 95 chưa có hàm hỏi', () => {
  for (const r of [chay(CR(89)), chay(CR(120), true), chay(IP('17_0'), true)]) assert.equal(r, 'Đang tải…');
});
test('lời nhắn đứng trước importmap để chạy được cả khi mã game không nạp', () => assert.ok(html.indexOf('/* Máy quá cũ') < html.indexOf('<script type="importmap">')));
test('trong ứng dụng không hiện nút Google (không trả phiên về được), web thì có', () => { assert.match(html, /if\(ACC\.google&&!window\.PIK_APP\)\{const g=accAdd/); assert.match(html, /if\(ACC\.google&&window\.PIK_APP\)accAdd/); });
test('importmap đứng trước modulepreload đầu tiên: Chrome dưới 133 và Safari dưới 18.4 bỏ importmap đến sau, game đứng ở màn tải', () => assert.ok(html.indexOf('<script type="importmap"') < html.indexOf('rel="modulepreload"')));
