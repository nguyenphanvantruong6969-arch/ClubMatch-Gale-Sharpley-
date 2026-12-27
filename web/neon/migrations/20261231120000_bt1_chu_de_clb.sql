-- BT1: chủ đề của câu lạc bộ, để học sinh thấy hình đúng chủ đề bên cạnh tên (DESIGN.md, luật V1 đến V4).
--
--  club_gioi_thieu.chu_de   mã chủ đề; null = chưa ai chọn. Danh sách mã nằm ở ứng dụng (web/src/lib/xem_truoc/chu_de.ts):
--                           CSDL chỉ giữ dạng mã, nên thêm một chủ đề mới không cần migration.
--  dat_chu_de_clb           người phụ trách CLB hoặc admin trường chọn, một hay nhiều CLB một lần; tất cả hoặc không gì cả.
--  xem_truoc_clb            trả thêm chu_de cho học sinh. sao_chep_hoc_ky chép thêm chu_de.
-- Chỉ để hiển thị: không đi vào phân bổ, điểm, nguyện vọng, huy chương hay Sổ nhập (CLAUDE.md rule 2).
-- Chạy lại không đổi gì. Chưa chạy migration thì web vẫn mở như cũ, chỉ không có ô chọn chủ đề.

alter table public.club_gioi_thieu add column if not exists chu_de text;
alter table public.club_gioi_thieu drop constraint if exists club_gioi_thieu_chu_de_dang;
alter table public.club_gioi_thieu add constraint club_gioi_thieu_chu_de_dang check (chu_de ~ '^[a-z_]{2,30}$');

-- p_chu_de[i] là chủ đề của p_club[i]; chuỗi trống = bỏ chủ đề.
create or replace function public.dat_chu_de_clb(p_club uuid[], p_chu_de text[]) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  n integer := coalesce(cardinality(p_club), 0);
begin
  if app.uid() is null then return app.loi_xt1('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_xt1('che_do_chi_doc'); end if;
  if n < 1 or n > 200 then return app.loi_xt1('du_lieu_sai'); end if;
  if exists (select 1 from unnest(p_club) x(id) left join public.club c on c.id = x.id
              where c.id is null or not (public.is_club_staff(c.id) or public.term_admin(c.term_id))) then
    return app.loi_xt1('khong_du_quyen');
  end if;
  if exists (select 1 from public.club c join public.term t on t.id = c.term_id where c.id = any (p_club) and t.phase = 'ARCHIVED') then
    return app.loi_xt1('hoc_ky_da_luu_tru');
  end if;
  if n <> coalesce(cardinality(p_chu_de), 0) or n <> (select count(distinct x.id) from unnest(p_club) x(id))
     or exists (select 1 from unnest(p_chu_de) x(ma) where x.ma is null or (x.ma <> '' and x.ma !~ '^[a-z_]{2,30}$')) then
    return app.loi_xt1('du_lieu_sai');
  end if;
  with doi as (
    insert into public.club_gioi_thieu as g (club_id, chu_de, updated_by)
    select x.id, nullif(x.ma, ''), app.uid() from unnest(p_club, p_chu_de) x(id, ma)
     where x.ma <> '' or exists (select 1 from public.club_gioi_thieu k where k.club_id = x.id)
    on conflict (club_id) do update set chu_de = excluded.chu_de, updated_by = excluded.updated_by, updated_at = clock_timestamp()
     where g.chu_de is distinct from excluded.chu_de
    returning g.club_id, g.chu_de
  )
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  select t.org_id, app.uid(), 'dat_chu_de_clb', 'club', d.club_id, jsonb_build_object('chu_de', d.chu_de)
    from doi d join public.club c on c.id = d.club_id join public.term t on t.id = c.term_id;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('so', n));
end $$;
revoke all on function public.dat_chu_de_clb(uuid[], text[]) from public, anonymous, authenticated;
grant execute on function public.dat_chu_de_clb(uuid[], text[]) to authenticated, service_role;

-- ------------------------------------------------------------------ học sinh: giữ nguyên bản XT1, trả thêm chu_de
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
           'nguoi_phu_trach', coalesce(g.nguoi_phu_trach, ''), 'chu_de', g.chu_de,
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

-- ------------------------------------------------------------------ sao chép học kỳ: giữ nguyên bản XT1, chép thêm chu_de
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

  -- XT1, BT1: chép phần giới thiệu và chủ đề; KHÔNG chép dấu của học sinh và công tắc xem trước
  insert into public.club_gioi_thieu (club_id, buoi_thuong_lam, can_chuan_bi, nguoi_phu_trach, chu_de, updated_by)
    select cm.new_id, g.buoi_thuong_lam, g.can_chuan_bi, g.nguoi_phu_trach, g.chu_de, app.uid()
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
