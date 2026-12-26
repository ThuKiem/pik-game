// Món có tranh vẽ riêng cho từng người, đúng dáng tranh toàn thân: Bộ Cánh Mai (scripts/tu-do/tach-mon-mai.py).
// Mỗi mảnh: chỗ cắt trong full/ve/<mã>-mai.webp (x, y, rộng, cao), chỗ đặt trên tranh (x, y), rồi góc của mặt nạ xoá cùng cỡ.
const mai = {
 "ian": {"kinh-canh-mai": [0, 599, 151, 63, 241, 114, 153, 599], "bang-canh-mai": [866, 456, 55, 67, 439, 534, 923, 456], "bo-tet": [0, 0, 299, 454, 165, 225, 301, 0], "vo-canh-mai": [340, 456, 261, 125, 222, 983, 603, 456], "giay-canh-mai": [602, 0, 338, 141, 161, 1055, 0, 456]},
 "truu": {"kinh-canh-mai": [738, 737, 126, 44, 293, 93, 866, 737], "bang-canh-mai": [582, 737, 76, 73, 459, 536, 660, 737], "bo-tet": [0, 0, 338, 581, 205, 191, 340, 0], "vo-canh-mai": [744, 583, 256, 118, 262, 969, 0, 737], "giay-canh-mai": [0, 583, 370, 152, 176, 1047, 372, 583], "mu-canh-mai": [258, 737, 160, 98, 275, 0, 420, 737]},
 "moon": {"kinh-canh-mai": [0, 704, 156, 59, 295, 122, 158, 704], "bang-canh-mai": [259, 587, 351, 71, 189, 538, 612, 587], "bo-tet": [0, 0, 260, 436, 231, 234, 262, 0], "vo-canh-mai": [728, 438, 257, 115, 277, 970, 0, 587], "giay-canh-mai": [0, 438, 362, 147, 207, 1053, 364, 438], "mu-canh-mai": [524, 0, 220, 150, 255, 0, 746, 0]},
 "lyn": {"kinh-canh-mai": [646, 646, 187, 69, 296, 116, 835, 646], "bang-canh-mai": [510, 646, 66, 76, 502, 539, 578, 646], "bo-tet": [0, 0, 310, 488, 236, 240, 312, 0], "vo-canh-mai": [0, 646, 253, 113, 305, 985, 255, 646], "giay-canh-mai": [624, 0, 366, 154, 222, 1046, 0, 490], "mu-canh-mai": [368, 490, 282, 132, 253, 0, 652, 490]},
 "su": {"kinh-canh-mai": [0, 977, 235, 81, 283, 185, 237, 977], "bang-canh-mai": [474, 977, 70, 77, 509, 624, 546, 977], "bo-tet": [0, 0, 324, 502, 250, 346, 326, 0], "vo-canh-mai": [382, 785, 253, 115, 290, 953, 637, 785], "giay-canh-mai": [362, 504, 380, 190, 199, 1009, 0, 785], "mu-canh-mai": [652, 0, 360, 279, 216, 0, 0, 504]},
 "kens": {"kinh-canh-mai": [841, 753, 151, 62, 269, 109, 0, 897], "bang-canh-mai": [691, 753, 73, 68, 446, 568, 766, 753], "bo-tet": [0, 0, 342, 602, 190, 200, 344, 0], "vo-canh-mai": [203, 753, 242, 116, 248, 988, 447, 753], "giay-canh-mai": [0, 604, 357, 147, 167, 1053, 359, 604], "mu-canh-mai": [718, 604, 201, 142, 239, 0, 0, 753]},
 "minh": {"kinh-canh-mai": [0, 898, 140, 49, 273, 88, 142, 898], "bang-canh-mai": [832, 780, 66, 66, 475, 541, 900, 780], "bo-tet": [0, 0, 364, 620, 178, 191, 366, 0], "vo-canh-mai": [0, 780, 263, 116, 240, 1040, 265, 780], "giay-canh-mai": [0, 622, 392, 156, 134, 1110, 394, 622], "mu-canh-mai": [530, 780, 149, 96, 260, 8, 681, 780]},
 "lan": {"kinh-canh-mai": [498, 662, 156, 71, 289, 28, 656, 662], "bang-canh-mai": [0, 772, 371, 67, 173, 562, 373, 772], "bo-tet": [0, 0, 291, 502, 214, 229, 293, 0], "vo-canh-mai": [0, 662, 247, 108, 288, 1059, 249, 662], "giay-canh-mai": [586, 0, 374, 156, 186, 1117, 0, 504], "mu-canh-mai": [376, 504, 206, 110, 275, 24, 584, 504]},
 "camille": {"mu-canh-mai": [0, 810, 179, 216, 400, 251, 181, 810], "mu-canh-mai-rieng": [167, 1028, 155, 188, 406, 254, 324, 1028], "mu-canh-mai-va": [764, 810, 165, 202, 405, 268, 0, 1028], "kinh-canh-mai": [675, 1028, 162, 65, 383, 136, 839, 1028], "bo-tet": [0, 0, 461, 808, 228, 246, 463, 0], "vo-canh-mai": [481, 1028, 95, 124, 422, 1522, 578, 1028], "giay-canh-mai": [362, 810, 199, 211, 336, 1581, 563, 810]}
};
/** Người này có tranh riêng của món này không. */
export const coVe = (id, key) => Object.hasOwn(mai, key) && Object.hasOwn(mai[key], id || '');
export const anhVe = key => 've/' + key + '-mai.webp';
/** Thế đúng phần tranh gốc bằng mảnh mới: xoá theo mặt nạ rồi cộng mảnh vào, nên mép không hở và không lòi đồ cũ. */
export function dungVe(c, key, id, anh, bo) {
  if (!anh || !coVe(id, key)) return false;
  if (coVe(id + '-rieng', key) && !coVe(bo, key)) { vaVai(c, mai[key][id + '-va'], anh); id += '-rieng'; }
  const [x, y, w, h, dx, dy, mx, my] = mai[key][id]; c.save();
  c.globalCompositeOperation = 'destination-out'; c.drawImage(anh, mx, my, w, h, dx, dy, w, h);
  c.globalCompositeOperation = 'lighter'; c.drawImage(anh, x, y, w, h, dx, dy, w, h); c.restore(); return true;
}
// Camille: khăn thay cho chiếc nơ vẽ sẵn trên áo. Khoét chỗ nơ rồi loang màu vải quanh đó vào, từ gần ra xa; khăn đè lên sau.
function vaVai(c, [x, y, w, h, dx, dy, mx, my], anh) {
  const L = 24, W = w + L * 2, H = h + L * 2, tao = (a, b) => { const o = document.createElement('canvas'); o.width = a; o.height = b; const g = o.getContext('2d'); g.imageSmoothingQuality = 'high'; return [o, g]; };
  const [o, g] = tao(W, H), [m, q] = tao(W, H), [n, p] = tao(W, H); q.drawImage(anh, mx, my, w, h, L, L, w, h);
  g.drawImage(c.canvas, dx - L, dy - L, W, H, 0, 0, W, H); p.drawImage(anh, x, y, w, h, L, L, w, h);
  g.globalCompositeOperation = 'destination-out'; g.drawImage(m, 0, 0); g.globalCompositeOperation = 'destination-over';
  for (const k of [2, 3, 5, 8, 12, 18, 26, 40]) { const [t, z] = tao(Math.ceil(W / k), Math.ceil(H / k)); z.drawImage(o, 0, 0, t.width, t.height); for (let i = 0; i < 4; i++) g.drawImage(t, 0, 0, W, H); }
  // chỉ lấy phần vá nằm trên người; quai nơ chìa ra ngoài vai thì xoá hẳn
  g.globalCompositeOperation = 'destination-in'; g.drawImage(n, 0, 0);
  c.save(); c.globalCompositeOperation = 'destination-out'; c.drawImage(m, dx - L, dy - L); c.globalCompositeOperation = 'lighter'; c.drawImage(o, dx - L, dy - L); c.restore();
}
