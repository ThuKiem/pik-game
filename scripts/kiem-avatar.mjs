// Kiểm trình tạo hình đại diện trên trang thật trong Chromium, không chèn mã vào game.
// - 320, 360, 412 px và màn ngang: không tràn ngang, nút Lưu luôn thấy, vùng chạm từ 44 px (hàng thẻ và bảng màu từ 40 px bề ngang).
// - Ngẫu nhiên giữ phần đã khóa, hoàn tác nhiều bước, chọn mẫu kèm hoặc không kèm tóc, mắt, miệng.
// - Lưu của khách còn sau khi tải lại. Ví Sao và tiến độ không đổi. Không lỗi trang.
// - Sảnh: đăng nhập và có hình đại diện thì luôn hiện hình đó khi đổi nhân vật, tải lại; khách và tài khoản chưa có hình vẫn theo nhân vật.
// - Thời gian mở và đổi thẻ khi CPU chậm 6 lần.
// Chạy: node scripts/kiem-avatar.mjs [thư mục ảnh]  (CHROME=<đường dẫn Chrome>, PLAYWRIGHT=<thư mục gói playwright>)
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
const { chromium } = await import(process.env.PLAYWRIGHT ? join(process.env.PLAYWRIGHT, 'index.mjs') : 'playwright');
const SITE = resolve(new URL('../site', import.meta.url).pathname), OUT = process.argv[2];
if (OUT) await mkdir(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const srv = createServer(async (q, r) => { try { const p = join(SITE, decodeURIComponent(new URL(q.url, 'http://x').pathname)); const b = await readFile(p); r.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } });
await new Promise((k) => srv.listen(0, k));
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const out = {}; let fail = 0;
const check = (name, ok, info) => { out[name] = ok ? 'ĐẠT' : { 'KHÔNG ĐẠT': info }; if (!ok) fail++; };
const saved = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('pik3d')).avatar);
const locks = [];
for (const [w, h] of [[360, 740], [320, 568], [412, 915], [740, 360]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage(), errs = [], tag = `${w}×${h}`;
  page.on('pageerror', (e) => errs.push(e.message));
  await page.route(/peerjs|supabase\.co|accounts\.google|fonts\.googleapis/, (r) => r.abort());
  await page.addInitScript(() => { if (!sessionStorage.getItem('gieo')) { localStorage.setItem('pik3d', JSON.stringify({ name: 'Thử', sound: false, me: 'moon' })); localStorage.setItem('pik_wins', '7'); sessionStorage.setItem('gieo', '1'); } });
  const open = async () => {
    await page.goto(`http://localhost:${srv.address().port}/index.html`);
    await page.waitForFunction(() => window.PikAvatar && document.querySelector('#pcRoster button'), null, { timeout: 120000 });
    await page.evaluate(() => document.getElementById('hAcc').click());
    await page.waitForSelector('.pa-edit:not([disabled])');
  };
  await open();
  const keep = await page.evaluate(() => JSON.stringify(Object.keys(localStorage).filter((k) => k !== 'pik3d').sort().map((k) => [k, localStorage[k]])));
  await page.click('.pa-edit');
  for (let i = 1; i <= 7; i++) {
    await page.click(`.pik-editor nav button:nth-child(${i})`);
    await page.waitForFunction(() => [...document.querySelectorAll('.pik-editor img')].every((m) => m.complete && m.naturalWidth));
    const bad = await page.evaluate(() => {
      const d = document.querySelector('.pik-editor'), r = [];
      if (d.scrollWidth > d.clientWidth) r.push('tràn ngang');
      for (const b of d.querySelectorAll('button')) { const c = b.getBoundingClientRect(); if (c.height < 44 && !b.closest('.pa-palette') || c.height < 40 || c.width < 36) r.push((b.getAttribute('aria-label') || b.textContent) + ` ${c.width | 0}×${c.height | 0}`); if (b.scrollWidth > b.clientWidth + 1) r.push('chữ tràn: ' + b.textContent); }
      const c = d.querySelector('.cta').getBoundingClientRect(); if (c.bottom > innerHeight || c.top < 0) r.push('nút Lưu khuất');
      return r;
    });
    check(`${tag} thẻ ${i}: bố cục`, !bad.length, bad);
    if (OUT) await page.screenshot({ path: join(OUT, `${w}-${i}.png`) });
  }
  if (w === 360) {
    const view = () => page.getAttribute('.pa-view', 'src');
    await page.click('.pik-editor nav button:nth-child(2)');
    await page.click('.pa-grid button:nth-child(5)'); await page.click('.pa-palette button:nth-of-type(3)');
    const before = await view(); await page.click('.pa-lock');
    for (let i = 0; i < 8; i++) await page.click('.pa-random');
    locks.push(await page.getAttribute('.pa-grid button:nth-child(5)', 'aria-pressed'), await page.getAttribute('.pa-palette button:nth-of-type(3)', 'aria-pressed'));
    check('ngẫu nhiên giữ kiểu và màu tóc đã khóa', locks.every((x) => x === 'true'), locks);
    let n = 0; while (n < 20 && await view() !== before) { await page.click('.pa-undo'); n++; }
    check('hoàn tác nhiều bước về đúng hình cũ', await view() === before, n);
    await page.click('.pik-editor nav button:nth-child(1)'); await page.click('.pa-grid button:nth-child(8)');
    await page.click('.pik-editor nav button:nth-child(2)');
    check('chọn mẫu không đụng phần đã khóa', await page.getAttribute('.pa-grid button:nth-child(5)', 'aria-pressed') === 'true');
    // Món ở cuối danh sách: chọn xong không nhảy về đầu, ảnh ô không trống
    await page.click('.pik-editor nav button:nth-child(5)');
    await page.waitForFunction(() => [...document.querySelectorAll('.pa-grid img')].every((m) => m.complete && m.naturalWidth));
    await page.locator('.pa-grid button').last().scrollIntoViewIfNeeded(); const y0 = await page.evaluate(() => document.querySelector('.pik-editor section').scrollTop);
    await page.locator('.pa-grid button').nth(13).click();
    const sau = await page.evaluate(() => ({ y: document.querySelector('.pik-editor section').scrollTop, trong: [...document.querySelectorAll('.pa-grid img')].filter((m) => !m.src).length, chon: [...document.querySelectorAll('.pa-grid button')].findIndex((b) => b.getAttribute('aria-pressed') === 'true') }));
    check('chọn món cuối danh sách: giữ chỗ đang cuộn, không ô trống', y0 > 0 && Math.abs(sau.y - y0) < 2 && !sau.trong && sau.chon === 13, { y0, ...sau });
    if (OUT) await page.screenshot({ path: join(OUT, '360-phu-kien-cuoi.png') });
    await page.click('.pik-editor footer button');
    const code = await saved(page); check('lưu mã v1', /^v1-f08-s\d-h05-c3-/.test(code), code);
    check('hình mới hiện ở Tài khoản', (await page.getAttribute('.pa-edit img', 'src')).startsWith('data:image/svg+xml'));
    check('chỉ đổi hồ sơ hình đại diện', await page.evaluate(() => JSON.stringify(Object.keys(localStorage).filter((k) => k !== 'pik3d').sort().map((k) => [k, localStorage[k]]))) === keep);
    if (OUT) await page.screenshot({ path: join(OUT, '360-da-luu.png') });
    await open(); check('còn sau khi tải lại', await saved(page) === code);
    const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
    const time = async (sel) => { const t = Date.now(); await page.click(sel); await page.waitForFunction(() => { const m = [...document.querySelectorAll('.pik-editor img')]; return m.length && m.every((x) => x.complete && x.naturalWidth); }); await page.evaluate(() => new Promise((k) => requestAnimationFrame(() => requestAnimationFrame(k)))); return Date.now() - t; };
    const ms = [await time('.pa-edit')]; for (let i = 2; i <= 7; i++) ms.push(await time(`.pik-editor nav button:nth-child(${i})`));
    out['CPU chậm 6 lần: mở và đổi thẻ (ms)'] = ms.join(', '); check('mở và đổi thẻ dưới 2,5 giây khi CPU chậm 6 lần', Math.max(...ms) < 2500, ms);
  }
  check(`${tag}: không lỗi trang`, !errs.length, errs);
  await ctx.close();
}
// Sảnh: phiên đăng nhập giả trong máy, mọi lời gọi máy chủ bị chặn nên không đụng dữ liệu thật.
{
  const MA = 'v1-f05-s1-h17-c3-e05-m05-a13-t4-b5';
  for (const [ten, dangNhap, ma] of [['tài khoản có hình', true, MA], ['tài khoản chưa có hình', true, ''], ['khách có hình', false, MA], ['khách chưa có hình', false, '']]) {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message));
    await page.route((u) => u.hostname !== 'localhost', (r) => r.abort());
    await page.addInitScript(([dangNhap, ma]) => {
      if (localStorage.getItem('pik3d')) return;
      localStorage.setItem('pik3d', JSON.stringify({ name: 'Thử', sound: false, learned: true, me: 'moon', ...(ma ? { avatar: ma, avatarAt: 1 } : {}) }));
      if (dangNhap) { localStorage.setItem('pik_acc', JSON.stringify({ at: 'x', rt: 'x', exp: 4e9, uid: 'u-thu', email: 'thu@pik.test', prov: 'email', meta: {} })); localStorage.setItem('pik_luu_cua', JSON.stringify('u-thu')); }
    }, [dangNhap, ma]);
    const mo = async () => { await page.goto(`http://localhost:${srv.address().port}/index.html`); await page.waitForFunction(() => window.PikAvatar && document.querySelector('#pcRoster button') && document.getElementById('hMeImg').src, null, { timeout: 120000 }); };
    const hinh = () => page.evaluate((ma) => { const s = document.getElementById('hMeImg').getAttribute('src'); return ma && s === PikAvatar.image(ma) ? 'avatar' : s; }, ma);
    const giu = dangNhap && !!ma;
    await mo(); const h = [await hinh()];
    if (OUT) await page.screenshot({ path: join(OUT, `sanh-${dangNhap ? 'tk' : 'khach'}-${ma ? 'co' : 'chua'}-1.png`) });
    for (let i = 0; i < 3; i++) { await page.evaluate(() => document.getElementById('hNextCh').click()); h.push(await hinh()); }
    await page.waitForTimeout(700); if (OUT) await page.screenshot({ path: join(OUT, `sanh-${dangNhap ? 'tk' : 'khach'}-${ma ? 'co' : 'chua'}-2.png`) });
    await mo(); h.push(await hinh());
    check(`sảnh, ${ten}`, giu ? h.every((x) => x === 'avatar') : !h.includes('avatar') && new Set(h.slice(0, 4)).size === 4 && h[4] === h[3], h.map((x) => String(x).slice(0, 40)));
    { // các màn khác: hình đối đầu, bảng đấu, bảng tỉ số trong trận, màn kết quả
      const xem = (sel) => page.evaluate(([sel, ma]) => { const e = document.querySelector(sel), s = e && e.getAttribute('src'); return ma && s === PikAvatar.image(ma) ? 'avatar' : s; }, [sel, ma]);
      const chup = async (n) => { if (OUT) { await page.waitForTimeout(500); await page.screenshot({ path: join(OUT, `man-${dangNhap ? 'tk' : 'khach'}-${ma ? 'co' : 'chua'}-${n}.png`) }); } };
      const bam = (id) => page.evaluate((id) => document.getElementById(id).click(), id), r = {};
      await bam('bVsAI'); r.doiDau = await xem('#vsMe'); r.mayDoiDau = await xem('#vsAi'); await chup('doi-dau');
      await mo(); await bam('bTour'); await page.locator('#tour button', { hasText: 'Xem bảng điểm' }).first().click(); await page.waitForSelector('#tour .gd-av img', { state: 'attached' });
      const bang = await page.evaluate((ma) => [...document.querySelectorAll('#tour .gd-av img')].map((e) => { const s = e.getAttribute('src'); return ma && s === PikAvatar.image(ma) ? 'avatar' : s; }), ma); r.giaiDau = bang.includes('avatar') ? 'avatar' : bang.find((x) => x.includes('moon')) || bang[0]; r.nguoiKhac = bang.find((x) => x !== 'avatar' && !x.includes('moon')); await chup('giai-dau');
      await mo(); await bam('bQuick'); await page.waitForFunction(() => !document.getElementById('hud').hidden && document.querySelector('#hud .hav'), null, { timeout: 180000 }); await page.waitForTimeout(3000);
      r.trongTran = await xem('#hud .hud-faces .hav'); r.mayTrongTran = await page.evaluate(() => [...document.querySelectorAll('#hud .hud-faces')].at(-1).querySelector('img').getAttribute('src')); await chup('trong-tran');
      await page.evaluate(() => { __pik.score([11, 8]); __pik.showOver(0); }); r.ketQua = await xem('#oMe'); r.mayKetQua = await xem('#oAi'); await chup('ket-qua');
      const cua = ['doiDau', 'giaiDau', 'trongTran', 'ketQua'], may = ['mayDoiDau', 'nguoiKhac', 'mayTrongTran', 'mayKetQua'];
      // khách có hình: như trước, chỉ màn kết quả hiện hình đã tạo
      check(`mọi màn, ${ten}`, cua.every((k) => (giu || (ma && k === 'ketQua')) ? r[k] === 'avatar' : /^av\//.test(r[k])) && may.every((k) => /^av\//.test(r[k])), Object.fromEntries(Object.entries(r).map(([k, v]) => [k, String(v).slice(0, 30)])));
      await mo();
    }
    if (giu) { // tạo hình mới rồi quay ra: sảnh đổi theo ngay
      await page.evaluate(() => document.getElementById('hAcc').click()); await page.waitForSelector('.pa-edit:not([disabled])'); await page.click('.pa-edit');
      await page.click('.pik-editor nav button:nth-child(2)'); await page.click('.pa-grid button:nth-child(2)'); await page.click('.pik-editor footer button');
      const moi = await saved(page); await page.evaluate(() => document.getElementById('accBk').click());
      await page.waitForFunction(() => !document.getElementById('home').hidden, null, { timeout: 5000 });
      check('sảnh đổi ngay sau khi sửa hình', moi !== ma && await page.evaluate((m) => document.getElementById('hMeImg').getAttribute('src') === PikAvatar.image(m), moi), moi);
    }
    check(`sảnh, ${ten}: không lỗi trang`, !errs.length, errs); await ctx.close();
  }
}
await browser.close(); srv.close();
console.log(JSON.stringify(out, null, 1)); console.log(fail ? `KHÔNG ĐẠT ${fail}` : 'ĐẠT HẾT'); process.exit(fail ? 1 : 0);
