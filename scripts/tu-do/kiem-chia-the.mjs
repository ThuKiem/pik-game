// Cách chia món (Trung 25/12/2026): Trang phục gồm quần áo, giày, mũ; Vật phẩm gồm vợt, bóng, băng tay (cả băng cẳng tay), vớ, kính.
// Phải giống nhau ở Tủ đồ, ô bên nhân vật, Cửa hàng và bộ lọc quà World Tour. Mục New của Cửa hàng trộn mọi loại và món của nó không lặp ở mục khác.
// Dùng: node scripts/tu-do/kiem-chia-the.mjs [thư mục chụp]
import assert from 'node:assert/strict';
import { launch, openGame, fakeServer } from './gia-lap.mjs'; import { wtr } from './do-du.mjs';
const env = await launch(), out = process.argv[2], MA_CU = ['mu-song-bien', 'mu-hoang-hon', 'khan-ngoc-bich'], // vớ, kính, khăn tay World Tour mang mã cũ
  TP = { test: id => /^(bo|ao|giay|mu)-/.test(id) && !MA_CU.includes(id) }, VP = { test: id => /^(vot|bong|vet|bang|vo|kinh)-/.test(id) || MA_CU.includes(id) };
const CO = ['bo-cipu', 'vot-la-dua', 'giay-may-trang', 'giay-bam', 'vet-lua', 'bang-tran', 'bang-tay', 'vot-carbon', 'vo-song', 'kinh-song', 'bong-dua-hau', 'bo-giang-sinh', 'vot-keo-gay'];
try {
  for (const size of [[390, 844], [844, 390], [320, 568], [1366, 768]]) {
    const m = fakeServer(); for (const id of CO) m.give('u', id);
    const t = await openGame(env, m, { uid: 'u', size, prefs: { me: 'truu' }, seed: { 'pik_wtr_v1:u:u': wtr } }), p = t.page, n = size.join('x'); p.setDefaultTimeout(9000);
    const the = async ten => { await p.locator('#lkTabs button', { hasText: ten }).click(); await p.waitForTimeout(700); }, ma = () => p.locator('#lkGrid .wd-grid [data-id]').evaluateAll(a => a.map(b => b.dataset.id)), o = f => p.locator(`#locker .lk-o [data-f=o-${f}]`), dangThe = () => p.locator('#lkTabs [aria-checked=true]').innerText();
    await p.evaluate(() => document.querySelector('#hWal').click()); await p.locator('.wd-grid').waitFor(); await p.waitForTimeout(900);
    // Tủ đồ, thẻ Trang phục
    const tp = await ma(); for (const id of ['bo-basic', 'giay-basic', 'mu-basic', 'bo-cipu', 'giay-may-trang', 'giay-bam', 'bo-giang-sinh']) assert.ok(tp.includes(id), n + ' Trang phục thiếu ' + id);
    assert.deepEqual(tp.filter(id => VP.test(id)), [], n + ' Trang phục còn món của Vật phẩm'); assert.equal(new Set(tp).size, tp.length, 'thẻ trùng');
    if (out) await p.screenshot({ path: `${out}/tp-${size[0]}.png` });
    const loaiTP = await p.locator('.wd [data-f=slot] option').allInnerTexts(); assert.deepEqual(loaiTP.slice(0, 4).map(x => x.replace(' ✓', '')), ['Tất cả', 'Quần áo', 'Giày', 'Mũ']); assert.ok(!loaiTP.some(x => /Vợt|^Bóng/.test(x)), loaiTP.join());
    // Giày vốn có và giày Cửa hàng dùng chung một ô
    const eq = () => p.evaluate(() => { const e = window.__pik.items.S8.equip; return [e.giay || null, e.cosmetics?.byCharacter?.truu?.giay || null]; }), bam = async id => { await p.locator(`#lkGrid .wd-grid [data-id="${id}"]`).click(); await p.waitForTimeout(500); }, on = id => p.locator(`#lkGrid .wd-grid [data-id="${id}"]`).getAttribute('aria-pressed');
    await o('giay').click(); await p.waitForTimeout(500); assert.equal(await dangThe(), 'Trang phục'); assert.equal(await p.locator('.wd [data-f=slot]').inputValue(), 'giay');
    await bam('giay-bam'); assert.deepEqual(await eq(), ['giay-bam', null]); assert.match(await o('giay').getAttribute('title'), /Giày bám sân/); assert.equal(await on('giay-bam'), 'true');
    await bam('giay-may-trang'); assert.deepEqual(await eq(), ['giay-bam', 'giay-may-trang']); assert.match(await o('giay').getAttribute('title'), /Mây trắng/); assert.equal(await on('giay-bam'), 'false');
    await bam('giay-basic'); assert.deepEqual(await eq(), ['giay-basic', null]); await bam('giay-basic'); assert.deepEqual(await eq(), [null, null]);
    // Tủ đồ, thẻ Vật phẩm
    await the('Vật phẩm'); const vp = await ma(); for (const id of ['vot-go', 'bong-sang', 'bang-basic', 'vo-basic', 'kinh-basic', 'vot-la-dua', 'vot-carbon', 'vet-lua', 'bang-tran', 'bang-tay', 'vo-song', 'kinh-song', 'bong-dua-hau', 'vot-keo-gay']) assert.ok(vp.includes(id), n + ' Vật phẩm thiếu ' + id + ' | ' + vp);
    assert.deepEqual(vp.filter(id => TP.test(id)), [], n + ' Vật phẩm còn quần áo, giày, mũ');
    assert.deepEqual((await p.locator('[data-f=loai8] option').allInnerTexts()).map(x => x.replace(' ✓', '')), ['Tất cả', 'Vợt', 'Bóng', 'Băng tay', 'Vớ', 'Kính']); if (out) await p.screenshot({ path: `${out}/vp-${size[0]}.png` });
    for (const [f, ten] of [['ao', 'Trang phục'], ['mu', 'Trang phục'], ['giay', 'Trang phục'], ['vot', 'Vật phẩm'], ['bong', 'Vật phẩm'], ['tay', 'Vật phẩm'], ['vo', 'Vật phẩm'], ['kinh', 'Vật phẩm']]) { await o(f).click(); await p.waitForTimeout(350); assert.equal(await dangThe(), ten, n + ' ô ' + f); }
    // Quả bóng tặng theo mùa đeo được và nhường chỗ khi chọn lại bóng có sẵn
    await o('bong').click(); await p.waitForTimeout(300); await bam('bong-dua-hau'); assert.match(await o('bong').getAttribute('title'), /Dưa Hấu/); await bam('bong-sang'); assert.match(await o('bong').getAttribute('title'), /Bóng phát sáng/);
    // Quà World Tour
    await the('World Tour'); const loc = p.locator('[data-f=nhomt]'); assert.deepEqual(await loc.locator('option').allInnerTexts(), ['Tất cả', 'Bộ vô địch', 'Trang phục', 'Vật phẩm', 'Khung ảnh', 'Sưu tập']);
    const mac = ds => p.evaluate(async ds => { const { quaTour } = await import('/do-tour.mjs'), { VOT_DB } = await import('/vot-dac-biet.mjs'); return [...new Set(ds.map(id => [...quaTour, ...VOT_DB].find(x => x.id === id).mac))].sort(); }, ds);
    await loc.selectOption('bo'); await p.waitForTimeout(400); assert.deepEqual(await mac(await ma()), ['bo', 'giay', 'mu']); await loc.selectOption('vp'); await p.waitForTimeout(400); assert.deepEqual((await mac(await ma())).filter(Boolean), ['bong', 'kinh', 'tay', 'vo', 'vot']);
    // Cửa hàng
    await p.locator('#lkToShop').click(); const f = p.frameLocator('#shopPreview'); await f.locator('#grid .item').first().waitFor(); await p.waitForTimeout(900);
    const muc = f.locator('nav button'), ten = await muc.allInnerTexts(), ids = async () => f.locator('#grid .item[data-id]').evaluateAll(a => a.map(b => b.dataset.id)), mo = async x => { await muc.filter({ hasText: x }).click(); await p.waitForTimeout(500); };
    assert.deepEqual(ten.filter(x => x !== 'New'), ['Trang phục', 'Vật phẩm', 'Hiệu ứng', 'Giảm giá']); assert.equal(ten[0], 'New');
    await mo('New'); const moi = await ids(); assert.ok(moi.length); if (out) await p.screenshot({ path: `${out}/sn-${size[0]}.png` });
    await mo('Trang phục'); const stp = await ids(); assert.ok(stp.some(i => i.startsWith('giay-')) && stp.every(i => TP.test(i)), n + ' ' + stp); assert.deepEqual((await f.locator('#kindSel option').allInnerTexts()).slice(1), ['Quần áo', 'Giày']); if (out) await p.screenshot({ path: `${out}/stp-${size[0]}.png` });
    await mo('Vật phẩm'); const svp = await ids(); assert.ok(svp.length && svp.every(i => VP.test(i)), n + ' ' + svp); if (out) await p.screenshot({ path: `${out}/svp-${size[0]}.png` });
    assert.deepEqual(moi.filter(i => stp.includes(i) || svp.includes(i)), [], 'món New lặp ở mục khác');
    assert.deepEqual(t.errs, []); await t.context.close(); console.log(n, 'New', moi.length, 'Trang phục', stp.length, 'Vật phẩm', svp.length, 'OK');
  }
  // Khách: vẫn có giày, mũ mặc định ở Trang phục, vào Cửa hàng thấy New trộn đủ loại
  const t = await openGame(env, fakeServer(), { uid: null, size: [390, 844], prefs: { me: 'lyn' } }), p = t.page; await p.evaluate(() => document.querySelector('#hWal').click()); await p.locator('.wd-grid').waitFor(); await p.waitForTimeout(900);
  assert.deepEqual(await p.locator('#lkGrid .wd-grid [data-id]').evaluateAll(a => a.map(b => b.dataset.id)), ['bo-basic', 'giay-basic', 'mu-basic']);
  await p.locator('#lkToShop').click(); const f = p.frameLocator('#shopPreview'); await f.locator('#grid .item').first().waitFor(); await f.locator('nav button', { hasText: 'New' }).click(); await p.waitForTimeout(500);
  const moi = await f.locator('#grid .item[data-id]').evaluateAll(a => a.map(b => b.dataset.id)); assert.ok(moi.some(i => TP.test(i)) && moi.some(i => VP.test(i)), moi.join()); console.log('khách, New:', moi.join());
  assert.deepEqual(t.errs, []); await t.context.close(); console.log('Chia thẻ: OK');
} finally { await env.close(); }
