// Mũ trên tranh nhân vật. Mỗi người có một ảnh gốc đội mũ kiểu riêng (Hân là hai nơ ở bím tóc, Lynh là băng trán nằm trong tóc, Camille là chiếc nơ trên cổ, Serene và Luiza là băng đô, Marcus là băng trán), vải trơn (full/mu/<mã>.webp, dựng bằng scripts/tu-do/dung-mu.py).
// Món mũ đang trang bị quyết định màu vải, màu viền và hình trên mũ, nên mẫu mũ mới chỉ cần thêm một dòng ở MU và một hình items/mu/<mã>.webp.
import { nha } from './nhan-vat.mjs';

export const MU = {
  'mu-vo-dich': { vai: '#2d3950', vien: '#f1ece2' },
  'mu-canh-mai': { vai: '#c4623f', vien: '#f3e0bb' },
  // Băng đầu: bảy người có mảnh đầu đeo băng vẽ sẵn (full/mu/<mã>-nui.webp, dung-bang-nui.py), không nhuộm. Lynh lẩn trong tóc, Camille là nơ cổ nên nhuộm như mũ khác.
  'mu-suong-nui': { vai: '#4f6f8c', vien: '#a9c1d3', bang: 'nui' },
  'mu-muc': { vai: '#f6f3ea', vien: '#3a3a3c' }, // bộ dự phòng
};
// Mũ Basic: ai cũng có sẵn, mỗi người một màu theo áo Bộ Basic của mình (mu-basic-<nhân vật>), chung một hình bóng thêu.
// Không dùng vải trắng hay gần trắng: trên Lynh mũ thành băng trán, trông như khăn tang (Trung 25/12/2026).
const BASIC = { moon: ['#e3a72b', '#a8452a'], lan: ['#6a409f', '#ff8b7d'], lyn: ['#69bfa1', '#e9f3df'], truu: ['#93303f', '#f0dfcf'], kens: ['#2d6db4', '#dbe8f3'], minh: ['#67883f', '#ecefd6'], su: ['#e9742a', '#ffe3bd'], mrpick: ['#16695f', '#cfe9df'], ian: ['#2c3656', '#aebbd8'], camille: ['#4f2466', '#efe4cc'],
 serene: ['#b32a40', '#f3dcc4'], ren: ['#3c3a74', '#ef7350'], marcus: ['#e3a028', '#33302b'], luiza: ['#e6539a', '#c9f0dc'] };
for (const [k, [vai, vien]] of Object.entries(BASIC)) MU['mu-basic-' + k] = { vai, vien, hinh: 'mu-basic' };
/** Tệp hình trên mũ của một món. */
export const hinhMu = id => 'items/mu/' + (MU[id]?.hinh || id) + '.webp';
// Góc trái trên của mảnh trên tranh, rồi khung vàng đo được trên ảnh mẫu (trái, trên, phải, dưới trong mảnh).
const DAT = {
 moon: [277, 51, 46.0, 13.0, 115.0, 28.0],
 lyn: [252, 0, 13.5, 107.0, 254.2, 126.0],
 ian: [258, 86, 6.7, 15.7, 11.8, 25.3],
 truu: [280, 2, 39.0, 30.5, 107.0, 53.0],
 kens: [238, 2, 50.5, 41.5, 134.5, 69.5],
 minh: [263, 10, 36.5, 25.0, 104.5, 47.5],
 su: [217, 2, 110.5, 47.5, 229.5, 76.5],
 lan: [275, 44, 74.0, 11.5, 83.0, 19.5],
 mrpick: [221, 5, 30.5, 31.5, 114.5, 47.5],
 camille: [410, 274, 0, 0, 154, 190],
 serene: [410, 67, 3, 4, 205, 82],
 ren: [342, 10, 16, 14, 244, 142],
 marcus: [395, 65, 18, 18, 176, 85],
 luiza: [403, 69, 4, 4, 195, 127]
};
const DAT_BANG = { nui: { moon: [272, 5], lan: [274, 8], lyn: [247, 7], truu: [279, 0], kens: [240, 5], minh: [261, 8], su: [219, 36] } };
/** Mảnh băng đầu vẽ sẵn của người này, không có thì null. */
export const bangCua = (id, key) => { const b = MU[id]?.bang; return b && DAT_BANG[b][key] ? b : null; };
// Chỗ đặt hình trong mảnh: tâm x, y, bề rộng, độ nghiêng (độ), độ võng xuống ở hai đầu, bề cao nhiều nhất (nếu chỗ hẹp); có thể nhiều chỗ.
export const HINH = {
 moon: [82, 20, 80, 6, 4],
 lyn: [[18, 121, 30, -68, 0], [250, 113, 32, 62, 0]],
 ian: [26, 20, 52, -4, 2],
 truu: [73, 41, 79, 3, 4],
 kens: [93, 54, 97, 1, 4],
 minh: [70, 35, 78, 3, 4],
 su: [172, 52, 134, 1, 7],
 lan: [80, 32.5, 47, 1, 2],
 mrpick: [73, 38, 92, 0, 5],
 camille: [[85.5, 131, 98, 97, 0, 17], [123.7, 107, 72, 81.5, 0, 13]],
 serene: [92, 24, 92, 0, 2, 22],
 ren: [116, 56, 104, -5, 5, 36],
 marcus: [112, 37, 92, 3, 3, 23],
 luiza: [96, 17.5, 74, 2, 3, 17],
};
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
/** Mũ Basic đổi màu theo nhân vật đang đội. Nơ Basic của Camille chính là nơ trắng có sẵn trong tranh sảnh (Trung 27/12/2026): trả '' để tranh và trận giữ nguyên hình gốc, không phủ gì lên. */
export const maMu = (id, key) => id !== 'mu-basic' ? id : key === 'camille' ? '' : 'mu-basic-' + key;
export const coMu = id => Object.hasOwn(MU, id || '');
// Tranh của nhân vật ẩn nằm riêng ở an/ để không vào danh sách tải trước (docs/nhan-vat-an.md).
export const thuMuc = key => nha(key) + 'full/';
export const anhMu = (id, key) => { const b = bangCua(id, key), p = thuMuc(key) + 'mu/' + key + (b ? '-' + b : ''); return [p + '.webp', p + '-m.png', hinhMu(id)]; };
/** Nhuộm mảnh mũ trơn theo món: trả về khung vẽ đã nhuộm và khung chỉ có vùng vải (để cắt hình). mat: mặt nạ (đỏ vải, lục viền). */
export function nhuomVai(goc, mat, id) {
  const m = MU[id], w = goc.naturalWidth, h = goc.naturalHeight, tao = () => { const o = document.createElement('canvas'); o.width = w; o.height = h; return o; }, o = tao(), k = tao(), g = o.getContext('2d', { willReadFrequently: true });
  g.drawImage(mat, 0, 0); const M = g.getImageData(0, 0, w, h).data, che = new ImageData(w, h); g.clearRect(0, 0, w, h); g.drawImage(goc, 0, 0); const P = g.getImageData(0, 0, w, h), p = P.data, vai = rgb(m.vai), vien = rgb(m.vien);
  for (let i = 0; i < p.length; i += 4) {
    che.data[i + 3] = M[i]; const f = M[i] / 255, v = M[i + 1] / 255; if (f + v < .01) continue;
    const s = Math.min(1.12, (p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11) / 238), t = Math.pow(s, 1.25);
    for (let q = 0; q < 3; q++) p[i + q] = p[i + q] * Math.max(0, 1 - f - v) + vai[q] * t * f + vien[q] * Math.min(1, s * 1.04) * v;
  }
  g.putImageData(P, 0, 0); k.getContext('2d').putImageData(che, 0, 0); return { o, che: k, M };
}
// Hình trên mũ, uốn theo vòm, cắt trong vùng vải che.
function veHinh(g, key, hinh, che, w, h) {
  for (const [cx, cy, dai, nghieng, vong, tran = 999] of Array.isArray(HINH[key][0]) ? HINH[key] : [HINH[key]]) {
    const ti = hinh.naturalHeight / hinh.naturalWidth, rong = Math.min(dai, tran / ti), l = document.createElement('canvas'), q = l.getContext('2d'), cao = rong * ti, N = Math.ceil(rong * 2), a = nghieng * Math.PI / 180;
    l.width = w; l.height = h; q.imageSmoothingQuality = 'high'; q.translate(cx, cy); q.rotate(a);
    // từng dải dọc hẹp, hai đầu võng xuống
    for (let i = 0; i < N; i++) { const u = (i + .5) / N * 2 - 1; q.drawImage(hinh, i / N * hinh.naturalWidth, 0, hinh.naturalWidth / N, hinh.naturalHeight, -rong / 2 + i * rong / N, -cao / 2 + vong * (u * u - .4), rong / N + .35, cao); }
    q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'destination-in'; q.drawImage(che, 0, 0);
    g.drawImage(l, 0, 0);
  }
}
/** Vẽ mũ lên tranh. goc: mảnh mũ trơn, mat: mặt nạ (đỏ vải, lục viền, lam chỗ xoá), hinh: hình trên mũ. */
export function veMu(c, key, id, goc, mat, hinh) {
  const b = bangCua(id, key), [x0, y0] = b ? DAT_BANG[b][key] : DAT[key], w = goc.naturalWidth, h = goc.naturalHeight, { o, che, M } = nhuomVai(goc, mat, id), g = o.getContext('2d'), xoa = new ImageData(w, h), z = document.createElement('canvas');
  for (let i = 0; i < M.length; i += 4) xoa.data[i + 3] = M[i + 2];
  z.width = w; z.height = h; z.getContext('2d').putImageData(xoa, 0, 0); c.save(); c.globalCompositeOperation = 'destination-out'; c.drawImage(z, x0, y0); c.restore();
  if (hinh && !b) veHinh(g, key, hinh, che, w, h);
  // cộng thẳng vào chỗ vừa xoá: mép mờ của hai mặt nạ bù nhau, không để lại vết trong suốt
  c.save(); c.globalCompositeOperation = 'lighter'; c.drawImage(o, x0, y0); c.restore(); return che;
}
/** Kính gài trên mũ (Lan): mảnh kính có kèm phần vải mũ trắng quanh kính, nhuộm phần đó theo món mũ rồi vẽ, xong đặt lại hình trên mũ ở chỗ kính không che.
 * manh, vai: [ảnh, x, y, rộng, cao, đặt x, đặt y]; che: vùng vải mũ do veMu trả về. */
export function veKinhMu(c, key, id, manh, vai, hinh, che) {
  const [anh, x, y, w, h, dx, dy] = manh, [, vx, vy, vw, vh, vdx, vdy] = vai, tao = (a, b) => { const o = document.createElement('canvas'); o.width = a; o.height = b; return o; }, o = tao(w, h), k = tao(w, h), g = o.getContext('2d', { willReadFrequently: true }), q = k.getContext('2d', { willReadFrequently: true });
  g.drawImage(anh, x, y, w, h, 0, 0, w, h); q.drawImage(anh, vx, vy, vw, vh, vdx - dx, vdy - dy, vw, vh); const P = g.getImageData(0, 0, w, h), p = P.data, M = q.getImageData(0, 0, w, h).data, mau = rgb(MU[id].vai);
  for (let i = 0; i < p.length; i += 4) { const f = M[i + 3] / 255; if (f < .01 || !p[i + 3]) continue; const t = Math.pow(Math.min(1.12, (p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11) / 238), 1.25); for (let j = 0; j < 3; j++) p[i + j] = p[i + j] * (1 - f) + mau[j] * t * f; }
  g.putImageData(P, 0, 0); c.drawImage(o, dx, dy); if (!hinh) return;
  const [x0, y0] = DAT[key], L = tao(che.width, che.height), l = L.getContext('2d'), H = tao(che.width, che.height); l.drawImage(che, 0, 0); l.globalCompositeOperation = 'destination-out'; l.drawImage(anh, x, y, w, h, dx - x0, dy - y0, w, h); l.globalCompositeOperation = 'lighter'; l.drawImage(anh, vx, vy, vw, vh, vdx - x0, vdy - y0, vw, vh);
  veHinh(H.getContext('2d'), key, hinh, L, che.width, che.height); c.drawImage(H, x0, y0);
}
