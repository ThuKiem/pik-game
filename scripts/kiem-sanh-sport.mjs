// Sửa tồn đọng sau #130 (Sport B): kiểm trên trang thật trong Chromium, không chèn mã vào game.
// - Sảnh: chọn nhân vật đang là đối thủ hoặc đồng đội thì đổi chỗ với nhân vật cũ, các vị trí khác giữ nguyên (đơn và đôi).
// - Thiết lập: đổi mức độ giữ luật đã chọn; điều kiện mở Pro hiện trên màn (cả màn nhỏ); mô tả nút Pro không dính chữ;
//   avatar đồng đội và đối thủ 2 có kích thước sẵn.
// - Chọn nhân vật rồi Hủy thì đội hình không đổi; vào trận đơn và đôi từ màn thiết lập không lỗi trang.
// Chạy: node scripts/kiem-sanh-sport.mjs  (CHROME=<đường dẫn Chrome>, PLAYWRIGHT=<thư mục gói playwright>)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
const { chromium } = await import(process.env.PLAYWRIGHT ? join(process.env.PLAYWRIGHT, 'index.mjs') : 'playwright');
const SITE = resolve(new URL('../site', import.meta.url).pathname);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.vrm': 'model/gltf-binary', '.wasm': 'application/wasm' };
const srv = createServer(async (q, r) => { try { const p = join(SITE, decodeURIComponent(new URL(q.url, 'http://x').pathname)); const b = await readFile(p); r.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' }); r.end(b) } catch { r.writeHead(404); r.end() } }).listen(0);
const URL0 = `http://localhost:${srv.address().port}/index.html`;
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

const out = {}; let fail = 0;
const check = (name, ok, info) => { out[name] = ok ? 'ĐẠT' : { 'KHÔNG ĐẠT': info }; if (!ok) fail++; };
async function open(prefs, vp = { width: 1280, height: 800 }) {
  const page = await browser.newPage({ viewport: vp });
  await page.route(/peerjs|supabase\.co|accounts\.google|fonts\.googleapis/, (r) => r.abort());
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.addInitScript((p) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('pik3d', JSON.stringify(p)); sessionStorage.setItem('seeded', '1'); } }, { name: 'Thử', sound: false, assist: true, ...prefs });
  await page.goto(URL0);
  await page.waitForFunction(() => document.querySelector('#pcRoster button'), null, { timeout: 120000 });
  return { page, errs };
}
const prefsOf = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('pik3d')));

// 1. Sảnh, đơn: chọn đúng đối thủ thì đổi chỗ
{ const { page, errs } = await open({ me: 'ian', ai: 'moon', dbl: false });
  await page.click('#pcRoster button[data-char=moon]');
  const p = await prefsOf(page);
  check('sảnh đơn: chọn đối thủ Moon thì Lynh thành đối thủ', p.me === 'moon' && p.ai === 'ian', p);
  await page.click('#pcRoster button[data-char=lyn]');
  const q = await prefsOf(page);
  check('sảnh đơn: chọn người ngoài đội hình thì giữ đối thủ', q.me === 'lyn' && q.ai === 'ian', q);
  check('sảnh đơn: không lỗi trang', !errs.length, errs);
  await page.close(); }

// 2. Sảnh, đôi: chọn đồng đội / đối thủ 2 thì chỉ vị trí đó đổi
{ const { page, errs } = await open({ me: 'ian', mate: 'moon', ai: 'lyn', ai2: 'su', dbl: true });
  await page.click('#pcRoster button[data-char=moon]');
  const p = await prefsOf(page);
  check('sảnh đôi: chọn đồng đội Moon thì Lynh thành đồng đội, đối thủ giữ nguyên', p.me === 'moon' && p.mate === 'ian' && p.ai === 'lyn' && p.ai2 === 'su', p);
  await page.click('#pcRoster button[data-char=su]');
  const q = await prefsOf(page);
  check('sảnh đôi: chọn đối thủ 2 Su thì Moon thành đối thủ 2', q.me === 'su' && q.mate === 'ian' && q.ai === 'lyn' && q.ai2 === 'moon', q);
  await page.click('#pcRoster button[data-char=lyn]');
  const r = await prefsOf(page);
  check('sảnh đôi: chọn đối thủ 1 Hân thì Su thành đối thủ 1', r.me === 'lyn' && r.mate === 'ian' && r.ai === 'su' && r.ai2 === 'moon', r);
  check('sảnh đôi: không lỗi trang', !errs.length, errs);
  await page.close(); }

// 3. Thiết lập: luật giữ khi đổi mức, điều kiện Pro, mô tả, avatar; vào trận
for (const [dbl, vp] of [[false, { width: 1280, height: 800 }], [true, { width: 360, height: 640 }]]) {
  const tag = dbl ? 'đôi, màn 360×640' : 'đơn, màn 1280×800';
  const { page, errs } = await open({ me: 'truu', mate: 'moon', ai: 'lyn', ai2: 'su', dbl, diff: 'mid', rules: 'std' }, vp);
  await page.evaluate(() => document.getElementById('bVsAI').click());
  await page.waitForSelector('#setup:not([hidden])', { timeout: 20000 }).catch(() => {});
  await page.evaluate(() => document.querySelector('#rulesSeg [data-k=fast]').click());
  for (const k of ['hard', 'easy', 'mid']) {
    await page.evaluate((k) => document.querySelector(`#lvls [data-k=${k}]`).click(), k);
    const r = await page.evaluate(() => document.querySelector('#rulesSeg [aria-checked=true]')?.dataset.k);
    check(`${tag}: chọn Nhanh rồi đổi mức ${k} vẫn là Nhanh`, r === 'fast', r);
  }
  const pro = await page.evaluate(() => { const b = document.querySelector('#lvls [data-k=pro]'), l = document.getElementById('suProLock'); if (!l) return { dis: b.disabled, title: b.title, text: '', shown: false, thieu: 'không có #suProLock' }; const r = l.getBoundingClientRect();
    return { dis: b.disabled, title: b.title, text: l.textContent, shown: !l.hidden && r.width > 0 && r.height > 0, vw: innerWidth, right: r.right }; });
  check(`${tag}: Pro khóa có dòng điều kiện mở hiện trên màn`, pro.dis && pro.shown && /Giải đấu Khó/.test(pro.text) && pro.right <= pro.vw + 1, pro);
  check(`${tag}: mô tả nút Pro không dính chữ`, /nghiệp\. Vô địch/.test(pro.title), pro.title);
  const av = await page.evaluate(() => ['vsMate', 'vsAi2'].map((id) => { const e = document.getElementById(id); return [e.getAttribute('width'), e.getAttribute('height'), e.hidden]; }));
  check(`${tag}: avatar đồng đội, đối thủ 2 có kích thước sẵn`, av.every(([w, h]) => w === '44' && h === '44') && av.every(([, , hd]) => hd === !dbl), av);
  await page.evaluate(() => document.getElementById('bGo').click());
  await page.waitForTimeout(6000);
  const st = await page.evaluate(() => ({ setup: !document.getElementById('setup').hidden && getComputedStyle(document.getElementById('setup')).display !== 'none', canvas: !!document.querySelector('canvas') }));
  check(`${tag}: vào trận từ thiết lập, không lỗi trang`, !errs.length && st.canvas, { errs, st });
  const saved = await prefsOf(page);
  check(`${tag}: luật Nhanh được lưu khi vào trận`, saved.rules === 'fast' && saved.diff === 'mid', saved);
  await page.close();
}

// 4. Chọn nhân vật rồi Hủy: đội hình không đổi
{ const { page, errs } = await open({ me: 'truu', mate: 'moon', ai: 'lyn', ai2: 'su', dbl: true });
  await page.evaluate(() => document.getElementById('hMe').click());
  await page.waitForTimeout(500);
  await page.evaluate(() => { const c = [...document.querySelectorAll('#cards button, #cards [data-k]')].find((x) => /Hân/i.test(x.textContent)); c && c.click(); });
  await page.evaluate(() => document.getElementById('pBack').click());
  const p = await prefsOf(page);
  check('chọn Hân rồi Hủy: đội hình đôi giữ nguyên', p.me === 'truu' && p.mate === 'moon' && p.ai === 'lyn' && p.ai2 === 'su', p);
  check('Hủy: không lỗi trang', !errs.length, errs);
  await page.close(); }

await browser.close(); srv.close();
console.log(JSON.stringify(out, null, 1));
console.log(fail ? `KHÔNG ĐẠT ${fail} ca` : 'ĐẠT tất cả');
process.exit(fail ? 1 : 0);
