-- GL4 (đi trọn một học kỳ, 2026-12-25): tên bị bỏ trống.
--
-- 1. Học sinh trong danh sách trường không có dòng public.profile (DT2 cố ý), tên nằm ở roster_entry. Năm hàm chỉ đọc profile nên
--    phụ huynh, quản trị và giáo viên chấm thấy tên trống. Đổi sang app.ten_hs (profile trước, rồi danh sách trường).
--    Mỗi hàm dưới đây là đúng định nghĩa đang chạy, chỉ đổi chỗ lấy tên.
-- 2. public.ten_nhan_su(org): giáo viên đăng nhập bằng mã email không có tên, ô chọn giáo viên chỉ hiện 8 ký tự của mã.
--    Trả tên, hoặc email, của nhân sự một trường; chỉ quản trị trường đó (hoặc admin nền tảng đã mở khoá) gọi được.
-- Không đụng dữ liệu; không đi vào phân bổ (CLAUDE.md rule 2).

CREATE OR REPLACE FUNCTION public.ds_khieu_nai(p_term uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if app.uid() is null or not exists (select 1 from public.term t where t.id = p_term) or not public.term_admin(p_term) then
    return app.loi_c4('khong_du_quyen');
  end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', coalesce((
    select jsonb_agg(jsonb_build_object(
             'id', a.id, 'loai', a.loai, 'noi_dung', a.noi_dung, 'trang_thai', a.trang_thai, 'tra_loi', a.tra_loi,
             'created_at', a.created_at, 'xu_ly_luc', a.xu_ly_luc, 'buoi', d.label,
             'ma_hs', m.student_code, 'ten', coalesce(app.ten_hs(m.id), ''))
             order by (a.trang_thai in ('chap_nhan', 'tu_choi')), a.created_at)
      from public.appeal a
      join public.membership m on m.id = a.membership_id
      left join public.profile p on p.user_id = m.user_id
      left join public.session_day d on d.id = a.day_id
     where a.term_id = p_term), '[]'::jsonb));
end $function$;

CREATE OR REPLACE FUNCTION public.con_cua_toi()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := app.uid();
begin
  if v_uid is null then return app.loi_d5('khong_dang_nhap'); end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', coalesce((
    select jsonb_agg(jsonb_build_object(
             'student_user_id', g.student_user_id,
             'ten', coalesce(app.ten_hs(sm.id), ''),
             'lop', coalesce(sm.class_name, ''),
             'org', jsonb_build_object('name', o.name, 'slug', o.slug),
             'hoc_ky', hk.j)
           order by o.name, p.full_name)
      from public.guardian_link g
      join public.membership sm on sm.org_id = g.org_id and sm.user_id = g.student_user_id and sm.role = 'student' and sm.status = 'active'
      join public.organization o on o.id = g.org_id
      left join public.profile p on p.user_id = g.student_user_id
      left join lateral (
        select jsonb_build_object(
                 'id', t.id, 'name', t.name, 'phase', t.phase,
                 'buoi', coalesce((select jsonb_agg(jsonb_build_object(
                                            'label', s.label, 'club_name', cl.name, 'rank', k.rank,
                                            'co_mat', (select count(*) from public.attendance_mark am
                                                        where am.membership_id = sm.id and am.club_id = k.club_id and am.trang_thai = 'co_mat'),
                                            'vang', (select count(*) from public.attendance_mark am
                                                      where am.membership_id = sm.id and am.club_id = k.club_id and am.trang_thai = 'vang'),
                                            'vang_phep', (select count(*) from public.attendance_mark am
                                                           where am.membership_id = sm.id and am.club_id = k.club_id and am.trang_thai = 'vang_phep'))
                                          order by s.weekday nulls last, s.label)
                                     from app.cho_hien_tai(t.id) k
                                     join public.session_day s on s.id = k.day_id
                                     left join public.club cl on cl.id = k.club_id
                                    where k.membership_id = sm.id), '[]'::jsonb)) as j
          from public.term t
         where t.org_id = g.org_id and t.phase in ('PUBLISHED', 'APPEAL', 'MONITORING', 'ARCHIVED')
           and exists (select 1 from public.allocation_run r where r.term_id = t.id and r.chosen_at is not null)
         order by (t.phase = 'ARCHIVED'), t.created_at desc
         limit 1) hk on true
     where g.parent_user_id = v_uid and g.verified_at is not null), '[]'::jsonb));
end $function$;

CREATE OR REPLACE FUNCTION public.con_co_the_xoa()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', coalesce(jsonb_agg(jsonb_build_object(
           'membership_id', m.id, 'org_name', o.name, 'ten', coalesce(app.ten_hs(m.id), ''),
           'yeu_cau', (select jsonb_build_object('id', y.id, 'xoa_luc', y.xoa_luc) from public.yeu_cau_xoa y
                        where y.membership_id = m.id and y.trang_thai = 'cho' and y.yeu_cau_boi = app.uid())
         ) order by o.name), '[]'::jsonb))
  from public.guardian_link g
  join public.membership m on m.user_id = g.student_user_id and m.org_id = g.org_id and m.role = 'student'
  join public.organization o on o.id = g.org_id
  left join public.profile p on p.user_id = g.student_user_id
  where g.parent_user_id = app.uid() and g.verified_at is not null
$function$;

CREATE OR REPLACE FUNCTION public.bang_diem_thu_thach(p_challenge uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare ch public.challenge%rowtype; cl public.club%rowtype; out_ jsonb; mo boolean;
begin
  select * into ch from public.challenge where id = p_challenge;
  if not found or not public.challenge_manage(p_challenge) then return public.w4_loi('khong_du_quyen'); end if;
  select * into cl from public.club where id = ch.club_id;
  mo := public.w4_danh_tinh_mo(p_challenge);
  select coalesce(jsonb_agg(jsonb_build_object(
           'membership_id', case when mo then r.mid end, 'student_code', case when mo then r.student_code end,
           'full_name', case when mo then r.full_name else '' end, 'class_name', case when mo then r.class_name end,
           'attempt_no', r.attempt_no, 'final_score', r.final_score, 'source', r.source,
           'status', case
               when r.final_score is not null then case when r.final_score < ch.pass_mark then 'BELOW_PASS' else 'GRADED' end
               when r.attempt_no is null then 'NOT_ATTEMPTED'
               when not r.submitted then 'IN_PROGRESS'
               else 'PENDING' end)
         order by case when mo then r.student_code end, case when mo then r.mid end, md5(r.mid::text || p_challenge::text)), '[]'::jsonb) into out_
  from (
    select m.id as mid, m.student_code, coalesce(app.ten_hs(m.id), '') as full_name, m.class_name,
           l.attempt_no, (l.submitted_at is not null) as submitted, s.final_score, s.source
      from public.membership m
      join public.term x on x.org_id = m.org_id and x.id = cl.term_id
      left join public.profile p on p.user_id = m.user_id
      left join lateral (select t.attempt_no, t.submitted_at from public.attempt t
                          where t.challenge_id = ch.id and t.membership_id = m.id order by t.attempt_no desc limit 1) l on true
      left join public.score s on s.challenge_id = ch.id and s.membership_id = m.id
     where m.role = 'student' and m.status = 'active'
       and (exists (select 1 from public.preference f join public.registration g on g.id = f.registration_id
                     where g.membership_id = m.id and f.club_id = cl.id)
            or l.attempt_no is not null or s.final_score is not null)
  ) r;
  return jsonb_build_object('ok', true, 'data', out_, 'errors', '[]'::jsonb);
end $function$;

CREATE OR REPLACE FUNCTION public.ds_yeu_cau_xoa(p_org uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not (public.has_role(p_org, array['school_admin']) or app.pa_mo_khoa(p_org)) then
    return app.lt2_loi('khong_du_quyen');
  end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', coalesce((
    select jsonb_agg(jsonb_build_object(
             'id', y.id, 'vai', y.vai, 'ly_do', y.ly_do, 'tao_luc', y.tao_luc, 'xoa_luc', y.xoa_luc,
             'trang_thai', y.trang_thai,
             'ten', case when y.trang_thai = 'cho' then coalesce(nullif(y.sao_luu ->> 'full_name', ''), nullif(p.full_name, ''), y.sao_luu #>> '{roster,0,full_name}') end,
             'ma_hs', case when y.trang_thai = 'cho' then y.sao_luu ->> 'student_code' end,
             'lop', case when y.trang_thai = 'cho' then y.sao_luu ->> 'class_name' end)
           order by y.tao_luc desc)
      from public.yeu_cau_xoa y left join public.profile p on p.user_id = y.student_user_id
     where y.org_id = p_org), '[]'::jsonb));
end $function$;

create or replace function public.ten_nhan_su(p_org uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if app.uid() is null or not (public.has_role(p_org, array['school_admin']) or app.pa_mo_khoa(p_org)) then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb)));
  end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', coalesce((
    select jsonb_agg(jsonb_build_object('user_id', x.user_id, 'ten', x.ten))
      from (
        select distinct on (m.user_id) m.user_id,
               coalesce(nullif(btrim(p.full_name), ''), nullif(btrim(u.name), ''), nullif(btrim(re.full_name), ''), u.email, '') as ten
          from public.membership m
          join neon_auth."user" u on u.id = m.user_id
          left join public.profile p on p.user_id = m.user_id
          left join public.roster_entry re on re.org_id = m.org_id and re.claimed_by = m.user_id
         where m.org_id = p_org and m.role in ('school_admin', 'club_staff', 'homeroom')
         order by m.user_id
      ) x), '[]'::jsonb));
end $$;
revoke all on function public.ten_nhan_su(uuid) from public, anonymous, authenticated;
grant execute on function public.ten_nhan_su(uuid) to authenticated, service_role;
