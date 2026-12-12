-- C0 stub: dung NHUNG GI Neon (Data API + Neon Auth) cung cap san, de chay migration tren Postgres thuong.
-- KHONG chay tren Neon that. Chi cho test (tests/test_w2_rls.py voi W2_DB_KIEU=neon) va job `rls` trong web.yml.
-- Theo tai lieu Neon (doc 12/12/2026): vai `authenticated` va `anonymous` (khong co `anon`, khong co `service_role`);
-- auth.user_id() tra ve "sub" cua JWT dang TEXT (pg_session_jwt); bang nguoi dung la neon_auth."user" (id uuid).
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anonymous') then
    create role anonymous nologin noinherit;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin noinherit;
  end if;
end $$;

create schema if not exists auth;
-- Gia lap pg_session_jwt: Neon doc sub tu JWT da xac minh. O day doc tu request.jwt.claims (kieu PostgREST)
-- hoac request.jwt.claim.sub (bo thu cu dat), null neu khong co.
create or replace function auth.user_id() returns text
language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub',
                  nullif(current_setting('request.jwt.claim.sub', true), ''))
$$;

create schema if not exists neon_auth;
create table if not exists neon_auth."user" (
  id uuid primary key default gen_random_uuid(),
  name text,
  email text unique,
  "emailVerified" boolean not null default false,
  "createdAt" timestamptz not null default now()
);

grant usage on schema public, auth to anonymous, authenticated;
grant execute on function auth.user_id() to anonymous, authenticated;
-- Gia dinh xau nhat: quyen mac dinh rong rai nhu Supabase; migration phai tu thu hoi lai.
alter default privileges in schema public grant all on tables to anonymous, authenticated;
alter default privileges in schema public grant all on functions to anonymous, authenticated;
-- Khong co schema storage: tep do Vercel Blob lo (muc C4); code tep da "dong cua" khi thieu storage.objects.
