-- GL6: dữ liệu MÔ PHỎNG cho đo tải. Một trường, một học kỳ OPEN, 2 buổi, 20 câu lạc bộ, 800 học sinh, 700 em đã nộp.
-- 50 em số 1..50 CHƯA đăng ký: họ là người nộp trong lúc đo. 1 quản trị (số 0).
insert into neon_auth."user" (id, email)
  select ('00000000-0000-4000-8000-' || lpad(i::text, 12, '0'))::uuid, 'u' || i || '@tai.test' from generate_series(0, 800) i;
insert into public.profile (user_id, full_name, dob_year)
  select id, 'Người mô phỏng ' || right(id::text, 4), 2009 from neon_auth."user";
insert into public.organization (id, name, slug, status, data_consent_signed_at)
  values ('00000000-0000-4000-9000-000000000001', 'Trường mô phỏng', 'tai', 'active', now());
insert into public.membership (org_id, user_id, role, status, student_code, class_name)
  select '00000000-0000-4000-9000-000000000001', ('00000000-0000-4000-8000-' || lpad(i::text, 12, '0'))::uuid,
         case when i = 0 then 'school_admin' else 'student' end, 'active',
         case when i = 0 then null else 'HS' || lpad(i::text, 4, '0') end, case when i = 0 then null else '10A' || (i % 16) end
  from generate_series(0, 800) i;
insert into public.consent (user_id, org_id, kind, version)
  select u.id, '00000000-0000-4000-9000-000000000001', k, '2026-12-draft' from neon_auth."user" u, unnest(array['tos', 'privacy']) k;
insert into public.term (id, org_id, name, phase, phase_changed_at, opens_at, closes_at) values
  ('00000000-0000-4000-9000-000000000002', '00000000-0000-4000-9000-000000000001', 'HK mô phỏng', 'OPEN', now() - interval '1 day',
   now() - interval '1 day', now() + interval '6 days');
insert into public.session_day (id, term_id, label, weekday)
  select ('00000000-0000-4000-9000-0000000001' || lpad(d::text, 2, '0'))::uuid, '00000000-0000-4000-9000-000000000002',
         case d when 1 then 'Thứ Ba' else 'Thứ Năm' end, case d when 1 then 2 else 4 end from generate_series(1, 2) d;
insert into public.club (id, term_id, day_id, name, description, type, capacity, room_capacity, max_groups, approved, setup_answers, created_by)
  select ('00000000-0000-4000-9000-0000000002' || lpad(c::text, 2, '0'))::uuid, '00000000-0000-4000-9000-000000000002',
         ('00000000-0000-4000-9000-0000000001' || lpad((1 + c % 2)::text, 2, '0'))::uuid, 'CLB ' || c, 'Sinh hoạt hằng tuần.',
         case when c <= 2 then 'FREE' else 'LIMITED' end, case when c <= 2 then null else 35 end, case when c <= 2 then 45 end,
         case when c <= 2 then 20 end, true, '{}', '00000000-0000-4000-8000-000000000000'
  from generate_series(1, 20) c;
insert into public.registration (term_id, membership_id, status)
  select '00000000-0000-4000-9000-000000000002', m.id, 'submitted' from public.membership m
   where m.role = 'student' and right(m.student_code, 4)::int between 51 and 750;
-- Mỗi em 4 nguyện vọng mỗi buổi, lệch theo mã để các CLB đông khác nhau.
insert into public.preference (registration_id, term_id, day_id, club_id, rank)
  select r.id, r.term_id, c.day_id, c.id, c.hang
  from public.registration r
  cross join lateral (
    select x.id, x.day_id, row_number() over (partition by x.day_id order by md5(r.id::text || x.id::text)) as hang
    from public.club x where x.term_id = r.term_id) c
  where c.hang <= 4;
analyze;
