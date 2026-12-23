// B2 (FIX-197): sáu bài Dink × bốn mức. Sát ngưỡng đạt, học lại, bỏ dở, tải lại, tiến độ cũ. Dùng đúng site/hoc-vien.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as H from '../site/hoc-vien.mjs';
const DINK = H.KHOA.dink.bai, MUC = H.MUC, J = x => JSON.parse(JSON.stringify(x)), ngay = '2026-12-23';
const gieo = (n = 1) => () => { n = (Math.imul(n, 1103515245) + 12345) & 0x7fffffff; return n / 0x7fffffff; };
const giua = z => ({ x: (z[0] + z[1]) / 2, z: (z[2] + z[3]) / 2 });
// chơi tới hết lượt theo đúng luồng của game: HLV đưa bóng, đánh, HLV trả. Quả thứ i tính là đạt khi dat(i); không thì bỏ bóng
function choi(id, lv, dat) {
  const s = H.taoLuot(id, lv, gieo(7)); let i = 0; s.dua(0);
  while (!s.xong && i < 900) {
    if (!dat(s.n, i++)) { s.hong('Chưa bấm'); if (!s.xong) s.dua(0); continue; }
    const r = s.cu({ ...giua(s.dich()), trong: true, kind: s.kind(), net: H.LUOI + .2, grade: 'ok', vole: s.choVole() });
    if (r.tiep) { if (s.tra(0, 0).hong) { s.hlvHong(); if (!s.xong) s.dua(0); } } else if (!s.xong) s.dua(0);
  }
  assert.ok(s.xong, id + ' ' + lv); return s;
}
test('mỗi bài, mỗi mức: đánh đúng hết thì đạt, đánh hỏng hết thì không', () => {
  for (const b of DINK) for (const lv of MUC) { assert.equal(choi(b.id, lv, () => false).qua, false, b.id + lv); assert.equal(choi(b.id, lv, () => true).qua, true, b.id + ' ' + lv); }
});
test('bài đếm quả: vừa đúng ngưỡng thì đạt, thiếu một quả thì không', () => {
  for (const id of ['dink-1', 'dink-2', 'dink-4']) for (const lv of MUC) {
    const can = H.muc(H.BAI[id], lv); assert.equal(choi(id, lv, i => i < can).qua, true, `${id} ${lv} ${can}`); assert.equal(choi(id, lv, i => i < can - 1).qua, false, `${id} ${lv} ${can - 1}`);
  }
});
test('bài giằng bóng: đứt chuỗi ngay trước ngưỡng thì chưa đạt, đủ chuỗi thì đạt', () => {
  for (const lv of MUC) { const can = H.muc(H.BAI['dink-3'], lv), thieu = choi('dink-3', lv, (n, i) => i % can !== can - 1); assert.equal(thieu.qua, false); assert.equal(thieu.dai, can - 1); assert.equal(choi('dink-3', lv, () => true).dai, can); }
});
test('học lại mức dễ hơn hoặc hỏng: huy chương cao nhất, trình độ và kỷ lục không giảm', () => {
  for (const b of DINK) {
    let d = H.rong(); for (const [lv, n] of [['mid', 1], ['hard', 2], ['pro', 3]]) for (let i = 0; i < n; i++) d = H.ghiLuot(d, b.id, lv, true, 10, '2026-12-2' + i).data;
    const h = d.b[b.id].h, t = H.trinhDo(d, 'dink'), tot = d.b[b.id].tot.pro; assert.equal(h, 4);
    for (const lv of MUC) for (const qua of [true, false]) { d = H.ghiLuot(d, b.id, lv, qua, 0, ngay).data; assert.equal(d.b[b.id].h, 4); assert.equal(H.trinhDo(d, 'dink'), t); assert.equal(d.b[b.id].tot.pro, tot); }
  }
});
test('bỏ dở giữa bài không ghi gì; tải lại trang (qua JSON) giữ nguyên', () => {
  let d = H.ghiLuot(H.rong(), 'dink-3', 'hard', true, 18, ngay).data; const truoc = J(d);
  const s = H.taoLuot('dink-3', 'hard', gieo()); s.cu({ x: 0, z: -1, net: 1.05, kind: 'dink', grade: 'ok', ok: true }); // thoát ở đây, không gọi ghiLuot
  assert.deepEqual(J(H.chuanHoa(d)), truoc); assert.deepEqual(J(H.chuanHoa(J(d))), truoc);
});
test('tiến độ từ bản có 12 bài lẻ: Dink từ 2 sao thành Đã học, chạy lại nhiều lần không đổi, sao lạ bị bỏ', () => {
  for (const [sao, h] of [[0, undefined], [1, undefined], [2, 1], [3, 1]]) {
    let d = H.chuyenCu(H.rong(), { dink: sao, la: 3 }); assert.equal(d.b['dink-1']?.h, h); assert.deepEqual(J(H.chuyenCu(d, { dink: sao })), J(d)); assert.ok(!d.b.la);
  }
});
test('chỉ dẫn sau mỗi lượt: có bước tới cho tới Vàng, bài kế luôn mở được', () => {
  let d = H.rong(); d.cap = 5;
  for (const b of DINK) { assert.ok(H.buocToi(d, b.id).noi); const k = H.baiKe(d, 'dink'); assert.equal(H.moBai(d, k), true); d = H.ghiLuot(d, b.id, 'mid', true, 9, ngay).data; }
  assert.equal(H.baiKe(d, 'dink'), 'dink-1', 'đủ Đồng thì quay lại lấy Bạc');
});
