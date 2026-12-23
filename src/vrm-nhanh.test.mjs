// Thư viện three-vrm lưu kèm có một chỗ sửa: bản gốc bọc matrixWorld.elements của xương gốc bằng Proxy, trình duyệt gặp Proxy thì bỏ tối ưu
// phép nhân ma trận cho mọi nhân vật (mỗi bước tính chậm khoảng 3 đến 4 lần từ lúc Lynh được nạp). Cập nhật thư viện thì phải sửa lại chỗ này.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const lib = readFileSync(new URL('../site/lib/three-vrm.module.min.js', import.meta.url), 'utf8');
test('three-vrm lưu kèm không tạo Proxy trên ma trận', () => {
  assert.ok(!/elements\s*=\s*new Proxy/.test(lib));
  assert.match(lib, /get inverse\(\)\{return _s\(this\._inverseCache\.copy\(this\.matrix\)\),this\._inverseCache\}/); // nghịch đảo tính lại mỗi lần cần, cùng kết quả
});
