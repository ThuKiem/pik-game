// Phòng Colyseus cho trận 1v1 có máy chủ quyết định (Master Plan 6.2).
// Máy khách gửi: move {x, z, t}, serve {k, aim}, hit {t, kind, aim, rel}, ping {c}.
// Máy chủ phát: welcome, countdown, serve, launch, point, pause, resume, end, reject, pong.
// Máy khách không có tin nhắn nào để tự báo điểm hay kết quả.

import { Room, type Client } from '@colyseus/core';
import { MatchEngine, type EngineEvent, type MatchResult, type Result } from './engine.ts';
import { MatchState, PlayerState } from './schema.ts';
import type { Side } from './shared.js';

/** Số tin nhắn tối đa mỗi giây của một máy khách. Quá thì bỏ. */
export const RATE_LIMIT = 60;
/** Số lần bị từ chối vì gian lận rõ (chạy quá nhanh, đánh ngoài tầm…) trước khi bị mời ra. */
export const CHEAT_LIMIT = 200;

export interface MatchRoomOptions {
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
  private sides = new Map<string, Side>();
  private rate = new Map<string, { win: number; n: number }>();

  onCreate(options: MatchRoomOptions = {}) {
    const rules = options.rules === 'std' ? 'std' : 'fast';
    const seed = config.seed ?? (Math.random() * 2 ** 31) | 0;
    this.engine = new MatchEngine({ rules, seed, level: 'mid' });
    const st = new MatchState();
    st.phase = 'waiting'; st.rules = rules; st.target = this.engine.target;
    st.score0 = 0; st.score1 = 0; st.server = 0; st.winner = -1; st.reason = ''; st.now = 0; st.serveDeadline = 0;
    this.setState(st);
    this.setMetadata({ rules });

    this.onMessage('move', (c, m) => this.input(c, (side) => this.engine.move(side, m ?? {}), 'move'));
    this.onMessage('serve', (c, m) => this.input(c, (side) => this.engine.serve(side, m ?? {}), 'serve'));
    this.onMessage('hit', (c, m) => this.input(c, (side) => this.engine.hit(side, m ?? {}), 'hit'));
    this.onMessage('ping', (c, m) => {
      if (!this.allow(c)) return;
      c.send('pong', { c: typeof m?.c === 'number' ? m.c : 0, t: this.engine.now, scale: config.timeScale, phase: this.engine.phase });
    });
    this.onMessage('*', (c, type) => { if (this.allow(c)) c.send('reject', { type: String(type), reason: 'unknown-message' }); });

    this.setSimulationInterval((dtMs) => this.step(dtMs), 1000 / 60);
  }

  private allow(c: Client): boolean {
    const now = Date.now();
    const r = this.rate.get(c.sessionId) ?? { win: now, n: 0 };
    if (now - r.win >= 1000) { r.win = now; r.n = 0; }
    r.n++;
    this.rate.set(c.sessionId, r);
    if (r.n === RATE_LIMIT + 1) c.send('reject', { type: '*', reason: 'rate-limit' });
    return r.n <= RATE_LIMIT;
  }

  private input(c: Client, f: (side: Side) => Result, type: string) {
    const side = this.sides.get(c.sessionId);
    if (side == null || !this.allow(c)) return;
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

  onJoin(client: Client, options: MatchRoomOptions = {}) {
    const used = new Set(this.sides.values());
    const side: Side = used.has(0) ? 1 : 0;
    this.sides.set(client.sessionId, side);
    const p = new PlayerState();
    p.side = side; p.name = String(options.name ?? '').slice(0, 24) || (side === 0 ? 'Người 1' : 'Người 2');
    p.connected = true; p.isBot = false;
    const pos = this.engine.position(side);
    p.x = pos.x; p.z = pos.z;
    this.state.players.set(client.sessionId, p);
    client.send('welcome', this.welcome(side));
    this.tryStart();
  }

  /** Bắt đầu khi đủ hai người và cả hai đang kết nối (người rớt mạng lúc chờ thì đợi họ vào lại). */
  private tryStart() {
    if (this.engine.phase !== 'waiting' || this.sides.size < 2) return;
    for (const id of this.sides.keys()) if (!this.state.players.get(id)?.connected) return;
    this.lock();
    this.engine.start();
    this.flush();
  }

  /** Thông tin cho người mới vào hoặc vừa vào lại: phía của mình, luật, và sự kiện gần nhất để vẽ lại sân. */
  private welcome(side: Side) {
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
  }

  private emit(ev: EngineEvent) {
    this.broadcast(ev.type, ev);
    if (ev.type === 'end' && !this.result) {
      this.result = this.engine.result();
      if (this.result) this.onResult?.(this.result, this);
      // để máy khách kịp nhận kết quả rồi mới đóng phòng
      this.clock.setTimeout(() => this.disconnect(), 10_000);
    }
  }
}
