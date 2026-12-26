// Hai ô tích dưới nhân vật trong Tủ đồ, Hiện mũ và Hiện kính, quyết định cả nhân vật thử, ngoài sảnh và trong trận (Trung 25/12/2026):
// bỏ tích thì nhân vật về hình mặc định, ai có mũ sẵn (Moon, Lan, Minh) hiện lại mũ gốc. Tích lại thì món trở lại. Món vẫn nằm trong ô, chỉ số không đổi.
// Dùng: node scripts/tu-do/kiem-hien-mu-tran.mjs [thư mục chụp]
import assert from 'node:assert/strict'; import { writeFileSync } from 'node:fs';
import { launch, openGame, fakeServer } from './gia-lap.mjs'; import { startMatch, shoot } from './phong-chup.mjs'; import { doDu, wtr } from './do-du.mjs';
const env = await launch(), out = process.argv[2];
try {
  for (const [me, loai] of [['truu', 'basic'], ['truu', 'tour'], ['su', 'basic'], ['moon', 'tour'], ['lan', 'tour']]) {
    const uid = loai === 'tour' ? 'hm-' + me : null, seed = uid ? { ['pik_wtr_v1:u:' + uid]: wtr, ...doDu(me, uid) } : { pik_equip: { vot: 'vot-go', bong: null, giay: null, kinh: 'kinh-basic', pk: [], mu: 'mu-basic', mv: 1, bg: 1, them: { [me]: ['mu', 'kinh'] } } };
    const t = await openGame(env, fakeServer(), { uid, prefs: { me, diff: 'easy' }, seed }), p = t.page; p.setDefaultTimeout(15000);
    const vao = async () => { await p.evaluate(() => document.querySelector('#hWal').click()); await p.locator('.wd-grid').waitFor(); await p.waitForTimeout(1000); }, hinh = () => p.evaluate(() => document.querySelector('#lkArt').toDataURL());
    const tich = async (f, mong) => { const o = p.locator(`[data-f=sanh-${f}]`); if (await o.getAttribute('aria-checked') !== String(mong)) { const truoc = await hinh(); await o.click(); await p.waitForTimeout(900); assert.notEqual(await hinh(), truoc, `${me} ${loai} ${f}: tích mà nhân vật thử không đổi`); } assert.equal(await o.getAttribute('aria-checked'), String(mong)); assert.ok(!await p.locator(`.lk-o [data-f=o-${f}]`).evaluate(e => e.classList.contains('trong')), 'ẩn mà ô bị trống'); };
    const sanh = async () => { await p.evaluate(() => document.querySelector('#lkBack').click()); await p.waitForTimeout(1800); return p.evaluate(() => { const b = document.querySelector('#hBig'), c = document.createElement('canvas'); c.width = 300; c.height = 600; c.getContext('2d').drawImage(b, 0, 0, 300, 600); return c.toDataURL(); }); };
    const tran = async ten => { await startMatch(p); await p.waitForTimeout(4000); const [u] = await shoot(p, [{ part: 'head', yaw: 25 }], { w: 400, h: 400, rest: true }); if (out) writeFileSync(`${out}/hm-${me}-${loai}-${ten}.jpg`, Buffer.from(u.split(',')[1], 'base64')); return p.evaluate(() => ({ mu: window.__pik.wear?.now().mu || null, kinh: window.__pik.items.three().P.C.kinhMu?.dang || null, st: JSON.stringify(window.__pik.items.three().P.T?.shift || null) })); };
    const kq = {}, anh = {};
    const BON = [[true, true], [false, true], [true, false], [false, false]], dat = async (mu, kinh) => { await vao(); assert.equal(await p.locator('[data-f=hien-mu]').count(), 0, 'còn ô Hiện mũ thừa'); await tich('mu', mu); await tich('kinh', kinh); return (mu ? 'mu' : 'x') + '-' + (kinh ? 'kinh' : 'x'); };
    for (const [mu, kinh] of BON) { const ten = await dat(mu, kinh); anh[ten] = await sanh(); }
    for (const [mu, kinh] of BON) { const ten = await dat(mu, kinh); kq[ten] = await tran(ten);
      assert.equal(!!kq[ten].mu, mu, `${me} ${loai} ${ten}: mũ trong trận sai`); assert.equal(!!kq[ten].kinh, kinh, `${me} ${loai} ${ten}: kính trong trận sai`); }
    assert.equal(new Set(Object.values(anh)).size, 4, `${me} ${loai}: hình ngoài sảnh không đổi theo ô tích`); assert.equal(new Set(Object.values(kq).map(k => k.st)).size, 1, 'ẩn mà chỉ số đổi');
    assert.deepEqual(t.errs, []); await t.context.close(); console.log(me, loai, 'OK');
  }
  // Vừa đeo kính thì ô Hiện kính tự tích, như mũ.
  const t = await openGame(env, fakeServer(), { uid: null, prefs: { me: 'su' } }), p = t.page; await p.evaluate(() => document.querySelector('#hWal').click()); await p.locator('.wd-grid').waitFor(); await p.waitForTimeout(700); assert.equal(await p.locator('[data-f=sanh-kinh]').getAttribute('aria-checked'), 'false');
  await p.locator('[data-f=o-kinh]').click(); await p.locator('.wd-grid [data-id=kinh-basic]').click(); await p.waitForTimeout(500); await p.locator('[data-f=the-mau]').click(); await p.waitForTimeout(700); assert.equal(await p.locator('[data-f=sanh-kinh]').getAttribute('aria-checked'), 'true'); await t.context.close(); console.log('Hiện mũ, Hiện kính: OK');
} finally { await env.close(); }
