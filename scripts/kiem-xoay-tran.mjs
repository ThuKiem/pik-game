// Hướng màn hình (site/xoay-man.mjs): tự xoay theo cách cầm máy, giữ ngang trong trận, ba mức trong Cài đặt. Kiểm trên trang thật trong Chromium, giả lập cách trình duyệt điện thoại trả lời lệnh khóa hướng.
// Chromium máy tính không xoay được màn hình, nên lock() được thay bằng bản giả: đổi khung trang thật rồi trả lời theo từng kiểu máy.
//   thuong: xoay rồi báo xong · im: xoay xong nhưng không bao giờ trả lời · toan-im: requestFullscreen không trả lời · khong: không cho khóa hướng
//   ban-cai: đã cài thành ứng dụng (display-mode: fullscreen), khóa được ngay khi mở
//   tu-xoay, ban-cai-tu-xoay: như thuong và ban-cai, mà điện thoại đang bật tự động xoay (đổi thế là xoay ngay, trừ lúc bị khóa)
// Chạy: node scripts/kiem-xoay-tran.mjs [kiểu…]  (CHROME=<đường dẫn Chrome>, PLAYWRIGHT=<thư mục gói playwright>, ANH=<thư mục lưu ảnh Cài đặt>). Nhiều kiểu thì mở nhiều tiến trình cùng lúc cho nhanh.
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
const { chromium } = await import(process.env.PLAYWRIGHT ? join(process.env.PLAYWRIGHT, 'index.mjs') : 'playwright');
const SITE = resolve(new URL('../site', import.meta.url).pathname), KIEU = process.argv.slice(2).length ? process.argv.slice(2) : ['thuong', 'im', 'toan-im', 'khong', 'ban-cai', 'tu-xoay', 'ban-cai-tu-xoay'], W = 390, H = 780;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' };
const srv = createServer(async (q, r) => { try { const p = join(SITE, decodeURIComponent(new URL(q.url, 'http://x').pathname)); const b = await readFile(p); r.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } }).listen(0);
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let hong = 0; const check = (ten, dat, them = '') => { if (!dat) hong++; console.log((dat ? 'ĐẠT       ' : 'KHÔNG ĐẠT ') + ten, dat ? '' : JSON.stringify(them)); };
for (const kieu of KIEU) {
  const c = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, serviceWorkers: 'block', userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Mobile Safari/537.36' }), page = await c.newPage(), cd = await c.newCDPSession(page), loi = []; page.on('pageerror', e => loi.push(e.message));
  const banCai = /^ban-cai/.test(kieu), tuXoay = /tu-xoay$/.test(kieu), ghi = (ten, dat, them) => check(`${kieu} · ${ten}`, dat, them);
  await page.route(/peerjs|supabase\.co|accounts\.google|fonts\.googleapis/, r => r.abort());
  const huong = ngang => cd.send('Emulation.setDeviceMetricsOverride', { width: ngang ? H : W, height: ngang ? W : H, deviceScaleFactor: 1, mobile: true, screenOrientation: ngang ? { type: 'landscapePrimary', angle: 90 } : { type: 'portraitPrimary', angle: 0 } });
  await page.exposeFunction('__xoay', t => huong(t.startsWith('landscape')));
  await page.addInitScript(([k, banCai, tuXoay]) => {
    if (!localStorage.getItem('pik3d')) localStorage.setItem('pik3d', JSON.stringify({ name: 'Thử', sound: false, learned: true, me: 'kens', diff: 'easy' })); localStorage.setItem('pik_cai_skip', String(Date.now())); window.__goi = []; window.__khoa = ''; window.__the = 'portrait';
    const O = ScreenOrientation.prototype, treo = () => new Promise(() => {}), tha = () => { __khoa = ''; __xoay(tuXoay ? __the : 'portrait'); }; window.__theo = () => { if (tuXoay && !__khoa) __xoay(__the); };
    O.lock = async t => { __goi.push(t); if (k === 'khong') throw new DOMException('không hỗ trợ', 'NotSupportedError'); if (!banCai && !document.fullscreenElement) throw new DOMException('cần toàn màn hình', 'SecurityError'); __khoa = t; await new Promise(r => setTimeout(r, 150)); await __xoay(t); if (k === 'im') return treo(); };
    if (banCai) { const cu = window.matchMedia.bind(window); window.matchMedia = q => /display-mode/.test(q) ? { matches: true, addEventListener() {} } : cu(q); }
    O.unlock = () => { __goi.push('unlock'); tha(); }; document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && !banCai) tha(); });
    let luc = -1e5; addEventListener('pointerup', e => { if (e.isTrusted) luc = performance.now(); }, true); Object.defineProperty(navigator, 'userActivation', { value: { get isActive() { return performance.now() - luc < 5000; } } }); // page.evaluate của Playwright cũng tính là cử chỉ người dùng, nên tự đếm cái chạm thật
    if (k === 'toan-im') { const cu = Element.prototype.requestFullscreen; Element.prototype.requestFullscreen = function () { cu.call(this); return treo(); }; }
  }, [kieu, banCai, tuXoay]);
  await page.goto(`http://localhost:${srv.address().port}/index.html`); await page.waitForFunction(() => document.querySelector('#pcRoster button') && !document.querySelector('#home').hidden, null, { timeout: 90000 }); await page.waitForTimeout(800);
  const doiHuong = n => page.waitForFunction(n => innerWidth > innerHeight === n, n, { timeout: 4000 }).then(() => true, () => false), laNgang = () => page.evaluate(() => innerWidth > innerHeight), goi = () => page.evaluate(() => __goi.splice(0));
  // cầm máy: gửi gia tốc trọng trường giả, 60 ms một lần, trong `lau` mili giây. 'xoc' là đang dọc mà máy bị giật mạnh, chao qua lại
  const cam = async (h, lau = 2000) => { await page.evaluate(async ([h, lau]) => {
    const the = { ngang: 'landscape', doc: 'portrait' }[h]; if (the) { __the = the; __theo(); }
    const t0 = performance.now(); for (let i = 0; performance.now() - t0 < lau; i++) { const g = h === 'ngang' ? { x: 9.6, y: .8, z: 1.5 } : h === 'phang' ? { x: .3, y: .5, z: 9.7 } : h === 'xoc' ? [{ x: 9.6, y: 1, z: 1 }, { x: 14, y: 4, z: 2 }, { x: 3, y: 9, z: 1 }, { x: -8, y: 5, z: 3 }][(i / 8 | 0) % 4] : { x: .4, y: 9.2, z: 3 }; dispatchEvent(new DeviceMotionEvent('devicemotion', { accelerationIncludingGravity: g })); await new Promise(r => setTimeout(r, 60)); } }, [h, lau]); await page.waitForTimeout(700); };
  const chamNen = async () => { const [x, y] = await page.evaluate(() => [innerWidth * .59, innerHeight * .1]); await page.touchscreen.tap(x, y); await page.waitForTimeout(400); }; // khoảng trời dưới thanh trên, không có nút
  const nut = async (q, r) => { await page.locator(q).first().tap({ timeout: 8000 }); await page.waitForTimeout(r || 500); }; // chạm thật: trình duyệt mới cho toàn màn hình
  const mucHuong = async k => { await page.evaluate(() => { const d = document.querySelector('#stHuong').closest('details'); d.open = true; }); await nut(`#stHuong [data-k=${k}]`, 900); };
  const vaoTran = async () => { await nut('#bQuick'); await page.waitForFunction(() => !document.querySelector('#hud').hidden && !document.querySelector('#bMore').hidden, null, { timeout: 90000 }); await page.waitForTimeout(1200); }, tran = () => page.evaluate(() => PIK_XOAY.tran === 1);
  const dung = () => page.evaluate(() => document.querySelector('#bPause').click()), tiep = async () => { await nut('#bResume', 700); };
  const thoatTran = async () => { await page.evaluate(() => { const b = document.querySelector('#bBackM'); b.click(); setTimeout(() => b.click(), 200); }); await page.waitForFunction(() => !document.querySelector('#home').hidden, null, { timeout: 4000 }).catch(() => {}); await page.waitForTimeout(900); };
  const toan = () => page.evaluate(() => !!document.fullscreenElement);
  const chup = async t => { if (process.env.ANH && kieu === 'ban-cai') await writeFile(`${process.env.ANH}/${t}.png`, Buffer.from((await cd.send('Page.captureScreenshot')).data, 'base64')); }; // page.screenshot trả khung trang về cỡ ban đầu
  await cam('doc');
  if (kieu === 'khong') {
    await vaoTran(); await goi(); await cam('ngang'); await chamNen(); await cam('doc'); await cam('ngang'); await chamNen();
    ghi('máy không cho khóa hướng: thử một lần rồi thôi, trận vẫn chạy', await tran() && !(await laNgang()) && !(await goi()).length && await page.evaluate(() => !document.fullscreenElement && !PIK_XOAY.cho));
  } else {
    // Sảnh
    if (!tuXoay || banCai) { await cam('ngang', 900); await cam('doc', 500); await cam('xoc', 3000); await cam('doc', 500); ghi('ở sảnh, nghiêng chưa tới 1,5 giây hoặc bị xóc: vẫn dọc, không nhắc', !(await laNgang()) && await page.evaluate(() => !PIK_XOAY.cho)); }
    await cam('ngang'); if (!banCai && !tuXoay) { ghi('cầm ngang ở sảnh: nhắc chạm một cái', await page.evaluate(() => PIK_XOAY.cho && /Chạm vào màn hình để xoay ngang/.test(document.body.textContent))); await chamNen(); }
    ghi('cầm ngang ở sảnh thì sang ngang', await doiHuong(true)); await page.waitForTimeout(500);
    const sai = []; for (const [q, man] of [['#hWal', '#locker'], ['#bPrac', '#prac'], ['#bTour', '#tour'], ['#bVsAI', '#setup'], ['#hAcc', '#acc'], ['#hShop', '#shopPreview'], ['#hTourSlot', '#wtScreen']]) {
      await page.evaluate(q => document.querySelector(q).click(), q); await page.waitForTimeout(man === '#shopPreview' ? 2000 : 900); if (!await laNgang()) sai.push(man);
      await page.evaluate(() => { const hien = q => [...document.querySelectorAll(q)].find(e => e.checkVisibility()); (hien('.wt-back') || hien('.scr:not(.home) :is(.top,.lk-top) .rnd,.scr:not(#home) [aria-label^="Quay lại"],.scr:not(#home) [data-back]') || document.querySelector('#shopPreview').contentDocument.querySelector('#back')).click(); }).catch(e => { throw Error(man + ': ' + e.message.split('\n')[0]); }); await page.waitForTimeout(500); }
    ghi('mở bảy màn khác: vẫn ngang', !sai.length, sai);
    await cam('doc'); ghi('dựng đứng máy thì về dọc, thoát toàn màn hình', await doiHuong(false) && !await toan());
    // Trong trận
    await goi(); await vaoTran(); if (kieu === 'toan-im') await page.waitForTimeout(1500); /* máy này game phải tự chờ 1,5 giây */ ghi('vào trận bằng màn dọc: vẫn dọc và đã khóa', !(await laNgang()) && await tran() && await page.evaluate(() => __khoa) === 'portrait-primary', await goi());
    if (!banCai) ghi('tab: vào trận là toàn màn hình', await toan());
    await cam('ngang', 900); const n1 = await laNgang(); await cam('doc', 500); await cam('xoc', 3000); await cam('doc', 500); ghi('trong trận đang dọc, bị xóc: vẫn dọc', !n1 && !(await laNgang()));
    await cam('ngang', 3000); const doiPha = await page.waitForFunction(() => !PIK_XOAY.ban, null, { timeout: 30000 }).then(() => true, () => false); ghi('trong trận cầm ngang giữ yên: hết pha thì sang ngang, trận không dừng', doiPha && await doiHuong(true) && await tran()); await page.waitForTimeout(700);
    ghi('đã ngang thì khóa đúng chiều', await page.evaluate(() => __khoa) === 'landscape-primary', await goi());
    const lech = []; for (const h of ['xoc', 'doc', 'phang', 'doc', 'xoc']) { await cam(h, 2200); if (!await laNgang()) lech.push(h); } ghi('đang ngang mà xóc, dựng đứng, để phẳng: vẫn ngang, không ra lệnh gì thêm', !lech.length && await tran() && !(await goi()).length, lech);
    await cam('ngang'); await dung(); await page.waitForTimeout(700); const v = await laNgang(); await cam('doc'); ghi('tạm dừng rồi dựng đứng máy: về dọc', v && await doiHuong(false));
    await tiep(); await cam('ngang', 700); await cam('doc', 500); ghi('chơi tiếp bằng màn dọc: nghiêng thoáng qua vẫn dọc', !(await laNgang()) && await tran());
    await dung(); await cam('ngang'); ghi('tạm dừng rồi cầm ngang: sang ngang, không cần chạm thêm', await doiHuong(true)); await tiep(); await cam('doc'); ghi('chơi tiếp: giữ ngang', await laNgang() && await tran()); await cam('ngang');
    await thoatTran(); await cam('doc'); ghi('thoát trận, dựng đứng máy: về dọc, thoát toàn màn hình', await doiHuong(false) && !await toan());
    // Cài đặt
    await nut('#hSet'); await page.evaluate(() => { document.querySelector('#stHuong').closest('details').open = true; }); ghi('Cài đặt có ba mức, đang ở Tự động', await page.evaluate(() => !document.querySelector('#stHuong').hidden && [...document.querySelectorAll('#stHuong button')].map(b => b.textContent + (b.getAttribute('aria-checked') === 'true' ? '*' : '')).join() === 'Tự động*,Dọc,Ngang'));
    await chup('cai-dat-doc');
    await mucHuong('ngang'); ghi('chọn Ngang: sang ngang ngay', await doiHuong(true)); await chup('cai-dat-ngang');
    await cam('doc'); ghi('mức Ngang, dựng đứng máy: vẫn ngang', await laNgang()); await nut('#bSetOk'); await vaoTran(); await cam('doc'); ghi('mức Ngang, trong trận: vẫn ngang', await laNgang() && await tran()); await thoatTran();
    await nut('#hSet'); await mucHuong('doc'); ghi('chọn Dọc: về dọc ngay', await doiHuong(false)); await nut('#bSetOk'); await vaoTran(); await cam('ngang'); await dung(); await cam('ngang'); ghi('mức Dọc: trong trận và lúc tạm dừng vẫn dọc', !(await laNgang())); await tiep(); await thoatTran();
    ghi('lựa chọn được lưu', await page.evaluate(() => JSON.parse(localStorage.getItem('pik3d')).huong) === 'doc');
    if (kieu === 'thuong') {
      await cam('doc'); await nut('#hSet'); await mucHuong('auto'); await nut('#bSetOk'); await vaoTran(); await cam('ngang', 3000); await page.waitForFunction(() => !PIK_XOAY.ban, null, { timeout: 30000 }).catch(() => {}); await doiHuong(true);
      const thoat = async () => { await page.evaluate(() => document.exitFullscreen()); await page.waitForTimeout(600); };
      await page.waitForTimeout(5200); await thoat(); await chamNen(); ghi('trong trận, vuốt Quay lại làm mất toàn màn hình: chạm một cái là ngang lại', await doiHuong(true)); await page.waitForTimeout(600);
      await thoat(); await chamNen(); ghi('thoát lần nữa ngay sau đó: game thôi không xin lại', !await doiHuong(true));
    }
  }
  ghi('không lỗi trang', !loi.length, loi); await c.close();
}
await browser.close(); srv.close(); process.exit(hong ? 1 : 0);
