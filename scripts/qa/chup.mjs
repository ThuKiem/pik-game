// Bộ QA giao diện (M4, FIX-197): 12 màn × 7 cỡ, 7 trạng thái trận × 7 cỡ, 6 bài Dink × 7 cỡ.
//   npm i --no-save playwright && npx playwright install chromium
//   node scripts/qa/chup.mjs                       đo tất cả, so với docs/qa/ngoai-le-qa.json, lỗi mới thì thoát mã 1
//   node scripts/qa/chup.mjs --man=sanh,worldtour  chỉ vài màn      --co=568x320  chỉ vài cỡ
//   node scripts/qa/chup.mjs --anh                 lưu ảnh mọi lượt (mặc định chỉ lưu lượt có lỗi mới)
//   node scripts/qa/chup.mjs --ghi-ngoai-le        ghi lại danh sách lỗi đã có (chỉ dùng sau khi đã xem từng lỗi)
// Biến môi trường: QA_CHROME = đường dẫn Chrome có sẵn; QA_PLAYWRIGHT = đường dẫn gói playwright; QA_SITE = thư mục site khác.
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { doMan } from './do-man.mjs';

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SITE = path.resolve(process.env.QA_SITE || path.join(GOC, 'site')), RA = path.join(GOC, 'qa-ra'), NL = path.join(GOC, 'docs/qa/ngoai-le-qa.json');
const co = k => process.argv.includes('--' + k), gt = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').split('=')[1]?.split(',');
const CO = (gt('co') || ['320x640', '390x844', '430x932', '768x1024', '568x320', '844x390', '1366x768']).map(s => s.split('x').map(Number));

const bam = s => p => p.evaluate(s => { const e = document.querySelector(s); if (!e) throw Error('không có ' + s); e.click(); }, s);
const cho = ms => p => p.waitForTimeout(ms);
const luu = { pik3d: { name: 'Người chơi mới', sound: false, learned: true, ctl: 'shot', court: 'park' }, pik_wallet: 1250 };
// vao: các bước vào màn; goc: vùng cần đo; khung: đo trong iframe
export const MAN = {
  sunghiep: { vao: [bam('#snHome')], goc: '#snDialog' },
  'sunghiep-bo': { vao: [bam('#snHome'), bam('[data-bo=all]')], goc: '#snDialog' },
  'sunghiep-hochieu': { vao: [bam('#snHome'), bam('[data-bo=all]'), bam('[data-bo=hoChieu]')], goc: '#snDialog' },
  'sunghiep-the': { vao: [bam('#snHome'), bam('[data-the]')], goc: '#snDialog' },
  sanh: { vao: [], goc: '#home' },
  nhanvat: { vao: [bam('#hMe'), cho(600)], goc: '#pick' },
  thietlap: { vao: [bam('#bVsAI')], goc: '#setup' },
  caidat: { vao: [bam('#hSet')], goc: '#settings', mo: '#settings details' },
  tudo: { vao: [bam('#hWal'), cho(1500)], goc: '#locker' },
  cuahang: { vao: [bam('#hShop'), cho(2500)], goc: 'body', khung: /shop\/index\.html/ },
  giaidau: { vao: [bam('#bTour')], goc: '#tour' },
  hocvien: { vao: [bam('#bPrac')], goc: '#prac' },
  thuthach: { vao: [bam('#bDaily')], goc: '#dsh' },
  online: { vao: [bam('#bMp')], goc: '#mp' },
  worldtour: { vao: [p => p.waitForFunction(() => { const s = document.querySelector('#wtScreen'); if (s && !s.hidden && s.querySelector('.wt-app')) return true; const b = document.querySelector('#hTourSlot'); if (!b.disabled) b.click(); return false; }, null, { polling: 1000, timeout: 60000 }), cho(1500)], goc: '#wtScreen' },
  taikhoan: { vao: [bam('#hAcc')], goc: '#acc' },
};
const vaoTran = [bam('#bQuick'), p => p.waitForFunction(() => !document.querySelector('#hud').hidden && document.querySelector('#loading,#load')?.hidden !== false, null, { timeout: 120000 }), cho(3500)];
for (const [k, them, goc] of [['giao', [], '#stage'], ['giuapha', [async p => { const r = await p.evaluate(() => { const b = [...document.querySelectorAll('#pads button')].pop().getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }); await p.mouse.move(...r); await p.mouse.down(); await p.waitForTimeout(700); await p.mouse.up(); }, cho(900)], '#stage'], ['tamdung', [bam('#bPause'), cho(300)], '#pause'],
  ['ketqua', [p => p.evaluate(() => { __pik.score([11, 8]); __pik.showOver(0); }), cho(900)], '#over']]) MAN['tran-' + k] = { vao: [...vaoTran, ...them], goc, tran: true };
// Thanh mục Cửa hàng: các nút rộng bằng nhau, cách đều nhau, chữ nằm gọn trong nút, kể cả khi thu phóng (Trung 25/12)
MAN.cuahang.them = () => {
  const o = e => e.getBoundingClientRect(), nut = [...document.querySelectorAll('nav button')], r = nut.map(o), l = [], lech = a => Math.max(...a) - Math.min(...a);
  if (lech(r.map(x => x.width)) > .5) l.push({ loai: 'NUT-KHONG-DEU', ai: 'nav', so: r.map(x => Math.round(x.width)).join() });
  if (lech(r.slice(1).map((x, i) => x.left - r[i].right)) > .5) l.push({ loai: 'KHE-KHONG-DEU', ai: 'nav', so: r.slice(1).map((x, i) => Math.round(x.left - r[i].right)).join() });
  nut.forEach((b, i) => { const c = o(b.firstElementChild || b); if (c.left < r[i].left || c.right > r[i].right || c.top < r[i].top || c.bottom > r[i].bottom) l.push({ loai: 'CHU-TRAN-NUT', ai: 'nav "' + b.textContent + '"', so: Math.round(c.width) + '>' + Math.round(r[i].width) }); });
  return l;
};
// Trận thắng đầu tiên có cả ô mới lẫn mục tiêu. Hai nút cuối phải hiện trọn ngay khi mở.
MAN['tran-ketqua'].them = () => {
  const loi = [];
  for (const id of ['snNew', 'snLine', 'bAgain', 'bChange']) {
    const nut = document.getElementById(id), r = nut?.getBoundingClientRect();
    if (!r?.height || r.top < 0 || r.bottom > innerHeight || !nut.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)))
      loi.push({ loai: 'NUT-KET-QUA-BI-CHE', ai: '#' + id, so: Math.round(r?.bottom || 0) });
  }
  return loi;
};
// Báo điểm phải nằm giữa sân, dưới bảng điểm (Trung 24/12: màn ngang từng bị lệch ra góc trái)
MAN['tran-baodiem'] = { vao: vaoTran, goc: '#notes', tran: true, truoc: () => __pik.ptCall('op', '0 – 1', 'Quá 10 giây chưa giao'), them: () => {
  const o = i => document.getElementById(i).getBoundingClientRect(), n = o('ptcS'), lech = Math.round((n.left + n.right - innerWidth) / 2);
  return [...(n.width && Math.abs(lech) <= 4 ? [] : [{ loai: 'LECH-GIUA', ai: '#ptc', so: n.width ? lech : 'không hiện' }]), ...(o('ptcT').top >= o('hud').bottom ? [] : [{ loai: 'DE-BANG-DIEM', ai: '#ptc', so: Math.round(o('hud').bottom - o('ptcT').top) }])];
} };
// Nút ⋯ và bốn nút chức năng gom trong đó (Trung 24/12, đã bỏ nút xoay): đo lúc đang mở, rồi bấm lại phải chỉ còn một nút
MAN['tran-nut'] = { vao: vaoTran, goc: '#stage > button.camb, #pads', tran: true, truoc: () => { if (!document.body.classList.contains('mo-nut')) document.getElementById('bMore').click(); }, them: () => {
  const o = e => e.getBoundingClientRect(), nut = [...document.querySelectorAll('#stage button.camb')], hien = () => nut.filter(e => o(e).width).length, l = [], mo = hien();
  if (mo !== 5) l.push({ loai: 'NUT-CHUC-NANG', ai: '#bMore', so: 'mở ra thấy ' + mo + ' nút' });
  for (const a of nut) for (const b of [...nut, ...document.querySelectorAll('#pads button,#bMcmd')]) if (a !== b && o(b).width && Math.min(o(a).right, o(b).right) - Math.max(o(a).left, o(b).left) > 1 && Math.min(o(a).bottom, o(b).bottom) - Math.max(o(a).top, o(b).top) > 1) l.push({ loai: 'NUT-DE-NHAU', ai: '#' + a.id, so: b.id || b.dataset.s || b.dataset.k });
  document.getElementById('bMore').click(); if (hien() !== 1) l.push({ loai: 'NUT-CHUC-NANG', ai: '#bMore', so: 'ẩn lại còn ' + hien() + ' nút' });
  return l;
} };
MAN['tran-hocchoi'] = { vao: [bam('#bPrac'), cho(200), bam('#bLearn'), cho(5000)], goc: '#stage', tran: true };
for (let i = 1; i <= 6; i++) MAN['dink-' + i] = { vao: [bam('#bPrac'), cho(200), bam('#hvKhoa [data-k=dink]'), cho(200), bam(`#khBai [data-id=dink-${i}]`), cho(300)], goc: '#dsheet', ls: { pik_hoc_vien: { v: 1, cap: 9, b: Object.fromEntries([1, 2, 3, 4, 5, 6].map(j => ['dink-' + j, { h: 3, d: { mid: 2 }, ng: [], tot: {}, n: 3 }])), so: {}, nx: 6, tt: {} } } };

const LOAI = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
// trong trận, chữ trên nút đổi theo pha bóng nên chỉ so theo phần tử
const khoa = (x, m) => x.loai + ' ' + (m.tran ? x.ai.replace(/ ".*$/, '').replace('small.r', 'small').replace('small.s', 'small') : x.ai);
// Đo khi phông của game chưa tải xong là đo chữ dự phòng của máy, rộng hẹp khác hẳn: từng báo sai "Đăng nhập" bị cắt 7 px ở sảnh 320x640.
// Vì vậy nạp đủ mọi phông khai trong trang rồi mới đo; phông không tải được thì báo thẳng, không đo sai trong im lặng.
export async function duPhong(hanMs = 20000) {
  let hen;
  const han = new Promise(resolve => {
    hen = setTimeout(() => resolve(['quá ' + hanMs / 1000 + ' giây']), hanMs);
  });
  async function nap() {
    const ds = [...document.fonts];
    const kq = await Promise.allSettled(ds.map(f => f.load()));
    const hong = ds.filter((_, i) => kq[i].status === 'rejected');
    if (hong.length) return [...new Set(hong.map(f => f.family.replace(/["']/g, '') + ' ' + f.weight))];
    await document.fonts.ready;
    await new Promise(k => requestAnimationFrame(() => requestAnimationFrame(k)));
    return [];
  }
  try { return await Promise.race([nap(), han]); }
  finally { clearTimeout(hen); }
}
async function chay() {
  const pw = await import(process.env.QA_PLAYWRIGHT ? pathToFileURL(process.env.QA_PLAYWRIGHT).href : 'playwright'), chromium = pw.chromium || pw.default.chromium;
  const sv = createServer(async (q, r) => { try { const f = path.join(SITE, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!f.startsWith(SITE)) throw 0; const b = await readFile(f.endsWith(path.sep) ? f + 'index.html' : f); r.writeHead(200, { 'content-type': LOAI[path.extname(f)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } });
  await new Promise(k => sv.listen(0, '127.0.0.1', k)); const url = `http://127.0.0.1:${sv.address().port}/index.html`;
  const br = await chromium.launch({ executablePath: process.env.QA_CHROME || undefined, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const nl = existsSync(NL) ? JSON.parse(readFileSync(NL, 'utf8')).loi : {}, thay = {}, moi = [], loiTrang = []; let luot = 0;
  mkdirSync(RA, { recursive: true });
  const chon = gt('man'), ds = Object.keys(MAN).filter(k => !chon || chon.some(c => k === c || (c.endsWith('*') && k.startsWith(c.slice(0, -1)))));
  for (const k of ds) {
    const m = MAN[k], ctx = await br.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Ho_Chi_Minh', locale: 'vi-VN' }), p = await ctx.newPage();
    p.on('pageerror', e => loiTrang.push(k + ': ' + e.message));
    await p.route(u => u.hostname !== '127.0.0.1', r => r.abort()); // chỉ dùng tệp trong site/, như lúc mất mạng
    // ngày và số ngẫu nhiên cố định, để ưu đãi ngày, thử thách và đối thủ không đổi giữa các lần chạy
    await p.addInitScript(t => { const D = Date, lech = t - D.now(); globalThis.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + lech); } static now() { return D.now() + lech; } }; let n = 12345; Math.random = () => { n = (Math.imul(n, 1103515245) + 12345) & 0x7fffffff; return n / 0x7fffffff; }; }, Date.parse('2026-12-23T09:00:00+07:00'));
    await p.addInitScript(o => { for (const x in o) if (localStorage.getItem(x) === null) localStorage.setItem(x, JSON.stringify(o[x])); }, { ...luu, ...m.ls });
    await p.goto(url); await p.waitForFunction(() => document.querySelector('#pcRoster button') && !document.querySelector('#home').hidden, null, { timeout: 120000 });
    try {
      for (const b of m.vao) await b(p);
      await p.waitForTimeout(400);
      if (!m.tran) await p.addStyleTag({ content: '*,*::before,*::after{animation-duration:0s!important;transition-duration:0s!important}' });
    } catch (e) { moi.push([k, '-', { loai: 'KHONG-VAO-DUOC', ai: k, so: e.message.split('\n')[0] }]); await ctx.close(); continue; }
    for (const [w, h] of CO) {
      luot++; await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(m.tran ? 700 : 250);
      const noi = m.khung ? p.frames().find(f => m.khung.test(f.url())) : p;
      const phong = noi ? await noi.evaluate(duPhong) : []; // trước m.truoc: thông báo ngắn trong trận không tắt mất lúc chờ
      if (phong.length) {
        moi.push([k, w + 'x' + h, { loai: 'PHONG-HONG', ai: 'phông chữ', so: phong.join(', ') }]);
        break; // Không đo bằng phông dự phòng hoặc chờ lại cùng lỗi ở các cỡ sau.
      }
      if (m.truoc) { await p.evaluate(m.truoc); await p.waitForTimeout(400); }
      const anh = () => p.screenshot({ path: path.join(RA, `${k}-${w}x${h}.png`) });
      if (co('anh')) await anh();
      let d = noi ? await noi.evaluate(doMan, m.goc) : [{ loai: 'THIEU-MAN', ai: k, so: 0 }];
      if (m.them) d = d.concat(await noi.evaluate(m.them));
      if (m.mo) { for (let i = 0; ; i++) { const con = await noi.evaluate(([s, i]) => { const a = document.querySelectorAll(s); a.forEach((x, j) => { x.open = j === i; }); return i < a.length; }, [m.mo, i]); if (!con) break; await p.waitForTimeout(80); d = d.concat(await noi.evaluate(doMan, m.goc)); } }
      const la = `${k} ${w}x${h}`, cu = new Set(nl[la] || []), co1 = [...new Map(d.map(x => [khoa(x, m), x]))];
      thay[la] = co1.map(x => x[0]).sort();
      const lm = co1.filter(x => !cu.has(x[0])); if (lm.length) { for (const x of lm) moi.push([k, `${w}x${h}`, x[1]]); if (!co('anh')) await anh(); }
    }
    await ctx.close(); console.log(`${k}: ${CO.reduce((s, [w, h]) => s + (thay[`${k} ${w}x${h}`] || []).length, 0)} chỗ`);
  }
  await br.close(); sv.close();
  const het = Object.entries(nl).flatMap(([la, l]) => thay[la] ? l.filter(x => !thay[la].includes(x)).map(x => la + ': ' + x) : []);
  writeFileSync(path.join(RA, 'ket-qua.json'), JSON.stringify({ luot, moi, het, loiTrang, thay }, null, 1));
  if (co('ghi-ngoai-le') && !moi.some(([, , x]) => x.loai === 'PHONG-HONG')) {
    const o = { ghiChu: 'Lỗi giao diện đã có, CI bỏ qua. Sửa xong lỗi nào thì xóa dòng đó (chạy lại với --ghi-ngoai-le). Không thêm dòng để che lỗi mới.', loi: { ...nl, ...thay } };
    for (const x in o.loi) if (!o.loi[x].length) delete o.loi[x]; writeFileSync(NL, JSON.stringify(o, null, 1) + '\n'); console.log('Đã ghi ' + Object.values(o.loi).flat().length + ' ngoại lệ');
    return 0;
  }
  console.log(`\n${luot} lượt. Lỗi mới: ${moi.length}. Ngoại lệ đã hết lỗi: ${het.length}. Lỗi mã trang: ${loiTrang.length}.`);
  for (const [k, c, x] of moi.slice(0, 80)) console.log(`  ${k} ${c} ${x.loai} ${x.ai} (${x.so})`);
  if (moi.length > 80) console.log('  … xem qa-ra/ket-qua.json');
  for (const x of het.slice(0, 40)) console.log('  nên xóa ngoại lệ: ' + x); for (const x of loiTrang) console.log('  lỗi trang ' + x);
  return moi.length || loiTrang.length ? 1 : 0;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = await chay();
