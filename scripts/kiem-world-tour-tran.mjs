// World Tour · nối trận (WT6): kiểm trên trang thật trong Chromium qua window.__pik.wt (nút sảnh vẫn khóa).
// - Vào trận Tour: đúng nhân vật, đối thủ, sân của chặng, bảng nhãn "World Tour · vòng".
// - Điểm thật được theo dõi (điểm bị dẫn); hết trận ghi WT1 + WT3 một lần, hiện điểm Tour và quà mới, nút Vòng tiếp.
// - Vòng tiếp vào trận mới cùng chặng; Về sảnh trả lại nhân vật, mức, luật cũ; không ghi ví Sao.
// - Trận đôi (Hội An) dùng đồng đội đã khóa.
// Chạy: node scripts/kiem-world-tour-tran.mjs  (CHROME=<đường dẫn Chrome>, PLAYWRIGHT=<thư mục gói playwright>)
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

const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await page.route(/peerjs|supabase\.co|accounts\.google|fonts\.googleapis/, (r) => r.abort());
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('pik3d', JSON.stringify({ name: 'Thử', sound: false, assist: true, me: 'kens', diff: 'easy', rules: 'rally' })); localStorage.setItem('pik_wallet', '7'); const d=new Date(),k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');localStorage.setItem('pik_daily',JSON.stringify({day:k,prog:1,done:true,streak:1,last:k})); /* thử thách hằng ngày đã xong: ví chỉ đổi nếu Tour trao Sao */  sessionStorage.setItem('seeded', '1'); } });
await page.goto(URL0);
await page.waitForFunction(() => document.querySelector('#pcRoster button') && window.__pik && window.__pik.wt, null, { timeout: 120000 });
await page.waitForFunction(() => !document.getElementById('hTourSlot').disabled, null, { timeout: 15000 }).catch(() => {});
const before = await page.evaluate(() => ({ slot: document.getElementById('hTourSlot').disabled }));
check('màn Tour thật đã đăng ký: nút sảnh sáng ngay khi mở game', before.slot === false, before);
const pre = await page.evaluate(() => JSON.parse(localStorage.getItem('pik3d')));
// mở công khai: nút sáng khi màn Tour đăng ký; bấm gọi màn Tour
await page.evaluate(() => window.__pik.wt.ui(() => { window.__wtOpened = (window.__wtOpened || 0) + 1; }));
await page.waitForFunction(() => !document.getElementById('hTourSlot').disabled, null, { timeout: 10000 }).catch(() => {});
const op = await page.evaluate(() => { const b = document.getElementById('hTourSlot'); b.click(); return { dis: b.disabled, act: document.getElementById('hTourAct').textContent, opened: window.__wtOpened }; });
check('màn Tour đăng ký: nút sảnh sáng, Khám phá, bấm mở màn Tour', !op.dis && op.act === 'Khám phá' && op.opened === 1, op);

// 1. vào trận Cipu
const st = await page.evaluate(() => window.__pik.wt.start('cipu-open', 'moon'));
check('mở chặng Hà Nội', st && st.ok, st);
const m = await page.evaluate(() => window.__pik.wt.play('cipu-open'));
await page.waitForFunction(() => window.__pik.wt.state().on && !document.getElementById('hud').hidden && document.getElementById('loading').hidden, null, { timeout: 120000 });
const inM = await page.evaluate(() => ({ tag: document.getElementById('tourTag').textContent, tagHidden: document.getElementById('tourTag').hidden, nA: document.getElementById('nA').textContent, target: window.__pik.tour.target(), dbl: document.body.classList.contains('dbl') }));
check('trận Tour: nhãn, đối thủ, chạm 11, trận đơn', !inM.tagHidden && /World Tour · /.test(inM.tag) && inM.nA === m.opp.name && inM.target === 11 && !inM.dbl, { inM, opp: m.opp });

// 2. điểm thật: cho đối thủ dẫn 6 rồi chờ một pha kết thúc thật
await page.evaluate(() => window.__pik.score([0, 6]));
await page.waitForFunction(() => window.__pik.wt.state().deficit >= 6, null, { timeout: 180000 }).catch(() => {});
const d = await page.evaluate(() => window.__pik.wt.state().deficit);
check('theo dõi điểm bị dẫn từ pha thật', d >= 6, d);

// 3. hết trận (lội ngược dòng thắng 11–9)
await page.evaluate(() => { window.__pik.score([11, 9]); window.__pik.showOver(0); });
await page.waitForTimeout(300);
const ov = await page.evaluate(() => ({ t: document.getElementById('oT').textContent, box: document.getElementById('tourOver').innerText, again: document.getElementById('bAgain').hidden, btns: [...document.querySelectorAll('#tourOver button')].map(b => b.textContent) }));
check('màn kết quả: điểm Tour, quà mới, Vòng tiếp', /Thắng/.test(ov.t) && /\+70 điểm Tour/.test(ov.box) && /Ngược Dòng/.test(ov.box) && /Nhãn dán Hồ Gươm/.test(ov.box) && ov.again && /Vòng tiếp: Chung kết/.test(ov.btns[0]), ov);
const s1 = await page.evaluate(() => window.__pik.wt.summary());
check('WT1 ghi đúng một trận', s1.points === 70 && s1.events[0].best === 70 && s1.events[0].roundName === 'Chung kết', { points: s1.points, ev: s1.events[0] });
await page.evaluate(() => window.__pik.showOver(0)); // phát lại sự kiện hết trận: không ghi thêm
const s1b = await page.evaluate(() => window.__pik.wt.summary());
check('hết trận lặp lại không cộng thêm', s1b.points === 70, s1b.points);

// 4. Vòng tiếp → trận mới; thua chung kết
await page.evaluate(() => [...document.querySelectorAll('#tourOver button')][0].click());
await page.waitForFunction(() => window.__pik.wt.state().on && document.getElementById('loading').hidden && document.getElementById('over').hidden, null, { timeout: 120000 });
const tag2 = await page.evaluate(() => document.getElementById('tourTag').textContent);
check('Vòng tiếp vào Chung kết', /Chung kết/.test(tag2), tag2);
await page.evaluate(() => { window.__pik.score([7, 11]); window.__pik.showOver(1); });
await page.waitForTimeout(300);
const ov2 = await page.evaluate(() => ({ t: document.getElementById('oT').textContent, btns: [...document.querySelectorAll('#tourOver button')].map(b => b.textContent) }));
check('thua: dừng giải, chỉ Về World Tour', /Dừng ở Chung kết/.test(ov2.t) && ov2.btns.length === 1 && /Về World Tour/.test(ov2.btns[0]), ov2);
await page.evaluate(() => [...document.querySelectorAll('#tourOver button')][0].click());
await page.waitForTimeout(300);
const back = await page.evaluate(() => ({ opened: window.__wtOpened, home: !document.getElementById('home').hidden, tag: document.getElementById('tourTag').hidden, prefs: JSON.parse(localStorage.getItem('pik3d')), wallet: localStorage.getItem('pik_wallet'), wt: window.__pik.wt.state() }));
await page.waitForTimeout(200);
const hp = await page.evaluate(() => ({ act: document.getElementById('hTourAct').textContent, prog: document.getElementById('hTourProgTxt').textContent }));
check('sảnh sau khi dừng giải: Khám phá lại', hp.act === 'Khám phá', hp);
check('Về World Tour: mở lại màn Tour; trả lại nhân vật, mức, luật; ẩn nhãn Tour; không ghi ví', back.opened === 2 && back.home && back.tag && !back.wt.on && back.prefs.me === pre.me && back.prefs.diff === pre.diff && back.prefs.rules === pre.rules && back.wallet === '7', { back, pre });

// 5. trận đôi Hội An với đồng đội đã khóa
await page.evaluate(() => { const k = 'pik_wt_v1:guest', s = JSON.parse(localStorage.getItem(k)); s.open.push('lantern-masters'); localStorage.setItem(k, JSON.stringify(s)); });
const st2 = await page.evaluate(() => window.__pik.wt.start('lantern-masters', 'moon', 'su'));
await page.evaluate(() => window.__pik.wt.refresh()); await page.waitForTimeout(200);
const hp2 = await page.evaluate(() => ({ act: document.getElementById('hTourAct').textContent, prog: document.getElementById('hTourProgTxt').textContent }));
check('sảnh khi đang dở giải: Tiếp tục, chặng và nhân vật', hp2.act === 'Tiếp tục' && /^Chặng 3 · /.test(hp2.prog), hp2);
const m2 = await page.evaluate(() => window.__pik.wt.play('lantern-masters'));
await page.waitForFunction(() => window.__pik.wt.state().on && document.getElementById('loading').hidden && !document.getElementById('hud').hidden, null, { timeout: 120000 });
const dd = await page.evaluate(() => ({ dbl: document.body.classList.contains('dbl'), nP: document.getElementById('nP').textContent, nA: document.getElementById('nA').textContent }));
check('trận đôi: đồng đội đã khóa, đối thủ đôi', st2 && st2.ok && m2.dbl && dd.dbl && /Su|su/i.test(dd.nP) && dd.nA === m2.opp.name + ' & ' + m2.opp.name2, { dd, m2: m2 && m2.opp, st2 });
await page.evaluate(() => { window.__pik.score([11, 4]); window.__pik.showOver(0); });
await page.waitForTimeout(300);
const r2 = await page.evaluate(() => window.__pik.wt.rewards('moon'));
check('quà trận đôi', r2.ownedIds.includes('khung-den-long') && r2.ownedIds.includes('nhan-hoa-dang'), r2.ownedIds);
const keys = await page.evaluate(() => Object.keys(localStorage).filter(k => /^pik_wt/.test(k)).sort());
check('chỉ hai khóa Tour', JSON.stringify(keys) === JSON.stringify(['pik_wt_v1:guest', 'pik_wtr_v1:guest']), keys);
check('không lỗi trang', !errs.length, errs);

console.log(JSON.stringify(out, null, 1));
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
