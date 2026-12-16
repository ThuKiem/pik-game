-- Điều kiện nhận Sao xếp hạng dùng chung số trận hợp lệ của tài khoản.
-- Các dòng của trận đang ghi chỉ được đánh dấu hợp lệ sau khi xét thưởng.
create or replace function public.pik_matches_played(p_user uuid) returns int
language sql stable security definer set search_path = public as $$
  select (select count(*)::int from pik_match_player
            where user_id = p_user and stars_reason is not null and stars_reason not in ('forfeit','short','idle'))
       + (select count(*)::int from pik_star_ledger where user_id = p_user and reason = 'ai_win')
       + (select count(*)::int from pik_match2_seat where user_id = p_user and counts) $$;

-- Giữ nguyên hàm ghi đôi của 20261218110000, bỏ phép cộng riêng để tránh đếm hai lần.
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
    elsif is_hang and pik_matches_played(xr.user_id) < 10 then v_reason := 'new_account'; v_counts := true;
    else
      v_counts := true;
      v_reason := case when v_won then 'win' else 'loss' end;
      v_want := case when is_hang or (v_kind = 'thuong' and not exists (select 1 from pik_match2_seat b where b.match_id = v_id and b.bot_level is not null))
                then case when v_won then (c->>'win')::int else (c->>'loss')::int end
                else case when v_won then (c->>'bot_win')::int else (c->>'bot_loss')::int end end;
    end if;
    -- giảm 50% điểm trừ: đồng đội ghép ngẫu nhiên bỏ sớm, mình còn thi đấu tích cực và thua
    -- (không áp cho cặp tự lập, người idle, absent hay chính người bỏ trận; Trung chốt 16/12)
    if mmr_on and v_delta < 0 and not xr.abandoned and early_mate and v_reason not in ('idle', 'absent') then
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

revoke all on function public.pik_matches_played(uuid), public.pik_record_match2(jsonb) from public, anon, authenticated;
grant execute on function public.pik_record_match2(jsonb) to service_role;
