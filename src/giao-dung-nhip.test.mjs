// Nhịp thả ở ô vàng khi giao bóng (mức Khó, Pro) phải đi tới cú giao. Từng có hai chỗ làm rơi: lớp bọc cho trận hai máy, và lúc nhân vật còn đang nhồi bóng.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const ma = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');

test('mọi lớp bọc doServe đều chuyển tiếp nhịp thả', () => {
  const boc = [...ma.matchAll(/doServe=\(([^)]*)\)=>\{(.*)$/gm)];
  assert.ok(boc.length >= 2, 'không thấy lớp bọc nào, sửa lại bài kiểm');
  for (const [dong, thamSo, than] of boc) {
    assert.match(thamSo, /\bsg\b/, dong.slice(0, 120));
    assert.match(than, /f\(k,aim,sg\)/, dong.slice(0, 120));
  }
});
test('thả nút lúc còn nhồi bóng vẫn giữ nhịp', () => assert.match(ma, /S\.drib\.pend=\[k,aim,sg\]/));
