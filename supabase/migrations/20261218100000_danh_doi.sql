-- PIK! · Đánh đôi 2v2 qua máy chủ: MMR đôi, ghi trận bốn ghế, Sao, bỏ trận và khóa hàng đôi (Ngày 5, PR 4)
--
-- Nâng cấp từ v.94: chạy sau mọi migration trước (thứ tự tên tệp), chạy lại được nhiều lần, không sửa migration đã chạy.
-- Dữ liệu 1v1 (pik_rating, pik_match, pik_match_player) giữ nguyên. Trận đôi nằm ở bảng riêng, một dòng trận
-- với bốn ghế (không tách thành hai trận đơn), ghi đúng một lần theo mã trận.
-- Tài liệu: docs/danh-doi-2v2.md. Luật tương ứng phía máy chủ: packages/server/src/rewards2.ts.
--
-- Hàm thay thế (create or replace) so với các tệp trước:
-- - pik_season_close: thêm kéo MMR đôi về 1000 theo cùng hệ số carry khi chốt mùa.
-- - pik_play_events: thêm trận đôi; bỏ trận 1v1 có lý do pair_limit và trận đôi same_opp khỏi nhiệm vụ và XP Pass
--   (trước đây cặp đấu quá 3 trận/ngày vẫn được tính nhiệm vụ và XP).
-- - pik_match_ticket: nhận thêm chế độ doi_hang, doi_thuong, doi_ban.
-- - Ràng buộc lý do sổ cái Sao: thêm doi_win, doi_loss, doi_bot_win, doi_bot_loss.
-- Quay lui: xem cuối tệp.

-- ---------- cấu hình (đổi được sau mô phỏng, không cần migration mới) ----------
create table if not exists public.pik_doi_config(
  id  boolean primary key default true check (id),
  cfg jsonb not null
);
insert into public.pik_doi_config(id, cfg) values (true, jsonb_build_object(
  'k', 32,                       -- Elo theo đội
  'start', 1000,                 -- MMR đôi ban đầu
  'win', 20, 'loss', 8,          -- bốn người thật từ đầu
  'bot_win', 10, 'bot_loss', 3,  -- có bot từ đầu (không MMR)
  'min_duration', 60, 'min_rallies', 8,
  'team_strokes', 6,             -- đội trả ít nhất 6 cú
  'min_strokes', 1,              -- mỗi người trả ít nhất 1 cú
  'active_ratio', 0.5,           -- chủ động ít nhất 50% số pha được đánh tới
  'absent_ratio', 0.5,           -- vắng (bot giữ ghế) quá 50% số pha: không Sao trận (Trung chốt 16/12)
  'opp_limit', 3,                -- gặp cùng đối thủ từ trận thứ 4/ngày (chung 1v1 và 2v2): không Sao, nhiệm vụ, XP
  'early_points', 11,            -- đề xuất: bỏ khi tổng điểm hai đội < 11 là bỏ sớm
  'reduce', 0.5,                 -- giảm điểm trừ cho đồng đội ghép ngẫu nhiên bị bỏ sớm
  'lock2_min', 5, 'lock3_min', 30))  -- khóa hàng đôi từ lần bỏ thứ 2 / thứ 3 trong 24 giờ
on conflict (id) do nothing;

-- ---------- bảng ----------
create table if not exists public.pik_rating2(
  user_id    uuid primary key references auth.users(id) on delete cascade,
  mmr        int  not null default 1000 check (mmr >= 0),
  played     int  not null default 0,   -- trận xếp hạng đôi bốn người thật
  won        int  not null default 0,
  bot_played int  not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.pik_match2(
  id           text primary key check (id ~ '^[A-Za-z0-9_-]{8,64}$'),
  kind         text not null check (kind in ('hang','hang_bot','thuong','ban')),
  rules        text not null default 'fast' check (rules in ('std','fast')),
  room_id      text,
  winner       smallint check (winner in (0, 1)),   -- trống khi hủy trận
  cancelled    boolean not null default false,
  score        jsonb not null,
  forfeit      boolean not null default false,
  reason       text,
  duration_sec numeric,
  rally_count  int,
  season_id    text references public.pik_season(id) on delete set null,
  created_at   timestamptz not null default now(),
  check (cancelled = (winner is null))
);
create index if not exists pik_match2_day on public.pik_match2(created_at);

create table if not exists public.pik_match2_seat(
  match_id     text not null references public.pik_match2(id) on delete cascade,
  seat         text not null check (seat in ('A1','A2','B1','B2')),
  team         smallint not null check (team in (0, 1)),
  user_id      uuid references auth.users(id) on delete set null,
  bot_level    text check (bot_level in ('easy','mid','hard','pro')),   -- bot từ đầu
  party        text,                      -- mã nhóm tự lập
  abandoned    boolean not null default false,
  abandon_points int,                     -- tổng điểm hai đội lúc bỏ trận
  strokes      int not null default 0,    -- cú đánh trả của người (không tính cú của bot thay)
  bot_hits     int not null default 0,
  targeted     int not null default 0,    -- số pha bóng được đánh tới người này
  active       int not null default 0,    -- số pha người này có trả bóng
  bot_rallies  int not null default 0,    -- số pha ghế do bot giữ (người vắng)
  mmr_before   int, mmr_after int, mmr_delta int not null default 0,
  reduced      boolean not null default false,
  stars        int not null default 0,
  stars_want   int not null default 0,
  stars_reason text,
  counts       boolean not null default false,   -- tính cho nhiệm vụ và XP Pass
  primary key (match_id, seat),
  check (num_nonnulls(user_id, bot_level) <= 1)
);
create index if not exists pik_match2_seat_user on public.pik_match2_seat(user_id);

-- Lần bỏ trận ở hàng chờ đôi (để khóa 5 / 30 phút)
create table if not exists public.pik_doi_abandon(
  user_id    uuid not null references auth.users(id) on delete cascade,
  match_id   text not null references public.pik_match2(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, match_id)
);

create table if not exists public.pik_season_player2(
  season_id  text not null references public.pik_season(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  mmr int not null, peak_mmr int not null, tier text not null, peak_tier text not null,
  played int not null default 0, won int not null default 0, bot_played int not null default 0, stars int not null default 0,
  final_mmr int, final_tier text,
  updated_at timestamptz not null default now(),
  primary key (season_id, user_id)
);

-- ---------- quyền ----------
alter table public.pik_doi_config enable row level security;
alter table public.pik_rating2 enable row level security;
alter table public.pik_match2 enable row level security;
alter table public.pik_match2_seat enable row level security;
alter table public.pik_doi_abandon enable row level security;
alter table public.pik_season_player2 enable row level security;
revoke all on public.pik_doi_config, public.pik_rating2, public.pik_match2, public.pik_match2_seat, public.pik_doi_abandon,
  public.pik_season_player2 from public, anon, authenticated;
drop policy if exists pik_rating2_sel on public.pik_rating2;
create policy pik_rating2_sel on public.pik_rating2 for select to authenticated using (user_id = auth.uid());
drop policy if exists pik_season_player2_sel on public.pik_season_player2;
create policy pik_season_player2_sel on public.pik_season_player2 for select to authenticated using (user_id = auth.uid());
drop policy if exists pik_match2_seat_sel on public.pik_match2_seat;
create policy pik_match2_seat_sel on public.pik_match2_seat for select to authenticated using (user_id = auth.uid());
drop policy if exists pik_match2_sel on public.pik_match2;
create policy pik_match2_sel on public.pik_match2 for select to authenticated
  using (exists (select 1 from public.pik_match2_seat me where me.match_id = pik_match2.id and me.user_id = auth.uid()));
grant select on public.pik_rating2, public.pik_season_player2, public.pik_match2_seat, public.pik_match2 to authenticated;
grant select on public.pik_doi_config, public.pik_rating2, public.pik_match2, public.pik_match2_seat, public.pik_doi_abandon,
  public.pik_season_player2 to service_role;

-- ---------- sổ cái: thêm lý do của trận đôi ----------
alter table public.pik_star_ledger drop constraint if exists pik_star_ledger_reason;
alter table public.pik_star_ledger add constraint pik_star_ledger_reason
  check (reason in ('open','drill','ai_win','tour_champ','daily','daily_streak','buy_item','buy_color','admin',
                    'ranked_win','ranked_loss','bot_win','bot_loss','shop_rent','shop_buy',
                    'quest','first_win','starter','pass',
                    'doi_win','doi_loss','doi_bot_win','doi_bot_loss'));

-- ---------- vé vào trận: thêm chế độ đôi ----------
create or replace function public.pik_match_ticket(p_mode text default 'ranked') returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  uid uuid := auth.uid(); k text; u record; t0 bigint := floor(extract(epoch from now())); claims jsonb; head text; body text;
begin
  if uid is null then raise exception 'cần đăng nhập để lấy vé vào trận' using errcode = '28000'; end if;
  if p_mode is null or p_mode not in ('ranked','doi_hang','doi_thuong','doi_ban') then
    raise exception 'chế độ không hợp lệ: %', p_mode using errcode = '22023';
  end if;
  select * into u from auth.users where id = uid;
  if not found then raise exception 'không tìm thấy tài khoản' using errcode = '28000'; end if;
  select secret into k from pik_ticket_key where id;
  if k is null then raise exception 'máy chủ chưa có khóa vé vào trận' using errcode = '55000'; end if;
  claims := jsonb_build_object(
    'iss', 'pik', 'aud', 'pik-match', 'sub', uid::text, 'mode', p_mode,
    'verified', (to_jsonb(u)->>'email_confirmed_at') is not null and coalesce((to_jsonb(u)->>'is_anonymous')::boolean, false) = false,
    'iat', t0, 'exp', t0 + 60, 'jti', gen_random_uuid()::text);
  head := pik_b64url(convert_to('{"alg":"HS256","typ":"JWT"}', 'utf8'));
  body := pik_b64url(convert_to(claims::text, 'utf8'));
  return jsonb_build_object(
    'ticket', head || '.' || body || '.' || pik_b64url(extensions.hmac(convert_to(head || '.' || body, 'utf8'), convert_to(k, 'utf8'), 'sha256')),
    'exp', t0 + 60);
end $$;
revoke all on function public.pik_match_ticket(text) from public, anon;
grant execute on function public.pik_match_ticket(text) to authenticated;

-- ---------- hàm phụ ----------
create or replace function public.pik_doi_cfg() returns jsonb
language sql stable security definer set search_path = public as $$ select cfg from pik_doi_config where id $$;

-- Số trận hôm nay (giờ Việt Nam) mà hai người ở hai phía đối nhau, tính chung 1v1 (với người) và 2v2 (không tính trận hủy).
-- Đồng đội không tính. p_except: mã trận đôi đang ghi.
create or replace function public.pik_opp_today(p_a uuid, p_b uuid, p_except text) returns int
language sql stable security definer set search_path = public as $$
  select (select count(*)::int from pik_match m
            where not m.vs_bot and (m.created_at at time zone 'Asia/Ho_Chi_Minh')::date = (now() at time zone 'Asia/Ho_Chi_Minh')::date
              and exists (select 1 from pik_match_player a where a.match_id = m.id and a.user_id = p_a)
              and exists (select 1 from pik_match_player b where b.match_id = m.id and b.user_id = p_b))
       + (select count(*)::int from pik_match2 m
            join pik_match2_seat a on a.match_id = m.id and a.user_id = p_a
            join pik_match2_seat b on b.match_id = m.id and b.user_id = p_b and b.team <> a.team
            where m.id <> p_except and not m.cancelled
              and (m.created_at at time zone 'Asia/Ho_Chi_Minh')::date = (now() at time zone 'Asia/Ho_Chi_Minh')::date) $$;

-- Khóa hàng đôi: từ lần bỏ thứ 2 trong 24 giờ khóa 5 phút, từ lần thứ 3 khóa 30 phút (tính từ lần bỏ gần nhất).
create or replace function public.pik_doi_locked_until(p_user uuid) returns timestamptz
language sql stable security definer set search_path = public as $$
  with a as (select created_at from pik_doi_abandon where user_id = p_user and created_at > now() - interval '24 hours'),
       c as (select count(*) n, max(created_at) last from a)
  select case when c.n >= 3 then c.last + make_interval(mins => ((pik_doi_cfg()->>'lock3_min')::int))
              when c.n = 2 then c.last + make_interval(mins => ((pik_doi_cfg()->>'lock2_min')::int)) end
    from c where c.n >= 2 and
      now() < c.last + make_interval(mins => case when c.n >= 3 then (pik_doi_cfg()->>'lock3_min')::int else (pik_doi_cfg()->>'lock2_min')::int end) $$;

-- Kết quả đã ghi của một trận đôi.
create or replace function public.pik_match2_outcome(p_id text, p_dup boolean) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('dup', p_dup, 'id', m.id, 'kind', m.kind, 'winner', m.winner, 'cancelled', m.cancelled, 'season', m.season_id,
    'seats', (select jsonb_agg(jsonb_build_object('seat', x.seat, 'team', x.team, 'user_id', x.user_id, 'bot', x.bot_level,
                'abandoned', x.abandoned, 'mmr_before', x.mmr_before, 'mmr_after', x.mmr_after, 'mmr_delta', x.mmr_delta,
                'tier', case when x.user_id is not null and x.mmr_after is not null then pik_tier_of(x.mmr_after) end,
                'reduced', x.reduced, 'stars', x.stars, 'stars_want', x.stars_want, 'stars_reason', x.stars_reason, 'counts', x.counts,
                'wallet', (select jsonb_build_object('stars', w.stars, 'rev', w.rev) from pik_wallet w where w.user_id = x.user_id))
                order by x.seat)
              from pik_match2_seat x where x.match_id = m.id))
  from pik_match2 m where m.id = p_id $$;

-- ---------- ghi trận đôi ----------
-- p: {id, kind: hang|hang_bot|thuong|ban, rules, room_id, winner: 0|1|null, cancelled, score:[a,b], forfeit, reason,
--     duration, rallies,
--     seats: [{seat, user_id | bot, party, abandoned, abandon_points, strokes, bot_hits, targeted, active, bot_rallies}, ... đủ 4 ghế]}
-- kind do máy chủ trận đặt lúc ghép: hang = bốn người thật lúc bắt đầu; hang_bot = có bot từ đầu; bot thay giữa trận giữ kind gốc.
create or replace function public.pik_record_match2(p jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  c jsonb := pik_doi_cfg();
  v_id text := p->>'id'; v_kind text := p->>'kind'; v_win int; v_can boolean; v_ins text; v_dur numeric; v_ral int;
  v_users uuid[]; s jsonb; n int; ssn pik_season;
  team_mmr numeric[] := array[0, 0]; team_n int[] := array[0, 0]; team_str int[] := array[0, 0];
  e float8; g_win int; g_lose int; xr record; v_won boolean; v_reason text; v_want int; pay jsonb; v_delta int;
  opp_max int; early_mate boolean; v_counts boolean; is_hang boolean; mmr_on boolean; star_tag text;
begin
  if v_id is null or v_id !~ '^[A-Za-z0-9_-]{8,64}$' then raise exception 'mã trận không hợp lệ' using errcode = '22023'; end if;
  if v_kind is null or v_kind not in ('hang','hang_bot','thuong','ban') then raise exception 'loại trận không hợp lệ' using errcode = '22023'; end if;
  v_can := coalesce((p->>'cancelled')::boolean, false);
  if v_can then v_win := null;
  elsif coalesce(p->>'winner','') in ('0','1') then v_win := (p->>'winner')::int;
  else raise exception 'bên thắng không hợp lệ' using errcode = '22023'; end if;
  if jsonb_typeof(p->'seats') <> 'array' or jsonb_array_length(p->'seats') <> 4 then raise exception 'cần đúng bốn ghế' using errcode = '22023'; end if;
  if (select count(distinct x->>'seat') from jsonb_array_elements(p->'seats') x where x->>'seat' in ('A1','A2','B1','B2')) <> 4 then
    raise exception 'ghế không hợp lệ' using errcode = '22023';
  end if;
  for s in select * from jsonb_array_elements(p->'seats') loop
    if (nullif(s->>'user_id','') is null) = (s->>'bot' is null) then raise exception 'mỗi ghế là người hoặc bot' using errcode = '22023'; end if;
    if s->>'bot' is not null and s->>'bot' not in ('easy','mid','hard','pro') then raise exception 'mức bot không hợp lệ' using errcode = '22023'; end if;
  end loop;
  select array_agg((x->>'user_id')::uuid order by (x->>'user_id')) into v_users from jsonb_array_elements(p->'seats') x where nullif(x->>'user_id','') is not null;
  if v_users is null then raise exception 'trận phải có người thật' using errcode = '22023'; end if;
  if (select count(distinct u) from unnest(v_users) u) <> array_length(v_users, 1) then raise exception 'một người chỉ một ghế' using errcode = '22023'; end if;
  if v_kind = 'hang' and array_length(v_users, 1) <> 4 then raise exception 'trận hang cần bốn người thật' using errcode = '22023'; end if;
  if v_kind = 'hang_bot' and array_length(v_users, 1) = 4 then raise exception 'trận hang_bot phải có bot' using errcode = '22023'; end if;
  v_dur := nullif(p->>'duration','')::numeric; v_ral := nullif(p->>'rallies','')::int;

  if exists (select 1 from pik_season where closed_at is null and ends_at <= now()) then perform pik_season_close_due(); end if;

  -- chống ghi trùng theo mã trận (kể cả hai lần gọi cùng lúc)
  insert into pik_match2(id, kind, rules, room_id, winner, cancelled, score, forfeit, reason, duration_sec, rally_count)
    values (v_id, v_kind, case when p->>'rules' = 'std' then 'std' else 'fast' end, left(p->>'room_id', 64), v_win, v_can,
            coalesce(p->'score', '[]'::jsonb), coalesce((p->>'forfeit')::boolean, false), left(p->>'reason', 80), v_dur, v_ral)
    on conflict (id) do nothing returning id into v_ins;
  if v_ins is null then return pik_match2_outcome(v_id, true); end if;

  -- khóa theo thứ tự cố định: MMR đôi rồi ví, theo mã tài khoản (giống trận 1v1, không khóa chéo)
  insert into pik_rating2(user_id) select unnest(v_users) on conflict (user_id) do nothing;
  perform 1 from pik_rating2 where user_id = any(v_users) order by user_id for update;
  with made as (insert into pik_wallet(user_id) select unnest(v_users) on conflict (user_id) do nothing returning user_id)
  insert into pik_star_ledger(user_id, delta, reason, ref_id, balance_after, idem_key) select user_id, 0, 'open', null, 0, 'open' from made;
  perform 1 from pik_wallet where user_id = any(v_users) order by user_id for update;

  ssn := pik_season_current();
  if v_kind in ('hang','hang_bot') and ssn.id is not null then update pik_match2 set season_id = ssn.id where id = v_id; end if;

  insert into pik_match2_seat(match_id, seat, team, user_id, bot_level, party, abandoned, abandon_points, strokes, bot_hits, targeted, active, bot_rallies, mmr_before)
    select v_id, x->>'seat', case when left(x->>'seat', 1) = 'A' then 0 else 1 end, nullif(x->>'user_id','')::uuid, x->>'bot',
           left(nullif(x->>'party',''), 64), coalesce((x->>'abandoned')::boolean, false), nullif(x->>'abandon_points','')::int,
           greatest(0, coalesce((x->>'strokes')::int, 0)), greatest(0, coalesce((x->>'bot_hits')::int, 0)),
           greatest(0, coalesce((x->>'targeted')::int, 0)), greatest(0, coalesce((x->>'active')::int, 0)),
           greatest(0, coalesce((x->>'bot_rallies')::int, 0)), r.mmr
      from jsonb_array_elements(p->'seats') x left join pik_rating2 r on r.user_id = nullif(x->>'user_id','')::uuid;

  -- số cú cả đội (người và bot) và MMR đội (trung bình người thật)
  for xr in select team, sum(strokes + bot_hits)::int st, avg(mmr_before) m from pik_match2_seat where match_id = v_id group by team loop
    team_str[xr.team + 1] := xr.st; team_mmr[xr.team + 1] := coalesce(xr.m, 1000);
  end loop;
  is_hang := v_kind = 'hang';
  mmr_on := is_hang and not v_can;
  if mmr_on then
    -- Elo theo đội: kỳ vọng của đội thắng theo MMR trung bình hai đội; mỗi người thắng +g, mỗi người thua −g' (không dưới 0)
    e := 1.0 / (1.0 + power(10.0::float8, (team_mmr[2 - v_win] - team_mmr[v_win + 1]) / 400.0));
    g_win := greatest(1, round(((c->>'k')::numeric * (1 - e))::numeric)::int);
    g_lose := g_win;
  end if;

  for xr in select * from pik_match2_seat where match_id = v_id and user_id is not null order by user_id loop
    v_won := not v_can and xr.team = v_win and not xr.abandoned;
    v_delta := 0;
    -- điểm trừ của người bỏ trận ở đội thắng: tính như đội thua
    if mmr_on then
      if v_won then v_delta := g_win;
      elsif xr.team = v_win then v_delta := -greatest(1, round(((c->>'k')::numeric * e)::numeric)::int);
      else v_delta := -g_lose; end if;
    end if;
    -- đối thủ gặp nhiều nhất hôm nay (trước trận này), chung 1v1 và 2v2
    select coalesce(max(pik_opp_today(xr.user_id, o.user_id, v_id)), 0) into opp_max
      from pik_match2_seat o where o.match_id = v_id and o.team <> xr.team and o.user_id is not null;
    -- đồng đội ghép ngẫu nhiên bỏ sớm
    select exists (select 1 from pik_match2_seat m where m.match_id = v_id and m.team = xr.team and m.seat <> xr.seat and m.abandoned
                     and coalesce(m.abandon_points, 0) < (c->>'early_points')::int
                     and (m.party is null or xr.party is null or m.party <> xr.party)) into early_mate;
    v_reason := null; v_want := 0; v_counts := false;
    if v_can then v_reason := 'cancelled';
    elsif xr.abandoned then v_reason := 'abandon';
    elsif v_kind = 'ban' then v_reason := 'friend';
    elsif coalesce(v_dur, 0) < (c->>'min_duration')::numeric or coalesce(v_ral, 0) < (c->>'min_rallies')::int
          or team_str[xr.team + 1] < (c->>'team_strokes')::int then v_reason := 'short';
    elsif xr.bot_rallies > (c->>'absent_ratio')::numeric * coalesce(v_ral, 0) then v_reason := 'absent';
    elsif xr.strokes < (c->>'min_strokes')::int or (xr.targeted > 0 and xr.active < (c->>'active_ratio')::numeric * xr.targeted) then v_reason := 'idle';
    elsif opp_max >= (c->>'opp_limit')::int then v_reason := 'same_opp';
    elsif is_hang and not pik_account_verified(xr.user_id) then v_reason := 'unverified'; v_counts := true;
    elsif is_hang and pik_matches_played(xr.user_id) + (select count(*)::int from pik_match2_seat z where z.user_id = xr.user_id and z.counts) < 10 then v_reason := 'new_account'; v_counts := true;
    else
      v_counts := true;
      v_reason := case when v_won then 'win' else 'loss' end;
      v_want := case when is_hang or (v_kind = 'thuong' and not exists (select 1 from pik_match2_seat b where b.match_id = v_id and b.bot_level is not null))
                then case when v_won then (c->>'win')::int else (c->>'loss')::int end
                else case when v_won then (c->>'bot_win')::int else (c->>'bot_loss')::int end end;
    end if;
    -- giảm 50% điểm trừ: đồng đội ghép ngẫu nhiên bỏ sớm, mình còn tích cực và thua (không áp cho cặp tự lập)
    if mmr_on and v_delta < 0 and not xr.abandoned and early_mate and v_reason not in ('idle') then
      v_delta := -ceil(-v_delta * (1 - (c->>'reduce')::numeric))::int;
      update pik_match2_seat set reduced = true where match_id = v_id and seat = xr.seat;
    end if;
    star_tag := case when is_hang or (v_kind = 'thuong' and v_want in ((c->>'win')::int, (c->>'loss')::int)) then 'doi_' else 'doi_bot_' end
                || case when v_won then 'win' else 'loss' end;
    pay := pik_match_star_pay(xr.user_id, v_want, star_tag, v_id);
    update pik_match2_seat set stars = (pay->>'stars')::int, stars_want = v_want, stars_reason = v_reason, counts = v_counts,
           mmr_after = case when mmr_on then greatest(0, xr.mmr_before + v_delta) else xr.mmr_before end,
           mmr_delta = case when mmr_on then greatest(0, xr.mmr_before + v_delta) - xr.mmr_before else 0 end
      where match_id = v_id and seat = xr.seat;
    if xr.abandoned and v_kind <> 'ban' then
      insert into pik_doi_abandon(user_id, match_id) values (xr.user_id, v_id) on conflict do nothing;
    end if;
  end loop;

  -- MMR đôi và số trận
  if mmr_on then
    update pik_rating2 r set mmr = z.mmr_after, played = played + 1, won = won + (z.team = v_win and not z.abandoned)::int, updated_at = now()
      from pik_match2_seat z where z.match_id = v_id and z.user_id = r.user_id;
  elsif v_kind = 'hang_bot' and not v_can then
    update pik_rating2 r set bot_played = bot_played + 1, updated_at = now() where r.user_id = any(v_users);
  end if;

  if ssn.id is not null and v_kind in ('hang','hang_bot') and not v_can then
    insert into pik_season_player2 as sp(season_id, user_id, mmr, peak_mmr, tier, peak_tier, played, won, bot_played, stars)
      select ssn.id, z.user_id, z.mmr_after, greatest(z.mmr_before, z.mmr_after), pik_tier_of(z.mmr_after), pik_tier_of(greatest(z.mmr_before, z.mmr_after)),
             is_hang::int, (is_hang and z.team = v_win and not z.abandoned)::int, (not is_hang)::int, z.stars
        from pik_match2_seat z where z.match_id = v_id and z.user_id is not null
    on conflict (season_id, user_id) do update set mmr = excluded.mmr, peak_mmr = greatest(sp.peak_mmr, excluded.peak_mmr),
      tier = excluded.tier, peak_tier = pik_tier_of(greatest(sp.peak_mmr, excluded.peak_mmr)),
      played = sp.played + excluded.played, won = sp.won + excluded.won, bot_played = sp.bot_played + excluded.bot_played,
      stars = sp.stars + excluded.stars, updated_at = now();
  end if;
  return pik_match2_outcome(v_id, false);
end $$;

-- MMR đôi cho hàng chờ (máy chủ trận gọi).
create or replace function public.pik_mmr2(p_user uuid) returns int
language sql stable security definer set search_path = public as $$
  select coalesce((select mmr from pik_rating2 where user_id = p_user), 1000) $$;

-- ---------- chốt mùa: kéo cả MMR đôi về 1000 ----------
-- Bản này giữ nguyên thân hàm của 20261216100000_mua_xep_hang_sao.sql và thêm phần đôi.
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
  perform 1 from pik_rating order by user_id for update;
  perform 1 from pik_rating2 order by user_id for update;
  update pik_season set closed_at = now(), carry = c where id = p_id;
  update pik_season_player set final_mmr = mmr, final_tier = pik_tier_of(mmr), updated_at = now() where season_id = p_id;
  get diagnostics n = row_count;
  update pik_season_player2 set final_mmr = mmr, final_tier = pik_tier_of(mmr), updated_at = now() where season_id = p_id;
  update pik_rating set mmr = greatest(0, round(1000 + (mmr - 1000) * c)::int), updated_at = now()
    where mmr <> greatest(0, round(1000 + (mmr - 1000) * c)::int);
  update pik_rating2 set mmr = greatest(0, round(1000 + (mmr - 1000) * c)::int), updated_at = now()
    where mmr <> greatest(0, round(1000 + (mmr - 1000) * c)::int);
  return jsonb_build_object('dup', false, 'id', p_id, 'players', n, 'carry', c);
end $$;

-- ---------- nhiệm vụ, XP Pass, thắng đầu ngày: thêm trận đôi ----------
-- Trận 1v1: như cũ, thêm loại pair_limit (cặp đã đấu 3 trận hôm nay) khỏi nhiệm vụ và XP.
-- Trận đôi: chỉ ghế có counts (không bỏ trận, không hủy, không phòng bạn bè, đủ điều kiện, không same_opp).
-- star_win (thắng đầu ngày) chỉ khi thắng có Sao (stars_reason = 'win'). Quyết định ai_win Ngày 4 giữ nguyên.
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
     and mp.stars_reason is not null and mp.stars_reason not in ('forfeit','short','idle','pair_limit')
  union all
  select m.created_at, 1, (s.stars_reason = 'win' or (s.team = m.winner and not s.abandoned))::int, (m.kind = 'hang')::int, 0, 0, 0,
         (s.stars_reason = 'win' and s.stars_want > 0)::int
    from pik_match2_seat s join pik_match2 m on m.id = s.match_id
   where s.user_id = p_user and m.created_at >= p_from and m.created_at < p_to and s.counts
$$;

-- ---------- quyền gọi hàm ----------
revoke all on function public.pik_doi_cfg(), public.pik_opp_today(uuid,uuid,text), public.pik_doi_locked_until(uuid),
  public.pik_match2_outcome(text,boolean), public.pik_record_match2(jsonb), public.pik_mmr2(uuid)
  from public, anon, authenticated;
grant execute on function public.pik_record_match2(jsonb), public.pik_mmr2(uuid), public.pik_doi_locked_until(uuid) to service_role;

-- Quay lui (bỏ đánh đôi; dữ liệu 1v1 không đổi):
--   chạy lại 20261216100000_mua_xep_hang_sao.sql (pik_season_close), 20261217120000_nhiem_vu_pass.sql (pik_play_events)
--   và 20261215140000_ve_vao_tran.sql (pik_match_ticket), rồi
--   drop function if exists public.pik_record_match2(jsonb), public.pik_match2_outcome(text,boolean), public.pik_doi_locked_until(uuid),
--     public.pik_opp_today(uuid,uuid,text), public.pik_doi_cfg(), public.pik_mmr2(uuid);
--   drop table if exists public.pik_season_player2, public.pik_doi_abandon, public.pik_match2_seat, public.pik_match2,
--     public.pik_rating2, public.pik_doi_config;
--   (Sao đã cộng nằm trong sổ cái với lý do doi_*; giữ ràng buộc lý do để không làm hỏng các dòng đó.)
