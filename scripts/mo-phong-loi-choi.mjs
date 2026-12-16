// Mô phỏng cân bằng phong cách chơi + lõi vợt (Ngày 4). Chạy cả trận thật của site/index.html trong Chromium không màn hình
// ở chế độ #test: bạn là "người giả lập" (testBot bấm nút với độ lệch nhịp ngẫu nhiên ±0,15 giây, nên Kiểm soát có tác dụng),
// đối thủ là máy giữ Toàn diện + Cân bằng. Math.random có hạt giống cố định theo số trận, nên mọi tổ hợp gặp cùng chuỗi ngẫu nhiên
// lúc bắt đầu (so sánh cặp), và hai bản mã giống nhau cho đúng cùng kết quả (kiểm hồi quy).
//
// Chạy: node scripts/mo-phong-loi-choi.mjs [số trận mỗi tổ hợp=80] [số luồng=4] > ket-qua.json
//   THREE_DIR=<thư mục gói three@0.170.0> nếu máy không vào được cdn.jsdelivr.net
//   SITE=<thư mục site khác> để chạy bản khác (ví dụ bản v.94 lấy bằng git worktree) với cùng hạt giống
//   ONLY=allcourt/balanced,banger/power  chỉ chạy vài tổ hợp
// Mỗi luồng tải trang một lần rồi chơi liên tiếp nhiều trận (window.__pik.sim, chỉ có ở #test).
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
// CHROME=<đường dẫn Chromium> khi máy không tải được trình duyệt của Playwright
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: [...(process.env.CHROME ? ['--no-sandbox', '--no-zygote', '--in-process-gpu', '--ignore-gpu-blocklist'] : []), '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
// mỗi luồng tải trang một lần rồi chơi liên tiếp nhiều trận bằng window.__pik.sim; đặt lại hạt giống trước mỗi trận
async function openPage() {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  if (THREE) await page.route(/cdn\.jsdelivr\.net\/npm\/three@0\.170\.0\/(.*)/, r => r.fulfill({ path: join(THREE, new URL(r.request().url()).pathname.replace('/npm/three@0.170.0/', '')), contentType: 'text/javascript' }));
  await page.route(/peerjs|supabase\.co|fonts\./, r => r.abort());
  page.on('pageerror', e => console.error('Lỗi trang:', e.message));
  await page.goto(`http://localhost:${port}/index.html#test,1,human,hard,std,moon,truu,bot`);
  await page.waitForFunction(() => window.__pik?.sim, null, { timeout: 240000 });
  // tải sẵn đủ 6 nhân vật (cả trận đôi) để trận thật không phải chờ tải, giữ thứ tự chạy cố định
  await page.evaluate(async () => { for (const [me, ai] of [['truu', 'moon'], ['lyn', 'su'], ['ian', 'kens']]) await window.__pik.sim({ diff: 'hard', rules: 'fast', dbl: true, me, ai, steps: 1 }); });
  return page;
}
async function run(page, job) {
  return { ...job, ...await page.evaluate(async ([job]) => {
    let a = job.seed; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    return window.__pik.sim({ diff: job.diff, rules: job.rules, dbl: job.dbl, me: job.me, ai: job.ai, build: { playstyle: job.style, paddle: job.paddle } });
  }, [job]) };
}
// FRESH=1: mỗi trận tải trang mới, hạt giống đặt trước khi trang chạy (chậm hơn khoảng 2 lần nhưng lặp lại đúng từng bit,
// dùng để so hồi quy với bản cũ). Cách nhanh mặc định có thể lệch vài trận giữa hai lần chạy vì thứ tự tải bất đồng bộ.
async function runFresh(job) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  if (THREE) await page.route(/cdn\.jsdelivr\.net\/npm\/three@0\.170\.0\/(.*)/, r => r.fulfill({ path: join(THREE, new URL(r.request().url()).pathname.replace('/npm/three@0.170.0/', '')), contentType: 'text/javascript' }));
  await page.route(/peerjs|supabase\.co|fonts\./, r => r.abort());
  await page.addInitScript(([build, seed]) => {
    localStorage.setItem('pik_build', build);
    let a = seed; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }, [JSON.stringify({ playstyle: job.style, paddle: job.paddle }), job.seed]);
  await page.goto(`http://localhost:${port}/index.html#test,60000,human,${job.diff},${job.rules},${job.me},${job.ai},bot,stopdone${job.dbl ? ',dbl' : ''}`);
  await page.waitForFunction(() => window.__pik?.lc?.result().over, null, { timeout: 240000 }).catch(() => {});
  const r = await page.evaluate(() => { const r = window.__pik.lc.result(); return { score: r.score, over: r.over, kinds: r.stats.kinds, grades: r.stats.grades, dive: r.stats.dive || 0, rallies: r.stats.rallies.length, miss: r.stats.miss }; });
  await page.close();
  return { ...job, ...r };
}
if (process.env.FRESH) {
  const out = [];
  let next = 0;
  await Promise.all(Array.from({ length: WORKERS }, async () => { while (next < jobs.length) out.push(await runFresh(jobs[next++])); }));
  await browser.close(); server.close();
  console.log(JSON.stringify(out));
  process.exit(0);
}
// chia việc cố định: luồng w chạy các trận thứ w, w+WORKERS, ... theo thứ tự, nên cùng N, số luồng và ONLY thì
// hai bản mã chạy cùng chuỗi trận (trạng thái còn lại từ trận trước cũng giống nhau) và so được từng trận
const out = [];
await Promise.all(Array.from({ length: WORKERS }, async (_, w) => {
  const page = await openPage();
  for (let i = w; i < jobs.length; i += WORKERS) { out.push(await run(page, jobs[i])); if (out.length % 20 === 0) console.error(out.length + '/' + jobs.length); }
  await page.close();
}));
await browser.close(); server.close();
console.log(JSON.stringify(out));
