// Bộ đủ tám món (Sương Núi, Cánh Mai): bày đúng ngày, thử trên nhân vật, thuê, mặc, chỉ số, và hiện trong trận trên chín người, với máy chủ giả.
// Dùng: node scripts/tu-do/kiem-bo-du-mon.mjs [thư mục ảnh] [suong-nui | canh-mai] [nhân vật,... cho phần trong trận]
import { writeFileSync } from 'node:fs';
import { launch, openGame, fakeServer, report, KEYS } from './gia-lap.mjs';
import { startMatch, shoot, sheet } from './phong-chup.mjs';
import { seasons, seasonCatalog } from '../../site/do-mua.mjs';
const BO = { 'suong-nui': { mua: 'mua-dong-2027', ten: 'Sương Núi', bo: 'bo-mua-dong', vot: 'vot-suong-nui', dau: 'Băng đầu' }, 'canh-mai': { mua: 'tet-2027', ten: 'Cánh Mai', bo: 'bo-tet', vot: 'vot-li-xi', dau: 'Mũ' } };
const out = process.argv[2], D = process.argv[3] || 'suong-nui', B = BO[D], AI = process.argv[4]?.split(','), R = report('Bộ ' + B.ten), env = await launch(), MO = seasons.find(s => s.id === B.mua).from, TET = seasons.find(s => s.id === 'tet-2027').from;
const gio = t => `{const D=Date,l=${t}-D.now();window.Date=class extends D{constructor(...a){super(...(a.length?a:[D.now()+l]))}static now(){return D.now()+l}}}`;
const MON = seasonCatalog.filter(i => i.season === B.mua).map(i => i.id), PK = ['bang-', 'vo-', 'kinh-'].map(x => x + D);
const cuaHang = async (srv, t, o) => { const g = await openGame(env, srv, { init: gio(t), ...o }); await g.page.click('#hShop'); let f; for (let i = 0; i < 100 && !(f = g.page.frames().find(x => /\/shop\//.test(x.url()))); i++) await g.page.waitForTimeout(100); await f.waitForSelector('#grid .item'); await g.page.waitForTimeout(700); await f.locator('nav button', { hasText: 'New' }).click(); await g.page.waitForTimeout(400); return { ...g, f }; };
const co = f => f.locator('#grid .item').evaluateAll(b => b.map(x => x.dataset.id));
try {
  R.check('đủ tám món: bảy món bán và vệt tặng', MON.length === 7, MON);
<<<<<<< HEAD:scripts/tu-do/kiem-bo-du-mon.mjs
  { const g = await cuaHang(fakeServer({ now: () => MO - 36e5 }), MO - 36e5, { uid: null }), m = await co(g.f); R.check('trước ngày mở chưa bày', !m.some(i => MON.includes(i)), m); await g.context.close(); }
=======
  { const g = await cuaHang(fakeServer({ now: () => DONG - 36e5 }), DONG - 36e5, { uid: null }), m = await co(g.f); R.check('trước ngày mở mùa Đông chưa bày', !m.some(i => /suong-nui|canh-mai/.test(i)), m); await g.context.close(); }
>>>>>>> origin/main:scripts/tu-do/kiem-bo-suong-nui.mjs
  { const g = await cuaHang(fakeServer({ now: () => TET }), TET, { uid: null }), m = await co(g.f); R.check('23/1 bày Mũ Cánh Mai', m.includes('mu-canh-mai'), m); await g.context.close(); }
  { // thử và thuê từng món
    const t = MO + 864e5, srv = fakeServer({ now: () => t, stars: 9000 }), u = srv.user('sn'), g = await cuaHang(srv, t, { uid: 'sn', prefs: { me: 'truu' } }), anh = () => g.f.evaluate(() => document.querySelector('#fitArt').toDataURL()), cho = ms => g.page.waitForTimeout(ms);
    let truoc = '', sao = u.stars;
    for (const id of MON) {
      await g.f.locator(`#grid [data-id=${id}]`).click(); await cho(900); const nay = await anh(); R.check(id + ': thử là thấy trên nhân vật', nay !== truoc); truoc = nay;
      const chu = await g.f.locator('body').innerText(); R.check(id + ': ghi chỉ số', id === B.bo || /\+[12]%/.test(chu));
      await g.f.locator('#buyBtn').click(); await g.f.locator('#confirmYes').click(); await cho(700);
      const gia = seasonCatalog.find(i => i.id === id).week; R.check(`${id}: thuê 7 ngày trừ ${gia} Sao`, sao - u.stars === gia && !!u.inv[id], sao - u.stars); sao = u.stars;
    }
    if (out) await g.page.screenshot({ path: out + '/shop-' + D + '.png' }); R.check('Cửa hàng: không lỗi trang', !g.errs.length, g.errs); await g.context.close();
    // Tủ đồ: phụ kiện thuê theo mùa nằm trong Vật phẩm và đeo được
    const h = await openGame(env, srv, { uid: 'sn', init: gio(t), prefs: { me: 'truu' } }); await h.page.evaluate(() => document.querySelector('#hWal').click()); await h.page.locator('.wd-grid').waitFor(); await h.page.waitForTimeout(300);
    for (const [o, id] of [['tay', 'bang-' + D], ['vo', 'vo-' + D], ['kinh', 'kinh-' + D], ['giay', 'giay-' + D], ['mu', 'mu-' + D]]) {
      await h.page.locator(`[data-f=o-${o}]`).click(); await h.page.waitForTimeout(500); const the = h.page.locator(`.wd-grid [data-id=${id}]`); if (!await the.count()) { R.check(`Tủ đồ có ${id}`, false, await h.page.locator('.wd-grid [data-id]').evaluateAll(b => b.map(x => x.dataset.id))); continue; }
      await the.dblclick(); await h.page.waitForTimeout(700); R.check(`Tủ đồ: đeo được ${id}`, await h.page.evaluate(id => JSON.stringify(window.__pik.wear.now?.() || {}).includes(id) || localStorage.getItem('pik_equip').includes(id), id)); }
    for (const [o, ten] of [['mu', B.dau], ['giay', 'Giày'], ['tay', 'Băng tay'], ['vo', 'Vớ'], ['kinh', 'Kính']]) { const nhan = await h.page.locator(`[data-f=o-${o}]`).getAttribute('aria-label'); R.check(`ô ${ten} hiện món đang đeo`, nhan.includes(ten + ' ' + B.ten), nhan); }
    if (out) await h.page.screenshot({ path: out + '/tu-do-' + D + '.png' }); R.check('Tủ đồ: không lỗi trang', !h.errs.length, h.errs); await h.context.close();
  }
  const rows = {}, q = KEYS.filter(k => k !== 'mrpick' && (!AI || AI.includes(k))); // cả bộ trong trận, đi đúng đường của game
  await Promise.all([1, 2].map(async () => { for (let k; (k = q.shift());) {
    const t = TET + 864e5, srv = fakeServer({ now: () => t }), uid = 'b' + k; srv.user(uid); for (const id of MON) srv.give(uid, id);
    const g = await openGame(env, srv, { uid, init: gio(t), size: [500, 500], prefs: { me: k, diff: 'easy', sanhPhuKien: { mu: true, kinh: true } }, seed: { pik_equip: { vot: 'vot-go', bong: null, giay: null, kinh: 'kinh-' + D, pk: PK.slice(0, 2), outfits: { owner: uid, byCharacter: { [k]: B.bo } }, cosmetics: { owner: uid, v: 1, byCharacter: { [k]: { vot: B.vot, giay: 'giay-' + D, mu: 'mu-' + D } }, sets: {} } } } });
    await startMatch(g.page); await g.page.waitForTimeout(3000);
    const c = await g.page.evaluate(D => { const c = window.__pik.items.three().P.C, d = c.dress8; return { vo: !!d['vo-' + D]?.every(m => m.visible), tay: !!d['bang-' + D]?.every(m => m.visible), kinh: c.kinhMu?.dang, now: window.__pik.wear.now(), giay: !!c.shoes8 }; }, D);
    R.check(k + ' trong trận: đủ đồ', c.vo && c.tay && c.kinh === 'kinh-' + D && c.now.mu === 'mu-' + D && c.now.giay === 'giay-' + D && c.giay, c);
    rows[k] = { label: k, shots: await shoot(g.page, [{ part: 'head', yaw: 25, dist: .8 }, { part: 'head', yaw: 180, dist: .8 }, { part: 'body', yaw: 20, dist: 3.2 }, { part: 'feet', yaw: 50, dist: 1.1 }], { w: 420, h: 420, rest: true }) };
    R.check(k + ': không lỗi trang', !g.errs.length, g.errs); await g.context.close(); } }));
  if (out) await sheet(env.browser, KEYS.filter(k => rows[k]).map(k => rows[k]), out + '/tran-' + D + '.png', { w: 300, h: 300, title: 'Bộ ' + B.ten + ' trong trận' });
} finally { await env.close(); R.end(); }
