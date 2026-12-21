-- SUA-MD2-LT4: MD2 (20261220110000) thay nhap_danh_sach 3 tham so bang ban 4 tham so (p_khong_email mac dinh false).
-- LT4 (20261220160000) viet song song tren ban A7 nen CREATE OR REPLACE lai ban 3 tham so -> hai ham cung ten, goi
-- nhap_danh_sach(org, rows, bool) bi "is not unique". Sua: bo ban 3 tham so, dung lai ban 4 tham so cua MD2 voi quyen
-- cua LT4 (PA chi duoc khi dang mo khoa khan cho dung truong). Than ham con lai giu y nguyen MD2.
drop function if exists public.nhap_danh_sach(uuid, jsonb, boolean);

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
