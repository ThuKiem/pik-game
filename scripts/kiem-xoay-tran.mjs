// Mọi màn tự xoay theo cách cầm máy (site/xoay-man.mjs): kiểm trên trang thật trong Chromium, giả lập cách trình duyệt điện thoại trả lời lệnh khóa hướng.
// Chromium máy tính không xoay được màn hình, nên lock() được thay bằng bản giả: đổi khung trang thật rồi trả lời theo từng kiểu máy.
//   thuong: xoay rồi báo xong · im: xoay xong nhưng không bao giờ trả lời · toan-im: requestFullscreen không trả lời · khong: không cho khóa hướng
//   ban-cai: đã cài thành ứng dụng (display-mode: fullscreen), khóa được ngay khi mở
// Chạy: node scripts/kiem-xoay-tran.mjs [kiểu…]  (CHROME=<đường dẫn Chrome>, PLAYWRIGHT=<thư mục gói playwright>)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
const { chromium } = await import(process.env.PLAYWRIGHT ? join(process.env.PLAYWRIGHT, 'index.mjs') : 'playwright');
const SITE = resolve(new URL('../site', import.meta.url).pathname), KIEU = process.argv.slice(2).length ? process.argv.slice(2) : ['thuong', 'im', 'toan-im', 'khong', 'ban-cai'], LAN = 2, W = 390, H = 780;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' };
const srv = createServer(async (q, r) => { try { const p = join(SITE, decodeURIComponent(new URL(q.url, 'http://x').pathname)); const b = await readFile(p); r.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } }).listen(0);
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let hong = 0; const check = (ten, dat, them = '') => { if (!dat) hong++; console.log((dat ? 'ĐẠT       ' : 'KHÔNG ĐẠT ') + ten, dat ? '' : JSON.stringify(them)); };
for (const kieu of KIEU) {
  const c = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), page = await c.newPage(), cd = await c.newCDPSession(page), loi = []; page.on('pageerror', e => loi.push(e.message));
  await page.route(/peerjs|supabase\.co|accounts\.google|fonts\.googleapis/, r => r.abort());
  const huong = ngang => cd.send('Emulation.setDeviceMetricsOverride', { width: ngang ? H : W, height: ngang ? W : H, deviceScaleFactor: 1, mobile: true, screenOrientation: ngang ? { type: 'landscapePrimary', angle: 90 } : { type: 'portraitPrimary', angle: 0 } });
  await page.exposeFunction('__xoay', t => huong(t === 'landscape'));
  await page.addInitScript(k => {
    localStorage.setItem('pik3d', JSON.stringify({ name: 'Thử', sound: false, learned: true, me: 'kens', diff: 'easy' })); window.__goi = [];
    const O = ScreenOrientation.prototype, treo = () => new Promise(() => {});
    O.lock = async t => { __goi.push(t); if (k === 'khong') throw new DOMException('không hỗ trợ', 'NotSupportedError'); await new Promise(r => setTimeout(r, 150)); await __xoay(t); if (k === 'im') return treo(); };
    if (k === 'ban-cai') { const cu = window.matchMedia.bind(window); window.matchMedia = q => /display-mode/.test(q) ? { matches: true, addEventListener() {} } : cu(q); }
    O.unlock = () => { __goi.push('unlock'); __xoay('portrait'); };
    if (k === 'toan-im') { const cu = Element.prototype.requestFullscreen; Element.prototype.requestFullscreen = function () { cu.call(this); return treo(); }; }
  }, kieu);
  await page.goto(`http://localhost:${srv.address().port}/index.html`); await page.waitForFunction(() => document.querySelector('#pcRoster button') && !document.querySelector('#home').hidden, null, { timeout: 90000 }); await page.waitForTimeout(800);
  const doiHuong = n => page.waitForFunction(n => innerWidth > innerHeight === n, n, { timeout: 4000 }).then(() => true, () => false), laNgang = () => page.evaluate(() => innerWidth > innerHeight), goi = () => page.evaluate(() => __goi.splice(0));
  // cầm máy: gửi gia tốc trọng trường giả, 60 ms một lần, rồi chờ hết lượt máy tự xoay (máy giả này tắt tự động xoay)
  const cam = async (h, lau = 1000) => { await page.evaluate(async ([h, lau]) => { const g = h === 'ngang' ? { x: 9.6, y: .8, z: 1.5 } : h === 'phang' ? { x: .3, y: .5, z: 9.7 } : { x: .4, y: 9.2, z: 3 }; for (let t = 0; t < lau; t += 60) { dispatchEvent(new DeviceMotionEvent('devicemotion', { accelerationIncludingGravity: g })); await new Promise(r => setTimeout(r, 60)); } }, [h, lau]); await page.waitForTimeout(1000); };
  const chamNen = async () => { const [x, y] = await page.evaluate(() => [innerWidth * .59, innerHeight * .1]); await page.touchscreen.tap(x, y); }; // khoảng trời dưới thanh trên, không có nút
  const camNgang = async () => { await cam('ngang'); if (kieu !== 'ban-cai') await chamNen(); const o = await doiHuong(true); await page.waitForTimeout(600); return o; };
  const vaoTran = async () => { await page.evaluate(() => document.querySelector('#bQuick').click()); await page.waitForFunction(() => !document.querySelector('#hud').hidden && !document.querySelector('#bMore').hidden, null, { timeout: 90000 }); await page.waitForTimeout(1200); }, tran = () => page.evaluate(() => !document.querySelector('#hud').hidden && document.querySelector('#pause').hidden);
  const thoatTran = async () => { await page.evaluate(() => { const b = document.querySelector('#bBackM'); b.click(); setTimeout(() => b.click(), 200); }); await page.waitForFunction(() => !document.querySelector('#home').hidden, null, { timeout: 4000 }).catch(() => {}); await page.waitForTimeout(700); };
  await cam('doc');
  if (kieu === 'khong') {
    await cam('ngang'); await chamNen(); await page.waitForTimeout(800); await goi(); await cam('doc'); await cam('ngang'); await chamNen(); await vaoTran();
    check('khong · máy không cho khóa hướng: thử một lần rồi thôi, trận vẫn chạy', await tran() && !(await laNgang()) && !(await goi()).length && await page.evaluate(() => !document.fullscreenElement && !PIK_XOAY.cho));
  } else {
    if (kieu !== 'ban-cai') { await cam('ngang'); check(`${kieu} · cầm ngang ở sảnh: nhắc chạm một cái`, await page.evaluate(() => PIK_XOAY.cho && /Chạm vào màn hình/.test(document.body.textContent))); await cam('doc'); check(`${kieu} · dựng đứng lại trước khi chạm thì thôi`, await page.evaluate(() => !PIK_XOAY.cho)); }
    check(`${kieu} · cầm ngang ở sảnh thì sang ngang`, await camNgang()); await goi();
    const sai = []; for (const [nut, man] of [['#hWal', '#locker'], ['#bPrac', '#prac'], ['#bTour', '#tour'], ['#bVsAI', '#setup'], ['#hAcc', '#acc'], ['#hShop', '#shopPreview'], ['#hTourSlot', '#wtScreen']]) {
      await page.evaluate(q => document.querySelector(q).click(), nut); await page.waitForTimeout(man === '#shopPreview' ? 2000 : 900); if (!await laNgang()) sai.push(man);
      await page.evaluate(() => (document.querySelector('#wtScreen:not([hidden]) .wt-back') || [...document.querySelectorAll('.scr:not([hidden]) :is(.top,.lk-top) .rnd')][0] || document.querySelector('#shopPreview').contentDocument.querySelector('#back')).click()); await page.waitForTimeout(500); }
    check(`${kieu} · mở bảy màn khác: vẫn ngang`, !sai.length, sai);
    await vaoTran(); check(`${kieu} · vào trận: vẫn ngang`, await laNgang() && await tran());
    let dat = 0; for (let i = 0; i < LAN; i++) { await cam('doc'); if (await doiHuong(false) && await tran()) dat++; if (await camNgang() && await tran()) dat++; } check(`${kieu} · trong trận đổi cách cầm ${LAN * 2} lần đều xoay đúng, trận không dừng`, dat === LAN * 2, dat); await goi();
    await cam('phang'); check(`${kieu} · để máy phẳng trên bàn: giữ nguyên hướng ngang`, await laNgang() && !(await goi()).length);
    await thoatTran(); check(`${kieu} · thoát trận lúc đang ngang: sảnh vẫn ngang`, await laNgang() && !(await goi()).length);
    await cam('doc'); check(`${kieu} · dựng đứng máy thì về dọc, thoát toàn màn hình`, await doiHuong(false) && await page.evaluate(() => !document.fullscreenElement)); await page.waitForTimeout(400);
    await cam('ngang', 300); await cam('doc'); check(`${kieu} · nghiêng máy thoáng qua thì không xoay`, !(await laNgang()) && await page.evaluate(() => !PIK_XOAY.cho));
    if (kieu === 'thuong') {
      const thoat = async () => { await page.evaluate(() => { document.exitFullscreen(); return __xoay('portrait'); }); await page.waitForTimeout(500); };
      await camNgang(); await page.waitForTimeout(5200); await thoat(); await chamNen(); check('thuong · vuốt Quay lại làm mất toàn màn hình: chạm một cái là ngang lại', await doiHuong(true)); await page.waitForTimeout(600);
      await thoat(); await chamNen(); check('thuong · thoát lần nữa ngay sau đó: game thôi không xin lại', !await doiHuong(true));
      const congTac = () => page.evaluate(() => document.querySelector('#displaySwitches [data-k=xoay]').click()); await cam('doc'); await camNgang(); await congTac(); check('thuong · tắt trong Cài đặt: trả hướng cho máy', await doiHuong(false)); await cam('doc'); await cam('ngang'); check('thuong · đã tắt thì không tự xoay', !(await laNgang()) && await page.evaluate(() => !PIK_XOAY.cho)); await congTac(); check('thuong · bật lại thì xoay ngay theo cách đang cầm', await camNgang());
    }
  }
  check(`${kieu} · không lỗi trang`, !loi.length, loi); await c.close();
}
await browser.close(); srv.close(); process.exit(hong ? 1 : 0);
