// Kính trong trận của cả chín nhân vật: mang món nào hiện đúng món đó, tháo ra thì trả lại đầu như cũ. Mr.Pick và Lan có kính sẵn: mang món khác thì kính sẵn ẩn đi.
// Dùng: node scripts/tu-do/kiem-kinh-trong-tran.mjs [thư mục chụp]
import { writeFileSync } from 'node:fs';
import { launch, openGame, fakeServer, report, KEYS } from './gia-lap.mjs';
import { startMatch, shoot } from './phong-chup.mjs';
const out = process.argv[2], MON = ['kinh-basic', 'kinh-song', 'kinh-sao', 'kinh-set', 'kinh-lua', 'mu-hoang-hon', 'kinh-vo-dich'], CO_SAN = ['lan', 'mrpick'], env = await launch(), R = report('Kính trong trận');
try {
  for (const me of KEYS) {
    // Vào trận với Kính Sóng đang trang bị như người chơi thật, rồi đổi lần lượt từng món.
    const { page, errs, context } = await openGame(env, fakeServer(), { uid: 'thu-a', size: [844, 390], prefs: { me, ai: me === 'moon' ? 'truu' : 'moon', diff: 'easy', sanhPhuKien: { kinh: true } }, seed: { pik_items: ['kinh-song'], pik_equip: { mv: 1, vot: 'vot-go', bong: null, giay: null, kinh: 'kinh-song', pk: [null, null] } } });
    await startMatch(page); await page.waitForFunction(() => Object.values(window.__pik.items.three().P.C.kinhMu?.mon || {}).some(m => m.visible), null, { timeout: 30000 }).catch(() => {});
    const r = await page.evaluate(async MON => {
      const { three, kinhMu } = window.__pik.items, c = three().P.C, dau = c.meshes.find(m => [].concat(m.userData.pbr)[0]?.name === 'dau'), hien = () => Object.entries(c.kinhMu?.mon || {}).filter(([, m]) => m.visible).map(([k]) => k).join(), tam = () => dau.geometry.index.count / 3;
      const vao = hien(), ra = []; await kinhMu(c, null); const goc = tam(), thao = hien();
      for (const id of MON) { await kinhMu(c, id); const m = c.kinhMu.mon[id]; m?.geometry.computeBoundingBox(); ra.push([id, hien(), tam(), m ? +(m.geometry.boundingBox.max.x - m.geometry.boundingBox.min.x).toFixed(3) : 0]); }
      await kinhMu(c, null); return { vao, thao, goc, ra, cuoi: [hien(), tam()] };
    }, MON);
    R.check(`${me}: vào trận hiện đúng món đang mang`, r.vao === 'kinh-song', r.vao);
    R.check(`${me}: đủ ${MON.length} món, mỗi lúc một món, bề ngang hợp mặt`, r.ra.every(([id, h, , w]) => h === id && w > .08 && w < .16), r.ra);
    R.check(`${me}: kính sẵn ${CO_SAN.includes(me) ? 'ẩn khi mang món khác' : 'không có, lưới đầu giữ nguyên'}`, r.ra.every(([, , t]) => CO_SAN.includes(me) ? t < r.goc : t === r.goc), [r.goc, r.ra.map(x => x[2])]);
    R.check(`${me}: tháo kính trả lại như cũ`, r.thao === '' && r.cuoi[0] === '' && r.cuoi[1] === r.goc, r.cuoi);
    if (out) { await page.evaluate(() => { const { three, kinhMu } = window.__pik.items; return kinhMu(three().P.C, 'kinh-vo-dich'); }); writeFileSync(`${out}/kinh-${me}.jpg`, Buffer.from((await shoot(page, [{ part: 'head', yaw: 25 }], { w: 480, h: 480, rest: true }))[0].split(',')[1], 'base64')); }
    R.check(`${me}: không lỗi trang`, !errs.length, errs); await context.close();
  }
} finally { await env.close(); }
R.end();
