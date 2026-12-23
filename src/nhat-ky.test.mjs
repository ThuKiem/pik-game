// M3 (FIX-197): nhật ký lỗi trên máy có giới hạn, làm sạch, không làm hỏng game.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const MA = fs.readFileSync('site/nhat-ky.js', 'utf8'), html = fs.readFileSync('site/index.html', 'utf8');
function nap({cu, hong = false} = {}) {
  const mem = new Map(cu === undefined ? [] : [['pik_loi', cu]]), on = {}; let ghiDia = 0;
  const w = {localStorage: {getItem(k) { if (hong) throw Error('chặn'); return mem.get(k) ?? null; }, setItem(k, v) { ghiDia++; if (hong) throw Error('QuotaExceeded'); mem.set(k, v); }},
    document: {getElementById: () => ({textContent: 'PIK! v.205'})}, navigator: {userAgent: 'UA'}, location: {origin: 'https://x'}, innerWidth: 390, innerHeight: 844,
    addEventListener(t, f) { on[t] = f; }};
  w.window = w; vm.runInNewContext(MA, w);
  return {L: w.PIK_LOI, on, mem, w, dia: () => ghiDia};
}
test('làm sạch token, email, mã người dùng và phần sau dấu ? của địa chỉ', () => {
  const {L} = nap();
  const ban = ['eyJhbGciOi.eyJzdWIi.abc_DEF', 'Bearer abcdef123', 'ten.nguoi+1@gmail.com', '0b7c1c1e-1111-4222-8333-123456789abc',
    'https://a.co/rest?user_id=eq.77&apikey=sb_secret', 'access_token=XYZSECRET', '"refresh_token":"QWERTY"', '#access_token=HASHSECRET&x=1', 'sb_publishable_0123456789abcdefghijklmnop'];
  const ra = ban.map(x => L.sach('lỗi ' + x + ' hết')).join('\n');
  for (const bi of ['eyJ', 'abcdef123', 'gmail', '0b7c1c1e', 'eq.77', 'sb_secret', 'XYZSECRET', 'QWERTY', 'HASHSECRET', '0123456789abcdef']) assert.ok(!ra.includes(bi), bi + '\n' + ra);
  assert.match(ra, /lỗi/);
});
test('lỗi lặp chỉ tăng số đếm; mỗi mã tối đa 5 dòng một phiên; tổng tối đa 30', () => {
  const {L, dia} = nap();
  for (let i = 0; i < 1000; i++) L.ghi('js', new Error('a'));
  assert.equal(L.xem().length, 1); assert.equal(L.xem()[0].lan, 1000); assert.ok(dia() < 60);
  for (let i = 0; i < 50; i++) L.ghi('js', new Error('khác ' + i)); assert.equal(L.xem().length, 5);
  for (let i = 0; i < 50; i++) L.ghi('ma' + i, 'x'); assert.equal(L.xem().length, 30);
});
test('ghi dòng có mã, bản dựng, các bước vừa qua', () => {
  const {L} = nap(); L.buoc('home'); L.buoc('prac'); L.ghi('vi-doi', new Error('hỏng'));
  const x = L.xem()[0]; assert.equal(x.ma, 'vi-doi'); assert.equal(x.ban, 'v.205'); assert.equal(x.buoc.join(), 'home,prac');
  assert.match(L.chu(), /\[vi-doi\] x1 hỏng.*home > prac/);
});
test('bộ nhớ bị chặn, dữ liệu cũ hỏng, lỗi lạ: không ném lỗi ra game', () => {
  for (const o of [{hong: true}, {cu: '{hỏng'}, {cu: '{"a":1}'}, {cu: 'null'}]) {
    const {L, on} = nap(o);
    for (const e of [null, undefined, 0, {}, {get message() { throw Error('bẫy'); }}, Symbol('x')]) assert.doesNotThrow(() => L.ghi('m', e));
    on.unhandledrejection({}); on.error({target: {src: 'https://x/a.glb?token=1'}}); assert.ok(L.chu());
  }
});
test('nạp trước mọi script khác; không có lệnh gửi mạng; không nằm trong tiến độ đẩy lên tài khoản', () => {
  assert.equal(html.match(/<script[^>]*src="([^"]+)"/)[1], 'nhat-ky.js');
  assert.doesNotMatch(MA, /fetch\(|XMLHttpRequest|sendBeacon|WebSocket/);
  assert.doesNotMatch(html.match(/const ACC_KEYS=.*/)[0], /pik_loi/);
});
