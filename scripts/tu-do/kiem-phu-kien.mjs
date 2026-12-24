import assert from 'node:assert/strict';
import {launch,catalog} from './gia-lap.mjs';

const env=await launch();
try {
 for(const [width,height] of [[390,844],[844,390],[360,740],[412,915],[768,1024],[1024,768],[1366,768]]){
  const page=await env.browser.newPage({viewport:{width,height}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(env.base+'/')?r.continue():r.abort());
  await page.goto(env.base+'/shop/index.html');
  const q=page.locator('#q'), cards=page.locator('#grid .item');
  assert.equal(await page.locator('.terms button').count(),3);
  await q.fill('phu kien');
  if(catalog.length===30){
   assert.equal(await cards.count(),0);
  }else{
   assert.equal(await cards.count(),6);
   const filter=page.locator('#kindSel');
   for(const [type,ids] of [
    ['Băng tay',['bang-tay-doi']],
    ['Quấn cán',['quan-can-chanh','quan-can-cau-vong']],
    ['Túi',['tui-deo-cheo','balo-vot','tui-giai-dau']]
   ]){
    await filter.selectOption(type);
    assert.deepEqual(await cards.evaluateAll(nodes=>nodes.map(n=>n.dataset.id)),ids);
    for(const id of ids){
     const card=page.locator('#grid [data-id="'+id+'"]');
     await card.click();
     assert.equal(await card.locator('.price').innerText(),'Thử đồ');
     assert.ok(await page.locator('#buyBtn').isDisabled());
     assert.equal(await page.locator('.terms button').count(),0);
     assert.equal(await card.getAttribute('aria-pressed'),'true');
    }
   }
   await filter.selectOption('all');
   await q.fill('balo');
   assert.equal(await cards.count(),1);
   assert.equal(await cards.first().getAttribute('data-id'),'balo-vot');
   await page.locator('#untry').click();
   assert.ok(await page.locator('#untry').isHidden());
  }
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(width,height,catalog.length,'OK');
 }
} finally {await env.close()}
