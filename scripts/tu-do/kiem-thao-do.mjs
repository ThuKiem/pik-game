// Kích đúp ô bên nhân vật trong Tủ đồ thì tháo món đó; bấm một lần chỉ mở đúng loại như cũ. Đồ mặc định thì đứng yên.
// Dùng: node scripts/tu-do/kiem-thao-do.mjs [thư mục chụp]
import assert from 'node:assert/strict';
import { launch, openGame, fakeServer } from './gia-lap.mjs';
const env = await launch(), out = process.argv[2];
try {
  for (const [size, uid] of [[[780, 360], 'thu-a'], [[390, 844], 'thu-a'], [[320, 568], null]]) {
    const may = fakeServer(); for (const id of ['bo-cipu', 'vot-la-dua', 'giay-may-trang', 'vet-lua']) may.give('thu-a', id);
    const t = await openGame(env, may, { uid, size, prefs: { me: 'lan', sanhDo: true } }), p = t.page; p.setDefaultTimeout(9000);
    // Tặng đủ đồ Vật phẩm trong dữ liệu giả rồi mang mỗi ô một món.
    const mon = await p.evaluate(uid => {
      const { S8, ITEMS, give } = window.__pik.items, m = k => ITEMS.filter(i => i.t === k && i.price !== 0).at(-1).id, d = { vot: m('vot'), giay: m('giay'), tay: m('tay'), vo: m('vo'), kinh: m('kinh') };
      Object.values(d).forEach(give);
      Object.assign(S8.equip, { vot: d.vot, giay: d.giay, pk: [d.tay, d.vo], kinh: d.kinh });
      if (uid) { S8.equip.outfits = { owner: uid, byCharacter: { lan: 'bo-cipu' } }; S8.equip.cosmetics = { owner: uid, v: 1, byCharacter: { lan: { vot: 'vot-la-dua', giay: 'giay-may-trang', vet: 'vet-lua' } }, sets: {} }; }
      document.querySelector('#hWal').click(); return d;
    }, uid);
    await p.locator('.wd-grid').waitFor(); await p.waitForTimeout(900);
    const o = f => p.locator('[data-f=o-' + f + ']'), ten = f => o(f).getAttribute('title'), mang = () => p.evaluate(() => { const e = window.__pik.items.S8.equip; return { vot: e.vot, giay: e.giay, tay: e.pk[0], vo: e.pk[1], kinh: e.kinh, ao: e.outfits?.byCharacter?.lan, sh: e.cosmetics?.byCharacter?.lan || {} }; });
    const dup = async f => { await o(f).dblclick(); await p.waitForTimeout(700); };
    // Bấm một lần, hoặc hai lần cách xa, hoặc hai ô khác nhau: không tháo gì.
    const dau = await mang();
    await o('tay').click(); await p.waitForTimeout(600); await o('tay').click(); await o('vo').click(); await p.waitForTimeout(500);
    assert.deepEqual(await mang(), dau, 'bấm thường mà đã tháo');
    if (uid) {
      // Món Cửa hàng tháo trước, món vốn có cùng ô hiện lại.
      const votCH = await ten('vot'); await dup('vot'); assert.equal((await mang()).sh.vot, undefined); assert.equal((await mang()).vot, mon.vot); assert.notEqual(await ten('vot'), votCH);
      await dup('giay'); assert.equal((await mang()).sh.giay, undefined); assert.equal((await mang()).giay, mon.giay);
      await dup('bong'); assert.equal((await mang()).sh.vet, undefined); assert.match(await ten('bong'), /Bóng phát sáng/);
      await dup('ao'); assert.equal((await mang()).ao, undefined); assert.match(await ten('ao'), /Bộ Basic/);
    }
    await dup('vot'); assert.equal((await mang()).vot, 'vot-go');
    for (const f of ['giay', 'tay', 'vo']) { await dup(f); assert.equal((await mang())[f], null, f); assert.ok(await o(f).evaluate(e => e.classList.contains('trong')), f + ': ô chưa trống'); }
    if (out) await p.screenshot({ path: `${out}/thao-${size[0]}.png` });
    await o('kinh').focus(); await p.keyboard.press('Delete'); await p.waitForTimeout(500); assert.equal((await mang()).kinh, null);
    // Đồ mặc định và ô trống: kích đúp không đổi gì, tải lại trang vẫn nhớ.
    const het = await mang(); for (const f of ['vot', 'bong', 'ao', 'tay', 'loi']) await dup(f);
    assert.deepEqual(await mang(), het); await p.reload(); await p.waitForTimeout(1500); assert.deepEqual(await mang(), het);
    assert.deepEqual(t.errs, []); await t.context.close(); console.log(size.join('x'), uid ? 'tài khoản' : 'khách', 'OK');
  }
  console.log('Kích đúp ô để tháo: OK');
} finally { await env.close(); }
