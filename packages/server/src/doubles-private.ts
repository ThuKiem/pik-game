// Phòng riêng 2v2 (pik_doi_phong). Xem docs/danh-doi-2v2.md mục 6a.
//
// - Bốn ô, hai đội (ô 0, 1 là đội A; ô 2, 3 là đội B). Mỗi ô: trống, người thật hoặc BOT.
// - Chủ phòng chọn luật (Chuẩn, Nhanh), độ khó BOT, thêm hoặc bỏ BOT, mời ra, giao chủ phòng, bắt đầu.
// - Trận là loại 'ban': không Sao, không MMR, không nhiệm vụ, không XP Pass, không khóa hàng khi bỏ trận
//   (pik_record_match2 ghi reason 'friend', counts false).
// - Phòng sống qua nhiều trận: sau trận mọi người về phòng, đổi đội rồi đấu lại với cùng mã.
// - uid chỉ lấy từ vé doi_ban có chữ ký. Một tài khoản chỉ ở một chỗ (dùng chung holders với hàng chờ và nhóm).

import { randomUUID } from 'node:crypto';
import { Room, matchMaker, type Client } from '@colyseus/core';
import { doubles, type DoublesSpec, type SeatSpec } from './doubles-room.ts';
import { AI_LEVELS, TEAM_SEATS, type AiLevel, type Rules } from './shared.js';
import { MMR_START } from './rating.ts';
import { queue2, holders, fail, checkTicket, cleanName, createMatch, matchedMsg, takeCode, freeCode, limitLobby, type Holder } from './doubles-queue.ts';

export const ROOM_DOUBLES_PRIVATE = 'pik_doi_phong';
const LEVELS: AiLevel[] = ['easy', 'mid', 'hard', 'pro'];

export const privateRoom = {
  /** Phòng không ai bắt đầu trận trong ngần này giây thì đóng. */
  idleS: 1800,
  /** Đang đấu mà rớt khỏi phòng riêng: giữ chỗ đến khi trận xong (tối đa ngần này giây). */
  playRejoinS: 900,
  /** Nhịp xem phòng trận đã đóng chưa (ms). */
  watchMs: 2000,
};

interface Mate {
  uid: string; name: string; char: string; client: Client; holder: Holder;
  ready: boolean; off: boolean;
  /** Còn ở trận vừa bắt đầu (chưa về phòng). */
  away: boolean;
}
type Slot = { kind: 'human'; m: Mate } | { kind: 'bot' } | null;
const maxLevel = () => LEVELS[LEVELS.indexOf(doubles.maxBot)] ?? 'mid';
const levelOk = (l: unknown): l is AiLevel => LEVELS.includes(l as AiLevel) && LEVELS.indexOf(l as AiLevel) <= LEVELS.indexOf(maxLevel());

export class DoublesPrivateRoom extends Room {
  maxClients = 4;
  private slots: Slot[] = [null, null, null, null];
  private host: Mate | null = null;
  rules: Rules = 'fast';
  level: AiLevel = 'easy';
  private phase: 'lobby' | 'starting' | 'playing' = 'lobby';
  private matchRoom: string | null = null;
  private round = 0;
  private idle: { clear(): void } | null = null;

  private forgetRate: (id: string) => void = () => {};

  onCreate() {
    this.forgetRate = limitLobby(this);
    this.roomId = takeCode();
    this.level = levelOk('mid') ? 'mid' : 'easy';
    this.touch();
    // trận xong (phòng trận đã đóng): ai chưa về cũng được đưa về phòng
    this.clock.setInterval(() => {
      if (this.phase === 'playing' && this.matchRoom && !matchMaker.getLocalRoomById(this.matchRoom)) this.backToLobby();
    }, privateRoom.watchMs);
    const isHost = (c: Client) => this.host?.client === c;
    const lobby = () => this.phase === 'lobby';
    const me = (c: Client) => this.mates().find((x) => x.client === c);
    this.onMessage('seat', (c, m) => {
      const x = me(c), i = Number(m?.slot);
      if (!x || !lobby() || !(i >= 0 && i < 4) || this.slots[i]) return;
      this.slots[this.slotOf(x)] = null;
      this.slots[i] = { kind: 'human', m: x };
      this.push();
    });
    this.onMessage('bot', (c, m) => {
      const i = Number(m?.slot);
      if (!isHost(c) || !lobby() || !(i >= 0 && i < 4)) return;
      const s = this.slots[i];
      if (m?.on === false) { if (s?.kind === 'bot') this.slots[i] = null; }
      else if (!s) this.slots[i] = { kind: 'bot' };
      this.push();
    });
    // thêm BOT vào mọi chỗ trống
    this.onMessage('fill', (c) => {
      if (!isHost(c) || !lobby()) return;
      for (let i = 0; i < 4; i++) if (!this.slots[i]) this.slots[i] = { kind: 'bot' };
      this.push();
    });
    this.onMessage('level', (c, m) => {
      if (!isHost(c) || !lobby() || !levelOk(m?.level)) return;
      this.level = m.level;
      this.push();
    });
    this.onMessage('rules', (c, m) => {
      if (!isHost(c) || !lobby() || (m?.rules !== 'std' && m?.rules !== 'fast') || m.rules === this.rules) return;
      this.rules = m.rules;
      this.unready(); // đổi luật: mọi người xác nhận lại
      this.push();
    });
    this.onMessage('ready', (c, m) => {
      const x = me(c);
      if (!x || x === this.host || !lobby()) return;
      x.ready = m?.ready !== false;
      this.push();
    });
    this.onMessage('kick', (c, m) => {
      const s = this.slots[Number(m?.slot)];
      if (!isHost(c) || !lobby() || s?.kind !== 'human' || s.m === this.host) return;
      this.expel(s.m, 4007);
    });
    this.onMessage('lead', (c, m) => {
      const s = this.slots[Number(m?.slot)];
      if (!isHost(c) || !lobby() || s?.kind !== 'human' || s.m.off || s.m === this.host) return;
      this.makeHost(s.m);
      this.push();
    });
    this.onMessage('start', (c) => { if (isHost(c)) void this.start(); });
    // về phòng sau trận (máy khách gửi khi rời màn kết quả). again: muốn đấu lại ngay (sẵn sàng)
    this.onMessage('back', (c, m) => {
      const x = me(c);
      if (!x) return;
      x.away = false;
      if (x !== this.host) x.ready = m?.again === true;
      if (this.phase === 'playing' && !this.mates().some((y) => y.away)) this.backToLobby();
      else this.push();
    });
    this.onMessage('disband', (c) => {
      if (!isHost(c)) return;
      for (const x of this.mates()) this.expel(x, 4008);
    });
    this.onMessage('*', (c, type) => c.send('reject', { type: String(type), reason: 'unknown-message' }));
  }

  onDispose() {
    freeCode(this.roomId);
    for (const x of this.mates()) if (holders.get(x.uid) === x.holder) holders.delete(x.uid);
  }

  async onJoin(client: Client, options: { ticket?: unknown; name?: unknown; char?: unknown; wait3d?: boolean } = {}) {
    if (this.phase !== 'lobby') throw fail('room-busy', 'phòng đang trong trận, chờ trận xong rồi vào');
    const t = checkTicket(options.ticket, ['doi_ban']);
    const uid = t.sub;
    if (holders.has(uid) || queue2.q.hasUid(uid)) throw fail('busy', 'tài khoản này đang ở hàng chờ, nhóm hoặc phòng khác');
    // chỗ trống đầu tiên; hết chỗ trống thì thay một BOT
    let i = this.slots.findIndex((s) => !s);
    if (i < 0) i = this.slots.findIndex((s) => s?.kind === 'bot');
    if (i < 0) throw fail('room-full', 'phòng đã đủ 4 người');
    const h: Holder = { client, room: this, wait3d: options.wait3d === true, groupId: this.roomId };
    holders.set(uid, h);
    const x: Mate = { uid, name: cleanName(options.name), char: String(options.char ?? ''), client, holder: h, ready: false, off: false, away: false };
    this.slots[i] = { kind: 'human', m: x };
    if (!this.host) { this.host = x; x.ready = true; }
    this.push();
  }

  /** Rớt mạng: giữ chỗ. Đang đấu thì giữ đến khi trận xong (người đó vẫn có thể ở trận). */
  async onDrop(client: Client) {
    const x = this.mates().find((y) => y.client === client);
    if (!x) return;
    x.off = true;
    if (x !== this.host && this.phase === 'lobby') x.ready = false;
    // Chủ phòng rớt mạng vẫn giữ quyền (tải lại trang, đổi mạng): phòng chưa bắt đầu được khi có người mất kết nối,
    // nên không cần chuyển ngay. Hết thời gian giữ chỗ (onLeave) mới chuyển cho người đang có mặt.
    this.push();
    try { await this.allowReconnection(client, this.phase === 'lobby' ? queue2.partyRejoinS : privateRoom.playRejoinS); } catch { /* hết hạn: onLeave */ }
  }

  onReconnect(client: Client) {
    const x = this.mates().find((y) => y.client.sessionId === client.sessionId);
    if (!x) return;
    x.client = client; x.holder.client = client; x.off = false;
    if (!this.host || this.host.off) this.makeHost(x);
    this.push();
  }

  onLeave(client: Client) {
    this.forgetRate(client.sessionId);
    const x = this.mates().find((y) => y.client.sessionId === client.sessionId);
    if (!x) return;
    if (holders.get(x.uid) === x.holder) holders.delete(x.uid);
    this.slots[this.slotOf(x)] = null;
    if (this.host === x) { this.host = null; const y = this.mates().find((z) => !z.off) ?? this.mates()[0]; if (y) this.makeHost(y); }
    if (!this.mates().length) { this.disconnect(); return; }
    if (this.phase === 'playing' && !this.mates().some((y) => y.away)) this.backToLobby();
    else this.push();
  }

  /** Mời ra hoặc hủy phòng: bỏ khỏi phòng ngay (không giữ chỗ chờ vào lại), trả tài khoản, rồi mới đóng kết nối. */
  private expel(x: Mate, code: number) {
    if (holders.get(x.uid) === x.holder) holders.delete(x.uid);
    this.slots[this.slotOf(x)] = null;
    if (this.host === x) { this.host = null; const y = this.mates().find((z) => !z.off); if (y) this.makeHost(y); }
    x.client.leave(code);
    if (!this.mates().length) void this.disconnect();
    else this.push();
  }

  private mates(): Mate[] { return this.slots.flatMap((s) => (s?.kind === 'human' ? [s.m] : [])); }
  private slotOf(x: Mate) { return this.slots.findIndex((s) => s?.kind === 'human' && s.m === x); }

  private makeHost(x: Mate) {
    this.host = x;
    x.ready = true;
    for (const y of this.mates()) if (y !== x) y.ready = false; // đổi chủ phòng: mọi người xác nhận lại
  }
  private unready() { for (const y of this.mates()) if (y !== this.host) y.ready = false; }

  /** Đóng phòng nếu lâu không ai bắt đầu trận. */
  private touch() {
    this.idle?.clear();
    this.idle = this.clock.setTimeout(() => {
      if (this.phase !== 'lobby') return;
      this.broadcast('cancel', { reason: 'Phòng đã đóng vì lâu không bắt đầu trận' });
      this.disconnect();
    }, privateRoom.idleS * 1000);
  }

  /** Lý do chưa bắt đầu được, hoặc '' nếu được. */
  private blocker(): string {
    if (this.slots.some((s) => !s)) return '[slots] Còn chỗ trống: mời thêm người hoặc thêm BOT';
    if (!this.mates().length) return '[slots] Phòng cần ít nhất một người';
    if (this.mates().some((x) => x.off)) return '[offline] Có người đang mất kết nối';
    if (this.mates().some((x) => !x.ready)) return '[not-ready] Có người chưa sẵn sàng';
    return '';
  }

  private async start() {
    if (this.phase !== 'lobby') return;
    const why = this.blocker();
    if (why) { this.host?.client.send('reject', { type: 'start', reason: why }); return; }
    this.phase = 'starting';
    this.lock();
    this.push();
    const level = levelOk(this.level) ? this.level : maxLevel();
    const seats: SeatSpec[] = [];
    [0, 1].forEach((team) => TEAM_SEATS[team].forEach((seat, i) => {
      const s = this.slots[team * 2 + i]!;
      seats.push(s.kind === 'human'
        ? { seat, uid: s.m.uid, token: randomUUID(), name: s.m.name, char: s.m.char, mmr: MMR_START, party: this.roomId }
        : { seat, bot: level, name: `BOT ${AI_LEVELS[level].name}` });
    }));
    const spec: DoublesSpec = { matchId: randomUUID(), kind: 'ban', rules: this.rules, seats, seed: (Math.random() * 2 ** 31) | 0 };
    try {
      const res = await createMatch(spec, (uid) => !!this.mates().find((x) => x.uid === uid)?.holder.wait3d);
      if (this.phase !== 'starting') return; // phòng đã đóng trong lúc tạo trận
      const r = [...res.values()][0] as { roomId?: string; room?: { roomId?: string } } | undefined;
      this.matchRoom = r?.roomId ?? r?.room?.roomId ?? null;
      this.phase = 'playing';
      this.round++;
      for (const x of this.mates()) {
        x.away = true;
        x.client.send('matched', { ...matchedMsg(spec, x.uid, res.get(x.uid)), round: this.round, room: this.roomId });
      }
      this.push();
    } catch (e) {
      console.error('tạo trận phòng riêng lỗi', e);
      if (this.phase !== 'starting') return;
      this.phase = 'lobby';
      this.unlock();
      for (const x of this.mates()) x.client.send('match-failed', { reason: 'Máy chủ chưa tạo được trận. Thử lại.' });
      this.push();
    }
  }

  private backToLobby() {
    if (this.phase === 'lobby') return;
    this.phase = 'lobby';
    this.matchRoom = null;
    for (const x of this.mates()) { x.away = false; }
    this.unlock();
    this.touch();
    this.push();
  }

  private push() {
    const why = this.phase === 'lobby' ? this.blocker() : '';
    const view = this.slots.map((s, slot) => {
      const team = slot < 2 ? 0 : 1;
      if (!s) return { slot, team, kind: 'empty' };
      if (s.kind === 'bot') return { slot, team, kind: 'bot', name: `BOT ${AI_LEVELS[this.level].name}` };
      const x = s.m;
      return { slot, team, kind: 'human', name: x.name, char: x.char, host: x === this.host, ready: x.ready, conn: x.off ? 'off' : 'on', away: x.away };
    });
    for (const x of this.mates()) {
      if (x.off) continue;
      x.client.send('room', {
        code: this.roomId, you: this.slotOf(x), host: this.host ? this.slotOf(this.host) : -1,
        rules: this.rules, level: this.level, maxLevel: maxLevel(), phase: this.phase, round: this.round,
        rejoinS: queue2.partyRejoinS, blocker: why, slots: view,
      });
    }
  }
}
