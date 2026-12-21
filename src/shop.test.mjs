import test from 'node:test';
import assert from 'node:assert/strict';
import { createTryOn } from '../site/shop/try-on.mjs';
import { catalog, listShop, dailyIds, quote, DAY } from '../site/shop-catalog.mjs';

const now = Date.parse('2026-12-16T00:00:00+07:00');
const neon = catalog.find(x => x.id === 'bo-neon-dem');
const deal = [neon.id];

test('30 món, 7 loại, mã riêng, không tăng chỉ số', () => {
  assert.equal(new Set(catalog.map(x => x.id)).size, 30);
  assert.equal(new Set(catalog.map(x => x.group)).size, 7);
  assert.deepEqual([0,1].map(t => listShop(t, []).length), [20,10]);
  for (const x of catalog) {
    assert.equal(x.buy, 3 * x.month);
    assert.equal(x.stats, undefined);
    assert.match(x.id, /^[a-z0-9-]+$/);
  }
});
test('90 ngày xoay vòng, mỗi món 15 lần, ngày mới lúc 0h Việt Nam', () => {
  const ids = [];
  for (let i = 0; i < 90; i++) {
    const at = now + i * DAY, daily = dailyIds(at);
    assert.equal(new Set(daily).size, 5);
    assert.deepEqual(dailyIds(at+DAY-1), daily);
    assert.ok(daily.every(id => !dailyIds(at-1).includes(id)));
    ids.push(...daily);
  }
  for (const x of catalog) assert.equal(ids.filter(id => id === x.id).length, 15);
});
test('đã sở hữu thì ẩn, hết hạn vẫn giữ tiền đã trả', () => {
  const inv = { [neon.id]: { permanent:true } };
  for (const tab of [0,2]) assert.ok(!listShop(tab, deal, inv).includes(neon));
  assert.equal(quote(neon,'buy',now,[],inv[neon.id]), null);
  assert.equal(quote(neon,'buy',now,[],{rentPaid:1000,expiresAt:now-9*DAY}).cost,2000);
});
test('giảm 20% hoặc 10%, không cộng dồn, giữ mức đã trả', () => {
  for (const days of [-8,-7,-1,0,3,4]) {
    const entry = {expiresAt:now+days*DAY};
    assert.equal(quote(neon,'month',now,[],entry).cost, days >= -7 && days <= 3 ? 900 : 1000);
    assert.equal(quote(neon,'month',now,deal,entry).cost,800);
    assert.equal(quote(neon,'month',now,[],entry).expiresAt,now+(30+Math.max(0,days))*DAY);
  }
  assert.equal(quote(neon,'buy',now,deal,{rentPaid:1000}).cost,1400);
});
test('chặn quá 60 ngày, đủ tiền thì chuyển vĩnh viễn', () => {
  assert.equal(quote(neon,'month',now,[],{expiresAt:now+30*DAY}).blocked,false);
  assert.equal(quote(neon,'month',now,[],{expiresAt:now+31*DAY}).blocked,true);
  const q=quote(neon,'week',now,[],{rentPaid:2940});
  assert.equal(q.cost,60);
  assert.equal(q.permanent,true);
  assert.equal(q.expiresAt,null);
  assert.throws(()=>quote(neon,'bad',now,[]));
});

test('Thử đồ giữ nhân vật ở sảnh và chỉ dùng Moon khi mã không hợp lệ', () => {
  for (const key of ['moon', 'truu', 'lyn', 'su', 'ian', 'kens', 'minh', 'lan', 'constructor']) {
    const image = { style: { setProperty(_, value) { this.offset = value; } } };
    createTryOn(image, key, key);
    const expected = key === 'constructor' ? 'moon' : key;
    assert.equal(image.src, '../full/' + expected + '.webp');
    assert.equal(image.alt, (key === 'constructor' ? 'Moon' : key) + ' thử trang phục');
    assert.match(image.style.offset, /^-\d+%$/);
  }
});
