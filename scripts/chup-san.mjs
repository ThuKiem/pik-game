// Chụp sân trong trận thật để duyệt nền tranh (docs/san-tranh.md). Bấm "Đấu với máy" ở sảnh như người chơi.
// Chạy: CHROME=<đường dẫn Chrome> PLAYWRIGHT=<thư mục gói playwright> \
//       node scripts/chup-san.mjs <thư mục ra> <sân> <góc,...> <cỡ,...> [zoom]
//   ví dụ: node scripts/chup-san.mjs /tmp/anh park back,close,top,side 1366x768,844x390,390x844 0.7
// XEM=1: vào chế độ xem máy đấu (bắt buộc với góc side trên màn dọc). VU=1: thêm ảnh lúc khán giả reo.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
const { chromium } = await import(process.env.PLAYWRIGHT ? join(process.env.PLAYWRIGHT, 'index.mjs') : 'playwright');
const SITE = resolve(new URL('../site', import.meta.url).pathname);
const [,, OUT = '/tmp/chup-san', SAN = 'park', GOC = 'back', CO = '1366x768', ZOOM = '1'] = process.argv;
await mkdir(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const srv = createServer(async (q, r) => { try { const p = join(SITE, decodeURIComponent(new URL(q.url, 'http://x').pathname)); const b = await readFile(p); r.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } }).listen(0);
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let loi = 0;
for (const goc of GOC.split(',')) {
  const co = CO.split(',').map(s => s.split('x').map(Number));
  const ctx = await browser.newContext({ viewport: { width: co[0][0], height: co[0][1] }, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.on('pageerror', e => { loi++; console.log(goc, 'LỖI TRANG', e.message); });
  await page.route(/peerjs|supabase\.co|accounts\.google|fonts\.g|workers\.dev|fly\.dev/, r => r.abort());
  await page.addInitScript(([court, cam, z]) => {
    localStorage.setItem('pik3d', JSON.stringify({ name: 'Thử', sound: false, assist: true, me: 'moon', diff: 'easy', rules: 'rally', court, cam }));
    for (const h of ['landscape', 'portrait']) localStorage.setItem(`pik_zoom_${cam}-${h}`, z);
  }, [SAN, goc, ZOOM]);
  await page.goto(`http://localhost:${srv.address().port}/index.html`);
  await page.waitForFunction(() => window.__pik && document.querySelector('#pcRoster button'), null, { timeout: 120000 });
  await page.waitForTimeout(1500);
  await page.evaluate(id => document.getElementById(id).click(), process.env.XEM ? 'bWatch' : 'bQuick');
  await page.waitForFunction(() => document.getElementById('loading')?.hidden && !document.getElementById('hud')?.hidden, null, { timeout: 120000 });
  for (const [width, height] of co) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(4000); // chờ tranh của hướng màn mới tải và camera đứng yên
    await page.screenshot({ path: join(OUT, `${SAN}-${goc}-${width}x${height}.png`) });
  }
  if (process.env.VU) { await page.evaluate(() => window.__cheer()); await page.waitForTimeout(400); await page.screenshot({ path: join(OUT, `${SAN}-${goc}-vu.png`) }); }
  await ctx.close();
}
await browser.close(); srv.close();
console.log(loi ? `${loi} lỗi trang` : 'không lỗi trang', '→', OUT);
process.exit(loi ? 1 : 0);
