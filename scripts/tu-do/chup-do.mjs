// Chụp đồ ngoại hình trên cả 8 nhân vật, trong trang thật với máy chủ giả.
// Dùng: node scripts/tu-do/chup-do.mjs <thư mục ảnh> <nhóm: vot|giay|dau|mat|tat-ca> [nhân vật,…]
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { launch, openGame, fakeServer, KEYS } from './gia-lap.mjs';
import { startMatch, shoot, sheet } from './phong-chup.mjs';
import { itemSlot } from '../../site/wardrobe.mjs';
import { catalog as wearables } from './gia-lap.mjs';
const slotOf = id => itemSlot(wearables.find(i=>i.id===id));

const [dir, group = 'tat-ca', only] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
const VIEWS = {
  ...(process.env.PIK69==='1'?{bo:[{part:'body',yaw:0}],tay:[{part:'body',yaw:0}],can:[{part:'grip',dist:.42}],tui:[{part:'body',yaw:160}]}:{}),
  vot: [{ part: 'pad', yaw: 100, dist: .62 }], giay: [{ part: 'feet', yaw: 50 }, { part: 'feet', yaw: 180, dist: 1 }],
};
const env = await launch(), srv = fakeServer(), keys = only ? only.split(',') : [...KEYS], groups = group === 'tat-ca' ? Object.keys(VIEWS) : group.split(',');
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
        const err = await page.evaluate(async ([g, id]) => { try { const t0 = performance.now(); const c=window.__pik.items.three().P.C;
          window.__pik.wear.dresser().dress(c, { [g]: id });
          if(g==='bo'){
            const m=await import('/neon-v2.mjs');await m.prepare(c.key,'/neon/'+c.key+'.mask.png');m.neon(c,true,id);
          }else if(g==='tui')c.entryBag.visible=true; return performance.now() - t0; } catch (e) { return e.stack; } }, [g, id]);
        if (typeof err === 'string') { bad++; console.log(k, id, err); continue; }
        rows[g][k].shots.push(...await shoot(page, VIEWS[g], { rest: !['vot','can'].includes(g) }));
      }
    }
    if (errs.length) { bad++; console.log(k, errs); }
    await context.close();
  }
}));
for (const g of groups) await sheet(env.browser, keys.map(k => rows[g][k]), join(dir, g + '.png'), { w: 170, h: 170, title: wearables.filter(i => slotOf(i.id) === g).map(i => i.name).join(' · ') });
await env.close();
console.log(bad ? `${bad} lỗi` : `Đã chụp ${groups.join(', ')} trên ${keys.length} nhân vật, không có lỗi trang`); process.exitCode = bad ? 1 : 0;
