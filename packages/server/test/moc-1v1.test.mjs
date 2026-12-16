// Giữ hành vi 1v1: 50 trận seed cố định phải ra đúng như mốc ghi trước khi thêm đánh đôi (v.94).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fingerprint } from './moc-1v1.mjs';

test('50 trận 1v1 seed cố định khớp mốc v.94', () => {
  const want = JSON.parse(readFileSync(new URL('./moc/moc-1v1.json', import.meta.url), 'utf8'));
  const got = fingerprint(want.length);
  for (let i = 0; i < want.length; i++) assert.deepEqual(got[i], want[i], `trận ${i + 1}`);
});
