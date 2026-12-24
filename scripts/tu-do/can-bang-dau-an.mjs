// Đo Dấu ấn (site/dau-an.mjs): cùng một trận, cùng hạt giống, chơi không có Dấu ấn rồi chơi với từng Dấu ấn. Người giả lập bấm nút, đối thủ là máy.
// Mức cho phép: Dấu ấn không làm tỉ lệ thắng tăng quá 5 điểm phần trăm so với bản tắt (kế hoạch Trung duyệt 24/12/2026). Mỗi đợt tối đa 30 phút.
//   node scripts/tu-do/can-bang-dau-an.mjs chay <ra.jsonl> [từ trận=0] [số trận=1000] [số luồng=2] [số phút=25] [vợt, cách nhau bằng dấu phẩy]
//   DOI=1: chỉ đánh đôi (đo Đồng đội)
//   node scripts/tu-do/can-bang-dau-an.mjs bao-cao <tệp.jsonl …>
// Cần PLAYWRIGHT, CHROME như các kịch bản khác trong thư mục này. Không dùng tài khoản hay máy chủ thật.
import { appendFileSync, readFileSync } from 'node:fs';
import { DAU_AN } from '../../site/dau-an.mjs';

const TAT_CA = Object.keys(DAU_AN).filter(k => k !== 'vot-legend'), [viec, ...tham] = process.argv.slice(2);
// Mỗi Dấu ấn đo ở nơi nó có tác dụng: Đồng đội ở trận đôi, Sân nhà ở sân Việt Nam, Quen sân ở mức Khó. Người giả lập luôn thua ở Pro nên không đo Pro.
const tran = (n, keys) => { const K = keys.length; return { hat: 20261225 + n * 7919, me: keys[n % K], ai: keys[(n + 1 + Math.floor(n / K) % (K - 1)) % K], diff: n % 2 ? 'hard' : 'mid', giao: Math.floor(n / 2) % 2, rules: 'fast', dbl: process.env.DOI === '1' || Math.floor(n / 4) % 4 === 3, san: ['hanoi', 'danang', 'lantern', 'hcm'][Math.floor(n / 16) % 4] }; };
// Bộ sinh số có hạt giống (mulberry32), gửi vào trang dưới dạng chữ.
const gieo = String(a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; });
const hop = (o, id) => (id !== 'vot-su-tu-bien' || o.dbl) && (id !== 'vot-ban-do-sao' || o.diff === 'hard');

async function chay(ra, tu = 0, so = 1000, luong = 2, phut = 25, chi = '') {
  const { launch, openGame, fakeServer, KEYS } = await import('./gia-lap.mjs'), env = await launch(), het = Date.now() + phut * 60000, arms = chi ? chi.split(',') : TAT_CA; let next = +tu; const den = +tu + +so;
  await Promise.all(Array.from({ length: +luong }, async () => {
    const mo = async () => { const g = await openGame(env, fakeServer(), { uid: null, hash: '#test,1,human,mid,std,moon,truu,bot', init: `Math.random=(${gieo})(777);` + '{const log=console.log;console.log=(...a)=>{if(a[0]==="POS")window.ready=1;log(...a)}}' }); await g.page.waitForFunction(() => window.ready, null, { timeout: 90000 }); await g.page.evaluate(() => { window.requestAnimationFrame = () => 0; }); return g; };
    for (let n; (n = next++) < den && Date.now() < het;) {
      const o = tran(n, KEYS), con = KEYS.filter(k => k !== o.me && k !== o.ai), r = { n, ...o, kq: {} }; Object.assign(o, { mate: con[n % con.length], ai2: con[(n + 3) % con.length] });
      for (const id of ['khong', ...arms.filter(a => hop(o, a))]) {
        if (Date.now() > het) break;
        // Mỗi trận một trang mới: đồng hồ và trạng thái giống hệt nhau, nên hai trận chỉ khác từ lúc Dấu ấn bật lên.
        let g; try {
          g = await mo(); r.kq[id] = await g.page.evaluate(async ([o, id, gieo]) => {
            Math.random = () => .5; await window.__pik.sim({ ...o, steps: 1 }); // tải sẵn nhân vật
            // Trước vòng lặp trận còn việc bất đồng bộ, nên Math.random giữ 0,5 tới đúng lúc vòng lặp bắt đầu mới gieo hạt (như kiem-khong-doi-tran.mjs).
            const p = { ...o, dauAn: id === 'khong' ? null : id }; let da = false;
            Object.defineProperty(p, 'steps', { get() { if (!da) { da = true; Math.random = eval('(' + gieo + ')')(o.hat); } return 60000; } });
            const k = await window.__pik.sim(p); return k.over ? [k.score[0], k.score[1], k.da ? 1 : 0] : null;
          }, [o, id, gieo]);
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
  const rows = tep.flatMap(f => readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l))), pc = x => (x * 100).toFixed(1);
  console.log(`# Đo Dấu ấn\n\n${rows.length} trận gốc, ${rows.filter(r => r.loi).length} lỗi. So từng cặp cùng hạt giống, sai số 95%.\n\n| Dấu ấn | Số cặp | Có bật | Thắng khi tắt | Thắng khi bật | Chênh (điểm %) | Chênh điểm mỗi trận | Kết luận |\n|---|---|---|---|---|---|---|---|`);
  for (const id of TAT_CA) {
    const c = rows.map(r => [r.kq.khong, r.kq[id]]).filter(([a, b]) => a && b), N = c.length; if (!N) continue;
    const w = x => +(x[0] > x[1]), d = c.map(([a, b]) => w(b) - w(a)), m = d.reduce((s, x) => s + x, 0) / N, se = Math.sqrt(d.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, N - 1) / N), e = c.map(([a, b]) => b[0] - b[1] - a[0] + a[1]), me = e.reduce((s, x) => s + x, 0) / N;
    const tren = m + 1.96 * se; console.log(`| ${DAU_AN[id].ten} (${DAU_AN[id].tac}) | ${N} | ${pc(c.filter(([, b]) => b[2]).length / N)}% | ${pc(c.reduce((s, [a]) => s + w(a), 0) / N)}% | ${pc(c.reduce((s, [, b]) => s + w(b), 0) / N)}% | ${m >= 0 ? '+' : ''}${pc(m)} ± ${pc(1.96 * se)} | ${me >= 0 ? '+' : ''}${me.toFixed(2)} | ${d.every(x => !x) && e.every(x => !x) ? 'Không đo được: người giả lập không phản ứng, cần người thật' : tren <= .05 ? 'Đạt' : m - 1.96 * se > .05 ? 'Vượt mức 5' : 'Chưa chắc, cần thêm trận'} |`);
  }
}
if (viec === 'chay') await chay(...tham); else if (viec === 'bao-cao') baoCao(tham); else console.log('Dùng: can-bang-dau-an.mjs chay <ra.jsonl> … | bao-cao <tệp …>');
