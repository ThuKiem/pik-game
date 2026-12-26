// Vớ và băng tay trong trận: ống vải bọc sát da. Mỗi vòng ống lấy đúng bề mặt chân tay của nhân vật (bắn tia từ giữa xương ra da), nên ôm khít, không loe như ống nước;
// trọng số xương lấy theo chính miếng da bên dưới, nên gập cổ tay, cổ chân thì vải gập theo.
import * as T from 'three';
import { nhanVatNu } from './shop-art.mjs';

const V = T.Vector3, TAU = Math.PI * 2, clamp = v => Math.min(1, Math.max(0, v));
/** Đoạn chân tay từ khớp tu tới khớp den, trong không gian gốc của lưới thân: trục, chiều dài, các tam giác da quanh trục. */
export function khucDa(c, tu, den) {
  const sk = c.meshes[0], g = sk.geometry, P = g.attributes.position, S = g.attributes.skinIndex, W = g.attributes.skinWeight, ix = g.index, bo = sk.skeleton, nguoc = sk.bindMatrix.clone().invert();
  const khop = n => new V().setFromMatrixPosition(bo.boneInverses[bo.bones.indexOf(c.B[n])].clone().invert()).applyMatrix4(nguoc), a = khop(tu), b = khop(den), truc = b.clone().sub(a), L = truc.length(); truc.divideScalar(L);
  const gan = new Set(); for (const goc of [tu, den]) c.B[goc].traverse(o => { if (o.isBone) gan.add(bo.bones.indexOf(o)); }); const cha = bo.bones.indexOf(c.B[tu].parent);
  const nang = new Float32Array(P.count); for (let i = 0; i < P.count; i++) for (let k = 0; k < 4; k++) { const j = S.getComponent(i, k); if (gan.has(j) || j === cha) nang[i] += W.getComponent(i, k); }
  const tam = [], v = new V(), n = ix ? ix.count : P.count; for (let t = 0; t < n; t += 3) { const q = [0, 1, 2].map(k => ix ? ix.getX(t + k) : t + k); if (q.every(i => nang[i] > .5)) tam.push({ q, d: q.map(i => { v.fromBufferAttribute(P, i).sub(a); return [v.x, v.y, v.z, v.dot(truc) / L]; }) }); }
  // hướng 0 độ: phía trước mặt người (z), 90 độ: phía trái người (x)
  const e1 = new V(0, 0, 1).addScaledVector(truc, -truc.z).normalize(), e2 = new V().crossVectors(e1, truc).normalize(); if (e2.x < 0) e2.negate();
  return { c, sk, S, W, a, truc, L, e1, e2, tam };
}
/** Lát cắt ở vị trí t (0 là khớp trên, 1 là khớp dưới): N bán kính quanh tâm lát, kèm tam giác trúng tia. ngoai: lấy mặt ngoài cùng thay vì mặt da trong cùng. */
export function latCat(K, t, N, ngoai = false) {
  const doan = [], { L, e1, e2, truc } = K; let cx = 0, cy = 0, w = 0;
  for (const f of K.tam) { const h = f.d.map(p => p[3] - t); if (Math.min(...h) > 0 || Math.max(...h) < 0) continue; const m = []; for (let i = 0; i < 3 && m.length < 2; i++) { const j = (i + 1) % 3; if ((h[i] < 0) === (h[j] < 0)) continue; const s = h[i] / (h[i] - h[j]), p = [0, 1, 2].map(k => f.d[i][k] + (f.d[j][k] - f.d[i][k]) * s); const bc = [0, 0, 0]; bc[i] = 1 - s; bc[j] = s; m.push({ x: p[0] * e1.x + p[1] * e1.y + p[2] * e1.z, y: p[0] * e2.x + p[1] * e2.y + p[2] * e2.z, bc }); } if (m.length < 2) continue; const d = Math.hypot(m[0].x - m[1].x, m[0].y - m[1].y); doan.push([m[0], m[1], f]); cx += (m[0].x + m[1].x) / 2 * d; cy += (m[0].y + m[1].y) / 2 * d; w += d; }
  if (!w) return null; cx /= w; cy /= w; const r = new Float32Array(N), trung = Array(N);
  for (let k = 0; k < N; k++) { const g = k / N * TAU, ux = Math.cos(g), uy = Math.sin(g); let tot = ngoai ? 0 : 1e9; for (const [p, q, f] of doan) { const px = p.x - cx, py = p.y - cy, dx = q.x - p.x, dy = q.y - p.y, D = ux * dy - uy * dx; if (Math.abs(D) < 1e-12) continue; const s = (uy * px - ux * py) / D, l = (px * dy - py * dx) / D; if (s < -1e-4 || s > 1.0001 || l <= 0 || (ngoai ? l <= tot : l >= tot)) continue; tot = l; trung[k] = [f, p.bc.map((b, i) => b * (1 - s) + q.bc[i] * s)]; } r[k] = trung[k] ? tot : 0; }
  for (let k = 0; k < N; k++) if (!trung[k]) for (let j = 1; j < N; j++) { const q = trung[(k + j) % N] ? (k + j) % N : trung[(k - j + N) % N] ? (k - j + N) % N : -1; if (q >= 0) { r[k] = r[q]; trung[k] = trung[q]; break; } }
  return { r, trung, tam: K.a.clone().addScaledVector(truc, t * L).addScaledVector(e1, cx).addScaledVector(e2, cy) };
}
// Chỗ đeo băng tay của từng người, theo phần chiều dài cẳng tay. Người có băng tay sẵn thì món mới trùm đúng lên băng cũ, giống tranh; Su và Lynh đeo tay trái như tranh.
export const CO_TAY = {
  moon: [['Left', .75, 1.05], ['Right', .84, 1.16]], truu: [['Left', .63, 1.055]], lyn: [['Left', .79, 1.14]], su: [['Left', .74, 1.0]], ian: [['Left', .74, 1.0]],
  kens: [['Right', .705, 1.035]], minh: [['Left', .54, 1.02]], lan: [['Left', .755, 1.0], ['Right', .755, 1.0]], mrpick: [['Right', .67, .95]], camille: [['Right', .68, .94]],
  serene: [['Right', .80, 1.13]], ren: [['Right', .72, 1.0]], marcus: [['Left', .72, 1.0]], luiza: [['Left', .82, 1.15]]
};
// Băng tay của Bộ Basic, đeo đúng tay như tranh sảnh (bo-goc.mjs)
const BANG_GOC = { 'bang-goc-su': [['Left', .74, 1.0]], 'bang-goc-kens': [['Left', .70, 1.03]] };
const tron = (r, n) => { const N = r.length; let a = Array.from(r); for (let i = 0; i < n; i++) a = a.map((v, k) => (a[(k + N - 1) % N] + 2 * v + a[(k + 1) % N]) / 4); return a; };
const khuon = new WeakMap();
// Khuôn cẳng chân: bán kính theo từng góc, vuốt trơn dọc ống chân và bỏ qua gờ vớ cũ hằn trên lưới. Vớ mới bọc theo khuôn này, lưới chân bên dưới được ép cho nằm gọn trong khuôn.
function khuonChan(c, s) {
  const co = khuon.get(c) || {}; khuon.set(c, co); if (co[s]) return co[s]; const N = 32, K = khucDa(c, s + 'Leg', s + 'Foot'), t = [], lat = []; for (let x = .46; x < .845; x += .0125) { const l = latCat(K, x, N, true); if (l) { t.push(x); lat.push(l); } }
  const khop = (y, tren) => { let w = y.map(() => 1), h; for (let v = 0; v < 6; v++) { h = bac3(t, y, w); w = y.map((q, i) => tren && q > uoc(h, t[i]) * 1.012 ? .02 : 1); } return h; };
  const r = Array.from({ length: N }, (_, k) => khop(lat.map(l => l.r[k]), true)), tam = [K.e1, K.e2].map(e => khop(lat.map(l => l.tam.clone().sub(K.a).dot(e)), false));
  return co[s] = { K, N, lat, r: (x, k) => uoc(r[k % N], x), tam: x => K.a.clone().addScaledVector(K.truc, x * K.L).addScaledVector(K.e1, uoc(tam[0], x)).addScaledVector(K.e2, uoc(tam[1], x)) };
}
const uoc = (h, x) => { const z = (x - .65) * 5; return h[0] + z * (h[1] + z * (h[2] + z * h[3])); };
function bac3(t, y, w) { // bình phương tối thiểu bậc ba có trọng số
  const n = 4, A = Array.from({ length: n }, () => Array(n + 1).fill(0)); t.forEach((x, i) => { const z = (x - .65) * 5, p = [1, z, z * z, z * z * z]; for (let a = 0; a < n; a++) { for (let b = 0; b < n; b++) A[a][b] += w[i] * p[a] * p[b]; A[a][n] += w[i] * p[a] * y[i]; } });
  for (let a = 0; a < n; a++) { let m = a; for (let b = a + 1; b < n; b++) if (Math.abs(A[b][a]) > Math.abs(A[m][a])) m = b; [A[a], A[m]] = [A[m], A[a]]; for (let b = 0; b < n; b++) if (b !== a) { const f = A[b][a] / A[a][a]; for (let k = a; k <= n; k++) A[b][k] -= f * A[a][k]; } } return A.map((h, a) => h[n] / h[a]);
}
/** Ống vải từ t0 tới t1. vong: các vòng [vị trí 0..1, độ dày theo mét]; vo: vớ thì bám mặt da và chui vào trong cổ giày. */
function ongVai(K, { t0, t1, vong, vo, xoay, H }, them = 0) {
  const N = 32, lat = vong.map(([h]) => { let t = t0 + (t1 - t0) * h; for (let i = 0; i < 6; i++, t -= .02) { const l = latCat(K, t, N, true); if (l) return l; } return null; });
  let r = lat.map(l => Array.from(l.r));
  if (vo) { // tới cổ chân thì bọc theo khuôn; gần giày thì tâm lát cắt bị kéo ra mũi giày nên nối thẳng từ trên xuống, và da phình ra thành giày thì vớ vẫn giữ cỡ cổ chân
    const tr = vong.map(([h]) => t0 + (t1 - t0) * h), c1 = vo.tam(.66), c2 = vo.tam(.82); r = r.map((a, i) => tr[i] > .825 ? a : a.map((_, k) => vo.r(tr[i], k)));
    lat.forEach((l, i) => { l.tam = tr[i] > .82 ? c2.clone().addScaledVector(c2.clone().sub(c1), (tr[i] - .82) / .16) : vo.tam(tr[i]); });
    for (let i = 1; i < r.length; i++) if (tr[i] > .80) { const q = latCat(K, tr[i], N).r; r[i] = r[i].map((v, k) => { const d = r[i - 1][k] * 1.14; return v <= d ? v : q[k] <= d ? Math.max(q[k], r[i - 1][k] * .97) : r[i - 1][k] * 1.02; }); }
    for (let n = 0; n < 2; n++) r = r.map((a, i) => tr[i] < .80 || i > r.length - 2 ? a : a.map((v, k) => Math.max(v * .97, (r[i - 1][k] + 2 * v + r[i + 1][k]) / 4)));
  }
  // vải căng qua chỗ lõm: nở theo hai bên rồi vuốt mịn, không bao giờ thấp hơn da
  const min = r.map(a => { const n = a.map((v, k) => Math.max(v, (a[(k + 1) % N] + a[(k + N - 1) % N]) / 2)); return tron(n, 4).map((v, k) => Math.max(v, a[k] * .995)); });
  const mem = min.map((a, i) => a.map((v, k) => Math.max(v, ((min[i - 1] || a)[k] + (min[i + 1] || a)[k]) / 2 * .99)));
  const pos = [], uv = [], idx = [], si = [], sw = [], M = vong.length - 1, { e1, e2, truc, L } = K;
  vong.forEach(([h, day], i) => { for (let k = 0; k <= N; k++) {
    const g = k / N * TAU, d = mem[i][k % N] + day * H + them, keo = i === 0 ? -them * .6 : i === M ? them * .6 : 0, q = lat[i].tam.clone().addScaledVector(e1, Math.cos(g) * d).addScaledVector(e2, Math.sin(g) * d).addScaledVector(truc, keo);
    pos.push(q.x, q.y, q.z); uv.push((g - xoay) / TAU * 2 + .5, 1 - h);
    const [f, bc] = lat[i].trung[k % N], w = new Map(); f.q.forEach((v, j) => { for (let n = 0; n < 4; n++) { const a = K.W.getComponent(v, n) * bc[j]; if (a > 0) w.set(K.S.getComponent(v, n), (w.get(K.S.getComponent(v, n)) || 0) + a); } });
    const b = [...w].sort((x, y) => y[1] - x[1]).slice(0, 4), tong = b.reduce((x, y) => x + y[1], 0) || 1; for (let n = 0; n < 4; n++) { si.push(b[n]?.[0] ?? 0); sw.push((b[n]?.[1] ?? 0) / tong); }
  } });
  for (let i = 0; i < M; i++) for (let k = 0; k < N; k++) { const a = i * (N + 1) + k, b = a + N + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new T.Float32BufferAttribute(sw, 4)); geo.setIndex(idx); geo.computeVertexNormals();
  const n = geo.attributes.normal, u = new V(); // khép đường nối dọc ống cho sáng tối liền nhau
  for (let i = 0; i <= M; i++) { const a = i * (N + 1), b = a + N; u.fromBufferAttribute(n, a).add(new V().fromBufferAttribute(n, b)).normalize(); n.setXYZ(a, u.x, u.y, u.z); n.setXYZ(b, u.x, u.y, u.z); }
  const p0 = lat[M >> 1].tam, d = new V().fromBufferAttribute(geo.attributes.position, (M >> 1) * (N + 1)).sub(p0), m = new V().fromBufferAttribute(n, (M >> 1) * (N + 1)); if (d.dot(m) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; geo.setIndex(idx); for (let i = 0; i < n.array.length; i++) n.array[i] *= -1; }
  return geo;
}
const chan = new WeakMap();
/** Mang vớ thì ép vớ cũ hằn trên lưới chân vào dưới lớp vải mới; bỏ vớ thì trả lại đúng như cũ. */
export function epChan(c, on) {
  c.mangVo = on; // giày biết đang có vớ phủ ngoài (footTexels trong cosmetics-3d.mjs)
  const P = c.meshes[0].geometry.attributes.position; let q = chan.get(c); if (!on && !q) return;
  if (!q) {
    q = { bat: false, i: [], goc: [], moi: [] }; chan.set(c, q); const v = new V();
    for (const s of ['Left', 'Right']) {
      const M = khuonChan(c, s), { K, N } = M; for (const i of new Set(K.tam.flatMap(f => f.q))) {
        v.fromBufferAttribute(P, i); const t = v.clone().sub(K.a).dot(K.truc) / K.L; if (t < .51 || t > .84) continue; const d = v.clone().sub(M.tam(t)), a = d.dot(K.e1), b = d.dot(K.e2), R = Math.hypot(a, b), k = (Math.atan2(b, a) / TAU + 1) % 1 * N, h = k - Math.floor(k), m = (M.r(t, Math.floor(k)) * (1 - h) + M.r(t, Math.floor(k) + 1) * h) - .003; // nét viền của chân dày .0035 cũng phải nằm dưới vải
        if (R > m) { q.i.push(i); q.goc.push(v.toArray()); q.moi.push(v.clone().addScaledVector(K.e1, a / R * (m - R)).addScaledVector(K.e2, b / R * (m - R)).toArray()); }
      }
    }
  }
  if (q.bat === on) return; q.bat = on; q.i.forEach((i, n) => P.setXYZ(i, ...(on ? q.moi : q.goc)[n])); P.needsUpdate = true;
}
// Món tự sáng một phần để giữ màu xanh trên tranh dưới nắng vàng, cùng độ với băng đầu (bang-3d.mjs).
const SANG = new Set(['vo-suong-nui', 'bang-suong-nui', 'vo-canh-mai', 'bang-canh-mai']);
const VONG_TAY = [[0, 0], [.03, .0028], [.10, .0040], [.3, .0043], [.5, .0044], [.7, .0043], [.90, .0040], [.97, .0028], [1, 0]];
const vongVo = co => [[0, 0], [.012, .0026], [.04, .0036], [co - .03, .0036], [co - .008, .0028], [co + .012, .0020], [.26, .0019], [.32, .0019], [.38, .0019], [.44, .0019], [.5, .0020], [.56, .0026], [.62, .0036], [.68, .0043], [.74, .0046], [.79, .0045], [.84, .0041], [.89, .0032], [.94, .0022], [1, .0010]];
const vaiDa = new Map(), taiVai = id => { if (!vaiDa.has(id)) { const m = new T.TextureLoader().load(new URL('./items/deo/' + id + '.webp', import.meta.url).href); m.colorSpace = T.SRGBColorSpace; m.wrapS = T.MirroredRepeatWrapping; m.anisotropy = 8; vaiDa.set(id, m); } return vaiDa.get(id); };
/** Đeo một món (băng tay hoặc vớ) lên nhân vật. Trả về các lưới đã gắn: vải và nét viền. Thêm món mới: vẽ mau/deo/<mã>.png rồi chạy scripts/tu-do/trai-vai.py. */
export function deoVai(c, id, loai, grad) {
  const vaiId = id === 'vo-canh-mai' && nhanVatNu.has(c.key) ? id + '-nu' : id, tronMep = id === 'vo-canh-mai' && vaiId === id; // vớ Cánh Mai của nam: cổ trơn, không viền, không gờ
  const ra = [], H = 1, chieu = s => (s === 'Left' ? 1 : -1) * 1.0;
  const dat = (K, o) => {
    const mat = [new T.MeshToonMaterial({ map: taiVai(vaiId), gradientMap: grad, side: T.DoubleSide, ...(SANG.has(id) ? { ...(id.endsWith('canh-mai') ? { color: 0xa39c94, emissive: 0xfffaf2 } : { color: 0x96999f, emissive: 0xf4f9ff }), emissiveMap: taiVai(vaiId), emissiveIntensity: .54 } : {}) }), new T.MeshBasicMaterial({ color: 0x2b2030, side: T.BackSide })];
    mat.forEach((m, i) => { const x = new T.SkinnedMesh(ongVai(K, { ...o, H }, i ? .003 : 0), m), sk = K.sk; x.position.copy(sk.position); x.quaternion.copy(sk.quaternion); x.scale.copy(sk.scale); x.frustumCulled = false; x.castShadow = !i; sk.parent.add(x); x.bind(sk.skeleton, sk.bindMatrix); ra.push(x); });
  };
  if (loai === 'vo') for (const s of ['Left', 'Right']) dat(khuonChan(c, s).K, { t0: .50, t1: 1.02, vong: vongVo(['vo-tuan-loc', 'vo-lua', 'vo-hoa-cuc', 'vo-phu-thuy', 'vo-song', 'vo-suong-nui', 'vo-canh-mai'].includes(id) && !tronMep ? .20 : .14).map(([h, d]) => [h, tronMep && h < .4 ? Math.min(d, .0022) : d]), vo: khuonChan(c, s), xoay: chieu(s) * .9 });
  else if (id === 'bang-tran') dat(khucDa(c, 'LeftForeArm', 'LeftHand'), { t0: .08, t1: .66, vong: VONG_TAY, xoay: 1 });
  else for (const [s, t0, t1] of BANG_GOC[id] || CO_TAY[c.key] || [['Left', .76, 1]]) dat(khucDa(c, s + 'ForeArm', s + 'Hand'), { t0, t1, vong: VONG_TAY, xoay: chieu(s) * 1.1 });
  return ra;
}
