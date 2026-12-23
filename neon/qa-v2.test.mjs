// node --test neon/qa-v2.test.mjs — kiểm audit() bằng mock (không cần THREE/trình duyệt)
import test from 'node:test';
import assert from 'node:assert/strict';
import { audit, compareContacts, within, TOL_M, STROKES } from './qa-v2.mjs';

function node() {
  return { parent: null, children: [],
    add(o) { if (o.parent && o.parent !== this) o.parent.remove(o); o.parent = this; if (!this.children.includes(o)) this.children.push(o); return this; },
    remove(o) { this.children = this.children.filter(x => x !== o); if (o.parent === this) o.parent = null; return this; } };
}

function mockEnv({ offset = 0, cm = false, asyncEnable = false, leak = false, drawExtra = 2, drop } = {}) {
  const CH = { moon: { name: 'Moon', h: 1.62 }, truu: { name: 'Trung', h: 1.75 }, lyn: { name: 'Hân', h: 1.38 }, su: { name: 'Su', h: 1.16 },
    ian: { name: 'Lynh', h: 1.60 }, kens: { name: 'Hưng', h: 1.70 }, minh: { name: 'Minh', h: 1.72 }, lan: { name: 'Lan', h: 1.64 } };
  const scene = node(), chars = {};
  const loadCharacter = async k => (chars[k] ??= { key: k, wrap: node(), padG: {}, neon: false,
    meshes: [{ uuid: 'm-' + k, material: { uuid: 'mat-' + k }, visible: true }], outlines: [{ uuid: 'o-' + k, visible: true }] });
  const makeAthlete = () => { const holder = node(); scene.add(holder); return { holder, root: {}, contact: {}, C: null, mixer: { stopAllAction() {}, uncacheRoot() {} } }; };
  const measure = A => {
    const c = A.C, s = cm ? 100 : 1;
    STROKES.forEach((n, i) => { if (n === drop) return; const o = c.neon ? offset : 0; A.contact[n] = { p: { x: (.3 + i * .01 + o) * s, y: CH[c.key].h * .6 * s, z: .2 * s } }; });
  };
  let leaks = 0;
  const enable = (c, on) => { c.neon = on; if (leak && !on) c.meshes[0].material = { uuid: 'leaked-' + ++leaks }; return asyncEnable ? Promise.resolve() : undefined; };
  const draw = async c => ({ calls: 10 + (c.neon ? drawExtra : 0), triangles: 5000 + (c.neon ? drawExtra * 100 : 0) });
  const sha = s => { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) | 0; return (h >>> 0).toString(16); };
  return { CH, loadCharacter, makeAthlete, measure, scene, enable, renderer: { info: { memory: { geometries: 1, textures: 1 } } }, draw, sha, chars };
}

test('within: ngưỡng 2 mm, 3 mm phải trượt', () => {
  assert.equal(TOL_M, 0.002);
  assert.equal(within(0.002), true);
  assert.equal(within(0.0019), true);
  assert.equal(within(0.0021), false);
  assert.equal(within(0.003), false);
  assert.equal(within(NaN), false);
});

test('compareContacts: lệch 3 mm => fail, mm đúng', () => {
  const a = {}, b = {};
  for (const n of STROKES) { a[n] = { x: 1, y: 1, z: 1 }; b[n] = { x: 1.003, y: 1, z: 1 }; }
  const r = compareContacts(a, b);
  assert.equal(r.pass, false);
  assert.ok(Math.abs(r.maxDevMm - 3) < 1e-6);
});

test('audit: lệch 0.003 m (3 mm) khi bật neon => pass=false', async () => {
  const r = await audit(mockEnv({ offset: 0.003 }));
  assert.equal(r.pass, false);
  assert.ok(Math.abs(r.neon.moon.maxDevMm - 3) < 1e-6);
  assert.equal(r.neon.moon.pass, false);
  assert.equal(r.neon.su.pass, false);
  assert.ok(r.errors.some(e => e.includes('moon')));
});

test('audit: lệch 1.5 mm và đúng 2 mm => pass', async () => {
  for (const offset of [0.0015, 0.002]) {
    const r = await audit(mockEnv({ offset }));
    assert.deepEqual(r.errors, [], `offset ${offset}`);
    assert.equal(r.pass, true, `offset ${offset}`);
  }
});

test('audit: kết quả đầy đủ, JSON được, dọn holder, trả wrap, không đụng cache', async () => {
  const env = mockEnv();
  const r = await audit(env);
  assert.equal(r.pass, true);
  assert.equal(Object.keys(r.baseline).length, 8);
  for (const k in r.baseline) assert.equal(Object.keys(r.baseline[k].contacts).length, 6);
  assert.equal(r.neon.moon.cycles.length, 3);
  assert.deepEqual(r.neon.moon.draw.delta, { calls: 2, triangles: 200 });
  assert.equal(r.neon.moon.table.length, 6);
  assert.equal(env.scene.children.length, 0);
  for (const c of Object.values(env.chars)) { assert.equal(c.wrap.parent, null); assert.equal(c.neon, false); }
  assert.equal(Object.keys(env.chars).length, 8);
  assert.doesNotThrow(() => JSON.parse(JSON.stringify(r)));
});

test('audit: trả wrap về cha cũ (nhân vật đang dùng trong trận)', async () => {
  const env = mockEnv(), live = node();
  live.add((await env.loadCharacter('moon')).wrap);
  await audit(env);
  assert.equal(env.chars.moon.wrap.parent, live);
});

test('audit: báo lỗi khi thiếu tham số', async () => {
  const { draw, sha, ...rest } = mockEnv();
  const r = await audit(rest);
  assert.equal(r.pass, false);
  assert.ok(r.errors[0].includes('draw') && r.errors[0].includes('sha'));
});

test('audit: p nhân 100 (cm) => lỗi đơn vị', async () => {
  const r = await audit(mockEnv({ cm: true }));
  assert.equal(r.pass, false);
  assert.ok(r.errors.some(e => e.includes('mét')));
});

test('audit: enable bất đồng bộ, rò vật liệu, thiếu cú => lỗi', async () => {
  for (const o of [{ asyncEnable: true }, { leak: true }, { drop: 'dink' }]) {
    const r = await audit(mockEnv(o));
    assert.equal(r.pass, false, JSON.stringify(o));
  }
});

test('audit: neon không đổi draw => cảnh báo nhưng vẫn pass', async () => {
  const r = await audit(mockEnv({ drawExtra: 0 }));
  assert.equal(r.pass, true);
  assert.ok(r.warnings.some(w => w.includes('draw')));
});
