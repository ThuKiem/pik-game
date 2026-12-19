// Người chơi tự động: nhận sự kiện của trọng tài, tự chạy tới chỗ đón bóng và gửi ý định như một máy khách thật.
// Dùng trong kiểm thử (hai máy khách giả lập) và làm phần chân tay cho bot lấp chỗ.
// Chỉ đọc sự kiện công khai (serve, launch, point), không nhìn vào bên trong trọng tài.

import { COURT, Trajectory, planContact, sideSign, VOLLEY_STAND, RALLY_DT, pathHits, dodgeSpot, RUN_L4, LUNGE, LUNGE_REC, LUNGE_SLOW, type Side, type Rand } from './shared.js';
import type { EngineEvent } from './engine.ts';

export type Action =
  | { type: 'move'; x: number; z: number; t: number }
  | { type: 'serve'; k: 'giu' | 'tan' | 'bat'; aim: number }
  | { type: 'hit'; t: number; kind: string; aim: number; rel: number | null };

export interface AutoOptions {
  side: Side;
  rand: Rand;
  /** Tốc độ chạy (m/s). */
  maxSp?: number;
  /** Thời gian phản xạ (giây). */
  react?: number;
  /** Xác suất bỏ bóng (để pha bóng có lúc kết thúc). */
  skip?: number;
  /** Chờ bao lâu rồi mới giao (giây). */
  serveDelay?: number;
  /** Số lần báo vị trí mỗi giây. */
  moveHz?: number;
  /** Chọn cú và kiểu giao (bot thay bằng AI của game). */
  chooseShot?: (ctx: { hits: number; P: { x: number; y: number; z: number }; volley: boolean }) => { kind: string; aim: number; rel: number | null };
  chooseServe?: () => { k: 'giu' | 'tan' | 'bat'; aim: number };
}

interface Plan { seq: number; hitAt: number; P?: { x: number; z: number }; kind: string; aim: number; rel: number | null }

export class AutoPlayer {
  readonly side: Side;
  pos = { x: 0, z: 0 };
  private target = { x: 0, z: 0 };
  private plan: Plan | null = null;
  private serveAt: number | null = null;
  private lastT: number | null = null;
  private lastMoveT = -1;
  private live = false;
  private o: Required<Omit<AutoOptions, 'chooseShot' | 'chooseServe'>> & Pick<AutoOptions, 'chooseShot' | 'chooseServe'>;
  /** Số cú đã gửi, số lần bỏ bóng. */
  sent = 0;
  skipped = 0;
  /** x của chỗ về chờ (trận đôi: mỗi người giữ nửa sân của mình). Trận đơn là 0. */
  lane = 0;

  constructor(o: AutoOptions) {
    this.side = o.side;
    this.o = { maxSp: 4.2 * RUN_L4, react: 0.12, skip: 0.12, serveDelay: 0.8, moveHz: 15, ...o };
    const s = sideSign(o.side);
    this.pos = { x: 0, z: s * (COURT.L / 2) };
    this.target = { ...this.pos };
  }

  private home(hits: number) {
    const s = sideSign(this.side);
    return { x: this.lane, z: s * (hits <= 2 ? COURT.L / 2 - 0.8 : COURT.K + 1.5) };
  }

  /** Nhận một sự kiện của trọng tài. now: giờ máy chủ theo đồng hồ của người chơi này. */
  onEvent(ev: EngineEvent, now: number): void {
    const s = sideSign(this.side);
    if (ev.type === 'serve') {
      this.plan = null;
      this.live = false;
      this.pos = { ...ev.pos[this.side] };
      this.target = { ...this.pos };
      this.serveAt = ev.server === this.side ? Math.max(now, ev.t) + this.o.serveDelay : null;
      return;
    }
    if (ev.type === 'launch') {
      this.plan = null;
      this.live = true;
      const tr = new Trajectory(ev.p, ev.v, ev.w);
      const from = Math.max(0, now - ev.t);
      // bóng trúng người là mất pha (10.C.3): chỗ chờ nằm trên đường bóng thì né sang bên tới lúc bóng nảy bên mình
      const dodge = (want: { x: number; z: number }) => {
        const nb = tr.bounces.find((x) => x.p.z * s > 0);
        return dodgeSpot(tr, from, nb ? nb.dt : 4, want);
      };
      if (ev.by === this.side) { this.target = dodge(this.home(ev.hits)); return; }
      if (this.o.rand() < this.o.skip) { this.skipped++; return; }
      const pl = planContact(tr, this.side, ev.hits, this.pos, this.speed(now), this.o.react, from, true, LUNGE);
      if (!pl) { this.target = dodge(this.target); return; }
      // đứng lệch vào trong sân 0,55 m so với bóng (tay cầm vợt với ra), không vào vùng bếp khi vô lê.
      // Bóng bay xiên cắt qua chỗ đứng đó trước lúc chạm vợt thì đứng phía bên kia, hay lệch ngang so với hướng bóng.
      const sx = Math.sign(pl.P.x) || 1;
      let z = pl.P.z;
      if (pl.volley && Math.abs(z) < VOLLEY_STAND) z = s * VOLLEY_STAND;
      const st = tr.at(pl.dt), n = Math.hypot(st.v.x, st.v.z) || 1, qx = -st.v.z / n, qz = st.v.x / n;
      const cands = [{ x: pl.P.x - sx * 0.55, z }, { x: pl.P.x + sx * 0.55, z }, { x: pl.P.x + qx * 0.55, z: z + qz * 0.55 }, { x: pl.P.x - qx * 0.55, z: z - qz * 0.55 }]
        .filter((c) => c.z * s >= (pl.volley ? VOLLEY_STAND : 0.1));
      this.target = cands.find((c) => !pathHits(tr, from, pl.dt - RALLY_DT, c)) || cands[0] || { x: pl.P.x - sx * 0.55, z };
      const pick = this.o.chooseShot ? this.o.chooseShot({ hits: ev.hits, P: pl.P, volley: pl.volley })
        : { kind: (['dink', 'drop', 'drive', 'lob', 'slice'] as const)[Math.floor(this.o.rand() * 5)], aim: (this.o.rand() - 0.5) * 1.2, rel: -0.1 };
      this.plan = { seq: ev.seq, hitAt: ev.t + pl.dt, P: pl.P, ...pick };
      return;
    }
    if (ev.type === 'point' || ev.type === 'pause') { this.plan = null; this.live = false; this.serveAt = null; }
  }

  /** Bước thời gian: chạy tới chỗ cần đứng, tới lúc thì giao hoặc đánh. Trả các ý định cần gửi. */
  /** Tốc độ chạy lúc now: đang hồi phục sau cú lao thì chỉ còn LUNGE_SLOW (L4, cùng giới hạn với người chơi). */
  private speed(now: number): number { return this.o.maxSp * (now < this.recUntil ? LUNGE_SLOW : 1); }
  private recUntil = -1;

  tick(now: number): Action[] {
    const out: Action[] = [];
    const dt = this.lastT == null ? 0 : Math.max(0, now - this.lastT);
    this.lastT = now;
    const dx = this.target.x - this.pos.x, dz = this.target.z - this.pos.z, d = Math.hypot(dx, dz);
    const step = this.speed(now) * dt;
    if (this.live && d > 1e-6) {
      const f = d <= step ? 1 : step / d;
      this.pos = { x: this.pos.x + dx * f, z: this.pos.z + dz * f };
    }
    if (this.live && now - this.lastMoveT >= 1 / this.o.moveHz) {
      this.lastMoveT = now;
      out.push({ type: 'move', x: this.pos.x, z: this.pos.z, t: now });
    }
    if (this.serveAt != null && now >= this.serveAt) {
      this.serveAt = null;
      const sv = this.o.chooseServe ? this.o.chooseServe() : { k: 'giu' as const, aim: 0 };
      out.push({ type: 'serve', ...sv });
    }
    if (this.plan && now >= this.plan.hitAt) {
      const p = this.plan;
      this.plan = null;
      this.sent++;
      // L4: chạm xa hơn tầm thường của trọng tài (REACH 1,6 m) là cú lao: hồi phục, chạy chậm lại
      if (p.P && Math.hypot(p.P.x - this.pos.x, p.P.z - this.pos.z) > 1.6) this.recUntil = now + LUNGE_REC;
      out.push({ type: 'hit', t: p.hitAt, kind: p.kind, aim: p.aim, rel: p.rel });
    }
    return out;
  }
}
