// Kiểm Cửa hàng và Tủ đồ trên trang thật: tìm, lọc, bàn phím, mặc, hoàn tác, bộ đã lưu, lỗi mạng, 7 cỡ màn.
// Dùng: node scripts/tu-do/kiem-giao-dien.mjs <thư mục ảnh> [chuc-nang|trang-bi|co-man|tat-ca]
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { launch, openGame, fakeServer, SIZES, report } from './gia-lap.mjs';
import { DAY, catalog, dailyIds } from '../../site/shop-catalog.mjs';

const [dir, part = 'tat-ca'] = process.argv.slice(2); mkdirSync(dir, { recursive: true });
const env = await launch(), R = report('Giao diện ' + part), now = Date.now();
function stock(srv, uid) {
  srv.give(uid, 'vot-la-dua'); srv.give(uid, 'giay-trang-tinh'); srv.give(uid, 'bo-cipu');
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
  const tab = ten => f.locator('nav button', { hasText: ten }).click();
  await tab('Hiệu ứng'); await f.locator('#stateSel option').nth(2).waitFor({ state: 'attached' });
  await page.waitForTimeout(500);
  await f.locator('#q').fill('vot ngan ha');
  const galaxy=f.locator('#grid [data-id=vot-dai-ngan-ha]');
  await galaxy.click();
  R.check('Vợt Ngân hà giữ mã cũ, dùng tên mới trên thẻ và chi tiết', (await galaxy.innerText()).includes('Vợt Ngân hà') && await f.locator('h2').textContent()==='Vợt Ngân hà');
  // Tìm không dấu
  await f.locator('#q').fill('giay may');
  R.check('đang ở mục khác, tìm không dấu vẫn ra đúng món', (await ids(f)).join() === 'giay-may-trang', await ids(f));
  await f.locator('#q').fill('khong co mon nay');
  R.check('không có kết quả thì báo và có nút Bỏ lọc', await f.locator('#grid .empty button').isVisible() && !await f.locator('#buyBtn').isVisible());
  await f.locator('#grid .empty button').click();
  R.check('bỏ lọc hiện lại danh sách', (await ids(f)).length > 5);
  // Lọc loại và trạng thái
  await tab('Trang phục');
  await f.locator('#kindSel').selectOption('Giày'); const giay = await ids(f);
  R.check('lọc theo loại', giay.join() === 'giay-de-neon,giay-gach-bong,giay-may-trang,giay-bam', giay);
  await f.locator('#stateSel').selectOption('soon');
  R.check('lọc sắp hết hạn', (await ids(f)).join() === 'giay-de-neon', await ids(f));
  await tab('Vật phẩm'); await f.locator('#stateSel').selectOption('own');
  R.check('lọc vĩnh viễn hiện món đã sở hữu', (await ids(f)).includes('vot-la-dua'), await ids(f));
  await f.locator('#stateSel').selectOption('all'); await f.locator('#kindSel').selectOption('Vợt');
  R.check('danh sách thường ẩn món đã sở hữu', !(await ids(f)).includes('vot-la-dua'));
  await f.locator('#stateSel').selectOption('none');
  // Bàn phím
  await f.locator('#grid .item').first().focus(); await page.keyboard.press('ArrowRight');
  const at = () => f.locator('#grid').evaluate(g => [...g.querySelectorAll('.item')].indexOf(document.activeElement));
  R.check('mũi tên phải sang thẻ kế', await at() === 1, await at());
  await page.keyboard.press('End'); const last = await at(); await page.keyboard.press('Home');
  R.check('End và Home tới cuối và đầu', last === (await ids(f)).length - 1 && await at() === 0, last);
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('Enter');
  R.check('Enter chọn thẻ, tiêu điểm còn ở lưới', await at() === 1 && await f.locator('#grid .item').nth(1).getAttribute('aria-pressed') === 'true', await at());
  // Escape hủy xác nhận, không mua
  await f.locator('#stateSel').selectOption('all'); await f.locator('[data-id=vot-guong-bac]').click();
  await f.locator('#buyBtn').click(); await f.locator('#confirmYes').waitFor({ timeout: 8000 }); await page.keyboard.press('Escape');
  R.check('Escape đóng xác nhận mà không mua', !await f.locator('#confirmYes').isVisible() && !srv.log.some(l => l[0] === 'pik_shop_buy'));
  // Giữ bộ lọc khi sang Tủ đồ rồi quay lại
  await tab('Trang phục'); await f.locator('#kindSel').selectOption('Giày'); await f.locator('[data-id=giay-may-trang]').click(); await openLocker(page, f);
  await page.locator('.wd [data-f=slot]').selectOption('all');
  R.check('Trang phục có bộ, giày, mũ mặc định, hai món vĩnh viễn và một món thuê, không có vợt', await page.locator('.wd-grid button[data-id]').count() === 6,[errs,await page.locator('.wd-grid').innerText()]);
  await page.locator('#lkToShop').click(); f = page.frameLocator('#shopPreview'); await f.locator('#grid .item').first().waitFor();
  R.check('quay lại Cửa hàng còn nguyên bộ lọc', await f.locator('#kindSel').inputValue() === 'Giày');
  await openLocker(page, f);
  await page.locator('.wd [data-f=slot]').selectOption('all');
  // Tủ đồ: mặc, tháo, hoàn tác
  const it = id => page.locator(`.wd-grid button[data-id="${id}"]`);
  // Vợt nằm ở thẻ Vật phẩm: sang đó bấm rồi quay lại Trang phục
  const vot = async () => { await page.locator('[data-f=the-do]').click(); await it('vot-la-dua').click(); await page.waitForTimeout(450); await page.locator('[data-f=the-mau]').click(); await page.locator('.wd [data-f=slot]').waitFor(); };
  await vot(); await it('giay-trang-tinh').click();
  R.check('mặc hai món, lưu đúng ô', JSON.stringify(await saved(page)) === JSON.stringify({ vot: 'vot-la-dua', giay: 'giay-trang-tinh' }), await saved(page));
  await page.locator('.wd-bar [data-f=undo]').click(); R.check('hoàn tác bỏ món vừa mặc', !(await saved(page)).giay);
  await page.waitForTimeout(450); await it('giay-trang-tinh').click(); await vot(); R.check('chọn lại để tháo', !(await saved(page)).vot); await vot();
  await it('bo-cipu').click();
  const oAo=()=>page.locator('#locker [data-f=o-ao]').getAttribute('title').then(t=>t.replace(' (kích đúp để tháo)',''));
  R.check('ô Áo đổi theo bộ vừa mặc',await oAo()==='Trang phục: Bộ Cipu',await oAo());
  R.check('Bộ Basic không được đánh dấu khi mặc bộ khác',await it('bo-basic').getAttribute('aria-pressed')==='false');
  await it('bo-basic').click();
  R.check('ô Áo về Bộ Basic',await oAo()==='Trang phục: Bộ Basic',await oAo());
  R.check('Về Bộ Basic vẫn giữ vợt và giày',await it('bo-basic').getAttribute('aria-pressed')==='true' && (await saved(page)).vot==='vot-la-dua' && (await saved(page)).giay==='giay-trang-tinh');
  // Bộ đã lưu
  await page.locator('.wd [data-f=set0]').click(); await page.locator('.wd-set input').fill('Đi biển'); await page.locator('.wd-set button').first().click();
  R.check('lưu bộ có tên', await page.locator('.wd [data-f=set0]').innerText() === 'Đi biển');
  await page.locator('.wd-bar [data-f=reset]').click(); R.check('về mặc định tháo hết', !Object.keys(await saved(page)).length);
  await page.locator('.wd-set button', { hasText: 'Mặc bộ này' }).click(); R.check('mặc lại bộ đã lưu', (await saved(page)).vot === 'vot-la-dua' && (await saved(page)).giay === 'giay-trang-tinh');
  await page.screenshot({ path: join(dir, 'tu-do-bo-da-luu.png') });
  // Trạng thái
  R.check('ẩn món hết hạn và chưa có', await it('pock').count() === 0 && await it('vot-song-dien').count() === 0);
  await page.locator('.wd [data-f=state]').selectOption('soon'); R.check('lọc sắp hết hạn trong Tủ đồ', await it('giay-de-neon').count() === 1 && await page.locator('.wd-grid button[data-id]').count() === 1);
  await page.locator('.wd [data-f=state]').selectOption('all');
  await page.locator('.wd-grid button').first().focus(); await page.keyboard.press('ArrowDown');
  R.check('mũi tên xuống trong Tủ đồ', await page.evaluate(() => [...document.querySelectorAll('.wd-grid button')].indexOf(document.activeElement)) > 0);
  // Tải lại trang: lựa chọn còn
  await page.reload(); await page.waitForFunction(() => window.__pik && document.querySelector('#hShop')?.onclick);
  R.check('tải lại trang vẫn còn đồ và bộ đã lưu', (await saved(page)).vot === 'vot-la-dua' && await page.evaluate(() => JSON.parse(localStorage.getItem('pik_equip')).cosmetics.sets.moon[0].name) === 'Đi biển');
  // Món chưa có chỉ thử trong Cửa hàng
  f = await openShop(page); await tab('Vật phẩm'); await f.locator('#kindSel').selectOption('Vợt');
  await f.locator('[data-id=vot-song-dien]').click();
  R.check('thử vợt ở Cửa hàng không đổi vợt đang mặc', (await saved(page)).vot==='vot-la-dua' && /\+1%/.test(await f.locator('#info').innerText()));
  // Lỗi mạng
  await openLocker(page, f); srv.down = true; await page.locator('#lkToShop').click(); f = page.frameLocator('#shopPreview');
  await f.locator('#status button', { hasText: 'Tải lại' }).waitFor({ timeout: 20000 }); R.check('Cửa hàng mất mạng có nút Tải lại, khóa mua, không hiện ví 0 Sao', await f.locator('#buyBtn').isDisabled() && !/0/.test(await f.locator('#bal').innerText())); await page.screenshot({ path: join(dir, 'cua-hang-mat-mang.png') });
  await f.locator('#locker').click(); await page.locator('[data-f=the-mau]').click(); await page.locator('.wd button', { hasText: 'Thử lại' }).waitFor({ timeout: 20000 });
  R.check('Tủ đồ mất mạng có nút Thử lại, lựa chọn còn', (await saved(page)).vot === 'vot-la-dua'); await page.screenshot({ path: join(dir, 'tu-do-mat-mang.png') });
  srv.down = false; await page.locator('.wd button', { hasText: 'Thử lại' }).click(); await page.locator('.wd .wd-grid').waitFor(); R.check('có mạng lại thì Thử lại chạy được', true);
  R.check('không có lỗi trang', !errs.length, errs); await context.close();
}

// Sáu vợt ở Vật phẩm, bốn đôi giày ở Trang phục cùng món vốn có của game (Trung 25/12/2026), thử trên điện thoại và máy tính với kho trống.
async function trangBi() {
  const vot = catalog.filter(i => i.group === 'Vợt').map(i => i.id), giay = catalog.filter(i => i.group === 'Giày').map(i => i.id), mon = [...vot, ...giay];
  // Chọn ngày có khuyến mãi cả vợt lẫn giày để kiểm giá giảm.
  let ngay = 0; while (![vot, giay].every(l => dailyIds(now + ngay * DAY).some(i => l.includes(i)))) ngay++;
  const gio = () => Date.now() + ngay * DAY, deals = dailyIds(gio()), giam = vot.find(i => deals.includes(i)), thuong = giay.find(i => !deals.includes(i));
  for (const size of [[390, 844], [1366, 768]]) {
    const n = size.join('×'), srv = fakeServer({ now: gio }), uid = 'thu-tb-' + size[0], me = srv.user(uid);
    const { page, context, errs } = await openGame(env, srv, { uid, size }); page.setDefaultTimeout(10000);
    let f = await openShop(page); await page.waitForTimeout(500);
    const tab = ten => f.locator('nav button', { hasText: ten }).click(), loai = k => f.locator('#kindSel').selectOption(k), the = id => f.locator(`#grid [data-id="${id}"]`);
    const sao = async () => Number((await f.locator('#bal').innerText()).replace(/\D/g, ''));
    // New đứng đầu và chỉ có khi mùa đang mở (kiem-do-mua.mjs kiểm riêng)
    R.check(`${n}: bốn mục đúng thứ tự`, (await f.locator('nav button').allInnerTexts()).filter((t, i) => i || t !== 'New').join() === 'Trang phục,Vật phẩm,Hiệu ứng,Giảm giá', await f.locator('nav button').allInnerTexts());
    await tab('Trang phục');
    R.check(`${n}: Trang phục có sáu bộ quần áo rồi năm đôi giày`, (await ids(f)).join() === [...catalog.filter(i => i.group === 'Trang phục').map(i => i.id), ...giay, 'giay-bam'].join(), await ids(f));
    R.check(`${n}: ô lọc của Trang phục là Quần áo, Giày`, (await f.locator('#kindSel option').allInnerTexts()).join() === 'Chọn loại,Quần áo,Giày');
    await tab('Vật phẩm'); const tatCa = await ids(f);
    R.check(`${n}: Vật phẩm đủ sáu vợt cùng món vốn có, không có giày`, vot.every(i => tatCa.includes(i)) && !tatCa.some(i => i.startsWith('giay-')) && ['bang-song', 'vot-carbon', 'bang-tran'].every(i => tatCa.includes(i)) && !tatCa.some(i => ['bong-sang', 'vet-sao'].includes(i)) && new Set(tatCa).size === tatCa.length, tatCa);
    await loai('Vợt'); R.check(`${n}: lọc Vợt gồm vợt vốn có và sáu vợt chuyển sang`, (await ids(f)).filter(i => vot.includes(i)).length === 6 && (await ids(f)).every(i => i.startsWith('vot-')), await ids(f));
    // Khung ảnh bằng nhau, đổi món đang chọn không làm nhảy hàng.
    const khung = () => f.locator('#grid .item').evaluateAll(a => a.map(e => { const g = e.parentNode, r = e.getBoundingClientRect(), t = e.querySelector('.art').getBoundingClientRect(); return [r.top + g.scrollTop, r.height, t.height].map(Math.round); }));
    await the('vot-carbon').click(); const k1 = await khung(); await the('vot-dai-ngan-ha').click(); const k2 = await khung();
    R.check(`${n}: khung ảnh vợt cùng cỡ, chọn món khác không nhảy hàng`, JSON.stringify(k1) === JSON.stringify(k2) && new Set(k1.map(k => k[2])).size === 1, [k1, k2]);
    const cat = await the('vot-dai-ngan-ha').locator('.art > i').evaluate(e => { const r = e.getBoundingClientRect(), c = e.parentNode.getBoundingClientRect(); return { tiLe: r.width / r.height, lot: r.width <= c.width + 1 && r.height <= c.height + 1 }; });
    R.check(`${n}: ảnh vợt giữ tỉ lệ cắt`, Math.abs(cat.tiLe - 1.32) < .03 && cat.lot, cat);
    // Mọi món dùng chung một kiểu hình: nền trong, không bệ, từ items/o.
    const hinh = await page.evaluate(() => Promise.all(window.__pik.items.ITEMS.map(async i => { const m = new Image(); m.src = 'items/o/' + i.id + '.webp'; try { await m.decode(); return ''; } catch { return i.id; } })));
    R.check(`${n}: mọi món vốn có đều có hình không bệ`, !hinh.some(Boolean), hinh.filter(Boolean));
    await tab('Trang phục'); await loai('Giày'); const canh = await f.locator('#grid .item .art > i').evaluateAll(a => a.map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), !!getComputedStyle(e).backgroundImage.match(/url/)].join(); }));
    R.check(`${n}: Giày bám sân và bốn đôi còn lại cùng cỡ hình`, canh.length === 5 && new Set(canh).size === 1, canh);
    await the('giay-bam').click(); await f.locator('#fitArt[aria-label]').waitFor(); R.check(`${n}: thử giày vốn có ngay trên nhân vật`, await f.locator('#fitArt').isVisible() && await f.locator('#untry').isVisible());
    await tab('Vật phẩm'); await loai('Vợt'); await the('vot-dai-ngan-ha').click();
    // Chỉ số, ba thời hạn, nhân vật cầm thử.
    R.check(`${n}: vợt có chỉ số, đủ thuê 7 ngày, 30 ngày, mua đứt và thử trên nhân vật`, (await f.locator('#info').innerText()).includes('Lực +1% · Khoảng Chuẩn +1%') && await f.locator('.terms button').count() === 3 && await f.locator('#fitArt').isVisible(), await f.locator('#info').innerText());
    await the('vot-carbon').click(); R.check(`${n}: món vốn có cũng thuê 7 ngày, 30 ngày, mua đứt`, (await f.locator('.terms button').allInnerTexts()).map(t => t.replace(/\D/g, '')).join() === '7250,30700,2100', await f.locator('.terms button').allInnerTexts());
    await the('vot-vang').click(); R.check(`${n}: Vợt vàng chỉ nhận từ thành tích`, !await f.locator('.terms').isVisible() && await f.locator('#buyBtn').isDisabled() && (await f.locator('#buyBtn').innerText()).includes('Vô địch'));
    const nut = await f.locator('body').evaluate(() => { const a = document.querySelector('.shop-actions').getBoundingClientRect(), b = document.querySelector('#buyBtn').getBoundingClientRect(); return [b.left - a.left, a.right - b.right, a.width].map(Math.round); });
    const doc = size[0] < size[1] && size[0] < 900;
    R.check(`${n}: nút của món thành tích đúng vị trí`, doc ? (nut[0] > nut[2] / 2 && nut[1] <= 16) : (Math.abs(nut[0] - nut[1]) <= 1 && nut[0] < 16), nut);
    // Thuê vợt đang giảm giá.
    const mua = async ten => { await f.locator('#buyBtn').click(); await f.locator('#confirmYes').click(); await f.locator('#status', { hasText: ten }).waitFor(); };
    let vi = me.stars; await the(giam).click(); await f.locator('.terms button').nth(0).click();
    const gia = Math.round(catalog.find(i => i.id === giam).week * .8);
    R.check(`${n}: vợt khuyến mãi hiện −20% ở Vật phẩm`, (await the(giam).innerText()).includes('−20%') && (await the(giam).locator('.price').innerText()).includes(String(gia)));
    await mua('Đã thuê 7 ngày');
    R.check(`${n}: thuê vợt trừ đúng giá, còn hạn 7 ngày`, vi - me.stars === gia && !me.inv[giam].permanent && await sao() === me.stars && (await the(giam).innerText()).includes('Còn 7 ngày'), [vi, me.stars]);
    // Mua đứt giày không giảm giá.
    await tab('Trang phục'); await loai('Giày'); R.check(`${n}: lọc Giày gồm bốn đôi và Giày bám sân`, (await ids(f)).join() === [...giay, 'giay-bam'].join(), await ids(f));
    vi = me.stars; await the(thuong).click(); await f.locator('.terms button').nth(2).click(); await mua('Đã sở hữu vĩnh viễn');
    R.check(`${n}: mua đứt giày đúng giá, rời danh sách`, vi - me.stars === catalog.find(i => i.id === thuong).buy && me.inv[thuong].permanent && await the(thuong).count() === 0, [vi, me.stars]);
    await f.locator('#stateSel').selectOption('own'); R.check(`${n}: lọc Vĩnh viễn ở Trang phục thấy giày vừa mua`, (await ids(f)).join() === thuong, await ids(f)); await f.locator('#stateSel').selectOption('all');
    // Mua món vốn có: số Sao và quyền mua các món còn lại cập nhật theo.
    vi = me.stars; await the('giay-bam').click(); await f.locator('.terms button').nth(0).click(); await mua('Đã thuê 7 ngày Giày bám sân');
    R.check(`${n}: thuê món vốn có, số Sao hai bên khớp`, vi - me.stars === 200 && await sao() === me.stars && await f.locator('body').evaluate(() => window.__shopClient.state.stars) === me.stars, [vi, me.stars]);
    await tab('Giảm giá'); const hienGiam = await ids(f), an = ['mu-luoi-trai', 'kinh-the-thao', 'bang-do-soc', 'mu-bucket', thuong];
    R.check(`${n}: Giảm giá vẫn gồm vợt và giày theo ngày`, hienGiam.join() === catalog.filter(i => deals.includes(i.id) && !an.includes(i.id)).map(i => i.id).join() || hienGiam.length === deals.filter(i => !an.includes(i)).length && hienGiam.every(i => deals.includes(i)), [hienGiam, deals]);
    await tab('Hiệu ứng'); R.check(`${n}: Hiệu ứng không lẫn vợt, giày`, (await ids(f)).length === 10 && !(await ids(f)).some(i => mon.includes(i)), await ids(f));
    await f.locator('#q').fill('vot'); R.check(`${n}: tìm ở mục khác vẫn quét cả cửa hàng`, (await ids(f)).filter(i => vot.includes(i)).length === 6 && (await ids(f)).includes('vot-carbon'), await ids(f));
    await f.locator('#q').fill(''); await page.screenshot({ path: join(dir, `trang-bi-hieu-ung-${size[0]}.png`) });
    // Tủ đồ: vợt ở Vật phẩm, giày ở Trang phục, mỗi ô một món.
    await f.locator('#locker').click(); await page.locator('.wd .wd-grid').waitFor();
    const o = k => page.locator(`#locker .lk-hero [data-f=o-${k}]`), mo = id => page.locator(`#locker .wd-grid [data-id="${id}"]`), xem = () => page.locator('#locker .wd-bar .wd-say').innerText();
    await page.evaluate(() => { for (const id of ['vot-carbon']) window.__pik.items.give(id); });
    await o('vot').click(); await mo('vot-carbon').click(); await mo(giam).click();
    R.check(`${n}: vợt thuê thay Vợt carbon trong ô Vợt`, await mo(giam).getAttribute('aria-pressed') === 'true' && await mo('vot-carbon').getAttribute('aria-pressed') === 'false' && !(await o('vot').getAttribute('title')).includes('carbon') && !(await xem()).includes('Lực +2%'), [await o('vot').getAttribute('title'), await xem()]);
    await page.screenshot({ path: join(dir, `tu-do-trung-o-${size[0]}.png`) });
    await mo('vot-carbon').click();
    R.check(`${n}: chọn lại Vợt carbon thì món thuê được tháo, chỉ số đổi theo`, await mo('vot-carbon').getAttribute('aria-pressed') === 'true' && (await o('vot').getAttribute('title')).includes('carbon') && (await xem()).includes('Lực +2%') && !(await saved(page)).vot, await xem());
    await page.waitForTimeout(450); await mo(giam).click(); await page.waitForTimeout(450); await mo(giam).click();
    R.check(`${n}: bấm lại để tháo món thuê, Vợt carbon có tác dụng lại`, (await o('vot').getAttribute('title')).includes('carbon') && (await xem()).includes('Lực +2%'), await xem());
    await o('giay').click(); await mo('giay-bam').click(); await mo(thuong).click(); await page.waitForTimeout(450);
    R.check(`${n}: ô Giày mở thẻ Trang phục`, await page.locator('#lkTabs [aria-checked=true]').innerText() === 'Trang phục'); await page.locator('[data-f=the-do]').click();
    R.check(`${n}: ô Giày cũng chỉ tính một món`, !(await xem()).includes('Tốc độ +2%') && (await xem()).includes('Tốc độ +1%'), await xem());
    // Quay lại Cửa hàng từ Vật phẩm: mở đúng Vật phẩm.
    await page.locator('#lkToShop').click(); f = page.frameLocator('#shopPreview'); await f.locator('#grid .item').first().waitFor();
    R.check(`${n}: từ Vật phẩm quay lại đúng mục Vật phẩm`, await f.locator('nav [aria-pressed=true]').innerText() === 'Vật phẩm');
    R.check(`${n}: Cửa hàng không có lỗi trang`, !errs.length, errs); await context.close();
  }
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
try { const chay = p => part === 'tat-ca' || part === p; if (chay('chuc-nang')) await chucNang(); if (chay('trang-bi')) await trangBi(); if (chay('co-man')) await coMan(); }
catch (e) { R.check('chạy hết kịch bản', false, e.message.slice(0, 600)); }
await env.close(); R.end();
