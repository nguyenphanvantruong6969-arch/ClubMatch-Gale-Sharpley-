-- QM4: các policy đọc còn lại của bảng lớn tính quyền MỘT LẦN mỗi câu lệnh (cùng mẫu GL9 lô B và QM2),
-- không gọi hàm SECURITY DEFINER trên từng dòng. Ai đọc được gì giữ nguyên: mỗi tập vẫn hỏi đúng hàm cũ,
-- chỉ hỏi trên các ứng viên của người gọi. Điều kiện "dòng của chính tôi" giữ truy vấn con theo quyền người gọi,
-- nên policy membership (kể cả dòng đã ẩn) vẫn áp như trước.
-- membership, profile, consent KHÔNG đổi: ứng dụng luôn lọc sẵn và lợi đo được nhỏ.
-- Đổi term_admin, is_club_staff, has_role, challenge_manage
-- hay w4_danh_tinh_mo thì phải soát lại tệp này. Kiểm tương đương: tests/test_qm4_rls_tuong_duong.py.

-- Trường người gọi quản trị (has_role school_admin, hoặc quản trị nền tảng đang mở khoá khẩn).
create or replace function app.to_chuc_toi_quan_tri() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select u.org_id from (
    select m.org_id from public.membership m where m.user_id = app.uid()
    union
    select k.org_id from public.mo_khoa_khan k where k.pa_user_id = app.uid()
  ) u
  where public.has_role(u.org_id, array['school_admin']) or app.pa_mo_khoa(u.org_id)
$$;

-- Thử thách người gọi quản lý VÀ được thấy danh tính (challenge_manage và w4_danh_tinh_mo).
create or replace function app.tt_toi_cham() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select ch.id from public.challenge ch
  join public.club c on c.id = ch.club_id
  where (c.term_id in (select app.hk_toi_quan_tri()) or c.id in (select app.clb_toi_phu_trach()))
    and public.challenge_manage(ch.id) and public.w4_danh_tinh_mo(ch.id)
$$;

create or replace function app.luot_toi_cham() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select a.id from public.attempt a where a.challenge_id in (select app.tt_toi_cham())
$$;

revoke all on function app.to_chuc_toi_quan_tri(), app.tt_toi_cham(), app.luot_toi_cham()
  from public, anonymous, authenticated;
grant execute on function app.to_chuc_toi_quan_tri(), app.tt_toi_cham(), app.luot_toi_cham()
  to authenticated, service_role;

-- ------------------------------------------------------------------ bài làm và điểm
drop policy if exists answer_select on public.answer;
create policy answer_select on public.answer for select to authenticated
  using (attempt_id in (select app.luot_toi_cham()));

drop policy if exists attempt_select on public.attempt;
create policy attempt_select on public.attempt for select to authenticated
  using (membership_id in (select app.hv_cua_toi())
         or challenge_id in (select app.tt_toi_cham()));

drop policy if exists score_select on public.score;
create policy score_select on public.score for select to authenticated
  using (challenge_id in (select app.tt_toi_cham()));

-- ------------------------------------------------------------------ điểm danh
drop policy if exists attendance_mark_select on public.attendance_mark;
create policy attendance_mark_select on public.attendance_mark for select to authenticated
  using (term_id in (select app.hk_toi_quan_tri())
         or club_id in (select app.clb_toi_phu_trach())
         or membership_id in (select m.id from public.membership m where m.user_id = (select app.uid())));

drop policy if exists attendance_session_select on public.attendance_session;
create policy attendance_session_select on public.attendance_session for select to authenticated
  using (term_id in (select app.hk_toi_quan_tri())
         or club_id in (select app.clb_toi_phu_trach())
         or id in (select k.session_id from public.attendance_mark k
                    where k.membership_id in (select m.id from public.membership m where m.user_id = (select app.uid()))));

-- ------------------------------------------------------------------ kết quả và sau công bố
drop policy if exists allocation_result_select on public.allocation_result;
create policy allocation_result_select on public.allocation_result for select to authenticated
  using (term_id in (select app.hk_toi_quan_tri())
         or (membership_id in (select m.id from public.membership m where m.user_id = (select app.uid()))
             and app.ket_qua_da_cong_bo(run_id)));

drop policy if exists round2_preference_select on public.round2_preference;
create policy round2_preference_select on public.round2_preference for select to authenticated
  using (term_id in (select app.hk_toi_quan_tri())
         or membership_id in (select m.id from public.membership m where m.user_id = (select app.uid())));

drop policy if exists placement_change_select on public.placement_change;
create policy placement_change_select on public.placement_change for select to authenticated
  using (term_id in (select app.hk_toi_quan_tri())
         or membership_id in (select m.id from public.membership m where m.user_id = (select app.uid())));

drop policy if exists seat_offer_select on public.seat_offer;
create policy seat_offer_select on public.seat_offer for select to authenticated
  using (term_id in (select app.hk_toi_quan_tri())
         or membership_id in (select m.id from public.membership m where m.user_id = (select app.uid())));

drop policy if exists appeal_select on public.appeal;
create policy appeal_select on public.appeal for select to authenticated
  using (term_id in (select app.hk_toi_quan_tri())
         or membership_id in (select m.id from public.membership m where m.user_id = (select app.uid())));

-- ------------------------------------------------------------------ nhật ký
drop policy if exists audit_log_select on public.audit_log;
create policy audit_log_select on public.audit_log for select to authenticated
  using (org_id in (select app.to_chuc_toi_quan_tri())
         or (org_id is null and (select public.is_platform_admin())));
