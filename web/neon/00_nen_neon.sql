-- C0: nen cua UNG DUNG tren Neon (chay that tren Neon, truoc cac migration). Idempotent.
--  * app.uid(): mot cho duy nhat doi sub cua JWT ra uuid. Moi policy/ham goi app.uid(), khong goi thang
--    auth.user_id(), de doi nha cung cap xac thuc sau nay chi phai sua ham nay (giu kha nang chuyen nha).
--  * service_role: vai may chu bo qua RLS, thay cho service_role cua Supabase (2 lenh grant dang dung no).
--    CAN KIEM TREN NEON THAT: vai nay co duoc tao voi BYPASSRLS khong.
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'service_role') then
    create role service_role nologin noinherit bypassrls;
  end if;
end $$;

create schema if not exists app;
revoke all on schema app from public;
grant usage on schema app to anonymous, authenticated, service_role;

create or replace function app.uid() returns uuid
language sql stable set search_path = '' as $$
  select nullif(auth.user_id(), '')::uuid
$$;
revoke all on function app.uid() from public;
grant execute on function app.uid() to anonymous, authenticated, service_role;
grant usage on schema public to service_role;
grant usage on schema neon_auth to service_role;
grant select on neon_auth."user" to service_role;
-- Supabase cap san cho service_role moi quyen tren bang/ham/chuoi moi trong public; Neon thi khong,
-- nen nen tu cap (chi cho vai may chu; authenticated/anonymous van chi co dung quyen migration cap).
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on functions to service_role;
alter default privileges in schema public grant all on sequences to service_role;
