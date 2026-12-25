// Bộ quần áo World Tour, theo mùa và Cửa hàng có hai hình, hiện theo nhân vật (mau/trang-phuc/README.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { haiHinh, hinhMon, nhanVatNu } from '../site/shop-art.mjs';
import { quaTour } from '../site/do-tour.mjs';
import { catalog } from '../site/shop-catalog.mjs';
import { seasonCatalog } from '../site/do-mua.mjs';
import { CH } from '../site/nhan-vat.mjs';
const site = p => new URL('../site/' + p, import.meta.url);
test('mọi bộ World Tour, theo mùa và Cửa hàng có đủ hình nam, nữ', () => {
  for (const x of quaTour.filter(x => x.mac === 'bo')) assert.ok(haiHinh.has(x.id), x.id);
  for (const x of [...catalog, ...seasonCatalog].filter(x => x.group === 'Trang phục')) assert.ok(haiHinh.has(x.id), x.id);
  for (const id of haiHinh) for (const nguoi of Object.keys(CH)) assert.ok(existsSync(site(hinhMon(id, nguoi))), id + ' ' + nguoi);
  for (const f of readdirSync(site('items/o')).filter(f => f.endsWith('-nu.webp'))) assert.ok(haiHinh.has(f.slice(0, -8)) || f === 'ao-muc-nu.webp', f);
  for (const id of haiHinh) assert.notDeepEqual(readFileSync(site(hinhMon(id, 'lan'))), readFileSync(site(hinhMon(id, 'minh'))), id);
});
test('nhân vật nữ thấy bản nữ, nam và chỗ không có nhân vật thấy bản nam, món khác không đổi', () => {
  for (const k of nhanVatNu) assert.ok(CH[k], k);
  assert.equal(hinhMon('ao-tuyen-viet-nam', 'lan'), 'items/o/ao-tuyen-viet-nam-nu.webp');
  for (const k of ['minh', 'su', undefined]) assert.equal(hinhMon('ao-tuyen-viet-nam', k), 'items/o/ao-tuyen-viet-nam.webp');
  assert.equal(hinhMon('vot-vang', 'lan'), 'items/o/vot-vang.webp');
});
