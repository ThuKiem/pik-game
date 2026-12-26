// Kính của Lan nằm trên mũ, mắt để trống, ở ảnh nhân vật (Tủ đồ, Cửa hàng, sảnh) và trong trận. Người khác giữ cách đeo cũ.
// Dùng: node scripts/tu-do/kiem-kinh-lan.mjs [anh | tran] [thư mục chụp]. Không ghi phần thì chạy cả hai.
import { writeFileSync } from 'node:fs';
import { launch, openGame, fakeServer, report } from './gia-lap.mjs';
import { startMatch, shoot } from './phong-chup.mjs';
// Kính Basic của Lan chính là cặp có sẵn trên mũ: không đổi hình.
const [, , phan = 'ca', out] = process.argv, K = ['kinh-song', 'kinh-sao', 'kinh-set', 'kinh-lua'], env = await launch(), r = report('Kính của Lan');
const luu = (ten, url) => out && writeFileSync(`${out}/${ten}`, Buffer.from(url.split(',')[1], 'base64'));
const may = () => { const m = fakeServer(); for (const k of K.slice(1)) m.give('thu-a', k); return m; };
const mang = (kinh, me = 'lan', them = {}) => ({ uid: 'thu-a', prefs: { me, sanhDo: true, ...them }, seed: { pik_equip: { mv: 1, vot: 'vot-go', bong: null, giay: null, kinh, pk: [null, null] } } });
// Vùng mắt trên tranh Lan (x, y, rộng, cao) và vùng kính trên mũ.
const MAT = [305, 112, 118, 34], MU = [290, 20, 160, 84];
try {
  if (phan !== 'tran') {
    const { page, errs, context } = await openGame(env, may(), { ...mang(K[1]), size: [844, 390] });
    await page.waitForFunction(() => { const b = document.querySelector('#hBig'); return b.dataset.k === 'lan' && b.src.startsWith('blob:') && b.complete; }, null, { timeout: 60000 }); await page.waitForTimeout(2500);
    const so = await page.evaluate(async ({ K, MAT, MU }) => {
      const { portrait } = await import('/portrait-205.mjs'), ve = async (k, items) => { const c = document.createElement('canvas'); await portrait(c, k, items, {}); return c; };
      const khac = (a, b, [x, y, w, h]) => { const p = a.getContext('2d').getImageData(x, y, w, h).data, q = b.getContext('2d').getImageData(x, y, w, h).data; let n = 0; for (let i = 0; i < p.length; i += 4) if (Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]) + Math.abs(p[i + 3] - q[i + 3]) > 24) n++; return n; };
      const goc = await ve('lan', {}), ra = [], anh = [['co-san', goc.toDataURL()]];
      for (const id of K) { const c = await ve('lan', { kinh: id }); ra.push([id, khac(goc, c, MAT), khac(goc, c, MU), khac(goc, c, [0, 146, goc.width, goc.height - 146])]); anh.push([id, c.toDataURL()]); }
      const moon = await ve('moon', {}), moonDeo = await ve('moon', { kinh: K[1] }), big = document.querySelector('#hBig'), s = document.createElement('canvas'); s.width = big.naturalWidth; s.height = big.naturalHeight; s.getContext('2d').drawImage(big, 0, 0);
      const cat = document.createElement('canvas'), tu = await ve('lan', { vot: 'vot-go', kinh: K[1] }); cat.width = tu.width; cat.height = tu.height; cat.getContext('2d').drawImage(big, 0, 0);
      return { ra, anh, moon: khac(moon, moonDeo, [300, 120, 132, 66]), sanh: khac(cat, tu, [200, 0, 300, 240]) };
    }, { K, MAT, MU });
    for (const [id, mat, mu, duoi] of so.ra) r.check(`ảnh ${id}: mắt trống, kính trên mũ đổi, phần dưới giữ nguyên`, mat === 0 && mu > 2500 && duoi === 0, { mat, mu, duoi });
    // Đội món Mũ: vải mũ quanh kính phải cùng màu món, không còn mảng trắng của mũ gốc.
    const trang = await page.evaluate(async K => { const { portrait } = await import('/portrait-205.mjs'), ra = []; for (const kinh of [...K, 'kinh-vo-dich', 'mu-hoang-hon']) { const c = document.createElement('canvas'); await portrait(c, 'lan', { kinh, mu: 'mu-vo-dich' }, {}); const p = c.getContext('2d').getImageData(300, 74, 90, 12).data; let n = 0; for (let i = 0; i < p.length; i += 4) if (Math.min(p[i], p[i + 1], p[i + 2]) > 225) n++; ra.push([kinh, n]); } return ra; }, K);
    r.check('đội mũ vô địch: vải quanh kính không còn trắng', trang.every(([, n]) => n < 25), trang);
    r.check('ảnh Moon vẫn đeo kính ở mắt', so.moon > 1500, so.moon); r.check('sảnh cùng hình với Tủ đồ', so.sanh === 0, so.sanh);
    if (out) await page.screenshot({ path: `${out}/sanh.png` });
    for (const [t, u] of so.anh) luu(`anh-${t}.png`, u);
    r.check('không lỗi trang (ảnh)', errs.length === 0, errs); await context.close();
  }
  if (phan !== 'anh') {
    const { page, errs, context } = await openGame(env, may(), { ...mang(K[1], 'lan', { ai: 'moon' }), size: [844, 390] });
    await page.waitForTimeout(1200); await startMatch(page);
    const doc = () => page.evaluate(() => { const C = window.__pik.items.three().P.C, d = C.meshes.find(m => [].concat(m.userData.pbr)[0].name === 'dau'), k = C.kinhMu; return { tam: d.geometry.index.count / 3, viet: (n => n > 0 && n <= d.geometry.index.count)(C.outlines[C.meshes.indexOf(d)].geometry.index.count), dang: k?.dang, hien: Object.entries(k?.mon || {}).filter(([, m]) => m.visible).map(([id]) => id) }; });
    await page.waitForFunction(() => Object.keys(window.__pik.items.three().P.C.kinhMu?.mon || {}).length, null, { timeout: 15000 }).catch(() => {});
    const a = await doc(); r.check('vào trận: kính Sao trên mũ, cặp có sẵn ẩn', a.dang === K[1] && a.hien.join() === K[1] && a.tam === 10954 - 900 && a.viet, a);
    if (out) for (const [t, v] of [['truoc', { part: 'head', yaw: 0, dist: .75, up: .2 }], ['nghieng', { part: 'head', yaw: -38, dist: .75, up: .2 }]]) luu(`tran-${t}.jpg`, (await shoot(page, [v], { w: 600, h: 600, rest: true }))[0]);
    if (out) await page.screenshot({ path: `${out}/tran-san.png` });
    r.check('không lỗi trang (trận)', errs.length === 0, errs); await context.close();
  }
} finally { await env.close(); }
r.end();
