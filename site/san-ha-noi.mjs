// Sân Hà Nội (World Tour chặng 1) · giống ảnh mẫu anh Trung duyệt (site/san/nen-ha-noi.jpg; bản gốc coordination/ban-giao/giao-dien-21-12/san/ha-noi.jpg).
// Đơn vị mét, gốc ở giữa lưới, camera ở sau vạch cuối phía z dương nên cảnh chính nằm ở z âm.
// Cách làm "tranh xa, 3D gần" (anh Trung chọn 21/12):
// - Cảnh xa sau vạch cuối sân (Hồ Gươm, Tháp Rùa, cầu Thê Húc, đền Ngọc Sơn, nhà Pháp, cây, trời, hàng băng rôn cuối sân):
//   ảnh mẫu bản rộng 21:9 (Gemini nới hai bên), dán lên tấm nền đứng ở z ≈ -11 đặt đúng góc nhìn của ảnh (san-nen-anh.mjs).
//   Camera ảnh khớp bằng vạch sân (scripts/khop-camera-anh.py) gần trùng camera trong trận nên cảnh xa, cây đa, phượng gần như không lệch.
// - Phía gần dựng 3D theo bố cục ảnh: mặt cỏ, hàng băng rôn hai bên dán hình băng rôn cắt từ ảnh (san/bang-ron-ha-noi.png),
//   bậc khán đài, lối lát gạch. Khán giả là người vẽ tay cắt từ hai dải nền xanh (san/khan-gia-ha-noi.webp, khan-gia-the.mjs),
//   ngồi ghế gỗ khung xanh như ảnh, luôn quay mặt về camera nên không méo, nhún khi có điểm.
import { paintedScene } from './san-nen-anh.mjs';
import { cardCrowd } from './khan-gia-the.mjs';

// 24 người cắt từ hai dải khán giả (scripts/cat-khan-gia.py): [x, y, rộng, cao trong atlas, rộng m, cao m, neo]
const FANS = { src: 'san/khan-gia-ha-noi.webp', w: 2048, h: 649, cells: [[0,0,175,326,0.719,1.341,0.49],[177,0,160,309,0.656,1.272,0.458],[339,0,149,289,0.611,1.188,0.586],[490,0,136,316,0.558,1.3,0.427],[628,0,150,329,0.616,1.353,0.486],[780,0,139,304,0.57,1.252,0.537],[921,0,166,332,0.683,1.364,0.577],[1089,0,131,313,0.539,1.288,0.478],[1222,0,118,269,0.486,1.105,0.535],[1342,0,143,322,0.589,1.323,0.538],[1487,0,114,307,0.469,1.264,0.467],[1603,0,210,327,0.864,1.344,0.566],[1815,0,183,309,0.753,1.269,0.467],[0,334,123,290,0.506,1.191,0.535],[125,334,141,260,0.581,1.069,0.554],[268,334,133,293,0.547,1.205,0.596],[403,334,151,308,0.622,1.266,0.466],[556,334,142,315,0.586,1.295,0.516],[700,334,171,310,0.703,1.277,0.542],[873,334,136,297,0.561,1.222,0.464],[1011,334,127,239,0.522,0.983,0.551],[1140,334,168,306,0.691,1.256,0.534],[1310,334,134,293,0.55,1.206,0.477],[1446,334,170,315,0.7,1.295,0.529]] };

export function hanoiArt(T, h) {
  const { W, L, box, std, cTex, cheer = () => 0 } = h;
  const g = new T.Group();
  const half = L / 2, side = W / 2;

  // ---- cảnh xa: ảnh mẫu bản rộng 2986x1280 (camera ảnh: cao 3,39 m, z 14,61, cúi 7,62°, góc nhìn dọc 36,7°) ----
  const P = paintedScene(T, g, { src: 'san/nen-ha-noi.jpg', size: [2986, 1280], tex: [2048, 878], fade: .03,
    cam: { h: 3.39, z: 14.61, pitch: 7.62, fov: 36.69 } });
  const ZB = -11.2; // sau hàng băng rôn cuối sân (bóng chết dừng ở z ≈ -10,7); chân tấm là chân hàng băng rôn trong ảnh (hàng 654)
  P.wall(ZB, 90, 654);

  // ---- lối lát gạch dưới khán đài hai bên ----
  const paveT = cTex(128, 128, (x, w, hh) => {
    x.fillStyle = '#c29a7e'; x.fillRect(0, 0, w, hh); x.strokeStyle = 'rgba(110,70,50,.35)'; x.lineWidth = 2;
    for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(0, i * 32); x.lineTo(w, i * 32); x.stroke(); }
    for (let j = 0; j < 4; j++) for (let i = 0; i <= 4; i++) { const a = i * 32 + (j % 2) * 16; x.beginPath(); x.moveTo(a, j * 32); x.lineTo(a, j * 32 + 32); x.stroke(); }
  }, [3, 14]);
  const paveM = new T.MeshStandardMaterial({ map: paveT, roughness: .95 });
  for (const s of [-1, 1]) { const p = new T.Mesh(new T.PlaneGeometry(9, 28), paveM); p.rotation.x = -Math.PI / 2; p.position.set(s * (side + 6.2), .004, -1); p.receiveShadow = true; g.add(p); }

  // ---- hàng băng rôn hai bên: hình băng rôn cắt từ ảnh mẫu (đỏ HANOI TOUR, kem hoa văn, đỏ cờ đuôi nheo) ----
  const banT = new T.TextureLoader().load('san/bang-ron-ha-noi.png'); banT.colorSpace = T.SRGBColorSpace; banT.anisotropy = 4; banT.wrapS = T.RepeatWrapping;
  const banBack = std(0x7a2a22, .85);
  const PANEL = 6.6; // ba tấm (đỏ, kem, đỏ cờ) dài 6,6 m
  for (const s of [-1, 1]) {
    const len = 20.4, cz = -.9, x = s * (side + 1.4);
    const o = new T.Group(); o.position.set(x, 0, cz); o.rotation.y = -s * Math.PI / 2; g.add(o);
    const t = banT.clone(); t.needsUpdate = true; t.repeat.set(len / PANEL, 1);
    const f = new T.Mesh(new T.PlaneGeometry(len, .66), new T.MeshBasicMaterial({ map: t, toneMapped: false }));
    f.position.set(0, .36, .04); f.rotation.x = -.12; o.add(f);
    box(o, len, .66, .05, banBack, 0, .36, 0).rotation.x = -.12;
    box(o, len, .05, .45, banBack, 0, .025, -.16);
  }

  // ---- khán đài bốn hàng hai bên (như ảnh: hàng đầu ngồi sát lối lát gạch, các hàng sau cao dần), khán giả vẽ tay ngồi ghế gỗ khung xanh ----
  // vị trí đo từ ảnh rộng bằng camera ảnh (scripts/diem-anh-ra-san.py): chân hàng đầu ở x ≈ ±6, từ z ≈ 5,6 (gần camera) tới cuối sân
  const Z0 = -10.4, Z1 = 5.6, SL = Z1 - Z0, SZ = (Z0 + Z1) / 2, rows = [];
  const plank = std(0xa77b4f, .8), frame = std(0x2f6b45, .6, .2);
  for (const s of [-1, 1]) for (let r = 0; r < 4; r++) {
    const x = s * (side + 2.9 + r * .7), y = r * .34;
    // hàng sau đứng trên sàn ván gỗ khung sắt xanh để hở như khán đài trong ảnh
    if (r) {
      box(g, .72, .05, SL, plank, x, y - .025, SZ);
      box(g, .04, .06, SL, frame, x + s * .34, y - .08, SZ);
      for (let z = Z0; z <= Z1 + .01; z += SL / 10) for (const e of [-.32, .32]) box(g, .05, y - .05, .05, frame, x + e, (y - .05) / 2, z);
    }
    rows.push({ x, y, z0: Z1 - r * .3, z1: Z0 + .2, flip: s > 0, start: (r * 7 + (s > 0 ? 5 : 0)) % 24 });
  }
  const fans = cardCrowd(T, g, FANS, rows, { scale: .78, gap: 1.2, skip: .12 });
  g.userData.crowd = t => fans.update(t, cheer());

  return {
    g, skyImg: 'san/troi-ngay.jpg', sky: [[0, '#2f86e0'], [.44, '#a8d8f8'], [.52, '#f1f8ff'], [1, '#f1f8ff']],
    fog: [0xdcecf2, 120, 320], hemi: [0xffffff, 0x7fa07a, 1.15], sun: [0xfff1d8, 2.6, -6, 15, 8],
    ground: 0x6aa85c, surr: 0x5fa456, court: 0x3b8fd8, kit: 0x5cbc62, exp: 1.04
  };
}
