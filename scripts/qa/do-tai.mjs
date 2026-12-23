// Đo tải trang (H5, FIX-197): số yêu cầu, dung lượng truyền thật (đã nén), thời gian tới khi bấm được và tới khi vào trận.
//   QA_CHROME=... QA_PLAYWRIGHT=... node scripts/qa/do-tai.mjs      mạng giả lập 4G (9 Mbit/s, trễ 85 ms)
// Máy chủ thử nén brotli tệp văn bản như Cloudflare. Thời gian vẽ là của máy chạy lệnh, chỉ dùng so trước và sau.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { brotliCompressSync, constants } from 'node:zlib';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
const SITE = path.resolve(process.env.QA_SITE || path.join(path.dirname(fileURLToPath(import.meta.url)), '../../site'));
const pw = await import(process.env.QA_PLAYWRIGHT ? pathToFileURL(process.env.QA_PLAYWRIGHT).href : 'playwright'), chromium = pw.chromium || pw.default.chromium;
const L = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' }, nen = new Map();
const sv = createServer(async (q, r) => { try { let f = path.join(SITE, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!f.startsWith(SITE)) throw 0; if (f.endsWith(path.sep)) f += 'index.html'; let b = await readFile(f); const e = path.extname(f), h = { 'content-type': L[e] || 'application/octet-stream', etag: '"' + b.length + '"', 'cache-control': 'public, max-age=0, must-revalidate' };
  if (q.headers['if-none-match'] === h.etag) { r.writeHead(304, h); return r.end(); }
  if (/^(\.html|\.m?js|\.json|\.css|\.svg)$/.test(e)) { if (!nen.has(f)) nen.set(f, brotliCompressSync(b, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } })); b = nen.get(f); h['content-encoding'] = 'br'; }
  r.writeHead(200, h); r.end(b); } catch { r.writeHead(404); r.end(); } });
await new Promise(k => sv.listen(0, '127.0.0.1', k)); const url = `http://127.0.0.1:${sv.address().port}/`;
const br = await chromium.launch({ executablePath: process.env.QA_CHROME || undefined, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1'] });
const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
for (const lan of ['bộ nhớ đệm trống', 'bộ nhớ đệm ấm']) {
  const p = await ctx.newPage(), c = await ctx.newCDPSession(p); // chặn mạng ngoài bằng --host-resolver-rules: p.route() sẽ tắt bộ nhớ đệm
  await c.send('Network.enable'); await c.send('Network.emulateNetworkConditions', { offline: false, latency: 85, downloadThroughput: 9e6 / 8, uploadThroughput: 3e6 / 8 });
  const ten = new Map(), loai = {}; let byte = 0, so = 0; c.on('Network.responseReceived', e => e.response.url.startsWith('http') && ten.set(e.requestId, new URL(e.response.url).pathname));
  c.on('Network.loadingFinished', e => { if (!ten.has(e.requestId)) return; so++; byte += e.encodedDataLength; const k = path.extname(ten.get(e.requestId) || '') || 'html'; loai[k] = (loai[k] || 0) + e.encodedDataLength; });
  const t = Date.now(); await p.goto(url); await p.waitForFunction(() => document.querySelector('#pcRoster button') && !document.querySelector('#home').hidden, null, { timeout: 180000 });
  const t1 = Date.now() - t, s1 = so, b1 = byte; await p.evaluate(() => document.querySelector('#bQuick').click());
  await p.waitForFunction(() => !document.querySelector('#hud').hidden, null, { timeout: 180000 }); const t2 = Date.now() - t;
  await p.waitForTimeout(3000); const mb = n => (n / 1e6).toFixed(2) + ' MB';
  console.log(`${lan}: sảnh bấm được ${(t1 / 1000).toFixed(1)} giây, ${s1} yêu cầu, ${mb(b1)} | vào trận ${(t2 / 1000).toFixed(1)} giây, tổng ${so} yêu cầu, ${mb(byte)}`);
  console.log('   ' + Object.entries(loai).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + mb(v)).join(' · ')); await p.close();
}
await br.close(); sv.close();
