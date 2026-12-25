// M4 (FIX-197): bộ QA giao diện còn đủ ma trận 12 màn × 7 cỡ, 6 bài Dink và trạng thái trận. Phần chụp thật chạy ở kiem-giao-dien.yml.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MAN } from '../scripts/qa/chup.mjs';
test('đủ 13 màn, 6 bài Dink, 7 trạng thái trận', () => {
  const k = Object.keys(MAN);
  assert.equal(k.filter(x => !/^(dink|tran)-/.test(x)).length, 13);
  assert.equal(k.filter(x => x.startsWith('dink-')).length, 6); assert.equal(k.filter(x => x.startsWith('tran-')).length, 7);
});
test('mỗi ngoại lệ trỏ tới một màn, một cỡ và một loại lỗi có thật', () => {
  const { loi } = JSON.parse(readFileSync('docs/qa/ngoai-le-qa.json', 'utf8'));
  for (const [la, ds] of Object.entries(loi)) {
    const [man, co] = la.split(' '); assert.ok(MAN[man], la); assert.match(co, /^(320x640|390x844|430x932|768x1024|568x320|844x390|1366x768)$/);
    for (const x of ds) assert.match(x, /^(TRAN-NGANG|CHU-TRAN|CHU-CAT|CHU-NHO|CHU-DE|CHU-BI-CHE|CHAM-NHO|NUT-KHUAT) /, la + ': ' + x);
  }
});
