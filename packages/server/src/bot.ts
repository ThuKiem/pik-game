// Bot lấp chỗ trong phòng xếp hạng (Master Plan 4.2): chạy ngay trong phòng trên máy chủ,
// chân tay là AutoPlayer (chỉ đọc sự kiện công khai, gửi move, serve, hit như máy khách thật),
// còn quyết định cú đánh và kiểu giao lấy từ AI của chế độ chơi với máy (pickIntent, pickServe, pickKind).
// Ý định của bot đi qua đúng các bước kiểm của trọng tài như của người thật, nên bot không đánh được cú người không đánh được.

import { AutoPlayer, type Action } from './autoplayer.ts';
import { AI_LEVELS, COURT, RUN_L4, pickIntent, pickKind, pickServe, type AiLevel, type Rand, type Side } from './shared.js';
import type { EngineEvent, MatchEngine } from './engine.ts';

/** Chiều cao nhân vật dùng cho pickKind (mét). */
const BOT_H = 1.62;

export class BotPlayer {
  readonly side: Side;
  readonly level: AiLevel;
  readonly auto: AutoPlayer;
  private foeZ = COURT.L / 2;

  constructor(side: Side, level: AiLevel, rand: Rand) {
    this.side = side;
    this.level = level;
    const L = AI_LEVELS[level];
    this.auto = new AutoPlayer({
      side, rand,
      maxSp: 4.2 * RUN_L4 * L.sp,
      react: L.react,
      // mức dễ bỏ bóng nhiều hơn; Pro gần như không bỏ
      skip: Math.min(0.3, L.err * 0.9),
      serveDelay: 1,
      chooseShot: ({ P, volley }) => {
        const intent = pickIntent(level, this.foeZ, Math.abs(P.z), rand);
        const kind = pickKind(intent, volley && P.y > 1.4 ? 'smash' : 'fh', P, this.foeZ, BOT_H);
        // độ lệch nhịp: mức dễ hay đánh sớm hoặc muộn hơn
        const rel = (rand() - 0.5) * 2 * L.err;
        return { kind, aim: (rand() - 0.5) * 1.2, rel };
      },
      chooseServe: () => ({ k: pickServe(level, rand), aim: (rand() - 0.5) * 0.8 }),
    });
  }

  /** Nhận sự kiện của trọng tài (bot ở ngay trong máy chủ nên không có trễ mạng). */
  onEvent(ev: EngineEvent, now: number): void { this.auto.onEvent(ev, now); }

  /** Bước thời gian: đưa ý định của bot vào trọng tài. */
  tick(engine: MatchEngine, foePos: { z: number }): void {
    this.foeZ = Math.abs(foePos.z);
    for (const a of this.auto.tick(engine.now)) this.apply(engine, a);
  }

  private apply(engine: MatchEngine, a: Action): void {
    if (a.type === 'move') engine.move(this.side, { x: a.x, z: a.z, t: a.t });
    else if (a.type === 'serve') engine.serve(this.side, { k: a.k, aim: a.aim });
    else engine.hit(this.side, { t: a.t, kind: a.kind, aim: a.aim, rel: a.rel });
  }
}
