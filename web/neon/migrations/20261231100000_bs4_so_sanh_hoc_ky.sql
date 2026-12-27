-- BS4: so sánh giữa các học kỳ của một trường (chỉ đọc; không bảng mới, không đường ghi mới).
-- Viết ngày 15/12/2026 (20261215130000) nhưng chưa từng vào main; đổi số và theo luật LT4 ngày 27/12/2026. Chạy lại được.
--
--  public.so_sanh_hoc_ky(org, gom_thu)   admin trường; platform admin chỉ khi đang mở khoá khẩn (LT4, app.pa_mo_khoa).
--                                        Mỗi học kỳ một dòng, lấy lần xếp ĐÃ CHỌN (luôn là vòng 1)
--                                        của học kỳ đã công bố (PUBLISHED, APPEAL, MONITORING, ARCHIVED).
--                                        gom_thu = true: thêm học kỳ có lần xếp đã chọn nhưng chưa công bố; các dòng đó
--                                        có mo_phong = true (trang ghi nhãn «mô phỏng»). Mặc định false.
--  Mỗi dòng: số em, nv1, top2 (hạng <= 2), tu_do, chua_co, cham_boc_tham (đơn vị: một em ở một buổi, như D1),
--            phản hồi hài lòng (C3; chỉ khi >= 5 người trả lời), số khiếu nại (C4), nhu cầu theo CLB (cùng tên giữa các kỳ).
--  Ưu tiên của thuật toán KHÔNG đọc gì từ đây (quy tắc 2): chỉ báo cáo.

create or replace function public.so_sanh_hoc_ky(p_org uuid, p_gom_thu boolean default false) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if app.uid() is null or not exists (select 1 from public.organization where id = p_org)
     or not (public.has_role(p_org, array['school_admin']) or app.pa_mo_khoa(p_org)) then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb)));
  end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'toi_thieu', 5,
    'ky', coalesce((
      select jsonb_agg(x.j order by x.created_at, x.tid)
        from (
          select t.id as tid, t.created_at,
                 jsonb_build_object(
                   'term_id', t.id, 'ten', t.name, 'phase', t.phase,
                   'mo_phong', t.phase not in ('PUBLISHED', 'APPEAL', 'MONITORING', 'ARCHIVED'),
                   'run_id', r.id, 'chon_luc', r.chosen_at,
                   'tong', (
                     select jsonb_build_object(
                              'n', count(*),
                              'so_em', count(distinct k.membership_id),
                              'nv1', count(*) filter (where k.club_id is not null and k.rank = 1),
                              'top2', count(*) filter (where k.club_id is not null and k.rank is not null and k.rank <= 2),
                              'tu_do', count(*) filter (where k.club_id is not null and k.rank is null),
                              'chua_co', count(*) filter (where k.club_id is null),
                              'cham_boc_tham', count(*) filter (where exists (
                                  select 1 from jsonb_array_elements(k.lines) l where l ->> 'reason' = 'LOTTERY')))
                       from public.allocation_result k where k.run_id = r.id),
                   'phan_hoi', (
                     select case when count(*) filter (where f.hai_long is not null) >= 5
                                 then jsonb_build_object('tra_loi', count(*) filter (where f.hai_long is not null),
                                                         'diem_tb', round(avg(f.hai_long)::numeric, 2))
                                 else jsonb_build_object('tra_loi', count(*) filter (where f.hai_long is not null), 'diem_tb', null) end
                       from public.result_feedback f where f.term_id = t.id),
                   'khieu_nai', (select count(*) from public.appeal a where a.term_id = t.id),
                   'theo_clb', coalesce((
                     select jsonb_agg(jsonb_build_object('ten', c.name, 'nhu_cau', c.nhu_cau, 'cho', c.capacity) order by c.name)
                       from (select cl.name, cl.capacity,
                                    (select count(*) from public.preference p
                                       join public.registration g on g.id = p.registration_id and g.status = 'submitted'
                                      where p.club_id = cl.id)::integer as nhu_cau
                               from public.club cl where cl.term_id = t.id) c), '[]'::jsonb)
                 ) as j
            from public.term t
            join public.allocation_run r on r.term_id = t.id and r.chosen_at is not null
           where t.org_id = p_org
             and (p_gom_thu or t.phase in ('PUBLISHED', 'APPEAL', 'MONITORING', 'ARCHIVED'))
        ) x), '[]'::jsonb)));
end $$;

revoke all on function public.so_sanh_hoc_ky(uuid, boolean) from public, anonymous, authenticated;
grant execute on function public.so_sanh_hoc_ky(uuid, boolean) to authenticated, service_role;
