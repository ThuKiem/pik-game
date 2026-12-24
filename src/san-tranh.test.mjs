// Nền tranh sân (site/san-tranh.mjs): khung camera phải trùng courtViews.back và NHIN trùng courtCenter trong index.html,
// tranh và mặt nạ có đủ tệp, vùng tranh phủ kín màn ở mức thu nhỏ hết cỡ, tỷ lệ ảnh đúng vùng.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { KHUNG, NHIN, BO_DAY } from '../site/san-tranh.mjs';

const site = new URL('../site/', import.meta.url);
const html = fs.readFileSync(new URL('index.html', site), 'utf8');

test('chỗ đứng camera của tranh trùng camera trong trận, đủ 4 góc', () => {
  const V = '\\[new V3\\(([^)]+)\\),new V3\\(([^)]+)\\)\\]';
  for (const goc of ['back', 'close', 'top', 'side']) {
    const m = html.match(new RegExp(' ' + goc + ':' + V));
    assert.deepEqual(m[1].split(',').map(Number), KHUNG[goc + '-ngang'].pos, goc);
    assert.deepEqual(m[2].split(',').map(Number), KHUNG[goc + '-doc'].pos, goc);
  }
  assert.deepEqual(html.match(/courtCenter=new V3\(([^)]+)\)/)[1].split(',').map(Number), NHIN);
});

test('tranh, mặt nạ có đủ tệp và đúng tỷ lệ vùng vẽ', () => {
  const webp = b => { // chỉ đọc cỡ ảnh VP8 (nén mất dữ liệu)
    assert.equal(b.toString('latin1', 12, 16), 'VP8 ');
    return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  };
  const goc = html.match(/const GOC_TRANH=\[([^\]]+)\]/)[1].match(/[a-z]+-[a-z]+/g);
  assert.deepEqual([...goc].sort(), Object.keys(KHUNG).sort());
  const san = [...html.match(/const TRANH_SAN=\{([^}]+)\}/)[1].matchAll(/(\w+):'([^']+)'/g)];
  assert.ok(san.length >= 2);
  for (const [, khoa, ten] of san) assert.ok(html.includes(`VEN.${khoa}=`) && fs.existsSync(new URL(`courts/${khoa}.jpg`, site)), khoa);
  for (const [, , ten] of san) for (const kieu of goc) {
    const src = `san/${ten}-${kieu}.webp`, mask = `san/${ten}-${kieu}-dong.png`;
    const [w, h] = webp(fs.readFileSync(new URL(src, site)));
    const [x0, y0, x1, y1] = KHUNG[kieu].vung;
    assert.ok(Math.abs(w / h / ((x1 - x0) / (y1 - y0)) - 1) < .004, src);
    const p = fs.readFileSync(new URL(mask, site));
    assert.ok(Math.abs(p.readUInt32BE(16) / p.readUInt32BE(20) / (w / h) - 1) < .01, mask);
  }
});

test('phần đáy tranh bỏ đi: đủ 7 sân World Tour ở góc Sau lưng ngang, tên khớp tệp', () => {
  for (const ten of ['ha-noi', 'singapore', 'tokyo', 'paris', 'da-nang', 'tp-hcm', 'new-york']) assert.ok(BO_DAY[`${ten}-back-ngang`] > 0, ten);
  for (const [ten, phan] of Object.entries(BO_DAY)) {
    assert.ok(fs.existsSync(new URL(`san/${ten}.webp`, site)), ten);
    assert.ok(phan > 0 && phan < .05, ten);
  }
});
