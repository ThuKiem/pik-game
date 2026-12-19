// Bot cho một ghế trận đôi: chân tay là SeatAuto (chỉ đọc sự kiện công khai), quyết định cú đánh và kiểu giao
// lấy từ AI của chế độ chơi với máy như bot 1v1 (bot.ts). Ý định đi qua đúng các bước kiểm của trọng tài.

import { SeatAuto } from './seat-auto.ts';
import type { Action } from './autoplayer.ts';
import { AI_LEVELS, COURT, RUN_L4, pickIntent, pickKind, pickServe, TEAM_SEATS, teamOf, type AiLevel, type Rand, type Seat, type Side } from './shared.js';
import type { DoublesEngine, Event2 } from './doubles-engine.ts';

const BOT_H = 1.62;

export class SeatBot {
  readonly seat: Seat;
  readonly level: AiLevel;
  readonly auto: SeatAuto;
  private foeZ = COURT.L / 2;

  constructor(seat: Seat, level: AiLevel, rand: Rand) {
    this.seat = seat;
    this.level = level;
    const L = AI_LEVELS[level];
    this.auto = new SeatAuto(seat, {
      rand,
      maxSp: 4.2 * RUN_L4 * L.sp,
      react: L.react,
      skip: Math.min(0.3, L.err * 0.9),
      serveDelay: 1,
      chooseShot: ({ P, volley }) => {
        const intent = pickIntent(level, this.foeZ, Math.abs(P.z), rand);
        const kind = pickKind(intent, volley && P.y > 1.4 ? 'smash' : 'fh', P, this.foeZ, BOT_H);
        return { kind, aim: (rand() - 0.5) * 1.2, rel: (rand() - 0.5) * 2 * L.err };
      },
      chooseServe: () => ({ k: pickServe(level, rand), aim: (rand() - 0.5) * 0.8 }),
    });
  }

  /** Vào thay giữa trận: đứng đúng chỗ của ghế và đọc lại lượt giao, cú đánh, phân công gần nhất. */
  takeOver(e: DoublesEngine): void {
    this.auto.pos.x = e.position(this.seat).x;
    this.auto.pos.z = e.position(this.seat).z;
    const evs = [e.lastServe, e.lastLaunch, e.lastAssign].filter((x): x is Event2 => !!x && (x.type !== 'launch' && x.type !== 'assign' || x.rallyId === e.rallyId));
    for (const ev of evs) {
      if (ev.type === 'serve') {
        // lượt giao đã dựng trước khi bot vào: chỉ lấy chỗ đứng và lượt giao, bot vẫn giao nếu là người giao
        this.auto.onEvent({ ...ev, pos: { ...ev.pos, [this.seat]: e.position(this.seat) } }, e.now);
      } else this.auto.onEvent(ev, e.now);
    }
  }

  onEvent(ev: Event2, now: number): void { this.auto.onEvent(ev, now); }

  tick(e: DoublesEngine): void {
    const foes = TEAM_SEATS[(1 - teamOf(this.seat)) as Side];
    this.foeZ = Math.min(...foes.map((s) => Math.abs(e.position(s).z)));
    for (const a of this.auto.tick(e.now)) this.apply(e, a);
  }

  private apply(e: DoublesEngine, a: Action): void {
    if (a.type === 'move') e.move(this.seat, { x: a.x, z: a.z, t: a.t });
    else if (a.type === 'serve') e.serve(this.seat, { k: a.k, aim: a.aim });
    else e.hit(this.seat, { t: a.t, kind: a.kind, aim: a.aim, rel: a.rel });
  }
}
