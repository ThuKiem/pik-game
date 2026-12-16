// Nơi lưu kết quả trận xếp hạng và MMR.
// - MemoryStore: trong bộ nhớ, cho kiểm thử và chạy thử trên máy (mất khi tắt máy chủ).
// - SupabaseStore: gọi hàm SQL pik_record_match bằng khóa service_role (Master Plan 6.2 bước 6, 6.5).
// Cả hai chống ghi trùng theo mã trận: gọi lại với cùng mã trận trả kết quả cũ (dup: true), không đổi MMR lần nữa.
// Trận có bot: không đổi MMR của ai (Master Plan 4.2).
// Sao (Ngày 3): cùng lần ghi trận cộng Sao cho từng người theo rewards.ts (thắng xếp hạng 20, thua đánh hết 8,
// gặp bot như đấu AI, trần 200 mỗi ngày); ghi trùng không cộng lần nữa.

import { MMR_START, rateMatch, tierOf } from './rating.ts';
import { applyMatchCap, matchStarRule, vnDay, type StarReason } from './rewards.ts';
import type { AiLevel, Side } from './shared.js';

/** Một bên của trận: người thật (uid) hoặc bot (độ khó). */
export type Seat = { uid: string; name?: string } | { bot: AiLevel; name?: string };

export interface MatchRecord {
  /** Mã trận do máy chủ đặt, duy nhất. Khóa chống ghi trùng. */
  matchId: string;
  mode: 'ranked';
  roomId: string;
  /** Theo phía sân: players[0] là bên 0. */
  players: [Seat, Seat];
  winner: Side;
  score: [number, number];
  forfeit: boolean;
  reason: string;
  /** Giây, giờ trận. */
  duration: number;
  rallies: number;
  /** Cú đánh trả của mỗi bên (không tính giao), theo phía sân. */
  strokes: [number, number];
}

export interface PlayerOutcome {
  side: Side; uid: string | null; bot: AiLevel | null; before: number | null; after: number | null; delta: number;
  /** Bậc sau trận (người thật). */
  tier: string | null;
  /** Sao đã cộng cho trận này (sau trần ngày). */
  stars: number;
  /** Sao theo luật, trước trần ngày. stars < starsWant nghĩa là bị trần 200 mỗi ngày. */
  starsWant: number;
  starsReason: StarReason | null;
  /** Ví sau khi ghi (người thật): rev tăng mỗi lần số dư đổi, như ví Sao máy chủ. */
  wallet: { stars: number; rev: number } | null;
}
export interface RecordOutcome { dup: boolean; vsBot: boolean; season: string | null; players: PlayerOutcome[] }

export interface ResultStore {
  /** MMR hiện tại của một tài khoản (chưa có thì là MMR_START). */
  getMmr(uid: string): Promise<number>;
  /** Ghi kết quả và đổi MMR trong một lần. Gọi lại cùng matchId không đổi gì thêm. */
  recordMatch(rec: MatchRecord): Promise<RecordOutcome>;
}

/** Trận được tính vào điều kiện 10 trận: người chơi đánh hết, trận đủ dài, có đánh bóng thật. */
export const QUALIFIED = (reason: StarReason) => reason !== 'forfeit' && reason !== 'short' && reason !== 'idle';

export const isBot = (s: Seat): s is { bot: AiLevel } => 'bot' in s;

interface MemRating { mmr: number; rankedPlayed: number; rankedWon: number; botPlayed: number }
interface MemAccount {
  verified: boolean;
  /** Số lần thắng máy đã nhận Sao (như sổ cái ai_win của ví). */
  aiMatches: number;
  /** Trận xếp hạng hoặc gặp bot hợp lệ (không bỏ cuộc, không quá ngắn, không đứng im): như pik_matches_played. */
  qualified: number;
}
interface MemWallet { stars: number; rev: number; day: string; today: number }

export class MemoryStore implements ResultStore {
  ratings = new Map<string, MemRating>();
  matches = new Map<string, { rec: MatchRecord; out: RecordOutcome }>();
  /** Số lần recordMatch được gọi (kể cả lần trùng, lần lỗi). */
  calls = 0;
  /** Cho kiểm thử: số lần tới sẽ báo lỗi mạng trước khi ghi. */
  failNext = 0;
  /** Tài khoản (thay cho auth.users và Sao thắng máy trên Supabase). Mặc định: chưa xác minh, 0 trận. */
  accounts = new Map<string, MemAccount>();
  wallets = new Map<string, MemWallet>();
  /** Số trận theo cặp trong ngày: khóa `ngày|uidA|uidB`. */
  pairs = new Map<string, number>();
  /** Đồng hồ (ms) cho ngày Việt Nam, kiểm thử đổi được. */
  clock = () => Date.now();

  account(uid: string): MemAccount {
    let a = this.accounts.get(uid);
    if (!a) { a = { verified: false, aiMatches: 0, qualified: 0 }; this.accounts.set(uid, a); }
    return a;
  }

  wallet(uid: string): MemWallet {
    let w = this.wallets.get(uid);
    if (!w) { w = { stars: 0, rev: 0, day: vnDay(this.clock()), today: 0 }; this.wallets.set(uid, w); }
    return w;
  }

  rating(uid: string): MemRating {
    let r = this.ratings.get(uid);
    if (!r) { r = { mmr: MMR_START, rankedPlayed: 0, rankedWon: 0, botPlayed: 0 }; this.ratings.set(uid, r); }
    return r;
  }

  async getMmr(uid: string): Promise<number> { return this.ratings.get(uid)?.mmr ?? MMR_START; }

  async recordMatch(rec: MatchRecord): Promise<RecordOutcome> {
    this.calls++;
    await Promise.resolve();
    if (this.failNext > 0) { this.failNext--; throw new Error('lỗi mạng giả lập'); }
    const old = this.matches.get(rec.matchId);
    if (old) return { ...old.out, dup: true, players: old.out.players.map((p) => ({ ...p, wallet: p.uid ? { stars: this.wallet(p.uid).stars, rev: this.wallet(p.uid).rev } : null })) };
    const vsBot = rec.players.some(isBot);
    const players: PlayerOutcome[] = rec.players.map((s, i) => ({
      side: i as Side, uid: isBot(s) ? null : s.uid, bot: isBot(s) ? s.bot : null, before: null, after: null, delta: 0,
      tier: null, stars: 0, starsWant: 0, starsReason: null, wallet: null,
    }));
    // Sao: tính trên số trận và số trận của cặp trước trận này (như pik_record_match).
    const day = vnDay(this.clock());
    const bot = rec.players.find(isBot)?.bot ?? null;
    const humans = players.filter((p) => p.uid);
    const pairKey = `${day}|${humans.map((p) => p.uid).sort().join('|')}`;
    const pairToday = vsBot ? 0 : this.pairs.get(pairKey) ?? 0;
    for (const p of humans) {
      const a = this.account(p.uid!), w = this.wallet(p.uid!);
      const rule = matchStarRule({
        vsBot, bot, won: p.side === rec.winner, forfeit: rec.forfeit, duration: rec.duration, rallies: rec.rallies,
        strokes: rec.strokes?.[p.side] ?? 0, verified: a.verified, played: a.qualified + a.aiMatches, pairToday,
      });
      if (QUALIFIED(rule.reason)) a.qualified++;
      if (w.day !== day) { w.day = day; w.today = 0; }
      const pay = applyMatchCap(rule.want, w.today);
      if (pay.stars > 0) { w.today += pay.stars; w.stars += pay.stars; w.rev++; }
      Object.assign(p, { stars: pay.stars, starsWant: rule.want, starsReason: rule.reason, wallet: { stars: w.stars, rev: w.rev } });
    }
    if (!vsBot) this.pairs.set(pairKey, pairToday + 1);
    if (vsBot) {
      for (const p of players) if (p.uid) { const r = this.rating(p.uid); r.botPlayed++; p.before = p.after = r.mmr; }
    } else {
      const w = players[rec.winner], l = players[1 - rec.winner];
      const rw = this.rating(w.uid!), rl = this.rating(l.uid!);
      const ch = rateMatch(rw.mmr, rl.mmr);
      Object.assign(w, ch.winner); Object.assign(l, ch.loser);
      rw.mmr = ch.winner.after; rl.mmr = ch.loser.after;
      rw.rankedPlayed++; rl.rankedPlayed++; rw.rankedWon++;
    }
    for (const p of humans) p.tier = tierOf(p.after!);
    const out = { dup: false, vsBot, season: null, players };
    this.matches.set(rec.matchId, { rec, out });
    return out;
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Ghi lên Supabase bằng khóa service_role (chỉ đặt trên máy chủ trận, không bao giờ ở máy khách). */
export class SupabaseStore implements ResultStore {
  private url: string;
  private key: string;
  constructor(url: string, key: string) { this.url = url; this.key = key; }

  private headers() {
    return { apikey: this.key, authorization: `Bearer ${this.key}`, 'content-type': 'application/json' };
  }

  async getMmr(uid: string): Promise<number> {
    if (!UUID.test(uid)) throw new Error('mã tài khoản không hợp lệ');
    const r = await fetch(`${this.url}/rest/v1/pik_rating?user_id=eq.${uid}&select=mmr`, { headers: this.headers() });
    if (!r.ok) throw new Error(`đọc MMR lỗi ${r.status}`);
    const rows = (await r.json()) as { mmr: number }[];
    return rows[0]?.mmr ?? MMR_START;
  }

  async recordMatch(rec: MatchRecord): Promise<RecordOutcome> {
    const p = {
      id: rec.matchId, mode: rec.mode, room_id: rec.roomId, winner: rec.winner, score: rec.score,
      forfeit: rec.forfeit, reason: rec.reason, duration: rec.duration, rallies: rec.rallies, strokes: rec.strokes,
      players: rec.players.map((s, side) => (isBot(s) ? { side, bot: s.bot } : { side, user_id: s.uid })),
    };
    const r = await fetch(`${this.url}/rest/v1/rpc/pik_record_match`, { method: 'POST', headers: this.headers(), body: JSON.stringify({ p }) });
    if (!r.ok) throw new Error(`ghi kết quả lỗi ${r.status}`);
    const j = (await r.json()) as {
      dup: boolean; vs_bot: boolean; season?: string | null;
      players: {
        side: Side; user_id: string | null; bot: AiLevel | null; mmr_before: number | null; mmr_after: number | null; mmr_delta: number;
        tier?: string | null; stars?: number; stars_want?: number; stars_reason?: StarReason | null; wallet?: { stars: number; rev: number } | null;
      }[];
    };
    return {
      dup: j.dup, vsBot: j.vs_bot, season: j.season ?? null,
      players: j.players.map((x) => ({
        side: x.side, uid: x.user_id, bot: x.bot, before: x.mmr_before, after: x.mmr_after, delta: x.mmr_delta,
        tier: x.tier ?? null, stars: x.stars ?? 0, starsWant: x.stars_want ?? 0, starsReason: x.stars_reason ?? null, wallet: x.wallet ?? null,
      })),
    };
  }
}

/** Kho theo biến môi trường: có PIK_SUPABASE_URL và PIK_SUPABASE_SERVICE_KEY thì ghi lên Supabase, không thì giữ trong bộ nhớ. */
export function storeFromEnv(): ResultStore {
  const url = process.env.PIK_SUPABASE_URL, key = process.env.PIK_SUPABASE_SERVICE_KEY;
  return url && key ? new SupabaseStore(url.replace(/\/$/, ''), key) : new MemoryStore();
}
