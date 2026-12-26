import assert from 'node:assert/strict';
import { launch, openGame, fakeServer, SIZES, KEYS } from './gia-lap.mjs';

const env = await launch();
// Hình món là nền của khung .art hoặc .wd-art: đọc địa chỉ rồi giải mã. Trả 'sach' khi hình chỉ có món đồ: từ items/o, bốn góc và mép dưới trong suốt (không còn bệ).
const hinh = e => { const u = getComputedStyle(e).backgroundImage.match(/url\("?(.+?)"?\)/)[1], i = new Image(); i.src = u; return i.decode().then(() => { const c = document.createElement('canvas'), w = c.width = i.naturalWidth, h = c.height = i.naturalHeight, x = c.getContext('2d'); x.drawImage(i, 0, 0); const d = x.getImageData(0, h - 1, w, 1).data; let n = 0; for (let k = 3; k < d.length; k += 4) n += d[k] > 200; return /\/items\/o\//.test(u) && n < w * .4 && Math.min(w, h) > 80 ? 'sach' : u + ' ' + n + '/' + w; }); };
try {
  const { page, errs } = await openGame(env, fakeServer(), { uid: null });
  page.setDefaultTimeout(5000);
  await page.evaluate(() => document.querySelector('#hWal').click());
  const hero = page.locator('#locker .lk-hero');
  const labels = [['Trang phục', 'Vợt', 'Bóng', 'Kính'], ['Mũ', 'Băng tay', 'Vớ', 'Giày']];
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    for (const tab of ['do', 'loi', 'mau']) {
      await page.locator('[data-f=the-' + tab + ']').click();
      if (tab === 'mau') await page.locator('.wd [data-f=slot]').selectOption('giay');
      const actual = await hero.locator('.lk-o').evaluateAll(cols =>
        cols.map(c => [...c.querySelectorAll('button')].map(e => e.getAttribute('aria-label').split(':')[0])));
      assert.deepEqual(actual, labels, width + 'x' + height + ' ' + tab);
    }
    // Ô đang mang: không chữ, hình chiếm trọn khung, nền có màu (không trắng), mọi ô chung một màu. Ô trống: có tên (Trung 25/12/2026).
    const de = await hero.locator('.lk-o button').evaluateAll(a => a.map(b => {
      if (b.classList.contains('trong')) return b.querySelector('.ten') ? 0 : 99;
      const i = b.querySelector('img').getBoundingClientRect(), r = b.getBoundingClientRect(), nen = getComputedStyle(b).backgroundImage;
      return b.querySelector('.ten') || !nen.includes('radial-gradient') || nen !== getComputedStyle(a.find(x => !x.classList.contains('trong'))).backgroundImage ? 99 : Math.max(r.top - i.top, i.bottom - r.bottom, r.height * .7 - i.height, r.width * .74 - i.width);
    }));
    assert.ok(de.every(n => n <= .5), width + 'x' + height + ' ' + de);
    await hero.locator('[data-f=o-vot]').click();
    assert.equal(await page.locator('[data-f=loai8]').inputValue(), 'vot');
    await hero.locator('[data-f=o-mu]').click();
    assert.equal(await page.locator('.wd [data-f=slot]').inputValue(), 'mu');
    assert.equal(await page.locator('.wd-grid [data-id=mu-basic]').count(), 1); // ai cũng có sẵn Mũ Basic
    console.log(width, height, 'OK');
  }
  await page.setViewportSize({width:390,height:844});
  await page.locator('[data-f=the-mau]').click();
  await page.locator('.wd [data-f=slot]').selectOption('all');
  const basic=page.locator('[data-id=bo-basic]');
  assert.equal(await basic.locator('.wd-art').evaluate(hinh),'sach');
  assert.equal(await basic.locator('img').count(),0); // chỉ quần áo, không có hình người
  for(const k of KEYS)assert.equal(await page.evaluate(async k=>{const i=new Image();i.src='items/o/bo-basic-'+k+'.webp';await i.decode();return i.naturalHeight>150},k),true,k);
  assert.equal(await basic.getAttribute('aria-pressed'),'true');
  if(process.argv[5])await page.screenshot({path:process.argv[5]});
  const starter=await page.evaluate(()=>window.__pik.items.ITEMS.filter(i=>i.price===0).map(i=>[i.name,i.st]));
  assert.deepEqual(starter,['Băng tay Basic','Vớ Basic','Kính râm','Giày Basic','Mũ Basic','Vợt Basic','Bóng phát sáng'].map(n=>[n,{}]));
  // Ô Áo hiện bộ đang mặc, bấm vào mở đúng phần Bộ đồ.
  const oAo=hero.locator('[data-f=o-ao]');
  assert.match(await oAo.getAttribute('title'),/^Trang phục: Bộ Basic/);
  await oAo.click();
  await page.locator('.wd [data-f=slot]').waitFor();
  assert.equal(await page.locator('.wd [data-f=slot]').inputValue(),'bo');
  await page.locator('.wd [data-f=slot]').selectOption('all');
  await hero.locator('[data-f=o-bong]').click();
  // Bóng phát sáng là bóng mặc định: có sẵn trong ô, bấm lại không tháo.
  const bong=page.locator('.wd-grid [data-id=bong-sang]');
  assert.equal(await bong.getAttribute('aria-pressed'),'true');
  await bong.click();
  assert.equal(await bong.getAttribute('aria-pressed'),'true');
  await hero.locator('[data-f=o-giay]').click();
  assert.equal(await page.locator('.wd-grid [data-id=giay-basic]').getAttribute('aria-pressed'),'true'); // mặc sẵn từ đầu
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.pik_equip).giay),'giay-basic');
  assert.equal(await page.locator('.wd [data-f=slot]').inputValue(),'giay'); // giày ở thẻ Trang phục
  const slots=['bang-basic','vo-basic'];
  for(const k of [0,1]){
    await hero.locator('[data-f=o-'+['tay','vo'][k]+']').click();
    assert.equal(await page.locator('.wd-grid [data-id=bang-tay]').count(),0);
    assert.equal(await page.locator('.wd-grid [data-id='+slots[k]+']').getAttribute('aria-pressed'),'true');
  }
  const pk=()=>page.evaluate(()=>JSON.parse(localStorage.pik_equip).pk);
  assert.deepEqual(await pk(),slots);
  assert.match(await hero.locator('[data-f=o-bong]').getAttribute('title'),/Bóng phát sáng/);
  await hero.locator('[data-f=o-kinh]').click();
  await page.locator('.wd-grid [data-id=kinh-basic]').click();
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.pik_equip).kinh),'kinh-basic');
  await page.locator('[data-f=loai8]').selectOption('all');
  assert.equal(await page.locator('.wd-grid [data-id$="-song"]').count(),0);
  // Trong ô chỉ có món đồ, nền trong, không bệ.
  for(const f of ['vot','bong','giay','ao','tay','vo','kinh']){
    const o=await hero.locator('[data-f=o-'+f+'] .wd-art img').evaluate(async i=>{await i.decode();const c=document.createElement('canvas');c.width=i.naturalWidth;c.height=i.naturalHeight;const x=c.getContext('2d');x.drawImage(i,0,0);
      return {src:new URL(i.src).pathname,goc:[[0,0],[c.width-1,c.height-1]].map(p=>x.getImageData(...p,1,1).data[3])}});
    assert.match(o.src,/\/items\/o\//,f);assert.ok(Math.min(...o.goc)<40,f+' '+o.goc);
  }
  assert.match(await page.locator('#locker .wd-bar').innerText(),/Không cộng chỉ số/);
  if(process.argv[2])await page.screenshot({path:process.argv[2]});
  await page.locator('#lkToShop').click();
  const shop=page.frameLocator('#shopPreview');
  await shop.locator('[data-id=bang-song]').waitFor();
  assert.equal(await shop.locator('#grid [data-id$="-basic"]').count(),0);
  for(const kit of ['song','sao','set','lua'])for(const part of ['bang','vo','kinh']){
   const item=shop.locator('[data-id='+part+'-'+kit+']');
   assert.equal(await item.locator('.art i').evaluate(hinh),'sach');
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
  // Khách xem được giá thuê và mua, muốn giao dịch thì đăng nhập.
  await shop.locator('[data-id=bang-tay]').click();
  assert.match(await shop.locator('#info').innerText(),/2%/);
  assert.deepEqual((await shop.locator('.terms button b').allInnerTexts()).map(t=>+t.replace(/\D/g,'')),[180,500,1500]);
  assert.match(await shop.locator('#buyBtn').innerText(),/Đăng nhập/);
  assert.deepEqual(errs, []);
  // Có tài khoản: thuê, đeo, mở lại game vẫn còn, hết hạn thì ô trống và hết chỉ số.
  let gio=0;const srv=fakeServer({now:()=>Date.now()+gio}),me=srv.user('thu-gia');
  const {page:p2,errs:e2,context:c2}=await openGame(env,srv,{uid:'thu-gia'});p2.setDefaultTimeout(8000);
  const kho=async()=>{await p2.evaluate(()=>document.querySelector('#hWal').click());await p2.locator('[data-f=the-do]').click();await p2.waitForTimeout(500)};
  const o2=f=>p2.locator('#locker .lk-o [data-f=o-'+f+']'),s2=p2.frameLocator('#shopPreview'),eq2=()=>p2.evaluate(()=>window.__pik.items.S8.equip);
  const giaoDich=async(id,goi)=>{await s2.locator('#grid [data-id='+id+']').click();await s2.locator('.terms button').nth(goi).click();await s2.locator('#buyBtn').click();await s2.locator('#confirmYes').click();await s2.locator('#status',{hasText:goi===2?'vĩnh viễn':'Đã thuê'}).waitFor()};
  await kho();await p2.locator('#lkToShop').click();await s2.locator('[data-id=bang-song]').waitFor();
  const dau=me.stars;
  await giaoDich('bang-song',0);await giaoDich('vo-song',1);await giaoDich('kinh-song',2);
  assert.equal(dau-me.stars,100+300+900);
  await s2.locator('#locker').click();await p2.locator('[data-kit=song]').click();
  assert.deepEqual((await eq2()).pk,['bang-song','vo-song']);
  assert.match(await o2('tay').getAttribute('title'),/Băng tay Sóng/);
  await p2.reload();await p2.waitForFunction(()=>window.__pik&&document.querySelector('#hShop')?.onclick);await p2.waitForTimeout(900);await kho();
  assert.deepEqual((await eq2()).pk,['bang-song','vo-song']); // kho chưa tải lúc mở máy, không được đổi về Basic
  assert.match(await o2('vo').getAttribute('title'),/Vớ Sóng/);
  assert.match(await p2.locator('#locker .wd-bar').innerText(),/Tốc độ \+1%/);
  gio=8*86400000;await p2.reload();await p2.waitForFunction(()=>window.__pik&&document.querySelector('#hShop')?.onclick);await p2.waitForTimeout(900);await kho();
  assert.match(await o2('tay').getAttribute('title'),/chưa chọn|^Băng tay$/); // thuê 7 ngày đã hết
  assert.match(await o2('vo').getAttribute('title'),/Vớ Sóng/);               // thuê 30 ngày còn
  assert.match(await o2('kinh').getAttribute('title'),/Kính Sóng/);           // mua đứt
  assert.ok(!(await p2.locator('#locker .wd-bar').innerText()).includes('Phản xạ'));
  assert.deepEqual(e2,[]);await c2.close();
  console.log('Thuê, mua đứt, mặc bộ, mở lại game, hết hạn OK');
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
