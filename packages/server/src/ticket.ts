// Vé vào trận (Master Plan 6.5 mục 6, get-match-ticket): JWT HS256 do Supabase ký bằng hàm SQL pik_match_ticket.
// Máy khách đăng nhập, gọi /rest/v1/rpc/pik_match_ticket, nhận vé rồi đưa vé khi vào hàng chờ xếp hạng.
// Máy chủ trận kiểm chữ ký bằng cùng khóa bí mật (PIK_TICKET_SECRET), nên uid là của tài khoản đã đăng nhập,
// không phải do máy khách tự khai. Tệp này chỉ dùng node:crypto để kiểm thử cơ sở dữ liệu dùng lại được.

import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';

export const TICKET_ISS = 'pik';
export const TICKET_AUD = 'pik-match';
/** Vé sống bao lâu (giây). Phải khớp với hàm SQL. */
export const TICKET_TTL = 60;
/** Lệch đồng hồ cho phép giữa Supabase và máy chủ trận (giây). */
export const TICKET_SKEW = 30;
/** Khóa ký phải dài ít nhất chừng này ký tự. */
export const TICKET_MIN_SECRET = 32;

export interface TicketClaims {
  iss: string; aud: string;
  /** Mã tài khoản Supabase (auth.users.id). */
  sub: string;
  /** Chế độ: hiện chỉ 'ranked'. */
  mode: string;
  /** Tài khoản đã xác nhận email và không phải khách. Chưa dùng để chặn vào xếp hạng. */
  verified: boolean;
  iat: number; exp: number;
  /** Mã vé, mỗi vé chỉ dùng được một lần. */
  jti: string;
}

export class TicketError extends Error {
  code: string;
  constructor(code: string, message: string) { super(message); this.code = code; }
}

const UID = /^[A-Za-z0-9_-]{1,64}$/;
const b64u = (b: Buffer | string) => Buffer.from(b).toString('base64url');
const sign = (data: string, secret: string) => createHmac('sha256', secret).update(data).digest();

/** Ký vé (cho kiểm thử và công cụ trên máy thử). Vé thật do hàm SQL pik_match_ticket ký. */
export function signTicket(c: Partial<TicketClaims> & { sub: string }, secret: string, now = Date.now() / 1000): string {
  const iat = c.iat ?? Math.floor(now);
  const claims: TicketClaims = { iss: TICKET_ISS, aud: TICKET_AUD, mode: 'ranked', verified: true, exp: iat + TICKET_TTL, jti: randomUUID(), ...c, iat };
  const head = b64u(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64u(JSON.stringify(claims));
  return `${head}.${body}.${b64u(sign(`${head}.${body}`, secret))}`;
}

/** Kiểm vé: chữ ký, người phát hành, đích, chế độ, hạn. Sai thì ném TicketError. Không kiểm việc dùng lại vé. */
export function verifyTicket(token: unknown, secret: string, mode: string, now = Date.now() / 1000): TicketClaims {
  if (typeof token !== 'string' || token.length > 2048) throw new TicketError('missing', 'thiếu vé vào trận');
  const parts = token.split('.');
  if (parts.length !== 3) throw new TicketError('malformed', 'vé không đúng dạng');
  const [head, body, sig] = parts;
  let h: { alg?: unknown; typ?: unknown }, c: Partial<TicketClaims>;
  try {
    h = JSON.parse(Buffer.from(head, 'base64url').toString('utf8'));
    c = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  } catch { throw new TicketError('malformed', 'vé không đúng dạng'); }
  if (h?.alg !== 'HS256') throw new TicketError('alg', 'vé không ký bằng HS256');
  const want = sign(`${head}.${body}`, secret);
  const got = Buffer.from(sig, 'base64url');
  if (got.length !== want.length || !timingSafeEqual(got, want)) throw new TicketError('signature', 'chữ ký vé không đúng');
  if (c.iss !== TICKET_ISS || c.aud !== TICKET_AUD) throw new TicketError('audience', 'vé không dành cho máy chủ trận');
  if (c.mode !== mode) throw new TicketError('mode', 'vé không dành cho chế độ này');
  if (typeof c.sub !== 'string' || !UID.test(c.sub)) throw new TicketError('subject', 'vé thiếu mã người chơi');
  if (typeof c.jti !== 'string' || !c.jti || c.jti.length > 64) throw new TicketError('jti', 'vé thiếu mã vé');
  if (typeof c.iat !== 'number' || typeof c.exp !== 'number') throw new TicketError('time', 'vé thiếu thời hạn');
  if (c.exp - c.iat > TICKET_TTL * 5 || c.exp <= c.iat) throw new TicketError('time', 'thời hạn vé không hợp lệ');
  if (c.iat > now + TICKET_SKEW) throw new TicketError('time', 'vé ký ở tương lai');
  if (c.exp <= now - TICKET_SKEW) throw new TicketError('expired', 'vé đã hết hạn');
  return { ...c, verified: c.verified === true } as TicketClaims;
}

/** Nhớ các vé đã dùng tới khi hết hạn, để một vé chỉ vào hàng chờ được một lần. */
export class TicketLedger {
  private used = new Map<string, number>();
  /** Đánh dấu đã dùng; trả false nếu vé đã dùng rồi. */
  use(c: TicketClaims, now = Date.now() / 1000): boolean {
    for (const [k, exp] of this.used) if (exp <= now - TICKET_SKEW) this.used.delete(k);
    if (this.used.has(c.jti)) return false;
    this.used.set(c.jti, c.exp);
    return true;
  }
  get size() { return this.used.size; }
}
