// Người chơi tự động cho một ghế trận đôi: chân tay là AutoPlayer của 1v1, chỉ đọc sự kiện công khai của trọng tài đôi.
// Chỉ chạy tới đón bóng khi máy chủ phân công cho ghế mình (sự kiện assign); không thì về giữ nửa sân của mình.
// Dùng cho kiểm thử, mô phỏng và làm phần chân tay của bot trận đôi.

import { AutoPlayer, type Action, type AutoOptions } from './autoplayer.ts';
import { teamOf, type Seat, type Side } from './shared.js';
import type { Event2 } from './doubles-engine.ts';
import type { EngineEvent } from './engine.ts';

export class SeatAuto {
  readonly seat: Seat;
  readonly team: Side;
  readonly auto: AutoPlayer;
  private pending: Extract<Event2, { type: 'launch' }> | null = null;

  /** Xác suất vẫn chạy đi đánh khi bóng được phân công cho đồng đội (giả lập người thật tranh bóng, dùng khi mô phỏng). */
  contest: number;

  constructor(seat: Seat, o: Omit<AutoOptions, 'side'>, contest = 0) {
    this.seat = seat;
    this.contest = contest;
    this.team = teamOf(seat);
    this.auto = new AutoPlayer({ ...o, side: this.team });
  }

  private rngS = 0x9e3779b9;
  private rng() { this.rngS = (Math.imul(this.rngS ^ (this.rngS >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0; return ((this.rngS >>> 0) % 100000) / 100000; }

  get pos() { return this.auto.pos; }

  private launchAs(ev: Extract<Event2, { type: 'launch' }>, by: Side): EngineEvent {
    return { type: 'launch', t: ev.t, seq: ev.shot, by, hits: ev.hits, kind: ev.kind, serve: ev.serve, p: ev.p, v: ev.v, w: ev.w };
  }

  onEvent(ev: Event2, now: number): void {
    const team = this.team, other = (1 - team) as Side;
    if (ev.type === 'serve') {
      this.pending = null;
      const me = ev.pos[this.seat];
      this.auto.lane = Math.sign(me.x) * 1.4;
      const pos: [{ x: number; z: number }, { x: number; z: number }] = team === 0 ? [me, { x: 0, z: 0 }] : [{ x: 0, z: 0 }, me];
      this.auto.onEvent({ type: 'serve', t: ev.t, server: ev.serverSeat === this.seat ? team : other, score: ev.score, serveX: ev.serveX, pos, deadline: ev.deadline, replay: ev.replay }, now);
      return;
    }
    if (ev.type === 'launch') {
      if (ev.team === team) { this.pending = null; this.auto.onEvent(this.launchAs(ev, team), now); }
      else this.pending = ev;
      return;
    }
    if (ev.type === 'assign') {
      const l = this.pending;
      this.pending = null;
      if (!l || l.rallyId !== ev.rallyId) return;
      // của mình: đón bóng như 1v1; của đồng đội: coi như bóng đã đi, về chỗ chờ
      const mine = ev.seat === this.seat || (this.contest > 0 && this.rng() < this.contest);
      this.auto.onEvent(this.launchAs(l, mine ? other : team), now);
      return;
    }
    if (ev.type === 'point' || ev.type === 'pause') {
      this.pending = null;
      this.auto.onEvent({ type: ev.type === 'point' ? 'point' : 'pause', t: ev.t } as EngineEvent, now);
    }
  }

  tick(now: number): Action[] { return this.auto.tick(now); }
}
