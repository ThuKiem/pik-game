// Quyết định của máy (AI) trong PIK!, tách nguyên văn từ site/index.html của v77/v79:
// bảng độ khó DIFF, aiIntent, aiServe và chooseKind.
// Hàm thuần: trạng thái sân và nguồn ngẫu nhiên đều truyền vào, không đọc biến toàn cục.
// Giữ đúng hệ số, nhánh và thứ tự lấy số ngẫu nhiên như cũ để trận đấu trùng từng pha.
// Đổi một số ở đây là đổi cân bằng: cần đối chiếu lại bằng scripts/compare-ai-v77.mjs.

import { COURT } from './physics';

/** Mức khó. Pro mở khi vô địch Đánh giải Khó (proOpen trong game). */
export type AiLevel = 'easy' | 'mid' | 'hard' | 'pro';

/** Ý định cú đánh: giu = giữ bóng, tan = tấn công, bat = bất ngờ. */
export type Intent = 'giu' | 'tan' | 'bat';

/** Nguồn ngẫu nhiên kiểu Math.random: trả số trong [0, 1). */
export type Rand = () => number;

/** Tham số một mức khó. */
export interface AiLevelParams {
  /** Tên hiện trên màn hình. */
  name: string;
  /** Hệ số tốc độ chạy của máy. */
  sp: number;
  /** Xác suất cú đánh lệch mạnh. */
  err: number;
  /** Thời gian phản xạ (giây). */
  react: number;
  /** Độ sâu khi chọn chỗ đứng. */
  deep: number;
  /** Mức "khôn" của máy (botIQ). */
  iq: number;
  /** Xác suất đọc trước cú đánh của người chơi. */
  read: number;
  /** Hệ số tầm với (chỉ Pro). */
  arm?: number;
  /** Hệ số lực cú mạnh (chỉ Pro). */
  pw?: number;
}

/** Bảng độ khó gốc, đóng băng. Đúng thứ tự khóa và giá trị của DIFF trong v77. */
export const AI_LEVELS: Readonly<Record<AiLevel, Readonly<AiLevelParams>>> = Object.freeze({
  easy: Object.freeze({ name: 'Dễ', sp: 0.78, err: 0.26, react: 0.42, deep: 0.55, iq: 0.25, read: 0.1 }),
  // Trung 19/12/2026: máy mức Khó cũ thành mức Vừa; Khó và Pro làm lại mạnh hơn (người mới vẫn vô địch được giải Khó ngay lần đầu).
  // Trước đó: Vừa { sp .93, err .13, react .24, deep .75, iq .55, read .35 }; Khó { sp 1.06, err .05, react .1, deep .9, iq 1, read .8 };
  // Pro { sp 1.12, err .03, react .06, deep .95, iq 1.15, read .95, arm 1.12, pw 1.08 }.
  mid: Object.freeze({ name: 'Vừa', sp: 1.06, err: 0.05, react: 0.1, deep: 0.9, iq: 1, read: 0.8 }),
  hard: Object.freeze({ name: 'Khó', sp: 1.18, err: 0.015, react: 0.05, deep: 0.96, iq: 1.3, read: 0.97, arm: 1.14, pw: 1.1 }),
  pro: Object.freeze({ name: 'Pro', sp: 1.24, err: 0.005, react: 0.03, deep: 0.98, iq: 1.45, read: 0.98, arm: 1.22, pw: 1.16 }),
});

/**
 * Bản sao sửa được của bảng độ khó, cho DIFF trong game
 * (Đánh giải đổi err, react, sp, iq, read theo vòng rồi trả lại từ DIFF0).
 */
export function aiLevels(): Record<AiLevel, AiLevelParams> {
  const out = {} as Record<AiLevel, AiLevelParams>;
  for (const k of Object.keys(AI_LEVELS) as AiLevel[]) out[k] = { ...AI_LEVELS[k] };
  return out;
}

/**
 * Ý định cú đánh của máy (aiIntent trong game).
 * oz, az: khoảng cách tới lưới (|z|) của đối thủ gần lưới nhất và của chính máy.
 * Lấy đúng một số ngẫu nhiên, trước mọi nhánh. Mức khác easy, mid chơi như Khó.
 */
export function pickIntent(lvl: string, oz: number, az: number, rand: Rand): Intent {
  const r = rand();
  if (lvl === 'easy') return r < .65 ? 'giu' : r < .92 ? 'tan' : 'bat';
  if (lvl === 'mid') { if (az < 4) return r < .55 ? 'giu' : r < .88 ? 'tan' : 'bat'; return r < .4 ? 'giu' : r < .88 ? 'tan' : 'bat'; }
  if (oz < 3.2 && r < .22) return 'bat';
  if (az < 4) return r < .62 ? 'giu' : 'tan';
  if (oz > 5) return r < .5 ? 'giu' : r < .9 ? 'tan' : 'bat';
  return r < .35 ? 'giu' : 'tan';
}

/** Kiểu giao của máy (aiServe trong game). Luôn lấy một số ngẫu nhiên, kể cả mức Dễ. */
export function pickServe(lvl: string, rand: Rand): Intent {
  const r = rand();
  if (lvl === 'easy') return 'giu';
  if (lvl === 'mid') return r < .75 ? 'giu' : 'tan';
  return r < .5 ? 'giu' : r < .85 ? 'tan' : 'bat';
}

/** Điểm chạm bóng: chỉ cần y (cao) và z (cách lưới). */
export interface ContactPoint {
  y: number;
  z: number;
}

/**
 * Chọn cú đánh từ ý định (chooseKind trong game), không ngẫu nhiên.
 * n: kiểu vung (smash, forehand…); F: điểm chạm; oz: |z| của đối thủ gần lưới nhất; h: chiều cao người đánh.
 * F.y chỉ được đọc khi n là smash, như bản cũ.
 */
export function pickKind(intent: string, n: string, F: ContactPoint, oz: number, h: number): string {
  const fz = Math.abs(F.z);
  if (n === 'smash' && intent !== 'giu' && F.y > 1.45 * h / 1.62) return 'smash';
  if (intent === 'giu') return fz < COURT.K + 1.3 ? 'dink' : 'drop';
  if (intent === 'tan') return 'drive';
  return oz < 4.5 ? 'lob' : 'short';
}
