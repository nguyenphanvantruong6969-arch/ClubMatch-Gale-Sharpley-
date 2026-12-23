-- QL5: hồ sơ tham gia của học sinh (số buổi, số giờ, vai trò), giáo viên xác nhận, in được.
--
--  participation_record   BẢN CHỤP lúc giáo viên xác nhận; điểm danh đổi sau đó không tự đổi bản này (giáo viên xác nhận lại).
--  app.tham_gia(club)     số tạm tính: số buổi có mặt / số buổi được điểm danh; số phút = tổng thời lượng đã ghi (QL3)
--                         của các buổi em có mặt; buổi chưa ghi thời lượng không cộng giờ.
--  public.ho_so_tham_gia_clb / xac_nhan_tham_gia / huy_xac_nhan_tham_gia   giáo viên CLB / admin.
--  public.ho_so_tham_gia_cua_toi(org)   chính học sinh: bản đã xác nhận, và số tạm tính của CLB chưa được xác nhận.
-- Bảng chỉ đọc qua hàm; xoá theo membership (LT2) và theo học kỳ. Không đi vào phân bổ (CLAUDE.md rule 2).

create table if not exists public.participation_record (
  id                uuid primary key default gen_random_uuid(),
  org_id            uuid not null references public.organization (id) on delete cascade,
  term_id           uuid not null references public.term (id) on delete cascade,
  club_id           uuid references public.club (id) on delete set null,
  membership_id     uuid not null references public.membership (id) on delete cascade,
  club_name         text not null,
  term_name         text not null,
  vai_tro           text not null check (vai_tro in ('truong', 'pho', 'thanh_vien')),
  so_buoi_co_mat    integer not null,
  so_buoi_tong      integer not null,
  so_phut           integer not null,
  so_buoi_co_gio    integer not null,
  tu                date not null,
  den               date not null,
  nguoi_xac_nhan    uuid,
  ten_nguoi_xac_nhan text not null default '',
  xac_nhan_luc      timestamptz not null default clock_timestamp(),
  unique (club_id, membership_id)
);
create index if not exists participation_record_ms_idx on public.participation_record (membership_id);
alter table public.participation_record enable row level security;
revoke all on public.participation_record from anonymous, authenticated;
grant all on public.participation_record to service_role;
select app.gan_chan_chi_doc('public.participation_record');

create or replace function app.tham_gia(p_club uuid)
returns table (membership_id uuid, vai_tro text, co_mat integer, tong integer, so_phut integer, co_gio integer, tu date, den date)
language sql stable security definer set search_path = ''
as $$
  select k.membership_id,
         coalesce((select o.vai_tro from public.club_officer o where o.club_id = p_club and o.membership_id = k.membership_id), 'thanh_vien'),
         (count(*) filter (where k.trang_thai = 'co_mat'))::integer,
         count(*)::integer,
         coalesce(sum(l.so_phut) filter (where k.trang_thai = 'co_mat'), 0)::integer,
         (count(l.so_phut) filter (where k.trang_thai = 'co_mat'))::integer,
         min(s.ngay), max(s.ngay)
    from public.attendance_mark k
    join public.attendance_session s on s.id = k.session_id
    left join public.club_session_log l on l.club_id = s.club_id and l.ngay = s.ngay
   where k.club_id = p_club
   group by k.membership_id
$$;
revoke all on function app.tham_gia(uuid) from public;

create or replace function public.ho_so_tham_gia_clb(p_club uuid) returns jsonb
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
    'clb', jsonb_build_object('id', c.id, 'name', c.name),
    'hoc_sinh', coalesce((
      select jsonb_agg(jsonb_build_object('membership_id', x.membership_id, 'ten', app.ten_hs(x.membership_id),
               'lop', coalesce(m.class_name, ''), 'vai_tro', x.vai_tro, 'so_buoi_co_mat', x.co_mat, 'so_buoi_tong', x.tong,
               'so_phut', x.so_phut, 'so_buoi_co_gio', x.co_gio, 'record_id', r.id, 'da_xac_nhan', r.id is not null,
               'co_thay_doi', r.id is not null and (r.vai_tro, r.so_buoi_co_mat, r.so_buoi_tong, r.so_phut)
                              is distinct from (x.vai_tro, x.co_mat, x.tong, x.so_phut))
             order by m.class_name, app.ten_hs(x.membership_id), x.membership_id)
        from app.tham_gia(p_club) x
        join public.membership m on m.id = x.membership_id
        left join public.participation_record r on r.club_id = p_club and r.membership_id = x.membership_id), '[]'::jsonb)));
end $$;

create or replace function public.xac_nhan_tham_gia(p_club uuid, p_ms uuid[]) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  c public.club;
  t public.term;
  v_ten text;
  v_n integer;
begin
  if v_uid is null then return app.loi_d6('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_d6('che_do_chi_doc'); end if;
  select * into c from public.club where id = p_club;
  if c.id is null or not app.duoc_diem_danh(p_club) then return app.loi_d6('khong_du_quyen'); end if;
  select * into t from public.term where id = c.term_id;
  if t.phase not in ('PUBLISHED', 'APPEAL', 'MONITORING', 'ARCHIVED') then return app.loi_d6('sai_giai_doan_cho'); end if;
  if cardinality(p_ms) > 500 then return app.loi_d6('du_lieu_sai'); end if;
  select coalesce(p.full_name, '') into v_ten from public.profile p where p.user_id = v_uid;
  insert into public.participation_record (org_id, term_id, club_id, membership_id, club_name, term_name, vai_tro,
         so_buoi_co_mat, so_buoi_tong, so_phut, so_buoi_co_gio, tu, den, nguoi_xac_nhan, ten_nguoi_xac_nhan)
  select t.org_id, t.id, c.id, x.membership_id, c.name, t.name, x.vai_tro, x.co_mat, x.tong, x.so_phut, x.co_gio, x.tu, x.den,
         v_uid, coalesce(v_ten, '')
    from app.tham_gia(p_club) x
   where p_ms is null or x.membership_id = any (p_ms)
  on conflict (club_id, membership_id) do update set vai_tro = excluded.vai_tro, so_buoi_co_mat = excluded.so_buoi_co_mat,
     so_buoi_tong = excluded.so_buoi_tong, so_phut = excluded.so_phut, so_buoi_co_gio = excluded.so_buoi_co_gio,
     tu = excluded.tu, den = excluded.den, nguoi_xac_nhan = excluded.nguoi_xac_nhan,
     ten_nguoi_xac_nhan = excluded.ten_nguoi_xac_nhan, xac_nhan_luc = clock_timestamp();
  get diagnostics v_n = row_count;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (t.org_id, v_uid, 'xac_nhan_tham_gia', 'club', p_club, jsonb_build_object('so_em', v_n));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('so_em', v_n));
end $$;

create or replace function public.huy_xac_nhan_tham_gia(p_id uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  r public.participation_record;
begin
  if v_uid is null then return app.loi_d6('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_d6('che_do_chi_doc'); end if;
  select * into r from public.participation_record where id = p_id;
  if r.id is null or not (public.term_admin(r.term_id) or (r.club_id is not null and public.is_club_staff(r.club_id))) then
    return app.loi_d6('khong_du_quyen');
  end if;
  delete from public.participation_record where id = p_id;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before)
  values (r.org_id, v_uid, 'huy_xac_nhan_tham_gia', 'club', r.club_id, jsonb_build_object('membership_id', r.membership_id));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('id', p_id));
end $$;

create or replace function public.ho_so_tham_gia_cua_toi(p_org uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_ms uuid;
begin
  if app.uid() is null then return app.loi_d6('khong_dang_nhap'); end if;
  select m.id into v_ms from public.membership m
   where m.user_id = app.uid() and m.org_id = p_org and m.role = 'student' and m.status = 'active';
  if v_ms is null then return app.loi_d6('khong_du_quyen'); end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'ho_ten', app.ten_hs(v_ms),
    'xac_nhan', coalesce((
      select jsonb_agg(jsonb_build_object('id', r.id, 'club_name', r.club_name, 'term_name', r.term_name, 'vai_tro', r.vai_tro,
               'so_buoi_co_mat', r.so_buoi_co_mat, 'so_buoi_tong', r.so_buoi_tong, 'so_phut', r.so_phut,
               'so_buoi_co_gio', r.so_buoi_co_gio, 'tu', r.tu, 'den', r.den, 'nguoi_xac_nhan', r.ten_nguoi_xac_nhan,
               'xac_nhan_luc', r.xac_nhan_luc, 'ho_ten', app.ten_hs(v_ms))
             order by r.tu desc, r.club_name)
        from public.participation_record r where r.membership_id = v_ms), '[]'::jsonb),
    'chua_xac_nhan', coalesce((
      select jsonb_agg(jsonb_build_object('club_name', c.name, 'term_name', t.name, 'vai_tro', x.vai_tro,
               'so_buoi_co_mat', x.co_mat, 'so_buoi_tong', x.tong, 'so_phut', x.so_phut) order by t.created_at desc, c.name)
        from (select distinct k.club_id from public.attendance_mark k where k.membership_id = v_ms) k
        join public.club c on c.id = k.club_id
        join public.term t on t.id = c.term_id
        cross join lateral (select * from app.tham_gia(c.id) y where y.membership_id = v_ms) x
       where not exists (select 1 from public.participation_record r where r.club_id = c.id and r.membership_id = v_ms)), '[]'::jsonb)));
end $$;

revoke all on function public.ho_so_tham_gia_clb(uuid), public.xac_nhan_tham_gia(uuid, uuid[]), public.huy_xac_nhan_tham_gia(uuid),
  public.ho_so_tham_gia_cua_toi(uuid) from public, anonymous, authenticated;
grant execute on function public.ho_so_tham_gia_clb(uuid), public.xac_nhan_tham_gia(uuid, uuid[]), public.huy_xac_nhan_tham_gia(uuid),
  public.ho_so_tham_gia_cua_toi(uuid) to authenticated, service_role;
