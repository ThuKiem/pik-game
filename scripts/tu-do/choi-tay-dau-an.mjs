// Chơi trận thật bằng chính các nút trên màn hình (sự kiện chạm vào năm nút Dink, Drop, Drive, Slice, Lob), nhịp tay như người, để xem Quen sân và Ngược dòng trong trận:
// nhãn bật tắt đúng lúc, ô vàng và khoảng Chuẩn rộng ra đúng mức, không lỗi trang. Chụp màn hình ở các lúc đó.
// Dùng: node scripts/tu-do/choi-tay-dau-an.mjs [thư mục ảnh]
import { mkdirSync } from 'node:fs';
import { launch, openGame, fakeServer, report } from './gia-lap.mjs';
const out = process.argv[2], env = await launch(), R = report('Chơi tay Dấu ấn'); if (out) mkdirSync(out, { recursive: true });
// dung: 'nhan' dừng khi nhãn đang bật trong pha, 'giao' dừng khi đang giữ nút giao, null chơi hết trận.
const choi = async ({ vot, diff, tySo, dung = null, hat = 5, me = 'lyn', ai = 'minh' }) => {
  const g = await openGame(env, fakeServer(), { uid: null, size: [844, 390], hash: '#test,1,auto,mid,std,moon,truu', init: '{const log=console.log;console.log=(...a)=>{if(a[0]==="POS")window.ready=1;log(...a)}}' });
  await g.page.waitForFunction(() => window.ready, null, { timeout: 90000 });
  const kq = await g.page.evaluate(async ({ vot, diff, tySo, dung, hat, me, ai }) => {
    let s = hat * 7919; Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const N = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random()), $ = i => document.getElementById(i), ghi = [], bam = {}, ov = [], cua = [], sai = [];
    let nut = null, x0 = 0, hen = null, chieu = 0, giao = 0, dem = 0, chamCu = -1, d = 0, truoc = '';
    const ev = (e, t, x) => e.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: x, clientY: 0 }));
    Element.prototype.setPointerCapture = () => {}; Element.prototype.releasePointerCapture = () => {};
    const nhan = () => { const ds = [...document.querySelectorAll('#pads .s5b, #pads .it')].filter(b => b.getBoundingClientRect().width > 0); if (!ds.length) throw Error('không thấy nút'); nut = ds[Math.floor(Math.random() * ds.length)]; bam[nut.dataset.s || nut.dataset.k] = (bam[nut.dataset.s || nut.dataset.k] || 0) + 1; const r = nut.getBoundingClientRect(); x0 = r.left + r.width / 2; ev(nut, 'pointerdown', x0); }, tha = a => { ev(nut, 'pointermove', x0 + a * 70); ev(nut, 'pointerup', x0 + a * 70); nut = null; hen = null; };
    const o = { me, ai, diff, rules: 'fast', dbl: false, giao: 0, tySo, dauAn: vot }; let xong = false;
    Object.defineProperty(o, 'steps', { get() {
      if (xong) return -1; dem++; const D = window.__dbg(), T = window.__tayMoc(), chip = $('daChip').hidden ? '' : $('daChip').innerText.replace(/\s+/g, ' ');
      if (chip !== truoc) { ghi.push([D.score.join('-'), chip]); truoc = chip; }
      const nen = vot === 'vot-phuong-hoang' && D.score[1] - D.score[0] >= 3; if (vot === 'vot-phuong-hoang' && D.state === 'rally' && !!chip !== nen) sai.push(D.score.join('-') + chip);
      if (T.den && T.giao && T.t > 1) { // đến lượt mình giao
        if (!nut) { nhan(); giao = T.now + (diff === 'easy' || diff === 'mid' ? .05 : .65 + N() * .09); chieu = (Math.random() - .5) * 1.4; }
        else { const z = parseFloat($('sbz').style.width); if (!$('sbar').hidden && z) ov.push(z); if (dung === 'giao' && T.now >= giao - .02) { xong = true; return -1; } if (T.now >= giao) tha(chieu); }
      } else if (T.pha) {
        if (T.cham !== chamCu) { chamCu = T.cham; d = -T.goc / 2 + N() * .1; chieu = (Math.random() - .5) * 1.6; cua.push([+(T.w / T.goc).toFixed(3), D.score[1] - D.score[0]]); }
        if (dung === 'nhan' && chip && nut && T.now >= T.T + d - .03) { xong = true; return -1; }
        if (!nut && !T.k && T.now >= T.T + d - .2 && T.now < T.T) nhan(); if (nut && T.now >= T.T + d) tha(chieu);
      } else if (nut && !T.giu) { ev(nut, 'pointerup', x0); nut = null; }
      return 60000;
    } });
    const r = await window.__pik.sim(o); if (dung) window.requestAnimationFrame = () => 0; /* vẽ nốt một khung rồi đứng yên để chụp */ return { r: r && { score: r.score, over: r.over, grades: r.grades, giay: r.giay }, ghi, cuoi: $('daChip').hidden, ov: [...new Set(ov.map(v => v.toFixed(1)))], cua: [...new Set(cua.map(([w, l]) => (l >= 3 ? 'dan3 ' : 'khac ') + w))], sai: sai.length, bam };
  }, { vot, diff, tySo, dung, hat, me, ai });
  return { ...g, kq };
};
try {
  for (const diff of ['hard', 'pro']) {
    const a = await choi({ vot: null, diff, tySo: null }), b = await choi({ vot: 'vot-legend', diff, tySo: null });
    const oa = +a.kq.ov[0], ob = +b.kq.ov[0]; R.check(`Quen sân, ${diff}: trận xong, ô vàng rộng hơn đúng 10%`, b.kq.r.over && a.kq.ov.length === 1 && b.kq.ov.length === 1 && Math.abs(ob / oa - 1.1) < .01 && b.kq.cuoi, { tat: a.kq.ov, bat: b.kq.ov, tran: [a.kq.r, b.kq.r], bam: b.kq.bam, nhan: b.kq.ghi });
    R.check(`Quen sân, ${diff}: không lỗi trang`, !a.errs.length && !b.errs.length, [a.errs, b.errs]); await a.context.close(); await b.context.close();
    const c = await choi({ vot: 'vot-phuong-hoang', diff, tySo: [1, 5] }); R.check(`Ngược dòng, ${diff}: trận xong, khoảng Chuẩn rộng 8% đúng lúc bị dẫn từ 3 điểm, nhãn đi cùng`, c.kq.r.over && c.kq.cuoi && !c.kq.sai && c.kq.cua.every(x => x.startsWith('dan3') ? x.endsWith(' 1.08') : x.endsWith(' 1')), { cua: c.kq.cua, tran: c.kq.r, bam: c.kq.bam, nhan: c.kq.ghi, sai: c.kq.sai });
    R.check(`Ngược dòng, ${diff}: không lỗi trang`, !c.errs.length, c.errs); await c.context.close();
  }
  if (out) for (const [ten, o] of [['quen-san-tat', { vot: null, diff: 'pro', dung: 'giao' }], ['quen-san-bat', { vot: 'vot-legend', diff: 'pro', dung: 'giao' }], ['nguoc-dong', { vot: 'vot-phuong-hoang', diff: 'pro', tySo: [1, 5], dung: 'nhan' }]]) { const g = await choi({ tySo: null, ...o }); await g.page.waitForTimeout(400); await g.page.screenshot({ path: `${out}/${ten}.png`, animations: 'disabled' }); await g.context.close(); }
} finally { await env.close(); }
R.end();
