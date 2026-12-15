// Xếp hạng 1v1: phòng hàng chờ (pik_xep_hang) và phòng trận xếp hạng (pik_hang_1v1).
//
// Luồng: máy khách vào pik_xep_hang với {uid, name}. Máy chủ đọc MMR của uid trong kho, đưa vào hàng chờ chung.
// Mỗi giây hàng chờ ghép đôi theo MMR (RankedQueue); chờ quá lâu thì ghép với bot.
// Ghép xong, máy chủ tạo phòng pik_hang_1v1 (khóa sẵn, chỉ vào bằng chỗ đã giữ), giữ chỗ cho từng người
// rồi gửi 'matched' {reservation, vsBot, opponent}. Máy khách gọi consumeSeatReservation để vào trận.
// Hết trận, phòng trận ghi kết quả và MMR đúng một lần vào kho (chống ghi trùng theo mã trận), rồi gửi 'rating'.
//
// Máy khách không tạo được phòng pik_hang_1v1, không tự chọn đối thủ, không gửi được MMR hay kết quả.

import { randomUUID } from 'node:crypto';
import { Room, matchMaker, type Client } from '@colyseus/core';
import { MatchRoom, BOT_ID, type MatchRoomOptions } from './room.ts';
import { PlayerState } from './schema.ts';
import { BotPlayer } from './bot.ts';
import { RankedQueue, type Pairing, type QueueOptions } from './matchmaker.ts';
import { MemoryStore, isBot, type MatchRecord, type RecordOutcome, type ResultStore, type Seat } from './store.ts';
import { botLevelFor, tierOf } from './rating.ts';
import { AI_LEVELS, type Side } from './shared.js';
import { seededRand, type MatchResult } from './engine.ts';

export const ROOM_QUEUE = 'pik_xep_hang';
export const ROOM_RANKED = 'pik_hang_1v1';

/** Cấu hình xếp hạng (máy chủ đặt, kiểm thử đổi được). */
export const ranked = {
  queue: new RankedQueue(),
  store: new MemoryStore() as ResultStore,
  /** Bao lâu ghép một lần (ms). */
  tickMs: 1000,
  /** Đồng hồ của hàng chờ (giây). */
  now: () => performance.now() / 1000,
  /** Quá số giây này mà chưa đủ người vào phòng trận thì hủy trận, không có kết quả. */
  seatSeconds: 20,
  /** Số lần thử ghi kết quả khi kho báo lỗi, và thời gian chờ giữa các lần (ms). */
  retries: [1000, 3000, 9000],
};

/** Đặt lại hàng chờ (kiểm thử, hoặc đổi cấu hình lúc khởi động). */
export function resetQueue(o: QueueOptions = {}) { ranked.queue = new RankedQueue(o); waiting.clear(); }

// ---------- phòng hàng chờ ----------

/** Ai đang chờ ở phòng hàng chờ nào (để gửi 'matched'). */
const waiting = new Map<string, { client: Client; room: QueueRoom }>();
/** Trận vừa ghép, chờ phòng trận lấy ra trong onCreate. Mã trận ngẫu nhiên nên máy khách không đoán được. */
const pending = new Map<string, { seats: [RankedSeat, RankedSeat]; seed: number }>();

type RankedSeat = Seat & { token?: string; mmr?: number };

const UID = /^[A-Za-z0-9_-]{1,64}$/;

export class QueueRoom extends Room {
  maxClients = 2000;
  private uidOf = new Map<string, string>();

  onCreate() {
    this.clock.setInterval(() => { void runQueue(); }, ranked.tickMs);
    this.onMessage('*', (c, type) => c.send('reject', { type: String(type), reason: 'unknown-message' }));
  }

  async onJoin(client: Client, options: { uid?: unknown; name?: unknown } = {}) {
    // Chưa có vé có chữ ký (get-match-ticket): uid lấy từ máy khách. Xem docs/xep-hang.md, phần Giới hạn.
    const uid = typeof options.uid === 'string' && UID.test(options.uid) ? options.uid : null;
    if (!uid) throw new Error('thiếu mã người chơi');
    if (ranked.queue.has(uid) || waiting.has(uid)) throw new Error('tài khoản này đang ở hàng chờ');
    const mmr = await ranked.store.getMmr(uid);
    const name = String(options.name ?? '').slice(0, 24) || 'Người chơi';
    this.uidOf.set(client.sessionId, uid);
    waiting.set(uid, { client, room: this });
    ranked.queue.join({ uid, name, mmr }, ranked.now());
    client.send('queued', { mmr, tier: tierOf(mmr), botAfter: ranked.queue.o.botAfter });
  }

  onLeave(client: Client) {
    const uid = this.uidOf.get(client.sessionId);
    this.uidOf.delete(client.sessionId);
    if (!uid || waiting.get(uid)?.client !== client) return;
    waiting.delete(uid);
    ranked.queue.leave(uid);
  }
}

let busy = false;
/** Một vòng ghép: lấy các cặp từ hàng chờ, tạo phòng trận, giữ chỗ và báo cho từng người. */
export async function runQueue(): Promise<void> {
  if (busy) return;
  busy = true;
  try {
    for (const p of ranked.queue.tick(ranked.now())) await startMatch(p).catch((e) => console.error('ghép trận lỗi', e));
  } finally { busy = false; }
}

async function startMatch(p: Pairing) {
  const matchId = randomUUID();
  const a: RankedSeat = { uid: p.a.uid, name: p.a.name, mmr: p.a.mmr, token: randomUUID() };
  const b: RankedSeat = p.kind === 'pair'
    ? { uid: p.b.uid, name: p.b.name, mmr: p.b.mmr, token: randomUUID() }
    : { bot: botLevelFor(p.a.mmr), name: `Máy (${AI_LEVELS[botLevelFor(p.a.mmr)].name})` };
  // phía sân ngẫu nhiên
  const seats: [RankedSeat, RankedSeat] = Math.random() < 0.5 ? [a, b] : [b, a];
  pending.set(matchId, { seats, seed: (Math.random() * 2 ** 31) | 0 });
  const room = await matchMaker.createRoom(ROOM_RANKED, { matchId });
  for (let side = 0; side < 2; side++) {
    const s = seats[side];
    if (isBot(s)) continue;
    const w = waiting.get(s.uid);
    waiting.delete(s.uid);
    const foe = seats[1 - side];
    const reservation = await matchMaker.reserveSeatFor(room, { seat: s.token, name: s.name });
    w?.client.send('matched', { reservation, side, vsBot: isBot(foe), opponent: { name: foe.name, bot: isBot(foe) ? foe.bot : null } });
  }
}

// ---------- phòng trận xếp hạng ----------

export class RankedMatchRoom extends MatchRoom {
  matchId = '';
  seats!: [RankedSeat, RankedSeat];
  /** Kết quả ghi kho (có sau khi ghi xong). */
  outcome: RecordOutcome | null = null;
  /** Lần ghi duy nhất của phòng này. */
  recording: Promise<RecordOutcome | null> | null = null;
  /** Số lần phòng gọi kho để ghi (kể cả lần thử lại). */
  recordCalls = 0;

  onCreate(options: MatchRoomOptions & { matchId?: unknown } = {}) {
    const id = typeof options.matchId === 'string' ? options.matchId : '';
    const spec = pending.get(id);
    if (!spec) throw new Error('không tạo được phòng xếp hạng từ máy khách');
    pending.delete(id);
    this.matchId = id;
    this.seats = spec.seats;
    super.onCreate({ rules: 'fast', seed: spec.seed });
    this.lock();
    this.setMetadata({ rules: 'fast', ranked: true });
    const botSide = spec.seats.findIndex(isBot);
    if (botSide >= 0) {
      const s = spec.seats[botSide] as { bot: 'easy' | 'mid' | 'hard' | 'pro'; name?: string };
      this.bot = new BotPlayer(botSide as Side, s.bot, seededRand(spec.seed ^ 0x5bd1e995));
      const p = new PlayerState();
      p.side = botSide; p.name = s.name ?? 'Máy'; p.connected = true; p.isBot = true;
      const pos = this.engine.position(botSide as Side);
      p.x = pos.x; p.z = pos.z;
      this.state.players.set(BOT_ID, p);
    }
    this.clock.setTimeout(() => {
      if (this.engine.phase !== 'waiting') return;
      this.broadcast('cancel', { reason: 'Đối thủ không vào trận' });
      this.disconnect(4004);
    }, ranked.seatSeconds * 1000);
  }

  protected sideFor(_client: Client, options: MatchRoomOptions & { seat?: unknown }): Side {
    const side = this.seats.findIndex((s) => !isBot(s) && s.token != null && s.token === options.seat);
    if (side < 0 || [...this.sides.values()].includes(side as Side)) throw new Error('không có chỗ trong trận này');
    return side as Side;
  }

  onReconnect(client: Client) {
    super.onReconnect(client);
    if (this.outcome) this.sendRating(client);
  }

  protected finish(r: MatchResult) {
    super.finish(r);
    void this.record(r);
  }

  /** Ghi kết quả và MMR. Gọi bao nhiêu lần cũng chỉ ghi một lần; kho chống ghi trùng theo mã trận khi phải thử lại. */
  record(r: MatchResult): Promise<RecordOutcome | null> {
    if (this.recording) return this.recording;
    const rec: MatchRecord = {
      matchId: this.matchId, mode: 'ranked', roomId: this.roomId,
      players: this.seats.map((s) => (isBot(s) ? { bot: s.bot, name: s.name } : { uid: s.uid, name: s.name })) as [Seat, Seat],
      winner: r.winner, score: [r.score[0], r.score[1]], forfeit: r.forfeit, reason: r.reason,
      duration: Math.round(r.duration * 10) / 10, rallies: r.points.length,
    };
    this.recording = (async () => {
      for (let i = 0; ; i++) {
        try {
          this.recordCalls++;
          const out = await ranked.store.recordMatch(rec);
          this.outcome = out;
          for (const c of this.clients) this.sendRating(c);
          return out;
        } catch (e) {
          if (i >= ranked.retries.length) { console.error(`ghi kết quả trận ${rec.matchId} lỗi`, e); return null; }
          await new Promise((res) => setTimeout(res, ranked.retries[i]));
        }
      }
    })();
    return this.recording;
  }

  private sendRating(c: Client) {
    const side = this.sides.get(c.sessionId);
    const o = this.outcome?.players.find((p) => p.side === side);
    if (!this.outcome || !o) return;
    c.send('rating', { vsBot: this.outcome.vsBot, before: o.before, after: o.after, delta: o.delta, tier: o.after != null ? tierOf(o.after) : null });
  }
}
