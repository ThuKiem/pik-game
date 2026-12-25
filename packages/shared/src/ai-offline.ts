// Máy trong trận đấu với máy (chơi nhanh, Đánh giải, World Tour), Trung duyệt 25/12/2026.
// Khác bảng AI_LEVELS ở ai.ts: bảng đó và pickIntent vẫn dùng cho bot xếp hạng trên máy chủ và giữ nguyên.
// Ở đây: Vừa có sức của mức Khó cũ; Khó và Pro ít tự hỏng, chỉ hỏng nhiều khi bị ép, mỗi mức có cách đánh riêng. Dễ không đổi.
// Hàm thuần: trạng thái sân và nguồn ngẫu nhiên đều truyền vào.

import { AI_LEVELS, pickIntent, type AiLevel, type AiLevelParams, type Intent, type Rand } from './ai';
import { PHYS } from './physics';

/** Tham số một mức của máy trong trận với máy. */
export interface OfflineLevelParams extends AiLevelParams {
  /** Xác suất hỏng một cú khi bóng dễ. Không có (mức Dễ) thì dùng `err` như cũ. */
  missEasy?: number;
  /** Xác suất hỏng một cú khi bị ép hết cỡ. */
  missForced?: number;
}

const { name: _v, ...KHO_CU } = AI_LEVELS.hard;

/** Bảng độ khó của trận với máy, đóng băng. Khó và Pro không chạy nhanh hơn trước (Pro chạy và với bằng Khó, 1,24 → 1,18: hơn nhau ở độ chắc và cách đánh). */
export const OFFLINE_LEVELS: Readonly<Record<AiLevel, Readonly<OfflineLevelParams>>> = Object.freeze({
  easy: AI_LEVELS.easy,
  mid: Object.freeze({ ...KHO_CU, name: 'Vừa', err: 0, missEasy: 0.02, missForced: 0.3 }),
  hard: Object.freeze({ ...AI_LEVELS.hard, err: 0, missEasy: 0.008, missForced: 0.25 }),
  pro: Object.freeze({ ...AI_LEVELS.pro, sp: 1.18, arm: 1.14, pw: 1.1, err: 0, missEasy: 0.005, missForced: 0.245 }),
});

/** Bản sao sửa được, cho DIFF trong game (các giải đổi theo vòng rồi trả lại từ DIFF0). */
export function offlineLevels(): Record<AiLevel, OfflineLevelParams> {
  const out = {} as Record<AiLevel, OfflineLevelParams>;
  for (const k of Object.keys(OFFLINE_LEVELS) as AiLevel[]) out[k] = { ...OFFLINE_LEVELS[k] };
  return out;
}

const c01 = (x: number): number => (x > 0 ? (x < 1 ? x : 1) : 0);

/** Tình huống lúc máy chạm bóng. */
export interface Situation {
  /** Tốc độ bóng tới (m/s). */
  speed: number;
  /** Thời gian từ lúc đối thủ đánh tới lúc chạm (giây). */
  time: number;
  /** Quãng phải chạy so với quãng chạy kịp trong thời gian đó (0 = đứng yên, 1 = chạy hết sức). */
  effort: number;
  /** Độ cao điểm chạm, quy về người cao 1,62 m. */
  y: number;
  /** Vợt cách bóng so với tầm với (0 = đúng tâm, 1 = hết tầm). */
  stretch: number;
  /** Phải lao người. */
  lunge?: boolean;
}

/** Mức bị ép 0–1: bóng nhanh, ít thời gian, phải chạy xa, với xa và bóng thấp cộng dồn. */
export function pressureOf(s: Situation): number {
  if (s.lunge) return 1;
  const fast = c01((s.speed - 9) / 13), rush = c01((0.9 - s.time) / 0.6), run = c01((s.effort - 0.35) / 0.5);
  const far = c01((s.stretch - 0.2) / 0.6), low = c01((0.5 - s.y) / 0.2);
  return 1 - (1 - 0.55 * fast) * (1 - 0.4 * rush) * (1 - 0.65 * run) * (1 - 0.6 * far) * (1 - 0.2 * low);
}

/** Xác suất hỏng của một cú. Giao bóng gần như không hỏng. */
export function missChance(L: OfflineLevelParams, kind: string, pressure: number): number {
  const e = L.missEasy || 0, f = L.missForced || 0;
  if (kind === 'serve') return e * 0.5;
  return e + (f - e) * Math.pow(c01(pressure), 1.5); // bị ép nhẹ thì gần như chưa sao, ép nặng mới hỏng nhiều
}

/** Kiểu hỏng: vào lưới, dài quá vạch cuối, ra biên dọc. */
export type MissKind = 'net' | 'long' | 'wide';

/** Chọn kiểu hỏng hợp tình huống: bóng thấp hay vào lưới, bóng nhanh hay dài, ngắm góc hay ra biên. */
export function missShape(kind: string, s: Situation, aim: number, rand: Rand): MissKind {
  const soft = kind === 'dink' || kind === 'drop' || kind === 'short';
  const net = kind === 'lob' ? 0 : 0.35 + 0.6 * c01((0.6 - s.y) / 0.3) + (soft ? 0.4 : 0);
  const long = soft ? 0 : 0.3 + 0.5 * c01((s.speed - 9) / 13) + (kind === 'lob' ? 0.5 : 0);
  const wide = 0.1 + 0.5 * Math.min(1, Math.abs(aim));
  const r = rand() * (net + long + wide);
  return r < net ? 'net' : r < net + long ? 'long' : 'wide';
}

/** Hỏng sát: ra ngoài vạch 12–50 cm, hoặc chạm thân lưới ngay dưới mép. Trả độ cao qua lưới (net) hay khoảng vượt vạch. */
export function missBy(shape: MissKind, rand: Rand): number {
  return shape === 'net' ? PHYS.NETH - PHYS.BR - 0.02 - rand() * 0.16 : 0.12 + rand() * 0.38;
}

/** Bối cảnh chọn cú. */
export interface PlayContext {
  /** |z| của đối thủ gần lưới nhất. */
  oz: number;
  /** |z| của máy. */
  az: number;
  /** Độ cao điểm chạm, quy về người cao 1,62 m. */
  y: number;
  /** Mức bị ép 0–1. */
  pressure: number;
}

/** Cú máy chọn: ý định, cú ép buộc nếu có, và có nhắm vào người không. */
export interface Play {
  intent: Intent;
  kind?: 'lob' | 'smash';
  body?: boolean;
}

/** Bóng cao đủ để đập: điểm chạm trên 1,15 m và đứng không quá xa lưới. */
export const attackable = (c: PlayContext): boolean => c.y > 1.15 && c.az < 5;

/**
 * Chọn cú theo mức. Dễ như cũ; Vừa như Khó cũ (pickIntent 'hard').
 * Khó: chắc, bị ép thì hay đỡ bổng. Pro: bóng cao là kết thúc, bị ép thì đỡ thấp về bếp, đổi bài khi đối thủ lên lưới.
 * Luôn lấy đúng một số ngẫu nhiên.
 */
export function pickPlay(lvl: AiLevel, c: PlayContext, rand: Rand): Play {
  if (lvl === 'easy') return { intent: pickIntent('easy', c.oz, c.az, rand) };
  if (lvl === 'mid') return { intent: pickIntent('hard', c.oz, c.az, rand) };
  const r = rand(), pro = lvl === 'pro';
  if (attackable(c)) return r < (pro ? 0.96 : 0.8) ? { intent: 'tan', kind: 'smash' } : { intent: 'giu' };
  if (c.pressure > 0.55) {
    if (pro) return r < 0.82 ? { intent: 'giu' } : r < 0.92 ? { intent: 'bat', kind: 'lob' } : { intent: 'tan' };
    return r < 0.35 ? { intent: 'bat', kind: 'lob' } : r < 0.8 ? { intent: 'giu' } : { intent: 'tan' };
  }
  if (c.az >= 4 && c.oz < 4.5) { // đối thủ đã lên lưới, máy còn ở dưới
    if (pro) return r < 0.45 ? { intent: 'giu' } : r < 0.63 ? { intent: 'bat', kind: 'lob' } : r < 0.83 ? { intent: 'tan', body: true } : { intent: 'tan' };
    return r < 0.6 ? { intent: 'giu' } : r < 0.72 ? { intent: 'bat', kind: 'lob' } : { intent: 'tan' };
  }
  // hai bên cùng ở lưới: xen Drive và Lob để pha bóng không kéo dài bằng Dink
  if (c.az < 4) return r < (pro ? 0.4 : 0.28) ? { intent: 'giu' } : r < (pro ? 0.88 : 0.93) ? { intent: 'tan' } : { intent: 'bat' };
  return r < 0.35 ? { intent: 'giu' } : r < 0.92 ? { intent: 'tan' } : { intent: 'bat' };
}

/**
 * Hướng đánh -1…1 của Khó và Pro. away: phía trống xa đối thủ; foe: chỗ đối thủ đứng.
 * Khó đánh vào chỗ trống khoảng 4/5 số lần; Pro gần như luôn luôn, đối thủ đứng giữa thì ép góc. Bị ép thì ngắm vào trong hơn.
 */
export function pickAim(lvl: AiLevel, away: number, foe: number, play: Play, pressure: number, rand: Rand): number {
  const lim = (x: number): number => Math.max(-1, Math.min(1, x)), k = 1 - 0.35 * c01(pressure);
  const r = rand(), n = (rand() - 0.5) * 0.3;
  if (play.body) return lim(foe + n * 0.5);
  if (lvl === 'pro') return lim((Math.abs(away) > 0.3 ? away * 0.85 : (r < 0.5 ? -1 : 1) * 0.5) * k + n);
  return lim((r < 0.8 ? away : (r - 0.9) * 10 * 0.8) * k + n * 1.3);
}

/** Hệ số của một vòng đấu trong giải. */
export interface RoundRamp { err?: number; react?: number; sp?: number; lv?: number }

/**
 * Sức máy theo vòng, dùng chung cho Đánh giải và World Tour: vòng đầu nhẹ hơn, từ bán kết trở đi đúng sức của mức.
 * Mức Dễ giữ cách cũ (vòng cuối mạnh hơn mức gốc một chút).
 */
export function rampLevel<T extends OfflineLevelParams>(D: T, ramp: RoundRamp | null | undefined): Partial<OfflineLevelParams> {
  const R = ramp || {}, v = (x: number | undefined): number => (Number.isFinite(x) ? (x as number) : 1);
  const cu = D.missForced === undefined;
  const up = (x: number): number => (cu ? x : Math.max(1, x)), dn = (x: number): number => (cu ? x : Math.min(1, x));
  const e = up(v(R.err)), lv = dn(v(R.lv));
  const out: Partial<OfflineLevelParams> = {
    err: D.err * e, react: D.react * up(v(R.react)), sp: D.sp * dn(v(R.sp)), iq: D.iq * lv, read: Math.min(0.98, D.read * lv),
  };
  if (!cu) { out.missEasy = (D.missEasy || 0) * e; out.missForced = (D.missForced || 0) * e; }
  return out;
}
