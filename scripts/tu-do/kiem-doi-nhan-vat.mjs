// Đổi nhân vật ngay trong Tủ đồ, Cửa hàng: vuốt trên màn cảm ứng, hai nút trên máy tính. Bấm nhân vật ngoài sảnh vào thẳng Tủ đồ. Thêm ANH=<thư mục> để lưu ảnh.
import assert from 'node:assert/strict';
import { launch, openGame, fakeServer, SIZES } from './gia-lap.mjs';
import { CH } from '../../site/nhan-vat.mjs';
const THU = Object.keys(CH), env = await launch(), anh = process.env.ANH;
const ma = p => p.evaluate(() => JSON.parse(localStorage.pik3d || '{}').me);
const cho = (f, k) => f.waitForFunction(k => { const c = document.querySelector('#lkArt,#fitArt'); return c?.dataset.ready === k && !c.getAnimations().length && !c.style.translate; }, k, { timeout: 15000 });
const sau = (k, h) => THU[(THU.indexOf(k) + h + THU.length) % THU.length];
async function mo(cham, [width, height]) {
  const g = await openGame(env, fakeServer(), { uid: null, prefs: { me: 'su' }, size: [width, height], may: cham ? { hasTouch: true, isMobile: true } : {} }); await g.page.waitForTimeout(500); return g;
}
// Vuốt thật bằng cảm ứng qua CDP; o: khung trong toạ độ cửa sổ
async function vuot(page, o, dx, dy = 0, tu = .5) {
  const c = await page.context().newCDPSession(page), x = o.x + o.width * tu, y = o.y + o.height * .45, gui = (type, i) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: x + dx * i, y: y + dy * i }] });
  await gui('touchStart', 0); for (let i = 1; i <= 8; i++) { await gui('touchMove', i / 8); await page.waitForTimeout(12); } await gui('touchEnd', 1);
}
try {
  for (const [cham, co] of [...SIZES.slice(0, 6).map(s => [true, s]), [false, [1366, 768]], [false, [1000, 700]]]) {
    const { page, errs } = await mo(cham, co), ten = co.join('x') + (cham ? ' cảm ứng' : ' chuột');
    // Sảnh: chạm giữa thân nhân vật vào Tủ đồ, bấm tên vẫn mở bảng chọn
    const b = await page.locator('#hBig').boundingBox();
    for (const f of [.2, .45, .7]) assert.ok(await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest('#hCharHit'), [b.x + b.width * .6, b.y + b.height * f]), ten + ' thân ' + f);
    await page.locator('#hMe').click(); assert.equal(await page.locator('#pick').isVisible(), true, ten + ' bảng chọn'); await page.goBack().catch(() => {}); await page.evaluate(() => document.querySelector('#pick').hidden || [...document.querySelectorAll('#pick button')].find(b => /quay lại/i.test(b.getAttribute('aria-label') || b.textContent))?.click()); await page.waitForTimeout(300);
    if (cham) await page.touchscreen.tap(b.x + b.width * .6, b.y + b.height * .45); else await page.mouse.click(b.x + b.width * .6, b.y + b.height * .45);
    await page.waitForSelector('#locker:not([hidden])', { timeout: 4000 }); let k = 'su'; await cho(page, k);
    const hero = page.locator('#locker .lk-hero'), o = await hero.boundingBox(), khac = async (h, t) => { k = sau(k, h); await cho(page, k); assert.equal(await ma(page), k, ten + ' ' + t); assert.equal(await page.locator('#locker .doi-nv-ten').textContent(), CH[k].name); };
    const nut = page.locator('#locker .doi-nv-nut');
    if (cham) {
      assert.ok((await nut.first().boundingBox()).width <= 2, ten + ' nút ẩn');
      await vuot(page, o, -110); await khac(1, 'vuốt trái'); await vuot(page, o, 110); await khac(-1, 'vuốt phải');
      const tab = () => page.locator('#lkTabs [aria-checked=true]').getAttribute('data-f'), t0 = await tab();
      await vuot(page, o, -100, 4, .93); await khac(1, 'vuốt từ ô đồ'); assert.equal(await tab(), t0, ten + ': vuốt trên ô không bấm ô');
      await vuot(page, o, 14); await vuot(page, o, 40, 90); await page.waitForTimeout(250); assert.equal(await ma(page), k, ten + ' vuốt ngắn, vuốt dọc không đổi');
      if (anh) { await vuot(page, o, -110); await khac(1, 'ảnh'); }
    } else {
      const n = await nut.first().boundingBox(); assert.ok(n.width >= 44 && n.height >= 44 && await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest('.doi-nv-nut'), [n.x + 22, n.y + 22]), ten + ' nút');
      await nut.last().click(); await khac(1, 'nút sau'); await nut.first().click(); await khac(-1, 'nút trước'); await nut.first().click(); await khac(-1, 'nút trước, vòng về cuối');
      for (let i = 0; i < 4; i++) { await nut.last().click(); k = sau(k, 1); } await cho(page, k); assert.equal(await ma(page), k, ten + ' bấm nhanh');
    }
    for (const the of ['do', 'tour', 'loi']) { await page.locator('[data-f=the-' + the + ']').click(); if (cham) await vuot(page, o, -110); else await nut.last().click(); await khac(1, 'thẻ ' + the); }
    await page.locator('[data-f=the-do]').click();
    assert.equal(await page.evaluate(k => [...document.querySelectorAll('#lkGrid [data-id]')].length > 3 && document.querySelector('#locker .lk-hero').innerHTML.includes('basic-' + k), k), true, ten + ' ô theo người mới');
    if (anh) await page.screenshot({ path: `${anh}/tu-${co[0]}-${cham ? 'c' : 'm'}.png` });
    // Cửa hàng: thử một món rồi đổi người, món thử giữ nguyên
    await page.locator('#lkToShop').click(); const f = await (await page.waitForSelector('#shopPreview')).contentFrame(); await f.waitForSelector('#grid .item'); await cho(f, k);
    await f.locator('#grid .item').first().click(); const thu = await f.locator('#grid .item[aria-pressed=true]').getAttribute('data-id'), s = await f.locator('.preview-stage').boundingBox();
    if (cham) await vuot(page, s, -90); else await f.locator('.doi-nv-nut').last().click(); k = sau(k, 1); await cho(f, k); assert.equal(await ma(page), k, ten + ' Cửa hàng');
    assert.equal(await f.locator('#grid .item[aria-pressed=true]').getAttribute('data-id'), thu, ten + ' giữ món thử');
    if (anh) await page.screenshot({ path: `${anh}/shop-${co[0]}-${cham ? 'c' : 'm'}.png` });
    await f.locator('#back').click(); await page.waitForSelector('#locker:not([hidden])'); await cho(page, k); await page.locator('#lkBack').click(); await page.waitForSelector('#home:not([hidden])');
    assert.equal(await page.locator('#hHero').textContent(), CH[k].name, ten + ' sảnh theo người mới');
    if (anh) await page.screenshot({ path: `${anh}/sanh-${co[0]}-${cham ? 'c' : 'm'}.png` });
    assert.deepEqual(errs, [], ten); console.log(ten, 'OK'); await page.context().close();
  }
} finally { await env.close(); }
