-- PIK! · Nhiệm vụ ngày và tuần, thưởng thắng đầu ngày, quà tân thủ 7 ngày, Pickle Pass miễn phí (Ngày 4)
--
-- Master Plan v2.2 mục 4.3, 5.2, 5.3, 5.3a, 5.8, 6.4, 6.5 (claim-reward).
-- - Nhiệm vụ ngày: 3 nhiệm vụ mỗi ngày (giờ Việt Nam), 20 Sao mỗi nhiệm vụ (60 mỗi ngày).
--   Nhiệm vụ tuần: 2 nhiệm vụ mỗi tuần (từ thứ Hai), 150 Sao mỗi nhiệm vụ (300 mỗi tuần).
-- - Thắng đầu ngày: thêm 20 Sao, một lần mỗi ngày, cho trận thắng có Sao do máy chủ trận ghi; ngoài trần trận 200.
-- - Quà tân thủ 7 ngày: mỗi ngày nhận một món đồ vĩnh viễn, ngày 7 là một bộ trang phục. Một ngày nhận một quà.
-- - Pickle Pass: theo mùa xếp hạng hiện có (pik_season, 4–6 tuần), 30 bậc, một nhánh miễn phí; 5 bậc Sao × 100 (500 mỗi mùa), khoảng 10 món vĩnh viễn, danh hiệu.
--   XP Pass từ trận (trần ngày riêng) và nhiệm vụ.
--
-- Tiến độ không do máy khách báo: tính lại mỗi lần đọc từ dữ liệu máy chủ đã ghi
-- (sổ cái Sao: ai_win, drill, daily, shop_*; trận máy chủ: pik_match_player). Không sửa hàm ghi trận hay hàm nhận Sao cũ,
-- nên 4 quy định kinh tế Ngày 3 (điều kiện 10 trận, bỏ trận, chốt mùa, thang AI 1/2/3/4 và bot 6/10/14/18) giữ nguyên.
-- Nhận thưởng do máy khách bấm, máy chủ kiểm điều kiện, trả Sao qua pik_star_apply, cấp đồ qua pik_inventory_grant,
-- một khóa cho mỗi phần thưởng nên bấm lại hay gửi cùng lúc chỉ nhận một lần. Khóa ví trước như cửa hàng.
-- Tài khoản khách (ẩn danh) không nhận Sao từ nhiệm vụ, thắng đầu ngày hay bậc Sao của Pass (Master Plan 5.3a),
-- vẫn có tiến độ và vẫn nhận đồ; gắn email rồi nhận Sao sau được.
--
-- Chạy sau 20261217100000_cua_hang.sql. Chạy lại được. Quay lui: xem cuối tệp.

-- ---------- nhiệm vụ ----------
-- event: play (đánh hết trận), win (thắng), ranked (trận xếp hạng với người), drill (sao luyện tập mới),
--        daily (xong Thử thách ngày), shop (thuê, gia hạn hoặc mua đứt một món)
create table if not exists public.pik_quest_def(
  id     text primary key check (id ~ '^[a-z0-9_]+$'),
  period text not null check (period in ('day','week')),
  ord    int  not null,
  title  text not null,
  event  text not null check (event in ('play','win','ranked','drill','daily','shop')),
  target int  not null check (target > 0),
  stars  int  not null check (stars >= 0),
  xp     int  not null check (xp >= 0),        -- XP Pass khi nhận
  active boolean not null default true,
  unique (period, ord)
);
-- Trung 16/12: bỏ nhiệm vụ "Thuê 1 món" (thưởng 150 lớn hơn giá thuê rẻ nhất), thay bằng nhiệm vụ chơi.
delete from public.pik_quest_def where id = 'w_shop_1';
-- 23/12: 12 bài lẻ cũ đã bỏ, không còn sao luyện tập mới, nên thay "Đạt 2 sao luyện tập mới" bằng nhiệm vụ ai cũng làm được.
delete from public.pik_quest_def where id = 'd_drill_2';

insert into public.pik_quest_def(id, period, ord, title, event, target, stars, xp) values
  ('d_win_1',    'day', 0, 'Thắng 1 trận',                  'win',    1, 20, 100),
  ('d_play_3',   'day', 1, 'Đánh hết 3 trận',               'play',   3, 20, 100),
  ('d_daily',    'day', 2, 'Hoàn thành Thử thách ngày',     'daily',  1, 20, 100),
  ('d_win_3',    'day', 3, 'Thắng 3 trận',                  'win',    3, 20, 100),
  ('d_play_5',   'day', 4, 'Đánh hết 5 trận',               'play',   5, 20, 100),
  ('d_ranked_2', 'day', 5, 'Đánh 2 trận xếp hạng',          'ranked', 2, 20, 100),
  ('w_win_15',   'week', 0, 'Thắng 15 trận trong tuần',     'win',   15, 150, 300),
  ('w_play_30',  'week', 1, 'Đánh hết 30 trận trong tuần',  'play',  30, 150, 300),
  ('w_ranked_10','week', 2, 'Đánh 10 trận xếp hạng',        'ranked',10, 150, 300),
  ('w_daily_5',  'week', 3, 'Hoàn thành 5 Thử thách ngày',  'daily',  5, 150, 300)
on conflict (id) do update set period = excluded.period, ord = excluded.ord, title = excluded.title, event = excluded.event,
  target = excluded.target, stars = excluded.stars, xp = excluded.xp;

-- ---------- quà tân thủ 7 ngày ----------
-- Đồ là mẫu riêng trong pik_reward_catalog (không bán). Tên dưới đây là chỗ giữ, chờ bản thiết kế Gemini được duyệt.
insert into public.pik_reward_catalog(item_id, name, grp, source_hint) values
  ('tan-thu-bang-tay',    'Băng tay Tân thủ',      'Phụ kiện',   'starter'),
  ('tan-thu-sticker',     'Sticker Chào sân',      'Sticker',    'starter'),
  ('tan-thu-vet-bong',    'Vệt Tân thủ',           'Hiệu ứng',   'starter'),
  ('tan-thu-mu',          'Mũ Tân thủ',            'Phụ kiện',   'starter'),
  ('tan-thu-an-mung',     'Ăn mừng Đập tay',       'Động tác',   'starter'),
  ('tan-thu-giay',        'Giày Tân thủ',          'Giày',       'starter'),
  ('tan-thu-bo',          'Bộ Tân thủ',            'Trang phục', 'starter')
on conflict (item_id) do update set name = excluded.name, grp = excluded.grp, source_hint = excluded.source_hint;
create table if not exists public.pik_starter_gift(
  day     int primary key check (day between 1 and 7),
  item_id text not null references public.pik_reward_catalog(item_id)
);
insert into public.pik_starter_gift(day, item_id) values
  (1, 'tan-thu-bang-tay'), (2, 'tan-thu-sticker'), (3, 'tan-thu-vet-bong'), (4, 'tan-thu-mu'),
  (5, 'tan-thu-an-mung'), (6, 'tan-thu-giay'), (7, 'tan-thu-bo')
on conflict (day) do update set item_id = excluded.item_id;

-- ---------- Pickle Pass ----------
-- Pass gắn với mùa xếp hạng (pik_season của 20261216100000_mua_xep_hang_sao.sql): mỗi mùa có cấu hình Pass riêng,
-- thời gian của Pass là thời gian của mùa. Mùa chưa có cấu hình thì không có Pass.
create table if not exists public.pik_pass_config(
  season_id  text primary key references public.pik_season(id) on delete cascade,
  tiers      int not null default 30 check (tiers between 1 and 100),
  tier_xp    int not null default 500 check (tier_xp > 0),
  xp_win     int not null default 100 check (xp_win >= 0),     -- XP mỗi trận thắng (đã gồm phần đánh hết trận)
  xp_play    int not null default 50 check (xp_play >= 0),     -- XP mỗi trận đánh hết mà không thắng
  xp_day_cap int not null default 600 check (xp_day_cap >= 0), -- trần XP từ trận mỗi ngày (giờ Việt Nam); XP nhiệm vụ ngoài trần
  created_at timestamptz not null default now()
);
create or replace view public.pik_pass_season as
  select s.id, s.name, s.starts_at, s.ends_at, s.closed_at, c.tiers, c.tier_xp, c.xp_win, c.xp_play, c.xp_day_cap
    from public.pik_season s join public.pik_pass_config c on c.season_id = s.id;
create table if not exists public.pik_pass_tier(
  season_id text not null references public.pik_pass_config(season_id) on delete cascade,
  tier      int  not null check (tier > 0),
  stars     int  not null default 0 check (stars >= 0),
  item_id   text references public.pik_reward_catalog(item_id),
  title     text,
  primary key (season_id, tier)
);

-- ---------- phần thưởng đã nhận ----------
-- Một dòng cho mỗi phần thưởng; khóa: quest:<id>:<ngày bắt đầu kỳ>, first_win:<ngày>, starter:<ngày 1..7>, pass:<mùa>:<bậc>.
create table if not exists public.pik_reward_claim(
  user_id    uuid not null references auth.users(id) on delete cascade,
  key        text not null,
  kind       text not null check (kind in ('quest','first_win','starter','pass')),
  ref        text,
  stars      int  not null default 0,
  xp         int  not null default 0,      -- XP Pass mà phần thưởng này mang lại (nhiệm vụ)
  item_id    text,
  created_at timestamptz not null default now(),
  primary key (user_id, key)
);
create index if not exists pik_reward_claim_kind on public.pik_reward_claim(user_id, kind, created_at);

-- Sổ cái nhận thêm 4 lý do. Đặt lại ràng buộc ngay trong tệp này (danh sách đầy đủ, khớp các tệp trước),
-- để chạy tệp này sau khi #91 đã chạy vẫn đúng, không cần chạy lại migration cũ.
alter table public.pik_star_ledger drop constraint if exists pik_star_ledger_reason;
alter table public.pik_star_ledger add constraint pik_star_ledger_reason
  check (reason in ('open','drill','ai_win','tour_champ','daily','daily_streak','buy_item','buy_color','admin',
                    'ranked_win','ranked_loss','bot_win','bot_loss','shop_rent','shop_buy',
                    'quest','first_win','starter','pass'));

-- ---------- hàm phụ ----------
create or replace function public.pik_vn_start(p_day date) returns timestamptz
language sql immutable as $$ select p_day::timestamp at time zone 'Asia/Ho_Chi_Minh' $$;
create or replace function public.pik_vn_week(p_day date) returns date
language sql immutable as $$ select p_day - (extract(isodow from p_day)::int - 1) $$;

create or replace function public.pik_is_guest(p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select coalesce((to_jsonb(u)->>'is_anonymous')::boolean, false) from auth.users u where u.id = p_user), true) $$;

-- Sự kiện chơi của một người trong khoảng [p_from, p_to), lấy từ dữ liệu máy chủ.
-- Trận máy chủ: tính khi lý do Sao khác forfeit, short, idle (đánh hết, đủ 60 giây và 8 pha, có đánh bóng).
-- Thắng máy (ai_win) tính là một trận đánh hết và thắng.
-- star_win (thưởng thắng đầu ngày, Trung chốt 16/12): chỉ trận do máy chủ trận ghi (xếp hạng, gặp bot) mà người chơi
-- thắng có Sao (stars_reason = 'win'). Thắng máy do máy khách báo (ai_win) không tính cho tới khi có kiểm nhật ký trận AI.
create or replace function public.pik_play_events(p_user uuid, p_from timestamptz, p_to timestamptz)
returns table(at timestamptz, play int, win int, ranked int, drill int, daily int, shop int, star_win int)
language sql stable security definer set search_path = public as $$
  select l.created_at, (l.reason = 'ai_win')::int, (l.reason = 'ai_win')::int, 0, (l.reason = 'drill')::int,
         (l.reason = 'daily')::int, (l.reason in ('shop_rent','shop_buy'))::int, 0
    from pik_star_ledger l
   where l.user_id = p_user and l.created_at >= p_from and l.created_at < p_to
     and l.reason in ('ai_win','drill','daily','shop_rent','shop_buy')
  union all
  select m.created_at, 1, (mp.side = m.winner)::int, (not m.vs_bot)::int, 0, 0, 0, (mp.stars_reason = 'win')::int
    from pik_match_player mp join pik_match m on m.id = mp.match_id
   where mp.user_id = p_user and m.created_at >= p_from and m.created_at < p_to
     and mp.stars_reason is not null and mp.stars_reason not in ('forfeit','short','idle')
$$;

-- Nhiệm vụ của một kỳ: chọn xoay vòng trong các nhiệm vụ đang bật, 3 mỗi ngày, 2 mỗi tuần.
-- Món thứ (số kỳ × n + i) mod số nhiệm vụ của kỳ, như ưu đãi ngày của cửa hàng.
create or replace function public.pik_quests_of(p_period text, p_start date) returns setof pik_quest_def
language sql stable security definer set search_path = public as $$
  with c as (select count(*)::bigint as n from pik_quest_def where period = p_period and active),
       b as (select case when p_period = 'day' then (p_start - date '1970-01-01')::bigint
                         else ((p_start - date '1970-01-05') / 7)::bigint end as idx,     -- 5/1/1970 là thứ Hai
                    case when p_period = 'day' then 3 else 2 end as m)
  select q.* from b, c, generate_series(0, least(b.m, c.n)::int - 1) g(i)
  cross join lateral (select * from pik_quest_def d where d.period = p_period and d.active
                       order by d.ord offset ((b.idx * b.m + g.i) % c.n) limit 1) q
  order by g.i
$$;

-- Tiến độ của một người cho một loại sự kiện trong kỳ bắt đầu p_start.
create or replace function public.pik_quest_progress(p_user uuid, p_event text, p_period text, p_start date) returns int
language sql stable security definer set search_path = public as $$
  select coalesce(sum(case p_event when 'play' then play when 'win' then win when 'ranked' then ranked
                                   when 'drill' then drill when 'daily' then daily when 'shop' then shop end), 0)::int
    from pik_play_events(p_user, pik_vn_start(p_start),
                         pik_vn_start(p_start + case when p_period = 'day' then 1 else 7 end))
$$;

-- Mùa Pass đang diễn ra, hoặc null.
create or replace function public.pik_pass_current() returns pik_pass_season
language sql stable security definer set search_path = public as $$
  select * from pik_pass_season where id = (pik_season_current()).id $$;

-- XP Pass của một người trong một mùa: XP trận theo ngày (trần ngày) + XP nhiệm vụ đã nhận trong mùa.
create or replace function public.pik_pass_xp(p_user uuid, s pik_pass_season) returns jsonb
language sql stable security definer set search_path = public as $$
  with d as (select pik_vn_day(at) as day, sum(win * s.xp_win + (play - win) * s.xp_play) as x
               from pik_play_events(p_user, s.starts_at, s.ends_at) group by 1),
       q as (select coalesce(sum(xp), 0) as x from pik_reward_claim
               where user_id = p_user and kind = 'quest' and created_at >= s.starts_at and created_at < s.ends_at)
  select jsonb_build_object(
    'xp', (select coalesce(sum(least(x, s.xp_day_cap)), 0) from d) + (select x from q),
    'match_today', coalesce((select x from d where day = pik_vn_day(now())), 0),
    'quest', (select x from q))
$$;

-- ---------- máy khách: trạng thái ----------
create or replace function public.pik_rewards_state() returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); today date := pik_vn_day(now()); wk date; w pik_wallet; s pik_pass_season;
  quests jsonb; fw jsonb; starter jsonb; pass jsonb; px jsonb; v_tier int; last_day date; n int;
begin
  if uid is null then raise exception 'Chưa đăng nhập' using errcode = '28000'; end if;
  wk := pik_vn_week(today);
  perform pik_wallet_ensure(uid);
  select * into w from pik_wallet where user_id = uid;

  select coalesce(jsonb_agg(x order by o), '[]'::jsonb) into quests from (
    select o, jsonb_build_object('id', q.id, 'period', q.period, 'title', q.title, 'event', q.event, 'target', q.target,
        'progress', least(q.target, q.prog), 'done', q.prog >= q.target,
        'claimed', exists (select 1 from pik_reward_claim c where c.user_id = uid and c.key = 'quest:' || q.id || ':' || st),
        'stars', q.stars, 'xp', q.xp, 'start', st,
        'endsAt', pik_ms(pik_vn_start(st + case when q.period = 'day' then 1 else 7 end))) as x
    from (select p.*, pik_quest_progress(uid, p.event, p.period, p.st) as prog from (
            select d.*, today as st, row_number() over () as o from pik_quests_of('day', today) d
            union all select e.*, wk, 10 + row_number() over () from pik_quests_of('week', wk) e) p) q) t;

  fw := jsonb_build_object('day', today, 'stars', 20,
    'won', exists (select 1 from pik_play_events(uid, pik_vn_start(today), pik_vn_start(today + 1)) where star_win > 0),
    'claimed', exists (select 1 from pik_reward_claim where user_id = uid and key = 'first_win:' || today));

  select count(*), max(pik_vn_day(created_at)) into n, last_day from pik_reward_claim where user_id = uid and kind = 'starter';
  starter := jsonb_build_object('claimed', n, 'next', case when n < 7 then n + 1 end,
    'can', n < 7 and (last_day is null or last_day < today),
    'nextAt', case when n < 7 and last_day >= today then pik_ms(pik_vn_start(today + 1)) end,
    'gifts', (select jsonb_agg(jsonb_build_object('day', g.day, 'item', g.item_id, 'name', r.name, 'group', r.grp) order by g.day)
                from pik_starter_gift g join pik_reward_catalog r using (item_id)));

  s := pik_pass_current();
  if s.id is not null then
    px := pik_pass_xp(uid, s);
    v_tier := least(s.tiers, (px->>'xp')::int / s.tier_xp);
    pass := jsonb_build_object('season', s.id, 'name', s.name, 'startsAt', pik_ms(s.starts_at), 'endsAt', pik_ms(s.ends_at),
      'xp', (px->>'xp')::int, 'tier', v_tier, 'tiers', s.tiers, 'tier_xp', s.tier_xp,
      'match_xp_today', least((px->>'match_today')::int, s.xp_day_cap), 'xp_day_cap', s.xp_day_cap,
      'xp_win', s.xp_win, 'xp_play', s.xp_play,
      'rewards', (select coalesce(jsonb_agg(jsonb_build_object('tier', t.tier, 'stars', t.stars, 'item', t.item_id,
                    'name', r.name, 'title', t.title, 'unlocked', t.tier <= v_tier,
                    'claimed', exists (select 1 from pik_reward_claim c where c.user_id = uid and c.key = 'pass:' || s.id || ':' || t.tier))
                    order by t.tier), '[]'::jsonb)
                  from pik_pass_tier t left join pik_reward_catalog r using (item_id) where t.season_id = s.id));
  end if;

  return jsonb_build_object('now', pik_ms(now()), 'day', today, 'week', wk, 'guest', pik_is_guest(uid),
    'quests', quests, 'first_win', fw, 'starter', starter, 'pass', pass,
    'wallet', jsonb_build_object('stars', w.stars, 'rev', w.rev), 'inv_rev', w.inv_rev);
end $$;

-- ---------- nhận thưởng (chung) ----------
-- Ghi phần thưởng một lần theo khóa, trả Sao và cấp đồ trong cùng giao dịch. Gọi khi đã khóa ví và đã kiểm điều kiện.
create or replace function public.pik_reward_pay(p_user uuid, p_key text, p_kind text, p_ref text, p_stars int, p_xp int, p_item text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare r jsonb; g jsonb; w pik_wallet;
begin
  insert into pik_reward_claim(user_id, key, kind, ref, stars, xp, item_id) values (p_user, p_key, p_kind, p_ref, p_stars, p_xp, p_item);
  if p_stars > 0 then
    r := pik_star_apply(p_user, p_stars, p_kind, p_ref, p_key);
    if coalesce((r->>'dup')::boolean, false) then raise exception 'phần thưởng đã nhận' using errcode = '40001'; end if;
  end if;
  if p_item is not null then g := pik_inventory_grant(p_user, p_item, case when p_kind = 'starter' then 'starter' else 'reward' end, p_key); end if;
  select * into w from pik_wallet where user_id = p_user;
  return jsonb_build_object('ok', true, 'kind', p_kind, 'ref', p_ref, 'stars', p_stars, 'xp', p_xp, 'item', p_item,
    'item_already', coalesce((g->>'already')::boolean, false),
    'wallet', jsonb_build_object('stars', w.stars, 'rev', w.rev), 'inv_rev', w.inv_rev);
end $$;

-- Phản hồi không nhận được (không đổi gì).
create or replace function public.pik_reward_no(p_user uuid, p_reason text, p_extra jsonb default '{}') returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('ok', false, 'reason', p_reason,
    'wallet', (select jsonb_build_object('stars', stars, 'rev', rev) from pik_wallet where user_id = p_user),
    'inv_rev', (select inv_rev from pik_wallet where user_id = p_user)) || p_extra $$;

-- Phản hồi khi khóa đã nhận: kết quả như lần đầu, thêm dup=true.
create or replace function public.pik_reward_dup(p_user uuid, p_key text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('ok', true, 'dup', true, 'kind', c.kind, 'ref', c.ref, 'stars', c.stars, 'xp', c.xp, 'item', c.item_id,
    'wallet', jsonb_build_object('stars', w.stars, 'rev', w.rev), 'inv_rev', w.inv_rev)
  from pik_reward_claim c join pik_wallet w using (user_id) where c.user_id = p_user and c.key = p_key $$;

-- ---------- máy khách: nhận thưởng nhiệm vụ ----------
-- Chỉ nhận nhiệm vụ của kỳ hiện tại (hôm nay / tuần này). Trả {ok, stars, xp, wallet, inv_rev} hoặc
-- {ok:false, reason: not_today | not_done | guest, progress, target}.
create or replace function public.pik_quest_claim(p_quest text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); today date := pik_vn_day(now()); q pik_quest_def; st date; k text; prog int;
begin
  if uid is null then raise exception 'Chưa đăng nhập' using errcode = '28000'; end if;
  select * into q from pik_quest_def where id = p_quest;
  if not found then raise exception 'không có nhiệm vụ này' using errcode = '22023'; end if;
  st := case when q.period = 'day' then today else pik_vn_week(today) end;
  perform pik_wallet_ensure(uid);
  perform 1 from pik_wallet where user_id = uid for update;
  k := 'quest:' || q.id || ':' || st;
  if exists (select 1 from pik_reward_claim where user_id = uid and key = k) then return pik_reward_dup(uid, k); end if;
  if not exists (select 1 from pik_quests_of(q.period, st) x where x.id = q.id) then return pik_reward_no(uid, 'not_today'); end if;
  prog := pik_quest_progress(uid, q.event, q.period, st);
  if prog < q.target then return pik_reward_no(uid, 'not_done', jsonb_build_object('progress', prog, 'target', q.target)); end if;
  if pik_is_guest(uid) then return pik_reward_no(uid, 'guest'); end if;
  return pik_reward_pay(uid, k, 'quest', q.id || ':' || st, q.stars, q.xp, null);
end $$;

-- ---------- máy khách: thưởng thắng đầu ngày ----------
-- 20 Sao một lần mỗi ngày (giờ Việt Nam) khi hôm nay đã có trận thắng ở chế độ có Sao. Ngoài trần trận 200.
create or replace function public.pik_first_win_claim() returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); today date := pik_vn_day(now()); k text := 'first_win:' || pik_vn_day(now());
begin
  if uid is null then raise exception 'Chưa đăng nhập' using errcode = '28000'; end if;
  perform pik_wallet_ensure(uid);
  perform 1 from pik_wallet where user_id = uid for update;
  if exists (select 1 from pik_reward_claim where user_id = uid and key = k) then return pik_reward_dup(uid, k); end if;
  if not exists (select 1 from pik_play_events(uid, pik_vn_start(today), pik_vn_start(today + 1)) where star_win > 0) then
    return pik_reward_no(uid, 'no_win');
  end if;
  if pik_is_guest(uid) then return pik_reward_no(uid, 'guest'); end if;
  return pik_reward_pay(uid, k, 'first_win', today::text, 20, 0, null);
end $$;

-- ---------- máy khách: quà tân thủ ----------
-- Nhận quà ngày tiếp theo; mỗi ngày (giờ Việt Nam) nhận được một quà. Tài khoản khách cũng nhận (chỉ có đồ, không có Sao).
-- {ok:false, reason: done | tomorrow, nextAt}.
create or replace function public.pik_starter_claim() returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); today date := pik_vn_day(now()); n int; last_day date; g pik_starter_gift;
begin
  if uid is null then raise exception 'Chưa đăng nhập' using errcode = '28000'; end if;
  perform pik_wallet_ensure(uid);
  perform 1 from pik_wallet where user_id = uid for update;
  select count(*), max(pik_vn_day(created_at)) into n, last_day from pik_reward_claim where user_id = uid and kind = 'starter';
  if n >= 7 then return pik_reward_no(uid, 'done'); end if;
  if last_day >= today then
    return pik_reward_no(uid, 'tomorrow', jsonb_build_object('nextAt', pik_ms(pik_vn_start(today + 1)), 'next', n + 1));
  end if;
  select * into g from pik_starter_gift where day = n + 1;
  return pik_reward_pay(uid, 'starter:' || (n + 1), 'starter', (n + 1)::text, 0, 0, g.item_id) || jsonb_build_object('day', n + 1);
end $$;

-- ---------- máy khách: nhận bậc Pass ----------
-- Bậc của mùa đang diễn ra, đã mở (XP đủ). Bậc Sao cần tài khoản không phải khách. {ok:false, reason: no_season | locked | guest}.
create or replace function public.pik_pass_claim(p_tier int) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); s pik_pass_season := pik_pass_current(); t pik_pass_tier; k text; xp int;
begin
  if uid is null then raise exception 'Chưa đăng nhập' using errcode = '28000'; end if;
  perform pik_wallet_ensure(uid);
  perform 1 from pik_wallet where user_id = uid for update;
  if s.id is null then return pik_reward_no(uid, 'no_season'); end if;
  select * into t from pik_pass_tier where season_id = s.id and tier = p_tier;
  if not found then raise exception 'không có bậc này' using errcode = '22023'; end if;
  k := 'pass:' || s.id || ':' || p_tier;
  if exists (select 1 from pik_reward_claim where user_id = uid and key = k) then return pik_reward_dup(uid, k); end if;
  xp := (pik_pass_xp(uid, s)->>'xp')::int;
  if xp < p_tier * s.tier_xp then return pik_reward_no(uid, 'locked', jsonb_build_object('xp', xp, 'need', p_tier * s.tier_xp)); end if;
  if t.stars > 0 and pik_is_guest(uid) then return pik_reward_no(uid, 'guest'); end if;
  return pik_reward_pay(uid, k, 'pass', s.id || ':' || p_tier, t.stars, 0, t.item_id) || jsonb_build_object('tier', p_tier, 'title', t.title);
end $$;

-- ---------- máy khách: lịch sử nhận thưởng ----------
-- Mới nhất trước. p_kind: quest | first_win | starter | pass, hoặc null cho tất cả. Tối đa 200 dòng.
create or replace function public.pik_reward_history(p_kind text default null, p_limit int default 50) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Chưa đăng nhập' using errcode = '28000'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('key', key, 'kind', kind, 'ref', ref, 'stars', stars, 'xp', xp,
            'item', item_id, 'at', pik_ms(created_at),
            'season', case when kind = 'pass' then split_part(ref, ':', 1) end) order by created_at desc, key), '[]'::jsonb)
    from (select * from pik_reward_claim where user_id = uid and (p_kind is null or kind = p_kind)
           order by created_at desc, key limit least(greatest(coalesce(p_limit, 50), 1), 200)) c);
end $$;

-- ---------- máy chủ: bật Pass cho một mùa xếp hạng ----------
-- p_tiers: [{tier, stars, item, title}] (bỏ trống thì mặc định 5 bậc Sao × 100 ở bậc 6, 12, 18, 24, 30, còn lại trống).
-- p_config: {tiers, tier_xp, xp_win, xp_play, xp_day_cap} (bỏ trống dùng mặc định). Đồ phải có trong pik_reward_catalog.
-- Gọi lại cho mùa đã bật thì không đổi gì (dup), để tiến độ và phần thưởng đã nhận không bị tính lại.
create or replace function public.pik_pass_setup(p_season text, p_tiers jsonb default null, p_config jsonb default null) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare c pik_pass_config;
begin
  if not exists (select 1 from pik_season where id = p_season) then raise exception 'không có mùa này' using errcode = '22023'; end if;
  if exists (select 1 from pik_pass_config where season_id = p_season) then return jsonb_build_object('season', p_season, 'dup', true); end if;
  insert into pik_pass_config(season_id, tiers, tier_xp, xp_win, xp_play, xp_day_cap)
    values (p_season, coalesce((p_config->>'tiers')::int, 30), coalesce((p_config->>'tier_xp')::int, 500),
            coalesce((p_config->>'xp_win')::int, 100), coalesce((p_config->>'xp_play')::int, 50),
            coalesce((p_config->>'xp_day_cap')::int, 600))
    returning * into c;
  insert into pik_pass_tier(season_id, tier, stars) select p_season, g, case when g % 6 = 0 then 100 else 0 end from generate_series(1, c.tiers) g;
  if p_tiers is not null then
    update pik_pass_tier t set stars = coalesce((x->>'stars')::int, 0), item_id = x->>'item', title = x->>'title'
      from jsonb_array_elements(p_tiers) x where t.season_id = p_season and t.tier = (x->>'tier')::int;
  end if;
  return jsonb_build_object('season', p_season, 'tiers', c.tiers,
    'stars', (select sum(stars) from pik_pass_tier where season_id = p_season),
    'items', (select count(item_id) from pik_pass_tier where season_id = p_season));
end $$;

-- ---------- quyền ----------
alter table public.pik_quest_def enable row level security;
alter table public.pik_starter_gift enable row level security;
alter table public.pik_pass_config enable row level security;
alter table public.pik_pass_tier enable row level security;
alter table public.pik_reward_claim enable row level security;
revoke all on public.pik_quest_def, public.pik_starter_gift, public.pik_pass_config, public.pik_pass_tier, public.pik_reward_claim,
  public.pik_pass_season from public, anon, authenticated;
drop policy if exists pik_quest_def_sel on public.pik_quest_def;
create policy pik_quest_def_sel on public.pik_quest_def for select to anon, authenticated using (active);
drop policy if exists pik_starter_gift_sel on public.pik_starter_gift;
create policy pik_starter_gift_sel on public.pik_starter_gift for select to anon, authenticated using (true);
drop policy if exists pik_pass_config_sel on public.pik_pass_config;
create policy pik_pass_config_sel on public.pik_pass_config for select to anon, authenticated using (true);
drop policy if exists pik_pass_tier_sel on public.pik_pass_tier;
create policy pik_pass_tier_sel on public.pik_pass_tier for select to anon, authenticated using (true);
drop policy if exists pik_reward_claim_sel on public.pik_reward_claim;
create policy pik_reward_claim_sel on public.pik_reward_claim for select to authenticated using (user_id = auth.uid());
grant select on public.pik_quest_def, public.pik_starter_gift, public.pik_pass_config, public.pik_pass_season, public.pik_pass_tier to anon, authenticated;
grant select on public.pik_reward_claim to authenticated;

revoke all on function public.pik_vn_start(date), public.pik_vn_week(date), public.pik_is_guest(uuid),
  public.pik_play_events(uuid,timestamptz,timestamptz), public.pik_quests_of(text,date),
  public.pik_quest_progress(uuid,text,text,date), public.pik_pass_current(), public.pik_pass_xp(uuid,pik_pass_season),
  public.pik_rewards_state(), public.pik_reward_pay(uuid,text,text,text,int,int,text), public.pik_reward_no(uuid,text,jsonb),
  public.pik_reward_dup(uuid,text), public.pik_quest_claim(text), public.pik_first_win_claim(), public.pik_starter_claim(),
  public.pik_pass_claim(int), public.pik_pass_setup(text,jsonb,jsonb), public.pik_reward_history(text,int)
  from public, anon, authenticated;
grant execute on function public.pik_rewards_state(), public.pik_quest_claim(text), public.pik_first_win_claim(),
  public.pik_starter_claim(), public.pik_pass_claim(int), public.pik_reward_history(text,int) to authenticated;
grant execute on function public.pik_vn_start(date), public.pik_vn_week(date) to anon, authenticated, service_role;
grant execute on function public.pik_pass_setup(text,jsonb,jsonb) to service_role;

-- Quay lui (bỏ nhiệm vụ, tân thủ, thắng đầu ngày, Pass; ví, cửa hàng, xếp hạng giữ nguyên):
--   drop function if exists public.pik_pass_setup(text,jsonb,jsonb), public.pik_reward_history(text,int), public.pik_pass_claim(int),
--     public.pik_starter_claim(), public.pik_first_win_claim(), public.pik_quest_claim(text), public.pik_reward_dup(uuid,text),
--     public.pik_reward_no(uuid,text,jsonb), public.pik_reward_pay(uuid,text,text,text,int,int,text), public.pik_rewards_state(),
--     public.pik_pass_xp(uuid,pik_pass_season), public.pik_pass_current(), public.pik_quest_progress(uuid,text,text,date),
--     public.pik_quests_of(text,date), public.pik_play_events(uuid,timestamptz,timestamptz), public.pik_is_guest(uuid),
--     public.pik_vn_week(date), public.pik_vn_start(date);
--   drop view if exists public.pik_pass_season;
--   drop table if exists public.pik_reward_claim, public.pik_pass_tier, public.pik_pass_config, public.pik_starter_gift, public.pik_quest_def;
--   delete from public.pik_reward_catalog where source_hint = 'starter';   -- chỉ khi chưa cấp cho ai
-- Sao đã nhận nằm trong sổ cái (quest, first_win, starter, pass); đồ đã cấp nằm trong pik_inventory.
