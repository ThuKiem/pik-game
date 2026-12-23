// Kiểm Cửa hàng và Tủ đồ trên trang thật: tìm, lọc, bàn phím, mặc, hoàn tác, bộ đã lưu, lỗi mạng, 7 cỡ màn.
// Dùng: node scripts/tu-do/kiem-giao-dien.mjs <thư mục ảnh> [chuc-nang|co-man|tat-ca]
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { launch, openGame, fakeServer, SIZES, report } from './gia-lap.mjs';
import { DAY } from '../../site/shop-catalog.mjs';

const [dir, part = 'tat-ca'] = process.argv.slice(2); mkdirSync(dir, { recursive: true });
const env = await launch(), R = report('Giao diện ' + part), now = Date.now();
function stock(srv, uid) {
  srv.give(uid, 'vot-la-dua'); srv.give(uid, 'giay-trang-tinh'); srv.give(uid, 'vet-lua');
  srv.give(uid, 'giay-de-neon', { expiresAt: now + 2 * DAY, rentPaid: 10 });
  srv.give(uid, 'vet-lua', { expiresAt: now + 20 * DAY, rentPaid: 10 });
  srv.give(uid, 'pock', { expiresAt: now - DAY, rentPaid: 10 });
}
const openShop = async page => { await page.evaluate(() => document.querySelector('#hShop').click()); const f = page.frameLocator('#shopPreview'); await f.locator('#grid .item, #grid .empty').first().waitFor({ timeout: 20000 }); return f; };
const openLocker = async (page, f) => { await f.locator('#locker').click(); await page.locator('.wd .wd-grid').waitFor({ timeout: 20000 }); };
const ids = f => f.locator('#grid .item').evaluateAll(a => a.map(e => e.dataset.id));
const saved = page => page.evaluate(() => { const c = JSON.parse(localStorage.getItem('pik_equip')).cosmetics; return c?.byCharacter?.moon; });

async function chucNang() {
  const srv = fakeServer(), uid = 'thu-cn'; stock(srv, uid);
  const { page, context, errs } = await openGame(env, srv, { uid });
  let f = await openShop(page);
  page.setDefaultTimeout(10000);
  await f.locator('nav button').nth(1).click(); await f.locator('#stateSel option').nth(2).waitFor({ state: 'attached' });
  await page.waitForTimeout(500);
  // Tìm không dấu
  await f.locator('#q').fill('giay may');
  R.check('đang ở mục khác, tìm không dấu vẫn ra đúng món', (await ids(f)).join() === 'giay-may-trang', await ids(f));
  await f.locator('#q').fill('khong co mon nay');
  R.check('không có kết quả thì báo và có nút Bỏ lọc', await f.locator('#grid .empty button').isVisible() && !await f.locator('#buyBtn').isVisible());
  await f.locator('#grid .empty button').click();
  R.check('bỏ lọc hiện lại danh sách', (await ids(f)).length > 5);
  // Lọc loại và trạng thái
  await f.locator('nav button').nth(0).click();
  await f.locator('#kindSel').selectOption('Giày'); const giay = await ids(f);
  R.check('lọc theo loại', giay.length > 1 && giay.every(i => i.startsWith('giay')), giay);
  await f.locator('#stateSel').selectOption('soon');
  R.check('lọc sắp hết hạn', (await ids(f)).join() === 'giay-de-neon', await ids(f));
  await f.locator('#kindSel').selectOption('all'); await f.locator('#stateSel').selectOption('own');
  R.check('lọc vĩnh viễn hiện món đã sở hữu', (await ids(f)).includes('vot-la-dua'), await ids(f));
  await f.locator('#stateSel').selectOption('all');
  R.check('danh sách thường ẩn món đã sở hữu', !(await ids(f)).includes('vot-la-dua'));
  // Bàn phím
  await f.locator('#grid .item').first().focus(); await page.keyboard.press('ArrowRight');
  const at = () => f.locator('#grid').evaluate(g => [...g.querySelectorAll('.item')].indexOf(document.activeElement));
  R.check('mũi tên phải sang thẻ kế', await at() === 1, await at());
  await page.keyboard.press('End'); const last = await at(); await page.keyboard.press('Home');
  R.check('End và Home tới cuối và đầu', last === (await ids(f)).length - 1 && await at() === 0, last);
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('Enter');
  R.check('Enter chọn thẻ, tiêu điểm còn ở lưới', await at() === 1 && await f.locator('#grid .item').nth(1).getAttribute('aria-pressed') === 'true', await at());
  // Escape hủy xác nhận, không mua
  await f.locator('#buyBtn').click(); await f.locator('#confirmYes').waitFor({ timeout: 8000 }); await page.keyboard.press('Escape');
  R.check('Escape đóng xác nhận mà không mua', !await f.locator('#confirmYes').isVisible() && !srv.log.some(l => l[0] === 'pik_shop_buy'));
  // Giữ bộ lọc khi sang Tủ đồ rồi quay lại
  await f.locator('#kindSel').selectOption('Giày'); await openLocker(page, f);
  await page.locator('.wd [data-f=slot]').selectOption('all');
  R.check('thẻ Ngoại hình 26 món, bỏ nhóm đầu', await page.locator('.wd-grid button[data-id]').count() === 26,[errs,await page.locator('.wd-grid').innerText()]);
  await page.locator('#lkToShop').click(); f = page.frameLocator('#shopPreview'); await f.locator('#grid .item').first().waitFor();
  R.check('quay lại Cửa hàng còn nguyên bộ lọc', await f.locator('#kindSel').inputValue() === 'Giày');
  await openLocker(page, f);
  await page.locator('.wd [data-f=slot]').selectOption('all');
  // Tủ đồ: mặc, tháo, hoàn tác
  const it = id => page.locator(`.wd-grid button[data-id="${id}"]`);
  await it('vot-la-dua').click(); await it('giay-trang-tinh').click();
  R.check('mặc hai món, lưu đúng ô', JSON.stringify(await saved(page)) === JSON.stringify({ vot: 'vot-la-dua', giay: 'giay-trang-tinh' }), await saved(page));
  await page.locator('.wd-bar [data-f=undo]').click(); R.check('hoàn tác bỏ món vừa mặc', !(await saved(page)).giay);
  await it('giay-trang-tinh').click(); await it('vot-la-dua').click(); R.check('chọn lại để tháo', !(await saved(page)).vot); await it('vot-la-dua').click();
  // Bộ đã lưu
  await page.locator('.wd [data-f=set0]').click(); await page.locator('.wd-set input').fill('Đi biển'); await page.locator('.wd-set button').first().click();
  R.check('lưu bộ có tên', await page.locator('.wd [data-f=set0]').innerText() === 'Đi biển');
  await page.locator('.wd-bar [data-f=reset]').click(); R.check('về mặc định tháo hết', !Object.keys(await saved(page)).length);
  await page.locator('.wd-set button', { hasText: 'Mặc bộ này' }).click(); R.check('mặc lại bộ đã lưu', (await saved(page)).vot === 'vot-la-dua' && (await saved(page)).giay === 'giay-trang-tinh');
  await page.screenshot({ path: join(dir, 'tu-do-bo-da-luu.png') });
  // Trạng thái
  await page.locator('.wd [data-f=state]').selectOption('exp'); R.check('lọc hết hạn', await page.locator('.wd-grid button[data-id]').count() === 1 && /Hết hạn/.test(await it('pock').innerText()));
  await page.locator('.wd [data-f=state]').selectOption('soon'); R.check('lọc sắp hết hạn trong Tủ đồ', await it('giay-de-neon').count() === 1 && await page.locator('.wd-grid button[data-id]').count() === 1);
  await page.locator('.wd [data-f=state]').selectOption('all');
  await page.locator('.wd-grid button').first().focus(); await page.keyboard.press('ArrowDown');
  R.check('mũi tên xuống trong Tủ đồ', await page.evaluate(() => [...document.querySelectorAll('.wd-grid button')].indexOf(document.activeElement)) > 0);
  // Tải lại trang: lựa chọn còn
  await page.reload(); await page.waitForFunction(() => window.__pik && document.querySelector('#hShop')?.onclick);
  R.check('tải lại trang vẫn còn đồ và bộ đã lưu', (await saved(page)).vot === 'vot-la-dua' && await page.evaluate(() => JSON.parse(localStorage.getItem('pik_equip')).cosmetics.sets.moon[0].name) === 'Đi biển');
  // Món chưa có: từ Tủ đồ sang đúng món ở Cửa hàng
  f = await openShop(page); await openLocker(page, f); await page.locator('.wd [data-f=slot]').selectOption('all'); await it('vot-song-dien').click(); R.check('thử tại chỗ, không ghi thiết bị',await it('vot-song-dien').evaluate(e=>e.classList.contains('trying')) && (await saved(page)).vot==='vot-la-dua');
  const bar = await page.locator('.wd-bar').innerText(); R.check('đang thử thì thấy tên, giá và nút thuê dưới nhân vật', /Đang thử Vợt Sóng điện/.test(bar) && /★\s\d+ \/ 7\sngày/.test(bar) && await page.locator('.wd-bar [data-f=rent]').isVisible(), bar);
  const mau = id => it(id).evaluate(e => getComputedStyle(e).borderTopColor + getComputedStyle(e).borderTopStyle); R.check('đang dùng và đang thử khác viền', await mau('vot-la-dua') !== await mau('vot-song-dien'));
  await page.locator('.wd-bar [data-f=reset]').click(); R.check('Bỏ thử về món đang mặc', !await page.locator('.wd-grid .trying').count() && (await saved(page)).vot === 'vot-la-dua');
  await it('vot-song-dien').click(); await page.locator('.wd-bar [data-f=rent]').click(); f = page.frameLocator('#shopPreview');
  await f.locator('#grid .item[aria-pressed=true]').waitFor(); R.check('món chưa có mở đúng món ở Cửa hàng', await f.locator('#grid .item[aria-pressed=true]').getAttribute('data-id') === 'vot-song-dien');
  // Lỗi mạng
  await openLocker(page, f); srv.down = true; await page.locator('#lkToShop').click(); f = page.frameLocator('#shopPreview');
  await f.locator('#status button', { hasText: 'Tải lại' }).waitFor({ timeout: 20000 }); R.check('Cửa hàng mất mạng có nút Tải lại, khóa mua, không hiện ví 0 Sao', await f.locator('#buyBtn').isDisabled() && !/0/.test(await f.locator('#bal').innerText())); await page.screenshot({ path: join(dir, 'cua-hang-mat-mang.png') });
  await f.locator('#locker').click(); await page.locator('.wd button', { hasText: 'Thử lại' }).waitFor({ timeout: 20000 });
  R.check('Tủ đồ mất mạng có nút Thử lại, lựa chọn còn', (await saved(page)).vot === 'vot-la-dua'); await page.screenshot({ path: join(dir, 'tu-do-mat-mang.png') });
  srv.down = false; await page.locator('.wd button', { hasText: 'Thử lại' }).click(); await page.locator('.wd .wd-grid').waitFor(); R.check('có mạng lại thì Thử lại chạy được', true);
  R.check('không có lỗi trang', !errs.length, errs); await context.close();
}

async function coMan() {
  const queue = [...SIZES, [820, 1180], [1024, 1366], [1920, 1080]]; // ba cỡ sau: màn được phóng to theo --tls
  await Promise.all([1, 2, 3].map(async () => { for (let size; (size = queue.shift());) {
    const srv = fakeServer(), uid = 'thu-' + size.join('x'), n = size.join('×'); stock(srv, uid);
    const { page, context, errs } = await openGame(env, srv, { uid, size });
    const f = await openShop(page); await page.waitForTimeout(700); await page.screenshot({ path: join(dir, `cua-hang-${size.join('x')}.png`) });
    const s = await f.locator('body').evaluate(() => {
      const box = q => { const e = document.querySelector(q); return e && e.getBoundingClientRect(); }, g = box('#grid'), t = box('#tools');
      const over = [...document.querySelectorAll('header button,nav button,#tools input,#tools select,#buyBtn,#locker')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.left < -1 || r.right > innerWidth + 1); }).map(e => e.id || e.textContent);
      return { rong: document.documentElement.scrollWidth <= innerWidth + 1, over, luoi: Math.round(g.height), trong: Math.round(Math.min(g.bottom, innerHeight) - g.top), loc: Math.round(t.height) };
    });
    R.check(`${n}: Cửa hàng không tràn ngang, lưới thấy ít nhất 90 px`, s.rong && !s.over.length && s.trong >= 90, s);
    const vua = await f.locator('body').evaluate(() => {
      const g = document.querySelector('#grid'), cu = g.scrollTop; g.scrollTop = 1e6; const day = q => Math.round([...document.querySelectorAll(q)].pop().getBoundingClientRect().bottom);
      const o = { man: innerHeight, trang: document.documentElement.scrollHeight, nut: day('#buyBtn'), monCuoi: day('#grid .item') }; g.scrollTop = cu; return o;
    });
    R.check(`${n}: Cửa hàng vừa chiều cao màn, thấy nút Thuê, cuộn tới được món cuối`, Math.max(vua.trang, vua.nut, vua.monCuoi) <= vua.man + 1, vua);
    const cuon = root => [...root.querySelectorAll('*')].filter(e => e.offsetWidth && getComputedStyle(e).scrollbarWidth !== 'none').length;
    const c = await f.locator('body').evaluate(() => { const thua = q => { const e = document.querySelector(q); return e.scrollHeight - e.clientHeight; }; return { cuon: [...document.body.querySelectorAll('*')].filter(e => e.offsetWidth && getComputedStyle(e).scrollbarWidth !== 'none').length, khung: Math.round(document.querySelector('aside').clientWidth - document.querySelector('.preview-stage').offsetWidth), nut: thua('.shop-actions'), the: [...document.querySelectorAll('.terms button')].filter(b => b.scrollWidth > b.clientWidth).length }; });
    R.check(`${n}: Cửa hàng không thanh cuộn, chữ và giá không bị cắt, khung nhân vật rộng hết ngang`, !c.cuon && c.nut <= 1 && !c.the && c.khung <= 2, c);
    await openLocker(page, f); await page.waitForTimeout(400);
    R.check(`${n}: Tủ đồ không thanh cuộn`, !await page.locator('#locker').evaluate(cuon)); await page.screenshot({ path: join(dir, `tu-do-${size.join('x')}.png`) });
    const l = await page.evaluate(() => { const w = document.querySelector('.wd'), r = w.getBoundingClientRect(); const over = [...w.querySelectorAll('button,select')].filter(e => { const b = e.getBoundingClientRect(); return b.left < r.left - 1 || b.right > r.right + 1 || b.height < 43.5; }).map(e => e.textContent.slice(0, 30)); return { over, vua: r.left >= -1 && r.right <= innerWidth + 1, rong: Math.round(r.width) }; });
    R.check(`${n}: Tủ đồ không tràn, vùng chạm từ 44 px`, l.vua && !l.over.length, l);
    R.check(`${n}: không có lỗi trang`, !errs.length, errs); await context.close();
  } }));
}
try { if (part !== 'co-man') await chucNang(); if (part !== 'chuc-nang') await coMan(); }
catch (e) { R.check('chạy hết kịch bản', false, e.message.slice(0, 600)); }
await env.close(); R.end();
