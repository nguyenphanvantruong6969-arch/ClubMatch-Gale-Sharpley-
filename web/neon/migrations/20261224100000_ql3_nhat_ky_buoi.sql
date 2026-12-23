-- QL3: kế hoạch và nhật ký buổi sinh hoạt (nội dung, địa điểm, thời lượng), ghi ngay trên màn hình điểm danh.
--
--  club_session_log      mỗi CLB mỗi ngày tối đa một dòng. Tách khỏi attendance_session để một KẾ HOẠCH chưa diễn ra không
--                        làm sai số buổi, buổi cuối và tỉ lệ có mặt của QL1 / QL2.
--  public.ghi_buoi(club, ngay, noi_dung, dia_diem, so_phut)  giáo viên CLB / admin; ngày trong ±120 ngày; để trống cả ba thì xoá.
--  public.nhat_ky_buoi(club)   giáo viên CLB / admin: các buổi đã ghi, mới nhất trước.
-- Không có gì ở đây đi vào phân bổ (CLAUDE.md rule 2). Bảng chỉ đọc qua hàm.

create table if not exists public.club_session_log (
  term_id    uuid not null references public.term (id) on delete cascade,
  club_id    uuid not null references public.club (id) on delete cascade,
  ngay       date not null,
  noi_dung   text not null default '' check (char_length(noi_dung) <= 2000),
  dia_diem   text not null default '' check (char_length(dia_diem) <= 120),
  so_phut    integer check (so_phut between 1 and 600),
  updated_by uuid,
  updated_at timestamptz not null default clock_timestamp(),
  primary key (club_id, ngay)
);
alter table public.club_session_log enable row level security;
revoke all on public.club_session_log from anonymous, authenticated;
grant all on public.club_session_log to service_role;
select app.gan_chan_chi_doc('public.club_session_log');

create or replace function public.ghi_buoi(p_club uuid, p_ngay date, p_noi_dung text, p_dia_diem text, p_so_phut integer) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  c public.club;
  t public.term;
  v_hom_nay date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_nd text := btrim(coalesce(p_noi_dung, ''));
  v_dd text := btrim(coalesce(p_dia_diem, ''));
begin
  if v_uid is null then return app.loi_d6('khong_dang_nhap'); end if;
  if app.chi_doc_dang_bat() then return app.loi_d6('che_do_chi_doc'); end if;
  select * into c from public.club where id = p_club;
  if c.id is null or not app.duoc_diem_danh(p_club) then return app.loi_d6('khong_du_quyen'); end if;
  select * into t from public.term where id = c.term_id;
  if t.phase not in ('PUBLISHED', 'APPEAL', 'MONITORING') then return app.loi_d6('sai_giai_doan_cho'); end if;
  if p_ngay is null or p_ngay not between v_hom_nay - 120 and v_hom_nay + 120 then return app.loi_d6('ngay_buoi_sai'); end if;
  if char_length(v_nd) > 2000 or char_length(v_dd) > 120 or p_so_phut not between 1 and 600 then return app.loi_d6('du_lieu_sai'); end if;
  if v_nd = '' and v_dd = '' and p_so_phut is null then
    delete from public.club_session_log where club_id = p_club and ngay = p_ngay;
  else
    insert into public.club_session_log (term_id, club_id, ngay, noi_dung, dia_diem, so_phut, updated_by)
    values (t.id, p_club, p_ngay, v_nd, v_dd, p_so_phut, v_uid)
    on conflict (club_id, ngay) do update set noi_dung = excluded.noi_dung, dia_diem = excluded.dia_diem,
      so_phut = excluded.so_phut, updated_by = excluded.updated_by, updated_at = clock_timestamp();
  end if;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (t.org_id, v_uid, 'ghi_buoi', 'club', p_club, jsonb_build_object('ngay', p_ngay, 'so_phut', p_so_phut));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('ngay', p_ngay));
end $$;

create or replace function public.nhat_ky_buoi(p_club uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  c public.club;
begin
  select * into c from public.club where id = p_club;
  if app.uid() is null or c.id is null or not app.duoc_diem_danh(p_club) then return app.loi_d6('khong_du_quyen'); end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'hom_nay', (now() at time zone 'Asia/Ho_Chi_Minh')::date,
    'buoi', coalesce((
      select jsonb_agg(jsonb_build_object('ngay', x.ngay, 'noi_dung', x.noi_dung, 'dia_diem', x.dia_diem, 'so_phut', x.so_phut)
             order by x.ngay desc)
        from (select * from public.club_session_log where club_id = p_club order by ngay desc limit 60) x), '[]'::jsonb)));
end $$;

revoke all on function public.ghi_buoi(uuid, date, text, text, integer), public.nhat_ky_buoi(uuid) from public, anonymous, authenticated;
grant execute on function public.ghi_buoi(uuid, date, text, text, integer), public.nhat_ky_buoi(uuid) to authenticated, service_role;
