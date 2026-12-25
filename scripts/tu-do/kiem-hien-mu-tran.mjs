// Tích "Hiện mũ" trong Tủ đồ quyết định cả trong trận (Trung 25/12/2026): bỏ tích thì vào trận nhân vật về hình mặc định,
// không đội Mũ Basic lẫn mũ World Tour; ai có mũ sẵn trên đầu (Moon, Lan, Minh) thì hiện lại đúng mũ gốc. Tích lại thì mũ trở lại. Chỉ số không đổi.
// Tủ đồ có hai ô Hiện mũ (dưới nhân vật và ở phần Mũ), cùng một lựa chọn: bấm ô nào ô kia cũng đổi theo.
// Dùng: node scripts/tu-do/kiem-hien-mu-tran.mjs [thư mục chụp]
import assert from 'node:assert/strict'; import { writeFileSync } from 'node:fs';
import { launch, openGame, fakeServer } from './gia-lap.mjs'; import { startMatch, shoot } from './phong-chup.mjs'; import { doDu, wtr } from './do-du.mjs';
const env = await launch(), out = process.argv[2];
try {
  for (const [me, loai] of [['truu', 'basic'], ['truu', 'tour'], ['moon', 'basic'], ['moon', 'tour']]) {
    const uid = loai === 'tour' ? 'hm-' + me : null, seed = uid ? { ['pik_wtr_v1:u:' + uid]: wtr, ...doDu(me, uid) } : { pik_equip: { vot: 'vot-go', bong: null, giay: null, kinh: null, pk: [], mu: 'mu-basic', mv: 1 } };
    // Mở lại trang không được ghi đè lựa chọn vừa lưu, nên seed chỉ đặt lần đầu và mọi bước sau chạy trong cùng một lần tải.
    const t = await openGame(env, fakeServer(), { uid, prefs: { me, diff: 'easy' }, seed }), p = t.page; p.setDefaultTimeout(15000);
    const tich = async (mong, f) => { await p.evaluate(() => document.querySelector('#hWal').click()); await p.locator('.wd-grid').waitFor(); await p.waitForTimeout(900); await p.locator('#locker .lk-o [data-f=o-mu]').click(); const o = p.locator(`[data-f=${f}]`), kia = p.locator(`[data-f=${f === 'hien-mu' ? 'sanh-mu' : 'hien-mu'}]`); await o.waitFor(); assert.equal(await o.getAttribute('aria-checked'), await kia.getAttribute('aria-checked')); if (await o.getAttribute('aria-checked') !== String(mong)) await o.click(); await p.waitForTimeout(400); assert.equal(await o.getAttribute('aria-checked'), String(mong)); assert.equal(await kia.getAttribute('aria-checked'), String(mong), 'hai ô Hiện mũ lệch nhau'); };
    const chup = async ten => { await p.waitForTimeout(4000); const [u] = await shoot(p, [{ part: 'head', yaw: 25 }], { w: 400, h: 400, rest: true }); if (out) writeFileSync(`${out}/hm-${me}-${loai}-${ten}.jpg`, Buffer.from(u.split(',')[1], 'base64')); return p.evaluate(() => ({ mu: window.__pik.wear?.now().mu || null, st: JSON.stringify(window.__pik.items.three().P.st8 || null) })); };
    await tich(true, 'hien-mu'); await tich(false, 'sanh-mu'); await startMatch(p); const tat = await chup('tat'); assert.equal(tat.mu, null, `${me} ${loai}: bỏ tích mà trong trận vẫn đội mũ`);
    await tich(true, 'sanh-mu'); await startMatch(p); const bat = await chup('bat'); assert.ok(bat.mu, `${me} ${loai}: tích lại mà trong trận không có mũ`); assert.equal(tat.st, bat.st);
    await tich(false, 'hien-mu'); await startMatch(p); assert.equal((await chup('tat2')).mu, null, `${me} ${loai}: mũ trận trước còn sót`);
    assert.deepEqual(t.errs, []); await t.context.close(); console.log(me, loai, bat.mu, 'OK');
  }
} finally { await env.close(); }
