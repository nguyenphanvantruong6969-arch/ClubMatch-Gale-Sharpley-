-- W3 L3: (1) kiem_tra_chuyen = ban chay thu cua chuyen_giai_doan (man hinh PRECHECK hien loi bang loi, khong doi gi);
-- chuyen_giai_doan goi lai DUNG ham do nen khong the lech. (2) sao_chep_hoc_ky: sao chep CLB, buoi, nhan su, ten nhom du tru
-- cua mot hoc ky; KHONG sao chep bat ky du lieu hoc sinh nao. (3) opens_at/closes_at khoa tu CLOSED.
-- Chay lai nhieu lan an toan (create or replace). Can migration W3 L2.

-- ------------------------------------------------------------------ kiem_tra_chuyen (khong ghi)
-- Tra {ok, data:{warnings}, errors:[{code, params}]} (cung ma/tham so voi web/src/lib/hoc_ky/giai_doan.ts).
-- Sau khi qua kiem tra quyen + bang chuyen, moi dieu kien tinh tren DU LIEU HIEN TAI. Luu y so voi TypeScript:
-- "can" cua ngay_thieu_suc_chua = SO HOC SINH ACTIVE CUA TRUONG (moi ngay deu can du cho tat ca), khong phai so HS "co hoat dong"
-- tung ngay; man hinh ghi ro dieu nay. Canh bao free_du_bao_vuot_phong (tu ky 2) CHUA co ban SQL: chua co du lieu nhu cau ky truoc.
create or replace function public.kiem_tra_chuyen(p_term uuid, p_to text) returns jsonb
language plpgsql stable security definer set search_path = ''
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
  select * into t from public.term where id = p_term;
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
  return jsonb_build_object('ok', true, 'data', jsonb_build_object('phase', p_to, 'warnings', '[]'::jsonb), 'errors', '[]'::jsonb);
end $$;

-- ------------------------------------------------------------------ chuyen_giai_doan: khoa dong, kiem tra bang ham tren, doi pha, ghi nhat ky
create or replace function public.chuyen_giai_doan(p_term uuid, p_to text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  t public.term%rowtype;
  r jsonb;
begin
  select * into t from public.term where id = p_term for update;     -- khoa: hai nguoi bam cung luc khong chuyen hai lan
  r := public.kiem_tra_chuyen(p_term, p_to);
  if not (r ->> 'ok')::boolean then
    return r;
  end if;
  update public.term set phase = p_to, phase_changed_at = now() where id = t.id;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after)
  values (t.org_id, app.uid(), 'chuyen_giai_doan', 'term', t.id,
          jsonb_build_object('phase', t.phase), jsonb_build_object('phase', p_to));
  return r;
end $$;

-- ------------------------------------------------------------------ opens_at / closes_at: sua duoc den het OPEN, khoa tu CLOSED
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
    if public.phase_rank(old.phase) >= 3 and (new.opens_at is distinct from old.opens_at or new.closes_at is distinct from old.closes_at) then
      raise exception 'term: opens_at and closes_at are locked from CLOSED' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

-- ------------------------------------------------------------------ sao_chep_hoc_ky
-- Hoc ky moi (SETUP, copied_from = nguon) cung truong voi: buoi, CLB, nhan su duoc gan (neu van la club_staff active), ten nhom du tru,
-- engine_config. KHONG sao chep: dang ky, nguyen vong, huy chuong, thanh vien nhom du tru, diem, ket qua, moc xep, han dang ky.
-- CLB Tuyen chon phai duoc duyet lai (approved = false); CLB khac approved = true (nhu trigger).
create or replace function public.sao_chep_hoc_ky(p_src uuid, p_name text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  s        public.term%rowtype;
  v_new    uuid;
  v_name   text := btrim(coalesce(p_name, ''));
  n_days   integer;
  n_clubs  integer;
  n_staff  integer;
  n_groups integer;
begin
  select * into s from public.term where id = p_src;
  if not found or not (public.is_platform_admin() or public.has_role(s.org_id, array['school_admin'])) then
    return jsonb_build_object('ok', false, 'data', null,
      'errors', jsonb_build_array(jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb)));
  end if;
  if char_length(v_name) < 1 or char_length(v_name) > 200 then
    return jsonb_build_object('ok', false, 'data', null,
      'errors', jsonb_build_array(jsonb_build_object('code', 'ten_hoc_ky_sai', 'params', '{}'::jsonb)));
  end if;
  if exists (select 1 from public.term where org_id = s.org_id and name = v_name) then
    return jsonb_build_object('ok', false, 'data', null,
      'errors', jsonb_build_array(jsonb_build_object('code', 'ten_hoc_ky_da_co', 'params', '{}'::jsonb)));
  end if;

  insert into public.term (org_id, name, engine_config, copied_from)
  values (s.org_id, v_name, s.engine_config, s.id) returning id into v_new;

  create temporary table if not exists pg_temp.w3_day_map (old_id uuid, new_id uuid) on commit drop;
  create temporary table if not exists pg_temp.w3_club_map (old_id uuid, new_id uuid) on commit drop;
  delete from pg_temp.w3_day_map;
  delete from pg_temp.w3_club_map;

  insert into pg_temp.w3_day_map (old_id, new_id)
    select d.id, gen_random_uuid() from public.session_day d where d.term_id = s.id;
  insert into public.session_day (id, term_id, label, weekday)
    select m.new_id, v_new, d.label, d.weekday
    from public.session_day d join pg_temp.w3_day_map m on m.old_id = d.id;
  get diagnostics n_days = row_count;

  insert into pg_temp.w3_club_map (old_id, new_id) select c.id, gen_random_uuid() from public.club c where c.term_id = s.id;
  insert into public.club (id, term_id, day_id, name, description, photo_path, type, capacity, room_capacity, min_members,
                           max_groups, approved, setup_answers, created_by)
    select cm.new_id, v_new, dm.new_id, c.name, c.description, c.photo_path, c.type, c.capacity, c.room_capacity, c.min_members,
           c.max_groups, c.type <> 'SELECTIVE', c.setup_answers, app.uid()
    from public.club c
    join pg_temp.w3_club_map cm on cm.old_id = c.id
    join pg_temp.w3_day_map dm on dm.old_id = c.day_id;
  get diagnostics n_clubs = row_count;

  insert into public.club_staff (club_id, user_id)
    select cm.new_id, cs.user_id
    from public.club_staff cs join pg_temp.w3_club_map cm on cm.old_id = cs.club_id
    where public.can_be_staff(cm.new_id, cs.user_id);
  get diagnostics n_staff = row_count;

  insert into public.reserve_group (term_id, name) select v_new, g.name from public.reserve_group g where g.term_id = s.id;
  get diagnostics n_groups = row_count;

  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after)
  values (s.org_id, app.uid(), 'sao_chep_hoc_ky', 'term', v_new, jsonb_build_object('copied_from', s.id),
          jsonb_build_object('days', n_days, 'clubs', n_clubs, 'staff', n_staff, 'reserve_groups', n_groups));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb,
    'data', jsonb_build_object('term_id', v_new, 'days', n_days, 'clubs', n_clubs, 'staff', n_staff, 'reserve_groups', n_groups));
end $$;

revoke all on function public.kiem_tra_chuyen(uuid, text), public.sao_chep_hoc_ky(uuid, text),
  public.chuyen_giai_doan(uuid, text), public.guard_term_update() from public, anonymous, authenticated;
grant execute on function public.kiem_tra_chuyen(uuid, text), public.sao_chep_hoc_ky(uuid, text),
  public.chuyen_giai_doan(uuid, text) to authenticated, service_role;
