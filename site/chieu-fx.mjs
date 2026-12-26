// Hình bay theo bóng của bốn chiêu mới: Orchid Drop (Serene, cánh lan rơi), Second Wind (Ren, vòng gió), Titan Slam (Marcus, tia vàng và vòng chấn động), Samba Counter (Luiza, lá cọ và hoa dâm bụt).
// Chỉ là hình, không chạm vật lý, không gọi Math.random của trận. Chỉ dựng khi chiêu được tung lần đầu. Máy bật giảm chuyển động thì không vẽ.
import * as T from 'three';

const N = 44, TAU = Math.PI * 2;
// mau: màu xen kẽ; cach: quãng bay giữa hai hạt (m); doi: đời hạt (giây); co: cỡ; roi: rơi (m/s²); toa: văng ngang (m/s); no: số hạt tung ra khi bóng nảy; vong: vòng trên mặt sân [bán kính, giây]
const KIEU = {
  orchid: { hinh: 'canh', mau: ['#ffd9ea', '#ff9cc8', '#fff4fa'], cach: .15, doi: .95, co: .22, roi: .9, toa: .35, no: 12, vong: [.75, .55] },
  wind: { hinh: 'gio', mau: ['#c7d3ff', '#8fa4ff', '#ffffff'], cach: .19, doi: .65, co: .40, roi: -.15, toa: .15, no: 5, vong: [.9, .7] },
  titan: { hinh: 'tia', mau: ['#ffd25a', '#ff9a1f', '#fff3c4'], cach: .10, doi: .50, co: .21, roi: 1.6, toa: 1.2, no: 16, vong: [1.7, .6] },
  samba: { hinh: 'la', mau: ['#4fe39a', '#ff6fb5', '#b8f35a'], cach: .12, doi: .70, co: .26, roi: 1.0, toa: .8, no: 9, vong: [.8, .5] },
};
const VE = {
  canh: x => { x.beginPath(); x.moveTo(64, 120); x.bezierCurveTo(8, 92, 14, 22, 64, 8); x.bezierCurveTo(114, 22, 120, 92, 64, 120); x.fill(); x.globalCompositeOperation = 'source-atop'; x.strokeStyle = 'rgba(190,60,120,.35)'; x.lineWidth = 5; x.beginPath(); x.moveTo(64, 116); x.quadraticCurveTo(60, 70, 64, 30); x.stroke(); },
  gio: x => { x.lineCap = 'round'; for (const [r, a, w] of [[52, .2, 9], [36, 1.6, 7], [20, 3.1, 5]]) { x.lineWidth = w; x.beginPath(); x.arc(64, 64, r, a, a + 3.6); x.stroke(); } },
  tia: x => { x.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, r = i % 2 ? 12 : 60; x.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } x.fill(); },
  la: x => { x.beginPath(); x.moveTo(10, 118); x.bezierCurveTo(10, 40, 60, 10, 118, 10); x.bezierCurveTo(118, 70, 84, 118, 10, 118); x.fill(); x.globalCompositeOperation = 'destination-out'; x.lineWidth = 4; x.beginPath(); for (let i = 1; i < 5; i++) { x.moveTo(20 + i * 18, 108 - i * 18); x.lineTo(34 + i * 20, 116 - i * 8); x.moveTo(20 + i * 18, 108 - i * 18); x.lineTo(12 + i * 8, 94 - i * 20); } x.stroke(); },
};
const anh = k => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = x.strokeStyle = '#fff'; VE[k](x); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };

export function taoChieuFx(scene) {
  const calm = matchMedia('(prefers-reduced-motion:reduce)'), bo = {}; let hat = 20261226, cu = null, xuong = false, quang = 0, dem = 0;
  const r = () => { hat = hat + 0x6D2B79F5 | 0; let t = Math.imul(hat ^ hat >>> 15, 1 | hat); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const dung = k => { // mỗi chiêu một lưới riêng, dựng khi dùng tới
    const q = KIEU[k], m = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: anh(q.hinh), transparent: true, side: T.DoubleSide, depthWrite: false }), N); m.frustumCulled = false; m.renderOrder = 3; m.count = 0;
    const v = new T.Mesh(new T.RingGeometry(.80, 1, 48), new T.MeshBasicMaterial({ color: q.mau[0], transparent: true, depthWrite: false })); v.rotation.x = -Math.PI / 2; v.visible = false; v.renderOrder = 2; scene.add(m, v); return bo[k] = { q, m, v, ds: [], vt: 9 };
  };
  const them = (b, p, manh) => { const { q } = b, a = r() * TAU, s = q.toa * (manh ? 2.2 : 1) * (.5 + r()); if (b.ds.length >= N) b.ds.shift(); b.ds.push({ p: p.clone(), v: new T.Vector3(Math.cos(a) * s, (manh ? 1.1 : .25) * (.4 + r()), Math.sin(a) * s), t: 0, doi: q.doi * (.75 + .5 * r()), co: q.co * (.7 + .6 * r()), x: r() * TAU, w: (r() - .5) * 9, n: r() * TAU, mau: new T.Color(q.mau[dem++ % q.mau.length]) }); };
  const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3();
  return {
    /** k: mã chiêu đang trên đường bay, hoặc null. p: vị trí bóng. */
    buoc(k, p, dt) {
      if (calm.matches || !KIEU[k]) k = null;
      const b = k && (bo[k] || dung(k));
      if (b) {
        if (cu && cu.distanceTo(p) < 3) {
          quang += cu.distanceTo(p); while (quang > b.q.cach) { quang -= b.q.cach; them(b, p, false); }
          const len = p.y > cu.y; if (len && xuong && p.y < .5) { for (let i = 0; i < b.q.no; i++) them(b, p, true); b.v.position.set(p.x, .024, p.z); b.vt = 0; } xuong = p.y < cu.y || !len && xuong;
        }
        (cu ||= new T.Vector3()).copy(p);
      } else { cu = null; xuong = false; quang = 0; }
      for (const c of Object.values(bo)) {
        const { q, m, v, ds } = c; for (const h of ds) { h.t += dt; h.v.y -= q.roi * dt; h.v.multiplyScalar(1 - Math.min(.9, 1.6 * dt)); h.p.addScaledVector(h.v, dt); if (h.p.y < .03) { h.p.y = .03; h.v.y = 0; } h.x += h.w * dt; }
        c.ds = ds.filter(h => h.t < h.doi); m.count = c.ds.length;
        c.ds.forEach((h, i) => { const u = h.t / h.doi, s = h.co * (q.hinh === 'gio' ? .5 + 1.1 * u : 1) * Math.min(1, (1 - u) * 2.2); M.compose(h.p, Q.setFromEuler(E.set(q.hinh === 'canh' || q.hinh === 'la' ? h.n + h.x * .4 : 0, h.n, h.x)), S.setScalar(Math.max(.001, s))); m.setMatrixAt(i, M); m.setColorAt(i, h.mau); });
        if (m.count) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } m.visible = m.count > 0;
        c.vt += dt; const u = c.vt / q.vong[1]; v.visible = u < 1; if (v.visible) { v.scale.setScalar(q.vong[0] * (.15 + .85 * (1 - (1 - u) ** 2))); v.material.opacity = .85 * (1 - u); }
      }
    },
  };
}
