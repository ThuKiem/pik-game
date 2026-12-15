// Nơi lưu kết quả trận xếp hạng và MMR.
// - MemoryStore: trong bộ nhớ, cho kiểm thử và chạy thử trên máy (mất khi tắt máy chủ).
// - SupabaseStore: gọi hàm SQL pik_record_match bằng khóa service_role (Master Plan 6.2 bước 6, 6.5).
// Cả hai chống ghi trùng theo mã trận: gọi lại với cùng mã trận trả kết quả cũ (dup: true), không đổi MMR lần nữa.
// Trận có bot: không đổi MMR của ai (Master Plan 4.2).

import { MMR_START, rateMatch } from './rating.ts';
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
}

export interface PlayerOutcome { side: Side; uid: string | null; bot: AiLevel | null; before: number | null; after: number | null; delta: number }
export interface RecordOutcome { dup: boolean; vsBot: boolean; players: PlayerOutcome[] }

export interface ResultStore {
  /** MMR hiện tại của một tài khoản (chưa có thì là MMR_START). */
  getMmr(uid: string): Promise<number>;
  /** Ghi kết quả và đổi MMR trong một lần. Gọi lại cùng matchId không đổi gì thêm. */
  recordMatch(rec: MatchRecord): Promise<RecordOutcome>;
}

export const isBot = (s: Seat): s is { bot: AiLevel } => 'bot' in s;

interface MemRating { mmr: number; rankedPlayed: number; rankedWon: number; botPlayed: number }

export class MemoryStore implements ResultStore {
  ratings = new Map<string, MemRating>();
  matches = new Map<string, { rec: MatchRecord; out: RecordOutcome }>();
  /** Số lần recordMatch được gọi (kể cả lần trùng, lần lỗi). */
  calls = 0;
  /** Cho kiểm thử: số lần tới sẽ báo lỗi mạng trước khi ghi. */
  failNext = 0;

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
    if (old) return { ...old.out, dup: true };
    const vsBot = rec.players.some(isBot);
    const players: PlayerOutcome[] = rec.players.map((s, i) => ({ side: i as Side, uid: isBot(s) ? null : s.uid, bot: isBot(s) ? s.bot : null, before: null, after: null, delta: 0 }));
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
    const out = { dup: false, vsBot, players };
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
      forfeit: rec.forfeit, reason: rec.reason, duration: rec.duration, rallies: rec.rallies,
      players: rec.players.map((s, side) => (isBot(s) ? { side, bot: s.bot } : { side, user_id: s.uid })),
    };
    const r = await fetch(`${this.url}/rest/v1/rpc/pik_record_match`, { method: 'POST', headers: this.headers(), body: JSON.stringify({ p }) });
    if (!r.ok) throw new Error(`ghi kết quả lỗi ${r.status}`);
    const j = (await r.json()) as { dup: boolean; vs_bot: boolean; players: { side: Side; user_id: string | null; bot: AiLevel | null; mmr_before: number | null; mmr_after: number | null; mmr_delta: number }[] };
    return {
      dup: j.dup, vsBot: j.vs_bot,
      players: j.players.map((x) => ({ side: x.side, uid: x.user_id, bot: x.bot, before: x.mmr_before, after: x.mmr_after, delta: x.mmr_delta })),
    };
  }
}

/** Kho theo biến môi trường: có PIK_SUPABASE_URL và PIK_SUPABASE_SERVICE_KEY thì ghi lên Supabase, không thì giữ trong bộ nhớ. */
export function storeFromEnv(): ResultStore {
  const url = process.env.PIK_SUPABASE_URL, key = process.env.PIK_SUPABASE_SERVICE_KEY;
  return url && key ? new SupabaseStore(url.replace(/\/$/, ''), key) : new MemoryStore();
}
