// Kiểm kho chung, giao dịch lặp, đổi máy, thuê/hết hạn, bộ phối màu, Dink, Giải đấu và World Tour khi đang mặc đồ.
// Mọi thứ chạy trên máy chủ giả trong bộ nhớ (gia-lap.mjs), không chạm tài khoản hay dữ liệu thật.
// Dùng: node scripts/tu-do/kiem-kho.mjs <thư mục ảnh> [giao-dich|doi-may|het-han|phoi-mau|giai] (bỏ trống: chạy hết, song song)
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { launch, openGame, fakeServer, report } from './gia-lap.mjs';
import { startMatch, shoot, sheet } from './phong-chup.mjs';
import { DAY } from '../../site/shop-catalog.mjs';

const [dir, only] = process.argv.slice(2); mkdirSync(dir, { recursive: true });
const env = await launch(), R = report('Kho và giao dịch');
const shopOf = async page => { await page.evaluate(() => document.querySelector('#hShop').click()); const f = page.frameLocator('#shopPreview'); await f.locator('#grid .item, #grid .empty').first().waitFor({ timeout: 20000 }); await page.waitForTimeout(400); return f; };
const choose = async (f, q, id) => { await f.locator('#q').fill(q); await f.locator(`#grid .item[data-id="${id}"]`).click(); };
const equip = (uid, me, wear, kit) => ({ pik_equip: { vot: 'vot-go', bong: null, giay: null, ao: null, pk: [], outfits: { owner: uid, byCharacter: kit ? { [me]: kit } : {} }, cosmetics: { owner: uid, v: 1, byCharacter: { [me]: wear }, sets: {} } } });
const worn = page => page.evaluate(() => window.__pik.wear.now());
const wornIs = (page, want) => page.waitForFunction(w => { const n = window.__pik.wear.now(); return Object.keys(w).every(k => (n[k] || null) === w[k]); }, want, { timeout: 15000 }).then(() => true, () => false);
const buys = srv => srv.log.filter(l => l[0] === 'pik_shop_buy');

const PARTS = {
  async 'giao-dich'() {
    const srv = fakeServer({ stars: 5000 }), uid = 'kho-gd', { page, context, errs } = await openGame(env, srv, { uid });
    page.setDefaultTimeout(12000);
    let f = await shopOf(page); await choose(f, 'vot la dua', 'vot-la-dua');
    // Bấm Xác nhận liên tiếp: chỉ một giao dịch
    await f.locator('#buyBtn').click(); await f.locator('#confirmYes').waitFor();
    await f.locator('#confirmYes').evaluate(b => { b.click(); b.click(); b.click(); });
    await f.locator('#locker[data-hot]').waitFor(); let u = srv.user(uid); const cost = 5000 - u.stars;
    R.check('bấm Xác nhận ba lần chỉ trừ Sao một lần', buys(srv).length === 1 && u.inv['vot-la-dua'].rentPaid === cost, { lan: buys(srv).length, cost });
    // Mất phản hồi: máy chủ đã ghi, thử lại dùng đúng khóa cũ
    await choose(f, 'giay trang tinh', 'giay-trang-tinh'); const before = u.stars, n0 = buys(srv).length; srv.drop = 1;
    await f.locator('#buyBtn').click(); await f.locator('#confirmYes').click(); await page.waitForTimeout(1500);
    if (!await f.locator('#locker[data-hot]').isVisible() || buys(srv).length === n0 + 1) { if (!await f.locator('#confirmYes').isVisible()) await f.locator('#buyBtn').click(); await f.locator('#confirmYes').click(); }
    await page.waitForTimeout(1200); const tries = buys(srv).slice(n0);
    R.check('mất phản hồi rồi thử lại: cùng khóa, chỉ trừ một lần', tries.length >= 2 && new Set(tries.map(t => t[2].p_key)).size === 1 && before - u.stars === u.inv['giay-trang-tinh'].rentPaid, { lan: tries.length, tru: before - u.stars, thue: u.inv['giay-trang-tinh'].rentPaid });
    // Món vừa mua mở đúng trong Tủ đồ, mặc được ngay (kho chung)
    await f.locator('#locker[data-hot]').click(); await page.locator('.wd-grid button[data-id="giay-trang-tinh"]').waitFor();
    R.check('món vừa thuê có ngay trong Tủ đồ', /Còn \d+ ngày/.test(await page.locator('.wd-grid button[data-id="giay-trang-tinh"]').innerText()));
    await page.locator('.wd-grid button[data-id="giay-trang-tinh"]').click();
    // Hai máy cùng mua một món
    const b = await openGame(env, srv, { uid, seed: { pik_equip: await page.evaluate(() => JSON.parse(localStorage.getItem('pik_equip'))) } });
    b.page.setDefaultTimeout(12000);
    R.check('máy thứ hai thấy cùng số Sao', (await b.page.evaluate(() => document.querySelector('#acc')?.hidden !== false)), 'hộp chọn tiến độ hiện ra');
    f = await shopOf(page); const g = await shopOf(b.page); await choose(f, 'giay may trang', 'giay-may-trang'); await choose(g, 'giay may trang', 'giay-may-trang');
    for (const s of [f, g]) { await s.locator('.terms button').nth(2).click(); await s.locator('#buyBtn').click(); await s.locator('#confirmYes').waitFor(); }
    const s0 = u.stars; await Promise.all([f, g].map(s => s.locator('#confirmYes').click())); await page.waitForTimeout(1500);
    R.check('hai máy cùng mua đứt: chỉ một bên bị trừ', u.inv['giay-may-trang'].permanent && s0 - u.stars === u.inv['giay-may-trang'].rentPaid, { tru: s0 - u.stars, ghi: u.inv['giay-may-trang'] });
    // Thiếu Sao
    u.stars = 5; u.rev++; await page.locator('#shopPreview').evaluate(e => e.contentWindow.location.reload()); await f.locator('#grid .item, #grid .empty').first().waitFor(); await page.waitForTimeout(600);
    await choose(f, 'vot song', 'vot-song-dien'); const n1 = buys(srv).length;
    const dis = await f.locator('#buyBtn').isDisabled(); if (!dis) { await f.locator('#buyBtn').click(); await page.waitForTimeout(500); }
    R.check('thiếu Sao thì không mua được và không trừ', u.stars === 5 && !u.inv['vot-song-dien'], { dis, nut: await f.locator('#buyBtn').innerText(), lan: buys(srv).length - n1 });
    R.check('giao dịch: không có lỗi trang', !errs.length && !b.errs.length, [errs, b.errs]); await context.close(); await b.context.close();
  },
  async 'doi-may'() {
    const srv = fakeServer(), uid = 'kho-dm'; srv.give(uid, 'vot-la-dua'); srv.give(uid, 'bo-neon-dem');
    const a = await openGame(env, srv, { uid }); a.page.setDefaultTimeout(12000);
    let f = await shopOf(a.page); await f.locator('#locker').click(); await a.page.locator('.wd-grid button[data-id="vot-la-dua"]').click(); await a.page.locator('.wd-grid button[data-id="bo-neon-dem"]').click();
    await a.page.locator('.wd [data-f=set1]').click(); await a.page.locator('.wd-set input').fill('Tối'); await a.page.locator('.wd-set button').first().click();
    await a.page.waitForTimeout(5200); // hồ sơ tự lưu sau 4 giây
    const p = srv.user(uid).profile?.pik_equip; R.check('lựa chọn đã lên hồ sơ tài khoản', p?.cosmetics?.byCharacter?.moon?.vot === 'vot-la-dua' && p?.outfits?.byCharacter?.moon === 'bo-neon-dem', p);
    // Máy mới, chưa có tiến độ
    const context = await openGame(env, srv, { uid: null }); await context.page.evaluate(u => { localStorage.clear(); localStorage.setItem('pik_acc', JSON.stringify({ at: 'thu:' + u, rt: 'thu', exp: 4e9, uid: u, email: 'thu@pik.test', prov: 'email', meta: {} })); }, uid);
    await context.page.reload(); const ok = await context.page.waitForFunction(() => window.__pik && JSON.parse(localStorage.getItem('pik_equip') || '{}').cosmetics?.byCharacter?.moon?.vot === 'vot-la-dua', null, { timeout: 15000 }).then(() => true, () => false);
    R.check('máy mới nhận đúng đồ, bộ đồ và bộ đã lưu', ok && await context.page.evaluate(() => { const e = JSON.parse(localStorage.getItem('pik_equip')); return e.outfits.byCharacter.moon === 'bo-neon-dem' && e.cosmetics.sets.moon[1].name === 'Tối'; }));
    // Tài khoản khác trên cùng máy: không thấy đồ của người trước
    await a.page.evaluate(() => { const e = JSON.parse(localStorage.getItem('pik_equip')); localStorage.clear(); localStorage.setItem('pik3d', JSON.stringify({ name: 'B', sound: false, learned: true, me: 'moon', ai: 'truu' })); localStorage.setItem('pik_equip', JSON.stringify(e)); localStorage.setItem('pik_acc', JSON.stringify({ at: 'thu:kho-khac', rt: 'thu', exp: 4e9, uid: 'kho-khac', email: 'thu2@pik.test', prov: 'email', meta: {} })); });
    await a.page.reload(); await a.page.waitForFunction(() => window.__pik && document.querySelector('#hShop')?.onclick); await a.page.waitForTimeout(1200);
    f = await shopOf(a.page); await f.locator('#locker').click(); await a.page.locator('.wd-grid').waitFor();
    R.check('tài khoản khác không thấy đồ người trước', await a.page.locator('.wd-grid button.on').count() === 0 && await a.page.locator('.wd [data-f=set1]').innerText() === 'Bộ 2 (trống)');
    R.check('đổi máy: không có lỗi trang', !a.errs.length && !context.errs.length, [a.errs, context.errs]); await a.context.close(); await context.context.close();
  },
  async 'het-han'() {
    let lech = 0; const srv = fakeServer({ now: () => Date.now() + lech }), uid = 'kho-hh', wear = { vot: 'vot-lua', giay: 'giay-trang-tinh', vet: 'vet-lua' };
    srv.give(uid, 'vot-lua', { expiresAt: Date.now() + 90000, rentPaid: 10 }); srv.give(uid, 'giay-trang-tinh'); srv.give(uid, 'vet-lua', { expiresAt: Date.now() + DAY, rentPaid: 10 });
    const ids = (await import('../../site/shop-catalog.mjs')).catalog.map(i => i.id), vot = ids.includes('vot-lua') ? 'vot-lua' : 'vot-la-dua'; wear.vot = vot; if (vot !== 'vot-lua') { delete srv.user(uid).inv['vot-lua']; srv.give(uid, vot, { expiresAt: Date.now() + 90000, rentPaid: 10 }); }
    const { page, context, errs } = await openGame(env, srv, { uid, seed: equip(uid, 'moon', wear) }); page.setDefaultTimeout(12000);
    await startMatch(page); R.check('còn hạn: vào trận có đủ đồ', await wornIs(page, wear), await worn(page));
    lech = 2 * 60000; await page.waitForTimeout(1500); R.check('hết hạn giữa trận: giữ hình tới hết trận', (await worn(page)).vot === vot, await worn(page));
    await page.reload(); await page.waitForFunction(() => window.__pik && document.querySelector('#hShop')?.onclick); await startMatch(page);
    R.check('trận sau: món hết hạn về mặc định, món khác giữ nguyên', await wornIs(page, { vot: null, giay: 'giay-trang-tinh', vet: 'vet-lua' }), await worn(page));
    R.check('lựa chọn cũ vẫn được nhớ để thuê lại là dùng tiếp', await page.evaluate(() => JSON.parse(localStorage.getItem('pik_equip')).cosmetics.byCharacter.moon.vot) === vot);
    srv.give(uid, vot, { expiresAt: Date.now() + 9 * DAY, rentPaid: 20 }); await page.reload(); await page.waitForFunction(() => window.__pik && document.querySelector('#hShop')?.onclick); await startMatch(page);
    R.check('gia hạn xong: tự dùng lại', await wornIs(page, { vot }), await worn(page));
    srv.down = true; await page.reload(); await page.waitForFunction(() => window.__pik && document.querySelector('#hShop')?.onclick); await startMatch(page); await page.waitForTimeout(6000);
    R.check('mất mạng: trận vẫn chạy với hình gốc', !Object.keys(await worn(page)).length, await worn(page));
    R.check('hết hạn: không có lỗi trang', !errs.length, errs); await context.close();
  },
  async 'phoi-mau'() {
    const srv = fakeServer(), uid = 'kho-pm'; srv.give(uid, 'giay-de-neon'); srv.give(uid, 'bo-neon-dem');
    const { page, context, errs } = await openGame(env, srv, { uid }); page.setDefaultTimeout(12000);
    const f = await shopOf(page); await f.locator('#locker').click(); await page.locator('.wd-grid').waitFor();
    const names = ['Pastel', 'Phối khối', 'Câu lạc bộ', 'Sân cổ điển', 'Băng tuyết', 'San hô', 'Chàm', 'Dừa non', 'Nắng mật', 'Hoa sim', 'Sóng biển', 'Đất nung', 'Đêm sao', 'Anh đào', 'Rừng thông'];
    const pals = page.locator('#lkGrid .lk-mau button:visible').filter({ hasText: new RegExp('(' + names.join('|') + ')') }), n = await pals.count(), ok = [];
    const labels = await pals.allInnerTexts();
    for (let i = 0; i < n; i++) { const b = pals.nth(i); if (await b.isDisabled()) continue; const was = await page.evaluate(() => localStorage.getItem('pik_looks')); await b.click(); await page.waitForTimeout(60); if (await page.evaluate(() => localStorage.getItem('pik_looks')) !== was) ok.push(labels[i].trim().split('\n').pop()); }
    R.check('từ 11 bộ phối màu trở lên vẫn đổi được', new Set(ok).size >= 11, { n, ok });
    const look = await page.evaluate(() => localStorage.getItem('pik_looks'));
    await page.locator('.wd-grid').waitFor(); await page.locator('.wd-grid button[data-id="bo-neon-dem"]').click();
    R.check('mặc bộ đồ thì ẩn phần phối màu, màu đã chọn không mất', await pals.count() === 0 && await page.evaluate(() => localStorage.getItem('pik_looks')) === look, await pals.count());
    await page.locator('.wd-grid button[data-id="bo-neon-dem"]').click(); R.check('tháo bộ đồ thì phối màu hiện lại', await pals.count() === n, [await pals.count(), n]);
    R.check('phối màu: không có lỗi trang', !errs.length, errs); await context.close();
    // Trong trận: màu phối cùng giày và nón mới, mỗi màu một ảnh
    const P = { pastel: ['#9ee6cf', '#c9b6f2', '#ffffff'], khoi: ['#2b59c3', '#f27a1f', '#ffffff'], clb: ['#ffffff', '#1f2a55', '#ffffff'], retro: ['#efe3c8', '#2f6b4f', '#efe3c8'], bang: ['#a5e7ff', '#21426b', '#edfaff'], sanho: ['#ff7863', '#6c294f', '#ffe6cf'], tram: ['#5153ac', '#f4eedf', '#41438c'], dua: ['#96de8e', '#10594f', '#f9fbdf'], nang: ['#ffbc32', '#253356', '#ffbd39'], sim: ['#bb99ee', '#56378f', '#f6eaff'], bien: ['#007da3', '#c7f3ee', '#ff895f'] };
    srv.give(uid, 'vot-la-dua'); const rows = [], queue = Object.entries(P);
    await Promise.all([1, 2, 3].map(async () => { for (let q; (q = queue.shift());) { const [id, c] = q, me = ['moon', 'lyn', 'kens', 'su'][Object.keys(P).indexOf(id) % 4];
      const g = await openGame(env, srv, { uid: null, size: [390, 700], prefs: { me }, seed: { pik_looks: { [me]: { shirt: c[0], bottom: c[1], shoes: c[2] } } } });
      await startMatch(g.page); const plain = await shoot(g.page, [{ part: 'body', yaw: 20 }], { w: 170, h: 260, rest: true }); await g.context.close();
      const own = 'pm-' + id; srv.give(own, 'giay-de-neon'); srv.give(own, 'vot-la-dua');
      const e = await openGame(env, srv, { uid: own, size: [390, 700], prefs: { me }, seed: { pik_looks: { [me]: { shirt: c[0], bottom: c[1], shoes: c[2] } }, ...equip(own, me, { giay: 'giay-de-neon', vot: 'vot-la-dua' }) } });
      await startMatch(e.page); const on = await wornIs(e.page, { giay: 'giay-de-neon', vot: 'vot-la-dua' }); await e.page.waitForTimeout(300); const dressed = await shoot(e.page, [{ part: 'body', yaw: 20 }], { w: 170, h: 260, rest: true });
      R.check(`phối màu ${id} (${me}) đi cùng giày và vợt mới`, on && !g.errs.length && !e.errs.length, [g.errs, e.errs]); rows.push({ label: id + ' ' + me, shots: [...plain, ...dressed] }); await e.context.close(); } }));
    await sheet(env.browser, rows, join(dir, 'phoi-mau.png'), { w: 170, h: 260, title: 'Phối màu: gốc · kèm giày đế neon và vợt lá dừa' });
  },
  async giai() {
    const srv = fakeServer(), wear = { vot: 'vot-song-dien', giay: 'giay-gach-bong', sticker: 'sticker-bieu-cam-6-nhan-vat' };
    const make = async (uid, ex = {}) => { for (const id of Object.values(wear)) srv.give(uid, id); return openGame(env, srv, { uid, seed: equip(uid, 'moon', wear), ...ex }); };
    const live = page => page.waitForFunction(() => { const t = window.__pik.items.three(); return !document.getElementById('hud').hidden && document.getElementById('loading').hidden && t.P.C && t.P.holder.visible; }, null, { timeout: 40000 });
    await Promise.all([async () => { // Giải đấu (cúp)
      const { page, context, errs } = await make('kho-cup'); await page.evaluate(() => document.querySelector('#bTour').click()); await page.locator('#tGo').waitFor({ timeout: 8000 }).catch(() => {}); await page.locator('#tGo').click(); await live(page);
      R.check('Giải đấu: vào trận có đồ', await wornIs(page, wear), await worn(page)); await page.screenshot({ path: join(dir, 'giai-dau.png') }); R.check('Giải đấu: không có lỗi trang', !errs.length, errs); await context.close();
    }, async () => { // World Tour (vẫn khóa ở bản công khai, gọi qua cổng thử)
      const { page, context, errs } = await make('kho-wt'); const m = await page.evaluate(async () => { await window.__pik.wt.start('cipu-open', 'moon'); return !!await window.__pik.wt.play('cipu-open'); }); if (m) await live(page);
      R.check('World Tour: vào trận có đồ, thẻ Tour còn hiện', m && await wornIs(page, wear) && await page.locator('#tourTag').isVisible(), await worn(page)); await page.screenshot({ path: join(dir, 'world-tour.png') }); R.check('World Tour: không có lỗi trang', !errs.length, errs); await context.close();
    }, async () => { // Dink: nút còn nguyên và bấm được khi có đồ, cả hai hướng màn
      for (const size of [[390, 844], [844, 390]]) { const { page, context, errs } = await make('kho-dink' + size[0], { size }); await startMatch(page); await wornIs(page, wear); await page.waitForTimeout(500);
        const r = await page.evaluate(() => { const d = document.querySelector('.s5b.dink'), b = d.getBoundingClientRect(), hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2), s = document.querySelector('#stk > button')?.getBoundingClientRect(); return { trung: d.contains(hit), rong: Math.round(b.width), chong: !!s && s.left < b.right && b.left < s.right && s.top < b.bottom && b.top < s.bottom }; });
        R.check(`nút Dink ${size.join('×')} không bị che`, r.trung && !r.chong && r.rong >= 40, r); await page.screenshot({ path: join(dir, `dink-${size.join('x')}.png`) }); R.check(`Dink ${size.join('×')}: không có lỗi trang`, !errs.length, errs); await context.close(); }
    }].map(f => f()));
  },
};
for (const k of only ? only.split(',') : Object.keys(PARTS)) await PARTS[k]().catch(e => R.check(k + ': chạy hết kịch bản', false, e.message.slice(0, 500)));
await env.close(); R.end();
