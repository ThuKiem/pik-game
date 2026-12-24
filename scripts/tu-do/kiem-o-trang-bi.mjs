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
    await hero.locator('[data-f=o-vot]').click();
    assert.equal(await page.locator('[data-f=loai8]').inputValue(), 'vot');
    await hero.locator('[data-f=o-loi]').click();
    assert.equal(await page.locator('#lkTabs [aria-checked=true]').textContent(), 'Lối chơi');
    console.log(width, height, 'OK');
  }
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>window.__pik.items.setWallet(100));
  const slots=['bang-song','dai-chan','vet-sao'];
  for(const k of [2,0,1]){
    await hero.locator('[data-f=o-pk'+k+']').click();
    assert.equal(await page.locator('.wd-grid [data-id=bang-tay]').count(),0);
    await page.locator('.wd-grid [data-id='+slots[k]+']').click();
  }
  const pk=()=>page.evaluate(()=>JSON.parse(localStorage.pik_equip).pk);
  assert.deepEqual(await pk(),slots);
  await hero.locator('img').evaluateAll(a=>Promise.all(a.map(i=>i.decode())));
  if(process.argv[2])await page.screenshot({path:process.argv[2]});
  await page.locator('#lkToShop').click();
  const shop=page.frameLocator('#shopPreview');
  await shop.locator('[data-id=bang-tay]').click();
  assert.match(await shop.locator('#info').innerText(),/2%/);
  if(process.argv[3])await page.screenshot({path:process.argv[3]});
  await shop.locator('#buyBtn').click();
  await shop.locator('#confirmYes').click();
  await shop.locator('[data-id=bang-tay]').waitFor({state:'detached'});
  assert.equal(await page.evaluate(()=>window.__pik.items.wallet()),85);
  await shop.locator('#locker').click();
  await hero.locator('[data-f=o-pk1]').click();
  await page.locator('.wd-grid [data-id=bang-tay]').click();
  assert.deepEqual(await pk(),['bang-song','bang-tay','vet-sao']);
  console.log('Đủ 3 ô, đổi Sao và thay đúng ô OK');
  assert.deepEqual(errs, []);
} finally { await env.close(); }
