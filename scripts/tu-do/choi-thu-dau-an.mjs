// Chơi thử Dấu ấn tác động vào nhịp tay: Quen sân (ô vàng khi giao) và Ngược dòng (khoảng Chuẩn khi bị dẫn).
// Người giả lập cũ nhả nút không theo nhịp nên không đo được hai Dấu ấn này. Ở đây tay lệch như người: nhắm giữa khoảng Chuẩn, lệch theo phân phối chuẩn, ba mức tay.
// Cùng hạt giống, chơi không có rồi chơi có Dấu ấn. Mỗi đợt tối đa 30 phút.
//   node scripts/tu-do/choi-thu-dau-an.mjs chay <ra.jsonl> [từ=0] [số trận=600] [luồng=2] [phút=25]
//   node scripts/tu-do/choi-thu-dau-an.mjs bao-cao <tệp.jsonl …>
import { appendFileSync, readFileSync } from 'node:fs';
const [viec, ...tham] = process.argv.slice(2), TAY = { moi: { c: .5, s: .18, g: .14 }, quen: { c: .5, s: .12, g: .09 }, gioi: { c: .5, s: .07, g: .05 } }, TEN = { moi: 'Mới chơi', quen: 'Quen tay', gioi: 'Giỏi' };
// Ngược dòng bắt đầu khi đang bị dẫn 3 điểm để Dấu ấn có dịp bật; Quen sân chơi từ 0–0.
const VIEC = [['quen-san', 'vot-legend', null, { cu: null, tat: null, '+10%': { giao: 1.1 }, '+15%': { giao: 1.15 } }, [['tat', 'cu'], ['+10%', 'tat'], ['+15%', 'tat']]], ['nguoc-dong', 'vot-phuong-hoang', [2, 5], { tat: null, '+20%': { chuan: 1.2 } }, [['+20%', 'tat']]]];
const gieo = String(a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; });
async function chay(ra, tu = 0, so = 600, luong = 2, phut = 25) {
  const { launch, openGame, fakeServer, KEYS } = await import('./gia-lap.mjs'), env = await launch(), het = Date.now() + phut * 60000, den = +tu + +so; let next = +tu;
  await Promise.all(Array.from({ length: +luong }, async () => {
    for (let n; (n = next++) < den && Date.now() < het;) {
      const [ten, vot, tySo, muc] = VIEC[n % 2], m = Math.floor(n / 2), tay = Object.keys(TAY)[m % 3], diff = Math.floor(m / 3) % 2 ? 'pro' : 'hard', K = KEYS.length, o = { me: KEYS[m % K], ai: KEYS[(m + 1 + Math.floor(m / K) % (K - 1)) % K], diff, rules: 'fast', dbl: false, giao: Math.floor(m / 6) % 2, tySo }, r = { n, ten, tay, diff, me: o.me, ai: o.ai, kq: {} };
      for (const co of Object.keys(muc)) {
        let g; try {
          g = await openGame(env, fakeServer(), { uid: null, hash: '#test,1,human,mid,std,moon,truu,bot', init: `Math.random=(${gieo})(777);{const log=console.log;console.log=(...a)=>{if(a[0]==="POS")window.ready=1;log(...a)}}` });
          await g.page.waitForFunction(() => window.ready, null, { timeout: 90000 });
          r.kq[co] = await g.page.evaluate(async ([o, id, gieo, tay, hat, he, cu]) => { window.__he = he; window.__cu = cu;
            window.requestAnimationFrame = () => 0; Math.random = () => .5; await window.__pik.sim({ ...o, steps: 1 }); window.__tay = tay; window.__sm = [];
            const p = { ...o, dauAn: id }; let da = false; Object.defineProperty(p, 'steps', { get() { if (!da) { da = true; Math.random = eval('(' + gieo + ')')(hat); } return 60000; } });
            const k = await window.__pik.sim(p); return k.over ? { diem: k.score, da: k.da, cap: k.grades, giao: k.giao, giay: k.giay, hong: [window.__sm.filter(x => x[1]).length, window.__sm.length] } : null;
          }, [o, muc[co] ? vot : null, gieo, TAY[tay], 20261225 + n * 7919, muc[co], co === 'cu']);
          if (g.errs.length) r.loi = g.errs.join().slice(0, 200);
        } catch (e) { r.loi = String(e.message).slice(0, 200); }
        await g?.context.close().catch(() => {});
      }
      appendFileSync(ra, JSON.stringify(r) + '\n');
    }
  }));
  await env.close();
}
function baoCao(tep) {
  const R = tep.flatMap(f => readFileSync(f, 'utf8').trim().split('\n').map(l => JSON.parse(l))).filter(r => Object.keys(VIEC.find(v => v[0] === r.ten)[3]).every(c => r.kq[c])), pc = x => (x * 100).toFixed(1), tong = (ds, f) => ds.reduce((s, x) => s + f(x), 0);
  console.log('| Dấu ấn | Mức | Tay | Cặp trận | Đúng nhịp khi tắt | Đúng nhịp khi bật | Thắng khi tắt | Thắng khi bật | Chênh (điểm %) | Chênh điểm mỗi trận | Giao hỏng |\n|---|---|---|---|---|---|---|---|---|---|---|');
  for (const [ten, , , , so] of VIEC) for (const [M, G] of so) for (const diff of ['hard', 'pro', '']) for (const tay of diff ? Object.keys(TAY) : ['']) {
    const ds = R.filter(r => r.ten === ten && (!diff || r.diff === diff) && (!tay || r.tay === tay)); if (!ds.length) continue;
    const nhip = c => ten === 'quen-san' ? tong(ds, r => r.kq[c].giao[0]) / tong(ds, r => r.kq[c].giao[1]) : tong(ds, r => r.kq[c].cap.ok || 0) / tong(ds, r => (r.kq[c].cap.ok || 0) + (r.kq[c].cap.early || 0) + (r.kq[c].cap.late || 0) + (r.kq[c].cap.wild || 0));
    const w = x => +(x.diem[0] > x.diem[1]), d = ds.map(r => w(r.kq[M]) - w(r.kq[G])), m = tong(d, x => x) / d.length, se = Math.sqrt(tong(d, x => (x - m) ** 2) / Math.max(1, d.length - 1) / d.length), e = tong(ds, r => r.kq[M].diem[0] - r.kq[M].diem[1] - r.kq[G].diem[0] + r.kq[G].diem[1]) / ds.length;
    console.log(`| ${ten === 'quen-san' ? 'Quen sân' : 'Ngược dòng'} ${M} so với ${G} | ${{ hard: 'Khó', pro: 'Pro' }[diff] || 'Tất cả'} | ${TEN[tay] || 'Tất cả'} | ${ds.length} | ${pc(nhip(G))}% | ${pc(nhip(M))}% | ${pc(tong(ds, r => w(r.kq[G])) / ds.length)}% | ${pc(tong(ds, r => w(r.kq[M])) / ds.length)}% | ${m >= 0 ? '+' : ''}${pc(m)} ± ${pc(1.96 * se)} | ${e >= 0 ? '+' : ''}${e.toFixed(2)} | ${[G, M].map(c => pc(tong(ds, r => r.kq[c].hong[0]) / tong(ds, r => r.kq[c].hong[1])) + '%').join(' → ')} |`);
  }
}
if (viec === 'chay') await chay(...tham); else if (viec === 'bao-cao') baoCao(tham); else console.log('Dùng: choi-thu-dau-an.mjs chay <ra.jsonl> … | bao-cao <tệp …>');
