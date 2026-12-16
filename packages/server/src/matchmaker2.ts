// Hàng chờ đôi 2v2 (Ngày 5, PR 3). Lớp thuần, không biết gì về mạng: phòng hàng chờ gọi join/leave rồi tick định kỳ.
// Đơn vị xếp hàng là "nhóm": một người lẻ hoặc một cặp tự lập (luôn cùng đội).
//
// - Ưu tiên đủ 4 người thật. Ưu tiên cặp tự lập gặp cặp tự lập. Hai người lẻ thì chia hai đội khi có thể.
// - MMR tìm đối thủ của một cặp = 60% người cao + 40% người thấp (chỉ để tìm đối thủ, không dùng tính Elo).
// - Khoảng MMR chấp nhận nới ±100/200/300/400 ở giây 0/8/15/20.
// - Chờ lâu thì thêm bot: từ giây 10 nhận 3 người + 1 bot, từ giây 20 nhận 2 + 2, từ giây 25 nhận 1 + 3.
//   Có bot thì trận không tính MMR (kind hang_bot), máy khách được báo trước khi vào trận.
// Đồng hồ (giây) truyền vào để kiểm thử không phải chờ thật.

export type Mode2 = 'doi_hang' | 'doi_thuong';

export interface Member2 { uid: string; name: string; char?: string; mmr: number }

export interface Group2 {
  /** Mã nhóm trong hàng (uid người lẻ, hoặc mã nhóm tự lập). */
  id: string;
  mode: Mode2;
  members: Member2[];
  /** Cặp tự lập (mời qua link). */
  party: boolean;
  since: number;
}

export interface Team2 { members: Member2[]; party: string | null; bots: number }

export interface Match2 {
  mode: Mode2;
  /** Các nhóm đã lấy ra khỏi hàng. */
  groups: Group2[];
  teams: [Team2, Team2];
  bots: number;
}

export interface Queue2Options {
  /** [giây, khoảng ±MMR] tăng dần. */
  windows?: readonly (readonly [number, number])[];
  /** [giây chờ, số người thật tối thiểu] để thêm bot. */
  botPlan?: readonly (readonly [number, number])[];
  /** Chênh MMR tối đa trong một cặp xếp hạng. */
  pairGap?: number;
  /** Trọng số MMR người cao trong cặp. */
  highWeight?: number;
}

export const QUEUE2_DEFAULTS: Required<Queue2Options> = {
  windows: [[0, 100], [8, 200], [15, 300], [20, 400]],
  botPlan: [[10, 3], [20, 2], [25, 1]],
  pairGap: 400,
  highWeight: 0.6,
};

export class DoublesQueue {
  readonly o: Required<Queue2Options>;
  private q = new Map<string, Group2>();

  constructor(o: Queue2Options = {}) { this.o = { ...QUEUE2_DEFAULTS, ...o }; }

  get size(): number { return this.q.size; }
  has(id: string): boolean { return this.q.has(id); }
  groups(): Group2[] { return [...this.q.values()]; }
  /** Có uid này trong hàng không (ở bất kỳ nhóm nào). */
  hasUid(uid: string): boolean { for (const g of this.q.values()) if (g.members.some((m) => m.uid === uid)) return true; return false; }

  /** MMR để tìm đối thủ: người lẻ là MMR của mình; cặp là 60% người cao + 40% người thấp. */
  groupMmr(g: Pick<Group2, 'members'>): number {
    if (g.members.length === 1) return g.members[0].mmr;
    const [hi, lo] = [...g.members].map((m) => m.mmr).sort((a, b) => b - a);
    return this.o.highWeight * hi + (1 - this.o.highWeight) * lo;
  }

  /** Cặp xếp hạng chênh quá pairGap thì không vào được xếp hạng (vẫn chơi thường được). */
  pairAllowed(members: Member2[], mode: Mode2): boolean {
    if (mode !== 'doi_hang' || members.length < 2) return true;
    return Math.abs(members[0].mmr - members[1].mmr) <= this.o.pairGap;
  }

  /** Vào hàng. Đã có mặt (cùng mã nhóm hoặc trùng người) thì không vào, trả false. */
  join(g: Omit<Group2, 'since'>, now: number): boolean {
    if (this.q.has(g.id) || g.members.some((m) => this.hasUid(m.uid))) return false;
    if (g.members.length < 1 || g.members.length > 2) return false;
    if (!this.pairAllowed(g.members, g.mode)) return false;
    this.q.set(g.id, { ...g, members: g.members.map((m) => ({ ...m })), since: now });
    return true;
  }

  leave(id: string): boolean { return this.q.delete(id); }

  windowOf(g: Group2, now: number): number {
    let w = this.o.windows[0][1];
    for (const [t, v] of this.o.windows) if (now - g.since >= t) w = v;
    return w;
  }

  /** Số người thật tối thiểu để ghép (có bot lấp phần còn lại) sau khi nhóm chờ lâu nhất đã chờ `wait` giây. */
  minHumans(wait: number): number {
    let n = 4;
    for (const [t, k] of this.o.botPlan) if (wait >= t) n = Math.min(n, k);
    return n;
  }

  private ok(a: Group2, b: Group2, now: number): boolean {
    if (a.mode !== b.mode) return false;
    const d = Math.abs(this.groupMmr(a) - this.groupMmr(b));
    return d <= this.windowOf(a, now) && d <= this.windowOf(b, now);
  }

  /** Ghép những trận ghép được lúc này và bỏ các nhóm đó khỏi hàng. */
  tick(now: number): Match2[] {
    const out: Match2[] = [];
    const list = [...this.q.values()].sort((x, y) => x.since - y.since || (x.id < y.id ? -1 : 1));
    const taken = new Set<string>();
    for (const a of list) {
      if (taken.has(a.id)) continue;
      const free = list.filter((g) => g !== a && !taken.has(g.id) && this.ok(a, g, now));
      const m = this.full(a, free, now) ?? this.withBots(a, free, now);
      if (!m) continue;
      for (const g of m.groups) taken.add(g.id);
      out.push(m);
    }
    for (const id of taken) this.q.delete(id);
    return out;
  }

  /** Bốn người thật: cặp gặp cặp trước, rồi cặp gặp hai người lẻ, rồi bốn người lẻ. */
  private full(a: Group2, free: Group2[], now: number): Match2 | null {
    const pairs = free.filter((g) => g.members.length === 2);
    const solos = free.filter((g) => g.members.length === 1);
    const near = (xs: Group2[], ref: number) => [...xs].sort((x, y) => Math.abs(this.groupMmr(x) - ref) - Math.abs(this.groupMmr(y) - ref));
    const ref = this.groupMmr(a);
    if (a.members.length === 2) {
      const p = near(pairs, ref)[0];
      if (p) return this.make(a.mode, [a, p], [[a], [p]], 0);
      const two = this.solosPair(near(solos, ref), ref, now);
      if (two) return this.make(a.mode, [a, ...two], [[a], two], 0);
      return null;
    }
    // a là người lẻ: một cặp + một người lẻ nữa, hoặc ba người lẻ nữa
    const p = near(pairs, ref)[0];
    const s = near(solos, ref)[0];
    if (p && s && this.ok(p, s, now)) return this.make(a.mode, [a, p, s], [[p], [a, s]], 0);
    const ss = near(solos, ref);
    if (ss.length >= 3) {
      const four = [a, ...ss.slice(0, 3)];
      return this.make(a.mode, four, this.balance(four), 0);
    }
    return null;
  }

  /** Hai người lẻ cùng chấp nhận nhau để thành một đội. */
  private solosPair(solos: Group2[], _ref: number, now: number): Group2[] | null {
    for (let i = 0; i < solos.length; i++) for (let j = i + 1; j < solos.length; j++) if (this.ok(solos[i], solos[j], now)) return [solos[i], solos[j]];
    return null;
  }

  /** Bốn người lẻ: cao nhất + thấp nhất gặp hai người giữa. */
  private balance(g: Group2[]): [Group2[], Group2[]] {
    const s = [...g].sort((x, y) => this.groupMmr(y) - this.groupMmr(x));
    return [[s[0], s[3]], [s[1], s[2]]];
  }

  /** Thiếu người: thêm bot theo lịch chờ của nhóm a. */
  private withBots(a: Group2, free: Group2[], now: number): Match2 | null {
    const need = this.minHumans(now - a.since);
    if (need >= 4) return null;
    const ref = this.groupMmr(a);
    const near = [...free].sort((x, y) => Math.abs(this.groupMmr(x) - ref) - Math.abs(this.groupMmr(y) - ref));
    // gom thêm người tới khi đủ 3 (nhiều nhất có thể, không quá 3 vì 4 đã xét)
    const picked: Group2[] = [a];
    let n = a.members.length;
    for (const g of near) {
      if (n + g.members.length > 3) continue;
      if (!picked.every((p) => this.ok(p, g, now))) continue;
      picked.push(g); n += g.members.length;
      if (n === 3) break;
    }
    if (n < need) return null;
    const bots = 4 - n;
    const pairs = picked.filter((g) => g.members.length === 2);
    const solos = picked.filter((g) => g.members.length === 1);
    let teams: [Group2[], Group2[]];
    if (pairs.length) teams = [[pairs[0]], solos]; // cặp một đội; người lẻ (nếu có) sang đội kia cùng bot
    else if (solos.length === 3) { const s = [...solos].sort((x, y) => this.groupMmr(y) - this.groupMmr(x)); teams = [[s[0], s[2]], [s[1]]]; }
    else teams = [[solos[0]], solos.slice(1)]; // hai người lẻ: chia hai đội; một người: đội kia toàn bot
    return this.make(a.mode, picked, teams, bots);
  }

  private make(mode: Mode2, groups: Group2[], t: [Group2[], Group2[]], bots: number): Match2 {
    const team = (gs: Group2[]): Team2 => {
      const members = gs.flatMap((g) => g.members.map((m) => ({ ...m })));
      const pg = gs.find((g) => g.party);
      return { members, party: pg ? pg.id : null, bots: 2 - members.length };
    };
    return { mode, groups, teams: [team(t[0]), team(t[1])], bots };
  }
}
