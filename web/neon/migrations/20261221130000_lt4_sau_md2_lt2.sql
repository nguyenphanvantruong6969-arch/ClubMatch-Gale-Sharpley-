-- LT4 sau khi gộp: sửa hai chỗ LT4 lệch với MD2 và LT2 (các mục được gộp vào main cùng lúc).
-- 1) Migration LT4 (20261220160000) tạo lại nhap_danh_sach bản 3 tham số đã bị MD2 (20261220110000) bỏ: thành hàm
--    SECURITY DEFINER mới mà anonymous / PUBLIC gọi được (quét BM2 báo), còn bản 4 tham số của MD2 vẫn cho PA qua
--    is_platform_admin(). Ở đây: bỏ bản 3 tham số, bản 4 tham số chỉ cho PA khi đang mở khoá khẩn.
-- 2) LT2 (20261220140000) cho PA yêu cầu / huỷ / xem danh sách xoá và đọc yeu_cau_xoa, ket_qua_an_danh không cần mở khoá.
--    Ở đây: cùng quy tắc LT4. Thân hàm giữ nguyên, chỉ thay điều kiện PA.

drop function if exists public.nhap_danh_sach(uuid, jsonb, boolean);

-- nhap_danh_sach (bản 4 tham số của MD2): quyền của PA chỉ khi đang mở khoá khẩn cho trường (1 chỗ).
create or replace function public.nhap_danh_sach(p_org uuid, p_rows jsonb, p_chi_xem_truoc boolean default false,
                                                 p_khong_email boolean default false)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  r jsonb;
  i integer := 0;
  v_email text; v_ten text; v_lop text; v_ma text; v_vai text;
  loi jsonb := '[]'::jsonb;
  v_them integer := 0;
  v_sua integer := 0;
  thay_email text[] := '{}';
  thay_ma text[] := '{}';
  v_co boolean;
  tep_email text[];
  tep_email_hs text[];
  v_co_vai boolean;
  v_dong public.roster_entry%rowtype;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_dang_nhap', 'params', '{}'::jsonb)));
  end if;
  if not (public.has_role(p_org, array['school_admin']) or app.pa_mo_khoa(p_org)) then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_du_quyen', 'params', '{}'::jsonb)));
  end if;
  if p_rows is null or jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) = 0 then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'danh_sach_trong', 'params', '{}'::jsonb)));
  end if;
  if jsonb_array_length(p_rows) > 5000 then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'danh_sach_qua_dai', 'params', jsonb_build_object('toi_da', 5000))));
  end if;

  -- Ma dang thuoc mot email cung co trong tep thi coi nhu duoc nha ra (cho phep hoan doi ma).
  select coalesce(array_agg(lower(btrim(coalesce(x ->> 'email', '')))), '{}') into tep_email
  from jsonb_array_elements(p_rows) x where jsonb_typeof(x) = 'object';
  -- Chi dong (co email) mang vai hoc sinh moi nha ma membership hoc sinh (giong buoc ghi ben duoi).
  select coalesce(array_agg(lower(btrim(x ->> 'email'))), '{}') into tep_email_hs
  from jsonb_array_elements(p_rows) x
  where jsonb_typeof(x) = 'object' and coalesce(btrim(x ->> 'email'), '') <> ''
    and coalesce(nullif(btrim(coalesce(x ->> 'vai_tro', '')), ''),
                 (select e.vai_tro from public.roster_entry e where e.org_id = p_org and e.email = lower(btrim(x ->> 'email'))),
                 'student') = 'student';
  for r in select value from jsonb_array_elements(p_rows) loop
    i := i + 1;
    if jsonb_typeof(r) <> 'object' then
      loi := loi || jsonb_build_object('code', 'dong_sai', 'params', jsonb_build_object('dong', i));
      continue;
    end if;
    v_email := lower(btrim(coalesce(r ->> 'email', '')));
    v_ten := btrim(coalesce(r ->> 'full_name', ''));
    v_lop := nullif(btrim(coalesce(r ->> 'class_name', '')), '');
    v_ma := nullif(btrim(coalesce(r ->> 'student_code', '')), '');
    v_vai := coalesce(nullif(btrim(coalesce(r ->> 'vai_tro', '')), ''), 'student');   -- chi de kiem gia tri
    if p_khong_email and v_email = '' then
      -- Dong khong email: khoa la student_code.
      if v_ma is null then
        loi := loi || jsonb_build_object('code', 'thieu_email_va_ma', 'params', jsonb_build_object('dong', i));
        continue;
      end if;
    elsif char_length(v_email) not between 3 and 254 or v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
      loi := loi || jsonb_build_object('code', 'email_sai', 'params', jsonb_build_object('dong', i));
      continue;
    end if;
    if v_vai not in ('student', 'teacher') then
      loi := loi || jsonb_build_object('code', 'vai_tro_sai', 'params', jsonb_build_object('dong', i));
    end if;
    if char_length(v_ten) > 200 then
      loi := loi || jsonb_build_object('code', 'ten_qua_dai', 'params', jsonb_build_object('dong', i));
    end if;
    if v_lop is not null and char_length(v_lop) > 64 then
      loi := loi || jsonb_build_object('code', 'lop_sai', 'params', jsonb_build_object('dong', i));
    end if;
    if v_ma is not null and v_ma !~ '^[A-Za-z0-9._-]{1,64}$' then
      loi := loi || jsonb_build_object('code', 'ma_hoc_sinh_sai', 'params', jsonb_build_object('dong', i, 'ma', left(v_ma, 64)));
      if v_email = '' then continue; end if;   -- dong khong email ma ma sai: khong co khoa de kiem tiep
      v_ma := null;
    end if;
    if v_email <> '' then
      if v_email = any (thay_email) then
        loi := loi || jsonb_build_object('code', 'trung_email_trong_tep', 'params', jsonb_build_object('dong', i));
      end if;
      thay_email := thay_email || v_email;
    end if;
    if v_ma is not null then
      if v_ma = any (thay_ma) then
        loi := loi || jsonb_build_object('code', 'trung_ma_trong_tep', 'params', jsonb_build_object('dong', i, 'ma', v_ma));
      end if;
      thay_ma := thay_ma || v_ma;
      if v_email <> '' then
        -- ma da thuoc mot dong khac trong danh sach (dong khong email, hoac email khac khong co trong tep),
        -- hoac mot hoc sinh dang hoc khac
        if exists (select 1 from public.roster_entry e where e.org_id = p_org and e.student_code = v_ma
                   and (e.email is null or (e.email <> v_email and not (e.email = any (tep_email)))))
           or exists (select 1 from public.membership m
                      left join neon_auth."user" u on u.id = m.user_id
                      where m.org_id = p_org and m.role = 'student' and m.status <> 'left' and m.student_code = v_ma
                        and lower(coalesce(u.email, '')) <> v_email
                        and not (lower(coalesce(u.email, '')) = any (tep_email_hs))) then
          loi := loi || jsonb_build_object('code', 'ma_da_dung', 'params', jsonb_build_object('dong', i, 'ma', v_ma));
        end if;
      else
        -- dong khong email: ma dang la ma hoc sinh cua mot thanh vien khong phai nguoi da nhan dong nay
        -- (ma do mot dong co email trong tep dang nha ra thi khong tinh; ma dang cua chinh nguoi da nhan dong nay cung khong)
        if exists (select 1 from public.membership m
                   left join neon_auth."user" u on u.id = m.user_id
                   where m.org_id = p_org and m.role = 'student' and m.status <> 'left' and m.student_code = v_ma
                     and not (lower(coalesce(u.email, '')) = any (tep_email_hs))
                     and not exists (select 1 from public.roster_entry e
                                     where e.org_id = p_org and e.student_code = v_ma and e.claimed_by = m.user_id
                                       and (e.email is null or not (e.email = any (tep_email))))) then
          loi := loi || jsonb_build_object('code', 'ma_da_dung', 'params', jsonb_build_object('dong', i, 'ma', v_ma));
        end if;
      end if;
    end if;
    if v_email <> '' then
      select exists (select 1 from public.roster_entry e where e.org_id = p_org and e.email = v_email) into v_co;
    else
      select exists (select 1 from public.roster_entry e where e.org_id = p_org and e.student_code = v_ma
                     and (e.email is null or not (e.email = any (tep_email)))) into v_co;
    end if;
    if v_co then v_sua := v_sua + 1; else v_them := v_them + 1; end if;
  end loop;

  if jsonb_array_length(loi) > 0 then
    return jsonb_build_object('ok', false, 'data', jsonb_build_object('them', v_them, 'cap_nhat', v_sua, 'loi_dong', loi),
                              'errors', jsonb_build_array(jsonb_build_object('code', 'danh_sach_co_loi', 'params', jsonb_build_object('n', jsonb_array_length(loi)))));
  end if;
  if p_chi_xem_truoc then
    return jsonb_build_object('ok', true, 'data', jsonb_build_object('them', v_them, 'cap_nhat', v_sua, 'loi_dong', '[]'::jsonb, 'xem_truoc', true), 'errors', '[]'::jsonb);
  end if;

  -- Ghi: nha ma cu cua cac dong CO EMAIL truoc (hoan doi ma giua hai hoc sinh trong cung tep khong vuong rang buoc duy nhat).
  -- Dong khong email giu ma (ma la khoa cua dong).
  update public.roster_entry e set student_code = null
  where e.org_id = p_org and e.email is not null
    and e.email in (select lower(btrim(x ->> 'email')) from jsonb_array_elements(p_rows) x);
  update public.membership m set student_code = null
  from neon_auth."user" u
  where u.id = m.user_id and m.org_id = p_org and m.role = 'student'
    and lower(u.email) = any (tep_email_hs);
  for r in select value from jsonb_array_elements(p_rows) loop
    v_email := lower(btrim(coalesce(r ->> 'email', '')));
    v_ten := btrim(coalesce(r ->> 'full_name', ''));
    v_lop := nullif(btrim(coalesce(r ->> 'class_name', '')), '');
    v_ma := nullif(btrim(coalesce(r ->> 'student_code', '')), '');
    v_co_vai := nullif(btrim(coalesce(r ->> 'vai_tro', '')), '') is not null;
    v_vai := coalesce(nullif(btrim(coalesce(r ->> 'vai_tro', '')), ''), 'student');
    if v_email <> '' then
      insert into public.roster_entry as e (org_id, email, full_name, class_name, student_code, vai_tro, created_by)
      values (p_org, v_email, v_ten, v_lop, v_ma, v_vai, v_uid)
      on conflict (org_id, email) do update
        set full_name = excluded.full_name, class_name = excluded.class_name, student_code = excluded.student_code,
            vai_tro = case when v_co_vai then excluded.vai_tro else e.vai_tro end
      returning vai_tro into v_vai;
      if v_vai = 'student' then
        update public.membership m set class_name = v_lop, student_code = v_ma
        from neon_auth."user" u
        where u.id = m.user_id and m.org_id = p_org and m.role = 'student' and m.status <> 'left' and lower(u.email) = v_email;
      end if;
    else
      update public.roster_entry e set full_name = v_ten, class_name = v_lop,
                                       vai_tro = case when v_co_vai then v_vai else e.vai_tro end
       where e.org_id = p_org and e.student_code = v_ma
      returning * into v_dong;
      v_vai := coalesce(v_dong.vai_tro, v_vai);
      if v_dong.id is null then
        insert into public.roster_entry (org_id, email, full_name, class_name, student_code, vai_tro, created_by)
        values (p_org, null, v_ten, v_lop, v_ma, v_vai, v_uid);
      elsif v_vai = 'student' and v_dong.claimed_by is not null then
        update public.membership m set class_name = v_lop
         where m.org_id = p_org and m.user_id = v_dong.claimed_by and m.role = 'student' and m.status <> 'left';
      end if;
      v_dong := null;
    end if;
  end loop;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (p_org, v_uid, 'nhap_danh_sach', 'organization', p_org, jsonb_build_object('them', v_them, 'cap_nhat', v_sua));
  return jsonb_build_object('ok', true, 'data', jsonb_build_object('them', v_them, 'cap_nhat', v_sua, 'loi_dong', '[]'::jsonb, 'xem_truoc', false), 'errors', '[]'::jsonb);
end $$;

revoke all on function public.nhap_danh_sach(uuid, jsonb, boolean, boolean) from public, anonymous, authenticated;
grant execute on function public.nhap_danh_sach(uuid, jsonb, boolean, boolean) to authenticated, service_role;

-- LT2 (xoá theo yêu cầu): PA chỉ yêu cầu / huỷ / xem danh sách xoá khi đang mở khoá khẩn cho trường.
create or replace function public.yeu_cau_xoa_hoc_sinh(p_membership uuid, p_ly_do text default null)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  m public.membership;
  v_vai text;
  v_ly_do text := nullif(btrim(coalesce(p_ly_do, '')), '');
  v_ten text;
  v_khac boolean;
  v_roster jsonb;
  v_id uuid;
  v_han timestamptz := now() + interval '30 days';
begin
  if v_uid is null then return app.lt2_loi('khong_du_quyen'); end if;
  if v_ly_do is not null and (char_length(v_ly_do) > 300 or v_ly_do ~ '[[:cntrl:]]') then
    return app.lt2_loi('du_lieu_sai');
  end if;
  select * into m from public.membership where id = p_membership for update;
  if not found then return app.lt2_loi('khong_tim_thay'); end if;
  -- Quyền trước, rồi mới nói tình trạng (người không có quyền không dò được gì).
  if public.has_role(m.org_id, array['school_admin']) then
    v_vai := 'school_admin';
  elsif exists (select 1 from public.guardian_link g where g.parent_user_id = v_uid and g.student_user_id = m.user_id
                  and g.org_id = m.org_id and g.verified_at is not null) then
    v_vai := 'parent';
  elsif app.pa_mo_khoa(m.org_id) then
    v_vai := 'platform_admin';
  else
    return app.lt2_loi('khong_du_quyen');
  end if;
  if m.role <> 'student' then return app.lt2_loi('khong_tim_thay'); end if;
  if m.an_luc is not null or exists (select 1 from public.yeu_cau_xoa where membership_id = m.id and trang_thai = 'cho') then
    return app.lt2_loi('da_co_yeu_cau');
  end if;

  perform set_config('app.lt2_xoa', 'on', true);
  -- Em còn ở trường khác (chưa ẩn) thì giữ tên ở hồ sơ, vì trường kia vẫn cần.
  v_khac := exists (select 1 from public.membership x where x.user_id = m.user_id and x.id <> m.id and x.an_luc is null);
  select full_name into v_ten from public.profile where user_id = m.user_id;
  select coalesce(jsonb_agg(to_jsonb(r)), '[]'::jsonb) into v_roster
    from public.roster_entry r where r.org_id = m.org_id and r.claimed_by = m.user_id;

  insert into public.yeu_cau_xoa (org_id, membership_id, student_user_id, yeu_cau_boi, vai, ly_do, xoa_luc, sao_luu)
  values (m.org_id, m.id, m.user_id, v_uid, v_vai, v_ly_do, v_han,
          jsonb_build_object('student_code', m.student_code, 'class_name', m.class_name, 'status', m.status,
                             'left_at', m.left_at, 'full_name', v_ten, 'roster', v_roster))
  returning id into v_id;

  update public.membership set an_luc = now(), student_code = null, class_name = null, status = 'left' where id = m.id;
  delete from public.roster_entry where org_id = m.org_id and claimed_by = m.user_id;
  if not v_khac then
    update public.profile set full_name = '' where user_id = m.user_id;
  end if;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (m.org_id, v_uid, 'yeu_cau_xoa_du_lieu', 'membership', m.id,
          jsonb_build_object('yeu_cau', v_id, 'vai', v_vai, 'xoa_luc', v_han));
  return jsonb_build_object('ok', true, 'data', jsonb_build_object('id', v_id, 'xoa_luc', v_han), 'errors', '[]'::jsonb);
end $$;

create or replace function public.huy_yeu_cau_xoa(p_id uuid)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.uid();
  y public.yeu_cau_xoa;
  s jsonb;
  v_ma text;
  v_ma_trung boolean := false;
  v_ds_mat integer := 0;
  r jsonb;
begin
  if v_uid is null then return app.lt2_loi('khong_du_quyen'); end if;
  select * into y from public.yeu_cau_xoa where id = p_id for update;
  if not found then return app.lt2_loi('khong_tim_thay'); end if;
  -- Người yêu cầu là phụ huynh thì phải VẪN là phụ huynh đã xác minh của em lúc huỷ.
  if not (public.has_role(y.org_id, array['school_admin']) or app.pa_mo_khoa(y.org_id)
          or (y.yeu_cau_boi = v_uid and (y.vai <> 'parent' or exists (
                select 1 from public.guardian_link g where g.parent_user_id = v_uid and g.student_user_id = y.student_user_id
                   and g.org_id = y.org_id and g.verified_at is not null)))) then
    return app.lt2_loi('khong_du_quyen');
  end if;
  if y.trang_thai <> 'cho' or now() >= y.xoa_luc then return app.lt2_loi('khong_huy_duoc'); end if;

  perform set_config('app.lt2_xoa', 'on', true);
  s := y.sao_luu;
  v_ma := s ->> 'student_code';
  -- Mã HS đã được cấp cho em khác trong lúc chờ: khôi phục không có mã (admin đặt lại), báo cho người huỷ.
  if v_ma is not null and exists (select 1 from public.membership x where x.org_id = y.org_id and x.student_code = v_ma) then
    v_ma_trung := true;
    v_ma := null;
  end if;
  update public.membership set an_luc = null, student_code = v_ma, class_name = s ->> 'class_name',
         status = coalesce(s ->> 'status', 'active'), left_at = (s ->> 'left_at')::timestamptz
   where id = y.membership_id;
  -- Tên luôn được cất; chỉ điền lại khi hồ sơ đang để trống (trường khác có thể đã đổi tên trong lúc chờ).
  if s ->> 'full_name' is not null then
    update public.profile set full_name = s ->> 'full_name' where user_id = y.student_user_id and full_name = '';
  end if;
  for r in select * from jsonb_array_elements(coalesce(s -> 'roster', '[]'::jsonb)) loop
    insert into public.roster_entry
      select * from jsonb_populate_record(null::public.roster_entry, r)
    on conflict do nothing;
    if not found then v_ds_mat := v_ds_mat + 1; end if;
  end loop;
  update public.yeu_cau_xoa set trang_thai = 'da_huy', huy_boi = v_uid, huy_luc = now(), sao_luu = null where id = y.id;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (y.org_id, v_uid, 'huy_yeu_cau_xoa_du_lieu', 'membership', y.membership_id, jsonb_build_object('yeu_cau', y.id));
  return jsonb_build_object('ok', true, 'data', jsonb_build_object('id', y.id, 'ma_hs_da_dung', v_ma_trung, 'dong_ds_khong_khoi_phuc', v_ds_mat),
                            'errors', '[]'::jsonb);
end $$;

create or replace function public.ds_yeu_cau_xoa(p_org uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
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
end $$;

drop policy if exists yeu_cau_xoa_select on public.yeu_cau_xoa;
create policy yeu_cau_xoa_select on public.yeu_cau_xoa for select to authenticated
  using (public.has_role(org_id, array['school_admin']) or yeu_cau_boi = (select app.uid()) or app.pa_mo_khoa(org_id));
drop policy if exists ket_qua_an_danh_select on public.ket_qua_an_danh;
create policy ket_qua_an_danh_select on public.ket_qua_an_danh for select to authenticated
  using (public.has_role(org_id, array['school_admin']) or app.pa_mo_khoa(org_id));
