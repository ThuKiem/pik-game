// Băng đầu trong trận (bảy người đeo băng ngoài tóc) và khăn trùm của Minh. Dáng băng đo từ chính tóc của từng người nên ôm sát đầu, tóc phồng nhẹ hai bên mép;
// lọn tóc phủ lên băng dựng riêng theo tranh (portrait-mu.mjs, mảnh -nui). Tháo là trả lại đúng lưới gốc. Lynh và Camille không dùng tệp này (bangTran, noCo trong mu-3d.mjs).
import * as T from 'three';
import { MU, bangCua } from './portrait-mu.mjs';

const V = T.Vector3, TAU = Math.PI * 2, kep = (v, a, b) => Math.min(b, Math.max(a, v)), muot = (a, b, x) => { const t = kep((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// Tấm vải cuộn quanh đầu: 0 và 1 là sau gáy, 0,5 là giữa trán. khan: tấm cho khăn trùm kín đầu.
const VAI = { nui: { dai: 'items/mu/vai-nui.webp', khan: 'items/mu/khan-nui.webp' } };
// Số đo theo phần chiều cao người. cz: tâm vòng theo chiều trước sau; yt, ys: cao giữa băng ở trán và gáy; cao: nửa bề rộng băng; rt, rs, rx: vòng lớn nhất được coi là tóc trên đầu (ngoài đó là bím, đuôi tóc, lưỡi trai).
// ho: mũ hở chóp, đai mũ thu gọn sau băng. luoi: có lưỡi trai phải thu vào sau băng; kinh: kính râm gài sẵn trên mũ nhấc lên, đẩy ra trước cho nằm trên băng. toc: phần đai mũ sẵn có nằm ngoài băng tô thành màu tóc này.
// gon: tóc ngắn, không có bím hay đuôi nên mũi tóc nào cũng ép sau băng. la: lọn tóc phủ lên băng [góc gốc, cao gốc, góc ngọn, cao ngọn, bề rộng, độ cong], góc tính bằng độ (dương là bên trái người đeo), cao tính theo nửa bề rộng băng (1 là mép trên, -1 là mép dưới).
export const BANG = {
  moon: { cz: .016, rt: .087, rs: .070, rx: .076, yt: .936, ys: .885, cao: .0175, ho: 1, luoi: 1, toc: [96, 62, 46] },
  lan: { cz: -.004, rt: .079, rs: .090, rx: .084, yt: .950, ys: .912, cao: .0180, kinh: [.007, .011], luoi: 1, toc: [44, 44, 46] },
  lyn: { cz: -.010, rt: .124, rs: .086, rx: .092, yt: .950, ys: .905, cao: .0165, la: [[34, 2.1, 42, -2.3, .030, 3], [50, 2.0, 55, -2.1, .022, 2], [-38, 2.1, -46, -2.2, .021, -3]] },
  truu: { cz: -.036, gon: 1, rt: .068, rs: .074, rx: .068, yt: .943, ys: .916, cao: .0125, la: [[-47, 2.0, -53, -.7, .016, -4], [-28, 2.1, -36, .15, .014, -4], [4, 2.2, -4, .45, .013, -3], [31, 2.1, 37, .1, .014, 4], [49, 2.0, 55, -.6, .016, 4], [140, 1.8, 135, .45, .017, 0], [163, 1.9, 157, .05, .019, -2], [190, 1.9, 194, .40, .016, 1], [214, 1.8, 220, .15, .018, 2]] },
  kens: { cz: .003, gon: 1, rt: .092, rs: .086, rx: .082, yt: .934, ys: .908, cao: .0148, la: [[-50, 2.1, -59, -1.0, .021, -5], [-31, 2.2, -43, -.55, .021, -5], [-11, 2.2, -22, -.15, .020, -5], [12, 2.2, 4, .15, .018, -4], [31, 2.2, 37, -.35, .020, 4], [50, 2.1, 58, -.9, .021, 4], [137, 1.9, 131, .30, .021, 0], [160, 2.0, 153, -.20, .024, -2], [186, 2.0, 189, .25, .020, 1], [210, 1.9, 217, -.10, .023, 2]] },
  su: { cz: .010, gon: 1, rt: .116, rs: .116, rx: .110, yt: .934, ys: .902, cao: .0195, la: [[-4, 1.9, 9, -.45, .023, 9], [-7, 1.8, -11, .10, .014, -5], [-41, 1.8, -47, -.75, .023, -5], [-60, 1.7, -69, -.35, .021, -5], [40, 1.8, 45, -.8, .023, 5], [59, 1.7, 68, -.4, .021, 5], [132, 1.6, 126, .25, .026, 0], [158, 1.7, 151, -.15, .030, -2], [189, 1.7, 194, .30, .024, 2], [217, 1.7, 223, -.10, .028, 2]] },
};
// Minh: khăn trùm thay cho mũ lưỡi trai. Vòm theo cách viết của KIEU trong mu-3d.mjs.
const KHAN = { minh: { cz: -.012, rx: .0572, rz: .0612, truoc: .9360, sau: .881, dinh: .9905, vuong: 3.0 } };
const taiVai = (cv, map, duong) => { const im = new Image(); im.src = new URL('./' + duong, import.meta.url).href; return im.decode().then(() => { cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); map.needsUpdate = true; }).catch(() => { /* giữ vải trơn */ }); };
// Vải giữ màu trên tranh: một phần tự sáng để nắng sân không ngả vàng và mảng tối không gắt.
const vaiMat = (k, map, o = {}) => k.vai({ map, color: 0x9fa2ab, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .42, ...o });
function tamVai(k, id, W, C, duong) { const cv = document.createElement('canvas'), map = new T.CanvasTexture(cv); cv.width = W; cv.height = C; const x = cv.getContext('2d'); x.fillStyle = MU[id].vai; x.fillRect(0, 0, W, C); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 16; map.wrapS = T.RepeatWrapping; k.map.push(map); taiVai(cv, map, duong); return map; }

const N = 72, HANG = [-1.7, -1, -.4, .3, 1, 1.7, 2.5, 3.4];
/** Đo mặt tóc quanh đầu: bán kính theo góc và độ cao, đã làm trơn. Trả về hàm r(góc, cao). */
function doTam(p, ix, H, B, yb, tran) {
  const o = HANG.map(() => new Float32Array(N)), xet = (x, y, z) => { const a = Math.atan2(x, z), r = Math.hypot(x, z); if (r > tran(a)) return; const t = (y - yb(a)) / B.cao; for (let j = 0; j < HANG.length; j++) if (Math.abs(t - HANG[j]) < .55) { const i = ((Math.round(a / TAU * N) % N) + N) % N; if (r > o[j][i]) o[j][i] = r; } };
  const q = i => [p[i * 3] / H, p[i * 3 + 1] / H, p[i * 3 + 2] / H - B.cz], n = ix ? ix.count : p.length / 3;
  for (let t = 0; t < n; t += 3) { const [a, b, c] = [0, 1, 2].map(j => q(ix ? ix.getX(t + j) : t + j)); if (Math.max(a[1], b[1], c[1]) < .84) continue; for (const [u, v] of [[0, 0], [1, 0], [0, 1], [.5, 0], [0, .5], [.5, .5], [.33, .33]]) xet(...[0, 1, 2].map(j => a[j] + (b[j] - a[j]) * u + (c[j] - a[j]) * v)); }
  for (let j = 0; j < o.length; j++) { let r = o[j]; const co = [...r.keys()].filter(i => r[i] > 0); if (co.length < 8) { o[j] = null; continue; }
    r = r.map((v, i) => { if (v > 0) return v; let l = 1, d = 1; while (!(r[(i - l + N) % N] > 0)) l++; while (!(r[(i + d) % N] > 0)) d++; return (r[(i - l + N) % N] * d + r[(i + d) % N] * l) / (l + d); });
    r = r.map((_, i) => { const s = []; for (let k = -4; k <= 4; k++) s.push(r[(i + k + N) % N]); return s.sort((x, y) => x - y)[5]; }); // bỏ các mũi tóc nhọn, giữ dáng đầu
    for (let v = 0; v < 6; v++) r = r.map((x, i) => (r[(i + N - 1) % N] + 2 * x + r[(i + 1) % N]) / 4); o[j] = r; }
  for (let j = 0; j < o.length; j++) if (!o[j]) o[j] = (o.slice(0, j).reverse().find(Boolean) || o.slice(j).find(Boolean)).slice();
  // mặt băng phẳng theo chiều đứng: nối thẳng mép dưới với mép trên
  const giua = o[1].map((_, i) => (o[1][i] + o[2][i] + o[3][i] + o[4][i]) / 4), doc = o[1].map((_, i) => kep((o[4][i] - o[1][i]) / 2, -giua[i] * .16, giua[i] * .05)); for (const j of [1, 2, 3, 4]) o[j] = giua.map((g, i) => g + doc[i] * HANG[j]);
  for (let v = 0; v < 2; v++) for (const j of [5, 6]) o[j] = o[j].map((x, i) => (o[j - 1][i] + 2 * x + o[j + 1][i]) / 4);
  return (a, t) => { const u = ((a / TAU * N) % N + N) % N, i = Math.floor(u), f = u - i, y = j => o[j][i % N] * (1 - f) + o[j][(i + 1) % N] * f; t = kep(t, HANG[0], HANG.at(-1)); let j = 0; while (j < HANG.length - 2 && HANG[j + 1] < t) j++; const g = (t - HANG[j]) / (HANG[j + 1] - HANG[j]); return y(j) * (1 - g) + y(j + 1) * g; };
}
/** Màu tóc ngay trên băng, lấy từ ảnh dán của đầu. */
function mauToc(sk, p, H, B, yb, S) {
  const im = [].concat(sk.userData.toon)[0].map, cv = document.createElement('canvas'), W = cv.width = cv.height = 512, x = cv.getContext('2d', { willReadFrequently: true }), uv = sk.geometry.attributes.uv, m = [[], [], []], F = v => v - Math.floor(v); x.drawImage(im.image, 0, 0, W, W); const d = x.getImageData(0, 0, W, W).data;
  for (let i = 0; i < uv.count; i++) { const px = p[i * 3] / H, pz = p[i * 3 + 2] / H - B.cz, a = Math.atan2(px, pz), t = (p[i * 3 + 1] / H - yb(a)) / B.cao; if (t < 1.3 || t > 3.4 || Math.hypot(px, pz) < S(a, t) * .9) continue; const q = ((im.flipY ? 1 - F(uv.getY(i)) : F(uv.getY(i))) * W | 0) * W + (F(uv.getX(i)) * W | 0); for (let j = 0; j < 3; j++) m[j].push(d[q * 4 + j]); }
  return m.map(v => v.sort((a, b) => a - b)[Math.floor(v.length * .5)] ?? 50);
}
// Lọn tóc: lá cong dày ở giữa, thuôn về ngọn, gốc chìm trong tóc. no: nở ra để làm nét viền.
function laToc([a0, t0, a1, t1, rong, cong], S, yb, B, H, no = 0) {
  const M = 16, K = 8, pos = [], uv = [], idx = [], do_ = Math.PI / 180, tam = s => { const a = (a0 + (a1 - a0) * s + cong * Math.sin(Math.PI * s)) * do_, t = t0 + (t1 - t0) * s, nhac = -.0120 + .0168 * muot(0, .42, s) - .0032 * muot(.62, 1, s), r = S(a, t) + nhac; return new V(Math.sin(a) * r, yb(a) + t * B.cao, B.cz + Math.cos(a) * r); };
  for (let j = 0; j <= M; j++) { const s = j / M, c = tam(s), d = tam(Math.min(1, s + .02)).sub(tam(Math.max(0, s - .02))).normalize(), n = new V(c.x, 0, c.z - B.cz).normalize(), b = new V().crossVectors(d, n).normalize(); n.crossVectors(b, d).normalize();
    const w = rong * 1.12 * Math.max(.015, 1 - s ** 1.75) / 2, day = .17 * w, ra = no * (j === M ? .25 : 1);
    for (let i = 0; i <= K; i++) { const g = i / K * TAU, cx = Math.cos(g), sy = Math.sin(g), q = c.clone().addScaledVector(b, cx * (w + ra)).addScaledVector(n, sy > 0 ? sy * (day * 1.7 + ra) : sy * (day * .5 + ra)); if (j === M) q.addScaledVector(d, no * .9); pos.push(q.x * H, q.y * H, q.z * H); uv.push(.5 + cx * .5, 1 - s); } }
  for (let j = 0; j < M; j++) for (let i = 0; i < K; i++) { const a = j * (K + 1) + i, b = a + K + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const n = g.attributes.normal, h = K + 1; for (let i = 0; i < h; i++) { const q = (M - 2) * h + i; for (const j of [M - 1, M]) n.setXYZ(j * h + i, n.getX(q), n.getY(q), n.getZ(q)); } return g;
}
function anhToc(k, mau) { // tóc: gốc và ngọn sẫm, giữa sáng, một vệt bóng
  const cv = document.createElement('canvas'), x = cv.getContext('2d'), map = new T.CanvasTexture(cv), m = f => `rgb(${mau.map(v => Math.min(255, Math.round(v * f))).join()})`; cv.width = 64; cv.height = 256; const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, m(.98)); g.addColorStop(.45, m(1.08)); g.addColorStop(1, m(.80)); x.fillStyle = g; x.fillRect(0, 0, 64, 256);
  x.fillStyle = m(.74); x.fillRect(0, 0, 15, 256); x.fillStyle = m(1.42); x.beginPath(); x.moveTo(34, 62); x.quadraticCurveTo(44, 96, 37, 138); x.quadraticCurveTo(30, 100, 34, 62); x.fill(); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; k.map.push(map); return map;
}
/** Thay lưới đầu bằng bản đã ép tóc; trả về hàm trả lại. chinh(x, y, z) → [x, y, z] mới hoặc null, theo phần chiều cao người. */
function thayDau(c, nghi, H, chinh) {
  const { sk, p } = nghi.dau, g0 = sk.geometry, g = g0.clone(), P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, bi = sk.skeleton.bones.indexOf(c.B.Head), v = new V();
  for (let i = 0; i < P.count; i++) { const q = chinh(p[i * 3] / H, p[i * 3 + 1] / H, p[i * 3 + 2] / H, i); if (!q) continue; v.set(q[0] * H, q[1] * H, q[2] * H).applyMatrix4(nghi.veDau); P.setXYZ(i, v.x, v.y, v.z); SI.setXYZW(i, bi, 0, 0, 0); SW.setXYZW(i, 1, 0, 0, 0); }
  const net = c.outlines[c.meshes.indexOf(sk)], v0 = net?.geometry; sk.geometry = g; if (net) net.geometry = c.luoiVien?.(g) ?? g; return () => { sk.geometry = g0; if (net) net.geometry = v0; g.dispose(); };
}

/** lam: các hàm dựng dùng chung của mu-3d.mjs. */
export function bangDau(c, id, { H, grad, nghi }, lam) {
  const vai = VAI[bangCua(id, c.key)]; if (KHAN[c.key]) return khanTrum(c, id, { H, grad, nghi }, lam, vai);
  const B = BANG[c.key], { sk, p } = nghi.dau, yb = a => B.ys + (B.yt - B.ys) * (1 + Math.cos(a)) / 2, tran = a => { const s = Math.sin(a), k = Math.cos(a); return (Math.abs(s / B.rx) ** 2.25 + Math.abs(k / (k > 0 ? B.rt : B.rs)) ** 2.25) ** (-1 / 2.25); };
  const S = doTam(p, sk.geometry.index, H, B, yb, tran), goc = lam.SAN[c.key];
  const M = goc ? { ...goc, tron: 1, vai: (m, y, z, x) => goc.vai(m, y, z) || (Math.min(...m) > 105 && Math.max(...m) - Math.min(...m) < 50 && y > .862 && z > B.cz && (Math.abs(Math.atan2(x, z - B.cz)) > .72 || Math.hypot(x, z - B.cz) > S(Math.atan2(x, z - B.cz), 0) * 1.06)), toc: (px, py, pz) => { const a = Math.atan2(px, pz - B.cz); return Math.abs(py - yb(a)) > B.cao * .85 && B.toc; } } : null;
  const san = M && lam.toSan(c, M, id, { H, nghi, grad }), k = lam.khungPhu(c, nghi, grad), map = tamVai(k, id, 2048, 224, vai.dai);
  // v chạy từ mép trên vòng ra mặt ngoài xuống mép dưới; hai mép lượn vào trong nên băng mỏng, chìm trong tóc
  const vong = (no, them) => lam.khep(lam.luoi(108, 14, (i, j) => { const a = (i - .5) * TAU, t = 1 - j * 2, r = S(a, t) + .0008 + no - .0062 * Math.abs(t) ** 6; return [Math.sin(a) * r * H, (yb(a) + t * (B.cao + them)) * H, (B.cz + Math.cos(a) * r) * H, i, 1 - j]; }), 108);
  k.them(vong(0, 0), vaiMat(k, map)); k.them(vong(.0021, .0023), k.toi(T.BackSide), false);
  if (B.la) { const toc = k.vai({ map: anhToc(k, mauToc(sk, p, H, B, yb, S)), side: T.FrontSide }), den = k.toi(T.BackSide); for (const l of B.la) { k.them(laToc(l, S, yb, B, H), toc); k.them(laToc(l, S, yb, B, H, .0019), den, false); } }
  const diem = B.kinh && c.model.userData.kinhMu, uv = sk.geometry.attributes.uv, laKinh = i => diem?.some(([u, v]) => Math.abs(uv.getX(i) - u) < 1e-4 && Math.abs(uv.getY(i) - v) < 1e-4);
  const tra = thayDau(c, nghi, H, (x, y, z, i) => { // tóc sau băng ép vào trong, sát hai mép phồng dần ra; lưỡi trai thu gọn sau băng
    const pz = z - B.cz, a = Math.atan2(x, pz), r = Math.hypot(x, pz), t = (y - yb(a)) / B.cao, R = S(a, t), laVai = M?.laVai(i), lem = Math.abs(t) - 1;
    if (laKinh(i)) return [x, y + B.kinh[0] * Math.max(0, Math.cos(a)), z + B.kinh[1] * Math.max(0, Math.cos(a))];
    if (B.luoi && Math.abs(a) < 1.4 && y > .866 && y < B.yt + .032 && r > R * (laVai ? 1.02 : 1.12)) return [Math.sin(a) * (R - .006), yb(a) + kep(t, -.7, .7) * B.cao, B.cz + Math.cos(a) * (R - .006)];
    if (B.ho && laVai && t > .7 && t < 2.6) { const q = Math.min(r, R - .008); return [Math.sin(a) * q, yb(a) + kep(t, -.7, .7) * B.cao, B.cz + Math.cos(a) * q]; }
    if (!B.gon && r > tran(a) * 1.02) return null; const toi = laVai && t > 1 && t < 2.8 ? R - .003 : lem <= .04 ? R - .0052 : t > 0 && lem < .7 ? R - .0052 + .013 * (lem / .7) : lem < .4 ? R - .0052 + .013 * (lem / .4) : 9; if (r <= toi) return null; const f = toi / r; return [x * f, y, B.cz + pz * f];
  });
  return () => { tra(); k.thao(); san?.(); };
}
/** Minh: khăn trùm kín đầu, in cảnh núi như tranh. Mũ lưỡi trai sẵn có nằm gọn bên trong. */
function khanTrum(c, id, { H, grad, nghi }, lam, vai) {
  const K = KHAN[c.key], S = { ...lam.SAN[c.key], tron: 1, toc: (x, y, z) => y < lam.khuon(K, 1).vanh(z) + .004 && [44, 40, 40] }, san = lam.toSan(c, S, id, { H, nghi, grad }), k = lam.khungPhu(c, nghi, grad), q = lam.khuon(K, 1), map = tamVai(k, id, 2048, 640, vai.khan);
  const vom = (no, xuong) => lam.khep(lam.luoi(96, 30, (i, w) => { const j = 1 - w, a = (i - .5) * TAU, vz = q.vanh(q.cz + Math.cos(a) * q.rz) - xuong, g = Math.max(0, (j - .06) / .94), h = Math.sin(g * Math.PI / 2), r = Math.pow(Math.max(0, 1 - h ** q.vuong), .5), cuon = j < .06 && !no ? 1 - .03 * (1 - j / .06) ** 2 : 1, dinh = q.dinh + no; return [Math.sin(a) * (q.rx * r * cuon + no * Math.min(1, r * 3)) * H, (vz + (dinh - vz) * h) * H, (q.cz + Math.cos(a) * (q.rz * r * cuon + no * Math.min(1, r * 3))) * H, i, h]; }), 96);
  k.them(vom(0, 0), vaiMat(k, map)); k.them(vom(.0021, 0), k.toi(T.BackSide), false);
  const mep = [...Array(72).keys()].map(i => { const a = i / 72 * TAU; return new V(Math.sin(a) * q.rx * .985 * H, (q.vanh(q.cz + Math.cos(a) * q.rz) - .0002) * H, (q.cz + Math.cos(a) * q.rz * .985) * H); }); k.them(new T.TubeGeometry(new T.CatmullRomCurve3(mep, true), 144, .00125 * H, 6, true), k.toi(T.FrontSide), false);
  const tra = thayDau(c, nghi, H, (px, y, z, i) => { const van = q.vanh(z), pz = z - q.cz, a = Math.atan2(px, pz), r = Math.hypot(px, pz), day = r / (Math.hypot(Math.sin(a) * q.rx, Math.cos(a) * q.rz));
    if (y > .90 && y < .962 && (Math.abs(a) < 1.3 && day > 1.02 || Math.abs(a) < .9 && S.laVai(i) && y > van - .02 && y < van + .012)) { const R = .90 / day, y2 = Math.max(y, van + .006); return [px * Math.min(1, R), y2, q.cz + pz * Math.min(1, R)]; }
    if (y <= van - .002 || q.F(px, y, z) <= .86) return null; let s0 = 0, s1 = 1; const y1 = Math.max(y - van, .002); for (let n = 0; n < 12; n++) { const s = (s0 + s1) / 2; if (q.F(px * s, van + y1 * s, q.cz + pz * s) > .84) s1 = s; else s0 = s; } return [px * s0, van + y1 * s0, q.cz + pz * s0]; });
  return () => { tra(); k.thao(); san(); };
}
