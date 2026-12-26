// Hình món của bộ trang phục theo nhân vật: nữ thấy áo và váy, nam thấy áo và quần short, ở Tủ đồ, ô bên nhân vật và Cửa hàng. Máy chủ giả.
// Dùng: node scripts/tu-do/kiem-hinh-nam-nu.mjs <thư mục ảnh> [nhân vật,... để chia lượt chạy]
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { launch, openGame, fakeServer, report } from './gia-lap.mjs';
import { quaTour } from '../../site/do-tour.mjs';
import { seasons } from '../../site/do-mua.mjs';

const dir = process.argv[2] || '.'; mkdirSync(dir, { recursive: true });
const R = report('Hình món nam, nữ'), env = await launch();
const T = Math.max(...seasons.map(s => s.from)) + 5 * 86400000; // lúc mọi mùa đã mở bán
const gio = `{const D=Date,l=${T}-D.now();window.Date=class extends D{constructor(...a){super(...(a.length?a:[D.now()+l]))}static now(){return D.now()+l}}}`;
const CO = ['bo-tet', 'bo-trung-thu'], CHUA = ['bo-halloween', 'bo-mua-dong', 'bo-mua-he', 'bo-mua-xuan', 'bo-giang-sinh', 'bo-nam-moi'],
  BAN = ['bo-san-co-co-dien', 'bo-neon-dem', 'bo-pho-den-long', 'bo-cipu', 'bo-retro-80', 'bo-mua-nhiet-doi']; // món đã mua nằm ở Tủ đồ, chưa mua ở Cửa hàng
const NGUOI = process.argv[3]?.split(',') || ['truu', 'minh', 'moon', 'lan'];
const wtr = { v: 1, season: 'mua-1', owned: Object.fromEntries(quaTour.map(x => [x.id, 1])), seen: quaTour.map(x => x.id), eq: {}, applied: [], played: [], won: [], finals: [], champs: [], pairs: {}, comebacks: [] };
// Hình mà các thẻ đang trỏ tới
const hinh = b => b.map(x => { const e = [...x.querySelectorAll('*')].find(y => /items\/o\//.test(getComputedStyle(y).backgroundImage)); return [x.dataset.id, e ? getComputedStyle(e).backgroundImage.match(/items\/o\/([\w-]+)\.webp/)[1] : '']; });
for (const me of NGUOI) {
  const nu = ['moon', 'lyn', 'ian', 'lan'].includes(me);
  const dung = l => l.length && l.every(([id, h]) => h === id + (id === 'bo-tet' ? '-' + me : nu ? '-nu' : '')); // Bộ Cánh Mai: mỗi người một áo
  const srv = fakeServer({ now: () => T }), uid = 'hinh-' + me; for (const id of CO) srv.give(uid, id);
  const hong = [], { page, context, errs } = await openGame(env, srv, { uid, size: [1366, 900], init: gio, prefs: { me }, seed: { ['pik_wtr_v1:u:' + uid]: wtr } });
  page.on('response', r => r.status() >= 400 && hong.push(r.url()));
  await page.click('#hWal'); await page.waitForTimeout(700);
  const tu = (await page.locator('#lkGrid [data-id]').evaluateAll(hinh)).filter(([id]) => CO.includes(id));
  R.check(`${me}: ${tu.length} bộ theo mùa trong Tủ đồ đúng bản`, tu.length === CO.length && dung(tu), tu);
  await page.screenshot({ path: join(dir, `tu-do-${me}.png`) });
  await page.locator('#lkTabs button', { hasText: 'World Tour' }).click(); await page.waitForSelector('#lkGrid [data-id="ao-legend"]'); await page.waitForTimeout(700);
  const tour = (await page.locator('#lkGrid .wd-grid button').evaluateAll(hinh)).filter(([id]) => /^ao-/.test(id));
  R.check(`${me}: ${tour.length} bộ World Tour đúng bản ${nu ? 'nữ' : 'nam'}`, tour.length === 13 && dung(tour), tour);
  await page.locator('#lkGrid [data-id="ao-dem-pho-hoi"]').click(); await page.waitForTimeout(700);
  const o = await page.evaluate(() => [...document.querySelectorAll('#locker img, #locker [style*="items/o/"]')].map(e => (e.getAttribute('src') || e.style.backgroundImage)).filter(s => /ao-dem-pho-hoi/.test(s)).map(s => s.match(/ao-dem-pho-hoi(-nu)?/)[0]));
  R.check(`${me}: thẻ và ô bên nhân vật cùng một bản`, o.length >= 2 && o.every(x => x === 'ao-dem-pho-hoi' + (nu ? '-nu' : '')), o);
  await page.screenshot({ path: join(dir, `world-tour-${me}.png`) });
  await page.click('#lkBack'); await page.waitForTimeout(400); await page.click('#hShop');
  let f; for (let i = 0; i < 100 && !(f = page.frames().find(x => /\/shop\//.test(x.url()))); i++) await page.waitForTimeout(100);
  await f.waitForSelector('#grid .item'); await f.locator('nav button', { hasText: 'New' }).click(); await page.waitForTimeout(700);
  const ban = (await f.locator('#grid .item').evaluateAll(hinh)).filter(([id]) => CHUA.includes(id));
  R.check(`${me}: ${ban.length} bộ theo mùa trong Cửa hàng đúng bản`, ban.length === CHUA.length && dung(ban), ban);
  await page.screenshot({ path: join(dir, `cua-hang-${me}.png`) });
  await f.locator('nav button', { hasText: 'Trang phục' }).click(); await page.waitForTimeout(700);
  const thuong = (await f.locator('#grid .item').evaluateAll(hinh)).filter(([id]) => BAN.includes(id));
  R.check(`${me}: ${thuong.length} bộ ở mục Trang phục đúng bản`, thuong.length === BAN.length && dung(thuong), thuong);
  await page.screenshot({ path: join(dir, `trang-phuc-${me}.png`) });
  R.check(`${me}: không lỗi trang, không thiếu tệp`, !errs.length && !hong.length, [errs, hong]); await context.close();
}
await env.close(); R.end();
