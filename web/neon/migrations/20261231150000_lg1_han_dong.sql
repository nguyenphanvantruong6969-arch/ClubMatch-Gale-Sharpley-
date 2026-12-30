-- LG1: han dong dang ky (term.closes_at) duoc may chu thuc thi. Truoc: han chi de hien, phieu nop tre van duoc nhan.
-- Khong dat han (null) thi nhu cu. Chi them ham, thay hai ham va them policy RESTRICTIVE; khong dung du lieu.
create or replace function app.con_han_dang_ky(p_term uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  -- Chi tra loi cho nguoi cua truong do (BM2: khong lo du mot bit sang truong khac); nguoi ngoai nhan false.
  select coalesce((select t.closes_at is null or t.closes_at > now() from public.term t
                    where t.id = p_term and public.has_role(t.org_id, array['school_admin', 'student'])), false)
$$;
revoke all on function app.con_han_dang_ky(uuid) from public;
grant execute on function app.con_han_dang_ky(uuid) to authenticated, service_role;

create or replace function public.luu_dang_ky(p_term uuid, p_ngay jsonb, p_nop boolean) returns jsonb
language plpgsql set search_path = ''
as $$
declare
  v_uid   uuid := app.uid();
  v_org   uuid;
  v_mem   uuid;
  v_reg   uuid;
  v_phase text;
  d       jsonb;
  v_day   uuid;
  v_club  uuid;
  v_ids   jsonb;
  v_hc    jsonb;
  v_n     integer;
  v_rank  integer;
  v_k     text;
  v_nday  integer;
  v_thieu text;
  v_status text;
  v_moi   text := 'draft';
  v_ver   integer;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_dang_nhap', 'params', '{}'::jsonb)));
  end if;
  perform app.khoa_hoc_ky_chia_se(p_term);   -- GL5: chờ lần chuyển giai đoạn đang chạy rồi mới đọc giai đoạn
  select t.org_id, t.phase into v_org, v_phase from public.term t where t.id = p_term;
  if v_org is null then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_tim_thay', 'params', '{}'::jsonb)));
  end if;
  select m.id into v_mem from public.membership m
   where m.org_id = v_org and m.user_id = v_uid and m.role = 'student' and m.status = 'active';
  if v_mem is null then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_phai_hoc_sinh', 'params', '{}'::jsonb)));
  end if;
  if v_phase <> 'OPEN' then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'chua_mo_dang_ky', 'params', '{}'::jsonb)));
  end if;
  if not app.con_han_dang_ky(p_term) then   -- LG1
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'het_han_dang_ky', 'params', '{}'::jsonb)));
  end if;
  if p_ngay is null or jsonb_typeof(p_ngay) <> 'array' or jsonb_array_length(p_ngay) > 20 then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'du_lieu_sai', 'params', '{}'::jsonb)));
  end if;

  -- Khi NỘP (hoặc sửa một phiếu ĐÃ nộp): mỗi buổi của học kỳ phải có ít nhất một nguyện vọng, để phiếu đã nộp không bao giờ thiếu buổi.
  if p_nop or exists (select 1 from public.registration r where r.term_id = p_term and r.membership_id = v_mem and r.status = 'submitted') then
    select string_agg(sd.label, ', ' order by sd.label) into v_thieu
      from public.session_day sd
     where sd.term_id = p_term
       and not exists (select 1 from jsonb_array_elements(p_ngay) e
                        where e ->> 'day_id' = sd.id::text and jsonb_typeof(e -> 'clubs') = 'array' and jsonb_array_length(e -> 'clubs') > 0);
    if v_thieu is not null then
      return jsonb_build_object('ok', false, 'data', null,
        'errors', jsonb_build_array(jsonb_build_object('code', 'ngay_chua_chon', 'params', jsonb_build_object('ngay', v_thieu))));
    end if;
  end if;

  if p_nop then v_moi := 'submitted'; end if;

  begin
    insert into public.registration (term_id, membership_id, status)
    values (p_term, v_mem, v_moi)
    on conflict (term_id, membership_id) do update
      set status = case when p_nop then excluded.status else public.registration.status end
    returning id, status, version into v_reg, v_status, v_ver;

    delete from public.preference where registration_id = v_reg;   -- huy chương đi theo (cascade)

    for d in select * from jsonb_array_elements(p_ngay) loop
      v_day := (d ->> 'day_id')::uuid;
      v_ids := coalesce(d -> 'clubs', '[]'::jsonb);
      v_hc  := coalesce(d -> 'medals', '{}'::jsonb);
      if jsonb_typeof(v_ids) <> 'array' or jsonb_typeof(v_hc) <> 'object' or jsonb_array_length(v_ids) > 10 then
        raise exception 'du_lieu_sai' using errcode = '22023';
      end if;
      v_rank := 0;
      for v_club in select (x #>> '{}')::uuid from jsonb_array_elements(v_ids) x loop
        v_rank := v_rank + 1;
        insert into public.preference (registration_id, term_id, day_id, club_id, rank) values (v_reg, p_term, v_day, v_club, v_rank);
      end loop;
      for v_k in select jsonb_object_keys(v_hc) loop
        insert into public.medal (registration_id, term_id, day_id, club_id, medal, is_default)
        values (v_reg, p_term, v_day, v_k::uuid, v_hc ->> v_k, coalesce((d ->> 'is_default')::boolean, false));
      end loop;
    end loop;
    set constraints all immediate;   -- unique hạng / huy chương là deferred: kiểm ngay để lỗi nằm TRONG khối bắt lỗi này
  exception
    when insufficient_privilege or check_violation then
      return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb)));
    when unique_violation or foreign_key_violation or invalid_text_representation or invalid_parameter_value or not_null_violation then
      return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'du_lieu_sai', 'params', '{}'::jsonb)));
  end;

  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb,
    'data', jsonb_build_object('registration_id', v_reg, 'status', v_status, 'version', v_ver));
end $$;

CREATE OR REPLACE FUNCTION public.kiem_tra_chuyen(p_term uuid, p_to text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  v_chua_ky boolean := false;
begin
  select * into t from public.term where id = p_term;
  if not found or not (app.pa_mo_khoa(t.org_id) or public.has_role(t.org_id, array['school_admin'])) then
    return jsonb_build_object('ok', false, 'data', null,
      'errors', jsonb_build_array(jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb)));
  end if;
  select status into v_status from public.organization where id = t.org_id;
  if v_status <> 'active' and not app.pa_mo_khoa(t.org_id) then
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
    -- A5: truong phai ghi nhan da ky thoa thuan du lieu truoc khi mo cong cho hoc sinh (loi dat CUOI danh sach).
    select o.data_consent_signed_at is null into v_chua_ky from public.organization o where o.id = t.org_id;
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
    -- DR1: ALLOCATED khoa nhom du tru va chi tieu, khong quay lai duoc. So em duoc giu cho VA da nop phieu chon CLB do
    -- khong duoc vuot chi tieu, neu khong dong co dung o moi lan xep. CLB Tuyen chon dem ca em chua co diem.
    for r in select c.name, c.capacity, count(distinct m.id) as n
               from public.reserve_group g
               join public.club c on c.id = g.club_id and c.type <> 'FREE'
               join public.reserve_member rm on rm.group_id = g.id
               join public.membership m on m.id = rm.membership_id and m.role = 'student' and m.status = 'active'
              where g.term_id = t.id
                and exists (select 1 from public.preference p
                              join public.registration rg on rg.id = p.registration_id and rg.status = 'submitted'
                             where p.club_id = c.id and rg.membership_id = m.id)
              group by c.id, c.name, c.capacity
             having count(distinct m.id) > c.capacity
              order by c.name loop
      errs := errs || jsonb_build_object('code', 'giu_cho_vuot_cho',
        'params', jsonb_build_object('clb', r.name, 'n', r.n, 'suc_chua', r.capacity));
    end loop;
    -- het DR1
  elsif k = 'ALLOCATED>PUBLISHED' then
    if t.allocation_done_at is null then errs := errs || jsonb_build_object('code', 'chua_co_lan_xep', 'params', '{}'::jsonb); end if;
  elsif k = 'APPEAL>MONITORING' then
    if gio < 72 then errs := errs || jsonb_build_object('code', 'khieu_nai_chua_du_3_ngay', 'params', jsonb_build_object('gio', gio)); end if;
  end if;

  -- LG1: cong phai mo it nhat 120 gio moi dong duoc, nen han dong (neu dat) khong duoc som hon.
  -- (khong dung `k`: vong lap CLB Tuyen chon o tren muon lai bien do)
  if t.phase = 'PRECHECK' and p_to = 'OPEN' and t.closes_at is not null and t.closes_at < now() + interval '120 hours' then
    errs := errs || jsonb_build_object('code', 'han_dong_qua_gan', 'params', '{}'::jsonb);
  end if;

  if coalesce(v_chua_ky, false) then
    errs := errs || jsonb_build_object('code', 'chua_ky_thoa_thuan_du_lieu', 'params', '{}'::jsonb);
  end if;

  if jsonb_array_length(errs) > 0 then
    return jsonb_build_object('ok', false, 'data', null, 'errors', errs);
  end if;
  return jsonb_build_object('ok', true, 'data', jsonb_build_object('phase', p_to, 'warnings', '[]'::jsonb), 'errors', '[]'::jsonb);
end $function$;

create or replace function public.nhac_dang_ky(p_term uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_org   uuid;
  v_phase text;
  v_n     integer;
begin
  select org_id, phase into v_org, v_phase from public.term where id = p_term;
  if v_org is null or not (public.is_platform_admin() or public.has_role(v_org, array['school_admin'])) then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb)));
  end if;
  if v_phase <> 'OPEN' then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'chua_mo_dang_ky', 'params', '{}'::jsonb)));
  end if;
  if not app.con_han_dang_ky(p_term) then   -- LG1: qua han thi khong nhac nop nua
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'het_han_dang_ky', 'params', '{}'::jsonb)));
  end if;
  insert into public.notification (user_id, org_id, kind, payload)
  select m.user_id, v_org, 'nhac_dang_ky', jsonb_build_object('term_id', p_term)
    from public.membership m
   where m.org_id = v_org and m.role = 'student' and m.status = 'active'
     and not exists (select 1 from public.registration r where r.membership_id = m.id and r.term_id = p_term and r.status = 'submitted')
     and not exists (select 1 from public.notification n
                      where n.user_id = m.user_id and n.kind = 'nhac_dang_ky' and n.payload ->> 'term_id' = p_term::text
                        and n.created_at > now() - interval '24 hours');
  get diagnostics v_n = row_count;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after)
  values (v_org, app.uid(), 'nhac_dang_ky', 'term', p_term, null, jsonb_build_object('da_nhac', v_n));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('da_nhac', v_n));
end $$;

drop policy if exists lg1_han_registration_insert on public.registration;
create policy lg1_han_registration_insert on public.registration as restrictive for insert to authenticated
  with check (app.con_han_dang_ky(term_id));
drop policy if exists lg1_han_registration_update on public.registration;
create policy lg1_han_registration_update on public.registration as restrictive for update to authenticated
  using (app.con_han_dang_ky(term_id));
drop policy if exists lg1_han_registration_delete on public.registration;
create policy lg1_han_registration_delete on public.registration as restrictive for delete to authenticated
  using (app.con_han_dang_ky(term_id));
drop policy if exists lg1_han_preference_insert on public.preference;
create policy lg1_han_preference_insert on public.preference as restrictive for insert to authenticated
  with check (app.con_han_dang_ky(term_id));
drop policy if exists lg1_han_preference_update on public.preference;
create policy lg1_han_preference_update on public.preference as restrictive for update to authenticated
  using (app.con_han_dang_ky(term_id));
drop policy if exists lg1_han_preference_delete on public.preference;
create policy lg1_han_preference_delete on public.preference as restrictive for delete to authenticated
  using (app.con_han_dang_ky(term_id));
drop policy if exists lg1_han_medal_insert on public.medal;
create policy lg1_han_medal_insert on public.medal as restrictive for insert to authenticated
  with check (app.con_han_dang_ky(term_id));
drop policy if exists lg1_han_medal_update on public.medal;
create policy lg1_han_medal_update on public.medal as restrictive for update to authenticated
  using (app.con_han_dang_ky(term_id));
drop policy if exists lg1_han_medal_delete on public.medal;
create policy lg1_han_medal_delete on public.medal as restrictive for delete to authenticated
  using (app.con_han_dang_ky(term_id));
