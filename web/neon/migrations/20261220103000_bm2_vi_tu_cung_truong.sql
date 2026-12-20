-- BM2: sửa các hàm vị từ SECURITY DEFINER mà người của trường A gọi được trên id của trường B và nhận về `true`
-- (lộ một bit về dữ liệu của trường khác: CLB có người phụ trách đó không, bài thi đã có bài làm chưa, đã chấm xong chưa,
-- lần xếp đã công bố chưa...). Các hàm này phải gọi được bởi `authenticated` vì policy RLS dùng chúng, nên thay vì thu
-- quyền, ta thêm điều kiện: người gọi phải thuộc trường của đối tượng (`app.cung_truong`). Việc của máy chủ (không có
-- uid: cron, service_role) và platform admin giữ nguyên hành vi cũ.
-- Phát hiện bởi tests/test_bm2_quet_definer.py. Chỉ CREATE OR REPLACE; không đổi bảng, chữ ký, quyền.

create or replace function app.cung_truong(p_org uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select app.uid() is null
      or public.is_platform_admin()
      or exists (select 1 from public.membership m where m.org_id = p_org and m.user_id = app.uid())
      or exists (select 1 from public.guardian_link g where g.org_id = p_org and g.parent_user_id = app.uid())
$$;
revoke all on function app.cung_truong(uuid) from public, anonymous;
grant execute on function app.cung_truong(uuid) to authenticated, service_role;

-- C1: lần xếp đã chọn + học kỳ đã công bố.
create or replace function app.ket_qua_da_cong_bo(p_run uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.allocation_run r join public.term t on t.id = r.term_id
    where r.id = p_run and r.chosen_at is not null
      and t.phase in ('PUBLISHED', 'APPEAL', 'MONITORING', 'ARCHIVED')
      and app.cung_truong(t.org_id))
$$;

-- W3: người u có thể phụ trách CLB c (attempt_can_grade dùng lại hàm này nên cũng được sửa theo).
create or replace function public.can_be_staff(c uuid, u uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.club cl
    join public.term x on x.id = cl.term_id
    join public.membership m on m.org_id = x.org_id
    where cl.id = c and m.user_id = u and m.role = 'club_staff' and m.status = 'active'
      and app.cung_truong(x.org_id))
$$;

-- W3: học sinh m thuộc trường của nhóm ưu tiên g.
create or replace function public.reserve_member_ok(g uuid, m uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.reserve_group rg
    join public.term x on x.id = rg.term_id
    join public.membership mm on mm.org_id = x.org_id
    where rg.id = g and mm.id = m and mm.role = 'student' and mm.status = 'active'
      and app.cung_truong(x.org_id))
$$;

-- W4: thử thách đã có bài làm.
create or replace function public.challenge_has_attempt(ch uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.attempt a
    join public.challenge x on x.id = a.challenge_id
    join public.club c on c.id = x.club_id
    join public.term t on t.id = c.term_id
    where a.challenge_id = ch and app.cung_truong(t.org_id))
$$;

-- W4 L4: mọi bài đã nộp đều đã chấm. Trước: id không tồn tại (hoặc của trường khác) cũng trả true.
create or replace function public.w4_cham_xong(p_challenge uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
           select 1 from public.challenge x join public.club c on c.id = x.club_id join public.term t on t.id = c.term_id
           where x.id = p_challenge and app.cung_truong(t.org_id))
     and not exists (
    select 1 from public.attempt a
     where a.challenge_id = p_challenge and a.submitted_at is not null
       and not exists (select 1 from public.score s where s.challenge_id = a.challenge_id and s.membership_id = a.membership_id
                          and s.source <> 'import'))
$$;

-- W4 L4: được xem danh tính người làm bài.
create or replace function public.w4_danh_tinh_mo(p_challenge uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce((
    select (ch.kind = 'QUIZ' or public.term_admin(c.term_id) or public.w4_cham_xong(ch.id)) and app.cung_truong(t.org_id)
      from public.challenge ch join public.club c on c.id = ch.club_id join public.term t on t.id = c.term_id
     where ch.id = p_challenge), false)
$$;
