-- LT4: quản trị nền tảng (PA) mặc định KHÔNG đọc dữ liệu học sinh của trường nào.
-- Muốn xem / can thiệp một trường thì PA "mở khoá khẩn" cho ĐÚNG trường đó, ghi lý do (10-500 ký tự); khoá tự đóng sau
-- 1 giờ (hoặc PA tự đóng sớm). Mỗi lần mở / đóng ghi audit_log; admin của trường đó thấy được mọi lần mở (minh bạch).
-- Lưu ý: chế độ chỉ đọc (A6) chặn cả việc mở khoá (mọi ghi bị chặn); tắt chế độ chỉ đọc trước nếu cần can thiệp.
-- Áp vào: policy SELECT của profile, membership, guardian_link, consent, roster_entry, homeroom_class, allocation_run,
-- term_lottery, audit_log (dòng của trường); hàm term_admin / term_readable / club_has_role (mọi bảng học kỳ, phiếu,
-- kết quả, thử thách, điểm danh... đi qua các hàm này); và 10 hàm SECURITY DEFINER đọc dữ liệu học sinh theo trường.
-- Giữ nguyên (việc của nền tảng, không phải dữ liệu học sinh): duyệt đơn đăng ký trường, chế độ chỉ đọc, danh sách trường,
-- các trigger guard, ký thoả thuận dữ liệu.

create table if not exists public.mo_khoa_khan (
  id         uuid primary key default gen_random_uuid(),
  pa_user_id uuid not null references neon_auth."user" (id) on delete cascade,
  org_id     uuid not null references public.organization (id) on delete cascade,
  ly_do      text not null check (char_length(ly_do) between 10 and 500),
  mo_luc     timestamptz not null default now(),
  het_luc    timestamptz not null,
  dong_luc   timestamptz,
  check (het_luc > mo_luc and het_luc <= mo_luc + interval '1 hour')
);
create index if not exists mo_khoa_khan_dang_mo on public.mo_khoa_khan (pa_user_id, org_id, het_luc) where dong_luc is null;
alter table public.mo_khoa_khan enable row level security;
drop policy if exists mo_khoa_khan_select on public.mo_khoa_khan;
create policy mo_khoa_khan_select on public.mo_khoa_khan for select to authenticated
  using (public.is_platform_admin() or public.has_role(org_id, array['school_admin']));
revoke all on public.mo_khoa_khan from public, anonymous, authenticated;
grant select on public.mo_khoa_khan to authenticated;
grant all on public.mo_khoa_khan to service_role;
select app.gan_chan_chi_doc('public.mo_khoa_khan');

-- PA đang có khoá mở cho trường p_org.
create or replace function app.pa_mo_khoa(p_org uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.is_platform_admin() and exists (
    select 1 from public.mo_khoa_khan k
    where k.pa_user_id = app.uid() and k.org_id = p_org and k.dong_luc is null and now() < k.het_luc)
$$;
-- PA đang có khoá mở cho một trường mà người u thuộc về (thành viên hoặc phụ huynh).
create or replace function app.pa_xem_nguoi(u uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.is_platform_admin() and exists (
    select 1 from public.mo_khoa_khan k
    where k.pa_user_id = app.uid() and k.dong_luc is null and now() < k.het_luc
      and (exists (select 1 from public.membership m where m.org_id = k.org_id and m.user_id = u)
           or exists (select 1 from public.guardian_link g where g.org_id = k.org_id and g.parent_user_id = u)))
$$;
revoke all on function app.pa_mo_khoa(uuid), app.pa_xem_nguoi(uuid) from public, anonymous;
grant execute on function app.pa_mo_khoa(uuid), app.pa_xem_nguoi(uuid) to authenticated, service_role;

-- ------------------------------------------------------------------ mở / đóng / xem
create or replace function public.mo_khoa_khan(p_org uuid, p_ly_do text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_ly_do text := btrim(coalesce(p_ly_do, ''));
  v_id uuid;
  v_het timestamptz := now() + interval '1 hour';
begin
  if not public.is_platform_admin() then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb)));
  end if;
  if char_length(v_ly_do) < 10 or char_length(v_ly_do) > 500 or v_ly_do ~ '[\x01-\x08\x0b\x0c\x0e-\x1f\x7f]' then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'ly_do_mo_khoa', 'params', '{}'::jsonb)));
  end if;
  if not exists (select 1 from public.organization where id = p_org) then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_tim_thay', 'params', '{}'::jsonb)));
  end if;
  -- Không nối dài: khoá đang mở cho trường này thì phải đóng (hoặc chờ hết giờ) rồi mới mở lần mới.
  if app.pa_mo_khoa(p_org) then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'dang_mo_khoa', 'params', '{}'::jsonb)));
  end if;
  insert into public.mo_khoa_khan (pa_user_id, org_id, ly_do, het_luc) values (app.uid(), p_org, v_ly_do, v_het) returning id into v_id;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (p_org, app.uid(), 'mo_khoa_khan', 'organization', p_org, jsonb_build_object('id', v_id, 'ly_do', v_ly_do, 'het_luc', v_het));
  return jsonb_build_object('ok', true, 'data', jsonb_build_object('id', v_id, 'het_luc', v_het), 'errors', '[]'::jsonb);
end $$;

create or replace function public.dong_mo_khoa(p_id uuid)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare k public.mo_khoa_khan;
begin
  select * into k from public.mo_khoa_khan where id = p_id and pa_user_id = app.uid() for update;
  if not found or not public.is_platform_admin() then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_tim_thay', 'params', '{}'::jsonb)));
  end if;
  if k.dong_luc is null and now() < k.het_luc then
    update public.mo_khoa_khan set dong_luc = now() where id = k.id;
    insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
    values (k.org_id, app.uid(), 'dong_mo_khoa', 'organization', k.org_id, jsonb_build_object('id', k.id));
  end if;
  return jsonb_build_object('ok', true, 'data', jsonb_build_object('id', k.id), 'errors', '[]'::jsonb);
end $$;
revoke all on function public.mo_khoa_khan(uuid, text), public.dong_mo_khoa(uuid) from public, anonymous;
grant execute on function public.mo_khoa_khan(uuid, text), public.dong_mo_khoa(uuid) to authenticated, service_role;

-- ------------------------------------------------------------------ policy
drop policy if exists profile_select on public.profile;
create policy profile_select on public.profile for select to authenticated
  using (user_id = (select app.uid()) or public.is_admin_of_member(user_id) or app.pa_xem_nguoi(user_id)
         or public.is_guardian_of_any(user_id));
drop policy if exists membership_select on public.membership;
create policy membership_select on public.membership for select to authenticated
  using (user_id = (select app.uid()) or public.has_role(org_id, array['school_admin'])
         or public.is_guardian_of(user_id, org_id) or app.pa_mo_khoa(org_id)
         -- Việc nền tảng (duyệt admin trường mới, xử lý tài khoản nhân sự) không cần mở khoá: PA thấy dòng của NHÂN SỰ,
         -- không bao giờ dòng của học sinh hay phụ huynh.
         or (public.is_platform_admin() and role in ('school_admin', 'club_staff', 'homeroom')));
drop policy if exists guardian_link_select on public.guardian_link;
create policy guardian_link_select on public.guardian_link for select to authenticated
  using (parent_user_id = (select app.uid()) or student_user_id = (select app.uid())
         or public.has_role(org_id, array['school_admin']) or app.pa_mo_khoa(org_id));
drop policy if exists consent_select on public.consent;
create policy consent_select on public.consent for select to authenticated
  using (user_id = (select app.uid())
         or (org_id is not null and (public.has_role(org_id, array['school_admin']) or app.pa_mo_khoa(org_id))));
drop policy if exists roster_entry_select on public.roster_entry;
create policy roster_entry_select on public.roster_entry for select to authenticated
  using (public.has_role(org_id, array['school_admin']) or app.pa_mo_khoa(org_id));
drop policy if exists homeroom_class_select on public.homeroom_class;
create policy homeroom_class_select on public.homeroom_class for select to authenticated
  using (user_id = (select app.uid()) or public.has_role(org_id, array['school_admin']) or app.pa_mo_khoa(org_id));
drop policy if exists allocation_run_select on public.allocation_run;
create policy allocation_run_select on public.allocation_run for select to authenticated
  using (public.has_role(org_id, array['school_admin']) or app.pa_mo_khoa(org_id));
drop policy if exists term_lottery_select on public.term_lottery;
create policy term_lottery_select on public.term_lottery for select to authenticated
  using (public.has_role(org_id, array['school_admin']) or app.pa_mo_khoa(org_id));
-- Nhật ký: dòng của trường (có tên / lớp trong before/after) cần khoá mở; dòng của nền tảng (org_id null) PA vẫn đọc.
drop policy if exists audit_log_select on public.audit_log;
create policy audit_log_select on public.audit_log for select to authenticated
  using ((org_id is not null and (public.has_role(org_id, array['school_admin']) or app.pa_mo_khoa(org_id)))
         or (org_id is null and public.is_platform_admin()));

-- ------------------------------------------------------------------ ghi: PA không tự cấp vai / liên kết / mã mời cho mình
-- (nếu không, PA chèn dòng school_admin hay phụ huynh đã xác minh cho chính mình rồi đọc mọi thứ mà không cần mở khoá).
drop policy if exists membership_insert on public.membership;
create policy membership_insert on public.membership for insert to authenticated
  with check ((public.has_role(org_id, array['school_admin']) and status = 'invited') or app.pa_mo_khoa(org_id));
drop policy if exists membership_update on public.membership;
create policy membership_update on public.membership for update to authenticated
  using (user_id = app.uid() or public.has_role(org_id, array['school_admin']) or app.pa_mo_khoa(org_id))
  with check (user_id = app.uid() or public.has_role(org_id, array['school_admin']) or app.pa_mo_khoa(org_id));
drop policy if exists membership_delete on public.membership;
create policy membership_delete on public.membership for delete to authenticated
  using (app.pa_mo_khoa(org_id));
drop policy if exists guardian_link_insert on public.guardian_link;
create policy guardian_link_insert on public.guardian_link for insert to authenticated
  with check (public.admin_has_student(org_id, student_user_id) or app.pa_mo_khoa(org_id));
drop policy if exists guardian_link_update on public.guardian_link;
create policy guardian_link_update on public.guardian_link for update to authenticated
  using (student_user_id = app.uid() or public.has_role(org_id, array['school_admin']) or app.pa_mo_khoa(org_id))
  with check (student_user_id = app.uid() or public.admin_has_student(org_id, student_user_id) or app.pa_mo_khoa(org_id));
drop policy if exists guardian_link_delete on public.guardian_link;
create policy guardian_link_delete on public.guardian_link for delete to authenticated
  using (parent_user_id = app.uid() or student_user_id = app.uid()
         or public.has_role(org_id, array['school_admin']) or app.pa_mo_khoa(org_id));
drop policy if exists invite_select on public.invite;
create policy invite_select on public.invite for select to authenticated
  using (public.has_role(org_id, array['school_admin']) or app.pa_mo_khoa(org_id));
drop policy if exists invite_insert on public.invite;
create policy invite_insert on public.invite for insert to authenticated
  with check ((public.has_role(org_id, array['school_admin']) or app.pa_mo_khoa(org_id)) and created_by = app.uid());
drop policy if exists invite_update on public.invite;
create policy invite_update on public.invite for update to authenticated
  using (public.has_role(org_id, array['school_admin']) or app.pa_mo_khoa(org_id))
  with check (public.has_role(org_id, array['school_admin']) or app.pa_mo_khoa(org_id));
drop policy if exists invite_delete on public.invite;
create policy invite_delete on public.invite for delete to authenticated
  using (public.has_role(org_id, array['school_admin']) or app.pa_mo_khoa(org_id));

-- ------------------------------------------------------------------ hàm quyền theo học kỳ / CLB
create or replace function public.term_admin(t uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.term x
    where x.id = t and (public.has_role(x.org_id, array['school_admin']) or app.pa_mo_khoa(x.org_id)))
$$;

create or replace function public.term_readable(t uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.term x
    where x.id = t and (
      app.pa_mo_khoa(x.org_id)
      or public.has_role(x.org_id, array['school_admin', 'club_staff', 'homeroom'])
      or (public.phase_rank(x.phase) >= 2 and (
            public.has_role(x.org_id, array['student'])
            or exists (
              select 1 from public.guardian_link g
              join public.membership sm on sm.org_id = g.org_id and sm.user_id = g.student_user_id
                                        and sm.role = 'student' and sm.status = 'active'
              where g.parent_user_id = app.uid() and g.org_id = x.org_id and g.verified_at is not null))))
  )
$$;

create or replace function public.club_has_role(c uuid, roles text[]) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.club cl join public.term x on x.id = cl.term_id
    where cl.id = c and (public.has_role(x.org_id, roles) or app.pa_mo_khoa(x.org_id)))
$$;

-- ------------------------------------------------------------------ hàm đọc dữ liệu học sinh theo trường
-- Thân hàm y như bản trước, chỉ thay `public.is_platform_admin()` bằng `app.pa_mo_khoa(<trường>)`.

-- danh_sach_cho_duyet: quyền của PA chỉ khi đang mở khoá khẩn cho trường (1 chỗ).
CREATE OR REPLACE FUNCTION public.danh_sach_cho_duyet(p_org uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not (public.has_role(p_org, array['school_admin']) or app.pa_mo_khoa(p_org)) then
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
end $function$;

-- danh_sach_chu_nhiem: quyền của PA chỉ khi đang mở khoá khẩn cho trường (1 chỗ).
CREATE OR REPLACE FUNCTION public.danh_sach_chu_nhiem(p_org uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if app.uid() is null or p_org is null
     or not (public.has_role(p_org, array['school_admin']) or app.pa_mo_khoa(p_org)) then
    return jsonb_build_object('ok', false, 'data', null,
      'errors', jsonb_build_array(jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb)));
  end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', coalesce((
    select jsonb_agg(jsonb_build_object(
             'user_id', m.user_id,
             'ten', coalesce(nullif(p.full_name, ''), u.name, ''),
             'email', u.email,
             'lop', coalesce((select jsonb_agg(h.class_name order by h.class_name) from public.homeroom_class h
                              where h.org_id = p_org and h.user_id = m.user_id), '[]'::jsonb))
           order by coalesce(nullif(p.full_name, ''), u.name, ''), u.email)
    from public.membership m
    join neon_auth."user" u on u.id = m.user_id
    left join public.profile p on p.user_id = m.user_id
    where m.org_id = p_org and m.role = 'homeroom' and m.status = 'active'), '[]'::jsonb));
end $function$;

-- tien_do_dang_ky: quyền của PA chỉ khi đang mở khoá khẩn cho trường (1 chỗ).
CREATE OR REPLACE FUNCTION public.tien_do_dang_ky(p_term uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_org uuid;
  v_rows jsonb;
begin
  select org_id into v_org from public.term where id = p_term;
  if v_org is null or not (app.pa_mo_khoa(v_org) or public.has_role(v_org, array['school_admin'])) then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb)));
  end if;
  select coalesce(jsonb_agg(x order by x ->> 'lop'), '[]'::jsonb) into v_rows from (
    select jsonb_build_object(
             'lop', coalesce(nullif(btrim(m.class_name), ''), ''),
             'da_nop', count(*) filter (where r.status = 'submitted'),
             'nhap', count(*) filter (where r.status = 'draft'),
             'chua_bat_dau', count(*) filter (where r.id is null),
             'tong', count(*)) as x
      from public.membership m
      left join public.registration r on r.membership_id = m.id and r.term_id = p_term
     where m.org_id = v_org and m.role = 'student' and m.status = 'active'
     group by coalesce(nullif(btrim(m.class_name), ''), '')) s;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('lop', v_rows));
end $function$;

-- tien_do_lop: quyền của PA chỉ khi đang mở khoá khẩn cho trường (1 chỗ).
CREATE OR REPLACE FUNCTION public.tien_do_lop(p_term uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := app.uid();
  v_term public.term;
  v_admin boolean;
  v_lop text[];
begin
  select * into v_term from public.term where id = p_term;
  if v_uid is null or v_term.id is null then
    return jsonb_build_object('ok', false, 'data', null,
      'errors', jsonb_build_array(jsonb_build_object('code', 'khong_tim_thay', 'params', '{}'::jsonb)));
  end if;
  v_admin := public.has_role(v_term.org_id, array['school_admin']) or app.pa_mo_khoa(v_term.org_id);
  if not v_admin then
    if not public.has_role(v_term.org_id, array['homeroom']) then
      return jsonb_build_object('ok', false, 'data', null,
        'errors', jsonb_build_array(jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb)));
    end if;
    select coalesce(array_agg(class_name order by class_name), '{}') into v_lop
    from public.homeroom_class where org_id = v_term.org_id and user_id = v_uid;
    if cardinality(v_lop) = 0 then
      return jsonb_build_object('ok', false, 'data', null,
        'errors', jsonb_build_array(jsonb_build_object('code', 'chua_gan_lop', 'params', '{}'::jsonb)));
    end if;
  end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', (
    with hs as (
      select coalesce(nullif(m.class_name, ''), '') as lop,
             coalesce(nullif(p.full_name, ''), nullif(re.full_name, ''), '') as ten,
             coalesce(m.student_code, '') as ma,
             case when r.status = 'submitted' then 'da_nop' when r.id is not null then 'nhap' else 'chua' end as trang_thai,
             r.submitted_at as luc
      from public.membership m
      left join public.profile p on p.user_id = m.user_id
      left join public.roster_entry re on re.org_id = m.org_id and re.claimed_by = m.user_id
      left join public.registration r on r.term_id = v_term.id and r.membership_id = m.id
      where m.org_id = v_term.org_id and m.role = 'student' and m.status = 'active'
        and (v_admin or m.class_name = any (v_lop))
    )
    select jsonb_build_object(
      'term', jsonb_build_object('id', v_term.id, 'name', v_term.name, 'phase', v_term.phase, 'closes_at', v_term.closes_at),
      'lop_duoc_gan', case when v_admin then null else to_jsonb(v_lop) end,
      'lop', coalesce((select jsonb_agg(jsonb_build_object('lop', lop, 'tong', tong, 'da_nop', da_nop, 'nhap', nhap) order by lop)
                       from (select lop, count(*) as tong, count(*) filter (where trang_thai = 'da_nop') as da_nop,
                                    count(*) filter (where trang_thai = 'nhap') as nhap
                             from hs group by lop) g), '[]'::jsonb),
      'hoc_sinh', coalesce((select jsonb_agg(jsonb_build_object('lop', lop, 'ten', ten, 'ma', ma, 'trang_thai', trang_thai, 'luc', luc)
                                             order by lop, case trang_thai when 'chua' then 0 when 'nhap' then 1 else 2 end, ten, ma)
                            from hs), '[]'::jsonb))));
end $function$;

-- nhac_dang_ky: quyền của PA chỉ khi đang mở khoá khẩn cho trường (1 chỗ).
CREATE OR REPLACE FUNCTION public.nhac_dang_ky(p_term uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_org   uuid;
  v_phase text;
  v_n     integer;
begin
  select org_id, phase into v_org, v_phase from public.term where id = p_term;
  if v_org is null or not (app.pa_mo_khoa(v_org) or public.has_role(v_org, array['school_admin'])) then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb)));
  end if;
  if v_phase <> 'OPEN' then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'chua_mo_dang_ky', 'params', '{}'::jsonb)));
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
end $function$;

-- nhap_danh_sach: quyền của PA chỉ khi đang mở khoá khẩn cho trường (1 chỗ).
CREATE OR REPLACE FUNCTION public.nhap_danh_sach(p_org uuid, p_rows jsonb, p_chi_xem_truoc boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  if not (public.has_role(p_org, array['school_admin']) or app.pa_mo_khoa(p_org)) then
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
end $function$;

-- dat_lop_chu_nhiem: quyền của PA chỉ khi đang mở khoá khẩn cho trường (1 chỗ).
CREATE OR REPLACE FUNCTION public.dat_lop_chu_nhiem(p_org uuid, p_user uuid, p_lop text[])
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := app.uid();
  v_lop text[];
  v_truoc text[];
begin
  if v_uid is null or p_org is null
     or not (public.has_role(p_org, array['school_admin']) or app.pa_mo_khoa(p_org)) then
    return jsonb_build_object('ok', false, 'data', null,
      'errors', jsonb_build_array(jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb)));
  end if;
  if not exists (select 1 from public.membership m
                 where m.org_id = p_org and m.user_id = p_user and m.role = 'homeroom' and m.status = 'active') then
    return jsonb_build_object('ok', false, 'data', null,
      'errors', jsonb_build_array(jsonb_build_object('code', 'khong_phai_chu_nhiem', 'params', '{}'::jsonb)));
  end if;
  select coalesce(array_agg(distinct x order by x), '{}') into v_lop
  from (select btrim(l) as x from unnest(coalesce(p_lop, '{}')) l) s where x <> '';
  if cardinality(v_lop) > 20 or exists (select 1 from unnest(v_lop) x where char_length(x) > 64) then
    return jsonb_build_object('ok', false, 'data', null,
      'errors', jsonb_build_array(jsonb_build_object('code', 'lop_chu_nhiem_sai', 'params', '{}'::jsonb)));
  end if;
  select coalesce(array_agg(class_name order by class_name), '{}') into v_truoc
  from public.homeroom_class where org_id = p_org and user_id = p_user;
  delete from public.homeroom_class where org_id = p_org and user_id = p_user and not (class_name = any (v_lop));
  insert into public.homeroom_class (org_id, user_id, class_name)
  select p_org, p_user, x from unnest(v_lop) x
  on conflict do nothing;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after)
  values (p_org, v_uid, 'dat_lop_chu_nhiem', 'membership', p_user, to_jsonb(v_truoc), to_jsonb(v_lop));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('lop', to_jsonb(v_lop)));
end $function$;

-- chon_lan_xep: quyền của PA chỉ khi đang mở khoá khẩn cho trường (1 chỗ).
CREATE OR REPLACE FUNCTION public.chon_lan_xep(p_run uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := app.uid();
  r public.allocation_run;
  t public.term;
  v_moi uuid;
  v_cu uuid;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'data', null,
      'errors', jsonb_build_array(jsonb_build_object('code', 'khong_dang_nhap', 'params', '{}'::jsonb)));
  end if;
  if app.chi_doc_dang_bat() then
    return jsonb_build_object('ok', false, 'data', null,
      'errors', jsonb_build_array(jsonb_build_object('code', 'che_do_chi_doc', 'params', '{}'::jsonb)));
  end if;
  select * into r from public.allocation_run where id = p_run;
  if not found or not (public.has_role(r.org_id, array['school_admin']) or app.pa_mo_khoa(r.org_id)) then
    return jsonb_build_object('ok', false, 'data', null,
      'errors', jsonb_build_array(jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb)));
  end if;
  select * into t from public.term where id = r.term_id for update;
  if t.phase not in ('CLOSED', 'DEMAND_REVIEW', 'ALLOCATED') then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object(
      'code', 'sai_giai_doan_xep', 'params', jsonb_build_object('giai_doan', t.phase))));
  end if;
  select id into v_moi from public.allocation_run where term_id = r.term_id order by created_at desc, id desc limit 1;
  if v_moi <> r.id then
    -- Chi lan xep moi nhat (tren du lieu hien tai) duoc cong bo. Muon dung lai lan cu: xep lai (cung hat giong, cung ket qua).
    return jsonb_build_object('ok', false, 'data', null,
      'errors', jsonb_build_array(jsonb_build_object('code', 'khong_phai_lan_moi_nhat', 'params', '{}'::jsonb)));
  end if;
  -- CLB, suc chua, hoc sinh, nguyen vong hay diem doi sau lan xep nay -> ket qua cu khong con dung: phai xep lai.
  if r.dau_van_tay is null or r.dau_van_tay is distinct from app.dau_van_tay_xep(r.term_id) then
    return jsonb_build_object('ok', false, 'data', null,
      'errors', jsonb_build_array(jsonb_build_object('code', 'du_lieu_da_doi', 'params', '{}'::jsonb)));
  end if;
  select id into v_cu from public.allocation_run where term_id = r.term_id and chosen_at is not null;
  update public.allocation_run set chosen_at = null where term_id = r.term_id and chosen_at is not null and id <> r.id;
  update public.allocation_run set chosen_at = now() where id = r.id and chosen_at is null;
  update public.term set allocation_done_at = now() where id = r.term_id;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after)
  values (r.org_id, v_uid, 'chon_lan_xep', 'term', r.term_id, jsonb_build_object('run_id', v_cu),
          jsonb_build_object('run_id', r.id, 'stats', r.stats));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('run_id', r.id));
end $function$;

-- kiem_tra_chuyen: quyền của PA chỉ khi đang mở khoá khẩn cho trường (2 chỗ).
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
end $function$;

-- sao_chep_hoc_ky: quyền của PA chỉ khi đang mở khoá khẩn cho trường (1 chỗ).
CREATE OR REPLACE FUNCTION public.sao_chep_hoc_ky(p_src uuid, p_name text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  if not found or not (app.pa_mo_khoa(s.org_id) or public.has_role(s.org_id, array['school_admin'])) then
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
end $function$;
