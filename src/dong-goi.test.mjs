// H4, D5 (FIX-197): gói ứng dụng bỏ đúng tệp thừa, không bỏ nhầm tệp game còn gọi.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chia } from '../scripts/dong-goi.mjs';
const { giu, bo } = chia(), co = new Set(giu);
test('giữ đủ Cửa hàng, thử đồ, tám nhân vật, danh sách offline', () => {
  for (const f of ['index.html', 'tai-nguyen.json', 'shop/index.html', 'shop/try-on.mjs', 'items/o/bo-cipu.webp', 'items/o/vot-carbon.webp', 'shop/04-hieu-ung.png', 'shop-api.mjs', 'shop-catalog.mjs', 'rewards/index.html',
    'ian.glb', 'moon.glb', 'truu.glb', 'lyn.glb', 'su.glb', 'kens.glb', 'minh.glb', 'lan.glb']) assert.ok(co.has(f), f);
  for (const [f] of JSON.parse(fs.readFileSync('site/tai-nguyen.json', 'utf8')).tep) assert.ok(f === './' || co.has(f), 'gói thiếu tệp offline ' + f);
});
test('không trang nào còn trong gói gọi tới tệp đã bỏ', () => {
  const ma = giu.filter(f => /\.(html|mjs|js|css)$/.test(f) && !f.startsWith('lib/')).map(f => [f, fs.readFileSync('site/' + f, 'utf8')]);
  for (const { f } of bo) for (const [n, s] of ma) if (!/^(_|sw|do-may|lib)/.test(f)) assert.ok(!s.includes(f), n + ' còn gọi ' + f);
  // hai tệp này chỉ được gọi trong nhánh không chạy ở ứng dụng
  assert.match(ma.find(x => x[0] === 'cai-game.js')[1], /PIK_APP/); assert.match(ma.find(x => x[0] === 'index.html')[1], /\[\?&\]do=1/);
});
