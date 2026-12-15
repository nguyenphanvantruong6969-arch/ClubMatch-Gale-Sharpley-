-- BS3: biên bản bốc thăm và phiếu giải trình (in / Lưu PDF bằng hộp in của trình duyệt). Chỉ đọc; không bảng mới.
--
--  public.bien_ban_boc_tham(term, run)   admin trường / platform admin. run null -> lần xếp đã chọn; khác null -> phải thuộc học kỳ.
--                                        Hạt giống, giờ khoá hạt giống, dấu vết dữ liệu vào / kết quả, ai chạy, bao nhiêu kết quả do
--                                        bốc thăm và bao nhiêu do dữ liệu (điểm, huy chương, chỗ giữ). Số thật, không phải mô phỏng.
--                                        Không có số bốc thăm của từng em.
--  public.phieu_giai_trinh(term, ms)     lý do xếp của từng em, theo phạm vi người gọi (lần xếp đã chọn):
--                                          * admin: mọi em (hoặc một em nếu có ms);
--                                          * học sinh: chỉ phiếu của chính mình;
--                                          * giáo viên CLB: em đã được xếp vào CLB mình phụ trách, CHỈ các dòng của CLB đó;
--                                          * giáo viên chủ nhiệm: em thuộc lớp được gán, mọi dòng (như danh sách lớp C5).
--                                        Ngoài admin, chỉ từ PUBLISHED trở đi. Không có số bốc thăm (lottery_no) của ai.

create or replace function public.bien_ban_boc_tham(p_term uuid, p_run uuid default null) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  t public.term;
  r public.allocation_run;
  v_khoa timestamptz;
  v_ai text;
  v_ten_org text;
  v_cb jsonb;
  v_lan integer;
begin
  select * into t from public.term where id = p_term;
  if app.uid() is null or t.id is null or not public.term_admin(p_term) then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb)));
  end if;
  if p_run is null then
    select * into r from public.allocation_run where term_id = p_term and chosen_at is not null;
  else
    select * into r from public.allocation_run where id = p_run and term_id = p_term;
  end if;
  if r.id is null then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'chua_chon_lan_xep', 'params', '{}'::jsonb)));
  end if;
  select locked_at into v_khoa from public.term_lottery where term_id = p_term;
  select coalesce(nullif(btrim(p.full_name), ''), '') into v_ai from public.profile p where p.user_id = r.created_by;
  select o.name into v_ten_org from public.organization o where o.id = t.org_id;
  select count(*) into v_lan from public.allocation_run where term_id = p_term;
  v_cb := public.cong_bang(p_term, r.id) -> 'data' -> 'tong';
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'term', jsonb_build_object('id', t.id, 'name', t.name, 'phase', t.phase, 'org', coalesce(v_ten_org, '')),
    'run', jsonb_build_object('id', r.id, 'seed', r.seed, 'input_hash', r.input_hash, 'result_hash', r.result_hash,
                              'dau_van_tay', r.dau_van_tay, 'created_at', r.created_at, 'chosen_at', r.chosen_at,
                              'ai_chay', coalesce(v_ai, ''), 'co_nguoi_chay', r.created_by is not null),
    'khoa_luc', v_khoa,
    'so_lan_xep', v_lan,
    'tong', coalesce(v_cb, '{}'::jsonb)));
end $$;

create or replace function public.phieu_giai_trinh(p_term uuid, p_ms uuid default null) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  t public.term;
  v_run uuid;
  v_admin boolean;
  v_hs boolean;
  v_clb uuid[] := '{}';
  v_lop text[] := '{}';
begin
  select * into t from public.term where id = p_term;
  if v_uid is null or t.id is null then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_tim_thay', 'params', '{}'::jsonb)));
  end if;
  v_admin := public.term_admin(p_term);
  v_hs := exists (select 1 from public.membership m where m.user_id = v_uid and m.org_id = t.org_id and m.role = 'student' and m.status = 'active');
  if not v_admin then
    select coalesce(array_agg(s.club_id), '{}') into v_clb
      from public.club_staff s join public.club c on c.id = s.club_id
     where s.user_id = v_uid and c.term_id = p_term and public.has_role(t.org_id, array['club_staff']);
    if public.has_role(t.org_id, array['homeroom']) then
      select coalesce(array_agg(class_name), '{}') into v_lop from public.homeroom_class where org_id = t.org_id and user_id = v_uid;
    end if;
    if not v_hs and cardinality(v_clb) = 0 and cardinality(v_lop) = 0 then
      return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb)));
    end if;
    if public.phase_rank(t.phase) < public.phase_rank('PUBLISHED') then
      return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'chua_cong_bo', 'params', '{}'::jsonb)));
    end if;
  end if;
  select id into v_run from public.allocation_run where term_id = p_term and chosen_at is not null;
  if v_run is null then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'chua_chon_lan_xep', 'params', '{}'::jsonb)));
  end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'term', jsonb_build_object('id', t.id, 'name', t.name, 'phase', t.phase),
    'pham_vi', case when v_admin then 'admin' else 'han_che' end,
    'buoi', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'label', d.label) order by d.weekday nulls last, d.label)
                        from public.session_day d where d.term_id = p_term), '[]'::jsonb),
    'phieu', coalesce((
      select jsonb_agg(jsonb_build_object(
               'ms', x.ms, 'ten', x.ten, 'ma', x.ma, 'lop', x.lop,
               'dong', x.dong) order by x.lop, x.ten, x.ma)
        from (
          select m.id as ms,
                 coalesce(nullif(btrim(p.full_name), ''), nullif(btrim(re.full_name), ''), '') as ten,
                 coalesce(m.student_code, '') as ma,
                 coalesce(m.class_name, '') as lop,
                 (select jsonb_agg(jsonb_build_object(
                           'day_id', k.day_id, 'club_id', k.club_id, 'rank', k.rank,
                           'club', (select c.name from public.club c where c.id = k.club_id),
                           'lines', (select coalesce(jsonb_agg(jsonb_build_object(
                                        'club_id', l ->> 'club_id', 'club', c2.name, 'rank', l -> 'rank', 'outcome', l ->> 'outcome',
                                        'reason', l ->> 'reason', 'waitlist_pos', l -> 'waitlist_pos', 'cut_score', l -> 'cut_score',
                                        'diem_em', l -> 'diem_em', 'n_hoa', l -> 'n_hoa', 'k_cho', l -> 'k_cho')
                                        order by (l ->> 'rank') is null, (l ->> 'rank')::numeric), '[]'::jsonb)
                                       from jsonb_array_elements(k.lines) l
                                       left join public.club c2 on c2.id::text = l ->> 'club_id'
                                      where v_admin or m.user_id = v_uid or cardinality(v_lop) > 0 and m.class_name = any (v_lop)
                                         or (l ->> 'club_id') = any (select u::text from unnest(v_clb) u))
                         ) order by sd.weekday nulls last, sd.label)
                    from public.allocation_result k join public.session_day sd on sd.id = k.day_id
                   where k.run_id = v_run and k.membership_id = m.id
                     and (v_admin or m.user_id = v_uid or (cardinality(v_lop) > 0 and m.class_name = any (v_lop))
                          or k.club_id = any (v_clb))) as dong
            from public.membership m
            left join public.profile p on p.user_id = m.user_id
            left join public.roster_entry re on re.org_id = m.org_id and re.claimed_by = m.user_id
           where m.org_id = t.org_id and m.role = 'student'
             and exists (select 1 from public.allocation_result k0 where k0.run_id = v_run and k0.membership_id = m.id)
             and (p_ms is null or m.id = p_ms)
             and (v_admin
                  or m.user_id = v_uid
                  or (cardinality(v_lop) > 0 and m.class_name = any (v_lop))
                  or exists (select 1 from public.allocation_result k1
                              where k1.run_id = v_run and k1.membership_id = m.id and k1.club_id = any (v_clb)))
        ) x), '[]'::jsonb)));
end $$;

revoke all on function public.bien_ban_boc_tham(uuid, uuid) from public, anonymous, authenticated;
revoke all on function public.phieu_giai_trinh(uuid, uuid) from public, anonymous, authenticated;
grant execute on function public.bien_ban_boc_tham(uuid, uuid) to authenticated, service_role;
grant execute on function public.phieu_giai_trinh(uuid, uuid) to authenticated, service_role;
