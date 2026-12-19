// Cú đánh và trọng tài pha bóng dùng chung cho máy chủ trận (Colyseus) và máy khách.
// Các hàm shotVel, flight, aimShot, shotTarget, missWhy, shotMiss, shotSafe, straightAx tách nguyên văn
// từ site/index.html của v.83: cùng hệ số, cùng nhánh, cùng thứ tự lấy số ngẫu nhiên.
// Khác bản trong trang: nguồn ngẫu nhiên truyền vào (rand), không đọc biến toàn cục (drill, diff, A.s, A.serveX),
// và vector là đối tượng {x, y, z} thường (không cần THREE.Vector3).
// Trang web chưa gọi các hàm này; đối chiếu với bản trong trang bằng scripts/compare-shot-v83.mjs.

import { COURT, PHYS, stepBall, type BallState, type Vec3 } from './physics';
import type { Intent, Rand, AiLevel } from './ai';
import type { Side } from './scoring';

const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));
const v3 = (x: number, y: number, z: number): Vec3 => ({ x, y, z });
const copy = (p: Vec3): Vec3 => ({ x: p.x, y: p.y, z: p.z });

/** Cú đánh trong pha bóng (không tính giao). short là cú Angle (góc ngắn). */
export type ShotKind = 'dink' | 'drop' | 'drive' | 'lob' | 'smash' | 'short' | 'slice';
export const SHOT_KINDS: readonly ShotKind[] = Object.freeze(['dink', 'drop', 'drive', 'lob', 'smash', 'short', 'slice']);

/** Hệ số tản (SPM trong game): cú càng mạnh càng dễ lệch khi đánh vụng. */
export const SHOT_SPREAD: Readonly<Record<ShotKind | 'serve', number>> = Object.freeze({
  drive: 2, dink: 1, drop: 1.3, lob: 1.6, smash: 1.5, short: 1, slice: 1.5, serve: 1.4,
});

/** Khoảng thả nút được chấm Chuẩn, giây trước lúc chạm (WIN trong game). Trung 19/12/2026: gấp đôi (trước: 0,6 / 0,4 / 0,28 / 0,18). */
export const TIMING_WINDOW: Readonly<Record<AiLevel, number>> = Object.freeze({ easy: 1.2, mid: 0.8, hard: 0.56, pro: 0.36 });

/** Xác suất hỏng cơ sở của người chơi theo mức (MISS trong game). Mức Dễ không hỏng. */
export const MISS_RATE: Readonly<Partial<Record<AiLevel, Readonly<{ ok: number; off: number }>>>> = Object.freeze({
  mid: Object.freeze({ ok: 0.005, off: 0.15 }),
  hard: Object.freeze({ ok: 0.03, off: 0.28 }),
  pro: Object.freeze({ ok: 0.07, off: 0.45 }),
});
const LOWK: Partial<Record<string, number>> = { dink: 1, drop: 1, short: 1 };

/** Bóng trong sân (có lề m). */
export const inCourt = (p: Vec3, m = 0): boolean => Math.abs(p.x) <= COURT.W / 2 + m && Math.abs(p.z) <= COURT.L / 2 + m;

// ---- Phán quyết luật (USA Pickleball 2026). Dùng chung cho game offline, trận 2 máy và máy chủ Online.
/**
 * Quy ước biên (dùng chung mọi vạch): bóng **chạm** vạch khi khoảng cách từ tâm bóng tới mép vạch ≤ bán kính bóng;
 * đúng bằng bán kính là đang chạm. Chân chạm vạch bếp khi khoảng cách từ tâm người tới mép vạch ≤ FOOT_REACH.
 */
/** Bóng chạm vạch là trong (3.A.4.f, 8.E): xét mép bóng, tức tâm bóng cách vùng sân không quá bán kính bóng. */
export const LINE_MARGIN = PHYS.BR;
/** Lần nảy đầu của bóng (không phải quả giao) có trong sân không. */
export const ballIn = (p: Vec3): boolean => inCourt(p, LINE_MARGIN);
/**
 * Lý do quả giao hỏng, null nếu hợp lệ (7.E, 8.C): 'out' rơi ngoài sân; 'kitchen' chạm vùng bếp hoặc vạch bếp
 * (vạch bếp thuộc vùng bếp); 'court' sai ô chéo. Vạch giữa thuộc cả hai ô giao nên chạm vạch giữa là trong.
 * serveX: x của người giao (ô chéo là phía x ngược dấu).
 */
export function serveFault(p: Vec3, serveX: number): 'out' | 'kitchen' | 'court' | null {
  if (!ballIn(p)) return 'out';
  if (Math.abs(p.z) <= COURT.K + LINE_MARGIN) return 'kitchen';
  if (p.x * Math.sign(serveX) > LINE_MARGIN) return 'court';
  return null;
}
/** Quả giao hợp lệ. */
export const serveIn = (p: Vec3, serveX: number): boolean => serveFault(p, serveX) === null;
/**
 * Khoảng từ tâm người tới mép bàn chân phía lưới (m). Vị trí người chơi trong game và trên máy chủ là tâm người,
 * nên chân chạm vùng bếp hoặc vạch bếp (11.A.1) khi tâm cách mép vạch bếp không quá mức này. Xa hơn là cả hai chân
 * đã ra khỏi bếp, đủ điều kiện vô lê lại (11.A.3).
 */
export const FOOT_REACH = 0.15;
/** Chân đang chạm vùng bếp (gồm vạch bếp). z: tâm người. */
export const touchesKitchen = (z: number): boolean => Math.abs(z) <= COURT.K + FOOT_REACH;
/** Chỗ dừng tự động ngoài bếp (game tự chạy người): cách biên chạm bếp 1 cm. */
export const KITCHEN_STOP = COURT.K + FOOT_REACH + 0.01;
/** Chỗ đứng gần lưới nhất khi vô lê: ngoài vùng bếp, chừa 5 cm. */
export const VOLLEY_STAND = COURT.K + FOOT_REACH + 0.05;
/**
 * Đà sau vô lê (11.A.2): trong khoảng này (giây) sau cú vô lê, chân người vô lê chạm vùng bếp là lỗi.
 * Hết khoảng này coi như đã đứng vững. Giới hạn: chỉ xét khi bóng còn sống (chưa xử lỗi sau khi pha đã kết thúc).
 */
export const MOMENTUM_WINDOW = 0.8;

/**
 * Bóng trúng người (USA Pickleball 2026, 10.C.3): bóng còn sống chạm thân người, quần áo hay vật mang theo (trừ vợt
 * và bàn tay cầm vợt) thì đội của người đó mất pha bóng, dù bóng đang bay ra ngoài, trước hay sau khi nảy.
 * Thân người là trụ đứng tâm ở vị trí người, bán kính BODY_R, cao BODY_H (m), tỉ lệ theo chiều cao nhân vật.
 * BODY_R lấy theo nửa bề dày ngực (khoảng 0,24 m): game đặt chỗ chạm vợt cách tâm người 0,19–0,35 m về phía bóng tới,
 * nên trụ to hơn sẽ bắt nhầm cú đánh thường thành trúng người. Máy chủ không biết nhân vật nên dùng chiều cao mặc định BODY_H.
 */
export const BODY_R = 0.12;
export const BODY_H = 1.7;
/** Ngay sau cú đánh, bóng còn sát người vừa đánh: không tính trúng chính người đó trong khoảng này (giây). */
export const BODY_GRACE = 0.25;
/**
 * Bóng tới sát thân ngay trước lúc chạm vợt (đang vung, vợt chặn trước người): trong khoảng này (giây) trước lúc chạm vợt
 * thì tính là chạm vợt, không phải trúng người. Máy chủ: cú đánh của chính người bị trúng, chạm trước BODY_TOL giây sau
 * lúc trúng, vẫn hợp lệ.
 */
export const BODY_TOL = 0.05;
/**
 * Bóng đi từ a tới b (một bước mô phỏng) có chạm thân người đứng ở pos, cao h không. Trả tỉ lệ f trong [0, 1]
 * trên đoạn a→b lúc mép bóng chạm thân (0 nếu đã chạm từ đầu), hoặc -1. Xét theo mép bóng (cộng bán kính bóng).
 */
export function bodyCross(a: Vec3, b: Vec3, pos: { x: number; z: number }, h = BODY_H): number {
  const R = BODY_R * h / BODY_H + PHYS.BR;
  const ax = a.x - pos.x, az = a.z - pos.z, dx = b.x - a.x, dz = b.z - a.z;
  const A = dx * dx + dz * dz, Bq = ax * dx + az * dz, C = ax * ax + az * az - R * R;
  // khoảng [f1, f2] của đoạn nằm trong trụ (theo mặt bằng)
  let f1: number, f2: number;
  if (A < 1e-12) { if (C > 0) return -1; f1 = 0; f2 = 1; }
  else {
    const disc = Bq * Bq - A * C;
    if (disc < 0) return -1;
    const r = Math.sqrt(disc);
    f1 = Math.max(0, (-Bq - r) / A); f2 = Math.min(1, (-Bq + r) / A);
    if (f1 > f2) return -1;
  }
  // lúc sớm nhất trong khoảng đó mà bóng ở trong chiều cao thân (bóng rơi từ trên đầu xuống cũng tính)
  const top = h + PHYS.BR, ya = a.y + (b.y - a.y) * f1, yb = a.y + (b.y - a.y) * f2;
  const ok = (y: number) => y < top && y > -PHYS.BR;
  if (ok(ya)) return f1;
  if (!ok(yb) || ya < top) return -1;
  return f1 + (f2 - f1) * (ya - top) / (ya - yb);
}

/** Vận tốc bay thẳng (không cản gió) để tới tgt sau T giây. */
export function shotVel(from: Vec3, tgt: Vec3, T: number): Vec3 {
  const v = v3((tgt.x - from.x) / T, 0, (tgt.z - from.z) / T);
  v.y = (tgt.y - from.y + 0.5 * PHYS.G * T * T) / T;
  return v;
}

export interface Flight {
  /** Điểm nảy đầu tiên (hoặc chỗ bóng tới sau 500 bước nếu chưa nảy). */
  p: Vec3;
  /** Thời gian bay tới điểm đó (giây). */
  t: number;
  /** Độ cao lúc qua mặt lưới, null nếu không qua lưới. */
  netY: number | null;
}

/** Cho bóng bay tới lần nảy đầu, bước 1/120 giây, bỏ qua lưới (netted: true). */
export function flight(from: Vec3, v: Vec3, w: number): Flight {
  const s: BallState = { p: copy(from), v: copy(v), w, netted: true };
  let t = 0;
  let netY: number | null = null;
  let hit: Vec3 | null = null;
  for (let i = 0; i < 500 && !hit; i++) {
    const z0 = s.p.z;
    stepBall(s, 1 / 120, (p) => { hit = p; return true; });
    t += 1 / 120;
    if (netY === null && Math.sign(z0) !== Math.sign(s.p.z)) netY = s.p.y;
  }
  return { p: hit || s.p, t, netY };
}

/**
 * Độ cao vượt lưới tối thiểu của cú tốt (tâm bóng trên mép lưới, m). Ba cấu hình đã thử (#131); Trung chốt C ngày 19/12/2026:
 * - A: 0,12 m mọi cú (như v.130 trở về trước).
 * - B: ngẫu nhiên đều 2–5 cm mọi cú, cả giao bóng.
 * - C: theo loại cú: drive, smash 2–5 cm; slice 5–8 cm; dink, drop 12 cm; lob giữ quỹ đạo hiện tại (12 cm).
 *   Giao bóng và short (cú ngắn chéo) chưa được nêu nên giữ 12 cm.
 * Dưới bán kính bóng (0,037 m) là bóng sượt mép. Đây chỉ là mức tối thiểu: cú bổng, lốp vẫn cao như cũ.
 * Cú hỏng (netV, miss) không dùng mức này. Mỗi cú luôn lấy đúng một số từ nguồn ngẫu nhiên riêng (kể cả A) để các cấu hình
 * dùng chung chuỗi ngẫu nhiên còn lại của trận (độ tản, cú hỏng, máy) và so sánh được với nhau.
 */
export const CLR_MIN = 0.02;
export const CLR_MAX = 0.05;
export type ClrMode = 'A' | 'B' | 'C';
export const CLR_MODES: readonly ClrMode[] = Object.freeze(['A', 'B', 'C'] as ClrMode[]);
/** Cấu hình đang dùng khi không chỉ định: Trung chốt C ngày 19/12/2026 sau thử 600 trận (#131). */
export const CLR_DEFAULT: ClrMode = 'C';
export function netClr(rand: Rand): number { return CLR_MIN + rand() * (CLR_MAX - CLR_MIN); }
/** Mức vượt lưới tối thiểu cho cú kind ('serve' khi giao) theo cấu hình mode. Luôn lấy đúng một số từ rand. */
export function shotClr(kind: string, rand: Rand, mode: ClrMode = CLR_DEFAULT): number {
  const u = rand();
  if (mode === 'B') return CLR_MIN + u * (CLR_MAX - CLR_MIN);
  if (mode === 'C') {
    if (kind === 'drive' || kind === 'smash') return CLR_MIN + u * (CLR_MAX - CLR_MIN);
    if (kind === 'slice') return 0.05 + u * 0.03;
  }
  return 0.12;
}

/** Tìm vận tốc đánh để bóng (có cản gió, xoáy) rơi đúng (tx, tz), qua lưới cao hơn clr. */
export function aimShot(from: Vec3, tx: number, tz: number, T: number, w = 0, clr = 0.12): Vec3 {
  const { G, BR, NETH } = PHYS;
  let v = v3(0, 0, 0);
  for (let k = 0; k < 16; k++) {
    v = shotVel(from, v3(tx, BR, tz), T);
    let r!: Flight;
    for (let i = 0; i < 9; i++) {
      r = flight(from, v, w);
      const ex = tx - r.p.x, ez = tz - r.p.z;
      if (Math.hypot(ex, ez) < 0.04 && Math.abs(r.t - T) < 0.03) break;
      v.x += ex / r.t;
      v.z += ez / r.t;
      v.y += G * (T - r.t) / 2;
    }
    if (r.netY !== null && r.netY < NETH + clr) { T *= 1.08; continue; }
    break;
  }
  return v;
}

/** Đích cú đánh: (tx, tz) điểm rơi, T thời gian bay, w xoáy. netV: vận tốc đánh thẳng vào lưới (cú hỏng net). */
export interface ShotPlan {
  tx: number;
  tz: number;
  T: number;
  w: number;
  netV?: Vec3;
}

/**
 * Đích cú đánh theo loại cú (shotTarget trong game).
 * s: phía của người đánh theo trục z (+1 là phía 0, z > 0; -1 là phía 1). serveX: x lúc đứng giao.
 * rand: nguồn ngẫu nhiên; rnd = false dùng 0,5 thay cho mọi số ngẫu nhiên.
 */
export function shotTarget(kind: string, intent: string, ax: number, F: Vec3, s: number, serveX: number, rand: Rand, rnd = true): ShotPlan {
  const { W, L, K } = COURT;
  const R = () => (rnd ? rand() : 0.5), o = -s, fz = Math.abs(F.z);
  let tx: number, tz: number, T: number, w: number;
  switch (kind) {
    case 'serve': {
      const sx = -Math.sign(serveX || 1);
      if (intent === 'tan') { tx = sx * W / 4 + ax * 0.6; tz = o * (L / 2 - 0.75 - R() * 0.5); T = 1.12; w = 40; }
      else if (intent === 'bat') { tx = sx * (W / 2 - 0.5); tz = o * (K + 0.9 + R() * 0.6); T = 1.3; w = 0; }
      else { tx = sx * W / 4 + ax * 0.6; tz = o * (K + (L / 2 - K) * (0.5 + R() * 0.25)); T = 1.45; w = 10; }
      tx = sx * clamp(tx * sx, 0.35, W / 2 - 0.35);
      break;
    }
    case 'drive': tx = ax * W * 0.4; tz = o * (L / 2 - 1 - R() * 1.6); T = (fz + Math.abs(tz)) / 15 + 0.06; w = 60; break;
    case 'dink': tx = ax * W * 0.32; tz = o * (K * 0.45 + R() * K * 0.4); T = Math.max(0.85, fz * 0.11 + 0.55); w = -15; break;
    case 'drop': tx = ax * W * 0.32; tz = o * (K * 0.5 + R() * K * 0.45); T = fz / 7 + 0.6; w = -20; break;
    case 'lob': tx = ax * W * 0.35; tz = o * (L / 2 - 0.9 - R() * 0.9); T = 1.55 + R() * 0.25; w = 25; break;
    case 'slice': tx = ax * W * 0.38; tz = o * (L / 2 - 2 - R() * 1.6); T = (fz + Math.abs(tz)) / 11.5 + 0.12; w = -55; break;
    case 'smash': tx = ax * W * 0.38; tz = o * (3 + R() * 2.5); T = (fz + Math.abs(tz)) / 22 + 0.05; w = 40; break;
    default: {
      const sg = Math.abs(ax) > 0.15 ? Math.sign(ax) : (R() < 0.5 ? -1 : 1);
      tx = sg * W * 0.4; tz = o * (K + 0.3 + R() * 0.6); T = Math.max(0.8, fz / 8 + 0.5); w = -25;
    }
  }
  return { tx, tz, T, w };
}

/** Chấm canh nhịp của cú đánh. */
export interface Grade {
  /** ok = Chuẩn, early = Sớm, late = Muộn (giữ nút quá lúc chạm). */
  g: 'ok' | 'early' | 'late';
  /** Độ tản của cú. */
  sp: number;
  /** Hướng ngắm từ -1 (trái) tới 1 (phải). */
  aim: number;
  /** Sớm hơn khoảng Chuẩn bao nhiêu giây (chỉ khi early). */
  e?: number;
  /** Vuốt quá tay (0 nếu không). */
  ov?: number;
}

/**
 * Chấm canh nhịp từ lúc thả nút (gradeHit0 của game, mức Vừa trở lên).
 * rel: lúc thả nút trừ lúc chạm bóng (giây, âm là thả trước); null là vẫn giữ nút lúc chạm (Muộn).
 */
export function gradeRelease(rel: number | null | undefined, level: AiLevel, aim = 0): Grade {
  if (rel == null || !Number.isFinite(rel)) return { g: 'late', sp: 0.3, aim };
  const w = TIMING_WINDOW[level] ?? TIMING_WINDOW.mid;
  if (rel >= -w && rel <= 0.02) return { g: 'ok', sp: 0.05, aim };
  if (rel > 0.02) return { g: 'late', sp: 0.3, aim };
  return { g: 'early', sp: Math.min(0.55, 0.22 + (-rel - w) * 0.6), aim, e: -rel - w };
}

/** Lý do hỏng (missWhy trong game, ngoài bài tập): long, net, wide, edge hoặc null. */
export function missWhy(kind: string, gr: Grade | null, lv: string, rand: Rand): 'long' | 'net' | 'wide' | 'edge' | null {
  const M = MISS_RATE[lv as AiLevel];
  if (!M || !gr || !['ok', 'early', 'late'].includes(gr.g)) return null;
  // Trung 19/12/2026: canh Chuẩn thì cú đánh không thể hỏng (kể cả ngắm quá tay hay sát vạch)
  if (gr.g === 'ok') return null;
  const a = Math.abs(gr.aim || 0), ov = gr.ov || 0;
  if (ov > 0 && rand() < Math.min(0.95, ov * 1.6 * (lv === 'pro' ? 1.25 : 1))) return 'wide';
  if (gr.g === 'early') return rand() < M.off * clamp(0.7 + (gr.e || 0) / 0.4, 0.6, 1.4) ? 'long' : null;
  if (gr.g === 'late') return rand() < M.off ? 'net' : null;
  return rand() < M.ok * (0.7 + 0.8 * a) ? (a > 0.6 ? 'edge' : LOWK[kind] ? 'net' : 'long') : null;
}

/** Đổi đích cú cho đúng lý do hỏng (shotMiss trong game). Sửa trực tiếp s. o: phía đích (-s của người đánh). */
export function shotMiss(why: string, kind: string, o: number, F: Vec3, s: ShotPlan, aim: number, rand: Rand): ShotPlan {
  const { W, L } = COURT;
  if (why === 'long') { s.tx = clamp(s.tx, -(W / 2 - 0.3), W / 2 - 0.3); s.tz = o * (L / 2 + 0.4 + rand() * 1.2); s.T *= 1.15; }
  else if (why === 'wide' || why === 'edge') {
    const sg = Math.sign(aim || 0) || (rand() < 0.5 ? -1 : 1);
    s.tx = sg * (W / 2 + 0.3 + rand() * (why === 'wide' ? 0.9 : 0.35));
    s.tz = o * clamp(Math.abs(s.tz), 0.8, L / 2 - 0.4);
  } else if (why === 'net') {
    const hs = kind === 'drive' || kind === 'smash' ? 13 : kind === 'slice' ? 11 : 7;
    s.netV = shotVel(F, v3(clamp(s.tx * 0.6, -W / 2 + 0.4, W / 2 - 0.4), 0.3 + rand() * 0.3, o * 0.05), Math.max(0.12, Math.abs(F.z) / hs));
    s.w = 0;
  }
  return s;
}

/** Cú không hỏng: giữ trong sân, cách vạch 0,2 m (shotSafe trong game). */
export function shotSafe(s: ShotPlan, o: number): ShotPlan {
  const { W, L } = COURT;
  s.tx = clamp(s.tx, -(W / 2 - 0.2), W / 2 - 0.2);
  s.tz = o * clamp(Math.abs(s.tz), 0.6, L / 2 - 0.25);
  return s;
}

/** Không ngắm: bóng đi thẳng theo chỗ đánh (straightAx trong game). */
export const straightAx = (F: Vec3): number => clamp(F.x / (COURT.W * 0.4), -0.7, 0.7);

/** Số ngẫu nhiên gần chuẩn quanh 0 (rn trong game, ba lần rand). */
export const randNormal = (rand: Rand): number => (rand() + rand() + rand() - 1.5) / 0.5;

/** Cú hạ được (Smash) khi điểm chạm cao hơn 1,15 m (canSmash trong game, nhân vật cao 1,62 m). */
export const canSmash = (F: Vec3, h = 1.62): boolean => F.y > 1.15 * h / 1.62;

/** Phía sân theo trục z: phía 0 ở z > 0. */
export const sideSign = (side: Side): 1 | -1 => (side === 0 ? 1 : -1);

/** Chỗ đứng giao và đỡ giao trận đơn (serveSpots trong game). ownScore: điểm của bên giao. */
export function serveSpots(server: Side, ownScore: number): { serveX: number; even: boolean; serverPos: Vec3; receiverPos: Vec3 } {
  const { L } = COURT;
  const even = ownScore % 2 === 0;
  const xs = (even ? 1 : -1) * (server === 0 ? 1 : -1) * 1.0;
  const s = sideSign(server);
  return { serveX: xs, even, serverPos: v3(xs, 0, s * (L / 2 + 0.35)), receiverPos: v3(-xs, 0, -s * (L / 2 + 0.25)) };
}

/** Điểm chạm bóng lúc giao: cao 0,95 m, trước người giao một chút. */
export function serveContact(server: Side, ownScore: number): Vec3 {
  const { serveX, serverPos } = serveSpots(server, ownScore);
  return v3(serveX, 0.95, serverPos.z - sideSign(server) * 0.15);
}

export interface ShotInput {
  /** Nguồn ngẫu nhiên riêng cho độ cao vượt lưới (shotClr); không có thì dùng rand. */
  clrRand?: Rand;
  /** Cấu hình độ cao vượt lưới; không có thì CLR_DEFAULT. */
  clrMode?: ClrMode;
  /** L4: cú lao người (ngoài tầm với thường): thành bóng bổng yếu rơi giữa sân. */
  lunge?: boolean;
  /** true: cú giao (intent là kiểu giao giu, tan, bat). */
  serve: boolean;
  /** Loại cú (bỏ qua khi giao). Smash ở điểm chạm thấp đổi thành Drive. */
  kind?: string;
  /** Ý định hoặc kiểu giao. */
  intent: Intent;
  /** Hướng ngắm -1..1; |aim| <= 0,2 coi như không ngắm. */
  aim: number;
  /** Điểm chạm bóng. */
  F: Vec3;
  /** Phía người đánh. */
  side: Side;
  /** x lúc đứng giao của người giao pha này (để xét đích cú giao). */
  serveX: number;
  /** Canh nhịp (chỉ cú thường). */
  grade?: Grade | null;
  /** Mức tính hỏng (MISS_RATE). */
  level: AiLevel;
  rand: Rand;
}

export interface ShotOutput {
  kind: string;
  /** Vận tốc lúc rời vợt. */
  v: Vec3;
  /** Xoáy. */
  w: number;
  /** Lý do hỏng nếu cú này hỏng. */
  miss: 'long' | 'net' | 'wide' | 'edge' | null;
  plan: ShotPlan;
}

/**
 * Cú đánh của người chơi, theo đúng thứ tự trong hitBall của game (nhánh người chơi, không có tuyệt chiêu,
 * không có chỉ số lực của nhân vật vì trận online luôn Đấu công bằng).
 */
export function humanShot(q: ShotInput): ShotOutput {
  const { F, rand } = q;
  const s = sideSign(q.side), o = -s;
  const intent = q.intent;
  let kind: string;
  let ax: number;
  if (q.serve) { kind = 'serve'; ax = Math.abs(q.aim) > 0.2 ? q.aim : 0; }
  else {
    kind = SHOT_KINDS.includes(q.kind as ShotKind) ? (q.kind as string) : 'drive';
    if (kind === 'smash' && !canSmash(F)) kind = 'drive';
    ax = Math.abs(q.aim) > 0.2 ? q.aim : straightAx(F);
  }
  // L4 (Trung 19/12): cú lao người chỉ cứu thành bóng bổng yếu rơi giữa sân, như lao người cứu bóng trong game
  if (q.lunge && !q.serve) kind = 'lob';
  const plan = shotTarget(kind, intent, ax, F, s, q.serveX, rand);
  if (q.lunge && !q.serve) { plan.tx = ax * COURT.W * 0.25; plan.tz = o * (COURT.K + 0.5 + rand() * 1.8); plan.T = 1.6 + rand() * 0.25; plan.w = 0; }
  const gr = q.serve ? null : (q.grade || { g: 'late', sp: 0.3, aim: q.aim });
  const sp = q.serve ? ({ giu: 0.05, tan: 0.12, bat: 0.14 } as Record<string, number>)[intent] ?? 0.05 : gr!.sp;
  const spm = SHOT_SPREAD[kind as ShotKind | 'serve'] ?? 1;
  plan.tx += randNormal(rand) * sp * spm;
  plan.tz += o * randNormal(rand) * sp * spm;
  if (gr && gr.g === 'ok' && (kind === 'drive' || kind === 'smash')) plan.T *= 0.93;
  let miss: ShotOutput['miss'] = null;
  if (!q.serve && MISS_RATE[q.level]) {
    miss = missWhy(kind, gr, q.level, rand);
    if (miss) shotMiss(miss, kind, o, F, plan, gr!.aim, rand);
    else shotSafe(plan, o);
  }
  const v = plan.netV || aimShot(F, plan.tx, plan.tz, plan.T, plan.w, shotClr(kind, q.clrRand ?? rand, q.clrMode));
  return { kind, v: copy(v), w: plan.netV ? 0 : plan.w, miss, plan };
}

/** Bước mô phỏng bóng của trọng tài: máy chủ và máy khách cùng bước 1/120 giây tính từ lúc bóng rời vợt. */
export const RALLY_DT = 1 / 120;

/** Một lần bóng nảy trên đường bay. */
export interface Bounce {
  /** Thời điểm nảy tính từ lúc bóng rời vợt (giây, bội số của RALLY_DT). */
  dt: number;
  p: Vec3;
}

/**
 * Đường bay đã tính sẵn của một cú, từ lúc rời vợt. Máy chủ và máy khách cùng gọi nên cùng kết quả.
 * at(t): trạng thái bóng sau t giây (nội suy tuyến tính giữa hai bước 1/120 giây).
 */
export class Trajectory {
  readonly states: BallState[] = [];
  readonly bounces: Bounce[] = [];
  private cur: BallState;
  constructor(p: Vec3, v: Vec3, w: number) {
    this.cur = { p: copy(p), v: copy(v), w, netted: false };
    this.states.push(this.snapshot());
  }
  private snapshot(): BallState {
    const c = this.cur;
    return { p: copy(c.p), v: copy(c.v), w: c.w, netted: c.netted };
  }
  /** Số bước đã tính. */
  get steps(): number { return this.states.length - 1; }
  /** Tính thêm cho tới ít nhất t giây. */
  extend(t: number, maxSteps = 2400): void {
    while (this.steps * RALLY_DT < t - 1e-9 && this.steps < maxSteps) {
      const k = this.steps + 1;
      stepBall(this.cur, RALLY_DT, (p) => { this.bounces.push({ dt: k * RALLY_DT, p }); return false; });
      this.states.push(this.snapshot());
    }
  }
  /** Trạng thái bóng sau t giây. */
  at(t: number): BallState {
    this.extend(t);
    const i = Math.max(0, Math.min(this.steps, Math.floor(t / RALLY_DT + 1e-9)));
    const a = this.states[i], b = this.states[Math.min(this.steps, i + 1)];
    const f = i >= this.steps ? 0 : clamp(t / RALLY_DT - i, 0, 1);
    const L = (x: number, y: number) => x + (y - x) * f;
    return { p: v3(L(a.p.x, b.p.x), L(a.p.y, b.p.y), L(a.p.z, b.p.z)), v: v3(L(a.v.x, b.v.x), L(a.v.y, b.v.y), L(a.v.z, b.v.z)), w: a.w, netted: f > 0.5 ? b.netted : a.netted };
  }
  /** Các lần nảy trước t giây. */
  bouncesBefore(t: number): Bounce[] {
    this.extend(t);
    return this.bounces.filter((b) => b.dt <= t + 1e-9);
  }
}

/** Kết quả trọng tài xét một lần nảy. */
export interface BounceCall {
  /** Phía được điểm. */
  winner: Side;
  /** Lý do, đúng chữ của game. */
  reason: string;
}

/**
 * Xét một lần nảy (onBounce trong game, trận đơn).
 * by: phía vừa đánh; bounces: số lần đã nảy bên nhận trước lần này; hits: số cú trong pha (giao là 1);
 * netted: bóng đã chạm lưới; serveX: x của người giao. Trả null nếu pha bóng chưa kết thúc.
 */
export function callBounce(p: Vec3, by: Side, bounces: number, hits: number, netted: boolean, serveX: number): BounceCall | null {
  const side: Side = p.z > 0 ? 0 : 1;
  const other: Side = (1 - by) as Side;
  if (side === by) return { winner: other, reason: netted ? 'Chạm lưới' : 'Lỗi' };
  if (bounces === 0) {
    const ok = hits === 1 ? serveIn(p, serveX) : ballIn(p);
    if (!ok) return { winner: side, reason: hits === 1 ? 'Giao hỏng' : 'Ra ngoài' };
    return null;
  }
  return { winner: by, reason: 'Bóng nảy 2 lần' };
}

/** Bóng bay quá xa sân: pha bóng kết thúc (như game: quá 9 m ngoài vạch). */
export const farOut = (p: Vec3): boolean => Math.abs(p.z) > COURT.L / 2 + 9 || Math.abs(p.x) > COURT.W / 2 + 9;

/**
 * L4 (Trung duyệt A+B+C ngày 18/12/2026): tốc độ chạy và lao người, cùng giới hạn cho người và Bot, game và máy chủ.
 * - RUN_BASE: tốc độ chạy tối đa gốc (m/s) nhân hệ số tốc độ của nhân vật; RUN_L4: +10%.
 * - LUNGE: vươn thêm (m, nhân tầm với của nhân vật) khi lao người đón bóng ngoài tầm với thường.
 * - Sau cú lao: hồi phục LUNGE_REC giây, tốc độ chạy còn LUNGE_SLOW; đang hồi phục thì không lao tiếp.
 * - Cú lao (Trung 19/12) chỉ cứu thành bóng bổng yếu rơi giữa sân; không lao để đỡ cú đập. Sau cú vung, nhân vật vẫn tự nhích nốt đoạn ngắn như trước.
 * - LUNGE_SLOWBALL, LUNGE_SPREAD: không còn dùng (giữ để không đổi giao diện lõi).
 */
export const RUN_BASE = 3.9;
export const RUN_L4 = 1.1;
export const LUNGE = 0.5;
export const LUNGE_REC = 0.45;
export const LUNGE_SLOW = 0.5;
export const LUNGE_SLOWBALL = 1.08;
export const LUNGE_SPREAD = 0.35;

/** Người đứng yên ở pos có bị bóng trên đường bay tr trúng trong khoảng [from, to] (giây từ lúc rời vợt) không. */
export function pathHits(tr: Trajectory, from: number, to: number, pos: { x: number; z: number }, h = BODY_H): boolean {
  tr.extend(to);
  for (let i = Math.max(0, Math.floor(from / RALLY_DT)); i < tr.steps && i * RALLY_DT < to; i++) {
    if (bodyCross(tr.states[i].p, tr.states[i + 1].p, pos, h) >= 0) return true;
  }
  return false;
}

/**
 * Chỗ đứng gần want nhất mà bóng không trúng người trong [from, to] (né bóng, 10.C.3): lệch ngang so với hướng bóng bay,
 * thử từ gần tới xa, không sang sân bên kia. Không né được thì giữ want.
 */
export function dodgeSpot(tr: Trajectory, from: number, to: number, want: { x: number; z: number }, h = BODY_H): { x: number; z: number } {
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

/** Chỗ và lúc nên chạm bóng cho người ở phía side (dùng cho máy, bot và nút Tự chạy). */
export interface ContactPlan {
  /** Thời điểm chạm, tính từ lúc bóng rời vợt (giây). */
  dt: number;
  /** Vị trí bóng lúc chạm. */
  P: Vec3;
  /** Đánh bóng chưa nảy (vô lê). */
  volley: boolean;
  /** L4: phải lao người (vươn thêm LUNGE) mới tới. */
  lunge?: boolean;
}

/**
 * Tìm lúc chạm bóng cho phía side trên đường bay tr (bản rút gọn của predict trong game):
 * vô lê khi được phép (từ cú thứ 3, đứng ngoài vùng bếp), không thì đánh sau lần nảy đầu khi bóng rơi tới ngang hông.
 * from: thời điểm bắt đầu xét (giây từ lúc rời vợt). pos: vị trí người, maxSp: tốc độ chạy, react: thời gian phản xạ.
 * Trả null khi bóng sẽ ra ngoài hoặc không qua lưới (để bóng đi là hơn).
 */
export function planContact(tr: Trajectory, side: Side, hits: number, pos: { x: number; z: number }, maxSp: number, react = 0, from = 0, allowVolley = true, lunge = 0): ContactPlan | null {
  const s = sideSign(side);
  tr.extend(4);
  let firstBounce: Bounce | null = null;
  for (const b of tr.bounces) { if (b.p.z * s > 0) { firstBounce = b; break; } if (b.p.z * s <= 0) return null; }
  if (firstBounce && !inCourt(firstBounce.p, 0.02)) return null;
  const reachW = (P: Vec3, dt: number, extra: number) => Math.max(0, Math.hypot(P.x - pos.x, P.z - pos.z) - 0.9 - extra) / maxSp + react <= dt - from;
  const reach = (P: Vec3, dt: number) => reachW(P, dt, 0);
  const cands: ContactPlan[] = [];
  for (let i = Math.ceil(from / RALLY_DT); i <= tr.steps; i++) {
    const st = tr.states[i], dt = i * RALLY_DT, P = st.p;
    if (P.z * s <= 0.3) continue;
    const bounced = !!firstBounce && dt > firstBounce.dt;
    if (!bounced && allowVolley && hits >= 3 && Math.abs(P.z) >= COURT.K + 0.25 && Math.abs(P.z) <= COURT.K + 2.6 && P.y > 0.35 && P.y < 1.6)
      cands.push({ dt, P: copy(P), volley: true });
    if (bounced && st.v.y < 0 && P.y >= 0.3 && P.y <= 1.1) cands.push({ dt, P: copy(P), volley: false });
    if (firstBounce && tr.bounces.some((b) => b.dt > firstBounce!.dt && b.dt <= dt)) break;
  }
  // L4: không kịp với tầm thường thì lao (vươn thêm lunge m) nếu kịp
  const normal = cands.find((c) => reach(c.P, c.dt));
  if (normal) return normal;
  const lg = lunge > 0 ? cands.find((c) => reachW(c.P, c.dt, lunge)) : undefined;
  if (lg) return { ...lg, lunge: true };
  return cands.find((c) => !c.volley) || null;
}
