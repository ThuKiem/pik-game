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
        right[w] = mate(right[w]);
        doubles = { num: 1, sv: right[w], right };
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
  SUB: 1 / 240,
  /** Hệ số nảy khi bóng chạm mép lưới (dây viền trên), theo phương pháp tuyến. */
  CORD_E: 0.35,
  /** Phần vận tốc tiếp tuyến còn lại sau khi chạm mép lưới (ma sát với dây viền). */
  CORD_T: 0.7,
  /** Phần vận tốc ngang (x) còn lại sau khi chạm mép lưới. */
  CORD_X: 0.8
});
const clamp$1 = (value, min, max) => Math.max(min, Math.min(max, value));
function stepBall(s, dt, onBounce) {
  const { G, BR, NETH, KD, KM, SUB } = PHYS;
  const { W } = COURT;
  const p = s.p;
  const v = s.v;
  let t = 0;
  while (t < dt - 1e-9) {
    const h = Math.min(SUB, dt - t);
    t += h;
    const z0 = p.z, y0 = p.y;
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
    const d = !s.netted && Math.sign(z0) !== Math.sign(p.z) && Math.abs(p.x) < W / 2 + 0.3 ? y0 + (p.y - y0) * (z0 / (z0 - p.z)) - NETH : BR;
    if (d < BR) {
      if (d < 0) {
        s.netted = true;
        p.z = z0 > 0 ? BR : -BR;
        v.z *= -0.15;
        v.x *= 0.3;
        v.y = Math.min(v.y, 0);
      } else {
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
    }
    if (p.y < BR && v.y < 0) {
      p.y = BR;
      v.y = -v.y * (w < -35 ? 0.4 : 0.63);
      const f = 0.78 + clamp$1(w * 12e-4, -0.1, 0.08);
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
  // Trung 19/12/2026: máy mức Khó cũ thành mức Vừa; Khó và Pro làm lại mạnh hơn (người mới vẫn vô địch được giải Khó ngay lần đầu).
  // Trước đó: Vừa { sp .93, err .13, react .24, deep .75, iq .55, read .35 }; Khó { sp 1.06, err .05, react .1, deep .9, iq 1, read .8 };
  // Pro { sp 1.12, err .03, react .06, deep .95, iq 1.15, read .95, arm 1.12, pw 1.08 }.
  mid: Object.freeze({ name: "Vừa", sp: 1.06, err: 0.05, react: 0.1, deep: 0.9, iq: 1, read: 0.8 }),
  hard: Object.freeze({ name: "Khó", sp: 1.18, err: 0.015, react: 0.05, deep: 0.96, iq: 1.3, read: 0.97, arm: 1.14, pw: 1.1 }),
  pro: Object.freeze({ name: "Pro", sp: 1.24, err: 5e-3, react: 0.03, deep: 0.98, iq: 1.45, read: 0.98, arm: 1.22, pw: 1.16 })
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
const { name: _v, ...KHO_CU } = AI_LEVELS.hard;
const OFFLINE_LEVELS = Object.freeze({
  easy: AI_LEVELS.easy,
  mid: Object.freeze({ ...KHO_CU, name: "Vừa", err: 0, missEasy: 0.02, missForced: 0.3 }),
  hard: Object.freeze({ ...AI_LEVELS.hard, err: 0, missEasy: 8e-3, missForced: 0.25 }),
  pro: Object.freeze({ ...AI_LEVELS.pro, sp: 1.18, arm: 1.14, pw: 1.1, err: 0, missEasy: 5e-3, missForced: 0.245 })
});
function offlineLevels() {
  const out = {};
  for (const k of Object.keys(OFFLINE_LEVELS)) out[k] = { ...OFFLINE_LEVELS[k] };
  return out;
}
const c01 = (x) => x > 0 ? x < 1 ? x : 1 : 0;
function pressureOf(s) {
  if (s.lunge) return 1;
  const fast = c01((s.speed - 9) / 13), rush = c01((0.9 - s.time) / 0.6), run = c01((s.effort - 0.35) / 0.5);
  const far = c01((s.stretch - 0.2) / 0.6), low = c01((0.5 - s.y) / 0.2);
  return 1 - (1 - 0.55 * fast) * (1 - 0.4 * rush) * (1 - 0.65 * run) * (1 - 0.6 * far) * (1 - 0.2 * low);
}
function missChance(L, kind, pressure) {
  const e = L.missEasy || 0, f = L.missForced || 0;
  if (kind === "serve") return e * 0.5;
  return e + (f - e) * Math.pow(c01(pressure), 1.5);
}
function missShape(kind, s, aim, rand) {
  const soft = kind === "dink" || kind === "drop" || kind === "short";
  const net = kind === "lob" ? 0 : 0.35 + 0.6 * c01((0.6 - s.y) / 0.3) + (soft ? 0.4 : 0);
  const long = soft ? 0 : 0.3 + 0.5 * c01((s.speed - 9) / 13) + (kind === "lob" ? 0.5 : 0);
  const wide = 0.1 + 0.5 * Math.min(1, Math.abs(aim));
  const r = rand() * (net + long + wide);
  return r < net ? "net" : r < net + long ? "long" : "wide";
}
function missBy(shape, rand) {
  return shape === "net" ? PHYS.NETH - PHYS.BR - 0.02 - rand() * 0.16 : 0.12 + rand() * 0.38;
}
const attackable = (c) => c.y > 1.15 && c.az < 5;
function pickPlay(lvl, c, rand) {
  if (lvl === "easy") return { intent: pickIntent("easy", c.oz, c.az, rand) };
  if (lvl === "mid") return { intent: pickIntent("hard", c.oz, c.az, rand) };
  const r = rand(), pro = lvl === "pro";
  if (attackable(c)) return r < (pro ? 0.96 : 0.8) ? { intent: "tan", kind: "smash" } : { intent: "giu" };
  if (c.pressure > 0.55) {
    if (pro) return r < 0.82 ? { intent: "giu" } : r < 0.92 ? { intent: "bat", kind: "lob" } : { intent: "tan" };
    return r < 0.35 ? { intent: "bat", kind: "lob" } : r < 0.8 ? { intent: "giu" } : { intent: "tan" };
  }
  if (c.az >= 4 && c.oz < 4.5) {
    if (pro) return r < 0.45 ? { intent: "giu" } : r < 0.63 ? { intent: "bat", kind: "lob" } : r < 0.83 ? { intent: "tan", body: true } : { intent: "tan" };
    return r < 0.6 ? { intent: "giu" } : r < 0.72 ? { intent: "bat", kind: "lob" } : { intent: "tan" };
  }
  if (c.az < 4) return r < (pro ? 0.4 : 0.28) ? { intent: "giu" } : r < (pro ? 0.88 : 0.93) ? { intent: "tan" } : { intent: "bat" };
  return r < 0.35 ? { intent: "giu" } : r < 0.92 ? { intent: "tan" } : { intent: "bat" };
}
function pickAim(lvl, away, foe, play, pressure, rand) {
  const lim = (x) => Math.max(-1, Math.min(1, x)), k = 1 - 0.35 * c01(pressure);
  const r = rand(), n = (rand() - 0.5) * 0.3;
  if (play.body) return lim(foe + n * 0.5);
  if (lvl === "pro") return lim((Math.abs(away) > 0.3 ? away * 0.85 : (r < 0.5 ? -1 : 1) * 0.5) * k + n);
  return lim((r < 0.8 ? away : (r - 0.9) * 10 * 0.8) * k + n * 1.3);
}
function rampLevel(D, ramp) {
  const R = ramp || {}, v = (x) => Number.isFinite(x) ? x : 1;
  const cu = D.missForced === void 0;
  const up = (x) => cu ? x : Math.max(1, x), dn = (x) => cu ? x : Math.min(1, x);
  const e = up(v(R.err)), lv = dn(v(R.lv));
  const out = {
    err: D.err * e,
    react: D.react * up(v(R.react)),
    sp: D.sp * dn(v(R.sp)),
    iq: D.iq * lv,
    read: Math.min(0.98, D.read * lv)
  };
  if (!cu) {
    out.missEasy = (D.missEasy || 0) * e;
    out.missForced = (D.missForced || 0) * e;
  }
  return out;
}
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const v3 = (x, y, z) => ({ x, y, z });
const copy = (p) => ({ x: p.x, y: p.y, z: p.z });
const SHOT_KINDS = Object.freeze(["dink", "drop", "drive", "lob", "smash", "short", "slice"]);
const SHOT_SPREAD = Object.freeze({
  drive: 2,
  dink: 1,
  drop: 1.3,
  lob: 1.6,
  smash: 1.5,
  short: 1,
  slice: 1.5,
  serve: 1.4
});
const TIMING_WINDOW = Object.freeze({ easy: 1.2, mid: 0.8, hard: 0.56, pro: 0.36 });
const MISS_RATE = Object.freeze({
  mid: Object.freeze({ ok: 5e-3, off: 0.15 }),
  hard: Object.freeze({ ok: 0.03, off: 0.28 }),
  pro: Object.freeze({ ok: 0.07, off: 0.45 })
});
const LOWK = { dink: 1, drop: 1, short: 1 };
const inCourt = (p, m = 0) => Math.abs(p.x) <= COURT.W / 2 + m && Math.abs(p.z) <= COURT.L / 2 + m;
const LINE_MARGIN = PHYS.BR;
const ballIn = (p) => inCourt(p, LINE_MARGIN);
function serveFault(p, serveX) {
  if (!ballIn(p)) return "out";
  if (Math.abs(p.z) <= COURT.K + LINE_MARGIN) return "kitchen";
  if (p.x * Math.sign(serveX) > LINE_MARGIN) return "court";
  return null;
}
const serveIn = (p, serveX) => serveFault(p, serveX) === null;
const FOOT_REACH = 0.15;
const touchesKitchen = (z) => Math.abs(z) <= COURT.K + FOOT_REACH;
const KITCHEN_STOP = COURT.K + FOOT_REACH + 0.01;
const VOLLEY_STAND = COURT.K + FOOT_REACH + 0.05;
const MOMENTUM_WINDOW = 0.8;
const BODY_R = 0.12;
const BODY_H = 1.7;
const BODY_GRACE = 0.25;
const BODY_TOL = 0.05;
function bodyCross(a, b, pos, h = BODY_H) {
  const R = BODY_R * h / BODY_H + PHYS.BR;
  const ax = a.x - pos.x, az = a.z - pos.z, dx = b.x - a.x, dz = b.z - a.z;
  const A = dx * dx + dz * dz, Bq = ax * dx + az * dz, C = ax * ax + az * az - R * R;
  let f1, f2;
  if (A < 1e-12) {
    if (C > 0) return -1;
    f1 = 0;
    f2 = 1;
  } else {
    const disc = Bq * Bq - A * C;
    if (disc < 0) return -1;
    const r = Math.sqrt(disc);
    f1 = Math.max(0, (-Bq - r) / A);
    f2 = Math.min(1, (-Bq + r) / A);
    if (f1 > f2) return -1;
  }
  const top = h + PHYS.BR, ya = a.y + (b.y - a.y) * f1, yb = a.y + (b.y - a.y) * f2;
  const ok = (y) => y < top && y > -PHYS.BR;
  if (ok(ya)) return f1;
  if (!ok(yb) || ya < top) return -1;
  return f1 + (f2 - f1) * (ya - top) / (ya - yb);
}
function shotVel(from, tgt, T) {
  const v = v3((tgt.x - from.x) / T, 0, (tgt.z - from.z) / T);
  v.y = (tgt.y - from.y + 0.5 * PHYS.G * T * T) / T;
  return v;
}
function flight(from, v, w) {
  const s = { p: copy(from), v: copy(v), w, netted: true };
  let t = 0;
  let netY = null;
  let hit = null;
  for (let i = 0; i < 500 && !hit; i++) {
    const z0 = s.p.z;
    stepBall(s, 1 / 120, (p) => {
      hit = p;
      return true;
    });
    t += 1 / 120;
    if (netY === null && Math.sign(z0) !== Math.sign(s.p.z)) netY = s.p.y;
  }
  return { p: hit || s.p, t, netY };
}
const CLR_MIN = 0.02;
const CLR_MAX = 0.05;
const CLR_MODES = Object.freeze(["A", "B", "C"]);
const CLR_DEFAULT = "C";
function netClr(rand) {
  return CLR_MIN + rand() * (CLR_MAX - CLR_MIN);
}
function shotClr(kind, rand, mode = CLR_DEFAULT) {
  const u = rand();
  if (mode === "B") return CLR_MIN + u * (CLR_MAX - CLR_MIN);
  if (mode === "C") {
    if (kind === "drive" || kind === "smash") return CLR_MIN + u * (CLR_MAX - CLR_MIN);
    if (kind === "slice") return 0.05 + u * 0.03;
  }
  return 0.12;
}
function aimShot(from, tx, tz, T, w = 0, clr = 0.12) {
  const { G, BR, NETH } = PHYS;
  let v = v3(0, 0, 0);
  for (let k = 0; k < 16; k++) {
    v = shotVel(from, v3(tx, BR, tz), T);
    let r;
    for (let i = 0; i < 9; i++) {
      r = flight(from, v, w);
      const ex = tx - r.p.x, ez = tz - r.p.z;
      if (Math.hypot(ex, ez) < 0.04 && Math.abs(r.t - T) < 0.03) break;
      v.x += ex / r.t;
      v.z += ez / r.t;
      v.y += G * (T - r.t) / 2;
    }
    if (r.netY !== null && r.netY < NETH + clr) {
      T *= 1.08;
      continue;
    }
    break;
  }
  return v;
}
function shotTarget(kind, intent, ax, F, s, serveX, rand, rnd = true) {
  const { W, L, K } = COURT;
  const R = () => rnd ? rand() : 0.5, o = -s, fz = Math.abs(F.z);
  let tx, tz, T, w;
  switch (kind) {
    case "serve": {
      const sx = -Math.sign(serveX || 1);
      if (intent === "tan") {
        tx = sx * W / 4 + ax * 0.6;
        tz = o * (L / 2 - 0.75 - R() * 0.5);
        T = 1.12;
        w = 40;
      } else if (intent === "bat") {
        tx = sx * (W / 2 - 0.5);
        tz = o * (K + 0.9 + R() * 0.6);
        T = 1.3;
        w = 0;
      } else {
        tx = sx * W / 4 + ax * 0.6;
        tz = o * (K + (L / 2 - K) * (0.5 + R() * 0.25));
        T = 1.45;
        w = 10;
      }
      tx = sx * clamp(tx * sx, 0.35, W / 2 - 0.35);
      break;
    }
    case "drive":
      tx = ax * W * 0.4;
      tz = o * (L / 2 - 1 - R() * 1.6);
      T = (fz + Math.abs(tz)) / 15 + 0.06;
      w = 60;
      break;
    case "dink":
      tx = ax * W * 0.32;
      tz = o * (K * 0.45 + R() * K * 0.4);
      T = Math.max(0.85, fz * 0.11 + 0.55);
      w = -15;
      break;
    case "drop":
      tx = ax * W * 0.32;
      tz = o * (K * 0.5 + R() * K * 0.45);
      T = fz / 7 + 0.6;
      w = -20;
      break;
    case "lob":
      tx = ax * W * 0.35;
      tz = o * (L / 2 - 0.9 - R() * 0.9);
      T = 1.55 + R() * 0.25;
      w = 25;
      break;
    case "slice":
      tx = ax * W * 0.38;
      tz = o * (L / 2 - 2 - R() * 1.6);
      T = (fz + Math.abs(tz)) / 11.5 + 0.12;
      w = -55;
      break;
    case "smash":
      tx = ax * W * 0.38;
      tz = o * (3 + R() * 2.5);
      T = (fz + Math.abs(tz)) / 22 + 0.05;
      w = 40;
      break;
    default: {
      const sg = Math.abs(ax) > 0.15 ? Math.sign(ax) : R() < 0.5 ? -1 : 1;
      tx = sg * W * 0.4;
      tz = o * (K + 0.3 + R() * 0.6);
      T = Math.max(0.8, fz / 8 + 0.5);
      w = -25;
    }
  }
  return { tx, tz, T, w };
}
function gradeRelease(rel, level, aim = 0) {
  if (rel == null || !Number.isFinite(rel)) return { g: "late", sp: 0.3, aim };
  const w = TIMING_WINDOW[level] ?? TIMING_WINDOW.mid;
  if (rel >= -w && rel <= 0.02) return { g: "ok", sp: 0.05, aim };
  if (rel > 0.02) return { g: "late", sp: 0.3, aim };
  return { g: "early", sp: Math.min(0.55, 0.22 + (-rel - w) * 0.6), aim, e: -rel - w };
}
function missWhy(kind, gr, lv, rand) {
  const M = MISS_RATE[lv];
  if (!M || !gr || !["ok", "early", "late"].includes(gr.g)) return null;
  if (gr.g === "ok") return null;
  const a = Math.abs(gr.aim || 0), ov = gr.ov || 0;
  if (ov > 0 && rand() < Math.min(0.95, ov * 1.6 * (lv === "pro" ? 1.25 : 1))) return "wide";
  if (gr.g === "early") return rand() < M.off * clamp(0.7 + (gr.e || 0) / 0.4, 0.6, 1.4) ? "long" : null;
  if (gr.g === "late") return rand() < M.off ? "net" : null;
  return rand() < M.ok * (0.7 + 0.8 * a) ? a > 0.6 ? "edge" : LOWK[kind] ? "net" : "long" : null;
}
function shotMiss(why, kind, o, F, s, aim, rand) {
  const { W, L } = COURT;
  if (why === "long") {
    s.tx = clamp(s.tx, -(W / 2 - 0.3), W / 2 - 0.3);
    s.tz = o * (L / 2 + 0.4 + rand() * 1.2);
    s.T *= 1.15;
  } else if (why === "wide" || why === "edge") {
    const sg = Math.sign(aim || 0) || (rand() < 0.5 ? -1 : 1);
    s.tx = sg * (W / 2 + 0.3 + rand() * (why === "wide" ? 0.9 : 0.35));
    s.tz = o * clamp(Math.abs(s.tz), 0.8, L / 2 - 0.4);
  } else if (why === "net") {
    const hs = kind === "drive" || kind === "smash" ? 13 : kind === "slice" ? 11 : 7;
    s.netV = shotVel(F, v3(clamp(s.tx * 0.6, -W / 2 + 0.4, W / 2 - 0.4), 0.3 + rand() * 0.3, o * 0.05), Math.max(0.12, Math.abs(F.z) / hs));
    s.w = 0;
  }
  return s;
}
function shotSafe(s, o) {
  const { W, L } = COURT;
  s.tx = clamp(s.tx, -(W / 2 - 0.2), W / 2 - 0.2);
  s.tz = o * clamp(Math.abs(s.tz), 0.6, L / 2 - 0.25);
  return s;
}
const straightAx = (F) => clamp(F.x / (COURT.W * 0.4), -0.7, 0.7);
const randNormal = (rand) => (rand() + rand() + rand() - 1.5) / 0.5;
const canSmash = (F, h = 1.62) => F.y > 1.15 * h / 1.62;
const sideSign = (side) => side === 0 ? 1 : -1;
function serveSpots(server, ownScore) {
  const { L } = COURT;
  const even = ownScore % 2 === 0;
  const xs = (even ? 1 : -1) * (server === 0 ? 1 : -1) * 1;
  const s = sideSign(server);
  return { serveX: xs, even, serverPos: v3(xs, 0, s * (L / 2 + 0.35)), receiverPos: v3(-xs, 0, -s * (L / 2 + 0.25)) };
}
function serveContact(server, ownScore) {
  const { serveX, serverPos } = serveSpots(server, ownScore);
  return v3(serveX, 0.95, serverPos.z - sideSign(server) * 0.15);
}
function humanShot(q) {
  const { F, rand } = q;
  const s = sideSign(q.side), o = -s;
  const intent = q.intent;
  let kind;
  let ax;
  if (q.serve) {
    kind = "serve";
    ax = Math.abs(q.aim) > 0.2 ? q.aim : 0;
  } else {
    kind = SHOT_KINDS.includes(q.kind) ? q.kind : "drive";
    if (kind === "smash" && !canSmash(F)) kind = "drive";
    ax = Math.abs(q.aim) > 0.2 ? q.aim : straightAx(F);
  }
  if (q.lunge && !q.serve) kind = "lob";
  const plan = shotTarget(kind, intent, ax, F, s, q.serveX, rand);
  if (q.lunge && !q.serve) {
    plan.tx = ax * COURT.W * 0.25;
    plan.tz = o * (COURT.K + 0.5 + rand() * 1.8);
    plan.T = 1.6 + rand() * 0.25;
    plan.w = 0;
  }
  const gr = q.serve ? null : q.grade || { g: "late", sp: 0.3, aim: q.aim };
  const sp = q.serve ? { giu: 0.05, tan: 0.12, bat: 0.14 }[intent] ?? 0.05 : gr.sp;
  const spm = SHOT_SPREAD[kind] ?? 1;
  plan.tx += randNormal(rand) * sp * spm;
  plan.tz += o * randNormal(rand) * sp * spm;
  if (gr && gr.g === "ok" && (kind === "drive" || kind === "smash")) plan.T *= 0.93;
  let miss = null;
  if (!q.serve && MISS_RATE[q.level]) {
    miss = missWhy(kind, gr, q.level, rand);
    if (miss) shotMiss(miss, kind, o, F, plan, gr.aim, rand);
    else shotSafe(plan, o);
  }
  const v = plan.netV || aimShot(F, plan.tx, plan.tz, plan.T, plan.w, shotClr(kind, q.clrRand ?? rand, q.clrMode));
  return { kind, v: copy(v), w: plan.netV ? 0 : plan.w, miss, plan };
}
const RALLY_DT = 1 / 120;
class Trajectory {
  constructor(p, v, w) {
    this.states = [];
    this.bounces = [];
    this.cur = { p: copy(p), v: copy(v), w, netted: false };
    this.states.push(this.snapshot());
  }
  snapshot() {
    const c = this.cur;
    return { p: copy(c.p), v: copy(c.v), w: c.w, netted: c.netted };
  }
  /** Số bước đã tính. */
  get steps() {
    return this.states.length - 1;
  }
  /** Tính thêm cho tới ít nhất t giây. */
  extend(t, maxSteps = 2400) {
    while (this.steps * RALLY_DT < t - 1e-9 && this.steps < maxSteps) {
      const k = this.steps + 1;
      stepBall(this.cur, RALLY_DT, (p) => {
        this.bounces.push({ dt: k * RALLY_DT, p });
        return false;
      });
      this.states.push(this.snapshot());
    }
  }
  /** Trạng thái bóng sau t giây. */
  at(t) {
    this.extend(t);
    const i = Math.max(0, Math.min(this.steps, Math.floor(t / RALLY_DT + 1e-9)));
    const a = this.states[i], b = this.states[Math.min(this.steps, i + 1)];
    const f = i >= this.steps ? 0 : clamp(t / RALLY_DT - i, 0, 1);
    const L = (x, y) => x + (y - x) * f;
    return { p: v3(L(a.p.x, b.p.x), L(a.p.y, b.p.y), L(a.p.z, b.p.z)), v: v3(L(a.v.x, b.v.x), L(a.v.y, b.v.y), L(a.v.z, b.v.z)), w: a.w, netted: f > 0.5 ? b.netted : a.netted };
  }
  /** Các lần nảy trước t giây. */
  bouncesBefore(t) {
    this.extend(t);
    return this.bounces.filter((b) => b.dt <= t + 1e-9);
  }
}
function callBounce(p, by, bounces, hits, netted, serveX) {
  const side = p.z > 0 ? 0 : 1;
  const other = 1 - by;
  if (side === by) return { winner: other, reason: netted ? "Chạm lưới" : "Lỗi" };
  if (bounces === 0) {
    const ok = hits === 1 ? serveIn(p, serveX) : ballIn(p);
    if (!ok) return { winner: side, reason: hits === 1 ? "Giao hỏng" : "Ra ngoài" };
    return null;
  }
  return { winner: by, reason: "Bóng nảy 2 lần" };
}
const farOut = (p) => Math.abs(p.z) > COURT.L / 2 + 9 || Math.abs(p.x) > COURT.W / 2 + 9;
const RUN_BASE = 3.9;
const RUN_L4 = 1.1;
const LUNGE = 0.5;
const LUNGE_REC = 0.45;
const LUNGE_SLOW = 0.5;
const LUNGE_SLOWBALL = 1.08;
const LUNGE_SPREAD = 0.35;
function pathHits(tr, from, to, pos, h = BODY_H) {
  tr.extend(to);
  for (let i = Math.max(0, Math.floor(from / RALLY_DT)); i < tr.steps && i * RALLY_DT < to; i++) {
    if (bodyCross(tr.states[i].p, tr.states[i + 1].p, pos, h) >= 0) return true;
  }
  return false;
}
function dodgeSpot(tr, from, to, want, h = BODY_H) {
  if (!pathHits(tr, from, to, want, h)) return want;
  const st = tr.at(Math.max(from, 0));
  const vx = st.v.x, vz = st.v.z, n = Math.hypot(vx, vz) || 1;
  const px = -vz / n, pz = vx / n, s = Math.sign(want.z) || 1;
  for (const d of [0.35, -0.35, 0.6, -0.6, 0.9, -0.9, 1.3, -1.3]) {
    const c = { x: want.x + px * d, z: want.z + pz * d };
    if (c.z * s < 0.1) continue;
    if (!pathHits(tr, from, to, c, h)) return c;
  }
  return want;
}
function planContact(tr, side, hits, pos, maxSp, react = 0, from = 0, allowVolley = true, lunge = 0) {
  const s = sideSign(side);
  tr.extend(4);
  let firstBounce = null;
  for (const b of tr.bounces) {
    if (b.p.z * s > 0) {
      firstBounce = b;
      break;
    }
    if (b.p.z * s <= 0) return null;
  }
  if (firstBounce && !inCourt(firstBounce.p, 0.02)) return null;
  const reachW = (P, dt, extra) => Math.max(0, Math.hypot(P.x - pos.x, P.z - pos.z) - 0.9 - extra) / maxSp + react <= dt - from;
  const reach = (P, dt) => reachW(P, dt, 0);
  const cands = [];
  for (let i = Math.ceil(from / RALLY_DT); i <= tr.steps; i++) {
    const st = tr.states[i], dt = i * RALLY_DT, P = st.p;
    if (P.z * s <= 0.3) continue;
    const bounced = !!firstBounce && dt > firstBounce.dt;
    if (!bounced && allowVolley && hits >= 3 && Math.abs(P.z) >= COURT.K + 0.25 && Math.abs(P.z) <= COURT.K + 2.6 && P.y > 0.35 && P.y < 1.6)
      cands.push({ dt, P: copy(P), volley: true });
    if (bounced && st.v.y < 0 && P.y >= 0.3 && P.y <= 1.1) cands.push({ dt, P: copy(P), volley: false });
    if (firstBounce && tr.bounces.some((b) => b.dt > firstBounce.dt && b.dt <= dt)) break;
  }
  const normal = cands.find((c) => reach(c.P, c.dt));
  if (normal) return normal;
  const lg = lunge > 0 ? cands.find((c) => reachW(c.P, c.dt, lunge)) : void 0;
  if (lg) return { ...lg, lunge: true };
  return cands.find((c) => !c.volley) || null;
}
const STAT_KEYS = ["power", "control", "spin", "speed", "agility"];
const STAT_CAP = 0.1;
const PLAYSTYLES = Object.freeze({
  allcourt: { id: "allcourt", name: "Toàn diện", en: "All-Court", shift: {}, passive: { pingBoost: true } },
  banger: {
    id: "banger",
    name: "Tay đập",
    en: "The Banger",
    shift: { power: 0.06, spin: 0.04, control: -0.06, agility: -0.04 },
    passive: { driveKick: 1.1, dinkLoose: 0.3 }
  },
  dinker: {
    id: "dinker",
    name: "Bậc thầy Kitchen",
    en: "The Dinker",
    shift: { control: 0.06, agility: 0.04, power: -0.06, speed: -0.04 },
    passive: { smashRingLead: 0.15 }
  },
  speedster: {
    id: "speedster",
    name: "Vua bao sân",
    en: "The Speedster",
    shift: { speed: 0.05, power: -0.03, agility: -0.02 },
    passive: { dive: 0.35, diveCooldown: 2 }
  }
});
const PADDLE_MODELS = Object.freeze({
  balanced: { id: "balanced", name: "Cân bằng", core: "Lõi vừa", shift: {} },
  power: { id: "power", name: "Thiên lực", core: "Lõi mỏng", shift: { power: 0.04, control: -0.04 } },
  control: { id: "control", name: "Thiên kiểm soát", core: "Lõi dày", shift: { control: 0.04, power: -0.04 } }
});
const DEFAULT_BUILD = Object.freeze({ playstyle: "allcourt", paddle: "balanced" });
const own = (o, k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k);
function normalizeBuild(raw) {
  const r = raw && typeof raw === "object" ? raw : {};
  return {
    playstyle: own(PLAYSTYLES, r.playstyle) ? r.playstyle : DEFAULT_BUILD.playstyle,
    paddle: own(PADDLE_MODELS, r.paddle) ? r.paddle : DEFAULT_BUILD.paddle
  };
}
const clampCap = (v) => Math.max(-STAT_CAP, Math.min(STAT_CAP, v));
const round4 = (v) => Math.round(v * 1e4) / 1e4;
function buildShift(build) {
  const b = normalizeBuild(build);
  const out = {};
  for (const k of STAT_KEYS) {
    const v = (PLAYSTYLES[b.playstyle].shift[k] ?? 0) + (PADDLE_MODELS[b.paddle].shift[k] ?? 0);
    out[k] = round4(clampCap(v));
  }
  return out;
}
function applyBuild(base, build, items = {}) {
  const b = normalizeBuild(build);
  const s = buildShift(b);
  const out = Object.assign({}, base);
  out.power = base.power * (1 + s.power + (items.power || 0));
  out.win = base.win * (1 + s.control + (items.win || 0));
  out.reach = base.reach * (1 + (items.reach || 0));
  out.speed = base.speed * (1 + s.speed + (items.speed || 0));
  if (s.agility || items.vreflex) out.vreflex = (base.vreflex || 1) * (1 - s.agility - (items.vreflex || 0));
  out.spin = 1 + s.spin;
  out.volley = 1 + s.agility;
  out.hype = items.hype || 0;
  out.passive = PLAYSTYLES[b.playstyle].passive;
  out.shift = {
    power: round4(s.power + (items.power || 0)),
    control: round4(s.control + (items.win || 0)),
    spin: s.spin,
    speed: round4(s.speed + (items.speed || 0)),
    agility: round4(s.agility + (items.vreflex || 0))
  };
  return out;
}
function isFairShift(shift) {
  let sum = 0;
  for (const k of STAT_KEYS) {
    const v = shift[k] ?? 0;
    if (Math.abs(v) > STAT_CAP + 1e-9) return false;
    sum += v;
  }
  return Math.abs(sum) < 1e-9;
}
const SEATS = Object.freeze(["A1", "A2", "B1", "B2"]);
const TEAM_SEATS = Object.freeze([Object.freeze(["A1", "A2"]), Object.freeze(["B1", "B2"])]);
const isSeat = (x) => x === "A1" || x === "A2" || x === "B1" || x === "B2";
const teamOf = (s) => s[0] === "A" ? 0 : 1;
function seatMate(s) {
  if (!s) return null;
  return { A1: "A2", A2: "A1", B1: "B2", B2: "B1" }[s];
}
function startDoubles(firstServer = 0) {
  return { num: 2, sv: TEAM_SEATS[firstServer][0], right: [TEAM_SEATS[0][0], TEAM_SEATS[1][0]] };
}
const serverNumber = (rules, d) => rules === "std" && d.num === 2 ? 2 : 1;
function receiverOf(d, servingSide) {
  const r = d.right[1 - servingSide];
  return d.right[servingSide] === d.sv ? r : seatMate(r);
}
const servesFromRight = (d, servingSide) => d.right[servingSide] === d.sv;
function doublesSpots(d, servingSide) {
  const { L, K } = COURT;
  const S = d.sv;
  const R = receiverOf(d, servingSide);
  const Sm = seatMate(S), Rm = seatMate(R);
  const fromRight = servesFromRight(d, servingSide);
  const xs = (fromRight ? 1 : -1) * (servingSide === 0 ? 1 : -1) * 1.05;
  const s = servingSide === 0 ? 1 : -1;
  const pos = {};
  pos[S] = { x: xs, z: s * (L / 2 + 0.35) };
  pos[R] = { x: -xs * 1.35, z: -s * (L / 2 + 0.25) };
  pos[Sm] = { x: -xs * 1.55, z: s * (L / 2 + 0.15) };
  pos[Rm] = { x: xs * 1.4, z: -s * (K + 0.4) };
  return { server: S, receiver: R, serveX: xs, fromRight, pos, contact: { x: xs, y: 0.95, z: pos[S].z - s * 0.15 } };
}
const ASSIGN = Object.freeze({
  /** Cả hai còn dư hơn chừng này giây thì chọn người gần hơn. */
  bothSlack: 0.25,
  /** Thời gian dự phòng khi tính kịp hay không (giây). */
  margin: 0.15,
  /** Đồng đội được cứu bóng khi đứng gần bóng hơn người được phân công ít nhất chừng này (m). */
  saveCloser: 0.8
});
function assignSlack(timeLeft, dist, maxSp, react = 0) {
  return timeLeft - dist / maxSp - react - ASSIGN.margin;
}
function assignBall(hits, receiver, cands) {
  if (hits === 1) {
    const c = cands.find((x) => x.seat === receiver);
    return { seat: receiver, why: "receiver", reachable: !!c && c.plan && c.slack >= 0 };
  }
  const [a, b] = cands;
  let w, why;
  if (a.slack > ASSIGN.bothSlack && b.slack > ASSIGN.bothSlack) {
    w = a.dist <= b.dist ? a : b;
    why = "closer";
  } else {
    w = a.slack >= b.slack ? a : b;
    why = "reach";
  }
  if (!w.plan) {
    const o2 = w === a ? b : a;
    if (o2.plan) {
      w = o2;
      why = "reach";
    }
  }
  const o = w === a ? b : a;
  if (w.bot && !o.bot && o.plan && o.slack >= 0) {
    w = o;
    why = "human";
  }
  return { seat: w.seat, why, reachable: w.plan && w.slack >= 0 };
}
function maySave(hitter, a, hitterDist, assignedDist) {
  if (hitter === a.seat) return true;
  if (!a.reachable) return true;
  return assignedDist - hitterDist >= ASSIGN.saveCloser;
}
export {
  AI_LEVELS,
  ASSIGN,
  BODY_GRACE,
  BODY_H,
  BODY_R,
  BODY_TOL,
  CLR_DEFAULT,
  CLR_MAX,
  CLR_MIN,
  CLR_MODES,
  COURT,
  DEFAULT_BUILD,
  FOOT_REACH,
  KITCHEN_STOP,
  LINE_MARGIN,
  LUNGE,
  LUNGE_REC,
  LUNGE_SLOW,
  LUNGE_SLOWBALL,
  LUNGE_SPREAD,
  MISS_RATE,
  MOMENTUM_WINDOW,
  OFFLINE_LEVELS,
  PADDLE_MODELS,
  PHYS,
  PLAYSTYLES,
  RALLY_DT,
  RUN_BASE,
  RUN_L4,
  SEATS,
  SHOT_KINDS,
  SHOT_SPREAD,
  STAT_CAP,
  STAT_KEYS,
  TEAM_SEATS,
  TIMING_WINDOW,
  Trajectory,
  VOLLEY_STAND,
  aiLevels,
  aimShot,
  applyBuild,
  assignBall,
  assignSlack,
  attackable,
  ballIn,
  bodyCross,
  buildShift,
  callBounce,
  canSmash,
  dodgeSpot,
  doublesSpots,
  farOut,
  flight,
  gradeRelease,
  hasWon,
  humanShot,
  inCourt,
  isFairShift,
  isGamePoint,
  isSeat,
  maySave,
  missBy,
  missChance,
  missShape,
  missWhy,
  netClr,
  normalizeBuild,
  offlineLevels,
  pathHits,
  pickAim,
  pickIntent,
  pickKind,
  pickPlay,
  pickServe,
  planContact,
  pressureOf,
  rampLevel,
  randNormal,
  receiverOf,
  scorePoint,
  seatMate,
  serveContact,
  serveFault,
  serveIn,
  serveSpots,
  serverNumber,
  servesFromRight,
  shotClr,
  shotMiss,
  shotSafe,
  shotTarget,
  shotVel,
  sideSign,
  startDoubles,
  stepBall,
  straightAx,
  teamOf,
  touchesKitchen
};
