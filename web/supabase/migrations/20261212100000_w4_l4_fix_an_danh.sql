-- W4 L4 FIX 1 + 2. Chay lai nhieu lan an toan.
--
-- FIX 1 (cham MEDIA an danh): nguoi cham la club_staff nen challenge_manage = true; truoc day ho SELECT duoc attempt.membership_id, moi duong dan
-- clip (answer) va score, roi ghep voi bang_diem_thu_thach (ten) de biet clip nao cua ai. Tu nay, voi thu thach MEDIA, chi QUAN TRI TRUONG
-- (term_admin) doc duoc attempt / answer / score va danh tinh trong bang diem NGAY; giao vien khac chi doc sau khi MOI bai da nop co diem
-- (w4_cham_xong). Truoc do ho chi dung hang_doi_cham (ma bai B001..., khong danh tinh) va cham_bai.
-- FIX 2: w4_chot_qua_han chi chay khi co nguoi mo trang ket qua; them chot_qua_han_hoc_ky (admin, ca hoc ky) de duong xuat So nhap goi truoc khi doc diem.

create or replace function public.w4_cham_xong(p_challenge uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select not exists (
    select 1 from public.attempt a
     where a.challenge_id = p_challenge and a.submitted_at is not null
       and not exists (select 1 from public.score s where s.challenge_id = a.challenge_id and s.membership_id = a.membership_id))
$$;

-- Danh tinh (attempt, answer, score, ten trong bang diem) co duoc lo cho nguoi goi khong?
create or replace function public.w4_danh_tinh_mo(p_challenge uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce((
    select ch.kind = 'QUIZ' or public.term_admin(c.term_id) or public.w4_cham_xong(ch.id)
      from public.challenge ch join public.club c on c.id = ch.club_id where ch.id = p_challenge), false)
$$;

create or replace function public.attempt_manage(a uuid) returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.attempt t where t.id = a and public.challenge_manage(t.challenge_id) and public.w4_danh_tinh_mo(t.challenge_id)) $$;

drop policy if exists attempt_select on public.attempt;
create policy attempt_select on public.attempt for select to authenticated
  using (public.my_student_membership(membership_id)
         or (public.challenge_manage(challenge_id) and public.w4_danh_tinh_mo(challenge_id)));

drop policy if exists score_select on public.score;
create policy score_select on public.score for select to authenticated
  using (public.challenge_manage(challenge_id) and public.w4_danh_tinh_mo(challenge_id));

-- bang_diem_thu_thach: giu nguyen, nhung danh tinh = null khi chua duoc lo.
create or replace function public.bang_diem_thu_thach(p_challenge uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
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
    select m.id as mid, m.student_code, coalesce(p.full_name, '') as full_name, m.class_name,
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
end $$;

-- FIX 2: chot cac luot qua han cua ca hoc ky (admin), chi khi con duoc cham (OPEN..DEMAND_REVIEW); goi truoc khi xuat So nhap.
create or replace function public.chot_qua_han_hoc_ky(p_term uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare r record; n integer := 0;
begin
  if not public.term_admin(p_term) then return public.w4_loi('khong_du_quyen'); end if;
  for r in select ch.id from public.challenge ch join public.club c on c.id = ch.club_id
            where c.term_id = p_term and public.w4_con_cham_duoc(ch.id) order by ch.id loop
    n := n + public.w4_chot_qua_han(r.id);
  end loop;
  return jsonb_build_object('ok', true, 'data', jsonb_build_object('da_chot', n), 'errors', '[]'::jsonb);
end $$;

-- Ban cho quan ly cung chi chot khi con trong giai doan cham (sau khi da xep, diem khong doi nua).
create or replace function public.chot_qua_han(p_challenge uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.challenge_manage(p_challenge) then return public.w4_loi('khong_du_quyen'); end if;
  if not public.w4_con_cham_duoc(p_challenge) then
    return jsonb_build_object('ok', true, 'data', jsonb_build_object('da_chot', 0), 'errors', '[]'::jsonb);
  end if;
  return jsonb_build_object('ok', true, 'data', jsonb_build_object('da_chot', public.w4_chot_qua_han(p_challenge)), 'errors', '[]'::jsonb);
end $$;

revoke all on function public.w4_cham_xong(uuid), public.w4_danh_tinh_mo(uuid), public.attempt_manage(uuid), public.bang_diem_thu_thach(uuid),
  public.chot_qua_han_hoc_ky(uuid), public.chot_qua_han(uuid) from public, anonymous, authenticated;
grant execute on function public.w4_cham_xong(uuid), public.w4_danh_tinh_mo(uuid) to authenticated, service_role;   -- dung trong policy RLS (chi tra boolean)
grant execute on function public.attempt_manage(uuid), public.bang_diem_thu_thach(uuid), public.chot_qua_han_hoc_ky(uuid), public.chot_qua_han(uuid)
  to authenticated, service_role;
