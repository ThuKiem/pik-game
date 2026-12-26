// Kính có sẵn (kinh-basic): mỗi nhân vật một kiểu, đủ ở ô trang bị, tranh nhân vật và trong trận.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { CH } from '../site/nhan-vat.mjs';
import { deo } from '../site/portrait-deo.mjs';
const site = f => new URL('../site/' + f, import.meta.url), doc = f => readFileSync(site(f)), bam = b => createHash('md5').update(b).digest('hex');
const MOI = Object.getOwnPropertyNames(CH).filter(k => k !== 'camille-ck'), LO = MOI.filter(k => !CH[k].an); // camille-ck: Camille mặc đầm mận chín, chỉ làm đối thủ, không có Tủ đồ
const glb = k => { const b = doc(existsSync(site(`an/kinh-${k}.glb`)) ? `an/kinh-${k}.glb` : `kinh-${k}.glb`), n = b.readUInt32LE(12); return { g: JSON.parse(b.subarray(20, 20 + n)), bin: b.subarray(28 + n) }; };

test('mỗi nhân vật có hình ô riêng, chín người đang chọn được không ai trùng ai', () => {
  for (const k of MOI) assert.ok(existsSync(site(`items/o/kinh-basic-${k}.webp`)), k);
  assert.ok(LO.length >= 9); assert.equal(new Set(LO.map(k => bam(doc(`items/o/kinh-basic-${k}.webp`)))).size, LO.length);
  assert.ok(existsSync(site('items/o/kinh-basic.webp')));
  assert.match(doc('index.html').toString(), /artMon=id=>id==='mu-basic'\|\|id==='kinh-basic'\?id\+'-'\+pick\.me:id/);
});
test('tranh nhân vật có chỗ đặt kính', () => { for (const k of MOI) assert.ok(deo[k]['kinh-basic']?.length, k); });
test('trong trận: kính có sẵn có mắt kính trong, đủ nhẹ', () => {
  for (const k of MOI) {
    const { g, bin } = glb(k), m = g.meshes.find(m => m.name === 'kinh-basic'); assert.ok(m, k);
    assert.ok(g.accessors[m.primitives[0].indices].count / 3 < 2800, k);
    const v = g.bufferViews[g.images[0].bufferView], w = bin.subarray(v.byteOffset, v.byteOffset + v.byteLength);
    assert.equal(w.toString('latin1', 12, 16), 'VP8X', k); assert.ok(w[20] & 0x10, k + ': ảnh phải có kênh trong suốt');
  }
});
