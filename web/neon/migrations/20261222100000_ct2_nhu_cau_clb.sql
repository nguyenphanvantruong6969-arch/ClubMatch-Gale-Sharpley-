-- CT2: bảng nhu cầu cho giai đoạn "Xem nhu cầu". Chỉ THÊM một hàm đọc; không đổi bảng, policy hay trigger nào.
--
-- `nhu_cau_clb(p_term)`: mỗi CLB hai số đếm từ phiếu ĐÃ NỘP: `chon` (có trong danh sách) và `nv1` (đứng đầu danh sách của buổi).
--   * quản trị trường: mọi CLB của học kỳ; phụ trách CLB: chỉ CLB mình phụ trách; người khác: `khong_tim_thay` (cùng lỗi với học kỳ
--     không tồn tại, không dò được học kỳ của trường khác).
--   * chỉ từ lúc ĐÓNG CỔNG (CLOSED trở đi): khi cổng còn mở, số nguyện vọng 1 giúp dò cách xếp nguyện vọng có lợi.
-- Không trả dòng hay mã học sinh nào. Tăng chỗ vẫn là PATCH `club.capacity` qua RLS + `guard_club` (chỉ tăng, chỉ DEMAND_REVIEW).

create or replace function public.nhu_cau_clb(p_term uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_phase text;
  v_admin boolean;
  v_clb   uuid[];
begin
  select t.phase into v_phase from public.term t where t.id = p_term;
  v_admin := coalesce(public.term_admin(p_term), false);
  select coalesce(array_agg(c.id), '{}') into v_clb
    from public.club c where c.term_id = p_term and (v_admin or public.is_club_staff(c.id));
  if v_phase is null or not (v_admin or cardinality(v_clb) > 0) then
    return jsonb_build_object('ok', false, 'data', null,
      'errors', jsonb_build_array(jsonb_build_object('code', 'khong_tim_thay', 'params', '{}'::jsonb)));
  end if;
  if public.phase_rank(v_phase) < public.phase_rank('CLOSED') then
    return jsonb_build_object('ok', false, 'data', null,
      'errors', jsonb_build_array(jsonb_build_object('code', 'chua_dong_cong', 'params', '{}'::jsonb)));
  end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', coalesce((
    select jsonb_agg(jsonb_build_object('club_id', x.club_id, 'nv1', x.nv1, 'chon', x.chon) order by x.club_id)
    from (
      select k.club_id, count(p.club_id) as chon, count(p.club_id) filter (where p.la_dau) as nv1
      from unnest(v_clb) as k(club_id)
      left join (
        select pr.club_id, pr.rank = min(pr.rank) over (partition by pr.registration_id, pr.day_id) as la_dau
        from public.preference pr
        join public.registration r on r.id = pr.registration_id and r.status = 'submitted'
        where pr.term_id = p_term
      ) p on p.club_id = k.club_id
      group by k.club_id
    ) x), '[]'::jsonb));
end $$;
revoke all on function public.nhu_cau_clb(uuid) from public, anonymous;
grant execute on function public.nhu_cau_clb(uuid) to authenticated, service_role;
