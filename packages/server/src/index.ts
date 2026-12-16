// Máy chủ trận đấu PIK!: Colyseus (WebSocket) và trang thử hai máy trên cùng một cổng.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { MatchRoom } from './room.ts';
import { QueueRoom, RankedMatchRoom, ROOM_QUEUE, ROOM_RANKED, ranked } from './ranked.ts';
import { storeFromEnv } from './store.ts';
import { TICKET_MIN_SECRET } from './ticket.ts';
import { DoublesRoom, DoublesTestRoom, ROOM_DOUBLES, ROOM_DOUBLES_TEST, doubles } from './doubles-room.ts';
import { store2FromEnv } from './store2.ts';
import { DoublesQueueRoom, DoublesPartyRoom, ROOM_DOUBLES_QUEUE, ROOM_DOUBLES_PARTY, queue2 } from './doubles-queue.ts';
import { DoublesPrivateRoom, ROOM_DOUBLES_PRIVATE } from './doubles-private.ts';

export { MatchRoom, config, RATE_LIMIT, rateLimit } from './room.ts';
export { MatchEngine, seededRand } from './engine.ts';
export { AutoPlayer } from './autoplayer.ts';
export { QueueRoom, RankedMatchRoom, ROOM_QUEUE, ROOM_RANKED, CLOSE_MATCH_FAILED, ranked, resetQueue, runQueue, matchRecordOf } from './ranked.ts';
export { RankedQueue, QUEUE_DEFAULTS } from './matchmaker.ts';
export { MemoryStore, SupabaseStore, storeFromEnv, QUALIFIED } from './store.ts';
export { BotPlayer } from './bot.ts';
export { DoublesEngine, ASSIGN_SPEED } from './doubles-engine.ts';
export { SeatAuto } from './seat-auto.ts';
export { SeatBot } from './doubles-bot.ts';
export { DoublesQueue, QUEUE2_DEFAULTS } from './matchmaker2.ts';
export { MemoryStore2, SupabaseStore2, store2FromEnv, record2Of, resultMessage, DOI_RULES } from './store2.ts';
export { DoublesQueueRoom, DoublesPartyRoom, ROOM_DOUBLES_QUEUE, ROOM_DOUBLES_PARTY, queue2, resetQueue2, runQueue2, kindOf, memoryStore2, lobbyRate, lobbyLeftovers } from './doubles-queue.ts';
export { DoublesPrivateRoom, ROOM_DOUBLES_PRIVATE, privateRoom } from './doubles-private.ts';
export { DoublesRoom, DoublesTestRoom, ROOM_DOUBLES, ROOM_DOUBLES_TEST, doubles, pendingDoubles, doublesFromEnv } from './doubles-room.ts';
export * from './ticket.ts';
export * from './rating.ts';
export * from './rewards.ts';

/** Tên phòng 1v1 mà máy khách gọi joinOrCreate. */
export const ROOM_1V1 = 'pik_1v1';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
const STATIC: Record<string, string> = {
  '/': path.join(here, '../public/index.html'),
  '/index.html': path.join(here, '../public/index.html'),
  '/client.js': path.join(here, '../public/client.js'),
  '/shared/pik-shared.js': path.join(root, 'site/shared/pik-shared.js'),
};
const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };

async function sdkPath(): Promise<string> {
  const { createRequire } = await import('node:module');
  const req = createRequire(import.meta.url);
  return path.join(path.dirname(req.resolve('@colyseus/sdk/package.json')), 'dist/colyseus.js');
}

export interface StartOptions {
  port?: number; host?: string; testPage?: boolean;
  /** Lấy kho kết quả theo biến môi trường (mặc định khi chạy thật). */
  storeFromEnv?: boolean;
  /** Mở phòng xếp hạng (pik_xep_hang, pik_hang_1v1). Mặc định tắt: khi tắt, máy khách không vào được hàng chờ. */
  ranked?: boolean;
  /** Khóa kiểm chữ ký vé vào trận (PIK_TICKET_SECRET). Không có khóa thì không ai vào được hàng chờ. */
  ticketSecret?: string;
  /** Chỉ nhận tài khoản đã xác nhận email (cờ `verified` trong vé). Mặc định tắt. */
  requireVerified?: boolean;
  /** Mở đánh đôi 2v2 thử (pik_doi_tran, pik_doi_thu). Mặc định tắt; main.ts bật bằng PIK_2V2=1 (không bao giờ ở production). */
  doubles?: boolean;
}

/**
 * Xếp hạng chỉ mở ở môi trường thử nghiệm cho tới khi Codex kiểm xong vé vào trận.
 * Mở khi PIK_RANKED=1 và có PIK_TICKET_SECRET (ít nhất 32 ký tự); PIK_ENV=production thì luôn tắt.
 */
export function rankedFromEnv(env: NodeJS.ProcessEnv = process.env): boolean {
  if (env.PIK_RANKED !== '1') return false;
  if ((env.PIK_ENV ?? '').toLowerCase() === 'production') {
    console.warn('PIK_ENV=production: bỏ qua PIK_RANKED=1, xếp hạng vẫn tắt');
    return false;
  }
  if ((env.PIK_TICKET_SECRET ?? '').length < TICKET_MIN_SECRET) {
    console.warn(`PIK_RANKED=1 nhưng thiếu PIK_TICKET_SECRET (ít nhất ${TICKET_MIN_SECRET} ký tự): xếp hạng vẫn tắt`);
    return false;
  }
  return true;
}

export async function startServer(opts: StartOptions = {}) {
  const hs = http.createServer();
  const gs = new Server({ transport: new WebSocketTransport({ server: hs }), greet: false });
  gs.define(ROOM_1V1, MatchRoom);
  if (opts.ranked) {
    gs.define(ROOM_QUEUE, QueueRoom);
    gs.define(ROOM_RANKED, RankedMatchRoom);
    if (opts.storeFromEnv) ranked.store = storeFromEnv();
    if (opts.ticketSecret !== undefined) ranked.ticketSecret = opts.ticketSecret;
    if (opts.requireVerified !== undefined) ranked.requireVerified = opts.requireVerified;
  }
  if (opts.doubles) {
    gs.define(ROOM_DOUBLES, DoublesRoom);
    gs.define(ROOM_DOUBLES_TEST, DoublesTestRoom);
    gs.define(ROOM_DOUBLES_QUEUE, DoublesQueueRoom);
    gs.define(ROOM_DOUBLES_PARTY, DoublesPartyRoom);
    gs.define(ROOM_DOUBLES_PRIVATE, DoublesPrivateRoom);
    if (opts.ticketSecret !== undefined) queue2.ticketSecret = opts.ticketSecret;
    if (opts.requireVerified !== undefined) queue2.requireVerified = opts.requireVerified;
    if (opts.storeFromEnv) { doubles.store = store2FromEnv(); queue2.store = doubles.store; }
  }
  const port = opts.port ?? 2567;
  await gs.listen(port, opts.host);
  const files = { ...STATIC };
  if (opts.testPage !== false) files['/colyseus.js'] = await sdkPath().catch(() => '');
  // Colyseus đã gắn xử lý HTTP của nó; trang thử được phục vụ trước, còn lại chuyển cho Colyseus.
  const colyseus = hs.listeners('request') as ((req: http.IncomingMessage, res: http.ServerResponse) => void)[];
  hs.removeAllListeners('request');
  hs.on('request', (req, res) => {
    const url = (req.url ?? '/').split('?')[0];
    const file = opts.testPage !== false && req.method === 'GET' ? files[url] : undefined;
    if (url === '/health') { res.writeHead(200, { 'content-type': 'text/plain' }); res.end('ok'); return; }
    if (!file) { for (const l of colyseus) l.call(hs, req, res); return; }
    readFile(file).then((buf) => {
      res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache' });
      res.end(buf);
    }, () => { res.writeHead(404); res.end(); });
  });
  const addr = hs.address();
  return { gs, hs, port: typeof addr === 'object' && addr ? addr.port : port, close: () => gs.gracefullyShutdown(false) };
}
