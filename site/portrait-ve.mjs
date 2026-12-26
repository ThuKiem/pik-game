// Món có tranh vẽ riêng cho từng người, đúng dáng tranh toàn thân: Bộ Cánh Mai (scripts/tu-do/tach-mon-mai.py).
// Mỗi mảnh: chỗ cắt trong full/ve/<mã>-mai.webp (x, y, rộng, cao), chỗ đặt trên tranh (x, y), rồi góc của mặt nạ xoá cùng cỡ.
const mai = {
 "ian": {"kinh-canh-mai": [57, 650, 151, 63, 241, 114, 210, 650], "bang-canh-mai": [943, 456, 55, 67, 439, 534, 0, 650], "bo-tet": [0, 0, 299, 454, 165, 225, 301, 0], "vo-canh-mai": [602, 0, 261, 192, 222, 983, 0, 456], "giay-canh-mai": [263, 456, 338, 141, 161, 1055, 603, 456]},
 "truu": {"kinh-canh-mai": [480, 814, 126, 44, 293, 93, 608, 814], "bang-canh-mai": [324, 814, 76, 73, 459, 536, 402, 814], "bo-tet": [0, 0, 338, 581, 205, 191, 340, 0], "vo-canh-mai": [680, 0, 259, 229, 262, 969, 0, 583], "giay-canh-mai": [261, 583, 370, 152, 176, 1047, 633, 583], "mu-canh-mai": [0, 814, 160, 98, 275, 0, 162, 814]},
 "moon": {"kinh-canh-mai": [706, 805, 156, 59, 295, 122, 864, 805], "bang-canh-mai": [0, 805, 351, 71, 189, 538, 353, 805], "bo-tet": [0, 0, 260, 436, 231, 234, 262, 0], "vo-canh-mai": [524, 0, 257, 216, 277, 970, 0, 438], "giay-canh-mai": [0, 656, 362, 147, 207, 1053, 364, 656], "mu-canh-mai": [259, 438, 220, 150, 255, 0, 481, 438]}
};
/** Người này có tranh riêng của món này không. */
export const coVe = (id, key) => Object.hasOwn(mai, key) && Object.hasOwn(mai[key], id || '');
export const anhVe = key => 've/' + key + '-mai.webp';
/** Thế đúng phần tranh gốc bằng mảnh mới: xoá theo mặt nạ rồi cộng mảnh vào, nên mép không hở và không lòi đồ cũ. */
export function dungVe(c, key, id, anh) {
  if (!anh || !coVe(id, key)) return false;
  const [x, y, w, h, dx, dy, mx, my] = mai[key][id]; c.save();
  c.globalCompositeOperation = 'destination-out'; c.drawImage(anh, mx, my, w, h, dx, dy, w, h);
  c.globalCompositeOperation = 'lighter'; c.drawImage(anh, x, y, w, h, dx, dy, w, h); c.restore(); return true;
}
