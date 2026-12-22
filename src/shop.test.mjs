import test from 'node:test';
import assert from 'node:assert/strict';
import { tintPixels, paintOutfit } from '../site/outfit.mjs';
import { createTryOn } from '../site/shop/try-on.mjs';
import { catalog, info, rarities, listShop, dailyIds, quote, DAY } from '../site/shop-catalog.mjs';

const now = Date.parse('2026-12-16T00:00:00+07:00');
const neon = catalog.find(x => x.id === 'bo-neon-dem');
const deal = [neon.id];

test('69 món, 6 tab, mã riêng, 4 độ hiếm, không tăng chỉ số', () => {
  assert.equal(new Set(catalog.map(x => x.id)).size, 69);
  assert.notEqual(catalog.length % 7, 0);
  assert.deepEqual([0,1,2,3,4,5].map(t => listShop(t, []).length), [12,12,8,13,14,10]);
  for (const x of catalog) {
    assert.equal(x.buy, 3 * x.month);
    assert.equal(x.stats, undefined);
    assert.match(x.id, /^[a-z0-9-]+$/);
    assert.deepEqual(Object.keys(x), ['id','name','tab','group','week','month','buy']);
    assert.ok(Object.hasOwn(rarities, info[x.id].rarity));
    assert.ok(info[x.id].desc.length > 5);
  }
});
test('30 món cũ giữ mã, tên, thứ tự và giá', () => {
  const old = catalog.slice(0, 30);
  assert.equal(old.filter(x => info[x.id].isNew).length, 0);
  assert.deepEqual(old.slice(0, 6).map(x => [x.id, x.week, x.month]), [
    ['bo-san-co-co-dien',350,1000],['bo-neon-dem',350,1000],['bo-pho-den-long',350,1000],
    ['bo-cipu',350,1000],['bo-retro-80',350,1000],['bo-mua-nhiet-doi',350,1000]]);
  assert.equal(old[29].id, 'sticker-cau-cua-mieng-san-pickleball');
  assert.equal(catalog.slice(30).every(x => info[x.id].isNew), true);
});
test('Mỗi món có ô ảnh trong tấm ảnh của tab', async () => {
  const { readFileSync } = await import('node:fs');
  for (let t = 0; t < 6; t++) {
    const webp = readFileSync(new URL('../site/shop/mon-' + t + '.webp', import.meta.url));
    assert.equal(webp.toString('ascii', 8, 12), 'WEBP');
    const w = 1 + (webp.readUIntLE(24, 3)), h = 1 + (webp.readUIntLE(27, 3));
    assert.equal(w, 1024);
    assert.equal(h, 256 * Math.ceil(listShop(t, []).length / 4));
  }
});
test('Xoay vòng ưu đãi: 5 món khác nhau mỗi ngày, đủ một vòng thì mỗi món 5 lần, ngày mới lúc 0h Việt Nam', () => {
  const ids = [];
  for (let i = 0; i < catalog.length; i++) {
    const at = now + i * DAY, daily = dailyIds(at);
    assert.equal(new Set(daily).size, 5);
    assert.deepEqual(dailyIds(at+DAY-1), daily);
    assert.ok(daily.every(id => !dailyIds(at-1).includes(id)));
    ids.push(...daily);
  }
  for (const x of catalog) assert.equal(ids.filter(id => id === x.id).length, 5);
});
test('đã sở hữu thì ẩn, hết hạn vẫn giữ tiền đã trả', () => {
  const inv = { [neon.id]: { permanent:true } };
  for (const tab of [0,'deal']) assert.ok(!listShop(tab, deal, inv).includes(neon));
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

test('Đổi màu đúng vùng, giữ nguyên nền, vùng không chọn và độ trong suốt', () => {
  const pixel = [12, 34, 56, 200];
  const data = new Uint8ClampedArray([...pixel, ...pixel, ...pixel, ...pixel, 12, 34, 56, 0]);
  const mask = [0,255,128,255, 85,255,128,255, 170,255,128,255, 255,255,128,255, 85,255,128,255];
  tintPixels(data, mask, ['#2468ac', null, '#ff0022']);
  assert.deepEqual([...data], [...pixel, 36,104,172,200, ...pixel, 255,0,34,200, 12,34,56,0]);
});

test('Giữ nếp sáng tối, viền bán trong và không tô nếu mặt nạ sai cỡ', () => {
  const data = new Uint8ClampedArray(16).fill(255);
  tintPixels(data, [85,255,64,255, 85,255,128,255, 85,255,192,255, 85,128,128,255], ['#808080']);
  assert.ok(data[0] < data[4] && data[4] < data[8]);
  assert.equal(data[12], 191);
  const art = { naturalWidth: 552, naturalHeight: 1280, src: 'minh.webp' };
  assert.equal(paintOutfit(art, {...art,naturalHeight:1200}, []), art.src);
});
