// M4 (FIX-197): bộ QA giao diện còn đủ ma trận 12 màn × 7 cỡ, 6 bài Dink và trạng thái trận. Phần chụp thật chạy ở kiem-giao-dien.yml.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MAN, duPhong } from '../scripts/qa/chup.mjs';
test('đủ 16 màn, 6 bài Dink, 7 trạng thái trận', () => {
  const k = Object.keys(MAN);
  assert.equal(k.filter(x => !/^(dink|tran)-/.test(x)).length, 16);
  assert.equal(k.filter(x => x.startsWith('dink-')).length, 6); assert.equal(k.filter(x => x.startsWith('tran-')).length, 7);
});
test('mỗi ngoại lệ trỏ tới một màn, một cỡ và một loại lỗi có thật', () => {
  const { loi } = JSON.parse(readFileSync('docs/qa/ngoai-le-qa.json', 'utf8'));
  for (const [la, ds] of Object.entries(loi)) {
    const [man, co] = la.split(' '); assert.ok(MAN[man], la); assert.match(co, /^(320x640|390x844|430x932|768x1024|568x320|844x390|1366x768)$/);
    for (const x of ds) assert.match(x, /^(TRAN-NGANG|CHU-TRAN|CHU-CAT|CHU-NHO|CHU-DE|CHU-BI-CHE|CHAM-NHO|NUT-KHUAT) /, la + ': ' + x);
  }
});
test('chờ đủ phông của game rồi mới đo hay chụp; phông hỏng thì nêu tên', async () => {
  const ma = readFileSync('scripts/qa/chup.mjs', 'utf8'), i = ma.indexOf('noi.evaluate(duPhong)');
  assert.ok(i > 0 && i < ma.indexOf('if (m.truoc)') && i < ma.indexOf("if (co('anh')) await anh()") && i < ma.indexOf('noi.evaluate(doMan, m.goc)'));
  const cu = { document: globalThis.document, raf: globalThis.requestAnimationFrame }; let tai = 0;
  const phong = (family, ok) => ({ family, weight: '700', load: () => new Promise((x, l) => setTimeout(() => { tai++; ok ? x() : l(Error('404')); }, 20)) });
  try {
    globalThis.requestAnimationFrame = f => setTimeout(f, 0);
    globalThis.document = { fonts: Object.assign([phong('"Be Vietnam Pro"', true), phong('Exo 2', true)], { ready: Promise.resolve() }) };
    assert.deepEqual(await duPhong(), []); assert.equal(tai, 2, 'phải đợi tải xong cả hai');
    globalThis.document = { fonts: Object.assign([phong('"Be Vietnam Pro"', false)], { ready: Promise.resolve() }) };
    assert.deepEqual(await duPhong(), ['Be Vietnam Pro 700']);
  } finally { globalThis.document = cu.document; globalThis.requestAnimationFrame = cu.raf; }
});
test('hạn chờ bao gồm cả fonts.ready và khung hình sau khi tải', async () => {
  const treo = new Promise(() => {});
  const cu = { document: globalThis.document, raf: globalThis.requestAnimationFrame };
  try {
    globalThis.requestAnimationFrame = () => {};
    for (const fonts of [[{ load: () => treo }], Object.assign([], { ready: treo }), []]) {
      globalThis.document = { fonts };
      assert.deepEqual(await duPhong(10), ['quá 0.01 giây']);
    }
  } finally { globalThis.document = cu.document; globalThis.requestAnimationFrame = cu.raf; }
});
