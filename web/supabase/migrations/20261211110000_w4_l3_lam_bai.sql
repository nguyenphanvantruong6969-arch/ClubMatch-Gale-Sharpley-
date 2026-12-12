-- W4 L3: man hinh lam bai cua hoc sinh. Can migration W4 L1. Chay lai nhieu lan an toan (create or replace / drop policy if exists).
--   * w4_de_thi tra them server_now (dong ho may chu) de trinh duyet chi hien thi gio con lai, khong tu quyet.
--   * luu_cau tra them `fast` (tra loi nhanh hon nguong -> trinh duyet hien nhac) va kiem tra tep MEDIA o may chu.
--   * bao_co: trinh duyet bao so lan roi tab (chi la co, tang don dieu, khong bao gio loai thi sinh).
--   * Kho `challenge-media` (rieng tu) + policy storage.objects: hoc sinh chi tai len bai CUA MINH dang lam, doc chi chu bai /
--     nguoi cham duoc phan cong / admin. Chi chay khi co schema `storage` (Supabase); Postgres thuong bo qua.
-- Gioi han MEDIA: dung luong (30 MiB) va MIME do KHO va ham nay ep that su (doc storage.objects); thoi luong <= 30 giay do
-- trinh duyet KHAI (may chu khong giai ma duoc video) va chi la tang kiem tra thu hai; nguoi cham thay clip dai hon thi cho diem 0.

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
    'questions', qs, 'server_now', clock_timestamp());
end $$;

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
  fast_  boolean := false;
  rm     jsonb;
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
      -- Tai len (L3): duong dan, loai, dung luong, thoi luong va MIME duoc kiem o may chu (media_kiem_tra).
      rm := public.media_kiem_tra(a.id, p_question, p_response);
      if not (rm ->> 'ok')::boolean then
        return public.w4_loi(rm ->> 'code', coalesce(rm -> 'params', '{}'::jsonb));
      end if;
      p_response := rm -> 'response';
    end if;
    -- Tra loi qua nhanh (FA 7.2): so voi nguong cua cau; chi la co de hien nhac, khong loai ai.
    fast_ := q.kind in ('mcq', 'numeric') and ms < public.nguong_nhanh_ms(p_question);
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
      jsonb_build_object('answered', n_done, 'total', cardinality(a.question_order), 'next_question_id', nxt, 'timed_out', true,
                         'fast', false, 'server_now', clock_timestamp()));
  end if;
  return jsonb_build_object('ok', true,
    'data', jsonb_build_object('answered', n_done, 'total', cardinality(a.question_order), 'next_question_id', nxt, 'timed_out', false,
                               'fast', fast_, 'server_now', clock_timestamp()),
    'errors', '[]'::jsonb);
end $$;

-- ------------------------------------------------------------------ MEDIA: kiem tra tep da tai len (tra {ok, code, params, response})
create or replace function public.media_kiem_tra(p_attempt uuid, p_question uuid, p_response jsonb) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  path_  text;
  media_ text;
  dur    numeric;
  size_  bigint;
  mime   text;
begin
  if jsonb_typeof(p_response) is distinct from 'object' or jsonb_typeof(p_response -> 'path') is distinct from 'string' then
    return jsonb_build_object('ok', false, 'code', 'media_khong_hop_le');
  end if;
  path_ := p_response ->> 'path';
  media_ := p_response ->> 'media';
  if path_ !~ ('^' || p_attempt::text || '/' || p_question::text || '/[A-Za-z0-9._-]{1,100}$') or media_ not in ('video', 'photo') then
    return jsonb_build_object('ok', false, 'code', 'media_khong_hop_le');
  end if;
  if media_ = 'video' then
    if jsonb_typeof(p_response -> 'duration_s') is distinct from 'number' or (p_response ->> 'duration_s')::numeric <= 0 then
      return jsonb_build_object('ok', false, 'code', 'media_khong_hop_le');
    end if;
    dur := (p_response ->> 'duration_s')::numeric;
    if dur > 30 then
      return jsonb_build_object('ok', false, 'code', 'media_qua_dai', 'params', jsonb_build_object('toi_da_giay', 30));
    end if;
  end if;
  if to_regclass('storage.objects') is null then      -- dong cua: khong co kho thi khong chap nhan tep nao
    return jsonb_build_object('ok', false, 'code', 'media_khong_hop_le');
  end if;
  execute 'select (metadata ->> ''size'')::bigint, metadata ->> ''mimetype'' from storage.objects where bucket_id = $1 and name = $2'
    into size_, mime using 'challenge-media', path_;
  if size_ is null or mime is null or mime not in ('video/mp4', 'video/webm', 'video/quicktime', 'image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif')
     or (media_ = 'video') <> (mime like 'video/%') then
    return jsonb_build_object('ok', false, 'code', 'media_khong_hop_le');
  end if;
  if size_ > 31457280 then
    return jsonb_build_object('ok', false, 'code', 'media_qua_lon', 'params', jsonb_build_object('toi_da_mb', 30));
  end if;
  return jsonb_build_object('ok', true, 'response', jsonb_strip_nulls(jsonb_build_object(
    'path', path_, 'media', media_, 'duration_s', dur, 'size_bytes', size_)));
end $$;

-- ------------------------------------------------------------------ co "roi tab" do trinh duyet bao
create or replace function public.bao_co(p_attempt uuid, p_tab_hidden integer) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.attempt%rowtype;
begin
  select * into a from public.attempt where id = p_attempt for update;
  if not found or not public.my_student_membership(a.membership_id) then return public.w4_loi('khong_du_quyen'); end if;
  if a.submitted_at is not null then return public.w4_loi('da_nop'); end if;
  if clock_timestamp() > a.deadline_at + interval '30 seconds' then return public.w4_loi('qua_han_nop'); end if;
  if p_tab_hidden is null or p_tab_hidden < 0 or p_tab_hidden > 1000 then return public.w4_loi('dap_an_khong_hop_le'); end if;
  update public.attempt
     set flags = jsonb_set(flags, '{tab_hidden}', to_jsonb(greatest(coalesce((flags ->> 'tab_hidden')::integer, 0), p_tab_hidden)))
   where id = a.id;
  return jsonb_build_object('ok', true, 'data', jsonb_build_object('tab_hidden',
    (select (flags ->> 'tab_hidden')::integer from public.attempt where id = a.id)), 'errors', '[]'::jsonb);
end $$;

-- ------------------------------------------------------------------ ham cho policy cua kho
create or replace function public.media_attempt_of(p_name text) returns uuid
language sql immutable set search_path = ''
as $$ select case when p_name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/' then split_part(p_name, '/', 1)::uuid end $$;

-- Hoc sinh dang dang nhap duoc tai tep `p_name` len? Chi bai MEDIA CUA MINH dang lam (chua nop, chua het gio),
-- duong dan dung <attempt>/<question thuoc bai>/<ten tep>.
create or replace function public.media_upload_ok(p_name text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.attempt a join public.challenge c on c.id = a.challenge_id
    where a.id = public.media_attempt_of(p_name) and c.kind = 'MEDIA'
      and a.submitted_at is null and clock_timestamp() <= a.deadline_at
      and public.my_student_membership(a.membership_id)
      and p_name ~ ('^' || a.id::text || '/[0-9a-f-]{36}/[A-Za-z0-9._-]{1,100}$')
      and split_part(p_name, '/', 2) = any (a.question_order::text[]))
$$;

-- Doc duoc: chu bai, nguoi cham duoc phan cong, admin cua truong. (Ten tep la ma luot lam, khong co ten hoc sinh.)
create or replace function public.media_read_ok(p_name text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.attempt a
    where a.id = public.media_attempt_of(p_name)
      and (public.my_student_membership(a.membership_id) or public.attempt_grader(a.id) or public.attempt_admin(a.id)))
$$;

revoke all on function public.media_kiem_tra(uuid, uuid, jsonb), public.bao_co(uuid, integer), public.media_attempt_of(text),
  public.media_upload_ok(text), public.media_read_ok(text) from public, anonymous, authenticated;
grant execute on function public.bao_co(uuid, integer), public.media_attempt_of(text), public.media_upload_ok(text),
  public.media_read_ok(text) to authenticated, service_role;

-- ------------------------------------------------------------------ kho challenge-media (chi khi co schema storage)
do $$
begin
  if to_regclass('storage.objects') is not null and to_regclass('storage.buckets') is not null then
    execute $q$insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
      values ('challenge-media', 'challenge-media', false, 31457280,
              array['video/mp4', 'video/webm', 'video/quicktime', 'image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'])
      on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
        allowed_mime_types = excluded.allowed_mime_types$q$;
    execute 'alter table storage.objects enable row level security';
    execute 'drop policy if exists challenge_media_insert on storage.objects';
    execute $q$create policy challenge_media_insert on storage.objects for insert to authenticated
      with check (bucket_id = 'challenge-media' and public.media_upload_ok(name))$q$;
    execute 'drop policy if exists challenge_media_select on storage.objects';
    execute $q$create policy challenge_media_select on storage.objects for select to authenticated
      using (bucket_id = 'challenge-media' and public.media_read_ok(name))$q$;
    -- Khong co policy update/delete: tep da tai len khong sua/xoa duoc tu trinh duyet (moi lan chon tep la ten moi).
  end if;
end $$;
