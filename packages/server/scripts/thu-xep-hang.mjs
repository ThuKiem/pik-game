// Môi trường thử xếp hạng trên một máy, để đi trọn luồng trong game: đăng nhập, lấy vé, vào hàng chờ, ghép trận, đánh, ghi kết quả.
// Chạy: npm run thu:xep-hang -w @pik/server
// Mở ba thứ trên máy này (không đụng Supabase hay máy chủ thật):
//   - Game:            http://localhost:8770/#acclocal,xhlocal   (thư mục site/)
//   - Supabase giả:    http://localhost:8767  (đăng nhập bằng mật khẩu, cấp vé vào trận ký bằng khóa thử sinh ngẫu nhiên)
//   - Máy chủ trận:    http://localhost:2567  (xếp hạng BẬT, kho kết quả trong bộ nhớ)
// Kết quả đã ghi: http://localhost:8770/__thu/ket-qua (số lần gọi ghi, các trận, MMR từng tài khoản).
// Biến tùy chọn: PIK_RANKED_VERIFIED=1 (chỉ nhận tài khoản đã xác nhận email), XH_BOT_AFTER (giây chờ trước khi gặp máy, mặc định 25).
import http from 'node:http';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { matchMaker } from '@colyseus/core';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { startServer, doublesFromEnv, doubles, queue2, MemoryStore2, ranked, MemoryStore, resetQueue } from '../src/index.ts';
import { TIERS, tierOf } from '../src/rating.ts';
import { STAR_RULES, vnDay } from '../src/rewards.ts';
import { startFakeSupabase, ACCOUNTS, PASSWORD } from '../test/gia-supabase-http.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, '../../../site');
const secret = randomBytes(32).toString('base64url');
const requireVerified = process.env.PIK_RANKED_VERIFIED === '1';

const store = new MemoryStore();
// Sao xếp hạng cần email đã xác minh và 10 trận: tài khoản thử đã xác minh coi như đã chơi đủ 10 trận để thấy Sao ngay.
for (const a of ACCOUNTS) Object.assign(store.account(a.id), { verified: a.verified, aiMatches: a.verified ? 10 : 0 });
// Mẫu đọc cho giao diện cục bộ. Chỉ thêm lịch sử minh họa khi bật XH_SAMPLE_SEASON.
function rankedMe(uid) {
  const r = store.rating(uid), w = store.wallet(uid), a = store.account(uid);
  const next = TIERS.find(t => t.min > r.mmr);
  const today = w.day === vnDay(store.clock()) ? w.today : 0;
  const sample = process.env.XH_SAMPLE_SEASON === '1';
  const played = a.aiMatches + a.qualified;
  return {
    mmr: r.mmr, tier: tierOf(r.mmr),
    next_tier: next ? { name: next.name, min_mmr: next.min } : null,
    ranked_played: r.rankedPlayed, ranked_won: r.rankedWon, bot_played: r.botPlayed,
    stars: { balance: w.stars, rev: w.rev, match_today: today, match_cap: STAR_RULES.matchCap },
    eligible: { verified: a.verified, played, need_played: STAR_RULES.minPlayed, ranked_stars: a.verified && played >= STAR_RULES.minPlayed },
    season: sample ? { id: 'demo', name: 'Mùa thử', ends_at: new Date(Date.now() + 14*86400000).toISOString() } : null,
    season_stats: null,
    history: sample ? [{ name: 'Mùa mẫu', final_mmr: 1240, peak_mmr: 1262, final_tier: 'Silver', played: 30, won: 17, stars: 520 }] : [],
  };
}
const sb = await startFakeSupabase({ secret, port: 8767, rankedMe });
const srv = await startServer({ port: 2567, doubles: doublesFromEnv(), ranked: true, ticketSecret: secret, requireVerified });
ranked.store = store;
// Ví thử dùng chung với 1v1. Máy chủ thật ghi bằng pik_record_match2.
const tranDoi = [];
class DemoStore2 extends MemoryStore2 {
  async record2(p) {
    const out = await super.record2(p);
    if (out.dup) return out;
    const day = vnDay(store.clock());
    for (const seat of out.seats) {
      if (!seat.user_id) continue;
      const w = store.wallet(seat.user_id);
      if (w.day !== day) { w.day = day; w.today = 0; }
      seat.stars = Math.min(seat.stars_want, Math.max(0, STAR_RULES.matchCap - w.today));
      if (seat.stars) { w.stars += seat.stars; w.today += seat.stars; w.rev++; }
      seat.wallet = { stars: w.stars, rev: w.rev };
    }
    tranDoi.push(out);
    return out;
  }
}
if (doublesFromEnv()) doubles.store = queue2.store = new DemoStore2();
if (process.env.XH_BOT_AFTER) resetQueue({ botAfter: Number(process.env.XH_BOT_AFTER) });

// Kết quả đã ghi (chỉ có ở môi trường thử này), để đối chiếu với số trên màn hình game.
function report() {
  return {
    ghiKetQuaDaGoi: store.calls,
    soTran: store.matches.size, tranDoi,
    tran: [...store.matches.values()].map(({ rec, out }) => ({ maTran: rec.matchId, gapMay: out.vsBot, benThang: rec.winner, tySo: rec.score, boTran: rec.forfeit, nguoiChoi: out.players })),
    mmr: Object.fromEntries([...store.ratings].map(([uid, r]) => [ACCOUNTS.find((a) => a.id === uid)?.email ?? uid, r])),
    vi: Object.fromEntries([...store.wallets].map(([uid, w]) => [ACCOUNTS.find((a) => a.id === uid)?.email ?? uid, w])),
    veDaCap: sb.tickets,
  };
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.vrm': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const web = http.createServer(async (req, res) => {
  const url = decodeURIComponent((req.url ?? '/').split('?')[0]);
  if (url === '/__thu/ket-qua') {
    res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-cache' });
    res.end(JSON.stringify(report(), null, 2));
    return;
  }
  if (url === '/__thu/phong') {
    // Các phòng còn mở trên máy chủ thử, để kiểm tra không sót phòng sau khi đấu xong hoặc thoát.
    const rooms = (await matchMaker.query({})).map((r) => ({ ten: r.name, nguoi: r.clients, khoa: r.locked }));
    res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-cache' });
    res.end(JSON.stringify(rooms));
    return;
  }
  const file = path.join(site, url.endsWith('/') ? url + 'index.html' : url);
  if (!file.startsWith(site)) { res.writeHead(403); res.end(); return; }
  try {
    const buf = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache' });
    res.end(buf);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => web.listen(8770, r));

console.log(`Môi trường thử xếp hạng đã chạy (${requireVerified ? 'chỉ tài khoản đã xác nhận email' : 'mọi tài khoản đã đăng nhập'}):
  Game:          http://localhost:8770/#acclocal,xhlocal
  Máy chủ trận:  http://localhost:${srv.port}
  Supabase giả:  ${sb.url}
  Kết quả đã ghi: http://localhost:8770/__thu/ket-qua
Tài khoản thử (mật khẩu ${PASSWORD}): ${ACCOUNTS.map((a) => a.email + (a.verified ? '' : ' (chưa xác nhận email)')).join(', ')}
Mở game ở hai nơi không chung bộ nhớ trình duyệt (một cửa sổ thường và một cửa sổ ẩn danh, hoặc hai trình duyệt), đăng nhập hai tài khoản, bấm Xếp hạng rồi Vào hàng chờ. Ctrl+C để tắt.`);

const stop = async () => { web.close(); await sb.close(); await srv.close(); process.exit(0); };
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
