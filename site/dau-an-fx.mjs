// Hiệu ứng riêng của vợt đặc biệt (kế hoạch 24/12/2026, đợt 4). Chỉ được tải khi công tắc Dấu ấn mở (dau-an.mjs).
// Ba lúc: Dấu ấn đang bật thì viền vợt sáng; ghi điểm; thắng trận. Màu lấy từ chính cây vợt, ít hạt, tan trong hơn một giây, không che bóng, không chạm vật lý.
// Máy bật giảm chuyển động thì chỉ còn viền vợt sáng, không có hạt rơi hay vòng lan.
import * as T from 'three';
import { vienVot } from './cosmetics-3d.mjs';

// hat: hạt rơi quanh người khi ghi điểm (dang: bui bụi, la hoa lá, long lông vũ). vong: vòng lan dưới chân khi ghi điểm. tam: tám đốm sáng lần lượt khi thắng trận.
export const HIEU_UNG = {
  'vot-vang': { dang: 'bui', hat: ['#d9b45c', '#efdca6'] },
  'vot-bon-mua': { dang: 'la', hat: ['#eab3b5', '#8fa77c', '#d39a52', '#b3cad8'] },
  'vot-phuong-hoang': { dang: 'long', hat: ['#c0694f', '#d7a19c'] },
  'vot-su-tu-bien': { vong: '#a9d8c8' },
  'vot-trang-luoi': { vong: '#eef2f5' },
  'vot-legend': { tam: '#d3ad63' },
};
const CO = { bui: [.028, .028, 16], la: [.05, .034, 11], long: [.105, .026, 8] }, SONG = 1.5, VONG = .8, TAM = 2.4;

export function taoHieuUng(scene) {
  const calm = matchMedia('(prefers-reduced-motion:reduce)'), nhom = new T.Group(), hinh = new T.CircleGeometry(1, 14), vanh = new T.RingGeometry(.93, 1, 48);
  nhom.renderOrder = 3; scene.add(nhom); let ds = [], vien = null, sang = 0, dich = 0;
  const vat = (g, mau, mo = .92) => { const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: mau, transparent: true, opacity: mo, side: T.DoubleSide, depthWrite: false })); nhom.add(m); return m; };
  const bo = o => { nhom.remove(o.m); o.m.material.dispose(); };
  // Số giả ngẫu nhiên riêng: không lấy Math.random của trận đấu.
  let hat = 7; const so = () => (hat = hat * 16807 % 2147483647) / 2147483647;
  return {
    /** Dấu ấn đang bật hay không: viền vợt sáng lên từ từ. */
    bat(id, on) { if (vien && vien !== id) vienVot(vien, 0); vien = id; dich = on ? 1 : 0; },
    /** p: chân người chơi, cao: chiều cao. */
    diem(id, p, cao) {
      const h = HIEU_UNG[id]; if (!h || calm.matches) return;
      if (h.vong) { const m = vat(vanh, h.vong, .8); m.rotation.x = -Math.PI / 2; m.position.set(p.x, .02, p.z); ds.push({ m, t: 0, song: VONG, kieu: 'vong' }); }
      if (h.hat) { const [a, b, n] = CO[h.dang]; for (let i = 0; i < n; i++) {
        const m = vat(hinh, h.hat[i % h.hat.length]), g = i / n * Math.PI * 2 + so(), r = .32 + so() * .4; m.scale.set(a * (.8 + so() * .4), b, 1); m.position.set(p.x + Math.cos(g) * r, cao * (.75 + so() * .45), p.z + Math.sin(g) * r); m.rotation.set(so() * 3, so() * 3, so() * 3);
        ds.push({ m, t: -so() * .25, song: SONG, kieu: 'roi', v: h.dang === 'bui' ? .55 : .8, lac: .25 + so() * .3, pha: so() * 6, quay: (so() - .5) * 4 });
      } }
    },
    thang(id, p, cao) {
      const h = HIEU_UNG[id]; if (!h?.tam || calm.matches) return;
      for (let i = 0; i < 8; i++) { const g = i / 8 * Math.PI * 2, m = vat(hinh, h.tam, 0); m.scale.setScalar(.045); m.position.set(p.x + Math.cos(g) * .62, cao * .62 + Math.sin(g) * .62, p.z); ds.push({ m, t: -i * .12, song: TAM, kieu: 'tam' }); }
    },
    buoc(dt, cam) {
      sang += (dich - sang) * Math.min(1, dt * 7); if (vien) vienVot(vien, sang < .01 ? 0 : sang);
      ds = ds.filter(o => {
        o.t += dt; if (o.t < 0) { o.m.visible = false; return true; } if (o.t > o.song) { bo(o); return false; }
        o.m.visible = true; const k = o.t / o.song, M = o.m.material;
        if (o.kieu === 'vong') { o.m.scale.setScalar(.25 + 1.05 * (1 - (1 - k) ** 3)); M.opacity = .8 * (1 - k); }
        else if (o.kieu === 'tam') { o.m.quaternion.copy(cam.quaternion); M.opacity = Math.min(1, o.t * 6) * Math.min(1, (o.song - o.t) * 2); }
        else { o.m.position.y = Math.max(.02, o.m.position.y - o.v * dt * (o.m.position.y > .02 ? 1 : 0)); o.m.position.x += Math.cos(o.pha + o.t * 3.4) * o.lac * dt; o.m.rotation.x += o.quay * dt; o.m.rotation.y += o.quay * .6 * dt; M.opacity = .92 * Math.min(1, (1 - k) * 2.6); }
        return true;
      });
    },
    xoa() { ds.forEach(bo); ds = []; if (vien) vienVot(vien, 0); vien = null; sang = dich = 0; },
    dem: () => ds.length,
  };
}
