// Món nào thử hay đeo cũng phải đổi hình nhân vật ở phòng thử, đủ chín người và Camille, và mọi tệp hình phải có thật.
import assert from 'node:assert/strict';
import { launch, openGame, fakeServer, KEYS } from './gia-lap.mjs'; import { MON_GOC, laGoc, maHinh } from '../../site/bo-goc.mjs';
const env = await launch();
try {
  const { page, errs } = await openGame(env, fakeServer(), { uid: null });
  const hong = []; page.on('response', r => r.status() >= 400 && hong.push(r.url()));
  const kq = await page.evaluate(async ([KEYS, goc, hinhGoc]) => {
    const { portrait } = await import('/portrait-205.mjs'), { catalog } = await import('/shop-catalog.mjs'), { seasonCatalog, seasonGifts } = await import('/do-mua.mjs'), { slotOf, hiddenHead } = await import('/wardrobe.mjs');
    const mon = [...window.__pik.items.ITEMS.map(i => [i.id, i.t]), ...[...catalog, ...seasonCatalog, ...seasonGifts].filter(i => slotOf(i.id) && !hiddenHead(i.id)).map(i => [i.id, slotOf(i.id)])], ra = [];
    const ve = async (k, items) => { const c = document.createElement('canvas'); await portrait(c, k, items, {}); return c.getContext('2d').getImageData(0, 0, c.width, c.height).data; };
    for (const k of [...KEYS, 'camille']) { // Camille: nhân vật ẩn, hình mặc đồ vẽ sẵn
      const goc = await ve(k, {});
      for (const [id, o] of mon) { const a = await ve(k, { [o]: id }); let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - goc[i]) + Math.abs(a[i + 1] - goc[i + 1]) + Math.abs(a[i + 2] - goc[i + 2]) + Math.abs(a[i + 3] - goc[i + 3]) > 40) n++; ra.push([k, id, n]); }
    }
    // hình không bệ: mọi món đang bày và Bộ Basic của chín người
    const thieu = [];
    for (const id of [...mon.map(m => m[0]).filter(id => !goc.includes(id)), ...hinhGoc, ...KEYS.map(k => 'bo-basic-' + k)]) { const i = new Image(); i.src = '/items/o/' + id + '.webp'; await i.decode().catch(() => thieu.push(id)); }
    return { ra, thieu, so: mon.length };
  }, [KEYS, Object.values(MON_GOC), KEYS.flatMap(k => Object.values(MON_GOC).map(id => maHinh(id, k)))]);
  assert.deepEqual(kq.thieu, [], 'thiếu hình trong ô');
  assert.deepEqual(kq.ra.filter(r => r[2] < 250 && !laGoc(r[1], r[0])), [], 'món không đổi hình nhân vật'); assert.deepEqual(kq.ra.filter(r => r[2] && laGoc(r[1], r[0])), [], 'món Basic trong tranh mà lại đổi hình');
  assert.deepEqual(hong, []); assert.deepEqual(errs, []);
  console.log(kq.so + ' món × ' + (KEYS.length + 1) + ' nhân vật OK');
} finally { await env.close(); }
