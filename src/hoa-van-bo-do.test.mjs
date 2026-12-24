// Hoa văn 12 bộ đồ canh theo chiều cao cả người. Nhân vật có đầu là lưới riêng (Lan, Su, Lynh) phải ra đúng chiều cao như người liền một lưới.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../site/neon-v2.mjs', import.meta.url), 'utf8');
const than = src.match(/export function bindHeight\(c\)\{[\s\S]*?\n\}/)[0].replace('export ', '');
const bindHeight = new Function(than + ';return bindHeight')();
const luoi = y => ({ geometry: { boundingBox: null, computeBoundingBox() { this.boundingBox = { max: { y } }; } } });

function caoNhat(tep) { // đỉnh cao nhất từng lưới trong tệp GLB
  const b = readFileSync(new URL('../site/' + tep, import.meta.url)), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
  return j.meshes.flatMap(m => m.primitives.map(p => j.accessors[p.attributes.POSITION].max[1]));
}

test('chiều cao canh hoa văn tính cả lưới đầu', () => {
  assert.equal(bindHeight({ meshes: [luoi(.8145), luoi(.981)] }), .981);
  assert.equal(bindHeight({ meshes: [luoi(.979)] }), .979);
});

test('Lan và Su: chiều cao cả người giữ như bản trước khi thay đầu, thân riêng thì thấp hơn hẳn', () => {
  for (const tep of ['lan.glb', 'su.glb']) {
    const y = caoNhat(tep); assert.equal(y.length, 2, tep);
    const h = bindHeight({ meshes: y.map(luoi) });
    assert.ok(Math.abs(h - .98) < .003, `${tep} ${h}`); assert.ok(y[0] < .83, `${tep} thân ${y[0]}`);
  }
});

test('Lynh: đầu nhiều đỉnh hơn thân, bộ đồ vẫn mặc vào thân', () => {
  const b = readFileSync(new URL('../site/ian.glb', import.meta.url)), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
  const m = src.match(/export const bodyOf=(.*?);\n/)[1], bodyOf = new Function('return ' + m)();
  const luoi = j.meshes[0].primitives.map(p => ({ ten: j.materials[p.material].name, userData: { pbr: { name: j.materials[p.material].name } }, geometry: { attributes: { position: { count: j.accessors[p.attributes.POSITION].count } } } }));
  assert.deepEqual(luoi.map(x => x.ten), ['than', 'dau']); assert.ok(luoi[1].geometry.attributes.position.count > luoi[0].geometry.attributes.position.count);
  assert.equal(bodyOf({ meshes: luoi }).ten, 'than'); assert.equal(bodyOf({ meshes: [...luoi].reverse() }).ten, 'than');
});

test('bộ đồ dùng chiều cao cả người và không đụng viền riêng của đầu', () => {
  assert.match(src, /const height=bindHeight\(c\);/);
  assert.match(src, /for\(const edge of c\.outlines\)\{\s*if\(edge\.geometry\.attributes\._vien\)continue;/);
});
