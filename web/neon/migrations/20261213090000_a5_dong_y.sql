-- A5: man dong y (dieu khoan + quyen rieng tu cho moi nguoi) va thoa thuan du lieu cua truong.
-- Idempotent (create or replace / drop if exists). Can cac migration W2, W3 L3.
--
--  * consent.kind them 'school_data': ban ghi truong da ky thoa thuan du lieu (Nghi dinh 13/2023). Nguoi dung KHONG tu them
--    duoc dong nay (policy consent_insert van chi cho tos/privacy/parent); chi qua ham ky_thoa_thuan_du_lieu().
--  * ky_thoa_thuan_du_lieu(org, phien_ban, ten, chuc_vu): school_admin active cua truong (hoac platform admin) ghi nhan truong
--    da ky ban thoa thuan `phien_ban`. Dat organization.data_consent_signed_at (cot nay admin khong sua thang duoc, trigger W2),
--    them consent kind='school_data', ghi audit_log kem ten va chuc vu nguoi ky. Tra {ok, data, errors}.
--  * kiem_tra_chuyen: PRECHECK -> OPEN them loi `chua_ky_thoa_thuan_du_lieu` khi truong chua ghi nhan (cung ma voi giai_doan.ts).
--    Cac dieu kien khac giu nguyen tung chu (ban sao tu 20261210140000_w3_l3_giai_doan_sao_chep.sql).

alter table public.consent drop constraint if exists consent_kind_check;
alter table public.consent add constraint consent_kind_check check (kind in ('tos', 'privacy', 'parent', 'school_data'));

create or replace function public.ky_thoa_thuan_du_lieu(p_org uuid, p_phien_ban text, p_ten text, p_chuc_vu text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  v_luc timestamptz := now();
begin
  if v_uid is null or p_org is null
     or not (public.has_role(p_org, array['school_admin']) or public.is_platform_admin()) then
    return jsonb_build_object('ok', false, 'data', null,
      'errors', jsonb_build_array(jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb)));
  end if;
  if p_phien_ban is null or p_phien_ban !~ '^[A-Za-z0-9._-]{1,32}$'
     or char_length(btrim(coalesce(p_ten, ''))) not between 1 and 200
     or char_length(btrim(coalesce(p_chuc_vu, ''))) not between 1 and 200 then
    return jsonb_build_object('ok', false, 'data', null,
      'errors', jsonb_build_array(jsonb_build_object('code', 'du_lieu_sai', 'params', '{}'::jsonb)));
  end if;
  update public.organization set data_consent_signed_at = v_luc where id = p_org;
  insert into public.consent (user_id, org_id, kind, version, accepted_at)
  values (v_uid, p_org, 'school_data', p_phien_ban, v_luc);
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after)
  values (p_org, v_uid, 'ky_thoa_thuan_du_lieu', 'organization', p_org, null,
          jsonb_build_object('version', p_phien_ban, 'signer_name', btrim(p_ten), 'signer_title', btrim(p_chuc_vu)));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb,
    'data', jsonb_build_object('signed_at', v_luc, 'version', p_phien_ban));
end $$;

revoke all on function public.ky_thoa_thuan_du_lieu(uuid, text, text, text) from public, anonymous, authenticated;
grant execute on function public.ky_thoa_thuan_du_lieu(uuid, text, text, text) to authenticated, service_role;

-- ------------------------------------------------------------------ kiem_tra_chuyen (them dieu kien A5)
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
  v_chua_ky boolean := false;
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
  elsif k = 'ALLOCATED>PUBLISHED' then
    if t.allocation_done_at is null then errs := errs || jsonb_build_object('code', 'chua_co_lan_xep', 'params', '{}'::jsonb); end if;
  elsif k = 'APPEAL>MONITORING' then
    if gio < 72 then errs := errs || jsonb_build_object('code', 'khieu_nai_chua_du_3_ngay', 'params', jsonb_build_object('gio', gio)); end if;
  end if;

  if coalesce(v_chua_ky, false) then
    errs := errs || jsonb_build_object('code', 'chua_ky_thoa_thuan_du_lieu', 'params', '{}'::jsonb);
  end if;

  if jsonb_array_length(errs) > 0 then
    return jsonb_build_object('ok', false, 'data', null, 'errors', errs);
  end if;
  return jsonb_build_object('ok', true, 'data', jsonb_build_object('phase', p_to, 'warnings', '[]'::jsonb), 'errors', '[]'::jsonb);
end $$;
