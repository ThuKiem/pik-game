// Đánh đôi 2v2: ghế, người giao, người nhận, chỗ đứng và việc chọn ai đỡ bóng.
// Hàm thuần, không phụ thuộc THREE hay DOM: dùng chung cho trọng tài trên máy chủ và (sau này) game trong trình duyệt.
// Logic lấy từ chế độ đánh đôi offline của site/index.html: mateOf, RCV, serveSpots2, assignRecv.
// Tính điểm dùng scorePoint (scoring.ts) với DoublesState<Seat>.

import { COURT, type Vec3 } from './physics';
import type { DoublesState, Rules, Side } from './scoring';

/** Bốn ghế cố định: A là đội 0 (z > 0), B là đội 1 (z < 0). A1, B1 đứng ô phải lúc 0–0. */
export type Seat = 'A1' | 'A2' | 'B1' | 'B2';
export const SEATS: readonly Seat[] = Object.freeze(['A1', 'A2', 'B1', 'B2']);
export const TEAM_SEATS: readonly (readonly [Seat, Seat])[] = Object.freeze([Object.freeze(['A1', 'A2'] as const), Object.freeze(['B1', 'B2'] as const)]);

export const isSeat = (x: unknown): x is Seat => x === 'A1' || x === 'A2' || x === 'B1' || x === 'B2';
export const teamOf = (s: Seat): Side => (s[0] === 'A' ? 0 : 1);

/** Đồng đội (mateOf offline). Nhận null thì trả null, để dùng thẳng làm tham số mate của scorePoint. */
export function seatMate(s: Seat | null): Seat | null {
  if (!s) return null;
  return ({ A1: 'A2', A2: 'A1', B1: 'B2', B2: 'B1' } as const)[s];
}

/** Trạng thái giao bóng đầu trận. Chuẩn mở đầu 0–0–2 (num = 2); luật Nhanh không dùng num. */
export function startDoubles(firstServer: Side = 0): DoublesState<Seat> {
  return { num: 2, sv: TEAM_SEATS[firstServer][0], right: [TEAM_SEATS[0][0], TEAM_SEATS[1][0]] };
}

/** Người giao thứ mấy để hiện ra (luật Nhanh luôn 1). */
export const serverNumber = (rules: Rules, d: DoublesState<Seat>): 1 | 2 => (rules === 'std' && d.num === 2 ? 2 : 1);

/**
 * Người nhận giao (RCV offline): người bên kia đứng chéo với người giao.
 * Người giao đứng ô phải thì giao sang ô phải của bên kia (hai đội nhìn ngược nhau nên là chéo).
 */
export function receiverOf(d: DoublesState<Seat>, servingSide: Side): Seat {
  const r = d.right[1 - servingSide] as Seat;
  return d.right[servingSide] === d.sv ? r : (seatMate(r) as Seat);
}

/** Người giao có đứng ô phải của đội mình không. */
export const servesFromRight = (d: DoublesState<Seat>, servingSide: Side): boolean => d.right[servingSide] === d.sv;

export interface DoublesSpots {
  server: Seat;
  receiver: Seat;
  /** x của người giao (dùng cho luật giao chéo và hướng giao). */
  serveX: number;
  /** Người giao đứng ô phải. */
  fromRight: boolean;
  /** Chỗ đứng của cả bốn ghế (tọa độ máy chủ). */
  pos: Record<Seat, { x: number; z: number }>;
  /** Điểm chạm bóng khi giao. */
  contact: Vec3;
}

/**
 * Chỗ đứng khi giao (serveSpots2 offline): người giao ở ô của mình, đồng đội đứng cuối sân ô bên kia;
 * người nhận đứng chéo ở cuối sân, đồng đội người nhận đứng sát vạch bếp.
 */
export function doublesSpots(d: DoublesState<Seat>, servingSide: Side): DoublesSpots {
  const { L, K } = COURT;
  const S = d.sv as Seat;
  const R = receiverOf(d, servingSide);
  const Sm = seatMate(S) as Seat, Rm = seatMate(R) as Seat;
  const fromRight = servesFromRight(d, servingSide);
  const xs = (fromRight ? 1 : -1) * (servingSide === 0 ? 1 : -1) * 1.05;
  const s = servingSide === 0 ? 1 : -1;
  const pos = {} as Record<Seat, { x: number; z: number }>;
  pos[S] = { x: xs, z: s * (L / 2 + 0.35) };
  pos[R] = { x: -xs * 1.35, z: -s * (L / 2 + 0.25) };
  pos[Sm] = { x: -xs * 1.55, z: s * (L / 2 + 0.15) };
  pos[Rm] = { x: xs * 1.4, z: -s * (K + 0.4) };
  return { server: S, receiver: R, serveX: xs, fromRight, pos, contact: { x: xs, y: 0.95, z: pos[S].z - s * 0.15 } };
}

// ---------- ai đỡ bóng ----------

/** Ngưỡng cho chọn người đỡ (giữ như assignRecv offline) và luật cứu bóng. */
export const ASSIGN = Object.freeze({
  /** Cả hai còn dư hơn chừng này giây thì chọn người gần hơn. */
  bothSlack: 0.25,
  /** Thời gian dự phòng khi tính kịp hay không (giây). */
  margin: 0.15,
  /** Đồng đội được cứu bóng khi đứng gần bóng hơn người được phân công ít nhất chừng này (m). */
  saveCloser: 0.8,
});

export interface AssignCandidate {
  seat: Seat;
  /** Khoảng cách tới chỗ chạm dự kiến (m). 99 khi không có chỗ chạm. */
  dist: number;
  /** Thời gian dư (giây): âm là không kịp. */
  slack: number;
  /** Có chỗ chạm hợp lệ không (bóng không ra ngoài). */
  plan: boolean;
  /** Ghế đang do bot điều khiển. */
  bot: boolean;
}

export type AssignWhy = 'receiver' | 'reach' | 'closer' | 'human';

export interface Assignment { seat: Seat; why: AssignWhy; reachable: boolean }

/** Thời gian dư để tới chỗ chạm: thời gian còn lại trừ thời gian chạy và phản xạ. */
export function assignSlack(timeLeft: number, dist: number, maxSp: number, react = 0): number {
  return timeLeft - dist / maxSp - react - ASSIGN.margin;
}

/**
 * Chọn người đỡ khi bóng sang sân một đội (assignRecv offline, máy chủ quyết).
 * hits: số cú trong pha tính cả cú vừa đánh (quả giao là 1). receiver: người nhận giao.
 * Sau quả giao: người kịp đánh; cả hai kịp thì người gần hơn. Bot nhường người thật còn kịp.
 */
export function assignBall(hits: number, receiver: Seat, cands: readonly [AssignCandidate, AssignCandidate]): Assignment {
  if (hits === 1) {
    const c = cands.find((x) => x.seat === receiver);
    return { seat: receiver, why: 'receiver', reachable: !!c && c.plan && c.slack >= 0 };
  }
  const [a, b] = cands;
  let w: AssignCandidate, why: AssignWhy;
  if (a.slack > ASSIGN.bothSlack && b.slack > ASSIGN.bothSlack) { w = a.dist <= b.dist ? a : b; why = 'closer'; }
  else { w = a.slack >= b.slack ? a : b; why = 'reach'; }
  if (!w.plan) { const o = w === a ? b : a; if (o.plan) { w = o; why = 'reach'; } }
  const o = w === a ? b : a;
  if (w.bot && !o.bot && o.plan && o.slack >= 0) { w = o; why = 'human'; }
  return { seat: w.seat, why, reachable: w.plan && w.slack >= 0 };
}

/**
 * Ghế `hitter` có được đánh quả này không (xét tại lúc chạm).
 * Người được phân công luôn được. Đồng đội được cứu khi đứng gần bóng hơn ít nhất saveCloser mét,
 * hoặc khi người được phân công không thể tới (lúc phân công đã không kịp).
 */
export function maySave(hitter: Seat, a: Assignment, hitterDist: number, assignedDist: number): boolean {
  if (hitter === a.seat) return true;
  if (!a.reachable) return true;
  return assignedDist - hitterDist >= ASSIGN.saveCloser;
}
