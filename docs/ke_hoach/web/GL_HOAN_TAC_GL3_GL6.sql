-- Hoàn tác migration GL3, GL5, GL6, GL4: trả 10 hàm về định nghĩa trước ngày 26/12/2026, bỏ 3 hàm và 1 chỉ mục mới.
-- Chỉ chạy khi Truong duyệt. Không đụng dữ liệu. Mã web đã gộp vẫn mở được khi thiếu ten_nhan_su.
CREATE OR REPLACE FUNCTION app.kiem_tra_xep(p_term uuid, p_user uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  t public.term;
begin
  if app.chi_doc_dang_bat() then
    return jsonb_build_object('code', 'che_do_chi_doc', 'params', '{}'::jsonb);
  end if;
  select * into t from public.term where id = p_term;
  if not found or p_user is null then
    return jsonb_build_object('code', 'khong_tim_thay', 'params', '{}'::jsonb);
  end if;
  if not (exists (select 1 from public.membership m where m.org_id = t.org_id and m.user_id = p_user
                    and m.role = 'school_admin' and m.status = 'active')
          or exists (select 1 from public.platform_admin pa where pa.user_id = p_user)) then
    return jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb);
  end if;
  if t.phase not in ('CLOSED', 'DEMAND_REVIEW', 'ALLOCATED') then
    return jsonb_build_object('code', 'sai_giai_doan_xep', 'params', jsonb_build_object('giai_doan', t.phase));
  end if;
  return null;
end $function$
;

CREATE OR REPLACE FUNCTION app.kiem_tra_vong2(p_term uuid, p_user uuid, p_them_monitoring boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  t public.term;
begin
  if p_user is null then
    return jsonb_build_object('code', 'khong_dang_nhap', 'params', '{}'::jsonb);
  end if;
  if app.chi_doc_dang_bat() then
    return jsonb_build_object('code', 'che_do_chi_doc', 'params', '{}'::jsonb);
  end if;
  select * into t from public.term where id = p_term for update;
  if not found then
    return jsonb_build_object('code', 'khong_tim_thay', 'params', '{}'::jsonb);
  end if;
  if not (exists (select 1 from public.membership m where m.org_id = t.org_id and m.user_id = p_user
                    and m.role = 'school_admin' and m.status = 'active')
          or exists (select 1 from public.platform_admin pa where pa.user_id = p_user)) then
    return jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb);
  end if;
  if t.phase not in ('PUBLISHED', 'APPEAL') and not (p_them_monitoring and t.phase = 'MONITORING') then
    return jsonb_build_object('code', 'sai_giai_doan_vong_2', 'params', jsonb_build_object('giai_doan', t.phase));
  end if;
  return null;
end $function$
;

CREATE OR REPLACE FUNCTION app.kiem_tra_doi_clb(p_term uuid, p_user uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  t public.term;
begin
  if p_user is null then
    return jsonb_build_object('code', 'khong_dang_nhap', 'params', '{}'::jsonb);
  end if;
  if app.chi_doc_dang_bat() then
    return jsonb_build_object('code', 'che_do_chi_doc', 'params', '{}'::jsonb);
  end if;
  select * into t from public.term where id = p_term for update;
  if not found then
    return jsonb_build_object('code', 'khong_tim_thay', 'params', '{}'::jsonb);
  end if;
  if not (exists (select 1 from public.membership m where m.org_id = t.org_id and m.user_id = p_user
                    and m.role = 'school_admin' and m.status = 'active')
          or exists (select 1 from public.platform_admin pa where pa.user_id = p_user)) then
    return jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb);
  end if;
  if t.phase <> 'MONITORING' then
    return jsonb_build_object('code', 'sai_giai_doan_vong_2', 'params', jsonb_build_object('giai_doan', t.phase));
  end if;
  return null;
end $function$
;

CREATE OR REPLACE FUNCTION public.xuat_nghien_cuu(p_term uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  t public.term;
  k constant integer := 5;
  v_muoi bytea := uuid_send(gen_random_uuid()) || uuid_send(gen_random_uuid());
  v_run uuid;
  v_nv jsonb; v_kq jsonb; v_ks jsonb; v_ph jsonb; v_kn jsonb; v_clb jsonb; v_map jsonb; v_tang jsonb;
  n_hs integer;
begin
  select * into t from public.term where id = p_term;
  -- Không có và không có quyền trả cùng một lỗi (không dò được học kỳ của trường khác).
  if not found or not (public.has_role(t.org_id, array['school_admin']) or public.is_platform_admin()) then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb)));
  end if;

  -- Nhãn CLB: tên thật nếu từ k học sinh trở lên chọn nó (ở bất kỳ thứ hạng nào), không thì "nhom_nho".
  select coalesce(jsonb_object_agg(c.id::text, jsonb_build_object(
           'nhan', case when (select count(distinct g.membership_id) from public.preference p
                               join public.registration g on g.id = p.registration_id
                              where p.club_id = c.id and g.status = 'submitted') >= k then c.name else 'nhom_nho' end,
           'buoi', d.label, 'nho', (select count(distinct g.membership_id) from public.preference p
                               join public.registration g on g.id = p.registration_id
                              where p.club_id = c.id and g.status = 'submitted') < k)), '{}'::jsonb)
    into v_map
    from public.club c join public.session_day d on d.id = c.day_id
   where c.term_id = p_term;

  -- Nhóm nhỏ không mang tên buổi (một buổi chỉ có một CLB nhỏ thì tên buổi đủ để nhận ra CLB đó).
  select coalesce(jsonb_agg(x order by x ->> 'buoi', x ->> 'nhan'), '[]'::jsonb)
    into v_clb from (select distinct jsonb_build_object('nhan', v ->> 'nhan', 'buoi', case when (v ->> 'nho')::boolean then null else v ->> 'buoi' end) as x
                       from jsonb_each(v_map) e(kk, v)) y;

  -- Nguyện vọng của các phiếu đã nộp.
  select coalesce(jsonb_agg(jsonb_build_object(
           'hs', left(encode(sha256(v_muoi || convert_to(g.membership_id::text, 'UTF8')), 'hex'), 16),
           'buoi', case when (v_map -> p.club_id::text ->> 'nho')::boolean then null else v_map -> p.club_id::text ->> 'buoi' end,
           'nv', p.rank, 'clb', v_map -> p.club_id::text ->> 'nhan')
           order by encode(sha256(v_muoi || convert_to(g.membership_id::text, 'UTF8')), 'hex'), p.day_id, p.rank), '[]'::jsonb)
    into v_nv
    from public.preference p join public.registration g on g.id = p.registration_id
    join public.membership m on m.id = g.membership_id
   where p.term_id = p_term and g.status = 'submitted' and m.status = 'active';
  select count(distinct g.membership_id) into n_hs from public.registration g join public.membership m on m.id = g.membership_id
   where g.term_id = p_term and g.status = 'submitted' and m.status = 'active';
  -- Tầng ưu tiên có dưới k học sinh gộp thành "nhom_nho".
  select coalesce(jsonb_object_agg(tier, n), '{}'::jsonb) into v_tang
    from (select r.tier, count(distinct r.membership_id) n from public.allocation_result r
           where r.run_id = (select id from public.allocation_run where term_id = p_term and chosen_at is not null order by chosen_at desc limit 1)
             and r.tier is not null group by r.tier) x;

  -- Kết quả của lần xếp đã chọn (bỏ `reason` và `lines`: chữ tự do).
  select id into v_run from public.allocation_run where term_id = p_term and chosen_at is not null order by chosen_at desc limit 1;
  select coalesce(jsonb_agg(jsonb_build_object(
           'hs', left(encode(sha256(v_muoi || convert_to(r.membership_id::text, 'UTF8')), 'hex'), 16),
           'buoi', case when (v_map -> r.club_id::text ->> 'nho')::boolean then null else d.label end,
           'clb', v_map -> r.club_id::text ->> 'nhan', 'nv', r.rank,
           'tang', case when r.tier is null then null when (v_tang ->> r.tier)::integer >= k then r.tier else 'nhom_nho' end,
           'vong', r.round_num)
           -- Không xuất số bốc thăm: học sinh thấy số của mình, và số khoá cả học kỳ nên nối được các lần xuất.
           order by encode(sha256(v_muoi || convert_to(r.membership_id::text, 'UTF8')), 'hex'), r.day_id), '[]'::jsonb)
    into v_kq
    from public.allocation_result r join public.session_day d on d.id = r.day_id
    join public.membership m on m.id = r.membership_id
   where r.run_id = v_run and m.status = 'active';

  -- Khảo sát tuần 3: chỉ CLB (theo nhãn) có từ k câu trả lời; không có nhận xét chữ.
  select coalesce(jsonb_agg(jsonb_build_object('clb', nhan, 'n', n, 'hai_long_tb', hl, 'ty_le_chon_lai', cl) order by nhan), '[]'::jsonb)
    into v_ks
    from (select v_map -> s.club_id::text ->> 'nhan' nhan, count(*) n, round(avg(s.hai_long), 2) hl,
                 round(avg(case when s.chon_lai then 1 else 0 end), 2) cl
            from public.khao_sat_tuan3 s join public.membership m on m.id = s.membership_id
           where s.term_id = p_term and m.status = 'active' group by 1 having count(*) >= k) x;

  -- Phản hồi sau kết quả: cả học kỳ, chỉ khi có từ k người.
  select case when count(*) >= k then jsonb_build_object('n', count(*), 'hai_long_tb', round(avg(hai_long), 2),
                                                         'hieu_tb', round(avg(hieu), 2), 'cong_bang_tb', round(avg(cong_bang), 2))
         end into v_ph
    from public.result_feedback f join public.membership m on m.id = f.membership_id
   where f.term_id = p_term and m.status = 'active';

  -- Khiếu nại: chỉ số lượng theo loại, loại dưới k gộp thành "khac"; không nội dung, không trả lời.
  select coalesce(jsonb_object_agg(loai, n), '{}'::jsonb) into v_kn
    from (select loai, count(*) n from (
            select case when count(*) over (partition by a.loai) >= k then a.loai else 'khac' end loai
              from public.appeal a where a.term_id = p_term) x
          group by loai having count(*) >= k) y;

  -- Chế độ chỉ đọc (A6) chặn mọi ghi: vẫn cho tải (chỉ đọc), không ghi nhật ký.
  if not app.chi_doc_dang_bat() then
    insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
    values (t.org_id, app.uid(), 'xuat_nghien_cuu', 'term', p_term, jsonb_build_object('so_hoc_sinh', n_hs));
  end if;

  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'phien_ban', 1,
    'tao_luc', now(),
    'nguong_nhom', k,
    'hoc_ky', jsonb_build_object('giai_doan', t.phase, 'so_hoc_sinh_nop_phieu', n_hs, 'co_ket_qua', v_run is not null),
    'clb', v_clb,
    'nguyen_vong', v_nv,
    'ket_qua', v_kq,
    'khao_sat', v_ks,
    'phan_hoi', v_ph,
    'khieu_nai', v_kn));
end $function$
;

CREATE OR REPLACE FUNCTION public.luu_dang_ky(p_term uuid, p_ngay jsonb, p_nop boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  v_uid   uuid := app.uid();
  v_org   uuid;
  v_mem   uuid;
  v_reg   uuid;
  v_phase text;
  d       jsonb;
  v_day   uuid;
  v_club  uuid;
  v_ids   jsonb;
  v_hc    jsonb;
  v_n     integer;
  v_rank  integer;
  v_k     text;
  v_nday  integer;
  v_thieu text;
  v_status text;
  v_moi   text := 'draft';
  v_ver   integer;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_dang_nhap', 'params', '{}'::jsonb)));
  end if;
  select t.org_id, t.phase into v_org, v_phase from public.term t where t.id = p_term;
  if v_org is null then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_tim_thay', 'params', '{}'::jsonb)));
  end if;
  select m.id into v_mem from public.membership m
   where m.org_id = v_org and m.user_id = v_uid and m.role = 'student' and m.status = 'active';
  if v_mem is null then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_phai_hoc_sinh', 'params', '{}'::jsonb)));
  end if;
  if v_phase <> 'OPEN' then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'chua_mo_dang_ky', 'params', '{}'::jsonb)));
  end if;
  if p_ngay is null or jsonb_typeof(p_ngay) <> 'array' or jsonb_array_length(p_ngay) > 20 then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'du_lieu_sai', 'params', '{}'::jsonb)));
  end if;

  -- Khi NỘP (hoặc sửa một phiếu ĐÃ nộp): mỗi buổi của học kỳ phải có ít nhất một nguyện vọng, để phiếu đã nộp không bao giờ thiếu buổi.
  if p_nop or exists (select 1 from public.registration r where r.term_id = p_term and r.membership_id = v_mem and r.status = 'submitted') then
    select string_agg(sd.label, ', ' order by sd.label) into v_thieu
      from public.session_day sd
     where sd.term_id = p_term
       and not exists (select 1 from jsonb_array_elements(p_ngay) e
                        where e ->> 'day_id' = sd.id::text and jsonb_typeof(e -> 'clubs') = 'array' and jsonb_array_length(e -> 'clubs') > 0);
    if v_thieu is not null then
      return jsonb_build_object('ok', false, 'data', null,
        'errors', jsonb_build_array(jsonb_build_object('code', 'ngay_chua_chon', 'params', jsonb_build_object('ngay', v_thieu))));
    end if;
  end if;

  if p_nop then v_moi := 'submitted'; end if;

  begin
    insert into public.registration (term_id, membership_id, status)
    values (p_term, v_mem, v_moi)
    on conflict (term_id, membership_id) do update
      set status = case when p_nop then excluded.status else public.registration.status end
    returning id, status, version into v_reg, v_status, v_ver;

    delete from public.preference where registration_id = v_reg;   -- huy chương đi theo (cascade)

    for d in select * from jsonb_array_elements(p_ngay) loop
      v_day := (d ->> 'day_id')::uuid;
      v_ids := coalesce(d -> 'clubs', '[]'::jsonb);
      v_hc  := coalesce(d -> 'medals', '{}'::jsonb);
      if jsonb_typeof(v_ids) <> 'array' or jsonb_typeof(v_hc) <> 'object' or jsonb_array_length(v_ids) > 10 then
        raise exception 'du_lieu_sai' using errcode = '22023';
      end if;
      v_rank := 0;
      for v_club in select (x #>> '{}')::uuid from jsonb_array_elements(v_ids) x loop
        v_rank := v_rank + 1;
        insert into public.preference (registration_id, term_id, day_id, club_id, rank) values (v_reg, p_term, v_day, v_club, v_rank);
      end loop;
      for v_k in select jsonb_object_keys(v_hc) loop
        insert into public.medal (registration_id, term_id, day_id, club_id, medal, is_default)
        values (v_reg, p_term, v_day, v_k::uuid, v_hc ->> v_k, coalesce((d ->> 'is_default')::boolean, false));
      end loop;
    end loop;
    set constraints all immediate;   -- unique hạng / huy chương là deferred: kiểm ngay để lỗi nằm TRONG khối bắt lỗi này
  exception
    when insufficient_privilege or check_violation then
      return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb)));
    when unique_violation or foreign_key_violation or invalid_text_representation or invalid_parameter_value or not_null_violation then
      return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'du_lieu_sai', 'params', '{}'::jsonb)));
  end;

  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb,
    'data', jsonb_build_object('registration_id', v_reg, 'status', v_status, 'version', v_ver));
end $function$
;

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
             'ma_hs', m.student_code, 'ten', coalesce(nullif(btrim(p.full_name), ''), ''))
             order by (a.trang_thai in ('chap_nhan', 'tu_choi')), a.created_at)
      from public.appeal a
      join public.membership m on m.id = a.membership_id
      left join public.profile p on p.user_id = m.user_id
      left join public.session_day d on d.id = a.day_id
     where a.term_id = p_term), '[]'::jsonb));
end $function$
;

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
             'ten', coalesce(nullif(p.full_name, ''), ''),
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
end $function$
;

CREATE OR REPLACE FUNCTION public.con_co_the_xoa()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', coalesce(jsonb_agg(jsonb_build_object(
           'membership_id', m.id, 'org_name', o.name, 'ten', p.full_name,
           'yeu_cau', (select jsonb_build_object('id', y.id, 'xoa_luc', y.xoa_luc) from public.yeu_cau_xoa y
                        where y.membership_id = m.id and y.trang_thai = 'cho' and y.yeu_cau_boi = app.uid())
         ) order by o.name), '[]'::jsonb))
  from public.guardian_link g
  join public.membership m on m.user_id = g.student_user_id and m.org_id = g.org_id and m.role = 'student'
  join public.organization o on o.id = g.org_id
  left join public.profile p on p.user_id = g.student_user_id
  where g.parent_user_id = app.uid() and g.verified_at is not null
$function$
;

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
end $function$
;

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
             'ten', case when y.trang_thai = 'cho' then coalesce(y.sao_luu ->> 'full_name', nullif(p.full_name, '')) end,
             'ma_hs', case when y.trang_thai = 'cho' then y.sao_luu ->> 'student_code' end,
             'lop', case when y.trang_thai = 'cho' then y.sao_luu ->> 'class_name' end)
           order by y.tao_luc desc)
      from public.yeu_cau_xoa y left join public.profile p on p.user_id = y.student_user_id
     where y.org_id = p_org), '[]'::jsonb));
end $function$
;

drop function if exists public.ten_nhan_su(uuid);
drop function if exists app.khoa_hoc_ky_chia_se(uuid);
drop function if exists app.pa_mo_khoa_cua(uuid, uuid);
drop index if exists public.preference_club_idx;
