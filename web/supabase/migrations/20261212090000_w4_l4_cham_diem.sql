-- W4 L4: cham diem, phan tich cau hoi, diem vao So nhap. Can migration W4 L1 + L3. Chay lai nhieu lan an toan.
--
-- Nguyen tac (nhu L1): DAP AN chi doc trong ham SECURITY DEFINER NOI BO (khong cap EXECUTE cho authenticated). Cac ham
-- authenticated goi duoc (nop_bai, huy_cau_hoi, phan_tich_cau_hoi, ...) KHONG doc question_key: chung chi goi ham noi bo.
-- (tests/test_w4_rls.py::test_ham_authenticated_goi_duoc_khong_doc_dap_an chan viec nay.)
--
--   * Diem lam tron: round(numeric) cua Postgres = lam tron xa so 0 (7,5 -> 8). final_score la so nguyen 0..10.
--   * QUIZ: final = round(10 * tong diem dung / tong diem cac cau (khong bi huy) trong bo cua luot), cau bo trong tinh 0.
--   * MEDIA: 2 nguoi cham doc lap (grader_assignment slot 1, 2); final = round(trung binh) khi ca hai da cham.
--   * Mot hoc sinh co nhieu luot (lam lai): diem lay tu luot DA NOP co attempt_no lon nhat (luot lam lai thay luot 1).
--   * score.source = 'import' (CSV) KHONG bi cham tu dong ghi de; chi bam nhap lai CSV moi doi duoc.
--   * Chi cham/nhap/huy khi hoc ky o giai doan OPEN..DEMAND_REVIEW (truoc khi xep).
--   * BELOW_PASS / NOT_ATTEMPTED la TRANG THAI suy ra (bang_diem_thu_thach), khong luu vao score.final_score.

-- ------------------------------------------------------------------ gioi han giai doan
create or replace function public.w4_con_cham_duoc(p_challenge uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce((select public.phase_rank(x.phase) between 2 and 4
                   from public.challenge ch join public.club c on c.id = ch.club_id join public.term x on x.id = c.term_id
                   where ch.id = p_challenge), false)
$$;

-- ------------------------------------------------------------------ ghi diem (chi luot DA NOP moi nhat; khong de len diem 'import')
create or replace function public.w4_ghi_diem(p_attempt uuid, p_diem integer, p_nguon text) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare a public.attempt%rowtype;
begin
  select * into a from public.attempt where id = p_attempt;
  if not found or a.submitted_at is null or p_diem is null then return false; end if;
  if exists (select 1 from public.attempt b where b.challenge_id = a.challenge_id and b.membership_id = a.membership_id
             and b.attempt_no > a.attempt_no and b.submitted_at is not null) then
    return false;          -- da co luot lam lai moi hon duoc nop
  end if;
  insert into public.score (challenge_id, membership_id, final_score, source, computed_at)
  values (a.challenge_id, a.membership_id, greatest(0, least(10, p_diem)), p_nguon, now())
  on conflict (challenge_id, membership_id) do update
    set final_score = excluded.final_score, source = excluded.source, computed_at = excluded.computed_at
    where public.score.source <> 'import';
  return true;
end $$;

-- ------------------------------------------------------------------ MEDIA: trung binh hai nguoi cham
create or replace function public.w4_tinh_media(p_attempt uuid) returns integer
language plpgsql security definer set search_path = ''
as $$
declare n integer; s numeric; fin integer;
begin
  select count(*) filter (where score is not null), avg(score) into n, s from public.grader_assignment where attempt_id = p_attempt;
  if n < 2 then return null; end if;                       -- can du hai nguoi cham
  fin := round(s)::integer;
  perform public.w4_ghi_diem(p_attempt, fin, 'manual');
  return fin;
end $$;

-- ------------------------------------------------------------------ cham mot luot (tu dong cho QUIZ; MEDIA khong co bai thi thi 0)
create or replace function public.w4_cham_luot(p_attempt uuid) returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  a    public.attempt%rowtype;
  ch   public.challenge%rowtype;
  got  numeric;
  tot  numeric;
  fin  integer;
begin
  select * into a from public.attempt where id = p_attempt;
  if not found or a.submitted_at is null then return null; end if;
  select * into ch from public.challenge where id = a.challenge_id;
  if ch.kind = 'QUIZ' then
    update public.answer an
       set auto_score = case
             when an.timed_out or an.response is null then 0
             when q.kind = 'mcq' and (an.response ->> 'choice') = (k.answer_key ->> 'choice') then q.points
             when q.kind = 'numeric'
                  and abs((an.response ->> 'value')::numeric - (k.answer_key ->> 'value')::numeric)
                      <= coalesce((k.answer_key ->> 'tolerance')::numeric, 0) then q.points
             else 0 end
      from public.question q
      left join public.question_key k on k.question_id = q.id
     where an.attempt_id = a.id and q.id = an.question_id and q.kind in ('mcq', 'numeric');
    select coalesce(sum(q.points), 0) into tot from public.question q where q.id = any (a.question_order) and q.voided_at is null;
    select coalesce(sum(an.auto_score), 0) into got
      from public.answer an join public.question q on q.id = an.question_id
     where an.attempt_id = a.id and q.voided_at is null;
    if tot = 0 then return null; end if;                    -- moi cau deu bi huy: khong co co so de cham
    fin := round(10 * got / tot)::integer;
    perform public.w4_ghi_diem(a.id, fin, 'auto');
    return fin;
  end if;
  -- MEDIA
  if not exists (select 1 from public.answer an where an.attempt_id = a.id and an.response is not null and not an.timed_out) then
    perform public.w4_ghi_diem(a.id, 0, 'auto');            -- khong nop bai quay/chup nao
    return 0;
  end if;
  return public.w4_tinh_media(a.id);
end $$;

-- Cham lai MOI luot da nop cua mot thu thach (sau khi huy cau). Tra so luot da cham lai.
create or replace function public.w4_cham_lai_thu_thach(p_challenge uuid) returns integer
language plpgsql security definer set search_path = ''
as $$
declare r record; n integer := 0;
begin
  for r in select id from public.attempt where challenge_id = p_challenge and submitted_at is not null order by attempt_no, id loop
    perform public.w4_cham_luot(r.id);
    n := n + 1;
  end loop;
  return n;
end $$;

-- ------------------------------------------------------------------ chot luot qua han (dich vu): chua nop sau deadline + 30 giay
create or replace function public.w4_chot_qua_han(p_challenge uuid default null) returns integer
language plpgsql security definer set search_path = ''
as $$
declare r record; n integer := 0;
begin
  for r in select id, deadline_at from public.attempt
            where submitted_at is null and clock_timestamp() > deadline_at + interval '30 seconds'
              and (p_challenge is null or challenge_id = p_challenge)
            order by id for update skip locked loop
    update public.attempt set submitted_at = r.deadline_at, flags = flags || jsonb_build_object('auto_closed', true) where id = r.id;
    perform public.w4_cham_luot(r.id);
    n := n + 1;
  end loop;
  return n;
end $$;

-- Ban cho giao vien/admin: chot cac luot qua han cua mot thu thach.
create or replace function public.chot_qua_han(p_challenge uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.challenge_manage(p_challenge) then return public.w4_loi('khong_du_quyen'); end if;
  return jsonb_build_object('ok', true, 'data', jsonb_build_object('da_chot', public.w4_chot_qua_han(p_challenge)), 'errors', '[]'::jsonb);
end $$;

-- ------------------------------------------------------------------ nop_bai: nhu L3 + cham tu dong
create or replace function public.nop_bai(p_attempt uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a     public.attempt%rowtype;
  ch    public.challenge%rowtype;
  nowt  timestamptz := clock_timestamp();
  n_ans integer;
  n_fast integer;
  fr    numeric;
  offer boolean;
begin
  select * into a from public.attempt where id = p_attempt for update;
  if not found or not public.my_student_membership(a.membership_id) then return public.w4_loi('khong_du_quyen'); end if;
  if a.submitted_at is not null then return public.w4_loi('da_nop'); end if;
  if nowt > a.deadline_at + interval '30 seconds' then return public.w4_loi('qua_han_nop'); end if;
  select * into ch from public.challenge where id = a.challenge_id;

  select count(*) filter (where not an.timed_out and an.elapsed_ms is not null),
         count(*) filter (where not an.timed_out and an.elapsed_ms is not null and an.elapsed_ms < public.nguong_nhanh_ms(an.question_id))
    into n_ans, n_fast
    from public.answer an join public.question q on q.id = an.question_id and q.kind in ('mcq', 'numeric')
    where an.attempt_id = a.id;
  fr := case when n_ans > 0 then round(n_fast::numeric / n_ans, 3) end;
  offer := ch.kind = 'QUIZ' and a.attempt_no = 1 and fr is not null and fr > 0.3 and nowt < ch.closes_at;

  update public.attempt
     set submitted_at = nowt, last_seen_at = nowt, fast_ratio = fr, retake_offered = offer,
         flags = case when fr is not null and fr > 0.3 then flags || jsonb_build_object('too_fast', true) else flags end
   where id = a.id;
  perform public.w4_cham_luot(a.id);                         -- L4: cham tu dong ngay khi nop (khong tra diem cho hoc sinh)
  return jsonb_build_object('ok', true,
    'data', jsonb_build_object('submitted_at', nowt, 'fast_ratio', fr, 'retake_offered', offer), 'errors', '[]'::jsonb);
end $$;

-- ------------------------------------------------------------------ MEDIA: phan cong, hang doi an danh, cham
-- Gan 2 nguoi cham (club_staff active cua CLB) cho moi bai MEDIA da nop chua du 2 nguoi; chia deu theo tai.
create or replace function public.phan_cong_cham(p_challenge uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  ch     public.challenge%rowtype;
  staff  uuid[];
  a      record;
  have   uuid[];
  pick   uuid;
  slot_  smallint;
  n_new  integer := 0;
begin
  select * into ch from public.challenge where id = p_challenge;
  if not found or not public.challenge_manage(p_challenge) then return public.w4_loi('khong_du_quyen'); end if;
  if ch.kind <> 'MEDIA' then return public.w4_loi('khong_phai_media'); end if;
  if not public.w4_con_cham_duoc(p_challenge) then return public.w4_loi('het_giai_doan_cham'); end if;
  select coalesce(array_agg(s.user_id order by s.user_id), '{}') into staff
    from public.club_staff s where s.club_id = ch.club_id and public.can_be_staff(ch.club_id, s.user_id);
  if cardinality(staff) < 2 then
    return public.w4_loi('thieu_nguoi_cham', jsonb_build_object('co', cardinality(staff), 'can', 2));
  end if;
  perform public.w4_chot_qua_han(p_challenge);
  for a in select t.id from public.attempt t
            where t.challenge_id = p_challenge and t.submitted_at is not null
              and exists (select 1 from public.answer an where an.attempt_id = t.id and an.response is not null and not an.timed_out)
              and (select count(*) from public.grader_assignment g where g.attempt_id = t.id) < 2
            order by t.submitted_at, t.id loop
    select coalesce(array_agg(g.grader_user_id), '{}') into have from public.grader_assignment g where g.attempt_id = a.id;
    while cardinality(have) < 2 loop
      select u.user_id into pick from unnest(staff) as u(user_id)
        where not (u.user_id = any (have))
        order by (select count(*) from public.grader_assignment g join public.attempt t2 on t2.id = g.attempt_id
                   where g.grader_user_id = u.user_id and t2.challenge_id = p_challenge), u.user_id
        limit 1;
      select min(x) into slot_ from generate_series(1, 2) x
        where not exists (select 1 from public.grader_assignment g where g.attempt_id = a.id and g.slot = x);
      insert into public.grader_assignment (attempt_id, slot, grader_user_id) values (a.id, slot_, pick);
      have := have || pick;
      n_new := n_new + 1;
    end loop;
  end loop;
  return jsonb_build_object('ok', true, 'data', jsonb_build_object('da_gan', n_new), 'errors', '[]'::jsonb);
end $$;

-- Hang doi cua NGUOI CHAM DANG DANG NHAP: chi bai duoc gan, KHONG co ten, ma hoc sinh, lop, membership. Ma bai chi la so thu tu.
create or replace function public.hang_doi_cham(p_challenge uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare out_ jsonb;
begin
  if auth.uid() is null then return public.w4_loi('khong_du_quyen'); end if;
  select coalesce(jsonb_agg(jsonb_build_object(
           'attempt_id', t.id, 'ma', 'B' || lpad(t.rn::text, 3, '0'), 'slot', t.slot, 'my_score', t.score,
           'media', t.media) order by t.rn), '[]'::jsonb) into out_
  from (
    select a.id, g.slot, g.score, row_number() over (order by a.id) as rn,
           (select coalesce(jsonb_agg(jsonb_build_object(
                     'question_id', an.question_id, 'stem', q.body ->> 'stem',
                     'path', an.response ->> 'path', 'media', an.response ->> 'media', 'duration_s', an.response -> 'duration_s')
                   order by q.sort, an.question_id), '[]'::jsonb)
              from public.answer an join public.question q on q.id = an.question_id
             where an.attempt_id = a.id and an.response is not null and not an.timed_out) as media
      from public.grader_assignment g
      join public.attempt a on a.id = g.attempt_id
     where g.grader_user_id = auth.uid() and a.challenge_id = p_challenge and a.submitted_at is not null
       and public.attempt_can_grade(a.id, auth.uid())
  ) t;
  return jsonb_build_object('ok', true, 'data', out_, 'errors', '[]'::jsonb);
end $$;

-- Nguoi cham cho diem nguyen 0..10 cho bai DUOC GAN cho minh. Khi du hai diem, trigger tinh final_score.
create or replace function public.cham_bai(p_attempt uuid, p_diem integer) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare a public.attempt%rowtype; n integer;
begin
  if auth.uid() is null then return public.w4_loi('khong_du_quyen'); end if;
  select * into a from public.attempt where id = p_attempt;
  if not found or not exists (select 1 from public.grader_assignment g where g.attempt_id = p_attempt and g.grader_user_id = auth.uid())
     or not public.attempt_can_grade(p_attempt, auth.uid()) then
    return public.w4_loi('khong_du_quyen');
  end if;
  if p_diem is null or p_diem < 0 or p_diem > 10 then return public.w4_loi('diem_khong_hop_le'); end if;
  if a.submitted_at is null then return public.w4_loi('chua_nop'); end if;
  if not public.w4_con_cham_duoc(a.challenge_id) then return public.w4_loi('het_giai_doan_cham'); end if;
  update public.grader_assignment set score = p_diem where attempt_id = p_attempt and grader_user_id = auth.uid();
  select count(*) into n from public.grader_assignment where attempt_id = p_attempt and score is not null;
  return jsonb_build_object('ok', true, 'data', jsonb_build_object('da_cham', n, 'can', 2), 'errors', '[]'::jsonb);
end $$;

create or replace function public.w4_sau_cham() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.score is distinct from old.score and new.score is not null then
    perform public.w4_tinh_media(new.attempt_id);
  end if;
  return null;
end $$;
drop trigger if exists grader_assignment_tinh_diem on public.grader_assignment;
create trigger grader_assignment_tinh_diem after update of score on public.grader_assignment
  for each row execute function public.w4_sau_cham();

-- ------------------------------------------------------------------ bang diem + trang thai (cho quan ly)
-- status: GRADED (>= diem dat) | BELOW_PASS | NOT_ATTEMPTED | IN_PROGRESS (da bat dau, chua nop) | PENDING (da nop, chua co diem).
create or replace function public.bang_diem_thu_thach(p_challenge uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare ch public.challenge%rowtype; cl public.club%rowtype; out_ jsonb;
begin
  select * into ch from public.challenge where id = p_challenge;
  if not found or not public.challenge_manage(p_challenge) then return public.w4_loi('khong_du_quyen'); end if;
  select * into cl from public.club where id = ch.club_id;
  select coalesce(jsonb_agg(jsonb_build_object(
           'membership_id', r.mid, 'student_code', r.student_code, 'full_name', r.full_name, 'class_name', r.class_name,
           'attempt_no', r.attempt_no, 'final_score', r.final_score, 'source', r.source,
           'status', case
               when r.final_score is not null then case when r.final_score < ch.pass_mark then 'BELOW_PASS' else 'GRADED' end
               when r.attempt_no is null then 'NOT_ATTEMPTED'
               when not r.submitted then 'IN_PROGRESS'
               else 'PENDING' end)
         order by r.student_code, r.mid), '[]'::jsonb) into out_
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

-- ------------------------------------------------------------------ phan tich cau hoi (QUIZ) + lech giua hai nguoi cham (MEDIA)
-- Moi cau: so luot thay, % dung (0..1), do phan biet = %dung(1/3 diem cao) - %dung(1/3 diem thap) (can >= 6 bai nop).
-- Co: negative_discrimination (< 0), too_easy (> 0,9), too_hard (< 0,2); hai co sau chi khi >= 5 luot thay cau.
create or replace function public.phan_tich_cau_hoi(p_challenge uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare ch public.challenge%rowtype; v_items jsonb; v_gap jsonb; n_att integer;
begin
  select * into ch from public.challenge where id = p_challenge;
  if not found or not public.challenge_manage(p_challenge) then return public.w4_loi('khong_du_quyen'); end if;
  with att as (
    select distinct on (a.membership_id) a.id, a.question_order
      from public.attempt a where a.challenge_id = p_challenge and a.submitted_at is not null
      order by a.membership_id, a.attempt_no desc),
  per_att as (
    select att.id,
           (select coalesce(sum(q.points), 0) from public.question q where q.id = any (att.question_order) and q.voided_at is null) as den,
           (select coalesce(sum(an.auto_score), 0) from public.answer an join public.question q on q.id = an.question_id
             where an.attempt_id = att.id and q.voided_at is null) as num
      from att),
  ranked as (
    select id, row_number() over (order by (num / nullif(den, 0)) desc nulls last, id) as rn, count(*) over () as n from per_att),
  grp as (
    select id, case when n >= 6 and rn <= floor(n / 3.0) then 'top' when n >= 6 and rn > n - floor(n / 3.0) then 'bottom' end as g from ranked),
  seen as (
    select att.id as aid, q.id as qid, q.points, coalesce(an.auto_score, 0) >= q.points and q.points > 0 as ok, gr.g
      from att join public.question q on q.id = any (att.question_order) and q.kind in ('mcq', 'numeric')
      left join public.answer an on an.attempt_id = att.id and an.question_id = q.id
      join grp gr on gr.id = att.id),
  stat as (
    select q.id, q.kind, q.difficulty, q.body ->> 'stem' as stem, q.voided_at is not null as voided, q.sort, q.created_at,
           count(s.aid) as n_seen, count(s.aid) filter (where s.ok) as n_ok,
           count(s.aid) filter (where s.g = 'top') as n_top, count(s.aid) filter (where s.g = 'top' and s.ok) as ok_top,
           count(s.aid) filter (where s.g = 'bottom') as n_bot, count(s.aid) filter (where s.g = 'bottom' and s.ok) as ok_bot
      from public.question q left join seen s on s.qid = q.id
     where q.challenge_id = p_challenge and q.kind in ('mcq', 'numeric')
     group by q.id),
  fin as (
    select st.*, case when n_seen > 0 then round(n_ok::numeric / n_seen, 3) end as pct,
           case when n_top > 0 and n_bot > 0 then round(ok_top::numeric / n_top - ok_bot::numeric / n_bot, 3) end as disc
      from stat st)
  select coalesce(jsonb_agg(jsonb_build_object(
           'question_id', f.id, 'kind', f.kind, 'difficulty', f.difficulty, 'stem', f.stem, 'voided', f.voided,
           'n_seen', f.n_seen, 'pct_correct', f.pct, 'discrimination', f.disc,
           'flags', to_jsonb(array_remove(array[
              case when not f.voided and f.disc is not null and f.disc < 0 then 'negative_discrimination' end,
              case when not f.voided and f.n_seen >= 5 and f.pct > 0.9 then 'too_easy' end,
              case when not f.voided and f.n_seen >= 5 and f.pct < 0.2 then 'too_hard' end], null)))
         order by f.sort, f.created_at, f.id), '[]'::jsonb),
         (select count(*) from att)
    into v_items, n_att from fin f;
  select jsonb_build_object(
           'n_pairs', count(*) filter (where n = 2), 'avg_gap', round(avg(gap) filter (where n = 2), 2),
           'warning', coalesce(avg(gap) filter (where n = 2) > 1.5, false),
           'n_assigned', count(*), 'n_pending', count(*) filter (where n < 2))
    into v_gap
    from (select g.attempt_id, count(g.score) as n, max(g.score) - min(g.score) as gap
            from public.grader_assignment g join public.attempt a on a.id = g.attempt_id
           where a.challenge_id = p_challenge group by g.attempt_id) z;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb,
    'data', jsonb_build_object('kind', ch.kind, 'n_attempts', n_att, 'min_n_flag', 5, 'min_n_discrimination', 6,
                               'items', v_items, 'grader_gap', v_gap));
end $$;

-- ------------------------------------------------------------------ admin huy/khoi phuc mot cau -> cham lai moi nguoi, ghi nhat ky
create or replace function public.huy_cau_hoi(p_question uuid, p_huy boolean default true, p_ly_do text default null) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  q  public.question%rowtype;
  ch public.challenge%rowtype;
  tm uuid;
  org_ uuid;
  n  integer;
begin
  select * into q from public.question where id = p_question;
  if not found then return public.w4_loi('khong_tim_thay'); end if;
  select * into ch from public.challenge where id = q.challenge_id;
  select c.term_id, x.org_id into tm, org_ from public.club c join public.term x on x.id = c.term_id where c.id = ch.club_id;
  if not public.term_admin(tm) then return public.w4_loi('khong_du_quyen'); end if;
  if q.kind not in ('mcq', 'numeric') then return public.w4_loi('cau_hoi_khong_hop_le'); end if;
  if not public.w4_con_cham_duoc(ch.id) then return public.w4_loi('het_giai_doan_cham'); end if;
  if coalesce(p_huy, true) = (q.voided_at is not null) then
    return jsonb_build_object('ok', true, 'data', jsonb_build_object('da_cham_lai', 0, 'khong_doi', true), 'errors', '[]'::jsonb);
  end if;
  update public.question set voided_at = case when coalesce(p_huy, true) then now() end where id = q.id;
  n := public.w4_cham_lai_thu_thach(ch.id);
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after)
  values (org_, auth.uid(), case when coalesce(p_huy, true) then 'void_question' else 'unvoid_question' end, 'question', q.id,
          jsonb_build_object('voided_at', q.voided_at),
          jsonb_build_object('challenge_id', ch.id, 'reason', left(coalesce(p_ly_do, ''), 500), 'regraded', n));
  return jsonb_build_object('ok', true, 'data', jsonb_build_object('da_cham_lai', n, 'khong_doi', false), 'errors', '[]'::jsonb);
end $$;

-- ------------------------------------------------------------------ nhap diem tu CSV (student_code, club, score): xem truoc roi mot giao dich
-- p_rows: [{line, student_code, club, score}]. p_commit = false: chi kiem tra; true: ghi tat ca hoac khong gi ca.
create or replace function public.nhap_diem_csv(p_term uuid, p_rows jsonb, p_commit boolean default false) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  t      public.term%rowtype;
  r      jsonb;
  res    jsonb := '[]'::jsonb;
  ln     integer;
  code_  text;
  clbn   text;
  sc     text;
  mid    uuid;
  cid    uuid;
  chid   uuid;
  e      text;
  rep    boolean;
  n_ok   integer := 0;
  n_err  integer := 0;
  seen   text[] := '{}';
  good   jsonb := '[]'::jsonb;
  g      jsonb;
begin
  select * into t from public.term where id = p_term;
  if not found or not public.term_readable(p_term) then return public.w4_loi('khong_du_quyen'); end if;
  if jsonb_typeof(p_rows) is distinct from 'array' or jsonb_array_length(p_rows) = 0 or jsonb_array_length(p_rows) > 5000 then
    return public.w4_loi('csv_khong_hop_le');
  end if;
  if public.phase_rank(t.phase) not between 2 and 4 then return public.w4_loi('het_giai_doan_cham'); end if;
  if not (public.term_admin(p_term) or exists (
       select 1 from public.club c join public.challenge ch on ch.club_id = c.id
        where c.term_id = p_term and public.challenge_manage(ch.id))) then
    return public.w4_loi('khong_du_quyen');
  end if;
  for r in select x from jsonb_array_elements(p_rows) x loop
    ln := coalesce(nullif(r ->> 'line', '')::integer, 0);
    code_ := btrim(coalesce(r ->> 'student_code', ''));
    clbn := btrim(coalesce(r ->> 'club', ''));
    sc := btrim(coalesce(r ->> 'score', ''));
    e := null; rep := false; mid := null; cid := null; chid := null;
    select m.id into mid from public.membership m
      where m.org_id = t.org_id and m.role = 'student' and m.status = 'active' and lower(m.student_code) = lower(code_);
    select c.id, ch.id into cid, chid from public.club c left join public.challenge ch on ch.club_id = c.id
      where c.term_id = p_term and lower(c.name) = lower(clbn) order by (ch.id is null) limit 1;
    if code_ = '' or mid is null then e := 'ma_hoc_sinh_khong_ton_tai';
    elsif clbn = '' or cid is null then e := 'clb_khong_ton_tai';
    elsif chid is null then e := 'clb_khong_co_thu_thach';
    elsif not public.challenge_manage(chid) then e := 'khong_du_quyen';
    elsif sc !~ '^(10|[0-9])$' then e := 'diem_khong_hop_le';
    elsif not exists (select 1 from public.preference f join public.registration g2 on g2.id = f.registration_id
                       where g2.membership_id = mid and f.club_id = cid) then e := 'khong_liet_ke_clb';
    elsif (mid::text || ':' || cid::text) = any (seen) then e := 'trung_dong';
    end if;
    if e is null then
      seen := seen || (mid::text || ':' || cid::text);
      rep := exists (select 1 from public.score s where s.challenge_id = chid and s.membership_id = mid);
      n_ok := n_ok + 1;
      good := good || jsonb_build_object('challenge_id', chid, 'membership_id', mid, 'score', sc::integer);
      res := res || jsonb_build_object('line', ln, 'status', 'ok', 'replaces', rep);
    else
      n_err := n_err + 1;
      res := res || jsonb_build_object('line', ln, 'status', 'error', 'code', e);
    end if;
  end loop;
  if p_commit then
    if n_err > 0 then
      return public.w4_loi('csv_co_loi', jsonb_build_object('so_loi', n_err),
        jsonb_build_object('rows', res, 'n_ok', n_ok, 'n_error', n_err, 'committed', false));
    end if;
    for g in select x from jsonb_array_elements(good) x loop
      insert into public.score (challenge_id, membership_id, final_score, source, computed_at)
      values ((g ->> 'challenge_id')::uuid, (g ->> 'membership_id')::uuid, (g ->> 'score')::smallint, 'import', now())
      on conflict (challenge_id, membership_id) do update
        set final_score = excluded.final_score, source = 'import', computed_at = excluded.computed_at;
    end loop;
    insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after)
    values (t.org_id, auth.uid(), 'import_scores', 'term', p_term, null, jsonb_build_object('rows', n_ok));
  end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb,
    'data', jsonb_build_object('rows', res, 'n_ok', n_ok, 'n_error', n_err, 'committed', p_commit));
end $$;

-- ------------------------------------------------------------------ doi chieu pass_mark <-> club.setup_answers.diem_san (W3)
-- Mot nguon: neu CLB co thu thach thi diem san cua CLB = challenge.pass_mark va loai_thu_thach khop challenge.kind.
-- (Kiosk dung diem_san lam san xet; cong PRECHECK->OPEN cua W3 doc setup_answers nen luon thay gia tri dong bo.)
create or replace function public.w4_dong_bo_clb(p_club uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare ch public.challenge%rowtype; c public.club%rowtype; moi jsonb;
begin
  select * into ch from public.challenge where club_id = p_club;
  if not found then return; end if;
  select * into c from public.club where id = p_club;
  moi := c.setup_answers || jsonb_build_object(
           'diem_san', ch.pass_mark::int,
           'loai_thu_thach', case when ch.kind = 'QUIZ' then 'TRAC_NGHIEM'
                                  when c.setup_answers ->> 'loai_thu_thach' in ('VIDEO', 'ANH') then c.setup_answers ->> 'loai_thu_thach'
                                  else 'VIDEO' end);
  if moi is distinct from c.setup_answers then
    update public.club set setup_answers = moi where id = p_club;
  end if;
end $$;

create or replace function public.w4_challenge_dong_bo() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform public.w4_dong_bo_clb(new.club_id);
  return null;
end $$;
drop trigger if exists challenge_dong_bo on public.challenge;
create trigger challenge_dong_bo after insert or update of pass_mark, kind on public.challenge
  for each row execute function public.w4_challenge_dong_bo();

-- Truong hop nguoc: sua setup_answers cua CLB khi da co thu thach -> ep lai diem_san = pass_mark.
create or replace function public.w4_club_giu_diem_san() returns trigger
language plpgsql set search_path = ''
as $$
declare ch public.challenge%rowtype;
begin
  select * into ch from public.challenge where club_id = new.id;
  if found then
    new.setup_answers := new.setup_answers || jsonb_build_object('diem_san', ch.pass_mark::int);
  end if;
  return new;
end $$;
drop trigger if exists club_giu_diem_san on public.club;
create trigger club_giu_diem_san before update of setup_answers on public.club
  for each row execute function public.w4_club_giu_diem_san();

-- ------------------------------------------------------------------ quyen ham
revoke all on function
  public.w4_con_cham_duoc(uuid), public.w4_ghi_diem(uuid, integer, text), public.w4_tinh_media(uuid), public.w4_cham_luot(uuid),
  public.w4_cham_lai_thu_thach(uuid), public.w4_chot_qua_han(uuid), public.w4_sau_cham(),
  public.w4_dong_bo_clb(uuid), public.w4_challenge_dong_bo(), public.w4_club_giu_diem_san(),
  public.chot_qua_han(uuid), public.phan_cong_cham(uuid), public.hang_doi_cham(uuid), public.cham_bai(uuid, integer),
  public.bang_diem_thu_thach(uuid), public.phan_tich_cau_hoi(uuid), public.huy_cau_hoi(uuid, boolean, text),
  public.nhap_diem_csv(uuid, jsonb, boolean), public.nop_bai(uuid)
  from public, anon, authenticated;
-- Noi bo: chi service role (ham DEFINER khac goi duoc vi chay bang quyen chu so huu).
grant execute on function
  public.w4_con_cham_duoc(uuid), public.w4_ghi_diem(uuid, integer, text), public.w4_tinh_media(uuid), public.w4_cham_luot(uuid),
  public.w4_cham_lai_thu_thach(uuid), public.w4_chot_qua_han(uuid) to service_role;
grant execute on function
  public.chot_qua_han(uuid), public.phan_cong_cham(uuid), public.hang_doi_cham(uuid), public.cham_bai(uuid, integer),
  public.bang_diem_thu_thach(uuid), public.phan_tich_cau_hoi(uuid), public.huy_cau_hoi(uuid, boolean, text),
  public.nhap_diem_csv(uuid, jsonb, boolean), public.nop_bai(uuid)
  to authenticated, service_role;
