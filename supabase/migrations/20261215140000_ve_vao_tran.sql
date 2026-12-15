-- PIK! · Vé vào trận (Master Plan 6.5 mục 6, get-match-ticket).
-- Người chơi đã đăng nhập gọi pik_match_ticket() (qua /rest/v1/rpc/pik_match_ticket) để lấy một vé JWT HS256
-- ký bằng khóa bí mật của máy chủ. Máy chủ trận kiểm chữ ký bằng cùng khóa (PIK_TICKET_SECRET), nên mã người chơi
-- trong hàng chờ xếp hạng là của tài khoản đã đăng nhập, không phải do máy khách tự khai.
--
-- Vé: { iss: "pik", aud: "pik-match", sub: <auth.users.id>, mode: "ranked", verified, iat, exp (60 giây), jti }.
-- verified = đã xác nhận email và không phải tài khoản khách. Máy chủ chưa dùng nó để chặn; xem docs/xep-hang.md.
--
-- Đặt khóa (một lần, bằng service_role hoặc trong SQL Editor), cùng giá trị với PIK_TICKET_SECRET của máy chủ trận:
--   select public.pik_ticket_set_key('<chuỗi ngẫu nhiên, ít nhất 32 ký tự>');
-- Đổi khóa: gọi lại với khóa mới và đổi PIK_TICKET_SECRET; vé cũ (sống 60 giây) hết hiệu lực ngay.
-- Chạy lại được nhiều lần.

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

-- Khóa ký: một dòng. Bật RLS và không có chính sách nào, thu hết quyền: máy khách không đọc được.
create table if not exists public.pik_ticket_key (
  id         boolean primary key default true check (id),
  secret     text not null check (length(secret) >= 32),
  updated_at timestamptz not null default now()
);
alter table public.pik_ticket_key enable row level security;
revoke all on public.pik_ticket_key from public, anon, authenticated, service_role;

create or replace function public.pik_ticket_set_key(p_secret text) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  if p_secret is null or length(p_secret) < 32 then
    raise exception 'khóa vé phải có ít nhất 32 ký tự' using errcode = '22023';
  end if;
  insert into pik_ticket_key(id, secret, updated_at) values (true, p_secret, now())
  on conflict (id) do update set secret = excluded.secret, updated_at = excluded.updated_at;
end $$;

create or replace function public.pik_b64url(b bytea) returns text
language sql immutable strict set search_path = public as $$
  select rtrim(translate(encode(b, 'base64'), E'+/\n', '-_'), '=')
$$;

create or replace function public.pik_match_ticket(p_mode text default 'ranked') returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  k text;
  u record;
  t0 bigint := floor(extract(epoch from now()));
  claims jsonb;
  head text;
  body text;
begin
  if uid is null then raise exception 'cần đăng nhập để lấy vé vào trận' using errcode = '28000'; end if;
  if p_mode is distinct from 'ranked' then raise exception 'chế độ không hợp lệ: %', p_mode using errcode = '22023'; end if;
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

revoke all on function public.pik_ticket_set_key(text) from public, anon, authenticated;
revoke all on function public.pik_match_ticket(text) from public, anon;
revoke all on function public.pik_b64url(bytea) from public, anon, authenticated;
grant execute on function public.pik_ticket_set_key(text) to service_role;
grant execute on function public.pik_match_ticket(text) to authenticated;

-- Quay lui:
--   drop function if exists public.pik_match_ticket(text);
--   drop function if exists public.pik_ticket_set_key(text);
--   drop function if exists public.pik_b64url(bytea);
--   drop table if exists public.pik_ticket_key;
