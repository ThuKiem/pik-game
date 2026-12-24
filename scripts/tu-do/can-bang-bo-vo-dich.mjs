// Đo thưởng đủ bộ vô địch World Tour (THUONG_BO trong site/chi-so-do.mjs): cùng một trận, cùng hạt giống, chơi với bốn mức chỉ số. Người giả lập bấm nút, đối thủ là máy.
//   khong  không cộng chỉ số        le     đủ tám món nhưng chưa có thưởng bộ (mỗi chỉ số 1%)
//   bo1    thưởng bộ 1% (tổng 2%)   bo5    thưởng bộ 5% (tổng 6%), mức Trung chốt 25/12/2026
//   node scripts/tu-do/can-bang-bo-vo-dich.mjs chay <ra.jsonl> [từ trận=0] [số trận=1000] [số luồng=2] [số phút=25]
//   node scripts/tu-do/can-bang-bo-vo-dich.mjs bao-cao <tệp.jsonl …>
// Cần PLAYWRIGHT, CHROME như các kịch bản khác trong thư mục này. Không dùng tài khoản hay máy chủ thật. Mỗi đợt tối đa 30 phút.
import { appendFileSync, readFileSync } from 'node:fs';

const MUC = { khong: 0, le: .01, bo1: .02, bo5: .06 }, TEN = { khong: 'Không chỉ số', le: 'Đủ tám món, chưa thưởng bộ', bo1: 'Thưởng bộ 1%', bo5: 'Thưởng bộ 5%' }, [viec, ...tham] = process.argv.slice(2);
// Người giả lập luôn thua ở Pro nên không đo Pro. Cứ bốn trận có một trận đôi.
const tran = (n, keys) => { const K = keys.length; return { hat: 20261225 + n * 7919, me: keys[n % K], ai: keys[(n + 1 + Math.floor(n / K) % (K - 1)) % K], diff: n % 2 ? 'hard' : 'mid', giao: Math.floor(n / 2) % 2, rules: 'fast', dbl: Math.floor(n / 4) % 4 === 3 }; };
// Bộ sinh số có hạt giống (mulberry32), gửi vào trang dưới dạng chữ.
const gieo = String(a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; });

async function chay(ra, tu = 0, so = 1000, luong = 2, phut = 25) {
  const { launch, openGame, fakeServer, KEYS } = await import('./gia-lap.mjs'), env = await launch(), het = Date.now() + phut * 60000, den = +tu + +so; let next = +tu;
  await Promise.all(Array.from({ length: +luong }, async () => {
    const mo = async () => { const g = await openGame(env, fakeServer(), { uid: null, hash: '#test,1,human,mid,std,moon,truu,bot', init: `Math.random=(${gieo})(777);` + '{const log=console.log;console.log=(...a)=>{if(a[0]==="POS")window.ready=1;log(...a)}}' }); await g.page.waitForFunction(() => window.ready, null, { timeout: 60000 }); await g.page.evaluate(() => { window.requestAnimationFrame = () => 0; }); return g; };
    for (let n; (n = next++) < den && Date.now() < het;) {
      const o = tran(n, KEYS), con = KEYS.filter(k => k !== o.me && k !== o.ai), r = { n, ...o, kq: {} }; Object.assign(o, { mate: con[n % con.length], ai2: con[(n + 3) % con.length] });
      for (const id of Object.keys(MUC)) {
        if (Date.now() > het) break;
        // Mỗi trận một trang mới, nên các mức chỉ khác nhau ở chỉ số của người chơi.
        let g; try {
          g = await mo(); r.kq[id] = await g.page.evaluate(async ([o, x, gieo]) => {
            Math.random = () => .5; await window.__pik.sim({ ...o, steps: 1 }); // tải sẵn nhân vật
            const p = { ...o }; let da = false;
            // Lúc vòng lặp trận hỏi số bước lần đầu là lúc nhân vật vừa vào sân: cộng chỉ số như applyBuild rồi mới gieo hạt.
            Object.defineProperty(p, 'steps', { get() { if (!da) { da = true; const P = window.__pik.items.three().P, T = P.T; for (const k of ['power', 'win', 'reach', 'speed']) T[k] *= 1 + x; T.vreflex = (T.vreflex || 1) * (1 - x); P.maxSp *= 1 + x; Math.random = eval('(' + gieo + ')')(o.hat); } return 60000; } });
            const k = await window.__pik.sim(p); return k.over ? [k.score[0], k.score[1]] : null;
          }, [o, MUC[id], gieo]);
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
  const rows = tep.flatMap(f => readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l))), pc = x => (x * 100).toFixed(1), w = x => +(x[0] > x[1]);
  console.log(`# Đo thưởng đủ bộ vô địch\n\n${rows.length} trận gốc, ${rows.filter(r => r.loi).length} lỗi. So từng cặp cùng hạt giống với bản không chỉ số, sai số 95%.\n`);
  for (const [ten, loc] of [['Tất cả', () => true], ['Mức Vừa', r => r.diff === 'mid'], ['Mức Khó', r => r.diff === 'hard']]) {
    console.log(`## ${ten}\n\n| Mức | Số cặp | Thắng khi không chỉ số | Thắng | Chênh (điểm %) | Chênh điểm mỗi trận |\n|---|---|---|---|---|---|`);
    for (const id of Object.keys(MUC).slice(1)) {
      const c = rows.filter(loc).map(r => [r.kq.khong, r.kq[id]]).filter(([a, b]) => a && b), N = c.length; if (!N) continue;
      const d = c.map(([a, b]) => w(b) - w(a)), m = d.reduce((s, x) => s + x, 0) / N, se = Math.sqrt(d.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, N - 1) / N), me = c.reduce((s, [a, b]) => s + b[0] - b[1] - a[0] + a[1], 0) / N;
      console.log(`| ${TEN[id]} | ${N} | ${pc(c.reduce((s, [a]) => s + w(a), 0) / N)}% | ${pc(c.reduce((s, [, b]) => s + w(b), 0) / N)}% | ${m >= 0 ? '+' : ''}${pc(m)} ± ${pc(1.96 * se)} | ${me >= 0 ? '+' : ''}${me.toFixed(2)} |`);
    }
    console.log('');
  }
}
if (viec === 'chay') await chay(...tham); else if (viec === 'bao-cao') baoCao(tham); else console.log('Dùng: can-bang-bo-vo-dich.mjs chay <ra.jsonl> … | bao-cao <tệp …>');
