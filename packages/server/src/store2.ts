// Ghi kết quả trận đôi (Ngày 5, PR 4). Bản chính thức là hàm SQL pik_record_match2
// (supabase/migrations/20261218100000_danh_doi.sql). Kho trong bộ nhớ chỉ để chạy thử trên máy: giữ Elo theo đội,
// bảng Sao và các điều kiện trận, chưa có giới hạn gặp cùng đối thủ, điều kiện tài khoản và trần ngày.

import { MMR_START, MMR_K, expected } from './rating.ts';
import { tierOf } from './rating.ts';
import type { DoublesOutcome } from './doubles-room.ts';
import type { Doubles2Store } from './doubles-queue.ts';
import { memoryStore2 } from './doubles-queue.ts';
import type { Seat } from './shared.js';

/** Ngưỡng (khớp pik_doi_config). */
export const DOI_RULES = {
  win: 20, loss: 8, botWin: 10, botLoss: 3, minDuration: 60, minRallies: 8, teamStrokes: 6, minStrokes: 1,
  activeRatio: 0.5, absentRatio: 0.5, earlyPoints: 11, reduce: 0.5,
} as const;

export interface Record2 {
  id: string; kind: string; rules: string; room_id: string; winner: 0 | 1 | null; cancelled: boolean; score: [number, number];
  forfeit: boolean; reason: string; duration: number; rallies: number;
  seats: ({ seat: Seat; party: string | null; abandoned: boolean; abandon_points: number | null; strokes: number; bot_hits: number; targeted: number; active: number; bot_rallies: number } & ({ user_id: string } | { bot: string }))[];
}

export interface SeatOutcome2 {
  seat: Seat; team: 0 | 1; user_id: string | null; abandoned: boolean; mmr_before: number | null; mmr_after: number | null; mmr_delta: number;
  tier: string | null; reduced: boolean; stars: number; stars_want: number; stars_reason: string | null; counts: boolean; wallet: { stars: number; rev: number } | null;
}
export interface Outcome2 { dup: boolean; id: string; kind: string; winner: 0 | 1 | null; cancelled: boolean; season: string | null; seats: SeatOutcome2[] }

export interface RecordStore2 extends Doubles2Store { record2(p: Record2): Promise<Outcome2> }

/** Bản ghi gửi kho từ kết quả của phòng. Ghế người thật có uid; bot từ đầu ghi mức bot. */
export function record2Of(o: DoublesOutcome, roomId: string, rules: string): Record2 {
  const r = o.result;
  return {
    id: o.matchId, kind: o.kind, rules, room_id: roomId, winner: r.cancelled ? null : (r.winner as 0 | 1), cancelled: r.cancelled,
    score: [r.score[0], r.score[1]], forfeit: r.forfeit, reason: r.reason, duration: r.duration, rallies: r.points.length,
    seats: o.seats.map((s) => {
      const st = r.stats[s.seat];
      const base = { seat: s.seat, party: s.party, abandoned: s.abandoned, abandon_points: s.abandonPoints, strokes: st.strokes, bot_hits: st.botHits, targeted: st.targetedRallies, active: st.activeRallies, bot_rallies: st.botRallies };
      return s.uid && !s.botFromStart ? { ...base, user_id: s.uid } : { ...base, bot: s.botLevel };
    }),
  };
}

export class MemoryStore2 implements RecordStore2 {
  private done = new Map<string, Outcome2>();
  async getMmr2(uid: string) { return memoryStore2.mmr.get(uid) ?? MMR_START; }
  async lockedUntil(uid: string) { const t = memoryStore2.locks.get(uid); return t && t > Date.now() ? t : null; }

  async record2(p: Record2): Promise<Outcome2> {
    const old = this.done.get(p.id);
    if (old) return { ...old, dup: true };
    const R = DOI_RULES;
    const humans = p.seats.filter((s): s is Record2['seats'][number] & { user_id: string } => 'user_id' in s);
    const mmrOf = (u: string) => memoryStore2.mmr.get(u) ?? MMR_START;
    const team = (t: number) => p.seats.filter((s) => (s.seat[0] === 'A' ? 0 : 1) === t);
    const avg = (t: number) => { const h = team(t).filter((s) => 'user_id' in s) as { user_id: string }[]; return h.length ? h.reduce((a, s) => a + mmrOf(s.user_id), 0) / h.length : MMR_START; };
    const mmrOn = p.kind === 'hang' && !p.cancelled && p.winner != null;
    const w = p.winner ?? 0;
    const e = expected(avg(w), avg(1 - w));
    const g = Math.max(1, Math.round(MMR_K * (1 - e)));
    const anyBot = p.seats.some((s) => 'bot' in s);
    const seats: SeatOutcome2[] = p.seats.map((s) => {
      const t = (s.seat[0] === 'A' ? 0 : 1) as 0 | 1;
      if (!('user_id' in s)) return { seat: s.seat, team: t, user_id: null, abandoned: false, mmr_before: null, mmr_after: null, mmr_delta: 0, tier: null, reduced: false, stars: 0, stars_want: 0, stars_reason: null, counts: false, wallet: null };
      const won = !p.cancelled && t === p.winner && !s.abandoned;
      const tStrokes = team(t).reduce((a, x) => a + x.strokes + x.bot_hits, 0);
      let reason: string, want = 0, counts = false;
      if (p.cancelled) reason = 'cancelled';
      else if (s.abandoned) reason = 'abandon';
      else if (p.kind === 'ban') reason = 'friend';
      else if (p.duration < R.minDuration || p.rallies < R.minRallies || tStrokes < R.teamStrokes) reason = 'short';
      else if (s.bot_rallies > R.absentRatio * p.rallies) reason = 'absent';
      else if (s.strokes < R.minStrokes || (s.targeted > 0 && s.active < R.activeRatio * s.targeted)) reason = 'idle';
      else { counts = true; reason = won ? 'win' : 'loss'; want = p.kind === 'hang' || (p.kind === 'thuong' && !anyBot) ? (won ? R.win : R.loss) : (won ? R.botWin : R.botLoss); }
      let delta = 0, reduced = false;
      if (mmrOn) {
        delta = won ? g : t === p.winner ? -Math.max(1, Math.round(MMR_K * e)) : -g;
        const early = team(t).some((m) => m !== s && m.abandoned && (m.abandon_points ?? 0) < R.earlyPoints && (!m.party || !s.party || m.party !== s.party));
        if (delta < 0 && !s.abandoned && early && reason !== 'idle') { delta = -Math.ceil(-delta * (1 - R.reduce)); reduced = true; }
      }
      const before = mmrOf(s.user_id), after = Math.max(0, before + delta);
      return { seat: s.seat, team: t, user_id: s.user_id, abandoned: s.abandoned, mmr_before: before, mmr_after: after, mmr_delta: after - before, tier: tierOf(after), reduced, stars: want, stars_want: want, stars_reason: reason, counts, wallet: null };
    });
    if (mmrOn) for (const s of seats) if (s.user_id) memoryStore2.mmr.set(s.user_id, s.mmr_after!);
    for (const s of humans) if (s.abandoned && p.kind !== 'ban') { /* khóa hàng: chỉ bản SQL đếm 24 giờ */ }
    const out: Outcome2 = { dup: false, id: p.id, kind: p.kind, winner: p.winner, cancelled: p.cancelled, season: null, seats };
    this.done.set(p.id, out);
    return out;
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Supabase bằng khóa service_role (chỉ trên máy chủ trận). */
export class SupabaseStore2 implements RecordStore2 {
  constructor(private url: string, private key: string) {}
  private h() { return { apikey: this.key, authorization: `Bearer ${this.key}`, 'content-type': 'application/json' }; }
  private async rpc<T>(fn: string, body: unknown): Promise<T> {
    const r = await fetch(`${this.url}/rest/v1/rpc/${fn}`, { method: 'POST', headers: this.h(), body: JSON.stringify(body) });
    if (!r.ok) throw new Error(`${fn} lỗi ${r.status}`);
    return (await r.json()) as T;
  }
  async getMmr2(uid: string) { if (!UUID.test(uid)) throw new Error('mã tài khoản không hợp lệ'); return Number(await this.rpc<number>('pik_mmr2', { p_user: uid })); }
  async lockedUntil(uid: string) { if (!UUID.test(uid)) throw new Error('mã tài khoản không hợp lệ'); const t = await this.rpc<string | null>('pik_doi_locked_until', { p_user: uid }); return t ? Date.parse(t) : null; }
  async record2(p: Record2) { return this.rpc<Outcome2>('pik_record_match2', { p }); }
}

export function store2FromEnv(): RecordStore2 {
  const url = process.env.PIK_SUPABASE_URL, key = process.env.PIK_SUPABASE_SERVICE_KEY;
  return url && key ? new SupabaseStore2(url.replace(/\/$/, ''), key) : new MemoryStore2();
}

/** Tin `result` riêng cho một ghế (mục 4.4 của tài liệu). */
export function resultMessage(o: Outcome2, seat: Seat) {
  const s = o.seats.find((x) => x.seat === seat);
  if (!s || !s.user_id) return null;
  const won = !o.cancelled && o.winner === s.team && !s.abandoned;
  const notes: Record<string, string> = { hang_bot: 'Trận có BOT: không tính MMR', thuong: 'Trận thường: không tính MMR', ban: 'Phòng bạn bè: không Sao, không MMR' };
  return {
    type: 'result', matchId: o.id, kind: o.kind, mySeat: seat, won, abandoned: s.abandoned, cancelled: o.cancelled,
    mmr: o.kind === 'hang' && !o.cancelled ? { before: s.mmr_before, after: s.mmr_after, delta: s.mmr_delta, tier: s.tier, season: o.season } : null,
    stars: s.stars, starsWant: s.stars_want, starsReason: s.stars_reason, wallet: s.wallet,
    rewards: { missions: s.counts, passXp: s.counts }, reduced: s.reduced, note: notes[o.kind] ?? null,
  };
}
