// Nút xoay màn hình (site/xoay-man.mjs), trong trận và ở mọi màn khác: kiểm trên trang thật trong Chromium, giả lập cách trình duyệt điện thoại trả lời lệnh khóa hướng.
// Chromium máy tính không xoay được màn hình, nên lock() được thay bằng bản giả: đổi khung trang thật rồi trả lời theo từng kiểu máy.
//   thuong: xoay rồi báo xong · im: xoay xong nhưng không bao giờ trả lời · toan-im: requestFullscreen không trả lời · khong: không cho khóa hướng
//   ban-cai: đã cài thành ứng dụng (display-mode: fullscreen), khóa được ngay khi mở
// Chạy: node scripts/kiem-xoay-tran.mjs [kiểu…]  (CHROME=<đường dẫn Chrome>, PLAYWRIGHT=<thư mục gói playwright>)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
const { chromium } = await import(process.env.PLAYWRIGHT ? join(process.env.PLAYWRIGHT, 'index.mjs') : 'playwright');
const SITE = resolve(new URL('../site', import.meta.url).pathname), KIEU = process.argv.slice(2).length ? process.argv.slice(2) : ['thuong', 'im', 'toan-im', 'khong', 'ban-cai'], LAN = 8, W = 390, H = 780;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' };
const srv = createServer(async (q, r) => { try { const p = join(SITE, decodeURIComponent(new URL(q.url, 'http://x').pathname)); const b = await readFile(p); r.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } }).listen(0);
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let hong = 0; const check = (ten, dat, them = '') => { if (!dat) hong++; console.log((dat ? 'ĐẠT       ' : 'KHÔNG ĐẠT ') + ten, dat ? '' : JSON.stringify(them)); };
for (const kieu of KIEU) {
  const c = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), page = await c.newPage(), cd = await c.newCDPSession(page), loi = []; page.on('pageerror', e => loi.push(e.message));
  await page.route(/peerjs|supabase\.co|accounts\.google|fonts\.googleapis/, r => r.abort());
  const huong = ngang => cd.send('Emulation.setDeviceMetricsOverride', { width: ngang ? H : W, height: ngang ? W : H, deviceScaleFactor: 1, mobile: true });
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
  await page.tap('#bQuick'); await page.waitForFunction(() => !document.querySelector('#hud').hidden && !document.querySelector('#bRotateM').hidden, null, { timeout: 90000 }); await page.waitForTimeout(1200);
  const bam = async q => { const [x, y, trung] = await page.evaluate(q => { const e = document.querySelector(q), b = e.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, t = document.elementFromPoint(x, y); return [x, y, t === e || e.contains(t)]; }, q); await page.touchscreen.tap(x, y); return trung; };
  await bam('#bMore'); await page.waitForTimeout(300); // nút xoay và nút thoát nằm trong nút ⋯
  const xem = () => page.evaluate(() => ({ ngang: innerWidth > innerHeight, nhan: document.querySelector('#bRotateM').title, tran: !document.querySelector('#hud').hidden && document.querySelector('#pause').hidden, bao: document.querySelector('#toast').hidden ? '' : document.querySelector('#toast').textContent }));
  if (kieu === 'khong') {
    for (let i = 1; i <= 2; i++) { await bam('#bRotateM'); await page.waitForTimeout(900); const s = await xem(), g = await page.evaluate(() => __goi.splice(0).filter(x => x !== 'unlock').length); check(`${kieu} · lần ${i}: báo cách xoay tay, trận vẫn chạy`, g === 1 && /xoay thiết bị|không xoay được/.test(s.bao) && s.tran && !s.ngang, { s, g }); }
  } else {
    let ngang = false, dat = 0; const day = [];
    for (let i = 0; i < LAN; i++) { const trung = await bam('#bRotateM'); await page.waitForTimeout(kieu === 'toan-im' && !i ? 2300 : 700); await page.waitForFunction(n => innerWidth > innerHeight === n && document.querySelector('#bRotateM').title === (n ? 'Xoay dọc màn hình' : 'Xoay ngang màn hình'), !ngang, { timeout: 2500 }).catch(() => {}); const s = await xem(); day.push([trung, s]); if (trung && s.ngang === !ngang && s.tran && s.nhan === (s.ngang ? 'Xoay dọc màn hình' : 'Xoay ngang màn hình')) dat++; ngang = s.ngang; }
    check(`${kieu} · bấm ${LAN} lần đổi hướng ${LAN} lần, nhãn đúng, trận không dừng`, dat === LAN, { dat, day });
    await page.waitForTimeout(2200); check(`${kieu} · đứng yên thì giữ hướng, không tự mở khóa`, (await xem()).ngang === ngang && !(await page.evaluate(() => __goi.includes('unlock'))), await page.evaluate(() => __goi));
    // Trung 24/12: rời trận vẫn giữ hướng ngang ở mọi màn, chỉ đổi khi người chơi tự bấm.
    const doiHuong = n => page.waitForFunction(n => innerWidth > innerHeight === n, n, { timeout: 4000 }).then(() => true, () => false), saNgang = async () => page.evaluate(() => innerWidth > innerHeight && !__goi.includes('unlock'));
    await page.waitForTimeout(100); await bam('#bRotateM'); await doiHuong(true); await page.waitForTimeout(500); await page.evaluate(() => { __goi.length = 0; });
    await bam('#bBackM'); await page.waitForTimeout(300); await bam('#bBackM'); await page.waitForFunction(() => !document.querySelector('#home').hidden, null, { timeout: 4000 }).catch(() => {}); await page.waitForTimeout(700);
    check(`${kieu} · thoát trận lúc đang ngang: sảnh vẫn ngang, còn toàn màn hình`, await saNgang() && await page.evaluate(k => !document.querySelector('#home').hidden && (k === 'ban-cai' || !!document.fullscreenElement), kieu), await page.evaluate(() => [__goi, innerWidth, !!document.fullscreenElement]));
    const sai = []; for (const [nut, man] of [['#hWal', '#locker'], ['#bPrac', '#prac'], ['#bTour', '#tour'], ['#bVsAI', '#setup'], ['#hAcc', '#acc'], ['#hShop', '#shopPreview'], ['#hTourSlot', '#wtScreen']]) {
      await page.evaluate(q => document.querySelector(q).click(), nut); await page.waitForTimeout(900);
      const f = man === '#shopPreview' ? await (await page.$(man)).contentFrame() : page; if (man === '#shopPreview') await f.waitForSelector('[data-xoay]', { timeout: 8000 }).catch(() => {});
      const o = await f.evaluate(q => { const r = q ? document.querySelector(q) : document, e = r && r.querySelector('[data-xoay]'); if (!e) return 'không có nút'; const b = e.getBoundingClientRect(), t = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return b.width >= 38 && b.right <= innerWidth + .5 && b.left >= 0 && (t === e || e.contains(t)) ? '' : 'nút bị che hoặc tràn'; }, man === '#shopPreview' ? '' : man).catch(e => String(e));
      if (o || !await saNgang()) sai.push([man, o]);
      if (man === '#shopPreview' && !o) { await f.tap('[data-xoay]'); const d = await doiHuong(false); await page.waitForTimeout(500); await f.tap('[data-xoay]'); if (!d || !await doiHuong(true)) sai.push([man, 'bấm nút trong Cửa hàng không đổi hướng']); await page.waitForTimeout(500); }
      await page.evaluate(() => (document.querySelector('#wtScreen:not([hidden]) .wt-back') || [...document.querySelectorAll('.scr:not([hidden]) :is(.top,.lk-top) .rnd')][0] || document.querySelector('#shopPreview').contentDocument.querySelector('#back')).click()); await page.waitForTimeout(500); }
    check(`${kieu} · bảy màn khác: vẫn ngang, đều có nút xoay bấm được`, !sai.length, sai);
    await bam('#home [data-xoay]'); check(`${kieu} · bấm nút ở sảnh thì về dọc`, await doiHuong(false)); await page.waitForTimeout(600);
    await bam('#home [data-xoay]'); check(`${kieu} · bấm lần nữa thì sang ngang`, await doiHuong(true)); await page.waitForTimeout(600);
    if (kieu === 'thuong') {
      const thoat = async () => { await page.evaluate(() => { document.exitFullscreen(); return __xoay('portrait'); }); await page.waitForTimeout(500); }, chamNen = () => page.touchscreen.tap(230, 78); // khoảng trời dưới thanh trên, không có nút
      await thoat(); await chamNen(); check('thuong · vuốt Quay lại làm mất toàn màn hình: chạm một cái là ngang lại', await doiHuong(true)); await page.waitForTimeout(600);
      await thoat(); await chamNen(); check('thuong · thoát lần nữa ngay sau đó: game thôi không xin lại', !await doiHuong(true));
      await bam('#home [data-xoay]'); await doiHuong(true); await page.waitForTimeout(500);
    }
    if (kieu === 'thuong' || kieu === 'ban-cai') {
      await huong(false); await page.reload(); await page.waitForFunction(() => document.querySelector('#pcRoster button') && !document.querySelector('#home').hidden, null, { timeout: 90000 }); await page.waitForTimeout(800);
      if (kieu === 'thuong') { check('thuong · tải lại trang: chưa chạm thì chưa đổi', !(await page.evaluate(() => innerWidth > innerHeight))); await page.touchscreen.tap(230, 78); }
      check(`${kieu} · tải lại trang vẫn nhớ hướng ngang`, await doiHuong(true), await page.evaluate(() => [sessionStorage.getItem('pik_huong'), PIK_XOAY.chon, PIK_XOAY.cho, __goi, !!document.fullscreenElement, innerWidth])); await page.waitForTimeout(500);
      await bam('#home [data-xoay]'); await doiHuong(false); check(`${kieu} · chọn dọc thì quên hướng ngang`, await page.evaluate(() => !localStorage.getItem('pik_huong') && !sessionStorage.getItem('pik_huong')));
    }
  }
  check(`${kieu} · không lỗi trang`, !loi.length, loi); await c.close();
}
await browser.close(); srv.close(); process.exit(hong ? 1 : 0);
