-- C0/C1 stub: dung NHUNG GI Neon (Data API + Neon Auth) cung cap san, de chay migration tren Postgres thuong.
-- KHONG chay tren Neon that. Chi cho test (tests/test_w2_rls.py voi W2_DB_KIEU=neon) va job `rls` trong web.yml.
-- Theo Neon that (kiem tren nhanh thu 12/12/2026, Postgres 18, pg_session_jwt 0.5.0): vai `authenticated` va
-- `anonymous` (khong co `anon`, khong co `service_role`); auth.user_id() tra TEXT, auth.uid() tra uuid;
-- bang nguoi dung la neon_auth."user" (id uuid). Hai vai API KHONG co USAGE tren schema auth (nhu Neon that):
-- goi thang auth.* tu policy se loi, nen migration phai di qua app.uid().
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
-- Nhu pg_session_jwt: sub khong phai uuid thi tra null.
create or replace function auth.uid() returns uuid
language sql stable as $$
  select case when auth.user_id() ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
              then auth.user_id()::uuid end
$$;

create schema if not exists neon_auth;
create table if not exists neon_auth."user" (
  id uuid primary key default gen_random_uuid(),
  name text,
  email text unique,
  "emailVerified" boolean not null default false,
  "createdAt" timestamptz not null default now()
);
-- MD4: cot va bang Better Auth ma Neon that co (kiem tren nhanh thu 20/12/2026): nguoi dung bong duoc tao bang SQL.
alter table neon_auth."user" add column if not exists "updatedAt" timestamptz not null default now();
create table if not exists neon_auth.account (
  id uuid primary key default gen_random_uuid(),
  "accountId" text not null,
  "providerId" text not null,
  "userId" uuid not null references neon_auth."user" (id) on delete cascade,
  "accessToken" text, "refreshToken" text, "idToken" text,
  "accessTokenExpiresAt" timestamptz, "refreshTokenExpiresAt" timestamptz,
  scope text,
  password text,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);
create table if not exists neon_auth.session (
  id uuid primary key default gen_random_uuid(),
  "expiresAt" timestamptz not null default now() + interval '7 days',
  token text not null default md5(random()::text),
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now(),
  "ipAddress" text, "userAgent" text,
  "userId" uuid not null references neon_auth."user" (id) on delete cascade,
  "impersonatedBy" text, "activeOrganizationId" text
);

grant usage on schema public to anonymous, authenticated;
-- Nhu Neon that: co quyen EXECUTE tren ham auth.* nhung KHONG co USAGE tren schema auth.
grant execute on function auth.user_id(), auth.uid() to anonymous, authenticated;
-- Gia dinh xau nhat: quyen mac dinh rong rai nhu Supabase; migration phai tu thu hoi lai.
alter default privileges in schema public grant all on tables to anonymous, authenticated;
alter default privileges in schema public grant all on functions to anonymous, authenticated;
-- Khong co schema storage: tep do Vercel Blob lo (muc C4); code tep da "dong cua" khi thieu storage.objects.
