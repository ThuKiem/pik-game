// Phòng trận đôi 2v2 (Ngày 5, docs/danh-doi-2v2.md). Tái sử dụng trọng tài đôi (doubles-engine.ts) và lõi chung.
// Phòng 1v1 (room.ts, ranked.ts) không đổi. Chỉ mở khi máy chủ chạy với PIK_2V2=1 (không bao giờ ở production).
//
// pik_doi_tran: chỉ máy chủ tạo (hàng chờ, nhóm bạn bè ở PR 3), vào bằng chỗ đã giữ.
// pik_doi_thu: phòng thử trên máy (joinOrCreate, không vé, không ghi gì), để mở 4 phiên kiểm giao diện và mạng.
//
// Máy khách gửi: ready3d, move, serve, hit, callout, ping, sync. Máy chủ phát sự kiện có seq (mục 4 của tài liệu).
// Rớt mạng: dừng tối đa 5 giây, giao lại pha dở một lần, bot thay nếu chưa về; trả quyền ở lượt giao kế tiếp.

import { randomUUID } from 'node:crypto';
import { Room, type Client } from '@colyseus/core';
import { schema, t, type SchemaType } from '@colyseus/schema';
import { DoublesEngine, type Event2, type Doubles2Result, type Result2 } from './doubles-engine.ts';
import { SeatBot } from './doubles-bot.ts';
import { seededRand } from './engine.ts';
import { botLevelFor } from './rating.ts';
import { record2Of, resultMessage, MemoryStore2, type Outcome2, type RecordStore2 } from './store2.ts';
import { AI_LEVELS, SEATS, TEAM_SEATS, isSeat, teamOf, type AiLevel, type Rules, type Seat, type Side } from './shared.js';

export const ROOM_DOUBLES = 'pik_doi_tran';
export const ROOM_DOUBLES_TEST = 'pik_doi_thu';

/** Cấu hình của máy chủ (kiểm thử đổi được). Thời gian thật, giây. */
export const doubles = {
  /** Tạm dừng tối đa khi một người rớt mạng, quá thì bot vào thay. */
  pauseS: 5,
  /** Quyền vào lại mỗi lần rớt. */
  rejoinS: 60,
  /** Vắng cộng dồn quá chừng này thì tính bỏ trận. */
  absentS: 90,
  /** Cả đội vắng liên tục chừng này thì đội thua (hai đội cùng vắng: hủy trận). */
  teamAbsentS: 60,
  /** Từ lần rớt thứ mấy thì bot vào ngay. */
  instantBotFrom: 3,
  /** Chưa đủ người vào trận sau chừng này giây thì hủy. */
  seatSeconds: 20,
  /** Đủ người đã nối mà còn máy tải sân quá chừng này giây: bot cầm ghế đó, trận bắt đầu, máy tải xong lấy lại ghế ở điểm sau. */
  loadS: 30,
  /** Mức bot cao nhất (bot thay người và bot lấp chỗ). */
  maxBot: 'mid' as AiLevel,
  /** Gọi đồng đội: tối đa 1 lần mỗi 1,5 giây và 4 lần mỗi 10 giây. */
  callGap: 1.5, callWindow: 10, callMax: 4,
  /** Hệ số tua nhanh đồng hồ trọng tài (chỉ kiểm thử). */
  timeScale: Number(process.env.PIK_TIME_SCALE || 1),
  /** Kho kết quả trận đôi (máy chủ đặt store2FromEnv khi chạy thật). Phòng thử pik_doi_thu không ghi. */
  store: new MemoryStore2() as RecordStore2,
  /** Thử lại khi kho lỗi (ms). */
  retries: [1000, 3000, 9000],
  /** Hàm giờ thật (ms), kiểm thử thay được. */
  wall: () => Date.now(),
};

export const RATE_LIMIT2 = 60;
/**
 * Số tin tối đa mỗi giây giờ thật của một máy. Giới hạn là 60 tin mỗi giây giờ trận, nên khi tua đồng hồ trọng tài
 * (chỉ kiểm thử, sản xuất luôn timeScale 1) giới hạn nhân theo hệ số tua; không thì phòng bỏ cả lệnh đánh của máy khách.
 */
export function rateLimit2(scale = doubles.timeScale): number { return Math.round(RATE_LIMIT2 * Math.max(1, scale)); }
export const CHEAT_LIMIT2 = 200;
/** Lệnh quan trọng: bị bỏ vì vượt giới hạn thì báo riêng (mỗi loại tối đa một lần mỗi giây). */
const RATE_TOLD2 = new Set(['hit', 'serve']);
const CHEAT = new Set(['too-fast', 'bad-input']);
const CHARS = new Set(['truu', 'moon', 'lyn', 'su', 'ian', 'kens', 'minh', 'lan', 'camille', 'mrpick']);
const NEUTRAL_STYLE = 'toan-dien', NEUTRAL_CORE = 'can-bang';
const CALLOUTS = new Set(['mine', 'net', 'dink']);

export type MatchKind = 'hang' | 'hang_bot' | 'thuong' | 'ban' | 'thu';

/** Một ghế khi tạo trận (máy chủ quyết, không lấy từ máy khách). */
export interface SeatSpec {
  seat: Seat;
  /** Người thật: uid (từ vé) và mã giữ chỗ. Bot từ đầu: bot = mức. */
  uid?: string;
  token?: string;
  bot?: AiLevel;
  name: string;
  char?: string;
  mmr?: number;
  /** Mã nhóm tự lập (hai người cùng nhóm luôn cùng đội). */
  party?: string | null;
}

export interface DoublesSpec {
  matchId: string;
  kind: MatchKind;
  rules: Rules;
  seats: SeatSpec[];
  seed: number;
}

export interface DoublesOutcome { matchId: string; kind: MatchKind; result: Doubles2Result; seats: SeatRuntime[] }

/** Trận đã ghép chờ phòng lấy ra trong onCreate (mã trận ngẫu nhiên nên máy khách không đoán được). */
export const pendingDoubles = new Map<string, DoublesSpec>();

const SeatState = schema({
  seat: t.string(), team: t.number(), name: t.string(), char: t.string(),
  x: t.number(), z: t.number(), conn: t.string(), controller: t.string(), bot: t.string(),
}, 'PikSeat2');
const Match2State = schema({
  phase: t.string(), rules: t.string(), score0: t.number(), score1: t.number(), servingSide: t.number(),
  serverSeat: t.string(), now: t.number(), seats: t.map(SeatState),
}, 'PikMatch2');
type Match2State = SchemaType<typeof Match2State>;

export interface SeatRuntime {
  seat: Seat; team: Side; uid: string | null; token: string | null; name: string; char: string; style: string; core: string;
  mmr: number; party: string | null;
  /** Bot từ đầu trận. */
  botFromStart: boolean;
  /** Mức bot khi bot điều khiển. */
  botLevel: AiLevel;
  sessionId: string | null;
  conn: 'wait' | 'on' | 'off' | 'gone';
  drops: number;
  offSince: number | null;
  absentMs: number;
  rejoinAt: number | null;
  /** Người đã về nhưng chờ lượt giao kế tiếp mới trả quyền. */
  returning: boolean;
  /** Bot cầm ghế vì máy này tải sân quá lâu (trả ghế khi máy gửi ready3d). */
  loadLate: boolean;
  abandoned: boolean;
  /** Tổng điểm hai đội lúc bỏ trận (xét bỏ sớm). */
  abandonPoints: number | null;
  loading: boolean;
}

const cap = (l: AiLevel): AiLevel => {
  const order: AiLevel[] = ['easy', 'mid', 'hard', 'pro'];
  return order[Math.min(order.indexOf(l), order.indexOf(doubles.maxBot))];
};

export class DoublesRoom extends Room<{ state: Match2State }> {
  maxClients = 4;
  patchRate = 1000 / 15;
  engine!: DoublesEngine;
  matchId = '';
  kind: MatchKind = 'thu';
  seats = {} as Record<Seat, SeatRuntime>;
  bots = new Map<Seat, SeatBot>();
  outcome: DoublesOutcome | null = null;
  /** Gọi đúng một lần khi hết trận (PR 4: ghi kết quả, MMR, Sao). */
  onOutcome?: (o: DoublesOutcome, room: DoublesRoom) => void;
  /** Gửi kết quả riêng của từng người (PR 4 đặt khi có kho). */
  resultFor?: (seat: Seat) => Record<string, unknown> | null;
  private seq = 0;
  private bySession = new Map<string, Seat>();
  private rate = new Map<string, { win: number; n: number; told?: Set<string> }>();
  private syncAt = new Map<string, number>();
  private calls = new Map<Seat, number[]>();
  private pauseTimer: { clear(): void } | null = null;
  private loadTimer: { clear(): void } | null = null;
  /** Hết giờ chờ vào trận (ms, đồng hồ thật): sau mốc này ai rời lúc trận chưa bắt đầu thì hủy trận. */
  private seatDeadline = 0;
  pauseUntil: number | null = null;
  private teamAbsentSince: [number | null, number | null] = [null, null];
  private lastEvents: (Event2 & { seq: number })[] = [];
  private rand = seededRand(1);

  /** Tạo từ trận đã ghép (pik_doi_tran) hoặc từ tùy chọn thử (pik_doi_thu ghi đè specFrom). */
  protected specFrom(options: Record<string, unknown>): DoublesSpec {
    const id = typeof options.matchId === 'string' ? options.matchId : '';
    const spec = pendingDoubles.get(id);
    if (!spec) throw new Error('[seat] không tạo được phòng đôi từ máy khách');
    pendingDoubles.delete(id);
    return spec;
  }

  onCreate(options: Record<string, unknown> = {}) {
    const spec = this.specFrom(options);
    this.matchId = spec.matchId;
    this.kind = spec.kind;
    this.rand = seededRand(spec.seed ^ 0x5bd1e995);
    this.engine = new DoublesEngine({ rules: spec.rules, seed: spec.seed, level: 'mid' });
    const st = new Match2State();
    st.phase = 'waiting'; st.rules = spec.rules; st.score0 = 0; st.score1 = 0; st.servingSide = 0; st.serverSeat = 'A1'; st.now = 0;
    this.setState(st);
    for (const sp of spec.seats) this.addSeat(sp);
    this.setMetadata({ kind: spec.kind, rules: spec.rules, doubles: true });
    this.onMessage('ready3d', (c) => {
      const s = this.bySession.get(c.sessionId);
      if (!s) return;
      const rt = this.seats[s];
      if (rt.loading) { rt.loading = false; this.tryStart(); return; }
      // tải xong sau khi bot đã cầm ghế vì tải chậm: trả ghế ở điểm sau
      if (rt.loadLate && this.engine.phase !== 'ended' && this.engine.controller[s] === 'bot' && rt.conn === 'on') { rt.loadLate = false; rt.returning = true; }
    });
    this.onMessage('move', (c, m) => this.input(c, 'move', (s) => this.engine.move(s, m ?? {}), m));
    this.onMessage('serve', (c, m) => this.input(c, 'serve', (s) => this.engine.serve(s, m ?? {}), m));
    this.onMessage('hit', (c, m) => this.input(c, 'hit', (s) => this.engine.hit(s, m ?? {}), m));
    this.onMessage('callout', (c, m) => this.callout(c, m));
    this.onMessage('sync', (c) => {
      if (!this.allow(c)) return;
      const now = this.clock.currentTime, last = this.syncAt.get(c.sessionId) ?? -Infinity;
      if (now - last < 1000) { c.send('reject', { type: 'sync', reason: 'rate-limit' }); return; }
      this.syncAt.set(c.sessionId, now);
      // trận chưa bắt đầu: gửi lại welcome (có ghế của mình và danh sách ghế mới nhất) cho máy còn chờ vào sân
      const s = this.bySession.get(c.sessionId);
      if (s && this.engine.phase === 'waiting') { c.send('welcome', this.welcome(s)); return; }
      c.send('snapshot', this.snapshot());
    });
    this.onMessage('ping', (c, m) => {
      if (!this.allow(c)) return;
      c.send('pong', { c: typeof m?.c === 'number' ? m.c : 0, t: this.engine.now, scale: doubles.timeScale, phase: this.engine.phase });
    });
    this.onMessage('*', (c, type) => { if (this.allow(c)) c.send('reject', { type: String(type), reason: 'unknown-message' }); });
    this.setSimulationInterval((dt) => this.step(dt), 1000 / 60);
    this.clock.setInterval(() => this.watchAbsence(), 250);
    this.seatDeadline = doubles.wall() + doubles.seatSeconds * 1000;
    this.clock.setTimeout(() => {
      if (this.engine.phase !== 'waiting') return;
      if (SEATS.every((s) => this.seats[s].conn !== 'wait')) return;
      this.cancelWaiting();
    }, doubles.seatSeconds * 1000);
  }

  private addSeat(sp: SeatSpec) {
    const botFromStart = !sp.uid && !!sp.bot;
    const rt: SeatRuntime = {
      seat: sp.seat, team: teamOf(sp.seat), uid: sp.uid ?? null, token: sp.token ?? null,
      name: String(sp.name ?? '').slice(0, 24) || sp.seat, char: CHARS.has(String(sp.char)) ? String(sp.char) : 'kens',
      style: NEUTRAL_STYLE, core: NEUTRAL_CORE, mmr: sp.mmr ?? 1000, party: sp.party ?? null,
      botFromStart, botLevel: cap(sp.bot ?? botLevelFor(sp.mmr ?? 1000)), sessionId: null,
      conn: botFromStart ? 'on' : 'wait', drops: 0, offSince: null, absentMs: 0, rejoinAt: null, returning: false, loadLate: false, abandoned: false, abandonPoints: null, loading: false,
    };
    this.seats[sp.seat] = rt;
    const ss = new SeatState();
    ss.seat = sp.seat; ss.team = rt.team; ss.name = rt.name; ss.char = rt.char;
    const p = this.engine.position(sp.seat);
    ss.x = p.x; ss.z = p.z; ss.conn = rt.conn; ss.controller = botFromStart ? 'bot' : 'human'; ss.bot = botFromStart ? rt.botLevel : '';
    this.state.seats.set(sp.seat, ss);
    if (botFromStart) this.botIn(sp.seat, null);
  }

  /** Ghế cho người vào (pik_doi_tran: theo mã giữ chỗ). */
  protected seatFor(_client: Client, options: Record<string, unknown>): Seat {
    const s = SEATS.find((x) => this.seats[x].token != null && this.seats[x].token === options.seat);
    if (!s || this.seats[s].sessionId) throw new Error('[seat] không có chỗ cho bạn trong trận này');
    return s;
  }

  onJoin(client: Client, options: Record<string, unknown> = {}) {
    const s = this.seatFor(client, options);
    const rt = this.seats[s];
    rt.sessionId = client.sessionId;
    rt.conn = 'on';
    this.bySession.set(client.sessionId, s);
    if (options.wait3d === true) rt.loading = true;
    client.send('welcome', this.welcome(s));
    this.syncSeat(s);
    this.tryStart();
  }

  private cancelWaiting() {
    this.loadTimer?.clear(); this.loadTimer = null;
    this.broadcast('cancel', { reason: 'Có người không vào trận' });
    this.disconnect(4004);
  }

  private tryStart() {
    if (this.engine.phase !== 'waiting') return;
    if (SEATS.some((s) => this.seats[s].conn !== 'on')) return;
    if (SEATS.some((s) => this.seats[s].loading)) {
      // mọi người đã nối, còn máy đang tải sân: chờ có hạn
      this.loadTimer ??= this.clock.setTimeout(() => this.loadOver(), doubles.loadS * 1000);
      return;
    }
    this.loadTimer?.clear(); this.loadTimer = null;
    this.lock();
    this.engine.start();
    this.flush();
  }

  /** Hết giờ tải sân: bot cầm ghế của máy còn tải, rồi bắt đầu. */
  private loadOver() {
    this.loadTimer = null;
    if (this.engine.phase !== 'waiting') return;
    if (SEATS.some((s) => this.seats[s].conn !== 'on')) return;
    for (const s of SEATS) {
      const rt = this.seats[s];
      if (!rt.loading) continue;
      rt.loading = false; rt.loadLate = true;
      this.botIn(s, 'load');
    }
    this.tryStart();
  }

  private welcome(s: Seat) {
    const e = this.engine;
    return { type: 'welcome', matchId: this.matchId, mySeat: s, myTeam: teamOf(s), kind: this.kind, rules: e.rules, target: e.target, now: e.now, scale: doubles.timeScale, rejoinS: doubles.rejoinS, snapshot: this.snapshot() };
  }

  /** Trạng thái đầy đủ (mục 4.3). Không chứa vé, mã giữ chỗ hay uid. */
  snapshot() {
    const e = this.engine;
    const l = e.ballInfo;
    return {
      type: 'snapshot', matchId: this.matchId, kind: this.kind, seq: this.seq, rallyId: e.rallyId, phase: e.phase, rules: e.rules, target: e.target,
      score: [...e.score], servingSide: e.servingSide, serverSeat: e.serverSeat, receiverSeat: e.receiver, serverNumber: e.serverNumber,
      right: e.right, serveX: e.serveX, assignedSeat: e.assignment?.seat ?? null, serverTime: e.now,
      seats: SEATS.map((s) => {
        const r = this.seats[s], p = e.position(s), bot = e.controller[s] === 'bot';
        return { seat: s, team: r.team, name: r.name, char: r.char, style: r.style, core: r.core, x: p.x, z: p.z, conn: r.conn === 'wait' ? 'off' : r.conn, controller: e.controller[s], bot: bot ? r.botLevel : null, rejoinAt: r.conn === 'off' ? r.rejoinAt : null, party: r.party };
      }),
      ball: l && l.type === 'launch' ? { shot: l.shot, rallyId: l.rallyId, by: l.by, team: l.team, hits: l.hits, kind: l.kind, serve: l.serve, t0: l.t, p: l.p, v: l.v, w: l.w } : null,
      deadline: e.phase === 'serve' ? e.serveDeadline : null,
      pauseUntil: e.phase === 'paused' ? this.pauseUntil : null,
      winner: e.winner, reason: e.endReason,
    };
  }

  /**
   * Đếm tin của máy khách trong cửa sổ 1 giây. Vượt giới hạn: bỏ tin, gửi một `reject {type:'*'}` cho cả cửa sổ,
   * và với hit/serve thêm một `reject {type, reason:'rate-limit', t}` cho lệnh đầu tiên bị bỏ của mỗi loại.
   * Tối đa 3 tin phản hồi mỗi giây dù máy khách gửi dồn bao nhiêu.
   */
  private allow(c: Client, type?: string, m?: { t?: unknown }): boolean {
    const now = Date.now();
    const r = this.rate.get(c.sessionId) ?? { win: now, n: 0 };
    if (now - r.win >= 1000) { r.win = now; r.n = 0; r.told = undefined; }
    r.n++;
    this.rate.set(c.sessionId, r);
    const lim = rateLimit2();
    if (r.n <= lim) return true;
    if (r.n === lim + 1) c.send('reject', { type: '*', reason: 'rate-limit' });
    if (type && RATE_TOLD2.has(type) && !r.told?.has(type)) {
      (r.told ??= new Set()).add(type);
      c.send('reject', { type, reason: 'rate-limit', ...(typeof m?.t === 'number' ? { t: m.t } : {}) });
    }
    return false;
  }

  private input(c: Client, type: string, f: (s: Seat) => Result2, m?: { t?: unknown }) {
    const s = this.bySession.get(c.sessionId);
    if (!s || !this.allow(c, type, m)) return;
    if (this.engine.controller[s] === 'bot') { if (type !== 'move') c.send('reject', { type, reason: 'bot-control' }); return; }
    const r = f(s);
    if (!r.ok) {
      if (r.reason !== 'locked') c.send('reject', { type, reason: r.reason });
      if (CHEAT.has(r.reason) && this.engine.rejectCount(s) > CHEAT_LIMIT2) {
        this.engine.forfeit(teamOf(s), 'Gian lận');
        this.flush();
        c.leave(4003);
      }
    }
    if (type !== 'move') this.flush();
  }

  private callout(c: Client, m: unknown) {
    const s = this.bySession.get(c.sessionId);
    if (!s || !this.allow(c)) return;
    const k = (m as { k?: unknown } | null)?.k;
    if (typeof k !== 'string' || !CALLOUTS.has(k)) { c.send('reject', { type: 'callout', reason: 'callout-kind' }); return; }
    const now = doubles.wall() / 1000;
    const h = (this.calls.get(s) ?? []).filter((x) => now - x < doubles.callWindow);
    if ((h.length && now - h[h.length - 1] < doubles.callGap) || h.length >= doubles.callMax) { this.calls.set(s, h); c.send('reject', { type: 'callout', reason: 'callout-rate' }); return; }
    h.push(now);
    this.calls.set(s, h);
    const mate = TEAM_SEATS[teamOf(s)].find((x) => x !== s)!;
    const mc = this.clientOf(mate);
    mc?.send('callout', { type: 'callout', t: this.engine.now, seat: s, k });
  }

  private clientOf(s: Seat): Client | undefined {
    const id = this.seats[s].sessionId;
    return id ? this.clients.find((c) => c.sessionId === id) : undefined;
  }

  // ---------- rớt mạng, bot thay, trở lại ----------

  private botIn(s: Seat, why: 'drop' | 'third-drop' | 'abandon' | 'load' | null) {
    const rt = this.seats[s];
    const wasBot = this.engine.controller[s] === 'bot';
    this.engine.setController(s, 'bot');
    if (!this.bots.has(s)) {
      const b = new SeatBot(s, rt.botLevel, seededRand((this.rand() * 2 ** 31) | 0));
      this.bots.set(s, b);
      if (this.engine.phase !== 'waiting') b.takeOver(this.engine);
    }
    rt.returning = false;
    if (why && !wasBot) this.emit({ type: 'control', t: this.engine.now, seat: s, controller: 'bot', bot: rt.botLevel, why });
    else if (why === 'abandon') this.emit({ type: 'control', t: this.engine.now, seat: s, controller: 'bot', bot: rt.botLevel, why });
    this.syncSeat(s);
  }

  private botOut(s: Seat) {
    this.bots.delete(s);
    this.engine.setController(s, 'human');
    this.seats[s].returning = false;
    this.emit({ type: 'control', t: this.engine.now, seat: s, controller: 'human', bot: null, why: 'back' });
    this.syncSeat(s);
  }

  async onDrop(client: Client) {
    const s = this.bySession.get(client.sessionId);
    if (!s || this.engine.phase === 'ended') return;
    const rt = this.seats[s];
    if (this.engine.phase === 'waiting') {
      rt.conn = 'off'; rt.offSince = doubles.wall();
      this.syncSeat(s);
    } else this.dropped(s);
    try { await this.allowReconnection(client, doubles.rejoinS); } catch { /* hết quyền vào lại: onLeave tính bỏ trận */ }
  }

  private dropped(s: Seat) {
    const rt = this.seats[s];
    const now = doubles.wall();
    rt.conn = 'off'; rt.offSince = now; rt.drops++; rt.rejoinAt = now + doubles.rejoinS * 1000; rt.returning = false;
    this.emit({ type: 'seat', seat: s, conn: 'off', rejoinAt: rt.rejoinAt, drops: rt.drops });
    if (this.engine.controller[s] === 'bot') return;
    if (rt.drops >= doubles.instantBotFrom) { this.botIn(s, 'third-drop'); return; }
    if (!this.engine.pause(s)) { this.botIn(s, 'drop'); this.flush(); return; }
    if (!this.pauseTimer) {
      this.pauseUntil = now + doubles.pauseS * 1000;
      this.pauseTimer = this.clock.setTimeout(() => this.pauseOver(), doubles.pauseS * 1000);
    }
    this.flush();
  }

  /** Hết 5 giây: ai còn vắng thì bot vào thay, rồi giao lại pha dở. */
  private pauseOver() {
    this.pauseTimer = null;
    this.pauseUntil = null;
    if (this.engine.phase !== 'paused') return;
    for (const s of this.engine.pausedSeats) this.botIn(s, 'drop');
    for (const s of this.engine.pausedSeats) this.engine.resume(s);
    this.flush();
  }

  onReconnect(client: Client) {
    const s = this.bySession.get(client.sessionId);
    if (!s) return;
    const rt = this.seats[s];
    if (rt.abandoned) { client.leave(4006); return; }
    if (rt.offSince != null) rt.absentMs += doubles.wall() - rt.offSince;
    rt.offSince = null; rt.rejoinAt = null; rt.conn = 'on';
    client.send('welcome', this.welcome(s));
    if (this.engine.phase === 'ended') {
      if (this.engine.lastEnd) client.send('end', { ...this.engine.lastEnd, seq: this.seq, abandoned: this.abandonedSeats() });
      const r = this.resultFor?.(s);
      if (r) client.send('result', r);
      return;
    }
    this.emit({ type: 'seat', seat: s, conn: 'on', rejoinAt: null, drops: rt.drops });
    if (this.engine.phase === 'waiting') { this.tryStart(); return; }
    if (this.engine.pausedSeats.includes(s)) {
      // về kịp trong lúc dừng
      this.engine.resume(s);
      if (!this.engine.pausedSeats.length) { this.pauseTimer?.clear(); this.pauseTimer = null; this.pauseUntil = null; }
    } else if (this.engine.controller[s] === 'bot') rt.returning = true;
    this.flush();
  }

  onLeave(client: Client) {
    const s = this.bySession.get(client.sessionId);
    this.rate.delete(client.sessionId);
    if (!s) return;
    const rt = this.seats[s];
    if (this.engine.phase === 'waiting') {
      // chưa bắt đầu: trả chỗ (người có mã giữ chỗ vào lại được tới khi hết giờ chờ)
      rt.sessionId = null; rt.conn = 'wait'; rt.loading = false; this.bySession.delete(client.sessionId);
      this.syncSeat(s);
      // đã quá giờ chờ vào trận: không còn ai giữ chỗ này nữa, hủy để không treo phòng
      if (doubles.wall() >= this.seatDeadline) this.cancelWaiting();
      return;
    }
    // chủ động thoát, hoặc hết quyền vào lại: bỏ trận
    if (this.engine.phase !== 'ended' && !rt.abandoned) this.abandon(s);
  }

  /** Bỏ trận: bot giữ ghế tới hết, người này tính thua và 0 Sao kể cả khi đội thắng (PR 4). */
  private abandon(s: Seat) {
    const rt = this.seats[s];
    if (rt.offSince == null) rt.offSince = doubles.wall();
    rt.abandoned = true;
    rt.abandonPoints = this.engine.score[0] + this.engine.score[1];
    rt.conn = 'gone';
    rt.rejoinAt = null;
    this.emit({ type: 'seat', seat: s, conn: 'gone', rejoinAt: null, drops: rt.drops });
    if (this.engine.pausedSeats.includes(s)) {
      this.botIn(s, 'abandon');
      this.engine.resume(s);
      if (!this.engine.pausedSeats.length) { this.pauseTimer?.clear(); this.pauseTimer = null; this.pauseUntil = null; }
    } else this.botIn(s, 'abandon');
    const c = this.clientOf(s);
    if (c) c.leave(4006);
    this.flush();
  }

  private abandonedSeats(): Seat[] { return SEATS.filter((s) => this.seats[s].abandoned); }

  /** Vắng cộng dồn quá 90 giây thì bỏ trận; cả đội vắng 60 giây thì thua; hai đội cùng vắng thì hủy. */
  private watchAbsence() {
    const e = this.engine;
    if (e.phase === 'waiting' || e.phase === 'ended') return;
    const now = doubles.wall();
    for (const s of SEATS) {
      const rt = this.seats[s];
      if (rt.botFromStart || rt.abandoned || rt.offSince == null) continue;
      if (rt.absentMs + (now - rt.offSince) > doubles.absentS * 1000) this.abandon(s);
    }
    const absent = [0, 1].map((team) => {
      const humans = TEAM_SEATS[team].filter((s) => !this.seats[s].botFromStart);
      return humans.length > 0 && humans.every((s) => this.seats[s].conn !== 'on');
    });
    for (const team of [0, 1] as Side[]) {
      if (!absent[team]) this.teamAbsentSince[team] = null;
      else if (this.teamAbsentSince[team] == null) this.teamAbsentSince[team] = now;
    }
    for (const team of [0, 1] as Side[]) {
      const since = this.teamAbsentSince[team];
      if (since == null || now - since < doubles.teamAbsentS * 1000) continue;
      if (absent[1 - team]) e.cancel();
      else e.forfeit(team, 'Đội bạn rời trận');
      this.flush();
      return;
    }
  }

  // ---------- vòng lặp và phát sự kiện ----------

  private step(dtMs: number) {
    this.engine.advance((dtMs / 1000) * doubles.timeScale);
    this.flush();
    if (this.engine.phase === 'ended') return;
    for (const b of this.bots.values()) b.tick(this.engine);
    this.flush();
  }

  private emit(ev: Record<string, unknown> & { type: string }) {
    const out = { ...ev, seq: ++this.seq };
    this.broadcast(ev.type, out);
  }

  flush() {
    const e = this.engine;
    for (const ev of e.drain()) {
      if (ev.type === 'serve') {
        // trả quyền điều khiển cho người đã về, đúng lúc dựng lượt giao kế tiếp (trước sự kiện serve)
        for (const s of SEATS) if (this.seats[s].returning && this.seats[s].conn === 'on') this.botOut(s);
      }
      for (const b of this.bots.values()) b.onEvent(ev, e.now);
      if (ev.type === 'end') {
        this.emit({ ...ev, abandoned: this.abandonedSeats() });
        this.finish();
      } else this.emit(ev);
    }
    const st = this.state;
    st.phase = e.phase; st.score0 = e.score[0]; st.score1 = e.score[1]; st.servingSide = e.servingSide; st.serverSeat = e.serverSeat; st.now = e.now;
    for (const s of SEATS) {
      const ss = st.seats.get(s);
      if (!ss) continue;
      const p = e.position(s);
      ss.x = p.x; ss.z = p.z;
    }
  }

  private syncSeat(s: Seat) {
    const ss = this.state.seats.get(s), rt = this.seats[s];
    if (!ss) return;
    ss.conn = rt.conn === 'wait' ? 'off' : rt.conn;
    ss.controller = this.engine.controller[s];
    ss.bot = this.engine.controller[s] === 'bot' ? rt.botLevel : '';
  }

  /** Kết quả đã ghi kho (có sau khi ghi xong). */
  recorded: Outcome2 | null = null;
  recording: Promise<Outcome2 | null> | null = null;
  recordCalls = 0;

  private finish() {
    if (this.outcome) return;
    const result = this.engine.result();
    if (!result) return;
    this.pauseTimer?.clear();
    this.outcome = { matchId: this.matchId, kind: this.kind, result, seats: SEATS.map((s) => ({ ...this.seats[s] })) };
    this.onOutcome?.(this.outcome, this);
    if (this.kind !== 'thu') void this.record();
    this.clock.setTimeout(() => this.disconnect(), 10_000);
  }

  /** Ghi kết quả đúng một lần (kho chống ghi trùng theo mã trận khi phải thử lại), rồi gửi result riêng từng người. */
  record(): Promise<Outcome2 | null> {
    if (this.recording || !this.outcome) return this.recording ?? Promise.resolve(null);
    const rec = record2Of(this.outcome, this.roomId, this.engine.rules);
    this.recording = (async () => {
      for (let i = 0; ; i++) {
        try {
          this.recordCalls++;
          const out = await doubles.store.record2(rec);
          this.recorded = out;
          this.resultFor = (s) => resultMessage(out, s);
          for (const s of SEATS) { const r = this.resultFor(s); const c = this.clientOf(s); if (r && c) c.send('result', r); }
          return out;
        } catch (e) {
          if (i >= doubles.retries.length) { console.error(`ghi trận đôi ${rec.id} lỗi`, e); return null; }
          await new Promise((res) => setTimeout(res, doubles.retries[i]));
        }
      }
    })();
    return this.recording;
  }
}

/** Phòng thử trên máy: joinOrCreate, không vé, không ghi gì. Tùy chọn {name, char, bots: 0..3, rules}. */
export class DoublesTestRoom extends DoublesRoom {
  protected specFrom(options: Record<string, unknown>): DoublesSpec {
    const bots = Math.max(0, Math.min(3, Number(options.bots) || 0));
    const rules: Rules = options.rules === 'std' ? 'std' : 'fast';
    const seeded = typeof (options as { seed?: unknown }).seed === 'number' ? (options as { seed: number }).seed : (Math.random() * 2 ** 31) | 0;
    // ghế người thật điền theo thứ tự A1, B1, A2, B2; bot lấp các ghế cuối
    const order: Seat[] = ['A1', 'B1', 'A2', 'B2'];
    const seats: SeatSpec[] = order.map((s, i) => (i >= 4 - bots ? { seat: s, bot: 'mid', name: `BOT ${AI_LEVELS.mid.name}` } : { seat: s, token: `thu-${s}`, name: s }));
    this.maxClients = 4 - bots;
    return { matchId: randomUUID(), kind: 'thu', rules, seats, seed: seeded };
  }

  protected seatFor(_client: Client, options: Record<string, unknown>): Seat {
    const want = isSeat(options.seat) ? options.seat : null;
    const free = (['A1', 'B1', 'A2', 'B2'] as Seat[]).filter((s) => this.seats[s].token && !this.seats[s].sessionId);
    const s = want && free.includes(want) ? want : free[0];
    if (!s) throw new Error('[seat] phòng thử đã đủ người');
    const rt = this.seats[s];
    if (typeof options.name === 'string' && options.name.trim()) { rt.name = options.name.slice(0, 24); this.state.seats.get(s)!.name = rt.name; }
    if (CHARS.has(String(options.char))) { rt.char = String(options.char); this.state.seats.get(s)!.char = rt.char; }
    return s;
  }
}

/** Mở đánh đôi khi PIK_2V2=1; PIK_ENV=production thì luôn tắt. */
export function doublesFromEnv(env: NodeJS.ProcessEnv = process.env): boolean {
  if (env.PIK_2V2 !== '1') return false;
  if ((env.PIK_ENV ?? '').toLowerCase() === 'production') { console.warn('PIK_ENV=production: bỏ qua PIK_2V2=1, đánh đôi vẫn tắt'); return false; }
  return true;
}
