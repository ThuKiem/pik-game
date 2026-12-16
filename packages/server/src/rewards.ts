// Thưởng Sao cho trận do máy chủ trận chốt (xếp hạng 1v1 và trận gặp bot lấp chỗ).
// Bản tính chính thức là hàm SQL pik_match_star_rule và pik_match_star_pay
// (supabase/migrations/20261216100000_mua_xep_hang_sao.sql). Tệp này giữ đúng luật đó cho kho trong bộ nhớ
// (MemoryStore, chạy thử trên máy) và để hai bộ kiểm thử dùng chung một bảng (supabase/test/sao-tran-cases.json).
//
// Master Plan v2.2 mục 5.3, 5.3a, 5.7 và 4.2.

import type { AiLevel } from './shared.js';

export const STAR_RULES = {
  /** Thắng xếp hạng với người. */
  rankedWin: 20,
  /** Thua xếp hạng mà đánh hết trận. */
  rankedLoss: 8,
  /** Thắng bot lấp chỗ: như thắng máy theo mức (Dễ / Vừa / Khó / Pro). */
  botWin: { easy: 6, mid: 10, hard: 14, pro: 18 } as Record<AiLevel, number>,
  /** Thua bot mà đánh hết trận. */
  botLoss: 3,
  /** Trần Sao từ trận mỗi ngày (giờ Việt Nam), chung với Sao trận AI của ví. */
  matchCap: 200,
  /** Trận đủ điều kiện: ít nhất bấy nhiêu giây và bấy nhiêu pha. */
  minDuration: 60,
  minRallies: 8,
  /** Mỗi người phải đánh trả ít nhất bấy nhiêu cú (không tính giao), nếu không coi là đứng im. */
  minStrokes: 3,
  /** Xếp hạng với người: cần đã chơi ít nhất bấy nhiêu trận. */
  minPlayed: 10,
  /** Cùng một cặp đã đấu bấy nhiêu trận trong ngày thì trận sau cho 0 Sao. */
  pairLimit: 3,
} as const;

/**
 * Lý do của số Sao:
 * - `win` / `loss`: được thưởng (thua là thua đánh hết trận).
 * - `forfeit`: người bỏ trận.
 * - `short`: trận dưới 60 giây hoặc dưới 8 pha, cả hai bên 0 Sao.
 * - `idle`: người chơi đánh trả dưới 3 cú.
 * - `unverified`: trận với người, tài khoản chưa xác minh email hoặc là khách.
 * - `new_account`: trận với người, chưa đủ 10 trận.
 * - `pair_limit`: trận với người, cặp này đã đấu 3 trận hôm nay.
 */
export type StarReason = 'win' | 'loss' | 'forfeit' | 'short' | 'idle' | 'unverified' | 'new_account' | 'pair_limit';

export interface StarRuleInput {
  vsBot: boolean;
  /** Mức bot (khi vsBot). */
  bot: AiLevel | null;
  won: boolean;
  forfeit: boolean;
  duration: number;
  rallies: number;
  /** Cú đánh trả của người này, không tính giao. */
  strokes: number;
  verified: boolean;
  /** Số trận máy chủ đã ghi trước trận này. */
  played: number;
  /** Số trận xếp hạng của cùng cặp này đã ghi hôm nay (trước trận này). */
  pairToday: number;
}

/** Số Sao theo luật (chưa trừ trần ngày) và lý do. Khớp pik_match_star_rule. */
export function matchStarRule(i: StarRuleInput): { want: number; reason: StarReason } {
  const R = STAR_RULES;
  if (i.forfeit && !i.won) return { want: 0, reason: 'forfeit' };
  if (!(i.duration >= R.minDuration) || !(i.rallies >= R.minRallies)) return { want: 0, reason: 'short' };
  if (!(i.strokes >= R.minStrokes)) return { want: 0, reason: 'idle' };
  if (!i.vsBot && !i.verified) return { want: 0, reason: 'unverified' };
  if (!i.vsBot && i.played < R.minPlayed) return { want: 0, reason: 'new_account' };
  if (!i.vsBot && i.pairToday >= R.pairLimit) return { want: 0, reason: 'pair_limit' };
  if (i.vsBot) return i.won ? { want: (i.bot && R.botWin[i.bot]) || 0, reason: 'win' } : { want: R.botLoss, reason: 'loss' };
  return i.won ? { want: R.rankedWin, reason: 'win' } : { want: R.rankedLoss, reason: 'loss' };
}

/** Áp trần ngày: matchToday là Sao từ trận đã nhận hôm nay. Khớp pik_match_star_pay. */
export function applyMatchCap(want: number, matchToday: number): { stars: number; capped: boolean } {
  const stars = Math.max(0, Math.min(want, STAR_RULES.matchCap - matchToday));
  return { stars, capped: stars < want };
}

/** Ngày theo giờ Việt Nam (UTC+7), dạng YYYY-MM-DD: trần Sao và luật cặp đấu tính theo ngày này. */
export function vnDay(ms = Date.now()): string {
  return new Date(ms + 7 * 3600 * 1000).toISOString().slice(0, 10);
}
