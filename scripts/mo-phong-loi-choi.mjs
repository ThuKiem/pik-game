// Mô phỏng cân bằng phong cách chơi + lõi vợt (Ngày 4). Chạy cả trận thật của site/index.html trong Chromium không màn hình
// ở chế độ #test: bạn là "người giả lập" (testBot bấm nút với độ lệch nhịp ngẫu nhiên ±0,15 giây, nên Kiểm soát có tác dụng),
// đối thủ là máy giữ Toàn diện + Cân bằng. Math.random có hạt giống cố định theo số trận, nên mọi tổ hợp gặp cùng chuỗi ngẫu nhiên
// lúc bắt đầu (so sánh cặp), và hai bản mã giống nhau cho đúng cùng kết quả (kiểm hồi quy).
//
// Chạy: node scripts/mo-phong-loi-choi.mjs [số trận mỗi tổ hợp=80] [số luồng=4] > ket-qua.json
//   THREE_DIR=<thư mục gói three@0.170.0> nếu máy không vào được cdn.jsdelivr.net
//   SITE=<thư mục site khác> để chạy bản khác (ví dụ bản v.94 lấy bằng git worktree) với cùng hạt giống
//   ONLY=allcourt/balanced,banger/power  chỉ chạy vài tổ hợp
// Cần gói playwright (npm i -D playwright hoặc dùng bản cài sẵn). Không dùng trong CI.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const N = Number(process.argv[2] || 80), WORKERS = Number(process.argv[3] || 4);
const SITE = resolve(process.env.SITE || new URL('../site', import.meta.url).pathname);
const THREE = process.env.THREE_DIR;
const STYLES = ['allcourt', 'banger', 'dinker', 'speedster'], PADS = ['balanced', 'power', 'control'];
const CHARS = ['truu', 'moon', 'lyn', 'su', 'ian', 'kens'];
// mỗi tổ hợp: 80 trận = Khó luật Chuẩn 30, Khó luật Nhanh 20, Vừa 10, Pro 10, Khó đánh đôi 10
const MIX = [['hard', 'std', 30], ['hard', 'fast', 20], ['mid', 'fast', 10], ['pro', 'fast', 10], ['hard', 'fast', 10, 'dbl']];
function plan(i) {
  let k = i % 80;
  for (const [diff, rules, n, dbl] of MIX) { if (k < n) return { diff, rules, dbl: !!dbl }; k -= n; }
}
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.vrm': 'model/gltf-binary', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.css': 'text/css' };
const server = createServer(async (req, res) => {
  try {
    const p = join(SITE, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!p.startsWith(SITE)) throw 0;
    const body = await readFile(p);
    res.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' }); res.end(body);
  } catch { res.writeHead(404); res.end(); }
}).listen(0);
const port = server.address().port;

const jobs = [];
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
for (const s of STYLES) for (const p of PADS) {
  if (only && !only.includes(s + '/' + p)) continue;
  for (let i = 0; i < N; i++) jobs.push({ style: s, paddle: p, seed: 1000 + i, ...plan(i), me: CHARS[i % 6], ai: CHARS[(i + 1 + (i / 6 | 0)) % 6] });
}
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
async function run(job) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  if (THREE) await page.route(/cdn\.jsdelivr\.net\/npm\/three@0\.170\.0\/(.*)/, r => r.fulfill({ path: join(THREE, new URL(r.request().url()).pathname.replace('/npm/three@0.170.0/', '')), contentType: 'text/javascript' }));
  await page.route(/peerjs|supabase\.co|fonts\./, r => r.abort());
  await page.addInitScript(([build, seed]) => {
    localStorage.setItem('pik_build', build);
    let a = seed; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }, [JSON.stringify({ playstyle: job.style, paddle: job.paddle }), job.seed]);
  const hash = `#test,60000,human,${job.diff},${job.rules},${job.me},${job.ai},bot,stopdone${job.dbl ? ',dbl' : ''}`;
  await page.goto(`http://localhost:${port}/index.html${hash}`);
  await page.waitForFunction(() => window.__pik?.lc?.result().over, null, { timeout: 240000 }).catch(() => {});
  const r = await page.evaluate(() => { const r = window.__pik.lc.result(); return { score: r.score, over: r.over, kinds: r.stats.kinds, grades: r.stats.grades, dive: r.stats.dive || 0, rallies: r.stats.rallies.length, miss: r.stats.miss }; });
  await page.close();
  return { ...job, ...r };
}
const out = [];
let next = 0;
await Promise.all(Array.from({ length: WORKERS }, async () => {
  while (next < jobs.length) { const j = jobs[next++]; out.push(await run(j)); if (out.length % 20 === 0) console.error(out.length + '/' + jobs.length); }
}));
await browser.close(); server.close();
console.log(JSON.stringify(out));
