-- AV1: đề thử thách chỉ được trả khi lượt còn đang làm. lay_de_thi trả `da_nop` sau khi nộp và `het_gio` sau hạn;
-- bat_dau_thu_thach tiếp tục lượt dở chỉ trong hạn. Chỉ thay thân hai hàm; chữ ký và quyền giữ nguyên. Chạy lại được.

create or replace function public.bat_dau_thu_thach(p_challenge uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  ch      public.challenge%rowtype;
  cl      public.club%rowtype;
  mid     uuid;
  prev    public.attempt%rowtype;
  n_prev  integer;
  no_     smallint := 1;
  nowt    timestamptz := clock_timestamp();
  qorder  uuid[] := '{}';
  picked  uuid[];
  r       record;
  qid     uuid;
  oo      jsonb := '{}'::jsonb;
  new_id  uuid;
begin
  if app.uid() is null then return public.w4_loi('khong_du_quyen'); end if;
  select * into ch from public.challenge where id = p_challenge;
  if not found then return public.w4_loi('khong_co_thu_thach'); end if;
  select * into cl from public.club where id = ch.club_id;
  select m.id into mid from public.membership m
    join public.term x on x.org_id = m.org_id
    where x.id = cl.term_id and m.user_id = app.uid() and m.role = 'student' and m.status = 'active';
  if mid is null or not cl.approved or not public.student_listed_club(cl.id) then
    return public.w4_loi('khong_du_quyen');
  end if;
  if public.term_phase(cl.term_id) <> 'OPEN' then return public.w4_loi('chua_mo_thu_thach'); end if;

  -- luot dang lam do (khoa theo membership + challenge de hai yeu cau song song khong tao hai luot)
  perform 1 from public.membership where id = mid for update;
  select count(*) into n_prev from public.attempt where challenge_id = ch.id and membership_id = mid;
  select * into prev from public.attempt where challenge_id = ch.id and membership_id = mid order by attempt_no desc limit 1;
  if n_prev > 0 and prev.submitted_at is null then
    if nowt > prev.deadline_at then
      return public.w4_loi('het_gio');
    end if;
    return jsonb_build_object('ok', true, 'data', public.w4_de_thi(prev.id) || jsonb_build_object('resumed', true), 'errors', '[]'::jsonb);
  end if;
  if nowt < ch.opens_at or nowt > ch.closes_at then
    return public.w4_loi('ngoai_thoi_gian', jsonb_build_object('mo', ch.opens_at, 'dong', ch.closes_at));
  end if;
  if n_prev > 0 then
    if n_prev >= 2 or not prev.retake_offered then return public.w4_loi('da_lam_thu_thach'); end if;
    no_ := 2;
  end if;

  -- rut bo cau: dung co cau do kho cua challenge; moi bank_group toi da 1 cau; cau da bo (voided) khong rut
  if ch.kind = 'QUIZ' then
    for r in select e.key as d, (e.value #>> '{}')::int as n from jsonb_each(ch.mix) e where (e.value #>> '{}')::int > 0 loop
      select coalesce(array_agg(g.id), '{}') into picked from (
        select s.id from (
          select distinct on (coalesce(q.bank_group, q.id::text)) q.id
          from public.question q
          where q.challenge_id = ch.id and q.voided_at is null and q.difficulty = r.d and q.kind in ('mcq', 'numeric')
          order by coalesce(q.bank_group, q.id::text), random()) s
        order by random() limit r.n) g;
      if cardinality(picked) < r.n then
        return public.w4_loi('ngan_hang_thieu', jsonb_build_object('do_kho', r.d, 'can', r.n, 'co', cardinality(picked)));
      end if;
      qorder := qorder || picked;
    end loop;
    select array_agg(x order by random()) into qorder from unnest(qorder) x;     -- xao thu tu cau
  else
    select coalesce(array_agg(q.id order by q.sort, q.created_at), '{}') into qorder
      from public.question q where q.challenge_id = ch.id and q.voided_at is null and q.kind = 'upload';
    if cardinality(qorder) = 0 then return public.w4_loi('ngan_hang_thieu', jsonb_build_object('do_kho', 'upload', 'can', 1, 'co', 0)); end if;
  end if;

  -- xao thu tu dap an cua cau trac nghiem
  foreach qid in array qorder loop
    for r in select jsonb_array_length(q.body -> 'options') as n from public.question q where q.id = qid and q.kind = 'mcq' loop
      oo := oo || jsonb_build_object(qid::text, (select to_jsonb(array_agg(i order by random())) from generate_series(0, r.n - 1) i));
    end loop;
  end loop;

  insert into public.attempt (challenge_id, membership_id, attempt_no, started_at, deadline_at, last_seen_at,
                              question_order, option_order, per_question_started_at)
  values (ch.id, mid, no_, nowt, nowt + make_interval(secs => ch.duration_sec), nowt, qorder, oo,
          jsonb_build_object(qorder[1]::text, nowt))
  returning id into new_id;
  return jsonb_build_object('ok', true, 'data', public.w4_de_thi(new_id) || jsonb_build_object('resumed', false), 'errors', '[]'::jsonb);
end $$;

create or replace function public.lay_de_thi(p_attempt uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a    public.attempt%rowtype;
  nowt timestamptz := clock_timestamp();
  gap  numeric;
begin
  select * into a from public.attempt where id = p_attempt for update;
  if not found or not public.my_student_membership(a.membership_id) then return public.w4_loi('khong_du_quyen'); end if;
  if a.submitted_at is not null then return public.w4_loi('da_nop'); end if;
  if nowt > a.deadline_at then return public.w4_loi('het_gio'); end if;
  gap := extract(epoch from nowt - a.last_seen_at);
  update public.attempt
     set last_seen_at = nowt,
         flags = case when gap > 20 then jsonb_set(flags, '{reconnect}',
                    coalesce(flags -> 'reconnect', '[]'::jsonb) || jsonb_build_object('at', nowt, 'gap_s', round(gap)))
                  else flags end
   where id = a.id;
  return jsonb_build_object('ok', true, 'data', public.w4_de_thi(a.id), 'errors', '[]'::jsonb);
end $$;
