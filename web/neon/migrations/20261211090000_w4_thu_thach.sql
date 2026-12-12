-- W4 L1: thu thach vao CLB Tuyen chon (challenge, question, question_key, attempt, answer, score, grader_assignment),
-- RLS va do gio PHIA MAY CHU. Can migration W2 + W3 (organization, membership, term, club, club_staff, registration,
-- preference, audit_log, has_role, term_admin, is_club_staff, ...). Chay lai nhieu lan an toan (idempotent).
-- Nguon: docs/ke_hoach/web/KIEN_TRUC_WEB.md muc 5, FA_DAA_VISION.md muc 7.1-7.3.
--
-- Nguyen tac (nhu W2/W3): RLS la ranh gioi bao mat; moi bang BAT RLS, mac dinh TU CHOI; moi policy "to authenticated";
-- ham ho tro SECURITY DEFINER, search_path = ''. Rieng W4:
--   * DAP AN nam trong question_key: bang BAT RLS, KHONG co policy, KHONG co quyen cho anonymous/authenticated.
--     Chi service role (bypassrls) va cac ham SECURITY DEFINER doc duoc. Khong view, khong RPC nao tra dap an cho trinh duyet.
--   * attempt, answer, score KHONG ghi truc tiep tu API: chi qua bat_dau_thu_thach / luu_cau / nop_bai (SECURITY DEFINER).
--   * Gio chay theo clock_timestamp() cua MAY CHU; deadline_at luu o may chu; khong tin dong ho trinh duyet.
--
-- Ma tran (authenticated; "admin" = school_admin active cua DUNG org hoac platform admin; "staff" = club_staff duoc gan CLB):
--   challenge        select: admin | staff cua CLB | HS (da liet ke CLB trong nguyen vong, CLB da duyet, tu OPEN).
--                    insert/update/delete: admin | staff cua CLB, CLB Tuyen chon, SETUP..OPEN, chua co luot lam nao
--                    (da co luot lam: chi duoc doi closes_at lon hon).
--   question         select: admin | staff cua CLB | HS chi cau cua luot lam DANG DIEN RA cua minh. Ghi: chi qua soan_cau_hoi();
--                    delete: nhu challenge. Khong co cot dap an.
--   question_key     KHONG ai (ngoai service role / ham DEFINER).
--   attempt          select: HS chi luot cua minh | admin | staff cua CLB. Khong ghi truc tiep.
--   answer           select: admin | staff cua CLB. HS doc bai minh qua lay_de_thi() (khong co diem tung cau). Khong ghi truc tiep.
--   score            select: admin | staff cua CLB. Khong ghi truc tiep (L4: ham may chu).
--   grader_assignment select: admin | chinh nguoi cham. insert/delete: admin. update (score): chinh nguoi cham.
--   Phu huynh, nguoi la, org khac: khong thay gi.

-- ------------------------------------------------------------------ bang

create table if not exists public.challenge (
  id                 uuid primary key default gen_random_uuid(),
  club_id            uuid not null unique references public.club (id) on delete cascade,   -- mot thu thach / CLB
  kind               text not null check (kind in ('QUIZ', 'MEDIA')),
  title              text not null default '' check (char_length(title) <= 200),
  duration_sec       integer not null check (duration_sec between 30 and 7200),
  per_question_sec   integer not null default 60 check (per_question_sec between 5 and 3600),
  pass_mark          smallint not null default 5 check (pass_mark between 0 and 10),
  opens_at           timestamptz not null,
  closes_at          timestamptz not null,
  mix                jsonb not null default '{"easy": 4, "medium": 4, "hard": 2}'::jsonb,   -- co cau do kho moi bo cau
  first_session_check boolean not null default false,        -- buoi sinh hoat dau co phan thu nhanh tuong tu (FA 7.3)
  fast_threshold_ms  integer default 3000 check (fast_threshold_ms is null or fast_threshold_ms >= 0),  -- null = 10 % trung vi
  created_by         uuid references neon_auth."user" (id) on delete set null,
  created_at         timestamptz not null default now(),
  check (closes_at > opens_at),
  check (jsonb_typeof(mix) = 'object')
);

create table if not exists public.question (
  id           uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references public.challenge (id) on delete cascade,
  kind         text not null check (kind in ('mcq', 'numeric', 'upload')),
  body         jsonb not null check (jsonb_typeof(body) = 'object' and char_length(body::text) <= 8000),
  difficulty   text not null default 'medium' check (difficulty in ('easy', 'medium', 'hard')),
  bank_group   text check (bank_group is null or char_length(bank_group) between 1 and 64),  -- cau cung nhom = bien the cua 1 y
  points       smallint not null default 1 check (points between 1 and 10),
  sort         integer not null default 0,
  voided_at    timestamptz,                                   -- L4: admin bo cau loi -> cham lai
  created_at   timestamptz not null default now(),
  check (not (body ? 'answer_key') and not (body ? 'answer') and not (body ? 'key'))   -- chong lo dap an vao noi dung cau
);
create index if not exists question_challenge_idx on public.question (challenge_id);

-- Dap an: chi service role / ham DEFINER. mcq: {"choice": i}; numeric: {"value": x, "tolerance": t}; upload: {}.
create table if not exists public.question_key (
  question_id uuid primary key references public.question (id) on delete cascade,
  answer_key  jsonb not null
);

create table if not exists public.attempt (
  id                       uuid primary key default gen_random_uuid(),
  challenge_id             uuid not null references public.challenge (id) on delete cascade,
  membership_id            uuid not null references public.membership (id) on delete cascade,
  attempt_no               smallint not null default 1 check (attempt_no in (1, 2)),   -- 2 = lam lai (FA 7.2)
  started_at               timestamptz not null default clock_timestamp(),
  deadline_at              timestamptz not null,
  submitted_at             timestamptz,
  last_seen_at             timestamptz not null default clock_timestamp(),
  question_order           uuid[] not null default '{}',
  option_order             jsonb not null default '{}'::jsonb,      -- {question_id: [chi so dap an goc theo thu tu hien thi]}
  per_question_started_at  jsonb not null default '{}'::jsonb,      -- {question_id: thoi diem cau duoc hien (may chu)}
  fast_ratio               numeric(4, 3) check (fast_ratio is null or fast_ratio between 0 and 1),
  retake_offered           boolean not null default false,
  flags                    jsonb not null default '{}'::jsonb,      -- chi la co, khong bao gio loai thi sinh
  unique (challenge_id, membership_id, attempt_no)
);
create index if not exists attempt_member_idx on public.attempt (membership_id);

create table if not exists public.answer (
  attempt_id   uuid not null references public.attempt (id) on delete cascade,
  question_id  uuid not null references public.question (id) on delete cascade,
  response     jsonb,                                  -- null khi het gio cau
  timed_out    boolean not null default false,
  answered_at  timestamptz not null default clock_timestamp(),
  elapsed_ms   integer check (elapsed_ms is null or elapsed_ms >= 0),
  auto_score   numeric(5, 2),
  manual_score numeric(5, 2),
  graded_by    uuid references neon_auth."user" (id) on delete set null,
  primary key (attempt_id, question_id)
);

create table if not exists public.score (
  challenge_id  uuid not null references public.challenge (id) on delete cascade,
  membership_id uuid not null references public.membership (id) on delete cascade,
  final_score   smallint not null check (final_score between 0 and 10),
  source        text not null check (source in ('auto', 'manual', 'import')),
  computed_at   timestamptz not null default now(),
  primary key (challenge_id, membership_id)
);

create table if not exists public.grader_assignment (
  attempt_id      uuid not null references public.attempt (id) on delete cascade,
  slot            smallint not null check (slot in (1, 2)),
  grader_user_id  uuid not null references neon_auth."user" (id) on delete cascade,
  score           smallint check (score is null or score between 0 and 10),
  graded_at       timestamptz,
  primary key (attempt_id, slot),
  unique (attempt_id, grader_user_id)
);
create index if not exists grader_assignment_user_idx on public.grader_assignment (grader_user_id);

-- ------------------------------------------------------------------ ham ho tro (SECURITY DEFINER)

create or replace function public.club_term_of(c uuid) returns uuid
language sql stable security definer set search_path = ''
as $$   -- chi tra cho nguoi quan ly CLB (khong de lo hoc ky cua CLB la)
  select term_id from public.club where id = c and (public.term_admin(term_id) or public.is_club_staff(id))
$$;

-- Nguoi dang dang nhap la admin cua org, hoac staff duoc gan CLB `c`?
create or replace function public.club_manage(c uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.club cl
                 where cl.id = c and (public.term_admin(cl.term_id) or public.is_club_staff(cl.id)))
$$;

create or replace function public.challenge_manage(ch uuid) returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.challenge x where x.id = ch and public.club_manage(x.club_id)) $$;

-- Da co luot lam nao (ke ca chua nop)?
create or replace function public.challenge_has_attempt(ch uuid) returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.attempt a where a.challenge_id = ch) $$;

-- Sua duoc cau hinh / ngan hang cau: quan ly + hoc ky SETUP..OPEN + chua co luot lam.
create or replace function public.challenge_editable(ch uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.challenge_manage(ch)
     and public.phase_rank(public.term_phase(public.club_term_of(x.club_id))) between 0 and 2
     and not public.challenge_has_attempt(ch)
  from public.challenge x where x.id = ch
$$;

-- Hoc sinh dang dang nhap (active, dung org) da liet ke CLB `c` trong nguyen vong?
create or replace function public.student_listed_club(c uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.club cl
    join public.term x on x.id = cl.term_id
    join public.membership m on m.org_id = x.org_id and m.user_id = app.uid()
                             and m.role = 'student' and m.status = 'active'
    join public.registration r on r.term_id = cl.term_id and r.membership_id = m.id
    join public.preference p on p.registration_id = r.id and p.club_id = cl.id
    where cl.id = c)
$$;

-- HS thay thu thach: CLB da duyet, tu OPEN, da liet ke CLB.
create or replace function public.challenge_student_visible(ch uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.challenge x join public.club cl on cl.id = x.club_id
    where x.id = ch and cl.approved
      and public.phase_rank(public.term_phase(cl.term_id)) >= 2
      and public.student_listed_club(cl.id))
$$;

-- Cau `q` thuoc luot lam DANG DIEN RA (chua nop, chua het gio) cua chinh nguoi dang nhap?
create or replace function public.question_in_my_attempt(q uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.question qq
    join public.attempt a on a.challenge_id = qq.challenge_id
    where qq.id = q and q = any (a.question_order)
      and a.submitted_at is null and clock_timestamp() <= a.deadline_at
      and public.my_student_membership(a.membership_id))
$$;

create or replace function public.attempt_grader(a uuid) returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.grader_assignment g where g.attempt_id = a and g.grader_user_id = app.uid()) $$;

create or replace function public.attempt_manage(a uuid) returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.attempt t where t.id = a and public.challenge_manage(t.challenge_id)) $$;

create or replace function public.attempt_admin(a uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.attempt t join public.challenge x on x.id = t.challenge_id
                 join public.club cl on cl.id = x.club_id where t.id = a and public.term_admin(cl.term_id))
$$;

-- Nguoi `u` duoc gan cham bai `a` (club_staff active cua dung CLB)?
create or replace function public.attempt_can_grade(a uuid, u uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.attempt t join public.challenge x on x.id = t.challenge_id
                 join public.club_staff s on s.club_id = x.club_id and s.user_id = u
                 where t.id = a and public.can_be_staff(x.club_id, u))
$$;

-- Nguong "tra loi qua nhanh" (ms) cua mot cau. Tinh tinh theo challenge neu co; neu null thi 10 % trung vi
-- cua cac luot khac (>= 5 mau), con khong thi 3000.
create or replace function public.nguong_nhanh_ms(p_question uuid) returns integer
language plpgsql stable security definer set search_path = ''
as $$
declare
  fixed integer;
  med   numeric;
  n     integer;
begin
  select x.fast_threshold_ms into fixed from public.question q join public.challenge x on x.id = q.challenge_id where q.id = p_question;
  if fixed is not null then return fixed; end if;
  select percentile_cont(0.5) within group (order by elapsed_ms), count(*) into med, n
    from public.answer where question_id = p_question and not timed_out and elapsed_ms is not null;
  if n >= 5 then return floor(med * 0.1)::integer; end if;
  return 3000;
end $$;

-- ------------------------------------------------------------------ trigger bao ve (chi ap dung cho yeu cau tu API)

create or replace function public.guard_challenge() returns trigger
language plpgsql set search_path = ''
as $$
declare api boolean := current_user in ('anonymous', 'authenticated');
begin
  -- mix hop le: khoa trong {easy, medium, hard}, gia tri nguyen >= 0, tong >= 1
  if exists (select 1 from jsonb_each(new.mix) e
             where e.key not in ('easy', 'medium', 'hard') or jsonb_typeof(e.value) <> 'number'
                or (e.value #>> '{}') !~ '^[0-9]+$') or (select coalesce(sum((e.value #>> '{}')::int), 0) from jsonb_each(new.mix) e) < 1 then
    raise exception 'challenge: mix must be {easy, medium, hard} non-negative integers with a positive total' using errcode = '23514';
  end if;
  if not api then return new; end if;
  if tg_op = 'INSERT' then
    if not exists (select 1 from public.club c where c.id = new.club_id and c.type = 'SELECTIVE') then
      raise exception 'challenge: only SELECTIVE clubs have a challenge' using errcode = '42501';
    end if;
    new.created_by := app.uid();
  else
    if new.id is distinct from old.id or new.club_id is distinct from old.club_id or new.kind is distinct from old.kind
       or new.created_by is distinct from old.created_by or new.created_at is distinct from old.created_at then
      raise exception 'challenge: id, club_id and kind are immutable' using errcode = '42501';
    end if;
    if public.challenge_has_attempt(old.id)
       and ((to_jsonb(new) - 'closes_at') is distinct from (to_jsonb(old) - 'closes_at') or new.closes_at < old.closes_at) then
      raise exception 'challenge: after the first attempt only closes_at may be extended' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

create or replace function public.guard_question() returns trigger
language plpgsql set search_path = ''
as $$
declare k text;
begin
  select x.kind into k from public.challenge x where x.id = new.challenge_id;
  if (k = 'QUIZ' and new.kind not in ('mcq', 'numeric')) or (k = 'MEDIA' and new.kind <> 'upload') then
    raise exception 'question: kind % does not fit a % challenge', new.kind, k using errcode = '23514';
  end if;
  if tg_op = 'UPDATE' and current_user in ('anonymous', 'authenticated')
     and (new.id is distinct from old.id or new.challenge_id is distinct from old.challenge_id) then
    raise exception 'question: id and challenge_id are immutable' using errcode = '42501';
  end if;
  return new;
end $$;

create or replace function public.guard_attempt_grader() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if current_user in ('anonymous', 'authenticated') then
    if new.attempt_id is distinct from old.attempt_id or new.slot is distinct from old.slot
       or new.grader_user_id is distinct from old.grader_user_id then
      raise exception 'grader_assignment: only score may change' using errcode = '42501';
    end if;
    new.graded_at := clock_timestamp();
  end if;
  return new;
end $$;

create or replace function public.audit_w4_change() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  r_old jsonb := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end;
  r_new jsonb := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end;
  r     jsonb := coalesce(r_new, r_old);
  v_org uuid;
begin
  if tg_table_name = 'challenge' then
    select x.org_id into v_org from public.club c join public.term x on x.id = c.term_id where c.id = (r ->> 'club_id')::uuid;
  else
    select x.org_id into v_org from public.challenge ch join public.club c on c.id = ch.club_id
      join public.term x on x.id = c.term_id where ch.id = (r ->> 'challenge_id')::uuid;
  end if;
  if v_org is null then return null; end if;      -- cha da bi xoa (cascade): bo qua
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after)
  values (v_org, app.uid(), lower(tg_op), tg_table_name, nullif(r ->> 'id', '')::uuid, r_old, r_new);
  return null;
end $$;

drop trigger if exists challenge_guard on public.challenge;
create trigger challenge_guard before insert or update on public.challenge
  for each row execute function public.guard_challenge();
drop trigger if exists question_guard on public.question;
create trigger question_guard before insert or update on public.question
  for each row execute function public.guard_question();
drop trigger if exists grader_assignment_guard on public.grader_assignment;
create trigger grader_assignment_guard before update on public.grader_assignment
  for each row execute function public.guard_attempt_grader();
drop trigger if exists challenge_audit on public.challenge;
create trigger challenge_audit after insert or update or delete on public.challenge
  for each row execute function public.audit_w4_change();
drop trigger if exists question_audit on public.question;
create trigger question_audit after insert or update or delete on public.question
  for each row execute function public.audit_w4_change();

-- ------------------------------------------------------------------ ham giao dich (tra {ok, data, errors})

create or replace function public.w4_loi(p_code text, p_params jsonb default '{}'::jsonb, p_data jsonb default null) returns jsonb
language sql immutable set search_path = ''
as $$
  select jsonb_build_object('ok', false, 'data', p_data,
           'errors', jsonb_build_array(jsonb_build_object('code', p_code, 'params', p_params)))
$$;

-- Bo de cua luot lam: cau theo thu tu, dap an da xao, bai da tra loi. KHONG co dap an, KHONG co do kho.
create or replace function public.w4_de_thi(p_attempt uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  a    public.attempt%rowtype;
  ch   public.challenge%rowtype;
  qs   jsonb;
  cur  uuid;
begin
  select * into a from public.attempt where id = p_attempt;
  select * into ch from public.challenge where id = a.challenge_id;
  select coalesce(jsonb_agg(jsonb_build_object(
            'id', q.id, 'kind', q.kind, 'points', q.points,
            'body', case when q.kind = 'mcq' then
                       (q.body - 'options') || jsonb_build_object('options', (
                          select coalesce(jsonb_agg(jsonb_build_object('id', o::int, 'text', q.body -> 'options' -> (o::int))
                                                    order by ord), '[]'::jsonb)
                          from jsonb_array_elements_text(a.option_order -> q.id::text) with ordinality as t(o, ord)))
                     else q.body end,
            'response', an.response, 'timed_out', coalesce(an.timed_out, false), 'answered', an.attempt_id is not null)
          order by pos), '[]'::jsonb)
    into qs
    from unnest(a.question_order) with ordinality as o(qid, pos)
    join public.question q on q.id = o.qid
    left join public.answer an on an.attempt_id = a.id and an.question_id = q.id;
  select o.qid into cur from unnest(a.question_order) with ordinality as o(qid, pos)
    where not exists (select 1 from public.answer an where an.attempt_id = a.id and an.question_id = o.qid)
    order by pos limit 1;
  return jsonb_build_object(
    'attempt_id', a.id, 'challenge_id', a.challenge_id, 'attempt_no', a.attempt_no, 'kind', ch.kind,
    'started_at', a.started_at, 'deadline_at', a.deadline_at, 'submitted_at', a.submitted_at,
    'per_question_sec', case when ch.kind = 'QUIZ' then ch.per_question_sec end,
    'current_question_id', cur,
    'current_question_started_at', case when cur is not null then a.per_question_started_at ->> cur::text end,
    'questions', qs);
end $$;

-- BAT DAU: chi hoc sinh da liet ke CLB, trong cua so thoi gian, hoc ky OPEN; moi nguoi 1 luot (hoac 1 luot lam lai khi duoc moi).
-- Dang co luot chua nop -> tra lai luot do (tiep tuc), khong tao luot moi.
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
    if nowt > prev.deadline_at + interval '30 seconds' then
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

-- LAY DE: tiep tuc sau khi mat mang. May chu chi ghi khoang trong mat ket noi thanh co `reconnect`; KHONG dung dong ho.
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
  if a.submitted_at is null and nowt <= a.deadline_at then
    gap := extract(epoch from nowt - a.last_seen_at);
    update public.attempt
       set last_seen_at = nowt,
           flags = case when gap > 20 then jsonb_set(flags, '{reconnect}',
                      coalesce(flags -> 'reconnect', '[]'::jsonb) || jsonb_build_object('at', nowt, 'gap_s', round(gap)))
                    else flags end
     where id = a.id;
  end if;
  return jsonb_build_object('ok', true, 'data', public.w4_de_thi(a.id), 'errors', '[]'::jsonb);
end $$;

-- LUU CAU: dung cau dang den luot, truoc deadline, trong gioi han tung cau (tinh bang gio may chu).
-- Qua gioi han cau -> cau do ghi la het gio (response null), tra loi `het_gio_cau` va van chuyen sang cau ke.
create or replace function public.luu_cau(p_attempt uuid, p_question uuid, p_response jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a      public.attempt%rowtype;
  ch     public.challenge%rowtype;
  q      public.question%rowtype;
  nowt   timestamptz := clock_timestamp();
  nxt    uuid;
  qstart timestamptz;
  ms     integer;
  limit_ boolean;
  n_done integer;
  nopt   integer;
begin
  select * into a from public.attempt where id = p_attempt for update;
  if not found or not public.my_student_membership(a.membership_id) then return public.w4_loi('khong_du_quyen'); end if;
  if a.submitted_at is not null then return public.w4_loi('da_nop'); end if;
  if nowt > a.deadline_at then return public.w4_loi('het_gio'); end if;
  select * into ch from public.challenge where id = a.challenge_id;
  select * into q from public.question where id = p_question;
  if not found or not (p_question = any (a.question_order)) then return public.w4_loi('cau_khong_thuoc_bai'); end if;
  if exists (select 1 from public.answer where attempt_id = a.id and question_id = p_question) then
    return public.w4_loi('da_tra_loi');
  end if;
  select o.qid into nxt from unnest(a.question_order) with ordinality as o(qid, pos)
    where not exists (select 1 from public.answer an where an.attempt_id = a.id and an.question_id = o.qid)
    order by pos limit 1;
  if nxt is distinct from p_question then return public.w4_loi('sai_thu_tu'); end if;

  qstart := coalesce((a.per_question_started_at ->> p_question::text)::timestamptz, a.started_at);
  ms := least(greatest(floor(extract(epoch from nowt - qstart) * 1000), 0), 2147483647)::integer;
  limit_ := ch.kind = 'QUIZ' and ms > ch.per_question_sec * 1000;

  if not limit_ then
    -- hinh dang cau tra loi
    if q.kind = 'mcq' then
      nopt := jsonb_array_length(q.body -> 'options');
      if jsonb_typeof(p_response) is distinct from 'object' or jsonb_typeof(p_response -> 'choice') is distinct from 'number'
         or (p_response ->> 'choice') !~ '^[0-9]+$' or (p_response ->> 'choice')::int >= nopt then
        return public.w4_loi('dap_an_khong_hop_le');
      end if;
      p_response := jsonb_build_object('choice', (p_response ->> 'choice')::int);
    elsif q.kind = 'numeric' then
      if jsonb_typeof(p_response) is distinct from 'object' or jsonb_typeof(p_response -> 'value') is distinct from 'number' then
        return public.w4_loi('dap_an_khong_hop_le');
      end if;
      p_response := jsonb_build_object('value', p_response -> 'value');
    else
      if jsonb_typeof(p_response) is distinct from 'object' or jsonb_typeof(p_response -> 'path') is distinct from 'string'
         or char_length(p_response ->> 'path') > 300 then
        return public.w4_loi('dap_an_khong_hop_le');
      end if;
      p_response := jsonb_build_object('path', p_response ->> 'path');
    end if;
  end if;

  insert into public.answer (attempt_id, question_id, response, timed_out, answered_at, elapsed_ms)
  values (a.id, p_question, case when limit_ then null else p_response end, limit_, nowt, ms);

  select count(*) into n_done from public.answer where attempt_id = a.id;
  select o.qid into nxt from unnest(a.question_order) with ordinality as o(qid, pos)
    where not exists (select 1 from public.answer an where an.attempt_id = a.id and an.question_id = o.qid)
    order by pos limit 1;
  update public.attempt
     set last_seen_at = nowt,
         per_question_started_at = case when nxt is not null then per_question_started_at || jsonb_build_object(nxt::text, nowt)
                                        else per_question_started_at end
   where id = a.id;
  if limit_ then
    return public.w4_loi('het_gio_cau', jsonb_build_object('gioi_han_giay', ch.per_question_sec),
      jsonb_build_object('answered', n_done, 'total', cardinality(a.question_order), 'next_question_id', nxt, 'timed_out', true));
  end if;
  return jsonb_build_object('ok', true,
    'data', jsonb_build_object('answered', n_done, 'total', cardinality(a.question_order), 'next_question_id', nxt, 'timed_out', false),
    'errors', '[]'::jsonb);
end $$;

-- NOP BAI: sau deadline + 30 giay thi bi tu choi. Tinh fast_ratio; > 0,3 o luot 1 va con trong cua so -> moi lam lai 1 lan.
-- (Cham diem tu dong: W4 L4.) Cau chua tra loi duoc xem la khong tra loi.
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
  return jsonb_build_object('ok', true,
    'data', jsonb_build_object('submitted_at', nowt, 'fast_ratio', fr, 'retake_offered', offer), 'errors', '[]'::jsonb);
end $$;

-- SOAN CAU: ghi cau + dap an (chi ghi, khong doc lai). p_question: {id?, kind, body, difficulty, bank_group, points, sort};
-- p_key: mcq {"choice": i} | numeric {"value": x, "tolerance": t >= 0} | upload {}.
create or replace function public.soan_cau_hoi(p_challenge uuid, p_question jsonb, p_key jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  ch   public.challenge%rowtype;
  qid  uuid;
  kind_ text := p_question ->> 'kind';
  v_body jsonb := p_question -> 'body';
  n    integer;
begin
  select * into ch from public.challenge where id = p_challenge;
  if not found or not public.challenge_manage(p_challenge) then return public.w4_loi('khong_du_quyen'); end if;
  if not public.challenge_editable(p_challenge) then return public.w4_loi('thu_thach_da_khoa'); end if;
  if kind_ not in ('mcq', 'numeric', 'upload') or jsonb_typeof(v_body) is distinct from 'object' then
    return public.w4_loi('cau_hoi_khong_hop_le');
  end if;
  if kind_ = 'mcq' then
    if jsonb_typeof(v_body -> 'options') is distinct from 'array' then return public.w4_loi('cau_hoi_khong_hop_le'); end if;
    n := jsonb_array_length(v_body -> 'options');
    if n < 2 or n > 6 or exists (select 1 from jsonb_array_elements(v_body -> 'options') o where jsonb_typeof(o) <> 'string')
       or jsonb_typeof(p_key -> 'choice') is distinct from 'number' or coalesce(p_key ->> 'choice', '') !~ '^[0-9]+$'
       or (p_key ->> 'choice')::int >= n then
      return public.w4_loi('cau_hoi_khong_hop_le');
    end if;
    p_key := jsonb_build_object('choice', (p_key ->> 'choice')::int);
  elsif kind_ = 'numeric' then
    if jsonb_typeof(p_key -> 'value') is distinct from 'number'
       or (p_key ? 'tolerance' and (jsonb_typeof(p_key -> 'tolerance') is distinct from 'number' or (p_key ->> 'tolerance')::numeric < 0)) then
      return public.w4_loi('cau_hoi_khong_hop_le');
    end if;
    p_key := jsonb_build_object('value', p_key -> 'value', 'tolerance', coalesce(p_key -> 'tolerance', '0'::jsonb));
  else
    p_key := '{}'::jsonb;
  end if;
  begin
    if p_question ? 'id' then
      qid := (p_question ->> 'id')::uuid;
      update public.question set kind = kind_, body = v_body,
             difficulty = coalesce(p_question ->> 'difficulty', difficulty),
             bank_group = p_question ->> 'bank_group',
             points = coalesce((p_question ->> 'points')::smallint, points),
             sort = coalesce((p_question ->> 'sort')::int, sort)
       where id = qid and challenge_id = p_challenge;
      if not found then return public.w4_loi('cau_hoi_khong_hop_le'); end if;
    else
      insert into public.question (challenge_id, kind, body, difficulty, bank_group, points, sort)
      values (p_challenge, kind_, v_body, coalesce(p_question ->> 'difficulty', 'medium'), p_question ->> 'bank_group',
              coalesce((p_question ->> 'points')::smallint, 1), coalesce((p_question ->> 'sort')::int, 0))
      returning id into qid;
    end if;
  exception when check_violation or invalid_text_representation or numeric_value_out_of_range
                or datetime_field_overflow or invalid_parameter_value then
    return public.w4_loi('cau_hoi_khong_hop_le');
  end;
  insert into public.question_key (question_id, answer_key) values (qid, p_key)
    on conflict (question_id) do update set answer_key = excluded.answer_key;
  return jsonb_build_object('ok', true, 'data', jsonb_build_object('id', qid), 'errors', '[]'::jsonb);
end $$;

-- ------------------------------------------------------------------ quyen cap bang

revoke all on public.challenge, public.question, public.question_key, public.attempt, public.answer, public.score,
  public.grader_assignment from anonymous, authenticated;

grant select on public.challenge, public.question, public.attempt, public.answer, public.score,
  public.grader_assignment to authenticated;
-- question_key: KHONG cap quyen nao cho authenticated/anonymous.
grant insert (club_id, kind, title, duration_sec, per_question_sec, pass_mark, opens_at, closes_at, mix,
              first_session_check, fast_threshold_ms) on public.challenge to authenticated;
grant update (title, duration_sec, per_question_sec, pass_mark, opens_at, closes_at, mix,
              first_session_check, fast_threshold_ms) on public.challenge to authenticated;
grant delete on public.challenge to authenticated;
grant delete on public.question to authenticated;
grant insert (attempt_id, slot, grader_user_id) on public.grader_assignment to authenticated;
grant update (score) on public.grader_assignment to authenticated;
grant delete on public.grader_assignment to authenticated;

revoke all on function
  public.club_term_of(uuid), public.club_manage(uuid), public.challenge_manage(uuid), public.challenge_has_attempt(uuid),
  public.challenge_editable(uuid), public.student_listed_club(uuid), public.challenge_student_visible(uuid),
  public.question_in_my_attempt(uuid), public.attempt_grader(uuid), public.attempt_manage(uuid), public.attempt_admin(uuid), public.attempt_can_grade(uuid, uuid),
  public.nguong_nhanh_ms(uuid),
  public.guard_challenge(), public.guard_question(), public.guard_attempt_grader(), public.audit_w4_change(),
  public.w4_loi(text, jsonb, jsonb), public.w4_de_thi(uuid), public.bat_dau_thu_thach(uuid), public.lay_de_thi(uuid),
  public.luu_cau(uuid, uuid, jsonb), public.nop_bai(uuid), public.soan_cau_hoi(uuid, jsonb, jsonb)
  from public, anonymous, authenticated;
grant execute on function
  public.club_term_of(uuid), public.club_manage(uuid), public.challenge_manage(uuid), public.challenge_has_attempt(uuid), public.challenge_editable(uuid),
  public.student_listed_club(uuid), public.challenge_student_visible(uuid), public.question_in_my_attempt(uuid),
  public.attempt_grader(uuid), public.attempt_manage(uuid), public.attempt_admin(uuid), public.attempt_can_grade(uuid, uuid),
  public.bat_dau_thu_thach(uuid), public.lay_de_thi(uuid), public.luu_cau(uuid, uuid, jsonb), public.nop_bai(uuid),
  public.soan_cau_hoi(uuid, jsonb, jsonb)
  to authenticated, service_role;
grant execute on function public.nguong_nhanh_ms(uuid), public.w4_loi(text, jsonb, jsonb),
  public.w4_de_thi(uuid) to service_role;

-- ------------------------------------------------------------------ RLS

alter table public.challenge         enable row level security;
alter table public.question          enable row level security;
alter table public.question_key      enable row level security;     -- KHONG co policy: chi service role / ham DEFINER
alter table public.attempt           enable row level security;
alter table public.answer            enable row level security;
alter table public.score             enable row level security;
alter table public.grader_assignment enable row level security;

drop policy if exists challenge_select on public.challenge;
create policy challenge_select on public.challenge for select to authenticated
  using (public.club_manage(club_id) or public.challenge_student_visible(id));
drop policy if exists challenge_insert on public.challenge;
create policy challenge_insert on public.challenge for insert to authenticated
  with check (public.club_manage(club_id)
              and public.phase_rank(public.term_phase(public.club_term_of(club_id))) between 0 and 2);
drop policy if exists challenge_update on public.challenge;
create policy challenge_update on public.challenge for update to authenticated
  using (public.challenge_manage(id)
         and public.phase_rank(public.term_phase(public.club_term_of(club_id))) between 0 and 2)
  with check (public.challenge_manage(id));
drop policy if exists challenge_delete on public.challenge;
create policy challenge_delete on public.challenge for delete to authenticated
  using (public.challenge_editable(id));

drop policy if exists question_select on public.question;
create policy question_select on public.question for select to authenticated
  using (public.challenge_manage(challenge_id) or public.question_in_my_attempt(id));
drop policy if exists question_delete on public.question;
create policy question_delete on public.question for delete to authenticated
  using (public.challenge_editable(challenge_id));

drop policy if exists attempt_select on public.attempt;
create policy attempt_select on public.attempt for select to authenticated
  using (public.my_student_membership(membership_id) or public.challenge_manage(challenge_id));

drop policy if exists answer_select on public.answer;
create policy answer_select on public.answer for select to authenticated
  using (public.attempt_manage(attempt_id));

drop policy if exists score_select on public.score;
create policy score_select on public.score for select to authenticated
  using (public.challenge_manage(challenge_id));

drop policy if exists grader_assignment_select on public.grader_assignment;
create policy grader_assignment_select on public.grader_assignment for select to authenticated
  using (grader_user_id = app.uid() or public.attempt_admin(attempt_id));
drop policy if exists grader_assignment_insert on public.grader_assignment;
create policy grader_assignment_insert on public.grader_assignment for insert to authenticated
  with check (public.attempt_admin(attempt_id) and public.attempt_can_grade(attempt_id, grader_user_id));
drop policy if exists grader_assignment_update on public.grader_assignment;
create policy grader_assignment_update on public.grader_assignment for update to authenticated
  using (grader_user_id = app.uid()) with check (grader_user_id = app.uid());
drop policy if exists grader_assignment_delete on public.grader_assignment;
create policy grader_assignment_delete on public.grader_assignment for delete to authenticated
  using (public.attempt_admin(attempt_id));
