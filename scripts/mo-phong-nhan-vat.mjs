// Mô phỏng cân bằng nhân vật (chỉ số TRAIT + chiêu Hứng khởi). Chạy trận thật của site/index.html trong Chromium không màn hình
// ở chế độ #test, giống scripts/mo-phong-loi-choi.mjs: bên P là "người giả lập", bên kia là máy; lối chơi Toàn diện + vợt Cân bằng cho cả hai.
// Vòng tròn: mỗi cặp nhân vật đấu cả hai chiều (A là người giả lập, rồi B là người giả lập) với cùng hạt giống, nên lợi thế ghế
// và chuỗi ngẫu nhiên triệt tiêu khi cộng hai chiều.
//
// Chạy: node scripts/mo-phong-nhan-vat.mjs [số trận mỗi chiều mỗi cặp=6] [số luồng=2] > ket-qua.json
//   CHARS=truu,moon,...   chỉ chạy các nhân vật này (mặc định cả 8)
//   FOCUS=minh,lan        chỉ chạy các cặp có một nhân vật trong FOCUS và một nhân vật ngoài FOCUS
//   OUT=<tệp .jsonl>      ghi từng trận ngay khi xong (dừng giữa chừng vẫn giữ kết quả)
//   SITE=<bản sao site/ đã sửa TRAIT> để dò chỉ số mà không sửa mã
//   SEED=<số gốc hạt giống, mặc định 5000> để chạy đợt khác chuỗi ngẫu nhiên
//   CHROME=<đường dẫn Chromium>, PLAYWRIGHT=<thư mục chứa gói playwright hoặc playwright-core>
//   DIFF=easy|mid|hard|pro   mức máy (mặc định hard)
//   RELOAD=40   mở lại trang sau mỗi 40 trận mỗi luồng (trang chạy lâu chậm dần)
//   RULES=std|fast   chỉ chạy một luật (mặc định xen kẽ). Luật Nhanh tính điểm mọi pha nên nhanh gấp đôi và đủ để so tỉ lệ ăn điểm
//   DBL=1   đánh đôi: A + z1 đấu B + z2 rồi B + z1 đấu A + z2 (z1, z2 là hai nhân vật khác, đổi theo trận).
//           Cần __pik.sim nhận o.mate, o.ai2 (site/index.html từ bản có dòng này; bản cũ chọn đồng đội ngẫu nhiên)
// Mỗi trận: luật xen kẽ Chuẩn/Nhanh. Không dùng trong CI.
import { createServer } from 'node:http';
import { readFile, appendFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(process.env.PLAYWRIGHT ? join(resolve(process.env.PLAYWRIGHT), 'x.js') : import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('playwright-core'); }
const N = Number(process.argv[2] || 6), WORKERS = Number(process.argv[3] || 2);
const SITE = resolve(process.env.SITE || new URL('../site', import.meta.url).pathname);
const ALL = 'truu,moon,lyn,su,ian,kens,minh,lan,camille'.split(','), CHARS = process.env.CHARS ? process.env.CHARS.split(',') : ALL;
const FOCUS = process.env.FOCUS ? process.env.FOCUS.split(',') : null;
const DIFF = process.env.DIFF || 'hard', DBL = process.env.DBL === '1', RELOAD = Number(process.env.RELOAD || 40);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.vrm': 'model/gltf-binary', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.css': 'text/css', '.jpg': 'image/jpeg' };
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
for (let a = 0; a < CHARS.length; a++) for (let b = a + 1; b < CHARS.length; b++) for (let i = 0; i < N; i++) {
  if (FOCUS && FOCUS.includes(CHARS[a]) === FOCUS.includes(CHARS[b])) continue;
  const seed = Number(process.env.SEED || 5000) + a * 100 + b * 10 + i, rules = process.env.RULES || (i % 2 ? 'fast' : 'std');
  // Đôi: ghế đồng đội của người (P2) luôn là z1, ghế thứ hai bên máy (AI2) luôn là z2; A và B đổi ghế giữa hai chiều nên mỗi bên được ghép với cả z1 và z2
  const others = ALL.filter(c => c !== CHARS[a] && c !== CHARS[b]), z1 = DBL ? others[(2 * i) % others.length] : undefined, z2 = DBL ? others[(2 * i + 1) % others.length] : undefined;
  jobs.push({ me: CHARS[a], ai: CHARS[b], z1, z2, seed, rules }, { me: CHARS[b], ai: CHARS[a], z1, z2, seed, rules });
}
const browser = await pw.chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox', '--no-zygote', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
async function openPage() {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.route(/peerjs|supabase\.co|fonts\.|cdn\.jsdelivr|google\.com|gstatic/, r => r.abort());
  page.on('pageerror', e => console.error('Lỗi trang:', e.message));
  await page.goto(`http://localhost:${port}/index.html#test,1,human,${DIFF},std,${CHARS[0]},${CHARS[1]},bot`);
  await page.waitForFunction(() => window.__pik?.sim, null, { timeout: 240000 });
  return page;
}
async function run(page, job) {
  job = { ...job, diff: DIFF };
  return { ...job, ...await page.evaluate(async job => {
    let a = job.seed; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const r = await window.__pik.sim({ diff: job.diff, rules: job.rules, dbl: !!job.z1, me: job.me, ai: job.ai, mate: job.z1, ai2: job.z2, build: { playstyle: 'allcourt', paddle: 'balanced' } });
    return { diff: job.diff, dg: r.dg, score: r.score, over: r.over, rallies: r.rallies, kinds: r.kinds, grades: r.grades, miss: r.miss, specials: window.__dbg().specials.slice() };
  }, job) };
}
const out = [];
await Promise.all(Array.from({ length: WORKERS }, async (_, w) => {
  let page = await openPage(), n = 0;
  for (let i = w; i < jobs.length; i += WORKERS) { if (++n % RELOAD === 0) { await page.close(); page = await openPage(); } const r = await run(page, jobs[i]); out.push(r); if (process.env.OUT) await appendFile(process.env.OUT, JSON.stringify(r) + '\n'); if (out.length % 10 === 0) console.error(out.length + '/' + jobs.length); }
  await page.close();
}));
await browser.close(); server.close();
console.log(JSON.stringify(out));
