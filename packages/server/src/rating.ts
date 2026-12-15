// Điểm hạng (MMR) của Xếp hạng 1v1 (Master Plan 4.1, 4.2).
// Công thức Elo, tính một lần khi hết trận. Bản tính chính thức nằm trong hàm SQL pik_record_match
// (supabase/migrations/20261215120000_xep_hang_mmr.sql); tệp này giữ đúng công thức đó cho kho trong bộ nhớ,
// cho máy chủ chọn độ khó của bot, và để kiểm thử hai bên ra cùng số.

import type { AiLevel } from './shared.js';

/** MMR của người mới vào xếp hạng. */
export const MMR_START = 1000;
/** Hệ số K của Elo: một trận cân sức đổi khoảng 16 điểm. */
export const MMR_K = 32;
/** MMR không xuống dưới mức này. */
export const MMR_FLOOR = 0;

/** Xác suất thắng kỳ vọng của bên có MMR a khi gặp bên có MMR b. */
export function expected(a: number, b: number): number {
  return 1 / (1 + 10 ** ((b - a) / 400));
}

/**
 * Điểm cộng cho người thắng (người thua mất đúng số đó, không xuống dưới MMR_FLOOR).
 * Luôn ít nhất 1 để người thắng không bao giờ đứng yên.
 */
export function eloGain(winner: number, loser: number, k = MMR_K): number {
  return Math.max(1, Math.round(k * (1 - expected(winner, loser))));
}

export interface RatingChange { before: number; after: number; delta: number }

/** Đổi MMR của hai bên sau một trận xếp hạng giữa hai người thật. Bỏ trận tính là thua. */
export function rateMatch(winnerMmr: number, loserMmr: number): { winner: RatingChange; loser: RatingChange } {
  const g = eloGain(winnerMmr, loserMmr);
  const wa = winnerMmr + g;
  const la = Math.max(MMR_FLOOR, loserMmr - g);
  return {
    winner: { before: winnerMmr, after: wa, delta: wa - winnerMmr },
    loser: { before: loserMmr, after: la, delta: la - loserMmr },
  };
}

/** Bậc hạng theo MMR (Bronze → Master). Ngưỡng tạm, chỉnh sau khi có số liệu thật. */
export const TIERS: readonly { name: string; min: number }[] = [
  { name: 'Bronze', min: 0 },
  { name: 'Silver', min: 1100 },
  { name: 'Gold', min: 1250 },
  { name: 'Platinum', min: 1400 },
  { name: 'Diamond', min: 1550 },
  { name: 'Master', min: 1700 },
];

export function tierOf(mmr: number): string {
  let t = TIERS[0].name;
  for (const x of TIERS) if (mmr >= x.min) t = x.name;
  return t;
}

/** Độ khó của bot lấp chỗ theo MMR của người chơi (Master Plan 4.2): người mới gặp mức Dễ. */
export function botLevelFor(mmr: number): AiLevel {
  if (mmr < 1050) return 'easy';
  if (mmr < 1250) return 'mid';
  if (mmr < 1450) return 'hard';
  return 'pro';
}
