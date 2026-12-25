// Màn giới thiệu nhân vật ẩn trước trận World Tour (docs/nhan-vat-an.md). Dùng khung và màu của màn Tour (world-tour-ui.css, lớp .wt-app).
// Chỉ dựng DOM trong `el`; trả lời hứa: true = vào trận, false = quay lại màn Tour. Hiện sau khi mô hình 3D đã tải xong nên bấm là vào ngay.
import { nha } from './nhan-vat.mjs';
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const NEN = { 'singapore-open': 'singapore', 'tokyo-masters': 'tokyo', 'paris-invitational': 'paris', 'world-finals': 'new-york' };

/** Chữ trên màn: tách riêng để kiểm thử không cần trình duyệt. */
export function chuGioiThieu({ m, ten, note, chieu, giai, gap }) {
  const o = m.opp;
  return {
    dau: o.nha ? 'Chủ nhà xuất hiện' : 'Khách mời bất ngờ',
    ten: ten + (m.dbl ? ' & ' + o.name2 : ''),
    phu: o.que + ' · ' + m.roundName + ' ' + giai,
    note, chieu,
    gap: gap && gap.gap ? 'Đã gặp ' + gap.gap + ' lần · thắng ' + gap.thang : 'Lần đầu gặp',
  };
}

export function gioiThieu(el, x) {
  const c = chuGioiThieu(x), bg = NEN[x.m.eventId] || 'the-gioi';
  el.innerHTML = `<section class="wt-app wt-an night" role="dialog" aria-modal="true" aria-labelledby="anTen" style="--bg:url(san/wt-bg-${bg}.jpg)">
   <button class="wt-back" data-an="ve" aria-label="Quay lại"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.5 5l-7 7 7 7"/></svg></button>
   <div class="an-hinh"><img alt="" src="${nha(x.m.opp.ch)}full/${esc(x.m.opp.ch)}.webp"></div>
   <div class="wt-card an-the"><b class="wt-chip win">${esc(c.dau)}</b><h2 id="anTen">${esc(c.ten)}</h2><p class="an-phu">${esc(c.phu)}</p>
    <dl><div><dt>Lối chơi</dt><dd>${esc(c.note)}</dd></div><div><dt>Cú đặc biệt</dt><dd>${esc(c.chieu)}</dd></div><div><dt>Đối đầu</dt><dd>${esc(c.gap)}</dd></div></dl>
    <button class="wt-go" data-an="vao">Vào trận ›</button></div></section>`;
  el.hidden = false;
  el.querySelector('.wt-go').focus({ preventScroll: true });
  return new Promise(xong => {
    const bam = e => {
      const b = e.target.closest('[data-an]');
      if (!b) return;
      el.removeEventListener('click', bam);
      el.hidden = true;
      el.replaceChildren();
      xong(b.dataset.an === 'vao');
    };
    el.addEventListener('click', bam);
  });
}
