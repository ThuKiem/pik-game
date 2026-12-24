import assert from 'node:assert/strict';
import { launch, openGame, fakeServer, SIZES, KEYS } from './gia-lap.mjs';

const env = await launch();
// Hình món là nền của khung .art hoặc .wd-art: đọc địa chỉ rồi giải mã để chắc tệp có thật và đúng cỡ chung.
const hinh = e => { const u = getComputedStyle(e).backgroundImage.match(/url\("?(.+?)"?\)/)[1], i = new Image(); i.src = u; return i.decode().then(() => i.naturalWidth + 'x' + i.naturalHeight); };
try {
  const { page, errs } = await openGame(env, fakeServer(), { uid: null });
  page.setDefaultTimeout(5000);
  await page.evaluate(() => document.querySelector('#hWal').click());
  const hero = page.locator('#locker .lk-hero');
  const labels = [['Lối chơi', 'Vợt', 'Bóng', 'Giày'], ['Áo', 'Băng tay', 'Vớ', 'Kính']];
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    for (const tab of ['do', 'loi', 'mau']) {
      await page.locator('[data-f=the-' + tab + ']').click();
      if (tab === 'mau') await page.locator('.wd [data-f=slot]').selectOption('giay');
      const actual = await hero.locator('.lk-o').evaluateAll(cols =>
        cols.map(c => [...c.querySelectorAll('button .ten')].filter(e => e.getClientRects().length).map(e => e.textContent)));
      assert.deepEqual(actual, labels, width + 'x' + height + ' ' + tab);
    }
    // Phần hình còn thấy (sau khi cắt nền thừa) phải nằm trên hàng chữ và trong ô.
    const de = await hero.locator('.lk-o button').evaluateAll(a => a.map(b => {
      const art = b.querySelector('.wd-art'), r = art.getBoundingClientRect(), c = getComputedStyle(art).clipPath.match(/inset\(([\d.]+)% \S+ ([\d.]+)%/);
      const t = document.createRange(); t.selectNodeContents(b.querySelector('.ten'));
      const day = c ? r.bottom - r.height * c[2] / 100 : (art.querySelector('img,svg') || art).getBoundingClientRect().bottom, tren = c ? r.top + r.height * c[1] / 100 : r.top;
      return art.classList.contains('cong') ? 0 : Math.max(day - t.getBoundingClientRect().top - 2, b.getBoundingClientRect().top - tren - 1);
    }));
    assert.ok(de.every(n => n <= .5), width + 'x' + height + ' ' + de);
    await hero.locator('[data-f=o-vot]').click();
    assert.equal(await page.locator('[data-f=loai8]').inputValue(), 'vot');
    await hero.locator('[data-f=o-loi]').click();
    assert.equal(await page.locator('#lkTabs [aria-checked=true]').textContent(), 'Lối chơi');
    console.log(width, height, 'OK');
  }
  await page.setViewportSize({width:390,height:844});
  await page.locator('[data-f=the-mau]').click();
  await page.locator('.wd [data-f=slot]').selectOption('all');
  const basic=page.locator('[data-id=bo-basic]');
  assert.equal(await basic.locator('.wd-art').evaluate(hinh),'459x348');
  assert.equal(await basic.locator('img').count(),0); // chỉ quần áo, không có hình người
  for(const k of KEYS)assert.equal(await page.evaluate(async k=>{const i=new Image();i.src='items/bo-basic-'+k+'.webp';await i.decode();return i.naturalWidth},k),459,k);
  assert.equal(await basic.getAttribute('aria-pressed'),'true');
  if(process.argv[5])await page.screenshot({path:process.argv[5]});
  const starter=await page.evaluate(()=>window.__pik.items.ITEMS.filter(i=>i.price===0).map(i=>[i.name,i.st]));
  assert.deepEqual(starter,['Băng tay trắng','Vớ trắng','Kính','Giày trắng','Vợt gỗ','Bóng phát sáng'].map(n=>[n,{}]));
  // Ô Áo hiện bộ đang mặc, bấm vào mở đúng phần Bộ đồ.
  const oAo=hero.locator('[data-f=o-ao]');
  assert.equal(await oAo.getAttribute('title'),'Áo: Bộ Basic');
  await oAo.click();
  await page.locator('.wd [data-f=slot]').waitFor();
  assert.equal(await page.locator('.wd [data-f=slot]').inputValue(),'bo');
  await page.locator('.wd [data-f=slot]').selectOption('all');
  await page.evaluate(()=>window.__pik.items.setWallet(100));
  await hero.locator('[data-f=o-bong]').click();
  // Bóng phát sáng là bóng mặc định: có sẵn trong ô, bấm lại không tháo.
  const bong=page.locator('.wd-grid [data-id=bong-sang]');
  assert.equal(await bong.getAttribute('aria-pressed'),'true');
  await bong.click();
  assert.equal(await bong.getAttribute('aria-pressed'),'true');
  await hero.locator('[data-f=o-giay]').click();
  await page.locator('.wd-grid [data-id=giay-basic]').click();
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.pik_equip).giay),'giay-basic');
  const slots=['bang-basic','vo-basic'];
  for(const k of [0,1]){
    await hero.locator('[data-f=o-'+['tay','vo'][k]+']').click();
    assert.equal(await page.locator('.wd-grid [data-id=bang-tay]').count(),0);
    await page.locator('.wd-grid [data-id='+slots[k]+']').click();
  }
  const pk=()=>page.evaluate(()=>JSON.parse(localStorage.pik_equip).pk);
  assert.deepEqual(await pk(),slots);
  assert.match(await hero.locator('[data-f=o-bong]').getAttribute('title'),/Bóng phát sáng/);
  await hero.locator('[data-f=o-kinh]').click();
  await page.locator('.wd-grid [data-id=kinh-basic]').click();
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.pik_equip).kinh),'kinh-basic');
  await page.locator('[data-f=loai8]').selectOption('all');
  assert.equal(await page.locator('.wd-grid [data-id$="-song"]').count(),0);
  assert.equal(await page.evaluate(()=>window.__pik.items.wallet()),100);
  // Trong ô chỉ có món đồ, nền trong, không bệ.
  for(const f of ['vot','bong','giay','ao','tay','vo','kinh']){
    const o=await hero.locator('[data-f=o-'+f+'] .wd-art img').evaluate(async i=>{await i.decode();const c=document.createElement('canvas');c.width=i.naturalWidth;c.height=i.naturalHeight;const x=c.getContext('2d');x.drawImage(i,0,0);
      return {src:new URL(i.src).pathname,goc:[[0,0],[c.width-1,c.height-1]].map(p=>x.getImageData(...p,1,1).data[3])}});
    assert.match(o.src,/\/items\/o\//,f);assert.ok(Math.min(...o.goc)<40,f+' '+o.goc);
  }
  assert.match(await page.locator('#locker .wd-bar').innerText(),/Đang mang 6 món\s*Không cộng chỉ số/);
  if(process.argv[2])await page.screenshot({path:process.argv[2]});
  await page.locator('#lkToShop').click();
  const shop=page.frameLocator('#shopPreview');
  await shop.locator('[data-id=bang-song]').waitFor();
  assert.equal(await shop.locator('#grid [data-id$="-basic"]').count(),0);
  for(const kit of ['song','sao','set','lua'])for(const part of ['bang','vo','kinh']){
   const item=shop.locator('[data-id='+part+'-'+kit+']');
   assert.equal(await item.locator('.art i').evaluate(hinh),'459x348');
  }
  await shop.locator('#fitArt').waitFor({state:'visible'});
  for(const width of [320,390,430,768,1366,390]){
    await page.setViewportSize({width,height:width===1366?920:844});
    const rows=await shop.locator('#grid .item').evaluateAll(cards=>cards.slice(0,12).map(card=>{
      const art=card.querySelector('.art').getBoundingClientRect();
      const range=document.createRange();
      range.selectNodeContents(card.querySelector('.art').nextSibling);
      return [card.offsetTop,art.height,range.getBoundingClientRect().top,card.querySelector('.price').getBoundingClientRect().top];
    }));
    for(const row of rows)for(const other of rows.filter(r=>r[0]===row[0])){
      assert.ok(row.every((n,i)=>Math.abs(n-other[i])<=1),width+'px '+JSON.stringify([row,other]));
    }
  }
  if(process.argv[3])await page.screenshot({path:process.argv[3]});
  if(process.argv[4]){
    await page.setViewportSize({width:1366,height:920});
    await shop.locator('#q').fill('');
    await shop.locator('[data-id=bang-lua]').click();
    await shop.locator('#fitArt').waitFor({state:'visible'});
    await page.screenshot({path:process.argv[4]});
    await shop.locator('#q').fill('');
    await page.setViewportSize({width:390,height:844});
  }
  await shop.locator('[data-id=bang-tay]').click();
  assert.match(await shop.locator('#info').innerText(),/2%/);
  await shop.locator('#buyBtn').click();
  await shop.locator('#confirmYes').click();
  await shop.locator('[data-id=bang-tay]').waitFor({state:'detached'});
  assert.equal(await page.evaluate(()=>window.__pik.items.wallet()),85);
  await shop.locator('#locker').click();
  await hero.locator('[data-f=o-tay]').click();
  await page.locator('.wd-grid [data-id=bang-tay]').click();
  assert.deepEqual(await pk(),['bang-tay','vo-basic']);
  await page.locator('[data-kit=basic]').click();
  assert.deepEqual(await pk(),slots);
  await page.locator('#lkToShop').click();
  for(const part of ['bang','vo','kinh']){
    const item=shop.locator('[data-id='+part+'-song]');
    await item.click();
    await shop.locator('#buyBtn').click();
    await shop.locator('#confirmYes').click();
    await item.waitFor({state:'detached'});
  }
  await shop.locator('#locker').click();
  await page.locator('[data-kit=song]').click();
  assert.deepEqual(await pk(),['bang-song','vo-song']);
  await hero.locator('[data-f=o-kinh]').click();
  await page.locator('[data-id=kinh-basic]').click();
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.pik_equip).kinh),'kinh-basic');
  assert.deepEqual(await pk(),['bang-song','vo-song']);
  assert.equal(await page.evaluate(()=>window.__pik.items.wallet()),40);
  console.log('Mua lẻ, mặc bộ, phối kính riêng OK');
  assert.deepEqual(errs, []);
  // Bộ Sóng miễn phí của phiên bản cũ đổi sang Basic, không đổi đồ đã mua.
  const old=await openGame(env,fakeServer(),{uid:null,seed:{
    pik_equip:{vot:'vot-go',giay:'giay-bam',pk:['bang-song','vo-song'],kinh:'kinh-song',bong:'vet-sao'},
    pik_items:['giay-bam','vo-song']
  }});
  const eq=await old.page.evaluate(()=>window.__pik.items.S8.equip);
  assert.deepEqual(eq.pk,['bang-basic','vo-song']);
  assert.equal(eq.kinh,'kinh-basic');
  assert.equal(eq.giay,'giay-bam');
  assert.ok((await old.page.evaluate(()=>window.__pik.items.eqIds())).includes('bong-sang')); // Bóng sao đã bỏ, về bóng mặc định
  assert.deepEqual(old.errs,[]);
  console.log('Giữ đúng món đã mua khi đổi từ Sóng sang Basic');
} finally { await env.close(); }
