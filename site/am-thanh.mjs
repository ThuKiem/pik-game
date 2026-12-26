// Âm thanh PIK! (Trung 24/12): không cầu kỳ, chuẩn tiếng pickleball, mỗi màn và mỗi sân một nét riêng.
// Mọi tiếng tạo bằng công thức ngay trên máy người chơi; tệp thu âm duy nhất là sfx/crowd-clap.mp3 (sân có khán đài).
// Game không có nhạc nền và không có nhạc chào sân (Trung 24/12): nét riêng nằm ở khung cảnh, khán giả và tiếng nút.
// Phần trên (tongHop, voTay, taoNen) chỉ là phép tính, chạy được trong Node để kiểm thử.
// Phần dưới (taoAmThanh) là lớp phát, nhận AudioContext từ game. Không đọc DOM, không sửa trạng thái trận.

const TAU = Math.PI * 2, hz = m => 440 * 2 ** ((m - 69) / 12);
const ngau = seed => { let s = (seed * 7919 + 17) >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 2147483648 - 1 } }; // -1..1
const chuan = (a, dinh) => { let m = 0; for (const v of a) m = Math.max(m, Math.abs(v)); if (m) for (let i = 0; i < a.length; i++) a[i] *= dinh / m; return a };

// ---------- 1. Tiếng ngắn trong trận ----------
// modes: [Hz, độ to, thời gian tắt (giây)]; click: tiếng chạm; xoet: tiếng xoẹt [độ to, giây, 0..1 càng lớn càng thanh]
const GO = {
  dink:  { len: .10, dinh: .62, click: .30, clickT: .0018, modes: [[930, .8, .013], [1420, .22, .007], [520, .42, .020]] },
  drive: { len: .09, dinh: .83, click: .9, clickT: .0015, modes: [[1180, 1, .011], [1650, .55, .007], [2600, .35, .004], [620, .35, .022], [3900, .15, .002]] },
  slice: { len: .13, dinh: .70, click: .5, clickT: .0015, xoet: [.34, .030, .8], modes: [[1080, .7, .010], [1560, .3, .006], [600, .3, .018]] },
  lob:   { len: .14, dinh: .68, click: .35, clickT: .0020, modes: [[790, .9, .019], [1210, .28, .009], [400, .4, .028]] },
  smash: { len: .16, dinh: .92, click: 1, clickT: .0020, modes: [[1240, 1, .012], [1760, .6, .008], [2850, .4, .005], [560, .4, .018], [165, .8, .034]] },
  // lệch nhịp: bóng chạm cạnh vợt, đục và cụt
  lech:  { len: .08, dinh: .55, click: .6, clickT: .0030, modes: [[430, .9, .010], [760, .4, .006], [2150, .2, .004]] },
  // nảy: sân cứng ngoài trời, sàn trong nhà, sân thượng
  nayCung: { len: .07, dinh: .52, click: .5, clickT: .0020, modes: [[880, .55, .008], [1350, .3, .005], [240, .6, .020], [420, .3, .012]] },
  nayNha:  { len: .12, dinh: .54, click: .35, clickT: .0025, modes: [[760, .5, .009], [185, .8, .034], [340, .45, .020], [1150, .2, .005]] },
  nayTang: { len: .09, dinh: .52, click: .55, clickT: .0018, modes: [[960, .55, .009], [1480, .3, .006], [290, .5, .024], [510, .3, .014]] },
  bat: { len: .06, dinh: .32, click: .35, clickT: .0040, modes: [[310, .5, .014], [700, .2, .006]] },
  luoi: { len: .22, dinh: .34, click: .1, clickT: .0020, xoet: [.5, .070, .6], modes: [[1900, .15, .050], [3100, .1, .040]] },
  buoc: { len: .07, dinh: .30, click: .2, clickT: .0060, modes: [[120, .9, .016], [210, .4, .010]] },
};
export const TIENG_DANH = { dink: 'dink', drop: 'dink', short: 'dink', drive: 'drive', serve: 'drive', slice: 'slice', lob: 'lob', smash: 'smash' };

function goTieng(sr, g, seed) {
  const r = ngau(seed), n = Math.floor(sr * g.len), o = new Float32Array(n), j = 1 + .022 * r();
  let lp = 0, hp = 0; const ph = g.modes.map(() => r() * .25);
  for (let i = 0; i < n; i++) {
    const t = i / sr; let v = 0;
    g.modes.forEach(([f, a, d], k) => { v += a * Math.exp(-t / d) * Math.sin(TAU * f * j * t + ph[k]) });
    const nz = r(); lp += (nz - lp) * .55; v += lp * g.click * Math.exp(-t / g.clickT);
    if (g.xoet) { hp += (nz - hp) * (1 - g.xoet[2]) * .8; v += (nz - hp) * g.xoet[0] * Math.min(1, t / .004) * Math.exp(-t / g.xoet[1]) }
    o[i] = v * Math.min(1, t / .0004) * Math.min(1, (n - i) / (sr * .004));
  }
  return chuan(o, g.dinh);
}

// Bút vẽ tiếng: chồng các nét lên một đoạn
function but(sr, len, seed) {
  const o = new Float32Array(Math.ceil(sr * len)), r = ngau(seed);
  const B = {
    o, r,
    // nốt trượt f0→f1; d: thời gian tắt; vuong: thêm bậc lẻ cho dày tiếng
    not(t0, f0, f1, dai, a, d = dai / 3, vuong = 0, len2 = .004) {
      let p = 0; const i0 = Math.floor(t0 * sr), n = Math.floor(dai * sr);
      for (let i = 0; i < n && i0 + i < o.length; i++) { const u = i / n, t = i / sr; p += TAU * f0 * (f1 / f0) ** u / sr;
        o[i0 + i] += a * (Math.sin(p) + vuong * (Math.sin(3 * p) / 3 + Math.sin(5 * p) / 5)) * Math.exp(-t / d) * Math.min(1, t / len2) * Math.min(1, (n - i) / (sr * .01)) }
      return B },
    chuong(t0, f, dai, a, d, tl = [[1, 1], [2.76, .35], [5.4, .12]]) { for (const [k, b] of tl) if (f * k < sr * .45) B.not(t0, f * k, f * k, dai, a * b, d / Math.sqrt(k), 0, .0015); return B },
    // gió/xoẹt: nhiễu qua lọc dải trượt f0→f1, to dần rồi nhỏ dần (dinh = vị trí đỉnh 0..1)
    gio(t0, f0, f1, dai, a, dinh = .5, q = .5) {
      let x = 0, y = 0; const i0 = Math.floor(t0 * sr), n = Math.floor(dai * sr);
      for (let i = 0; i < n && i0 + i < o.length; i++) { const u = i / n, w = 2 * Math.sin(Math.PI * Math.min(.24, f0 * (f1 / f0) ** u / sr)); x += w * y; const h = r() - x - q * y; y += w * h;
        const e = u < dinh ? u / dinh : (1 - u) / (1 - dinh); o[i0 + i] += a * y * e * e }
      return B },
  };
  return B;
}
// ---------- 2. Các chiêu, nút bấm, Học viện, điểm xuyết của sân ----------
const VE = {
  // chiêu: dưới một giây, hợp tính nhân vật
  thunder: [.9, .72, b => b.gio(0, 5200, 900, .16, 1.2, .08, .9).not(.01, 95, 42, .8, 1, .26, .3).gio(.08, 420, 130, .75, .9, .15, .6)],
  perfect: [.8, .42, b => b.chuong(0, hz(84), .4, .6, .12).chuong(.07, hz(88), .4, .6, .12).chuong(.14, hz(91), .6, .8, .2)],
  flash: [.45, .5, b => b.gio(0, 700, 6500, .32, 1, .75, .3).not(.05, 900, 2600, .25, .25, .12)],
  lowdink: [.6, .5, b => b.not(0, 620, 330, .16, .8, .07).not(.15, 500, 250, .16, .7, .07).not(.30, 400, 180, .24, .7, .09)],
  speedup: [.5, .5, b => [0, .10, .18, .24, .28].forEach((t, i) => b.not(t, hz(76 + i * 2), hz(76 + i * 2), .12, .5 + i * .08, .035, .5))],
  rocket: [.9, .62, b => b.not(0, 130, 720, .55, .5, .5, .7, .05).gio(0, 300, 3800, .8, 1.1, .6, .5)],
  ironwall: [.8, .55, b => b.chuong(0, 410, .75, .9, .2, [[1, 1], [1.48, .7], [2.21, .55], [3.17, .4], [4.6, .22]]).gio(0, 1800, 700, .05, .8, .1, .7)],
  ernie: [.6, .55, b => { for (let i = 0; i < 5; i++) b.not(i * .075, 240 + i * 70, 420 + i * 90, .085, .8 - i * .08, .05, .25) }],
  softreset: [.95, .4, b => [79, 76, 72, 67].forEach((m, i) => b.not(i * .06, hz(m), hz(m) * .985, .9 - i * .06, .5, .32, 0, .05))],
  ribbon: [.85, .42, b => b.gio(0, 700, 3400, .42, .7, .55, .8).gio(.3, 3000, 1100, .4, .35, .3, .8).chuong(.05, hz(81), .5, .5, .13).chuong(.17, hz(88), .6, .6, .18)], // lụa phất, hai nốt đàn
  orchid: [.8, .40, b => b.not(0, 300, 210, .10, .7, .04).chuong(.03, hz(79), .6, .7, .14).chuong(.13, hz(74), .5, .5, .16).chuong(.24, hz(71), .5, .45, .2)], // chặn êm, ba nốt đi xuống rồi lặng
  wind: [.95, .42, b => b.gio(0, 420, 1700, .55, .8, .6, .6).not(.10, hz(69), hz(69) * 1.01, .7, .5, .3, .1, .05).not(.24, hz(76), hz(76) * 1.006, .65, .5, .3, .1, .04)], // hơi thở, sáo tre
  titan: [.95, .72, b => b.not(0, 150, 38, .8, 1.2, .3, .3).gio(0, 2600, 240, .4, 1, .1, .7).chuong(.02, 262, .5, .4, .12, [[1, 1], [1.5, .6], [2.76, .4]])], // búa nện
  samba: [.7, .5, b => { [0, .10, .16, .26, .36].forEach((t, i) => b.not(t, i % 2 ? 420 : 260, i % 2 ? 390 : 230, .10, .9 - i * .08, .035, .2)); b.gio(.2, 900, 5200, .4, .6, .5, .4) }], // trống conga, gió vút
  // nút: mỗi nhóm màn một chất tiếng bấm
  bamGo: [.07, .30, b => b.not(0, 880, 760, .06, 1, .010).not(0, 1760, 1700, .03, .3, .005)],            // sảnh: gõ gỗ
  bamKinh: [.12, .24, b => b.chuong(0, 1568, .11, 1, .030, [[1, 1], [2.4, .3]])],                       // cửa hàng, tủ đồ: chạm ly
  bamMo: [.10, .28, b => b.not(0, 587, 587, .09, 1, .022).not(0, 2340, 2340, .03, .25, .006)],           // Học viện: mõ/marimba
  bamDau: [.09, .32, b => b.not(0, 190, 120, .08, 1, .018).gio(0, 1500, 900, .035, .6, .1, .8)],         // World Tour: đóng dấu
  bamTran: [.05, .22, b => b.not(0, 1175, 1050, .045, 1, .009)],                                          // trong trận: khẽ
  ve: [.10, .26, b => b.not(0, 660, 470, .09, 1, .025)],
  vao: [.34, .40, b => b.not(0, hz(72), hz(72), .12, .7, .05, .25).not(.09, hz(79), hz(79), .24, .8, .08, .25)],
  bat1: [.14, .26, b => b.not(0, hz(76), hz(76), .06, .8, .02).not(.05, hz(81), hz(81), .08, .8, .03)],
  chamBai: [.10, .32, b => b.not(0, hz(83), hz(83), .09, 1, .030)],
  chuanNhip: [.24, .17, b => b.chuong(0, hz(100), .23, 1, .060, [[1, 1], [1.5, .6]])],                    // đánh "Chuẩn!"
  dung: [.42, .34, b => b.chuong(0, hz(79), .2, .8, .07, [[1, 1], [3.9, .2]]).chuong(.09, hz(84), .32, 1, .11, [[1, 1], [3.9, .2]])],
  sai: [.36, .30, b => b.not(0, hz(64), hz(64), .16, .8, .06, .15).not(.13, hz(60), hz(59.6), .22, .8, .08, .15)],
  lenCap: [1.1, .46, b => [72, 76, 79, 84].forEach((m, i) => b.chuong(i * .1, hz(m), .9 - i * .1, .8, i === 3 ? .28 : .12, [[1, 1], [2, .3], [3.9, .15]]))],
  sao: [.6, .34, b => [88, 91, 95, 100].forEach((m, i) => b.chuong(i * .055, hz(m), .35, .7, .09))],
  thang: [1.7, .60, b => { [72, 76, 79, 84].forEach((m, i) => b.chuong(i * .11, hz(m), i === 3 ? 1.3 : .5, .8, i === 3 ? .45 : .14, [[1, 1], [2, .3], [3.93, .2]])); b.not(.33, hz(48), hz(48), 1.2, .6, .4, .2) }],
  thua: [1.6, .42, b => { [67, 64, 60].forEach((m, i) => b.not(i * .28, hz(m), hz(m), i === 2 ? 1 : .45, .7, i === 2 ? .4 : .2, .12, .01)); b.not(.56, hz(48), hz(48), 1, .5, .35, .2) }],
  giayRit: [.12, .30, b => { b.not(0, 1750, 2350, .055, .8, .04, .5, .008).not(.045, 2250, 1900, .06, .5, .03, .4, .006) }],
  // điểm xuyết của sân (phát thưa, ngẫu nhiên)
  chim: [.9, .30, b => { for (let i = 0; i < 4; i++) b.not(i * .17 + .02 * b.r(), 3300 + 400 * b.r(), 4300 + 500 * b.r(), .09, .8, .05, 0, .012) }],
  chimNho: [.6, .24, b => { for (let i = 0; i < 6; i++) b.not(i * .08, 4700 + 300 * b.r(), 3900, .05, .8, .03, 0, .008) }],
  haiAu: [1.2, .26, b => { for (let i = 0; i < 3; i++) b.not(i * .36, 1500, 1020, .3, .8, .2, .45, .04) }],
  tuHu: [1.3, .24, b => { for (let i = 0; i < 2; i++) b.not(i * .62, 760, 1040, .42, .9, .5, 0, .06) }],
  chuongXe: [.7, .24, b => { for (let i = 0; i < 6; i++) b.chuong(i * .055, 2350, .4, .5, .1, [[1, 1], [1.52, .5], [2.7, .2]]) }],
  coiXe: [.5, .20, b => { for (const t of [0, .2]) b.not(t, 465, 465, .13, .6, 1, .8, .01).not(t, 588, 588, .13, .5, 1, .7, .01) }],
  mayXe: [3.0, .22, b => { let p = 0; const o = b.o, n = o.length, sr = n / 3; let l = 0; for (let i = 0; i < n; i++) { const u = i / n, f = u < .5 ? 78 + 44 * u : 100 - 34 * (u - .5); p += f / sr; const e = Math.sin(Math.PI * u) ** 3; l += ((((p % 1) * 2 - 1) + .35 * b.r()) - l) * .06; o[i] += l * e } }],
  phongLinh: [1.8, .24, b => [2637, 3136, 2794].forEach((f, i) => b.chuong(i * .31 + .05 * b.r(), f, 1.3, .8 - i * .15, .42, [[1, 1], [2.74, .22]]))],
  chuongNhaTho: [4.2, .30, b => b.chuong(0, 196, 4.1, 1, 1.5, [[1, .8], [2, 1], [2.4, .55], [3, .35], [4.02, .4], [5.3, .15]])],
  tauDien: [3.6, .30, b => b.gio(0, 90, 170, 3.5, 1.6, .5, .5).gio(.3, 900, 1400, 2.6, .12, .55, .4)],
  coiXa: [3.4, .13, b => { for (let i = 0; i < 2; i++) b.not(i * 1.6, 620, 860, .8, .6, 9, 0, .2).not(i * 1.6 + .8, 860, 620, .8, .6, 9, 0, .2) }],
  coiTau: [2.6, .20, b => b.not(0, 146, 146, 2.5, .8, 9, .5, .35).not(0, 185, 185, 2.5, .5, 9, .4, .4)],
  cheo: [1.1, .30, b => b.gio(0, 420, 900, .55, 1, .35, .6).gio(.4, 1500, 600, .6, .5, .3, .5)],
  tieng_vang: [.7, .22, b => { for (const [t, a] of [[0, 1], [.16, .4], [.33, .18]]) b.not(t, 620, 600, .07, a, .016).not(t, 1240, 1200, .04, a * .4, .008) }],
};
export const TIENG = Object.freeze([...Object.keys(GO), ...Object.keys(VE)]);
export const CHIEU = Object.freeze(['thunder', 'perfect', 'flash', 'lowdink', 'speedup', 'rocket', 'ironwall', 'ernie', 'softreset', 'ribbon', 'orchid', 'wind', 'titan', 'samba']);
/** Một tiếng ngắn: Float32Array trong khoảng -1..1. seed khác nhau cho biến thể khác nhau. */
export function tongHop(sr, id, seed = 1) {
  if (GO[id]) return goTieng(sr, GO[id], seed);
  const v = VE[id]; if (!v) throw new Error('Không có tiếng ' + id);
  const b = but(sr, v[0], seed); v[2](b); return chuan(b.o, v[1]);
}

// Vài người vỗ tay cạnh sân: từng người một nhịp riêng, không phải tràng pháo tay
export function voTay(sr, nguoi, giay, seed = 1) {
  const r = ngau(seed), o = new Float32Array(Math.floor(sr * giay)), u = () => (r() + 1) / 2;
  for (let p = 0; p < nguoi; p++) {
    const nhip = .19 + .09 * u(), f = 900 + 900 * u(), a = .5 + .5 * u(), het = giay * (.55 + .35 * u());
    for (let t = .02 + .22 * u(); t < het; t += nhip * (1 + .08 * r())) {
      const w = 2 * Math.sin(Math.PI * f / sr); let x = 0, y = 0; const i0 = Math.floor(t * sr), g = a * (.75 + .25 * u()) * (t > het * .6 ? .6 : 1);
      for (let i = 0; i < sr * .05 && i0 + i < o.length; i++) { x += w * y; const h = r() - x - .75 * y; y += w * h; o[i0 + i] += g * y * Math.exp(-i / sr / .009) * Math.min(1, i / (sr * .0006)) }
    }
  }
  return chuan(o, .5);
}

// ---------- 3. Nền của từng sân (vòng lặp 9 giây, 24 kHz) ----------
export const NEN_SR = 24000, NEN_GIAY = 9;
const LOP = {
  // gió và lá phải đều, chỉ rung nhẹ và nhanh: nhấp nhô chậm nghe ra tiếng sóng biển (Trung 25/12). Chỉ Đà Nẵng có sóng.
  gio: (o, r, sr, C) => loc(o, r, sr, C, () => 210, t => .8 + .07 * Math.sin(C(13) * t) + .06 * Math.sin(C(22) * t + 2), .9, 1),
  // lá: nhiều tiếng xào xạc ngắn 20 đến 70 ms rơi ngẫu nhiên, không thành luồng
  la: (o, r, sr) => { for (let k = 0; k < NEN_GIAY * 26; k++) { const i0 = Math.floor((k + (r() + 1) / 2) * o.length / (NEN_GIAY * 26)), n = Math.floor(sr * (.045 + .025 * r())), a = .12 + .1 * (r() + 1), w = 2 * Math.sin(Math.PI * (3000 + 900 * r()) / sr); let x = 0, y = 0;
    for (let i = 0; i < n && i0 + i < o.length; i++) { x += w * y; const h = r() - x - .9 * y; y += w * h; o[i0 + i] += a * y * Math.sin(Math.PI * i / n) ** 2 } } },
  song: (o, r, sr, C) => { const e = t => { const u = (t / NEN_GIAY * 2) % 1; return u < .32 ? (u / .32) ** 2 : ((1 - u) / .68) ** 1.6 }; loc(o, r, sr, C, t => 380 + 520 * e(t), t => .18 + .82 * e(t), .9, 1.1); loc(o, r, sr, C, () => 4200, t => e(t) ** 2, .9, .30) },
  nuoc: (o, r, sr, C) => loc(o, r, sr, C, t => 640 + 160 * Math.sin(C(17) * t), t => .45 + .28 * Math.sin(C(19) * t) * Math.sin(C(28) * t + 1), .6, .7),
  dai: (o, r, sr, C) => { loc(o, r, sr, C, () => 1900, t => .8 + .1 * Math.sin(C(6) * t), .8, .45); loc(o, r, sr, C, () => 5200, () => .7, .8, .30) }, // đài phun nước
  pho: (o, r, sr, C) => { loc(o, r, sr, C, () => 120, t => .75 + .2 * Math.sin(C(1) * t), .8, 1.7); loc(o, r, sr, C, t => 520 + 160 * Math.sin(C(2) * t), t => .3 + .2 * Math.sin(C(2) * t + 2), .9, .5) },
  phong: (o, r, sr, C) => { loc(o, r, sr, C, () => 105, () => 1, .5, 1.5); loc(o, r, sr, C, () => 420, () => .5, .9, .35) },
  // dế: chùm xung 4,3 kHz
  de: (o, r, sr) => { for (let i = 0; i < o.length; i++) { const t = i / sr, c = (t / NEN_GIAY * 14) % 1, e = c < .42 ? Math.sin(Math.PI * c / .42) : 0; if (e) o[i] += .10 * e * Math.max(0, Math.sin(TAU * 31 * t)) * Math.sin(TAU * 4300 * t) } },
  ve: (o, r, sr, C) => { for (let i = 0; i < o.length; i++) { const t = i / sr; o[i] += .05 * (.8 + .2 * Math.sin(C(3) * t)) * (.6 + .4 * Math.sin(TAU * 88 * t)) * Math.sin(TAU * 5200 * t + 2 * Math.sin(TAU * 44 * t)) } },
  // rì rầm đông người: nhiễu vùng giọng nói, mỗi dải nhấp nhô như nhiều người nói xen nhau
  riRam: (o, r, sr, C) => { for (const [f, k, k2] of [[310, 11, 17], [520, 19, 13], [860, 23, 31], [1300, 29, 37], [2100, 41, 27]]) loc(o, r, sr, C, () => f, t => .5 + .28 * Math.sin(C(k) * t + f) + .22 * Math.sin(C(k2) * t), .35, 260 / f) },
};
function loc(o, r, sr, C, f, a, q, g) { let x = 0, y = 0, w = 0, e = 0; for (let i = 0; i < o.length; i++) { if (i % 48 === 0) { w = 2 * Math.sin(Math.PI * f(i / sr) / sr); e = a(i / sr) * g } x += w * y; const h = r() - x - q * y; y += w * h; o[i] += y * e } }
/** Nền lặp liền mạch: mọi nhịp nhấp nhô tròn chu kỳ, nhiễu được hòa đuôi vào đầu. */
export function taoNen(lop, seed = 1, sr = NEN_SR) {
  const n = sr * NEN_GIAY, m = Math.floor(sr * .5), o = new Float32Array(n + m), r = ngau(seed), C = k => TAU * k / NEN_GIAY;
  for (const [id, a] of Object.entries(lop)) { const t = new Float32Array(n + m); LOP[id](t, r, sr, C); chuan(t, a); for (let i = 0; i < t.length; i++) o[i] += t[i] }
  for (let i = 0; i < m; i++) { const u = i / m; o[i] = o[i] * Math.sqrt(u) + o[n + i] * Math.sqrt(1 - u) }
  const k = o.slice(0, n); let e = 0, d = 0; for (const v of k) { e += v * v; d = Math.max(d, Math.abs(v)) } const g = Math.min(.14 / Math.sqrt(e / n), .8 / d); for (let i = 0; i < n; i++) k[i] *= g; // cùng độ to trung bình cho mọi sân
  return k;
}

// ---------- 4. Mười một sân ----------
// nen: lớp nền và độ to; to: âm lượng nền; diem: tiếng điểm xuyết, cách nhau từ nhip giây (không ghi: 5); nay: mặt sân; vang: độ vang; khan: khán giả
export const SAN = {
  park:     { nen: { gio: .30, la: .35 }, to: .040, diem: ['chim', 'chimNho', 'tuHu'], nhip: 2.5, nay: 'nayCung', vang: 0, khan: { nguoi: 6 } },
  hall:     { nen: { phong: .6, riRam: .20 }, to: .046, diem: ['tieng_vang'], nay: 'nayNha', vang: .18, khan: { mp3: .45, rr: .35 } },
  lantern:  { nen: { de: .5, nuoc: .3, gio: .2 }, to: .052, diem: ['cheo', 'phongLinh', 'cheo'], nay: 'nayCung', vang: .06, khan: { mp3: .5, rr: .4 } },
  ciputra:  { nen: { dai: .4, la: .3, gio: .2 }, to: .032, diem: ['chimNho', 'chim'], nhip: 3.5, nay: 'nayCung', vang: .03, khan: { nguoi: 5 } },
  hanoi:    { nen: { nuoc: .4, la: .35, pho: .25 }, to: .047, diem: ['chuongXe', 'chim', 'chuongXe'], nay: 'nayCung', vang: .04, khan: { mp3: .7, rr: .5 } },
  singapore:{ nen: { ve: .22, dai: .3, gio: .2 }, to: .032, diem: ['tuHu', 'coiTau'], nay: 'nayCung', vang: .05, khan: { mp3: .7, rr: .5 } },
  tokyo:    { nen: { gio: .35, la: .25 }, to: .047, diem: ['phongLinh', 'chimNho', 'phongLinh'], nay: 'nayCung', vang: .05, khan: { mp3: .7, rr: .45 } },
  paris:    { nen: { nuoc: .4, gio: .2, pho: .2 }, to: .054, diem: ['chuongNhaTho', 'chuongXe', 'chim'], nay: 'nayCung', vang: .05, khan: { mp3: .7, rr: .5 } },
  danang:   { nen: { song: 1, gio: .2 }, to: .072, diem: ['haiAu', 'haiAu', 'coiTau'], nay: 'nayCung', vang: 0, khan: { mp3: .7, rr: .5 } },
  hcm:      { nen: { pho: .7, gio: .35 }, to: .066, diem: ['coiXe', 'mayXe', 'mayXe'], nay: 'nayTang', vang: .04, khan: { mp3: .8, rr: .6 } },
  newyork:  { nen: { pho: .8, riRam: .25 }, to: .058, diem: ['tauDien', 'coiXa'], nay: 'nayTang', vang: .08, khan: { mp3: .8, rr: .6 } },
};

// ---------- 5. Lớp phát ----------
export const BAM = { sanh: 'bamGo', chuanBi: 'bamGo', cuaHang: 'bamKinh', hocVien: 'bamMo', duLich: 'bamDau', tran: 'bamTran' };
/** Lớp phát âm thanh. bat() trả {tieng, canh}: hai công tắc trong Cài đặt. */
export function taoAmThanh(AC, { bat, tai = u => fetch(u).then(r => r.ok ? r.arrayBuffer() : null) }) {
  const G = (v, ra) => { const g = AC.createGain(); g.gain.value = v; g.connect(ra); return g }, kho = new Map(), dem = new Map();
  // Chặn đỉnh không trễ: dưới 0,7 giữ nguyên, trên đó bo cong, không bao giờ vượt 0,97
  const chan = AC.createWaveShaper(), cong_ = new Float32Array(8193); for (let i = 0; i < 8193; i++) { const x = (i / 4096 - 1) * 4, a = Math.abs(x); cong_[i] = Math.sign(x) * (a < .7 ? a : .7 + .27 * Math.tanh((a - .7) / .27)) } chan.curve = cong_; chan.connect(AC.destination);
  const tong = G(.25, chan); // đường cong phủ tới ±4
  const nhom = { hieu: G(1, tong), khan: G(1, tong), canh: G(1.7, tong) };
  let vang = null, vangG = null, san = null, man = null, nen = null, ri = null, hen = 0, clap = null, dangTai = false, tat = false, dimT = 0;
  const buf = (k, sr, f) => { let b = kho.get(k); if (!b) { const d = f(); b = AC.createBuffer(1, d.length, sr); b.copyToChannel(d, 0); kho.set(k, b) } return b };
  const mau = (id, bt = 1) => { const n = (dem.get(id) || 0) + 1; dem.set(id, n); const s = 1 + n % bt; return buf(id + s, AC.sampleRate, () => tongHop(AC.sampleRate, id, s)) };
  const chay = () => AC.state === 'running' && !tat;
  function phat(b, g, ra, { rate = 1, pan = 0, v = 0 } = {}) {
    const s = AC.createBufferSource(), e = AC.createGain(), t = AC.currentTime; s.buffer = b; s.playbackRate.value = rate; s.connect(e); let o = e;
    if (pan && AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = Math.max(-.7, Math.min(.7, pan)); e.connect(p); o = p } o.connect(ra); if (v && vang) o.connect(vangG);
    e.gain.setValueAtTime(g, t);
    s.start(t); s.onended = () => { try { o.disconnect(); e.disconnect() } catch (_) { } }; return { s, e } }
  // vang trong nhà: một đáp ứng ngắn tạo bằng nhiễu tắt dần
  function datVang(a) { if (!a) { if (vangG) vangG.gain.value = 0; return } if (!vang) { const sr = AC.sampleRate, n = Math.floor(sr * .9), b = AC.createBuffer(2, n, sr); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c), r = ngau(c + 3); let l = 0; for (let i = 0; i < n; i++) { const t = i / sr; l += (r() - l) * (.55 - .4 * i / n); d[i] = t < .012 ? 0 : l * Math.exp(-t / .2) } } vang = AC.createConvolver(); vang.buffer = b; vang.connect(tong); vangG = G(0, vang) } vangG.gain.value = a }
  function lap(lop, seed) { const b = buf('nen' + JSON.stringify(lop), NEN_SR, () => taoNen(lop, seed)), g = G(0, nhom.canh), nguon = [];
    for (const [pan, lech] of [[-.6, 0], [.6, NEN_GIAY * .47]]) { const s = AC.createBufferSource(); s.buffer = b; s.loop = true; let o = s; if (AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = pan; s.connect(p); o = p } o.connect(g); s.start(0, lech); nguon.push(s) }
    return { g, het() { g.gain.setTargetAtTime(0, AC.currentTime, .25); for (const s of nguon) s.stop(AC.currentTime + 1.5); setTimeout(() => { try { g.disconnect() } catch (_) { } }, 1700) } } }
  function tatNen() { nen && nen.het(); ri && ri.het(); nen = ri = null; clearTimeout(hen) }
  function diem() { clearTimeout(hen); const S = san && SAN[san]; if (!S || !nen) return;
    hen = setTimeout(() => { if (nen && chay() && bat().canh && bat().tieng) phat(mau(S.diem[Math.floor(Math.random() * S.diem.length)], 2), .32, nhom.canh, { pan: Math.random() * 1.2 - .6, rate: .96 + Math.random() * .08, v: 1 }); diem() }, (S.nhip || 5) * 1000 * (1 + 1.8 * Math.random())) }
  function moNen() { const S = SAN[san]; if (!S || nen || !bat().canh || !bat().tieng) return; nen = lap(S.nen, 7); nen.g.gain.setTargetAtTime(S.to, AC.currentTime, .8); diem() }
  function taiVo() { if (clap || dangTai) return; dangTai = true; Promise.resolve(tai('sfx/crowd-clap.mp3')).then(a => a && AC.decodeAudioData(a)).then(b => { clap = b || null }).catch(() => { }).finally(() => { dangTai = false }) }
  const co = () => chay() && bat().tieng;

  return {
    /** Cú đánh. cu: loại cú; luc: 0..1,5; diem: 'ok' | 'early' | 'late' | 'weak' | 'wild' | null; xa: hệ số to nhỏ theo khoảng cách. */
    danh(cu, luc = 1, { diem = null, pan = 0, xa = 1 } = {}) { if (!co()) return; const hong = diem && diem !== 'ok' && diem !== 'auto', id = TIENG_DANH[cu] || 'drive', a = (.62 + .38 * Math.min(1.2, luc)) * xa, rate = 1 + (Math.random() - .5) * .05;
      phat(mau(id, 4), a * (hong ? .55 : 1), nhom.hieu, { rate, pan, v: 1 }); if (hong) phat(mau('lech', 3), a, nhom.hieu, { rate, pan, v: 1 }); else if (diem === 'ok') phat(mau('chuanNhip'), .8, nhom.hieu, { pan }) },
    nay(luc = 1, { pan = 0, xa = 1 } = {}) { if (co()) phat(mau(SAN[san]?.nay || 'nayCung', 4), (.28 + .6 * Math.min(1, luc)) * xa, nhom.hieu, { rate: 1 + (Math.random() - .5) * .06, pan, v: 1 }) },
    /** Tiếng có tên bất kỳ trong TIENG (lưới, bắt bóng, bước chân, chiêu, Học viện...). */
    keu(id, a = 1, { pan = 0 } = {}) { if (co() && TIENG.includes(id)) phat(mau(id, GO[id] ? 3 : 1), a, nhom.hieu, { rate: GO[id] || id === 'giayRit' ? 1 + (Math.random() - .5) * .1 : 1, pan, v: 1 }) },
    bam(loai) { if (co()) phat(mau(loai || BAM[man] || 'bamGo'), 1, nhom.hieu) },
    /** Khán giả: 'cheer' (bạn ghi điểm), 'clap' (đối thủ ghi điểm), 'roar' (thắng trận). Sân không khán đài chỉ có vài người vỗ tay. */
    khan(kind) { if (!co() || !bat().canh) return; const K = (SAN[san] || SAN.hall).khan, big = kind !== 'clap';
      if (K.nguoi) { const n = big ? K.nguoi : 2, d = kind === 'roar' ? 3 : big ? 1.7 : 1; phat(buf('vo' + n + d, AC.sampleRate, () => voTay(AC.sampleRate, n, d, n)), big ? .5 : .3, nhom.khan); return }
      if (!clap) { taiVo(); return } const t = AC.currentTime + .02, len = kind === 'roar' ? 3.2 : big ? 1.8 : 1.1, s = AC.createBufferSource(), g = G(0, nhom.khan); s.buffer = clap; if (vang) g.connect(vangG);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime((kind === 'roar' ? .6 : big ? .42 : .18) * (.4 + .6 * K.mp3), t + .08); g.gain.setTargetAtTime(0, t + len * .6, len * .22);
      s.connect(g); s.start(t, Math.max(0, Math.min(clap.duration - len - .3, .2 + Math.random() * .35))); s.stop(t + len + 1.2) },
    /** Pha bóng dài: tiếng rì rầm khán đài lớn dần từ cú thứ 7. hits = 0 khi pha bóng hết. */
    pha(hits) { const rr = SAN[san]?.khan.rr; if (!rr || !chay() || !nen) return; if (hits < 7 && !ri) return; ri = ri || lap({ riRam: 1 }, 11); ri.g.gain.setTargetAtTime(hits < 7 ? 0 : rr * Math.min(.22, .05 + (hits - 7) * .017), AC.currentTime, hits ? .5 : .35) },
    /** Vào sân: đổi nền, độ vang, mặt sân. */
    vaoSan(k) { if (!SAN[k]) k = 'park'; if (san !== k || !nen) { tatNen(); san = k; datVang(SAN[k].vang) } man = 'tran'; if (!SAN[k].khan.nguoi) taiVo(); if (chay()) moNen() },
    ketThuc(thang) { this.pha(0); this.keu(thang ? 'thang' : 'thua') },
    /** Màn đang mở: 'tran' hoặc một tên trong BAM; quyết định chất tiếng nút. Gọi đều đặn cũng được, chỉ đổi khi cần. */
    vaoMan(m) { if (!chay()) return; const b = bat(); if (m !== 'tran' && nen) tatNen(); man = m; if (m === 'tran') { if (!b.canh || !b.tieng) { if (nen) tatNen() } else if (san) moNen() } },
    /** Tạm dừng trận hoặc mở bảng: nền nhỏ đi. */
    nho(on) { const v = on ? .6 : 1.7; if (dimT !== v) { dimT = v; nhom.canh.gain.setTargetAtTime(v, AC.currentTime, .15) } },
    dung() { tat = true; if (AC.state === 'running') AC.suspend().catch(() => { }) },
    tiep() { tat = false },
    huy() { tatNen(); kho.clear() },
    trangThai: () => ({ san, man, nen: !!nen, riRam: !!ri, mau: kho.size, clap: !!clap }),
    ra: { tong, chan, nhom },
  };
}
