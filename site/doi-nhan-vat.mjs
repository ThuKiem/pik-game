// Đổi nhân vật ngay trong Tủ đồ và Cửa hàng (Trung 27/12/2026): màn cảm ứng vuốt ngang trên khung nhân vật, máy tính có hai nút và tên như sảnh.
const NGUONG = 40, MUI = { '-1': 'M15 6l-6 6 6 6', 1: 'M9 6l6 6-6 6' };

/** Hướng đổi của một lần vuốt: vuốt sang trái là người kế tiếp (1), sang phải là người trước (-1), 0 là không phải vuốt ngang. */
export const huongVuot = (dx, dy, nguong = NGUONG) => Math.abs(dx) < nguong || Math.abs(dx) < Math.abs(dy) * 1.4 ? 0 : dx < 0 ? 1 : -1;

/**
 * Gắn vào khung nhân vật.
 * @param {{khung:HTMLElement, tranh:HTMLCanvasElement, doi:(huong:number)=>void, ma:()=>string, ten:()=>string}} o
 *   doi: đổi nhân vật và vẽ lại màn; ma, ten: mã và tên người đang chọn. tranh do portrait-205.mjs vẽ, ghi mã vào data-ready khi vẽ xong.
 * @returns {() => void} hàm ghi lại tên, gọi khi mở màn.
 */
export function ganDoiNhanVat({ khung, tranh, doi, ma, ten }) {
  const hop = document.createElement('div'), chu = document.createElement('span'), dem = matchMedia('(prefers-reduced-motion: reduce)');
  hop.className = 'doi-nv'; hop.setAttribute('role', 'group'); hop.setAttribute('aria-label', 'Chọn nhân vật'); chu.className = 'doi-nv-ten'; chu.setAttribute('aria-live', 'polite');
  const nut = h => { const b = document.createElement('button'); b.type = 'button'; b.className = 'doi-nv-nut'; b.setAttribute('aria-label', h < 0 ? 'Nhân vật trước' : 'Nhân vật tiếp theo');
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${MUI[h]}"/></svg>`; b.onclick = () => chuyen(h); return b; };
  hop.append(nut(-1), chu, nut(1)); khung.append(hop); khung.classList.add('co-doi-nv');
  const ghiTen = () => { const t = ten(); if (chu.textContent !== t) chu.textContent = t; };
  let luot = 0, hen = 0;
  const keo = x => { tranh.style.translate = x ? x + 'px 0' : ''; };
  async function chuyen(h) {
    const l = ++luot, x0 = parseFloat(tranh.style.translate) || 0, rong = khung.clientWidth * .3; tranh.getAnimations().forEach(a => a.cancel());
    keo(0); doi(h); ghiTen(); hop.classList.add('vua-doi'); clearTimeout(hen); hen = setTimeout(() => hop.classList.remove('vua-doi'), 1400);
    if (dem.matches) return;
    // Người cũ trượt ra, đợi tranh người mới vẽ xong mới trượt vào. Mạng chậm quá 3 giây thì hiện lại khung như thường.
    const ra = tranh.animate([{ translate: x0 + 'px 0', opacity: 1 }, { translate: -h * rong + 'px 0', opacity: 0 }], { duration: 110, easing: 'ease-in', fill: 'forwards' });
    await ra.finished.catch(() => {}); const het = performance.now() + 3000;
    while (l === luot && tranh.dataset.ready !== ma() && performance.now() < het) await new Promise(r => requestAnimationFrame(r));
    if (l !== luot) return;
    ra.cancel(); tranh.animate([{ translate: h * rong + 'px 0', opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 170, easing: 'ease-out' });
  }
  // Vuốt: bắt đầu ở đâu trong khung cũng được, kể cả trên ô đồ. Đã vuốt thì cú nhấc tay không tính là bấm ô.
  let dau = null, vuaVuot = 0;
  khung.addEventListener('pointerdown', e => { if (e.isPrimary && !e.button && !e.target.closest('.doi-nv-nut, .wd-bar, select, input')) dau = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  addEventListener('pointermove', e => { if (dau?.id !== e.pointerId) return; const dx = e.clientX - dau.x, dy = e.clientY - dau.y; if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) keo(dx * .5); });
  const xong = (e, tinh) => { if (dau?.id !== e.pointerId) return; const h = tinh ? huongVuot(e.clientX - dau.x, e.clientY - dau.y) : 0; dau = null; if (h) { vuaVuot = e.timeStamp; chuyen(h); } else keo(0); };
  addEventListener('pointerup', e => xong(e, true)); addEventListener('pointercancel', e => xong(e, false));
  khung.addEventListener('click', e => { if (vuaVuot && e.detail && e.timeStamp - vuaVuot < 400) { e.stopPropagation(); e.preventDefault(); } vuaVuot = 0; }, true);
  khung.addEventListener('dragstart', e => e.preventDefault());
  ghiTen(); return ghiTen;
}
