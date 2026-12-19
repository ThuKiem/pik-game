// Trung 19/12: trong trận, giữ một nút rồi vuốt chỉnh hướng; ngón trượt qua nút khác không được đổi cú.
// Chạm thật (CDP touch) trên Chromium, kiểu 5 nút và kiểu 3 nút. Chạy: node scripts/kiem-giu-nut.mjs (CHROME=..., PLAYWRIGHT=...)
import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, resolve } from 'node:path';
const { chromium } = await import(process.env.PLAYWRIGHT ? join(process.env.PLAYWRIGHT, 'index.mjs') : 'playwright');
const SITE = resolve(new URL('../site', import.meta.url).pathname);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.vrm': 'model/gltf-binary' };
const srv = createServer(async (q, r) => { try { const p = join(SITE, decodeURIComponent(new URL(q.url, 'http://x').pathname)); const b = await readFile(p); r.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' }); r.end(b) } catch { r.writeHead(404); r.end() } }).listen(0);
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const res = {};
for (const pLv of ['5', 'pro']) {
  const page = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true });
  await page.route(/peerjs|supabase\.co|accounts\.google|fonts\.googleapis/, (r) => r.abort());
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.addInitScript((pLv) => { localStorage.setItem('pik3d', JSON.stringify({ name: 'Thử', sound: false, learned: true, diff: 'mid', pLv: 'b', ctl: pLv === 'pro' ? 'intent' : 'shot' })); }, pLv);
  await page.goto(`http://localhost:${srv.address().port}/index.html`);
  await page.waitForFunction(() => document.querySelector('#pcRoster button'), null, { timeout: 120000 });
  await page.click('#bQuick');
  await page.waitForFunction(() => !document.getElementById('hud').hidden && document.getElementById('loading').hidden, null, { timeout: 120000 });
  await page.waitForTimeout(1500);
  const sel = pLv === 'pro' ? '#pads .it' : '#pads .s5b';
  const btns = await page.$$eval(sel, bs => bs.filter(b => b.getBoundingClientRect().width).map(b => { const r = b.getBoundingClientRect(); return { k: b.dataset.s || b.dataset.k, x: r.left + r.width / 2, y: r.top + r.height / 2 }; }));
  if (btns.length < 2) { res[pLv] = { from: '?', over: '?', state: '', errs: ['không thấy nút'] }; await page.close(); continue; }
  const a = btns[0], b = btns[btns.length - 1];
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  await touch('touchStart', a.x, a.y);
  for (let i = 1; i <= 12; i++) { await touch('touchMove', a.x + (b.x - a.x) * i / 12, a.y + (b.y - a.y) * i / 12); await page.waitForTimeout(16); }
  await page.waitForTimeout(100);
  const st = await page.evaluate((sel) => [...document.querySelectorAll(sel)].filter(x => x.classList.contains('on') || x.classList.contains('hold') || x.getAttribute('aria-pressed') === 'true').map(x => x.dataset.s || x.dataset.k).join(',') + ' | ' + [...document.querySelectorAll(sel)].map(x => (x.dataset.s || x.dataset.k) + ':' + x.className).join(' '), sel);
  await touch('touchEnd');
  res[pLv] = { from: a.k, over: b.k, state: st, errs };
  await page.close();
}
let fail = 0;
for (const [k, r] of Object.entries(res)) { const ok = r.state && r.state.split(' | ')[0] === r.from && !r.errs.length; if (!ok) fail++; console.log((k === 'pro' ? 'Kiểu 3 nút' : 'Kiểu 5 nút') + ': giữ ' + r.from + ', vuốt qua ' + r.over + ' → ' + (ok ? 'ĐẠT (giữ nguyên nút)' : 'KHÔNG ĐẠT ' + JSON.stringify(r))); }
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
