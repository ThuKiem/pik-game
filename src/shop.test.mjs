import test from 'node:test';
import assert from 'node:assert/strict';
import { tintPixels, paintOutfit } from '../site/outfit.mjs';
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
  for (const key of ['moon', 'truu', 'lyn', 'su', 'ian', 'kens', 'minh', 'lan', 'camille', 'mrpick', 'constructor']) {
    const image = { style: { setProperty(_, value) { this.offset = value; } } };
    createTryOn(image, key, key);
    const expected = key === 'constructor' ? 'moon' : key;
    assert.equal(image.src, (key === 'mrpick' ? '../an/full/' : '../full/') + expected + '.webp');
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

test('Giá 20 món Trang bị: cùng hệ với danh mục, vợt và giày 2 điểm bằng giá món 1% + 1%, SQL khớp',async()=>{
 const {gearCatalog}=await import('../site/gia-trang-bi.mjs'),{catalog}=await import('../site/shop-catalog.mjs'),{readFileSync}=await import('node:fs');
 const sql=readFileSync(new URL('../supabase/migrations/20261224150000_gia_trang_bi.sql',import.meta.url),'utf8'),html=readFileSync(new URL('../site/index.html',import.meta.url),'utf8');
 assert.equal(new Set(gearCatalog.map(i=>i.id)).size,20);
 for(const i of gearCatalog){
  assert.ok(!catalog.some(x=>x.id===i.id));assert.equal(i.buy,i.month*3);assert.ok(i.week*4>i.month&&i.week>=100);
  assert.ok(sql.includes(`('${i.id}', '${i.name}', '${i.group}', 0, null, ${i.week}, ${i.month}, ${i.buy})`),i.id);
 }
 const gia=id=>{const {week,month,buy}=[...catalog,...gearCatalog].find(i=>i.id===id);return [week,month,buy]};
 assert.deepEqual(gia('vot-carbon'),gia('vot-la-dua'));assert.deepEqual(gia('giay-bam'),gia('giay-de-neon'));
 for(const id of ['vot-song','vot-carbon','vot-huong','vot-sam','vot-nham','giay-bam','bang-tran','bang-tay'])assert.ok(new RegExp(`\\{id:'${id}'[^}]*\\}`).test(html)&&!new RegExp(`\\{id:'${id}',[^\\n]*price:`).test(html),id);
});
