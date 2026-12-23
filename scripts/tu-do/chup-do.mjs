// Chụp đồ ngoại hình trên cả 8 nhân vật, trong trang thật với máy chủ giả.
// Dùng: node scripts/tu-do/chup-do.mjs <thư mục ảnh> <nhóm: vot|giay|dau|mat|tat-ca> [nhân vật,…]
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { launch, openGame, fakeServer, KEYS } from './gia-lap.mjs';
import { startMatch, shoot, sheet } from './phong-chup.mjs';
import { wearables, slotOf } from '../../site/wardrobe.mjs';

const [dir, group = 'tat-ca', only] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
const VIEWS = {
  vot: [{ part: 'pad', yaw: 100, dist: .62 }], giay: [{ part: 'feet', yaw: 50 }, { part: 'feet', yaw: 180, dist: 1 }],
  dau: [{ part: 'head', yaw: 0 }, { part: 'head', yaw: 60 }, { part: 'head', yaw: 180 }], mat: [{ part: 'head', yaw: 0 }, { part: 'head', yaw: 70 }],
};
const env = await launch(), srv = fakeServer(), keys = only ? only.split(',') : [...KEYS], groups = group === 'tat-ca' ? Object.keys(VIEWS) : [group];
for (const { id } of wearables) srv.give('thu-a', id);
const rows = {}, queue = [...keys]; let bad = 0;
await Promise.all([1, 2, 3, 4].map(async () => {
  for (let k; (k = queue.shift());) {
    const { page, context, errs } = await openGame(env, srv, { size: [500, 500], prefs: { me: k, ai: k === 'truu' ? 'moon' : 'truu' },
      seed: { pik_equip: { vot: 'vot-go', bong: null, giay: null, ao: null, pk: [], cosmetics: { owner: 'thu-a', v: 1, byCharacter: { [k]: { vot: 'vot-la-dua' } }, sets: {} } } } });
    await startMatch(page);
    const on = await page.evaluate(() => window.__pik.wear.now());
    if (on.vot !== 'vot-la-dua') { bad++; console.log(k, 'không mặc được món thử khi vào trận', on); }
    for (const g of groups) {
      rows[g] ??= {}; rows[g][k] = { label: k, shots: [] };
      for (const { id } of wearables.filter(i => slotOf(i.id) === g)) {
        const err = await page.evaluate(([g, id]) => { try { const t0 = performance.now(); window.__pik.wear.dresser().dress(window.__pik.items.three().P.C, { [g]: id }); return performance.now() - t0; } catch (e) { return e.stack; } }, [g, id]);
        if (typeof err === 'string') { bad++; console.log(k, id, err); continue; }
        rows[g][k].shots.push(...await shoot(page, VIEWS[g], { rest: g !== 'vot' }));
      }
    }
    if (errs.length) { bad++; console.log(k, errs); }
    await context.close();
  }
}));
for (const g of groups) await sheet(env.browser, keys.map(k => rows[g][k]), join(dir, g + '.png'), { w: 170, h: 170, title: wearables.filter(i => slotOf(i.id) === g).map(i => i.name).join(' · ') });
await env.close();
console.log(bad ? `${bad} lỗi` : `Đã chụp ${groups.join(', ')} trên ${keys.length} nhân vật, không có lỗi trang`); process.exitCode = bad ? 1 : 0;
