-- D7: trường tự đăng ký, quản trị nền tảng (platform admin) duyệt.
--
--  school_application  đơn đăng ký trường: người nộp (đã đăng nhập), tên trường, đường dẫn đề xuất, tỉnh / thành, chức vụ,
--                      số học sinh ước tính, ghi chú; trạng thái cho / duyet / tu_choi / huy. Người nộp đọc đơn của mình,
--                      platform admin đọc mọi đơn; không ai ghi thẳng; trigger chỉ đọc A6.
--  public.dang_ky_truong(ten, slug, tinh, chuc_vu, so_hs, ghi_chu)  nộp đơn: mỗi người một đơn đang chờ, tối đa 3 đơn / 30 ngày;
--                      đường dẫn chưa có trường nào hay đơn đang chờ nào dùng; báo mọi platform admin; ghi audit_log.
--  public.huy_dang_ky_truong(id)        người nộp rút đơn đang chờ.
--  public.don_dang_ky_cua_toi()         người nộp: các đơn của mình (mới nhất trước), kèm đường dẫn trường khi đã duyệt.
--  public.ds_don_dang_ky(trang_thai)    platform admin: danh sách đơn.
--  public.duyet_dang_ky_truong(id, slug)  platform admin: tạo trường (active; thoả thuận dữ liệu A5 vẫn do admin trường ký),
--                      người nộp thành admin trường; báo người nộp; ghi audit_log. Có thể sửa đường dẫn khi duyệt.
--  public.tu_choi_dang_ky_truong(id, ly_do)  platform admin: từ chối kèm lý do; báo người nộp.

create table if not exists public.school_application (
  id              uuid primary key default gen_random_uuid(),
  applicant_id    uuid not null references neon_auth."user" (id) on delete cascade,
  ten_truong      text not null check (char_length(ten_truong) between 3 and 200),
  slug            text not null check (slug ~ '^[a-z0-9][a-z0-9-]{1,62}$'),
  tinh            text not null check (char_length(tinh) between 2 and 80),
  chuc_vu         text not null check (char_length(chuc_vu) between 2 and 80),
  so_hoc_sinh     integer not null check (so_hoc_sinh between 1 and 20000),
  ghi_chu         text not null default '' check (char_length(ghi_chu) <= 1000),
  trang_thai      text not null default 'cho' check (trang_thai in ('cho', 'duyet', 'tu_choi', 'huy')),
  ly_do_tu_choi   text check (ly_do_tu_choi is null or char_length(ly_do_tu_choi) between 1 and 500),
  org_id          uuid references public.organization (id) on delete set null,
  reviewed_by     uuid references neon_auth."user" (id) on delete set null,
  reviewed_at     timestamptz,
  created_at      timestamptz not null default clock_timestamp()
);
create index if not exists school_application_nguoi_idx on public.school_application (applicant_id, created_at desc);
create unique index if not exists school_application_slug_cho_idx on public.school_application (slug) where trang_thai = 'cho';
create unique index if not exists school_application_mot_don_cho_idx on public.school_application (applicant_id) where trang_thai = 'cho';

alter table public.school_application enable row level security;
drop policy if exists school_application_select on public.school_application;
create policy school_application_select on public.school_application for select to authenticated
  using (applicant_id = (select app.uid()) or (select public.is_platform_admin()));
revoke all on public.school_application from anonymous, authenticated;
grant select on public.school_application to authenticated;
grant all on public.school_application to service_role;
select app.gan_chan_chi_doc('public.school_application');

create or replace function app.loi_d7(p_code text, p_params jsonb default '{}'::jsonb) returns jsonb
language sql immutable set search_path = ''
as $$ select jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', p_code, 'params', p_params))) $$;
revoke all on function app.loi_d7(text, jsonb) from public;
grant execute on function app.loi_d7(text, jsonb) to authenticated, service_role;

-- Đường dẫn dành riêng (trùng tên trang của ứng dụng hoặc dễ gây nhầm).
create or replace function app.slug_danh_rieng(p_slug text) returns boolean
language sql immutable set search_path = ''
as $$ select p_slug = any (array['admin', 'api', 'super', 'clubmatch', 'demo', 'en', 'vi', 'www', 'app', 'help', 'support',
                                 'dang-nhap', 'dang-ky', 'dang-ky-truong', 'phu-huynh', 'thong-bao', 'tham-gia', 'dong-y']) $$;
revoke all on function app.slug_danh_rieng(text) from public;
grant execute on function app.slug_danh_rieng(text) to authenticated, service_role;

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
  r public.school_application;
  pa record;
begin
  if v_uid is null then return app.loi_d7('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_d7('che_do_chi_doc'); end if;
  if char_length(v_ten) not between 3 and 200 or char_length(v_tinh) not between 2 and 80
     or char_length(v_cv) not between 2 and 80 or char_length(v_gc) > 1000
     or p_so_hs is null or p_so_hs not between 1 and 20000 then
    return app.loi_d7('du_lieu_sai');
  end if;
  if v_slug !~ '^[a-z0-9][a-z0-9-]{1,62}$' or app.slug_danh_rieng(v_slug) then return app.loi_d7('slug_sai'); end if;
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

create or replace function public.huy_dang_ky_truong(p_id uuid) returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  r public.school_application;
begin
  if v_uid is null then return app.loi_d7('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_d7('che_do_chi_doc'); end if;
  select * into r from public.school_application where id = p_id for update;
  if r.id is null or r.applicant_id <> v_uid then return app.loi_d7('khong_tim_thay'); end if;
  if r.trang_thai <> 'cho' then return app.loi_d7('don_da_xu_ly'); end if;
  update public.school_application set trang_thai = 'huy' where id = r.id;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (null, v_uid, 'truong_huy_dang_ky', 'school_application', r.id, null);
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('id', r.id));
end $$;

create or replace function app.don_json(a public.school_application) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('id', a.id, 'ten_truong', a.ten_truong, 'slug', a.slug, 'tinh', a.tinh, 'chuc_vu', a.chuc_vu,
                            'so_hoc_sinh', a.so_hoc_sinh, 'ghi_chu', a.ghi_chu, 'trang_thai', a.trang_thai,
                            'ly_do_tu_choi', a.ly_do_tu_choi, 'created_at', a.created_at, 'reviewed_at', a.reviewed_at,
                            'org_slug', (select o.slug from public.organization o where o.id = a.org_id))
$$;
revoke all on function app.don_json(public.school_application) from public;
grant execute on function app.don_json(public.school_application) to service_role;

create or replace function public.don_dang_ky_cua_toi() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
begin
  if v_uid is null then return app.loi_d7('khong_dang_nhap'); end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', coalesce((
    select jsonb_agg(app.don_json(a) order by a.created_at desc) from public.school_application a where a.applicant_id = v_uid
  ), '[]'::jsonb));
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
  if v_slug !~ '^[a-z0-9][a-z0-9-]{1,62}$' or app.slug_danh_rieng(v_slug) then return app.loi_d7('slug_sai'); end if;
  if exists (select 1 from public.organization o where o.slug = v_slug)
     or exists (select 1 from public.school_application a where a.slug = v_slug and a.trang_thai = 'cho' and a.id <> r.id) then
    return app.loi_d7('slug_da_dung', jsonb_build_object('slug', v_slug));
  end if;
  insert into public.organization (name, slug, status, settings)
  values (r.ten_truong, v_slug, 'active', jsonb_build_object('tinh', r.tinh)) returning id into v_org;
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

create or replace function public.tu_choi_dang_ky_truong(p_id uuid, p_ly_do text) returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  r public.school_application;
  v_ly_do text := btrim(coalesce(p_ly_do, ''));
begin
  if v_uid is null or not public.is_platform_admin() then return app.loi_d7('khong_du_quyen'); end if;
  if app.chi_doc_dang_bat() then return app.loi_d7('che_do_chi_doc'); end if;
  if char_length(v_ly_do) not between 1 and 500 then return app.loi_d7('can_ly_do'); end if;
  select * into r from public.school_application where id = p_id for update;
  if r.id is null then return app.loi_d7('khong_tim_thay'); end if;
  if r.trang_thai <> 'cho' then return app.loi_d7('don_da_xu_ly'); end if;
  update public.school_application
     set trang_thai = 'tu_choi', ly_do_tu_choi = v_ly_do, reviewed_by = v_uid, reviewed_at = now()
   where id = r.id;
  insert into public.notification (user_id, org_id, kind, payload)
  values (r.applicant_id, null, 'truong_bi_tu_choi', jsonb_build_object('ten', r.ten_truong));
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (null, v_uid, 'truong_tu_choi', 'school_application', r.id, jsonb_build_object('ly_do', v_ly_do));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('id', r.id));
end $$;

revoke all on function public.dang_ky_truong(text, text, text, text, integer, text), public.huy_dang_ky_truong(uuid),
                       public.don_dang_ky_cua_toi(), public.ds_don_dang_ky(text), public.duyet_dang_ky_truong(uuid, text),
                       public.tu_choi_dang_ky_truong(uuid, text)
  from public, anonymous, authenticated;
grant execute on function public.dang_ky_truong(text, text, text, text, integer, text), public.huy_dang_ky_truong(uuid),
                          public.don_dang_ky_cua_toi(), public.ds_don_dang_ky(text), public.duyet_dang_ky_truong(uuid, text),
                          public.tu_choi_dang_ky_truong(uuid, text)
  to authenticated, service_role;
