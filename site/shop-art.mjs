// Hình món trong Cửa hàng và Tủ đồ: một món một tệp nền trong, không bệ (scripts/tu-do/dung-hinh-o.py), nằm giữa khung kem.
import { catalog } from './shop-catalog.mjs';
import { seasonCatalog, seasonGifts } from './do-mua.mjs';
import { tourWear } from './do-tour.mjs';

// Mọi bộ quần áo đang bày, trừ Bộ Basic, có hai hình: <mã>.webp là bản nam (áo, quần short), <mã>-nu.webp là bản nữ (áo, váy).
// Chỗ hiện không gắn với nhân vật nào (Bộ sưu tập, Thẻ tay vợt) dùng bản nam. Thêm nhân vật nữ thì thêm mã vào nhanVatNu.
export const nhanVatNu = new Set(['moon', 'lyn', 'ian', 'lan', 'camille', 'serene', 'luiza']);
export const haiHinh = new Set([...[...seasonCatalog, ...tourWear].filter(i => i.group === 'Trang phục').map(i => i.id),
  'vo-canh-mai', // vớ Cánh Mai: nam cổ trơn, nữ có viền ren
  'kinh-canh-mai', // Kính Cánh Mai: nam chữ nhật bo góc, nữ dáng cánh mai
  'bo-san-co-co-dien', 'bo-neon-dem', 'bo-pho-den-long', 'bo-cipu', 'bo-retro-80', 'bo-mua-nhiet-doi']);
/** Đường dẫn hình món. nguoi: mã nhân vật đang mặc hoặc đang thử, bỏ trống là bản nam. */
// Bộ Cánh Mai: áo và mũ mỗi người một kiểu, nên hình trong ô cũng theo người đang chọn: <mã>-<nhân vật>.webp (scripts/tu-do/dung-do-canh-mai.py).
export const moiNguoi = new Set(['bo-tet', 'mu-canh-mai']);
const chin = new Set(['moon', 'lyn', 'ian', 'lan', 'camille', 'truu', 'kens', 'minh', 'su']); // nhân vật ẩn chưa có hình riêng: nữ mượn hình của Lan, nam dùng hình chung
export const hinhMon = (id, nguoi) => 'items/o/' + id + (moiNguoi.has(id) ? chin.has(nguoi) ? '-' + nguoi : nhanVatNu.has(nguoi) ? '-lan' : '' : nhanVatNu.has(nguoi) && haiHinh.has(id) ? '-nu' : '') + '.webp';
export function paintItem(e, id, nguoi) {
  Object.assign(e.style, { backgroundImage: 'url(' + new URL('./' + hinhMon(id, nguoi), import.meta.url).href + ')',
    backgroundSize: 'contain', backgroundPosition: 'center', backgroundRepeat: 'no-repeat', backgroundOrigin: 'content-box', boxSizing: 'border-box', padding: '4% 6%' });
}
const order = new Map(catalog.map((item, i) => [item.id, i])), mua = new Set([...seasonCatalog, ...seasonGifts, ...tourWear].map(i => i.id));
export function paintArt(e, id, nguoi) {
  if (mua.has(id)) { paintItem(e, id, nguoi); return true; }
  const n = order.get(id) ?? -1;
  if (n < 0) return false;
  // Danh mục thử 69 món: hình nằm trong sáu bảng mon-<tab>.webp.
  if (catalog.length === 69) {
    const tab = catalog[n].tab, list = catalog.filter(i => i.tab === tab), cell = list.indexOf(catalog[n]);
    e.style.backgroundImage = 'url(' + new URL('./shop/mon-' + tab + '.webp', import.meta.url).href + ')';
    e.style.backgroundSize = '400% ' + Math.ceil(list.length / 4) * 100 + '%';
    e.style.backgroundPosition = cell % 4 * 100 / 3 + '% ' + Math.floor(cell / 4) * 100 / (Math.ceil(list.length / 4) - 1) + '%';
    return true;
  }
  paintItem(e, id, nguoi);
  return true;
}

// Tìm không dấu: "vot la dua" khớp "Vợt Lá dừa".
export const plain = s => String(s || '').toLowerCase().replaceAll('đ', 'd').normalize('NFD').replace(/\p{M}/gu, '').trim();

// Mũi tên, Home, End đi trong lưới thẻ theo đúng số cột đang hiện.
export function gridKeys(grid, selector = 'button') {
  grid.addEventListener('keydown', ev => {
    const all = [...grid.querySelectorAll(selector)], i = all.indexOf(ev.target.closest(selector));
    if (i < 0 || ev.altKey || ev.ctrlKey || ev.metaKey) return;
    const top = all[0].offsetTop, cols = Math.max(1, all.findIndex(b => b.offsetTop > top + 4) < 0 ? all.length : all.findIndex(b => b.offsetTop > top + 4));
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, ArrowDown: i + cols, ArrowUp: i - cols, Home: 0, End: all.length - 1 }[ev.key];
    if (to === undefined) return;
    ev.preventDefault();
    const next = all[to]; if (!next) return;
    next.focus({ preventScroll: true }); next.scrollIntoView({ block: 'nearest' });
  });
}
// Tên hiển thị chung cho Tủ đồ và Cửa hàng. Tên trong danh mục và ID giữ nguyên.
const shortNames = new Map([
  ['vot-dai-ngan-ha', 'Vợt Ngân hà'],
  ['bo-mua-nhiet-doi', 'Bộ Nhiệt đới'],
  ['bo-san-co-co-dien', 'Bộ Cổ điển'],
  ['bo-neon-dem', 'Bộ Neon'],
  ['bo-pho-den-long', 'Bộ Đèn lồng'],
]);
export const itemName = item => shortNames.get(item.id) ?? item.name;
