// Kiểm mục New của Cửa hàng, món tặng, Tủ đồ và đồ mùa trong trận, với máy chủ giả.
// Dùng: node scripts/tu-do/kiem-do-mua.mjs <thư mục ảnh>
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { launch, openGame, fakeServer, report, SIZES } from './gia-lap.mjs';
import { startMatch } from './phong-chup.mjs';
import { seasons, seasonCatalog, seasonGifts } from '../../site/do-mua.mjs';

const dir = process.argv[2] || '.'; mkdirSync(dir, { recursive: true });
const TONG = seasonCatalog.length + seasons.length; // món bán và một món tặng mỗi mùa
const R = report('Đồ theo mùa'), env = await launch(), MO = Math.max(...seasons.map(s => s.from)), TRONG = MO + 5 * 86400000, SAU = MO + 400 * 86400000, DONG = MO + 18 * 86400000;
// Giờ máy khách và máy chủ giả đặt cố định, để kịch bản chạy lúc nào cũng cho cùng kết quả.
const gio = t => `{const D=Date,l=${t}-D.now();window.Date=class extends D{constructor(...a){super(...(a.length?a:[D.now()+l]))}static now(){return D.now()+l}}}`;
const ngay = t => { const d = new Date(t + 7 * 3600e3); return d.getUTCDate() + '/' + (d.getUTCMonth() + 1); };
const may = (t, o = {}) => fakeServer({ now: () => t, ...o });
async function cuaHang(srv, t, o) {
  const g = await openGame(env, srv, { init: gio(t), ...o }); await g.page.click('#hShop');
  let f; for (let i = 0; i < 100 && !(f = g.page.frames().find(x => /\/shop\//.test(x.url()))); i++) await g.page.waitForTimeout(100);
  await f.waitForSelector('#grid .item'); await g.page.waitForTimeout(700); return { ...g, f };
}
const muc = f => f.locator('nav button').allTextContents(), mon = f => f.locator('#grid .item').evaluateAll(b => b.map(x => x.dataset.id));
const moMua = async g => { await g.f.locator('nav button', { hasText: 'New' }).click(); await g.page.waitForTimeout(400); };
// Mùa mở sau đứng trước, cùng ngày mở thì theo thứ tự trong do-mua.mjs.
const bay = t => seasons.filter(s => s.from <= t).sort((a, b) => b.from - a.from).flatMap(s => [...seasonCatalog.filter(i => i.season === s.id).map(i => i.id), s.gift]);

{ // khách: xem theo lịch đi kèm bản game
  const g = await cuaHang(may(TRONG), TRONG, { uid: null }); R.check('khách thấy New ở đầu', (await muc(g.f))[0] === 'New', await muc(g.f));
  await moMua(g); R.check('khách thấy đủ món mỗi mùa, mùa mới nhất ở đầu', bay(TRONG).length === TONG && String(await mon(g.f)) === String(bay(TRONG)), await mon(g.f));
  R.check('khách bấm món thì mời đăng nhập', /Đăng nhập/.test(await g.f.locator('#buyBtn').textContent())); R.check('khách: không lỗi trang', !g.errs.length, g.errs); await g.context.close();
}
for (const [t, n] of [[seasons[0].from, 6], [seasons[2].from - 1, 6], [seasons[2].from, 14], [seasons[3].from, 18], [seasons[4].from - 1, 18], [seasons[4].from, 21], [seasons[7].from, 30]]) { // mùa chưa tới ngày thì chưa bày
  const g = await cuaHang(may(t), t, { uid: 'som' + n + t % 7 }); await moMua(g); const m = await mon(g.f); R.check(`${new Date(t + 7 * 3600e3).toISOString().slice(0, 10)}: bày đúng ${n} món`, m.length === n && String(m) === String(bay(t)), m); await g.context.close();
}
{ // bán mãi, mùa có ngày đóng, và máy chủ chưa chạy SQL mới
  let g = await cuaHang(may(SAU), SAU, { uid: 'lau' }); R.check('hơn một năm sau vẫn bày New', (await muc(g.f))[0] === 'New'); await moMua(g);
  R.check('bán mãi thì không nhãn ngày, không ghi chú ngày', !await g.f.locator('.badge.mua').count() && !/tới hết|trước hết/.test(await g.f.locator('body').innerText())); await g.context.close();
  g = await cuaHang(may(TRONG, { mua: DONG }), TRONG, { uid: 'han' }); await moMua(g); R.check('mùa có ngày đóng: nhãn và ghi chú ngày bán cuối', await g.f.locator('.badge.mua').count() === TONG && new RegExp('tới hết ' + ngay(DONG - 1)).test(await g.f.locator('body').innerText())); await g.context.close();
  g = await cuaHang(may(SAU, { mua: DONG }), SAU, { uid: 'het' }); R.check('mùa đã đóng thì mục New biến mất', !(await muc(g.f)).includes('New')); await g.context.close();
  g = await cuaHang(may(TRONG, { mua: false }), TRONG, { uid: 'cu' }); R.check('máy chủ chưa có bán theo mùa thì không bày', !(await muc(g.f)).includes('New')); R.check('các mục cũ vẫn đủ', (await muc(g.f)).length === 4, await muc(g.f)); await g.context.close();
}
{ // mua, nhận quà, đeo, vào trận
  const srv = may(TRONG, { stars: 1000 }), u = srv.user('a'); u.wins = 3;
  let g = await cuaHang(srv, TRONG, { uid: 'a' }); await moMua(g);
  const nut = g.f.locator('#buyBtn'), cho = ms => g.page.waitForTimeout(ms);
  await g.f.locator('[data-id=bo-giang-sinh]').click(); await cho(300);
  await nut.click(); await g.f.locator('#confirmYes').click(); await cho(600);
  R.check('thuê Bộ Giáng Sinh trừ đúng 525 Sao', u.stars === 475 && !!u.inv['bo-giang-sinh'], u.stars);
  await g.f.locator('[data-id=vo-tuan-loc]').click(); await cho(300);
  R.check('chưa đủ trận thì chưa nhận được', await nut.isDisabled() && /3\/5/.test(await nut.textContent()), await nut.textContent());
  await g.page.screenshot({ path: join(dir, 'qua-chua-du.png') }); u.wins = 5; await g.context.close();
  g = await cuaHang(srv, TRONG, { uid: 'a' }); await moMua(g);
  for (const s of seasons) { await g.f.locator(`[data-id=${s.gift}]`).click(); await g.page.waitForTimeout(300); await g.f.locator('#buyBtn').click(); await g.page.waitForTimeout(500); }
  R.check('đủ 5 trận thì nhận đủ quà mọi mùa', seasonGifts.every(q => u.inv[q.id]?.permanent), Object.keys(u.inv)); R.check('quà đã nhận rời khỏi mục', !(await mon(g.f)).some(i => seasonGifts.some(q => q.id === i)), await mon(g.f));
  R.check('không lỗi trang ở Cửa hàng', !g.errs.length, g.errs); await g.context.close();

  srv.give('a', 'vot-keo-gay'); u.profile = u.at = null; // bỏ hồ sơ của lượt trước để dùng đồ đeo đặt sẵn bên dưới
  g = await openGame(env, srv, { uid: 'a', init: gio(TRONG), hash: '#bot', prefs: { diff: 'easy' }, seed: { pik_equip: { vot: 'vot-go', bong: null, giay: null, kinh: null, pk: [null, 'vo-tuan-loc'], outfits: { owner: 'a', byCharacter: { moon: 'bo-giang-sinh' } }, cosmetics: { owner: 'a', v: 1, byCharacter: { moon: { vot: 'vot-keo-gay', vet: 'vet-hoa-giay' } }, sets: {} } } } });
  await startMatch(g.page); await g.page.waitForFunction(() => window.__pik.wear.fx()?.info().hat > 12, null, { timeout: 60000, polling: 'raf' }); await g.page.screenshot({ path: join(dir, 'trong-tran.png') });
  const c = await g.page.evaluate(() => { const c = window.__pik.items.three().P.C, d = c.dress8; return { vo: d['vo-tuan-loc']?.length === 4 && d['vo-tuan-loc'].every(m => m.visible), wear: window.__pik.wear.now(), ao: c.meshes.some(m => [].concat(m.material).some(x => /pik-neon-v\d/.test(x.customProgramCacheKey?.() || ''))) }; });
  R.check('trong trận: vớ, vợt, vệt, áo đều hiện từ trận đầu', c.vo && c.ao && c.wear.vot === 'vot-keo-gay' && c.wear.vet === 'vet-hoa-giay', c); R.check('không lỗi trang trong trận', !g.errs.length, g.errs); await g.context.close();
}
{ // đồ đợt 5 trong trận: bộ in tranh, vợt, băng tay, bóng
  const srv = may(TRONG), id = 'he'; srv.user(id); for (const i of ['bo-mua-he', 'vot-dua-hau', 'bong-dua-hau', 'bang-tho-ngoc', 'vo-hoa-cuc']) srv.give(id, i);
  const g = await openGame(env, srv, { uid: id, init: gio(TRONG), hash: '#bot', prefs: { diff: 'easy', me: 'truu' }, seed: { pik_equip: { vot: 'vot-go', bong: null, giay: null, kinh: null, pk: ['bang-tho-ngoc', 'vo-hoa-cuc'], outfits: { owner: id, byCharacter: { truu: 'bo-mua-he' } }, cosmetics: { owner: id, v: 1, byCharacter: { truu: { vot: 'vot-dua-hau', bong: 'bong-dua-hau' } } } } } });
  await startMatch(g.page); await g.page.waitForTimeout(2500); await g.page.screenshot({ path: join(dir, 'trong-tran-he.png') });
  const c = await g.page.evaluate(() => { const { P, ball } = window.__pik.items.three(), d = P.C.dress8; return { vo: d['vo-hoa-cuc']?.length === 4 && d['vo-hoa-cuc'].every(m => m.visible), tay: !!d['bang-tho-ngoc']?.every(m => m.visible), wear: window.__pik.wear.now(), bong: window.__pik.wear.fx()?.items().bong, ao: P.C.meshes.some(m => [].concat(m.material).some(x => /pik-neon-v\d/.test(x.customProgramCacheKey?.() || ''))) }; });
  R.check('đồ đợt 5 trong trận: áo, vợt, vớ, băng tay, bóng', c.vo && c.tay && c.ao && c.wear.vot === 'vot-dua-hau' && c.bong === 'bong-dua-hau', c); R.check('đồ đợt 5: không lỗi trang', !g.errs.length, g.errs); await g.context.close();
}
for (const size of SIZES) {
  const g = await cuaHang(may(TRONG), TRONG, { uid: 'b', size }); await moMua(g);
  const tran = await g.f.evaluate(() => [...document.querySelectorAll('nav button,#grid .item,#buyBtn')].filter(b => b.scrollWidth > b.clientWidth + 1).map(b => b.textContent.trim()).concat(document.documentElement.scrollWidth > innerWidth ? ['cả trang'] : []));
  R.check(`${size.join('×')}: chữ không tràn`, !tran.length, tran); await g.page.screenshot({ path: join(dir, `mua-${size.join('x')}.png`) }); await g.context.close();
}
await env.close(); R.end();
