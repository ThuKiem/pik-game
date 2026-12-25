// Giao bóng ở mức Khó, Pro: thả giữa ô vàng thì mọi quả báo Chuẩn, thả sớm thì mọi quả báo Sớm. Mức Vừa không có ô vàng nên không báo gì.
// Bấm bằng sự kiện chạm vào nút đang hiện, thả theo vị trí chấm trên thanh nhịp như người chơi nhìn thấy.
// Dùng: node scripts/tu-do/kiem-giao-dung-nhip.mjs
import { launch, openGame, fakeServer, report } from './gia-lap.mjs';
const env = await launch(), R = report('Giao đúng nhịp');
const choi = async (diff, kieu) => {
  const g = await openGame(env, fakeServer(), { uid: null, size: [844, 390], hash: '#test,1,auto,mid,std,moon,truu', init: '{const log=console.log;console.log=(...a)=>{if(a[0]==="POS")window.ready=1;log(...a)}}' });
  await g.page.waitForFunction(() => window.ready, null, { timeout: 90000 });
  const kq = await g.page.evaluate(async ([diff, kieu]) => {
    let s = 7; Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    window.requestAnimationFrame = () => 0; Element.prototype.setPointerCapture = () => {}; Element.prototype.releasePointerCapture = () => {};
    const $ = i => document.getElementById(i), o = { me: 'moon', ai: 'truu', diff, rules: 'fast', dbl: false }, dem = { giao: 0, ok: 0, early: 0, late: 0 };
    let nut = null, giu = 0, doi = 0, thay = new WeakSet();
    const ev = (t, x) => nut.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: x, clientY: 0 }));
    const x0 = () => { const r = nut.getBoundingClientRect(); return r.left + r.width / 2; };
    Object.defineProperty(o, 'steps', { get() {
      for (const e of document.querySelectorAll('.gr')) if (!thay.has(e)) { thay.add(e); for (const k of ['ok', 'early', 'late']) if (e.classList.contains(k)) dem[k]++; }
      const D = window.__dbg(); if (doi) doi--;
      if (D.state !== 'serve') { if (nut) { ev('pointerup', x0()); nut = null; } return 60000; }
      if (!nut && !doi) { nut = [...document.querySelectorAll('#pads .s5b, #pads .it')].find(b => b.getBoundingClientRect().width > 0); if (nut) { ev('pointerdown', x0()); giu = 0; } }
      else if (nut) { giu++; const thanh = !$('sbar').hidden, v = parseFloat($('sbd').style.left), tam = parseFloat($('sbz').style.left) + parseFloat($('sbz').style.width) / 2;
        if (thanh ? (kieu === 'dung' ? Math.abs(v - tam) < 1 : v > 25 && v < 30) : giu > 90) { ev('pointerup', x0()); nut = null; doi = 240; if (thanh) dem.giao++; } }
      return 60000;
    } });
    for (let i = 0; i < 4; i++) await window.__pik.sim(o); // chỉ xét cú giao: đánh trả thì buông tay nên mỗi trận rất ngắn
    return dem;
  }, [diff, kieu]);
  const errs = g.errs; await g.context.close(); return { ...kq, errs };
};
try {
  for (const [diff, ten] of [['hard', 'Khó'], ['pro', 'Pro']]) {
    const a = await choi(diff, 'dung'), b = await choi(diff, 'som');
    R.check(`${ten}: thả giữa ô vàng, quả nào cũng báo Chuẩn`, a.giao > 0 && a.ok === a.giao && !a.early && !a.late, a);
    R.check(`${ten}: thả sớm, quả nào cũng báo Sớm`, b.giao > 0 && b.early === b.giao && !b.ok && !b.late, b);
    R.check(`${ten}: không lỗi trang`, !a.errs.length && !b.errs.length, [a.errs, b.errs]);
  }
  const c = await choi('mid', 'dung'); R.check('Vừa: không có ô vàng, không báo nhịp', !c.giao && !c.ok && !c.early && !c.late, c);
} finally { await env.close(); }
R.end();
