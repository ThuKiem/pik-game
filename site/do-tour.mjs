// Quà World Tour trong Tủ đồ (Trung duyệt kế hoạch 24/12/2026, đợt 2): món nào mặc được ở đâu, cách nhận, chỗ đặt khung ảnh.
// Danh mục, điều kiện, tiến độ vẫn do world-tour-rewards.mjs giữ; tệp này chỉ nối sang Tủ đồ, không cấp quyền, không chạm DOM.
// Hình món: site/items/o/<mã>.webp. Áo: site/full/bo và neon/vai-<mã>.webp. Vợt: site/items/<mã>.webp. Dựng bằng scripts/tu-do/do_tour.py.
import { SEASON } from './world-tour.mjs';
import { CATALOG, COMEBACK, MAU_BO } from './world-tour-rewards.mjs';
import { VOT_DB } from './vot-dac-biet.mjs';
import { lookStats } from './chi-so-do.mjs';

// Bộ vô địch: tám ô trong khung nhân vật, mỗi ô một món (mỗi chặng vô địch nhận một món). Mặc đủ thì thưởng THUONG_BO ở chi-so-do.mjs.
export const boMau = m => Object.freeze({ bo: 'ao-' + m, vot: 'vot-' + m, bong: 'bong-' + m, giay: 'giay-' + m, mu: 'mu-' + m, tay: 'bang-' + m, vo: 'vo-' + m, kinh: 'kinh-' + m });
export const BO_VO_DICH = boMau(MAU_BO);
const VO_DICH = new Set(Object.values(BO_VO_DICH));
export const laVoDich = id => VO_DICH.has(id);
/** Số món của bộ vô địch đang có tác dụng. look: đồ ngoại hình theo ô, ids: mã Vật phẩm đang mang. Có vệt bóng thì ô Bóng là của vệt bóng. */
export const demBo = (ids, look = {}) => Object.entries(BO_VO_DICH).filter(([o, id]) => o === 'bong' ? look.bong === id && !look.vet : look[o] === id || ids.includes(id)).length;
export const duBo = (ids, look) => demBo(ids, look) === VO_DICH.size;

export const NHOM = [['vd', 'Bộ vô địch'], ['bo', 'Trang phục'], ['vp', 'Vật phẩm'], ['khung', 'Khung ảnh'], ['st', 'Sưu tập']];
/** Thẻ Tủ đồ của một ô: quần áo, giày, mũ là Trang phục; vợt, bóng, băng tay, vớ, kính là Vật phẩm. Món vô địch vẫn hiện khi lọc theo thẻ của nó. */
export const nhomTheo = mac => ['bo', 'giay', 'mu'].includes(mac) ? 'bo' : ['vot', 'bong', 'tay', 'vo', 'kinh'].includes(mac) ? 'vp' : null;
const O = { outfit: 'bo', paddle: 'vot', wrist: 'tay', socks: 'vo', glasses: 'kinh', frame: 'khung', shoes: 'giay', ball: 'bong', hat: 'mu' }; // túi vợt chưa có chỗ đeo trên người: để trưng bày
const nhomCua = x => laVoDich(x.id) ? 'vd' : nhomTheo(O[x.slot]) || (x.slot === 'frame' ? 'khung' : x.slot ? 'vp' : 'st');
const giai = id => SEASON.events.find(e => e.id === id)?.name || '';
const TAM = SEASON.events.length;
// Một câu ngắn nói cách nhận.
export function cachNhan(c) {
  const e = giai(c.eventId), o = c.region === 'vn' ? 'cả 4 giải Việt Nam' : `cả ${TAM} giải`;
  switch (c.type) {
    case 'firstMatch': return `Đấu một trận ở ${e}`;
    case 'firstWin': return `Thắng một trận ở ${e}`;
    case 'reachFinal': return `Vào chung kết ${e}`;
    case 'champion': return `Vô địch ${e}`;
    case 'firstTitle': return 'Vô địch một giải bất kỳ';
    case 'firstIntlTitle': return 'Vô địch một giải quốc tế';
    case 'playAll': return `Đấu ở ${o}`;
    case 'champAll': return `Vô địch ${o}`;
    case 'pairWinAllDbl': return 'Cùng một cặp thắng ở cả 3 giải đôi';
    case 'pairChampAllDbl': return 'Cùng một cặp vô địch cả 3 giải đôi';
    case 'comeback': return c.n > 1 ? `Thắng ngược ${c.n} trận sau khi bị dẫn từ ${COMEBACK} điểm` : `Thắng ngược sau khi bị dẫn từ ${COMEBACK} điểm`;
    default: return '';
  }
}
// mac: ô mặc trong Tủ đồ (bo, vot, giay, bong, mu, tay, vo, kinh, khung), null là chỉ để trưng bày.
export const quaTour = CATALOG.map(x => Object.freeze({ id: x.id, name: x.name, nhom: nhomCua(x), mac: O[x.slot] || null, cach: cachNhan(x.condition), hiem: x.rarity === 'huyen-thoai' }));
const theo = (...m) => quaTour.filter(x => m.includes(x.mac));
// Áo, vợt, giày, bóng, mũ vào danh mục Ngoại hình (wardrobe.mjs); băng tay, vớ, kính vào Vật phẩm (ITEMS trong index.html).
const NHOM_MAC = { bo: 'Trang phục', vot: 'Vợt', giay: 'Giày', bong: 'Bóng', mu: 'Mũ' };
export const macNgoaiHinh = o => Object.hasOwn(NHOM_MAC, o);
export const tourWear = [...theo(...Object.keys(NHOM_MAC)), ...VOT_DB].map(({ id, name, mac }) => ({ id, name, group: NHOM_MAC[mac] }));
const MAU = { 'bang-co-tay-la-sau': '#6d9a66', 'bang-tran-sao-vang': '#a33b37', 'khan-ngoc-bich': '#9ccb9d', 'mu-song-bien': '#a4cbdb', 'mu-hoang-hon': '#efe3d0', 'bang-vo-dich': '#2b3850', 'vo-vo-dich': '#f1ece2', 'kinh-vo-dich': '#2b3850', 'bang-muc': '#f3efe4', 'vo-muc': '#f3efe4', 'kinh-muc': '#f3efe4' };
export const tourGear = theo('tay', 'vo', 'kinh').map(({ id, name, mac, cach }) => ({ id, t: mac, name, st: lookStats[id] || {}, how: cach, col: MAU[id], tour: 1, ...(mac === 'vo' ? { ong: 1 } : {}) }));
// Khung ảnh: tâm lỗ và bán kính lỗ trong hình (tỉ lệ theo bề rộng hình), và tỉ lệ cao trên rộng của hình.
export const KHUNG = {
  'khung-den-long': [.45, .454, .351, 270 / 271], 'khung-neon': [.543, .522, .348, 270 / 278], 'khung-anh-den': [.524, .48, .379, 270 / 273],
  'khung-song-hanh': [.494, .498, .377, 270 / 247], 'hao-quang-legend': [.5, .47, .345, 270 / 267],
};
/** Chỗ đặt hình khung quanh ảnh tròn đường kính d, ảnh có góc trên trái (x, y): trả về left, top, width, height. */
export function datKhung(id, x, y, d) {
  const k = KHUNG[id]; if (!k) return null;
  const w = d / 2 * 1.02 / k[2]; return { left: x + d / 2 - k[0] * w, top: y + d / 2 - k[1] * w, width: w, height: w * k[3] };
}
