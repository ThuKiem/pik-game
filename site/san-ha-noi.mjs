// Sân Hà Nội (World Tour chặng 1) · giống ảnh mẫu anh Trung duyệt (site/san/nen-ha-noi.jpg, bản gốc ở coordination/ban-giao/giao-dien-21-12/san/ha-noi.jpg).
// Đơn vị mét, gốc ở giữa lưới, camera ở sau vạch cuối phía z dương nên cảnh chính nằm ở z âm.
// Ảnh mẫu được chiếu lên vài mặt đơn giản đặt đúng chỗ (san-nen-anh.mjs): mặt đất, hàng băng rôn hai bên và sau sân,
// khán đài nghiêng hai bên, bảng điểm, tấm nền Hồ Gươm phía sau (Tháp Rùa, cầu Thê Húc, đền Ngọc Sơn, nhà Pháp, cây đa, phượng).
// Mặt sân, vạch, lưới, tay vợt và bóng vẫn là 3D của game.
import { paintedScene } from './san-nen-anh.mjs';

export function hanoiArt(T) {
  const g = new T.Group();
  // camera ảnh mẫu khớp bằng các vạch sân: cao 3,5 m, z 16,5, cúi 9°, góc nhìn dọc 26°
  const P = paintedScene(T, g, {
    src: 'san/nen-ha-noi.jpg', cam: { h: 3.5, z: 16.5, pitch: 9, fov: 26 },
    // che mặt sân và lưới vẽ trong ảnh (toạ độ điểm ảnh 1600x900), hai dấu lấp lánh góc phải dưới
    masks: [
      { poly: [[566, 410], [1032, 410], [1395, 832], [202, 832]], grad: [410, '#84b878', 860, '#5f9558'] },
      { poly: [[424, 444], [1178, 444], [1178, 552], [424, 552]], grad: [444, '#7fb372', 552, '#77ad6a'] },
      { circle: [1448, 775, 48], color: '#5d9057' }, { circle: [1528, 852, 48], color: '#5b8e55' },
    ],
    // mặt đất: che băng rôn và khán giả hai bên (đã có mặt đứng riêng) bằng màu cỏ
    groundMasks: [
      { poly: [[0, 360], [580, 360], [528, 400], [0, 770]], color: '#5e9558' },
      { poly: [[1025, 360], [1600, 360], [1600, 765], [1110, 400]], color: '#5e9558' },
      { poly: [[470, 360], [1140, 360], [1140, 400], [470, 400]], color: '#8ab97c' },
    ],
  });
  const { V, quad } = P;
  const ZB = -11.2; // tấm nền đứng ngay sau hàng băng rôn cuối sân (bóng chết dừng ở z ≈ -10,7)
  P.ground(22, ZB, 40);
  P.wall(ZB, 70);
  for (const s of [-1, 1]) {
    // hàng băng rôn dọc hai bên sân, hơi loe ra phía camera
    quad(V(s * 4.3, 0, ZB), V(s * 4.8, 0, 4.6), V(s * 4.8, .8, 4.6), V(s * 4.3, .8, ZB), 20, 2);
    // khán đài nghiêng phía sau băng rôn và tường sau cùng (người đứng, cây)
    quad(V(s * 4.4, .8, ZB), V(s * 4.9, .8, 4.6), V(s * 10, 3.4, 4.6), V(s * 9.6, 3.4, ZB), 40, 16);
    quad(V(s * 9.6, 3.4, ZB), V(s * 10, 3.4, 4.6), V(s * 10, 9, 4.6), V(s * 9.6, 9, ZB), 40, 12);
  }

  return {
    g, skyImg: 'san/troi-ngay.jpg', sky: [[0, '#2f86e0'], [.44, '#a8d8f8'], [.52, '#f1f8ff'], [1, '#f1f8ff']],
    fog: [0xdcecf2, 120, 320], hemi: [0xffffff, 0x7fa07a, 1.15], sun: [0xfff1d8, 2.6, -6, 15, 8],
    ground: 0x5a9a50, surrHide: true, surr: 0x4caa58, court: 0x3b8fd8, kit: 0x5cbc62, exp: 1.04
  };
}
