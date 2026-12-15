-- Dựng phần tối thiểu của Supabase trên một Postgres trống, chỉ để kiểm thử cục bộ và trên CI.
-- Không chạy tệp này trên dự án Supabase thật (ở đó đã có sẵn auth và các vai trò).
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
end $$;
create schema if not exists auth;
create table if not exists auth.users(id uuid primary key, email text);
-- hai cột Supabase có sẵn, dùng cho cờ verified của vé vào trận
alter table auth.users add column if not exists email_confirmed_at timestamptz;
alter table auth.users add column if not exists is_anonymous boolean not null default false;
-- như Supabase: auth.uid() đọc "sub" của JWT mà PostgREST đặt vào request.jwt.claims
create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif(coalesce(current_setting('request.jwt.claim.sub', true),
                         current_setting('request.jwt.claims', true)::jsonb->>'sub'), '')::uuid $$;
grant usage on schema auth to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;
-- Supabase cấp sẵn quyền mặc định cho các vai trò trên bảng mới trong public; làm giống để kiểm việc revoke có tác dụng
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
