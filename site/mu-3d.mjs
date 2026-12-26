// Mũ trong trận. Mỗi người một kiểu, giống ảnh gốc đội mũ trên tranh (portrait-mu.mjs): Moon, Lan, Minh có mũ sẵn nên chỉ tô lại đúng chiếc mũ đó;
// Lynh đeo băng trán nằm trong tóc, Hân thắt nơ ở hai bím, Camille thắt nơ trên cổ, Marcus đeo băng trán, Serene và Luiza nhuộm lại băng đô sẵn có trên đầu; năm người còn lại đội mũ dựng riêng theo đầu. Tóc nằm dưới mũ được ép vào trong, bím và đuôi tóc giữ nguyên. Tháo mũ là trả lại đúng lưới và ảnh gốc.
import * as T from 'three';
import { MU, maMu, nhuomVai, hinhMu, bangCua } from './portrait-mu.mjs';
import { bangDau } from './bang-3d.mjs';
import { O as O_MAI, tranhMai, khanMai, noLan, muMoon } from './mai-3d.mjs';

const V = T.Vector3, TAU = Math.PI * 2;
// Số đo theo phần chiều cao nhân vật. cz: tâm vòm theo chiều trước sau; rx, rz: bán kính; truoc, sau: cao vành ở trán và gáy; dinh: đỉnh; luoi: dài lưỡi trai; vuong: độ vuông của vòm.
// xoay: lưỡi quay sang bên (độ, 180 là đội ngược); cong: lưỡi cong xuống ở hai bên và ở mũi; khe: khe cài phía sau, màu tóc lộ ra (su đội ngược nên khe nằm trước trán); bet: mũ nồi lưỡi vịt.
const KIEU = {
  truu: { cz: -.036, rx: .060, rz: .070, truoc: .953, sau: .916, dinh: .997, vuong: 2.35, luoi: .043, cong: [.019, .005], khe: '#24252b' },
  kens: { cz: .003, rx: .071, rz: .084, truoc: .950, sau: .910, dinh: 1.003, vuong: 3.1, luoi: .047, cong: [.004, .001], xoay: -14, khe: '#26262d' },
  su: { cz: .010, rx: .094, rz: .107, truoc: .936, sau: .892, dinh: .998, vuong: 2.4, luoi: .050, cong: [.014, .008], xoay: 180, khe: '#573423' },
  mrpick: { cz: .008, rx: .071, rz: .084, truoc: .953, sau: .926, dinh: .990, vuong: 2, luoi: .021, cong: [.010, .009], bet: 1 },
  ren: { cz: .012, rx: .0655, rz: .0755, truoc: .945, sau: .914, dinh: 1.000, vuong: 2.7, luoi: .045, cong: [.013, .006], khe: '#2b2934' }, // đuôi tóc nằm dưới vành sau
};
// Băng đô sẵn có trên ảnh đầu. trong: chỗ của điểm vải tính theo bề ngang băng, 0 là mép dưới, 1 là mép trên; nho: băng hẹp dần thì bớt viền; hinh: tâm cao, nửa cao, nửa rộng, chỉ ở mặt trước.
const BANG_DO = {
  serene: { trong: (x, y, z) => (y - (.9268 + .46 * z) + .0118) / .0236, mau: c => c[0] - c[1] > 26 && c[2] > c[1] - 9, hinh: [.9585, .0066, .0185, .055], nho: () => 1 },
  luiza: { trong: (x, y) => { const t = Math.hypot(x / .0492, (y - .895) / .0462) - 1, n = 1 - Math.hypot(x / .0560, (y - .895) / .0672); return t / Math.max(t + n, 1e-4); }, mau: c => c[0] - c[1] > 40 && c[2] > c[1] + 8, hinh: [.9520, .0060, .0170, .05], nho: (x, y) => Math.min(1, Math.max(0, (y - .915) / .012)) },
};
// Mũ sẵn có trên lưới đầu: điểm ảnh nào là vải (theo màu gốc và chỗ của nó trên đầu), tâm và bán kính để cuộn hình, khoảng cao đặt hình.
const SAN = {
  moon: { vai: (c, y, z, x) => (y > (z < .06 ? .872 : .900) || y > .872 && Math.hypot(x, z - .016) > .090) && Math.min(...c) > 140 && Math.max(...c) - Math.min(...c) < 46, chuan: 235, cz: .016, hinh: [.9385, .0118, .0435, .125], luoi: [.082, .943], vien: [.012, 62] },
  lan: { vai: (c, y, z, x) => y > (z > .03 ? .914 : .895) && Math.min(...c) > (Math.hypot(x, z + .004) > .083 && y > .92 ? 84 : 128) && Math.max(...c) - Math.min(...c) < 46, chuan: 235, cz: -.004, hinh: [-.0175, .0105, .0300, .2], luoi: [.082, .945], vien: [.012, 62] },
  minh: { vai: (c, y, z) => y > .902 + (z + .07) * .23 && Math.max(...c) < 105 && Math.max(...c) - Math.min(...c) < 30, chuan: 62, cz: -.012, hinh: [.9645, .0112, .0385, .075], luoi: [.062, .952], vien: [.012, 70] },
};
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), dam = (h, k) => '#' + rgb(h).map(v => Math.round(v * k).toString(16).padStart(2, '0')).join('');
const taiHinh = id => { const im = new Image(); im.src = new URL('./' + hinhMu(id), import.meta.url).href; return im.decode().then(() => im); };

function khuon(K, H) {
  const k = Object.fromEntries(Object.entries(K).map(([n, v]) => [n, ['vuong', 'xoay', 'khe', 'bet', 'cong'].includes(n) ? v : v * H]));
  k.H = H; k.vanh = z => k.sau + (k.truoc - k.sau) * Math.min(1, Math.max(0, (z - k.cz + k.rz) / (2 * k.rz)));
  k.F = (x, y, z) => { const v = k.vanh(z), h = (y - v) / (k.dinh - v); return (x / k.rx) ** 2 + ((z - k.cz) / k.rz) ** 2 + Math.max(0, h) ** k.vuong; }; return k;
}
function hinhKhoi(pos, uv, idx) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }
function luoi(N, M, diem) { const pos = [], uv = [], idx = []; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const [x, y, z, u, v] = diem(i / N, j / M); pos.push(x, y, z); uv.push(u, v); } for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } return hinhKhoi(pos, uv, idx); }
// Khép đường nối sau gáy cho sáng tối liền nhau.
function khep(g, N) { const n = g.attributes.normal, a = new V(), b = new V(); for (let i = 0; i < n.count; i += N + 1) { a.fromBufferAttribute(n, i).add(b.fromBufferAttribute(n, i + N)).normalize(); n.setXYZ(i, a.x, a.y, a.z); n.setXYZ(i + N, a.x, a.y, a.z); } return g; }
// Vòm: u chạy vòng quanh đầu (0,5 là giữa trán, tăng về phía bên trái người đội), v từ vành lên đỉnh theo chiều cao.
const noi = (ds, x) => { let i = 0; while (i < ds.length - 2 && ds[i + 1][0] < x) i++; const [a, b] = [ds[i], ds[i + 1]], f = (x - a[0]) / (b[0] - a[0]); return a.map((v, k) => v + (b[k] - v) * f); };
// Mũ nồi lưỡi vịt: phồng ra khỏi vành rồi khép dẹt trên đỉnh, chúi về trước đè lên lưỡi. [v, bán kính, độ cao]
const BET = [[0, .965, 0], [.08, 1.02, .07], [.18, 1.062, .20], [.30, 1.07, .37], [.42, 1.03, .54], [.55, .935, .70], [.68, .77, .83], [.80, .545, .925], [.91, .27, .98], [1, 0, 1]];
const vom = k => khep(luoi(56, k.bet ? 20 : 16, (i, j) => {
  const a = (i - .5) * TAU, vz = k.vanh(k.cz + Math.cos(a) * k.rz);
  if (k.bet) { const [, r, y] = noi(BET, j), f = Math.cos(a) * r, z = k.cz + Math.cos(a) * k.rz * r + k.H * .012 * y, d = k.dinh - k.H * (.013 * Math.max(0, f) ** 1.6 + .010 * Math.max(0, -f) ** 2); return [Math.sin(a) * k.rx * r, vz + (d - vz) * y, z, i, j]; }
  const h = Math.sin(j * Math.PI / 2), r = Math.pow(Math.max(0, 1 - h ** k.vuong), .5), gap = j === 0 ? .985 : 1; return [Math.sin(a) * k.rx * r * gap, vz + (k.dinh - vz) * h, k.cz + Math.cos(a) * k.rz * r * gap, i, h];
}), 56);
// Lưỡi trai: ôm theo vành, chìa ra, cong xuống ở hai bên như mũ thật.
const mepLuoi = (k, i, t) => { const s = i * 2 - 1, q = (k.xoay || 0) * Math.PI / 180, a = q + s * (k.bet ? .86 : 1.1), e = Math.pow(Math.max(0, 1 - Math.abs(s) ** 2.7), .52), dai = k.luoi * e, z0 = k.cz + Math.cos(a) * k.rz * .99, x0 = Math.sin(a) * k.rx * .995; return [x0 + Math.sin(q) * dai * t, k.vanh(z0) + k.H * (.0025 - k.cong[1] * t * t - k.cong[0] * s * s * t * e * 1.25), z0 + Math.cos(q) * dai * t]; };
const luoiTrai = (k, day = 0) => luoi(36, 8, (i, j) => { const [x, y, z] = mepLuoi(k, i, j); return [x, y - day, z, i, j]; });
class Mep extends T.Curve { constructor(k, t) { super(); this.k = k; this.t = t; } getPoint(i, v = new V()) { return v.set(...mepLuoi(this.k, i, this.t)).setY(mepLuoi(this.k, i, this.t)[1] - this.k.H * .0008); } }

// Mũ Cánh Mai: mỗi người một kiểu như tranh (portrait-ve.mjs). Vẽ lên tấm vải vòm: u 0,5 là giữa trán, y 0 là đỉnh, C là vành.
const KEM = '#f5e7c7', VANG = '#dea64a', NAU = '#7a3c22';
const veMai = {
  // Trung: hai bên lượn sóng gạch xen kem, chỉ vàng.
  truu(x, W, C) { for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const u = q => W / 2 + s * W * q, y = q => C * (.08 + i * .30 + q); x.beginPath(); x.moveTo(u(.10), y(.16)); x.bezierCurveTo(u(.17), y(.02), u(.22), y(-.10), u(.30), y(.02)); x.bezierCurveTo(u(.37), y(.13), u(.43), y(.12), u(.505), y(.04)); x.lineTo(u(.505), y(.20)); x.bezierCurveTo(u(.43), y(.28), u(.36), y(.27), u(.29), y(.16)); x.bezierCurveTo(u(.22), y(.06), u(.18), y(.12), u(.10), y(.16)); x.closePath(); x.fillStyle = KEM; x.fill(); x.strokeStyle = VANG; x.lineWidth = 8; x.stroke(); x.strokeStyle = NAU; x.lineWidth = 2; x.stroke(); } },
  // Hưng: mảng trước kem, chóp xẻ cánh hoa, dây bện vàng sát vành.
  kens(x, W, C) { const l = W * .335, r = W * .665; x.fillStyle = KEM; x.fillRect(l, 0, r - l, C); x.strokeStyle = NAU; x.lineWidth = 5; x.strokeRect(l, -10, r - l, C + 20);
    x.beginPath(); x.moveTo(0, 0); for (let i = 0; i < 12; i++) { const a = i / 12 * W, b = (i + 1) / 12 * W; x.lineTo(a, C * .20); x.quadraticCurveTo((a + b) / 2 - W * .012, C * .24, (a + b) / 2, C * .36); x.quadraticCurveTo((a + b) / 2 + W * .012, C * .24, b, C * .20); } x.lineTo(W, 0); x.closePath(); x.fillStyle = '#c4623f'; x.fill(); x.strokeStyle = VANG; x.lineWidth = 8; x.stroke(); x.strokeStyle = NAU; x.lineWidth = 2; x.stroke();
    for (let q = l; q < r; q += 20) { x.save(); x.translate(q + 10, C - 20); x.rotate(-.5); x.fillStyle = VANG; x.beginPath(); x.ellipse(0, 0, 15, 8, 0, 0, TAU); x.fill(); x.strokeStyle = NAU; x.lineWidth = 2.5; x.stroke(); x.restore(); } },
  // Su: đội ngược, chóp mũ ghép múi kem hình cánh hoa.
  su(x, W, C) { for (let i = 0; i < 6; i++) { const u = (i + .5) / 6 * W; if (i === 2 || i === 3) continue; x.beginPath(); x.moveTo(u - W * .07, 0); x.quadraticCurveTo(u - W * .05, C * .34, u, C * .62); x.quadraticCurveTo(u + W * .05, C * .34, u + W * .07, 0); x.closePath(); x.fillStyle = KEM; x.fill(); x.strokeStyle = NAU; x.lineWidth = 4; x.stroke(); } for (const s of [-1, 1]) { const u = W / 2 + s * W * .25; x.beginPath(); x.moveTo(u - W * .04, 0); x.quadraticCurveTo(u - W * .03, C * .3, u, C * .5); x.quadraticCurveTo(u + W * .03, C * .3, u + W * .04, 0); x.closePath(); x.fillStyle = KEM; x.fill(); } },
};
function anhVom(k, id, chinh, key) {
  const cv = document.createElement('canvas'), W = cv.width = 2048, C = cv.height = 512, x = cv.getContext('2d'), m = MU[id], map = new T.CanvasTexture(cv), toi = a => `rgba(6,10,22,${a})`, sang = a => `rgba(214,226,246,${a})`, net = (mau, day, ve, gach = []) => { x.strokeStyle = mau; x.lineWidth = day; x.setLineDash(gach); x.beginPath(); ve(); x.stroke(); x.setLineDash([]); };
  x.fillStyle = m.vai; x.fillRect(0, 0, W, C); const g = x.createLinearGradient(0, 0, 0, C); g.addColorStop(0, sang(.07)); g.addColorStop(.45, sang(0)); g.addColorStop(1, toi(.16)); x.fillStyle = g; x.fillRect(0, 0, W, C);
  if (id === 'mu-canh-mai') veMai[key]?.(x, W, C);
  const may = k.bet ? [0, .5, 1] : [0, 1, 2, 3, 4, 5, 6].map(i => i / 6); // đường may giữa các múi: nét sẫm, hai hàng chỉ hai bên
  for (const u of may) { const q = u * W; net(toi(.5), 5, () => { x.moveTo(q, 0); x.lineTo(q, C); }); for (const s of [-13, 13]) net(sang(.20), 2.2, () => { x.moveTo(q + s, 0); x.lineTo(q + s, C); }, [11, 8]); }
  if (!k.bet) for (let i = 0; i < 6; i++) { const q = (i + .5) / 6 * W, y = C * .30; x.fillStyle = toi(.75); x.beginPath(); x.ellipse(q, y, 9, 12, 0, 0, TAU); x.fill(); net(sang(.30), 3, () => x.ellipse(q, y, 13, 17, 0, 0, TAU)); } // lỗ thoáng khí
  net(toi(.42), 4, () => { x.moveTo(0, C - 40); x.lineTo(W, C - 40); }); net(sang(.20), 2.2, () => { x.moveTo(0, C - 28); x.lineTo(W, C - 28); }, [11, 8]); // nẹp vành
  if (k.khe) for (const q of k.xoay === 180 ? [W / 2] : [0, W]) { // khe cài: tóc lộ ra sau vòng cung, dải cài ngang có khóa
    const r = k.xoay === 180 ? 128 : 150, cao = C * (k.xoay === 180 ? .33 : .43), day = C - 74, cung = (d = 0) => x.ellipse(q, day, r + d, cao + d, 0, Math.PI, TAU); x.save(); x.beginPath(); cung(); x.lineTo(q - r, day); x.clip();
    const t = x.createLinearGradient(0, day - cao, 0, day); t.addColorStop(0, dam(k.khe, .5)); t.addColorStop(.5, k.khe); t.addColorStop(1, dam(k.khe, .8)); x.fillStyle = t; x.fillRect(q - r, day - cao, 2 * r, cao);
    for (let i = -7; i <= 7; i++) { const e = i / 7; net(i % 2 ? dam(k.khe, 1.2) : dam(k.khe, .70), i % 2 ? 6 : 8, () => { x.moveTo(q + e * r * .5, day - cao); x.quadraticCurveTo(q + e * r * .62, day - cao * .5, q + e * r * 1.08, day + 6); }); } x.restore();
    net(toi(.7), 7, () => cung()); net(sang(.26), 2.4, () => cung(15), [11, 8]); x.fillStyle = m.vai; x.fillRect(q - r - 6, day - 2, 2 * r + 12, 36); net(toi(.6), 4, () => { x.moveTo(q - r - 6, day - 2); x.lineTo(q + r + 6, day - 2); }); x.fillStyle = m.vien; x.fillRect(q + 26, day + 3, 40, 26); x.fillStyle = m.vai; x.fillRect(q + 33, day + 9, 26, 14);
    if (id === 'mu-canh-mai' && key === 'su') { const canh = () => { for (let i = 0; i < 7; i++) { const a = Math.PI + i / 7 * Math.PI, b = Math.PI + (i + 1) / 7 * Math.PI, g = (a + b) / 2, p = (t, d) => [q + Math.cos(t) * (r + d), day + Math.sin(t) * (cao + d)]; if (!i) x.moveTo(...p(a, 6)); x.quadraticCurveTo(...p(g, 38), ...p(b, 6)); } }; net(NAU, 17, canh); net(VANG, 11, canh); x.fillStyle = KEM; x.fillRect(q - r - 6, day - 2, 2 * r + 12, 36); net(NAU, 3.5, () => { x.moveTo(q - r - 6, day - 2); x.lineTo(q + r + 6, day - 2); x.moveTo(q - r - 6, day + 34); x.lineTo(q + r + 6, day + 34); }); net(NAU, 14, () => x.rect(q + 24, day + 3, 40, 26)); net(VANG, 8, () => x.rect(q + 24, day + 3, 40, 26)); } // Su: mép khe xẻ cánh viền vàng, dải cài kem, khóa vàng
  }
  map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; map.wrapS = T.RepeatWrapping;
  // Mũ Su thu hẹp dần về đỉnh nên quả bóng của Mũ Basic phải vẽ dẹt lại mới tròn.
  chinh.then(im => { const vong = TAU * (k.rx + k.rz) / 2, r = W * (k.bet ? .185 : k.xoay === 180 ? (id === 'mu-canh-mai' ? .118 : .150) : .092 * k.H / vong), ti = C / ((k.dinh - k.truoc) * (k.bet ? 1.7 : 1.12)) / (W / vong), c = r * im.naturalHeight / im.naturalWidth * ti * (k.xoay === 180 && m.hinh ? .78 : 1), y = k.bet ? C * .56 : k.xoay === 180 ? C - 74 - C * .33 - 20 - c / 2 : C * .84 - c / 2; x.shadowColor = toi(.55); x.shadowBlur = 5; x.shadowOffsetY = 3; x.drawImage(im, W / 2 - r * .5, y - c / 2, r, c); if (id === 'mu-canh-mai' && key === 'kens') for (const s of [-1, 1]) x.drawImage(im, W / 2 + s * W * .235 - r * .19, C * .70 - c * .19, r * .38, c * .38); map.needsUpdate = true; }).catch(() => { /* giữ mũ trơn */ });
  return map;
}
function anhLuoi(id) { // mặt lưỡi trai: bốn đường chỉ chạy theo mép
  const cv = document.createElement('canvas'), W = cv.width = 512, C = cv.height = 256, x = cv.getContext('2d'), m = MU[id], map = new T.CanvasTexture(cv); x.fillStyle = m.vai; x.fillRect(0, 0, W, C); const g = x.createLinearGradient(0, 0, 0, C); g.addColorStop(0, 'rgba(214,226,246,.08)'); g.addColorStop(1, 'rgba(6,10,22,.30)'); x.fillStyle = g; x.fillRect(0, 0, W, C);
  x.strokeStyle = 'rgba(214,226,246,.20)'; x.lineWidth = 2.6; x.setLineDash([8, 6]); for (const t of [.30, .48, .66, .84]) { x.beginPath(); x.moveTo(0, C * (1 - t)); x.lineTo(W, C * (1 - t)); x.stroke(); } map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; return map;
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
  const k = khuon(K, H), m = MU[id], map = anhVom(k, id, taiHinh(id), c.key), mapL = anhLuoi(id), dau = c.B.Head, nhom = new T.Group(); nhom.applyMatrix4(nghi.vaoXuongDau); dau.add(nhom); const D = .0023 * H;
  const vai = o => new T.MeshToonMaterial({ gradientMap: grad, side: T.DoubleSide, ...o }), toi = side => new T.MeshBasicMaterial({ color: 0x26202c, side }), them = (geo, mat, bong = true) => { const o = new T.Mesh(geo, mat); o.castShadow = bong; o.frustumCulled = false; nhom.add(o); };
  // nét viền: nở lưới theo hướng mặt, hàng cuối kéo thêm xuống để vành cũng có nét
  const no = (geo, hang) => { const q = geo.clone(), P = q.attributes.position, N = q.attributes.normal; for (let i = 0; i < P.count; i++) P.setXYZ(i, P.getX(i) + N.getX(i) * D, P.getY(i) + N.getY(i) * D - (i < hang ? D : 0), P.getZ(i) + N.getZ(i) * D); return q; };
  const v = vom(k); them(v, vai({ map })); them(no(v, 57), toi(T.BackSide), false);
  them(luoiTrai(k), vai({ map: mapL })); them(luoiTrai(k, H * .0016), vai({ color: dam(m.vai, .6) }), false);
  const mep = new Mep(k, 1), goc = new Mep(k, 0), ong = (d, r) => new T.TubeGeometry(d, 48, r * H, 7); them(ong(mep, .0019), vai({ color: k.bet ? dam(m.vai, .9) : m.vien })); them(ong(mep, .0042), toi(T.BackSide), false); them(ong(goc, .0011), toi(T.FrontSide), false);
  const nut = (r, mat) => { const g = new T.SphereGeometry(r * H, 14, 8); g.scale(1, .55, 1).translate(0, k.dinh - (k.bet ? .001 * H : 0), k.cz + (k.bet ? .012 * H : 0)); them(g, mat, false); }; nut(.0072, vai({ color: id === 'mu-canh-mai' && c.key === 'su' ? VANG : m.vai })); nut(.0072 + .0024, toi(T.BackSide));
  const g0 = nghi.dau.sk.geometry, g1 = epToc(c, k, nghi), net = c.outlines[c.meshes.indexOf(nghi.dau.sk)], v0 = net?.geometry; nghi.dau.sk.geometry = g1; if (net) net.geometry = c.luoiVien?.(g1) ?? g1;
  return () => { nghi.dau.sk.geometry = g0; if (net) net.geometry = v0; g1.dispose(); dau.remove(nhom); nhom.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); map.dispose(); mapL.dispose(); };
}
// Đi qua từng điểm ảnh của lưới đầu, báo chỗ của nó trên đầu (theo phần chiều cao người). nhan trả về true là điểm vải; phu: điểm ảnh nằm trong mảnh; thap: bỏ mặt nằm hẳn dưới mức này.
function quet({ sk, p }, lat, W, C, H, thap, phu, xong, nhan) {
  const uv = sk.geometry.attributes.uv, ix = sk.geometry.index, n = ix ? ix.count : uv.count, F = v => v - Math.floor(v);
  for (let t = 0; t < n; t += 3) {
    const q = [0, 1, 2].map(j => ix ? ix.getX(t + j) : t + j), bo = q.every(i => p[i * 3 + 1] < thap * H);
    const X = q.map(i => F(uv.getX(i)) * W), Y = q.map(i => (lat ? 1 - F(uv.getY(i)) : F(uv.getY(i))) * C), Q = (Y[1] - Y[2]) * (X[0] - X[2]) + (X[2] - X[1]) * (Y[0] - Y[2]); if (Math.abs(Q) < 1e-6) continue; const e = 1.4 / Math.sqrt(Math.abs(Q) + 1);
    for (let y = Math.max(0, Math.floor(Math.min(...Y)) - 1); y <= Math.min(C - 1, Math.max(...Y) + 1); y++) for (let u = Math.max(0, Math.floor(Math.min(...X)) - 1); u <= Math.min(W - 1, Math.max(...X) + 1); u++) {
      const a = ((Y[1] - Y[2]) * (u + .5 - X[2]) + (X[2] - X[1]) * (y + .5 - Y[2])) / Q, b = ((Y[2] - Y[0]) * (u + .5 - X[2]) + (X[0] - X[2]) * (y + .5 - Y[2])) / Q, g = 1 - a - b, i = y * W + u; if (a < -e || b < -e || g < -e) continue; if (a > -.01 && b > -.01 && g > -.01) phu[i] = 1; if (bo || xong[i]) continue;
      const P = j => (a * p[q[0] * 3 + j] + b * p[q[1] * 3 + j] + g * p[q[2] * 3 + j]) / H; if (nhan(i, P(0), P(1), P(2))) xong[i] = 1;
    }
  }
}
// Lan màu ra ba điểm ngoài mép mảnh ảnh, để chỗ nối các mảnh không lộ màu mũ cũ.
function lanMau(d, W, C, diem, xong, phu) {
  let bien = diem.map(q => q[0]); const da = xong.slice(); for (let v = 0; v < 3; v++) { const moi = []; for (const i of bien) for (const j of [i - 1, i + 1, i - W, i + W]) if (j >= 0 && j < W * C && !da[j] && !phu[j]) { da[j] = 1; moi.push(j); for (let k = 0; k < 3; k++) d[j * 4 + k] = d[i * 4 + k]; } bien = moi; }
}
// Tô lại mũ có sẵn trên ảnh của lưới đầu: giữ sáng tối của ảnh gốc, thay màu vải, thêm viền sáng ở mép lưỡi và hình ở mặt trước.
function toSan(c, S, id, { H, nghi, grad }) {
  const { sk, p } = nghi.dau, mats = [...[].concat(sk.userData.toon), ...[].concat(sk.userData.pbr)], goc = mats[0].map, im = goc.image, W = im.width, C = im.height, cv = document.createElement('canvas'); cv.width = W; cv.height = C;
  const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const D = x.getImageData(0, 0, W, C), d = D.data, phu = new Uint8Array(W * C), m = MU[id], vai = rgb(m.vai), xong = new Uint8Array(W * C), diem = [];
  // mép ngoài của lưỡi trai theo góc nhìn từ trên xuống
  const mep = new Float32Array(180), ria = [], goc4 = (px, pz) => Math.min(179, Math.max(0, Math.round(Math.atan2(px, pz - S.cz) / Math.PI * 90 + 90)));
  quet(nghi.dau, goc.flipY, W, C, H, .87, phu, xong, (i, px, py, pz) => {
    const col = [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]; if (!S.vai(col, py, pz, px)) return false;
    const r = Math.hypot(px, pz - S.cz), k = goc4(px, pz), chia = pz > S.cz + S.luoi[0] && py < S.luoi[1] + .02; if (chia && r > mep[k]) { mep[k] = r; ria[k] = [px, py, pz]; } diem.push([i, px, py, pz, r, k, chia, Math.min(1.12, (col[0] * .3 + col[1] * .59 + col[2] * .11) / S.chuan)]); return true;
  });
  const uv = sk.geometry.attributes.uv, F = v => v - Math.floor(v);
  if (c.key === 'lan') { // đường may có sẵn trên mũ Lan là vệt xám hẹp giữa hai mảng vải: lấp cho liền màu
    const o = new Int32Array(W * C).fill(-1); diem.forEach((q, n) => { o[q[0]] = n; }); const R = 9, them = []; for (let i = 0; i < W * C; i++) { if (xong[i] || !phu[i]) continue; for (const b of [1, W, W + 1, W - 1]) { let p = -1, q = -1; for (let k = 1; k <= R; k++) { if (p < 0 && o[i - b * k] >= 0) p = o[i - b * k]; if (q < 0 && o[i + b * k] >= 0) q = o[i + b * k]; } if (p >= 0 && q >= 0 && diem[p][2] > .905 && diem[q][2] > .905 && Math.hypot(...[1, 2, 3].map(k => diem[p][k] - diem[q][k])) < .011) { const v = diem[p].slice(); v[0] = i; v[7] = Math.min(diem[p][7], diem[q][7]) * .86; them.push(v); break; } } } for (const v of them) { xong[v[0]] = 1; diem.push(v); } }
  S.laVai = i => { const X = Math.floor(F(uv.getX(i)) * W), Y = Math.floor((goc.flipY ? 1 - F(uv.getY(i)) : F(uv.getY(i))) * C); for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (xong[(Y + b) * W + X + a]) return true; return false; };
  const vongRia = () => { // các điểm xa nhất của lưỡi trai theo từng hướng, vuốt trơn thành đường viền
    const giua = [...mep].filter(Boolean).sort((x, y) => x - y), lon = giua[Math.floor(giua.length * .97)], nho = S.luoi[0] + S.vien[0], ks = [...ria.keys()].filter(k => ria[k] && Math.abs(k - 90) < S.vien[1] && mep[k] > Math.min(nho, lon)); let q = ks.map(k => ria[k]);
    for (let n = 0; n < 5; n++) q = q.map((v, i) => i === 0 || i === q.length - 1 ? v : v.map((x, j) => (q[Math.max(0, i - 1)][j] + 2 * x + q[Math.min(q.length - 1, i + 1)][j]) / 4)); return q.filter((_, i) => i % 3 === 0 || i === q.length - 1).map(v => new V(...v).multiplyScalar(H));
  }, k = khungPhu(c, nghi, grad), q = vongRia();
  const mai = id === 'mu-canh-mai' && !S.tron ? c.key : ''; if (mai === 'lan') noLan(k, diem, S.cz, H, grad); if (mai === 'moon') muMoon(k, diem, q, S.cz, H, grad);
  if (!S.tron && mai !== 'moon' && q.length > 4) { const d = new T.CatmullRomCurve3(q); k.them(new T.TubeGeometry(d, 60, .0021 * H, 7), k.vai({ color: m.vien })); k.them(new T.TubeGeometry(d, 60, .0044 * H, 7), k.toi(T.BackSide), false); }
  const to = hinh => {
    let h = null, hw, hh; if (hinh) { const o = document.createElement('canvas'); hw = o.width = 520; hh = o.height = Math.round(520 * hinh.naturalHeight / hinh.naturalWidth); const y = o.getContext('2d', { willReadFrequently: true }); y.drawImage(hinh, 0, 0, hw, hh); h = y.getImageData(0, 0, hw, hh).data; }
    const [hy, cao, rong, xa] = S.hinh; // hy âm: hình nằm trên mặt lưỡi, tính từ mép lưỡi vào
    for (const [i, px, py, pz, r, k, chia, s] of diem) {
      const tn = S.chuan < 100 ? .72 + .3 * s : Math.pow(s, 1.25); const mau = S.toc?.(px, py, pz) || vai; for (let j = 0; j < 3; j++) d[i * 4 + j] = Math.min(255, mau[j] * tn);
      if (h && r < xa && pz > S.cz && (hy > 0 || chia)) { const u = (px + rong) / (2 * rong), w = hy < 0 ? (r - Math.max(mep[k], mep[Math.max(0, k - 2)], mep[Math.min(179, k + 2)]) - hy + cao) / (2 * cao) : (hy + cao - py) / (2 * cao); if (u > 0 && u < 1 && w > 0 && w < 1) { const q = (Math.floor(w * hh) * hw + Math.floor(u * hw)) * 4, al = h[q + 3] / 255; for (let j = 0; j < 3; j++) d[i * 4 + j] = d[i * 4 + j] * (1 - al) + h[q + j] * al; } }
    }
    lanMau(d, W, C, diem, xong, phu);
    x.putImageData(D, 0, 0);
  };
  to(null); const map = new T.CanvasTexture(cv); for (const k of ['flipY', 'colorSpace', 'wrapS', 'wrapT']) map[k] = goc[k]; map.anisotropy = 4; const cu = mats.map(o => o.map); mats.forEach(o => { o.map = map; });
  if (!S.tron && mai !== 'moon') taiHinh(id).then(h => { to(h); map.needsUpdate = true; }).catch(() => { /* giữ mũ trơn */ });
  return () => { k.thao(); mats.forEach((o, i) => { if (o.map === map) o.map = cu[i]; }); map.dispose(); };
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
  const k = khungPhu(c, nghi, grad), map = anhDai(k, id, (x, im, W, C) => x.drawImage(im, W / 2 - 84, 13, 176, C - 26)), GOC = 2.15, CAT = 1.60;
  { const x = map.image.getContext('2d'), W = 1024, C = 64, u = a => (a / GOC + 1) / 2 * W; for (const s of [-1, 1]) { const X = a => u(s * a), g = x.createLinearGradient(X(1.18), 0, X(CAT), 0); g.addColorStop(0, 'rgba(12,8,12,0)'); g.addColorStop(1, 'rgba(12,8,12,.62)'); x.fillStyle = g; x.fillRect(Math.min(X(1.18), X(CAT)), 0, Math.abs(X(CAT) - X(1.18)), C);
    x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; x.fillRect(Math.min(X(CAT), X(GOC)), 0, Math.abs(X(GOC) - X(CAT)), C); for (const [y, n, a] of [[-6, 24, 1.42], [12, 18, 1.30], [27, 20, 1.44], [41, 18, 1.34], [54, 22, 1.46]]) { x.beginPath(); x.moveTo(X(CAT) + s, y); x.quadraticCurveTo(X((a + CAT) / 2), y + n * .28, X(a), y + n * .5); x.quadraticCurveTo(X((a + CAT) / 2), y + n * .72, X(CAT) + s, y + n); x.fill(); } x.globalCompositeOperation = 'source-over'; } map.needsUpdate = true; }
  const dai = (day, rong, toi = GOC) => luoi(56, 2, (i, j) => { const a = (i * 2 - 1) * toi, f = Math.max(0, Math.cos(a)), s = Math.abs(Math.sin(a)), vao = Math.max(0, Math.abs(a) - 1.62) / (GOC - 1.62), r = .0700 + .0095 * f ** 2 + .0012 * s ** 4 - .022 * vao - day, x = Math.sin(a) * r, z = .008 + Math.cos(a) * r; return [x * H, (.917 + .016 * Math.cos(a) + (j * 2 - 1) * rong) * H, z * H, i, j]; });
  k.them(dai(0, .0095), k.vai({ map, alphaTest: .5, ...(MU[id].bang ? { color: 0x9fa2ab, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .42 } : {}) })); // vải của bộ có băng riêng: cùng độ sáng với bang-3d.mjs
  k.them(dai(.0012, .0112, 1.30), k.toi(T.DoubleSide), false); return k.thao;
}
// Marcus: băng trán thể thao, ôm kín quanh đầu, nằm dưới các lọn tóc trước trán và dưới mép tóc sau gáy. OM: bán kính đầu theo góc (0 là trước mặt, mỗi 20 độ) ở mép dưới và mép trên của băng.
const OM = { cz: -.028, duoi: [.0517, .0508, .0474, .0432, .0410, .0428, .0456, .0483, .0495, .0494], tren: [.0484, .0484, .0452, .0420, .0414, .0424, .0450, .0482, .0508, .0498] };
function bangTranKin(c, id, { H, grad, nghi }) {
  const k = khungPhu(c, nghi, grad), RONG = .0096, map = anhDai(k, id, (x, im, W, C) => { const h = 36, w = Math.min(150, h / C * 2 * RONG * im.naturalWidth / im.naturalHeight / .295 * W); x.drawImage(im, (W - w) / 2, (C - h) / 2, w, h); });
  const R = (ds, a) => { const g = Math.min(8.999, Math.abs(a) / Math.PI * 9), i = Math.floor(g), f = g - i, q = f * f * (3 - 2 * f); return ds[i] + (ds[i + 1] - ds[i]) * q; };
  const dai = (day, rong) => khep(luoi(72, 3, (i, j) => { const a = (i * 2 - 1) * Math.PI, u = .5 + (j - .5) * rong / RONG, r = R(OM.duoi, a) + (R(OM.tren, a) - R(OM.duoi, a)) * u + .0014 + .0008 * Math.sin(Math.min(1, Math.max(0, u)) * Math.PI) - day; return [Math.sin(a) * r * H, (.9425 + .0052 * Math.cos(a) + (j * 2 - 1) * rong) * H, (OM.cz + Math.cos(a) * r) * H, i, j]; }), 72);
  k.them(dai(0, RONG), k.vai({ map, ...(MU[id].bang ? { color: 0x9fa2ab, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .42 } : {}) })); k.them(dai(.0010, .0109), k.toi(T.DoubleSide), false); return k.thao;
}
// Serene, Luiza: nhuộm lại băng đô có sẵn trên ảnh của lưới đầu, giữ sáng tối, thêm hai viền dọc mép và hình ở mặt trước.
function bangDo(c, S, id, { H, nghi }) {
  const { sk, p } = nghi.dau, mats = [...[].concat(sk.userData.toon), ...[].concat(sk.userData.pbr)], goc = mats[0].map, im = goc.image, W = im.width, C = im.height, cv = document.createElement('canvas'); cv.width = W; cv.height = C;
  const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const D = x.getImageData(0, 0, W, C), d = D.data, phu = new Uint8Array(W * C), xong = new Uint8Array(W * C), m = MU[id], vai = rgb(m.vai), vien = rgb(m.vien), diem = [];
  quet(nghi.dau, goc.flipY, W, C, H, .87, phu, xong, (i, px, py, pz) => { const col = [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]], t = S.trong(px, py, pz); if (t < -.25 || t > 1.25 || !S.mau(col)) return false; diem.push([i, px, py, pz, t, col[0] * .3 + col[1] * .59 + col[2] * .11]); return true; });
  if (!diem.length) return null;
  const chuan = diem.map(q => q[5]).sort((a, b) => a - b)[Math.floor(diem.length * .6)], bac = (v, a, b) => Math.min(1, Math.max(0, (v - a) / (b - a))), [hy, cao, rong, tu] = S.hinh;
  const to = hinh => {
    let h = null, hw, hh; if (hinh) { hw = 520; hh = Math.round(520 * hinh.naturalHeight / hinh.naturalWidth); const o = document.createElement('canvas'); o.width = hw; o.height = hh; const y = o.getContext('2d', { willReadFrequently: true }); y.drawImage(hinh, 0, 0, hw, hh); h = y.getImageData(0, 0, hw, hh).data; }
    const r = h ? Math.min(rong, cao * hw / hh) : 0, ch = h ? r * hh / hw : 0;
    for (const [i, px, py, pz, t, l] of diem) {
      const s = Math.min(1.12, l / chuan), v = S.nho(px, py) * Math.max(bac(t, .07, .11) * bac(t, .24, .20), bac(t, .76, .80) * bac(t, .93, .89)); for (let j = 0; j < 3; j++) d[i * 4 + j] = Math.min(255, (vai[j] + (vien[j] - vai[j]) * v) * s);
      if (h && pz > tu) { const u = (px + r) / (2 * r), w = (hy + ch - py) / (2 * ch); if (u > 0 && u < 1 && w > 0 && w < 1) { const q = (Math.floor(w * hh) * hw + Math.floor(u * hw)) * 4, al = h[q + 3] / 255; for (let j = 0; j < 3; j++) d[i * 4 + j] = d[i * 4 + j] * (1 - al) + h[q + j] * al; } }
    }
    lanMau(d, W, C, diem, xong, phu); x.putImageData(D, 0, 0);
  };
  to(null); const map = new T.CanvasTexture(cv); for (const k of ['flipY', 'colorSpace', 'wrapS', 'wrapT']) map[k] = goc[k]; map.anisotropy = 4; const cu = mats.map(o => o.map); mats.forEach(o => { o.map = map; });
  taiHinh(id).then(h => { to(h); map.needsUpdate = true; }).catch(() => { /* giữ băng trơn */ });
  return () => { mats.forEach((o, i) => { if (o.map === map) o.map = cu[i]; }); map.dispose(); };
}
// Hân: nơ thắt ở gốc hai bím. Lấy đúng nơ trên tranh (full/mu/lyn-no.webp: ô trái, ô phải), nhuộm theo món, in lên một mặt vải hơi cong.
// Mặt vải luôn xoay quanh trục đứng của đầu về phía máy quay và nằm phía trước bím, nên nhìn từ trước, từ sau hay từ bên đều ra đúng nơ như tranh.
const NO_MAI = { rong: 452, cao: 570, nut: [[216, 190], [233, 190]], ti: .066 / 452 }; // nơ tua Cánh Mai lấy nguyên từ tranh mẫu (mai-3d.webp)
const NO = { rong: 220, cao: 328, nut: [[128, 118], [110, 100]], hinh: [[76, 262, 66, -70], [160, 258, 70, 64]], ti: 1.18 / 2380 }; // điểm ảnh trong mỗi ô; ti: một điểm ảnh bằng bao nhiêu phần chiều cao người
function noBim(c, id, { H, grad, nghi }) {
  const tam = new V(), giua = new V(), len = new V(), toi = new V(), phai = new V();
  const k = khungPhu(c, nghi, grad), m = MU[id], mai = id === 'mu-canh-mai', K = mai ? NO_MAI : NO, cv = document.createElement('canvas'), W = cv.width = K.rong * 2, C = cv.height = K.cao, map = new T.CanvasTexture(cv); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; k.map.push(map);
  const anh = p => { const im = new Image(); im.src = new URL(p, import.meta.url).href; return im.decode().then(() => im); };
  if (mai) tranhMai().then(im => { const x = cv.getContext('2d'); O_MAI.no.forEach(([a, b, w, h], i) => x.drawImage(im, a, b, w, h, i * K.rong + (K.rong - w) / 2, 0, w, h)); map.needsUpdate = true; }).catch(() => { /* không tải được nơ thì chỉ còn nút vải */ });
  else Promise.all([anh('./full/mu/lyn-no.webp'), anh('./full/mu/lyn-no-m.png'), taiHinh(id).catch(() => null)]).then(([goc, mat, hinh]) => {
    const { o, che } = nhuomVai(goc, mat, id), l = document.createElement('canvas'), q = l.getContext('2d'); l.width = W; l.height = C;
    if (hinh) { (id === 'mu-canh-mai' ? [[128, 118, 118, -8], [110, 100, 118, 8]] : NO.hinh).forEach(([x, y, r, g], i) => { q.save(); q.translate(x + i * NO.rong, y); q.rotate(g * Math.PI / 180); const h = r * hinh.naturalHeight / hinh.naturalWidth; q.drawImage(hinh, -r / 2, -h / 2, r, h); q.restore(); }); q.globalCompositeOperation = 'destination-in'; q.drawImage(che, 0, 0); }
    const x = cv.getContext('2d'); x.drawImage(o, 0, 0); x.drawImage(l, 0, 0); map.needsUpdate = true;
  }).catch(() => { /* không tải được nơ thì chỉ còn nút vải */ });
  for (const s of [-1, 1]) {
    k.them(new T.SphereGeometry(1, 14, 10).scale(.0115 * H, .0175 * H, .0300 * H).rotateZ(-s * .35).translate(s * .068 * H, .967 * H, -.036 * H), k.vai({ color: m.vai })); // vải quấn quanh dây buộc cũ
    for (const o of [0, 1]) { // hai hình: nơ ở bên trái và bên phải khung nhìn, mỗi lúc chỉ hiện một
      const [nx, ny] = K.nut[o], mat = k.them(luoi(8, 12, (i, j) => { const px = i * K.rong - nx, py = ny - (1 - j) * K.cao, xa = Math.abs(px) / K.rong; return [px * K.ti * H, py * K.ti * H, (.008 * Math.exp(-(px * px + py * py) / (mai ? 11000 : 5200)) - .014 * xa * xa) * H, (o + i) / 2, j]; }), k.vai({ map, alphaTest: .5 }), false);
      mat.onBeforeRender = (_, __, cam) => {
        const M = k.nhom.matrixWorld; tam.set(s * .078 * H, .968 * H, -.045 * H).applyMatrix4(M); giua.set(0, .968 * H, -.02 * H).applyMatrix4(M); len.setFromMatrixColumn(M, 1); const ti = len.length(); len.divideScalar(ti);
        toi.setFromMatrixPosition(cam.matrixWorld).sub(tam); toi.addScaledVector(len, -toi.dot(len)).normalize(); phai.crossVectors(len, toi); const ben = giua.sub(tam).dot(phai) < 0 ? 1 : 0, t = ben === o ? ti : 0;
        tam.addScaledVector(toi, .046 * H * ti); mat.matrixWorld.makeBasis(phai.multiplyScalar(t), len.multiplyScalar(t), toi.multiplyScalar(t)).setPosition(tam);
      };
    }
  }
  return k.thao;
}
// Camille: chiếc nơ trên cổ là món Mũ (Trung chốt 25/12/2026). Nơ và hai dải lụa là khối rời trong lưới thân, vòng cổ là phần màu ngà trên áo.
// Phủ đúng các tam giác đó bằng lưới dùng chung điểm và xương với thân: vải theo màu món, viền chạy theo mép dải, hình nằm trên hai dải; nếp nhăn lấy lại từ ảnh gốc.
// Khung hình phẳng nhìn thẳng từ trước, theo phần chiều cao người. duoi: chỗ đặt hình trên hai dải [x, y, dài, nghiêng, cao nhiều nhất].
const NO_CO = { x: -.004, y: .7355, rong: .071, cao: .1136, vien: .0014, duoi: [[.0274, .7660, .044, 86, .0088], [.0474, .7765, .034, 69, .0072]] };
function noCo(c, id, { grad, nghi }) {
  const { sk } = nghi.meshes.find(q => q !== nghi.dau), g = sk.geometry, P = g.attributes.position, ix = g.index, n = ix ? ix.count : P.count, I = i => ix ? ix.getX(i) : i, m = MU[id];
  let H = 0; for (const q of c.meshes) { const A = q.geometry.attributes.position; for (let i = 0; i < A.count; i++) H = Math.max(H, A.getY(i)); } // số đo theo lưới gốc, cùng khung với neon-v2.mjs
  const p = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { p[i * 3] = P.getX(i); p[i * 3 + 1] = P.getY(i); p[i * 3 + 2] = P.getZ(i); }
  // tách khối theo điểm trùng chỗ
  const cho = new Map(), cha = [], tim = a => { while (cha[a] !== a) a = cha[a] = cha[cha[a]]; return a; }, o = new Int32Array(p.length / 3);
  for (let i = 0; i < o.length; i++) { const k = [0, 1, 2].map(j => Math.round(p[i * 3 + j] / H * 1e5)).join(); let q = cho.get(k); if (q === undefined) { cho.set(k, q = cha.length); cha.push(q); } o[i] = q; }
  for (let t = 0; t < n; t += 3) { const a = tim(o[I(t)]); for (const j of [1, 2]) cha[tim(o[I(t + j)])] = a; }
  const khoi = new Map(); for (let t = 0; t < n; t += 3) { const k = tim(o[I(t)]); if (!khoi.has(k)) khoi.set(k, []); khoi.get(k).push(t); }
  const hop = ds => { const b = [9, 9, 9, -9, -9, -9]; for (const t of ds) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) { const v = p[I(t + j) * 3 + k] / H; b[k] = Math.min(b[k], v); b[k + 3] = Math.max(b[k + 3], v); } return b; };
  const no = [], than = []; for (const ds of khoi.values()) { const b = hop(ds); if (ds.length > 60 && b[1] > .72 && b[4] < .85 && b[0] > -.005 && b[3] < .07 && b[5] > .04) no.push([b[1] > .77 ? 0 : 1, ds]); else if (b[4] > .85 && b[1] < .5) than.push(...ds); } // 0: nơ, 1: hai dải
  if (no.length !== 2) return null;
  if (id === 'mu-canh-mai') { const cu = new Uint8Array(P.count); for (const [, ds] of no) for (const t of ds) for (let j = 0; j < 3; j++) cu[I(t + j)] = 1; return khanMai(c, sk, cu, grad); }
  const S = 512 / NO_CO.cao, R = Math.round(NO_CO.rong * S), cv = document.createElement('canvas'), x = cv.getContext('2d', { willReadFrequently: true }), W = cv.width = R * 2, C = cv.height = 512, uv = new Float32Array(p.length / 3 * 2), px = (i, l) => [(p[i * 3] / H - NO_CO.x) * S + l * R, C - (p[i * 3 + 1] / H - NO_CO.y) * S];
  x.fillStyle = x.strokeStyle = '#fff'; x.lineWidth = 1;
  for (const [l, ds] of no) for (const t of ds) { x.beginPath(); for (let j = 0; j < 3; j++) { const i = I(t + j), q = px(i, l); uv[i * 2] = q[0] / W; uv[i * 2 + 1] = 1 - q[1] / C; x.lineTo(...q); } x.closePath(); x.fill(); x.stroke(); }
  // khoảng cách tới mép ngoài: sát mép là viền, bên trong là vải
  const anh = x.getImageData(0, 0, W, C), D = new Float32Array(W * C); for (let i = 0; i < D.length; i++) D[i] = anh.data[i * 4 + 3] > 127 ? 1e6 : 0;
  const keo = (i, j, v) => { if (D[j] + v < D[i]) D[i] = D[j] + v; }; for (let y = 1; y < C; y++) for (let u = 1; u < W - 1; u++) { const i = y * W + u; keo(i, i - 1, 1); keo(i, i - W, 1); keo(i, i - W - 1, 1.41); keo(i, i - W + 1, 1.41); } for (let y = C - 2; y >= 0; y--) for (let u = W - 2; u > 0; u--) { const i = y * W + u; keo(i, i + 1, 1); keo(i, i + W, 1); keo(i, i + W + 1, 1.41); keo(i, i + W - 1, 1.41); }
  const vai = rgb(m.vai), vien = rgb(m.vien), day = NO_CO.vien * S; for (let i = 0; i < D.length; i++) { const f = Math.min(1, Math.max(0, D[i] - day)); for (let j = 0; j < 3; j++) anh.data[i * 4 + j] = vien[j] + (vai[j] - vien[j]) * f; anh.data[i * 4 + 3] = 255; } x.putImageData(anh, 0, 0);
  const map = new T.CanvasTexture(cv); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
  taiHinh(id).then(im => { for (const [a, b, dai, g, cao] of NO_CO.duoi) { const ti = im.naturalHeight / im.naturalWidth, r = Math.min(dai, cao / ti) * S; x.save(); x.translate((a - NO_CO.x) * S + R, C - (b - NO_CO.y) * S); x.rotate(g * Math.PI / 180); x.drawImage(im, -r / 2, -r * ti / 2, r, r * ti); x.restore(); } map.needsUpdate = true; }).catch(() => { /* giữ nơ trơn */ });
  const goc = c.look8?.mp || [].concat(sk.userData.toon)[0].map, ra = [], nghiGoc = new T.BufferAttribute(Float32Array.from(p, v => v / H), 3);
  const phu = (ds, uvs, o, chinh) => {
    const q = new T.BufferGeometry(); for (const k of ['position', 'normal', 'skinIndex', 'skinWeight']) q.setAttribute(k, g.attributes[k]); q.setAttribute('uv', uvs); q.setAttribute('uvGoc', g.attributes.uv); q.setAttribute('choNghi', nghiGoc); q.setIndex(ds.flatMap(t => [I(t), I(t + 1), I(t + 2)]));
    const v = new T.MeshToonMaterial({ gradientMap: grad, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, ...o }); v.customProgramCacheKey = () => 'no-co-' + (o.map ? 0 : 1);
    v.onBeforeCompile = s => { s.uniforms.anhGoc = { value: goc }; s.uniforms.mauVien = { value: new T.Color(m.vien) }; s.vertexShader = 'attribute vec2 uvGoc; attribute vec3 choNghi; varying vec2 vGoc; varying vec3 vNghi;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vGoc=uvGoc; vNghi=choNghi;'); s.fragmentShader = 'uniform sampler2D anhGoc; uniform vec3 mauVien; varying vec2 vGoc; varying vec3 vNghi;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n vec3 cu=texture2D(anhGoc,vGoc).rgb; float sang=dot(cu,vec3(.3,.59,.11));\n' + chinh); };
    const l = new T.SkinnedMesh(q, v); l.position.copy(sk.position); l.quaternion.copy(sk.quaternion); l.scale.copy(sk.scale); l.frustumCulled = false; sk.parent.add(l); l.bind(sk.skeleton, sk.bindMatrix); ra.push(l);
  };
  phu(no.flatMap(q => q[1]), new T.BufferAttribute(uv, 2), { map, side: T.DoubleSide }, ' diffuseColor.rgb*=mix(.5,1.,smoothstep(.02,.6,sang));');
  // vòng cổ: dải giữa hai đường cong quanh cổ (đo trên ảnh gốc, trước thấp sau cao), sát mép là viền
  const co = than.filter(t => [0, 1, 2].some(j => { const i = I(t + j) * 3, y = p[i + 1] / H; return y > .80 && y < .85 && Math.abs(p[i]) / H < .045; }));
  if (co.length) phu(co, g.attributes.uv, { color: m.vai }, ' vec2 b=vec2(vNghi.x,vNghi.z+.0146); float r=length(b), k=b.y/max(r,.001), g=.0105*k+.0034*(2.*k*k-1.), d=min(vNghi.y-(.8313-g),(.8420-g)-vNghi.y); if(d<0.||r>.040)discard; diffuseColor.rgb=mix(mauVien,diffuseColor.rgb,smoothstep(.0014,.0018,d))*mix(.72,1.,smoothstep(.1,.7,sang));');
  return () => { ra.forEach(l => { l.parent?.remove(l); l.geometry.dispose(); l.material.dispose(); }); map.dispose(); };
}
/** Đội mũ. nghi: số đo tư thế gốc (restCloud trong cosmetics-3d.mjs). Trả về hàm tháo mũ. */
export function doiMu(c, id, o) {
  id = maMu(id, c.key);
  if (!Object.hasOwn(MU, id) || !o.nghi.dau) return null;
  if (bangCua(id, c.key)) return bangDau(c, id, o, { SAN, toSan, khungPhu, luoi, khep, khuon });
  return SAN[c.key] ? toSan(c, SAN[c.key], id, o) : c.key === 'ian' ? bangTran(c, id, o) : c.key === 'lyn' ? noBim(c, id, o) : c.key === 'camille' ? noCo(c, id, o) : c.key === 'marcus' ? bangTranKin(c, id, o) : BANG_DO[c.key] ? bangDo(c, BANG_DO[c.key], id, o) : KIEU[c.key] ? doiRieng(c, KIEU[c.key], id, o) : null;
}
