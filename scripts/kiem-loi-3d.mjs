// Kiểm trên trang thật: không có 3D, máy từ chối khử răng cưa, tải thiếu tệp, và mất 3D giữa trận.
// Chạy: CHROME=<Chrome> PLAYWRIGHT=<gói playwright> node scripts/kiem-loi-3d.mjs [thư mục ảnh]
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
const { chromium } = await import(process.env.PLAYWRIGHT ? join(process.env.PLAYWRIGHT, 'index.mjs') : 'playwright');
const SITE = resolve(new URL('../site', import.meta.url).pathname), OUT = process.argv[2]; if (OUT) await mkdir(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const srv = createServer(async (q, r) => { try { const p = join(SITE, decodeURIComponent(new URL(q.url, 'http://x').pathname)), b = await readFile(p); r.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } });
await new Promise((k) => srv.listen(0, k));
const br = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let hong = 0; const bao = (ten, ok, x) => { console.log((ok ? 'ĐẠT ' : 'KHÔNG ĐẠT ') + ten + (ok ? '' : ' ' + JSON.stringify(x))); if (!ok) hong++; };
async function mo({ w = 360, h = 740, gl = 'co', chan = null } = {}) {
  const c = await br.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' }), p = await c.newPage();
  await p.route((u) => u.hostname !== 'localhost', (r) => r.abort());
  if (chan) await p.route(chan, (r) => r.abort());
  await p.addInitScript((gl) => {
    localStorage.setItem('pik3d', JSON.stringify({ name: 'Thử', sound: false, learned: true, me: 'moon' }));
    const g = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (k, o) { if (/webgl/.test(k)) { if (gl === 'khong' || (gl === 'khong-rang-cua' && o?.antialias)) return null; window.__gl = g.call(this, k, o); return window.__gl; } return g.call(this, k, o); };
  }, gl);
  await p.goto(`http://localhost:${srv.address().port}/index.html`); return p;
}
const dang = (p) => p.evaluate(() => PIK_BAO.dang());
const vaoSanh = (p) => p.waitForFunction(() => document.querySelector('#pcRoster button') && !document.getElementById('home').hidden, null, { timeout: 120000 });
const anh = async (p, t) => { if (OUT) await p.screenshot({ path: join(OUT, t + '.png') }); };
{ const p = await mo(); await vaoSanh(p); await p.waitForTimeout(2000); bao('máy bình thường: vào sảnh, không hiện màn báo', await dang(p) === ''); await p.context().close(); }
{ const p = await mo({ gl: 'khong-rang-cua' }); await vaoSanh(p); bao('máy từ chối khử răng cưa: vẫn vào được', await dang(p) === ''); await p.context().close(); }
for (const [w, h] of [[360, 740], [320, 568], [740, 360]]) {
  const p = await mo({ w, h, gl: 'khong' }); await p.waitForSelector('#baoLoi', { timeout: 60000 }); await p.waitForTimeout(2000);
  const x = await p.evaluate(() => { const b = document.querySelector('.bao-chinh').getBoundingClientRect(), n = document.getElementById('baoLoi'); return { dang: PIK_BAO.dang(), tran: n.scrollWidth > n.clientWidth, nut: b.bottom <= innerHeight && b.height >= 44, so: document.querySelectorAll('#baoLoi').length }; });
  bao(`không có 3D ${w}×${h}: có màn báo, nút Thử lại thấy ngay`, x.dang === '3d' && !x.tran && x.nut && x.so === 1, x); await anh(p, `khong-3d-${w}`);
  if (w === 360) { await Promise.all([p.waitForNavigation(), p.click('.bao-chinh')]); await p.waitForSelector('#baoLoi', { timeout: 60000 }); bao('Thử lại nạp lại game', true); }
  await p.context().close();
}
for (const [ten, chan] of [['thiếu mô-đun', /nhan-vat\.mjs/], ['thiếu dữ liệu chuyển động', /clips\.json/]]) { const p = await mo({ chan }); const ok = await p.waitForSelector('#baoLoi', { timeout: 60000 }).then(() => true, () => false); bao(ten + ': có màn báo', ok && await dang(p) === 'tai'); if (chan.test('clips.json')) await anh(p, 'thieu-tep'); await p.context().close(); }
{ // mất 3D
  const p = await mo(); await vaoSanh(p);
  const mat = () => p.evaluate(() => { window.__x ??= __gl.getExtension('WEBGL_lose_context'); __x.loseContext(); }), tra = () => p.evaluate(() => __x.restoreContext());
  await mat(); await p.waitForTimeout(5000); bao('mất 3D ở sảnh: chưa làm phiền', await dang(p) === ''); await tra(); await p.waitForTimeout(500);
  await p.evaluate(() => document.getElementById('bQuick').click()); await p.waitForFunction(() => !document.getElementById('hud').hidden && document.querySelector('#hud .hav'), null, { timeout: 120000 }); await p.waitForTimeout(3000);
  await anh(p, 'tran-truoc');
  await mat(); await p.waitForTimeout(1200); await tra(); await p.waitForTimeout(5000); bao('mất 3D rồi trả lại nhanh: đánh tiếp, không hiện màn báo', await dang(p) === ''); await anh(p, 'tran-tra-lai');
  await mat(); await p.waitForFunction(() => PIK_BAO.dang() === 'ngat', null, { timeout: 30000 }).catch(() => {});
  bao('mất 3D giữa trận: báo và tạm dừng', await dang(p) === 'ngat' && await p.evaluate(() => !document.getElementById('pause').hidden)); await anh(p, 'mat-3d');
  await tra(); await p.waitForTimeout(1500); bao('3D về muộn: tự ẩn màn báo, trận vẫn tạm dừng', await dang(p) === '' && await p.evaluate(() => !document.getElementById('pause').hidden));
  await p.context().close();
}
await br.close(); srv.close(); console.log(hong ? `KHÔNG ĐẠT ${hong}` : 'ĐẠT HẾT'); process.exit(hong ? 1 : 0);
