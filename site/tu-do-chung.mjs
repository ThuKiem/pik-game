// Phần dùng chung của mọi thẻ trong Tủ đồ: thanh dưới nhân vật, hai ô lọc, thẻ món.
// Bốn thẻ (Ngoại hình, Màu, Vật phẩm, Lối chơi) đều dựng từ đây để cùng một kiểu. Kiểu dáng nằm trong fitting.css.
import { taoKichDup } from './kich-dup.mjs';
import { paintItem, hinhMon } from './shop-art.mjs';
export { hinhMon };
export const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
export const btn = (text, onclick, cls) => { const b = mk('button', cls, text); b.type = 'button'; b.onclick = onclick; return b; };
export const stars = n => '★\u00a0' + Number(n).toLocaleString('vi-VN');

const ICONS = {
  bo: '<path d="M6 6l12 12M18 6L6 18"/>', lui: '<path d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/>',
  lai: '<path d="M4 4v6h6M4.6 10a8 8 0 1 1-.6 4"/>', hoi: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.2v.1"/>',
};
// Nút có biểu tượng: khung hẹp chỉ còn biểu tượng, tên vẫn đọc được.
export const iconBtn = (icon, text, f, onclick, cls) => { const b = btn('', onclick, cls); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS[icon] + '</svg>'; b.append(mk('span', '', text)); b.setAttribute('aria-label', text); b.title = text; b.dataset.f = f; return b; };
export const mainBtn = (text, label, f, onclick) => { const b = btn(text, onclick, 'wd-rent'); b.dataset.f = f; b.setAttribute('aria-label', label); return b; };

// Thanh dưới nhân vật: một câu nói đang mặc, đang xem gì, và việc làm được ngay. say = { ten, gia, loi } hoặc chuỗi.
// Hiện mũ, Hiện kính: chỉ ô tích và chữ, không khung nút (Trung 25/12/2026). Câu trạng thái không vẽ ra, chỉ để trình đọc màn hình báo khi mặc, tháo.
export function fillBar(bar, say, ...buttons) {
  if (say.tich) {
    const group = mk('div', 'wd-sanh'), status = mk('small', '', say.phu);
    group.setAttribute('role', 'group'); group.setAttribute('aria-label', 'Hiện ngoài sảnh');
    for (const {ten, f, on, doi} of say.tich) {
      const b = btn('', doi, 'wd-tich');
      b.dataset.f = f; b.setAttribute('role', 'checkbox'); b.setAttribute('aria-checked', String(on));
      b.innerHTML = '<i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.6 4.6L19 7.5"/></svg></i>';
      b.append(mk('b', '', ten)); group.append(b);
    }
    status.setAttribute('role', 'status'); group.append(status);
    bar.replaceChildren(group, ...buttons.filter(Boolean)); return;
  }
  const text = mk('div', 'wd-say'); text.setAttribute('role', 'status');
  if (say.stats) {
    text.classList.add('wd-stats');
    for (const [label, value] of say.stats) {
      if (!value) continue;
      const stat = mk('span', '', label + ' ');
      stat.append(mk('strong', value > 0 ? 'plus' : 'minus', (value > 0 ? '+' : '−') + Math.abs(value) + '%'));
      text.append(stat);
    }
    if (!text.childElementCount) text.textContent = 'Không cộng chỉ số';
  }
  else if (typeof say === 'string') text.textContent = say;
  else {
    if (say.loi) text.classList.add('err');
    if (say.ten) text.append(mk('b', say.xem ? 'xem' : '', say.ten));
    if (say.gia) text.append(mk('span', 'wd-cost', say.gia));
    if (say.phu) text.append(mk('span', 'wd-phu', say.phu));
  }
  bar.replaceChildren(text, ...buttons.filter(Boolean));
}

// Tích "Hiện mũ": bỏ tích thì nhân vật để đầu như thường, mũ vẫn là đồ đang mang nên giữ chỉ số.
export function tichMu(mu) {
  const b = btn('', mu.doi, 'wd-tich wd-mu'), chu = mk('span'); b.dataset.f = 'hien-mu'; b.setAttribute('role', 'checkbox'); b.setAttribute('aria-checked', String(mu.on()));
  b.innerHTML = '<i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.6 4.6L19 7.5"/></svg></i>'; chu.append(mk('b', '', 'Hiện mũ'), mk('small', '', 'Bỏ tích thì ẩn mũ, vẫn giữ chỉ số')); b.append(chu); return b;
}

// Ô chọn lọc. Đang lọc thì có viền chanh.
export function pickBox(f, label, options, value, set) {
  const e = mk('select', value === 'all' ? '' : 'set'); e.dataset.f = f; e.setAttribute('aria-label', label);
  for (const [k, n] of options) e.append(new Option(n, k, false, k === value));
  e.onchange = () => set(e.value); return e;
}

// Thẻ món: hình, tên, dòng phụ (phu: chỉ số cộng thêm, thuong: lời thường), trạng thái. cls: on (đang dùng), trying (đang xem), off (chưa có).
// Bấm một lần hay kích đúp vào thẻ đều đổi đúng một lượt: chưa mặc thì mặc, đang mặc thì gỡ.
// thao: cách gỡ của món mà bấm một lần không gỡ (vợt, bóng, Bộ Basic), chỉ chạy khi kích đúp lúc món đang mặc.
const kichDup = taoKichDup('.wd-grid');
export function card({ f, id, cls, art, name, phu, thuong, state, onclick, thao }) {
  const on = /\bon\b/.test(cls || '');
  const b = btn('', e => { const d = kichDup(e, f, on); if (!d) onclick(e); else if (d.on) thao?.(); }, cls); b.dataset.f = f; if (id) b.dataset.id = id;
  b.setAttribute('aria-pressed', String(/\bon\b/.test(cls || '')));
  b.append(art, name); if (phu || thuong) b.append(mk('em', phu ? 'wd-so' : 'wd-so thuong', phu || thuong));
  if (state != null) b.append(typeof state === 'string' ? mk('small', '', state) : state);
  return b;
}
export function itemArt(id, nguoi) { const a = mk('span', 'wd-art'); paintItem(a, id, nguoi); return a; }
export const oArt = (id, nguoi) => imgArt(hinhMon(id, nguoi)); // hình trong ô bên nhân vật
export function imgArt(src) { const a = mk('span', 'wd-art hinh'), i = mk('img'); i.src = src; i.alt = ''; i.draggable = false; a.append(i); return a; }

// Hai hàng ô đồ hai bên nhân vật (Trung 23/12: giữ như cũ, theo ảnh và nền mới). Mỗi hàng bốn ô.
// o = { ten, mon, art, f, chon: đang lọc loại này, xem: đang thử, bam, thao }. Không có art là ô trống.
// Kích đúp ô (hoặc phím Delete) để tháo món đang mang (Trung 25/12). Lần bấm đầu đã vẽ lại hàng ô nên không dùng được dblclick của trình duyệt: tự đo hai lần bấm vào cùng một ô.
const KICH_DUP = 400;
let bamTruoc = { f: '', luc: -1e4 };
// Bấm chỗ khác xen giữa thì hai lần bấm vào ô không còn là kích đúp.
globalThis.document?.addEventListener?.('click', e => { if (!e.target.closest?.('.lk-o')) bamTruoc = { f: '', luc: -1e4 }; }, true);
export function fillSlots(hero, list) {
  let cot = hero.querySelectorAll('.lk-o');
  if (cot.length < 2) { cot.forEach(e => e.remove()); cot = ['trai', 'phai'].map(k => { const e = mk('div', 'lk-o ' + k); e.setAttribute('role', 'group'); e.setAttribute('aria-label', k === 'trai' ? 'Đồ đang dùng, hàng trái' : 'Đồ đang dùng, hàng phải'); hero.append(e); return e; }); }
  const nut = o => {
    const bam = e => {
      const dup = o.thao && bamTruoc.f === o.f && e.timeStamp - bamTruoc.luc <= KICH_DUP;
      bamTruoc = dup ? { f: '', luc: -1e4 } : { f: o.f, luc: e.timeStamp };
      (dup ? o.thao : o.bam)();
    };
    const b = btn('', bam, [o.art ? '' : 'trong', o.xem && 'trying', o.chon && 'chon'].filter(Boolean).join(' '));
    b.dataset.f = 'o-' + o.f; b.title = o.mon ? o.ten + ': ' + o.mon : o.ten; b.setAttribute('aria-label', o.ten + ': ' + (o.mon || 'chưa chọn') + (o.thao ? ', kích đúp để tháo' : ''));
    if (o.thao) { b.title += ' (kích đúp để tháo)'; b.onkeydown = e => { if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); o.thao(); } }; }
    // Ô trống mới có dấu cộng và chữ. Đang mang thì món đồ chiếm trọn ô, mọi ô chung một màu nền (Trung 25/12/2026).
    b.append(...o.art ? [o.art] : [mk('span', 'wd-art cong'), mk('span', 'ten', o.ten)]); return b;
  };
  const giu = hero.contains(document.activeElement) && document.activeElement.dataset.f;
  [...cot].forEach((c, i) => c.replaceChildren(...list.slice(i * 4, i * 4 + 4).map(nut)));
  if (giu && giu.startsWith('o-')) hero.querySelector(`[data-f="${giu}"]`)?.focus({ preventScroll: true });
}
