// M5 (FIX-197): thêm ảnh, mô hình, âm thanh, phông vào site/ thì phải ghi nguồn vào docs/tai-san.json.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { bang, kiem } from '../scripts/kiem-tai-san.mjs';
test('mọi tài sản trong site/ có đúng một nhóm nguồn', () => {
  const k = kiem(); assert.ok(k.tep.length > 100);
  assert.deepEqual(k.thieu, []); assert.deepEqual(k.trung, []); assert.deepEqual(k.thua, []);
});
test('nhóm chưa rõ quyền phải ghi cần gì, và chặn lệnh phát hành', () => {
  for (const n of bang) { assert.match(n.trangThai, /^(ro|thieu|chan)$/); assert.ok(n.tacGia && n.nguon && n.dieuKhoan, n.ten); if (n.trangThai !== 'ro') assert.ok(n.can, n.ten); }
  const r = spawnSync(process.execPath, ['scripts/kiem-tai-san.mjs', '--phat-hanh']);
  assert.equal(r.status, kiem().chuaRo.length ? 1 : 0);
});
