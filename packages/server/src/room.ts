// Phòng Colyseus cho trận 1v1 có máy chủ quyết định (Master Plan 6.2).
// Máy khách gửi: move {x, z, t}, serve {k, aim}, hit {t, kind, aim, rel}, ping {c}.
// Máy chủ phát: welcome, countdown, serve, launch, point, pause, resume, end, reject, pong.
// Máy khách không có tin nhắn nào để tự báo điểm hay kết quả.

import { Room, type Client } from '@colyseus/core';
import { MatchEngine, type EngineEvent, type MatchResult, type Result } from './engine.ts';
import { MatchState, PlayerState } from './schema.ts';
import type { Side } from './shared.js';
import type { BotPlayer } from './bot.ts';

/** Số tin nhắn tối đa mỗi giây (giờ trận) của một máy khách. Quá thì bỏ. */
export const RATE_LIMIT = 60;
/**
 * Số tin tối đa mỗi giây giờ thật. Giới hạn tính theo giờ trận: khi tua đồng hồ trọng tài (chỉ kiểm thử, sản xuất
 * luôn timeScale 1) máy khách tự động gửi move nhanh theo, nên giới hạn nhân theo hệ số tua; không thì phòng bỏ cả
 * lệnh đánh (đo ở đồng hồ tua 6 lần: khoảng 15% hit không tới trọng tài). Giống rateLimit2 của phòng đôi.
 */
export function rateLimit(scale = config.timeScale): number { return Math.round(RATE_LIMIT * Math.max(1, scale)); }
/** Lệnh quan trọng: bị bỏ vì vượt giới hạn thì báo riêng (mỗi loại tối đa một lần mỗi giây). */
export const RATE_TOLD = new Set(['hit', 'serve']);
/** Số lần bị từ chối vì gian lận rõ (chạy quá nhanh, đánh ngoài tầm…) trước khi bị mời ra. */
export const CHEAT_LIMIT = 200;

export interface MatchRoomOptions {
  wait3d?: boolean;
  rules?: 'std' | 'fast';
  /** Hạt giống của trọng tài (chỉ máy chủ đặt, ví dụ khi kiểm thử). */
  seed?: number;
  /** Tên hiện trong phòng. */
  name?: string;
}

/** Cấu hình của máy chủ, không lấy từ máy khách. */
export const config = {
  /** Thời gian chờ người rớt mạng vào lại (giây). */
  reconnectSeconds: Number(process.env.PIK_RECONNECT_S || 30),
  /** Hệ số tua nhanh đồng hồ trọng tài, chỉ dùng khi kiểm thử. */
  timeScale: Number(process.env.PIK_TIME_SCALE || 1),
  /** Hạt giống cố định cho trọng tài (để trống: ngẫu nhiên). */
  seed: process.env.PIK_SEED ? Number(process.env.PIK_SEED) : undefined as number | undefined,
};

// Chỉ tính những lỗi mà máy khách thật không gửi (máy khách tự giới hạn tốc độ chạy và kiểm dữ liệu).
const CHEAT = new Set(['too-fast', 'bad-input']);

export class MatchRoom extends Room<{ state: MatchState }> {
  maxClients = 2;
  patchRate = 1000 / 15;
  engine!: MatchEngine;
  /** Kết quả khi hết trận. Giai đoạn sau gửi lên Supabase (record-match-result). */
  result: MatchResult | null = null;
  /** Gọi khi hết trận (giai đoạn sau: ghi MMR, Sao). */
  onResult?: (r: MatchResult, room: MatchRoom) => void;
  /** Bot lấp chỗ (chỉ phòng xếp hạng đặt). Bot giữ một phía sân, không có máy khách. */
  bot: BotPlayer | null = null;
  protected sides = new Map<string, Side>();
  private loading = new Set<string>();
  private rate = new Map<string, { win: number; n: number; told?: Set<string> }>();

  onCreate(options: MatchRoomOptions = {}) {
    const rules = options.rules === 'std' ? 'std' : 'fast';
    const seed = config.seed ?? (Math.random() * 2 ** 31) | 0;
    this.engine = new MatchEngine({ rules, seed, level: 'mid' });
    const st = new MatchState();
    st.phase = 'waiting'; st.rules = rules; st.target = this.engine.target;
    st.score0 = 0; st.score1 = 0; st.server = 0; st.winner = -1; st.reason = ''; st.now = 0; st.serveDeadline = 0;
    this.setState(st);
    this.setMetadata({ rules });

    this.onMessage('ready3d', (c) => {
      if (this.loading.delete(c.sessionId)) this.tryStart();
    });
    this.onMessage('move', (c, m) => this.input(c, (side) => this.engine.move(side, m ?? {}), 'move', m));
    this.onMessage('serve', (c, m) => this.input(c, (side) => this.engine.serve(side, m ?? {}), 'serve', m));
    this.onMessage('hit', (c, m) => this.input(c, (side) => this.engine.hit(side, m ?? {}), 'hit', m));
    this.onMessage('ping', (c, m) => {
      if (!this.allow(c)) return;
      c.send('pong', { c: typeof m?.c === 'number' ? m.c : 0, t: this.engine.now, scale: config.timeScale, phase: this.engine.phase });
    });
    this.onMessage('*', (c, type) => { if (this.allow(c)) c.send('reject', { type: String(type), reason: 'unknown-message' }); });

    this.setSimulationInterval((dtMs) => this.step(dtMs), 1000 / 60);
  }

  /**
   * Đếm tin của máy khách trong cửa sổ 1 giây. Vượt giới hạn: bỏ tin, gửi một `reject {type:'*'}` cho cả cửa sổ,
   * và với hit/serve thêm một `reject {type, reason:'rate-limit', t}` cho lệnh đầu tiên bị bỏ của mỗi loại, để máy
   * khách biết cú đánh không tới trọng tài. Tối đa 3 tin phản hồi mỗi giây dù máy khách gửi dồn bao nhiêu.
   */
  private allow(c: Client, type?: string, m?: { t?: unknown }): boolean {
    const now = Date.now();
    const r = this.rate.get(c.sessionId) ?? { win: now, n: 0 };
    if (now - r.win >= 1000) { r.win = now; r.n = 0; r.told = undefined; }
    r.n++;
    this.rate.set(c.sessionId, r);
    const lim = rateLimit();
    if (r.n <= lim) return true;
    if (r.n === lim + 1) c.send('reject', { type: '*', reason: 'rate-limit' });
    if (type && RATE_TOLD.has(type) && !r.told?.has(type)) {
      (r.told ??= new Set()).add(type);
      c.send('reject', { type, reason: 'rate-limit', ...(typeof m?.t === 'number' ? { t: m.t } : {}) });
    }
    return false;
  }

  private input(c: Client, f: (side: Side) => Result, type: string, m?: { t?: unknown }) {
    const side = this.sides.get(c.sessionId);
    if (side == null || !this.allow(c, type, m)) return;
    const r = f(side);
    if (!r.ok) {
      if (r.reason !== 'locked') c.send('reject', { type, reason: r.reason });
      if (CHEAT.has(r.reason) && this.engine.rejectCount(side) > CHEAT_LIMIT) {
        this.engine.forfeit(side, 'Gian lận');
        this.flush();
        c.leave(4003);
      }
    }
    if (type !== 'move') this.flush();
  }

  /** Phía sân cho người mới vào (phòng xếp hạng đổi thành phía đã giữ chỗ). */
  protected sideFor(_client: Client, _options: MatchRoomOptions): Side {
    const used = new Set(this.sides.values());
    if (this.bot) used.add(this.bot.side);
    return used.has(0) ? 1 : 0;
  }

  onJoin(client: Client, options: MatchRoomOptions = {}) {
    const side = this.sideFor(client, options);
    this.sides.set(client.sessionId, side);
    const p = new PlayerState();
    p.side = side; p.name = String(options.name ?? '').slice(0, 24) || (side === 0 ? 'Người 1' : 'Người 2');
    p.connected = true; p.isBot = false;
    const pos = this.engine.position(side);
    p.x = pos.x; p.z = pos.z;
    this.state.players.set(client.sessionId, p);
    if (options.wait3d === true) {
      const id = client.sessionId;
      this.loading.add(id);
      this.clock.setTimeout(() => {
        if (this.engine.phase !== 'waiting' || !this.loading.has(id)) return;
        this.broadcast('cancel', { reason: 'Quá thời gian tải sân' });
        this.disconnect(4004);
      }, 45_000);
    }
    client.send('welcome', this.welcome(side));
    this.tryStart();
  }

  /** Bắt đầu khi đủ hai người và cả hai đang kết nối (người rớt mạng lúc chờ thì đợi họ vào lại). */
  protected tryStart() {
    if (this.loading.size || this.engine.phase !== 'waiting' || this.sides.size + (this.bot ? 1 : 0) < 2) return;
    for (const id of this.sides.keys()) if (!this.state.players.get(id)?.connected) return;
    this.lock();
    this.engine.start();
    this.flush();
  }

  /** Thông tin cho người mới vào hoặc vừa vào lại: phía của mình, luật, và sự kiện gần nhất để vẽ lại sân. */
  protected welcome(side: Side) {
    const e = this.engine;
    return { side, rules: e.rules, target: e.target, now: e.now, scale: config.timeScale, phase: e.phase, score: [...e.score], server: e.server, lastServe: e.lastServe, lastLaunch: e.lastLaunch, reconnectSeconds: config.reconnectSeconds };
  }

  async onDrop(client: Client) {
    const side = this.sides.get(client.sessionId);
    if (side == null || this.engine.phase === 'ended') return;
    const p = this.state.players.get(client.sessionId);
    if (p) p.connected = false;
    this.engine.pause(side);
    this.flush();
    try { await this.allowReconnection(client, config.reconnectSeconds); } catch { /* hết hạn: onLeave xử */ }
  }

  onReconnect(client: Client) {
    const side = this.sides.get(client.sessionId);
    if (side == null) return;
    const p = this.state.players.get(client.sessionId);
    if (p) p.connected = true;
    this.engine.resume(side);
    client.send('welcome', this.welcome(side));
    // trận đã kết thúc khi mình còn mất mạng (ví dụ đối thủ rời phòng): gửi lại kết quả
    if (this.engine.phase === 'ended' && this.engine.lastEnd) client.send('end', this.engine.lastEnd);
    this.flush();
    this.tryStart();
  }

  onLeave(client: Client) {
    const side = this.sides.get(client.sessionId);
    const p = this.state.players.get(client.sessionId);
    if (p) p.connected = false;
    this.rate.delete(client.sessionId);
    if (side == null) return;
    if (this.engine.phase === 'waiting') {
      // trận chưa bắt đầu: không ai thắng, không có kết quả; trả chỗ cho người khác vào
      this.loading.delete(client.sessionId);
      this.sides.delete(client.sessionId);
      this.state.players.delete(client.sessionId);
      return;
    }
    if (this.engine.phase !== 'ended') {
      this.engine.forfeit(side, 'Đối thủ rời trận');
      this.flush();
    }
  }

  private step(dtMs: number) {
    this.engine.advance((dtMs / 1000) * config.timeScale);
    this.flush();
    if (this.bot && this.engine.phase !== 'ended') {
      this.bot.tick(this.engine, this.engine.position((1 - this.bot.side) as Side));
      this.flush();
    }
  }

  /** Phát sự kiện mới và cập nhật trạng thái đồng bộ. */
  flush() {
    const e = this.engine;
    for (const ev of e.drain()) this.emit(ev);
    const st = this.state;
    st.phase = e.phase; st.score0 = e.score[0]; st.score1 = e.score[1]; st.server = e.server;
    st.winner = e.winner; st.reason = e.endReason; st.now = e.now; st.serveDeadline = e.serveDeadline;
    for (const [id, side] of this.sides) {
      const p = st.players.get(id);
      if (!p) continue;
      const pos = e.position(side);
      p.x = pos.x; p.z = pos.z;
    }
    const bp = this.bot && st.players.get(BOT_ID);
    if (bp && this.bot) { const pos = e.position(this.bot.side); bp.x = pos.x; bp.z = pos.z; }
  }

  private emit(ev: EngineEvent) {
    this.bot?.onEvent(ev, this.engine.now);
    this.broadcast(ev.type, ev);
    if (ev.type === 'end' && !this.result) {
      this.result = this.engine.result();
      if (this.result) this.finish(this.result);
      // để máy khách kịp nhận kết quả rồi mới đóng phòng
      this.clock.setTimeout(() => this.disconnect(), 10_000);
    }
  }

  /** Gọi đúng một lần khi hết trận (phòng xếp hạng ghi kết quả và MMR ở đây). */
  protected finish(r: MatchResult) {
    this.onResult?.(r, this);
  }
}

/** Khóa của bot trong state.players (không trùng sessionId của máy khách). */
export const BOT_ID = 'bot';
