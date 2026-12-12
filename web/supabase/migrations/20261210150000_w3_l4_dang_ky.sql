-- W3 L4: đăng ký của học sinh (lưu nguyên tử), bảng tiến độ cho admin, nút nhắc.
--
--  luu_dang_ky(term, ngay jsonb, nop bool)  SECURITY INVOKER: chạy với quyền của CHÍNH học sinh nên RLS vẫn là ranh giới
--      (chỉ ghi của mình, chỉ khi OPEN, chỉ CLB đã duyệt, huy chương không đặt lên CLB Tự do). Một giao dịch: hoặc lưu hết, hoặc không gì cả.
--      `ngay` = [{day_id, clubs:[club_id...] (thứ tự = hạng 1..), medals:{club_id:'GOLD'|'SILVER'|'BRONZE'}, is_default:bool}]
--  tien_do_dang_ky(term)   admin của trường: đếm đã nộp / nháp / chưa bắt đầu theo lớp. Chỉ số đếm + tên lớp, KHÔNG có hàng nguyện vọng.
--  nhac_dang_ky(term)      admin: tạo thông báo trong ứng dụng cho HS chưa nộp (tối đa 1 lần / 24 giờ / HS). Không gửi email ở đây
--                          (email chỉ qua hạn mức ngày của W2 `email_quota`, do bước gửi thư riêng đảm nhiệm).
--  Realtime: bảng registration vào publication supabase_realtime (nếu có) để màn hình tiến độ của admin tự cập nhật;
--            RLS vẫn áp dụng cho Realtime nên học sinh không nhận được dòng của người khác. Gói của học sinh KHÔNG đăng ký kênh nào.

create or replace function public.luu_dang_ky(p_term uuid, p_ngay jsonb, p_nop boolean) returns jsonb
language plpgsql set search_path = ''
as $$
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
end $$;

-- ------------------------------------------------------------------ tiến độ (chỉ đếm)
create or replace function public.tien_do_dang_ky(p_term uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_org uuid;
  v_rows jsonb;
begin
  select org_id into v_org from public.term where id = p_term;
  if v_org is null or not (public.is_platform_admin() or public.has_role(v_org, array['school_admin'])) then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb)));
  end if;
  select coalesce(jsonb_agg(x order by x ->> 'lop'), '[]'::jsonb) into v_rows from (
    select jsonb_build_object(
             'lop', coalesce(nullif(btrim(m.class_name), ''), ''),
             'da_nop', count(*) filter (where r.status = 'submitted'),
             'nhap', count(*) filter (where r.status = 'draft'),
             'chua_bat_dau', count(*) filter (where r.id is null),
             'tong', count(*)) as x
      from public.membership m
      left join public.registration r on r.membership_id = m.id and r.term_id = p_term
     where m.org_id = v_org and m.role = 'student' and m.status = 'active'
     group by coalesce(nullif(btrim(m.class_name), ''), '')) s;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('lop', v_rows));
end $$;

-- ------------------------------------------------------------------ nút nhắc (thông báo trong ứng dụng)
create or replace function public.nhac_dang_ky(p_term uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_org   uuid;
  v_phase text;
  v_n     integer;
begin
  select org_id, phase into v_org, v_phase from public.term where id = p_term;
  if v_org is null or not (public.is_platform_admin() or public.has_role(v_org, array['school_admin'])) then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb)));
  end if;
  if v_phase <> 'OPEN' then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'chua_mo_dang_ky', 'params', '{}'::jsonb)));
  end if;
  insert into public.notification (user_id, org_id, kind, payload)
  select m.user_id, v_org, 'nhac_dang_ky', jsonb_build_object('term_id', p_term)
    from public.membership m
   where m.org_id = v_org and m.role = 'student' and m.status = 'active'
     and not exists (select 1 from public.registration r where r.membership_id = m.id and r.term_id = p_term and r.status = 'submitted')
     and not exists (select 1 from public.notification n
                      where n.user_id = m.user_id and n.kind = 'nhac_dang_ky' and n.payload ->> 'term_id' = p_term::text
                        and n.created_at > now() - interval '24 hours');
  get diagnostics v_n = row_count;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after)
  values (v_org, app.uid(), 'nhac_dang_ky', 'term', p_term, null, jsonb_build_object('da_nhac', v_n));
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object('da_nhac', v_n));
end $$;

revoke all on function public.luu_dang_ky(uuid, jsonb, boolean), public.tien_do_dang_ky(uuid), public.nhac_dang_ky(uuid)
  from public, anonymous, authenticated;
grant execute on function public.luu_dang_ky(uuid, jsonb, boolean), public.tien_do_dang_ky(uuid), public.nhac_dang_ky(uuid)
  to authenticated, service_role;

-- Realtime cho admin (bỏ qua khi không phải Supabase: không có publication).
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'registration') then
    alter publication supabase_realtime add table public.registration;
  end if;
end $$;
