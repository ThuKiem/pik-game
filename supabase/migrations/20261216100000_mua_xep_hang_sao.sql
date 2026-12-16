-- PIK! · Mùa xếp hạng 1v1 và thưởng Sao theo kết quả trận máy chủ (Ngày 3, 16/12)
--
-- Nối hai phần đã có: ví Sao máy chủ (20261215100000_vi_sao_may_chu.sql) và kết quả trận xếp hạng
-- (20261215120000_xep_hang_mmr.sql). Chạy sau cả hai (thứ tự tên tệp). Chạy lại được nhiều lần.
-- Tệp này thay hàm pik_record_match: nếu chạy lại tệp xếp hạng cũ thì chạy lại tệp này sau nó.
--
-- Master Plan v2.2:
-- - 4.1: mùa 4–6 tuần, bậc Bronze → Silver → Gold → Platinum → Diamond → Master.
-- - 4.2: trận gặp bot cho Sao như trận với AI, không đổi MMR.
-- - 5.3, 5.3a: thắng xếp hạng 20, thua đánh hết 8; với máy thắng 6/10/14/18 (Dễ/Vừa/Khó/Pro), thua đánh hết 3;
--   mọi Sao từ trận chung trần 200 mỗi ngày (giờ Việt Nam) với ví máy chủ (pik_wallet.match_today).
-- - 5.7: trận đủ điều kiện (≥ 60 giây, ≥ 8 pha, có đánh bóng thật); bỏ trận 0 Sao; cùng cặp quá 3 trận một ngày
--   thì từ trận thứ 4 cho 0 Sao; xếp hạng cần email đã xác minh và đã chơi ít nhất 10 trận; sổ cái chống ghi trùng theo trận.
--
-- Ví giữ nguyên: số dư chỉ đổi qua pik_star_apply (khóa dòng ví, khóa chống trùng, ghi sổ cái).
-- Quay lui: xem cuối tệp.

-- ---------- bậc hạng ----------
-- Ngưỡng tạm như packages/server/src/rating.ts (TIERS); đổi ở đây thì đổi cả ở đó.
create table if not exists public.pik_tier(
  name    text primary key,
  min_mmr int not null unique check (min_mmr >= 0),
  ord     smallint not null unique
);
insert into public.pik_tier(name, min_mmr, ord) values
  ('Bronze', 0, 1), ('Silver', 1100, 2), ('Gold', 1250, 3), ('Platinum', 1400, 4), ('Diamond', 1550, 5), ('Master', 1700, 6)
on conflict (name) do update set min_mmr = excluded.min_mmr, ord = excluded.ord;

create or replace function public.pik_tier_of(p_mmr int) returns text
language sql stable set search_path = public as $$
  select name from pik_tier where min_mmr <= greatest(coalesce(p_mmr, 0), 0) order by min_mmr desc limit 1 $$;

-- ---------- mùa ----------
create table if not exists public.pik_season(
  id         text primary key check (id ~ '^[A-Za-z0-9_-]{1,32}$'),
  name       text not null check (length(name) between 1 and 60),
  starts_at  timestamptz not null,
  ends_at    timestamptz not null,
  closed_at  timestamptz,                -- lúc chốt mùa (pik_season_close)
  carry      numeric not null default 0.5 check (carry between 0 and 1),  -- hệ số giữ MMR lúc chốt: MMR mới = 1000 + (MMR − 1000) × carry
  created_at timestamptz not null default now(),
  check (ends_at - starts_at between interval '28 days' and interval '42 days')   -- 4–6 tuần
);

-- Kết quả từng người trong từng mùa. Dòng của mùa đã chốt là lịch sử mùa.
create table if not exists public.pik_season_player(
  season_id  text not null references public.pik_season(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  mmr        int  not null,              -- MMR sau trận gần nhất trong mùa
  peak_mmr   int  not null,
  tier       text not null,
  peak_tier  text not null,
  played     int  not null default 0,    -- trận xếp hạng với người
  won        int  not null default 0,
  bot_played int  not null default 0,
  bot_won    int  not null default 0,
  stars      int  not null default 0,    -- Sao từ trận xếp hạng và trận gặp bot trong mùa
  final_mmr  int,                        -- lúc chốt mùa
  final_tier text,
  updated_at timestamptz not null default now(),
  primary key (season_id, user_id)
);
create index if not exists pik_season_player_user on public.pik_season_player(user_id);

-- ---------- thêm cột cho trận ----------
alter table public.pik_match add column if not exists season_id text references public.pik_season(id) on delete set null;
alter table public.pik_match add column if not exists strokes jsonb;   -- [bên 0, bên 1]: cú đánh trả, không tính giao
alter table public.pik_match_player add column if not exists stars int not null default 0;
alter table public.pik_match_player add column if not exists stars_want int not null default 0;  -- số Sao theo luật, trước trần ngày
alter table public.pik_match_player add column if not exists stars_reason text;
create index if not exists pik_match_day on public.pik_match(created_at);

-- Sổ cái nhận thêm 4 nguồn từ trận máy chủ (danh sách giữ khớp với tệp ví Sao).
alter table public.pik_star_ledger drop constraint if exists pik_star_ledger_reason;
alter table public.pik_star_ledger add constraint pik_star_ledger_reason
  check (reason in ('open','drill','ai_win','tour_champ','daily','daily_streak','buy_item','buy_color','admin',
                    'ranked_win','ranked_loss','bot_win','bot_loss','shop_rent','shop_buy',   -- cửa hàng (20261217100000_cua_hang.sql)
                    'quest','first_win','starter','pass'));   -- 20261217120000_nhiem_vu_pass.sql

-- ---------- quyền ----------
alter table public.pik_tier enable row level security;
alter table public.pik_season enable row level security;
alter table public.pik_season_player enable row level security;
revoke all on public.pik_tier, public.pik_season, public.pik_season_player from public, anon, authenticated;
drop policy if exists pik_tier_sel on public.pik_tier;
create policy pik_tier_sel on public.pik_tier for select to anon, authenticated using (true);
grant select on public.pik_tier to anon, authenticated;
drop policy if exists pik_season_sel on public.pik_season;
create policy pik_season_sel on public.pik_season for select to anon, authenticated using (true);
grant select on public.pik_season to anon, authenticated;
drop policy if exists pik_season_player_sel on public.pik_season_player;
create policy pik_season_player_sel on public.pik_season_player for select to authenticated using (user_id = auth.uid());
grant select on public.pik_season_player to authenticated;
grant select on public.pik_tier, public.pik_season, public.pik_season_player to service_role;

-- ---------- luật thưởng (hàm thuần, khớp packages/server/src/rewards.ts) ----------
-- Trả {want, reason}. want là số Sao theo luật, chưa trừ trần ngày. reason:
--   win / loss    được thưởng (thua là thua đánh hết trận)
--   forfeit       người bỏ trận
--   short         trận dưới 60 giây hoặc dưới 8 pha (cả hai bên 0 Sao, kể cả bên thắng do đối thủ bỏ)
--   idle          người chơi đánh trả dưới 3 cú (đứng im)
--   unverified    trận với người: tài khoản chưa xác minh email hoặc là tài khoản khách
--   new_account   trận với người: chưa đủ 10 trận
--   pair_limit    trận với người: cặp này đã đấu 3 trận hôm nay
create or replace function public.pik_match_star_rule(
  p_vs_bot boolean, p_bot text, p_won boolean, p_forfeit boolean,
  p_duration numeric, p_rallies int, p_strokes int,
  p_verified boolean, p_played int, p_pair_today int) returns jsonb
language sql immutable as $$
  select case
    when p_forfeit and not p_won then jsonb_build_object('want', 0, 'reason', 'forfeit')
    when coalesce(p_duration, 0) < 60 or coalesce(p_rallies, 0) < 8 then jsonb_build_object('want', 0, 'reason', 'short')
    when coalesce(p_strokes, 0) < 3 then jsonb_build_object('want', 0, 'reason', 'idle')
    when not p_vs_bot and not coalesce(p_verified, false) then jsonb_build_object('want', 0, 'reason', 'unverified')
    when not p_vs_bot and coalesce(p_played, 0) < 10 then jsonb_build_object('want', 0, 'reason', 'new_account')
    when not p_vs_bot and coalesce(p_pair_today, 0) >= 3 then jsonb_build_object('want', 0, 'reason', 'pair_limit')
    when p_vs_bot then jsonb_build_object('reason', case when p_won then 'win' else 'loss' end,
      'want', case when not p_won then 3 else case p_bot when 'easy' then 6 when 'mid' then 10 when 'hard' then 14 when 'pro' then 18 else 0 end end)
    else jsonb_build_object('reason', case when p_won then 'win' else 'loss' end, 'want', case when p_won then 20 else 8 end)
  end $$;

-- Tài khoản đã xác minh: có email đã xác nhận và không phải tài khoản khách (như cờ verified của vé vào trận).
create or replace function public.pik_account_verified(p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select (to_jsonb(u)->>'email_confirmed_at') is not null
                      and coalesce((to_jsonb(u)->>'is_anonymous')::boolean, false) = false
                   from auth.users u where u.id = p_user), false) $$;

-- Số trận hợp lệ để mở thưởng xếp hạng (điều kiện 10 trận): trận xếp hạng hoặc gặp bot mà người chơi đánh hết,
-- đủ 60 giây và 8 pha, có đánh bóng thật (lý do Sao khác forfeit, short, idle), cộng số lần thắng máy đã nhận Sao.
-- Trận bỏ cuộc, quá ngắn hay đứng im không tính, nên bỏ ngay 10 trận bot không mở được thưởng.
create or replace function public.pik_matches_played(p_user uuid) returns int
language sql stable security definer set search_path = public as $$
  select (select count(*)::int from pik_match_player
            where user_id = p_user and stars_reason is not null and stars_reason not in ('forfeit','short','idle'))
       + (select count(*)::int from pik_star_ledger where user_id = p_user and reason = 'ai_win') $$;

-- Mùa đang diễn ra (chưa chốt, trong khoảng thời gian), hoặc null.
create or replace function public.pik_season_current() returns pik_season
language sql stable security definer set search_path = public as $$
  select * from pik_season where closed_at is null and starts_at <= now() and now() < ends_at order by starts_at desc limit 1 $$;

-- Cộng Sao của một trận cho một người: trần 200 Sao từ trận mỗi ngày chung với pik_star_earn. Gọi khi đã khóa dòng ví.
-- Trả {stars, capped}.
create or replace function public.pik_match_star_pay(p_user uuid, p_want int, p_reason text, p_match text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare w pik_wallet; today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date; n int;
begin
  if p_want <= 0 then return jsonb_build_object('stars', 0, 'capped', false); end if;
  select * into w from pik_wallet where user_id = p_user for update;
  if w.match_day <> today then
    update pik_wallet set match_day = today, match_today = 0 where user_id = p_user returning * into w;
  end if;
  n := least(p_want, greatest(0, 200 - w.match_today));
  if n > 0 then
    update pik_wallet set match_today = match_today + n where user_id = p_user;
    perform pik_star_apply(p_user, n, p_reason, p_match, 'match:' || p_match);
  end if;
  return jsonb_build_object('stars', n, 'capped', n < p_want);
end $$;

-- ---------- kết quả đã ghi của một trận ----------
-- Thêm so với bản cũ: season, mỗi người stars / stars_want / stars_reason / tier, ví hiện tại (wallet: {stars, rev}).
create or replace function public.pik_match_outcome(p_id text, p_dup boolean) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('dup', p_dup, 'id', m.id, 'vs_bot', m.vs_bot, 'winner', m.winner, 'season', m.season_id,
    'players', (select jsonb_agg(jsonb_build_object('side', x.side, 'user_id', x.user_id, 'bot', x.bot_level,
                  'mmr_before', x.mmr_before, 'mmr_after', x.mmr_after, 'mmr_delta', x.mmr_delta,
                  'tier', case when x.user_id is not null then pik_tier_of(x.mmr_after) end,
                  'stars', x.stars, 'stars_want', x.stars_want, 'stars_reason', x.stars_reason,
                  'wallet', (select jsonb_build_object('stars', w.stars, 'rev', w.rev) from pik_wallet w where w.user_id = x.user_id))
                  order by x.side)
                from pik_match_player x where x.match_id = m.id))
  from pik_match m where m.id = p_id $$;

-- ---------- ghi trận: MMR, mùa và Sao trong một giao dịch ----------
-- p: {id, mode, room_id, winner, score:[a,b], forfeit, reason, duration, rallies, strokes:[a,b],
--     players:[{side:0, user_id} | {side:1, bot:'easy|mid|hard|pro'}, ...]}
-- strokes là số cú đánh trả (không tính giao) của mỗi bên; thiếu thì coi là 0 (không thưởng).
create or replace function public.pik_record_match(p jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  v_id text := p->>'id'; v_winner int; v_vs_bot boolean; v_ins text; v_forfeit boolean;
  v_dur numeric; v_ral int; v_str jsonb; v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  pl jsonb; s0 jsonb; s1 jsonb; u0 uuid; u1 uuid; b0 text; b1 text; bot text;
  w uuid; l uuid; rw pik_rating; rl pik_rating; e float8; g int; la int;
  ssn pik_season; pair_today int := 0; v_side int; v_u uuid; won boolean; rule jsonb; pay jsonb;
begin
  -- kiểm dữ liệu
  if v_id is null or v_id !~ '^[A-Za-z0-9_-]{8,64}$' then raise exception 'mã trận không hợp lệ' using errcode = '22023'; end if;
  if coalesce(p->>'mode','') <> 'ranked' then raise exception 'chế độ không hợp lệ' using errcode = '22023'; end if;
  if coalesce(p->>'winner','') not in ('0','1') then raise exception 'bên thắng không hợp lệ' using errcode = '22023'; end if;
  v_winner := (p->>'winner')::int;
  pl := p->'players';
  if jsonb_typeof(pl) <> 'array' or jsonb_array_length(pl) <> 2 then raise exception 'cần đúng hai bên' using errcode = '22023'; end if;
  select x into s0 from jsonb_array_elements(pl) x where x->>'side' = '0';
  select x into s1 from jsonb_array_elements(pl) x where x->>'side' = '1';
  if s0 is null or s1 is null then raise exception 'thiếu phía sân' using errcode = '22023'; end if;
  u0 := nullif(s0->>'user_id','')::uuid; u1 := nullif(s1->>'user_id','')::uuid;
  b0 := s0->>'bot'; b1 := s1->>'bot';
  if (u0 is null) = (b0 is null) or (u1 is null) = (b1 is null) then raise exception 'mỗi bên là người hoặc bot' using errcode = '22023'; end if;
  if coalesce(b0, 'easy') not in ('easy','mid','hard','pro') or coalesce(b1, 'easy') not in ('easy','mid','hard','pro') then
    raise exception 'mức bot không hợp lệ' using errcode = '22023';
  end if;
  if u0 is null and u1 is null then raise exception 'trận phải có người thật' using errcode = '22023'; end if;
  if u0 = u1 then raise exception 'một người không đấu với chính mình' using errcode = '22023'; end if;
  v_str := p->'strokes';
  if v_str is not null and (jsonb_typeof(v_str) <> 'array' or jsonb_array_length(v_str) <> 2) then
    raise exception 'strokes cần hai số' using errcode = '22023';
  end if;
  v_vs_bot := b0 is not null or b1 is not null;
  bot := coalesce(b0, b1);
  v_forfeit := coalesce((p->>'forfeit')::boolean, false);
  v_dur := nullif(p->>'duration','')::numeric;
  v_ral := nullif(p->>'rallies','')::int;

  -- mùa đã hết giờ mà chưa chốt thì chốt trước (trước mọi khóa dòng MMR của trận này)
  if exists (select 1 from pik_season where closed_at is null and ends_at <= now()) then perform pik_season_close_due(); end if;

  -- chống ghi trùng: ai chèn được dòng trận trước thì ghi; lần gọi trùng (kể cả cùng lúc) chờ rồi trả kết quả cũ.
  -- Thử lại sau lỗi mạng, vào lại phòng hay hai tiến trình cùng ghi đều dừng ở đây, nên MMR và Sao chỉ cộng một lần.
  insert into pik_match(id, mode, room_id, vs_bot, winner, score, forfeit, reason, duration_sec, rally_count, strokes)
    values (v_id, 'ranked', left(p->>'room_id', 64), v_vs_bot, v_winner, coalesce(p->'score', '[]'::jsonb),
            v_forfeit, left(p->>'reason', 80), v_dur, v_ral, v_str)
    on conflict (id) do nothing returning id into v_ins;
  if v_ins is null then return pik_match_outcome(v_id, true); end if;

  -- dòng MMR và ví cho người mới; khóa theo thứ tự cố định (MMR rồi ví, theo mã tài khoản) để hai trận cùng lúc không khóa chéo
  insert into pik_rating(user_id) select x from (values (u0), (u1)) t(x) where x is not null on conflict (user_id) do nothing;
  perform 1 from pik_rating where user_id in (u0, u1) order by user_id for update;
  with made as (
    insert into pik_wallet(user_id) select x from (values (u0), (u1)) t(x) where x is not null
    on conflict (user_id) do nothing returning user_id)
  insert into pik_star_ledger(user_id, delta, reason, ref_id, balance_after, idem_key) select user_id, 0, 'open', null, 0, 'open' from made;
  perform 1 from pik_wallet where user_id in (u0, u1) order by user_id for update;

  -- đọc sau khi đã khóa: thấy mọi trận đã ghi xong của cùng hai người, và mùa đã chốt (nếu vừa chốt)
  ssn := pik_season_current();
  update pik_match set season_id = ssn.id where id = v_id and ssn.id is not null;
  if not v_vs_bot then
    select count(*) into pair_today from pik_match m
      where m.id <> v_id and not m.vs_bot and (m.created_at at time zone 'Asia/Ho_Chi_Minh')::date = v_today
        and exists (select 1 from pik_match_player a where a.match_id = m.id and a.user_id = u0)
        and exists (select 1 from pik_match_player b where b.match_id = m.id and b.user_id = u1);
  end if;

  if v_vs_bot then
    insert into pik_match_player(match_id, side, user_id, bot_level, mmr_before, mmr_after, mmr_delta)
      select v_id, x.side, x.u, x.b, rt.mmr, rt.mmr, 0
      from (values (0, u0, b0), (1, u1, b1)) x(side, u, b) left join pik_rating rt on rt.user_id = x.u;
  else
    w := case when v_winner = 0 then u0 else u1 end;
    l := case when v_winner = 0 then u1 else u0 end;
    select * into rw from pik_rating where user_id = w;
    select * into rl from pik_rating where user_id = l;
    -- Elo, K = 32; người thắng được ít nhất 1; người thua không xuống dưới 0
    e := 1.0 / (1.0 + power(10.0::float8, (rl.mmr - rw.mmr) / 400.0));
    g := greatest(1, round((32 * (1 - e))::numeric)::int);
    la := greatest(0, rl.mmr - g);
    insert into pik_match_player(match_id, side, user_id, mmr_before, mmr_after, mmr_delta) values
      (v_id, v_winner, w, rw.mmr, rw.mmr + g, g),
      (v_id, 1 - v_winner, l, rl.mmr, la, la - rl.mmr);
  end if;

  -- Sao và mùa cho từng người thật. Điều kiện 10 trận tính trên số trận trước trận này.
  for v_side, v_u in select x.s, x.u from (values (0, u0), (1, u1)) x(s, u) where x.u is not null loop
    won := v_side = v_winner;
    rule := pik_match_star_rule(v_vs_bot, bot, won, v_forfeit, v_dur, v_ral,
              case when v_str is null then 0 else coalesce((v_str->>v_side)::int, 0) end,
              pik_account_verified(v_u), pik_matches_played(v_u), pair_today);
    pay := pik_match_star_pay(v_u, (rule->>'want')::int,
              case when v_vs_bot then 'bot_' else 'ranked_' end || case when won then 'win' else 'loss' end, v_id);
    update pik_match_player mp set stars = (pay->>'stars')::int, stars_want = (rule->>'want')::int, stars_reason = rule->>'reason'
      where mp.match_id = v_id and mp.side = v_side;
  end loop;

  -- đổi MMR và số trận (sau khi đã tính điều kiện 10 trận theo số cũ)
  if v_vs_bot then
    update pik_rating set bot_played = bot_played + 1, updated_at = now() where user_id in (u0, u1);
  else
    update pik_rating set mmr = rw.mmr + g, ranked_played = ranked_played + 1, ranked_won = ranked_won + 1, updated_at = now() where user_id = w;
    update pik_rating set mmr = la, ranked_played = ranked_played + 1, updated_at = now() where user_id = l;
  end if;

  if ssn.id is not null then
    insert into pik_season_player as sp(season_id, user_id, mmr, peak_mmr, tier, peak_tier, played, won, bot_played, bot_won, stars)
      select ssn.id, x.user_id, x.mmr_after, greatest(x.mmr_before, x.mmr_after), pik_tier_of(x.mmr_after),
             pik_tier_of(greatest(x.mmr_before, x.mmr_after)),
             (not v_vs_bot)::int, (not v_vs_bot and x.side = v_winner)::int,
             v_vs_bot::int, (v_vs_bot and x.side = v_winner)::int, x.stars
      from pik_match_player x where x.match_id = v_id and x.user_id is not null
    on conflict (season_id, user_id) do update set
      mmr = excluded.mmr,
      peak_mmr = greatest(sp.peak_mmr, excluded.peak_mmr),
      tier = excluded.tier,
      peak_tier = pik_tier_of(greatest(sp.peak_mmr, excluded.peak_mmr)),
      played = sp.played + excluded.played, won = sp.won + excluded.won,
      bot_played = sp.bot_played + excluded.bot_played, bot_won = sp.bot_won + excluded.bot_won,
      stars = sp.stars + excluded.stars, updated_at = now();
  end if;
  return pik_match_outcome(v_id, false);
end $$;

-- ---------- mở và chốt mùa (chỉ máy chủ / quản trị) ----------
-- Mở mùa: 4–6 tuần, không chồng lên mùa chưa chốt khác. Gọi lại cùng mã trả dup=true.
create or replace function public.pik_season_start(p_id text, p_name text, p_starts timestamptz, p_ends timestamptz) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare s pik_season;
begin
  select * into s from pik_season where id = p_id;
  if found then return jsonb_build_object('dup', true, 'id', s.id, 'starts_at', s.starts_at, 'ends_at', s.ends_at); end if;
  if exists (select 1 from pik_season where closed_at is null and starts_at < p_ends and p_starts < ends_at) then
    raise exception 'trùng thời gian với mùa chưa chốt' using errcode = '22023';
  end if;
  insert into pik_season(id, name, starts_at, ends_at) values (p_id, p_name, p_starts, p_ends) returning * into s;
  return jsonb_build_object('dup', false, 'id', s.id, 'starts_at', s.starts_at, 'ends_at', s.ends_at);
end $$;

-- Chốt mùa: ghi MMR và bậc cuối mùa vào lịch sử, rồi kéo MMR mọi người về gần 1000 (giữ carry phần chênh).
-- MMR cuối mùa lấy từ dữ liệu của chính mùa đó (pik_season_player.mmr: MMR sau trận cuối trong mùa), không lấy MMR hiện tại.
-- Chỉ chốt khi mùa đã hết giờ, trừ khi p_force. p_carry trống thì dùng carry của mùa (mặc định 0.5).
-- Gọi lại trả dup=true, không kéo MMR lần nữa.
-- pik_record_match tự chốt mọi mùa đã hết giờ trước khi ghi trận (pik_season_close_due), nên tác vụ chốt mùa có trễ
-- thì MMR của mùa sau vẫn bắt đầu từ mức đã kéo, và trận mùa sau không lọt vào số cuối mùa trước.
create or replace function public.pik_season_close(p_id text, p_carry numeric default null, p_force boolean default false) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare s pik_season; n int; c numeric;
begin
  if p_carry is not null and (p_carry < 0 or p_carry > 1) then raise exception 'carry từ 0 tới 1' using errcode = '22023'; end if;
  select * into s from pik_season where id = p_id for update;
  if not found then raise exception 'không có mùa này' using errcode = 'P0002'; end if;
  if s.closed_at is not null then return jsonb_build_object('dup', true, 'id', s.id, 'closed_at', s.closed_at, 'carry', s.carry); end if;
  if now() < s.ends_at and not p_force then raise exception 'mùa chưa kết thúc' using errcode = '22023'; end if;
  c := coalesce(p_carry, s.carry);
  -- khóa mọi dòng MMR theo cùng thứ tự với pik_record_match; trận đang ghi dở xong trước, trận đến sau chờ rồi thấy mùa đã chốt
  perform 1 from pik_rating order by user_id for update;
  update pik_season set closed_at = now(), carry = c where id = p_id;
  update pik_season_player set final_mmr = mmr, final_tier = pik_tier_of(mmr), updated_at = now() where season_id = p_id;
  get diagnostics n = row_count;
  update pik_rating set mmr = greatest(0, round(1000 + (mmr - 1000) * c)::int), updated_at = now()
    where mmr <> greatest(0, round(1000 + (mmr - 1000) * c)::int);
  return jsonb_build_object('dup', false, 'id', p_id, 'players', n, 'carry', c);
end $$;

-- Chốt mọi mùa đã hết giờ mà chưa chốt, theo thứ tự kết thúc. Trả số mùa vừa chốt.
create or replace function public.pik_season_close_due() returns int
language plpgsql volatile security definer set search_path = public as $$
declare x text; n int := 0;
begin
  for x in select id from pik_season where closed_at is null and ends_at <= now() order by ends_at loop
    if not coalesce((pik_season_close(x) ->> 'dup')::boolean, false) then n := n + 1; end if;
  end loop;
  return n;
end $$;

-- ---------- máy khách: hồ sơ xếp hạng của mình ----------
-- Một lần gọi cho màn Xếp hạng: mùa hiện tại, MMR, bậc, bậc kế, số liệu mùa, lịch sử các mùa đã chốt,
-- Sao từ trận hôm nay và điều kiện nhận thưởng xếp hạng. Chỉ đọc, không tạo dòng nào.
create or replace function public.pik_ranked_me() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); s pik_season; r pik_rating; w pik_wallet; sp pik_season_player; nt pik_tier;
  today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date; mmr int; ver boolean; played int; mt int;
begin
  if uid is null then raise exception 'Chưa đăng nhập' using errcode = '28000'; end if;
  s := pik_season_current();
  select * into r from pik_rating where user_id = uid;
  select * into w from pik_wallet where user_id = uid;
  mmr := coalesce(r.mmr, 1000);
  select * into nt from pik_tier where min_mmr > mmr order by min_mmr limit 1;
  if s.id is not null then select * into sp from pik_season_player where season_id = s.id and user_id = uid; end if;
  ver := pik_account_verified(uid); played := pik_matches_played(uid);
  mt := case when w.match_day = today then w.match_today else 0 end;
  return jsonb_build_object(
    'season', case when s.id is null then null else jsonb_build_object('id', s.id, 'name', s.name,
        'starts_at', s.starts_at, 'ends_at', s.ends_at) end,
    'mmr', mmr, 'tier', pik_tier_of(mmr),
    'next_tier', case when nt.name is null then null else jsonb_build_object('name', nt.name, 'min_mmr', nt.min_mmr) end,
    'ranked_played', coalesce(r.ranked_played, 0), 'ranked_won', coalesce(r.ranked_won, 0), 'bot_played', coalesce(r.bot_played, 0),
    'season_stats', case when sp.season_id is null then null else jsonb_build_object('mmr', sp.mmr, 'peak_mmr', sp.peak_mmr,
        'tier', sp.tier, 'peak_tier', sp.peak_tier, 'played', sp.played, 'won', sp.won,
        'bot_played', sp.bot_played, 'bot_won', sp.bot_won, 'stars', sp.stars) end,
    'history', coalesce((select jsonb_agg(jsonb_build_object('season_id', h.season_id, 'name', h.name, 'ends_at', h.ends_at,
        'final_mmr', h.final_mmr, 'final_tier', h.final_tier, 'peak_mmr', h.peak_mmr, 'peak_tier', h.peak_tier,
        'played', h.played, 'won', h.won, 'bot_played', h.bot_played, 'stars', h.stars) order by h.ends_at desc)
      from (select hp.*, z.name, z.ends_at from pik_season_player hp join pik_season z on z.id = hp.season_id
            where hp.user_id = uid and z.closed_at is not null order by z.ends_at desc limit 20) h), '[]'::jsonb),
    'stars', jsonb_build_object('balance', coalesce(w.stars, 0), 'rev', coalesce(w.rev, 0),
        'match_today', mt, 'match_cap', 200, 'match_left', greatest(0, 200 - mt)),
    'eligible', jsonb_build_object('verified', ver, 'played', played, 'need_played', 10,
        'ranked_stars', ver and played >= 10),
    'rules', jsonb_build_object('ranked_win', 20, 'ranked_loss', 8,
        'bot_win', jsonb_build_object('easy', 6, 'mid', 10, 'hard', 14, 'pro', 18), 'bot_loss', 3,
        'min_duration', 60, 'min_rallies', 8, 'min_strokes', 3, 'pair_limit', 3, 'match_cap', 200));
end $$;

-- ---------- quyền gọi hàm ----------
revoke all on function public.pik_match_star_rule(boolean,text,boolean,boolean,numeric,int,int,boolean,int,int),
  public.pik_account_verified(uuid), public.pik_matches_played(uuid), public.pik_season_current(),
  public.pik_match_star_pay(uuid,int,text,text), public.pik_match_outcome(text,boolean), public.pik_record_match(jsonb),
  public.pik_season_start(text,text,timestamptz,timestamptz), public.pik_season_close(text,numeric,boolean),
  public.pik_season_close_due(), public.pik_ranked_me(), public.pik_tier_of(int)
  from public, anon, authenticated;
grant execute on function public.pik_record_match(jsonb), public.pik_season_start(text,text,timestamptz,timestamptz),
  public.pik_season_close(text,numeric,boolean), public.pik_season_close_due(), public.pik_match_star_rule(boolean,text,boolean,boolean,numeric,int,int,boolean,int,int)
  to service_role;
grant execute on function public.pik_ranked_me() to authenticated;
grant execute on function public.pik_tier_of(int) to anon, authenticated, service_role;

-- Quay lui (bỏ mùa và thưởng Sao xếp hạng; MMR, trận và ví giữ nguyên):
--   chạy lại supabase/migrations/20261215120000_xep_hang_mmr.sql (đưa pik_record_match về bản không có Sao), rồi
--   drop function if exists public.pik_ranked_me(), public.pik_season_close_due(), public.pik_season_close(text,numeric,boolean),
--     public.pik_season_start(text,text,timestamptz,timestamptz), public.pik_match_star_pay(uuid,int,text,text),
--     public.pik_season_current(), public.pik_matches_played(uuid), public.pik_account_verified(uuid),
--     public.pik_match_star_rule(boolean,text,boolean,boolean,numeric,int,int,boolean,int,int), public.pik_tier_of(int);
--   alter table public.pik_match drop column if exists season_id, drop column if exists strokes;
--   alter table public.pik_match_player drop column if exists stars, drop column if exists stars_want, drop column if exists stars_reason;
--   drop table if exists public.pik_season_player, public.pik_season, public.pik_tier;
-- Sao đã cộng vẫn nằm trong ví và sổ cái (lý do ranked_* / bot_*); muốn thu lại thì trừ bằng pik_star_apply theo sổ cái.
