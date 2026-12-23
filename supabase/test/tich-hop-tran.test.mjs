// Kiểm thử tích hợp: kết quả trận ↔ MMR ↔ Sao ↔ nhiệm vụ ↔ XP Pass trên Postgres thật.
//
// Trận lấy từ trọng tài thật (1v1 và 2v2, không qua mạng), bản ghi dựng bằng đúng hàm của máy chủ (matchRecordOf, record2Of),
// ghi bằng pik_record_match / pik_record_match2 với quyền service_role. Song song đó, một bộ tính độc lập trong tệp này
// (luật Sao 1v1 của rewards.ts, Elo của rating.ts, luật 2v2 theo pik_doi_config) đoán trước kết quả từng trận.
// Sau mỗi lần ghi và cuối cùng, so: MMR từng người, lý do và số Sao, trần 200 Sao mỗi ngày (chung 1v1 và 2v2),
// ví = sổ cái, số trận của bảng xếp hạng và mùa, tiến độ nhiệm vụ, XP Pass, nhận thưởng nhiệm vụ.
// Có cả bỏ trận, bot thay người, rớt mạng (bot giữ ghế rồi người vào lại), hủy trận, gặp cùng đối thủ quá 3 lần,
// tài khoản chưa xác minh, khách, ghi trùng tuần tự và cùng lúc, hai trận chung một người ghi cùng lúc.
//
// Cần psql, một Postgres trống (PGHOST, PGPORT, PGUSER, PGPASSWORD) và npm ci (mã máy chủ dùng colyseus). Thiếu PGHOST thì bỏ qua.
// Quy mô: PIK_TICH_HOP = số lần ghi kết quả (mặc định 240, tối đa 900). Số trận mô phỏng bằng trọng tài khoảng một nửa số đó
// (một kết quả trọng tài dùng lại cho nhiều cặp người chơi khác nhau).
// Chạy: PGHOST=localhost PGUSER=postgres PGPASSWORD=postgres node --test supabase/test/tich-hop-tran.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
// mã máy chủ nạp qua index.ts trước (thứ tự nạp như khi chạy máy chủ; nạp store2.ts trước thì vòng nạp doubles-room báo lỗi)
import '../../packages/server/src/index.ts';
import { MatchEngine, seededRand } from '../../packages/server/src/engine.ts';
import { AutoPlayer } from '../../packages/server/src/autoplayer.ts';
import { matchStarRule, STAR_RULES } from '../../packages/server/src/rewards.ts';
import { QUALIFIED } from '../../packages/server/src/store.ts';
import { rateMatch } from '../../packages/server/src/rating.ts';
import { matchRecordOf } from '../../packages/server/src/ranked.ts';
import { record2Of } from '../../packages/server/src/store2.ts';
import { simDoubles } from '../../packages/server/test/sim2.mjs';
import { SEATS } from '../../packages/server/src/shared.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const ALL = readdirSync(path.join(ROOT, 'supabase/migrations')).filter((f) => f.endsWith('.sql')).sort();
const skip = !process.env.PGHOST && 'đặt PGHOST để chạy kiểm thử cơ sở dữ liệu';
const TOTAL = Math.min(900, Math.max(60, Number(process.env.PIK_TICH_HOP) || 240));

function psql(db, args, input) {
  return new Promise((res) => {
    const p = spawn('psql', ['-X', '-q', '-At', '-v', 'ON_ERROR_STOP=1', '-d', db, ...args], { cwd: ROOT });
    let out = '', err = '';
    p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (err += d));
    p.on('close', (code) => res({ code, out: out.trim(), err: err.trim() }));
    p.stdin.end(input ?? '');
  });
}
const lit = (v) => `'${String(v).replace(/'/g, "''")}'`;

// ---------- trận từ trọng tài thật ----------

/** Trận 1v1. stopAt: tới giờ này (giây trận) thì bên forfeitSide bỏ trận. mute: bên này không gửi gì (đứng im). */
function play1(seed, { stopAt = null, forfeitSide = 0, mute = null } = {}) {
  const e = new MatchEngine({ seed, rules: 'fast' });
  const lat = 0.075, dt = 1 / 60;
  const P = [0, 1].map((side) => new AutoPlayer({ side, rand: seededRand(seed * 13 + side + 1) }));
  const toServer = [], toClient = [[], []];
  e.start();
  for (let i = 0; i < 1800 / dt && e.phase !== 'ended'; i++) {
    e.advance(dt);
    if (stopAt != null && e.now >= stopAt) { e.forfeit(forfeitSide); break; }
    for (const ev of e.drain()) for (const s of [0, 1]) toClient[s].push({ at: e.now + lat, ev });
    for (const s of [0, 1]) {
      while (toClient[s].length && toClient[s][0].at <= e.now) { const { ev } = toClient[s].shift(); P[s].onEvent(ev, e.now - lat); }
      for (const a of P[s].tick(e.now)) if (s !== mute) toServer.push({ at: e.now + lat, s, a });
    }
    while (toServer.length && toServer[0].at <= e.now) {
      const { s, a } = toServer.shift();
      const { type, ...m } = a;
      if (type === 'move') e.move(s, m); else if (type === 'serve') e.serve(s, m); else e.hit(s, m);
    }
  }
  const r = e.result();
  assert.ok(r, 'trận 1v1 phải kết thúc');
  return r;
}

/**
 * Trận 2v2. ev: { at, seat, kind } với kind 'abandon' (bot thay hẳn), 'drop' (bot giữ ghế tới back rồi người vào lại),
 * 'cancel', 'forfeit' (đội team bỏ trận). bots: ghế bot từ đầu.
 */
function play2(seed, { bots = [], ev = [] } = {}) {
  const left = new Map();
  const todo = [...ev];
  const { result } = simDoubles({
    seed, bots,
    hooks: {
      step(e) {
        for (const x of todo) {
          if (x.done || e.now < x.at) continue;
          if (x.kind === 'abandon') { e.setController(x.seat, 'bot'); left.set(x.seat, e.points.length); x.done = true; }
          else if (x.kind === 'drop') { e.setController(x.seat, 'bot'); if (e.now >= x.back) { e.setController(x.seat, 'human'); x.done = true; } }
          else if (x.kind === 'cancel') { e.cancel(); x.done = true; }
          else if (x.kind === 'forfeit') { e.forfeit(x.team); x.done = true; }
        }
      },
    },
  });
  assert.ok(result, 'trận 2v2 phải kết thúc');
  return { result, left };
}

// ---------- bộ đoán độc lập ----------

function oracle() {
  const st = {
    mmr1: new Map(), mmr2: new Map(), played1: new Map(), counts2: new Map(),
    meet: new Map(), cap: new Map(), quest: new Map(),
    rating1: new Map(), rating2: new Map(), abandons: new Set(), stars1: new Map(), stars2: new Map(),
  };
  const get = (m, k, d = 0) => (m.has(k) ? m.get(k) : d);
  const inc = (m, k, n = 1) => m.set(k, get(m, k) + n);
  const pairKey = (day, a, b) => `${day}|${a < b ? a + b : b + a}`;
  const pay = (day, u, want) => { const used = get(st.cap, day + u); const n = Math.max(0, Math.min(want, STAR_RULES.matchCap - used)); inc(st.cap, day + u, n); return n; };
  const q = (day, u) => { const k = day + u; if (!st.quest.has(k)) st.quest.set(k, { day, u, play: 0, win: 0, ranked: 0 }); return st.quest.get(k); };
  const r1 = (u) => { if (!st.rating1.has(u)) st.rating1.set(u, { ranked_played: 0, ranked_won: 0, bot_played: 0 }); return st.rating1.get(u); };
  const r2 = (u) => { if (!st.rating2.has(u)) st.rating2.set(u, { played: 0, won: 0, bot_played: 0 }); return st.rating2.get(u); };

  /** Trận 1v1: trả kết quả đoán cho từng bên người thật. verified(u) theo tài khoản. */
  function match1(p, day, verified) {
    const vsBot = p.players.some((x) => x.bot);
    const bot = p.players.find((x) => x.bot)?.bot ?? null;
    const humans = p.players.filter((x) => x.user_id);
    const pairToday = vsBot ? 0 : get(st.meet, pairKey(day, humans[0].user_id, humans[1].user_id));
    const out = {};
    let mmr = null;
    if (!vsBot) {
      const w = p.players[p.winner].user_id, l = p.players[1 - p.winner].user_id;
      const rr = rateMatch(get(st.mmr1, w, 1000), get(st.mmr1, l, 1000));
      mmr = { [w]: rr.winner, [l]: rr.loser };
    }
    for (const x of humans) {
      const u = x.user_id, won = x.side === p.winner;
      const rule = matchStarRule({ vsBot, bot, won, forfeit: p.forfeit, duration: p.duration, rallies: p.rallies, strokes: p.strokes[x.side],
        verified: verified(u), played: get(st.played1, u) + get(st.counts2, u), pairToday });
      const before = get(st.mmr1, u, 1000);
      const after = vsBot ? before : mmr[u].after;
      out[u] = { side: x.side, reason: rule.reason, want: rule.want, stars: pay(day, u, rule.want), before, after };
    }
    for (const x of humans) {
      const u = x.user_id, o = out[u], won = x.side === p.winner;
      st.mmr1.set(u, o.after);
      if (QUALIFIED(o.reason)) inc(st.played1, u);
      if (!['forfeit', 'short', 'idle', 'pair_limit'].includes(o.reason)) { const z = q(day, u); z.play++; z.win += won; z.ranked += !vsBot; }
      if (vsBot) r1(u).bot_played++; else { r1(u).ranked_played++; r1(u).ranked_won += won; }
      inc(st.stars1, u, o.stars);
    }
    if (!vsBot) inc(st.meet, pairKey(day, humans[0].user_id, humans[1].user_id));
    return out;
  }

  /** Trận 2v2, theo pik_record_match2 và pik_doi_config (k 32, 20/8, 10/3, 60 giây, 8 pha, đội 6 cú, 1 cú, 50%, 11 điểm, giảm 50%). */
  function match2(p, day, verified) {
    const C = { k: 32, win: 20, loss: 8, botWin: 10, botLoss: 3, minDur: 60, minRal: 8, teamStr: 6, minStr: 1, active: 0.5, absent: 0.5, early: 11, reduce: 0.5, opp: 3 };
    const team = (s) => (s.seat[0] === 'A' ? 0 : 1);
    const humans = p.seats.filter((s) => s.user_id);
    const can = p.cancelled, mmrOn = p.kind === 'hang' && !can, isHang = p.kind === 'hang';
    const anyBot = p.seats.some((s) => s.bot);
    const tStr = [0, 1].map((t) => p.seats.filter((s) => team(s) === t).reduce((a, s) => a + s.strokes + s.bot_hits, 0));
    const tMmr = [0, 1].map((t) => { const h = humans.filter((s) => team(s) === t); return h.length ? h.reduce((a, s) => a + get(st.mmr2, s.user_id, 1000), 0) / h.length : 1000; });
    let e = 0, g = 0;
    if (mmrOn) { e = 1 / (1 + 10 ** ((tMmr[1 - p.winner] - tMmr[p.winner]) / 400)); g = Math.max(1, Math.round(C.k * (1 - e))); }
    const out = {};
    for (const s of humans) {
      const u = s.user_id, t = team(s);
      const won = !can && t === p.winner && !s.abandoned;
      let delta = 0;
      if (mmrOn) delta = won ? g : t === p.winner ? -Math.max(1, Math.round(C.k * e)) : -g;
      const oppMax = Math.max(0, ...humans.filter((o) => team(o) !== t).map((o) => get(st.meet, pairKey(day, u, o.user_id))));
      const earlyMate = p.seats.some((m) => team(m) === t && m.seat !== s.seat && m.abandoned && (m.abandon_points ?? 0) < C.early && (!m.party || !s.party || m.party !== s.party));
      let reason, want = 0, counts = false;
      if (can) reason = 'cancelled';
      else if (s.abandoned) reason = 'abandon';
      else if (p.kind === 'ban') reason = 'friend';
      else if (p.duration < C.minDur || p.rallies < C.minRal || tStr[t] < C.teamStr) reason = 'short';
      else if (s.bot_rallies > C.absent * p.rallies) reason = 'absent';
      else if (s.strokes < C.minStr || (s.targeted > 0 && s.active < C.active * s.targeted)) reason = 'idle';
      else if (oppMax >= C.opp) reason = 'same_opp';
      else if (isHang && !verified(u)) { reason = 'unverified'; counts = true; }
      else if (isHang && get(st.played1, u) + get(st.counts2, u) < 10) { reason = 'new_account'; counts = true; }
      else {
        counts = true; reason = won ? 'win' : 'loss';
        want = isHang || (p.kind === 'thuong' && !anyBot) ? (won ? C.win : C.loss) : (won ? C.botWin : C.botLoss);
      }
      let reduced = false;
      if (mmrOn && delta < 0 && !s.abandoned && earlyMate && reason !== 'idle' && reason !== 'absent') { delta = -Math.ceil(-delta * (1 - C.reduce)); reduced = true; }
      const before = get(st.mmr2, u, 1000), after = mmrOn ? Math.max(0, before + delta) : before;
      out[u] = { seat: s.seat, team: t, reason, want, counts, reduced, before, after, stars: 0, won };
    }
    // Sao trả theo thứ tự mã tài khoản (như vòng lặp của hàm SQL); trần tính riêng từng người nên thứ tự không đổi kết quả
    for (const s of [...humans].sort((a, b) => (a.user_id < b.user_id ? -1 : 1))) out[s.user_id].stars = pay(day, s.user_id, out[s.user_id].want);
    for (const s of humans) {
      const u = s.user_id, o = out[u];
      st.mmr2.set(u, o.after);
      if (o.counts) { inc(st.counts2, u); const z = q(day, u); z.play++; z.win += o.won; z.ranked += isHang; }
      if (mmrOn) { r2(u).played++; r2(u).won += o.won; } else if (p.kind === 'hang_bot' && !can) r2(u).bot_played++;
      if (s.abandoned && p.kind !== 'ban') st.abandons.add(p.id + u);
      inc(st.stars2, u, o.stars);
    }
    if (!can && p.kind !== 'ban') for (const a of humans) for (const b of humans) if (a.user_id < b.user_id && team(a) !== team(b)) inc(st.meet, pairKey(day, a.user_id, b.user_id));
    return out;
  }
  const meetCount = (day, a, b) => get(st.meet, pairKey(day, a, b));
  return { st, match1, match2, get, meetCount };
}

// ---------- kiểm thử ----------

test('tích hợp: kết quả trận, MMR, Sao, nhiệm vụ, XP Pass', { skip, timeout: 900_000 }, async (t) => {
  const DB = 'pik_tich_hop_' + process.pid;
  t.after(async () => { await psql('postgres', ['-c', `drop database if exists ${DB} with (force)`]); });
  await psql('postgres', ['-c', `drop database if exists ${DB} with (force)`]);
  assert.equal((await psql('postgres', ['-c', `create database ${DB}`])).code, 0);
  for (const f of ['supabase/test/gia-supabase.sql', ...ALL.map((x) => 'supabase/migrations/' + x)]) {
    const r = await psql(DB, ['-f', f]); assert.equal(r.code, 0, f + ': ' + r.err);
  }
  const run = (sql, role = null, uid = null) => {
    const pre = role ? `set local role ${role};\n` + (uid ? `set local request.jwt.claims = '{"sub":"${uid}","role":"${role}"}';\n` : '') : '';
    return psql(DB, ['-f', '-'], `begin;\n${pre}${sql}\ncommit;\n`);
  };
  const ok = async (sql, role, uid) => { const r = await run(sql, role, uid); assert.equal(r.code, 0, r.err); return r.out; };
  const rows = async (sql) => { const o = await ok(`select coalesce(json_agg(x), '[]')::text from (${sql}) x;`); return JSON.parse(o); };

  // mùa đang mở có Pass (XP mặc định 100 thắng, 50 đánh hết, trần 600 mỗi ngày)
  if ((await ok(`select (pik_season_current()).id is null;`)) === 't') {
    await ok(`select pik_season_start('tich-hop', 'Mùa kiểm', now() - interval '1 day', now() + interval '30 days');`, 'service_role');
  }
  const season = await ok(`select (pik_season_current()).id;`);
  await ok(`select pik_pass_setup(${lit(season)}, null);`, 'service_role');
  const pass = JSON.parse(await ok(`select row_to_json(s)::text from pik_pass_season s where id = ${lit(season)};`));

  // người chơi: 6 tới 24 đã xác minh (theo quy mô, để các cặp không gặp nhau quá dày), 2 chưa xác minh, 1 khách
  const users = [];
  const kindOf = new Map();
  const mk = async (kind) => {
    const id = randomUUID();
    await ok(`insert into auth.users(id, email_confirmed_at, is_anonymous) values ('${id}', ${kind === 'ok' ? 'now()' : 'null'}, ${kind === 'guest'});`);
    users.push({ id, kind }); kindOf.set(id, kind); return id;
  };
  const V = []; for (let i = 0, nv = Math.min(24, Math.max(6, Math.round(TOTAL / 38))); i < nv; i++) V.push(await mk('ok'));
  const U = [await mk('unverified'), await mk('unverified')];
  const G = await mk('guest');
  const verified = (u) => kindOf.get(u) === 'ok';

  const O = oracle();
  const rand = seededRand(20261216);
  const pick = (a) => a[Math.floor(rand() * a.length)];
  const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

  // kho kết quả trọng tài (mỗi kết quả dùng lại cho nhiều trận với người khác nhau)
  let sims = 0;
  const pool1 = [], pool2 = [];
  const n1 = Math.round(TOTAL * 0.25), n2 = Math.round(TOTAL * 0.22);
  for (let i = 0; i < n1; i++) {
    const v = i % 10;
    const opt = v === 7 ? { stopAt: 20 + (i % 3) * 5, forfeitSide: i % 2 }         // bỏ trận sớm (trận ngắn)
      : v === 8 ? { stopAt: 110 + (i % 4) * 15, forfeitSide: i % 2 }              // bỏ trận / mất mạng quá hạn giữa trận
      : v === 9 && i % 20 === 9 ? { mute: i % 2 } : {};                            // một bên đứng im
    pool1.push({ r: play1(1000 + i, opt), opt }); sims++;
  }
  for (let i = 0; i < n2; i++) {
    const v = i % 12;
    const s = SEATS[i % 4], mate = { A1: 'A2', A2: 'A1', B1: 'B2', B2: 'B1' }[s];
    const opt = v === 6 ? { ev: [{ at: 25, seat: s, kind: 'abandon' }] }                      // bỏ sớm, bot thay
      : v === 7 ? { ev: [{ at: 150, seat: s, kind: 'abandon' }] }                              // bỏ muộn, bot thay
      : v === 8 ? { ev: [{ at: 20, back: 200, seat: s, kind: 'drop' }] }                        // rớt mạng lâu rồi vào lại
      : v === 9 ? { ev: [{ at: 60, back: 75, seat: s, kind: 'drop' }] }                         // rớt mạng ngắn
      : v === 10 ? { ev: i % 24 === 10 ? [{ at: 90, kind: 'cancel' }] : [{ at: 100, team: i % 2, kind: 'forfeit' }] }
      : v === 11 ? { bots: [s, mate].slice(0, 1 + (i % 2)) } : {};
    const g = play2(2000 + i, opt); sims++;
    pool2.push({ ...g, opt });
  }
  const normal1 = pool1.filter((x) => !x.opt.stopAt && x.opt.mute == null);
  const odd1 = pool1.filter((x) => x.opt.stopAt || x.opt.mute != null);
  const pool2By = (f) => pool2.filter(f);
  const norm2 = pool2By((x) => !x.opt.ev && !x.opt.bots);
  const ev2 = pool2By((x) => x.opt.ev);
  const bot2 = pool2By((x) => x.opt.bots);

  const recorded = [];   // { id, kind: 1|2, out (đoán), res (thật) }
  const dayOf = async (tbl, id) => ok(`select pik_vn_day(created_at) from ${tbl} where id = ${lit(id)};`);

  const p1Of = (r, a, b) => {
    const mr = matchRecordOf(randomUUID(), 'phong-th', [a, b], r);
    return { id: mr.matchId, mode: mr.mode, room_id: mr.roomId, winner: mr.winner, score: mr.score, forfeit: mr.forfeit, reason: mr.reason,
      duration: mr.duration, rallies: mr.rallies, strokes: mr.strokes,
      players: mr.players.map((s, side) => ('bot' in s ? { side, bot: s.bot } : { side, user_id: s.uid })) };
  };
  const p2Of = (g, kind, who, parties = {}) => {
    const seats = SEATS.map((s, i) => {
      const u = who[i];
      const botFromStart = !u;
      return { seat: s, uid: u ?? null, botFromStart, botLevel: 'mid', party: parties[s] ?? null,
        abandoned: g.left.has(s) && !!u, abandonPoints: g.left.has(s) && u ? g.left.get(s) : null };
    });
    return record2Of({ matchId: randomUUID(), kind, result: g.result, seats }, 'phong-th2', 'fast');
  };

  const call1 = (p) => ok(`select public.pik_record_match(${lit(JSON.stringify(p))}::jsonb)::text;`, 'service_role').then(JSON.parse);
  const call2 = (p) => ok(`select public.pik_record_match2(${lit(JSON.stringify(p))}::jsonb)::text;`, 'service_role').then(JSON.parse);

  const check1 = (p, exp, res, tag) => {
    for (const x of res.players.filter((y) => y.user_id)) {
      const e = exp[x.user_id];
      const got = { reason: x.stars_reason, want: x.stars_want, stars: x.stars, before: x.mmr_before, after: x.mmr_after };
      assert.deepEqual(got, { reason: e.reason, want: e.want, stars: e.stars, before: e.before, after: e.after }, `${tag} trận 1v1 ${p.id} người ${x.user_id}`);
    }
  };
  const check2 = (p, exp, res, tag) => {
    for (const x of res.seats.filter((y) => y.user_id)) {
      const e = exp[x.user_id];
      const got = { reason: x.stars_reason, want: x.stars_want, stars: x.stars, counts: x.counts, reduced: x.reduced, before: x.mmr_before, after: x.mmr_after };
      assert.deepEqual(got, { reason: e.reason, want: e.want, stars: e.stars, counts: e.counts, reduced: e.reduced, before: e.before, after: e.after }, `${tag} trận 2v2 ${p.id} ghế ${x.seat}`);
    }
  };

  const rec1 = async (p, tag = '') => {
    const res = await call1(p);
    assert.equal(res.dup, false);
    const exp = O.match1(p, await dayOf('pik_match', p.id), verified);
    check1(p, exp, res, tag);
    recorded.push({ id: p.id, kind: 1, p, res });
    return res;
  };
  const rec2 = async (p, tag = '') => {
    const res = await call2(p);
    assert.equal(res.dup, false);
    const exp = O.match2(p, await dayOf('pik_match2', p.id), verified);
    check2(p, exp, res, tag);
    recorded.push({ id: p.id, kind: 2, p, res });
    return res;
  };

  // 1) Người mới: 10 trận gặp bot đầu tiên (đủ điều kiện 10 trận cho xếp hạng)
  let n = 0;
  for (const u of V) {
    for (let k = 0; O.get(O.st.played1, u) < 10 && k < 30; k++) {
      const g = normal1[n++ % normal1.length];
      await rec1(p1Of(g.r, { uid: u }, { bot: pick(['easy', 'mid', 'hard', 'pro']) }), 'tân thủ');
    }
  }
  // 2) Cùng một cặp 5 lần trong ngày: trận 4 và 5 không Sao (pair_limit); rồi gặp nhau ở 2v2: same_opp
  for (let k = 0; k < 5; k++) await rec1(p1Of(normal1[n++ % normal1.length].r, { uid: V[0] }, { uid: V[1] }), 'cặp lặp');
  {
    const res = await rec2(p2Of(norm2[0], 'hang', [V[0], V[2], V[1], V[3]]), 'cặp lặp đôi');
    const s0 = res.seats.find((s) => s.user_id === V[0]);
    assert.equal(s0.stars_reason, 'same_opp');
    assert.equal(s0.counts, false);
  }
  // 3) Ghi trùng tuần tự và cùng lúc: chỉ một lần tính, các lần sau trả cùng kết quả
  {
    const p = p1Of(normal1[n++ % normal1.length].r, { uid: V[4] }, { uid: V[5] });
    const first = await rec1(p, 'trùng');
    const again = await Promise.all([call1(p), call1(p), call1(p)]);
    for (const a of again) { assert.equal(a.dup, true); assert.deepEqual(a.players, first.players); }
    const p2 = p2Of(norm2[1 % norm2.length], 'hang', [V[2], V[3], V[4], V[5]]);
    const all = await Promise.all([call2(p2), call2(p2), call2(p2)]);
    assert.equal(all.filter((a) => !a.dup).length, 1, 'ba lần ghi cùng lúc chỉ một lần được tính');
    const won = all.find((a) => !a.dup);
    for (const a of all) assert.deepEqual(a.seats, won.seats);
    const exp = O.match2(p2, await dayOf('pik_match2', p2.id), verified);
    check2(p2, exp, won, 'trùng cùng lúc');
    recorded.push({ id: p2.id, kind: 2, p: p2, res: won });
  }
  // 4) Hai trận khác nhau của cùng một cặp ghi cùng lúc khi cặp đã gặp 2 lần: đúng một trận bị pair_limit
  {
    const a = V[0], b = V[V.length - 2];
    const today = await ok(`select pik_vn_day(now());`);
    assert.ok(O.meetCount(today, a, b) <= 2);
    while (O.meetCount(today, a, b) < 2) await rec1(p1Of(normal1[n++ % normal1.length].r, { uid: a }, { uid: b }), 'trước cùng lúc');
    const ps = [0, 1].map(() => p1Of(normal1[n++ % normal1.length].r, { uid: a }, { uid: b }));
    const rs = await Promise.all(ps.map(call1));
    const limited = rs.map((r) => r.players.some((x) => x.stars_reason === 'pair_limit'));
    assert.deepEqual(limited.sort(), [false, true], 'một trận thấy trận kia và bị giới hạn cặp');
    // đoán theo đúng thứ tự cơ sở dữ liệu đã xếp: trận không bị giới hạn ghi trước
    const order = rs[0].players.some((x) => x.stars_reason === 'pair_limit') ? [1, 0] : [0, 1];
    for (const i of order) {
      const exp = O.match1(ps[i], await dayOf('pik_match', ps[i].id), verified);
      check1(ps[i], exp, rs[i], 'cùng lúc');
      recorded.push({ id: ps[i].id, kind: 1, p: ps[i], res: rs[i] });
    }
  }
  // 4b) Người chỉ chơi đôi: 10 trận đôi thường được tính rồi trận xếp hạng 1v1 đầu tiên (xem lý do Sao để báo cáo)
  let onlyDoubles = null;
  {
    const W = await mk('ok');
    // ba ghế còn lại là bot (không tính gặp cùng đối thủ): trận thường có bot vẫn được tính
    for (let k = 0; O.get(O.st.counts2, W) < 10 && k < 30; k++) await rec2(p2Of(norm2[k % norm2.length], 'thuong', [W, null, null, null]), 'chỉ chơi đôi');
    assert.equal(O.get(O.st.counts2, W), 10, 'đủ 10 trận đôi được tính');
    const res = await rec1(p1Of(normal1[n++ % normal1.length].r, { uid: W }, { uid: V[4] }), 'chỉ chơi đôi');
    onlyDoubles = res.players.find((x) => x.user_id === W).stars_reason;
    assert.notEqual(onlyDoubles, 'new_account');
  }
  // 4c) Trần 200 Sao mỗi ngày chung 1v1 và 2v2: một người thắng bot Pro liên tục tới trần, rồi một trận đôi thường có bot
  {
    const u = V[V.length - 1];
    const today = await ok(`select pik_vn_day(now());`);
    for (let k = 0; O.get(O.st.cap, today + u) < STAR_RULES.matchCap && k < 40; k++) {
      const g = normal1[(n++) % normal1.length];
      const p = p1Of(g.r, { uid: u }, { bot: 'pro' });
      if (p.winner !== 0) { p.players.reverse().forEach((y, i) => (y.side = i)); }   // người ở phía thắng
      await rec1(p, 'tới trần');
    }
    assert.equal(O.get(O.st.cap, today + u), STAR_RULES.matchCap, 'đã chạm trần ngày');
    const res = await rec2(p2Of(bot2.find((g) => g.opt.bots.length === 1) ?? norm2[0], 'thuong', [u, V[0], V[1], V[2]].map((x, i) => (bot2.find((g) => g.opt.bots.length === 1)?.opt.bots.includes(SEATS[i]) ? null : x))), 'sau trần');
    const me = res.seats.find((s) => s.user_id === u);
    if (me) assert.equal(me.stars, 0, 'trận đôi sau trần không cộng Sao');
  }
  // 5) Trận trộn: xếp hạng 1v1, gặp bot, bỏ trận, đứng im, chưa xác minh, khách; 2v2 hạng, hạng có bot, thường, bạn bè,
  //    bỏ trận có bot thay, rớt mạng, hủy, đội bỏ trận. Ghi trùng tuần tự xen giữa.
  const party = () => 'p' + Math.floor(rand() * 1e9).toString(36);
  while (recorded.length < TOTAL) {
    const x = rand();
    let res, p;
    if (x < 0.30) {
      const [a, b] = shuffle(V); p = p1Of(pick(normal1).r, { uid: a }, { uid: b }); res = await rec1(p, 'xếp hạng');
    } else if (x < 0.38) {
      p = p1Of(pick(normal1).r, { uid: pick([...V, ...U, G]) }, { bot: pick(['easy', 'mid', 'hard', 'pro']) }); if (rand() < 0.5) p.players.reverse().forEach((y, i) => (y.side = i));
      p.winner = p.winner; res = await rec1(p, 'gặp bot');
    } else if (x < 0.46) {
      const [a, b] = shuffle(V); p = p1Of(pick(odd1).r, { uid: a }, { uid: b }); res = await rec1(p, 'bỏ trận 1v1');
    } else if (x < 0.50) {
      p = p1Of(pick(normal1).r, { uid: pick([...U, G]) }, { uid: pick(V) }); res = await rec1(p, 'chưa xác minh');
    } else if (x < 0.70) {
      const who = shuffle(V).slice(0, 4); if (rand() < 0.1) who[3] = pick(U);
      p = p2Of(pick(norm2), 'hang', who); res = await rec2(p, 'đôi hạng');
    } else if (x < 0.82) {
      const g = pick(ev2);
      const who = shuffle(V).slice(0, 4);
      const pa = rand() < 0.4 ? party() : null, pb = rand() < 0.4 ? party() : null;
      p = p2Of(g, 'hang', who, { A1: pa, A2: pa, B1: pb, B2: pb }); res = await rec2(p, 'đôi bỏ trận / rớt mạng');
    } else if (x < 0.90) {
      const g = pick(bot2);
      const who = shuffle([...V, ...U]).slice(0, 4).map((u, i) => (g.opt.bots.includes(SEATS[i]) ? null : u));
      p = p2Of(g, pick(['hang_bot', 'thuong']), who); res = await rec2(p, 'đôi có bot');
    } else {
      const g = pick([...norm2, ...ev2]);
      const who = shuffle([...V, ...U, G]).slice(0, 4);
      const pa = party(), pb = party();
      p = p2Of(g, pick(['thuong', 'ban']), who, { A1: pa, A2: pa, B1: pb, B2: pb }); res = await rec2(p, 'đôi thường / bạn bè');
    }
    if (recorded.length % 15 === 0) {
      const again = p.players ? await call1(p) : await call2(p);
      assert.equal(again.dup, true);
      assert.deepEqual(again.players ?? again.seats, res.players ?? res.seats, 'ghi lại trả đúng kết quả cũ');
    }
  }

  // ---------- đối chiếu cuối ----------
  const st = O.st;
  // một dòng mỗi trận, không thừa không thiếu
  assert.equal(Number(await ok(`select count(*) from pik_match;`)), recorded.filter((r) => r.kind === 1).length);
  assert.equal(Number(await ok(`select count(*) from pik_match2;`)), recorded.filter((r) => r.kind === 2).length);

  for (const { id: u } of users) {
    // MMR và số trận
    const r1 = (await rows(`select mmr, ranked_played, ranked_won, bot_played from pik_rating where user_id = '${u}'`))[0] ?? { mmr: 1000, ranked_played: 0, ranked_won: 0, bot_played: 0 };
    assert.deepEqual(r1, { mmr: O.get(st.mmr1, u, 1000), ...(st.rating1.get(u) ?? { ranked_played: 0, ranked_won: 0, bot_played: 0 }) }, `bảng 1v1 của ${kindOf.get(u)} ${u}`);
    const r2 = (await rows(`select mmr, played, won, bot_played from pik_rating2 where user_id = '${u}'`))[0] ?? { mmr: 1000, played: 0, won: 0, bot_played: 0 };
    assert.deepEqual(r2, { mmr: O.get(st.mmr2, u, 1000), ...(st.rating2.get(u) ?? { played: 0, won: 0, bot_played: 0 }) }, `bảng 2v2 của ${u}`);
    // MMR = 1000 + tổng thay đổi từng trận
    assert.equal(Number(await ok(`select 1000 + coalesce(sum(mmr_delta), 0) from pik_match_player where user_id = '${u}';`)), r1.mmr);
    assert.equal(Number(await ok(`select 1000 + coalesce(sum(mmr_delta), 0) from pik_match2_seat where user_id = '${u}';`)), r2.mmr);
    // ví = sổ cái; Sao trận trong sổ cái = Sao ghi ở dòng trận
    const w = (await rows(`select stars, match_today from pik_wallet where user_id = '${u}'`))[0] ?? { stars: 0, match_today: 0 };
    assert.equal(Number(await ok(`select coalesce(sum(delta), 0) from pik_star_ledger where user_id = '${u}';`)), w.stars, 'ví khớp sổ cái');
    const led = Number(await ok(`select coalesce(sum(delta), 0) from pik_star_ledger where user_id = '${u}' and idem_key like 'match:%';`));
    assert.equal(led, O.get(st.stars1, u) + O.get(st.stars2, u), 'Sao trận trong sổ cái');
    assert.equal(Number(await ok(`select coalesce(sum(stars), 0) from pik_match_player where user_id = '${u}';`)), O.get(st.stars1, u));
    assert.equal(Number(await ok(`select coalesce(sum(stars), 0) from pik_match2_seat where user_id = '${u}';`)), O.get(st.stars2, u));
    // trần 200 Sao mỗi ngày chung 1v1 và 2v2
    for (const d of await rows(`select day, sum(delta)::int s from (select pik_vn_day(created_at) as day, delta from pik_star_ledger where user_id = '${u}' and idem_key like 'match:%') z group by day`)) {
      assert.ok(d.s <= STAR_RULES.matchCap, `trần ngày ${d.day}: ${d.s}`);
      assert.equal(d.s, O.get(st.cap, d.day + u));
    }
    // mùa: Sao và số trận
    const sp = (await rows(`select played, won, bot_played, stars from pik_season_player where user_id = '${u}' and season_id = ${lit(season)}`))[0];
    if (sp) {
      const z = st.rating1.get(u);
      assert.deepEqual(sp, { played: z.ranked_played, won: z.ranked_won, bot_played: z.bot_played, stars: O.get(st.stars1, u) }, 'mùa 1v1');
    }
    // nhiệm vụ: tiến độ ngày và tuần theo trận được tính
    for (const z of [...st.quest.values()].filter((y) => y.u === u)) {
      for (const ev of ['play', 'win', 'ranked']) {
        assert.equal(Number(await ok(`select pik_quest_progress('${u}', '${ev}', 'day', '${z.day}');`)), z[ev], `nhiệm vụ ngày ${ev} ${z.day}`);
      }
    }
    // XP Pass: mỗi ngày min(thắng×xp_win + thua×xp_play, trần ngày)
    const days = [...st.quest.values()].filter((y) => y.u === u);
    const xpWant = days.reduce((a, y) => a + Math.min(y.win * pass.xp_win + (y.play - y.win) * pass.xp_play, pass.xp_day_cap), 0);
    const xp = JSON.parse(await ok(`select pik_pass_xp('${u}', (select s from pik_pass_season s where id = ${lit(season)}))::text;`));
    assert.equal(xp.xp, xpWant, `XP Pass của ${kindOf.get(u)} ${u}`);
  }
  // bỏ trận 2v2 được ghi để khóa hàng
  assert.equal(Number(await ok(`select count(*) from pik_doi_abandon;`)), st.abandons.size);
  // mùa 2v2: Sao trận hạng và hạng có bot
  for (const r of await rows(`select user_id, stars from pik_season_player2 where season_id = ${lit(season)}`)) {
    const s = Number(await ok(`select coalesce(sum(z.stars), 0) from pik_match2_seat z join pik_match2 m on m.id = z.match_id
      where z.user_id = '${r.user_id}' and m.kind in ('hang','hang_bot') and not m.cancelled;`));
    assert.equal(r.stars, s, 'mùa 2v2');
  }

  // nhận thưởng nhiệm vụ ngày: đủ tiến độ thì nhận một lần, XP nhiệm vụ cộng ngoài trần trận; khách không nhận
  const today = await ok(`select pik_vn_day(now());`);
  const quests = await rows(`select id, event, target, stars, xp from pik_quests_of('day', '${today}')`);
  for (const u of [V[0], V[3], U[0], G]) {
    const before = JSON.parse(await ok(`select pik_pass_xp('${u}', (select s from pik_pass_season s where id = ${lit(season)}))::text;`));
    let gainXp = 0;
    for (const qd of quests) {
      const prog = [...st.quest.values()].find((y) => y.u === u && y.day === today)?.[qd.event] ?? 0;
      const r = JSON.parse(await ok(`select pik_quest_claim('${qd.id}')::text;`, 'authenticated', u));
      if (['play', 'win', 'ranked'].includes(qd.event) && prog >= qd.target && kindOf.get(u) !== 'guest') { assert.equal(r.ok, true, `${qd.id} ${JSON.stringify(r)}`); gainXp += qd.xp; }
      else assert.equal(r.ok, false);
      if (kindOf.get(u) === 'guest' && prog >= qd.target) assert.equal(r.reason, 'guest');
      const again = JSON.parse(await ok(`select pik_quest_claim('${qd.id}')::text;`, 'authenticated', u));
      if (r.ok) assert.ok(again.dup === true || again.ok === false, 'nhận lần hai không cộng thêm: ' + JSON.stringify(again));
    }
    const after = JSON.parse(await ok(`select pik_pass_xp('${u}', (select s from pik_pass_season s where id = ${lit(season)}))::text;`));
    assert.equal(after.xp - before.xp, gainXp, 'XP nhiệm vụ');
    assert.equal(Number(await ok(`select coalesce(sum(delta), 0) from pik_star_ledger where user_id = '${u}';`)),
      Number(await ok(`select stars from pik_wallet where user_id = '${u}';`)), 'ví khớp sổ cái sau khi nhận nhiệm vụ');
  }

  // tệp đối soát chỉ đọc (supabase/doi-soat.sql): dữ liệu đúng thì mọi dòng 0 lỗi; sửa bậy một chỗ thì phải thấy
  const doiSoat = async () => { const r = await psql(DB, ['-F', '|', '-f', 'supabase/doi-soat.sql']); assert.equal(r.code, 0, r.err); return Object.fromEntries(r.out.split('\n').filter((x) => /^\d+\|/.test(x)).map((x) => { const [a, , n] = x.split('|'); return [a, Number(n)]; })); };
  const sach = await doiSoat(); assert.equal(Object.keys(sach).length, 10); assert.ok(Object.values(sach).every((n) => n === 0), 'đối soát: ' + JSON.stringify(sach));
  await ok(`update pik_wallet set stars = stars + 5 where user_id = '${V[0]}';`); assert.equal((await doiSoat())[1], 1); await ok(`update pik_wallet set stars = stars - 5 where user_id = '${V[0]}';`);
  await ok(`update pik_rating set mmr = mmr + 1 where user_id = '${V[1]}';`); assert.equal((await doiSoat())[6], 1); await ok(`update pik_rating set mmr = mmr - 1 where user_id = '${V[1]}';`);
  assert.deepEqual(await doiSoat(), sach);

  // tổng kết để báo cáo
  const sum = await rows(`select 'm1' k, stars_reason r, count(*)::int n from pik_match_player where user_id is not null group by 2
    union all select 'm2', stars_reason, count(*)::int from pik_match2_seat where user_id is not null group by 2 order by 1, 2`);
  const capped = Number(await ok(`select (select count(*) from pik_match_player where stars < stars_want) + (select count(*) from pik_match2_seat where stars < stars_want);`));
  const reduced = Number(await ok(`select count(*) from pik_match2_seat where reduced;`));
  t.diagnostic(`mô phỏng bằng trọng tài: ${sims} trận (1v1 ${pool1.length}, 2v2 ${pool2.length}); lần ghi kết quả: ${recorded.length}`);
  assert.ok(capped > 0, 'có trận bị trần ngày');
  t.diagnostic(`người đã có 10 trận đôi được tính, trận xếp hạng 1v1 đầu tiên: ${onlyDoubles}`);
  t.diagnostic(`lý do Sao: ${sum.map((s) => `${s.k}:${s.r}=${s.n}`).join(' ')}; bị trần ngày: ${capped}; giảm điểm trừ: ${reduced}`);
});
