import assert from 'node:assert/strict';
import { launch, openGame, fakeServer, SIZES } from './gia-lap.mjs';

const env = await launch();
try {
  const { page, errs } = await openGame(env, fakeServer(), { uid: null });
  page.setDefaultTimeout(5000);
  await page.evaluate(() => document.querySelector('#hWal').click());
  const hero = page.locator('#locker .lk-hero');
  const labels = [['Lối chơi', 'Vợt', 'Bóng', 'Giày'], ['Áo', 'Phụ kiện 1', 'Phụ kiện 2', 'Phụ kiện 3']];
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    for (const tab of ['do', 'loi', 'mau']) {
      await page.locator('[data-f=the-' + tab + ']').click();
      if (tab === 'mau') await page.locator('.wd [data-f=slot]').selectOption('giay');
      const actual = await hero.locator('.lk-o').evaluateAll(cols =>
        cols.map(c => [...c.querySelectorAll('button .ten')].filter(e => e.getClientRects().length).map(e => e.textContent)));
      assert.deepEqual(actual, labels, width + 'x' + height + ' ' + tab);
    }
    if (width === 390 && process.argv[2]) await page.screenshot({ path: process.argv[2] });
    await hero.locator('[data-f=o-vot]').click();
    assert.equal(await page.locator('[data-f=loai8]').inputValue(), 'vot');
    await hero.locator('[data-f=o-loi]').click();
    assert.equal(await page.locator('#lkTabs [aria-checked=true]').textContent(), 'Lối chơi');
    console.log(width, height, 'OK');
  }
  assert.deepEqual(errs, []);
} finally { await env.close(); }
