-- QL2: «Hồ sơ CLB» — cùng một CLB qua các học kỳ, lịch sử và ghi chú bàn giao của giáo viên.
--
--  club_goc                  một "CLB gốc" của trường; club.goc_id trỏ tới nó. Mỗi CLB mới tự có một bản riêng (trigger).
--                            Máy khách KHÔNG đổi được goc_id: chỉ các hàm dưới đây (và sao_chep_hoc_ky) đặt.
--  app.ql2_lap_ho_so()       lấp dữ liệu cũ: đi theo term.copied_from từ kỳ cũ nhất, chỉ nối khi tên CLB xuất hiện đúng MỘT lần
--                            ở cả kỳ nguồn và bản sao. Mơ hồ thì mỗi CLB một hồ sơ. Không đoán tên giữa hai kỳ không liên quan.
--  public.noi_ho_so_clb / tach_ho_so_clb   admin trường, cùng trường, có ghi nhật ký.
--  club_ban_giao             ghi chú bàn giao (việc làm tốt, khó khăn, gợi ý); giữ tới khi admin hoặc tác giả xoá.
--                            Nhật ký KHÔNG chép nội dung ghi chú. Không nằm trong xuất nghiên cứu (LT3).
--  public.ho_so_clb(club)    lịch sử theo học kỳ + ghi chú; không có tên hay mã học sinh.
-- Không có gì ở đây đi vào phân bổ (CLAUDE.md rule 2).

create table if not exists public.club_goc (
  id         uuid primary key default gen_random_uuid(),
  org_id     uuid not null references public.organization (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 200),
  created_at timestamptz not null default clock_timestamp()
);
create index if not exists club_goc_org_idx on public.club_goc (org_id);

alter table public.club add column if not exists goc_id uuid references public.club_goc (id) on delete set null;
create unique index if not exists club_term_goc_uq on public.club (term_id, goc_id);
create index if not exists club_goc_id_idx on public.club (goc_id);

create table if not exists public.club_ban_giao (
  id         uuid primary key default gen_random_uuid(),
  org_id     uuid not null references public.organization (id) on delete cascade,
  goc_id     uuid not null references public.club_goc (id) on delete cascade,
  club_id    uuid references public.club (id) on delete set null,
  term_name  text not null,
  author_id  uuid references neon_auth."user" (id) on delete set null,
  viec_tot   text not null default '' check (char_length(viec_tot) <= 1000),
  kho_khan   text not null default '' check (char_length(kho_khan) <= 1000),
  goi_y      text not null default '' check (char_length(goi_y) <= 1000),
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp(),
  check (btrim(viec_tot || kho_khan || goi_y) <> '')
);
create index if not exists club_ban_giao_goc_idx on public.club_ban_giao (goc_id);

alter table public.club_goc enable row level security;
alter table public.club_ban_giao enable row level security;
revoke all on public.club_goc, public.club_ban_giao from anonymous, authenticated;
grant all on public.club_goc, public.club_ban_giao to service_role;
select app.gan_chan_chi_doc('public.club_goc');
select app.gan_chan_chi_doc('public.club_ban_giao');

create or replace function app.loi_ql2(p_code text, p_params jsonb default '{}'::jsonb) returns jsonb
language sql immutable set search_path = ''
as $$ select jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', p_code, 'params', p_params))) $$;
revoke all on function app.loi_ql2(text, jsonb) from public;
grant execute on function app.loi_ql2(text, jsonb) to authenticated, service_role;

-- ------------------------------------------------------------------ giữ goc_id
-- chạy với quyền người gọi để biết có phải máy khách ghi thẳng không (hàm security definer và khoá ngoại chạy bằng chủ sở hữu)
create or replace function app.chan_doi_goc() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if current_user in ('anonymous', 'authenticated')
     and ((tg_op = 'INSERT' and new.goc_id is not null) or (tg_op = 'UPDATE' and new.goc_id is distinct from old.goc_id)) then
    raise exception 'club: goc_id is set by the server only' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function app.chan_doi_goc() from public;

create or replace function app.tao_goc() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_org uuid;
begin
  select t.org_id into v_org from public.term t where t.id = new.term_id;
  if v_org is null then return new; end if;   -- khoá ngoại term sẽ báo lỗi
  if tg_op = 'INSERT' and new.goc_id is null then
    insert into public.club_goc (org_id, name) values (v_org, new.name) returning id into new.goc_id;
  elsif new.goc_id is not null and not exists (select 1 from public.club_goc g where g.id = new.goc_id and g.org_id = v_org) then
    raise exception 'club: goc_id must belong to the same school' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function app.tao_goc() from public;

drop trigger if exists club_goc_1_chan on public.club;
create trigger club_goc_1_chan before insert or update on public.club for each row execute function app.chan_doi_goc();
drop trigger if exists club_goc_2_tao on public.club;
create trigger club_goc_2_tao before insert or update of goc_id on public.club for each row execute function app.tao_goc();

-- hồ sơ không còn CLB và không còn ghi chú thì bỏ
create or replace function app.don_goc(p_goc uuid) returns void
language sql security definer set search_path = ''
as $$
  delete from public.club_goc g where g.id = p_goc
     and not exists (select 1 from public.club c where c.goc_id = g.id)
     and not exists (select 1 from public.club_ban_giao b where b.goc_id = g.id)
$$;
revoke all on function app.don_goc(uuid) from public;

create or replace function app.don_goc_sau_xoa() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform app.don_goc(old.goc_id);
  return null;
end $$;
revoke all on function app.don_goc_sau_xoa() from public;
drop trigger if exists club_goc_3_don on public.club;
create trigger club_goc_3_don after delete on public.club for each row execute function app.don_goc_sau_xoa();

-- ------------------------------------------------------------------ lấp dữ liệu cũ (chạy lại không đổi gì)
create or replace function app.ql2_lap_ho_so() returns void
language plpgsql security definer set search_path = ''
as $$
declare
  r record;
  c record;
  v_goc uuid;
begin
  for r in
    with recursive sau as (
      select t.id, t.copied_from, 0 as do_sau from public.term t where t.copied_from is null
      union all
      select t.id, t.copied_from, s.do_sau + 1 from public.term t join sau s on t.copied_from = s.id
    )
    select t.id, t.org_id, t.copied_from from public.term t left join sau s on s.id = t.id
     order by coalesce(s.do_sau, 0), t.created_at, t.id
  loop
    for c in select k.id, k.name from public.club k where k.term_id = r.id and k.goc_id is null order by k.name, k.id loop
      v_goc := null;
      if r.copied_from is not null
         and (select count(*) from public.club x where x.term_id = r.id and x.name = c.name) = 1
         and (select count(*) from public.club x where x.term_id = r.copied_from and x.name = c.name) = 1 then
        select x.goc_id into v_goc from public.club x where x.term_id = r.copied_from and x.name = c.name;
        if exists (select 1 from public.club x where x.term_id = r.id and x.goc_id = v_goc) then v_goc := null; end if;
      end if;
      if v_goc is null then
        insert into public.club_goc (org_id, name) values (r.org_id, c.name) returning id into v_goc;
      end if;
      update public.club set goc_id = v_goc where id = c.id;
    end loop;
  end loop;
end $$;
revoke all on function app.ql2_lap_ho_so() from public;

select app.ql2_lap_ho_so();

-- ------------------------------------------------------------------ sao chép học kỳ: giữ nguyên bản LT4, chỉ chép thêm goc_id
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

-- ------------------------------------------------------------------ nối / tách
-- Gán CLB sang hồ sơ khác (đã kiểm quyền ở hàm gọi); ghi chú viết về CLB này đi theo; bỏ hồ sơ cũ nếu trống.
create or replace function app.chuyen_goc(p_club uuid, p_goc uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_cu uuid;
begin
  select c.goc_id into v_cu from public.club c where c.id = p_club for update;
  update public.club set goc_id = p_goc where id = p_club;
  update public.club_ban_giao set goc_id = p_goc where club_id = p_club;
  perform app.don_goc(v_cu);
end $$;
revoke all on function app.chuyen_goc(uuid, uuid) from public;

create or replace function public.noi_ho_so_clb(p_club uuid, p_goc uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  c public.club;
  v_org uuid;
begin
  if app.uid() is null then return app.loi_ql2('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_ql2('che_do_chi_doc'); end if;
  select * into c from public.club where id = p_club;
  if c.id is null or not public.term_admin(c.term_id) then return app.loi_ql2('khong_du_quyen'); end if;
  select t.org_id into v_org from public.term t where t.id = c.term_id;
  if not exists (select 1 from public.club_goc g where g.id = p_goc and g.org_id = v_org) then return app.loi_ql2('khong_du_quyen'); end if;
  if exists (select 1 from public.club x where x.term_id = c.term_id and x.goc_id = p_goc and x.id <> p_club) then
    return app.loi_ql2('ho_so_trung_hoc_ky');
  end if;
  if c.goc_id is distinct from p_goc then
    perform app.chuyen_goc(p_club, p_goc);
    insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after)
    values (v_org, app.uid(), 'noi_ho_so_clb', 'club', p_club, jsonb_build_object('goc_id', c.goc_id), jsonb_build_object('goc_id', p_goc));
  end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('goc_id', p_goc));
end $$;

create or replace function public.tach_ho_so_clb(p_club uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  c public.club;
  v_org uuid;
  v_moi uuid;
begin
  if app.uid() is null then return app.loi_ql2('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_ql2('che_do_chi_doc'); end if;
  select * into c from public.club where id = p_club;
  if c.id is null or not public.term_admin(c.term_id) then return app.loi_ql2('khong_du_quyen'); end if;
  select t.org_id into v_org from public.term t where t.id = c.term_id;
  insert into public.club_goc (org_id, name) values (v_org, c.name) returning id into v_moi;
  perform app.chuyen_goc(p_club, v_moi);
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after)
  values (v_org, app.uid(), 'tach_ho_so_clb', 'club', p_club, jsonb_build_object('goc_id', c.goc_id), jsonb_build_object('goc_id', v_moi));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('goc_id', v_moi));
end $$;

-- ------------------------------------------------------------------ ghi chú bàn giao
create or replace function public.them_ban_giao(p_club uuid, p_viec_tot text, p_kho_khan text, p_goi_y text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  c public.club;
  t public.term;
  v_a text := btrim(coalesce(p_viec_tot, ''));
  v_b text := btrim(coalesce(p_kho_khan, ''));
  v_c text := btrim(coalesce(p_goi_y, ''));
  v_id uuid;
begin
  if app.uid() is null then return app.loi_ql2('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_ql2('che_do_chi_doc'); end if;
  select * into c from public.club where id = p_club;
  if c.id is null or not app.duoc_diem_danh(p_club) then return app.loi_ql2('khong_du_quyen'); end if;
  if v_a || v_b || v_c = '' or char_length(v_a) > 1000 or char_length(v_b) > 1000 or char_length(v_c) > 1000 then
    return app.loi_ql2('du_lieu_sai');
  end if;
  select * into t from public.term where id = c.term_id;
  insert into public.club_ban_giao (org_id, goc_id, club_id, term_name, author_id, viec_tot, kho_khan, goi_y)
  values (t.org_id, c.goc_id, c.id, t.name, app.uid(), v_a, v_b, v_c) returning id into v_id;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (t.org_id, app.uid(), 'them_ban_giao', 'club_ban_giao', v_id, jsonb_build_object('club_id', c.id));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('id', v_id));
end $$;

-- admin của trường, hoặc chính tác giả khi còn phụ trách một CLB trên hồ sơ
create or replace function app.duoc_sua_ban_giao(p_id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.club_ban_giao b
     where b.id = p_id
       and (public.has_role(b.org_id, array['school_admin']) or app.pa_mo_khoa(b.org_id)
            or (b.author_id = app.uid() and exists (select 1 from public.club c where c.goc_id = b.goc_id and public.is_club_staff(c.id)))))
$$;
revoke all on function app.duoc_sua_ban_giao(uuid) from public;

create or replace function public.sua_ban_giao(p_id uuid, p_viec_tot text, p_kho_khan text, p_goi_y text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_org uuid;
  v_a text := btrim(coalesce(p_viec_tot, ''));
  v_b text := btrim(coalesce(p_kho_khan, ''));
  v_c text := btrim(coalesce(p_goi_y, ''));
begin
  if app.uid() is null then return app.loi_ql2('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_ql2('che_do_chi_doc'); end if;
  if not app.duoc_sua_ban_giao(p_id) then return app.loi_ql2('khong_du_quyen'); end if;
  if v_a || v_b || v_c = '' or char_length(v_a) > 1000 or char_length(v_b) > 1000 or char_length(v_c) > 1000 then
    return app.loi_ql2('du_lieu_sai');
  end if;
  update public.club_ban_giao set viec_tot = v_a, kho_khan = v_b, goi_y = v_c, updated_at = clock_timestamp()
   where id = p_id returning org_id into v_org;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id)
  values (v_org, app.uid(), 'sua_ban_giao', 'club_ban_giao', p_id);
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('id', p_id));
end $$;

create or replace function public.xoa_ban_giao(p_id uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_org uuid;
  v_goc uuid;
begin
  if app.uid() is null then return app.loi_ql2('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_ql2('che_do_chi_doc'); end if;
  if not app.duoc_sua_ban_giao(p_id) then return app.loi_ql2('khong_du_quyen'); end if;
  delete from public.club_ban_giao where id = p_id returning org_id, goc_id into v_org, v_goc;
  perform app.don_goc(v_goc);
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id)
  values (v_org, app.uid(), 'xoa_ban_giao', 'club_ban_giao', p_id);
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('id', p_id));
end $$;

-- ------------------------------------------------------------------ đọc hồ sơ
create or replace function public.ho_so_clb(p_club uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  c public.club;
  v_org uuid;
  v_admin boolean;
  v_ky jsonb;
  v_ghi jsonb;
  v_ung jsonb := '[]'::jsonb;
begin
  select * into c from public.club where id = p_club;
  if app.uid() is null or c.id is null then return app.loi_ql2('khong_du_quyen'); end if;
  v_admin := public.term_admin(c.term_id);
  if not v_admin and not exists (select 1 from public.club x where x.goc_id = c.goc_id and public.is_club_staff(x.id)) then
    return app.loi_ql2('khong_du_quyen');
  end if;
  select t.org_id into v_org from public.term t where t.id = c.term_id;

  -- số liệu chỉ có từ khi công bố (trước đó là null, không phải 0)
  select coalesce(jsonb_agg(jsonb_build_object(
           'club_id', k.id, 'term_id', t.id, 'term_name', t.name, 'phase', t.phase, 'name', k.name, 'buoi', d.label,
           'type', k.type, 'capacity', k.capacity,
           'so_em', case when x.co then (select count(*) from app.cho_hien_tai(t.id) h where h.club_id = k.id) end,
           'so_buoi', case when x.co then (select count(*) from public.attendance_session s where s.club_id = k.id) end,
           'ti_le', case when x.co then (select round((count(*) filter (where m.trang_thai = 'co_mat'))::numeric / nullif(count(*), 0), 4)
                                           from public.attendance_mark m where m.club_id = k.id) end,
           'khao_sat', case when exists (select 1 from app.khao_sat_clb_hien(t.id) h where h.club_id = k.id)
                            then app.khao_sat_gop(t.id, k.id) end)
         order by t.created_at desc, t.id), '[]'::jsonb)
    into v_ky
    from public.club k
    join public.term t on t.id = k.term_id
    join public.session_day d on d.id = k.day_id
    cross join lateral (select t.phase in ('PUBLISHED', 'APPEAL', 'MONITORING', 'ARCHIVED') as co) x
   where k.goc_id = c.goc_id;

  select coalesce(jsonb_agg(jsonb_build_object(
           'id', b.id, 'ky', b.term_name, 'viec_tot', b.viec_tot, 'kho_khan', b.kho_khan, 'goi_y', b.goi_y,
           'tac_gia', coalesce(p.full_name, ''), 'created_at', b.created_at, 'updated_at', b.updated_at,
           'cua_toi', coalesce(b.author_id = app.uid(), false), 'duoc_sua', app.duoc_sua_ban_giao(b.id))
         order by b.created_at desc, b.id), '[]'::jsonb)
    into v_ghi
    from public.club_ban_giao b left join public.profile p on p.user_id = b.author_id
   where b.goc_id = c.goc_id;

  -- ứng viên để nối (chỉ admin): hồ sơ cùng trường chưa có CLB nào ở học kỳ này
  if v_admin then
    select coalesce(jsonb_agg(jsonb_build_object('goc_id', y.id, 'name', y.name, 'ky', y.ky) order by y.name, y.ky, y.id), '[]'::jsonb)
      into v_ung
      -- kể cả hồ sơ chỉ còn ghi chú (CLB đã bị xoá), để admin nối lại được
      from (select g.id,
                   coalesce((array_agg(k.name order by t.created_at desc) filter (where k.id is not null))[1], g.name) as name,
                   coalesce(string_agg(t.name, ', ' order by t.created_at desc),
                            (select string_agg(distinct b.term_name, ', ') from public.club_ban_giao b where b.goc_id = g.id), '') as ky
              from public.club_goc g
              left join public.club k on k.goc_id = g.id
              left join public.term t on t.id = k.term_id
             where g.org_id = v_org and g.id <> c.goc_id
               and not exists (select 1 from public.club z where z.goc_id = g.id and z.term_id = c.term_id)
             group by g.id) y;
  end if;

  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'clb', jsonb_build_object('id', c.id, 'name', c.name, 'term_id', c.term_id), 'la_admin', v_admin,
    'them_duoc', app.duoc_diem_danh(p_club), 'ky', v_ky, 'ghi_chu', v_ghi, 'ung_vien', v_ung));
end $$;

revoke all on function public.noi_ho_so_clb(uuid, uuid), public.tach_ho_so_clb(uuid), public.them_ban_giao(uuid, text, text, text),
  public.sua_ban_giao(uuid, text, text, text), public.xoa_ban_giao(uuid), public.ho_so_clb(uuid) from public, anonymous, authenticated;
grant execute on function public.noi_ho_so_clb(uuid, uuid), public.tach_ho_so_clb(uuid), public.them_ban_giao(uuid, text, text, text),
  public.sua_ban_giao(uuid, text, text, text), public.xoa_ban_giao(uuid), public.ho_so_clb(uuid) to authenticated, service_role;
