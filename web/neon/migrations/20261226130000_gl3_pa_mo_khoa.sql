-- GL3: quản trị nền tảng (PA) phải đang MỞ KHOÁ KHẨN cho đúng trường thì mới xếp, chạy vòng 2 và xuất dữ liệu nghiên cứu.
-- LT4 đặt luật «PA mặc định không đọc, không can thiệp trường nào». Bốn chỗ còn hỏi «có phải PA không» mà không hỏi khoá:
--   app.kiem_tra_xep      (máy chủ xếp: đọc toàn bộ phiếu của học kỳ)
--   app.kiem_tra_vong2    (mở / đóng / công bố vòng 2: đổi chỗ của học sinh)
--   app.kiem_tra_doi_clb  (cơ hội 2: đổi CLB)
--   public.xuat_nghien_cuu (tải bản xuất khử định danh)
-- Thân hàm giữ nguyên, chỉ đổi điều kiện quyền của PA. Ký thoả thuận dữ liệu giữ nguyên (LT4 ghi rõ là việc nền tảng).

-- Khoá mở của một người CHỈ ĐỊNH: cổng kiểm của máy chủ nhận uid người bấm, lúc đó app.uid() là null.
create or replace function app.pa_mo_khoa_cua(p_org uuid, p_user uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.platform_admin pa
                   join public.mo_khoa_khan k on k.pa_user_id = pa.user_id
                  where pa.user_id = p_user and k.org_id = p_org and k.dong_luc is null and now() < k.het_luc)
$$;
revoke all on function app.pa_mo_khoa_cua(uuid, uuid) from public, anonymous, authenticated;
grant execute on function app.pa_mo_khoa_cua(uuid, uuid) to service_role;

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
          or app.pa_mo_khoa_cua(t.org_id, p_user)) then
    return jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb);
  end if;
  if t.phase not in ('CLOSED', 'DEMAND_REVIEW', 'ALLOCATED') then
    return jsonb_build_object('code', 'sai_giai_doan_xep', 'params', jsonb_build_object('giai_doan', t.phase));
  end if;
  return null;
end $function$;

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
          or app.pa_mo_khoa_cua(t.org_id, p_user)) then
    return jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb);
  end if;
  if t.phase not in ('PUBLISHED', 'APPEAL') and not (p_them_monitoring and t.phase = 'MONITORING') then
    return jsonb_build_object('code', 'sai_giai_doan_vong_2', 'params', jsonb_build_object('giai_doan', t.phase));
  end if;
  return null;
end $function$;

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
          or app.pa_mo_khoa_cua(t.org_id, p_user)) then
    return jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb);
  end if;
  if t.phase <> 'MONITORING' then
    return jsonb_build_object('code', 'sai_giai_doan_vong_2', 'params', jsonb_build_object('giai_doan', t.phase));
  end if;
  return null;
end $function$;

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
  if not found or not (public.has_role(t.org_id, array['school_admin']) or app.pa_mo_khoa(t.org_id)) then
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
end $function$;
