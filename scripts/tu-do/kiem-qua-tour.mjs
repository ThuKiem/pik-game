// Kiểm thẻ World Tour trong Tủ đồ: món có, chưa có, tiến độ, mặc, xem thử, khung ảnh, vào trận, hộ chiếu, màn kết quả. Máy chủ giả.
// Dùng: node scripts/tu-do/kiem-qua-tour.mjs <thư mục ảnh>
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { launch, openGame, fakeServer, report, SIZES } from './gia-lap.mjs';
import { startMatch } from './phong-chup.mjs';
import { quaTour } from '../../site/do-tour.mjs';

const dir = process.argv[2] || '.'; mkdirSync(dir, { recursive: true });
const R = report('Quà World Tour'), env = await launch(), srv = fakeServer(), CO = ['ao-binh-minh-ho-tay', 'vot-binh-minh-ho-tay', 'bang-co-tay-la-sau', 'mu-song-bien', 'mu-hoang-hon', 'khung-den-long', 'nhan-ho-guom', 'buu-thiep-cau-rong', 'tui-vot-rong-song-han'], N = CO.length;
const wtr = (co = CO, them = {}) => ({ v: 1, season: 'mua-1', owned: Object.fromEntries(co.map(i => [i, 1])), seen: co.slice(1), eq: {}, applied: [], played: ['cipu-open', 'park-series'], won: [], finals: [], champs: [], pairs: {}, comebacks: [], ...them });
const mo = (uid, o = {}) => openGame(env, srv, { uid, seed: { ['pik_wtr_v1:' + (uid ? 'u:' + uid : 'guest')]: wtr() }, ...o });
const vaoThe = async page => { await page.click('#hWal'); await page.locator('#lkTabs button', { hasText: 'World Tour' }).click(); await page.waitForSelector('#lkGrid [data-id="ao-legend"]'); await page.waitForTimeout(500); };
const the = (page, id) => page.locator(`#lkGrid [data-id="${id}"]`), bam = async (page, id) => { await the(page, id).click(); await page.waitForTimeout(350); }, cau = page => page.locator('#locker .wd-bar').innerText();

{ // đăng nhập: xem, mặc, xem thử, khung ảnh, sảnh
  const { page, context, errs } = await mo('a', { prefs: { me: 'truu', sanhDo: true } }); await vaoThe(page);
  R.check('đủ 42 món, món đã có đứng trước', await page.locator('#lkGrid .wd-grid button').count() === quaTour.length && (await page.locator('#lkGrid .wd-grid button').evaluateAll(b => b.map(x => +x.classList.contains('khoa')).join('')).then(t => t === '0'.repeat(N) + '1'.repeat(42 - N))));
  R.check('đếm đúng số món đã có', (await cau(page)).includes(N + '/42'), await cau(page)); R.check('tiến độ 2/8', /2\/8/.test(await the(page, 'vot-ban-do-sao').innerText())); R.check('món mới nhận có nhãn', /Mới nhận/.test(await the(page, CO[0]).innerText()));
  for (const id of CO.slice(0, 6)) await bam(page, id);
  R.check('sáu món đang dùng', (await Promise.all(CO.slice(0, 6).map(id => the(page, id).innerText()))).every(t => /Đang dùng/.test(t)));
  await bam(page, 'nhan-ho-guom'); R.check('món sưu tập chỉ trưng bày', /trưng bày/.test(await cau(page)), await cau(page));
  await bam(page, 'ao-legend'); R.check('món chưa có: nói cách nhận, cho xem thử, không mặc', /Vô địch cả 8 giải/.test(await cau(page)) && /trying/.test(await the(page, 'ao-legend').getAttribute('class')) && await page.evaluate(() => JSON.parse(localStorage.getItem('pik_equip')).outfits.byCharacter.truu) === 'ao-binh-minh-ho-tay');
  await page.screenshot({ path: join(dir, 'tu-do.png') }); await page.locator('[data-f=nhomt]').selectOption('khung'); await page.waitForTimeout(200); R.check('lọc Khung ảnh còn 5 món', await page.locator('#lkGrid .wd-grid button').count() === 5);
  await page.click('#lkBack'); await page.waitForTimeout(1200); const k = await page.evaluate(() => { const a = document.querySelector('#hMeImg').getBoundingClientRect(), b = document.querySelector('.khung-anh[data-cho=hMeImg]')?.getBoundingClientRect(); return b && { a: a.width, b: b.width }; });
  R.check('khung ảnh quanh ảnh ở sảnh', k && k.b > k.a * 1.2, k); await page.screenshot({ path: join(dir, 'sanh.png') });
  R.check('đổi nhân vật thì khung đổi theo', await page.evaluate(async () => { document.querySelector('#hNextCh').click(); await new Promise(r => setTimeout(r, 900)); return !document.querySelector('.khung-anh[data-cho=hMeImg]'); }));
  R.check('không lỗi trang', !errs.length, errs); await context.close();
}
{ // vào trận: áo, vợt, băng tay, vớ hiện từ trận đầu
  const { page, context, errs } = await mo('b', { hash: '#bot', prefs: { me: 'truu', diff: 'easy' }, seed: { 'pik_wtr_v1:u:b': wtr(), pik_equip: { vot: 'vot-go', bong: null, giay: null, kinh: 'mu-hoang-hon', pk: ['bang-co-tay-la-sau', 'mu-song-bien'], outfits: { owner: 'b', byCharacter: { truu: CO[0] } }, cosmetics: { owner: 'b', v: 1, byCharacter: { truu: { vot: CO[1] } }, sets: {} } } } });
  await startMatch(page); await page.waitForTimeout(2500);
  const c = await page.evaluate(() => { const c = window.__pik.items.three().P.C, d = c.dress8; return { vo: ['Left', 'Right'].every(s => d['mu-song-bien' + s]?.every(m => m.visible)), tay: !!d['bang-co-tay-la-sau']?.visible, vot: window.__pik.wear.now().vot, ao: c.meshes.some(m => [].concat(m.material).some(x => /neon-v2/.test(x.customProgramCacheKey?.() || ''))) }; });
  R.check('trong trận: áo, vợt, băng tay, vớ World Tour đều hiện', c.vo && c.tay && c.ao && c.vot === CO[1], c); R.check('vợt cộng đúng chỉ số, phụ kiện không cộng', await page.evaluate(() => JSON.stringify(window.__pik.items.statsOf(window.__pik.items.eqIds(), { vot: 'vot-binh-minh-ho-tay' }))) === JSON.stringify({ win: .01, vreflex: .01 }));
  await page.screenshot({ path: join(dir, 'trong-tran.png') }); R.check('không lỗi trang trong trận', !errs.length, errs); await context.close();
}
{ // khách, tài khoản khác, hộ chiếu, Cửa hàng
  let { page, context, errs } = await mo(null); await vaoThe(page); R.check('khách thấy quà của mình', (await cau(page)).includes(N + '/42')); await bam(page, CO[0]); R.check('khách bấm áo thì mời đăng nhập', /Đăng nhập/.test(await cau(page)), await cau(page));
  await bam(page, 'mu-song-bien'); R.check('khách vẫn đeo được vớ', /Đang dùng/.test(await the(page, 'mu-song-bien').innerText())); R.check('khách: không lỗi trang', !errs.length, errs); await context.close();
  ({ page, context, errs } = await mo('c', { seed: { 'pik_wtr_v1:u:khac': wtr(quaTour.map(x => x.id)) } })); await vaoThe(page); R.check('không thấy quà của tài khoản khác', /0\/42/.test(await cau(page)), await cau(page));
  await page.locator('#locker [data-f="toi-wt"]').click(); await page.waitForSelector('#wtScreen nav'); await page.locator('#wtScreen button', { hasText: 'Hộ chiếu' }).click(); await page.waitForTimeout(400); await page.screenshot({ path: join(dir, 'ho-chieu.png') });
  await page.locator('.wt-qua-nut').click(); await page.waitForTimeout(600); R.check('hộ chiếu mở được thẻ quà', await page.locator('#lkGrid [data-id="ao-legend"]').isVisible() && await page.evaluate(() => document.querySelector('#wtScreen').hidden)); await page.click('#lkBack'); await page.waitForTimeout(500);
  await page.click('#hShop'); await page.waitForTimeout(2500); const f = page.frames().find(x => /\/shop\//.test(x.url())); R.check('Cửa hàng không bày quà World Tour', !(await f.evaluate(ids => { const co = []; for (const b of document.querySelectorAll('nav button')) { b.click(); co.push(...[...document.querySelectorAll('#grid .item')].map(x => x.dataset.id)); } return co.filter(i => ids.includes(i)); }, quaTour.map(x => x.id))).length);
  R.check('không lỗi trang', !errs.length, errs); await context.close();
}
for (const size of SIZES) {
  const { page, context } = await mo('d', { size }); await vaoThe(page); await bam(page, 'ao-song-kiem');
  const tran = await page.evaluate(() => [...document.querySelectorAll('#lkTabs button,#lkGrid button,#locker .wd-bar button')].filter(b => b.offsetWidth && b.scrollWidth > b.clientWidth + 1).map(b => b.textContent.trim()).concat(document.documentElement.scrollWidth > innerWidth ? ['cả trang'] : []));
  R.check(`${size.join('×')}: chữ không tràn`, !tran.length, tran); await page.screenshot({ path: join(dir, `tour-${size.join('x')}.png`) }); await context.close();
}
await env.close(); R.end();
