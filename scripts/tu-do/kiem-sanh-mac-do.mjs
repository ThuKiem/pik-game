// Tích "Hiện ngoài sảnh" trong Tủ đồ: nhân vật ngoài sảnh mặc đúng đồ đang dùng, đủ chín người, đứng đúng chỗ cũ. Không tích: tranh gốc như trước.
// Dùng: node scripts/tu-do/kiem-sanh-mac-do.mjs [thư mục chụp]
import assert from 'node:assert/strict';
import { launch, openGame, fakeServer, KEYS } from './gia-lap.mjs';
const env = await launch(), out = process.argv[2];
const DO = { bo: 'bo-pho-den-long', vot: 'vot-la-dua' }, NGAY = 86400000;
const seed = { pik_equip: { vot: 'vot-go', bong: null, giay: null, ao: null, pk: [],
  outfits: { owner: 'thu-a', byCharacter: Object.fromEntries(KEYS.map(k => [k, DO.bo])) },
  cosmetics: { owner: 'thu-a', v: 1, byCharacter: Object.fromEntries(KEYS.map(k => [k, { vot: DO.vot }])), sets: {} } } };
// So ảnh ngoài sảnh với chính bộ vẽ của Tủ đồ: trả về số điểm ảnh lệch, và số điểm khác tranh gốc.
const so = (page, items) => page.evaluate(async items => {
  const big = document.querySelector('#hBig'), k = big.dataset.k, { portrait } = await import('/portrait-205.mjs');
  await big.decode();
  const w = big.naturalWidth, h = big.naturalHeight, lay = anh => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(anh, 0, 0); return g.getImageData(0, 0, w, h).data; };
  const lech = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) + Math.abs(a[i + 3] - b[i + 3]) > 40) n++; return n; };
  const c = document.createElement('canvas'); await portrait(c, k, items, {});
  const goc = new Image(); goc.src = '/full/' + k + '.webp'; await goc.decode();
  return { k, blob: big.src.startsWith('blob:'), khoAnh: w === goc.naturalWidth && h === goc.naturalHeight, saiTuDo: lech(lay(big), lay(c)), khacGoc: lech(lay(big), lay(goc)) };
}, items);
const cho = (page, k) => page.waitForFunction(k => { const b = document.querySelector('#hBig'); return b.dataset.k === k && b.src.startsWith('blob:') && b.complete; }, k, { timeout: 60000 });
try {
  const may = fakeServer(); may.give('thu-a', DO.bo); may.give('thu-a', DO.vot); may.give('thu-a', 'vet-lua', { expiresAt: Date.now() - NGAY });
  const { page, errs, context } = await openGame(env, may, { uid: 'thu-a', size: [844, 390], prefs: { me: KEYS[0], sanhDo: true }, seed });
  await cho(page, KEYS[0]); await page.waitForTimeout(1500);
  for (const k of KEYS) {
    if (k !== KEYS[0]) { await page.evaluate(() => document.querySelector('#hNextCh').click()); }
    const dang = await page.evaluate(() => document.querySelector('#hHero').textContent);
    await page.waitForTimeout(900);
    const r = await so(page, { bong: 'bong-sang', ...DO });
    console.log(dang, JSON.stringify(r));
    assert.ok(r.blob && r.khoAnh); assert.equal(r.saiTuDo, 0, r.k + ': sảnh khác Tủ đồ'); assert.ok(r.khacGoc > 5000, r.k + ': chưa mặc đồ');
    if (out) await page.screenshot({ path: `${out}/sanh-${r.k}.png` });
  }
  // Đổi đồ trong Tủ đồ rồi ra sảnh: hình đổi theo. Cởi hết thì về đồ gốc.
  const doi = await page.evaluate(async () => {
    const truoc = document.querySelector('#hBig').src; document.querySelector('#hStar').click();
    await new Promise(r => setTimeout(r, 1500));
    const e = window.__pik.items.S8.equip, k = document.querySelector('#hBig').dataset.k; delete e.outfits.byCharacter[k];
    document.querySelector('#lkBack').click(); await new Promise(r => setTimeout(r, 1500));
    return truoc !== document.querySelector('#hBig').src;
  });
  assert.ok(doi, 'đổi đồ xong sảnh không đổi');
  assert.equal((await so(page, { bong: 'bong-sang', vot: DO.vot })).saiTuDo, 0, 'cởi bộ xong sảnh còn mặc bộ cũ');
  assert.deepEqual(errs, []); await context.close();
  // Nút tích: mặc định không tích, sảnh dùng tranh gốc. Tích trong Tủ đồ thì sảnh đổi, tải lại trang vẫn nhớ, bỏ tích thì về như cũ.
  for (const size of [[780, 360], [320, 568], [568, 320], [390, 844]]) {
    const m = fakeServer(); m.give('thu-a', DO.bo); m.give('thu-a', DO.vot);
    const t = await openGame(env, m, { uid: 'thu-a', size, prefs: { me: 'lan' }, seed }), P = t.page;
    const anh = () => P.evaluate(() => document.querySelector('#hBig').getAttribute('src')), nut = P.locator('#locker .wd-tich');
    await P.waitForTimeout(1200); assert.equal(await anh(), 'full/lan.webp', 'chưa tích mà sảnh đã đổi đồ');
    const vaoTu = async () => { await P.evaluate(() => document.querySelector('#hStar').click()); await nut.waitFor(); await P.waitForTimeout(600); };
    await vaoTu(); assert.equal(await nut.getAttribute('aria-checked'), 'false');
    const o = await nut.evaluate(e => { const b = e.getBoundingClientRect(), t = e.querySelector('b'), s = e.querySelector('small'), h = e.closest('.lk-hero').getBoundingClientRect(); return { cao: b.height, trong: b.left >= h.left && b.right <= h.right && b.bottom <= h.bottom + 1, ten: t.textContent, cat: t.scrollWidth > t.clientWidth + 1 || t.scrollHeight > t.clientHeight + 1, dong: s.textContent, catDong: s.scrollWidth > s.clientWidth + 1 }; });
    console.log(size.join('x'), JSON.stringify(o)); assert.ok(o.cao >= 44 && o.trong && !o.cat && !o.catDong);
    await nut.click(); assert.equal(await nut.getAttribute('aria-checked'), 'true'); if (out) await P.screenshot({ path: `${out}/tich-${size[0]}.png` });
    await P.evaluate(() => document.querySelector('#lkBack').click()); await cho(P, 'lan'); assert.equal((await so(P, { bong: 'bong-sang', ...DO })).saiTuDo, 0);
    await P.reload(); await cho(P, 'lan'); await P.waitForTimeout(1200); assert.equal((await so(P, { bong: 'bong-sang', ...DO })).saiTuDo, 0, 'tải lại trang thì quên nút tích');
    await vaoTu(); await nut.click(); await P.evaluate(() => document.querySelector('#lkBack').click()); await P.waitForTimeout(700); assert.equal(await anh(), 'full/lan.webp', 'bỏ tích mà sảnh chưa về tranh gốc');
    assert.deepEqual(t.errs, []); await t.context.close();
  }
  // Món hết hạn và khách chưa đăng nhập: không mặc đồ của tài khoản.
  for (const [uid, ten] of [['thu-a', 'hết hạn'], [null, 'khách']]) {
    const m = fakeServer(); m.give('thu-a', DO.bo, { expiresAt: Date.now() - NGAY });
    const t = await openGame(env, m, { uid, size: [390, 844], prefs: { me: 'moon', sanhDo: true }, seed });
    await cho(t.page, 'moon'); await t.page.waitForTimeout(1500);
    assert.equal((await so(t.page, { bong: 'bong-sang', vot: 'vot-go' })).saiTuDo, 0, ten + ': vẫn mặc đồ không được dùng');
    if (out) await t.page.screenshot({ path: `${out}/sanh-${uid ? 'hethan' : 'khach'}.png` });
    assert.deepEqual(t.errs, []); await t.context.close();
  }
  console.log('Sảnh mặc đúng đồ Tủ đồ: OK');
} finally { await env.close(); }
