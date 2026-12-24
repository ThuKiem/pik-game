// So cân bằng khi đấu máy: cùng một trận (nhân vật, đối thủ, mức, người giao, hạt giống) chơi với năm mức trang bị.
//   khong    không cộng chỉ số                    von-co   Vợt carbon + Giày bám sân (Lực 2%, Tốc độ 2%)
//   cua-hang một vợt + một đôi giày Cửa hàng, mỗi món 1% + 1% (xoay đủ 24 cặp)
//   nua      cùng cặp đó nhưng chỉ 0,5% + 0,5%    tran     cặp đó cùng món khác, chạm trần tổng 5%
// Dùng: PLAYWRIGHT=… CHROME=… node scripts/tu-do/can-bang-trang-bi.mjs [số trận=36] [số luồng=2] [số phút tối đa=25] [mức, cách nhau bằng dấu phẩy]
// Mỗi trận mất khoảng 20–40 giây máy, nên một đợt 25 phút chỉ đủ phát hiện lệch lớn, không đo được lệch dưới 1 điểm/trận.
import { launch, openGame, fakeServer, KEYS } from './gia-lap.mjs';
import { lookStats } from '../../site/chi-so-do.mjs';
const count = Number(process.argv[2] || 36), workers = Number(process.argv[3] || 2), stop = Date.now() + Number(process.argv[4] || 25) * 60000;
const ARMS = process.argv[5]?.split(',') || ['khong', 'von-co', 'cua-hang', 'nua', 'tran'];
const vot = Object.keys(lookStats).filter(i => i.startsWith('vot-')), giay = Object.keys(lookStats).filter(i => i.startsWith('giay-'));
const env = await launch(), rows = []; let next = 0;
async function worker() {
  const { page, errs } = await openGame(env, fakeServer(), { uid: null, hash: '#test,1,human,mid,std,moon,truu,bot',
    init: '{const log=console.log;console.log=(...a)=>{if(a[0]==="POS")window.ready=1;log(...a)}}' });
  await page.waitForFunction(() => window.ready, null, { timeout: 60000 });
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; for (const id of ['vot-carbon', 'giay-bam', 'bang-tay', 'kinh-song']) window.__pik.items.give(id); });
  for (let n; (n = next++) < count && Date.now() < stop;) {
    const K = KEYS.length, pair = [lookStats[vot[n % 6]], lookStats[giay[(n + Math.floor(n / 6)) % 4]]];
    const out = await page.evaluate(async ([keys, n, arms, [v, g]]) => {
      const { sim, items } = window.__pik, IT = id => items.ITEMS.find(i => i.id === id), K = keys.length, r = {};
      const o = { me: keys[n % K], ai: keys[(n + 1 + Math.floor(n / K) % (K - 1)) % K], diff: n % 4 < 2 ? 'mid' : 'hard', giao: n % 2, rules: 'fast' };
      const nua = st => Object.fromEntries(Object.entries(st).map(([k, x]) => [k, x / 2]));
      await sim({ ...o, steps: 1 }); // tải sẵn nhân vật
      for (const arm of arms) {
        items.S8.fair = arm === 'khong';
        IT('vot-carbon').st = arm === 'von-co' ? { power: 2 } : arm === 'nua' ? nua(v) : v;
        IT('giay-bam').st = arm === 'von-co' ? { speed: 2 } : arm === 'nua' ? nua(g) : g;
        const them = arm === 'tran';
        Object.assign(items.S8.equip, { vot: 'vot-carbon', giay: 'giay-bam', bong: null, ao: null, pk: them ? ['bang-tay', null] : [], kinh: them ? 'kinh-song' : null });
        let x = n * 7919 + 773; Math.random = () => ((x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 4294967296);
        const k = await sim(o); if (!k.over) throw Error('Chưa hết trận ' + n + ' ' + arm);
        r[arm] = [k.score[0], k.score[1]];
      }
      return r;
    }, [KEYS, n, ARMS, pair]);
    rows.push(out);
  }
  if (errs.length) throw Error(errs.join());
}
try {
  const t = Date.now(); await Promise.all(Array.from({ length: workers }, worker));
  console.log(`${rows.length} trận × ${ARMS.length} mức, ${Math.round((Date.now() - t) / 60000)} phút`);
  for (const arm of ARMS) {
    const win = rows.filter(r => r[arm][0] > r[arm][1]).length, a = rows.reduce((s, r) => s + r[arm][0], 0), b = rows.reduce((s, r) => s + r[arm][1], 0);
    const d = rows.map(r => (r[arm][0] - r[arm][1]) - (r.khong[0] - r.khong[1])), m = d.reduce((s, x) => s + x, 0) / d.length, sd = Math.sqrt(d.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, d.length - 1) / d.length);
    console.log(`${arm.padEnd(9)} thắng ${win}/${rows.length} (${(win / rows.length * 100).toFixed(1)}%)  điểm ${(a / (a + b) * 100).toFixed(1)}%  hiệu số so với không cộng ${m >= 0 ? '+' : ''}${m.toFixed(2)} ± ${(1.96 * sd).toFixed(2)} điểm/trận`);
  }
} finally { await env.close(); }
