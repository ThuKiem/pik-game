// Hàng chờ Xếp hạng 1v1 (Master Plan 4.2): một hàng chờ chung, ghép theo MMR thuần,
// khoảng MMR chấp nhận nới rộng sau mỗi 10 giây chờ; chờ quá lâu thì bot vào lấp chỗ.
// Lớp này không biết gì về mạng: phòng hàng chờ gọi join/leave, rồi gọi tick định kỳ.
// Đồng hồ truyền vào (giây) để kiểm thử không phải chờ thật.

export interface QueueEntry {
  /** Mã của người chơi (tài khoản). Mỗi mã chỉ có một chỗ trong hàng chờ. */
  uid: string;
  name: string;
  mmr: number;
  /** Lúc vào hàng chờ (giây). */
  since: number;
}

export type Pairing =
  | { kind: 'pair'; a: QueueEntry; b: QueueEntry }
  | { kind: 'bot'; a: QueueEntry };

export interface QueueOptions {
  /** Khoảng MMR chấp nhận lúc mới vào (±). */
  window?: number;
  /** Mỗi lần nới thêm bao nhiêu (±). */
  widen?: number;
  /** Bao lâu nới một lần (giây). */
  widenEvery?: number;
  /** Chờ bao lâu thì cho bot vào (giây). Master Plan: 20–30 giây. */
  botAfter?: number;
}

export const QUEUE_DEFAULTS: Required<QueueOptions> = { window: 100, widen: 100, widenEvery: 10, botAfter: 25 };

export class RankedQueue {
  readonly o: Required<QueueOptions>;
  private q = new Map<string, QueueEntry>();

  constructor(o: QueueOptions = {}) {
    this.o = { ...QUEUE_DEFAULTS, ...o };
  }

  get size(): number { return this.q.size; }
  has(uid: string): boolean { return this.q.has(uid); }
  entries(): QueueEntry[] { return [...this.q.values()]; }

  /** Vào hàng chờ. Đã có mặt thì giữ chỗ cũ (thời gian chờ không bị tính lại), trả false. */
  join(e: Omit<QueueEntry, 'since'>, now: number): boolean {
    if (this.q.has(e.uid)) return false;
    this.q.set(e.uid, { ...e, since: now });
    return true;
  }

  leave(uid: string): boolean { return this.q.delete(uid); }

  /** Khoảng MMR chấp nhận của một người sau khi đã chờ một lúc. */
  windowOf(e: QueueEntry, now: number): number {
    const steps = Math.floor(Math.max(0, now - e.since) / this.o.widenEvery);
    return this.o.window + steps * this.o.widen;
  }

  /**
   * Ghép những ai ghép được lúc này và bỏ họ khỏi hàng chờ.
   * Người chờ lâu nhất được ghép trước, với người gần MMR nhất mà cả hai cùng chấp nhận.
   * Ai chờ quá botAfter mà chưa có người thì được ghép với bot.
   */
  tick(now: number): Pairing[] {
    const out: Pairing[] = [];
    const list = [...this.q.values()].sort((x, y) => x.since - y.since || (x.uid < y.uid ? -1 : 1));
    const taken = new Set<string>();
    for (const a of list) {
      if (taken.has(a.uid)) continue;
      let best: QueueEntry | null = null;
      for (const b of list) {
        if (b === a || taken.has(b.uid)) continue;
        const d = Math.abs(a.mmr - b.mmr);
        if (d > this.windowOf(a, now) || d > this.windowOf(b, now)) continue;
        if (!best || d < Math.abs(a.mmr - best.mmr)) best = b;
      }
      if (best) {
        taken.add(a.uid); taken.add(best.uid);
        out.push({ kind: 'pair', a, b: best });
      } else if (now - a.since >= this.o.botAfter) {
        taken.add(a.uid);
        out.push({ kind: 'bot', a });
      }
    }
    for (const uid of taken) this.q.delete(uid);
    return out;
  }
}
