-- W2 L1: dinh danh (tai khoan, truong, vai tro) + Row-Level Security.
-- Nguon: docs/ke_hoach/web/KIEN_TRUC_WEB.md muc 4, 5. Chay lai nhieu lan an toan (idempotent).
--
-- Nguyen tac:
--   * RLS la ranh gioi bao mat; moi bang BAT RLS, mac dinh TU CHOI (khong co policy = khong ai qua API).
--   * Moi policy deu "to authenticated": anonymous khong doc/ghi duoc gi.
--   * Ham ho tro SECURITY DEFINER, SET search_path = '', chi nhin app.uid() (khong nhan uid tu ngoai)
--     de khong thanh "oracle" khi bi goi qua RPC.
--   * Tham gia truong / doi ma / tao truong di qua ham SECURITY DEFINER hoac service role o L3,
--     KHONG co duong ghi truc tiep cho nguoi dung thuong.
--   * Du lieu toi thieu: chi dob_year, khong dien thoai, khong ngay sinh day du.
--
-- Ma tran ghi (authenticated; "admin" = school_admin active cua DUNG org; "PA" = platform_admin):
--   profile       select: chinh minh | admin cua org nguoi do co membership | phu huynh da xac minh | PA
--                 insert/update: chinh minh. delete: khong ai (xoa di qua service role).
--   organization  select: thanh vien (invited/pending/active) | phu huynh da xac minh | PA
--                 insert/delete: chi PA. update: admin (khong doi slug/status/kind/data_consent_signed_at) | PA
--   membership    select: chinh minh | admin | phu huynh da xac minh cua con | PA
--                 insert: admin (chi status='invited') | PA. update: admin | PA | chinh minh (chap nhan loi moi, hoac roi 'left').
--                 Admin khong kich hoat duoc dong 'invited' hay 'left' chua tung vao (joined_at do trigger dat); nguoi duoc moi tu chap nhan; is_admin_of_member chi tinh dong pending|active.
--                 Khong ai (ke ca admin) tu doi role/status cua chinh minh tru PA. delete: chi PA.
--   guardian_link select: phu huynh | hoc sinh | admin | PA. insert: admin cua org co hoc sinh active do | PA.
--                 update: admin | PA | hoc sinh (chi dat verified_at). delete: phu huynh | hoc sinh | admin | PA.
--   invite        select/insert/update/delete: admin | PA (khong co vai school_admin).
--   consent       select: chinh minh | admin | PA. insert: chinh minh (tos/privacy khong co subject; parent chi khi la phu huynh da xac minh). update/delete: khong ai.
--   audit_log     select: admin | PA. Khong ai ghi truc tiep; chi trigger ghi. Chong sua/xoa/cat (ke ca service role).
--   notification  select/delete: chinh minh. update: chi cot read_at cua chinh minh. insert: khong (service role).
--   email_quota   select: PA. Ghi: chi service role.
--   platform_admin  khong ai qua API; gieo bang SQL: insert into public.platform_admin(user_id) values ('<uuid>');

-- ------------------------------------------------------------------ bang

create table if not exists public.profile (
  user_id    uuid primary key references neon_auth."user" (id) on delete cascade,
  full_name  text not null default '' check (char_length(full_name) <= 200),
  dob_year   smallint check (dob_year between 1900 and 2100),
  locale     text not null default 'vi' check (locale in ('vi', 'en')),
  created_at timestamptz not null default now()
);

create table if not exists public.organization (
  id                      uuid primary key default gen_random_uuid(),
  kind                    text not null default 'school' check (kind = 'school'),
  name                    text not null check (char_length(name) between 1 and 200),
  slug                    text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,62}$'),
  country                 text not null default 'VN' check (char_length(country) = 2),
  status                  text not null default 'pending' check (status in ('pending', 'active', 'suspended')),
  data_consent_signed_at  timestamptz,
  settings                jsonb not null default '{}'::jsonb,
  created_at              timestamptz not null default now()
);

create table if not exists public.membership (
  id           uuid primary key default gen_random_uuid(),
  org_id       uuid not null references public.organization (id) on delete cascade,
  user_id      uuid not null references neon_auth."user" (id) on delete cascade,
  role         text not null check (role in ('school_admin', 'club_staff', 'homeroom', 'student', 'parent')),
  status       text not null default 'pending' check (status in ('invited', 'pending', 'active', 'left')),
  student_code text check (student_code is null or char_length(student_code) <= 64),
  class_name   text check (class_name is null or char_length(class_name) <= 64),
  joined_at    timestamptz,
  left_at      timestamptz,
  created_at   timestamptz not null default now(),
  unique (org_id, user_id, role)
);
create unique index if not exists membership_student_code_uq
  on public.membership (org_id, student_code)
  where role = 'student' and student_code is not null and status <> 'left';
create index if not exists membership_user_idx on public.membership (user_id);

create table if not exists public.guardian_link (
  parent_user_id  uuid not null references neon_auth."user" (id) on delete cascade,
  student_user_id uuid not null references neon_auth."user" (id) on delete cascade,
  org_id          uuid not null references public.organization (id) on delete cascade,
  verified_at     timestamptz,           -- null = dang cho truong hoac hoc sinh xac nhan
  created_at      timestamptz not null default now(),
  primary key (parent_user_id, student_user_id, org_id),
  check (parent_user_id <> student_user_id)
);
create index if not exists guardian_link_student_idx on public.guardian_link (student_user_id);

create table if not exists public.invite (
  id         uuid primary key default gen_random_uuid(),
  org_id     uuid not null references public.organization (id) on delete cascade,
  role       text not null check (role in ('student', 'club_staff', 'homeroom', 'parent')),
  code       text not null unique
             default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))
             check (char_length(code) = 10),
  max_uses   integer not null default 1 check (max_uses between 1 and 100000),
  used       integer not null default 0 check (used >= 0 and used <= max_uses),
  expires_at timestamptz,
  created_by uuid references neon_auth."user" (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.consent (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references neon_auth."user" (id) on delete cascade,
  org_id          uuid references public.organization (id) on delete cascade,
  subject_user_id uuid references neon_auth."user" (id) on delete cascade,  -- con, khi kind = 'parent'
  kind            text not null check (kind in ('tos', 'privacy', 'parent')),
  version         text not null check (char_length(version) between 1 and 32),
  accepted_at     timestamptz not null default now(),
  ip_hash         text check (ip_hash is null or char_length(ip_hash) <= 128)
);
create index if not exists consent_user_idx on public.consent (user_id);

create table if not exists public.audit_log (
  id        bigint generated always as identity primary key,
  org_id    uuid,                         -- khong khoa ngoai: nhat ky song sot khi xoa truong
  actor_id  uuid,
  action    text not null,
  entity    text not null,
  entity_id uuid,
  before    jsonb,
  after     jsonb,
  at        timestamptz not null default now()
);
create index if not exists audit_log_org_idx on public.audit_log (org_id, at desc);

create table if not exists public.notification (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references neon_auth."user" (id) on delete cascade,
  org_id     uuid references public.organization (id) on delete cascade,
  kind       text not null,
  payload    jsonb not null default '{}'::jsonb,
  read_at    timestamptz,
  emailed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notification_user_idx on public.notification (user_id, created_at desc);

create table if not exists public.email_quota (
  day  date primary key,
  sent integer not null default 0 check (sent >= 0)
);

create table if not exists public.platform_admin (
  user_id    uuid primary key references neon_auth."user" (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------ ham ho tro (SECURITY DEFINER)

create or replace function public.is_platform_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.platform_admin where user_id = app.uid())
$$;

create or replace function public.has_role(org uuid, roles text[]) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.membership m
    where m.org_id = org and m.user_id = app.uid() and m.status = 'active' and m.role = any (roles)
  )
$$;

-- Nguoi dang dang nhap co lien quan toi org (thanh vien chua roi, hoac phu huynh da xac minh)?
create or replace function public.is_member(org uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.membership m
    where m.org_id = org and m.user_id = app.uid() and m.status <> 'left'
  ) or exists (
    select 1 from public.guardian_link g
    join public.membership sm on sm.org_id = g.org_id and sm.user_id = g.student_user_id
                              and sm.role = 'student' and sm.status = 'active'
    where g.org_id = org and g.parent_user_id = app.uid() and g.verified_at is not null
  )
$$;

-- Nguoi dang dang nhap la phu huynh DA XAC MINH cua `student` trong `org`?
create or replace function public.is_guardian_of(student uuid, org uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.guardian_link g
    join public.membership sm on sm.org_id = g.org_id and sm.user_id = g.student_user_id
                              and sm.role = 'student' and sm.status = 'active'
    where g.parent_user_id = app.uid() and g.student_user_id = student
      and g.org_id = org and g.verified_at is not null
  )
$$;

-- Phu huynh da xac minh cua `student` o BAT KY truong nao (con phai dang la hoc sinh active o truong do).
create or replace function public.is_guardian_of_any(student uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.guardian_link g
    join public.membership sm on sm.org_id = g.org_id and sm.user_id = g.student_user_id
                              and sm.role = 'student' and sm.status = 'active'
    where g.parent_user_id = app.uid() and g.student_user_id = student and g.verified_at is not null
  )
$$;

-- Nguoi dang dang nhap la school_admin (active) cua `org` VA `student` dang la hoc sinh active cua `org`?
-- Chi tra loi cho admin cua chinh org do (khong thanh oracle cho truong khac).
create or replace function public.admin_has_student(org uuid, student uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.membership a
    join public.membership sm on sm.org_id = a.org_id
    where a.org_id = org and a.user_id = app.uid() and a.status = 'active' and a.role = 'school_admin'
      and sm.user_id = student and sm.role = 'student' and sm.status = 'active'
  )
$$;

-- Nguoi dang dang nhap la school_admin (active) cua mot truong ma `target` co membership?
create or replace function public.is_admin_of_member(target uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.membership t
    join public.membership a on a.org_id = t.org_id
    where t.user_id = target and t.status in ('pending', 'active')   -- 'invited' do admin tu dat: khong mo quyen doc
      and a.user_id = app.uid() and a.status = 'active' and a.role = 'school_admin'
  )
$$;

-- ------------------------------------------------------------------ trigger bao ve

-- Chi ap dung cho yeu cau tu API (anonymous/authenticated); service role va chu so huu migration khong bi chan.
create or replace function public.guard_organization_update() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if current_user in ('anonymous', 'authenticated') and not public.is_platform_admin() then
    if new.id is distinct from old.id or new.slug is distinct from old.slug
       or new.kind is distinct from old.kind or new.status is distinct from old.status
       or new.data_consent_signed_at is distinct from old.data_consent_signed_at then
      raise exception 'organization: only a platform admin may change id, slug, kind, status or data_consent_signed_at'
        using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

-- Chuyen trang thai membership (khong phai platform admin):
--   chinh nguoi do : invited -> active (chap nhan loi moi); moi trang thai -> left (tu roi). Khong gi khac.
--   school_admin   : pending -> active; pending|active|invited -> left;
--                    left -> pending|active CHI khi old.joined_at khong null (tung thuc su vao truong).
--                    Khong the dat 'invited' qua UPDATE, va khong kich hoat dong 'invited'/'left' chua tung vao.
-- joined_at / left_at do trigger dat (khong ghi duoc tu API): joined_at khi lan dau thanh active, left_at khi thanh left.
create or replace function public.guard_membership_update() returns trigger
language plpgsql set search_path = ''
as $$
declare
  api boolean := current_user in ('anonymous', 'authenticated') and not public.is_platform_admin();
  moved boolean := new.status is distinct from old.status;
begin
  if api then
    if new.id is distinct from old.id or new.org_id is distinct from old.org_id
       or new.user_id is distinct from old.user_id then
      raise exception 'membership: id, org_id and user_id are immutable' using errcode = '42501';
    end if;
    if new.joined_at is distinct from old.joined_at or new.left_at is distinct from old.left_at then
      raise exception 'membership: joined_at and left_at are managed by the system' using errcode = '42501';
    end if;
    if old.user_id = app.uid() then
      if new.role is distinct from old.role or new.student_code is distinct from old.student_code
         or new.class_name is distinct from old.class_name
         or (moved and not ((old.status = 'invited' and new.status = 'active')
                            or (new.status = 'left' and old.status <> 'left'))) then
        raise exception 'membership: a member may not change their own role or status (except accepting an invitation or leaving)'
          using errcode = '42501';
      end if;
    elsif moved and not (
        (old.status = 'pending' and new.status in ('active', 'left'))
        or (old.status in ('active', 'invited') and new.status = 'left' )
        or (old.status = 'left' and new.status in ('pending', 'active') and old.joined_at is not null)) then
      raise exception 'membership: this status change is not allowed (an invited member must accept themself)'
        using errcode = '42501';
    end if;
  end if;
  if moved and new.status = 'active' and new.joined_at is null then
    new.joined_at := now();
  end if;
  if moved and new.status = 'left' and new.left_at is null then
    new.left_at := now();
  end if;
  return new;
end $$;

-- Them dong tu API: chi 'invited' (policy), khong tu dat joined_at/left_at.
create or replace function public.guard_membership_insert() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if current_user in ('anonymous', 'authenticated') and not public.is_platform_admin()
     and (new.joined_at is not null or new.left_at is not null) then
    raise exception 'membership: joined_at and left_at are managed by the system' using errcode = '42501';
  end if;
  if new.status = 'active' and new.joined_at is null then
    new.joined_at := now();
  end if;
  return new;
end $$;

create or replace function public.guard_guardian_link_update() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if current_user in ('anonymous', 'authenticated') and not public.is_platform_admin() then
    if new.parent_user_id is distinct from old.parent_user_id
       or new.student_user_id is distinct from old.student_user_id
       or new.org_id is distinct from old.org_id then
      raise exception 'guardian_link: keys are immutable' using errcode = '42501';
    end if;
    if not public.has_role(old.org_id, array['school_admin']) then
      -- hoc sinh: chi duoc xac nhan (null -> thoi diem), khong rut lai
      if old.verified_at is not null or new.verified_at is null then
        raise exception 'guardian_link: a student may only confirm a pending link' using errcode = '42501';
      end if;
    end if;
  end if;
  return new;
end $$;

create or replace function public.guard_invite_update() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if current_user in ('anonymous', 'authenticated') and not public.is_platform_admin() then
    if new.id is distinct from old.id or new.org_id is distinct from old.org_id
       or new.code is distinct from old.code or new.created_by is distinct from old.created_by then
      raise exception 'invite: id, org_id, code and created_by are immutable' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

-- audit_log: chi them. Chan UPDATE/DELETE/TRUNCATE voi MOI vai tro (guong bat bien 4 cua kiosk).
create or replace function public.audit_log_append_only() returns trigger
language plpgsql set search_path = ''
as $$
begin
  raise exception 'audit_log is append-only' using errcode = '42501';
end $$;

-- Ghi nhat ky; actor = app.uid(). SECURITY DEFINER de ghi duoc du nguoi goi khong co quyen insert audit_log.
create or replace function public.audit_row_change() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  r_old jsonb := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end;
  r_new jsonb := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end;
  r     jsonb := coalesce(r_new, r_old);
  v_org uuid;
begin
  if tg_table_name = 'organization' then
    v_org := (r ->> 'id')::uuid;
  else
    v_org := (r ->> 'org_id')::uuid;
  end if;
  if tg_table_name = 'invite' then     -- ma moi la bi mat: khong ghi vao nhat ky
    r_old := r_old - 'code';
    r_new := r_new - 'code';
  end if;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after)
  values (v_org, app.uid(), lower(tg_op), tg_table_name, (r ->> 'id')::uuid, r_old, r_new);
  return null;
end $$;

drop trigger if exists organization_guard_update on public.organization;
create trigger organization_guard_update before update on public.organization
  for each row execute function public.guard_organization_update();
drop trigger if exists membership_guard_update on public.membership;
create trigger membership_guard_update before update on public.membership
  for each row execute function public.guard_membership_update();
drop trigger if exists membership_guard_insert on public.membership;
create trigger membership_guard_insert before insert on public.membership
  for each row execute function public.guard_membership_insert();
drop trigger if exists guardian_link_guard_update on public.guardian_link;
create trigger guardian_link_guard_update before update on public.guardian_link
  for each row execute function public.guard_guardian_link_update();
drop trigger if exists invite_guard_update on public.invite;
create trigger invite_guard_update before update on public.invite
  for each row execute function public.guard_invite_update();

drop trigger if exists audit_log_no_update on public.audit_log;
create trigger audit_log_no_update before update or delete on public.audit_log
  for each row execute function public.audit_log_append_only();
drop trigger if exists audit_log_no_truncate on public.audit_log;
create trigger audit_log_no_truncate before truncate on public.audit_log
  for each statement execute function public.audit_log_append_only();

drop trigger if exists organization_audit on public.organization;
create trigger organization_audit after insert or update or delete on public.organization
  for each row execute function public.audit_row_change();
drop trigger if exists membership_audit on public.membership;
create trigger membership_audit after insert or update or delete on public.membership
  for each row execute function public.audit_row_change();
drop trigger if exists invite_audit on public.invite;
create trigger invite_audit after insert or update or delete on public.invite
  for each row execute function public.audit_row_change();

-- ------------------------------------------------------------------ quyen cap bang

-- Bat dau tu 0 (Supabase cap san quyen rong), roi cap lai dung muc can.
revoke all on public.profile, public.organization, public.membership, public.guardian_link,
  public.invite, public.consent, public.audit_log, public.notification, public.email_quota,
  public.platform_admin from anonymous, authenticated;

grant select, insert, update on public.profile to authenticated;
grant select, insert, update, delete on public.organization to authenticated;   -- policy chi cho PA insert/delete
grant select, insert, update, delete on public.membership to authenticated;
grant select, insert, update, delete on public.guardian_link to authenticated;
grant select, insert, update, delete on public.invite to authenticated;
grant select, insert on public.consent to authenticated;
grant select on public.audit_log to authenticated;
grant select, delete on public.notification to authenticated;
grant update (read_at) on public.notification to authenticated;
grant select on public.email_quota to authenticated;

-- Ham: bo quyen mac dinh cua PUBLIC; chi authenticated (va service role) goi duoc ham ho tro.
revoke all on function public.is_platform_admin(), public.has_role(uuid, text[]), public.is_member(uuid),
  public.is_guardian_of(uuid, uuid), public.is_guardian_of_any(uuid), public.admin_has_student(uuid, uuid),
  public.is_admin_of_member(uuid),
  public.guard_organization_update(), public.guard_membership_update(), public.guard_membership_insert(),
  public.guard_guardian_link_update(), public.guard_invite_update(),
  public.audit_log_append_only(), public.audit_row_change() from public, anonymous, authenticated;
grant execute on function public.is_platform_admin(), public.has_role(uuid, text[]), public.is_member(uuid),
  public.is_guardian_of(uuid, uuid), public.is_guardian_of_any(uuid), public.admin_has_student(uuid, uuid),
  public.is_admin_of_member(uuid) to authenticated, service_role;

-- ------------------------------------------------------------------ RLS

alter table public.profile        enable row level security;
alter table public.organization   enable row level security;
alter table public.membership     enable row level security;
alter table public.guardian_link  enable row level security;
alter table public.invite         enable row level security;
alter table public.consent        enable row level security;
alter table public.audit_log      enable row level security;
alter table public.notification   enable row level security;
alter table public.email_quota    enable row level security;
alter table public.platform_admin enable row level security;

-- profile
drop policy if exists profile_select on public.profile;
create policy profile_select on public.profile for select to authenticated
  using (user_id = app.uid() or public.is_admin_of_member(user_id) or public.is_platform_admin()
         or public.is_guardian_of_any(user_id));
drop policy if exists profile_insert on public.profile;
create policy profile_insert on public.profile for insert to authenticated
  with check (user_id = app.uid());
drop policy if exists profile_update on public.profile;
create policy profile_update on public.profile for update to authenticated
  using (user_id = app.uid()) with check (user_id = app.uid());

-- organization
drop policy if exists organization_select on public.organization;
create policy organization_select on public.organization for select to authenticated
  using (public.is_member(id) or public.is_platform_admin());
drop policy if exists organization_insert on public.organization;
create policy organization_insert on public.organization for insert to authenticated
  with check (public.is_platform_admin());
drop policy if exists organization_update on public.organization;
create policy organization_update on public.organization for update to authenticated
  using (public.has_role(id, array['school_admin']) or public.is_platform_admin())
  with check (public.has_role(id, array['school_admin']) or public.is_platform_admin());
drop policy if exists organization_delete on public.organization;
create policy organization_delete on public.organization for delete to authenticated
  using (public.is_platform_admin());

-- membership
drop policy if exists membership_select on public.membership;
create policy membership_select on public.membership for select to authenticated
  using (user_id = app.uid() or public.has_role(org_id, array['school_admin'])
         or public.is_guardian_of(user_id, org_id) or public.is_platform_admin());
drop policy if exists membership_insert on public.membership;
create policy membership_insert on public.membership for insert to authenticated
  with check ((public.has_role(org_id, array['school_admin']) and status = 'invited')
              or public.is_platform_admin());
drop policy if exists membership_update on public.membership;
create policy membership_update on public.membership for update to authenticated
  using (user_id = app.uid() or public.has_role(org_id, array['school_admin']) or public.is_platform_admin())
  with check (user_id = app.uid() or public.has_role(org_id, array['school_admin']) or public.is_platform_admin());
drop policy if exists membership_delete on public.membership;
create policy membership_delete on public.membership for delete to authenticated
  using (public.is_platform_admin());

-- guardian_link
drop policy if exists guardian_link_select on public.guardian_link;
create policy guardian_link_select on public.guardian_link for select to authenticated
  using (parent_user_id = app.uid() or student_user_id = app.uid()
         or public.has_role(org_id, array['school_admin']) or public.is_platform_admin());
drop policy if exists guardian_link_insert on public.guardian_link;
create policy guardian_link_insert on public.guardian_link for insert to authenticated
  with check (public.admin_has_student(org_id, student_user_id) or public.is_platform_admin());
drop policy if exists guardian_link_update on public.guardian_link;
create policy guardian_link_update on public.guardian_link for update to authenticated
  using (student_user_id = app.uid() or public.has_role(org_id, array['school_admin']) or public.is_platform_admin())
  with check (student_user_id = app.uid() or public.admin_has_student(org_id, student_user_id)
              or public.is_platform_admin());
drop policy if exists guardian_link_delete on public.guardian_link;
create policy guardian_link_delete on public.guardian_link for delete to authenticated
  using (parent_user_id = app.uid() or student_user_id = app.uid()
         or public.has_role(org_id, array['school_admin']) or public.is_platform_admin());

-- invite
drop policy if exists invite_select on public.invite;
create policy invite_select on public.invite for select to authenticated
  using (public.has_role(org_id, array['school_admin']) or public.is_platform_admin());
drop policy if exists invite_insert on public.invite;
create policy invite_insert on public.invite for insert to authenticated
  with check ((public.has_role(org_id, array['school_admin']) or public.is_platform_admin())
              and created_by = app.uid());
drop policy if exists invite_update on public.invite;
create policy invite_update on public.invite for update to authenticated
  using (public.has_role(org_id, array['school_admin']) or public.is_platform_admin())
  with check (public.has_role(org_id, array['school_admin']) or public.is_platform_admin());
drop policy if exists invite_delete on public.invite;
create policy invite_delete on public.invite for delete to authenticated
  using (public.has_role(org_id, array['school_admin']) or public.is_platform_admin());

-- consent (bang chung: chi them)
drop policy if exists consent_select on public.consent;
create policy consent_select on public.consent for select to authenticated
  using (user_id = app.uid()
         or (org_id is not null and public.has_role(org_id, array['school_admin']))
         or public.is_platform_admin());
drop policy if exists consent_insert on public.consent;
create policy consent_insert on public.consent for insert to authenticated
  with check (user_id = app.uid()
              and (org_id is null or public.is_member(org_id))
              and ((kind in ('tos', 'privacy') and subject_user_id is null)
                   or (kind = 'parent' and org_id is not null and subject_user_id is not null
                       and public.is_guardian_of(subject_user_id, org_id))));

-- audit_log: chi doc; ghi qua trigger
drop policy if exists audit_log_select on public.audit_log;
create policy audit_log_select on public.audit_log for select to authenticated
  using ((org_id is not null and public.has_role(org_id, array['school_admin'])) or public.is_platform_admin());

-- notification
drop policy if exists notification_select on public.notification;
create policy notification_select on public.notification for select to authenticated
  using (user_id = app.uid());
drop policy if exists notification_update on public.notification;
create policy notification_update on public.notification for update to authenticated
  using (user_id = app.uid()) with check (user_id = app.uid());
drop policy if exists notification_delete on public.notification;
create policy notification_delete on public.notification for delete to authenticated
  using (user_id = app.uid());

-- email_quota: chi platform admin doc; ghi bang service role
drop policy if exists email_quota_select on public.email_quota;
create policy email_quota_select on public.email_quota for select to authenticated
  using (public.is_platform_admin());

-- platform_admin: khong co policy nao -> khong ai qua API; gieo bang SQL.
