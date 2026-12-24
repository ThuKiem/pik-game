import assert from 'node:assert/strict';
import {catalog,launch,openGame,fakeServer} from './gia-lap.mjs';
import {startMatch} from './phong-chup.mjs';
import {hiddenHead,itemSlot} from '../../site/wardrobe.mjs';
import {catalog as old,dailyIds} from '../../site/shop-catalog.mjs';
import {dailyIds as trialDaily} from './catalog69.mjs';
assert.equal(catalog.length,69);
assert.equal(new Set(catalog.map(x=>x.id)).size,69);
const shown=catalog.filter(x=>!hiddenHead(x.id));
assert.equal(shown.length,62);
for(const x of shown)assert.ok(itemSlot(x),x.id);
for(const {id,week,month,buy} of old){
 const i=catalog.find(x=>x.id===id);assert.deepEqual([i.week,i.month,i.buy],[week,month,buy]);
}
for(let d=0;d<365;d++)for(const offset of [-1,0]){
 const now=Date.UTC(2026,0,1+d,17)+offset;
 assert.deepEqual(trialDaily(now),dailyIds(now));assert.equal(new Set(dailyIds(now)).size,5);
}
const srv=fakeServer(),uid='trial-205';
for(const item of catalog.slice(30))assert.throws(()=>srv.rpc(uid,'pik_shop_buy',{p_item:item.id}),/preview_only/);
assert.equal(srv.user(uid).stars,100000);
console.log('69 mã, 62 hiện, 730 mốc giảm giá, 39 giao dịch bị chặn');
const env=await launch();
try{
 const {page,context,errs}=await openGame(env,srv,{uid});
 const heap=()=>page.evaluate(()=>performance.memory?.usedJSHeapSize);
 const shop=page.frameLocator('#shopPreview');
 await page.evaluate(()=>document.querySelector('#hShop').click());
 await shop.locator('#grid .item').first().waitFor();
 assert.equal(await shop.locator('nav button').count(),8); // bảy mục thử và Trang bị của món vốn có
 const seen=[];
 for(let i=0;i<6;i++){
   await shop.locator('nav button').nth(i).click();
   seen.push(...await shop.locator('#grid .item').evaluateAll(items=>items.map(e=>e.dataset.id)));
 }
 assert.deepEqual(seen.sort(),shown.map(i=>i.id).sort());
 await shop.locator('[data-id=sticker-tet]').click();
 assert.ok(await shop.locator('#buyBtn').isDisabled());
 const cdp=await context.newCDPSession(page);
 for(let n=1;n<=20;n++){
   await shop.locator('#locker').click();
   await page.locator('.wd [data-f=slot]').selectOption('all');
   assert.equal(await page.locator('.wd-grid button[data-id]').count(),1); // kho trống: chỉ còn Bộ Basic
   await page.locator('#lkToShop').click();
   await shop.locator('#grid .item').first().waitFor();
   if([1,10,20].includes(n)){
    await cdp.send('HeapProfiler.collectGarbage');
    console.log('Lượt',n,'heap',await heap(),'DOM',await cdp.send('Memory.getDOMCounters'));
   }
 }
 assert.deepEqual(errs,[]);await context.close();
 const wear={tay:'bang-tay-doi',tui:'balo-vot',giay:'giay-vang-kim',vot:'vot-rong-vang',can:'quan-can-chanh',sticker:'sticker-tet',vet:'vet-sam-set',cham:'pock',bong:'bong-keo-hong'};
 // Từ v.227 hồ sơ máy chủ được ghép lên máy, nên lượt mặc đồ dùng tài khoản riêng chưa có hồ sơ.
 const worn=uid+'-mac';for(const id of Object.values(wear))srv.give(worn,id);
 for(const equipped of [false,true]){
   const seed=equipped?{pik_equip:{vot:'vot-go',pk:[],cosmetics:{owner:worn,v:1,byCharacter:{moon:wear},sets:{}}}}:{};
   const start=Date.now(),run=await openGame(env,srv,{uid:equipped?worn:uid,seed});
   await startMatch(run.page);const ms=Date.now()-start;
   const stats=await run.page.evaluate(async()=>{
    const raf=()=>new Promise(requestAnimationFrame);
    for(let i=0;i<20;i++)await raf();
    const t=await raf();let n=0,end=t;
    while(end-t<4000){end=await raf();n++}
    return {fps:n*1000/(end-t),heap:performance.memory?.usedJSHeapSize,worn:window.__pik.wear.now(),bag:window.__pik.items.three().P.C.entryBag?.visible};
   });
   console.log({equipped,ms,stats});
   if(equipped){assert.equal(stats.bag,undefined);const {tui,...inMatch}=wear;assert.deepEqual(stats.worn,inMatch)}
   assert.deepEqual(run.errs,[]);await run.context.close();
 }
} finally {await env.close()}
