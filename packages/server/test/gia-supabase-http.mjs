// Supabase giả qua HTTP cho môi trường thử xếp hạng (chỉ để kiểm, không dùng thật).
// Có đủ phần game gọi khi đăng nhập bằng mật khẩu và khi lấy vé vào trận:
//   POST /auth/v1/token?grant_type=password | refresh_token, GET /auth/v1/user, GET /auth/v1/settings, POST /auth/v1/logout
//   POST /rest/v1/rpc/pik_match_ticket  → {ticket, exp}, ký như hàm SQL cùng tên (supabase/migrations/20261215140000_ve_vao_tran.sql)
// Hồ sơ tiến độ trả rỗng, các hàm ví trả 404 (game tự bỏ qua). Tài khoản thử nằm trong ACCOUNTS, mật khẩu chung PASSWORD.
import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { signTicket, TICKET_TTL } from '../src/ticket.ts';

export const PASSWORD = 'pik-thu-123';
/** Tài khoản thử. `verified: false` giống tài khoản chưa xác nhận email. */
export const ACCOUNTS = [
  { id: '00000000-0000-4000-8000-00000000000a', email: 'an@pik.test', name: 'An', verified: true },
  { id: '00000000-0000-4000-8000-00000000000b', email: 'binh@pik.test', name: 'Bình', verified: true },
  { id: '00000000-0000-4000-8000-00000000000c', email: 'chua@pik.test', name: 'Chưa xác nhận', verified: false },
  { id: '00000000-0000-4000-8000-00000000000d', email: 'dung@pik.test', name: 'Dũng', verified: true },
  { id: '00000000-0000-4000-8000-00000000000e', email: 'ha@pik.test', name: 'Hà', verified: true },
];

/**
 * Chạy Supabase giả. opts: { secret (khóa ký vé, cùng PIK_TICKET_SECRET), port (mặc định 0), host }.
 * Trả về { url, port, close, tickets, ticketGate, ticketsAborted } (tickets: số vé đã cấp, để kiểm).
 * ticketGate: đặt một Promise thì yêu cầu lấy vé chờ nó xong mới trả lời (để kiểm lúc người chơi rời khi đang lấy vé);
 * ticketsWaiting: số yêu cầu đang chờ ticketGate; ticketsAborted: số yêu cầu lấy vé mà máy khách đã bỏ trước khi được trả lời.
 */
export async function startFakeSupabase({ secret, port = 0, host, rankedMe } = {}) {
  if (!secret) throw new Error('cần khóa ký vé');
  const sessions = new Map(); // access_token → account
  const refresh = new Map(); // refresh_token → account
  const out = { url: '', port: 0, tickets: 0, close: null, ticketGate: null, ticketsWaiting: 0, ticketsAborted: 0 };

  const issue = (acc) => {
    const at = 'at-' + randomUUID(), rt = 'rt-' + randomUUID();
    sessions.set(at, acc); refresh.set(rt, acc);
    const now = Math.floor(Date.now() / 1000);
    return {
      access_token: at, refresh_token: rt, token_type: 'bearer', expires_in: 3600, expires_at: now + 3600,
      user: userOf(acc),
    };
  };
  const userOf = (acc) => ({
    id: acc.id, email: acc.email, email_confirmed_at: acc.verified ? '2026-12-01T00:00:00Z' : null,
    app_metadata: { provider: 'email' }, user_metadata: { name: acc.name },
  });

  const hs = http.createServer(async (req, res) => {
    const send = (code, body) => {
      res.writeHead(code, {
        'content-type': 'application/json',
        'access-control-allow-origin': '*',
        'access-control-allow-headers': 'apikey, authorization, content-type, prefer, x-client-info',
        'access-control-allow-methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
      });
      res.end(body === undefined ? '' : JSON.stringify(body));
    };
    if (req.method === 'OPTIONS') return send(204);
    const url = new URL(req.url ?? '/', 'http://x');
    let body = null;
    if (req.method !== 'GET') {
      let raw = '';
      for await (const c of req) raw += c;
      try { body = raw ? JSON.parse(raw) : null; } catch { return send(400, { message: 'JSON hỏng' }); }
    }
    const bearer = (req.headers.authorization ?? '').replace(/^Bearer\s+/i, '');
    const me = sessions.get(bearer) ?? null;
    const p = url.pathname;

    if (p === '/auth/v1/settings') return send(200, { external: { google: false, email: true } });
    if (p === '/auth/v1/token' && req.method === 'POST') {
      const grant = url.searchParams.get('grant_type');
      if (grant === 'password') {
        const acc = ACCOUNTS.find((a) => a.email === String(body?.email ?? '').toLowerCase());
        if (!acc || body?.password !== PASSWORD) return send(400, { error: 'invalid_grant', error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
        return send(200, issue(acc));
      }
      if (grant === 'refresh_token') {
        const acc = refresh.get(body?.refresh_token);
        if (!acc) return send(400, { error: 'invalid_grant', error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token' });
        refresh.delete(body.refresh_token);
        return send(200, issue(acc));
      }
      return send(400, { error: 'unsupported_grant_type' });
    }
    if (p === '/auth/v1/user' && req.method === 'GET') return me ? send(200, userOf(me)) : send(401, { msg: 'invalid JWT', error_code: 'bad_jwt' });
    if (p === '/auth/v1/logout') { sessions.delete(bearer); return send(204); }

    if (rankedMe && p === '/rest/v1/rpc/pik_ranked_me' && req.method === 'POST') {
      if (!me) return send(401, { code: '42501', message: 'Đăng nhập để xem hạng.' });
      return send(200, rankedMe(me.id));
    }
    if (p === '/rest/v1/rpc/pik_match_ticket' && req.method === 'POST') {
      // Giống hàm SQL: chỉ vai trò authenticated, chỉ chế độ ranked, vé sống TICKET_TTL giây.
      if (!me) return send(401, { code: '42501', message: 'permission denied for function pik_match_ticket' });
      const mode = body?.p_mode ?? 'ranked';
      if (!['ranked','doi_thuong','doi_hang','doi_ban'].includes(mode)) return send(400, { code: '22023', message: 'chế độ không hợp lệ: ' + mode });
      if (out.ticketGate) {
        let gone = false;
        res.on('close', () => { if (!res.writableEnded) gone = true; });
        out.ticketsWaiting++;
        await out.ticketGate;
        if (gone || res.destroyed) { out.ticketsAborted++; return; }
      }
      const iat = Math.floor(Date.now() / 1000);
      out.tickets++;
      return send(200, { ticket: signTicket({ mode, sub: me.id, verified: me.verified, iat }, secret), exp: iat + TICKET_TTL });
    }
    if (p.startsWith('/rest/v1/pik_profile')) {
      if (!me) return send(401, { code: '42501', message: 'permission denied' });
      return req.method === 'GET' ? send(200, []) : send(201, []);
    }
    return send(404, { code: 'PGRST202', message: 'Supabase giả không có ' + p });
  });
  await new Promise((r) => hs.listen(port, host, r));
  const addr = hs.address();
  out.port = typeof addr === 'object' && addr ? addr.port : port;
  out.url = `http://localhost:${out.port}`;
  out.close = () => new Promise((r) => { hs.closeAllConnections?.(); hs.close(() => r()); });
  return out;
}
