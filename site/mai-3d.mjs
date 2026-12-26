// Đồ Cánh Mai dựng khối riêng trong trận cho đúng tranh (portrait-ve.mjs): giày quai chéo cài bông mai, khăn cổ kết hoa của Camille,
// nơ buộc sau mũ Lan, dải tết và vành cánh hoa của Moon. Mảnh tranh dùng chung ở items/mu/mai-3d.webp (scripts/tu-do/dung-mai-3d.py).
import * as T from 'three';

const V = T.Vector3, TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), em = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const GACH = '#cd623c', GACH_DAM = '#a9492b', KEM = '#f7e8c8', VANG = '#e0a640', NAU = '#6e3322', TOI = 0x2b2030;
// Chỗ của từng mảnh trong mai-3d.webp: x, y, rộng, cao.
export const O = { hoa: [4, 4, 376, 376], hong: [388, 4, 248, 248], duoi: [651, 4, 362, 422], no: [[4, 443, 452, 570], [474, 444, 452, 567]] };
let _tranh; export const tranhMai = () => _tranh ??= (() => { const im = new Image(); im.src = new URL('./items/mu/mai-3d.webp', import.meta.url).href; return im.decode().then(() => im); })();
const tam = (W, H) => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const map = new T.CanvasTexture(cv); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; return { cv, x: cv.getContext('2d'), map }; };
// Tự sáng một phần cùng độ với vớ, băng tay của bộ (boc-da-3d.mjs) để nắng vàng không làm ngả màu.
const vai = (map, grad, them = {}) => new T.MeshToonMaterial({ map, gradientMap: grad, side: T.DoubleSide, alphaTest: .5, color: 0xa39c94, emissive: 0xfffaf2, emissiveMap: map, emissiveIntensity: .54, ...them });
const muc = () => new T.MeshBasicMaterial({ color: TOI, side: T.BackSide });

// ---- gom nhiều mặt cong vào một lưới. Mỗi mặt là hàm (i, j trong 0..1) → [x, y, z, u, v].
class Gom {
  constructor() { this.p = []; this.uv = []; this.n = []; this.i = []; this.net = []; }
  mat(N, M, f, { ra = null, net = true, kin = false } = {}) {
    const g = new T.BufferGeometry(), p = [], uv = [], ix = []; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const q = f(i / N, j / M); p.push(q[0], q[1], q[2]); uv.push(q[3], q[4]); }
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); const n = g.attributes.normal.array; g.dispose();
    if (kin) for (let j = 0; j <= M; j++) { const a = (j * (N + 1)) * 3, b = a + N * 3, s = [0, 1, 2].map(k => n[a + k] + n[b + k]), l = Math.hypot(...s) || 1; for (let k = 0; k < 3; k++) n[a + k] = n[b + k] = s[k] / l; }
    // mặt ngoài phải nhìn ra xa tâm (hoặc cùng hướng cho trước)
    const c = new V(); for (let k = 0; k < p.length; k += 3) c.add(new V(p[k], p[k + 1], p[k + 2])); c.multiplyScalar(3 / p.length); let tong = 0;
    for (let k = 0; k < p.length; k += 3) tong += ra ? n[k] * ra.x + n[k + 1] * ra.y + n[k + 2] * ra.z : n[k] * (p[k] - c.x) + n[k + 1] * (p[k + 1] - c.y) + n[k + 2] * (p[k + 2] - c.z);
    if (tong < 0) { for (let k = 0; k < n.length; k++) n[k] = -n[k]; for (let k = 0; k < ix.length; k += 3) [ix[k + 1], ix[k + 2]] = [ix[k + 2], ix[k + 1]]; }
    const goc = this.p.length / 3; for (const v of p) this.p.push(v); for (const v of n) this.n.push(v); for (const v of uv) this.uv.push(v); for (const v of ix) { this.i.push(v + goc); if (net) this.net.push(v + goc); } return this;
  }
  luoi(day = 0) { // day > 0: lưới nét viền, nở ra theo hướng mặt
    const g = new T.BufferGeometry(), p = day ? this.p.map((v, k) => v + this.n[k] * day) : this.p; g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2)); g.setIndex(day ? this.net : this.i); return g;
  }
}
// Mặt tranh hơi phồng: tâm, hai trục nằm (u sang phải, v lên trên), hướng nhìn n, độ phồng.
const matTranh = (g, [ox, oy, ow, oh], S, tam, u, v, n, ru, rv, phong, N = 12) => g.mat(N, N, (i, j) => { const a = i * 2 - 1, b = 1 - j * 2, r2 = Math.min(1, a * a + b * b), q = tam.clone().addScaledVector(u, a * ru).addScaledVector(v, b * rv).addScaledVector(n, phong * (1 - r2)); return [q.x, q.y, q.z, (ox + i * ow) / S[0], 1 - (oy + j * oh) / S[1]]; }, { ra: n, net: false });

// ---- giấu phần lưới gốc nằm dưới món mới: dồn tam giác khuất xuống cuối danh sách rồi chỉ vẽ phần trước, dữ liệu vẫn còn nguyên cho chỗ khác đo.
const khuat = new WeakMap();
function xep(g, ds) { const a = g.index.array, goc = khuat.get(g) ?? a.slice(); khuat.set(g, goc); const hien = [], an = []; for (let t = 0; t < goc.length; t += 3) (ds.some(q => q[goc[t]] && q[goc[t + 1]] && q[goc[t + 2]]) ? an : hien).push(goc[t], goc[t + 1], goc[t + 2]); if (!ds.length) { a.set(goc); g.setDrawRange(0, Infinity); khuat.delete(g); } else { a.set(hien); a.set(an, hien.length); g.setDrawRange(0, hien.length); } g.index.needsUpdate = true; }
const giau = new WeakMap();
export function giauLuoi(c, sk, dau) { // dau: Uint8Array theo điểm, 1 là khuất. Trả về hàm hiện lại.
  if (!sk.geometry.index || sk.geometry.groups.length) return () => {}; const ds = giau.get(sk) ?? []; giau.set(sk, ds); ds.push(dau); const g = sk.geometry, net = c.outlines[c.meshes.indexOf(sk)]?.geometry, lam = () => { xep(g, ds); if (net && net !== g && net.index) xep(net, ds); }; lam();
  return () => { const i = ds.indexOf(dau); if (i >= 0) ds.splice(i, 1); lam(); };
}
function ganDa(c, sk, geo, mat, si, sw, bong = true) { // lưới có xương dùng chung bộ xương với thân
  geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new T.Float32BufferAttribute(sw, 4)); const l = new T.SkinnedMesh(geo, mat); l.position.copy(sk.position); l.quaternion.copy(sk.quaternion); l.scale.copy(sk.scale); l.frustumCulled = false; l.castShadow = bong; sk.parent.add(l); l.bind(sk.skeleton, sk.bindMatrix); return l;
}
const gonXuong = w => { const b = [...w].sort((x, y) => y[1] - x[1]).slice(0, 4), t = b.reduce((s, q) => s + q[1], 0) || 1; return [[0, 1, 2, 3].map(k => b[k]?.[0] ?? 0), [0, 1, 2, 3].map(k => (b[k]?.[1] ?? 0) / t)]; };
const caoLuoi = c => { let h = 0; for (const m of c.meshes) { const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) h = Math.max(h, P.getY(i)); } return h; };

// ================= GIÀY =================
// Tấm vải dùng chung cho mọi người. Thân giày trải phẳng: ngang là gót → mũi, dọc là má ngoài → sống giày → má trong.
const TG = [2048, 1024], CHO = { than: [0, 0, 1024, 1024], de: [1032, 0, 1016, 200], quai: [1032, 210, 1016, 128], luoi: [1032, 348, 300, 330], hoa: [1344, 348, 330, 330], vang: [1700, 360, 60, 60], long: [1800, 360, 60, 60] };
let _giay; function vaiGiay() {
  if (_giay) return _giay; const { cv, x, map } = tam(...TG), net = (mau, day, ve, gach = []) => { x.strokeStyle = mau; x.lineWidth = day; x.setLineDash(gach); x.lineCap = x.lineJoin = 'round'; x.beginPath(); ve(); x.stroke(); x.setLineDash([]); }, to = (mau, ve) => { x.fillStyle = mau; x.beginPath(); ve(); x.closePath(); x.fill(); };
  x.fillStyle = GACH; x.fillRect(0, 0, ...TG);
  for (const m of [0, 1]) { // hai má giày đối xứng qua sống giày (dọc 512)
    x.save(); x.beginPath(); x.rect(0, m * 512, 1024, 512); x.clip(); if (m) { x.translate(0, 1024); x.scale(1, -1); } const q = (a, b) => [a * 1024, b * 512];
    x.fillStyle = KEM; x.fillRect(0, 0, 1024, 513);
    const duong = (ps, dau = true) => { if (dau) x.moveTo(...q(...ps[0])); else x.lineTo(...q(...ps[0])); for (let i = 1; i < ps.length; i += 3) x.bezierCurveTo(...q(...ps[i]), ...q(...ps[i + 1]), ...q(...ps[i + 2])); };
    // thân sau: mảng gạch từ gót chạy chéo lên chỗ cài quai
    const sau = [[.300, -.02], [.315, .20], [.350, .34], [.440, .50], [.455, .56], [.455, .62], [.440, .70]]; to(GACH, () => { duong(sau); x.lineTo(...q(0, .70)); x.lineTo(...q(0, -.02)); });
    const kemSau = [[.115, .30], [.17, .33], [.26, .44], [.345, .60], [.30, .66], [.18, .66], [.135, .64], [.115, .55], [.105, .42], [.115, .30]]; to(KEM, () => duong(kemSau)); net(NAU, 5, () => duong(kemSau));
    net(VANG, 20, () => duong(sau)); net(NAU, 4, () => { x.save(); x.translate(9, 0); duong(sau); x.restore(); }); net(NAU, 4, () => { x.save(); x.translate(-11, 0); duong(sau); x.restore(); });
    const got = [[.135, -.02], [.16, .10], [.13, .22], [.085, .32], [.06, .42], [.055, .55], [.06, .68]]; net(VANG, 14, () => duong(got)); net(NAU, 3.5, () => { x.save(); x.translate(8, 0); duong(got); x.restore(); });
    // sóng vàng và gạch ở má trước
    const song = [[.40, -.02], [.44, .14], [.47, .30], [.53, .31], [.60, .32], [.63, .10], [.80, .14]]; to(VANG, () => { duong(song); x.lineTo(...q(.80, -.02)); }); net(NAU, 4, () => duong(song));
    const song2 = [[.43, -.02], [.47, .10], [.50, .19], [.545, .19], [.61, .19], [.64, .03], [.80, .06]]; to(GACH, () => { duong(song2); x.lineTo(...q(.80, -.02)); }); net(NAU, 4, () => duong(song2));
    // mũi giày
    const mui = [[.725, -.02], [.72, .16], [.735, .30], [.765, .44], [.79, .60], [.80, .80], [.80, 1.02]]; to(GACH, () => { duong(mui); x.lineTo(...q(1.02, 1.02)); x.lineTo(...q(1.02, -.02)); }); net(NAU, 5, () => duong(mui)); net('rgba(90,36,22,.75)', 3.4, () => { x.save(); x.translate(17, 0); duong(mui); x.restore(); }, [10, 8]);
    // khung quanh lưỡi gà: bản gạch ôm ô kem ở sống giày
    const khung = [[.44, .60], [.50, .62], [.58, .64], [.655, .70], [.70, .76], [.712, .88], [.712, 1.02]]; to(GACH, () => { duong(khung); x.lineTo(...q(.44, 1.02)); }); net(NAU, 5, () => duong(khung)); net('rgba(90,36,22,.7)', 3.2, () => { x.save(); x.translate(-13, 9); duong(khung); x.restore(); }, [10, 8]);
    const o = [[.44, .80], [.52, .80], [.60, .80], [.64, .84], [.665, .88], [.668, .95], [.668, 1.02]]; to(KEM, () => { duong(o); x.lineTo(...q(.44, 1.02)); }); net(NAU, 5, () => duong(o));
    // cổ giày: đệm gạch, bên trong là vải lót sẫm
    x.fillStyle = '#d9744e'; x.fillRect(0, .66 * 512, .447 * 1024, .36 * 512); net(NAU, 5, () => { x.moveTo(...q(0, .66)); x.lineTo(...q(.447, .66)); x.lineTo(...q(.447, 1)); }); x.fillStyle = '#7d3524'; x.fillRect(0, .78 * 512, .425 * 1024, .25 * 512); net(NAU, 3, () => { x.moveTo(...q(0, .78)); x.lineTo(...q(.425, .78)); }); x.restore();
  }
  { const [a, b, w, h] = CHO.de, q = (u, v) => [a + u * w, b + v * h]; x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip(); x.fillStyle = KEM; x.fillRect(a, b, w, h); // đế: dưới gạch, giữa kem, một gợn vàng
    for (const [mau, y] of [[VANG, .56], [GACH, .70]]) { const ve = () => { for (let i = 0; i <= 120; i++) { const u = i / 120, t = u < .5 ? u * 2 : 2 - u * 2, d = mau === VANG ? .15 * em(.28, .40, t) * (1 - em(.55, .70, t)) + .10 * em(.72, .95, t) + .08 * (1 - em(0, .16, t)) : .10 * em(.34, .44, t) * (1 - em(.50, .62, t)) + .20 * em(.70, .92, t) + .16 * (1 - em(0, .2, t)); x[i ? 'lineTo' : 'moveTo'](...q(u, y - d + (mau === VANG ? .16 * em(.38, .48, t) * (1 - em(.5, .6, t)) : -.10 * em(.4, .46, t) * (1 - em(.48, .56, t))))); } }; to(mau, () => { ve(); x.lineTo(...q(1, 1)); x.lineTo(...q(0, 1)); }); net(NAU, 4, ve); } net('rgba(110,51,34,.55)', 3, () => { x.moveTo(...q(0, .20)); x.lineTo(...q(1, .20)); }); x.restore(); }
  { const [a, b, w, h] = CHO.quai; x.fillStyle = GACH; x.fillRect(a, b, w, h); for (const y of [0, h - 18]) { x.fillStyle = VANG; x.fillRect(a, b + y, w, 18); } for (const y of [19, h - 19]) net(NAU, 4, () => { x.moveTo(a, b + y); x.lineTo(a + w, b + y); }); x.fillStyle = 'rgba(255,205,160,.30)'; x.fillRect(a, b + 40, w, 14); }
  { const [a, b, w, h] = CHO.luoi; x.fillStyle = GACH; x.fillRect(a, b, w, h); x.fillStyle = KEM; x.beginPath(); x.roundRect(a + 30, b + 34, w - 60, h + 40, 46); x.save(); x.clip(); x.fillRect(a, b, w, h); x.restore(); x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip(); net(NAU, 5, () => x.roundRect(a + 30, b + 34, w - 60, h + 40, 46)); net('#2b2030', 17, () => { x.moveTo(a + 4, b + h); x.lineTo(a + 4, b + 6); x.lineTo(a + w - 4, b + 6); x.lineTo(a + w - 4, b + h); }); x.restore(); }
  x.fillStyle = VANG; x.fillRect(1690, 350, 80, 80); x.fillStyle = '#7d3524'; x.fillRect(1790, 350, 80, 80);
  x.clearRect(1338, 342, 342, 342); tranhMai().then(im => { x.drawImage(im, ...O.hoa, ...CHO.hoa); map.needsUpdate = true; }).catch(() => { /* chưa có bông mai */ });
  return _giay = map;
}
const uvO = ([a, b, w, h], i, j, S = TG) => [(a + i * w) / S[0], 1 - (b + j * h) / S[1]];
/** Giày Cánh Mai: dựng trọn đôi giày mới theo số đo bàn chân từng người, giấu đôi giày gốc. sk: lưới thân; F: FEET của người đó (cosmetics-3d.mjs). */
export function giayMai(c, sk, F, grad) {
  const P = sk.geometry.attributes.position, S = sk.geometry.attributes.skinIndex, W = sk.geometry.attributes.skinWeight, H = caoLuoi(c), an = new Uint8Array(P.count), g = new Gom(), si = [], sw = [], lotGiay = new Gom(), siL = [], swL = [], vo = Object.entries(c.dress8 || {}).find(([id, m]) => id.startsWith('vo-') && Array.isArray(m) && m[0]?.visible)?.[1][0].material; // lotGiay: ống vớ nối từ cổ chân vào trong giày, cùng vải với vớ đang mang
  for (const s of [1, -1]) {
    const ds = []; for (let i = 0; i < P.count; i++) { const x = P.getX(i) / H, y = P.getY(i) / H; if (x * s > 0 && y < .16) ds.push([i, x, y, P.getZ(i) / H]); } const de = ds.filter(v => v[2] < F.sole);
    let mx = 0, mz = 0, a = 0, b = 0, d = 0; for (const v of de) { mx += v[1] / de.length; mz += v[3] / de.length; } for (const v of de) { const x = v[1] - mx, z = v[3] - mz; a += x * x; b += x * z; d += z * z; }
    const goc = .5 * Math.atan2(2 * b, d - a), fx = Math.sin(goc), fz = Math.cos(goc), rx = fz * s, rz = -fx * s, dai = v => (v[1] - mx) * fx + (v[3] - mz) * fz, ngang = v => (v[1] - mx) * rx + (v[3] - mz) * rz; // f: gót → mũi, r: ra má ngoài
    let d0 = 9, d1 = -9; for (const v of de) { const q = dai(v); d0 = Math.min(d0, q); d1 = Math.max(d1, q); } d0 -= .002; d1 += .003; const L = d1 - d0;
    // số đo theo từng nấc dọc bàn chân: bề ngang hai bên, độ cao mu giày
    const N = 17, ra = [], trong = [], cao = [], xuong = []; for (let k = 0; k < N; k++) { const t = k / (N - 1), gan = ds.filter(v => Math.abs((dai(v) - d0) / L - t) < .06), thap = gan.filter(v => v[2] < .042).map(ngang); ra.push(thap.length ? Math.max(...thap) : null); trong.push(thap.length ? Math.min(...thap) : null); const g2 = (ra[k] + trong[k]) / 2, tr = gan.filter(v => v[2] < .1 && Math.abs(ngang(v) - g2) < .016).map(v => v[2]).sort((p, q) => p - q); cao.push(tr.length ? tr[Math.floor(tr.length * .92)] : null);
      const w = new Map(); for (const v of gan) if (v[2] < .05) for (let n = 0; n < 4; n++) { const q = W.getComponent(v[0], n); if (q > 0) w.set(S.getComponent(v[0], n), (w.get(S.getComponent(v[0], n)) || 0) + q); } xuong.push(w); }
    for (const m of [ra, trong]) { const i0 = 3, i1 = N - 5; for (let k = 0; k < i0; k++) m[k] = m[i0]; for (let k = i1 + 1; k < N; k++) m[k] = m[i1] + (m[i1] - m[i1 - 2]) * .5 * (k - i1) * .6; for (let v = 0; v < 2; v++) m.splice(0, N, ...m.map((q, k) => (m[Math.max(0, k - 1)] + 2 * q + m[Math.min(N - 1, k + 1)]) / 4)); }
    const doc = (m, t) => { const q = clamp(t) * (N - 1), k = Math.min(N - 2, Math.floor(q)); return m[k] + (m[k + 1] - m[k]) * (q - k); };
    const khep = t => t < .19 ? Math.pow(Math.max(0, 1 - Math.pow(1 - t / .19, 2.4)), 1 / 2.4) : t > .70 ? Math.pow(Math.max(0, 1 - Math.pow((t - .70) / .30, 2.5)), 1 / 2.5) : 1;
    const co = Math.max(.060, F.heel), mu = t => Math.max(.036, .5 * doc(cao.map(v => v ?? .04), t) + .5 * (.074 - .040 * em(.45, .95, t))) + .002; // độ cao mu giày, vuốt qua chỗ dây buộc cũ
    const mu0 = Math.max(mu(.52), co + .004), dinh = t => { if (t < .46) return co + .006 * (1 - em(.0, .10, t)) - .010 * em(.06, .20, t) * (1 - em(.26, .44, t)) + (mu0 - co) * em(.30, .46, t); const v = mu0 + (mu(t) - mu0) * em(.46, .62, t); return t > .82 ? .020 + (v - .020) * Math.pow(Math.max(0, 1 - Math.pow((t - .82) / .18, 2.3)), 1 / 2.3) : v; };
    const ve = (t, l, y) => { const A = d0 + t * L; return [(mx + fx * A + rx * l) * H, y * H, (mz + fz * A + rz * l) * H]; };
    // mặt thân giày: t dọc, f 0 má ngoài → .5 sống giày → 1 má trong
    const mat = (t, f, nho = 0) => { const R = doc(ra, t), M = doc(trong, t), giua = (R + M) / 2, w = (R - M) / 2 * khep(t) * .985, sauu = 1 - em(.36, .56, t), h = dinh(t) - .012, al = f * Math.PI, c1 = Math.cos(al), s1 = Math.sin(al), ex = 2 / (2.5 + 2.6 * sauu), ey = 2 / (2.3 + 2.6 * sauu), X = Math.sign(c1) * Math.pow(Math.abs(c1), ex), Y = Math.pow(Math.abs(s1), ey), vat = 1 - (.24 * sauu + .02) * Y; return ve(t, giua + (w * X * vat) * (1 + nho * 14 * Math.abs(c1)), .012 + h * Y + nho * s1); };
    const tau = i => (1 - Math.cos(Math.PI * i)) / 2, bat = g.p.length / 3; g.mat(44, 30, (i, j) => [...mat(tau(i), j), ...uvO(CHO.than, .002 + i * .996, j)]);
    // đế: vòng quanh bàn chân, hơi bè ra ngoài thân giày, mũi và gót hếch nhẹ
    const vong = u => { const q = u < .5 ? u * 2 : 2 - u * 2, t = tau(q), R = doc(ra, t), M = doc(trong, t), w = (R - M) / 2 * khep(t); return [t, (R + M) / 2, u < .5 ? w : -w]; };
    const RING = [[0, 0, 1], [.82, 0, 1], [.95, .0004, 1], [1.02, .003, .90], [1.05, .0075, .62], [1.055, .0125, .38], [1.035, .0170, .12], [.99, .0188, 0], [.90, .0190, 0]];
    g.mat(64, RING.length - 1, (u, j) => { const [k, y, v] = RING[Math.round(j * (RING.length - 1))], [t, giua, w] = vong(u), tt = .5 + (t - .5) * (1 + (k - 1) * .42), len = .0045 * em(.84, 1, t) + .0040 * (1 - em(0, .16, t)); return [...ve(tt, giua + w * k, y * (1 + (y > .004 ? len * 34 : 0)) + (y <= .004 ? len * .55 * em(.9, 1, Math.abs(t - .5) * 2) : 0)), ...uvO(CHO.de, .002 + u * .996, clamp(v, .01, .99))]; }, { kin: true });
    // quai: dải nổi trên mặt giày, mép ôm xuống
    const quai = (duong, rong, day) => { const M = 26, tim = i => duong(i), diem = (i, v) => { const [t, f] = tim(i), e = .004, [t1, f1] = tim(Math.min(1, i + e)), [t0, f0] = tim(Math.max(0, i - e)), dt = t1 - t0, df = (f1 - f0) * .62, l = Math.hypot(dt, df) || 1; return [t - df / l * v * rong, f + dt / l * v * rong / .62]; }; const PR = [[-1, 0], [-1, 1], [-.5, 1.12], [0, 1.16], [.5, 1.12], [1, 1], [1, 0]]; g.mat(M, PR.length - 1, (i, j) => { const [v, h] = PR[Math.round(j * (PR.length - 1))], [t, f] = diem(i, v); return [...mat(t, f, day * h), ...uvO(CHO.quai, i, v / 2 * .97 + .5)]; }); };
    quai(i => [.42 + .30 * i, .10 + .80 * i], .044, .0028); quai(i => [.525 - .015 * Math.sin(i * Math.PI) - .035 * i, .12 + .78 * i], .050, .0056);
    { // lưỡi gà nhô lên trước cổ chân
      const chanT = ds.filter(v => v[2] > .085 && v[2] < .13), truoc = chanT.length ? (Math.max(...chanT.map(dai)) - d0) / L : .40, giua = (doc(ra, .45) + doc(trong, .45)) / 2, day0 = mu0 - .012, tren = Math.max(co, mu0) + .015; g.mat(12, 9, (i, j) => { const l = i * 2 - 1, k = 1 - j, t = .475 + (truoc + .072 - .475) * k ** .8 - .055 * l * l * (.4 + .6 * k); return [...ve(t, giua + l * .0165 * (1 + .12 * k), day0 + (tren - day0) * k - .004 * Math.abs(l) ** 4 * k), ...uvO(CHO.luoi, i, clamp(j, .01, .99))]; }, { ra: new V(fx, .6, fz), net: false }); g.mat(12, 2, (i, j) => { const l = i * 2 - 1, t = .475 + (truoc + .072 - .475) - .055 * l * l - .03 * j; return [...ve(t, giua + l * .0165 * 1.12, tren - .004 * Math.abs(l) ** 4 + .003 * Math.sin(j * Math.PI)), ...uvO(CHO.luoi, i, .02)]; }, { ra: new V(0, 1, 0), net: false }); }
    { // quai gót
      const giua = (doc(ra, .1) + doc(trong, .1)) / 2, y0 = dinh(.02) - .012; g.mat(14, 8, (i, j) => { const q = i * Math.PI, u = j * TAU, r = .0030, y = y0 + .0150 * Math.sin(q) + r * Math.cos(u) * Math.sin(q), t = .035 - .040 * Math.cos(q) * .9 - .02; return [...ve(t + r * Math.cos(u) * -Math.cos(q) / L, giua + Math.sin(u) * .0058, y), ...uvO(CHO.vang, .5, .5)]; }); }
    { // bông mai cài ở đầu quai, má ngoài
      const A = new V(...mat(.500, .165, .0088)), B = new V(...mat(.520, .165, .0088)), D = new V(...mat(.500, .195, .0088)), u = B.sub(A).normalize(), v = D.sub(A); v.addScaledVector(u, -v.dot(u)).normalize(); const n = new V().crossVectors(u, v); const ngoai = new V(rx, .35, rz); if (n.dot(ngoai) < 0) n.negate(); const uu = new V().crossVectors(v, n).normalize(); matTranh(g, CHO.hoa, TG, A.addScaledVector(n, .001 * H), uu, v, n, .0158 * H, .0158 * H, .0045 * H); }
    // xương: theo nấc dọc bàn chân, mọi điểm cùng nấc đi cùng nhau nên giày gập ở mũi mà không méo
    for (let i = bat; i < g.p.length / 3; i++) { const t = clamp(((g.p[i * 3] / H - mx) * fx + (g.p[i * 3 + 2] / H - mz) * fz - d0) / L), q = t * (N - 1), k = Math.min(N - 2, Math.floor(q)), w = new Map(); for (const [m, he] of [[xuong[k], 1 - q + k], [xuong[k + 1], q - k]]) { let tg = 0; for (const v of m.values()) tg += v; if (tg) for (const [b1, v] of m) w.set(b1, (w.get(b1) || 0) + v / tg * he); } const [x1, w1] = gonXuong(w); si.push(...x1); sw.push(...w1); }
    let chan = ds.filter(v => v[2] > .085 && v[2] < .135); if (chan.length < 12) chan = ds.filter(v => v[2] > .078 && v[2] < .16); const cx = chan.length ? [Math.min(...chan.map(dai)), Math.max(...chan.map(dai)), Math.min(...chan.map(ngang)), Math.max(...chan.map(ngang))] : null, ngoai = v => cx && Math.hypot((dai(v) - (cx[0] + cx[1]) / 2) / (cx[1] - cx[0]), (ngang(v) - (cx[2] + cx[3]) / 2) / (cx[3] - cx[2])) > .485;
    if (cx) { const gan = ds.filter(v => v[2] > .076 && v[2] < .104 && !ngoai(v)), q0 = gan.length > 10 ? [Math.min(...gan.map(dai)), Math.max(...gan.map(dai)), Math.min(...gan.map(ngang)), Math.max(...gan.map(ngang))] : cx, da = (q0[0] + q0[1]) / 2, db = (q0[2] + q0[3]) / 2, ra1 = (q0[1] - q0[0]) / 2, rb1 = (q0[3] - q0[2]) / 2; // cổ giày có đệm, ôm quanh cổ chân
      const b0_ = g.p.length / 3; g.mat(40, 12, (i, j) => { const q = i * TAU, u = j * TAU, day = .0058 + .0050 * Math.cos(u), A = da + Math.cos(q) * (ra1 + day), B = db + Math.sin(q) * (rb1 + day); return [(mx + fx * A + rx * B) * H, (dinh(clamp((A - d0) / L, .06, .40)) - .0035 + .0095 * Math.sin(u)) * H, (mz + fz * A + rz * B) * H, ...uvO(CHO.quai, .5, .44 + .1 * Math.cos(u))]; }); const [x1, w1] = gonXuong(xuong[3]); for (let i = b0_; i < g.p.length / 3; i++) { si.push(...x1); sw.push(...w1); } }
    if (cx) { const [a0, a1, b0, b1] = cx, da = (a0 + a1) / 2, db = (b0 + b1) / 2; lotGiay.mat(20, 3, (i, j) => { const q = i * TAU, k = vo ? .93 + .05 * j : .84 + .04 * j, A = da + Math.cos(q) * (a1 - a0) / 2 * k, B = db + Math.sin(q) * (b1 - b0) / 2 * k; return [(mx + fx * A + rx * B) * H, ((vo ? .106 : .079) - (vo ? .062 : .035) * j) * H, (mz + fz * A + rz * B) * H, i, .03]; }, { net: false }); const [x1, w1] = gonXuong(xuong[3]); for (let i = 0; i < 21 * 4; i++) { siL.push(...x1); swL.push(...w1); } }
    for (const v of ds) { const t = (dai(v) - d0) / L; if (v[2] < dinh(clamp(t)) - .006 || v[2] < (vo ? .098 : .074) && ngoai(v) || t > (vo ? .41 : .49) && v[2] < .105 || t < .06 && v[2] < (vo ? .095 : .078)) an[v[0]] = 1; }
  }
  const lot = lotGiay.p.length ? ganDa(c, sk, lotGiay.luoi(), vo || new T.MeshToonMaterial({ color: 0xf0eeea, gradientMap: grad, side: T.DoubleSide }), siL, swL, false) : null;
  const ra = [ganDa(c, sk, g.luoi(), vai(vaiGiay(), grad), si, sw), ganDa(c, sk, g.luoi(.0030 * H), muc(), si, sw, false)], hien = giauLuoi(c, sk, an);
  return () => { hien(); if (lot) { lot.parent?.remove(lot); lot.geometry.dispose(); if (!vo) lot.material.dispose(); } ra.forEach(l => { l.parent?.remove(l); l.geometry.dispose(); l.material.dispose(); }); };
}

// ================= KHĂN CỔ CAMILLE =================
/** Khăn quấn cổ, bông hồng vải cài mai vàng và hai đuôi khăn thay cho chiếc nơ. no: các điểm của nơ cũ (Uint8Array) để giấu đi. */
export function khanMai(c, sk, no, grad) {
  const P = sk.geometry.attributes.position, S = sk.geometry.attributes.skinIndex, W = sk.geometry.attributes.skinWeight, H = caoLuoi(c), g = new Gom(), gan = []; for (let i = 0; i < P.count; i++) { const y = P.getY(i) / H; if (!no[i] && y > .70 && y < .88 && Math.abs(P.getX(i)) / H < .10) gan.push([i, P.getX(i) / H, y, P.getZ(i) / H]); }
  const TK = [1024, 1024], { cv, x, map } = tam(...TK), dai = [0, 0, 1024, 330], hong = [0, 340, 300, 300], duoi = [320, 340, 560, 653]; x.fillStyle = GACH; x.fillRect(0, 0, 1024, 334);
  { const net = (mau, day, ds) => { x.strokeStyle = mau; x.lineWidth = day; x.lineCap = 'round'; x.beginPath(); x.moveTo(ds[0], ds[1]); x.bezierCurveTo(...ds.slice(2)); x.stroke(); }; // nếp khăn chạy chéo quanh cổ, mép dưới viền vàng
    for (const [a, b] of [[0, 40], [150, 150], [330, 60], [520, 170], [700, 70], [860, 180]]) { net('rgba(255,190,150,.38)', 26, [a, b + 30, a + 90, b + 5, a + 200, b + 60, a + 300, b + 25]); net('rgba(110,40,26,.55)', 9, [a - 10, b + 62, a + 90, b + 30, a + 210, b + 96, a + 310, b + 55]); net('rgba(110,40,26,.35)', 5, [a + 40, b + 95, a + 130, b + 75, a + 200, b + 120, a + 260, b + 96]); }
    x.fillStyle = VANG; x.fillRect(0, 288, 1024, 16); x.fillStyle = NAU; x.fillRect(0, 284, 1024, 4); x.fillRect(0, 304, 1024, 4); }
  x.clearRect(0, 335, 1024, 689); tranhMai().then(im => { x.drawImage(im, ...O.hong, ...hong); x.drawImage(im, ...O.duoi, ...duoi); map.needsUpdate = true; }).catch(() => { /* chưa có hoa */ });
  const HOA = .62, cz = -.0135; const vong = q => { const t = Math.atan2(Math.sin(q - HOA), Math.cos(q - HOA)), thu = Math.exp(-((t / .38) ** 2)), f = (1 + Math.cos(q)) / 2; return { y: .8475 - .0215 * f ** 1.2, h: .0160 * (1 - .32 * thu), r: .0375 + .0035 * f }; }; for (const q of gan) { const X = q[1], Z = q[3] - cz, r = Math.hypot(X, Z), v = vong(Math.atan2(X, Z)); if (r < .052 && q[2] > v.y - v.h * .8 && q[2] < v.y + v.h + .011) no[q[0]] = 1; } // cổ áo đứng gốc nằm trong khăn
  g.mat(72, 14, (i, j) => { const q = (i - .5) * TAU, v = vong(q), a = j * TAU, nep = .0011 * Math.cos(3 * a + 2.2 * Math.sin(q * 1.5) + 5 * q / 2) * (1 - Math.exp(-(((q - Math.PI) / .3) ** 2)) ) , rr = v.r + (Math.cos(a) > 0 ? .0052 + nep : .0125) * Math.cos(a) - .0030 * Math.sin(a) * 1.0, y = v.y + v.h * Math.sin(a); return [Math.sin(q) * rr * H, y * H, (cz + Math.cos(q) * rr * 1.02) * H, ...uvO(dai, i, a < Math.PI / 2 ? .5 - Math.sin(a) * .48 : a > Math.PI * 1.5 ? .5 - Math.sin(a) * .48 : .5 - Math.sin(a) * .42, TK)]; });
  { const v = vong(HOA), n = new V(Math.sin(HOA), .10, Math.cos(HOA)).normalize(), t = new V(Math.sin(HOA) * (v.r + .0080), v.y - .006, cz + Math.cos(HOA) * (v.r + .0080)).multiplyScalar(H), u = new V(Math.cos(HOA), 0, -Math.sin(HOA)), len = new V().crossVectors(n, u).normalize(); if (len.y < 0) len.negate();
    g.mat(24, 3, (i, j) => { const q = i * TAU, rr = [.0215, .0208, .0165, 0][Math.round(j * 3)], cao = [-.006, .0005, .0035, .0045][Math.round(j * 3)], p = t.clone().addScaledVector(u, Math.cos(q) * rr * H).addScaledVector(len, Math.sin(q) * rr * H).addScaledVector(n, cao * H - .0015 * H); return [p.x, p.y, p.z, .02 + .01 * i, .98]; }); // đài hoa dày phía sau tranh
    matTranh(g, hong, TK, t.clone().addScaledVector(n, .0016 * H), u, len, n, .0222 * H, .0222 * H, .0050 * H);
    // hai đuôi khăn rủ trên ngực: tấm vải bám theo mặt áo
    const ngucZ = (px, py) => { let m = -9; for (const q of gan) if (Math.abs(q[1] - px) < .011 && Math.abs(q[2] - py) < .011) m = Math.max(m, q[3]); return m; }, x0 = t.x / H, y0 = t.y / H + .004, rong = .0700, cao = rong * duoi[3] / duoi[2], N = 12, M = 16, z = []; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) z.push(ngucZ(x0 + (i / N - .41) * rong, y0 - j / M * cao));
    for (let v = 0; v < 6; v++) for (let k = 0; k < z.length; k++) { const j = Math.floor(k / (N + 1)), i = k % (N + 1), l = [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]].filter(([p, q]) => p >= 0 && p <= N && q >= 0 && q <= M).map(([p, q]) => z[q * (N + 1) + p]).filter(w => w > -1); if (l.length) { const tb = l.reduce((p, q) => p + q) / l.length; z[k] = z[k] < -1 ? tb : Math.max(z[k], tb * .5 + z[k] * .5); } }
    g.mat(N, M, (i, j) => { const k = Math.round(j * M) * (N + 1) + Math.round(i * N), day = .0050 + .0045 * (1 - j) ** 3 + .0014 * Math.sin(i * 9 + j * 3) * j; return [(x0 + (i - .41) * rong) * H, (y0 - j * cao) * H, (z[k] + day) * H, ...uvO(duoi, i, j, TK)]; }, { ra: new V(0, 0, 1), net: false }); }
  const si = [], sw = []; for (let i = 0; i < g.p.length; i += 3) { const p = [g.p[i] / H, g.p[i + 1] / H, g.p[i + 2] / H], ds = gan.map(q => [(q[1] - p[0]) ** 2 + (q[2] - p[1]) ** 2 + (q[3] - p[2]) ** 2, q[0]]).sort((a, b) => a[0] - b[0]).slice(0, 10), w = new Map(); for (const [d, v] of ds) for (let n = 0; n < 4; n++) { const he = W.getComponent(v, n) / (d + 2e-5); if (he > 0) w.set(S.getComponent(v, n), (w.get(S.getComponent(v, n)) || 0) + he); } const [a, b] = gonXuong(w); si.push(...a); sw.push(...b); }
  const ra = [ganDa(c, sk, g.luoi(), vai(map, grad), si, sw), ganDa(c, sk, g.luoi(.0028 * H), muc(), si, sw, false)], hien = giauLuoi(c, sk, no);
  return () => { hien(); ra.forEach(l => { l.parent?.remove(l); l.geometry.dispose(); l.material.dispose(); }); map.dispose(); };
}

// ================= ĐỒ TRÊN MŨ: gắn cứng vào đầu. k: khungPhu của mu-3d.mjs; diem: các điểm vải mũ [_, x, y, z, bán kính, hướng 0..179, có phải lưỡi trai] theo phần chiều cao người =================
let _vaiMu; function vaiMu() { // gạch, kem, bông mai trên một tấm
  if (_vaiMu) return _vaiMu; const { cv, x, map } = tam(512, 512); x.fillStyle = GACH; x.fillRect(0, 0, 512, 140); x.fillStyle = KEM; x.fillRect(150, 0, 362, 140);
  { const g = x.createLinearGradient(0, 0, 140, 0); g.addColorStop(0, GACH_DAM); g.addColorStop(.35, GACH); g.addColorStop(.6, '#dd7a52'); g.addColorStop(1, GACH); x.fillStyle = g; x.fillRect(0, 0, 144, 140); x.fillStyle = 'rgba(110,40,26,.55)'; x.fillRect(0, 66, 144, 7); }
  { const [a, b, w, h] = [300, 0, 212, 140]; x.fillStyle = GACH; x.fillRect(a, b, w, h); x.fillStyle = VANG; x.fillRect(a, 62, w, 12); x.fillStyle = NAU; x.fillRect(a, 59, w, 3); x.fillRect(a, 74, w, 3); x.fillStyle = KEM; x.fillRect(a, 104, w, 36); x.fillStyle = NAU; x.fillRect(a, 101, w, 3); } // vành cánh hoa: gạch, chỉ vàng, mép kem
  x.clearRect(0, 146, 512, 366); tranhMai().then(im => { x.drawImage(im, ...O.hoa, 4, 150, 356, 356); map.needsUpdate = true; }).catch(() => { /* chưa có bông mai */ }); return _vaiMu = map;
}
const TM = [512, 512], O_GACH = [6, 4, 132, 130], O_KEM = [170, 10, 100, 110], O_VANH = [306, 1, 200, 137], O_HOA = [4, 150, 356, 356];
// Chiếc lá vải: từ gốc a, chạy theo huong, bản rộng theo ngang, phồng theo day.
const la = (g, a, huong, ngang, dai, rong, day, o, nhon = 1) => { const n = new V().crossVectors(huong, ngang).normalize(); g.mat(14, 10, (i, j) => { const q = j * TAU, w = Math.pow(Math.sin(Math.PI * Math.pow(i, .72)), nhon) * (1 - i * .15), p = a.clone().addScaledVector(huong, i * dai).addScaledVector(ngang, Math.cos(q) * rong * w).addScaledVector(n, Math.sin(q) * day * (w * .8 + .2 * (1 - i))); return [p.x, p.y, p.z, ...uvO(o, i, .5 + Math.cos(q) * .48, TM)]; }); };
function ganMu(k, g, H, grad) { k.them(g.luoi(), vai(vaiMu(), grad)); k.them(g.luoi(.0022 * H), muc(), false); }
const quanh = (diem, a0, a1, loc = () => true) => { const l = Array.from({ length: 180 }, () => []); for (const q of diem) if (loc(q)) l[q[5]].push(q); const r = []; for (let a = a0; a <= a1; a += 2) { const k = Math.round(a / 2 + 90), v = [-1, 0, 1].flatMap(d => l[(k + d + 180) % 180]); if (v.length) r.push([a, v]); } return r; };
/** Lan: nơ buộc hai tai khăn phía sau bên trái nửa mũ. */
export function noLan(k, diem, cz, H, grad) {
  const [, v] = quanh(diem, 116, 130)[2] ?? []; if (!v) return; const a = 120 * Math.PI / 180, ys = v.map(q => q[2]), y = (Math.min(...ys) + Math.max(...ys)) / 2, r = Math.max(...v.map(q => q[4])), ra = new V(Math.sin(a), 0, Math.cos(a)), sau = new V(Math.cos(a), 0, -Math.sin(a)), len = new V(0, 1, 0), t = new V(Math.sin(a) * (r + .003), y + .004, cz + Math.cos(a) * (r + .003)).multiplyScalar(H), g = new Gom();
  const h1 = new V().addScaledVector(len, .86).addScaledVector(ra, .46).addScaledVector(sau, -.12).normalize(), h2 = new V().addScaledVector(len, .22).addScaledVector(ra, .72).addScaledVector(sau, .62).normalize(), n1 = new V().crossVectors(h1, ra).normalize(), n2 = new V().crossVectors(h2, len).normalize().cross(h2).normalize();
  la(g, t.clone(), h1, n1, .046 * H, .0125 * H, .0036 * H, O_GACH); la(g, t.clone(), h2, n2, .048 * H, .0120 * H, .0036 * H, O_GACH);
  g.mat(12, 8, (i, j) => { const q = i * TAU, p = (j - .5) * Math.PI, d = new V().addScaledVector(sau, Math.cos(q) * Math.cos(p) * .0090).addScaledVector(len, Math.sin(p) * .0098).addScaledVector(ra, Math.sin(q) * Math.cos(p) * .0075); return [t.x + d.x * H, t.y + d.y * H, t.z + d.z * H, ...uvO(O_GACH, .55 + .1 * i, .1 + .3 * j, TM)]; }); ganMu(k, g, H, grad);
}
/** Moon: dải tết chạy trên mép nửa mũ, vành xẻ cánh hoa, bông mai cài lệch bên trái. ria: đường mép lưỡi trai (V, đã nhân H). */
export function muMoon(k, diem, ria, cz, H, grad) {
  const g = new Gom(), tren = quanh(diem, -96, 96, q => !q[6]).map(([a, v]) => { v.sort((p, q) => q[2] - p[2]); const w = v.slice(0, Math.max(3, v.length >> 3)); return [a, w.reduce((s, q) => s + q[2], 0) / w.length, Math.max(...w.map(q => q[4]))]; });
  if (tren.length > 20) { let d = tren.map(([a, y, r]) => { const q = a * Math.PI / 180; return new V(Math.sin(q) * (r + .0025), y - .0055, cz + Math.cos(q) * (r + .0025)).multiplyScalar(H); }); for (let n = 0; n < 16; n++) d = d.map((p, i) => i && i < d.length - 1 ? p.clone().multiplyScalar(2).add(d[i - 1]).add(d[i + 1]).multiplyScalar(.25) : p);
    const cong = new T.CatmullRomCurve3(d), L = cong.getLength(), N = Math.round(L / (.0105 * H)); for (let i = 0; i < N; i++) for (const s of [0, 1]) { const mo = .45 + .55 * Math.min(1, Math.min(i, N - 1 - i) / 4), p = cong.getPointAt((i + .5 * s + .25) / N), t = cong.getTangentAt((i + .5 * s + .25) / N), ra = p.clone().setY(0).sub(new V(0, 0, cz * H)).normalize(), len = new V().crossVectors(t, ra).normalize(); if (len.y < 0) len.negate(); const huong = t.clone().addScaledVector(len, s ? .85 : -.85).normalize(), ngang = new V().crossVectors(huong, ra).normalize(); la(g, p.clone().addScaledVector(huong, -.0075 * H).addScaledVector(len, (s ? -1 : 1) * .0012 * H), huong, ngang, .0165 * H * mo, .0046 * H * mo, .0040 * H * mo, (i + s) % 2 ? O_KEM : O_GACH, .7); } }
  if (ria.length > 4) { const cong = new T.CatmullRomCurve3(ria), CANH = 5; g.mat(90, 6, (i, j) => { const p = cong.getPointAt(.10 + .80 * i), ra = p.clone().setY(0).sub(new V(0, 0, cz * H)).normalize(), f = Math.abs(Math.sin(i * Math.PI * CANH)) ** .55, dau = em(0, .06, Math.min(i, 1 - i)), giua = em(0, .30, Math.min(i, 1 - i)), w = -.012 + (.0128 + .0030 * giua + .0150 * f * (.12 + .88 * giua)) * j * dau; p.addScaledVector(ra, w * H); p.y += (.0012 + .0016 * (1 - j) - .0040 * Math.max(0, w) / .01 * .6) * H; return [p.x, p.y, p.z, ...uvO(O_VANH, i, j, TM)]; }, { ra: new V(0, 1, 0) }); }
  const c = tren.find(q => q[0] >= 34); if (c) { const q = c[0] * Math.PI / 180, n = new V(Math.sin(q), .42, Math.cos(q)).normalize(), t = new V(Math.sin(q) * (c[2] + .0075), c[1] - .004, cz + Math.cos(q) * (c[2] + .0075)).multiplyScalar(H), u = new V(Math.cos(q), 0, -Math.sin(q)), v = new V().crossVectors(n, u).normalize(); if (v.y < 0) v.negate(); matTranh(g, O_HOA, TM, t, u, v, n, .0215 * H, .0215 * H, .0060 * H); }
  ganMu(k, g, H, grad);
}
