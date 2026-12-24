-- TH1: trang chủ học sinh sau công bố hiện phòng của buổi sắp tới.
--
--  public.buoi_toi_cua_toi(term)  học sinh: phòng của các buổi đã ghi kế hoạch, từ hôm nay (giờ Việt Nam) tới 14 ngày nữa,
--                                 CHỈ cho câu lạc bộ em đang giữ chỗ (chỗ hiện tại của C6). Chỉ đọc.
-- Không bao giờ trả `noi_dung` (giáo viên có thể ghi chú riêng), `so_phut` hay `updated_by`. Không cấp thêm quyền trên bảng.

create or replace function public.buoi_toi_cua_toi(p_term uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  t public.term;
  v_hom_nay date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  select * into t from public.term where id = p_term;
  if v_uid is null or t.id is null
     or not exists (select 1 from public.membership m where m.org_id = t.org_id and m.user_id = v_uid and m.status = 'active') then
    return app.loi_d6('khong_du_quyen');
  end if;
  if t.phase not in ('PUBLISHED', 'APPEAL', 'MONITORING') then return app.loi_d6('sai_giai_doan_cho'); end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', coalesce((
    select jsonb_agg(jsonb_build_object('club_id', l.club_id, 'ngay', l.ngay, 'dia_diem', l.dia_diem) order by l.ngay, l.club_id)
      from app.cho_hien_tai(p_term) k
      join public.membership m on m.id = k.membership_id
      join public.club_session_log l on l.club_id = k.club_id
     where m.user_id = v_uid and m.org_id = t.org_id and m.status = 'active'
       and l.ngay between v_hom_nay and v_hom_nay + 14 and l.dia_diem <> ''), '[]'::jsonb));
end $$;

revoke all on function public.buoi_toi_cua_toi(uuid) from public, anonymous, authenticated;
grant execute on function public.buoi_toi_cua_toi(uuid) to authenticated, service_role;
