-- A7: dua thanh vien vao truong.
--  * organization.email_domain: ten mien email cua truong (vd. thpt-abc.edu.vn). Nguoi dung mot ma moi ma email
--    (da xac minh) cung ten mien thi vao thang, khong cho duyet. Khong nhan hop thu cong cong (gmail.com...).
--  * roster_entry: danh sach hoc sinh truong nhap tu CSV truoc khi cac em co tai khoan. Lan dau dang nhap bang email
--    (da xac minh) trung voi danh sach, hoc sinh vao thang truong voi lop va ma hoc sinh da nhap (ham tham_gia).
--    Chi doc/xoa qua API (admin truong | PA); them/sua chi qua ham nhap_danh_sach (mot giao dich, co che do xem truoc).
--  * tham_gia(ma): nguoi dang dang nhap nhan danh sach cho san (khong ma) hoac dung ma moi (invite).
--  * danh_sach_cho_duyet(org): admin xem ai dang cho duyet (kem email, vi email nam o neon_auth, API khong doc duoc).
--    Duyet/tu choi = admin PATCH membership pending -> active|left (policy va trigger W2 da cho phep).
-- Tat ca tra {ok, data, errors}.

alter table public.organization add column if not exists email_domain text;
alter table public.organization drop constraint if exists organization_email_domain_check;
alter table public.organization add constraint organization_email_domain_check check (
  email_domain is null or (
    char_length(email_domain) <= 253
    and email_domain ~ '^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$'
    and email_domain not in ('gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.com.vn', 'outlook.com', 'hotmail.com',
                             'live.com', 'msn.com', 'icloud.com', 'me.com', 'proton.me', 'protonmail.com',
                             'yandex.com', 'mail.ru', 'aol.com', 'gmx.com', 'zoho.com')));

create table if not exists public.roster_entry (
  id           uuid primary key default gen_random_uuid(),
  org_id       uuid not null references public.organization (id) on delete cascade,
  email        text not null check (email = lower(email) and char_length(email) between 3 and 254
                                    and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  full_name    text not null default '' check (char_length(full_name) <= 200),
  class_name   text check (class_name is null or char_length(class_name) between 1 and 64),
  student_code text check (student_code is null or student_code ~ '^[A-Za-z0-9._-]{1,64}$'),
  created_by   uuid references neon_auth."user" (id) on delete set null,
  created_at   timestamptz not null default now(),
  claimed_by   uuid references neon_auth."user" (id) on delete set null,
  claimed_at   timestamptz,
  unique (org_id, email)
);
create unique index if not exists roster_entry_code_uq on public.roster_entry (org_id, student_code)
  where student_code is not null;
create index if not exists roster_entry_email_idx on public.roster_entry (email);

revoke all on public.roster_entry from public, anonymous, authenticated;
grant select, delete on public.roster_entry to authenticated;
grant all on public.roster_entry to service_role;
alter table public.roster_entry enable row level security;
drop policy if exists roster_entry_select on public.roster_entry;
create policy roster_entry_select on public.roster_entry for select to authenticated
  using (public.has_role(org_id, array['school_admin']) or (select public.is_platform_admin()));
drop policy if exists roster_entry_delete on public.roster_entry;
create policy roster_entry_delete on public.roster_entry for delete to authenticated
  using (public.has_role(org_id, array['school_admin']) or (select public.is_platform_admin()));

-- ------------------------------------------------------------------ nhap danh sach
-- p_rows: [{email, full_name, class_name, student_code}, ...] (toi da 5000). Kiem tung dong; co loi o bat ky dong nao
-- thi KHONG ghi gi va tra ok=false kem danh sach loi theo dong (dong 1 = phan tu dau). p_chi_xem_truoc: chi kiem va dem.
-- Dong co email da co trong danh sach thi cap nhat ten/lop/ma; neu hoc sinh do da vao truong, lop va ma cua membership
-- cung duoc cap nhat theo.
create or replace function public.nhap_danh_sach(p_org uuid, p_rows jsonb, p_chi_xem_truoc boolean default false)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  r jsonb;
  i integer := 0;
  v_email text; v_ten text; v_lop text; v_ma text;
  loi jsonb := '[]'::jsonb;
  v_them integer := 0;
  v_sua integer := 0;
  thay_email text[] := '{}';
  thay_ma text[] := '{}';
  v_co boolean;
  tep_email text[];
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_dang_nhap', 'params', '{}'::jsonb)));
  end if;
  if not (public.has_role(p_org, array['school_admin']) or public.is_platform_admin()) then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb)));
  end if;
  if p_rows is null or jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) = 0 then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'danh_sach_trong', 'params', '{}'::jsonb)));
  end if;
  if jsonb_array_length(p_rows) > 5000 then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'danh_sach_qua_dai', 'params', jsonb_build_object('toi_da', 5000))));
  end if;

  -- Ma dang thuoc mot email cung co trong tep thi coi nhu duoc nha ra (cho phep hoan doi ma).
  select coalesce(array_agg(lower(btrim(coalesce(x ->> 'email', '')))), '{}') into tep_email
  from jsonb_array_elements(p_rows) x where jsonb_typeof(x) = 'object';
  for r in select value from jsonb_array_elements(p_rows) loop
    i := i + 1;
    if jsonb_typeof(r) <> 'object' then
      loi := loi || jsonb_build_object('code', 'dong_sai', 'params', jsonb_build_object('dong', i));
      continue;
    end if;
    v_email := lower(btrim(coalesce(r ->> 'email', '')));
    v_ten := btrim(coalesce(r ->> 'full_name', ''));
    v_lop := nullif(btrim(coalesce(r ->> 'class_name', '')), '');
    v_ma := nullif(btrim(coalesce(r ->> 'student_code', '')), '');
    if char_length(v_email) not between 3 and 254 or v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
      loi := loi || jsonb_build_object('code', 'email_sai', 'params', jsonb_build_object('dong', i));
      continue;
    end if;
    if char_length(v_ten) > 200 then
      loi := loi || jsonb_build_object('code', 'ten_qua_dai', 'params', jsonb_build_object('dong', i));
    end if;
    if v_lop is not null and char_length(v_lop) > 64 then
      loi := loi || jsonb_build_object('code', 'lop_sai', 'params', jsonb_build_object('dong', i));
    end if;
    if v_ma is not null and v_ma !~ '^[A-Za-z0-9._-]{1,64}$' then
      loi := loi || jsonb_build_object('code', 'ma_hoc_sinh_sai', 'params', jsonb_build_object('dong', i, 'ma', left(v_ma, 64)));
      v_ma := null;
    end if;
    if v_email = any (thay_email) then
      loi := loi || jsonb_build_object('code', 'trung_email_trong_tep', 'params', jsonb_build_object('dong', i));
    end if;
    thay_email := thay_email || v_email;
    if v_ma is not null then
      if v_ma = any (thay_ma) then
        loi := loi || jsonb_build_object('code', 'trung_ma_trong_tep', 'params', jsonb_build_object('dong', i, 'ma', v_ma));
      end if;
      thay_ma := thay_ma || v_ma;
      -- ma da thuoc mot email khac trong danh sach, hoac mot hoc sinh dang hoc khac
      if exists (select 1 from public.roster_entry e where e.org_id = p_org and e.student_code = v_ma
                 and e.email <> v_email and not (e.email = any (tep_email)))
         or exists (select 1 from public.membership m
                    left join neon_auth."user" u on u.id = m.user_id
                    where m.org_id = p_org and m.role = 'student' and m.status <> 'left' and m.student_code = v_ma
                      and lower(coalesce(u.email, '')) <> v_email
                      and not (lower(coalesce(u.email, '')) = any (tep_email))) then
        loi := loi || jsonb_build_object('code', 'ma_da_dung', 'params', jsonb_build_object('dong', i, 'ma', v_ma));
      end if;
    end if;
    select exists (select 1 from public.roster_entry e where e.org_id = p_org and e.email = v_email) into v_co;
    if v_co then v_sua := v_sua + 1; else v_them := v_them + 1; end if;
  end loop;

  if jsonb_array_length(loi) > 0 then
    return jsonb_build_object('ok', false, 'data', jsonb_build_object('them', v_them, 'cap_nhat', v_sua, 'loi_dong', loi),
                              'errors', jsonb_build_array(jsonb_build_object('code', 'danh_sach_co_loi', 'params', jsonb_build_object('n', jsonb_array_length(loi)))));
  end if;
  if p_chi_xem_truoc then
    return jsonb_build_object('ok', true, 'data', jsonb_build_object('them', v_them, 'cap_nhat', v_sua, 'loi_dong', '[]'::jsonb, 'xem_truoc', true), 'errors', '[]'::jsonb);
  end if;

  -- Ghi: nha ma cu truoc (hoan doi ma giua hai hoc sinh trong cung tep khong vuong rang buoc duy nhat).
  update public.roster_entry e set student_code = null
  where e.org_id = p_org and e.email in (select lower(btrim(x ->> 'email')) from jsonb_array_elements(p_rows) x);
  update public.membership m set student_code = null
  from neon_auth."user" u
  where u.id = m.user_id and m.org_id = p_org and m.role = 'student'
    and lower(u.email) in (select lower(btrim(x ->> 'email')) from jsonb_array_elements(p_rows) x);
  for r in select value from jsonb_array_elements(p_rows) loop
    v_email := lower(btrim(r ->> 'email'));
    v_ten := btrim(coalesce(r ->> 'full_name', ''));
    v_lop := nullif(btrim(coalesce(r ->> 'class_name', '')), '');
    v_ma := nullif(btrim(coalesce(r ->> 'student_code', '')), '');
    insert into public.roster_entry (org_id, email, full_name, class_name, student_code, created_by)
    values (p_org, v_email, v_ten, v_lop, v_ma, v_uid)
    on conflict (org_id, email) do update
      set full_name = excluded.full_name, class_name = excluded.class_name, student_code = excluded.student_code;
    update public.membership m set class_name = v_lop, student_code = v_ma
    from neon_auth."user" u
    where u.id = m.user_id and m.org_id = p_org and m.role = 'student' and m.status <> 'left' and lower(u.email) = v_email;
  end loop;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (p_org, v_uid, 'nhap_danh_sach', 'organization', p_org, jsonb_build_object('them', v_them, 'cap_nhat', v_sua));
  return jsonb_build_object('ok', true, 'data', jsonb_build_object('them', v_them, 'cap_nhat', v_sua, 'loi_dong', '[]'::jsonb, 'xem_truoc', false), 'errors', '[]'::jsonb);
end $$;

-- ------------------------------------------------------------------ tham gia
-- Mot hang membership cho (org, nguoi dung, vai). Da active: giu nguyen. pending/invited: nang len theo v_trang_thai.
-- left: chi khi dung ma moi thi quay lai 'pending' (truong duyet lai). Tra trang thai sau cung.
create or replace function public._a7_dat_thanh_vien(p_org uuid, p_uid uuid, p_vai text, p_trang_thai text,
                                                     p_lop text, p_ma text, p_tu_ma_moi boolean)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_cu text;
begin
  select m.status into v_cu from public.membership m where m.org_id = p_org and m.user_id = p_uid and m.role = p_vai for update;
  if v_cu is null then
    insert into public.membership (org_id, user_id, role, status, class_name, student_code)
    values (p_org, p_uid, p_vai, p_trang_thai, p_lop, p_ma);
    return p_trang_thai;
  end if;
  if v_cu = 'active' then
    return 'active';
  end if;
  if v_cu = 'left' then
    if not p_tu_ma_moi then return 'left'; end if;
    update public.membership set status = 'pending' where org_id = p_org and user_id = p_uid and role = p_vai;
    return 'pending';
  end if;
  update public.membership
     set status = case when p_trang_thai = 'active' then 'active' else 'pending' end,
         class_name = coalesce(p_lop, class_name), student_code = coalesce(p_ma, student_code)
   where org_id = p_org and user_id = p_uid and role = p_vai;
  return case when p_trang_thai = 'active' then 'active' else 'pending' end;
end $$;

create or replace function public.tham_gia(p_ma text default null) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  v_email text;
  v_xac_minh boolean;
  v_inv public.invite%rowtype;
  v_org public.organization%rowtype;
  e public.roster_entry%rowtype;
  v_tt text;
  v_vao jsonb := '[]'::jsonb;
  v_ma text := upper(btrim(coalesce(p_ma, '')));
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_dang_nhap', 'params', '{}'::jsonb)));
  end if;
  select lower(u.email), coalesce(u."emailVerified", false) into v_email, v_xac_minh from neon_auth."user" u where u.id = v_uid;

  if v_ma = '' then
    -- Khong ma: nhan moi dong danh sach cho san co cung email (chi khi email da xac minh).
    if v_email is null or not v_xac_minh then
      return jsonb_build_object('ok', true, 'data', jsonb_build_object('vao', v_vao), 'errors', '[]'::jsonb);
    end if;
    for e in select * from public.roster_entry r
             where r.email = v_email and r.claimed_by is null
               and exists (select 1 from public.organization o where o.id = r.org_id and o.status = 'active')
             for update loop
      begin
        v_tt := public._a7_dat_thanh_vien(e.org_id, v_uid, 'student', 'active', e.class_name, e.student_code, false);
      exception when unique_violation then
        v_tt := public._a7_dat_thanh_vien(e.org_id, v_uid, 'student', 'active', e.class_name, null, false);
      end;
      if v_tt = 'active' then
        update public.roster_entry set claimed_by = v_uid, claimed_at = now() where id = e.id;
      end if;
      v_vao := v_vao || jsonb_build_object('org', (select o.slug from public.organization o where o.id = e.org_id),
                                           'role', 'student', 'status', v_tt);
    end loop;
    return jsonb_build_object('ok', true, 'data', jsonb_build_object('vao', v_vao), 'errors', '[]'::jsonb);
  end if;

  if v_ma !~ '^[A-Z0-9]{10}$' then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'ma_moi_sai', 'params', '{}'::jsonb)));
  end if;
  select * into v_inv from public.invite i where i.code = v_ma for update;
  if not found then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'ma_moi_sai', 'params', '{}'::jsonb)));
  end if;
  if v_inv.expires_at is not null and v_inv.expires_at < now() then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'ma_moi_het_han', 'params', '{}'::jsonb)));
  end if;
  select * into v_org from public.organization o where o.id = v_inv.org_id;
  if v_org.status <> 'active' then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'truong_chua_hoat_dong', 'params', '{}'::jsonb)));
  end if;
  -- Da la thanh vien (active hoac dang cho) voi vai nay: khong tinh them luot.
  select m.status into v_tt from public.membership m where m.org_id = v_org.id and m.user_id = v_uid and m.role = v_inv.role;
  if v_tt in ('active', 'pending') then
    return jsonb_build_object('ok', true, 'data', jsonb_build_object('vao', jsonb_build_array(
      jsonb_build_object('org', v_org.slug, 'role', v_inv.role, 'status', v_tt))), 'errors', '[]'::jsonb);
  end if;
  if v_inv.used >= v_inv.max_uses then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'ma_moi_het_luot', 'params', '{}'::jsonb)));
  end if;

  if v_inv.role = 'student' and v_xac_minh and v_email is not null then
    select * into e from public.roster_entry r where r.org_id = v_org.id and r.email = v_email;
  end if;
  if v_inv.role = 'student' and e.id is not null then
    begin
      v_tt := public._a7_dat_thanh_vien(v_org.id, v_uid, 'student', 'active', e.class_name, e.student_code, true);
    exception when unique_violation then
      v_tt := public._a7_dat_thanh_vien(v_org.id, v_uid, 'student', 'active', e.class_name, null, true);
    end;
    if v_tt = 'active' then
      update public.roster_entry set claimed_by = v_uid, claimed_at = now() where id = e.id;
    end if;
  -- Ten mien truong chi tu duyet HOC SINH (KIEN_TRUC_WEB 7.2). Ma moi club_staff / homeroom / parent luon cho duyet:
  -- lo ma giao vien thi hoc sinh co email truong cung khong thanh giao vien.
  elsif v_inv.role = 'student' and v_xac_minh and v_org.email_domain is not null
        and v_email like ('%@' || v_org.email_domain) then
    v_tt := public._a7_dat_thanh_vien(v_org.id, v_uid, v_inv.role, 'active', null, null, true);
  else
    v_tt := public._a7_dat_thanh_vien(v_org.id, v_uid, v_inv.role, 'pending', null, null, true);
  end if;
  update public.invite set used = used + 1 where id = v_inv.id;
  return jsonb_build_object('ok', true, 'data', jsonb_build_object('vao', jsonb_build_array(
    jsonb_build_object('org', v_org.slug, 'role', v_inv.role, 'status', v_tt))), 'errors', '[]'::jsonb);
end $$;

-- ------------------------------------------------------------------ cho duyet
create or replace function public.danh_sach_cho_duyet(p_org uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not (public.has_role(p_org, array['school_admin']) or public.is_platform_admin()) then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb)));
  end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', coalesce((
    select jsonb_agg(jsonb_build_object('id', m.id, 'role', m.role, 'email', u.email,
                                        'name', coalesce(nullif(p.full_name, ''), u.name, ''), 'created_at', m.created_at)
                     order by m.created_at)
    from public.membership m
    join neon_auth."user" u on u.id = m.user_id
    left join public.profile p on p.user_id = m.user_id
    where m.org_id = p_org and m.status = 'pending'), '[]'::jsonb));
end $$;

revoke all on function public.nhap_danh_sach(uuid, jsonb, boolean), public.tham_gia(text),
  public.danh_sach_cho_duyet(uuid), public._a7_dat_thanh_vien(uuid, uuid, text, text, text, text, boolean)
  from public, anonymous, authenticated;
grant execute on function public.nhap_danh_sach(uuid, jsonb, boolean), public.tham_gia(text),
  public.danh_sach_cho_duyet(uuid) to authenticated, service_role;
