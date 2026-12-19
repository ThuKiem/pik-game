// Trọng tài trận 1v1 chạy trên máy chủ: quyết định lượt giao, mọi pha bóng, tỷ số và kết quả.
// Không phụ thuộc Colyseus: phòng (room.ts) chỉ chuyển tin nhắn vào đây và phát sự kiện ra.
// Đồng hồ là thời gian mô phỏng (giây), chỉ chạy khi phòng gọi advance(); tạm dừng thì đứng yên.
//
// Máy khách chỉ gửi ý định: di chuyển (move), giao (serve) và cú đánh (hit, kèm thời điểm chạm).
// Máy chủ lùi lại đúng thời điểm đó (tối đa REWIND giây), xét bóng có trong tầm vợt, luật 2 nảy, lỗi vùng bếp,
// rồi tính đường bay bằng packages/shared và phát sự kiện launch. Mọi lần nảy, bóng ra ngoài, chạm lưới
// đều do máy chủ tự mô phỏng và chốt.

import {
  COURT, scorePoint, humanShot, gradeRelease, serveSpots, serveContact, sideSign, callBounce, farOut, touchesKitchen, MOMENTUM_WINDOW, bodyCross, BODY_GRACE, BODY_TOL, RALLY_DT,
  Trajectory, SHOT_KINDS, type Rules, type Side, type Vec3, type AiLevel, type Intent, type BounceCall, type Rand,
  CLR_DEFAULT, type ClrMode, RUN_L4, LUNGE,
} from './shared.js';

/** Lùi thời gian tối đa khi xét cú đánh (giây). Master Plan 6.2: khoảng 200 ms. */
export const REWIND = 0.2;
/** Cho phép đồng hồ máy khách nhanh hơn máy chủ một chút (giây). */
export const FUTURE_SLACK = 0.05;
/** Tầm với thường: khoảng cách ngang lớn nhất giữa người và bóng lúc chạm (m). Xa hơn, tới REACH + LUNGE, là cú lao (L4). */
export const REACH = 1.6;
/** Bóng cao hơn mức này thì không với tới (m). */
export const REACH_Y = 2.6;
/** Tốc độ chạy lớn nhất máy chủ chấp nhận (m/s). Nhân vật v77 chạy 3,9 m/s; L4 tăng 10% (RUN_L4) nên trần cũng tăng 10%. */
export const MAX_SPEED = 5 * RUN_L4;
/** Sai số cho mỗi lần di chuyển (m), bù rung mạng. */
export const MOVE_SLACK = 0.25;
/** Thời gian giữ lịch sử vị trí (giây). */
const HISTORY = 1.5;

/** Ý định cú đánh của từng loại cú (SHOTINT trong game). */
const SHOT_INTENT: Record<string, Intent> = { dink: 'giu', drop: 'giu', drive: 'tan', smash: 'tan', lob: 'bat', short: 'bat', slice: 'bat' };

export type Phase = 'waiting' | 'countdown' | 'serve' | 'rally' | 'point' | 'paused' | 'ended';

export interface EngineOptions {
  /** Luật tính điểm. Đấu hạng dùng 'fast' (Master Plan). */
  rules?: Rules;
  /** Điểm thắng (11). */
  target?: number;
  /** Mức tính cú hỏng của người chơi (MISS_RATE). Trận online: 'mid'. */
  level?: AiLevel;
  /** Hạt giống số ngẫu nhiên của máy chủ (độ tản, cú hỏng). */
  seed?: number;
  /** Cấu hình độ cao vượt lưới tối thiểu (shotClr, thử A/B/C). Không có thì CLR_DEFAULT. */
  clrMode?: ClrMode;
  /** Nghỉ giữa hai pha (giây), như pointWait của game. */
  pointWait?: number;
  /** Luật 10 giây giao bóng. */
  serveLimit?: number;
  /** Đếm ngược trước pha đầu tiên (giây). */
  startDelay?: number;
  /** Ai giao trước. */
  firstServer?: Side;
}

export interface Pos { x: number; z: number }

export type EngineEvent =
  | { type: 'countdown'; t: number; until: number }
  | { type: 'serve'; t: number; server: Side; score: [number, number]; serveX: number; pos: [Pos, Pos]; deadline: number; replay: boolean }
  | { type: 'launch'; t: number; seq: number; by: Side; hits: number; kind: string; serve: boolean; p: Vec3; v: Vec3; w: number }
  | { type: 'point'; t: number; winner: Side; reason: string; kind: string; score: [number, number]; server: Side; finished: boolean; gamePoint: boolean; hits: number }
  | { type: 'pause'; t: number; side: Side }
  | { type: 'resume'; t: number; replay: boolean }
  | { type: 'end'; t: number; winner: Side; score: [number, number]; reason: string; forfeit: boolean };

export type Reject =
  | 'not-started' | 'not-rally' | 'not-your-turn' | 'not-server' | 'bad-input' | 'future' | 'stale' | 'too-early' | 'too-late'
  | 'ball-not-your-side' | 'out-of-reach' | 'locked' | 'too-fast' | 'ended';

export type Result = { ok: true } | { ok: false; reason: Reject };

export interface HitInput {
  /** Thời điểm chạm bóng theo đồng hồ máy chủ (giây). */
  t: number;
  /** Loại cú: dink, drop, drive, lob, smash, short, slice. */
  kind: string;
  /** Hướng ngắm -1..1. */
  aim?: number;
  /** Lúc thả nút trừ lúc chạm (giây, âm là thả trước). null: còn giữ nút lúc chạm. */
  rel?: number | null;
}

export interface ServeInput { k: string; aim?: number }

export interface PointLog { t: number; winner: Side; reason: string; kind: string; score: [number, number]; server: Side; hits: number }

export interface MatchResult {
  winner: Side;
  score: [number, number];
  rules: Rules;
  target: number;
  reason: string;
  forfeit: boolean;
  /** Thời lượng mô phỏng (giây), không tính lúc tạm dừng. */
  duration: number;
  points: PointLog[];
  /** Số cú đánh hợp lệ của mỗi bên (kể cả giao). */
  hits: [number, number];
  /** Số cú đánh trả hợp lệ của mỗi bên (không tính giao): điều kiện "có đánh bóng thật" khi thưởng Sao. */
  strokes: [number, number];
  /** Số lần máy chủ từ chối ý định của mỗi bên, theo lý do. */
  rejects: [Record<string, number>, Record<string, number>];
}

/** mulberry32: số ngẫu nhiên có hạt giống, chạy giống nhau trên mọi máy. */
export function seededRand(seed: number): Rand {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

interface Ball {
  tr: Trajectory;
  t0: number;
  by: Side;
  hits: number;
  seq: number;
  kind: string;
  /** Số lần nảy đã xét. */
  judged: number;
  /** Số bước đường bay đã xét bóng bay quá xa. */
  farChecked: number;
  /** Đã xét trúng người tới bước này của đường bay. */
  bodyChecked: number;
  /** Lần bóng chạm thân người đã chốt (xét tới now - REWIND), tách khỏi kết quả nảy/ra ngoài đang chờ. */
  body: { at: number; who: Side } | null;
  /** Lần nảy (hoặc bóng ra xa) kết thúc pha, chờ REWIND giây mới chốt vì cú đánh tới muộn vẫn có thể chặn trước. */
  pending: { at: number; call: BounceCall } | null;
}

export class MatchEngine {
  readonly rules: Rules;
  readonly target: number;
  readonly level: AiLevel;
  readonly pointWait: number;
  readonly serveLimit: number;
  readonly startDelay: number;
  private rand: Rand;
  /** Nguồn ngẫu nhiên riêng cho độ cao vượt lưới: đổi cấu hình không làm lệch chuỗi rand của trận. */
  private clrRand: Rand;
  private clrMode: ClrMode;
  now = 0;
  phase: Phase = 'waiting';
  private phaseT = 0;
  score: [number, number] = [0, 0];
  server: Side;
  serveX = 1;
  serveDeadline = 0;
  winner: Side | -1 = -1;
  endReason = '';
  private finished = false;
  private forfeited = false;
  private ball: Ball | null = null;
  private seq = 0;
  private pos: [Pos, Pos] = [{ x: 0, z: COURT.L / 2 }, { x: 0, z: -COURT.L / 2 }];
  private hist: [{ t: number; x: number; z: number }[], { t: number; x: number; z: number }[]] = [[], []];
  /** Lúc vô lê gần nhất của mỗi bên trong pha đang chơi (đà sau vô lê, 11.A.2); -1 là không có. */
  private volleyAt: [number, number] = [-1, -1];
  /** Kết quả pha đang giữ chờ xét đà sau vô lê của bên thắng (11.A.2 tính cả khi bóng đã chết). */
  private hold: { w: Side; reason: string; hits: number; at: number; until: number } | null = null;
  private paused = new Set<Side>();
  private replayUsed = false;
  private beforePause: Phase = 'waiting';
  private startT = 0;
  private events: EngineEvent[] = [];
  private points: PointLog[] = [];
  private hitCount: [number, number] = [0, 0];
  private strokeCount: [number, number] = [0, 0];
  private rejects: [Record<string, number>, Record<string, number>] = [{}, {}];
  /** Sự kiện serve và launch gần nhất, để gửi lại cho người vào lại. */
  lastServe: EngineEvent | null = null;
  lastLaunch: EngineEvent | null = null;
  /** Sự kiện end, để gửi lại cho người vào lại sau khi trận đã kết thúc. */
  lastEnd: EngineEvent | null = null;

  constructor(o: EngineOptions = {}) {
    this.rules = o.rules === 'std' ? 'std' : 'fast';
    this.target = o.target ?? 11;
    this.level = o.level ?? 'mid';
    this.pointWait = o.pointWait ?? 1.7;
    this.serveLimit = o.serveLimit ?? 10;
    this.startDelay = o.startDelay ?? 3;
    this.server = o.firstServer ?? 0;
    this.rand = seededRand(o.seed ?? 1);
    this.clrRand = seededRand(((o.seed ?? 1) ^ 0x5bd1e995) >>> 0);
    this.clrMode = o.clrMode ?? CLR_DEFAULT;
  }

  /** Lấy các sự kiện mới (phòng phát cho mọi máy khách). */
  drain(): EngineEvent[] {
    const e = this.events;
    this.events = [];
    return e;
  }

  position(side: Side): Pos { return { ...this.pos[side] }; }

  /** Bắt đầu trận khi đủ hai người. */
  start(): void {
    if (this.phase !== 'waiting') return;
    this.startT = this.now;
    this.setPhase('countdown');
    this.events.push({ type: 'countdown', t: this.now, until: this.now + this.startDelay });
  }

  private setPhase(p: Phase) { this.phase = p; this.phaseT = this.now; }

  private setupServe(replay = false) {
    this.hold = null;
    this.volleyAt = [-1, -1];
    this.replayUsed = replay;
    this.ball = null;
    const sp = serveSpots(this.server, this.score[this.server]);
    this.serveX = sp.serveX;
    const recv = (1 - this.server) as Side;
    this.place(this.server, { x: sp.serverPos.x, z: sp.serverPos.z });
    this.place(recv, { x: sp.receiverPos.x, z: sp.receiverPos.z });
    this.setPhase('serve');
    this.serveDeadline = this.now + this.serveLimit;
    const ev: EngineEvent = { type: 'serve', t: this.now, server: this.server, score: [this.score[0], this.score[1]], serveX: this.serveX, pos: [this.position(0), this.position(1)], deadline: this.serveDeadline, replay };
    this.lastServe = ev;
    this.lastLaunch = null;
    this.events.push(ev);
  }

  private place(side: Side, p: Pos) {
    this.pos[side] = { x: p.x, z: p.z };
    this.hist[side] = [{ t: this.now, x: p.x, z: p.z }];
  }

  /** Cho thời gian trôi dt giây. */
  advance(dt: number): void {
    if (!(dt > 0) || this.phase === 'paused' || this.phase === 'ended' || this.phase === 'waiting') return;
    this.now += dt;
    if (this.phase === 'countdown') { if (this.now >= this.phaseT + this.startDelay) this.setupServe(); return; }
    if (this.phase === 'serve') {
      if (this.now >= this.serveDeadline) this.award((1 - this.server) as Side, 'Quá 10 giây chưa giao', 0, this.serveDeadline);
      return;
    }
    if (this.phase === 'rally') {
      // hết khoảng đà (cộng REWIND cho vị trí báo trễ) mà không chạm bếp: chốt kết quả đang giữ
      if (this.hold) { if (this.now >= this.hold.until + REWIND) { const h = this.hold; this.hold = null; this.award(h.w, h.reason, h.hits, h.at, true); } return; }
      this.judgeFlight(); return;
    }
    if (this.phase === 'point' && this.now >= this.phaseT + this.pointWait) {
      if (this.finished) this.end(this.winner as Side, 'Hết trận', false);
      else this.setupServe();
    }
  }

  /** Mô phỏng đường bay tới hiện tại, xét từng lần nảy theo đúng luật của game. */
  private judgeFlight() {
    const b = this.ball;
    if (!b) return;
    const el = this.now - b.t0;
    b.tr.extend(el);
    if (!b.pending) {
      const recvSide = (1 - b.by) as Side;
      for (; b.judged < b.tr.bounces.length && !b.pending; b.judged++) {
        const bo = b.tr.bounces[b.judged];
        if (bo.dt > el + 1e-9) break;
        const prev = b.tr.bounces.slice(0, b.judged).filter((x) => sideSign(recvSide) * x.p.z > 0).length;
        const st = b.tr.at(bo.dt);
        const call = callBounce(bo.p, b.by, prev, b.hits, !!st.netted, this.serveX);
        if (call) b.pending = { at: b.t0 + bo.dt, call };
      }
      for (; !b.pending && b.farChecked <= b.tr.steps && b.farChecked * (1 / 120) <= el; b.farChecked++) {
        const st = b.tr.states[b.farChecked];
        if (farOut(st.p)) {
          const bounced = b.tr.bounces.some((x) => x.dt <= b.farChecked / 120 + 1e-9);
          b.pending = { at: b.t0 + b.farChecked / 120, call: { winner: bounced ? b.by : recvSide, reason: 'Ra ngoài' } };
        }
      }
      if (!b.pending && el > 15) b.pending = { at: this.now, call: { winner: b.by, reason: 'Bóng nảy 2 lần' } };
    }
    // trúng người xét sau REWIND giây, khi vị trí người chơi lúc đó đã báo đủ; chờ thêm BODY_TOL cho cú vợt chặn trước thân
    this.scanBody(this.now - REWIND);
    if (b.body && (!b.pending || b.body.at < b.pending.at)) {
      if (this.now >= b.body.at + REWIND + BODY_TOL) this.award((1 - b.body.who) as Side, 'Trúng người', b.hits, b.body.at);
    } else if (b.pending && this.now >= b.pending.at + REWIND) this.award(b.pending.call.winner, b.pending.call.reason, b.hits, b.pending.at);
  }

  /**
   * Bóng trúng người (10.C.3) tới thời điểm upTo (giờ máy chủ): xét từng bước đường bay với vị trí người lúc đó.
   * Trúng trước khi bóng chết (trước kết quả đang chờ) thì thay kết quả: bên kia được điểm.
   * Người vừa đánh không tính trong BODY_GRACE giây đầu (bóng vừa rời vợt cạnh thân).
   */
  private scanBody(upTo: number) {
    const b = this.ball;
    if (!b || b.body) return;
    const r = this.findBody(b, upTo);
    if (r.hit) b.body = r.hit;
    b.bodyChecked = r.next;
  }

  /**
   * Tìm lần bóng chạm thân đầu tiên từ bước b.bodyChecked tới upTo (không quá lúc bóng chết theo kết quả đang chờ),
   * theo lịch sử vị trí hiện có. Không ghi gì vào bóng: cú đánh bị từ chối không được làm đổi phán quyết về sau.
   */
  private findBody(b: Ball, upTo: number): { hit: { at: number; who: Side } | null; next: number } {
    const lim = Math.min(upTo, b.pending ? b.pending.at : Infinity) - b.t0;
    b.tr.extend(lim);
    let i = b.bodyChecked;
    for (; i < b.tr.steps && (i + 1) * RALLY_DT <= lim + 1e-9; i++) {
      const a = b.tr.states[i].p, c = b.tr.states[i + 1].p;
      let best = -1, who: Side | null = null;
      for (const q of [0, 1] as Side[]) {
        if (q === b.by && (i + 1) * RALLY_DT <= BODY_GRACE) continue;
        const f = bodyCross(a, c, this.posAt(q, b.t0 + (i + 1) * RALLY_DT));
        if (f >= 0 && (best < 0 || f < best)) { best = f; who = q; }
      }
      if (best >= 0 && who !== null) {
        const at = b.t0 + (i + best) * RALLY_DT;
        if (!b.pending || at < b.pending.at) return { hit: { at, who }, next: i + 1 };
      }
    }
    return { hit: null, next: i };
  }

  /** Lúc bóng chết: lần nảy/ra ngoài đang chờ hoặc lần trúng người đã chốt, cái nào sớm hơn. */
  private deadAt(b: Ball): number {
    return Math.min(b.pending ? b.pending.at : Infinity, b.body ? b.body.at : Infinity);
  }


  private award(w: Side, reason: string, hits: number, at: number, final = false) {
    // bên thắng có người vừa vô lê còn trong khoảng đà: giữ kết quả, chưa ghi điểm (chỉ ghi một lần)
    const va = this.volleyAt[w];
    if (!final && reason !== 'Đà vào vùng bếp') {
      // người vô lê của bên thắng đã chạm bếp trong khoảng đà (kể cả lúc chờ xác nhận bóng chết): bên kia được điểm
      const tt = this.momentumTouch(w);
      if (tt >= 0) { this.award((1 - w) as Side, 'Đà vào vùng bếp', hits, tt, true); return; }
    }
    if (!final && reason !== 'Đà vào vùng bếp' && va >= 0 && at - va <= MOMENTUM_WINDOW) {
      this.hold = { w, reason, hits, at, until: va + MOMENTUM_WINDOW };
      this.ball = null;
      return;
    }
    this.hold = null;
    this.volleyAt = [-1, -1];
    const r = scorePoint({ rules: this.rules, target: this.target, score: this.score, server: this.server, doubles: null }, w, () => null);
    this.score = r.score;
    this.server = r.server;
    this.ball = null;
    this.finished = r.finished;
    if (r.finished) this.winner = w;
    const log: PointLog = { t: at, winner: w, reason, kind: r.kind, score: [r.score[0], r.score[1]], server: r.server, hits };
    this.points.push(log);
    this.setPhase('point');
    this.events.push({ type: 'point', t: this.now, winner: w, reason, kind: r.kind, score: [r.score[0], r.score[1]], server: r.server, finished: r.finished, gamePoint: r.gamePoint, hits });
  }

  private reject(side: Side, reason: Reject): Result {
    this.rejects[side][reason] = (this.rejects[side][reason] || 0) + 1;
    return { ok: false, reason };
  }

  /**
   * Lần đầu chân người vô lê của side chạm bếp trong khoảng đà, theo lịch sử vị trí đã báo (giữ HISTORY giây), hoặc -1.
   * Dùng khi xác nhận bóng chết: lần chạm trong lúc chờ REWIND (lệnh di chuyển tới sau lúc bóng chết) vẫn được tính,
   * kể cả khi đã lùi ra ngay sau đó.
   */
  private momentumTouch(side: Side): number {
    const va = this.volleyAt[side];
    if (va < 0) return -1;
    for (const p of this.hist[side]) if (p.t >= va && p.t - va <= MOMENTUM_WINDOW && touchesKitchen(p.z)) return p.t;
    return -1;
  }

  /** Vị trí của side tại thời điểm t (nội suy lịch sử). */
  posAt(side: Side, t: number): Pos {
    const h = this.hist[side];
    if (!h.length || t >= h[h.length - 1].t) return { ...this.pos[side] };
    for (let i = h.length - 1; i > 0; i--) {
      const a = h[i - 1], b = h[i];
      if (t >= a.t) {
        const f = b.t > a.t ? (t - a.t) / (b.t - a.t) : 1;
        return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f };
      }
    }
    return { x: h[0].x, z: h[0].z };
  }

  /** Người chơi báo vị trí mới. Máy chủ chặn chạy quá nhanh và chạy sang sân bên kia. */
  move(side: Side, m: { x: unknown; z: unknown; t?: unknown }): Result {
    if (this.phase === 'ended') return this.reject(side, 'ended');
    if (!num(m?.x) || !num(m?.z)) return this.reject(side, 'bad-input');
    if (this.phase !== 'rally' && this.phase !== 'point') return { ok: false, reason: 'locked' };
    const s = sideSign(side), { W, L } = COURT;
    let x = clamp(m.x, -W / 2 - 3, W / 2 + 3);
    let z = s * clamp(m.z * s, 0.1, L / 2 + 3);
    const cur = this.pos[side];
    const h = this.hist[side];
    const last = h[h.length - 1];
    // thời điểm máy khách đứng ở đó: tin trong khoảng REWIND giây gần nhất, không lùi trước lần báo trước
    const t0 = last ? last.t : this.now - REWIND;
    const ts = num(m.t) ? clamp(m.t, Math.max(t0, this.now - REWIND), this.now) : this.now;
    const dt = Math.max(0, ts - t0);
    const maxD = MAX_SPEED * dt + MOVE_SLACK;
    const d = Math.hypot(x - cur.x, z - cur.z);
    let res: Result = { ok: true };
    if (d > maxD) {
      x = cur.x + (x - cur.x) * (maxD / d);
      z = cur.z + (z - cur.z) * (maxD / d);
      res = this.reject(side, 'too-fast');
    }
    this.pos[side] = { x, z };
    if (last && last.t === ts) h[h.length - 1] = { t: ts, x, z };
    else h.push({ t: ts, x, z });
    while (h.length > 2 && h[1].t < this.now - HISTORY) h.shift();
    // đà sau vô lê (USA Pickleball 2026, 11.A.2): trong MOMENTUM_WINDOW giây sau cú vô lê, chân chạm vùng bếp là lỗi
    const va = this.volleyAt[side], b = this.ball, held = this.hold && this.hold.w === side ? this.hold : null;
    const live = this.phase === 'rally' && ((b && ts < this.deadAt(b)) || held);
    if (va >= 0 && live && ts >= va && ts - va <= MOMENTUM_WINDOW && touchesKitchen(z)) {
      const hits = b ? b.hits : held!.hits;
      this.hold = null;
      this.award((1 - side) as Side, 'Đà vào vùng bếp', hits, ts);
    }
    return res;
  }

  /** Người giao bấm giao. k: giu (giao sâu), tan (giao mạnh), bat (giao góc). */
  serve(side: Side, m: ServeInput): Result {
    if (this.phase === 'ended') return this.reject(side, 'ended');
    if (this.phase !== 'serve') return this.reject(side, this.phase === 'waiting' || this.phase === 'countdown' ? 'not-started' : 'not-rally');
    if (side !== this.server) return this.reject(side, 'not-server');
    const k = m?.k;
    if (k !== 'giu' && k !== 'tan' && k !== 'bat') return this.reject(side, 'bad-input');
    const aim = num(m.aim) ? clamp(m.aim, -1, 1) : 0;
    const F = serveContact(side, this.score[side]);
    const shot = humanShot({ serve: true, intent: k, aim, F, side, serveX: this.serveX, level: this.level, rand: this.rand, clrRand: this.clrRand, clrMode: this.clrMode });
    // vị trí lúc giao là mốc mới cho kiểm tốc độ chạy (đứng chờ lâu không được tính thành quãng chạy)
    this.place(0, this.pos[0]);
    this.place(1, this.pos[1]);
    this.setPhase('rally');
    this.launch(side, 1, 'serve', true, F, shot.v, shot.w, this.now);
    return { ok: true };
  }

  private launch(by: Side, hits: number, kind: string, serve: boolean, p: Vec3, v: Vec3, w: number, t0: number) {
    const seq = ++this.seq;
    this.hitCount[by]++;
    if (!serve) this.strokeCount[by]++;
    this.ball = { tr: new Trajectory(p, v, w), t0, by, hits, seq, kind, judged: 0, farChecked: 0, bodyChecked: 0, body: null, pending: null };
    const ev: EngineEvent = { type: 'launch', t: t0, seq, by, hits, kind, serve, p: { ...p }, v: { ...v }, w };
    this.lastLaunch = ev;
    this.events.push(ev);
    // tính bù phần đã trôi qua từ lúc chạm (cú đánh tới muộn tối đa REWIND giây)
    this.judgeFlight();
  }

  /** Người chơi báo đã chạm bóng lúc m.t. Máy chủ xét lại và quyết định. */
  hit(side: Side, m: HitInput): Result {
    if (this.phase === 'ended') return this.reject(side, 'ended');
    if (this.phase === 'waiting' || this.phase === 'countdown') return this.reject(side, 'not-started');
    if (!m || !num(m.t) || typeof m.kind !== 'string' || !SHOT_KINDS.includes(m.kind as never)) return this.reject(side, 'bad-input');
    if (m.aim != null && !num(m.aim)) return this.reject(side, 'bad-input');
    if (m.rel != null && !num(m.rel)) return this.reject(side, 'bad-input');
    const b = this.ball;
    if (this.phase !== 'rally' || !b) return this.reject(side, 'not-rally');
    if (b.by === side) return this.reject(side, 'not-your-turn');
    const t = m.t;
    if (t > this.now + FUTURE_SLACK) return this.reject(side, 'future');
    if (t < this.now - REWIND) return this.reject(side, 'stale');
    if (t < b.t0 + 0.05) return this.reject(side, 'too-early');
    // bóng đã chết theo nảy hoặc ra ngoài: không còn ưu tiên vợt
    if (b.pending && t >= b.pending.at) return this.reject(side, 'too-late');
    const tc = Math.min(t, this.now);
    // bóng đã trúng người trước lúc chạm vợt thì pha đã kết thúc, trừ khi chính người này chạm vợt trong BODY_TOL
    // (vợt chặn trước thân). Chỉ xét thử, không ghi: cú bị từ chối không làm đổi kết quả khi vị trí báo trễ tới sau.
    const bd = b.body ?? this.findBody(b, tc).hit;
    if (bd && t >= bd.at && !(bd.who === side && t < bd.at + BODY_TOL)) return this.reject(side, 'too-late');
    const el = tc - b.t0;
    const st = b.tr.at(el);
    const s = sideSign(side);
    if (st.p.z * s <= 0) return this.reject(side, 'ball-not-your-side');
    const me = this.posAt(side, tc);
    const myDist = Math.hypot(st.p.x - me.x, st.p.z - me.z);
    // L4: xa hơn tầm thường tới LUNGE là cú lao (bóng kém hơn); xa hơn nữa thì không tới
    if (myDist > (b.kind === 'smash' ? REACH : REACH + LUNGE) || st.p.y > REACH_Y) return this.reject(side, 'out-of-reach'); // không lao để đỡ cú đập
    const lunge = myDist > REACH;
    const nb = b.tr.bouncesBefore(el).filter((x) => x.p.z * s > 0).length;
    if (nb >= 2) return this.reject(side, 'too-late');
    const other = (1 - side) as Side;
    // luật 2 nảy: quả giao và quả trả giao phải nảy rồi mới được đánh
    if (nb === 0 && b.hits <= 2) { this.award(other, 'Đánh bóng chưa nảy', b.hits + 1, tc); return { ok: true }; }
    // lỗi vùng bếp (11.A.1, 11.A.3): vô lê khi chân còn chạm vùng bếp hoặc vạch bếp
    if (nb === 0 && touchesKitchen(me.z)) { this.award(other, 'Vô lê trong vùng bếp', b.hits + 1, tc); return { ok: true }; }
    if (nb === 0) this.volleyAt[side] = tc;
    const aim = m.aim == null ? 0 : clamp(m.aim, -1, 1);
    const grade = gradeRelease(m.rel ?? null, this.level, aim);
    const shot = humanShot({ serve: false, kind: m.kind, intent: SHOT_INTENT[m.kind] || 'tan', aim, F: st.p, side, serveX: this.serveX, grade, level: this.level, rand: this.rand, clrRand: this.clrRand, clrMode: this.clrMode, lunge });
    this.launch(side, b.hits + 1, shot.kind, false, st.p, shot.v, shot.w, tc);
    // cú trả báo trễ thay kết quả đang chờ: pha vẫn sống, nên lần chạm bếp đã ghi trong lúc chờ là lỗi đà ngay
    for (const q of [0, 1] as Side[]) {
      const tt = this.momentumTouch(q);
      if (tt >= 0) { this.award((1 - q) as Side, 'Đà vào vùng bếp', b.hits + 1, tt, true); break; }
    }
    return { ok: true };
  }

  /** Một bên rớt mạng: dừng đồng hồ. Pha đang đánh dở bị hủy, vào lại thì giao lại với tỷ số cũ. */
  pause(side: Side): void {
    if (this.phase === 'ended' || this.phase === 'waiting') return;
    // Chung một lần giao lại cho cả hai bên. Lần rớt tiếp theo không dừng pha đang diễn ra.
    if (this.replayUsed && (this.phase === 'serve' || this.phase === 'rally')) return;
    if (!this.paused.size) this.beforePause = this.phase;
    this.paused.add(side);
    this.phase = 'paused';
    this.events.push({ type: 'pause', t: this.now, side });
  }

  resume(side: Side): void {
    if (!this.paused.delete(side) || this.paused.size || this.phase !== 'paused') return;
    const prev = this.beforePause;
    const replay = prev === 'rally' || prev === 'serve';
    this.events.push({ type: 'resume', t: this.now, replay });
    if (replay) this.setupServe(true);
    else { this.phase = prev; }
  }

  /** Một bên bỏ trận (rời hẳn, hết hạn vào lại): bên kia thắng. */
  forfeit(side: Side, reason = 'Đối thủ rời trận'): void {
    if (this.phase === 'ended') return;
    this.paused.clear();
    this.end((1 - side) as Side, reason, true);
  }

  private end(winner: Side, reason: string, forfeit: boolean) {
    this.winner = winner;
    this.endReason = reason;
    this.ball = null;
    this.forfeited = forfeit;
    this.setPhase('ended');
    const ev: EngineEvent = { type: 'end', t: this.now, winner, score: [this.score[0], this.score[1]], reason, forfeit };
    this.lastEnd = ev;
    this.events.push(ev);
  }

  get pausedSides(): Side[] { return [...this.paused]; }

  /** Kết quả trận (chỉ có khi đã hết trận). */
  result(): MatchResult | null {
    if (this.phase !== 'ended' || this.winner === -1) return null;
    return {
      winner: this.winner, score: [this.score[0], this.score[1]], rules: this.rules, target: this.target, reason: this.endReason,
      forfeit: this.forfeited, duration: this.now - this.startT, points: this.points.map((p) => ({ ...p, score: [p.score[0], p.score[1]] })),
      hits: [this.hitCount[0], this.hitCount[1]], strokes: [this.strokeCount[0], this.strokeCount[1]], rejects: [{ ...this.rejects[0] }, { ...this.rejects[1] }],
    };
  }

  rejectCount(side: Side): number { return Object.values(this.rejects[side]).reduce((a, b) => a + b, 0); }
}
