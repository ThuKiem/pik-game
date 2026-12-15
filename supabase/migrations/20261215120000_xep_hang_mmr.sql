-- PIK! · Xếp hạng 1v1: kết quả trận và MMR (15/12)
--
-- Máy chủ trận (Colyseus) gọi pik_record_match bằng khóa service_role khi hết một trận xếp hạng
-- (Master Plan v2.2 mục 6.2 bước 6 và 6.5). Máy khách không gọi được, không ghi được bảng nào ở đây.
--
-- Đảm bảo:
-- - Mỗi trận chỉ ghi một lần: mã trận (id) là khóa chính của pik_match. Gọi lại cùng mã, kể cả gọi cùng lúc,
--   trả lại kết quả đã ghi với dup=true và không đổi MMR lần nữa.
-- - MMR do hàm này tính (Elo, K = 32, như packages/server/src/rating.ts), không nhận số MMR từ bên gọi.
-- - Trận có bot (Master Plan 4.2): ghi kết quả, MMR của người chơi không đổi (mmr_delta = 0).
-- - Bỏ trận tính là thua.
-- - Chưa có Sao ở đây: thưởng Sao cho xếp hạng cần chốt trước (AGENTS.md, "Việc cần chốt trước khi bật thưởng").
--
-- Không phụ thuộc migration ví Sao. Chạy lại được nhiều lần. Quay lui: xem cuối tệp.

create table if not exists public.pik_rating(
  user_id       uuid primary key references auth.users(id) on delete cascade,
  mmr           int  not null default 1000 check (mmr >= 0),
  ranked_played int  not null default 0,
  ranked_won    int  not null default 0,
  bot_played    int  not null default 0,   -- trận xếp hạng gặp bot (không tính MMR)
  updated_at    timestamptz not null default now()
);

create table if not exists public.pik_match(
  id           text primary key check (id ~ '^[A-Za-z0-9_-]{8,64}$'),   -- mã trận do máy chủ trận đặt
  mode         text not null check (mode in ('ranked')),
  room_id      text,
  vs_bot       boolean not null,
  winner       smallint not null check (winner in (0, 1)),
  score        jsonb not null,
  forfeit      boolean not null default false,
  reason       text,
  duration_sec numeric,
  rally_count  int,
  created_at   timestamptz not null default now()
);

create table if not exists public.pik_match_player(
  match_id   text not null references public.pik_match(id) on delete cascade,
  side       smallint not null check (side in (0, 1)),
  user_id    uuid references auth.users(id) on delete set null,   -- trống khi là bot
  bot_level  text check (bot_level in ('easy','mid','hard','pro')),
  mmr_before int,
  mmr_after  int,
  mmr_delta  int not null default 0,
  primary key (match_id, side),
  check (num_nonnulls(user_id, bot_level) <= 1)   -- người hoặc bot; cả hai trống khi tài khoản đã xóa
);
create index if not exists pik_match_player_user on public.pik_match_player(user_id);

-- quyền: người chơi đọc MMR và trận của mình; không ai ngoài máy chủ ghi
alter table public.pik_rating enable row level security;
alter table public.pik_match enable row level security;
alter table public.pik_match_player enable row level security;
revoke all on public.pik_rating, public.pik_match, public.pik_match_player from public, anon, authenticated;
drop policy if exists pik_rating_sel on public.pik_rating;
create policy pik_rating_sel on public.pik_rating for select to authenticated using (user_id = auth.uid());
grant select on public.pik_rating to authenticated;
drop policy if exists pik_match_player_sel on public.pik_match_player;
create policy pik_match_player_sel on public.pik_match_player for select to authenticated using (user_id = auth.uid());
grant select on public.pik_match_player to authenticated;
drop policy if exists pik_match_sel on public.pik_match;
create policy pik_match_sel on public.pik_match for select to authenticated
  using (exists (select 1 from public.pik_match_player me where me.match_id = pik_match.id and me.user_id = auth.uid()));
grant select on public.pik_match to authenticated;
grant select on public.pik_rating, public.pik_match, public.pik_match_player to service_role;

-- kết quả đã ghi của một trận
create or replace function public.pik_match_outcome(p_id text, p_dup boolean) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('dup', p_dup, 'id', m.id, 'vs_bot', m.vs_bot, 'winner', m.winner,
    'players', (select jsonb_agg(jsonb_build_object('side', x.side, 'user_id', x.user_id, 'bot', x.bot_level,
                  'mmr_before', x.mmr_before, 'mmr_after', x.mmr_after, 'mmr_delta', x.mmr_delta) order by x.side)
                from pik_match_player x where x.match_id = m.id))
  from pik_match m where m.id = p_id $$;

-- p: {id, mode, room_id, winner, score:[a,b], forfeit, reason, duration, rallies,
--     players:[{side:0, user_id} | {side:1, bot:'easy|mid|hard|pro'}, ...]}
create or replace function public.pik_record_match(p jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  v_id text := p->>'id'; v_winner int; v_vs_bot boolean; v_ins text;
  pl jsonb; s0 jsonb; s1 jsonb; u0 uuid; u1 uuid; b0 text; b1 text;
  w uuid; l uuid; rw pik_rating; rl pik_rating; e float8; g int; la int;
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
  v_vs_bot := b0 is not null or b1 is not null;

  -- chống ghi trùng: ai chèn được dòng trận trước thì ghi; lần gọi trùng (kể cả cùng lúc) chờ rồi trả kết quả cũ
  insert into pik_match(id, mode, room_id, vs_bot, winner, score, forfeit, reason, duration_sec, rally_count)
    values (v_id, 'ranked', left(p->>'room_id', 64), v_vs_bot, v_winner, coalesce(p->'score', '[]'::jsonb),
            coalesce((p->>'forfeit')::boolean, false), left(p->>'reason', 80),
            nullif(p->>'duration','')::numeric, nullif(p->>'rallies','')::int)
    on conflict (id) do nothing returning id into v_ins;
  if v_ins is null then return pik_match_outcome(v_id, true); end if;

  -- tạo dòng MMR cho người mới, khóa theo thứ tự cố định để hai trận cùng lúc không khóa chéo nhau
  insert into pik_rating(user_id) select u from (values (u0), (u1)) t(u) where u is not null on conflict (user_id) do nothing;
  perform 1 from pik_rating where user_id in (u0, u1) order by user_id for update;

  if v_vs_bot then
    update pik_rating set bot_played = bot_played + 1, updated_at = now() where user_id in (u0, u1);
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
    update pik_rating set mmr = rw.mmr + g, ranked_played = ranked_played + 1, ranked_won = ranked_won + 1, updated_at = now() where user_id = w;
    update pik_rating set mmr = la, ranked_played = ranked_played + 1, updated_at = now() where user_id = l;
    insert into pik_match_player(match_id, side, user_id, mmr_before, mmr_after, mmr_delta) values
      (v_id, v_winner, w, rw.mmr, rw.mmr + g, g),
      (v_id, 1 - v_winner, l, rl.mmr, la, la - rl.mmr);
  end if;
  return pik_match_outcome(v_id, false);
end $$;

revoke all on function public.pik_record_match(jsonb), public.pik_match_outcome(text, boolean) from public, anon, authenticated;
grant execute on function public.pik_record_match(jsonb) to service_role;

-- Quay lui (xóa cả MMR và lịch sử trận xếp hạng):
--   drop function if exists public.pik_record_match(jsonb), public.pik_match_outcome(text, boolean);
--   drop table if exists public.pik_match_player, public.pik_match, public.pik_rating;
