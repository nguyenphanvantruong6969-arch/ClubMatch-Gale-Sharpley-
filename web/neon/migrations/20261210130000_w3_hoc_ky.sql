-- W3 L2: hoc ky, buoi, CLB, dang ky (nguyen vong + huy chuong) + RLS. Can migration W2 (organization, membership,
-- guardian_link, audit_log, has_role, is_platform_admin). Chay lai nhieu lan an toan (idempotent).
-- Nguon: docs/ke_hoach/web/KIEN_TRUC_WEB.md muc 5, FA_DAA_VISION.md muc 3, 4.1-4.3, 6.1.
--
-- Nguyen tac (nhu W2): RLS la ranh gioi bao mat; moi bang BAT RLS, mac dinh TU CHOI; moi policy "to authenticated";
-- ham ho tro SECURITY DEFINER, search_path = '', chi nhin app.uid(), chi tra boolean/phase cho nguoi co quyen doc.
--
-- Bai hoc tu W2 (tan cong xuyen truong) ap dung o day:
--   * Khoa ngoai ghep (day_id, term_id), (club_id, term_id, day_id), (registration_id, term_id) ... de CSDL tu ep
--     moi dong con thuoc DUNG hoc ky cua cha; khong tin cot do nguoi dung gui.
--   * Moi quyen deu qua membership status = 'active' (has_role): 'invited'/'pending'/'left' khong co quyen.
--   * Chuyen giai doan CHI qua chuyen_giai_doan(); cot phase khong co quyen UPDATE cho authenticated.
--
-- Ma tran (authenticated; "admin" = school_admin active cua DUNG org hoac platform admin; "staff" = club_staff duoc gan CLB):
--   term          select: admin | staff/homeroom active cua org | HS, phu huynh da xac minh tu OPEN tro di
--                 insert: admin (phase SETUP). update: admin (khong doi phase/org/copied_from; engine_config khoa tu OPEN). delete: admin, chi SETUP.
--   session_day   select: nhu term. insert/update/delete: admin, chi SETUP|PRECHECK.
--   club          select: admin | staff cua CLB | thanh vien (approved, tu OPEN). insert: admin SETUP|PRECHECK.
--                 update: admin | staff cua CLB. Loai khoa tu OPEN; capacity chi TANG trong DEMAND_REVIEW; approved chi admin.
--   club_staff    select: admin | chinh minh. insert/delete: admin (nguoi duoc gan phai la club_staff active cua org).
--   reserve_*     admin (reserve_group: staff doc ten). Ghi chi den het DEMAND_REVIEW.
--   registration  select: chinh HS | admin | phu huynh da xac minh. insert/update/delete: CHINH HS, chi khi term OPEN.
--   preference, medal   nhu registration. club_staff KHONG doc duoc nguyen vong cua ai.
--   club_demand   view dem (khong co dong hoc sinh): admin | staff cua CLB | thanh vien tu OPEN.

-- ------------------------------------------------------------------ bang

create table if not exists public.term (
  id                  uuid primary key default gen_random_uuid(),
  org_id              uuid not null references public.organization (id) on delete cascade,
  name                text not null check (char_length(name) between 1 and 200),
  phase               text not null default 'SETUP' check (phase in (
                        'SETUP', 'PRECHECK', 'OPEN', 'CLOSED', 'DEMAND_REVIEW', 'ALLOCATED',
                        'PUBLISHED', 'APPEAL', 'MONITORING', 'ARCHIVED')),
  phase_changed_at    timestamptz not null default now(),
  opens_at            timestamptz,
  closes_at           timestamptz,
  engine_config       jsonb not null default '{}'::jsonb,
  copied_from         uuid references public.term (id) on delete set null,
  allocation_done_at  timestamptz,           -- W5 dat (service role): da co mot lan xep
  created_at          timestamptz not null default now(),
  unique (org_id, name),
  check (opens_at is null or closes_at is null or closes_at > opens_at)
);
create index if not exists term_org_idx on public.term (org_id);

create table if not exists public.session_day (
  id      uuid primary key default gen_random_uuid(),
  term_id uuid not null references public.term (id) on delete cascade,
  label   text not null check (char_length(label) between 1 and 64),
  weekday smallint check (weekday between 1 and 7),
  unique (term_id, label),
  unique (id, term_id)
);

create table if not exists public.club (
  id            uuid primary key default gen_random_uuid(),
  term_id       uuid not null references public.term (id) on delete cascade,
  day_id        uuid not null,
  name          text not null check (char_length(name) between 1 and 200),
  description   text not null default '' check (char_length(description) <= 500),
  photo_path    text check (photo_path is null or char_length(photo_path) <= 300),
  type          text not null check (type in ('FREE', 'LIMITED', 'SELECTIVE')),
  capacity      integer,
  room_capacity integer check (room_capacity is null or room_capacity > 0),
  min_members   integer check (min_members is null or min_members > 0),
  max_groups    integer check (max_groups is null or max_groups > 0),   -- FREE: so nhom toi da; null = khong gioi han
  approved      boolean not null default false,
  setup_answers jsonb not null default '{}'::jsonb,
  created_by    uuid references neon_auth."user" (id) on delete set null,
  created_at    timestamptz not null default now(),
  check ((type = 'FREE' and capacity is null) or (type <> 'FREE' and capacity is not null and capacity > 0)),
  check (type = 'FREE' or max_groups is null),
  foreign key (day_id, term_id) references public.session_day (id, term_id) on delete cascade,
  unique (id, term_id, day_id)
);
create index if not exists club_term_idx on public.club (term_id);

create table if not exists public.club_staff (
  club_id uuid not null references public.club (id) on delete cascade,
  user_id uuid not null references neon_auth."user" (id) on delete cascade,
  primary key (club_id, user_id)
);
create index if not exists club_staff_user_idx on public.club_staff (user_id);

create table if not exists public.reserve_group (
  id      uuid primary key default gen_random_uuid(),
  term_id uuid not null references public.term (id) on delete cascade,
  name    text not null check (char_length(name) between 1 and 200),
  unique (id, term_id),
  unique (term_id, name)
);

create table if not exists public.reserve_member (
  group_id      uuid not null,
  term_id       uuid not null,
  membership_id uuid not null references public.membership (id) on delete cascade,
  primary key (group_id, membership_id),
  foreign key (group_id, term_id) references public.reserve_group (id, term_id) on delete cascade
);

create table if not exists public.registration (
  id            uuid primary key default gen_random_uuid(),
  term_id       uuid not null references public.term (id) on delete cascade,
  membership_id uuid not null references public.membership (id) on delete cascade,
  status        text not null default 'draft' check (status in ('draft', 'submitted')),
  submitted_at  timestamptz,
  version       integer not null default 1,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (term_id, membership_id),
  unique (id, term_id)
);

-- Thu tu nguyen vong trong tung ngay; (registration_id, day_id, rank) co the hoan doi trong MOT giao dich (deferred).
create table if not exists public.preference (
  registration_id uuid not null,
  term_id         uuid not null,
  day_id          uuid not null,
  club_id         uuid not null,
  rank            smallint not null check (rank between 1 and 10),     -- tran 10 nguyen vong/buoi nhu kiosk
  primary key (registration_id, club_id),
  foreign key (registration_id, term_id) references public.registration (id, term_id) on delete cascade,
  foreign key (club_id, term_id, day_id) references public.club (id, term_id, day_id) on delete cascade,
  unique (registration_id, club_id, day_id, term_id),
  unique (registration_id, day_id, rank) deferrable initially deferred
);

-- Huy chuong: toi da 1 huy chuong/CLB, moi loai 1 lan/ngay; chi tren CLB co trong nguyen vong cua ngay do.
create table if not exists public.medal (
  registration_id uuid not null,
  term_id         uuid not null,
  day_id          uuid not null,
  club_id         uuid not null,
  medal           text not null check (medal in ('GOLD', 'SILVER', 'BRONZE')),
  is_default      boolean not null default true,
  primary key (registration_id, club_id),
  foreign key (registration_id, club_id, day_id, term_id)
    references public.preference (registration_id, club_id, day_id, term_id) on delete cascade,
  unique (registration_id, day_id, medal) deferrable initially deferred
);

-- ------------------------------------------------------------------ ham ho tro (SECURITY DEFINER)

create or replace function public.phase_rank(p text) returns integer
language sql immutable set search_path = ''
as $$
  select array_position(array['SETUP', 'PRECHECK', 'OPEN', 'CLOSED', 'DEMAND_REVIEW', 'ALLOCATED',
                              'PUBLISHED', 'APPEAL', 'MONITORING', 'ARCHIVED'], p) - 1
$$;

-- Nguoi dang dang nhap la admin (school_admin active cua org cua hoc ky, hoac platform admin)?
create or replace function public.term_admin(t uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.is_platform_admin() or exists (
    select 1 from public.term x
    where x.id = t and public.has_role(x.org_id, array['school_admin']))
$$;

-- Nguoi dang dang nhap co mot trong cac vai (active) o org cua hoc ky?
create or replace function public.term_has_role(t uuid, roles text[]) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.term x where x.id = t and public.has_role(x.org_id, roles))
$$;

-- Nguoi dang dang nhap doc duoc hoc ky? HS va phu huynh da xac minh chi tu OPEN; staff/homeroom luc nao cung duoc.
create or replace function public.term_readable(t uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.is_platform_admin() or exists (
    select 1 from public.term x
    where x.id = t and (
      public.has_role(x.org_id, array['school_admin', 'club_staff', 'homeroom'])
      or (public.phase_rank(x.phase) >= 2 and (
            public.has_role(x.org_id, array['student'])
            or exists (
              select 1 from public.guardian_link g
              join public.membership sm on sm.org_id = g.org_id and sm.user_id = g.student_user_id
                                        and sm.role = 'student' and sm.status = 'active'
              where g.parent_user_id = app.uid() and g.org_id = x.org_id and g.verified_at is not null))))
  )
$$;

-- Giai doan hien tai, CHI cho nguoi doc duoc hoc ky (khong thanh "oracle" cho nguoi la).
create or replace function public.term_phase(t uuid) returns text
language sql stable security definer set search_path = ''
as $$
  select x.phase from public.term x where x.id = t and public.term_readable(t)
$$;

create or replace function public.club_has_role(c uuid, roles text[]) returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.is_platform_admin() or exists (
    select 1 from public.club cl join public.term x on x.id = cl.term_id
    where cl.id = c and public.has_role(x.org_id, roles))
$$;

-- Nguoi dang dang nhap la club_staff (active) DUOC GAN cho CLB nay?
create or replace function public.is_club_staff(c uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.club_staff s
    join public.club cl on cl.id = s.club_id
    join public.term x on x.id = cl.term_id
    where s.club_id = c and s.user_id = app.uid() and public.has_role(x.org_id, array['club_staff']))
$$;

-- `u` co the duoc gan lam staff cua CLB `c` (club_staff active cua dung org)?
create or replace function public.can_be_staff(c uuid, u uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.club cl
    join public.term x on x.id = cl.term_id
    join public.membership m on m.org_id = x.org_id
    where cl.id = c and m.user_id = u and m.role = 'club_staff' and m.status = 'active')
$$;

-- membership `mid` la hoc sinh active cua CHINH nguoi dang dang nhap?
create or replace function public.my_student_membership(mid uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.membership m
                 where m.id = mid and m.user_id = app.uid() and m.role = 'student' and m.status = 'active')
$$;

-- ... va thuoc dung org cua hoc ky `t`.
create or replace function public.own_student_membership(t uuid, mid uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.membership m join public.term x on x.org_id = m.org_id
                 where x.id = t and m.id = mid and m.user_id = app.uid()
                   and m.role = 'student' and m.status = 'active')
$$;

create or replace function public.owns_registration(reg uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.registration r where r.id = reg and public.my_student_membership(r.membership_id))
$$;

-- Phu huynh DA XAC MINH cua hoc sinh (dang active) cua membership `mid`?
create or replace function public.guardian_of_membership(mid uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.membership sm
    join public.guardian_link g on g.student_user_id = sm.user_id and g.org_id = sm.org_id
    where sm.id = mid and sm.role = 'student' and sm.status = 'active'
      and g.parent_user_id = app.uid() and g.verified_at is not null)
$$;

create or replace function public.reg_guardian(reg uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.registration r where r.id = reg and public.guardian_of_membership(r.membership_id))
$$;

-- CLB cho phep chon (da duyet) va nguoi goi doc duoc hoc ky.
create or replace function public.club_selectable(c uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.club cl where cl.id = c and cl.approved and public.term_readable(cl.term_id))
$$;

-- CLB nhan huy chuong (khong phai Tu do).
create or replace function public.club_gets_medal(c uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.club cl where cl.id = c and cl.type <> 'FREE' and public.term_readable(cl.term_id))
$$;

-- thanh vien `m` la HOC SINH cua dung org cua hoc ky cua nhom du tru `g`?
create or replace function public.reserve_member_ok(g uuid, m uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.reserve_group rg
    join public.term x on x.id = rg.term_id
    join public.membership mm on mm.org_id = x.org_id
    where rg.id = g and mm.id = m and mm.role = 'student' and mm.status = 'active')
$$;

-- Ai duoc thay so dem cua CLB: admin, staff cua CLB, hoac thanh vien (CLB da duyet, tu OPEN).
create or replace function public.club_demand_visible(c uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.club cl
    where cl.id = c and (
      public.term_admin(cl.term_id)
      or public.is_club_staff(cl.id)
      or (cl.approved and public.phase_rank(public.term_phase(cl.term_id)) >= 2)))
$$;

-- ------------------------------------------------------------------ chuyen_giai_doan (cua duy nhat de doi term.phase)

-- Tra {ok, data, errors}: errors = [{code, params}] (cung ma va tham so voi web/src/lib/hoc_ky/giai_doan.ts).
create or replace function public.chuyen_giai_doan(p_term uuid, p_to text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  t        public.term%rowtype;
  v_status text;
  errs     jsonb := '[]'::jsonb;
  k        text;
  n_hs     integer;
  n_days   integer;
  n_clubs  integer;
  gio      integer;
  r        record;
  suc      numeric;
begin
  select * into t from public.term where id = p_term for update;
  if not found or not (public.is_platform_admin() or public.has_role(t.org_id, array['school_admin'])) then
    return jsonb_build_object('ok', false, 'data', null,
      'errors', jsonb_build_array(jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb)));
  end if;
  select status into v_status from public.organization where id = t.org_id;
  if v_status <> 'active' and not public.is_platform_admin() then
    return jsonb_build_object('ok', false, 'data', null,
      'errors', jsonb_build_array(jsonb_build_object('code', 'truong_chua_hoat_dong', 'params', '{}'::jsonb)));
  end if;

  if p_to is null or not exists (
      select 1 from (values ('SETUP', 'PRECHECK'), ('PRECHECK', 'OPEN'), ('PRECHECK', 'SETUP'), ('OPEN', 'CLOSED'),
                            ('CLOSED', 'DEMAND_REVIEW'), ('DEMAND_REVIEW', 'ALLOCATED'), ('ALLOCATED', 'PUBLISHED'),
                            ('PUBLISHED', 'APPEAL'), ('APPEAL', 'MONITORING'), ('MONITORING', 'ARCHIVED')) v (a, b)
      where v.a = t.phase and v.b = p_to) then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(
      jsonb_build_object('code', 'chuyen_khong_hop_le', 'params', jsonb_build_object('tu', t.phase, 'den', coalesce(p_to, '')))));
  end if;

  k := t.phase || '>' || p_to;
  gio := floor(extract(epoch from now() - t.phase_changed_at) / 3600)::integer;

  if k = 'SETUP>PRECHECK' then
    select count(*) into n_days from public.session_day where term_id = t.id;
    select count(*) into n_clubs from public.club where term_id = t.id;
    if n_days < 1 then errs := errs || jsonb_build_object('code', 'chua_co_ngay', 'params', '{}'::jsonb); end if;
    if n_clubs < 1 then errs := errs || jsonb_build_object('code', 'chua_co_clb', 'params', '{}'::jsonb); end if;

  elsif k = 'PRECHECK>OPEN' then
    select count(*) into n_hs from public.membership m
      where m.org_id = t.org_id and m.role = 'student' and m.status = 'active';
    for r in select d.id, d.label from public.session_day d where d.term_id = t.id order by d.label loop
      if not exists (select 1 from public.club c where c.day_id = r.id and c.type = 'FREE') then
        errs := errs || jsonb_build_object('code', 'ngay_thieu_clb_tu_do', 'params', jsonb_build_object('ngay', r.label));
      end if;
      if exists (select 1 from public.club c where c.day_id = r.id and c.type = 'FREE' and c.max_groups is null) then
        suc := null;                                         -- vo han
      else
        select coalesce(sum(case when c.type = 'FREE' then coalesce(c.room_capacity, 0) * c.max_groups
                                 else c.capacity end), 0) into suc
          from public.club c where c.day_id = r.id;
      end if;
      if suc is not null and suc < n_hs then
        errs := errs || jsonb_build_object('code', 'ngay_thieu_suc_chua',
          'params', jsonb_build_object('ngay', r.label, 'suc_chua', suc, 'can', n_hs));
      end if;
      -- CLB Tuyen chon: da duyet; thu thach hop le (W4 se thay bang bang challenge: tam thoi doc setup_answers).
      for k in select case when not c.approved then 'tuyen_chon_chua_duyet'
                           when not (coalesce(c.setup_answers ->> 'diem_san', '') ~ '^(10|[0-9])$'
                                     and coalesce(c.setup_answers ->> 'loai_thu_thach', '') in ('TRAC_NGHIEM', 'VIDEO', 'ANH'))
                                then 'tuyen_chon_thieu_thu_thach' end
               from public.club c where c.day_id = r.id and c.type = 'SELECTIVE' loop
        if k is not null then
          errs := errs || jsonb_build_object('code', k, 'params', jsonb_build_object('ngay', r.label));
        end if;
      end loop;
    end loop;

  elsif k = 'OPEN>CLOSED' then
    if gio < 120 then errs := errs || jsonb_build_object('code', 'cong_mo_chua_du_5_ngay', 'params', jsonb_build_object('gio', gio)); end if;
  elsif k = 'DEMAND_REVIEW>ALLOCATED' then
    if gio < 48 then errs := errs || jsonb_build_object('code', 'demand_review_chua_du_48_gio', 'params', jsonb_build_object('gio', gio)); end if;
  elsif k = 'ALLOCATED>PUBLISHED' then
    if t.allocation_done_at is null then errs := errs || jsonb_build_object('code', 'chua_co_lan_xep', 'params', '{}'::jsonb); end if;
  elsif k = 'APPEAL>MONITORING' then
    if gio < 72 then errs := errs || jsonb_build_object('code', 'khieu_nai_chua_du_3_ngay', 'params', jsonb_build_object('gio', gio)); end if;
  end if;

  if jsonb_array_length(errs) > 0 then
    return jsonb_build_object('ok', false, 'data', null, 'errors', errs);
  end if;

  update public.term set phase = p_to, phase_changed_at = now() where id = t.id;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after)
  values (t.org_id, app.uid(), 'chuyen_giai_doan', 'term', t.id,
          jsonb_build_object('phase', t.phase), jsonb_build_object('phase', p_to));
  return jsonb_build_object('ok', true, 'data', jsonb_build_object('phase', p_to, 'warnings', '[]'::jsonb), 'errors', '[]'::jsonb);
end $$;

-- ------------------------------------------------------------------ trigger bao ve (chi ap dung cho yeu cau tu API)

create or replace function public.guard_term_insert() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if current_user in ('anonymous', 'authenticated') then
    if new.phase <> 'SETUP' or new.allocation_done_at is not null then
      raise exception 'term: a new term starts at SETUP' using errcode = '42501';
    end if;
    -- copied_from phai la hoc ky CUNG truong (RLS an hoc ky cua truong khac nen khong tim thay -> tu choi)
    if new.copied_from is not null and not exists (
         select 1 from public.term o where o.id = new.copied_from and o.org_id = new.org_id) then
      raise exception 'term: copied_from must be a term of the same school' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

create or replace function public.guard_term_update() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if current_user in ('anonymous', 'authenticated') then
    if new.phase is distinct from old.phase or new.phase_changed_at is distinct from old.phase_changed_at then
      raise exception 'term: phase changes only through chuyen_giai_doan()' using errcode = '42501';
    end if;
    if new.id is distinct from old.id or new.org_id is distinct from old.org_id
       or new.copied_from is distinct from old.copied_from or new.allocation_done_at is distinct from old.allocation_done_at
       or new.created_at is distinct from old.created_at then
      raise exception 'term: id, org_id, copied_from and allocation_done_at are immutable' using errcode = '42501';
    end if;
    if public.phase_rank(old.phase) >= 2 and new.engine_config is distinct from old.engine_config then
      raise exception 'term: engine_config is locked from OPEN' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

-- Cot khoa khong doi qua API: gan cho moi bang con, truyen ten cot qua TG_ARGV.
create or replace function public.guard_immutable_keys() returns trigger
language plpgsql set search_path = ''
as $$
declare k text;
begin
  if current_user in ('anonymous', 'authenticated') then
    foreach k in array tg_argv loop
      if to_jsonb(new) -> k is distinct from to_jsonb(old) -> k then
        raise exception '%: column % is immutable', tg_table_name, k using errcode = '42501';
      end if;
    end loop;
  end if;
  return new;
end $$;

-- CLB: duyet SELECTIVE chi admin; loai khoa tu OPEN; capacity/max_groups chi tang trong DEMAND_REVIEW; ngoai SETUP|PRECHECK
-- chi sua duoc mo ta va anh. `approved` cua FREE/LIMITED luon true (khong can duyet).
create or replace function public.guard_club() returns trigger
language plpgsql set search_path = ''
as $$
declare
  api   boolean := current_user in ('anonymous', 'authenticated');
  adm   boolean;
  ph    text;
  rk    integer;
  ok_keys text[];
begin
  if not api then
    if new.type <> 'SELECTIVE' then new.approved := true; end if;
    return new;
  end if;
  adm := public.term_admin(new.term_id);
  ph := public.term_phase(new.term_id);
  rk := public.phase_rank(ph);
  if ph is null then
    raise exception 'club: term not readable' using errcode = '42501';
  end if;

  if new.type <> 'SELECTIVE' then
    new.approved := true;
  elsif tg_op = 'INSERT' then
    if not adm then new.approved := false; end if;
  elsif old.type <> 'SELECTIVE' then
    if not adm then new.approved := false; end if;            -- doi sang Tuyen chon: phai duoc duyet lai
  elsif new.approved is distinct from old.approved and not adm then
    raise exception 'club: only an admin may approve a SELECTIVE club' using errcode = '42501';
  end if;

  if tg_op = 'UPDATE' then
    if new.id is distinct from old.id or new.term_id is distinct from old.term_id
       or new.created_by is distinct from old.created_by or new.created_at is distinct from old.created_at then
      raise exception 'club: id, term_id and created_by are immutable' using errcode = '42501';
    end if;
    if rk >= 2 and new.type is distinct from old.type then
      raise exception 'club: type is locked from OPEN' using errcode = '42501';
    end if;
    if rk >= 2 then
      ok_keys := case when ph = 'DEMAND_REVIEW'
                      then array['capacity', 'max_groups', 'description', 'photo_path']
                      else array['description', 'photo_path'] end;
      if (to_jsonb(new) - ok_keys) is distinct from (to_jsonb(old) - ok_keys) then
        raise exception 'club: in phase % only % may change', ph, array_to_string(ok_keys, ', ') using errcode = '42501';
      end if;
      if ph = 'DEMAND_REVIEW' then
        if new.capacity is distinct from old.capacity and (new.capacity is null or old.capacity is null or new.capacity < old.capacity) then
          raise exception 'club: capacity may only increase in DEMAND_REVIEW' using errcode = '42501';
        end if;
        if new.max_groups is distinct from old.max_groups and new.max_groups is not null
           and (old.max_groups is null or new.max_groups < old.max_groups) then
          raise exception 'club: max_groups may only increase in DEMAND_REVIEW' using errcode = '42501';
        end if;
      end if;
    end if;
  end if;
  return new;
end $$;

-- registration: version/submitted_at/updated_at do he thong dat.
create or replace function public.touch_registration() returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at := now();
  if tg_op = 'INSERT' then
    new.version := 1;
    new.submitted_at := case when new.status = 'submitted' then now() end;
  else
    new.version := old.version + 1;
    if new.status = 'submitted' then
      new.submitted_at := case when old.status = 'submitted' and old.submitted_at is not null then old.submitted_at else now() end;
    else
      new.submitted_at := null;
    end if;
  end if;
  return new;
end $$;

-- Nhat ky cho bang W3 (org suy tu term). Dung ham rieng, khong sua audit_row_change cua W2.
create or replace function public.audit_w3_change() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  r_old jsonb := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end;
  r_new jsonb := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end;
  r     jsonb := coalesce(r_new, r_old);
  v_org uuid;
begin
  if tg_table_name = 'term' then
    v_org := (r ->> 'org_id')::uuid;
  elsif tg_table_name = 'club_staff' then
    select x.org_id into v_org from public.club c join public.term x on x.id = c.term_id where c.id = (r ->> 'club_id')::uuid;
  else
    select x.org_id into v_org from public.term x where x.id = (r ->> 'term_id')::uuid;
  end if;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after)
  values (v_org, app.uid(), lower(tg_op), tg_table_name, nullif(r ->> 'id', '')::uuid, r_old, r_new);
  return null;
end $$;

drop trigger if exists term_guard_insert on public.term;
create trigger term_guard_insert before insert on public.term
  for each row execute function public.guard_term_insert();
drop trigger if exists term_guard_update on public.term;
create trigger term_guard_update before update on public.term
  for each row execute function public.guard_term_update();
drop trigger if exists session_day_immutable on public.session_day;
create trigger session_day_immutable before update on public.session_day
  for each row execute function public.guard_immutable_keys('id', 'term_id');
drop trigger if exists club_guard on public.club;
create trigger club_guard before insert or update on public.club
  for each row execute function public.guard_club();
drop trigger if exists reserve_group_immutable on public.reserve_group;
create trigger reserve_group_immutable before update on public.reserve_group
  for each row execute function public.guard_immutable_keys('id', 'term_id');
drop trigger if exists registration_immutable on public.registration;
create trigger registration_immutable before update on public.registration
  for each row execute function public.guard_immutable_keys('id', 'term_id', 'membership_id', 'created_at');
drop trigger if exists registration_touch on public.registration;
create trigger registration_touch before insert or update on public.registration
  for each row execute function public.touch_registration();

-- audit: dang ky (tu luu lien tuc) khong ghi nhat ky; phase do chuyen_giai_doan ghi dong rieng.
drop trigger if exists term_audit on public.term;
create trigger term_audit after insert or delete or update of name, opens_at, closes_at, engine_config, org_id, copied_from
  on public.term for each row execute function public.audit_w3_change();
drop trigger if exists session_day_audit on public.session_day;
create trigger session_day_audit after insert or update or delete on public.session_day
  for each row execute function public.audit_w3_change();
drop trigger if exists club_audit on public.club;
create trigger club_audit after insert or update or delete on public.club
  for each row execute function public.audit_w3_change();
drop trigger if exists club_staff_audit on public.club_staff;
create trigger club_staff_audit after insert or delete on public.club_staff
  for each row execute function public.audit_w3_change();
drop trigger if exists reserve_group_audit on public.reserve_group;
create trigger reserve_group_audit after insert or update or delete on public.reserve_group
  for each row execute function public.audit_w3_change();
drop trigger if exists reserve_member_audit on public.reserve_member;
create trigger reserve_member_audit after insert or delete on public.reserve_member
  for each row execute function public.audit_w3_change();

-- ------------------------------------------------------------------ view dem (chi so, khong co dong hoc sinh)

-- Chay voi quyen chu so huu (bo qua RLS cua bang goc) nhung loc bang club_demand_visible(). Dem phieu DA NOP.
create or replace view public.club_demand as
  select c.id as club_id,
         (select count(*) from public.preference p
            join public.registration r on r.id = p.registration_id and r.status = 'submitted'
          where p.club_id = c.id)::integer as chosen,
         c.capacity
  from public.club c
  where public.club_demand_visible(c.id);

-- ------------------------------------------------------------------ quyen cap bang

revoke all on public.term, public.session_day, public.club, public.club_staff, public.reserve_group,
  public.reserve_member, public.registration, public.preference, public.medal, public.club_demand
  from anonymous, authenticated;

grant select on public.term, public.session_day, public.club, public.club_staff, public.reserve_group,
  public.reserve_member, public.registration, public.preference, public.medal, public.club_demand to authenticated;
grant insert (org_id, name, opens_at, closes_at, engine_config, copied_from) on public.term to authenticated;
grant update (name, opens_at, closes_at, engine_config) on public.term to authenticated;   -- KHONG co phase
grant delete on public.term to authenticated;
grant insert, update, delete on public.session_day to authenticated;
grant insert (term_id, day_id, name, description, photo_path, type, capacity, room_capacity, min_members, max_groups,
              approved, setup_answers, created_by) on public.club to authenticated;
grant update (day_id, name, description, photo_path, type, capacity, room_capacity, min_members, max_groups,
              approved, setup_answers) on public.club to authenticated;
grant delete on public.club to authenticated;
grant insert, delete on public.club_staff to authenticated;
grant insert, update (name), delete on public.reserve_group to authenticated;
grant insert, delete on public.reserve_member to authenticated;
grant insert (term_id, membership_id, status), delete on public.registration to authenticated;
grant update (status) on public.registration to authenticated;
grant insert (registration_id, term_id, day_id, club_id, rank), delete on public.preference to authenticated;
grant update (rank) on public.preference to authenticated;
grant insert (registration_id, term_id, day_id, club_id, medal, is_default), delete on public.medal to authenticated;
grant update (medal, is_default) on public.medal to authenticated;

revoke all on function
  public.phase_rank(text), public.term_admin(uuid), public.term_has_role(uuid, text[]), public.term_readable(uuid),
  public.term_phase(uuid), public.club_has_role(uuid, text[]), public.is_club_staff(uuid), public.can_be_staff(uuid, uuid),
  public.my_student_membership(uuid), public.own_student_membership(uuid, uuid), public.owns_registration(uuid),
  public.guardian_of_membership(uuid), public.reg_guardian(uuid), public.club_selectable(uuid), public.club_gets_medal(uuid),
  public.reserve_member_ok(uuid, uuid), public.club_demand_visible(uuid), public.chuyen_giai_doan(uuid, text),
  public.guard_term_insert(), public.guard_term_update(), public.guard_immutable_keys(), public.guard_club(),
  public.touch_registration(), public.audit_w3_change()
  from public, anonymous, authenticated;
grant execute on function
  public.phase_rank(text), public.term_admin(uuid), public.term_has_role(uuid, text[]), public.term_readable(uuid),
  public.term_phase(uuid), public.club_has_role(uuid, text[]), public.is_club_staff(uuid), public.can_be_staff(uuid, uuid),
  public.my_student_membership(uuid), public.own_student_membership(uuid, uuid), public.owns_registration(uuid),
  public.guardian_of_membership(uuid), public.reg_guardian(uuid), public.club_selectable(uuid), public.club_gets_medal(uuid),
  public.reserve_member_ok(uuid, uuid), public.club_demand_visible(uuid), public.chuyen_giai_doan(uuid, text)
  to authenticated, service_role;

-- ------------------------------------------------------------------ RLS

alter table public.term         enable row level security;
alter table public.session_day  enable row level security;
alter table public.club         enable row level security;
alter table public.club_staff   enable row level security;
alter table public.reserve_group enable row level security;
alter table public.reserve_member enable row level security;
alter table public.registration enable row level security;
alter table public.preference   enable row level security;
alter table public.medal        enable row level security;

-- term
drop policy if exists term_select on public.term;
create policy term_select on public.term for select to authenticated using (public.term_readable(id));
drop policy if exists term_insert on public.term;
create policy term_insert on public.term for insert to authenticated
  with check (public.has_role(org_id, array['school_admin']) or public.is_platform_admin());
drop policy if exists term_update on public.term;
create policy term_update on public.term for update to authenticated
  using (public.term_admin(id)) with check (public.term_admin(id));
drop policy if exists term_delete on public.term;
create policy term_delete on public.term for delete to authenticated
  using (public.term_admin(id) and phase = 'SETUP');

-- session_day
drop policy if exists session_day_select on public.session_day;
create policy session_day_select on public.session_day for select to authenticated
  using (public.term_readable(term_id));
drop policy if exists session_day_insert on public.session_day;
create policy session_day_insert on public.session_day for insert to authenticated
  with check (public.term_admin(term_id) and public.term_phase(term_id) in ('SETUP', 'PRECHECK'));
drop policy if exists session_day_update on public.session_day;
create policy session_day_update on public.session_day for update to authenticated
  using (public.term_admin(term_id) and public.term_phase(term_id) in ('SETUP', 'PRECHECK'))
  with check (public.term_admin(term_id) and public.term_phase(term_id) in ('SETUP', 'PRECHECK'));
drop policy if exists session_day_delete on public.session_day;
create policy session_day_delete on public.session_day for delete to authenticated
  using (public.term_admin(term_id) and public.term_phase(term_id) in ('SETUP', 'PRECHECK'));

-- club
drop policy if exists club_select on public.club;
create policy club_select on public.club for select to authenticated
  using (public.term_admin(term_id) or public.is_club_staff(id)
         or (approved and public.term_readable(term_id) and public.phase_rank(public.term_phase(term_id)) >= 2));
drop policy if exists club_insert on public.club;
create policy club_insert on public.club for insert to authenticated
  with check (public.term_admin(term_id) and public.term_phase(term_id) in ('SETUP', 'PRECHECK')
              and created_by = app.uid());
drop policy if exists club_update on public.club;
create policy club_update on public.club for update to authenticated
  using (public.term_admin(term_id) or public.is_club_staff(id))
  with check (public.term_admin(term_id) or public.is_club_staff(id));
drop policy if exists club_delete on public.club;
create policy club_delete on public.club for delete to authenticated
  using (public.term_admin(term_id) and public.term_phase(term_id) in ('SETUP', 'PRECHECK'));

-- club_staff
drop policy if exists club_staff_select on public.club_staff;
create policy club_staff_select on public.club_staff for select to authenticated
  using (user_id = app.uid() or public.club_has_role(club_id, array['school_admin']));
drop policy if exists club_staff_insert on public.club_staff;
create policy club_staff_insert on public.club_staff for insert to authenticated
  with check (public.club_has_role(club_id, array['school_admin']) and public.can_be_staff(club_id, user_id));
drop policy if exists club_staff_delete on public.club_staff;
create policy club_staff_delete on public.club_staff for delete to authenticated
  using (public.club_has_role(club_id, array['school_admin']));

-- reserve_group (ghi den het DEMAND_REVIEW) / reserve_member (chi admin)
drop policy if exists reserve_group_select on public.reserve_group;
create policy reserve_group_select on public.reserve_group for select to authenticated
  using (public.term_admin(term_id) or public.term_has_role(term_id, array['club_staff']));
drop policy if exists reserve_group_insert on public.reserve_group;
create policy reserve_group_insert on public.reserve_group for insert to authenticated
  with check (public.term_admin(term_id) and public.phase_rank(public.term_phase(term_id)) <= 4);
drop policy if exists reserve_group_update on public.reserve_group;
create policy reserve_group_update on public.reserve_group for update to authenticated
  using (public.term_admin(term_id) and public.phase_rank(public.term_phase(term_id)) <= 4)
  with check (public.term_admin(term_id) and public.phase_rank(public.term_phase(term_id)) <= 4);
drop policy if exists reserve_group_delete on public.reserve_group;
create policy reserve_group_delete on public.reserve_group for delete to authenticated
  using (public.term_admin(term_id) and public.phase_rank(public.term_phase(term_id)) <= 4);
drop policy if exists reserve_member_select on public.reserve_member;
create policy reserve_member_select on public.reserve_member for select to authenticated
  using (public.term_admin(term_id));
drop policy if exists reserve_member_insert on public.reserve_member;
create policy reserve_member_insert on public.reserve_member for insert to authenticated
  with check (public.term_admin(term_id) and public.phase_rank(public.term_phase(term_id)) <= 4
              and public.reserve_member_ok(group_id, membership_id));
drop policy if exists reserve_member_delete on public.reserve_member;
create policy reserve_member_delete on public.reserve_member for delete to authenticated
  using (public.term_admin(term_id) and public.phase_rank(public.term_phase(term_id)) <= 4);

-- registration: HS chi ghi CUA MINH va chi khi OPEN; admin / phu huynh da xac minh chi doc; staff khong doc.
drop policy if exists registration_select on public.registration;
create policy registration_select on public.registration for select to authenticated
  using (public.my_student_membership(membership_id) or public.term_admin(term_id)
         or public.guardian_of_membership(membership_id));
drop policy if exists registration_insert on public.registration;
create policy registration_insert on public.registration for insert to authenticated
  with check (public.own_student_membership(term_id, membership_id) and public.term_phase(term_id) = 'OPEN');
drop policy if exists registration_update on public.registration;
create policy registration_update on public.registration for update to authenticated
  using (public.my_student_membership(membership_id) and public.term_phase(term_id) = 'OPEN')
  with check (public.my_student_membership(membership_id) and public.term_phase(term_id) = 'OPEN');
drop policy if exists registration_delete on public.registration;
create policy registration_delete on public.registration for delete to authenticated
  using (public.my_student_membership(membership_id) and public.term_phase(term_id) = 'OPEN' and status = 'draft');

-- preference
drop policy if exists preference_select on public.preference;
create policy preference_select on public.preference for select to authenticated
  using (public.owns_registration(registration_id) or public.term_admin(term_id) or public.reg_guardian(registration_id));
drop policy if exists preference_insert on public.preference;
create policy preference_insert on public.preference for insert to authenticated
  with check (public.owns_registration(registration_id) and public.term_phase(term_id) = 'OPEN'
              and public.club_selectable(club_id));
drop policy if exists preference_update on public.preference;
create policy preference_update on public.preference for update to authenticated
  using (public.owns_registration(registration_id) and public.term_phase(term_id) = 'OPEN')
  with check (public.owns_registration(registration_id) and public.term_phase(term_id) = 'OPEN');
drop policy if exists preference_delete on public.preference;
create policy preference_delete on public.preference for delete to authenticated
  using (public.owns_registration(registration_id) and public.term_phase(term_id) = 'OPEN');

-- medal
drop policy if exists medal_select on public.medal;
create policy medal_select on public.medal for select to authenticated
  using (public.owns_registration(registration_id) or public.term_admin(term_id) or public.reg_guardian(registration_id));
drop policy if exists medal_insert on public.medal;
create policy medal_insert on public.medal for insert to authenticated
  with check (public.owns_registration(registration_id) and public.term_phase(term_id) = 'OPEN'
              and public.club_gets_medal(club_id));
drop policy if exists medal_update on public.medal;
create policy medal_update on public.medal for update to authenticated
  using (public.owns_registration(registration_id) and public.term_phase(term_id) = 'OPEN')
  with check (public.owns_registration(registration_id) and public.term_phase(term_id) = 'OPEN');
drop policy if exists medal_delete on public.medal;
create policy medal_delete on public.medal for delete to authenticated
  using (public.owns_registration(registration_id) and public.term_phase(term_id) = 'OPEN');
