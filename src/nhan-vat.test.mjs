// U2, M2 (FIX-197): bảng nhân vật tách khỏi index.html, mã cũ và tên hiển thị khớp tài liệu.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CH, TRAIT } from '../site/nhan-vat.mjs';
test('giữ đủ 9 mã, tên đúng, tệp mô hình có thật', () => {
  assert.deepEqual(Object.fromEntries(Object.entries(CH).map(([k, v]) => [k, v.name])), { moon: 'Moon', truu: 'Trung', lyn: 'Hân', su: 'Su', ian: 'Lynh', kens: 'Hưng', minh: 'Minh', lan: 'Lan', camille: 'Camille' });
  assert.deepEqual(Object.keys(TRAIT).sort(), Object.keys(CH).sort());
  const doc = fs.readFileSync('docs/bang-ma-ten.md', 'utf8');
  for (const k in CH) { assert.ok(fs.existsSync('site/' + CH[k].file)); assert.ok(doc.includes(`| \`${k}\` | ${CH[k].name} | \`${CH[k].file}\` | ${TRAIT[k].spName} |`), k); }
});
test('mô tả chiêu đủ ngắn cho hai dòng', () => { for (const k in TRAIT) assert.ok(TRAIT[k].spDesc.length <= 68, k + ' ' + TRAIT[k].spDesc.length); });
