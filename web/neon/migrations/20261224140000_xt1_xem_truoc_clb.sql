-- XT1: học sinh đọc về câu lạc bộ TRƯỚC khi mở đăng ký và đánh dấu RIÊNG TƯ.
--
--  term_xem_truoc     công tắc theo học kỳ, chỉ admin trường; mặc định tắt (như cũ).
--  club_gioi_thieu    ba dòng giới thiệu, người phụ trách hoặc admin viết; đọc thẳng chỉ người quản lý CLB.
--  club_quan_tam      dấu của học sinh. KHÔNG ai đọc thẳng được (không có grant); không nhật ký, không số đếm, không xuất.
--  xem_truoc_clb      cửa đọc HẸP cho học sinh đang học ở trường; KHÔNG nới term_readable / club_select.
-- Không có gì ở đây đi vào phân bổ, điểm, nguyện vọng, huy chương hay Sổ nhập (CLAUDE.md rule 2).

create table if not exists public.term_xem_truoc (
  term_id    uuid primary key references public.term (id) on delete cascade,
  bat        boolean not null default false,
  updated_by uuid references neon_auth."user" (id) on delete set null,
  updated_at timestamptz not null default clock_timestamp()
);

create table if not exists public.club_gioi_thieu (
  club_id         uuid primary key references public.club (id) on delete cascade,
  buoi_thuong_lam text not null default '' check (char_length(buoi_thuong_lam) <= 500),
  can_chuan_bi    text not null default '' check (char_length(can_chuan_bi) <= 300),
  nguoi_phu_trach text not null default '' check (char_length(nguoi_phu_trach) <= 100),
  updated_by      uuid references neon_auth."user" (id) on delete set null,
  updated_at      timestamptz not null default clock_timestamp()
);

create table if not exists public.club_quan_tam (
  membership_id uuid not null references public.membership (id) on delete cascade,
  club_id       uuid not null references public.club (id) on delete cascade,
  created_at    timestamptz not null default clock_timestamp(),
  primary key (membership_id, club_id)
);
create index if not exists club_quan_tam_club_idx on public.club_quan_tam (club_id);

alter table public.term_xem_truoc enable row level security;
alter table public.club_gioi_thieu enable row level security;
alter table public.club_quan_tam enable row level security;
revoke all on public.term_xem_truoc, public.club_gioi_thieu, public.club_quan_tam from anonymous, authenticated;
grant all on public.term_xem_truoc, public.club_gioi_thieu, public.club_quan_tam to service_role;
grant select on public.term_xem_truoc, public.club_gioi_thieu to authenticated;
select app.gan_chan_chi_doc('public.term_xem_truoc');
select app.gan_chan_chi_doc('public.club_gioi_thieu');
select app.gan_chan_chi_doc('public.club_quan_tam');

drop policy if exists term_xem_truoc_select on public.term_xem_truoc;
create policy term_xem_truoc_select on public.term_xem_truoc for select to authenticated using (public.term_admin(term_id));
drop policy if exists club_gioi_thieu_select on public.club_gioi_thieu;
create policy club_gioi_thieu_select on public.club_gioi_thieu for select to authenticated
  using (public.is_club_staff(club_id) or public.term_admin(public.club_term_of(club_id)));

create or replace function app.loi_xt1(p_code text) returns jsonb
language sql immutable set search_path = ''
as $$ select jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', p_code, 'params', '{}'::jsonb))) $$;
revoke all on function app.loi_xt1(text) from public;
grant execute on function app.loi_xt1(text) to authenticated, service_role;

-- ------------------------------------------------------------------ công tắc (admin trường)
create or replace function public.dat_xem_truoc(p_term uuid, p_bat boolean) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  t public.term;
  v_cu boolean;
begin
  if app.uid() is null then return app.loi_xt1('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_xt1('che_do_chi_doc'); end if;
  select * into t from public.term where id = p_term;
  if t.id is null or not public.term_admin(p_term) then return app.loi_xt1('khong_du_quyen'); end if;
  if p_bat is null then return app.loi_xt1('du_lieu_sai'); end if;
  if t.phase = 'ARCHIVED' then return app.loi_xt1('hoc_ky_da_luu_tru'); end if;
  select x.bat into v_cu from public.term_xem_truoc x where x.term_id = p_term;
  insert into public.term_xem_truoc (term_id, bat, updated_by) values (p_term, p_bat, app.uid())
  on conflict (term_id) do update set bat = excluded.bat, updated_by = excluded.updated_by, updated_at = clock_timestamp();
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after)
  values (t.org_id, app.uid(), 'dat_xem_truoc', 'term', p_term,
          jsonb_build_object('bat', coalesce(v_cu, false)), jsonb_build_object('bat', p_bat));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('bat', p_bat));
end $$;

-- ------------------------------------------------------------------ giới thiệu (người phụ trách CLB hoặc admin trường)
create or replace function public.luu_gioi_thieu_clb(p_club uuid, p_mo_ta text, p_buoi_thuong_lam text, p_can_chuan_bi text,
                                                     p_nguoi_phu_trach text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  c public.club;
  t public.term;
  v_mo text := btrim(p_mo_ta);   -- null = giữ mô tả đang có
  v_a  text := btrim(coalesce(p_buoi_thuong_lam, ''));
  v_b  text := btrim(coalesce(p_can_chuan_bi, ''));
  v_c  text := btrim(coalesce(p_nguoi_phu_trach, ''));
begin
  if app.uid() is null then return app.loi_xt1('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_xt1('che_do_chi_doc'); end if;
  select * into c from public.club where id = p_club;
  if c.id is null or not (public.is_club_staff(p_club) or public.term_admin(c.term_id)) then return app.loi_xt1('khong_du_quyen'); end if;
  select * into t from public.term where id = c.term_id;
  if t.phase = 'ARCHIVED' then return app.loi_xt1('hoc_ky_da_luu_tru'); end if;
  if char_length(v_mo) > 500 or char_length(v_a) > 500 or char_length(v_b) > 300 or char_length(v_c) > 100 then
    return app.loi_xt1('du_lieu_sai');
  end if;
  update public.club set description = v_mo where id = p_club and v_mo is not null and description is distinct from v_mo;
  insert into public.club_gioi_thieu (club_id, buoi_thuong_lam, can_chuan_bi, nguoi_phu_trach, updated_by)
  values (p_club, v_a, v_b, v_c, app.uid())
  on conflict (club_id) do update set buoi_thuong_lam = excluded.buoi_thuong_lam, can_chuan_bi = excluded.can_chuan_bi,
    nguoi_phu_trach = excluded.nguoi_phu_trach, updated_by = excluded.updated_by, updated_at = clock_timestamp();
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id)
  values (t.org_id, app.uid(), 'luu_gioi_thieu_clb', 'club', p_club);
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('club_id', p_club));
end $$;

-- ------------------------------------------------------------------ học sinh
-- membership học sinh đang học của người gọi ở trường p_org (null nếu không phải)
create or replace function app.xt1_hoc_sinh(p_org uuid) returns uuid
language sql stable security definer set search_path = ''
as $$
  select m.id from public.membership m
   where m.org_id = p_org and m.user_id = app.uid() and m.role = 'student' and m.status = 'active'
$$;
revoke all on function app.xt1_hoc_sinh(uuid) from public;

-- học kỳ xem trước được: đang OPEN, hoặc PRECHECK đã bật công tắc
create or replace function app.xt1_xem_duoc(p_term uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.term t left join public.term_xem_truoc x on x.term_id = t.id
     where t.id = p_term and (t.phase = 'OPEN' or (t.phase = 'PRECHECK' and coalesce(x.bat, false))))
$$;
revoke all on function app.xt1_xem_duoc(uuid) from public;

create or replace function public.xem_truoc_clb(p_org uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_tv uuid;
  t public.term;
  v_buoi jsonb;
  v_clb jsonb;
begin
  if app.uid() is null then return app.loi_xt1('khong_dang_nhap'); end if;
  v_tv := app.xt1_hoc_sinh(p_org);
  if v_tv is null then return app.loi_xt1('khong_du_quyen'); end if;
  select * into t from public.term k where k.org_id = p_org and app.xt1_xem_duoc(k.id) order by k.created_at desc, k.id limit 1;
  if t.id is null then return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', null); end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'label', d.label, 'weekday', d.weekday)
                            order by d.weekday nulls last, d.label, d.id), '[]'::jsonb)
    into v_buoi from public.session_day d where d.term_id = t.id;
  -- CHỈ các trường liệt kê ở đây: không setup_answers, không mã nhân sự, không số đăng ký
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', c.id, 'day_id', c.day_id, 'name', c.name, 'type', c.type, 'description', c.description,
           'capacity', c.capacity, 'room_capacity', c.room_capacity,
           'buoi_thuong_lam', coalesce(g.buoi_thuong_lam, ''), 'can_chuan_bi', coalesce(g.can_chuan_bi, ''),
           'nguoi_phu_trach', coalesce(g.nguoi_phu_trach, ''),
           'quan_tam', exists (select 1 from public.club_quan_tam q where q.membership_id = v_tv and q.club_id = c.id))
         order by c.name, c.id), '[]'::jsonb)
    into v_clb
    from public.club c left join public.club_gioi_thieu g on g.club_id = c.id
   where c.term_id = t.id and c.approved;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'term', jsonb_build_object('id', t.id, 'name', t.name, 'phase', t.phase),
    'bat', coalesce((select x.bat from public.term_xem_truoc x where x.term_id = t.id), false),
    'buoi', v_buoi, 'clb', v_clb));
end $$;

-- chỉ thêm / bỏ dấu của CHÍNH mình; không ghi nhật ký (ghi là lộ dấu)
create or replace function public.danh_dau_clb(p_club uuid, p_danh_dau boolean) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  c public.club;
  v_tv uuid;
begin
  if app.uid() is null then return app.loi_xt1('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_xt1('che_do_chi_doc'); end if;
  if p_danh_dau is null then return app.loi_xt1('du_lieu_sai'); end if;
  select * into c from public.club where id = p_club;
  if c.id is not null then
    v_tv := app.xt1_hoc_sinh((select t.org_id from public.term t where t.id = c.term_id));
  end if;
  if v_tv is null or not c.approved or not app.xt1_xem_duoc(c.term_id) then return app.loi_xt1('khong_du_quyen'); end if;
  if p_danh_dau then
    insert into public.club_quan_tam (membership_id, club_id) values (v_tv, p_club) on conflict do nothing;
  else
    delete from public.club_quan_tam where membership_id = v_tv and club_id = p_club;
  end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('club_id', p_club, 'quan_tam', p_danh_dau));
end $$;

revoke all on function public.dat_xem_truoc(uuid, boolean), public.luu_gioi_thieu_clb(uuid, text, text, text, text),
  public.xem_truoc_clb(uuid), public.danh_dau_clb(uuid, boolean) from public, anonymous, authenticated;
grant execute on function public.dat_xem_truoc(uuid, boolean), public.luu_gioi_thieu_clb(uuid, text, text, text, text),
  public.xem_truoc_clb(uuid), public.danh_dau_clb(uuid, boolean) to authenticated, service_role;

-- ------------------------------------------------------------------ sao chép học kỳ: giữ nguyên bản QL2, chép thêm giới thiệu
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
                           max_groups, approved, setup_answers, created_by, goc_id)
    select cm.new_id, v_new, dm.new_id, c.name, c.description, c.photo_path, c.type, c.capacity, c.room_capacity, c.min_members,
           c.max_groups, c.type <> 'SELECTIVE', c.setup_answers, app.uid(), c.goc_id
    from public.club c
    join pg_temp.w3_club_map cm on cm.old_id = c.id
    join pg_temp.w3_day_map dm on dm.old_id = c.day_id;
  get diagnostics n_clubs = row_count;

  -- XT1: chép phần giới thiệu; KHÔNG chép dấu của học sinh và công tắc xem trước
  insert into public.club_gioi_thieu (club_id, buoi_thuong_lam, can_chuan_bi, nguoi_phu_trach, updated_by)
    select cm.new_id, g.buoi_thuong_lam, g.can_chuan_bi, g.nguoi_phu_trach, app.uid()
    from public.club_gioi_thieu g join pg_temp.w3_club_map cm on cm.old_id = g.club_id;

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
