// Khung nhân vật ở Cửa hàng và Tủ đồ phải đứng yên: đổi món, đổi gói thuê, xác nhận, báo kết quả hay báo lỗi đều không làm khung
// co giãn; chữ và nút bên dưới không bị cắt. Dùng: PLAYWRIGHT=… CHROME=… node scripts/tu-do/kiem-khung-co-dinh.mjs
import assert from 'node:assert/strict';
import { launch, openGame, fakeServer, SIZES } from './gia-lap.mjs';
const env = await launch(), DAY = 864e5;
// Chạy trong trang Cửa hàng: chụp khung và tìm chữ bị cắt.
const chup = () => {
  const q = s => document.querySelector(s), r = q('.preview-stage').getBoundingClientRect(), hien = e => e && e.getClientRects().length > 0, cat = [];
  const note = q('.chu-mon'), text = q('#confirmText'), hop = note.parentNode.getBoundingClientRect();
  if (hien(note) && note.scrollHeight > note.clientHeight + 1) cat.push('chữ: ' + note.innerText);
  if (hien(text) && text.scrollHeight > parseFloat(getComputedStyle(note.parentNode).getPropertyValue('--chu')) + 1) cat.push('xác nhận: ' + text.innerText);
  for (const b of document.querySelectorAll('.shop-actions button')) if (hien(b)) { const k = b.getBoundingClientRect(); if (b.scrollHeight > b.clientHeight + 1 || b.scrollWidth > b.clientWidth + 1 || k.bottom > hop.bottom + 1) cat.push('nút: ' + b.innerText); }
  return { khung: [r.left, r.top, r.width, r.height].map(Math.round).join(), cat };
};
try {
  for (const size of [...SIZES, [412, 915], [1024, 768], [900, 1200]]) {
    const srv = fakeServer({ stars: 9000 }), uid = 'khung' + size.join('x'), het = t => ({ expiresAt: Date.now() + t * DAY, rentPaid: 250 });
    srv.give(uid, 'vot-la-dua', het(2.5)); srv.give(uid, 'vot-gach-bong', het(-1)); srv.give(uid, 'giay-de-neon', het(55)); srv.give(uid, 'vo-song', het(20)); srv.give(uid, 'bo-cipu');
    const { page, context, errs } = await openGame(env, srv, { uid, size }); page.setDefaultTimeout(8000);
    const td = new Set(), khungTd = async () => td.add(await page.locator('#locker .lk-hero').evaluate(e => { const r = e.getBoundingClientRect(); return [r.top, r.width, r.height].map(Math.round).join(); }));
    await page.evaluate(() => document.querySelector('#hWal').click()); await page.waitForTimeout(500);
    for (const t of ['mau', 'do', 'loi', 'do']) { await page.locator('[data-f=the-' + t + ']').click(); await page.waitForTimeout(150); await khungTd(); }
    await page.locator('.wd-grid [data-id=vo-song]').click(); await khungTd();
    await page.locator('#lkToShop').click();
    const s = page.frameLocator('#shopPreview'), body = s.locator('body'); await s.locator('#grid .item').first().waitFor(); await page.waitForTimeout(600);
    const kq = [];
    kq.push(...await body.evaluate((_, src) => { // mọi mục, mọi món, đủ ba gói
      const chup = eval(src), ra = [], bam = e => e.click();
      for (let t = 0; t < 4; t++) { bam(document.querySelectorAll('nav button')[t]);
        for (const id of [...document.querySelectorAll('#grid .item')].map(e => e.dataset.id)) { bam(document.querySelector('#grid [data-id="' + id + '"]'));
          for (let g = 0; g < 3; g++) { const b = document.querySelectorAll('.terms button')[g]; if (b && !b.disabled) bam(b); ra.push([id + '/' + g, chup()]); } } }
      return ra;
    }, chup.toString()));
    const ghi = async ten => kq.push([ten, await body.evaluate(chup)]), bam = async (tab, id, g) => { await s.locator('nav button', { hasText: tab }).click(); await s.locator('#grid [data-id=' + id + ']').click(); await s.locator('.terms button').nth(g).click(); };
    await bam('Trang phục', 'giay-gach-bong', 2); await s.locator('#buyBtn').click(); await s.locator('#confirmYes').waitFor(); await ghi('xác nhận');
    await s.locator('#confirmYes').click(); await s.locator('#status', { hasText: 'vĩnh viễn' }).waitFor(); await ghi('đã mua');
    await bam('Trang phục', 'bo-mua-nhiet-doi', 1); srv.drop = 1; await s.locator('#buyBtn').click(); await s.locator('#confirmYes').click(); await s.locator('#status.err').waitFor(); await ghi('mất phản hồi');
    await s.locator('#confirmNo').click().catch(() => {}); await s.locator('#buyBtn').click(); await s.locator('#confirmYes').waitFor(); await ghi('thử lại'); await s.locator('#confirmNo').click();
    srv.user(uid).stars = 10; await bam('Vật phẩm', 'vot-huong', 2); await s.locator('#buyBtn').click(); await s.locator('#confirmYes').click(); await s.locator('#status.err').waitFor(); await ghi('thiếu Sao');
    await s.locator('#q').fill('khong co mon nay'); await ghi('không thấy món'); await s.locator('#q').fill('');
    srv.down = true; await page.locator('#shopPreview').evaluate(e => { e.src = './shop/index.html?lai'; }); await s.locator('#status button').waitFor(); await ghi('mất mạng');
    const khung = new Set(kq.map(k => k[1].khung)), cat = kq.filter(k => k[1].cat.length).map(k => k[0] + ' → ' + k[1].cat.join('; '));
    assert.equal(td.size, 1, size + ' Tủ đồ ' + [...td]);
    assert.equal(khung.size, 1, size + ' Cửa hàng ' + JSON.stringify([...khung].map(k => [k, kq.find(x => x[1].khung === k)[0]])));
    assert.deepEqual([...new Set(cat)], [], size + ' chữ bị cắt');
    assert.deepEqual(errs, []); console.log(size.join('×'), 'khung', [...khung][0].split(',').slice(2).join('×'), kq.length + ' tình huống OK'); await context.close();
    // Khách chưa đăng nhập
    const k = await openGame(env, fakeServer(), { uid: null, size }); await k.page.evaluate(() => document.querySelector('#hShop').click());
    const ks = k.page.frameLocator('#shopPreview'); await ks.locator('#grid .item').first().waitFor(); await k.page.waitForTimeout(300); const g = await ks.locator('body').evaluate(chup);
    assert.deepEqual(g.cat, [], size + ' khách'); assert.equal(g.khung, [...khung][0], size + ' khách'); await k.context.close();
  }
} finally { await env.close(); }
