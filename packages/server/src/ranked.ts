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
import { Room, matchMaker, type Client, type IRoomCache } from '@colyseus/core';
import { MatchRoom, BOT_ID, type MatchRoomOptions } from './room.ts';
import { PlayerState } from './schema.ts';
import { BotPlayer } from './bot.ts';
import { RankedQueue, type Pairing, type QueueOptions } from './matchmaker.ts';
import { MemoryStore, isBot, type MatchRecord, type RecordOutcome, type ResultStore, type Seat } from './store.ts';
import { botLevelFor, tierOf } from './rating.ts';
import { AI_LEVELS, type Side } from './shared.js';
import { seededRand, type MatchResult } from './engine.ts';
import { TicketError, TicketLedger, verifyTicket } from './ticket.ts';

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
  /** Khóa kiểm chữ ký vé vào trận (PIK_TICKET_SECRET, cùng khóa với pik_ticket_key trên Supabase). Trống thì không ai vào được hàng chờ. */
  ticketSecret: '',
  /**
   * Chỉ nhận tài khoản đã xác nhận email và không phải tài khoản khách (cờ `verified` trong vé).
   * Mặc định tắt cho tới khi Trung chốt điều kiện vào xếp hạng; bật bằng PIK_RANKED_VERIFIED=1.
   */
  requireVerified: false,
  /** Vé đã dùng (mỗi vé vào hàng chờ được một lần). */
  tickets: new TicketLedger(),
  /** Tạo phòng trận cho một cặp đã ghép (kiểm thử thay được để giả lỗi). */
  createMatchRoom: (matchId: string): Promise<IRoomCache> => matchMaker.createRoom(ROOM_RANKED, { matchId }),
  /** Giữ chỗ cho một người trong phòng trận (kiểm thử thay được để giả lỗi). */
  reserveSeat: (room: IRoomCache, seat: string, name: string | undefined, wait3d = false) => matchMaker.reserveSeatFor(room, { seat, name, wait3d }),
};

/** Mã đóng kết nối hàng chờ khi máy chủ không tạo được trận: máy khách vào hàng lại được ngay. */
export const CLOSE_MATCH_FAILED = 4005;

/** Đặt lại hàng chờ (kiểm thử, hoặc đổi cấu hình lúc khởi động). */
export function resetQueue(o: QueueOptions = {}) { ranked.queue = new RankedQueue(o); waiting.clear(); }

// ---------- phòng hàng chờ ----------

/** Ai đang chờ ở phòng hàng chờ nào (để gửi 'matched'). */
const waiting = new Map<string, Waiting>();
/** Trận vừa ghép, chờ phòng trận lấy ra trong onCreate. Mã trận ngẫu nhiên nên máy khách không đoán được. */
const pending = new Map<string, { seats: [RankedSeat, RankedSeat]; seed: number }>();

type RankedSeat = Seat & { token?: string; mmr?: number };

export class QueueRoom extends Room {
  maxClients = 2000;
  private uidOf = new Map<string, string>();

  onCreate() {
    this.clock.setInterval(() => { void runQueue(); }, ranked.tickMs);
    this.onMessage('*', (c, type) => c.send('reject', { type: String(type), reason: 'unknown-message' }));
  }

  async onJoin(client: Client, options: { ticket?: unknown; name?: unknown; wait3d?: boolean } = {}) {
    // uid lấy từ vé vào trận có chữ ký (pik_match_ticket trên Supabase), không lấy từ máy khách.
    if (!ranked.ticketSecret) throw new Error('máy chủ chưa có khóa vé vào trận');
    let uid: string;
    try {
      const c = verifyTicket(options.ticket, ranked.ticketSecret, 'ranked');
      if (ranked.requireVerified && c.verified !== true) throw new TicketError('unverified', 'cần xác nhận email trước khi chơi xếp hạng');
      if (!ranked.tickets.use(c)) throw new TicketError('reused', 'vé này đã được dùng');
      uid = c.sub;
    } catch (e) {
      throw new Error(e instanceof TicketError ? e.message : 'vé vào trận không hợp lệ');
    }
    // Giữ chỗ cho uid ngay, trước lần chờ đọc MMR: hai tab vào gần như cùng lúc thì tab sau bị từ chối,
    // thay vì cả hai cùng qua bước kiểm rồi tab sau ghi đè chỗ chờ của tab đầu.
    if (ranked.queue.has(uid) || waiting.has(uid)) throw new Error('tài khoản này đang ở hàng chờ');
    const entry: Waiting = { client, room: this, wait3d: options.wait3d === true };
    waiting.set(uid, entry);
    this.uidOf.set(client.sessionId, uid);
    let mmr: number;
    try {
      mmr = await ranked.store.getMmr(uid);
    } catch (e) {
      this.release(client, uid, entry);
      throw e;
    }
    // Rời đi trong lúc chờ đọc MMR: không đưa vào hàng.
    if (waiting.get(uid) !== entry) throw new Error('đã rời hàng chờ');
    const name = String(options.name ?? '').slice(0, 24) || 'Người chơi';
    ranked.queue.join({ uid, name, mmr }, ranked.now());
    client.send('queued', { mmr, tier: tierOf(mmr), botAfter: ranked.queue.o.botAfter });
  }

  onLeave(client: Client) {
    const uid = this.uidOf.get(client.sessionId);
    if (uid) this.release(client, uid, waiting.get(uid));
  }

  /** Bỏ chỗ chờ của uid, chỉ khi chỗ đó đúng là của kết nối này (tab khác của cùng tài khoản không bị ảnh hưởng). */
  private release(client: Client, uid: string, entry: Waiting | undefined) {
    this.uidOf.delete(client.sessionId);
    if (!entry || entry.client !== client || waiting.get(uid) !== entry) return;
    waiting.delete(uid);
    ranked.queue.leave(uid);
  }
}

type Waiting = { client: Client; room: QueueRoom; wait3d: boolean };

let busy = false;
/** Một vòng ghép: lấy các cặp từ hàng chờ, tạo phòng trận, giữ chỗ và báo cho từng người. */
export async function runQueue(): Promise<void> {
  if (busy) return;
  busy = true;
  try {
    // Lấy lượt chờ của mọi cặp ngay lúc ghép, trước khi chờ tạo phòng cho cặp đầu tiên.
    const pairs = ranked.queue.tick(ranked.now()).map((p) => ({ p, a: waiting.get(p.a.uid), b: p.kind === 'pair' ? waiting.get(p.b.uid) : undefined }));
    for (const x of pairs) await startMatch(x.p, x.a, x.b).catch((e) => console.error('ghép trận lỗi', e));
  } finally { busy = false; }
}

async function startMatch(p: Pairing, wa: Waiting | undefined, wb: Waiting | undefined) {
  const matchId = randomUUID();
  const a: RankedSeat = { uid: p.a.uid, name: p.a.name, mmr: p.a.mmr, token: randomUUID() };
  const b: RankedSeat = p.kind === 'pair'
    ? { uid: p.b.uid, name: p.b.name, mmr: p.b.mmr, token: randomUUID() }
    : { bot: botLevelFor(p.a.mmr), name: `Máy (${AI_LEVELS[botLevelFor(p.a.mmr)].name})` };
  // phía sân ngẫu nhiên
  const seats: [RankedSeat, RankedSeat] = Math.random() < 0.5 ? [a, b] : [b, a];
  const humans = [0, 1].filter((i) => !isBot(seats[i]));
  // Lượt chờ đã được ghép (lấy lúc ghép, trước mọi lần chờ). Trong lúc tạo phòng, người chơi có thể hủy
  // rồi vào hàng lại: lượt chờ mới đó không thuộc trận này, nên mọi việc dưới đây chỉ đụng tới lượt chờ cũ.
  const entries = new Map(humans.map((side) => [side, side === seats.indexOf(a) ? wa : wb]));
  pending.set(matchId, { seats, seed: (Math.random() * 2 ** 31) | 0 });
  let room: IRoomCache | null = null;
  const reservations: unknown[] = [];
  try {
    room = await ranked.createMatchRoom(matchId);
    for (const side of humans) {
      const s = seats[side] as RankedSeat & { uid: string };
      reservations[side] = await ranked.reserveSeat(room, s.token!, s.name, entries.get(side)?.wait3d);
    }
  } catch (e) {
    // Không tạo được trận: bỏ phòng dở dang, báo cho từng người và đưa họ ra khỏi hàng chờ để vào lại được ngay.
    console.error(`tạo trận ${matchId} lỗi`, e);
    pending.delete(matchId);
    if (room) matchMaker.getLocalRoomById(room.roomId)?.disconnect();
    for (const side of humans) failMatch((seats[side] as { uid: string }).uid, entries.get(side));
    return;
  }
  for (const side of humans) {
    const s = seats[side] as RankedSeat & { uid: string };
    const w = entries.get(side);
    // Đã hủy (có thể đã vào hàng lại): không gửi trận này cho lượt chờ mới; chỗ bỏ trống thì trận tự hủy sau seatSeconds.
    if (!w || waiting.get(s.uid) !== w) continue;
    waiting.delete(s.uid);
    const foe = seats[1 - side];
    w.client.send('matched', { reservation: reservations[side], side, vsBot: isBot(foe), opponent: { name: foe.name, bot: isBot(foe) ? foe.bot : null } });
  }
}

/**
 * Báo cho một người là không tạo được trận, rồi trả tài khoản về trạng thái chưa chờ.
 * Chỉ khi lượt chờ hiện tại đúng là lượt đã được ghép: người đã hủy rồi vào hàng lại thì giữ nguyên lượt chờ mới.
 */
function failMatch(uid: string, w: Waiting | undefined) {
  if (!w || waiting.get(uid) !== w) return;
  waiting.delete(uid);
  ranked.queue.leave(uid);
  w.client.send('match-failed', { reason: 'Máy chủ chưa tạo được trận. Vào hàng lại để thử tiếp.' });
  w.client.leave(CLOSE_MATCH_FAILED);
}

// ---------- phòng trận xếp hạng ----------

/**
 * Bản ghi gửi kho khi hết trận. Thời lượng giữ nguyên số đo của trọng tài, không làm tròn:
 * điều kiện thưởng (≥ 60 giây) xét trên số thật, trận 59,96 giây không được tính như 60 giây.
 */
export function matchRecordOf(matchId: string, roomId: string, seats: readonly Seat[], r: MatchResult): MatchRecord {
  return {
    matchId, mode: 'ranked', roomId,
    players: seats.map((s) => (isBot(s) ? { bot: s.bot, name: s.name } : { uid: s.uid, name: s.name })) as [Seat, Seat],
    winner: r.winner, score: [r.score[0], r.score[1]], forfeit: r.forfeit, reason: r.reason,
    duration: r.duration, rallies: r.points.length, strokes: [r.strokes[0], r.strokes[1]],
  };
}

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
      if (this.engine.phase !== 'waiting' || this.sides.size + (this.bot ? 1 : 0) === 2) return;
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
    const rec = matchRecordOf(this.matchId, this.roomId, this.seats, r);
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
    // Sao: stars đã cộng, starsWant theo luật (stars < starsWant là chạm trần ngày), starsReason, wallet {stars, rev} (xem docs/mua-xep-hang-sao.md).
    c.send('rating', {
      vsBot: this.outcome.vsBot, before: o.before, after: o.after, delta: o.delta, tier: o.after != null ? tierOf(o.after) : null,
      season: this.outcome.season, stars: o.stars, starsWant: o.starsWant, starsReason: o.starsReason, wallet: o.wallet,
    });
  }
}
