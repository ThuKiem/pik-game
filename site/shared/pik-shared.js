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
const AI_LEVELS = Object.freeze({
  easy: Object.freeze({ name: "Dễ", sp: 0.78, err: 0.26, react: 0.42, deep: 0.55, iq: 0.25, read: 0.1 }),
  mid: Object.freeze({ name: "Vừa", sp: 0.93, err: 0.13, react: 0.24, deep: 0.75, iq: 0.55, read: 0.35 }),
  hard: Object.freeze({ name: "Khó", sp: 1.06, err: 0.05, react: 0.1, deep: 0.9, iq: 1, read: 0.8 }),
  pro: Object.freeze({ name: "Pro", sp: 1.12, err: 0.03, react: 0.06, deep: 0.95, iq: 1.15, read: 0.95, arm: 1.12, pw: 1.08 })
});
function aiLevels() {
  const out = {};
  for (const k of Object.keys(AI_LEVELS)) out[k] = { ...AI_LEVELS[k] };
  return out;
}
function pickIntent(lvl, oz, az, rand) {
  const r = rand();
  if (lvl === "easy") return r < 0.65 ? "giu" : r < 0.92 ? "tan" : "bat";
  if (lvl === "mid") {
    if (az < 4) return r < 0.55 ? "giu" : r < 0.88 ? "tan" : "bat";
    return r < 0.4 ? "giu" : r < 0.88 ? "tan" : "bat";
  }
  if (oz < 3.2 && r < 0.22) return "bat";
  if (az < 4) return r < 0.62 ? "giu" : "tan";
  if (oz > 5) return r < 0.5 ? "giu" : r < 0.9 ? "tan" : "bat";
  return r < 0.35 ? "giu" : "tan";
}
function pickServe(lvl, rand) {
  const r = rand();
  if (lvl === "easy") return "giu";
  if (lvl === "mid") return r < 0.75 ? "giu" : "tan";
  return r < 0.5 ? "giu" : r < 0.85 ? "tan" : "bat";
}
function pickKind(intent, n, F, oz, h) {
  const fz = Math.abs(F.z);
  if (n === "smash" && intent !== "giu" && F.y > 1.45 * h / 1.62) return "smash";
  if (intent === "giu") return fz < COURT.K + 1.3 ? "dink" : "drop";
  if (intent === "tan") return "drive";
  return oz < 4.5 ? "lob" : "short";
}
export {
  AI_LEVELS,
  COURT,
  PHYS,
  aiLevels,
  hasWon,
  isGamePoint,
  pickIntent,
  pickKind,
  pickServe,
  scorePoint,
  stepBall
};
