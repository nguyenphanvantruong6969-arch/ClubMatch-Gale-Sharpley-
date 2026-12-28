-- QM2: đường đọc của học sinh tính quyền MỘT LẦN mỗi câu lệnh (cùng mẫu GL9 lô B), không gọi hàm kiểm quyền trên từng dòng.
-- Ai đọc được gì giữ nguyên: mỗi tập vẫn hỏi đúng hàm cũ, chỉ hỏi trên các ứng viên của người gọi.
-- Đổi term_admin, term_readable, is_club_staff hay club_demand_visible thì phải soát lại tệp này.
-- Kiểm tương đương: tests/test_qm2_doc_nhanh.py.

-- Câu lạc bộ người gọi phụ trách (cùng điều kiện với public.is_club_staff).
create or replace function app.clb_toi_phu_trach() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select s.club_id from public.club_staff s where s.user_id = app.uid() and public.is_club_staff(s.club_id)
$$;

-- Học kỳ đã mở (từ OPEN trở đi) mà người gọi đọc được. Ứng viên: trường của tư cách thành viên, khoá mở khẩn, con.
create or replace function app.hk_da_mo_toi_doc() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select t.id from public.term t
  where t.org_id in (
      select m.org_id from public.membership m where m.user_id = app.uid()
      union
      select k.org_id from public.mo_khoa_khan k where k.pa_user_id = app.uid()
      union
      select g.org_id from public.guardian_link g where g.parent_user_id = app.uid())
    and public.phase_rank(t.phase) >= 2
    and public.term_readable(t.id)
$$;

revoke all on function app.clb_toi_phu_trach(), app.hk_da_mo_toi_doc() from public, anonymous, authenticated;
grant execute on function app.clb_toi_phu_trach(), app.hk_da_mo_toi_doc() to authenticated, service_role;

drop policy if exists club_select on public.club;
create policy club_select on public.club for select to authenticated
  using (term_id in (select app.hk_toi_quan_tri())
         or id in (select app.clb_toi_phu_trach())
         or (approved and term_id in (select app.hk_da_mo_toi_doc())));

-- Bộ đếm chỗ của một học kỳ: kiểm quyền một lần rồi đếm gộp. Chỉ trả SỐ ĐẾM, không có dòng học sinh.
create or replace function public.dem_cho(p_term uuid)
returns table (club_id uuid, chosen integer, capacity integer)
language sql stable security definer set search_path = ''
as $$
  with clb as (
    select c.id, c.capacity from public.club c
    where c.term_id = p_term and c.approved
      and (c.term_id in (select app.hk_toi_quan_tri())
           or c.id in (select app.clb_toi_phu_trach())
           or c.term_id in (select app.hk_da_mo_toi_doc()))
  ), dem as (
    select p.club_id, count(*) as so
    from public.preference p
    join public.registration r on r.id = p.registration_id and r.status = 'submitted'
    where p.club_id in (select clb.id from clb)
    group by p.club_id
  )
  select clb.id, coalesce(dem.so, 0)::integer, clb.capacity from clb left join dem on dem.club_id = clb.id
$$;

revoke all on function public.dem_cho(uuid) from public, anonymous, authenticated;
grant execute on function public.dem_cho(uuid) to authenticated, service_role;
