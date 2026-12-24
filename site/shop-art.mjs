// Ảnh vẽ gốc của từng món, cắt từ 3 bảng tranh trong site/shop/. Cửa hàng và Tủ đồ dùng chung.
import { catalog } from './shop-catalog.mjs';

const order = new Map(catalog.map((item, i) => [item.id, i]));
export function paintArt(e, id) {
  const n = order.get(id) ?? -1;
  if (catalog.length === 69 && n >= 0) {
    const tab = catalog[n].tab, list = catalog.filter(i => i.tab === tab), cell = list.indexOf(catalog[n]);
    e.style.backgroundImage = 'url(' + new URL('./shop/mon-' + tab + '.webp', import.meta.url).href + ')';
    e.style.backgroundSize = '400% ' + Math.ceil(list.length / 4) * 100 + '%';
    e.style.backgroundPosition = cell % 4 * 100 / 3 + '% ' + Math.floor(cell / 4) * 100 / (Math.ceil(list.length / 4) - 1) + '%';
    return true;
  }
  if (n < 0 || n > 29) return false;
  const first = n < 6, idx = first ? n : n < 18 ? n - 6 : n - 18;
  const file = first ? '02-trang-phuc' : n < 18 ? '03-vot-giay' : '04-hieu-ung';
  const x = first ? [266, 687, 1107][idx % 3] : n < 18 ? [251, 532, 813, 1094][idx % 4] : [168, 504, 840, 1176][idx % 4];
  // Căn theo cả vật phẩm và bệ. Hàng vợt thứ hai cao hơn giày cùng hàng.
  const gearY = [163, 163, 163, 163, 403, 403, 425, 425, 630, 630, 633, 647];
  const gearHeight = [232, 232, 232, 232, 228, 228, 214, 214, 210, 210, 210, 210];
  const y = first ? [202, 553][Math.floor(idx / 3)] : n < 18 ? gearY[idx] : [125, 378, 630][Math.floor(idx / 4)];
  const h = first ? 310 : n < 18 ? gearHeight[idx] : 244, w = h * 1.32;
  e.style.backgroundImage = 'url(' + new URL('./shop/' + file + '.png', import.meta.url).href + ')';
  e.style.backgroundSize = 134400 / w + '% auto';
  e.style.backgroundPosition = (x - w / 2) / (1344 - w) * 100 + '% ' + (y - h / 2) / (756 - h) * 100 + '%';
  return true;
}

// Món vốn có của Trang bị và Tủ đồ: mỗi món một hình cùng khung, cùng bệ với bảng tranh trên
// (dựng bằng scripts/tu-do/dung-hinh-trang-bi.py), nên hiện chung một kiểu với món trong danh mục.
export function paintItem(e, id) {
  e.style.backgroundImage = 'url(' + new URL('./items/' + id + '.webp', import.meta.url).href + ')';
  e.style.backgroundSize = '100% 100%';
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
