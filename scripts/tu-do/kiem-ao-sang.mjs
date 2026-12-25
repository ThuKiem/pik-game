// Vệt sáng trên ba bộ World Tour hiếm nhất: có ở sảnh và Tủ đồ, nằm đúng lên tranh, chỉ phủ họa tiết, đổi bộ khác thì mất, máy giảm chuyển động thì không thấy.
// Dùng: node scripts/tu-do/kiem-ao-sang.mjs [thư mục chụp]
import { launch, openGame, fakeServer, report, KEYS } from './gia-lap.mjs';
import { quaTour } from '../../site/do-tour.mjs';
const out = process.argv[2], BO = ['ao-phuong-hoang', 'ao-song-kiem', 'ao-legend'], TAT = quaTour.map(x => x.id), env = await launch(), srv = fakeServer(), R = report('Vệt sáng trên áo');
const mo = (uid, me, bo, size = [390, 844]) => openGame(env, srv, { uid, size, prefs: { me, sanhDo: true }, seed: { ['pik_wtr_v1:u:' + uid]: { v: 1, season: 'mua-1', owned: Object.fromEntries(TAT.map(i => [i, 1])), seen: TAT, eq: {}, applied: [], played: [], won: [], finals: [], champs: [], pairs: {}, comebacks: [] },
  pik_equip: { mv: 1, vot: 'vot-go', bong: null, giay: null, kinh: null, pk: [], outfits: { owner: uid, byCharacter: { [me]: bo } } } } });
const lop = (page, cha) => page.waitForFunction(c => document.querySelector(c + ' > .ao-sang'), cha, { timeout: 25000 }).then(() => true, () => false);
const khop = (page, a) => page.evaluate(a => { const x = document.querySelector(a).getBoundingClientRect(), y = document.querySelector(a + ' + .ao-sang').getBoundingClientRect(); return Math.max(...['left', 'top', 'width', 'height'].map(k => Math.abs(x[k] - y[k]))); }, a);
// phần tranh được phủ sáng, và phần đó có nằm gọn trong bộ đồ không
const phu = (page, a) => page.evaluate(async a => { const u = document.querySelector(a + ' + .ao-sang').style.maskImage.slice(5, -2), i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); const p = g.getImageData(0, 0, i.width, i.height).data; let n = 0; for (let k = 3; k < p.length; k += 4) n += p[k] > 100; return +(n / (p.length / 4) * 100).toFixed(2); }, a);
try {
  for (const [q, me] of KEYS.entries()) {
    const { page, errs, context } = await mo('s-' + me, me, BO[q % 3]); const co = await lop(page, '#hCharHit'); R.check(`${me}, ${BO[q % 3]}: sảnh có vệt sáng`, co);
    if (co) { const d = await khop(page, '#hBig'), p = await phu(page, '#hBig'); R.check(`${me}: khớp tranh, chỉ phủ họa tiết`, d < 1.5 && p > .4 && p < 9, { lech: d, phu: p }); if (out) await page.screenshot({ path: `${out}/sang-${me}.png` }); }
    R.check(`${me}: không lỗi trang`, !errs.length, errs); await context.close();
  }
  const { page, errs, context } = await mo('s-doi', 'truu', 'ao-legend', [844, 390]); await lop(page, '#hCharHit'); await page.click('#hWal');
  R.check('Tủ đồ có vệt sáng, khớp tranh', await lop(page, '.lk-hero') && await khop(page, '#lkArt') < 1.5);
  await page.locator('#lkTabs button', { hasText: 'World Tour' }).click(); await page.locator('#lkGrid [data-id="ao-nha-vo-dich"]').click(); await page.waitForTimeout(1500);
  R.check('đổi bộ khác: Tủ đồ hết vệt sáng', await page.locator('.lk-hero > .ao-sang').count() === 0);
  await page.click('#lkBack'); await page.waitForFunction(() => !document.querySelector('#hCharHit > .ao-sang'), null, { timeout: 8000 }).catch(() => {}); R.check('đổi bộ khác: sảnh hết vệt sáng', await page.locator('#hCharHit > .ao-sang').count() === 0);
  await page.click('#hWal'); await page.locator('#lkTabs button', { hasText: 'World Tour' }).click(); await page.locator('#lkGrid [data-id="ao-phuong-hoang"]').click(); R.check('mặc lại: vệt sáng trở lại', await lop(page, '.lk-hero'));
  await page.emulateMedia({ reducedMotion: 'reduce' }); R.check('giảm chuyển động: không hiện', await page.locator('.lk-hero > .ao-sang').evaluate(e => getComputedStyle(e).display) === 'none');
  R.check('đổi bộ: không lỗi trang', !errs.length, errs); await context.close();
} finally { await env.close(); }
R.end();
