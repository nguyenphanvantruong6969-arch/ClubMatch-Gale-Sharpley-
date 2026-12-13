-- F2: sua danh tinh va truy cap (S1-S5, S12, B10-B12, I8, nit A7). Chi CREATE OR REPLACE / ALTER, khong sua migration cu.
--
--  S1/S2  public.lan_thu_that_bai (user_id, kind, window_start, fails): bo gioi han chung. Moi nguoi, moi loai ('ma_moi' cho
--         tham_gia, 'ma_phu_huynh' cho lien_ket_phu_huynh), moi gio: that bai >= 5 thi tra `qua_nhieu_lan_thu`. Ham chi TRA VE
--         (khong raise) nen dong that bai duoc giu lai. Dang chi doc (A6) thi khong ghi that bai (khong ghi duoc), van tra ma loi.
--         D5: ma sai / da dung / het han / da huy / hoc sinh da roi truong deu tra mot ma `ma_ph_khong_hop_le` (chong do ma);
--         chua dong y thi tra `can_dong_y` TRUOC khi tra cuu ma (khong lo ma co that hay khong).
--         Ma moi (invite): ma tao moi mac dinh het han sau 30 ngay (cot expires_at co DEFAULT); ma cu giu nguyen (null = khong het han);
--         chon "0 ngay" o giao dien van gui expires_at = null. KHONG doi do dai / dinh dang ma (hop dong W2) - xem "Needs Truong".
--  S3     tham_gia: ten mien so sanh CHINH XAC (split_part, mot dau @), khong con `like '%@' || domain`.
--  S4     organization.email_domain chi platform admin doi (guard_organization_update) + moi ten mien chi mot truong (unique mot phan).
--  S5     dang_ky_truong can neon_auth.user."emailVerified"; ds_don_dang_ky tra them email_xac_minh.
--  S12    bo_lien_ket_phu_huynh: bao ben con lai (notification 'phu_huynh_bo_lien_ket'), ghi rut dong y: consent.revoked_at (cot moi,
--         null mac dinh; trigger chi cho dat mot lan, moi cot khac bat bien) + audit_log 'rut_dong_y_phu_huynh'.
--  B10/B11 duyet_dang_ky_truong bat unique_violation khi tao truong -> `slug_da_dung`; dang_ky_truong tach theo ten rang buoc:
--         school_application_mot_don_cho_idx -> `da_co_don_cho`, con lai -> `slug_da_dung`.
--  B12    tao_ma_phu_huynh khoa dong membership cua hoc sinh truoc khi dem (toi da 5 ma duoc tuan tu hoa); unique_violation -> `thu_lai_sau`.
--  I8     duong dan: them ten rieng (cac trang cua ung dung), khong ket thuc bang '-' va khong chua '--'; ten truong / tinh / chuc vu /
--         ghi chu khong chua ky tu dieu khien, chieu rong bang khong, bidi (ghi chu cho phep xuong dong va tab).
--  A7     tham_gia: dong danh sach cho san chi khop khi claimed_by is null hoac chinh nguoi dung.
--
-- S10 (ghi chu cho A6): a0_chi_doc chi chan lenh den tu nguoi dung co JWT (app.uid() khong null). service_role / DATABASE_URL / migration
-- KHONG co JWT nen van ghi duoc khi dang chi doc - co chu dich (sao luu, khoi phuc, migration). tests/test_sua_f2_dinh_danh.py kiem ca hai chieu.

-- ------------------------------------------------------------------ consent: rut dong y
alter table public.consent add column if not exists revoked_at timestamptz;

create or replace function app.consent_chi_them() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if old.revoked_at is not null or new.revoked_at is null
     or (new.id, new.user_id, new.org_id, new.subject_user_id, new.kind, new.version, new.accepted_at, new.ip_hash)
        is distinct from (old.id, old.user_id, old.org_id, old.subject_user_id, old.kind, old.version, old.accepted_at, old.ip_hash) then
    raise exception 'consent: bang chung chi them; chi duoc dat revoked_at mot lan' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function app.consent_chi_them() from public;
drop trigger if exists consent_chi_them on public.consent;
create trigger consent_chi_them before update on public.consent for each row execute function app.consent_chi_them();

-- ------------------------------------------------------------------ bo gioi han that bai (S1/S2)
create table if not exists public.lan_thu_that_bai (
  user_id      uuid not null references neon_auth."user" (id) on delete cascade,
  kind         text not null check (kind in ('ma_moi', 'ma_phu_huynh')),
  window_start timestamptz not null,
  fails        integer not null default 0 check (fails >= 0),
  primary key (user_id, kind, window_start)
);
alter table public.lan_thu_that_bai enable row level security;   -- khong co policy: khong ai doc/ghi thang
revoke all on public.lan_thu_that_bai from public, anonymous, authenticated;
grant all on public.lan_thu_that_bai to service_role;
select app.gan_chan_chi_doc('public.lan_thu_that_bai');

create or replace function app.cua_so_gio() returns timestamptz
language sql stable set search_path = ''
as $$ select to_timestamp(floor(extract(epoch from now()) / 3600) * 3600) $$;
revoke all on function app.cua_so_gio() from public;

create or replace function app.bi_khoa_thu(p_uid uuid, p_kind text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce((select t.fails from public.lan_thu_that_bai t
                    where t.user_id = p_uid and t.kind = p_kind and t.window_start = app.cua_so_gio()), 0) >= 5
$$;

-- Tuan tu hoa theo (nguoi, loai): khoa tu van (giu den het giao dich, tuc la den khi dong that bai da ghi), nen N yeu cau
-- song song khong cung thay fails < 5.
create or replace function app.khoa_thu(p_uid uuid, p_kind text) returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(p_uid::text || ':' || p_kind, 0));
end $$;

create or replace function app.ghi_that_bai_thu(p_uid uuid, p_kind text) returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if p_uid is null or app.chi_doc_dang_bat() then return; end if;
  delete from public.lan_thu_that_bai where user_id = p_uid and window_start < now() - interval '1 day';
  insert into public.lan_thu_that_bai as t (user_id, kind, window_start, fails) values (p_uid, p_kind, app.cua_so_gio(), 1)
  on conflict (user_id, kind, window_start) do update set fails = t.fails + 1;
end $$;
-- Chi ham SECURITY DEFINER goi (chay bang quyen chu so huu); khong ai khac duoc goi, neu khong se tu gay khoa nguoi khac.
revoke all on function app.bi_khoa_thu(uuid, text), app.ghi_that_bai_thu(uuid, text), app.khoa_thu(uuid, text) from public, anonymous, authenticated;
grant execute on function app.bi_khoa_thu(uuid, text), app.ghi_that_bai_thu(uuid, text), app.khoa_thu(uuid, text) to service_role;

create or replace function app.loi_f2(p_code text, p_params jsonb default '{}'::jsonb) returns jsonb
language sql immutable set search_path = ''
as $$ select jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', p_code, 'params', p_params))) $$;
revoke all on function app.loi_f2(text, jsonb) from public;
grant execute on function app.loi_f2(text, jsonb) to authenticated, service_role;

-- Ma moi moi tao het han sau 30 ngay (ma cu giu nguyen).
alter table public.invite alter column expires_at set default (now() + interval '30 days');

-- ------------------------------------------------------------------ duong dan va ky tu la (I8)
create or replace function app.slug_danh_rieng(p_slug text) returns boolean
language sql immutable set search_path = ''
as $$ select p_slug = any (array['admin', 'api', 'super', 'clubmatch', 'demo', 'en', 'vi', 'www', 'app', 'help', 'support',
                                 'dang-nhap', 'dang-ky', 'dang-ky-truong', 'phu-huynh', 'thong-bao', 'tham-gia', 'dong-y',
                                 'a', 's', 't', 'join', 'parent', 'consent', 'contact', 'faq', 'privacy', 'terms', 'research',
                                 'register-school', 'sign-in', 'sign-out', 'notifications', 'how-it-works', 'robots', 'sitemap']) $$;

create or replace function app.slug_hop_le(p_slug text) returns boolean
language sql immutable set search_path = ''
as $$ select coalesce(p_slug ~ '^[a-z0-9][a-z0-9-]{1,62}$' and p_slug !~ '-$' and position('--' in p_slug) = 0
                      and not app.slug_danh_rieng(p_slug), false) $$;
revoke all on function app.slug_hop_le(text) from public;
grant execute on function app.slug_hop_le(text) to authenticated, service_role;

-- Ky tu dieu khien, khoang rong bang khong, bidi, dau gach mem... p_cho_xuong_dong: cho phep tab / xuong dong (ghi chu).
create or replace function app.ky_tu_la(p_text text, p_cho_xuong_dong boolean default false) returns boolean
language sql immutable set search_path = ''
as $$
  select coalesce(p_text ~ '[\u0001-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F­​-‏  ‪-‮⁠-⁤⁦-⁩﻿]'
                  or (not p_cho_xuong_dong and p_text ~ '[\u0009\u000A\u000D]'), false)
$$;
revoke all on function app.ky_tu_la(text, boolean) from public;
grant execute on function app.ky_tu_la(text, boolean) to authenticated, service_role;

-- ------------------------------------------------------------------ S4: ten mien email chi platform admin doi
create or replace function public.guard_organization_update() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if current_user in ('anonymous', 'authenticated') and not public.is_platform_admin() then
    if new.id is distinct from old.id or new.slug is distinct from old.slug
       or new.kind is distinct from old.kind or new.status is distinct from old.status
       or new.email_domain is distinct from old.email_domain
       or new.data_consent_signed_at is distinct from old.data_consent_signed_at then
      raise exception 'organization: only a platform admin may change id, slug, kind, status, email_domain or data_consent_signed_at'
        using errcode = '42501';
    end if;
  end if;
  -- I8: ten truong (moi nguoi sua duoc, ke ca admin truong) khong chua ky tu dieu khien / rong bang khong / bidi.
  if new.name is distinct from old.name and app.ky_tu_la(new.name) then
    raise exception 'organization: ten truong chua ky tu khong hop le' using errcode = '22023';
  end if;
  return new;
end $$;

-- Hai truong khong cung mot ten mien. Neu du lieu hien co da trung thi khong chen ngang migration: canh bao, de nguoi van hanh don roi tao chi muc.
do $$
begin
  if exists (select 1 from public.organization where email_domain is not null group by email_domain having count(*) > 1) then
    raise warning 'F2: co ten mien email dung chung giua nhieu truong; chua tao organization_email_domain_uq. Don trung roi chay lai migration.';
  else
    create unique index if not exists organization_email_domain_uq on public.organization (email_domain) where email_domain is not null;
  end if;
end $$;

-- ------------------------------------------------------------------ D7: dang ky truong
create or replace function public.dang_ky_truong(p_ten text, p_slug text, p_tinh text, p_chuc_vu text, p_so_hs integer,
                                                 p_ghi_chu text default '') returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  v_ten text := btrim(coalesce(p_ten, ''));
  v_slug text := lower(btrim(coalesce(p_slug, '')));
  v_tinh text := btrim(coalesce(p_tinh, ''));
  v_cv text := btrim(coalesce(p_chuc_vu, ''));
  v_gc text := btrim(coalesce(p_ghi_chu, ''));
  v_xm boolean;
  v_rb text;
  r public.school_application;
  pa record;
begin
  if v_uid is null then return app.loi_d7('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_d7('che_do_chi_doc'); end if;
  select coalesce(u."emailVerified", false) into v_xm from neon_auth."user" u where u.id = v_uid;
  if not coalesce(v_xm, false) then return app.loi_d7('email_chua_xac_minh'); end if;
  if char_length(v_ten) not between 3 and 200 or char_length(v_tinh) not between 2 and 80
     or char_length(v_cv) not between 2 and 80 or char_length(v_gc) > 1000
     or p_so_hs is null or p_so_hs not between 1 and 20000
     or app.ky_tu_la(v_ten) or app.ky_tu_la(v_tinh) or app.ky_tu_la(v_cv) or app.ky_tu_la(v_gc, true) then
    return app.loi_d7('du_lieu_sai');
  end if;
  if not app.slug_hop_le(v_slug) then return app.loi_d7('slug_sai'); end if;
  if exists (select 1 from public.school_application a where a.applicant_id = v_uid and a.trang_thai = 'cho') then
    return app.loi_d7('da_co_don_cho');
  end if;
  if (select count(*) from public.school_application a where a.applicant_id = v_uid
        and a.created_at > now() - interval '30 days') >= 3 then
    return app.loi_d7('qua_nhieu_don', jsonb_build_object('toi_da', 3));
  end if;
  if exists (select 1 from public.organization o where o.slug = v_slug)
     or exists (select 1 from public.school_application a where a.slug = v_slug and a.trang_thai = 'cho') then
    return app.loi_d7('slug_da_dung', jsonb_build_object('slug', v_slug));
  end if;
  begin
    insert into public.school_application (applicant_id, ten_truong, slug, tinh, chuc_vu, so_hoc_sinh, ghi_chu)
    values (v_uid, v_ten, v_slug, v_tinh, v_cv, p_so_hs, v_gc) returning * into r;
  exception when unique_violation then
    get stacked diagnostics v_rb = constraint_name;
    if v_rb = 'school_application_mot_don_cho_idx' then return app.loi_d7('da_co_don_cho'); end if;
    return app.loi_d7('slug_da_dung', jsonb_build_object('slug', v_slug));
  end;
  for pa in select p.user_id from public.platform_admin p loop
    insert into public.notification (user_id, org_id, kind, payload)
    values (pa.user_id, null, 'truong_dang_ky_moi', jsonb_build_object('ten', r.ten_truong, 'don', r.id));
  end loop;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (null, v_uid, 'truong_dang_ky', 'school_application', r.id,
          jsonb_build_object('ten', r.ten_truong, 'slug', r.slug, 'so_hoc_sinh', r.so_hoc_sinh));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('id', r.id));
end $$;

create or replace function public.ds_don_dang_ky(p_trang_thai text default 'cho') returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.is_platform_admin() then return app.loi_d7('khong_du_quyen'); end if;
  if p_trang_thai is not null and p_trang_thai not in ('cho', 'duyet', 'tu_choi', 'huy') then return app.loi_d7('du_lieu_sai'); end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', coalesce((
    select jsonb_agg(app.don_json(a) || jsonb_build_object(
                       'nguoi_nop', jsonb_build_object('email', coalesce(u.email, ''),
                                                       'email_xac_minh', coalesce(u."emailVerified", false),
                                                       'ten', coalesce(nullif(p.full_name, ''), u.name, ''))) order by a.created_at)
      from (select * from public.school_application x
             where p_trang_thai is null or x.trang_thai = p_trang_thai
             order by x.created_at desc limit 200) a
      left join neon_auth."user" u on u.id = a.applicant_id
      left join public.profile p on p.user_id = a.applicant_id
  ), '[]'::jsonb));
end $$;

create or replace function public.duyet_dang_ky_truong(p_id uuid, p_slug text default null) returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  r public.school_application;
  v_slug text;
  v_org uuid;
begin
  if v_uid is null or not public.is_platform_admin() then return app.loi_d7('khong_du_quyen'); end if;
  if app.chi_doc_dang_bat() then return app.loi_d7('che_do_chi_doc'); end if;
  select * into r from public.school_application where id = p_id for update;
  if r.id is null then return app.loi_d7('khong_tim_thay'); end if;
  if r.trang_thai <> 'cho' then return app.loi_d7('don_da_xu_ly'); end if;
  v_slug := lower(btrim(coalesce(nullif(btrim(p_slug), ''), r.slug)));
  if not app.slug_hop_le(v_slug) then return app.loi_d7('slug_sai'); end if;
  if exists (select 1 from public.organization o where o.slug = v_slug)
     or exists (select 1 from public.school_application a where a.slug = v_slug and a.trang_thai = 'cho' and a.id <> r.id) then
    return app.loi_d7('slug_da_dung', jsonb_build_object('slug', v_slug));
  end if;
  begin
    insert into public.organization (name, slug, status, settings)
    values (r.ten_truong, v_slug, 'active', jsonb_build_object('tinh', r.tinh)) returning id into v_org;
  exception when unique_violation then
    return app.loi_d7('slug_da_dung', jsonb_build_object('slug', v_slug));
  end;
  perform public._a7_dat_thanh_vien(v_org, r.applicant_id, 'school_admin', 'active', null, null, true);
  update public.school_application
     set trang_thai = 'duyet', slug = v_slug, org_id = v_org, reviewed_by = v_uid, reviewed_at = now()
   where id = r.id;
  insert into public.notification (user_id, org_id, kind, payload)
  values (r.applicant_id, v_org, 'truong_duoc_duyet', jsonb_build_object('ten', r.ten_truong));
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (v_org, v_uid, 'truong_duyet', 'school_application', r.id,
          jsonb_build_object('slug', v_slug, 'admin', r.applicant_id));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('org_id', v_org, 'slug', v_slug));
end $$;

-- ------------------------------------------------------------------ A7: tham_gia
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
  if v_uid is null then return app.loi_f2('khong_dang_nhap'); end if;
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

  -- Co ma: gioi han that bai (S2) truoc moi viec khac.
  perform app.khoa_thu(v_uid, 'ma_moi');
  if app.bi_khoa_thu(v_uid, 'ma_moi') then return app.loi_f2('qua_nhieu_lan_thu', jsonb_build_object('toi_da', 5)); end if;
  if v_ma !~ '^[A-Z0-9]{10}$' then
    perform app.ghi_that_bai_thu(v_uid, 'ma_moi');
    return app.loi_f2('ma_moi_sai');
  end if;
  select * into v_inv from public.invite i where i.code = v_ma for update;
  if not found then
    perform app.ghi_that_bai_thu(v_uid, 'ma_moi');
    return app.loi_f2('ma_moi_sai');
  end if;
  if v_inv.expires_at is not null and v_inv.expires_at < now() then
    perform app.ghi_that_bai_thu(v_uid, 'ma_moi');
    return app.loi_f2('ma_moi_het_han');
  end if;
  select * into v_org from public.organization o where o.id = v_inv.org_id;
  if v_org.status <> 'active' then
    perform app.ghi_that_bai_thu(v_uid, 'ma_moi');
    return app.loi_f2('truong_chua_hoat_dong');
  end if;
  -- Da la thanh vien (active hoac dang cho) voi vai nay: khong tinh them luot.
  select m.status into v_tt from public.membership m where m.org_id = v_org.id and m.user_id = v_uid and m.role = v_inv.role;
  if v_tt in ('active', 'pending') then
    return jsonb_build_object('ok', true, 'data', jsonb_build_object('vao', jsonb_build_array(
      jsonb_build_object('org', v_org.slug, 'role', v_inv.role, 'status', v_tt))), 'errors', '[]'::jsonb);
  end if;
  if v_inv.used >= v_inv.max_uses then
    perform app.ghi_that_bai_thu(v_uid, 'ma_moi');
    return app.loi_f2('ma_moi_het_luot');
  end if;

  if v_inv.role = 'student' and v_xac_minh and v_email is not null then
    select * into e from public.roster_entry r
     where r.org_id = v_org.id and r.email = v_email and (r.claimed_by is null or r.claimed_by = v_uid);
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
  -- So sanh chinh xac (S3): dung mot dau @ va phan sau @ bang ten mien; khong phai tien to, khong phai ten mien con.
  elsif v_inv.role = 'student' and v_xac_minh and v_org.email_domain is not null
        and split_part(v_email, '@', 2) = v_org.email_domain and v_email !~ '@.*@' then
    v_tt := public._a7_dat_thanh_vien(v_org.id, v_uid, v_inv.role, 'active', null, null, true);
  else
    v_tt := public._a7_dat_thanh_vien(v_org.id, v_uid, v_inv.role, 'pending', null, null, true);
  end if;
  update public.invite set used = used + 1 where id = v_inv.id;
  return jsonb_build_object('ok', true, 'data', jsonb_build_object('vao', jsonb_build_array(
    jsonb_build_object('org', v_org.slug, 'role', v_inv.role, 'status', v_tt))), 'errors', '[]'::jsonb);
end $$;

-- ------------------------------------------------------------------ D5: phu huynh
create or replace function public.tao_ma_phu_huynh(p_org uuid) returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  v_ma text;
  v_bang constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_mid uuid;
  r public.parent_link_code;
  i integer;
begin
  if v_uid is null then return app.loi_d5('khong_du_quyen'); end if;
  -- B12: khoa dong membership cua hoc sinh de hai yeu cau cung luc xep hang doi, roi moi dem ma con hieu luc.
  select m.id into v_mid from public.membership m
   where m.org_id = p_org and m.user_id = v_uid and m.role = 'student' and m.status = 'active' for update;
  if v_mid is null then return app.loi_d5('khong_du_quyen'); end if;
  if app.chi_doc_dang_bat() then return app.loi_d5('che_do_chi_doc'); end if;
  if (select count(*) from public.parent_link_code c where c.student_user_id = v_uid and c.org_id = p_org
        and c.used_at is null and c.huy_at is null and c.het_han > now()) >= 5 then
    return app.loi_d5('qua_nhieu_ma', jsonb_build_object('toi_da', 5));
  end if;
  loop
    v_ma := '';
    for i in 1..8 loop
      v_ma := v_ma || substr(v_bang, 1 + (get_byte(uuid_send(gen_random_uuid()), 0) % 32), 1);
    end loop;
    exit when not exists (select 1 from public.parent_link_code where ma = v_ma);
  end loop;
  begin
    insert into public.parent_link_code (org_id, student_user_id, ma, het_han)
    values (p_org, v_uid, v_ma, now() + interval '7 days') returning * into r;
  exception when unique_violation then
    return app.loi_d5('thu_lai_sau');
  end;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (p_org, v_uid, 'ma_phu_huynh_tao', 'parent_link_code', r.id, jsonb_build_object('het_han', r.het_han));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('id', r.id, 'ma', r.ma, 'het_han', r.het_han));
end $$;

create or replace function public.lien_ket_phu_huynh(p_ma text, p_dong_y boolean) returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  r public.parent_link_code;
  v_nam smallint;
  v_tre boolean;
  v_ma text := upper(btrim(coalesce(p_ma, '')));
begin
  if v_uid is null then return app.loi_d5('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_d5('che_do_chi_doc'); end if;
  -- Chua dong y thi dung truoc khi tra cuu ma: khong co cach nao do xem ma co that khong (S1).
  if not coalesce(p_dong_y, false) then return app.loi_d5('can_dong_y'); end if;
  perform app.khoa_thu(v_uid, 'ma_phu_huynh');
  if app.bi_khoa_thu(v_uid, 'ma_phu_huynh') then return app.loi_d5('qua_nhieu_lan_thu', jsonb_build_object('toi_da', 5)); end if;
  if v_ma !~ '^[A-HJ-NP-Z2-9]{8}$' then
    perform app.ghi_that_bai_thu(v_uid, 'ma_phu_huynh');
    return app.loi_d5('ma_ph_khong_hop_le');
  end if;
  select * into r from public.parent_link_code where ma = v_ma for update;
  -- Sai / da dung / da huy / het han / hoc sinh da roi truong: cung mot ma loi, cung mot lan tinh that bai.
  if r.id is null or r.used_at is not null or r.huy_at is not null or r.het_han <= now()
     or not exists (select 1 from public.membership m where m.org_id = r.org_id and m.user_id = r.student_user_id
                                                        and m.role = 'student' and m.status = 'active') then
    perform app.ghi_that_bai_thu(v_uid, 'ma_phu_huynh');
    return app.loi_d5('ma_ph_khong_hop_le');
  end if;
  if r.student_user_id = v_uid then return app.loi_d5('khong_tu_lien_ket'); end if;
  select dob_year into v_nam from public.profile where user_id = r.student_user_id;
  -- Khong biet nam sinh thi coi nhu duoi 18.
  v_tre := v_nam is null or extract(year from now())::integer - v_nam < 18;
  update public.parent_link_code set used_by = v_uid, used_at = now() where id = r.id;
  insert into public.guardian_link (parent_user_id, student_user_id, org_id, verified_at)
  values (v_uid, r.student_user_id, r.org_id, now())
  on conflict (parent_user_id, student_user_id, org_id) do update set verified_at = coalesce(public.guardian_link.verified_at, now());
  perform public._a7_dat_thanh_vien(r.org_id, v_uid, 'parent', 'active', null, null, true);
  update public.membership set status = 'active'
   where org_id = r.org_id and user_id = v_uid and role = 'parent' and status <> 'active';
  insert into public.consent (user_id, org_id, subject_user_id, kind, version)
  values (v_uid, r.org_id, r.student_user_id, 'parent', 'draft-2026-12');
  insert into public.notification (user_id, org_id, kind, payload)
  values (r.student_user_id, r.org_id, 'phu_huynh_lien_ket',
          jsonb_build_object('ten', coalesce((select nullif(full_name, '') from public.profile where user_id = v_uid),
                                             (select name from neon_auth."user" where id = v_uid), '')));
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (r.org_id, v_uid, 'lien_ket_phu_huynh', 'guardian_link', r.student_user_id,
          jsonb_build_object('ma_id', r.id, 'con_duoi_18', v_tre));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'org', (select slug from public.organization where id = r.org_id), 'con_duoi_18', v_tre));
end $$;

create or replace function public.bo_lien_ket_phu_huynh(p_parent uuid, p_student uuid) returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  g public.guardian_link;
  v_n integer;
  v_kia uuid;
  v_ten text;
begin
  if v_uid is null or v_uid not in (p_parent, p_student) then return app.loi_d5('khong_du_quyen'); end if;
  if app.chi_doc_dang_bat() then return app.loi_d5('che_do_chi_doc'); end if;
  v_kia := case when v_uid = p_parent then p_student else p_parent end;
  v_ten := coalesce((select nullif(full_name, '') from public.profile where user_id = v_uid),
                    (select name from neon_auth."user" where id = v_uid), '');
  for g in delete from public.guardian_link where parent_user_id = p_parent and student_user_id = p_student returning * loop
    insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before)
    values (g.org_id, v_uid, 'bo_lien_ket_phu_huynh', 'guardian_link', p_student, jsonb_build_object('parent', p_parent));
    -- S12: rut dong y cua phu huynh (bang chung giu nguyen; chi dat revoked_at) va bao ben con lai.
    update public.consent set revoked_at = now()
     where user_id = p_parent and subject_user_id = p_student and org_id = g.org_id and kind = 'parent' and revoked_at is null;
    get diagnostics v_n = row_count;
    if v_n > 0 then
      insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before)
      values (g.org_id, v_uid, 'rut_dong_y_phu_huynh', 'consent', p_student, jsonb_build_object('parent', p_parent, 'so_dong_y', v_n));
    end if;
    insert into public.notification (user_id, org_id, kind, payload)
    values (v_kia, g.org_id, 'phu_huynh_bo_lien_ket', jsonb_build_object('ten', v_ten, 'boi', case when v_uid = p_parent then 'phu_huynh' else 'hoc_sinh' end));
    -- Het con trong truong thi vai phu huynh khong con tac dung: chuyen sang 'left'.
    if not exists (select 1 from public.guardian_link x where x.parent_user_id = p_parent and x.org_id = g.org_id) then
      update public.membership set status = 'left' where org_id = g.org_id and user_id = p_parent and role = 'parent';
    end if;
  end loop;
  if not found then return app.loi_d5('khong_tim_thay'); end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', null);
end $$;

revoke all on function public.dang_ky_truong(text, text, text, text, integer, text), public.ds_don_dang_ky(text),
                       public.duyet_dang_ky_truong(uuid, text), public.tham_gia(text), public.tao_ma_phu_huynh(uuid),
                       public.lien_ket_phu_huynh(text, boolean), public.bo_lien_ket_phu_huynh(uuid, uuid)
  from public, anonymous, authenticated;
grant execute on function public.dang_ky_truong(text, text, text, text, integer, text), public.ds_don_dang_ky(text),
                          public.duyet_dang_ky_truong(uuid, text), public.tham_gia(text), public.tao_ma_phu_huynh(uuid),
                          public.lien_ket_phu_huynh(text, boolean), public.bo_lien_ket_phu_huynh(uuid, uuid)
  to authenticated, service_role;
