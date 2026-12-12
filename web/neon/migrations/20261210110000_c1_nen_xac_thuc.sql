-- C1: nen xac thuc chung, chay TRUOC moi migration khac. Idempotent.
-- Kiem tren Neon that (nhanh thu, 12/12/2026, Postgres 18):
--   * Bat Data API (Neon Auth) cho nhanh TRUOC khi chay migration: no tao vai `authenticated`/`anonymous`
--     va cai pg_session_jwt, co auth.uid() tra uuid tu "sub" cua JWT.
--   * Vai `authenticated`/`anonymous` KHONG co quyen USAGE tren schema `auth` (do Neon so huu, khong cap lai
--     duoc), nen goi thang auth.uid() trong policy se loi "permission denied for schema auth".
--     Vi vay moi policy/ham goi app.uid() (SECURITY DEFINER, chu la vai chay migration).
--   * app.uid() la cho DUY NHAT goi nha cung cap xac thuc: Supabase va Neon deu co auth.uid() tra uuid;
--     doi nha sau nay (khi thuong mai hoa) chi sua ham nay.
--   * service_role: vai may chu bo qua RLS (BYPASSRLS), thay cho service_role cua Supabase. Tao duoc tren Neon;
--     vai chay migration duoc SET ROLE sang no (PG16+ can cap ro).
do $$
begin
  if to_regprocedure('auth.uid()') is null then
    raise exception 'C1: thieu auth.uid(). Tren Neon: bat Data API (Neon Auth) cho nhanh nay truoc khi chay migration.';
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated')
     or not exists (select 1 from pg_roles where rolname = 'anonymous') then
    raise exception 'C1: thieu vai authenticated/anonymous. Tren Neon: bat Data API cho nhanh nay truoc.';
  end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then
    create role service_role nologin noinherit bypassrls;
    execute format('grant service_role to %I with set true, inherit false', current_user);
  end if;
end $$;

create schema if not exists app;
revoke all on schema app from public;
grant usage on schema app to anonymous, authenticated, service_role;

create or replace function app.uid() returns uuid
language sql stable security definer set search_path = '' as $$
  select auth.uid()
$$;
revoke all on function app.uid() from public;
grant execute on function app.uid() to anonymous, authenticated, service_role;

-- Supabase cap san cho service_role moi quyen tren bang/ham/chuoi moi trong public; Neon thi khong,
-- nen tu cap (chi cho vai may chu; authenticated/anonymous van chi co dung quyen migration cap).
grant usage on schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on functions to service_role;
alter default privileges in schema public grant all on sequences to service_role;

-- Bang nguoi dung cua Neon Auth (khoa ngoai o cac migration sau tro toi day).
do $$
begin
  if to_regnamespace('neon_auth') is not null then
    grant usage on schema neon_auth to service_role;
    grant select on neon_auth."user" to service_role;
  end if;
end $$;
