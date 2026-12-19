// Tính điểm PIK! cho luật Chuẩn (side-out) và luật Nhanh (rally).
// Tách nguyên văn từ hàm point() của bản v77 (site/index.html): cùng thứ tự xử lý, cùng điều kiện.
// Hàm thuần: không đọc biến toàn cục, không đổi đối tượng đầu vào, trả về trạng thái mới.

/** Luật tính điểm: std = Chuẩn (chỉ bên giao được điểm), fast = Nhanh (pha nào cũng tính điểm). */
export type Rules = 'std' | 'fast';

/** Phía sân: 0 = bên người chơi, 1 = bên máy (trận 2 máy: chủ phòng = 0). */
export type Side = 0 | 1;

/**
 * Trạng thái giao bóng của trận đôi.
 * P là kiểu tham chiếu tới một người chơi: trong game là đối tượng vận động viên,
 * trong kiểm thử có thể là chuỗi như 'A1', 'A2'.
 */
export interface DoublesState<P> {
  /** Người giao thứ mấy của đội đang giao. Đầu trận là 2 (gọi 0-0-2). */
  num: number;
  /** Người đang giao (luôn thuộc đội đang giao). */
  sv: P | null;
  /** right[phía] = người đang đứng ô phải của đội đó. */
  right: readonly [P | null, P | null];
}

export interface ScoreState<P> {
  rules: Rules;
  /** Điểm cần để thắng (TARGET, mặc định 11), phải hơn 2 điểm. */
  target: number;
  score: readonly [number, number];
  /** Phía đang giao. */
  server: Side;
  /** Trống ở trận đơn. */
  doubles?: DoublesState<P> | null;
}

/**
 * Loại kết quả của một pha:
 * - second-server: luật Chuẩn, trận đôi, đội giao thua pha khi mới là người giao thứ nhất → đồng đội giao tiếp
 * - side-out: luật Chuẩn, bên nhận thắng pha → đổi giao, điểm giữ nguyên
 * - point: bên thắng pha được 1 điểm (luật Chuẩn khi bên giao thắng, luật Nhanh mọi pha)
 */
export type PointKind = 'second-server' | 'side-out' | 'point';

export interface PointResult<P> {
  kind: PointKind;
  /** Phía thắng pha (bằng tham số w). */
  winner: Side;
  score: [number, number];
  server: Side;
  doubles: DoublesState<P> | null;
  /** Phía thắng pha đủ điểm và hơn 2 điểm: hết trận. */
  finished: boolean;
  /** Chưa hết trận và có bên đang ở điểm quyết định (chỉ dùng khi kind = point). */
  gamePoint: boolean;
}

/** Bên `side` đã thắng trận chưa (đủ target và hơn ít nhất 2 điểm). */
export function hasWon(score: readonly [number, number], side: Side, target: number): boolean {
  return score[side] >= target && score[side] - score[1 - side] >= 2;
}

/** Có bên nào cần 1 điểm nữa để thắng không (giống điều kiện gp của v77). */
export function isGamePoint(score: readonly [number, number], target: number): boolean {
  return ([0, 1] as const).some((k) => score[k] >= target - 1 && score[k] > score[1 - k]);
}

/**
 * Ghi kết quả một pha bóng.
 * @param s trạng thái trước pha
 * @param w phía thắng pha
 * @param mate hàm trả về đồng đội của một người (chỉ dùng ở trận đôi)
 */
export function scorePoint<P>(s: ScoreState<P>, w: Side, mate: (p: P | null) => P | null): PointResult<P> {
  const score: [number, number] = [s.score[0], s.score[1]];
  let server: Side = s.server;
  const d = s.doubles;
  let doubles: DoublesState<P> | null = d ? { num: d.num, sv: d.sv, right: [d.right[0], d.right[1]] } : null;
  let kind: PointKind;

  if (s.rules === 'std' && w !== server && doubles && doubles.num === 1) {
    // trận đôi: đồng đội giao tiếp
    kind = 'second-server';
    doubles = { num: 2, sv: mate(doubles.sv), right: doubles.right };
  } else if (s.rules === 'std' && w !== server) {
    // đổi giao, điểm không đổi
    kind = 'side-out';
    server = w;
    if (doubles) doubles = { num: 1, sv: doubles.right[w], right: doubles.right };
  } else {
    kind = 'point';
    score[w]++;
    if (doubles) {
      const right: [P | null, P | null] = [doubles.right[0], doubles.right[1]];
      if (w === server) {
        // bên giao ghi điểm: người giao đổi ô với đồng đội, giao tiếp
        right[w] = mate(right[w]);
        doubles = { num: doubles.num, sv: doubles.sv, right };
      } else {
        // luật Nhanh, bên nhận ghi điểm (USA Pickleball 2026, 14.A.4 và 5.B.3): điểm của đội đổi chẵn/lẻ nên hai người
        // đổi ô để người giao đầu của đội vẫn đứng ô phải khi điểm chẵn, ô trái khi lẻ; sau đổi giao, người đứng ô phải giao.
        right[w] = mate(right[w]);
        doubles = { num: 1, sv: right[w], right };
      }
    }
    server = w;
  }

  const finished = hasWon(score, w, s.target);
  return { kind, winner: w, score, server, doubles, finished, gamePoint: !finished && isGamePoint(score, s.target) };
}
