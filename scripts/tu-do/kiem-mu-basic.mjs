// Mũ Basic: người có mũ trong tranh sảnh thì mặc sẵn, người không có thì là món đeo thêm. Nút Bộ Basic đưa về đúng bộ trong tranh. Vào trận nhân vật đội đúng mũ (kể cả khách).
// Dùng: node scripts/tu-do/kiem-mu-basic.mjs [thư mục chụp]
import assert from 'node:assert/strict';
import { launch, openGame, fakeServer, KEYS } from './gia-lap.mjs'; import { coGoc } from '../../site/bo-goc.mjs';
const env = await launch(), out = process.argv[2], TEN = { lyn: 'Buộc tóc Basic', camille: 'Nơ Basic', ian: 'Băng đô Basic' };
try {
  for (const [size, uid, me] of [[[1280, 720], null, 'truu'], [[390, 844], 'mu-a', 'lyn'], [[320, 568], null, 'ian'], [[780, 360], 'mu-a', 'moon']]) {
    const t = await openGame(env, fakeServer(), { uid, size, prefs: { me } }), p = t.page, ten = TEN[me] || 'Mũ Basic', san = coGoc('mu', me), so = 5 + ['tay', 'mu', 'kinh'].filter(o => coGoc(o, me)).length; p.setDefaultTimeout(9000);
    const eq = () => p.evaluate(() => window.__pik.items.S8.equip), o = f => p.locator(`#locker .lk-o [data-f=o-${f}]`), the = () => p.locator('#lkGrid .wd-grid [data-id=mu-basic]'), nhan = f => o(f).evaluate(e => (e.getAttribute('aria-label') || '') + ' ' + (e.title || '') + ' ' + e.textContent);
    await p.evaluate(() => document.querySelector('#hWal').click()); await p.locator('.wd-grid').waitFor(); await p.waitForTimeout(900);
    assert.equal((await nhan('mu')).includes(ten), san, 'ô Mũ lúc đầu phải như tranh sảnh');
    const boThem = () => p.evaluate(k => window.__pik.items.S8.equip.them?.[k] || [], me);
    // Ngoại hình: bấm ô Mũ rồi bấm thẻ
    await o('mu').click(); await p.waitForTimeout(500); assert.ok((await the().innerText()).includes(ten)); if (!san) await the().click(); await p.waitForTimeout(700);
    assert.equal((await eq()).mu, 'mu-basic'); assert.deepEqual(await boThem(), san ? [] : ['mu']); assert.ok((await nhan('mu')).includes(ten)); assert.equal(await the().getAttribute('aria-pressed'), 'true');
    const anh = () => p.evaluate(() => document.querySelector('#lkGrid')?.closest('#locker').querySelector('.lk-hero canvas').toDataURL().length); const co = await anh();
    if (out) await p.screenshot({ path: `${out}/mu-${me}-${size[0]}.png` });
    // ô: kích đúp là tháo
    await o('mu').dblclick(); await p.waitForTimeout(800); assert.ok(!(await nhan('mu')).includes(ten)); if (san) assert.equal(await anh(), co, 'mũ trong tranh thì tháo ra vẫn giữ tranh gốc'); else assert.notEqual(await anh(), co, 'tháo mũ mà hình không đổi');
    // Vật phẩm: nút Bộ Basic đủ tám ô
    await p.locator('#lkTabs button', { hasText: 'Vật phẩm' }).click(); await p.waitForTimeout(500); await p.locator('[data-kit=basic]').click(); await p.waitForTimeout(700);
    assert.equal(await p.locator('[data-kit=basic]').getAttribute('aria-pressed'), 'true'); assert.equal(await p.locator('#locker .lk-hero .lk-o img').count(), so, 'Bộ Basic phải đúng số món trong tranh'); assert.equal((await nhan('mu')).includes(ten), san);
    if (out) await p.screenshot({ path: `${out}/bo-${me}-${size[0]}.png` });
    await o('mu').click(); await p.waitForTimeout(600); await the().click(); await p.waitForTimeout(500); assert.equal((await nhan('mu')).includes(ten), !san); if (san) { await the().click(); await p.waitForTimeout(500); } assert.ok((await nhan('mu')).includes(ten));
    assert.deepEqual(t.errs, []);
    // Tải lại vẫn nhớ, vào trận đội đúng mũ
    if (size[0] !== 780) {
      await p.reload(); await p.waitForTimeout(1500); assert.equal((await eq()).mu, 'mu-basic');
      await p.evaluate(() => document.querySelector('#bQuick').click()); await p.waitForFunction(() => window.__pik.items.three().P.C && !document.getElementById('hud').hidden, null, { timeout: 90000 }); if (!san) await p.waitForFunction(() => window.__pik.wear?.now().mu === 'mu-basic', null, { timeout: 90000 }); else assert.equal(await p.evaluate(() => window.__pik.wear?.now().mu), undefined);
    }
    assert.deepEqual(t.errs, []); await t.context.close(); console.log(size.join('x'), me, uid ? 'tài khoản' : 'khách', 'OK');
  }
  // Tranh chín người đội mũ
  const t = await openGame(env, fakeServer(), { uid: null }), u = await t.page.evaluate(async KEYS => { const { portrait } = await import('/portrait-205.mjs'), o = document.createElement('canvas'), x = o.getContext('2d'), kq = []; o.width = 1500; o.height = 640; x.fillStyle = '#e2e9f1'; x.fillRect(0, 0, 1500, 640);
    const { MU } = await import('/portrait-mu.mjs'); let i = 0; for (const k of KEYS) { const c = document.createElement('canvas'); await portrait(c, k, { mu: 'mu-basic' }, {}); const s = c.width / 3; x.drawImage(c, (c.width - s * 1.25) / 2, 0, s * 1.25, s * 1.3, i % 5 * 300, Math.floor(i / 5) * 320, 295, 307); i++; kq.push([k, MU['mu-basic-' + k].vai]); } return { kq, u: o.toDataURL('image/png') }; }, KEYS);
  for (const [, h] of u.kq.filter(([k]) => !coGoc('mu', k))) { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); assert.ok(!(Math.min(r, g, b) > 165 && Math.max(r, g, b) - Math.min(r, g, b) < 60), h + ': vải gần trắng, giống khăn tang'); }
  if (out) (await import('node:fs')).writeFileSync(out + '/chin-nguoi.png', Buffer.from(u.u.split(',')[1], 'base64'));
  await t.context.close(); console.log('Mũ Basic: OK');
} finally { await env.close(); }
