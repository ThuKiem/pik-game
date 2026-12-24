// Hình món trong Cửa hàng và Tủ đồ: một món một tệp nền trong, không bệ (scripts/tu-do/dung-hinh-o.py), nằm giữa khung kem.
import { catalog } from './shop-catalog.mjs';
import { seasonCatalog, seasonGifts } from './do-mua.mjs';
import { tourWear } from './do-tour.mjs';

export function paintItem(e, id) {
  Object.assign(e.style, { backgroundImage: 'url(' + new URL('./items/o/' + id + '.webp', import.meta.url).href + ')',
    backgroundSize: 'contain', backgroundPosition: 'center', backgroundRepeat: 'no-repeat', backgroundOrigin: 'content-box', boxSizing: 'border-box', padding: '4% 6%' });
}
const order = new Map(catalog.map((item, i) => [item.id, i])), mua = new Set([...seasonCatalog, ...seasonGifts, ...tourWear].map(i => i.id));
export function paintArt(e, id) {
  if (mua.has(id)) { paintItem(e, id); return true; }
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
  paintItem(e, id);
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
