// Trọng tài trận đôi 2v2 trên máy chủ (Ngày 5, docs/danh-doi-2v2.md).
// Cùng cách làm với trọng tài 1v1 (engine.ts): máy khách chỉ gửi ý định, máy chủ lùi về lúc chạm (tối đa REWIND),
// tự mô phỏng đường bay, xét nảy bằng callBounce và tính điểm bằng scorePoint của lõi chung.
// Khác 1v1: bốn ghế cố định A1, A2 (đội 0) và B1, B2 (đội 1); bố trí sân, người nhận và người đỡ bóng
// lấy từ packages/shared/src/doubles.ts. Trọng tài 1v1 không đổi.
// Không phụ thuộc Colyseus. Đồng hồ là thời gian mô phỏng (giây), chỉ chạy khi phòng gọi advance().

import {
  COURT, scorePoint, humanShot, gradeRelease, sideSign, callBounce, farOut, planContact, Trajectory, SHOT_KINDS, touchesKitchen, MOMENTUM_WINDOW, bodyCross, BODY_GRACE, BODY_TOL, RALLY_DT,
  SEATS, TEAM_SEATS, teamOf, seatMate, startDoubles, receiverOf, doublesSpots, serverNumber, assignBall, assignSlack, maySave,
  type Rules, type Side, type Vec3, type AiLevel, type Intent, type BounceCall, type Rand, type Seat, type DoublesState,
  type Assignment, type AssignCandidate, type AssignWhy,
  CLR_DEFAULT, type ClrMode, LUNGE, RUN_L4,
} from './shared.js';
import { REWIND, FUTURE_SLACK, REACH, REACH_Y, MAX_SPEED, MOVE_SLACK, seededRand, type Pos, type ServeInput, type HitInput } from './engine.ts';

const HISTORY = 1.5;
const SHOT_INTENT: Record<string, Intent> = { dink: 'giu', drop: 'giu', drive: 'tan', smash: 'tan', lob: 'bat', short: 'bat', slice: 'bat' };
/** Tốc độ chạy dùng khi máy chủ dự báo ai kịp tới bóng (m/s), như AutoPlayer mặc định. */
export const ASSIGN_SPEED = 4.2 * RUN_L4;

export type Phase2 = 'waiting' | 'countdown' | 'serve' | 'rally' | 'point' | 'paused' | 'ended';
export type Controller = 'human' | 'bot';

export interface Doubles2Options {
  rules?: Rules;
  target?: number;
  level?: AiLevel;
  seed?: number;
  /** Cấu hình độ cao vượt lưới tối thiểu (shotClr, thử A/B/C). Không có thì CLR_DEFAULT. */
  clrMode?: ClrMode;
  pointWait?: number;
  serveLimit?: number;
  startDelay?: number;
  firstServer?: Side;
}

type SeatPos = Record<Seat, Pos>;

export type Event2 =
  | { type: 'countdown'; t: number; until: number }
  | { type: 'serve'; t: number; rallyId: number; replay: boolean; score: [number, number]; servingSide: Side; serverSeat: Seat; receiverSeat: Seat; serverNumber: 1 | 2; right: [Seat, Seat]; serveX: number; deadline: number; pos: SeatPos }
  | { type: 'launch'; t: number; rallyId: number; shot: number; by: Seat; team: Side; hits: number; kind: string; serve: boolean; p: Vec3; v: Vec3; w: number }
  | { type: 'assign'; t: number; rallyId: number; team: Side; seat: Seat; why: AssignWhy }
  | { type: 'point'; t: number; rallyId: number; winner: Side; reason: string; fault: Seat | null; kind: string; score: [number, number]; servingSide: Side; serverSeat: Seat; serverNumber: 1 | 2; right: [Seat, Seat]; finished: boolean; gamePoint: boolean; hits: number }
  | { type: 'pause'; t: number; rallyId: number; seats: Seat[] }
  | { type: 'resume'; t: number; replay: boolean }
  | { type: 'end'; t: number; winner: Side | -1; score: [number, number]; reason: string; forfeit: boolean; cancelled: boolean };

export type Reject2 =
  | 'not-started' | 'not-rally' | 'not-your-turn' | 'not-server' | 'bad-input' | 'future' | 'stale' | 'too-early' | 'too-late'
  | 'ball-not-your-side' | 'out-of-reach' | 'locked' | 'too-fast' | 'ended' | 'not-receiver' | 'not-assigned' | 'taken';

export type Result2 = { ok: true } | { ok: false; reason: Reject2 };

export interface PointLog2 { t: number; rallyId: number; winner: Side; reason: string; fault: Seat | null; kind: string; score: [number, number]; servingSide: Side; serverSeat: Seat; hits: number }

/** Số liệu từng ghế, tách phần người thật và phần bot điều khiển. */
export interface SeatStats {
  /** Cú hợp lệ khi người thật điều khiển (kể cả giao). */
  hits: number;
  /** Cú đánh trả (không tính giao) khi người thật điều khiển. */
  strokes: number;
  /** Cú của bot khi giữ ghế này (không tính cho người). */
  botHits: number;
  /** Số lần bóng được phân công cho ghế này khi người thật điều khiển (bóng "đánh tới" người đó). */
  assigned: number;
  /** Số pha người thật có ít nhất một cú đánh trả. */
  activeRallies: number;
  /** Số pha kết thúc khi ghế đang do bot giữ (người vắng): quá 50% số pha thì không nhận Sao trận. */
  botRallies: number;
  /** Số pha bóng được phân công cho người thật ít nhất một lần. */
  targetedRallies: number;
}

export interface Doubles2Result {
  winner: Side | -1;
  score: [number, number];
  rules: Rules;
  target: number;
  reason: string;
  forfeit: boolean;
  cancelled: boolean;
  duration: number;
  points: PointLog2[];
  stats: Record<Seat, SeatStats>;
  /** Số pha đã bị giao lại vì rớt mạng. */
  replays: number;
  rejects: Record<Seat, Record<string, number>>;
}

const num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const perSeat = <T>(f: (s: Seat) => T): Record<Seat, T> => ({ A1: f('A1'), A2: f('A2'), B1: f('B1'), B2: f('B2') });

interface Ball2 {
  tr: Trajectory;
  t0: number;
  by: Seat;
  team: Side;
  hits: number;
  shot: number;
  kind: string;
  judged: number;
  farChecked: number;
  /** Đã xét trúng người tới bước này của đường bay. */
  bodyChecked: number;
  /** Lần bóng chạm thân người đã chốt (xét tới now - REWIND), tách khỏi kết quả nảy/ra ngoài đang chờ. */
  body: { at: number; who: Seat } | null;
  pending: { at: number; call: BounceCall } | null;
  assign: Assignment | null;
}

export class DoublesEngine {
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
  phase: Phase2 = 'waiting';
  private phaseT = 0;
  score: [number, number] = [0, 0];
  servingSide: Side;
  d: DoublesState<Seat>;
  receiver: Seat;
  serveX = 1;
  serveDeadline = 0;
  rallyId = 0;
  winner: Side | -1 = -1;
  endReason = '';
  cancelled = false;
  private finished = false;
  private forfeited = false;
  private ball: Ball2 | null = null;
  private shotNo = 0;
  private pos: SeatPos;
  private hist: Record<Seat, { t: number; x: number; z: number }[]>;
  /** Lúc vô lê gần nhất của mỗi ghế trong pha đang chơi (đà sau vô lê, 11.A.2). */
  private volleyAt: Partial<Record<Seat, number>> = {};
  /** Kết quả pha đang giữ chờ xét đà sau vô lê của đội thắng (11.A.2 tính cả khi bóng đã chết). */
  private hold: { w: Side; reason: string; fault: Seat | null; hits: number; at: number; until: number } | null = null;
  readonly controller: Record<Seat, Controller> = perSeat(() => 'human' as Controller);
  private paused = new Set<Seat>();
  private beforePause: Phase2 = 'waiting';
  /** Pha đã giao lại một lần vì rớt mạng (không giao lại lần nữa). */
  replayedRally = -1;
  replays = 0;
  private startT = 0;
  private events: Event2[] = [];
  private points: PointLog2[] = [];
  private stats: Record<Seat, SeatStats> = perSeat(() => ({ hits: 0, strokes: 0, botHits: 0, assigned: 0, activeRallies: 0, targetedRallies: 0, botRallies: 0 }));
  private rallyActive = new Set<Seat>();
  private rallyTargeted = new Set<Seat>();
  private rejects: Record<Seat, Record<string, number>> = perSeat(() => ({}));
  lastServe: Event2 | null = null;
  lastLaunch: Event2 | null = null;
  lastAssign: Event2 | null = null;
  lastEnd: Event2 | null = null;

  constructor(o: Doubles2Options = {}) {
    this.rules = o.rules === 'std' ? 'std' : 'fast';
    this.target = o.target ?? 11;
    this.level = o.level ?? 'mid';
    this.pointWait = o.pointWait ?? 1.7;
    this.serveLimit = o.serveLimit ?? 10;
    this.startDelay = o.startDelay ?? 3;
    this.servingSide = o.firstServer ?? 0;
    this.d = startDoubles(this.servingSide);
    this.receiver = receiverOf(this.d, this.servingSide);
    this.rand = seededRand(o.seed ?? 1);
    this.clrRand = seededRand(((o.seed ?? 1) ^ 0x5bd1e995) >>> 0);
    this.clrMode = o.clrMode ?? CLR_DEFAULT;
    const sp = doublesSpots(this.d, this.servingSide).pos;
    this.pos = perSeat((s) => ({ ...sp[s] }));
    this.hist = perSeat(() => []);
  }

  drain(): Event2[] { const e = this.events; this.events = []; return e; }
  position(s: Seat): Pos { return { ...this.pos[s] }; }
  get serverSeat(): Seat { return this.d.sv as Seat; }
  get right(): [Seat, Seat] { return [this.d.right[0] as Seat, this.d.right[1] as Seat]; }
  get serverNumber(): 1 | 2 { return serverNumber(this.rules, this.d); }
  get assignment(): Assignment | null { return this.ball?.assign ?? null; }
  get ballInfo() { return this.ball && this.lastLaunch?.type === 'launch' ? this.lastLaunch : null; }
  get pausedSeats(): Seat[] { return [...this.paused]; }

  /** Đổi người điều khiển ghế (phòng gọi: rớt mạng thì bot, về lại thì người ở lượt giao kế). */
  setController(s: Seat, c: Controller): void { this.controller[s] = c; }

  start(): void {
    if (this.phase !== 'waiting') return;
    this.startT = this.now;
    this.setPhase('countdown');
    this.events.push({ type: 'countdown', t: this.now, until: this.now + this.startDelay });
  }

  private setPhase(p: Phase2) { this.phase = p; this.phaseT = this.now; }

  private setupServe(replay = false) {
    this.hold = null;
    this.volleyAt = {};
    this.ball = null;
    this.rallyId++;
    this.rallyActive.clear();
    this.rallyTargeted.clear();
    const sp = doublesSpots(this.d, this.servingSide);
    this.serveX = sp.serveX;
    this.receiver = sp.receiver;
    for (const s of SEATS) this.place(s, sp.pos[s]);
    this.setPhase('serve');
    this.serveDeadline = this.now + this.serveLimit;
    const ev: Event2 = {
      type: 'serve', t: this.now, rallyId: this.rallyId, replay, score: [this.score[0], this.score[1]], servingSide: this.servingSide,
      serverSeat: sp.server, receiverSeat: sp.receiver, serverNumber: this.serverNumber, right: this.right, serveX: sp.serveX,
      deadline: this.serveDeadline, pos: perSeat((s) => ({ ...sp.pos[s] })),
    };
    this.lastServe = ev;
    this.lastLaunch = null;
    this.lastAssign = null;
    this.events.push(ev);
  }

  private place(s: Seat, p: Pos) {
    this.pos[s] = { x: p.x, z: p.z };
    this.hist[s] = [{ t: this.now, x: p.x, z: p.z }];
  }

  advance(dt: number): void {
    if (!(dt > 0) || this.phase === 'paused' || this.phase === 'ended' || this.phase === 'waiting') return;
    this.now += dt;
    if (this.phase === 'countdown') { if (this.now >= this.phaseT + this.startDelay) this.setupServe(); return; }
    if (this.phase === 'serve') {
      if (this.now >= this.serveDeadline) this.award((1 - this.servingSide) as Side, 'Quá 10 giây chưa giao', this.serverSeat, 0, this.serveDeadline);
      return;
    }
    if (this.phase === 'rally') {
      // hết khoảng đà (cộng REWIND cho vị trí báo trễ) mà không chạm bếp: chốt kết quả đang giữ
      if (this.hold) { if (this.now >= this.hold.until + REWIND) { const h = this.hold; this.hold = null; this.award(h.w, h.reason, h.fault, h.hits, h.at, true); } return; }
      this.judgeFlight(); return;
    }
    if (this.phase === 'point' && this.now >= this.phaseT + this.pointWait) {
      if (this.finished) this.end(this.winner, 'Hết trận', false);
      else this.setupServe();
    }
  }

  private judgeFlight() {
    const b = this.ball;
    if (!b) return;
    const el = this.now - b.t0;
    b.tr.extend(el);
    if (!b.pending) {
      const recvSide = (1 - b.team) as Side;
      for (; b.judged < b.tr.bounces.length && !b.pending; b.judged++) {
        const bo = b.tr.bounces[b.judged];
        if (bo.dt > el + 1e-9) break;
        const prev = b.tr.bounces.slice(0, b.judged).filter((x) => sideSign(recvSide) * x.p.z > 0).length;
        const st = b.tr.at(bo.dt);
        const call = callBounce(bo.p, b.team, prev, b.hits, !!st.netted, this.serveX);
        if (call) b.pending = { at: b.t0 + bo.dt, call };
      }
      for (; !b.pending && b.farChecked <= b.tr.steps && b.farChecked * (1 / 120) <= el; b.farChecked++) {
        const st = b.tr.states[b.farChecked];
        if (farOut(st.p)) {
          const bounced = b.tr.bounces.some((x) => x.dt <= b.farChecked / 120 + 1e-9);
          b.pending = { at: b.t0 + b.farChecked / 120, call: { winner: bounced ? b.team : recvSide, reason: 'Ra ngoài' } };
        }
      }
      if (!b.pending && el > 15) b.pending = { at: this.now, call: { winner: b.team, reason: 'Bóng nảy 2 lần' } };
    }
    // trúng người xét sau REWIND giây, khi vị trí người chơi lúc đó đã báo đủ; chờ thêm BODY_TOL cho cú vợt chặn trước thân
    this.scanBody(this.now - REWIND);
    if (b.body && (!b.pending || b.body.at < b.pending.at)) {
      if (this.now >= b.body.at + REWIND + BODY_TOL) this.award((1 - teamOf(b.body.who)) as Side, 'Trúng người', b.body.who, b.hits, b.body.at);
    } else if (b.pending && this.now >= b.pending.at + REWIND) {
      const c = b.pending.call;
      // lỗi của bên đánh: người vừa đánh; bên nhận để bóng nảy 2 lần: người được phân công
      const fault = c.winner === b.team ? (b.assign?.seat ?? null) : b.by;
      this.award(c.winner, c.reason, fault, b.hits, b.pending.at);
    }
  }

  /**
   * Bóng trúng người (10.C.3) tới thời điểm upTo, cả bốn người, kể cả đồng đội của người vừa đánh (xem engine.ts).
   * Trúng trước khi bóng chết thì thay kết quả: đội kia được điểm.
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
  private findBody(b: Ball2, upTo: number): { hit: { at: number; who: Seat } | null; next: number } {
    const lim = Math.min(upTo, b.pending ? b.pending.at : Infinity) - b.t0;
    b.tr.extend(lim);
    let i = b.bodyChecked;
    for (; i < b.tr.steps && (i + 1) * RALLY_DT <= lim + 1e-9; i++) {
      const a = b.tr.states[i].p, c = b.tr.states[i + 1].p;
      let best = -1, who: Seat | null = null;
      for (const q of SEATS) {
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
  private deadAt(b: Ball2): number {
    return Math.min(b.pending ? b.pending.at : Infinity, b.body ? b.body.at : Infinity);
  }


  /** Lần đầu chân một người vô lê của đội chạm bếp trong khoảng đà, theo lịch sử vị trí (xem engine.ts), hoặc null. */
  private momentumTouch(team: Side): { t: number; seat: Seat } | null {
    let best: { t: number; seat: Seat } | null = null;
    for (const q of TEAM_SEATS[team]) {
      const va = this.volleyAt[q];
      if (va === undefined) continue;
      for (const p of this.hist[q]) if (p.t >= va && p.t - va <= MOMENTUM_WINDOW && touchesKitchen(p.z)) { if (!best || p.t < best.t) best = { t: p.t, seat: q }; break; }
    }
    return best;
  }

  private award(w: Side, reason: string, fault: Seat | null, hits: number, at: number, final = false) {
    if (!final && reason !== 'Đà vào vùng bếp') {
      // người vô lê của đội thắng đã chạm bếp trong khoảng đà (kể cả lúc chờ xác nhận bóng chết): đội kia được điểm
      const mt = this.momentumTouch(w);
      if (mt) { this.award((1 - w) as Side, 'Đà vào vùng bếp', mt.seat, hits, mt.t, true); return; }
    }
    // đội thắng có người vừa vô lê còn trong khoảng đà: giữ kết quả, chưa ghi điểm (chỉ ghi một lần)
    if (!final && reason !== 'Đà vào vùng bếp') {
      const va = Math.max(-1, ...TEAM_SEATS[w].map((q) => this.volleyAt[q] ?? -1));
      if (va >= 0 && at - va <= MOMENTUM_WINDOW) { this.hold = { w, reason, fault, hits, at, until: va + MOMENTUM_WINDOW }; this.ball = null; return; }
    }
    this.hold = null;
    this.volleyAt = {};
    const r = scorePoint({ rules: this.rules, target: this.target, score: this.score, server: this.servingSide, doubles: this.d }, w, seatMate);
    this.score = r.score;
    this.servingSide = r.server;
    this.d = r.doubles as DoublesState<Seat>;
    this.ball = null;
    this.finished = r.finished;
    if (r.finished) this.winner = w;
    for (const s of this.rallyActive) this.stats[s].activeRallies++;
    for (const s of SEATS) if (this.controller[s] === 'bot') this.stats[s].botRallies++;
    for (const s of this.rallyTargeted) this.stats[s].targetedRallies++;
    this.rallyActive.clear(); this.rallyTargeted.clear();
    this.points.push({ t: at, rallyId: this.rallyId, winner: w, reason, fault, kind: r.kind, score: [r.score[0], r.score[1]], servingSide: r.server, serverSeat: this.serverSeat, hits });
    this.setPhase('point');
    this.events.push({
      type: 'point', t: this.now, rallyId: this.rallyId, winner: w, reason, fault, kind: r.kind, score: [r.score[0], r.score[1]],
      servingSide: r.server, serverSeat: this.serverSeat, serverNumber: this.serverNumber, right: this.right, finished: r.finished, gamePoint: r.gamePoint, hits,
    });
  }

  private reject(s: Seat, reason: Reject2): Result2 {
    this.rejects[s][reason] = (this.rejects[s][reason] || 0) + 1;
    return { ok: false, reason };
  }

  posAt(s: Seat, t: number): Pos {
    const h = this.hist[s];
    if (!h.length || t >= h[h.length - 1].t) return { ...this.pos[s] };
    for (let i = h.length - 1; i > 0; i--) {
      const a = h[i - 1], b = h[i];
      if (t >= a.t) {
        const f = b.t > a.t ? (t - a.t) / (b.t - a.t) : 1;
        return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f };
      }
    }
    return { x: h[0].x, z: h[0].z };
  }

  /** Như 1v1: chặn chạy quá nhanh và chạy sang sân bên kia. */
  move(s: Seat, m: { x: unknown; z: unknown; t?: unknown }): Result2 {
    if (this.phase === 'ended') return this.reject(s, 'ended');
    if (!num(m?.x) || !num(m?.z)) return this.reject(s, 'bad-input');
    if (this.phase !== 'rally' && this.phase !== 'point') return { ok: false, reason: 'locked' };
    const sg = sideSign(teamOf(s)), { W, L } = COURT;
    let x = clamp(m.x, -W / 2 - 3, W / 2 + 3);
    let z = sg * clamp(m.z * sg, 0.1, L / 2 + 3);
    const cur = this.pos[s];
    const h = this.hist[s];
    const last = h[h.length - 1];
    const t0 = last ? last.t : this.now - REWIND;
    const ts = num(m.t) ? clamp(m.t, Math.max(t0, this.now - REWIND), this.now) : this.now;
    const maxD = MAX_SPEED * Math.max(0, ts - t0) + MOVE_SLACK;
    const d = Math.hypot(x - cur.x, z - cur.z);
    let res: Result2 = { ok: true };
    if (d > maxD) {
      x = cur.x + (x - cur.x) * (maxD / d);
      z = cur.z + (z - cur.z) * (maxD / d);
      res = this.reject(s, 'too-fast');
    }
    this.pos[s] = { x, z };
    if (last && last.t === ts) h[h.length - 1] = { t: ts, x, z };
    else h.push({ t: ts, x, z });
    while (h.length > 2 && h[1].t < this.now - HISTORY) h.shift();
    // đà sau vô lê (USA Pickleball 2026, 11.A.2): trong MOMENTUM_WINDOW giây sau cú vô lê, chân chạm vùng bếp là lỗi
    const va = this.volleyAt[s], b = this.ball, held = this.hold && this.hold.w === teamOf(s) ? this.hold : null;
    const live = this.phase === 'rally' && ((b && ts < this.deadAt(b)) || held);
    if (va !== undefined && live && ts >= va && ts - va <= MOMENTUM_WINDOW && touchesKitchen(z)) {
      const hits = b ? b.hits : held!.hits;
      this.hold = null;
      this.award((1 - teamOf(s)) as Side, 'Đà vào vùng bếp', s, hits, ts);
    }
    return res;
  }

  serve(s: Seat, m: ServeInput): Result2 {
    if (this.phase === 'ended') return this.reject(s, 'ended');
    if (this.phase !== 'serve') return this.reject(s, this.phase === 'waiting' || this.phase === 'countdown' ? 'not-started' : 'not-rally');
    if (s !== this.serverSeat) return this.reject(s, 'not-server');
    const k = m?.k;
    if (k !== 'giu' && k !== 'tan' && k !== 'bat') return this.reject(s, 'bad-input');
    const aim = num(m.aim) ? clamp(m.aim, -1, 1) : 0;
    const F = doublesSpots(this.d, this.servingSide).contact;
    const side = teamOf(s);
    const shot = humanShot({ serve: true, intent: k, aim, F, side, serveX: this.serveX, level: this.level, rand: this.rand, clrRand: this.clrRand, clrMode: this.clrMode });
    for (const x of SEATS) this.place(x, this.pos[x]);
    this.setPhase('rally');
    this.launch(s, 1, 'serve', true, F, shot.v, shot.w, this.now);
    return { ok: true };
  }

  private launch(by: Seat, hits: number, kind: string, serve: boolean, p: Vec3, v: Vec3, w: number, t0: number) {
    const shot = ++this.shotNo;
    const team = teamOf(by);
    const st = this.stats[by];
    if (this.controller[by] === 'bot') st.botHits++;
    else { st.hits++; if (!serve) { st.strokes++; this.rallyActive.add(by); } }
    this.ball = { tr: new Trajectory(p, v, w), t0, by, team, hits, shot, kind, judged: 0, farChecked: 0, bodyChecked: 0, body: null, pending: null, assign: null };
    const ev: Event2 = { type: 'launch', t: t0, rallyId: this.rallyId, shot, by, team, hits, kind, serve, p: { ...p }, v: { ...v }, w };
    this.lastLaunch = ev;
    this.events.push(ev);
    this.assignNext();
    this.judgeFlight();
  }

  /** Máy chủ chọn người phụ trách khi bóng sang sân đội kia. */
  private assignNext() {
    const b = this.ball!;
    const recv = (1 - b.team) as Side;
    const from = Math.max(0, this.now - b.t0);
    const cands = TEAM_SEATS[recv].map((s): AssignCandidate => {
      const here = this.pos[s];
      const pl = planContact(b.tr, recv, b.hits, here, ASSIGN_SPEED, 0, from);
      if (!pl) return { seat: s, dist: 99, slack: -9, plan: false, bot: this.controller[s] === 'bot' };
      const dist = Math.hypot(pl.P.x - here.x, pl.P.z - here.z);
      return { seat: s, dist, slack: assignSlack(pl.dt - from, Math.max(0, dist - 0.9), ASSIGN_SPEED), plan: true, bot: this.controller[s] === 'bot' };
    }) as [AssignCandidate, AssignCandidate];
    const a = assignBall(b.hits, this.receiver, cands);
    b.assign = a;
    if (this.controller[a.seat] === 'human') { this.stats[a.seat].assigned++; this.rallyTargeted.add(a.seat); }
    const ev: Event2 = { type: 'assign', t: b.t0, rallyId: this.rallyId, team: recv, seat: a.seat, why: a.why };
    this.lastAssign = ev;
    this.events.push(ev);
  }

  hit(s: Seat, m: HitInput): Result2 {
    if (this.phase === 'ended') return this.reject(s, 'ended');
    if (this.phase === 'waiting' || this.phase === 'countdown') return this.reject(s, 'not-started');
    if (!m || !num(m.t) || typeof m.kind !== 'string' || !SHOT_KINDS.includes(m.kind as never)) return this.reject(s, 'bad-input');
    if (m.aim != null && !num(m.aim)) return this.reject(s, 'bad-input');
    if (m.rel != null && !num(m.rel)) return this.reject(s, 'bad-input');
    const b = this.ball;
    if (this.phase !== 'rally' || !b) return this.reject(s, 'not-rally');
    const side = teamOf(s);
    if (b.team === side) return this.reject(s, b.by === s ? 'not-your-turn' : 'taken');
    const t = m.t;
    if (t > this.now + FUTURE_SLACK) return this.reject(s, 'future');
    if (t < this.now - REWIND) return this.reject(s, 'stale');
    if (t < b.t0 + 0.05) return this.reject(s, 'too-early');
    // bóng đã chết theo nảy hoặc ra ngoài: không còn ưu tiên vợt
    if (b.pending && t >= b.pending.at) return this.reject(s, 'too-late');
    const tc = Math.min(t, this.now);
    // bóng đã trúng người trước lúc chạm vợt thì pha đã kết thúc, trừ khi chính người này chạm vợt trong BODY_TOL
    // (vợt chặn trước thân). Chỉ xét thử, không ghi: cú bị từ chối không làm đổi kết quả khi vị trí báo trễ tới sau.
    const bd = b.body ?? this.findBody(b, tc).hit;
    if (bd && t >= bd.at && !(bd.who === s && t < bd.at + BODY_TOL)) return this.reject(s, 'too-late');
    const el = tc - b.t0;
    const st = b.tr.at(el);
    const sg = sideSign(side);
    if (st.p.z * sg <= 0) return this.reject(s, 'ball-not-your-side');
    const me = this.posAt(s, tc);
    const myDist = Math.hypot(st.p.x - me.x, st.p.z - me.z);
    // L4: xa hơn tầm thường tới LUNGE là cú lao (bóng kém hơn)
    if (myDist > (b.kind === 'smash' ? REACH : REACH + LUNGE) || st.p.y > REACH_Y) return this.reject(s, 'out-of-reach'); // không lao để đỡ cú đập
    const lunge = myDist > REACH;
    const nb = b.tr.bouncesBefore(el).filter((x) => x.p.z * sg > 0).length;
    if (nb >= 2) return this.reject(s, 'too-late');
    const other = (1 - side) as Side;
    // quả giao: chỉ người nhận được đỡ; người kia chạm bóng là mất điểm
    if (b.hits === 1 && s !== this.receiver) { this.award(other, 'Sai người đỡ giao', s, b.hits + 1, tc); return { ok: true }; }
    if (b.hits > 1 && b.assign) {
      const a = b.assign;
      const ap = this.posAt(a.seat, tc);
      if (!maySave(s, a, myDist, Math.hypot(st.p.x - ap.x, st.p.z - ap.z))) return this.reject(s, 'not-assigned');
    }
    if (nb === 0 && b.hits <= 2) { this.award(other, 'Đánh bóng chưa nảy', s, b.hits + 1, tc); return { ok: true }; }
    // lỗi vùng bếp (11.A.1, 11.A.3): vô lê khi chân còn chạm vùng bếp hoặc vạch bếp
    if (nb === 0 && touchesKitchen(me.z)) { this.award(other, 'Vô lê trong vùng bếp', s, b.hits + 1, tc); return { ok: true }; }
    if (nb === 0) this.volleyAt[s] = tc;
    const aim = m.aim == null ? 0 : clamp(m.aim, -1, 1);
    const grade = gradeRelease(m.rel ?? null, this.level, aim);
    const shot = humanShot({ serve: false, kind: m.kind, intent: SHOT_INTENT[m.kind] || 'tan', aim, F: st.p, side, serveX: this.serveX, grade, level: this.level, rand: this.rand, clrRand: this.clrRand, clrMode: this.clrMode, lunge });
    this.launch(s, b.hits + 1, shot.kind, false, st.p, shot.v, shot.w, tc);
    // cú trả báo trễ thay kết quả đang chờ: pha vẫn sống, nên lần chạm bếp đã ghi trong lúc chờ là lỗi đà ngay
    for (const q of [0, 1] as Side[]) {
      const mt = this.momentumTouch(q);
      if (mt) { this.award((1 - q) as Side, 'Đà vào vùng bếp', mt.seat, b.hits + 1, mt.t, true); break; }
    }
    return { ok: true };
  }

  /**
   * Tạm dừng vì một ghế rớt mạng. Trả false nếu pha này đã được giao lại một lần (phòng cho bot vào ngay, không dừng).
   * Hai người rớt cùng lúc dùng chung một lần tạm dừng.
   */
  pause(s: Seat): boolean {
    if (this.phase === 'ended' || this.phase === 'waiting') return false;
    if (this.phase === 'paused') { this.paused.add(s); return true; }
    const mid = this.phase === 'rally' || this.phase === 'serve';
    if (mid && this.replayedRally === this.rallyId) return false;
    this.beforePause = this.phase;
    this.paused.add(s);
    this.phase = 'paused';
    this.events.push({ type: 'pause', t: this.now, rallyId: this.rallyId, seats: [...this.paused] });
    return true;
  }

  /** Bỏ một ghế khỏi danh sách đang chờ (người về hoặc bot đã vào thay). Hết người chờ thì tiếp tục. */
  resume(s: Seat): void {
    if (!this.paused.delete(s) || this.paused.size || this.phase !== 'paused') return;
    const prev = this.beforePause;
    const replay = prev === 'rally' || prev === 'serve';
    this.events.push({ type: 'resume', t: this.now, replay });
    if (replay) {
      // giao lại pha dở: điểm, người giao, ô đứng giữ nguyên
      this.replays++;
      this.rallyActive.clear(); this.rallyTargeted.clear();
      this.setupServe(true);
      this.replayedRally = this.rallyId;
    } else this.phase = prev;
  }

  /** Đội `team` thua do bỏ trận (cả đội vắng quá hạn, gian lận). */
  forfeit(team: Side, reason = 'Đội bạn rời trận'): void {
    if (this.phase === 'ended') return;
    this.paused.clear();
    this.end((1 - team) as Side, reason, true);
  }

  /** Hủy trận, không thắng thua (cả hai đội vắng hết người). */
  cancel(reason = 'Hủy trận: cả hai đội vắng'): void {
    if (this.phase === 'ended') return;
    this.paused.clear();
    this.cancelled = true;
    this.end(-1, reason, false);
  }

  private end(winner: Side | -1, reason: string, forfeit: boolean) {
    this.winner = winner;
    this.endReason = reason;
    this.ball = null;
    this.forfeited = forfeit;
    this.setPhase('ended');
    const ev: Event2 = { type: 'end', t: this.now, winner, score: [this.score[0], this.score[1]], reason, forfeit, cancelled: this.cancelled };
    this.lastEnd = ev;
    this.events.push(ev);
  }

  result(): Doubles2Result | null {
    if (this.phase !== 'ended') return null;
    return {
      winner: this.winner, score: [this.score[0], this.score[1]], rules: this.rules, target: this.target, reason: this.endReason,
      forfeit: this.forfeited, cancelled: this.cancelled, duration: this.now - this.startT,
      points: this.points.map((p) => ({ ...p, score: [p.score[0], p.score[1]] })),
      stats: perSeat((s) => ({ ...this.stats[s] })), replays: this.replays, rejects: perSeat((s) => ({ ...this.rejects[s] })),
    };
  }

  rejectCount(s: Seat): number { return Object.values(this.rejects[s]).reduce((a, b) => a + b, 0); }
}
