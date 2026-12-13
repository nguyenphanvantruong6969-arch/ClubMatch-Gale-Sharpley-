-- B1: giao vien chu nhiem xem tien do dang ky cua lop minh va in danh sach em chua nop.
--   * public.homeroom_class (org, giao vien, ten lop): admin truong/PA gan qua dat_lop_chu_nhiem; giao vien chi doc dong cua minh.
--   * public.dat_lop_chu_nhiem(org, user, lop[]): thay ca bo lop cua mot giao vien chu nhiem active; ghi audit_log.
--   * public.danh_sach_chu_nhiem(org): admin xem giao vien chu nhiem active kem email va lop.
--   * public.tien_do_lop(term): giao vien chu nhiem (chi lop duoc gan) hoac admin/PA (moi lop) doc trang thai nop cua
--     hoc sinh active: chua mo / nhap / da nop, kem gio nop. Khong lo nguyen vong. Quyen doc moi nay chi qua ham nay,
--     khong mo RLS cua profile/registration cho homeroom.
-- Tra {ok, data, errors}. Bang moi gan trigger chi doc (A6).

create table if not exists public.homeroom_class (
  org_id     uuid not null references public.organization (id) on delete cascade,
  user_id    uuid not null references neon_auth."user" (id) on delete cascade,
  class_name text not null check (char_length(class_name) between 1 and 64),
  created_at timestamptz not null default now(),
  primary key (org_id, user_id, class_name)
);
create index if not exists homeroom_class_org_lop_idx on public.homeroom_class (org_id, class_name);
create index if not exists membership_org_lop_idx on public.membership (org_id, class_name) where role = 'student';

alter table public.homeroom_class enable row level security;
drop policy if exists homeroom_class_select on public.homeroom_class;
create policy homeroom_class_select on public.homeroom_class for select to authenticated
  using (user_id = (select app.uid()) or public.has_role(org_id, array['school_admin']) or public.is_platform_admin());
revoke all on public.homeroom_class from anonymous, authenticated;
grant select on public.homeroom_class to authenticated;
grant all on public.homeroom_class to service_role;
select app.gan_chan_chi_doc('public.homeroom_class');

create or replace function public.dat_lop_chu_nhiem(p_org uuid, p_user uuid, p_lop text[]) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  v_lop text[];
  v_truoc text[];
begin
  if v_uid is null or p_org is null
     or not (public.has_role(p_org, array['school_admin']) or public.is_platform_admin()) then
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
end $$;

create or replace function public.danh_sach_chu_nhiem(p_org uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if app.uid() is null or p_org is null
     or not (public.has_role(p_org, array['school_admin']) or public.is_platform_admin()) then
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
end $$;

create or replace function public.tien_do_lop(p_term uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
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
  v_admin := public.has_role(v_term.org_id, array['school_admin']) or public.is_platform_admin();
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
end $$;

revoke all on function public.dat_lop_chu_nhiem(uuid, uuid, text[]), public.danh_sach_chu_nhiem(uuid), public.tien_do_lop(uuid)
  from public, anonymous, authenticated;
grant execute on function public.dat_lop_chu_nhiem(uuid, uuid, text[]), public.danh_sach_chu_nhiem(uuid), public.tien_do_lop(uuid)
  to authenticated, service_role;
