// TỆP DỰNG TỰ ĐỘNG từ packages/shared/src: đừng sửa tay. Sửa mã nguồn rồi chạy `npm run build`.
function hasWon(score, side, target) {
  return score[side] >= target && score[side] - score[1 - side] >= 2;
}
function isGamePoint(score, target) {
  return [0, 1].some((k) => score[k] >= target - 1 && score[k] > score[1 - k]);
}
function scorePoint(s, w, mate) {
  const score = [s.score[0], s.score[1]];
  let server = s.server;
  const d = s.doubles;
  let doubles = d ? { num: d.num, sv: d.sv, right: [d.right[0], d.right[1]] } : null;
  let kind;
  if (s.rules === "std" && w !== server && doubles && doubles.num === 1) {
    kind = "second-server";
    doubles = { num: 2, sv: mate(doubles.sv), right: doubles.right };
  } else if (s.rules === "std" && w !== server) {
    kind = "side-out";
    server = w;
    if (doubles) doubles = { num: 1, sv: doubles.right[w], right: doubles.right };
  } else {
    kind = "point";
    score[w]++;
    if (doubles) {
      const right = [doubles.right[0], doubles.right[1]];
      if (w === server) {
        right[w] = mate(right[w]);
        doubles = { num: doubles.num, sv: doubles.sv, right };
      } else {
        doubles = { num: 1, sv: score[w] % 2 === 0 ? right[w] : mate(right[w]), right };
      }
    }
    server = w;
  }
  const finished = hasWon(score, w, s.target);
  return { kind, winner: w, score, server, doubles, finished, gamePoint: !finished && isGamePoint(score, s.target) };
}
const COURT = Object.freeze({
  /** Chiều ngang sân. */
  W: 6.1,
  /** Chiều dài sân. */
  L: 13.41,
  /** Khoảng từ lưới tới vạch khu bếp. */
  K: 2.13
});
const PHYS = Object.freeze({
  /** Gia tốc trọng trường (m/s²). */
  G: 9.8,
  /** Bán kính bóng (m). */
  BR: 0.037,
  /** Chiều cao lưới (m). */
  NETH: 0.89,
  /** Hệ số cản không khí, tỉ lệ với tốc độ. */
  KD: 0.035,
  /** Hệ số xoáy (Magnus) theo trục dọc. */
  KM: 18e-4,
  /** Bước con khi tích phân (giây). */
  SUB: 1 / 240
});
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
function stepBall(s, dt, onBounce) {
  const { G, BR, NETH, KD, KM, SUB } = PHYS;
  const { W } = COURT;
  const p = s.p;
  const v = s.v;
  let t = 0;
  while (t < dt - 1e-9) {
    const h = Math.min(SUB, dt - t);
    t += h;
    const z0 = p.z;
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
    if (!s.netted && Math.sign(z0) !== Math.sign(p.z) && Math.abs(p.x) < W / 2 + 0.3 && p.y < NETH + BR) {
      s.netted = true;
      p.z = z0 > 0 ? BR : -BR;
      v.z *= -0.15;
      v.x *= 0.3;
      v.y = Math.min(v.y, 0);
    }
    if (p.y < BR && v.y < 0) {
      p.y = BR;
      v.y = -v.y * (w < -35 ? 0.4 : 0.63);
      const f = 0.78 + clamp(w * 12e-4, -0.1, 0.08);
      v.x *= f;
      v.z *= f;
      s.w = w * 0.4;
      if (v.y < 0.35) v.y = 0;
      if (onBounce && onBounce({ x: p.x, y: p.y, z: p.z })) return;
    }
  }
}
export {
  COURT,
  PHYS,
  hasWon,
  isGamePoint,
  scorePoint,
  stepBall
};
