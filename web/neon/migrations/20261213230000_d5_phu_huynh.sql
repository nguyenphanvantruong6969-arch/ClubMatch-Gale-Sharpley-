-- D5: phụ huynh xem kết quả của con (chỉ đọc) qua mã liên kết do chính học sinh tạo; phụ huynh đồng ý khi liên kết
-- (với con dưới 18 tuổi đây là sự đồng ý của cha mẹ; nội dung điều khoản là BẢN NHÁP, chờ Truong duyệt).
--
--  parent_link_code   mã 8 ký tự học sinh tạo, hạn 7 ngày, dùng một lần; mỗi em tối đa 5 mã còn hiệu lực.
--  public.tao_ma_phu_huynh(org)            học sinh (active) tạo mã.
--  public.huy_ma_phu_huynh(id)             học sinh huỷ mã của mình chưa dùng.
--  public.phu_huynh_cua_em(org)            học sinh: mã còn hiệu lực và phụ huynh đã liên kết.
--  public.lien_ket_phu_huynh(ma, dong_y)   phụ huynh nhập mã và đồng ý: tạo guardian_link đã xác minh, vai 'parent' active
--                                          trong trường, ghi consent kind 'parent' (subject = con), báo con, ghi audit_log.
--  public.bo_lien_ket_phu_huynh(parent, student)  một trong hai bên gỡ liên kết.
--  public.con_cua_toi()                    phụ huynh: mỗi con đã liên kết, học kỳ đã công bố gần nhất: CLB từng buổi (chỗ hiện
--                                          tại, C6), nguyện vọng mấy; số buổi có mặt / vắng. Chỉ đọc.
-- Mã chỉ học sinh thấy (RLS); không ai ghi thẳng; trigger chỉ đọc A6.

create table if not exists public.parent_link_code (
  id              uuid primary key default gen_random_uuid(),
  org_id          uuid not null references public.organization (id) on delete cascade,
  student_user_id uuid not null references neon_auth."user" (id) on delete cascade,
  ma              text not null unique check (ma ~ '^[A-HJ-NP-Z2-9]{8}$'),
  het_han         timestamptz not null,
  used_by         uuid references neon_auth."user" (id) on delete set null,
  used_at         timestamptz,
  huy_at          timestamptz,
  created_at      timestamptz not null default clock_timestamp()
);
create index if not exists parent_link_code_hs_idx on public.parent_link_code (student_user_id, org_id);

alter table public.parent_link_code enable row level security;
drop policy if exists parent_link_code_select on public.parent_link_code;
create policy parent_link_code_select on public.parent_link_code for select to authenticated
  using (student_user_id = (select app.uid()));
revoke all on public.parent_link_code from anonymous, authenticated;
grant select on public.parent_link_code to authenticated;
grant all on public.parent_link_code to service_role;
select app.gan_chan_chi_doc('public.parent_link_code');

create or replace function app.loi_d5(p_code text, p_params jsonb default '{}'::jsonb) returns jsonb
language sql immutable set search_path = ''
as $$ select jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', p_code, 'params', p_params))) $$;
revoke all on function app.loi_d5(text, jsonb) from public;
grant execute on function app.loi_d5(text, jsonb) to authenticated, service_role;

create or replace function public.tao_ma_phu_huynh(p_org uuid) returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  v_ma text;
  v_bang constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  r public.parent_link_code;
  i integer;
begin
  if v_uid is null or not exists (select 1 from public.membership m where m.org_id = p_org and m.user_id = v_uid
                                                                    and m.role = 'student' and m.status = 'active') then
    return app.loi_d5('khong_du_quyen');
  end if;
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
  insert into public.parent_link_code (org_id, student_user_id, ma, het_han)
  values (p_org, v_uid, v_ma, now() + interval '7 days') returning * into r;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (p_org, v_uid, 'ma_phu_huynh_tao', 'parent_link_code', r.id, jsonb_build_object('het_han', r.het_han));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('id', r.id, 'ma', r.ma, 'het_han', r.het_han));
end $$;

create or replace function public.huy_ma_phu_huynh(p_id uuid) returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  r public.parent_link_code;
begin
  select * into r from public.parent_link_code where id = p_id;
  if v_uid is null or r.id is null or r.student_user_id <> v_uid then return app.loi_d5('khong_du_quyen'); end if;
  if app.chi_doc_dang_bat() then return app.loi_d5('che_do_chi_doc'); end if;
  if r.used_at is not null or r.huy_at is not null then return app.loi_d5('ma_ph_da_dung'); end if;
  update public.parent_link_code set huy_at = now() where id = p_id;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('id', p_id));
end $$;

create or replace function public.phu_huynh_cua_em(p_org uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
begin
  if v_uid is null or not exists (select 1 from public.membership m where m.org_id = p_org and m.user_id = v_uid
                                                                    and m.role = 'student' and m.status = 'active') then
    return app.loi_d5('khong_du_quyen');
  end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'ma', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'ma', c.ma, 'het_han', c.het_han) order by c.created_at desc)
                      from public.parent_link_code c
                     where c.student_user_id = v_uid and c.org_id = p_org and c.used_at is null and c.huy_at is null
                       and c.het_han > now()), '[]'::jsonb),
    'phu_huynh', coalesce((select jsonb_agg(jsonb_build_object('user_id', g.parent_user_id, 'ten', coalesce(nullif(p.full_name, ''), u.name, ''),
                                                               'email', coalesce(u.email, ''), 'tu', g.verified_at)
                                            order by g.verified_at)
                             from public.guardian_link g
                             left join public.profile p on p.user_id = g.parent_user_id
                             left join neon_auth."user" u on u.id = g.parent_user_id
                            where g.student_user_id = v_uid and g.org_id = p_org and g.verified_at is not null), '[]'::jsonb)));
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
  if v_ma !~ '^[A-HJ-NP-Z2-9]{8}$' then return app.loi_d5('ma_ph_sai'); end if;
  select * into r from public.parent_link_code where ma = v_ma for update;
  if r.id is null then return app.loi_d5('ma_ph_sai'); end if;
  if r.used_at is not null or r.huy_at is not null then return app.loi_d5('ma_ph_da_dung'); end if;
  if r.het_han <= now() then return app.loi_d5('ma_ph_het_han'); end if;
  if r.student_user_id = v_uid then return app.loi_d5('khong_tu_lien_ket'); end if;
  if not exists (select 1 from public.membership m where m.org_id = r.org_id and m.user_id = r.student_user_id
                                                     and m.role = 'student' and m.status = 'active') then
    return app.loi_d5('ma_ph_sai');
  end if;
  if not coalesce(p_dong_y, false) then return app.loi_d5('can_dong_y'); end if;
  select dob_year into v_nam from public.profile where user_id = r.student_user_id;
  -- Không biết năm sinh thì coi như dưới 18.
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
begin
  if v_uid is null or v_uid not in (p_parent, p_student) then return app.loi_d5('khong_du_quyen'); end if;
  if app.chi_doc_dang_bat() then return app.loi_d5('che_do_chi_doc'); end if;
  for g in delete from public.guardian_link where parent_user_id = p_parent and student_user_id = p_student returning * loop
    insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before)
    values (g.org_id, v_uid, 'bo_lien_ket_phu_huynh', 'guardian_link', p_student, jsonb_build_object('parent', p_parent));
    -- Hết con trong trường thì vai phụ huynh không còn tác dụng: chuyển sang 'left'.
    if not exists (select 1 from public.guardian_link x where x.parent_user_id = p_parent and x.org_id = g.org_id) then
      update public.membership set status = 'left' where org_id = g.org_id and user_id = p_parent and role = 'parent';
    end if;
  end loop;
  if not found then return app.loi_d5('khong_tim_thay'); end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', null);
end $$;

create or replace function public.con_cua_toi() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
begin
  if v_uid is null then return app.loi_d5('khong_dang_nhap'); end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', coalesce((
    select jsonb_agg(jsonb_build_object(
             'student_user_id', g.student_user_id,
             'ten', coalesce(nullif(p.full_name, ''), ''),
             'lop', coalesce(sm.class_name, ''),
             'org', jsonb_build_object('name', o.name, 'slug', o.slug),
             'hoc_ky', hk.j)
           order by o.name, p.full_name)
      from public.guardian_link g
      join public.membership sm on sm.org_id = g.org_id and sm.user_id = g.student_user_id and sm.role = 'student' and sm.status = 'active'
      join public.organization o on o.id = g.org_id
      left join public.profile p on p.user_id = g.student_user_id
      left join lateral (
        select jsonb_build_object(
                 'id', t.id, 'name', t.name, 'phase', t.phase,
                 'buoi', coalesce((select jsonb_agg(jsonb_build_object(
                                            'label', s.label, 'club_name', cl.name, 'rank', k.rank,
                                            'co_mat', (select count(*) from public.attendance_mark am
                                                        where am.membership_id = sm.id and am.club_id = k.club_id and am.trang_thai = 'co_mat'),
                                            'vang', (select count(*) from public.attendance_mark am
                                                      where am.membership_id = sm.id and am.club_id = k.club_id and am.trang_thai = 'vang'),
                                            'vang_phep', (select count(*) from public.attendance_mark am
                                                           where am.membership_id = sm.id and am.club_id = k.club_id and am.trang_thai = 'vang_phep'))
                                          order by s.weekday nulls last, s.label)
                                     from app.cho_hien_tai(t.id) k
                                     join public.session_day s on s.id = k.day_id
                                     left join public.club cl on cl.id = k.club_id
                                    where k.membership_id = sm.id), '[]'::jsonb)) as j
          from public.term t
         where t.org_id = g.org_id and t.phase in ('PUBLISHED', 'APPEAL', 'MONITORING', 'ARCHIVED')
           and exists (select 1 from public.allocation_run r where r.term_id = t.id and r.chosen_at is not null)
         order by (t.phase = 'ARCHIVED'), t.created_at desc
         limit 1) hk on true
     where g.parent_user_id = v_uid and g.verified_at is not null), '[]'::jsonb));
end $$;

revoke all on function public.tao_ma_phu_huynh(uuid), public.huy_ma_phu_huynh(uuid), public.phu_huynh_cua_em(uuid),
                       public.lien_ket_phu_huynh(text, boolean), public.bo_lien_ket_phu_huynh(uuid, uuid), public.con_cua_toi()
  from public, anonymous, authenticated;
grant execute on function public.tao_ma_phu_huynh(uuid), public.huy_ma_phu_huynh(uuid), public.phu_huynh_cua_em(uuid),
                          public.lien_ket_phu_huynh(text, boolean), public.bo_lien_ket_phu_huynh(uuid, uuid), public.con_cua_toi()
  to authenticated, service_role;
