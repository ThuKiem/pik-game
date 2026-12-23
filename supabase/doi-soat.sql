-- Đối soát Sao, MMR, kết quả trận (O1, O2 · FIX-197). CHỈ ĐỌC, chạy lại bao nhiêu lần cũng được.
-- Dùng sau mỗi ngày thử Online hoặc ngay sau khi tắt khẩn cấp. so_loi phải bằng 0 ở mọi dòng.
--   psql -X -f supabase/doi-soat.sql
with so_cai as (select user_id, sum(delta) d from pik_star_ledger group by 1),
tran as (select user_id, sum(stars) s from (select user_id, stars from pik_match_player where user_id is not null union all select user_id, stars from pik_match2_seat where user_id is not null) x group by 1),
so_tran as (select user_id, sum(delta) s from pik_star_ledger where idem_key like 'match:%' group by 1)
select 1 stt, 'Ví khác tổng sổ cái' kiem, count(*) so_loi from pik_wallet w left join so_cai c using (user_id) where w.stars <> coalesce(c.d, 0)
union all select 2, 'Ví âm', count(*) from pik_wallet where stars < 0
union all select 3, 'Sao ở dòng trận khác sổ cái', count(*) from tran full join so_tran using (user_id) where coalesce(tran.s, 0) <> coalesce(so_tran.s, 0)
union all select 4, 'Quá 200 Sao từ trận trong một ngày', count(*) from (select user_id, pik_vn_day(created_at) n, sum(delta) s from pik_star_ledger where idem_key like 'match:%' or reason in ('ai_win', 'tour_champ') group by 1, 2 having sum(delta) > 200) x
union all select 5, 'Trận gặp bot mà đổi MMR', (select count(*) from pik_match_player p join pik_match m on m.id = p.match_id where m.vs_bot and p.mmr_delta <> 0) + (select count(*) from pik_match2_seat s join pik_match2 m on m.id = s.match_id where m.kind <> 'hang' and coalesce(s.mmr_delta, 0) <> 0)
union all select 6, 'MMR 1v1 khác tổng thay đổi (chỉ khi chưa qua mùa nào)', case when (select count(*) from pik_season where closed_at is not null) > 0 then 0 else (select count(*) from pik_rating r where r.mmr <> 1000 + coalesce((select sum(mmr_delta) from pik_match_player p where p.user_id = r.user_id), 0)) end
union all select 7, 'MMR 2v2 khác tổng thay đổi (chỉ khi chưa qua mùa nào)', case when (select count(*) from pik_season where closed_at is not null) > 0 then 0 else (select count(*) from pik_rating2 r where r.mmr <> 1000 + coalesce((select sum(mmr_delta) from pik_match2_seat p where p.user_id = r.user_id), 0)) end
union all select 8, 'Phòng riêng mà có Sao', (select count(*) from pik_match2_seat s join pik_match2 m on m.id = s.match_id where m.kind = 'ban' and coalesce(s.stars, 0) <> 0)
union all select 9, 'Tiền đơn cửa hàng khác sổ cái', count(*) from (select user_id, sum(cost) c from pik_shop_order where (result->>'ok')::bool is not false group by 1) o full join (select user_id, -sum(delta) c from pik_star_ledger where reason in ('shop_rent', 'shop_buy') group by 1) l using (user_id) where coalesce(o.c, 0) <> coalesce(l.c, 0)
union all select 10, 'Trận thiếu người chơi hoặc thừa ghế', (select count(*) from pik_match m where (select count(*) from pik_match_player p where p.match_id = m.id) <> 2) + (select count(*) from pik_match2 m where (select count(*) from pik_match2_seat s where s.match_id = m.id) <> 4)
order by 1;

-- Số liệu, tách trận có bot
select 'xếp hạng 1v1' che_do, vs_bot co_bot, count(*) tran, round(avg(duration_sec)) giay_tb, round(100.0 * avg(forfeit::int), 1) bo_tran_pt from pik_match group by 1, 2
union all select 'đôi: ' || kind, kind like '%bot%' or exists (select 1 from pik_match2_seat s where s.match_id = m.id and s.user_id is null), count(*), round(avg(duration_sec)), round(100.0 * avg(forfeit::int), 1) from pik_match2 m group by 1, 2
order by 1, 2;
