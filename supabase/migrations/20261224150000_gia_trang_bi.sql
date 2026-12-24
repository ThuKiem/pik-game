-- PIK! · Giá mới cho 20 món Trang bị chuyển từ Tủ đồ sang (Trung 24/12)
--
-- Trước đây chỉ mua đứt 15 đến 30 Sao qua pik_star_spend, quá rẻ với món cộng chỉ số. Nay thuê 7 ngày, 30 ngày hoặc mua đứt
-- qua pik_shop_buy như vợt, giày trong danh mục. Giá giống hệt site/gia-trang-bi.mjs (kiểm bằng supabase/test/cua-hang.test.mjs).
-- - ord để trống: ngoài vòng ưu đãi ngày, nên 30 món cũ giữ nguyên lịch giảm giá. Gia hạn đúng lúc vẫn giảm 10%.
-- - Khóa đường mua cũ của 20 món này, và của bong-sang (nay có sẵn), ao-doi (đã bỏ).
-- - Ai đã đổi món thì vẫn giữ vĩnh viễn: quyền cũ nằm ở sổ cái và hồ sơ, tệp này không đụng tới.
--
-- Chạy sau 20261224110000_bo_song.sql, cùng lúc phát hành bản game có giá mới. Chạy lại được.
insert into public.pik_shop_catalog(item_id, name, grp, tab, ord, price_7d, price_30d, price_buy) values
  ('vot-song', 'Vợt Sóng Biển', 'Vợt', 0, null, 150, 450, 1350),
  ('vot-carbon', 'Vợt carbon', 'Vợt', 0, null, 250, 700, 2100),
  ('vot-huong', 'Vợt Hướng Dương', 'Vợt', 0, null, 250, 700, 2100),
  ('vot-sam', 'Vợt Sấm Sét', 'Vợt', 0, null, 250, 700, 2100),
  ('vot-nham', 'Vợt mặt nhám', 'Vợt', 0, null, 250, 700, 2100),
  ('giay-bam', 'Giày bám sân', 'Giày', 0, null, 200, 600, 1800),
  ('bang-tay', 'Băng tay', 'Băng tay', 0, null, 180, 500, 1500),
  ('bang-tran', 'Băng cẳng tay', 'Băng tay', 0, null, 100, 300, 900),
  ('bang-song', 'Băng tay Sóng', 'Băng tay', 0, null, 100, 300, 900),
  ('vo-song', 'Vớ Sóng', 'Vớ', 0, null, 100, 300, 900),
  ('kinh-song', 'Kính Sóng', 'Kính', 0, null, 100, 300, 900),
  ('bang-sao', 'Băng tay Sao', 'Băng tay', 0, null, 100, 300, 900),
  ('vo-sao', 'Vớ Sao', 'Vớ', 0, null, 100, 300, 900),
  ('kinh-sao', 'Kính Sao', 'Kính', 0, null, 100, 300, 900),
  ('bang-set', 'Băng tay Sét', 'Băng tay', 0, null, 100, 300, 900),
  ('vo-set', 'Vớ Sét', 'Vớ', 0, null, 100, 300, 900),
  ('kinh-set', 'Kính Sét', 'Kính', 0, null, 100, 300, 900),
  ('bang-lua', 'Băng tay Lửa', 'Băng tay', 0, null, 100, 300, 900),
  ('vo-lua', 'Vớ Lửa', 'Vớ', 0, null, 100, 300, 900),
  ('kinh-lua', 'Kính Lửa', 'Kính', 0, null, 100, 300, 900)
on conflict (item_id) do update set name = excluded.name, grp = excluded.grp, tab = excluded.tab, ord = excluded.ord,
  price_7d = excluded.price_7d, price_30d = excluded.price_30d, price_buy = excluded.price_buy, active = true;

update public.pik_star_shop set active = false
 where kind = 'item' and (id in (select item_id from public.pik_shop_catalog where ord is null) or id in ('bong-sang', 'ao-doi'));

-- Trạng thái cửa hàng: như 20261217100000_cua_hang.sql, thêm khóa 'gear' cho 20 món này. 'catalog' vẫn đúng 30 món,
-- nên bản game chưa cập nhật không thấy món lạ.
create or replace function public.pik_shop_state() returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); at timestamptz := now(); w pik_wallet; day date := pik_vn_day(now());
  inv jsonb; legacy jsonb;
begin
  if uid is null then raise exception 'Chưa đăng nhập' using errcode = '28000'; end if;
  perform pik_wallet_ensure(uid);
  select * into w from pik_wallet where user_id = uid;
  select coalesce(jsonb_agg(pik_inventory_json(i, c, at) order by i.item_id), '[]'::jsonb) into inv
    from pik_inventory i left join pik_shop_catalog c using (item_id) where i.user_id = uid;
  select jsonb_build_object(
      'item',  coalesce(jsonb_agg(ref_id order by id) filter (where reason = 'buy_item'),  '[]'::jsonb),
      'color', coalesce(jsonb_agg(ref_id order by id) filter (where reason = 'buy_color'), '[]'::jsonb))
    into legacy from pik_star_ledger where user_id = uid and reason in ('buy_item','buy_color');
  return jsonb_build_object(
    'now', pik_ms(at), 'day', day,
    'deals', pik_shop_deals(day) || jsonb_build_object('endsAt', pik_ms((day + 1)::timestamp at time zone 'Asia/Ho_Chi_Minh')),
    'renew', jsonb_build_object('pct', 10, 'beforeDays', 3, 'afterDays', 7),
    'maxDays', 60,
    'catalog', (select jsonb_agg(jsonb_build_object('id', item_id, 'name', name, 'group', grp, 'tab', tab,
                  'week', price_7d, 'month', price_30d, 'buy', price_buy) order by ord nulls last, item_id)
                from pik_shop_catalog where active and ord is not null),
    'gear', (select coalesce(jsonb_agg(jsonb_build_object('id', item_id, 'name', name, 'group', grp, 'tab', tab,
                  'week', price_7d, 'month', price_30d, 'buy', price_buy) order by item_id), '[]'::jsonb)
                from pik_shop_catalog where active and ord is null),
    'inventory', inv, 'legacy', legacy,
    'wallet', jsonb_build_object('stars', w.stars, 'rev', w.rev), 'inv_rev', w.inv_rev);
end $$;

-- Quay lui: chạy lại hàm pik_shop_state trong 20261217100000_cua_hang.sql;
--           update public.pik_shop_catalog set active = false where ord is null;
--           update public.pik_star_shop set active = true where kind = 'item' and id not in ('bong-sang', 'ao-doi');
