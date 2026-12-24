// Kích đúp ô bên nhân vật trong Tủ đồ thì tháo món đó; bấm một lần chỉ mở đúng loại như cũ. Tháo được mọi ô, kể cả đồ mặc định.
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
    // Bấm ô, bấm chỗ khác, bấm lại ô đó thật nhanh cũng không phải kích đúp.
    await p.waitForTimeout(500); await p.evaluate(() => { const b = q => document.querySelector(q).click(); b('[data-f=o-tay]'); b('[data-f=the-do]'); b('[data-f=o-tay]'); }); await p.waitForTimeout(500);
    assert.deepEqual(await mang(), dau, 'bấm thường mà đã tháo');
    if (uid) {
      // Món Cửa hàng tháo trước, món vốn có cùng ô hiện lại.
      const votCH = await ten('vot'); await dup('vot'); assert.equal((await mang()).sh.vot, undefined); assert.equal((await mang()).vot, mon.vot); assert.notEqual(await ten('vot'), votCH);
      await dup('giay'); assert.equal((await mang()).sh.giay, undefined); assert.equal((await mang()).giay, mon.giay);
      await dup('bong'); assert.equal((await mang()).sh.vet, undefined); assert.match(await ten('bong'), /Bóng phát sáng/);
      await dup('ao'); assert.equal((await mang()).ao, undefined); assert.match(await ten('ao'), /Bộ Basic/);
    }
    const trong = f => o(f).evaluate(e => e.classList.contains('trong'));
    await dup('vot'); assert.equal((await mang()).vot, null); assert.ok(await trong('vot'));
    for (const f of ['giay', 'tay', 'vo']) { await dup(f); assert.equal((await mang())[f], null, f); assert.ok(await o(f).evaluate(e => e.classList.contains('trong')), f + ': ô chưa trống'); }
    if (out) await p.screenshot({ path: `${out}/thao-${size[0]}.png` });
    await o('kinh').focus(); await p.keyboard.press('Delete'); await p.waitForTimeout(500); assert.equal((await mang()).kinh, null);
    // Đồ mặc định cũng tháo được: Bóng phát sáng, Bộ Basic. Lối chơi về ban đầu.
    await dup('bong'); assert.ok(await trong('bong')); await dup('ao'); assert.ok(await trong('ao'));
    await p.evaluate(() => window.__pik.lc.save({ playstyle: 'banger', paddle: 'power' }, 'lan')); await dup('loi');
    assert.deepEqual(await p.evaluate(() => { const b = window.__pik.lc.build('lan'); return [b.playstyle, b.paddle]; }), ['allcourt', 'balanced']);
    assert.deepEqual(await p.evaluate(() => window.__pik.items.eqIds()), []);
    if (out) await p.screenshot({ path: `${out}/thao-het-${size[0]}.png` });
    // Ô đã trống: kích đúp không đổi gì. Tải lại trang vẫn nhớ, vào trận vẫn có vợt.
    const het = await mang(); for (const f of ['vot', 'bong', 'ao', 'tay']) await dup(f);
    assert.deepEqual(await mang(), het); await p.reload(); await p.waitForTimeout(1500); await p.evaluate(() => document.querySelector('#hWal').click()); await p.locator('.wd-grid').waitFor(); await p.waitForTimeout(700);
    for (const f of ['vot', 'bong', 'giay', 'ao', 'tay', 'vo', 'kinh']) assert.ok(await trong(f), f + ': tải lại thì đồ hiện lại');
    // Mặc lại đồ mặc định bằng thẻ trong lưới.
    await o('ao').click(); await p.waitForTimeout(700); await p.locator('.wd-grid [data-id=bo-basic]').click(); assert.match(await ten('ao'), /Bộ Basic/);
    await o('vot').click(); await p.locator('.wd-grid [data-id=vot-go]').click(); assert.match(await ten('vot'), /Vợt gỗ/);
    await o('bong').click(); await p.locator('.wd-grid [data-id=bong-sang]').click(); assert.match(await ten('bong'), /Bóng phát sáng/);
    await dup('vot'); await dup('bong'); await dup('ao');
    if (size[0] === 780) {
      await p.evaluate(() => { document.querySelector('#lkBack').click(); document.querySelector('#bQuick').click(); });
      await p.waitForFunction(() => !document.querySelector('#hud').hidden && document.querySelector('#load')?.hidden !== false, null, { timeout: 90000 }); await p.waitForTimeout(2500);
      const g = await p.evaluate(() => ({ glow: !!window.__pik.items.S8.glow, do: !!window.__pik.items.dressOf() })); console.log('vào trận', JSON.stringify(g)); assert.equal(g.glow, false);
      if (out) await p.screenshot({ path: `${out}/thao-tran.png` });
    }
    assert.deepEqual(t.errs, []); await t.context.close(); console.log(size.join('x'), uid ? 'tài khoản' : 'khách', 'OK');
  }
  console.log('Kích đúp ô để tháo: OK');
} finally { await env.close(); }
