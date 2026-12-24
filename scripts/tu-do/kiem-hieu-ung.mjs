// Kiểm vệt bóng, Pock!, động tác và sticker trong trận thật (máy đánh hộ hai bên), mỗi nhân vật một trang chạy song song.
// Dùng: node scripts/tu-do/kiem-hieu-ung.mjs <thư mục ảnh> [nhân vật,…]
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { launch, openGame, fakeServer, KEYS, report } from './gia-lap.mjs';
import { startMatch, sheet } from './phong-chup.mjs';
import { catalog as wearables } from './gia-lap.mjs';

const [dir, only] = process.argv.slice(2); mkdirSync(dir, { recursive: true });
const env = await launch(), srv = fakeServer(), R = report('Hiệu ứng'), keys = only ? only.split(',') : KEYS;
for (const k of keys) for (const { id } of wearables) srv.give('thu-' + k, id); // mỗi trang một tài khoản, tránh hai máy ghi chung hồ sơ
const TRAIL = ['vet-sao-bang', 'vet-lua', 'vet-phao-hoa'], MUNG = ['an-mung-xoay-vot', 'an-mung-nhay-cang'], STK = ['sticker-bieu-cam-6-nhan-vat', 'sticker-cau-cua-mieng-san-pickleball'], rows = {};
if(process.env.PIK69==='1'){
  TRAIL.push('vet-cau-vong','vet-bang-tuyet','vet-sam-set','vet-hoa-dao','vet-rong-lua');
  MUNG.push('an-mung-cui-chao','an-mung-nhay-sap'); STK.push('sticker-meo-pickle','sticker-tet');
}
const queue = keys.map((k, i) => [k, i]);
await Promise.all([1, 2, 3, 4].map(async () => { for (let q; (q = queue.shift());) {
  const [k, i] = q, wear = { vet: TRAIL[i % TRAIL.length], cham: 'pock', mung: MUNG[i % MUNG.length], giao: 'giao-bong-tung-cao', intro: 'intro-buoc-ra-san', sticker: STK[i % STK.length] };
  const { page, context, errs } = await openGame(env, srv, { uid: 'thu-' + k, size: [390, 700], prefs: { me: k, ai: k === 'truu' ? 'moon' : 'truu', diff: 'easy' }, hash: '#bot',
    seed: { pik_equip: { vot: 'vot-go', bong: null, giay: null, ao: null, pk: [], cosmetics: { owner: 'thu-' + k, v: 1, byCharacter: { [k]: wear }, sets: {} } } } });
  const shots = [], snap = async () => shots.push('data:image/jpeg;base64,' + (await page.screenshot({ type: 'jpeg', quality: 80 })).toString('base64'));
  // chờ trạng thái rồi đóng băng ngay trong trang để ảnh chụp đúng khoảnh khắc
  const until = (fn, ms = 40000) => page.waitForFunction(fn, null, { timeout: ms, polling: 'raf' }).then(() => true, () => false);
  await startMatch(page);
  R.check(k + ': bước ra sân chạy khi bắt đầu', await until(() => window.__pik.wear.fx()?.info().intro === 2, 8000)); await page.waitForTimeout(350); await snap();
  R.check(k + ': bước ra sân tự kết thúc, thân người về đúng chỗ', await until(() => { const P = window.__pik.items.three().P; return window.__pik.wear.fx().info().intro === 0 && P.C.wrap.position.length() < .001; }, 8000));
  R.check(k + ': Pock! hiện khi mình chạm bóng', await until(() => window.__pik.wear.fx().info().pock)); await snap();
  R.check(k + ': vệt bóng có hạt', await until(() => window.__pik.wear.fx().info().hat > 12)); await snap();
  await page.locator('#stk > button').click({ timeout: 5000 }); R.check(k + ': bảng sticker mở', await page.locator('#stk [role=menu]').isVisible()); await page.locator('#stk [role=menuitem]').first().click();
  R.check(k + ': bong bóng sticker hiện, nút nghỉ', await until(() => document.querySelector('#stkB')?.offsetWidth > 0 && document.querySelector('#stk > button').disabled, 1500)); await snap();
  R.check(k + ': nút sticker không đè nút khác, bong bóng nằm trong sân', ...await page.evaluate(() => { const r = e => document.querySelector(e).getBoundingClientRect(), a = r('#stk > button'), b = r('#stkB'), hit = ['#bMore', '#bCam', '#bSetM', '#bKsw', '#bBackM', '#bRotateM'].some(id => { const c = r(id); return c.width && a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1; }); return [!hit && b.top > innerHeight * .2 && b.bottom < innerHeight, { hit, a: a.toJSON(), more: r('#bMore').toJSON(), b: b.toJSON() }]; }));
  // chờ tới khi mình thắng một pha: có lượt thua liền ba pha, 60 giây chưa đủ
  R.check(k + ': ăn mừng khi thắng pha', await until(() => window.__pik.wear.fx().info().mung > .45, 150000)); await snap();
  R.check(k + ': vợt và thân trở lại sau ăn mừng', await until(() => { const P = window.__pik.items.three().P; return window.__pik.wear.fx().info().mung === null && P.C.wrap.position.length() < .001; }, 8000));
  R.check(k + ': không có lỗi trang', !errs.length, errs);
  rows[k] = { label: k, shots }; await context.close();
} }));
await sheet(env.browser, keys.map(k => rows[k]).filter(Boolean), join(dir, 'hieu-ung.png'), { w: 195, h: 350, title: 'Ra sân · Pock! · Vệt · Sticker · Ăn mừng' });
await env.close(); R.end();
