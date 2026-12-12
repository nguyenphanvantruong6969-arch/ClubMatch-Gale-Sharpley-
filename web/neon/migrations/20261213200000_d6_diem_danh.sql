-- D6: điểm danh từng buổi CLB và trả chỗ sau 2 trong 3 buổi vắng không phép.
--
--  attendance_session   một buổi sinh hoạt của một CLB (một ngày); unique (club, ngay).
--  attendance_mark      mỗi em đang giữ chỗ ở CLB: co_mat | vang (không phép) | vang_phep.
--  public.clb_diem_danh(term)          CLB người gọi được điểm danh (admin: mọi CLB; giáo viên CLB: CLB mình), kèm số buổi
--                                      và số em đủ điều kiện trả chỗ.
--  public.diem_danh_clb(club)          danh sách em đang giữ chỗ (C6: chỗ hiện tại), 6 buổi gần nhất và mỗi em vắng mấy
--                                      trong 3 buổi gần nhất của em.
--  public.diem_danh(club, ngay, marks) ghi / sửa một buổi; chỉ em đang giữ chỗ; ngày không ở tương lai, không quá 120 ngày.
--                                      Em mới bị ghi vắng không phép được báo (`vang_canh_bao`).
--  public.tra_cho_do_vang(club, ms)    giáo viên CLB hoặc admin xác nhận trả chỗ khi em vắng không phép >= 2 trong 3 buổi gần
--                                      nhất; ghi placement_change ly_do 'vang', báo em (`tra_cho_vang`), mời người kế tiếp (C6).
-- Không tự trả chỗ: luôn cần người bấm, vì có thể có lý do mà giáo viên biết. Chỉ PUBLISHED / APPEAL / MONITORING.

alter table public.placement_change drop constraint if exists placement_change_ly_do_check;
alter table public.placement_change add constraint placement_change_ly_do_check
  check (ly_do in ('nhan_loi_moi', 'tra_cho', 'vang'));

create table if not exists public.attendance_session (
  id          uuid primary key default gen_random_uuid(),
  term_id     uuid not null references public.term (id) on delete cascade,
  club_id     uuid not null references public.club (id) on delete cascade,
  ngay        date not null,
  created_by  uuid,
  created_at  timestamptz not null default clock_timestamp(),
  unique (club_id, ngay)
);

create table if not exists public.attendance_mark (
  session_id    uuid not null references public.attendance_session (id) on delete cascade,
  term_id       uuid not null references public.term (id) on delete cascade,
  club_id       uuid not null references public.club (id) on delete cascade,
  membership_id uuid not null references public.membership (id) on delete cascade,
  trang_thai    text not null check (trang_thai in ('co_mat', 'vang', 'vang_phep')),
  set_by        uuid,
  at            timestamptz not null default clock_timestamp(),
  primary key (session_id, membership_id)
);
create index if not exists attendance_mark_ms_idx on public.attendance_mark (membership_id, club_id);

alter table public.attendance_session enable row level security;
alter table public.attendance_mark enable row level security;
drop policy if exists attendance_session_select on public.attendance_session;
create policy attendance_session_select on public.attendance_session for select to authenticated
  using (public.term_admin(term_id) or public.is_club_staff(club_id)
         or exists (select 1 from public.attendance_mark k join public.membership m on m.id = k.membership_id
                     where k.session_id = attendance_session.id and m.user_id = app.uid()));
drop policy if exists attendance_mark_select on public.attendance_mark;
create policy attendance_mark_select on public.attendance_mark for select to authenticated
  using (public.term_admin(term_id) or public.is_club_staff(club_id)
         or exists (select 1 from public.membership m where m.id = membership_id and m.user_id = app.uid()));
revoke all on public.attendance_session, public.attendance_mark from anonymous, authenticated;
grant select on public.attendance_session, public.attendance_mark to authenticated;
grant all on public.attendance_session, public.attendance_mark to service_role;
select app.gan_chan_chi_doc('public.attendance_session');
select app.gan_chan_chi_doc('public.attendance_mark');

create or replace function app.loi_d6(p_code text, p_params jsonb default '{}'::jsonb) returns jsonb
language sql immutable set search_path = ''
as $$ select jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', p_code, 'params', p_params))) $$;
revoke all on function app.loi_d6(text, jsonb) from public;
grant execute on function app.loi_d6(text, jsonb) to authenticated, service_role;

-- Số buổi vắng không phép trong 3 buổi gần nhất có điểm danh của em ở CLB.
create or replace function app.vang_gan_day(p_club uuid, p_ms uuid) returns integer
language sql stable security definer set search_path = ''
as $$
  select count(*) filter (where x.trang_thai = 'vang')::integer
    from (select k.trang_thai from public.attendance_mark k join public.attendance_session s on s.id = k.session_id
           where k.club_id = p_club and k.membership_id = p_ms
           order by s.ngay desc limit 3) x
$$;
revoke all on function app.vang_gan_day(uuid, uuid) from public;
grant execute on function app.vang_gan_day(uuid, uuid) to service_role;

-- Người gọi được điểm danh CLB này không (admin của học kỳ hoặc giáo viên CLB).
create or replace function app.duoc_diem_danh(p_club uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.club c where c.id = p_club and (public.term_admin(c.term_id) or public.is_club_staff(c.id)))
$$;
revoke all on function app.duoc_diem_danh(uuid) from public;
grant execute on function app.duoc_diem_danh(uuid) to service_role;

-- ------------------------------------------------------------------ đọc
create or replace function public.clb_diem_danh(p_term uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  t public.term;
begin
  select * into t from public.term where id = p_term;
  if app.uid() is null or t.id is null then return app.loi_d6('khong_du_quyen'); end if;
  if not public.term_admin(p_term) and not exists (select 1 from public.club c where c.term_id = p_term and public.is_club_staff(c.id)) then
    return app.loi_d6('khong_du_quyen');
  end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'term', jsonb_build_object('id', t.id, 'name', t.name, 'phase', t.phase),
    'clb', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', c.id, 'name', c.name, 'day_id', c.day_id,
               'so_em', (select count(*) from app.cho_hien_tai(p_term) h where h.club_id = c.id),
               'so_buoi', (select count(*) from public.attendance_session s where s.club_id = c.id),
               'can_xem', (select count(*) from app.cho_hien_tai(p_term) h where h.club_id = c.id and app.vang_gan_day(c.id, h.membership_id) >= 2))
             order by c.name)
        from public.club c where c.term_id = p_term and (public.term_admin(p_term) or public.is_club_staff(c.id))), '[]'::jsonb)));
end $$;

create or replace function public.diem_danh_clb(p_club uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  c public.club;
  t public.term;
begin
  select * into c from public.club where id = p_club;
  if app.uid() is null or c.id is null or not app.duoc_diem_danh(p_club) then return app.loi_d6('khong_du_quyen'); end if;
  select * into t from public.term where id = c.term_id;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'term', jsonb_build_object('id', t.id, 'name', t.name, 'phase', t.phase),
    'clb', jsonb_build_object('id', c.id, 'name', c.name, 'day_id', c.day_id,
                              'buoi', (select d.label from public.session_day d where d.id = c.day_id)),
    'hom_nay', (now() at time zone 'Asia/Ho_Chi_Minh')::date,
    'hoc_sinh', coalesce((
      select jsonb_agg(jsonb_build_object(
               'membership_id', h.membership_id,
               'ten', coalesce(nullif(btrim(p.full_name), ''), nullif(btrim(re.full_name), ''), ''),
               'ma', coalesce(m.student_code, ''), 'lop', coalesce(m.class_name, ''),
               'vang_gan_day', app.vang_gan_day(p_club, h.membership_id))
             order by m.class_name, coalesce(p.full_name, re.full_name), m.student_code)
        from app.cho_hien_tai(c.term_id) h
        join public.membership m on m.id = h.membership_id
        left join public.profile p on p.user_id = m.user_id
        left join public.roster_entry re on re.org_id = m.org_id and re.claimed_by = m.user_id
       where h.club_id = p_club), '[]'::jsonb),
    'buoi_gan_day', coalesce((
      select jsonb_agg(jsonb_build_object('id', s.id, 'ngay', s.ngay,
               'diem', coalesce((select jsonb_object_agg(k.membership_id, k.trang_thai) from public.attendance_mark k where k.session_id = s.id), '{}'::jsonb))
             order by s.ngay desc)
        from (select * from public.attendance_session where club_id = p_club order by ngay desc limit 6) s), '[]'::jsonb)));
end $$;

-- ------------------------------------------------------------------ ghi
create or replace function public.diem_danh(p_club uuid, p_ngay date, p_marks jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  c public.club;
  t public.term;
  v_hom_nay date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_sess uuid;
  e jsonb;
  v_ms uuid;
  v_tt text;
  v_cu text;
  v_n integer := 0;
begin
  if v_uid is null then return app.loi_d6('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_d6('che_do_chi_doc'); end if;
  select * into c from public.club where id = p_club;
  if c.id is null or not app.duoc_diem_danh(p_club) then return app.loi_d6('khong_du_quyen'); end if;
  select * into t from public.term where id = c.term_id;
  if t.phase not in ('PUBLISHED', 'APPEAL', 'MONITORING') then return app.loi_d6('sai_giai_doan_cho'); end if;
  if p_ngay is null or p_ngay > v_hom_nay or p_ngay < v_hom_nay - 120 then return app.loi_d6('ngay_diem_danh_sai'); end if;
  if jsonb_typeof(p_marks) is distinct from 'array' or jsonb_array_length(p_marks) = 0 or jsonb_array_length(p_marks) > 500 then
    return app.loi_d6('du_lieu_sai');
  end if;
  insert into public.attendance_session (term_id, club_id, ngay, created_by) values (t.id, p_club, p_ngay, v_uid)
  on conflict (club_id, ngay) do update set ngay = excluded.ngay
  returning id into v_sess;
  for e in select * from jsonb_array_elements(p_marks) loop
    begin
      v_ms := (e ->> 'membership_id')::uuid;
    exception when others then
      raise exception using errcode = 'P0001', message = 'du_lieu_sai';
    end;
    v_tt := e ->> 'trang_thai';
    if v_tt is null or v_tt not in ('co_mat', 'vang', 'vang_phep')
       or not exists (select 1 from app.cho_hien_tai(t.id) h where h.membership_id = v_ms and h.club_id = p_club) then
      raise exception using errcode = 'P0001', message = 'du_lieu_sai';
    end if;
    select trang_thai into v_cu from public.attendance_mark where session_id = v_sess and membership_id = v_ms;
    insert into public.attendance_mark (session_id, term_id, club_id, membership_id, trang_thai, set_by)
    values (v_sess, t.id, p_club, v_ms, v_tt, v_uid)
    on conflict (session_id, membership_id) do update set trang_thai = excluded.trang_thai, set_by = excluded.set_by, at = clock_timestamp();
    if v_tt = 'vang' and v_cu is distinct from 'vang' then
      insert into public.notification (user_id, org_id, kind, payload)
      select m.user_id, t.org_id, 'vang_canh_bao',
             jsonb_build_object('term_id', t.id, 'term_name', t.name, 'club_name', c.name, 'session_id', v_sess,
                                'vang_gan_day', app.vang_gan_day(p_club, v_ms))
        from public.membership m where m.id = v_ms and m.user_id is not null;
    end if;
    v_n := v_n + 1;
    v_cu := null;
  end loop;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (t.org_id, v_uid, 'diem_danh', 'club', p_club, jsonb_build_object('ngay', p_ngay, 'so_em', v_n));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('session_id', v_sess, 'so_em', v_n));
exception when sqlstate 'P0001' then
  if sqlerrm = 'du_lieu_sai' then return app.loi_d6('du_lieu_sai'); end if;
  raise;
end $$;

create or replace function public.tra_cho_do_vang(p_club uuid, p_ms uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  c public.club;
  t public.term;
  v_vang integer;
begin
  if v_uid is null then return app.loi_d6('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_d6('che_do_chi_doc'); end if;
  select * into c from public.club where id = p_club;
  if c.id is null or not app.duoc_diem_danh(p_club) then return app.loi_d6('khong_du_quyen'); end if;
  select * into t from public.term where id = c.term_id;
  if t.phase not in ('PUBLISHED', 'APPEAL', 'MONITORING') then return app.loi_d6('sai_giai_doan_cho'); end if;
  if not exists (select 1 from app.cho_hien_tai(t.id) h where h.membership_id = p_ms and h.club_id = p_club) then
    return app.loi_d6('khong_con_trong_clb');
  end if;
  v_vang := app.vang_gan_day(p_club, p_ms);
  if v_vang < 2 then return app.loi_d6('chua_du_vang', jsonb_build_object('vang', v_vang)); end if;
  insert into public.placement_change (term_id, membership_id, day_id, club_id, rank, ly_do)
  values (t.id, p_ms, c.day_id, null, null, 'vang');
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before)
  values (t.org_id, v_uid, 'tra_cho_do_vang', 'club', p_club, jsonb_build_object('membership_id', p_ms, 'vang_gan_day', v_vang));
  insert into public.notification (user_id, org_id, kind, payload)
  select m.user_id, t.org_id, 'tra_cho_vang', jsonb_build_object('term_id', t.id, 'term_name', t.name, 'club_name', c.name)
    from public.membership m where m.id = p_ms and m.user_id is not null;
  perform app.het_han_loi_moi(t.id);
  perform app.moi_cho_trong(p_club);
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('vang_gan_day', v_vang));
end $$;

revoke all on function public.clb_diem_danh(uuid), public.diem_danh_clb(uuid), public.diem_danh(uuid, date, jsonb),
  public.tra_cho_do_vang(uuid, uuid) from public, anonymous, authenticated;
grant execute on function public.clb_diem_danh(uuid), public.diem_danh_clb(uuid), public.diem_danh(uuid, date, jsonb),
  public.tra_cho_do_vang(uuid, uuid) to authenticated, service_role;
