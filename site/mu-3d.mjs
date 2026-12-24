// Mũ trong trận. Mỗi người một kiểu, giống ảnh gốc đội mũ trên tranh (portrait-mu.mjs): Moon, Lan, Minh có mũ sẵn nên chỉ tô lại đúng chiếc mũ đó;
// Lynh đeo băng trán nằm trong tóc, Hân thắt nơ ở hai bím; bốn người còn lại đội mũ dựng riêng theo đầu. Tóc nằm dưới mũ được ép vào trong, bím và đuôi tóc giữ nguyên. Tháo mũ là trả lại đúng lưới và ảnh gốc.
import * as T from 'three';
import { MU, nhuomVai } from './portrait-mu.mjs';

const V = T.Vector3, TAU = Math.PI * 2;
// Số đo theo phần chiều cao nhân vật. cz: tâm vòm theo chiều trước sau; rx, rz: bán kính; truoc, sau: cao vành ở trán và gáy; dinh: đỉnh; luoi: dài lưỡi trai; vuong: độ vuông của vòm.
// xoay: lưỡi quay sang bên (độ, 180 là đội ngược); phang: lưỡi phẳng;
const KIEU = {
  truu: { cz: -.036, rx: .060, rz: .070, truoc: .952, sau: .914, dinh: .996, vuong: 2.2, luoi: .050 },
  kens: { cz: .003, rx: .071, rz: .084, truoc: .950, sau: .908, dinh: 1.004, vuong: 3, luoi: .056, phang: 1, xoay: -14 },
  su: { cz: .010, rx: .094, rz: .107, truoc: .936, sau: .890, dinh: .998, vuong: 2.3, luoi: .058, xoay: 180, khe: '#6e4327' },
  mrpick: { cz: .016, rx: .070, rz: .083, truoc: .950, sau: .922, dinh: .992, vuong: 1.9, luoi: .018, noi: 1 },
};
// Mũ sẵn có trên lưới đầu: điểm ảnh nào là vải (theo màu gốc và chỗ của nó trên đầu), tâm và bán kính để cuộn hình, khoảng cao đặt hình.
const SAN = {
  moon: { vai: (c, y, z) => y > (z < .06 ? .872 : .900) && Math.min(...c) > 140 && Math.max(...c) - Math.min(...c) < 46, chuan: 235, cz: .016, hinh: [.951, .0145, .054, .096], luoi: [.082, .943] },
  lan: { vai: (c, y) => y > .895 && Math.min(...c) > 128 && Math.max(...c) - Math.min(...c) < 46, chuan: 235, cz: -.004, hinh: [.949, .0125, .046, .090], luoi: [.082, .945] },
  minh: { vai: (c, y, z) => y > .902 + (z + .07) * .23 && Math.max(...c) < 105 && Math.max(...c) - Math.min(...c) < 30, chuan: 62, cz: -.012, hinh: [.963, .0125, .044, .075], luoi: [.062, .952] },
};
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), dam = (h, k) => '#' + rgb(h).map(v => Math.round(v * k).toString(16).padStart(2, '0')).join('');
const taiHinh = id => { const im = new Image(); im.src = new URL('./items/mu/' + id + '.webp', import.meta.url).href; return im.decode().then(() => im); };

function khuon(K, H) {
  const k = Object.fromEntries(Object.entries(K).map(([n, v]) => [n, ['vuong', 'xoay', 'phang', 'khe', 'noi'].includes(n) ? v : v * H]));
  k.H = H; k.vanh = z => k.sau + (k.truoc - k.sau) * Math.min(1, Math.max(0, (z - k.cz + k.rz) / (2 * k.rz)));
  k.F = (x, y, z) => { const v = k.vanh(z), h = (y - v) / (k.dinh - v); return (x / k.rx) ** 2 + ((z - k.cz) / k.rz) ** 2 + Math.max(0, h) ** k.vuong; }; return k;
}
function hinhKhoi(pos, uv, idx) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }
function luoi(N, M, diem) { const pos = [], uv = [], idx = []; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const [x, y, z, u, v] = diem(i / N, j / M); pos.push(x, y, z); uv.push(u, v); } for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } return hinhKhoi(pos, uv, idx); }
// Vòm: u chạy vòng quanh đầu (0,5 là giữa trán, tăng về phía bên trái người đội), v từ vành lên đỉnh theo chiều cao.
const vom = k => luoi(44, 12, (i, j) => { const h = Math.sin(j * Math.PI / 2), r = Math.pow(Math.max(0, 1 - h ** k.vuong), .5), a = (i - .5) * TAU, x = Math.sin(a) * k.rx * r, z = k.cz + Math.cos(a) * k.rz * r, v = k.vanh(k.cz + Math.cos(a) * k.rz); return [x, v + (k.dinh - v) * h, z, i, h]; });
// Lưỡi trai: ôm theo vành, chìa ra, hơi chúc xuống (lưỡi phẳng thì không).
const luoiTrai = (k, tu = 0, den = 1, day = 0) => luoi(28, 6, (i, j) => {
  const s = i * 2 - 1, q = (k.xoay || 0) * Math.PI / 180, a = q + s * (k.noi ? 1.0 : 1.12), t = tu + (den - tu) * j, dai = k.luoi * Math.pow(Math.max(0, 1 - Math.abs(s) ** 2.6), .55), z0 = k.cz + Math.cos(a) * k.rz * 1.005, x0 = Math.sin(a) * k.rx * 1.01;
  return [x0 + Math.sin(q) * dai * t, k.vanh(z0) + k.H * (.002 - (k.phang ? .002 : .013) * t * t - (k.phang ? .001 : .010) * s * s * t) - day, z0 + Math.cos(q) * dai * t, i, t];
});

function anhVom(k, id, chinh) {
  const cv = document.createElement('canvas'), W = cv.width = 1024, C = cv.height = 256, x = cv.getContext('2d'), m = MU[id], map = new T.CanvasTexture(cv);
  x.fillStyle = m.vai; x.fillRect(0, 0, W, C); x.strokeStyle = 'rgba(8,12,24,.34)'; x.lineWidth = 3;
  if (!k.noi) for (let i = 0; i < 6; i++) { const a = i / 6 * W; x.beginPath(); x.moveTo(a, 0); x.lineTo(a, C); x.stroke(); }
  x.fillStyle = 'rgba(8,12,24,.22)'; x.fillRect(0, C - 10, W, 3);
  if (k.khe) { x.fillStyle = k.khe; x.beginPath(); x.ellipse(W / 2, C - 34, 58, 84, 0, Math.PI, TAU); x.fill(); x.fillRect(W / 2 - 58, C - 35, 116, 12); x.strokeStyle = dam(m.vai, .5); x.lineWidth = 5; x.beginPath(); x.ellipse(W / 2, C - 34, 58, 84, 0, Math.PI, TAU); x.stroke(); x.fillStyle = m.vai; x.fillRect(W / 2 - 60, C - 30, 120, 30); x.strokeRect(W / 2 - 60, C - 30, 120, 27); } // khe điều chỉnh phía sau mũ, ló tóc
  map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
  chinh.then(im => { const r = W * (k.khe ? .30 : .27), c = r * im.naturalHeight / im.naturalWidth * (k.noi ? 1.7 : 1.25), y = k.khe ? C * .30 : k.noi ? C * .55 : C * .64; x.drawImage(im, W / 2 - r * .54, y - c / 2, r, c); map.needsUpdate = true; }).catch(() => { /* giữ mũ trơn */ });
  return map;
}
/** Ép tóc nằm trên vành vào trong vòm. Lưới đầu mới dùng chung cho thân và nét viền. */
function epToc(c, k, nghi) {
  const { sk, p } = nghi.dau, g = sk.geometry.clone(), P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, bi = sk.skeleton.bones.indexOf(c.B.Head), v = new V(), H = k.H;
  for (let i = 0; i < P.count; i++) {
    const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], van = k.vanh(z), y1 = y - van; if (y1 <= 0 || k.F(x, y, z) <= .9) continue;
    const y2 = Math.max(y1, .004 * H); let a = 0, b = 1; for (let n = 0; n < 14; n++) { const s = (a + b) / 2; if (k.F(x * s, van + y2 * s, k.cz + (z - k.cz) * s) > .86) b = s; else a = s; }
    v.set(x * a, van + y2 * a, k.cz + (z - k.cz) * a).applyMatrix4(nghi.veDau); P.setXYZ(i, v.x, v.y, v.z); SI.setXYZW(i, bi, 0, 0, 0); SW.setXYZW(i, 1, 0, 0, 0);
  }
  return g;
}
function doiRieng(c, K, id, { H, grad, nghi }) {
  const k = khuon(K, H), m = MU[id], map = anhVom(k, id, taiHinh(id)), dau = c.B.Head, nhom = new T.Group(); nhom.applyMatrix4(nghi.vaoXuongDau); dau.add(nhom);
  const vai = o => new T.MeshToonMaterial({ gradientMap: grad, side: T.DoubleSide, ...o }), toi = side => new T.MeshBasicMaterial({ color: 0x26202c, side }), them = (geo, mat, bong = true) => { const o = new T.Mesh(geo, mat); o.castShadow = bong; o.frustumCulled = false; nhom.add(o); };
  const no = geo => { const q = geo.clone(), P = q.attributes.position, N = q.attributes.normal; for (let i = 0; i < P.count; i++) P.setXYZ(i, P.getX(i) + N.getX(i) * H * .0022, P.getY(i) + N.getY(i) * H * .0022, P.getZ(i) + N.getZ(i) * H * .0022); return q; };
  const v = vom(k), chia = luoiTrai; them(v, vai({ map })); them(no(v), toi(T.BackSide), false);
  them(chia(k), vai({ color: dam(m.vai, .92) })); if (!k.noi && K !== KIEU.su) them(chia(k, .9, 1.03, -H * .0012), vai({ color: m.vien })); them(chia(k, 0, 1.05, H * .0022), toi(T.DoubleSide), false);
  if (!k.noi) them(new T.SphereGeometry(H * .0065, 10, 6).translate(0, k.dinh, k.cz), vai({ color: m.vai }));
  const g0 = nghi.dau.sk.geometry, g1 = epToc(c, k, nghi), net = c.outlines[c.meshes.indexOf(nghi.dau.sk)]; nghi.dau.sk.geometry = g1; if (net) net.geometry = g1;
  return () => { nghi.dau.sk.geometry = g0; if (net) net.geometry = g0; g1.dispose(); dau.remove(nhom); nhom.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); map.dispose(); };
}
// Tô lại mũ có sẵn trên ảnh của lưới đầu: giữ sáng tối của ảnh gốc, thay màu vải, thêm viền sáng ở mép lưỡi và hình ở mặt trước.
function toSan(c, S, id, { H, nghi }) {
  const { sk, p } = nghi.dau, mats = [...[].concat(sk.userData.toon), ...[].concat(sk.userData.pbr)], goc = mats[0].map, im = goc.image, W = im.width, C = im.height, cv = document.createElement('canvas'); cv.width = W; cv.height = C;
  const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const D = x.getImageData(0, 0, W, C), d = D.data, uv = sk.geometry.attributes.uv, ix = sk.geometry.index, n = ix ? ix.count : uv.count, phu = new Uint8Array(W * C), m = MU[id], vai = rgb(m.vai), vien = rgb(m.vien), xong = new Uint8Array(W * C), diem = [], F = v => v - Math.floor(v);
  // mép ngoài của lưỡi trai theo góc nhìn từ trên xuống
  const mep = new Float32Array(180), goc4 = (px, pz) => Math.min(179, Math.max(0, Math.round(Math.atan2(px, pz - S.cz) / Math.PI * 90 + 90)));
  for (let t = 0; t < n; t += 3) {
    const q = [0, 1, 2].map(j => ix ? ix.getX(t + j) : t + j), thap = q.every(i => p[i * 3 + 1] < .87 * H);
    const X = q.map(i => F(uv.getX(i)) * W), Y = q.map(i => (goc.flipY ? 1 - F(uv.getY(i)) : F(uv.getY(i))) * C), Q = (Y[1] - Y[2]) * (X[0] - X[2]) + (X[2] - X[1]) * (Y[0] - Y[2]); if (Math.abs(Q) < 1e-6) continue; const e = 1.4 / Math.sqrt(Math.abs(Q) + 1);
    for (let y = Math.max(0, Math.floor(Math.min(...Y)) - 1); y <= Math.min(C - 1, Math.max(...Y) + 1); y++) for (let u = Math.max(0, Math.floor(Math.min(...X)) - 1); u <= Math.min(W - 1, Math.max(...X) + 1); u++) {
      const a = ((Y[1] - Y[2]) * (u + .5 - X[2]) + (X[2] - X[1]) * (y + .5 - Y[2])) / Q, b = ((Y[2] - Y[0]) * (u + .5 - X[2]) + (X[0] - X[2]) * (y + .5 - Y[2])) / Q, g = 1 - a - b, i = y * W + u; if (a < -e || b < -e || g < -e) continue; if (a > -.01 && b > -.01 && g > -.01) phu[i] = 1; if (thap || xong[i]) continue;
      const P = j => (a * p[q[0] * 3 + j] + b * p[q[1] * 3 + j] + g * p[q[2] * 3 + j]) / H, px = P(0), py = P(1), pz = P(2), col = [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]; if (!S.vai(col, py, pz)) continue; xong[i] = 1;
      const r = Math.hypot(px, pz - S.cz), k = goc4(px, pz), chia = pz > S.cz + S.luoi[0] && py < S.luoi[1] + .02; if (chia) mep[k] = Math.max(mep[k], r); diem.push([i, px, py, pz, r, k, chia, Math.min(1.12, (col[0] * .3 + col[1] * .59 + col[2] * .11) / S.chuan)]);
    }
  }
  const to = hinh => {
    let h = null, hw, hh; if (hinh) { const o = document.createElement('canvas'); hw = o.width = 520; hh = o.height = Math.round(520 * hinh.naturalHeight / hinh.naturalWidth); const y = o.getContext('2d', { willReadFrequently: true }); y.drawImage(hinh, 0, 0, hw, hh); h = y.getImageData(0, 0, hw, hh).data; }
    const [hy, cao, rong, xa] = S.hinh;
    for (const [i, px, py, pz, r, k, chia, s] of diem) {
      const dm = Math.max(mep[k], mep[Math.max(0, k - 2)], mep[Math.min(179, k + 2)]), v = chia && dm - r < .006 ? vien : vai, t = v === vien ? Math.min(1, .55 + s * .5) : S.chuan < 100 ? .72 + .3 * s : Math.pow(s, 1.25); for (let j = 0; j < 3; j++) d[i * 4 + j] = Math.min(255, v[j] * t);
      if (h && r < xa && pz > S.cz) { const u = (px + rong) / (2 * rong), w = (hy + cao - py) / (2 * cao); if (u > 0 && u < 1 && w > 0 && w < 1) { const q = (Math.floor(w * hh) * hw + Math.floor(u * hw)) * 4, al = h[q + 3] / 255; for (let j = 0; j < 3; j++) d[i * 4 + j] = d[i * 4 + j] * (1 - al) + h[q + j] * al; } }
    }
    // lan màu ra ba điểm ngoài mép mảnh ảnh, để chỗ nối các mảnh không lộ màu mũ cũ
    let bien = diem.map(q => q[0]); const da = xong.slice(); for (let v = 0; v < 3; v++) { const moi = []; for (const i of bien) for (const j of [i - 1, i + 1, i - W, i + W]) if (j >= 0 && j < W * C && !da[j] && !phu[j]) { da[j] = 1; moi.push(j); for (let k = 0; k < 3; k++) d[j * 4 + k] = d[i * 4 + k]; } bien = moi; }
    x.putImageData(D, 0, 0);
  };
  to(null); const map = new T.CanvasTexture(cv); for (const k of ['flipY', 'colorSpace', 'wrapS', 'wrapT']) map[k] = goc[k]; map.anisotropy = 4; const cu = mats.map(o => o.map); mats.forEach(o => { o.map = map; });
  taiHinh(id).then(h => { to(h); map.needsUpdate = true; }).catch(() => { /* giữ mũ trơn */ });
  return () => { mats.forEach((o, i) => { if (o.map === map) o.map = cu[i]; }); map.dispose(); };
}
function khungPhu(c, nghi, grad) { // nhóm gắn vào xương đầu, kèm hàm thêm khối và hàm gỡ
  const dau = c.B.Head, nhom = new T.Group(), map = []; nhom.applyMatrix4(nghi.vaoXuongDau); dau.add(nhom);
  return { nhom, map, vai: o => new T.MeshToonMaterial({ gradientMap: grad, side: T.DoubleSide, ...o }), toi: side => new T.MeshBasicMaterial({ color: 0x26202c, side }), them: (geo, mat, bong = true, cha = nhom) => { const o = new T.Mesh(geo, mat); o.castShadow = bong; o.frustumCulled = false; cha.add(o); return o; },
    thao: () => { dau.remove(nhom); nhom.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); map.forEach(t => t.dispose()); } };
}
function anhDai(k, id, ve) { // tấm vải dài có viền sáng hai mép, hình vẽ thêm khi tải xong
  const cv = document.createElement('canvas'), W = cv.width = 1024, C = cv.height = 64, x = cv.getContext('2d'), map = new T.CanvasTexture(cv), m = MU[id]; map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; k.map.push(map);
  x.fillStyle = m.vai; x.fillRect(0, 0, W, C); x.fillStyle = m.vien; x.fillRect(0, 2, W, 8); x.fillRect(0, C - 10, W, 8); taiHinh(id).then(im => { ve(x, im, W, C); map.needsUpdate = true; }).catch(() => { /* giữ vải trơn */ }); return map;
}
// Lynh: băng trán nằm trong tóc. Phía trước ôm sát da trán nên tóc mái phủ ra ngoài, hai bên thái dương lộ ra một đoạn rồi chui hẳn vào tóc sau.
function bangTran(c, id, { H, grad, nghi }) {
  const k = khungPhu(c, nghi, grad), map = anhDai(k, id, (x, im, W, C) => x.drawImage(im, W / 2 - 84, 13, 176, C - 26)), GOC = 2.15;
  const dai = (day, rong) => luoi(56, 2, (i, j) => { const a = (i * 2 - 1) * GOC, f = Math.max(0, Math.cos(a)), s = Math.abs(Math.sin(a)), vao = Math.max(0, Math.abs(a) - 1.62) / (GOC - 1.62), r = .0700 + .0095 * f ** 2 + .0012 * s ** 4 - .022 * vao - day, x = Math.sin(a) * r, z = .008 + Math.cos(a) * r; return [x * H, (.917 + .016 * Math.cos(a) + (j * 2 - 1) * rong) * H, z * H, i, j]; });
  k.them(dai(0, .0095), k.vai({ map })); k.them(dai(.0012, .0112), k.toi(T.DoubleSide), false); return k.thao;
}
// Hân: nơ thắt ở gốc hai bím. Lấy đúng nơ trên tranh (full/mu/lyn-no.webp: ô trái, ô phải), nhuộm theo món, in lên một mặt vải hơi cong.
// Mặt vải luôn xoay quanh trục đứng của đầu về phía máy quay và nằm phía trước bím, nên nhìn từ trước, từ sau hay từ bên đều ra đúng nơ như tranh.
const NO = { rong: 220, cao: 328, nut: [[128, 118], [110, 100]], hinh: [[76, 262, 66, -70], [160, 258, 70, 64]], ti: 1.18 / 2380 }; // điểm ảnh trong mỗi ô; ti: một điểm ảnh bằng bao nhiêu phần chiều cao người
function noBim(c, id, { H, grad, nghi }) {
  const tam = new V(), giua = new V(), len = new V(), toi = new V(), phai = new V();
  const k = khungPhu(c, nghi, grad), m = MU[id], cv = document.createElement('canvas'), W = cv.width = NO.rong * 2, C = cv.height = NO.cao, map = new T.CanvasTexture(cv); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; k.map.push(map);
  const anh = p => { const im = new Image(); im.src = new URL(p, import.meta.url).href; return im.decode().then(() => im); };
  Promise.all([anh('./full/mu/lyn-no.webp'), anh('./full/mu/lyn-no-m.png'), taiHinh(id).catch(() => null)]).then(([goc, mat, hinh]) => {
    const { o, che } = nhuomVai(goc, mat, id), l = document.createElement('canvas'), q = l.getContext('2d'); l.width = W; l.height = C;
    if (hinh) { NO.hinh.forEach(([x, y, r, g], i) => { q.save(); q.translate(x + i * NO.rong, y); q.rotate(g * Math.PI / 180); const h = r * hinh.naturalHeight / hinh.naturalWidth; q.drawImage(hinh, -r / 2, -h / 2, r, h); q.restore(); }); q.globalCompositeOperation = 'destination-in'; q.drawImage(che, 0, 0); }
    const x = cv.getContext('2d'); x.drawImage(o, 0, 0); x.drawImage(l, 0, 0); map.needsUpdate = true;
  }).catch(() => { /* không tải được nơ thì chỉ còn nút vải */ });
  for (const s of [-1, 1]) {
    k.them(new T.SphereGeometry(1, 14, 10).scale(.0115 * H, .0175 * H, .0300 * H).rotateZ(-s * .35).translate(s * .068 * H, .967 * H, -.036 * H), k.vai({ color: m.vai })); // vải quấn quanh dây buộc cũ
    for (const o of [0, 1]) { // hai hình: nơ ở bên trái và bên phải khung nhìn, mỗi lúc chỉ hiện một
      const [nx, ny] = NO.nut[o], mat = k.them(luoi(8, 12, (i, j) => { const px = i * NO.rong - nx, py = ny - (1 - j) * NO.cao, xa = Math.abs(px) / NO.rong; return [px * NO.ti * H, py * NO.ti * H, (.008 * Math.exp(-(px * px + py * py) / 5200) - .014 * xa * xa) * H, (o + i) / 2, j]; }), k.vai({ map, alphaTest: .5 }), false);
      mat.onBeforeRender = (_, __, cam) => {
        const M = k.nhom.matrixWorld; tam.set(s * .078 * H, .968 * H, -.045 * H).applyMatrix4(M); giua.set(0, .968 * H, -.02 * H).applyMatrix4(M); len.setFromMatrixColumn(M, 1); const ti = len.length(); len.divideScalar(ti);
        toi.setFromMatrixPosition(cam.matrixWorld).sub(tam); toi.addScaledVector(len, -toi.dot(len)).normalize(); phai.crossVectors(len, toi); const ben = giua.sub(tam).dot(phai) < 0 ? 1 : 0, t = ben === o ? ti : 0;
        tam.addScaledVector(toi, .046 * H * ti); mat.matrixWorld.makeBasis(phai.multiplyScalar(t), len.multiplyScalar(t), toi.multiplyScalar(t)).setPosition(tam);
      };
    }
  }
  return k.thao;
}
/** Đội mũ. nghi: số đo tư thế gốc (restCloud trong cosmetics-3d.mjs). Trả về hàm tháo mũ. */
export function doiMu(c, id, o) {
  if (!Object.hasOwn(MU, id) || !o.nghi.dau) return null;
  return SAN[c.key] ? toSan(c, SAN[c.key], id, o) : c.key === 'ian' ? bangTran(c, id, o) : c.key === 'lyn' ? noBim(c, id, o) : KIEU[c.key] ? doiRieng(c, KIEU[c.key], id, o) : null;
}
