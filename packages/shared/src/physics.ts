// Vật lý bóng của PIK!, tách nguyên văn từ hàm phys() của v77 (site/index.html).
// Giữ bước thời gian, hệ số và thứ tự phép tính như cũ để kết quả trùng từng bit.
// Đổi một hệ số ở đây là đổi cân bằng trận: cần đối chiếu lại bằng scripts/compare-phys-v77.mjs.

/** Kích thước sân (mét). Lưới ở z = 0, phía người chơi z > 0. */
export const COURT = Object.freeze({
  /** Chiều ngang sân. */
  W: 6.1,
  /** Chiều dài sân. */
  L: 13.41,
  /** Khoảng từ lưới tới vạch khu bếp. */
  K: 2.13,
});

/** Hệ số vật lý bóng. */
export const PHYS = Object.freeze({
  /** Gia tốc trọng trường (m/s²). */
  G: 9.8,
  /** Bán kính bóng (m). */
  BR: 0.037,
  /** Chiều cao lưới (m). */
  NETH: 0.89,
  /** Hệ số cản không khí, tỉ lệ với tốc độ. */
  KD: 0.035,
  /** Hệ số xoáy (Magnus) theo trục dọc. */
  KM: 0.0018,
  /** Bước con khi tích phân (giây). */
  SUB: 1 / 240,
  /** Hệ số nảy khi bóng chạm mép lưới (dây viền trên), theo phương pháp tuyến. */
  CORD_E: 0.35,
  /** Phần vận tốc tiếp tuyến còn lại sau khi chạm mép lưới (ma sát với dây viền). */
  CORD_T: 0.7,
  /** Phần vận tốc ngang (x) còn lại sau khi chạm mép lưới. */
  CORD_X: 0.8,
});

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/**
 * Trạng thái bóng. Hàm sửa trực tiếp p, v, w, netted.
 * netted: bóng đã chạm lưới (mép hay thân) trong lượt bay này, không xét lưới nữa. Đặt sẵn true để mô phỏng bỏ qua lưới.
 */
export interface BallState {
  p: Vec3;
  v: Vec3;
  /** Xoáy: dương là topspin, âm là backspin. */
  w?: number;
  /** Đã chạm lưới trong pha này. */
  netted?: boolean;
}

/** Gọi mỗi lần bóng nảy, nhận bản sao vị trí nảy. Trả về true để dừng ngay. */
export type BounceHandler = (p: Vec3) => boolean | void;

const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));

/**
 * Cho bóng bay thêm dt giây theo từng bước con PHYS.SUB: cản gió, xoáy, lưới, nảy sân.
 * Lưới (USA Pickleball 2026, 13.A: bóng chạm lưới vẫn sống, kể cả quả giao). Xét theo độ cao tâm bóng lúc qua mặt lưới,
 * so với mép trên của lưới (NETH):
 * - cao hơn mép từ một bán kính bóng trở lên: qua sạch;
 * - tâm ngang hoặc cao hơn mép, dưới một bán kính: **chạm mép lưới** (dây viền). Bóng nảy trên mép theo pháp tuyến từ mép
 *   tới tâm bóng (hệ số CORD_E, ma sát CORD_T, CORD_X): chạm phần trên thì nảy lên, lăn qua chậm lại; chạm thấp thì rơi lại.
 *   Tất định, nên game và máy chủ ra cùng kết quả;
 * - tâm thấp hơn mép: chạm mặt lưới, rơi lại phía người đánh (như v77).
 * Ngoài dải mép lưới, kết quả trùng từng bit với phys() của v77.
 */
export function stepBall(s: BallState, dt: number, onBounce?: BounceHandler | null): void {
  const { G, BR, NETH, KD, KM, SUB } = PHYS;
  const { W } = COURT;
  const p = s.p;
  const v = s.v;
  let t = 0;
  while (t < dt - 1e-9) {
    const h = Math.min(SUB, dt - t);
    t += h;
    const z0 = p.z, y0 = p.y;
    // Cùng công thức với THREE.Vector3.length() để giữ từng bit.
    const sp = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
    const vh = Math.hypot(v.x, v.z);
    const w = s.w || 0;
    const drag = 1 - KD * sp * h;
    v.x *= drag;
    v.y *= drag;
    v.z *= drag;
    v.y -= (G + KM * w * vh) * h;
    p.x += v.x * h;
    p.y += v.y * h;
    p.z += v.z * h;
    // độ cao tâm bóng so với mép lưới, nội suy tại mặt lưới (z = 0); xét cả bóng đi lên lẫn đi xuống trong bước con
    const d = !s.netted && Math.sign(z0) !== Math.sign(p.z) && Math.abs(p.x) < W / 2 + 0.3 ? y0 + (p.y - y0) * (z0 / (z0 - p.z)) - NETH : BR;
    if (d < BR) {
      if (d < 0) {
        // tâm thấp hơn mép: chạm mặt lưới, rơi lại phía người đánh (v77)
        s.netted = true;
        p.z = z0 > 0 ? BR : -BR;
        v.z *= -0.15;
        v.x *= 0.3;
        v.y = Math.min(v.y, 0);
      } else {
        // mép lưới (tâm ngang hoặc cao hơn mép, dưới một bán kính): pháp tuyến (ny, nz) từ mép tới tâm bóng, tâm ở phía bóng tới
        s.netted = true;
        const { CORD_E, CORD_T, CORD_X } = PHYS;
        const sz = z0 > 0 ? 1 : -1, ny = d / BR, nz = sz * Math.sqrt(1 - ny * ny);
        const vn = v.y * ny + v.z * nz, ty = v.y - vn * ny, tz = v.z - vn * nz;
        const vn2 = vn < 0 ? -CORD_E * vn : vn;
        v.y = vn2 * ny + CORD_T * ty;
        v.z = vn2 * nz + CORD_T * tz;
        v.x *= CORD_X;
        p.y = NETH + ny * BR;
        p.z = nz * BR || sz * 1e-6;
        s.w = w * 0.5;
      }
    } // d ≥ BR: tâm qua cao hơn mép từ một bán kính, qua sạch
    if (p.y < BR && v.y < 0) {
      p.y = BR;
      v.y = -v.y * (w < -35 ? 0.4 : 0.63);
      const f = 0.78 + clamp(w * 0.0012, -0.1, 0.08);
      v.x *= f;
      v.z *= f;
      s.w = w * 0.4;
      if (v.y < 0.35) v.y = 0;
      if (onBounce && onBounce({ x: p.x, y: p.y, z: p.z })) return;
    }
  }
}
