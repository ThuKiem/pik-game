// Hàng chờ đôi (pik_doi_cho) và nhóm mời bạn (pik_doi_nhom), Ngày 5 PR 3. Xem docs/danh-doi-2v2.md mục 5, 6.
//
// - uid chỉ lấy từ vé có chữ ký (mode doi_hang, doi_thuong, doi_ban), không lấy từ dữ liệu máy khách tự khai.
// - Một tài khoản chỉ ở một chỗ: hàng chờ, nhóm hoặc trận đang ghép (tab thứ hai bị từ chối [busy]).
// - Ghép xong, máy chủ tạo phòng pik_doi_tran (khóa sẵn), giữ chỗ cho từng người rồi gửi 'matched'.
//   Lỗi tạo phòng hay giữ chỗ: báo 'match-failed', trả mọi người về trạng thái chưa chờ.
//   Người hủy trong lúc máy chủ đang tạo phòng thì không nhận trận đó; trận thiếu người tự hủy sau 20 giây.

import { randomUUID } from 'node:crypto';
import { Room, matchMaker, type Client, type IRoomCache } from '@colyseus/core';
import { DoublesQueue, type Match2, type Member2, type Mode2, type Queue2Options } from './matchmaker2.ts';
import { ROOM_DOUBLES, pendingDoubles, doubles, type DoublesSpec, type SeatSpec, type MatchKind } from './doubles-room.ts';
import { TicketError, TicketLedger, verifyTicket, type TicketClaims } from './ticket.ts';
import { botLevelFor } from './rating.ts';
import { AI_LEVELS, TEAM_SEATS, type AiLevel, type Rules } from './shared.js';
import { MMR_START } from './rating.ts';

export const ROOM_DOUBLES_QUEUE = 'pik_doi_cho';
export const ROOM_DOUBLES_PARTY = 'pik_doi_nhom';
export type Mode2Any = Mode2 | 'doi_ban';
const MODES: Mode2Any[] = ['doi_hang', 'doi_thuong', 'doi_ban'];

/** Kho MMR đôi và khóa hàng (PR 4 thay bằng Supabase). */
export interface Doubles2Store {
  getMmr2(uid: string): Promise<number>;
  /** Giờ mở khóa hàng đôi (ms), hoặc null. */
  lockedUntil(uid: string): Promise<number | null>;
}

export const memoryStore2 = { mmr: new Map<string, number>(), locks: new Map<string, number>() };

export const queue2 = {
  q: new DoublesQueue(),
  store: {
    async getMmr2(uid: string) { return memoryStore2.mmr.get(uid) ?? MMR_START; },
    async lockedUntil(uid: string) { const t = memoryStore2.locks.get(uid); return t && t > Date.now() ? t : null; },
  } as Doubles2Store,
  ticketSecret: '',
  requireVerified: false,
  tickets: new TicketLedger(),
  tickMs: 1000,
  now: () => performance.now() / 1000,
  /** Nhóm chưa vào trận sống tối đa (giây). */
  partyTtl: 600,
  /** Thành viên nhóm rớt mạng được giữ chỗ (giây). */
  partyRejoinS: 30,
  createMatchRoom: (matchId: string): Promise<IRoomCache> => matchMaker.createRoom(ROOM_DOUBLES, { matchId }),
  reserveSeat: (room: IRoomCache, seat: string, wait3d = false) => matchMaker.reserveSeatFor(room, { seat, wait3d }),
};

export function resetQueue2(o: Queue2Options = {}) { queue2.q = new DoublesQueue(o); holders.clear(); }

/** Ai đang giữ uid nào: người lẻ ở hàng chờ, hoặc thành viên một nhóm. */
interface Holder { client: Client; room: Room; wait3d: boolean; groupId: string | null }
const holders = new Map<string, Holder>();

const fail = (code: string, msg: string) => new Error(`[${code}] ${msg}`);

function checkTicket(token: unknown, modes: Mode2Any[]): TicketClaims {
  if (!queue2.ticketSecret) throw fail('off', 'máy chủ chưa có khóa vé vào trận');
  let last: unknown = null;
  for (const m of modes) {
    try {
      const c = verifyTicket(token, queue2.ticketSecret, m);
      if (queue2.requireVerified && m === 'doi_hang' && c.verified !== true) throw fail('unverified', 'cần xác nhận email trước khi chơi xếp hạng');
      if (!queue2.tickets.use(c)) throw fail('ticket-reused', 'vé này đã được dùng');
      return c;
    } catch (e) {
      if (e instanceof TicketError && e.code === 'mode') { last = e; continue; }
      if (e instanceof TicketError) throw fail('ticket', e.message);
      throw e;
    }
  }
  throw fail('ticket', last instanceof Error ? last.message : 'vé không hợp lệ');
}

async function checkLock(uid: string, mode: Mode2Any) {
  if (mode === 'doi_ban') return;
  const until = await queue2.store.lockedUntil(uid);
  if (until) {
    const d = new Date(until + 7 * 3600_000);
    throw fail('locked', `đang bị khóa hàng đôi đến ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`);
  }
}

const cleanName = (x: unknown, d = 'Người chơi') => String(x ?? '').slice(0, 24) || d;

// ---------- phòng hàng chờ (người lẻ) ----------

export class DoublesQueueRoom extends Room {
  maxClients = 2000;
  private uidOf = new Map<string, string>();

  onCreate() {
    this.clock.setInterval(() => { void runQueue2(); }, queue2.tickMs);
    this.clock.setInterval(() => this.status(), 2000);
    this.onMessage('*', (c, type) => c.send('reject', { type: String(type), reason: 'unknown-message' }));
  }

  async onJoin(client: Client, options: { ticket?: unknown; name?: unknown; char?: unknown; wait3d?: boolean } = {}) {
    const c = checkTicket(options.ticket, ['doi_hang', 'doi_thuong']);
    const uid = c.sub, mode = c.mode as Mode2;
    // giữ chỗ cho uid ngay, trước mọi lần chờ: tab thứ hai bị từ chối
    if (holders.has(uid) || queue2.q.hasUid(uid)) throw fail('busy', 'tài khoản này đang ở hàng chờ, nhóm hoặc trận khác');
    const h: Holder = { client, room: this, wait3d: options.wait3d === true, groupId: uid };
    holders.set(uid, h);
    this.uidOf.set(client.sessionId, uid);
    let mmr: number;
    try { await checkLock(uid, mode); mmr = await queue2.store.getMmr2(uid); }
    catch (e) { this.release(client, uid, h); throw e; }
    if (holders.get(uid) !== h) throw fail('busy', 'đã rời hàng chờ');
    queue2.q.join({ id: uid, mode, party: false, members: [{ uid, name: cleanName(options.name), char: String(options.char ?? ''), mmr }] }, queue2.now());
    client.send('queued', { mode, partySize: 1, botPlanS: queue2.q.o.botPlan.map((x) => x[0]) });
  }

  private status() {
    const now = queue2.now();
    for (const g of queue2.q.groups()) {
      for (const m of g.members) {
        const h = holders.get(m.uid);
        if (h?.room === this) h.client.send('waiting', { waitS: Math.floor(now - g.since), found: g.members.length, window: queue2.q.windowOf(g, now) });
      }
    }
  }

  onLeave(client: Client) {
    const uid = this.uidOf.get(client.sessionId);
    if (uid) this.release(client, uid, holders.get(uid));
  }

  private release(client: Client, uid: string, h: Holder | undefined) {
    this.uidOf.delete(client.sessionId);
    if (!h || h.client !== client || holders.get(uid) !== h) return;
    holders.delete(uid);
    queue2.q.leave(uid);
  }
}

let busy = false;
export async function runQueue2(): Promise<void> {
  if (busy) return;
  busy = true;
  try {
    const ms = queue2.q.tick(queue2.now()).map((m) => ({ m, hs: new Map(m.groups.flatMap((g) => g.members.map((x) => [x.uid, holders.get(x.uid)] as const))) }));
    for (const x of ms) await startQueued(x.m, x.hs).catch((e) => console.error('ghép trận đôi lỗi', e));
  } finally { busy = false; }
}

/** Xếp người vào ghế: đội 0 là A1, A2; đội 1 là B1, B2; bot lấp chỗ trống. */
function seatSpecs(teams: { members: Member2[]; party: string | null }[], botLevel: AiLevel): SeatSpec[] {
  const out: SeatSpec[] = [];
  teams.forEach((t, team) => TEAM_SEATS[team].forEach((seat, i) => {
    const m = t.members[i];
    out.push(m ? { seat, uid: m.uid, token: randomUUID(), name: m.name, char: m.char, mmr: m.mmr, party: t.party }
      : { seat, bot: botLevel, name: `BOT ${AI_LEVELS[botLevel].name}` });
  }));
  return out;
}

export function kindOf(mode: Mode2Any, bots: number): MatchKind {
  if (mode === 'doi_ban') return 'ban';
  if (mode === 'doi_thuong') return 'thuong';
  return bots > 0 ? 'hang_bot' : 'hang';
}

/** Tạo phòng trận, giữ chỗ cho từng người thật rồi trả chỗ giữ theo uid. Lỗi thì ném. */
async function createMatch(spec: DoublesSpec, wait3d: (uid: string) => boolean): Promise<Map<string, unknown>> {
  pendingDoubles.set(spec.matchId, spec);
  let room: IRoomCache | null = null;
  try {
    room = await queue2.createMatchRoom(spec.matchId);
    const res = new Map<string, unknown>();
    for (const s of spec.seats) if (s.uid) res.set(s.uid, await queue2.reserveSeat(room, s.token!, wait3d(s.uid)));
    return res;
  } catch (e) {
    pendingDoubles.delete(spec.matchId);
    if (room) matchMaker.getLocalRoomById(room.roomId)?.disconnect();
    throw e;
  }
}

function matchedMsg(spec: DoublesSpec, uid: string, reservation: unknown) {
  const me = spec.seats.find((s) => s.uid === uid)!;
  const bots = spec.seats.filter((s) => !s.uid).length;
  return {
    reservation, mySeat: me.seat, kind: spec.kind, rules: spec.rules,
    seats: spec.seats.map((s) => ({ seat: s.seat, name: s.name, char: s.char ?? null, bot: s.uid ? null : s.bot, party: s.party ?? null })),
    bots, mmrCounted: spec.kind === 'hang',
  };
}

async function startQueued(m: Match2, hs: Map<string, Holder | undefined>) {
  const all = m.teams.flatMap((t) => t.members);
  const avg = all.reduce((s, x) => s + x.mmr, 0) / all.length;
  const lvl = capLevel(botLevelFor(avg));
  const spec: DoublesSpec = { matchId: randomUUID(), kind: kindOf(m.mode, m.bots), rules: 'fast', seats: seatSpecs(m.teams, lvl), seed: (Math.random() * 2 ** 31) | 0 };
  let res: Map<string, unknown>;
  try { res = await createMatch(spec, (uid) => !!hs.get(uid)?.wait3d); }
  catch (e) {
    console.error(`tạo trận đôi ${spec.matchId} lỗi`, e);
    for (const x of all) failFor(x.uid, hs.get(x.uid));
    return;
  }
  for (const x of all) {
    const h = hs.get(x.uid);
    // đã hủy (có thể đã vào hàng lại): không gửi trận này cho lượt chờ mới; chỗ trống làm trận tự hủy sau 20 giây
    if (!h || holders.get(x.uid) !== h) continue;
    holders.delete(x.uid);
    h.client.send('matched', matchedMsg(spec, x.uid, res.get(x.uid)));
    if (h.room instanceof DoublesPartyRoom) h.room.matched();
  }
}

function failFor(uid: string, h: Holder | undefined) {
  if (!h || holders.get(uid) !== h) return;
  h.client.send('match-failed', { reason: 'Máy chủ chưa tạo được trận. Vào hàng lại để thử tiếp.' });
  if (h.room instanceof DoublesPartyRoom) { h.room.unqueue(true); return; } // vẫn ở nhóm, chủ nhóm bấm tìm lại
  holders.delete(uid);
  queue2.q.leave(h.groupId ?? uid);
  h.client.leave(4005);
}

const capLevel = (l: AiLevel): AiLevel => (['easy', 'mid', 'hard', 'pro'].indexOf(l) > ['easy', 'mid', 'hard', 'pro'].indexOf(doubles.maxBot) ? doubles.maxBot : l);

// ---------- nhóm mời bạn ----------

interface PartyMember {
  uid: string; name: string; char: string; team: 0 | 1; mode: Mode2Any; client: Client; holder: Holder;
  /** MMR đôi đọc lúc vào nhóm, chỉ để hiện và báo trước chênh lệch khi chọn Xếp hạng (bấm tìm vẫn đọc lại). null: đang đọc. */
  mmr: number | null;
  /** Đồng đội bấm Sẵn sàng. Chủ nhóm luôn sẵn sàng. */
  ready: boolean;
  /** Đang chờ vào lại sau khi rớt mạng. */
  off: boolean;
}

/** Mã nhóm dễ đọc, dễ gõ: 6 ký tự, bỏ 0/O, 1/I/L. */
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const usedCodes = new Set<string>();
export function partyCode(rand: () => number = Math.random): string {
  for (;;) {
    let c = '';
    for (let i = 0; i < 6; i++) c += CODE_CHARS[Math.floor(rand() * CODE_CHARS.length)];
    if (!usedCodes.has(c)) return c;
  }
}

export class DoublesPartyRoom extends Room {
  maxClients = 4;
  private members: PartyMember[] = [];
  mode: Mode2Any = 'doi_hang';
  rules: Rules = 'fast';
  private queued = false;
  private starting = false;
  private done = false;
  /** Đang đọc khóa và MMR trước khi vào hàng chờ (find chưa xong). */
  private reading = false;
  /** Tăng mỗi lần tìm, hủy tìm hay đổi người lúc đang đọc MMR: lần đọc cũ xong muộn thì bỏ, không vào hàng chờ. */
  private findGen = 0;

  onCreate() {
    // mã mời = mã phòng, ngắn để đọc qua điện thoại hoặc gõ tay
    this.roomId = partyCode();
    usedCodes.add(this.roomId);
    this.clock.setTimeout(() => { if (!this.done) { this.broadcast('cancel', { reason: 'Nhóm đã hết hạn' }); this.disconnect(); } }, queue2.partyTtl * 1000);
    // hàng chờ chạy theo nhịp của mọi phòng đang có người chờ: nhóm vẫn được ghép khi không có phòng pik_doi_cho nào mở
    this.clock.setInterval(() => { if (this.queued) void runQueue2(); }, queue2.tickMs);
    this.clock.setInterval(() => {
      if (!this.queued) return;
      const now = queue2.now(), g = queue2.q.groups().find((x) => x.id === this.roomId);
      if (g) this.broadcast('waiting', { waitS: Math.floor(now - g.since), found: g.members.length, window: queue2.q.windowOf(g, now) });
    }, 2000);
    const lead = (c: Client) => this.members[0]?.client === c;
    this.onMessage('mode', (c, m) => {
      if (!lead(c) || this.queued || this.starting) return;
      const before = this.mode;
      if (MODES.includes(m?.mode)) this.mode = m.mode;
      if (m?.rules === 'std' || m?.rules === 'fast') this.rules = m.rules;
      // xếp hạng/thường: một đội; quay lại phòng bạn bè thì chia lại để mỗi đội tối đa 2 người
      if (this.mode !== 'doi_ban') this.sameTeam(); else this.splitTeams();
      if (this.mode !== before) { for (const x of this.members.slice(1)) x.ready = false; this.askTickets(); }
      this.push();
    });
    this.onMessage('team', (c, m) => {
      const me = this.members.find((x) => x.client === c);
      if (!me || this.mode !== 'doi_ban' || this.starting || (m?.team !== 0 && m?.team !== 1)) return;
      if (this.members.filter((x) => x.team === m.team && x !== me).length >= 2) return;
      me.team = m.team;
      this.push();
    });
    this.onMessage('ready', (c, m) => {
      const i = this.members.findIndex((x) => x.client === c);
      if (i <= 0 || this.queued || this.starting) return; // chủ nhóm luôn sẵn sàng
      this.members[i].ready = m?.ready !== false;
      this.push();
    });
    // chuyển trưởng nhóm cho người đang có mặt
    this.onMessage('lead', (c, m) => {
      if (!lead(c) || this.queued || this.starting) return;
      const i = Number(m?.slot);
      const v = this.members[i];
      if (!v || i === 0 || v.off) return;
      this.makeLeader(i);
      this.push();
    });
    // hủy nhóm: mọi người rời (mã đóng 4008), mã mời hết hiệu lực ngay
    this.onMessage('disband', (c) => {
      if (!lead(c) || this.starting || this.done) return;
      if (this.reading) this.stopReading();
      if (this.queued) this.unqueue();
      this.done = true;
      for (const m of this.members) if (m.client !== c) m.client.leave(4008);
      c.leave(4008);
    });
    this.onMessage('kick', (c, m) => {
      if (!lead(c) || this.queued || this.starting) return;
      const v = this.members[Number(m?.slot)];
      if (v && v.client !== c) v.client.leave(4007);
    });
    this.onMessage('ticket', (c, m) => {
      const me = this.members.find((x) => x.client === c);
      if (!me) return;
      try {
        const t = checkTicket(m?.ticket, MODES);
        if (t.sub !== me.uid) throw fail('ticket', 'vé không phải của bạn');
        me.mode = t.mode as Mode2Any;
        this.push();
      } catch (e) { c.send('reject', { type: 'ticket', reason: (e as Error).message }); }
    });
    this.onMessage('find', (c) => { if (lead(c)) void this.find(); });
    this.onMessage('cancel', (c) => {
      if (!lead(c)) return;
      if (this.reading) { this.stopReading(); this.push(); return; } // hủy lúc máy chủ còn đọc MMR
      this.unqueue(true);
    });
    this.onMessage('*', (c, type) => c.send('reject', { type: String(type), reason: 'unknown-message' }));
  }

  onDispose() { usedCodes.delete(this.roomId); }

  /** Số người tối đa: tìm trận (thường, xếp hạng) chỉ nhận cặp hai người. */
  private get cap() { return this.mode === 'doi_ban' ? 4 : 2; }

  async onJoin(client: Client, options: { ticket?: unknown; name?: unknown; char?: unknown; wait3d?: boolean } = {}) {
    if (this.queued || this.starting || this.done) throw fail('party-full', 'nhóm đang tìm trận');
    if (this.members.length >= this.cap) throw fail('party-full', 'nhóm đã đủ người');
    const t = checkTicket(options.ticket, MODES);
    const uid = t.sub;
    if (holders.has(uid) || queue2.q.hasUid(uid)) throw fail('busy', 'tài khoản này đang ở hàng chờ, nhóm hoặc trận khác');
    const h: Holder = { client, room: this, wait3d: options.wait3d === true, groupId: this.roomId };
    holders.set(uid, h);
    if (!this.members.length) this.mode = t.mode as Mode2Any;
    const team: 0 | 1 = this.mode === 'doi_ban' && this.members.filter((m) => m.team === 0).length >= 2 ? 1 : 0;
    this.members.push({ uid, name: cleanName(options.name), char: String(options.char ?? ''), team, mode: t.mode as Mode2Any, client, holder: h, mmr: null, ready: !this.members.length, off: false });
    if (t.mode !== this.mode) client.send('party-need-ticket', { slot: this.members.length - 1, mode: this.mode });
    this.push();
    // MMR chỉ để hiện và báo trước chênh lệch: đọc nền, không giữ người chờ (bấm tìm vẫn đọc lại)
    const me = this.members.at(-1)!;
    queue2.store.getMmr2(uid).then((mmr) => { if (this.members.includes(me)) { me.mmr = mmr; this.push(); } }, () => {});
  }

  /** Rớt mạng: giữ chỗ trong nhóm tối đa queue2.partyRejoinS giây. Đang tìm thì dừng tìm, vì người vắng không nhận được trận. */
  async onDrop(client: Client) {
    const i = this.members.findIndex((m) => m.client === client);
    if (i < 0 || this.done) return;
    const m = this.members[i];
    m.off = true;
    if (i > 0) m.ready = false;
    if (this.reading) this.stopReading();
    if (this.queued) this.unqueue();
    // trưởng nhóm rớt: chuyển cho người đang có mặt để nhóm không bị kẹt
    if (i === 0) { const j = this.members.findIndex((x) => !x.off); if (j > 0) this.makeLeader(j); }
    this.push();
    try { await this.allowReconnection(client, queue2.partyRejoinS); } catch { /* hết hạn: onLeave cho rời nhóm */ }
  }

  onReconnect(client: Client) {
    const m = this.members.find((x) => x.client.sessionId === client.sessionId);
    if (!m) return;
    m.client = client; m.holder.client = client; m.off = false;
    if (this.members[0] === m) m.ready = true;
    // máy chủ đổi chế độ lúc người này vắng: xin vé mới
    if (m.mode !== this.mode) client.send('party-need-ticket', { slot: this.members.indexOf(m), mode: this.mode });
    this.push();
  }

  onLeave(client: Client) {
    const i = this.members.findIndex((m) => m.client.sessionId === client.sessionId);
    if (i < 0) return;
    const m = this.members[i];
    if (holders.get(m.uid) === m.holder) holders.delete(m.uid);
    this.members.splice(i, 1);
    // rời lúc máy chủ còn đọc MMR: bỏ lần tìm đó, người đã rời không được ghép
    if (this.reading) this.stopReading();
    if (this.queued) this.unqueue(true);
    // trưởng nhóm rời: người kế tiếp (ưu tiên người đang có mặt) làm trưởng nhóm
    if (i === 0 && this.members.length) { const j = this.members.findIndex((x) => !x.off); if (j > 0) this.makeLeader(j); }
    if (this.members[0]) this.members[0].ready = true;
    if (!this.members.length) this.disconnect();
    else this.push();
  }

  private makeLeader(i: number) {
    const [m] = this.members.splice(i, 1);
    this.members.unshift(m);
    m.ready = true;
    for (const x of this.members.slice(1)) x.ready = false; // đổi trưởng nhóm: mọi người xác nhận lại
  }

  /** Người có vé khác chế độ của nhóm nhận yêu cầu lấy vé mới (máy khách tự xin vé rồi gửi 'ticket'). */
  private askTickets() {
    for (const [slot, m] of this.members.entries()) if (m.mode !== this.mode && !m.off) m.client.send('party-need-ticket', { slot, mode: this.mode });
  }

  private sameTeam() { for (const m of this.members) m.team = 0; }

  /** Phòng bạn bè: mỗi đội tối đa 2 người. Giữ đội đã chọn khi được, người vào sau của đội quá đông sang đội kia. */
  private splitTeams() {
    const n = [0, 0];
    for (const m of this.members) {
      if (n[m.team] >= 2) m.team = (1 - m.team) as 0 | 1;
      n[m.team]++;
    }
  }

  /** Bỏ lần đọc MMR đang chạy của find(). */
  private stopReading() {
    this.findGen++;
    this.reading = false;
    this.starting = false;
  }

  private push() {
    const leader = 0;
    const gap = this.mode === 'doi_hang' && this.members.length === 2 && this.members.every((m) => m.mmr != null)
      && !queue2.q.pairAllowed(this.members.map((m) => ({ uid: m.uid, name: m.name, mmr: m.mmr! })), 'doi_hang');
    for (const [you, m] of this.members.entries()) {
      m.client.send('party', {
        code: this.roomId, leader, you, mode: this.mode, rules: this.mode === 'doi_ban' ? this.rules : 'fast', queued: this.queued,
        max: this.cap, gap, rejoinS: queue2.partyRejoinS,
        members: this.members.map((x, slot) => ({ slot, name: x.name, char: x.char, team: x.team, ticketOk: x.mode === this.mode, ready: x.ready, conn: x.off ? 'off' : 'on', mmr: x.mmr })),
      });
    }
  }

  private async find() {
    if (this.queued || this.starting || !this.members.length) return;
    const bad = this.members.map((m, slot) => ({ m, slot })).filter((x) => x.m.mode !== this.mode);
    if (bad.length) { for (const x of bad) x.m.client.send('party-need-ticket', { slot: x.slot, mode: this.mode }); return; }
    if (this.members.some((m) => m.off)) { this.members[0].client.send('reject', { type: 'find', reason: '[offline] Đồng đội đang mất kết nối' }); return; }
    if (this.members.some((m) => !m.ready)) { this.members[0].client.send('reject', { type: 'find', reason: '[not-ready] Đồng đội chưa sẵn sàng' }); return; }
    if (this.mode === 'doi_ban') { await this.startFriends(); return; }
    if (this.members.length > 2) { this.members[0].client.send('reject', { type: 'find', reason: 'Tìm trận chỉ nhận nhóm tối đa 2 người' }); return; }
    this.starting = true;
    this.reading = true;
    const gen = ++this.findGen;
    const want = this.members.slice();
    let ms: Member2[];
    try {
      for (const m of want) await checkLock(m.uid, this.mode);
      ms = await Promise.all(want.map(async (m) => ({ uid: m.uid, name: m.name, char: m.char, mmr: await queue2.store.getMmr2(m.uid) })));
    } catch (e) {
      if (gen !== this.findGen) return; // đã hủy hoặc nhóm đổi: không báo lỗi của lần tìm cũ
      this.reading = false; this.starting = false;
      this.members[0]?.client.send('reject', { type: 'find', reason: (e as Error).message });
      return;
    }
    // chủ nhóm hủy, hoặc có người rời trong lúc đọc MMR: không vào hàng chờ
    if (gen !== this.findGen) return;
    this.reading = false;
    this.starting = false;
    if (!this.members.length || this.members.length !== ms.length || this.members.some((m, i) => m !== want[i] || m.uid !== ms[i]?.uid)) { this.push(); return; } // nhóm đổi trong lúc chờ
    if (!queue2.q.pairAllowed(ms, this.mode)) { this.members[0].client.send('reject', { type: 'find', reason: '[pair-gap] Hai bạn chênh MMR quá 400, hãy chơi trận thường' }); return; }
    const party = ms.length === 2;
    if (!queue2.q.join({ id: this.roomId, mode: this.mode, party, members: ms }, queue2.now())) return;
    this.queued = true;
    this.lock();
    for (const m of this.members) m.client.send('queued', { mode: this.mode, partySize: ms.length, botPlanS: queue2.q.o.botPlan.map((x) => x[0]) });
    this.push();
  }

  /** Phòng bạn bè: vào trận ngay, chỗ trống là bot. Không Sao, không MMR. */
  private async startFriends() {
    this.starting = true;
    this.lock();
    this.splitTeams(); // mỗi đội tối đa 2 ghế: không để ai không có chỗ
    const teams = [0, 1].map((t) => ({ members: this.members.filter((m) => m.team === t).map((m) => ({ uid: m.uid, name: m.name, char: m.char, mmr: MMR_START })), party: this.roomId }));
    const spec: DoublesSpec = { matchId: randomUUID(), kind: 'ban', rules: this.rules, seats: seatSpecs(teams, doubles.maxBot), seed: (Math.random() * 2 ** 31) | 0 };
    try {
      const res = await createMatch(spec, (uid) => !!this.members.find((m) => m.uid === uid)?.holder.wait3d);
      for (const m of this.members) {
        if (holders.get(m.uid) === m.holder) holders.delete(m.uid);
        m.client.send('matched', matchedMsg(spec, m.uid, res.get(m.uid)));
      }
      this.matched();
    } catch (e) {
      console.error('tạo phòng bạn bè lỗi', e);
      this.starting = false;
      this.unlock();
      for (const m of this.members) m.client.send('match-failed', { reason: 'Máy chủ chưa tạo được trận. Thử lại.' });
    }
  }

  /** Đã ghép xong: nhóm đóng sau ít giây (máy khách đã có chỗ giữ). */
  matched() {
    this.done = true;
    this.queued = false;
    this.clock.setTimeout(() => this.disconnect(), 5000);
  }

  /** Hủy tìm (chủ nhóm bấm hủy, có người rời, hoặc máy chủ không tạo được trận). */
  unqueue(byUser = false) {
    if (!this.queued) return;
    queue2.q.leave(this.roomId);
    this.queued = false;
    if (!this.done) this.unlock();
    // giữ lại chỗ của các thành viên (vẫn ở nhóm)
    for (const m of this.members) holders.set(m.uid, m.holder);
    if (byUser) this.push();
  }
}
