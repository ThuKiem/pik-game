-- PIK! · Giải nhóm, sửa lỗi Đợt 0: bốc thăm được khi có người ở giữa sảnh đã rời.
-- CHƯA chạy trên Supabase thật. Chỉ chạy sau khi Trung duyệt: Supabase > SQL Editor, dán cả tệp, chạy một lần.
-- Chỉ thay một hàm gt_start, không đổi bảng, không đụng dữ liệu. Chạy lại được. Tệp giai-nhom.sql đã có cùng bản này.
-- Quay lui: chạy lại phần gt_start của supabase/giai-nhom.sql ở commit 66cdd7c.

-- chủ giải bắt đầu: thêm máy vào chỗ trống (p_bots: [{name,ch}]) và lưu thứ tự bốc thăm.
-- Ghế có thể cách quãng khi người ở giữa rời sảnh, nên đếm người thật sự có mặt chứ không suy từ số ghế lớn nhất,
-- và bốc thăm phải gồm đúng các ghế đó, mỗi ghế một lần.
create or replace function public.gt_start(p_code text,p_owner text,p_bots jsonb,p_draw jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare t gt_tour; b jsonb; s int; n int; ghe jsonb;
begin
  select * into t from gt_tour where code=upper(p_code) for update;
  if not found or t.owner_hash<>gt_h(p_owner) then raise exception 'không phải chủ giải'; end if;
  if t.state<>'lobby' then raise exception 'giải đã bắt đầu'; end if;
  if jsonb_typeof(coalesce(p_bots,'[]'::jsonb))<>'array' or jsonb_array_length(coalesce(p_bots,'[]'::jsonb))>16 then raise exception 'danh sách máy sai'; end if;
  select coalesce(max(slot),-1)+1 into s from gt_player where tour_id=t.id;
  for b in select * from jsonb_array_elements(coalesce(p_bots,'[]'::jsonb)) loop
    insert into gt_player(tour_id,slot,name,ch,bot) values(t.id,s,left(b->>'name',14),left(b->>'ch',16),true); s:=s+1;
  end loop;
  select count(*),jsonb_agg(slot order by slot) into n,ghe from gt_player where tour_id=t.id;
  if n>16 or n<3 then raise exception 'số người không hợp lệ'; end if;
  if p_draw is null or jsonb_typeof(p_draw)<>'array'
     or (select jsonb_agg(d order by d) from jsonb_array_elements(p_draw) d) is distinct from ghe then
    raise exception 'danh sách người chơi vừa thay đổi, tải lại rồi bốc thăm lại'; end if;
  update gt_tour set state='play',draw=p_draw,updated_at=now(),ver=ver+1 where id=t.id;
  return public.gt_get(t.code);
end $$;
