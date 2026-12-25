// Công tắc "Tên phím trên nút" (Cài đặt > Camera và hiển thị): tắt thì mất nhãn phím và chữ W A S D, phím vẫn dùng được; điện thoại không hiện công tắc.
// Dùng: node scripts/kiem-ten-phim.mjs [thư mục chụp]
import assert from 'node:assert/strict';
import { launch, openGame, fakeServer } from './tu-do/gia-lap.mjs';
const env = await launch(), out = process.argv[2];
try {
  const t = await openGame(env, fakeServer(), { uid: null, size: [1366, 768], prefs: { me: 'lan', ctl: 'shot' } }), p = t.page; p.setDefaultTimeout(9000);
  const vao = async () => { await p.evaluate(() => document.querySelector('#bQuick').click()); await p.waitForFunction(() => !document.querySelector('#hud').hidden && document.querySelector('#load')?.hidden !== false, null, { timeout: 90000 }); await p.waitForTimeout(2500); };
  const xem = () => p.evaluate(() => ({ nhan: [...document.querySelectorAll('#pads kbd')].filter(e => e.getBoundingClientRect().width).map(e => e.textContent).sort().join(''), can: getComputedStyle(document.querySelector('#joybase'), '::after').content }));
  const mo = async () => { await p.locator('#displaySwitches').evaluate(e => { e.closest('details').open = true; }); return p.locator('#displaySwitches .tg[data-k=phim]'); };
  await vao(); assert.deepEqual(await xem(), { nhan: 'IJKLO', can: '"Chạy · W A S D"' });
  // Tắt ngay trong trận qua nút Cài đặt.
  await p.evaluate(() => { document.querySelector('#bMore').click(); document.querySelector('#bSetM').click(); }); await p.waitForTimeout(400);
  const ct = await mo(); assert.equal(await ct.getAttribute('aria-checked'), 'true'); await ct.click(); assert.equal(await ct.getAttribute('aria-checked'), 'false');
  if (out) await p.screenshot({ path: out + '/phim-caidat.png' });
  await p.locator('#bSetOk').click(); await p.waitForTimeout(500); await p.keyboard.press('w');
  assert.deepEqual(await xem(), { nhan: '', can: '"Chạy"' });
  if (out) await p.screenshot({ path: out + '/phim-tat.png' });
  // Tải lại vẫn nhớ; bật lại thì hiện lại.
  await p.reload(); await p.waitForTimeout(1500); await vao(); assert.equal((await xem()).nhan, '');
  await p.evaluate(() => document.querySelector('.tg[data-k=phim]').click()); assert.equal((await xem()).nhan, 'IJKLO');
  assert.deepEqual(t.errs, []); await t.context.close();
  // Điện thoại (chỉ có cảm ứng): không hiện công tắc này.
  const c = await env.browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), q = await c.newPage();
  await q.goto(env.base + '/index.html'); await q.waitForFunction(() => document.querySelector('.tg[data-k=phim]'), null, { timeout: 30000 });
  assert.equal(await q.evaluate(() => getComputedStyle(document.querySelector('.tg[data-k=phim]')).display), 'none'); await c.close();
  console.log('Công tắc tên phím: OK');
} finally { await env.close(); }
