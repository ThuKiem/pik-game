// Vệt sáng chạy dọc họa tiết của ba bộ World Tour hiếm nhất, chỉ ở sảnh và Tủ đồ (kế hoạch vật phẩm đặc biệt, 24/12/2026).
// Cứ vài giây một vệt sáng mờ đi từ gấu lên vai rồi nghỉ. Chỉ họa tiết sáng lên, vải và người giữ nguyên. Máy bật giảm chuyển động thì không có.
// Không thêm hình: mặt nạ họa tiết tính từ tranh bộ đồ (full/bo) và tranh vừa vẽ, nên chỗ bị vợt, tay, băng tay che thì không sáng.
import { thuMuc } from './portrait-mu.mjs';
const BO = {
  // mau: màu vệt sáng. hoa(r,g,b): độ thuộc họa tiết từ 0 tới 1, tách theo màu vải của từng bộ.
  'ao-phuong-hoang': { mau: '#ffe2bd', hoa: (r, g, b) => Math.max((g - 78) / 40 * (r > 150), (Math.min(r, g + 45, b + 45) - 104) / 34 * (r < 175 && r - g < 62)) },
  'ao-song-kiem': { mau: '#8fc0e4', hoa: (r, g, b) => Math.max((b - r - 6) / 26 * (b > 118), (g - Math.max(r, b) - 3) / 16, (Math.min(r, g, b) - 84) / 30 * (b - r > 10)) },
  'ao-legend': { mau: '#fff3c9', hoa: (r, g, b) => Math.max((r - b - 26) / 34, (Math.min(r, g, b) - 88) / 34) }
};
export const coSang = id => Object.hasOwn(BO, id || '');
const nho = new Map(), tai = src => new Promise((x, l) => { const i = new Image(); i.onload = () => x(i); i.onerror = l; i.src = src; });

/** Mặt nạ họa tiết của tranh vừa vẽ, trả về địa chỉ ảnh. ve: canvas do portrait-205.mjs vẽ xong. rong: bề ngang cần lấy. */
export async function matNa(ve, key, bo, rong = ve.width) {
  const cao = ve.height, that = ve.getContext('2d').getImageData(0, 0, rong, cao).data; // chép ngay, canvas có thể được vẽ lại lúc đang chờ
  const goc = await tai(thuMuc(key) + 'bo/' + key + '-' + bo + '.webp'), c = document.createElement('canvas'); c.width = rong; c.height = cao;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(goc, 0, 0);
  const anh = g.getImageData(0, 0, rong, cao), p = anh.data, hoa = BO[bo].hoa; let bam = 7;
  for (let i = 0; i < p.length; i += 4) {
    const a = p[i + 3]; let v = 0;
    if (a > 200) {
      const lech = Math.abs(p[i] - that[i]) + Math.abs(p[i + 1] - that[i + 1]) + Math.abs(p[i + 2] - that[i + 2]);
      if (lech < 36) v = Math.min(1, Math.max(0, hoa(p[i], p[i + 1], p[i + 2])));
    }
    p[i] = p[i + 1] = p[i + 2] = 255; p[i + 3] = v * 255; if (!(i & 1023)) bam = Math.imul(bam ^ p[i + 3], 16777619);
  }
  const ma = [key, bo, rong, bam].join(); if (nho.has(ma)) return nho.get(ma);
  g.putImageData(anh, 0, 0); const u = URL.createObjectURL(await new Promise(x => c.toBlob(x))); nho.set(ma, u);
  if (nho.size > 8) { const [cu, x] = nho.entries().next().value; nho.delete(cu); setTimeout(() => URL.revokeObjectURL(x), 5000); }
  return u;
}

const lop = new WeakMap(); // tranh -> { e, xem }
/** Đặt lớp sáng đè đúng lên tranh el (img hoặc canvas). url trống thì gỡ. */
export function datSang(el, url, bo) {
  let l = lop.get(el);
  if (!url) { if (l) { l.xem.disconnect(); l.e.remove(); lop.delete(el); } return; }
  if (!l) {
    const e = document.createElement('span'); e.className = 'ao-sang'; e.setAttribute('aria-hidden', 'true'); e.append(document.createElement('i')); el.after(e);
    const khop = () => { const c = getComputedStyle(el); Object.assign(e.style, { left: el.offsetLeft + 'px', top: el.offsetTop + 'px', width: el.offsetWidth + 'px', height: el.offsetHeight + 'px', translate: c.translate, maskPosition: c.objectPosition, webkitMaskPosition: c.objectPosition }); };
    l = { e, khop, xem: new ResizeObserver(khop) }; l.xem.observe(el); lop.set(el, l);
  }
  l.khop(); l.e.style.setProperty('--sang', BO[bo].mau); l.e.style.maskImage = l.e.style.webkitMaskImage = 'url("' + url + '")';
}
