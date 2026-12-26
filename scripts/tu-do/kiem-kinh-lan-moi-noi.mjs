// Kính của Lan ở mọi nơi có hình cả người: sảnh, Tủ đồ, Cửa hàng, trong sân. Mang kính mới thì cặp có sẵn trên mũ phải mất hẳn, không được thấy hai cặp (Trung 25/12/2026).
// Dùng: node scripts/tu-do/kiem-kinh-lan-moi-noi.mjs [thư mục chụp]
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, openGame, fakeServer, report } from './gia-lap.mjs';
import { startMatch, shoot } from './phong-chup.mjs';
import { doDu, wtr } from './do-du.mjs';
const out = process.argv[2], env = await launch(), r = report('Kính của Lan mọi nơi'); if (out) mkdirSync(out, { recursive: true });
const TIEM = ['kinh-song', 'kinh-sao', 'kinh-set', 'kinh-lua'], GIAI = ['kinh-vo-dich', 'mu-hoang-hon'], uid = 'lan-kinh';
const may = () => { const m = fakeServer(); for (const k of TIEM) m.give(uid, k); return m; };
const wt = { ...wtr, owned: { ...wtr.owned, 'mu-hoang-hon': 1 } };
// Điểm ảnh lệch giữa hai khung vẽ trong vùng mũ kính của tranh Lan (x 270..460, y 10..110).
const dem = (page, sel, items, frame = null) => (frame || page).evaluate(async ([sel, items]) => {
  const { portrait } = await import('/portrait-205.mjs'), e = document.querySelector(sel), w = 700, h = 200, lay = a => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(a, 0, 0); return g.getImageData(270, 10, 190, 100).data; };
  if (e.decode) await e.decode(); const c = document.createElement('canvas'); await portrait(c, 'lan', items, {}); const a = lay(e), b = lay(c); let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60) n++; return n; }, [sel, items]);
const mang = (kinh, mu) => { const s = mu ? doDu('lan', uid) : { pik_equip: { mv: 1, vot: 'vot-go', bong: null, giay: null, pk: [null, null] } }; s.pik_equip.kinh = kinh; s['pik_wtr_v1:u:' + uid] = wt; return s; };
const chup = async (page, ten) => out && page.screenshot({ path: `${out}/${ten}.png` });
try {
  for (const [kinh, mu] of [...TIEM.map(k => [k, false]), ['kinh-sao', true], ...GIAI.flatMap(k => [[k, false], [k, true]])]) {
    const ten = kinh + (mu ? '-du-bo' : ''), g = await openGame(env, may(), { uid, size: [844, 390], hash: '#bot', prefs: { me: 'lan', ai: 'moon', diff: 'easy', sanhDo: true }, seed: mang(kinh, mu) }), { page } = g;
    await page.waitForFunction(() => { const b = document.querySelector('#hBig'); return b.dataset.k === 'lan' && b.src.startsWith('blob:') && b.complete; }, null, { timeout: 60000 }); await page.waitForTimeout(1500);
    const doMang = { kinh, vot: 'vot-go', ...(mu ? { mu: 'mu-vo-dich' } : {}) };
    r.check(`${ten}: sảnh`, await dem(page, '#hBig', doMang) === 0); await chup(page, `sanh-${ten}`);
    await page.evaluate(() => document.querySelector('#hStar').click()); await page.waitForFunction(() => document.querySelector('#lkArt')?.dataset.ready === 'lan'); await page.waitForTimeout(1500);
    r.check(`${ten}: Tủ đồ`, await dem(page, '#lkArt', doMang) === 0, await dem(page, '#lkArt', doMang)); await chup(page, `tu-${ten}`);
    await page.evaluate(() => document.querySelector('#lkToShop').click()); const f = page.frameLocator('#shopPreview'), art = f.locator('#fitArt[data-ready=lan]'); await art.waitFor(); await page.waitForTimeout(1500);
    const khung = await (await page.locator('#shopPreview').elementHandle()).contentFrame(), n = await dem(page, '#fitArt', doMang, khung); r.check(`${ten}: Cửa hàng`, n === 0, n); await chup(page, `tiem-${ten}`);
    r.check(`${ten}: không lỗi trang`, !g.errs.length, g.errs); await g.context.close();
    const t = await openGame(env, may(), { uid, size: [844, 390], hash: '#bot', prefs: { me: 'lan', ai: 'moon', diff: 'easy', sanhDo: true }, seed: mang(kinh, mu) }); await t.page.waitForTimeout(800); await startMatch(t.page);
    await t.page.waitForFunction(k => window.__pik.items.three().P.C.kinhMu?.mon?.[k], kinh, { timeout: 20000 }).catch(() => {}); await t.page.waitForTimeout(1200);
    const c = await t.page.evaluate(() => { const C = window.__pik.items.three().P.C, d = C.meshes.find(m => [].concat(m.userData.pbr)[0].name === 'dau'), k = C.kinhMu; return { dang: k?.dang, hien: Object.entries(k?.mon || {}).filter(([, m]) => m.visible).map(([i]) => i).join(), boCu: !!k?.goc && k.goc.count - d.geometry.index.count }; });
    r.check(`${ten}: trong sân, cặp có sẵn đã bỏ`, c.dang === kinh && c.hien === kinh && c.boCu === 2700, c);
    if (out) writeFileSync(`${out}/san-${ten}.jpg`, Buffer.from((await shoot(t.page, [{ part: 'head', yaw: 25, dist: .85, up: .2 }], { w: 480, h: 390, rest: true }))[0].split(',')[1], 'base64'));
    r.check(`${ten}: trong sân không lỗi`, !t.errs.length, t.errs); await t.context.close();
  }
} finally { await env.close(); }
r.end();
