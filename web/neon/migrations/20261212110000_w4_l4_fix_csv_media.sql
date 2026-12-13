-- W4 L4 FIX 3: (a) nhap_diem_csv tren thu thach MEDIA chi danh cho quan tri truong, va kiem CLB/quyen truoc khi tra cuu hoc sinh (khong co "oracle" ma hoc sinh
-- cho giao vien); (b) w4_cham_xong chi tinh diem do NGUOI CHAM/tu dong, khong tinh diem 'import', nen khong ai ngoai admin mo khoa danh tinh som duoc.

create or replace function public.w4_cham_xong(p_challenge uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select not exists (
    select 1 from public.attempt a
     where a.challenge_id = p_challenge and a.submitted_at is not null
       and not exists (select 1 from public.score s where s.challenge_id = a.challenge_id and s.membership_id = a.membership_id
                          and s.source <> 'import'))
$$;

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
    select c.id, ch.id into cid, chid from public.club c left join public.challenge ch on ch.club_id = c.id
      where c.term_id = p_term and lower(c.name) = lower(clbn) order by (ch.id is null) limit 1;
    -- Thu tu kiem: CLB/thu thach/quyen TRUOC, tim hoc sinh SAU: nguoi khong du quyen khong thay duoc ma hoc sinh co ton tai hay khong.
    if clbn = '' or cid is null then e := 'clb_khong_ton_tai';
    elsif chid is null then e := 'clb_khong_co_thu_thach';
    elsif not public.challenge_manage(chid) then e := 'khong_du_quyen';
    elsif not public.term_admin(p_term) and exists (select 1 from public.challenge x where x.id = chid and x.kind = 'MEDIA') then
      e := 'khong_du_quyen';                      -- MEDIA: chi quan tri truong nhap diem (giao vien/nguoi cham co the doan ma de mo khoa danh tinh)
    else
      select m.id into mid from public.membership m
        where m.org_id = t.org_id and m.role = 'student' and m.status = 'active' and lower(m.student_code) = lower(code_);
      if code_ = '' or mid is null then e := 'ma_hoc_sinh_khong_ton_tai';
      elsif sc !~ '^(10|[0-9])$' then e := 'diem_khong_hop_le';
      elsif not exists (select 1 from public.preference f join public.registration g2 on g2.id = f.registration_id
                         where g2.membership_id = mid and f.club_id = cid) then e := 'khong_liet_ke_clb';
      elsif (mid::text || ':' || cid::text) = any (seen) then e := 'trung_dong';
      end if;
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
    values (t.org_id, app.uid(), 'import_scores', 'term', p_term, null, jsonb_build_object('rows', n_ok));
  end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb,
    'data', jsonb_build_object('rows', res, 'n_ok', n_ok, 'n_error', n_err, 'committed', p_commit));
end $$;


revoke all on function public.nhap_diem_csv(uuid, jsonb, boolean), public.w4_cham_xong(uuid) from public, anonymous, authenticated;
grant execute on function public.nhap_diem_csv(uuid, jsonb, boolean), public.w4_cham_xong(uuid) to authenticated, service_role;
