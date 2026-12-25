// Kiểm năm vợt đặc biệt mới và nhãn Dấu ấn: tắt công tắc (chỉ trong bài kiểm) thì không thấy gì; mở thì đếm, nhận, cầm, mượn Dấu ấn, báo trong trận đúng. Máy chủ giả.
// Dùng: node scripts/tu-do/kiem-vot-dac-biet.mjs <thư mục ảnh>
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { launch, openGame, fakeServer, report, SIZES } from './gia-lap.mjs';
import { startMatch } from './phong-chup.mjs';
import { VOT_DB } from '../../site/vot-dac-biet.mjs';
import { SEASON } from '../../site/world-tour.mjs';

const dir = process.argv[2] || '.'; mkdirSync(dir, { recursive: true });
const R = report('Vợt đặc biệt'), env = await launch(), srv = fakeServer(), TAM = SEASON.events.map(e => e.id);
const wtr = o => ({ v: 1, season: 'mua-1', owned: { 'vot-binh-minh-ho-tay': 1 }, seen: ['vot-binh-minh-ho-tay'], eq: {}, applied: [], played: [], won: [], finals: [], champs: [], pairs: {}, comebacks: [], ...o });
const mo = async (uid, { bat = true, tour = {}, seed = {}, ...o } = {}) => { const g = await openGame(env, srv, { uid, seed: { ['pik_wtr_v1:' + (uid ? 'u:' + uid : 'guest')]: wtr(tour), ...seed }, ...o }); await g.page.evaluate(b => { window.__pik.dauAn.mo = b; }, bat); return g; };
const vaoThe = async page => { await page.click('#hWal'); await page.locator('#lkTabs button', { hasText: 'World Tour' }).click(); await page.waitForSelector('#lkGrid [data-id="ao-legend"]'); await page.waitForTimeout(500); };
const the = (page, id) => page.locator(`#lkGrid [data-id="${id}"]`), chu = async (page, id) => (await the(page, id).innerText()).replace(/\s+/g, ' '), cau = async page => (await page.locator('#locker .wd-bar').innerText()).replace(/\s+/g, ' ');
const luu = (page, k) => page.evaluate(k => JSON.parse(localStorage.getItem(k)), k), nhan = page => page.evaluate(() => { const e = document.querySelector('#daChip'); return e.hidden ? '' : e.innerText.replace(/\s+/g, ' '); });
const DAT = { tour: { champs: TAM, comebacks: ['a', 'b', 'c'] }, seed: { pik_daily: { day: '2026-12-01', prog: 0, done: false, streak: 1, last: '2026-12-01', tong: 12 } } };

{ // công tắc tắt: đủ điều kiện cũng không hiện, không báo, không ghi
  const { page, context, errs } = await mo('a', { ...DAT, bat: false, prefs: { me: 'truu', diff: 'hard' } }); await vaoThe(page);
  R.check('tắt: vẫn 50 món, không có vợt mới', await page.locator('#lkGrid .wd-grid button').count() === 50 && !await the(page, 'vot-legend').count() && /\d+\/50/.test(await cau(page)), await cau(page));
  R.check('tắt: không nhắc tới Dấu ấn', !/Dấu ấn/.test(await page.locator('#locker').innerText())); await page.click('#lkBack'); await startMatch(page); await page.waitForTimeout(700);
  R.check('tắt: trong trận không có nhãn', await nhan(page) === ''); await page.evaluate(() => { const s = window.__dbg().score; s[0] = 11; s[1] = 0; window.__pik.gn.api().over(0); }); await page.waitForTimeout(500);
  R.check('tắt: thắng 11–0 không ghi gì', !((await luu(page, 'pik_items')) || []).length && !await page.locator('#over .dDone').count()); R.check('tắt: không tải hiệu ứng', !await page.evaluate(() => performance.getEntriesByType('resource').some(x => /dau-an-fx/.test(x.name)))); R.check('tắt: không lỗi trang', !errs.length, errs); await context.close();
}
{ // mở công tắc: tiến độ, cầm LEGEND, mượn Dấu ấn
  const { page, context, errs } = await mo('a', { ...DAT, prefs: { me: 'truu' } }); await vaoThe(page);
  R.check('mở: thêm năm vợt', await page.locator('#lkGrid .wd-grid button').count() === 55 && (await Promise.all(VOT_DB.map(v => the(page, v.id).count()))).every(n => n === 1));
  R.check('LEGEND đã có, bốn vợt kia còn tiến độ', /Đã có/.test(await chu(page, 'vot-legend')) && /3\/5/.test(await chu(page, 'vot-phuong-hoang')) && /12\/30/.test(await chu(page, 'vot-ba-muoi-ngay')) && /Chưa có/.test(await chu(page, 'vot-thu-khoa')) && /Chưa có/.test(await chu(page, 'vot-trang-luoi')));
  await the(page, 'vot-trang-luoi').click(); await page.waitForTimeout(300); R.check('bấm vợt chưa có: nói Dấu ấn, không cầm', /Chốt hạ/.test(await cau(page)) && !(await luu(page, 'pik_equip'))?.cosmetics?.byCharacter?.truu?.vot, await cau(page));
  await page.waitForTimeout(300); /* quá nhịp kích đúp: hai thẻ có thể cuộn về cùng một chỗ */ await the(page, 'vot-legend').click(); await page.waitForTimeout(400); await page.locator('#lkTabs button', { hasText: 'Lối chơi' }).click(); await page.locator('#lkTabs button', { hasText: 'World Tour' }).click(); await page.waitForTimeout(500);
  const o = page.locator('[data-f=muon]'); R.check('cầm LEGEND, chưa có vợt nào khác: nói mượn được của vợt nào, không có ô chọn', /Mượn được/.test(await cau(page)) && !await o.count(), await cau(page)); await page.screenshot({ path: join(dir, 'legend.png') });
  const lai = async () => { await page.locator('#lkTabs button', { hasText: 'Lối chơi' }).click(); await page.locator('#lkTabs button', { hasText: 'World Tour' }).click(); await page.waitForTimeout(400); };
  await page.evaluate(() => window.__pik.items.give('vot-vang')); await lai(); R.check('có Vợt vàng: tự mượn Bản lĩnh, một lựa chọn thì không cần ô chọn', /Đang mượn Bản lĩnh/.test(await cau(page)) && !await o.count(), await cau(page));
  await page.evaluate(() => window.__pik.items.give('vot-trang-luoi')); await lai(); const ds = await o.locator('option').allInnerTexts(); R.check('có thêm Trắng Lưới: chọn giữa Bản lĩnh và Chốt hạ', JSON.stringify(ds) === JSON.stringify(['Bản lĩnh', 'Chốt hạ']), ds); await o.selectOption({ label: 'Chốt hạ' }); await page.waitForTimeout(300); await page.screenshot({ path: join(dir, 'legend-muon.png') });
  R.check('chọn Chốt hạ thì được lưu', (await luu(page, 'pik_equip')).muon === 'vot-trang-luoi' && /Chốt hạ/.test(await cau(page)), await cau(page)); R.check('mở: không lỗi trang', !errs.length, errs);
  await page.click('#lkBack'); await startMatch(page); await page.waitForTimeout(700); R.check('vào trận: LEGEND dùng Dấu ấn đã mượn', await page.evaluate(() => [window.__pik.dauAn.cur?.id, window.__pik.dauAn.cur?.ma].join()) === 'vot-legend,vot-trang-luoi'); await context.close();
}
{ // nhận vợt trong lúc chơi
  const { page, context, errs } = await mo('b', { prefs: { me: 'lan', diff: 'hard' } }); await startMatch(page); await page.waitForTimeout(500);
  await page.evaluate(() => { const s = window.__dbg().score; s[0] = 11; s[1] = 0; window.__pik.gn.api().over(0); }); await page.waitForTimeout(600); const t = await page.locator('#over .dDone').allInnerTexts();
  R.check('thắng 11–0 mức Khó: nhận Vợt Trắng Lưới, báo một lần', t.filter(x => /Vợt Trắng Lưới/.test(x)).length === 1 && (await luu(page, 'pik_items')).includes('vot-trang-luoi'), t); await page.screenshot({ path: join(dir, 'nhan-vot.png') });
  R.check('nhận vợt: không lỗi trang', !errs.length, errs); await context.close();
}
for (const [vot, ten] of [['vot-legend', ''], ['vot-binh-minh-ho-tay', ''], ['vot-phuong-hoang', '']]) { // nhãn trong trận
  const { page, context, errs } = await mo(null, { prefs: { me: 'truu', diff: 'hard' } }); await page.evaluate(v => { window.__pik.dauAn.thu = v; }, vot); await startMatch(page); await page.waitForTimeout(600); const n = await nhan(page);
  R.check(`${vot}: nhãn lúc vào trận`, n === ten, n); R.check(`${vot}: không lỗi trang`, !errs.length, errs); await context.close();
}
for (const [vot, ten, giam] of [['vot-phuong-hoang', 'lông vũ', false], ['vot-trang-luoi', 'vòng sóng', false], ['vot-legend', 'không có hạt', false], ['vot-phuong-hoang', 'máy giảm chuyển động', true]]) { // hiệu ứng ghi điểm
  const uid = 'fx' + vot + giam, { page, context, errs } = await mo(uid, { tour: { champs: TAM, comebacks: ['a', 'b', 'c', 'd', 'e'] }, prefs: { me: 'su' }, seed: { pik_items: ['vot-trang-luoi'], pik_equip: { vot: 'vot-go', bong: null, giay: null, kinh: null, pk: [], cosmetics: { owner: uid, v: 1, byCharacter: { su: { vot } } } } } });
  if (giam) await page.emulateMedia({ reducedMotion: 'reduce' }); await page.evaluate(() => window.__pik.wt.rewards('su')); await startMatch(page); await page.waitForFunction(() => window.__pik.dauAn.fx, null, { timeout: 15000 }).catch(() => {});
  const n = await page.evaluate(async () => { const F = window.__pik.dauAn.fx, ra = [F?.dem()]; window.__dbg().score[0]++; await new Promise(r => setTimeout(r, 500)); ra.push(F?.dem()); await new Promise(r => setTimeout(r, 6000)); ra.push(F?.dem()); return ra; }), co = !giam && vot !== 'vot-legend';
  R.check(`${vot}, ${ten}: ghi điểm ${co ? 'có hiệu ứng rồi tan hết' : 'không có hạt'}`, n[0] === 0 && (co ? n[1] > 0 && n[1] < 20 : n[1] === 0) && n[2] === 0, n); R.check(`${vot}, ${ten}: không lỗi trang`, !errs.length, errs); await context.close();
}
for (const size of SIZES) { // nhãn không đè dòng nhắc giao bóng, bảng điểm, nút; Tủ đồ không tràn chữ
  const { page, context } = await mo('a', { ...DAT, size, prefs: { me: 'truu', diff: 'hard' } }); await vaoThe(page); await the(page, 'vot-legend').click(); await page.waitForTimeout(300); await page.locator('#lkTabs button', { hasText: 'Lối chơi' }).click(); await page.locator('#lkTabs button', { hasText: 'World Tour' }).click(); await page.waitForTimeout(400);
  const tran = await page.evaluate(() => [...document.querySelectorAll('#lkTabs button,#lkGrid button,#locker .wd-bar button')].filter(b => b.offsetWidth && b.scrollWidth > b.clientWidth + 1).map(b => b.textContent.trim()).concat(document.documentElement.scrollWidth > innerWidth ? ['cả trang'] : [])); R.check(`${size.join('×')}: Tủ đồ không tràn chữ`, !tran.length, tran);
  await page.click('#lkBack'); await page.evaluate(() => { window.__pik.dauAn.thu = 'vot-thu-khoa'; }); await startMatch(page); await page.waitForTimeout(1500); const de = await page.evaluate(() => { const n = document.getElementById('daChip'); n.innerHTML = '<b>Bài bản</b><span>+1 Hứng khởi</span>'; n.hidden = false; const h = document.getElementById('hint'); h.hidden = false; h.textContent = 'Bóng trả giao cũng phải nảy rồi mới được đánh.'; // dòng nhắc luật dài nhất trong pha
    const c = document.querySelector('#daChip').getBoundingClientRect(); if (c.left < 0 || c.right > innerWidth || !c.width) return ['ra ngoài màn hình']; return ['serveHelp', 'hint', 'toast', 'meter', 'nP', 'sP', 'bMore', 'bPause', 'tourTag', 'dailyTag'].filter(i => { const e = document.getElementById(i); if (!e || e.hidden) return; const r = document.createRange(); r.selectNodeContents(e); const b = i === 'serveHelp' || i === 'hint' ? r.getBoundingClientRect() : e.getBoundingClientRect(); return b.width && b.left < c.right && b.right > c.left && b.top < c.bottom && b.bottom > c.top; }); });
  R.check(`${size.join('×')}: nhãn Dấu ấn không đè lên gì`, !de.length, de); await page.screenshot({ path: join(dir, `nhan-${size.join('x')}.png`) }); await context.close();
}
{ // Kệ vợt trong Thành tựu: năm vợt đã mở, vợt suy từ thành tích cũng được tính, nút Đi ngay tới đúng chỗ
  const { page, context, errs } = await mo('ke', { tour: { champs: TAM }, seed: { pik_luu_cua: 'ke', pik_items: ['vot-trang-luoi'] } }); await page.waitForTimeout(500);
  const ke = async () => { await page.click('#snHome'); await page.locator('[data-bo="all"]').click(); await page.locator('[data-bo="keVot"]').first().click(); await page.waitForSelector('[data-o="vot-legend"]'); };
  await ke(); const o = id => page.locator(`[data-o="${id}"]`), t = await page.locator('[data-btpage="bo"]').innerText();
  R.check('kệ: không còn vợt “Sắp có”', !/Sắp có/.test(t)); R.check('kệ: LEGEND và Trắng Lưới đã có, Thủ Khoa chưa', /Đã có/.test(await o('vot-legend').innerText()) && /Đã có/.test(await o('vot-trang-luoi').innerText()) && !/Đã có/.test(await o('vot-thu-khoa').innerText()));
  R.check('kệ: đủ hình', await page.locator('[data-btpage="bo"] img').evaluateAll(x => x.every(i => i.complete && i.naturalWidth > 0))); await page.screenshot({ path: join(dir, 'ke-vot.png') });
  await o('vot-thu-khoa').click(); await page.locator('[data-di="vot-thu-khoa"]').click(); await page.waitForTimeout(600); R.check('kệ: Thủ Khoa dẫn tới Học viện', await page.locator('#prac').isVisible()); R.check('kệ: không lỗi trang', !errs.length, errs); await context.close();
}
await env.close(); R.end();
