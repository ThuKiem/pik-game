// Kích đúp (chuột) hoặc chạm hai lần (điện thoại) vào thẻ vật phẩm ở Tủ đồ và Cửa hàng: chưa mặc thì mặc/thử, đang mặc thì gỡ.
// Dùng: node scripts/tu-do/kiem-kich-dup-the.mjs [thư mục chụp]
import assert from 'node:assert/strict';
import { launch, openGame, fakeServer } from './gia-lap.mjs';
const env = await launch(), out = process.argv[2];
try {
  for (const [size, uid, cham] of [[[1280, 720], 'dup-a', false], [[390, 844], 'dup-a', true], [[780, 360], 'dup-a', true], [[320, 568], null, true]]) {
    const may = fakeServer(); for (const id of ['bo-cipu', 'vot-la-dua', 'vet-lua']) may.give('dup-a', id);
    const t = await openGame(env, may, { uid, size, prefs: { me: 'lan' } }), p = t.page; p.setDefaultTimeout(9000);
    const cdp = await t.context.newCDPSession(p);
    if (cham) await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    // Bấm thật theo tọa độ, hai lần liền nhau tại một chỗ như ngón tay hay chuột.
    const bam = async (l, lan = 2) => {
      await l.scrollIntoViewIfNeeded(); const b = await l.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
      for (let i = 0; i < lan; i++) {
        if (cham) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
        else { await p.mouse.move(x, y); await p.mouse.down({ clickCount: i + 1 }); await p.mouse.up({ clickCount: i + 1 }); }
        await p.waitForTimeout(60);
      }
      await p.waitForTimeout(650);
    };
    await p.evaluate(() => { const { ITEMS, give } = window.__pik.items; for (const k of ['vot', 'giay', 'tay', 'vo', 'kinh']) give(ITEMS.filter(i => i.t === k && i.price !== 0).at(-1).id); document.querySelector('#hWal').click(); });
    await p.locator('.wd-grid').waitFor(); await p.waitForTimeout(900);
    const the = id => p.locator('#lkGrid .wd-grid [data-id=' + id + ']'), on = async id => (await the(id).getAttribute('aria-pressed')) === 'true';
    const hai = async (id, ten) => {
      const dau = await on(id);
      await bam(the(id)); assert.equal(await on(id), !dau, ten + ': kích đúp lần 1');
      await bam(the(id)); assert.equal(await on(id), dau, ten + ': kích đúp lần 2');
      await bam(the(id), 3); assert.equal(await on(id), !dau, ten + ': bấm ba lần liền'); await bam(the(id)); assert.equal(await on(id), dau, ten + ': trả lại');
      if (!dau) { await bam(the(id), 1); assert.ok(await on(id), ten + ': bấm một lần vẫn mặc'); }
    };
    const mon = await p.evaluate(() => Object.fromEntries(['vot', 'giay', 'tay', 'vo', 'kinh'].map(k => [k, window.__pik.items.ITEMS.filter(i => i.t === k && i.price !== 0).at(-1).id])));
    await p.locator('[data-f=o-vot]').click(); await p.waitForTimeout(700);
    await p.locator('#lkGrid [data-f=loai8]').selectOption('all'); await p.waitForTimeout(500);
    for (const [k, id] of Object.entries(mon)) if (k !== 'giay') await hai(id, k); // giày ở thẻ Trang phục, thử bên dưới
    await hai('bong-sang', 'bóng'); await hai('vot-go', 'vợt gỗ');
    if (uid) { await hai('vot-la-dua', 'vợt Cửa hàng'); await hai('vet-lua', 'vệt lửa'); }
    if (out) await p.screenshot({ path: `${out}/dup-tu-${size[0]}.png` });
    await p.locator('[data-f=o-ao]').click(); await p.waitForTimeout(700); await hai('bo-basic', 'Bộ Basic'); await p.locator('[data-f=o-giay]').click(); await p.waitForTimeout(700); await hai(mon.giay, 'giày'); await hai('giay-basic', 'giày trắng'); await p.locator('[data-f=o-ao]').click(); await p.waitForTimeout(700); if (uid) await hai('bo-cipu', 'bộ Cipu');
    await p.locator('#lkToShop').click(); const f = p.frameLocator('#shopPreview'); await f.locator('#grid .item').first().waitFor(); await p.waitForTimeout(900);
    const nhan = () => f.locator('#fitArt').getAttribute('aria-label'), hinh = () => f.locator('#fitArt').evaluate(c => c.toDataURL()), kho = () => p.evaluate(() => JSON.stringify(window.__pik.items.S8.equip)), truoc = await kho();
    for (const tab of [0, 1, 2]) {
      await f.locator('nav button').nth(tab).click(); await p.waitForTimeout(500);
      // Món không phải món đang chọn sẵn, có vẽ lên nhân vật.
      const i = f.locator('#grid .item[title]:not([aria-pressed=true])').first(), id = await i.getAttribute('data-id'), x = f.locator('#grid [data-id=' + id + ']');
      const ten = await p.evaluate(async id => { const m = await import('./shop-catalog.mjs'), a = await import('./shop-art.mjs'), i = m.catalog.find(i => i.id === id); return i && a.itemName(i); }, id);
      // Từ #305: bấm một lần là thử, kích đúp là gỡ và bỏ dấu chọn.
      await bam(x, 1); await p.waitForTimeout(500); const thu = await nhan(), thuHinh = await hinh(); if (ten) assert.ok(thu.includes(ten), `${id}: chưa thử (${thu})`);
      assert.equal(await x.getAttribute('aria-pressed'), 'true');
      await bam(x); await p.waitForTimeout(500); const go = await nhan(); if (ten) assert.ok(!go.includes(ten), `${id}: chưa gỡ (${go})`);
      assert.notEqual(await hinh(), thuHinh, id + ': kích đúp mà hình không đổi'); // so hình vẽ: tên món không phải lúc nào cũng nằm trong nhãn
      assert.equal(await x.getAttribute('aria-pressed'), 'false', 'gỡ xong còn dấu chọn');
      await bam(x, 1); assert.equal(await nhan(), thu, id + ': bấm một lần không thử lại');
      console.log('  cửa hàng', tab, id, ten || '(trang bị)');
    }
    assert.equal(await kho(), truoc, 'thử ở Cửa hàng làm đổi đồ thật');
    if (out) await p.screenshot({ path: `${out}/dup-shop-${size[0]}.png` });
    assert.deepEqual(t.errs, []); await t.context.close(); console.log(size.join('x'), cham ? 'chạm' : 'chuột', uid ? 'tài khoản' : 'khách', 'OK');
  }
  console.log('Kích đúp thẻ vật phẩm: OK');
} finally { await env.close(); }
