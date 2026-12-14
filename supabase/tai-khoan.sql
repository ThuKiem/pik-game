-- PIK! · Đợt 3 bước 2: tài khoản
-- Đăng ký / đăng nhập dùng Supabase Auth (bảng auth.users có sẵn).
-- Bảng pik_profile giữ tiến độ của mỗi tài khoản: sao, cúp, đồ, trang phục, bài tập, vé giải nhóm...
-- Mỗi người chỉ đọc và ghi được dòng của chính mình (RLS theo auth.uid()).
-- Chạy lại được nhiều lần.

create table if not exists public.pik_profile (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  name       text not null default '',
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.pik_profile enable row level security;

drop policy if exists pik_profile_sel on public.pik_profile;
drop policy if exists pik_profile_ins on public.pik_profile;
drop policy if exists pik_profile_upd on public.pik_profile;
create policy pik_profile_sel on public.pik_profile for select to authenticated using (user_id = auth.uid());
create policy pik_profile_ins on public.pik_profile for insert to authenticated with check (user_id = auth.uid());
create policy pik_profile_upd on public.pik_profile for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

revoke all on public.pik_profile from anon;
grant select, insert, update on public.pik_profile to authenticated;

-- giờ cập nhật do máy chủ đặt, để hai máy so được bản nào mới hơn
create or replace function public.pik_profile_touch() returns trigger language plpgsql as $$
begin new.updated_at := clock_timestamp(); return new; end $$;
drop trigger if exists pik_profile_touch on public.pik_profile;
create trigger pik_profile_touch before insert or update on public.pik_profile
  for each row execute function public.pik_profile_touch();

-- giới hạn cỡ dữ liệu (tránh ghi rác quá lớn)
alter table public.pik_profile drop constraint if exists pik_profile_size;
alter table public.pik_profile add constraint pik_profile_size check (pg_column_size(data) < 200000 and length(name) <= 40);

-- Xóa tài khoản ngay trong game (App Store bắt buộc có khi cho tạo tài khoản).
-- Xóa dòng auth.users thì pik_profile tự xóa theo.
create or replace function public.pik_delete_me() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'Chưa đăng nhập'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.pik_delete_me() from public, anon;
grant execute on function public.pik_delete_me() to authenticated;
