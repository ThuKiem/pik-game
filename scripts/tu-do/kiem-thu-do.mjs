import {launch,openGame,fakeServer,KEYS,SIZES} from './gia-lap.mjs';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
const env=await launch(),srv=fakeServer(),dir='evidence/fit205';
mkdirSync(dir,{recursive:true});
try{
 for(const [i,me] of KEYS.entries()){
  const uid='fit-'+me,size=SIZES[i]||[390,844];
  // Tủ đồ chỉ hiện món còn quyền dùng.
  for(const id of ['bo-ke-ca-ro','giay-hoang-hon','vot-rong-vang','bang-tay-doi','tui-deo-cheo'])srv.give(uid,id);
  const {context,page,errs}=await openGame(env,srv,{uid,size,prefs:{me,ai:me==='truu'?'moon':'truu'}});
  page.setDefaultTimeout(11000);
  await page.evaluate(()=>document.querySelector('#hWal').click());
  const art=page.locator('.fit-art[data-ready='+me+']');
  await art.waitFor();await page.locator('.wd-grid button').first().waitFor();
  const before=await art.boundingBox();
  const pick=async id=>page.locator('.wd-grid [data-id="'+id+'"]').click();
  await pick('bo-ke-ca-ro');await pick('giay-hoang-hon');await pick('vot-rong-vang');await pick('bang-tay-doi');await pick('tui-deo-cheo');
  await page.waitForFunction(()=>document.querySelector('.fit-art').getAttribute('aria-label')?.includes('Đeo chéo'));
  const after=await art.boundingBox();
  assert.ok(Math.abs(after.y-before.y)<1 && Math.abs(after.height-before.height)<1);assert.ok(after.y>=0&&after.y+after.height<=size[1]+1);
  assert.equal(await page.locator('#lkToShop span').isVisible(),size[0]>size[1]||size[0]>=900);
  assert.equal(await page.locator('.wd h4 button').count(),0);
  await page.locator('#lkGrid').evaluate(e=>e.scrollTop=0);
  await page.locator('.wd [data-f=slot]').selectOption('bo');
  await page.screenshot({path:dir+'/'+me+'-tu.png'});
  await page.locator('#lkToShop').click();const f=page.frameLocator('#shopPreview');
  const shopArt=f.locator('#fitArt[data-ready='+me+']');await shopArt.waitFor();
  const box=await shopArt.boundingBox();
  assert.equal(await f.locator('header #locker span').isVisible(),size[0]>size[1]||size[0]>=900);
  await f.locator('nav button').nth(0).click();
  await f.locator('[data-id=bo-hoang-hon]').click();
  await f.locator('nav button').nth(4).click();await f.locator('[data-id=vet-hoa-dao]').click();
  await f.locator('#fitArt[aria-label*="Hoa đào"]').waitFor();
  const sau=await shopArt.boundingBox();assert.ok(Math.abs(sau.y-box.y)<2,JSON.stringify([me,size,box,sau]));
  await f.locator('nav button').nth(0).click();
  await f.locator('[data-id=bo-hoang-hon]').click();
  await f.locator('#fitArt[aria-label*="Hoàng hôn"]').waitFor();
  await page.screenshot({path:dir+'/'+me+'-shop.png'});
  assert.deepEqual(errs,[]);console.log(me,size,'OK');await context.close();
 }
}finally{await env.close()}
