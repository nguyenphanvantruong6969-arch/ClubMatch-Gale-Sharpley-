-- GL5: học sinh bấm Nộp / sửa phiếu đúng lúc quản trị đóng cổng.
-- Trước: luu_dang_ky đọc giai đoạn mà không khoá, nên lần sửa một phiếu đã nộp vẫn được ghi SAU khi cổng đã đóng
-- (tests/test_gl5_dong_thoi.py). Nay hàm giữ khoá CHIA SẺ trên hàng học kỳ tới hết giao dịch: nhiều em nộp cùng lúc không chặn nhau,
-- còn chuyen_giai_doan (for update) và lần nộp thì loại trừ nhau.
-- Khoá hàng cần quyền cập nhật mà học sinh không có, nên đặt trong một hàm SECURITY DEFINER chỉ làm đúng việc khoá, ở schema `app`
-- (Data API không mở schema này).
create or replace function app.khoa_hoc_ky_chia_se(p_term uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform 1 from public.term t where t.id = p_term for share;
end $$;
revoke all on function app.khoa_hoc_ky_chia_se(uuid) from public;
grant execute on function app.khoa_hoc_ky_chia_se(uuid) to authenticated, service_role;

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
  perform app.khoa_hoc_ky_chia_se(p_term);   -- GL5: chờ lần chuyển giai đoạn đang chạy rồi mới đọc giai đoạn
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
