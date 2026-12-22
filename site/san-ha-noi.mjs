// Sân Hà Nội (World Tour chặng 1) · giống ảnh mẫu anh Trung duyệt (site/san/nen-ha-noi.jpg; bản gốc coordination/ban-giao/giao-dien-21-12/san/ha-noi.jpg).
// Đơn vị mét, gốc ở giữa lưới, camera ở sau vạch cuối phía z dương nên cảnh chính nằm ở z âm.
// Cách làm "tranh xa, 3D gần" (anh Trung chọn 21/12):
// - Cảnh xa sau vạch cuối sân (Hồ Gươm, Tháp Rùa, cầu Thê Húc, đền Ngọc Sơn, nhà Pháp, cây, trời, hàng băng rôn cuối sân):
//   ảnh mẫu bản rộng 21:9 (Gemini nới hai bên), dán lên tấm nền đứng ở z ≈ -11 đặt đúng góc nhìn của ảnh (san-nen-anh.mjs).
//   Camera ảnh khớp bằng vạch sân (scripts/khop-camera-anh.py) gần trùng camera trong trận nên cảnh xa, cây đa, phượng gần như không lệch.
// - Phía gần dựng 3D theo bố cục ảnh: mặt cỏ, biển quảng cáo chữ A hai bên vẽ lại theo ảnh (đỏ HANOI TOUR, kem hoa văn, đỏ cờ đuôi nheo),
//   bậc khán đài, lối lát gạch. Khán giả là 24 người Gemini vẽ riêng từng người, đủ tay chân, nền xanh (san/khan-gia-ha-noi.webp, khan-gia-the.mjs),
//   ngồi trên hàng ghế băng 3D gỗ khung xanh như ảnh, luôn quay mặt về camera nên không méo, nhún khi có điểm.
import { paintedScene } from './san-nen-anh.mjs';
import { cardCrowd } from './khan-gia-the.mjs';

// 24 người Gemini vẽ riêng từng người ngồi trên ghế vô hình (không vẽ ghế), nền xanh, 4 tấm lưới 3x2 (scripts/cat-khan-gia-luoi.py);
// người ngồi lên hàng ghế băng 3D. [x, y, rộng, cao trong atlas, rộng m, cao m, neo giữa hông, mặt ghế]
const FANS = { src: 'san/khan-gia-ha-noi.webp', w: 2048, h: 625, cells: [[0,0,147,307,0.613,1.277,0.516,0.331],[149,0,139,246,0.579,1.023,0.566,0.29],[290,0,125,296,0.521,1.232,0.523,0.342],[417,0,106,294,0.442,1.225,0.577,0.335],[525,0,126,218,0.525,0.909,0.553,0.284],[653,0,140,307,0.583,1.281,0.497,0.332],[795,0,155,305,0.645,1.27,0.465,0.319],[952,0,196,304,0.818,1.268,0.431,0.338],[1150,0,174,296,0.726,1.234,0.623,0.352],[1326,0,157,312,0.653,1.3,0.543,0.317],[1485,0,180,248,0.751,1.033,0.647,0.262],[1667,0,140,310,0.583,1.292,0.487,0.328],[1809,0,182,302,0.76,1.26,0.611,0.321],[0,314,136,298,0.568,1.24,0.629,0.335],[138,314,142,295,0.593,1.228,0.531,0.348],[282,314,149,304,0.619,1.268,0.494,0.34],[433,314,180,248,0.749,1.033,0.648,0.262],[615,314,140,311,0.583,1.294,0.488,0.328],[757,314,147,307,0.613,1.277,0.516,0.331],[906,314,125,288,0.519,1.198,0.568,0.336],[1033,314,149,302,0.619,1.26,0.58,0.328],[1184,314,131,241,0.546,1.003,0.583,0.304],[1317,314,149,303,0.619,1.262,0.496,0.34],[1468,314,108,208,0.45,0.867,0.538,0.308]] };

export function hanoiArt(T, h) {
  const { W, L, box, std, cTex, cheer = () => 0 } = h;
  const g = new T.Group();
  const half = L / 2, side = W / 2;

  // ---- cảnh xa: tranh Hồ Gươm không có sân (Gemini vẽ lại từ ảnh mẫu rộng, cùng góc nhìn) dán lên vòng trụ bán kính 28 m quanh chỗ
  // camera ảnh mẫu (cao 3,39 m, z 14,61, cúi 7,62°, góc nhìn dọc 36,7°). Chân vòng là mép lối đi ven hồ trong tranh (hàng 655),
  // nên trong trận thấy đúng tranh, còn ở sảnh camera xoay vòng vẫn thấy cảnh liền quanh sân.
  const P = paintedScene(T, g, { src: 'san/nen-ha-noi.jpg', size: [2992, 1280], tex: [2048, 876], fade: .03,
    cam: { h: 3.39, z: 14.61, pitch: 7.62, fov: 36.69 } });
  P.ring(28, 655);

  // ---- lối lát gạch dưới khán đài hai bên ----
  const paveT = cTex(128, 128, (x, w, hh) => {
    x.fillStyle = '#c29a7e'; x.fillRect(0, 0, w, hh); x.strokeStyle = 'rgba(110,70,50,.35)'; x.lineWidth = 2;
    for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(0, i * 32); x.lineTo(w, i * 32); x.stroke(); }
    for (let j = 0; j < 4; j++) for (let i = 0; i <= 4; i++) { const a = i * 32 + (j % 2) * 16; x.beginPath(); x.moveTo(a, j * 32); x.lineTo(a, j * 32 + 32); x.stroke(); }
  }, [3, 14]);
  const paveM = new T.MeshStandardMaterial({ map: paveT, roughness: .95 });
  for (const s of [-1, 1]) { const p = new T.Mesh(new T.PlaneGeometry(9, 28), paveM); p.rotation.x = -Math.PI / 2; p.position.set(s * (side + 6.2), .004, -1); p.receiveShadow = true; g.add(p); }

  // ---- biển quảng cáo chữ A hai bên (như ảnh mẫu): mỗi bên hai cụm ba tấm, tấm nghiêng ra sau, hai đầu là tam giác đỏ sẫm ----
  // cụm gần (từ camera ra): đỏ cờ đuôi nheo, kem hoa văn, đỏ HANOI TOUR; cụm xa (sau lưới): đỏ HANOI TOUR, kem hoa văn, đỏ HANOI TOUR.
  // Vị trí đo từ ảnh rộng (scripts/diem-anh-ra-san.py): chân mặt trước ở x ≈ ±4,75; cụm gần z 6,35 → 0,2; cụm xa z -1,9 → -9,3.
  const RED = '#cc5240', CREAM = '#efdca8', INK = '#c0392b';
  const signTex = kind => {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 300; const x = cv.getContext('2d'), w = 1024, hh = 300;
    const light = kind === 'cream' || kind === 'flagsCream', bg = light ? CREAM : RED, fg = light ? INK : CREAM;
    x.fillStyle = bg; x.fillRect(0, 0, w, hh);
    // hoa văn góc kiểu chữ triện (đường vuông xoắn)
    x.strokeStyle = fg; x.lineWidth = 5; x.lineCap = 'square';
    const key = (cx, cy, sx, sy) => { x.beginPath(); x.moveTo(cx, cy + sy * 54); x.lineTo(cx, cy); x.lineTo(cx + sx * 54, cy);
      x.moveTo(cx + sx * 14, cy + sy * 40); x.lineTo(cx + sx * 14, cy + sy * 14); x.lineTo(cx + sx * 40, cy + sy * 14); x.lineTo(cx + sx * 40, cy + sy * 28); x.lineTo(cx + sx * 26, cy + sy * 28); x.stroke(); };
    key(16, 16, 1, 1); key(w - 16, 16, -1, 1); key(16, hh - 16, 1, -1); key(w - 16, hh - 16, -1, -1);
    x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 6; x.strokeRect(3, 3, w - 6, hh - 6);
    if (kind === 'tour') {
      x.fillStyle = fg; x.font = '900 150px "Arial Narrow", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.save(); x.translate(w / 2, hh / 2 + 6); x.scale(.86, 1); x.fillText('HANOI TOUR', 0, 0); x.restore();
    } else if (kind === 'cream') {
      x.strokeStyle = INK; x.fillStyle = INK;
      const dia = cx => { for (const [r, lw] of [[78, 14], [42, 10]]) { x.lineWidth = lw; x.beginPath(); x.moveTo(cx, 150 - r); x.lineTo(cx + r * .8, 150); x.lineTo(cx, 150 + r); x.lineTo(cx - r * .8, 150); x.closePath(); x.stroke(); } };
      dia(250); dia(w - 250);
      // chữ hình mái đình ở giữa
      const cx = w / 2; x.lineWidth = 16; x.lineJoin = 'round'; x.lineCap = 'round';
      x.beginPath(); x.moveTo(cx - 92, 92); x.quadraticCurveTo(cx - 40, 78, cx, 52); x.quadraticCurveTo(cx + 40, 78, cx + 92, 92); x.stroke();
      x.beginPath(); x.moveTo(cx - 70, 126); x.lineTo(cx + 70, 126); x.moveTo(cx - 84, 166); x.lineTo(cx + 84, 166); x.stroke();
      x.beginPath(); x.moveTo(cx - 34, 166); x.lineTo(cx - 38, 220); x.quadraticCurveTo(cx - 44, 246, cx - 72, 252);
      x.moveTo(cx + 34, 166); x.lineTo(cx + 36, 238); x.quadraticCurveTo(cx + 40, 254, cx + 68, 250); x.stroke();
      x.fillRect(cx - 8, 100, 16, 26);
    } else {
      // dây cờ đuôi nheo võng giữa tấm
      const y0 = 40, sag = 46, n = 9;
      const yAt = t => y0 + sag * 4 * t * (1 - t);
      x.strokeStyle = light ? INK : CREAM; x.lineWidth = 5; x.beginPath();
      for (let i = 0; i <= 40; i++) { const t = i / 40; x.lineTo(40 + t * (w - 80), yAt(t)); } x.stroke();
      for (let i = 0; i < n; i++) {
        const t0 = (i + .12) / n, t1 = (i + .88) / n, tm = (i + .5) / n, X = t => 40 + t * (w - 80);
        x.fillStyle = light ? (i % 2 ? '#e8743b' : RED) : (i % 2 ? '#f2a46e' : CREAM); x.beginPath(); x.moveTo(X(t0), yAt(t0)); x.lineTo(X(t1), yAt(t1)); x.lineTo(X(tm), yAt(tm) + 92); x.closePath(); x.fill();
      }
    }
    const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  };
  const faceM = {}; for (const k of ['tour', 'cream', 'flags', 'flagsCream']) faceM[k] = new T.MeshBasicMaterial({ map: signTex(k), toneMapped: false });
  const backM = new T.MeshBasicMaterial({ color: 0xa8402f, toneMapped: false }), capM = new T.MeshBasicMaterial({ color: 0x9a3528, toneMapped: false, side: T.DoubleSide });
  const SH = .62, SD = .3; // cao 0,62 m, chân mặt trước cách chân mặt sau 0,6 m (mỗi mặt nghiêng ra 0,3 m)
  const aFrame = (s, za, zb, kind) => {
    // s = -1 trái, 1 phải; mặt trước quay vào sân; za gần camera, zb xa
    const xf = s * 4.75, xt = xf + s * SD, xb = xf + s * 2 * SD;
    const quadG = (p) => { const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      geo.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.computeVertexNormals(); return geo; };
    // mặt trước: u chạy từ đầu gần tới đầu xa (bên trái nhìn từ sân là đầu xa với khán đài trái) để chữ không bị ngược
    const [z0, z1] = s < 0 ? [za, zb] : [zb, za];
    const front = new T.Mesh(quadG([xf, 0, z0, xf, 0, z1, xt, SH, z1, xt, SH, z0]), faceM[kind]);
    front.material.side = T.DoubleSide; g.add(front);
    g.add(new T.Mesh(quadG([xb, 0, z1, xb, 0, z0, xt, SH, z0, xt, SH, z1]), backM));
    for (const z of [za, zb]) { const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute([xf, 0, z, xb, 0, z, xt, SH, z], 3)); geo.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, .5, 1], 2)); geo.computeVertexNormals(); g.add(new T.Mesh(geo, capM)); }
  };
  const groups = [[6.35, .2, ['flags', 'cream', 'tour']], [-1.9, -9.3, ['tour', 'cream', 'tour']]];
  for (const s of [-1, 1]) for (const [za, zb, kinds] of groups) {
    const step = (zb - za) / 3, gap = .05 * Math.sign(step);
    kinds.forEach((k, i) => aFrame(s, za + i * step, za + (i + 1) * step - gap, k));
  }

  // ---- hàng biển đứng cuối sân (như ảnh: đỏ HANOI TOUR xen kem cờ đuôi nheo) và bảng điểm khung tối góc phải ----
  {
    const ZE = -half - 3.1, kinds = ['tour', 'flagsCream', 'tour', 'flagsCream', 'tour'], PW = 1.86, H0 = .1, BH = .6;
    const post = std(0x5b2a20, .8);
    kinds.forEach((k, i) => {
      const cx = (i - 2) * (PW + .04);
      const f = new T.Mesh(new T.PlaneGeometry(PW, BH), faceM[k]); f.position.set(cx, H0 + BH / 2, ZE + .03); g.add(f);
      box(g, PW, BH, .05, backM, cx, H0 + BH / 2, ZE);
      for (const e of [-.8, .8]) box(g, .06, H0 + BH, .06, post, cx + e, (H0 + BH) / 2, ZE - .05);
    });
    // bảng điểm: khung xanh đen trên hai cột, dòng HANOI TOUR và tỉ số 0 - 0 (như ảnh mẫu)
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 384; const x = cv.getContext('2d');
    x.fillStyle = '#1d2a2a'; x.fillRect(0, 0, 512, 384); x.strokeStyle = '#3c4b4a'; x.lineWidth = 16; x.strokeRect(8, 8, 496, 368);
    x.fillStyle = '#c94a3a'; x.fillRect(40, 34, 432, 92); x.fillStyle = '#f6e7c8'; x.font = '900 70px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('HANOI TOUR', 256, 82);
    x.fillStyle = '#f4f1e6'; x.font = '900 150px Arial, sans-serif'; x.fillText('0', 150, 250); x.fillText('0', 362, 250); x.fillRect(236, 244, 40, 14);
    const sbT = new T.CanvasTexture(cv); sbT.colorSpace = T.SRGBColorSpace; sbT.anisotropy = 4;
    const sb = new T.Group(); sb.position.set(side + 1.3, 0, ZE - .6); sb.rotation.y = -.25; sb.scale.setScalar(.8); g.add(sb);
    const face = new T.Mesh(new T.PlaneGeometry(1.2, .9), new T.MeshBasicMaterial({ map: sbT, toneMapped: false })); face.position.set(0, 1.55, .045); sb.add(face);
    box(sb, 1.26, .96, .08, std(0x1d2a2a, .7), 0, 1.55, 0);
    for (const e of [-.42, .42]) box(sb, .07, 1.1, .07, std(0x2a3434, .6, .3), e, .55, 0);
  }

  // ---- khán đài bốn hàng hai bên (như ảnh: hàng đầu ngồi sát lối lát gạch, các hàng sau cao dần), khán giả vẽ tay ngồi ghế gỗ khung xanh ----
  // vị trí đo từ ảnh rộng bằng camera ảnh (scripts/diem-anh-ra-san.py): chân hàng đầu ở x ≈ ±6, từ z ≈ 5,6 (gần camera) tới cuối sân
  const Z0 = -10.4, Z1 = 5.6, SL = Z1 - Z0, SZ = (Z0 + Z1) / 2, rows = [];
  const plank = std(0xa77b4f, .8), frame = std(0x2f6b45, .6, .2), SEAT = .42;
  for (const s of [-1, 1]) for (let r = 0; r < 4; r++) {
    const x = s * (side + 2.9 + r * .7), y = r * .42, zA = Z1 - r * .3, zB = Z0 + .2, len = zA - zB, zc = (zA + zB) / 2;
    // hàng ghế băng liền như ảnh: mặt ghế ván gỗ cao 0,42 m trên chỗ để chân, khung sắt xanh; hàng sau có sàn ván để chân
    box(g, .3, .05, len, plank, x + s * .12, y + SEAT, zc);
    box(g, .04, .07, len, frame, x + s * .12 - s * .13, y + SEAT - .06, zc);
    for (let z = zB; z <= zA + .01; z += len / 9) {
      for (const e of [-.11, .11]) box(g, .04, SEAT - .03, .04, frame, x + s * .12 + e, y + (SEAT - .03) / 2, z);
      box(g, .26, .04, .04, frame, x + s * .12, y + .12, z);
    }
    if (r) {
      box(g, .72, .05, len, plank, x, y - .025, zc);
      for (let z = zB; z <= zA + .01; z += len / 9) for (const e of [-.32, .32]) box(g, .05, y - .05, .05, frame, x + e, (y - .05) / 2, z);
    }
    rows.push({ x, y, z0: zA, z1: zB, flip: s > 0, start: (r * 7 + (s > 0 ? 5 : 0)) % 24 });
  }
  const fans = cardCrowd(T, g, FANS, rows, { scale: .86, gap: 1.35, skip: .1, pull: .3, seat: SEAT + .03 });
  g.userData.crowd = t => fans.update(t, cheer());

  return {
    g, skyImg: 'san/troi-ngay.jpg', sky: [[0, '#2f86e0'], [.44, '#a8d8f8'], [.52, '#f1f8ff'], [1, '#f1f8ff']],
    fog: [0xdcecf2, 120, 320], hemi: [0xffffff, 0x7fa07a, 1.15], sun: [0xfff1d8, 2.6, -6, 15, 8],
    ground: 0x6aa85c, surr: 0x5fa456, court: 0x3b8fd8, kit: 0x5cbc62, exp: 1.04
  };
}
