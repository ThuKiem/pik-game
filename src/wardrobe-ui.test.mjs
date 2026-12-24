import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { kindOf, matches, STATES } from '../site/wardrobe-ui.mjs';
import { plain, itemName } from '../site/shop-art.mjs';

const own = { allowed: true, label: 'Vĩnh viễn' }, rent = { allowed: true, label: 'Còn 9 ngày' }, soon = { allowed: true, label: 'Còn 3 ngày' };
const exp = { allowed: false, label: 'Hết hạn' }, none = { allowed: false, label: 'Chưa có' };

test('Bộ lọc Tủ đồ: mỗi trạng thái vào đúng nhóm', () => {
  assert.deepEqual([own, rent, soon, exp, none].map(kindOf), ['own', 'rent', 'rent', 'exp', 'none']);
  const hit = f => [own, rent, soon, exp, none].map(s => matches(f, s, s === rent) ? 1 : 0).join('');
  assert.deepEqual(STATES.map(([k]) => [k, hit(k)]), [['all', '11100'], ['on', '01000'], ['rent', '01100'], ['soon', '00100'], ['own', '10000']]);
});
test('Tìm không dấu, kể cả chữ Đ', () => {
  assert.equal(plain('  Vợt Lá dừa '), 'vot la dua');
  assert.equal(plain('Giày Đế neon'), 'giay de neon');
  assert.equal(plain(null), '');
});
test('Mất mạng thì khóa thanh toán', () => {
  const shop = readFileSync(new URL('../site/shop/index.html', import.meta.url), 'utf8');
  assert.match(shop, /else if\(offline\)\{\s*buyBtn\.disabled=true/);
});
test('Tủ đồ và Cửa hàng dùng chung một tên món', () => {
  assert.equal(itemName({ id: 'bo-neon-dem', name: 'Bộ Neon đêm' }), 'Bộ Neon');
  assert.equal(itemName({ id: 'vot-dai-ngan-ha', name: 'Vợt Dải ngân hà' }), 'Vợt Ngân hà');
  assert.equal(itemName({ id: 'vot-la-dua', name: 'Vợt Lá dừa' }), 'Vợt Lá dừa');
  for (const f of ['../site/shop/index.html', '../site/wardrobe-ui.mjs']) assert.match(readFileSync(new URL(f, import.meta.url), 'utf8'), /import ?\{[^}]*itemName[^}]*\} from '\.{1,2}\/shop-art\.mjs'/);
});
