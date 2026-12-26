-- GL9 lô B: policy SELECT của registration, preference, medal tính tập được phép MỘT LẦN mỗi câu lệnh (hashed subplan),
-- thay vì gọi hàm SECURITY DEFINER trên từng dòng. Ai đọc được gì giữ nguyên: mỗi tập vẫn hỏi đúng hàm cũ
-- (my_student_membership, guardian_of_membership, has_role / app.pa_mo_khoa), chỉ hỏi trên các ứng viên của người gọi.
-- Đổi term_admin hay các hàm trên thì phải soát lại tệp này. Kiểm tương đương: tests/test_gl9_rls_tuong_duong.py.

-- Membership học sinh đang hoạt động của người gọi.
create or replace function app.hv_cua_toi() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select m.id from public.membership m where m.user_id = app.uid() and public.my_student_membership(m.id)
$$;

-- Membership của các con đã xác minh.
create or replace function app.hv_con_toi() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select sm.id from public.guardian_link g
  join public.membership sm on sm.user_id = g.student_user_id and sm.org_id = g.org_id
  where g.parent_user_id = app.uid() and public.guardian_of_membership(sm.id)
$$;

create or replace function app.dk_cua_toi() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select r.id from public.registration r where r.membership_id in (select app.hv_cua_toi())
$$;

create or replace function app.dk_con_toi() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select r.id from public.registration r where r.membership_id in (select app.hv_con_toi())
$$;

-- Học kỳ người gọi quản trị (cùng điều kiện với public.term_admin).
create or replace function app.hk_toi_quan_tri() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select t.id from public.term t
  where t.org_id in (
    select u.org_id from (
      select m.org_id from public.membership m where m.user_id = app.uid()
      union
      select k.org_id from public.mo_khoa_khan k where k.pa_user_id = app.uid()
    ) u
    where public.has_role(u.org_id, array['school_admin']) or app.pa_mo_khoa(u.org_id))
$$;

revoke all on function app.hv_cua_toi(), app.hv_con_toi(), app.dk_cua_toi(), app.dk_con_toi(), app.hk_toi_quan_tri()
  from public, anonymous, authenticated;
grant execute on function app.hv_cua_toi(), app.hv_con_toi(), app.dk_cua_toi(), app.dk_con_toi(), app.hk_toi_quan_tri()
  to authenticated, service_role;

drop policy if exists registration_select on public.registration;
create policy registration_select on public.registration for select to authenticated
  using (membership_id in (select app.hv_cua_toi())
         or term_id in (select app.hk_toi_quan_tri())
         or membership_id in (select app.hv_con_toi()));

drop policy if exists preference_select on public.preference;
create policy preference_select on public.preference for select to authenticated
  using (registration_id in (select app.dk_cua_toi())
         or term_id in (select app.hk_toi_quan_tri())
         or registration_id in (select app.dk_con_toi()));

drop policy if exists medal_select on public.medal;
create policy medal_select on public.medal for select to authenticated
  using (registration_id in (select app.dk_cua_toi())
         or term_id in (select app.hk_toi_quan_tri())
         or registration_id in (select app.dk_con_toi()));
