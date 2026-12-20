-- MD2: luoc do cho dang nhap bang ma ca nhan (docs/ke_hoach/MD_MA_DANG_NHAP_KIEN_TRUC.md muc 4).
--
--  * roster_entry: email thanh TUY CHON (van unique (org_id, email) khi co), them vai_tro ('student' | 'teacher', mac dinh
--    'student'). Moi dong phai co email hoac student_code (khoa cua dong khong email).
--  * nhap_danh_sach(p_org, p_rows, p_chi_xem_truoc, p_khong_email): tham so moi p_khong_email MAC DINH false = hanh vi cu
--    (luat 1: dong thieu email van loi 'email_sai'). Khi true: dong khong email duoc nhan neu co student_code (khoa =
--    student_code; dong da co cung ma thi cap nhat ten/lop/vai, giu email cu), dong co email chay y nhu cu. Moi dong nhan
--    them `vai_tro` (mac dinh 'student'; gia tri khac -> 'vai_tro_sai'). Membership chi dong bo cho dong vai 'student'.
--  * ma_dang_nhap: moi dong la mot ma da phat cho mot dong roster. CHI luu ma_bam = HMAC-SHA256(pepper, ma chuan) (32 byte)
--    + goi_y (4 ky tu cuoi). Mot ma hieu_luc moi roster_id (unique mot phan). org_id phai trung org cua roster (FK ghep).
--    Chi doi duoc trang_thai hieu_luc -> da_thu_hoi (kem thu_hoi_luc), user_id (gan nguoi dung bong) va dung_lan_cuoi.
--    RLS: school_admin cua truong doc, KHONG co quyen cot ma_bam (cap quyen theo cot); khong ai ghi thang ngoai service_role.
--    Nhat ky: trigger rieng ghi audit_log, bo ma_bam. Chan chi doc (A6) gan nhu moi bang.
-- Khong dung toi app.db cua kiosk.

-- ------------------------------------------------------------------ roster_entry
alter table public.roster_entry alter column email drop not null;
alter table public.roster_entry add column if not exists vai_tro text not null default 'student';
alter table public.roster_entry drop constraint if exists roster_entry_vai_tro_check;
alter table public.roster_entry add constraint roster_entry_vai_tro_check check (vai_tro in ('student', 'teacher'));
alter table public.roster_entry drop constraint if exists roster_entry_co_khoa_check;
alter table public.roster_entry add constraint roster_entry_co_khoa_check check (email is not null or student_code is not null);
-- Dich cho FK ghep (ma_dang_nhap.roster_id, org_id): bao dam ma cua mot truong khong tro sang roster truong khac.
alter table public.roster_entry drop constraint if exists roster_entry_id_org_uq;
alter table public.roster_entry add constraint roster_entry_id_org_uq unique (id, org_id);

-- ------------------------------------------------------------------ ma_dang_nhap
create table if not exists public.ma_dang_nhap (
  id               uuid primary key default gen_random_uuid(),
  org_id           uuid not null references public.organization (id) on delete cascade,
  roster_id        uuid not null,
  user_id          uuid references neon_auth."user" (id) on delete set null,
  ma_bam           bytea not null unique check (octet_length(ma_bam) = 32),
  goi_y            text not null check (goi_y ~ '^[0-9A-HJKMNP-TV-Z]{4}$'),
  phien_ban_pepper smallint not null default 1 check (phien_ban_pepper between 1 and 32767),
  trang_thai       text not null default 'hieu_luc' check (trang_thai in ('hieu_luc', 'da_thu_hoi')),
  tao_luc          timestamptz not null default now(),
  thu_hoi_luc      timestamptz,
  dung_lan_cuoi    timestamptz,
  constraint ma_dang_nhap_roster_fk foreign key (roster_id, org_id)
    references public.roster_entry (id, org_id) on delete cascade,
  constraint ma_dang_nhap_thu_hoi_check check ((trang_thai = 'da_thu_hoi') = (thu_hoi_luc is not null))
);
create unique index if not exists ma_dang_nhap_mot_hieu_luc_uq on public.ma_dang_nhap (roster_id)
  where trang_thai = 'hieu_luc';
create index if not exists ma_dang_nhap_org_idx on public.ma_dang_nhap (org_id);
create index if not exists ma_dang_nhap_user_idx on public.ma_dang_nhap (user_id) where user_id is not null;

-- Bat bien: ma_bam/goi_y/org/roster/tao_luc/phien_ban khong doi; da thu hoi thi khong song lai.
create or replace function app.guard_ma_dang_nhap() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if (new.id, new.org_id, new.roster_id, new.ma_bam, new.goi_y, new.phien_ban_pepper, new.tao_luc)
     is distinct from (old.id, old.org_id, old.roster_id, old.ma_bam, old.goi_y, old.phien_ban_pepper, old.tao_luc) then
    raise exception 'ma_dang_nhap: chi doi trang_thai, thu_hoi_luc, user_id, dung_lan_cuoi' using errcode = '42501';
  end if;
  if old.trang_thai = 'da_thu_hoi' and new.trang_thai <> 'da_thu_hoi' then
    raise exception 'ma_dang_nhap: ma da thu hoi khong dung lai duoc' using errcode = '42501';
  end if;
  if old.thu_hoi_luc is not null and new.thu_hoi_luc is distinct from old.thu_hoi_luc then
    raise exception 'ma_dang_nhap: thu_hoi_luc chi dat mot lan' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function app.guard_ma_dang_nhap() from public;
drop trigger if exists ma_dang_nhap_guard on public.ma_dang_nhap;
create trigger ma_dang_nhap_guard before update on public.ma_dang_nhap
  for each row execute function app.guard_ma_dang_nhap();

-- Nhat ky: nhu audit_row_change cua W2 nhung KHONG BAO GIO ghi ma_bam. dung_lan_cuoi doi moi lan dang nhap: khong ghi
-- (nhat ky dang nhap thuoc MD4), chi ghi khi cot khac doi.
create or replace function app.audit_ma_dang_nhap() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  r_old jsonb := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) - 'ma_bam' end;
  r_new jsonb := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) - 'ma_bam' end;
  r     jsonb := coalesce(r_new, r_old);
begin
  if tg_op = 'UPDATE' and (r_old - 'dung_lan_cuoi') = (r_new - 'dung_lan_cuoi') then
    return null;
  end if;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after)
  values ((r ->> 'org_id')::uuid, app.uid(), lower(tg_op), 'ma_dang_nhap', (r ->> 'id')::uuid, r_old, r_new);
  return null;
end $$;
revoke all on function app.audit_ma_dang_nhap() from public, anonymous, authenticated;
drop trigger if exists ma_dang_nhap_audit on public.ma_dang_nhap;
create trigger ma_dang_nhap_audit after insert or update or delete on public.ma_dang_nhap
  for each row execute function app.audit_ma_dang_nhap();

alter table public.ma_dang_nhap enable row level security;
revoke all on public.ma_dang_nhap from public, anonymous, authenticated;
-- Quyen theo cot: khong co ma_bam. `select *` cua nguoi dung se bi tu choi; phai liet ke cot.
grant select (id, org_id, roster_id, user_id, goi_y, phien_ban_pepper, trang_thai, tao_luc, thu_hoi_luc, dung_lan_cuoi)
  on public.ma_dang_nhap to authenticated;
grant all on public.ma_dang_nhap to service_role;
drop policy if exists ma_dang_nhap_select on public.ma_dang_nhap;
create policy ma_dang_nhap_select on public.ma_dang_nhap for select to authenticated
  using (public.has_role(org_id, array['school_admin']));
select app.gan_chan_chi_doc('public.ma_dang_nhap');

-- ------------------------------------------------------------------ nhap danh sach (thay ham 3 tham so)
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
  v_dong public.roster_entry%rowtype;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', 'khong_dang_nhap', 'params', '{}'::jsonb)));
  end if;
  if not (public.has_role(p_org, array['school_admin']) or public.is_platform_admin()) then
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
    v_vai := coalesce(nullif(btrim(coalesce(r ->> 'vai_tro', '')), ''), 'student');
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
                        and not (lower(coalesce(u.email, '')) = any (tep_email))) then
          loi := loi || jsonb_build_object('code', 'ma_da_dung', 'params', jsonb_build_object('dong', i, 'ma', v_ma));
        end if;
      else
        -- dong khong email: ma dang la ma hoc sinh cua mot thanh vien khong phai nguoi da nhan dong nay
        if exists (select 1 from public.membership m
                   where m.org_id = p_org and m.role = 'student' and m.status <> 'left' and m.student_code = v_ma
                     and not exists (select 1 from public.roster_entry e
                                     where e.org_id = p_org and e.student_code = v_ma and e.claimed_by = m.user_id)) then
          loi := loi || jsonb_build_object('code', 'ma_da_dung', 'params', jsonb_build_object('dong', i, 'ma', v_ma));
        end if;
      end if;
    end if;
    if v_email <> '' then
      select exists (select 1 from public.roster_entry e where e.org_id = p_org and e.email = v_email) into v_co;
    else
      select exists (select 1 from public.roster_entry e where e.org_id = p_org and e.student_code = v_ma) into v_co;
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
    and lower(u.email) in (select lower(btrim(x ->> 'email')) from jsonb_array_elements(p_rows) x
                           where coalesce(btrim(x ->> 'email'), '') <> ''
                             and coalesce(nullif(btrim(coalesce(x ->> 'vai_tro', '')), ''), 'student') = 'student');
  for r in select value from jsonb_array_elements(p_rows) loop
    v_email := lower(btrim(coalesce(r ->> 'email', '')));
    v_ten := btrim(coalesce(r ->> 'full_name', ''));
    v_lop := nullif(btrim(coalesce(r ->> 'class_name', '')), '');
    v_ma := nullif(btrim(coalesce(r ->> 'student_code', '')), '');
    v_vai := coalesce(nullif(btrim(coalesce(r ->> 'vai_tro', '')), ''), 'student');
    if v_email <> '' then
      insert into public.roster_entry (org_id, email, full_name, class_name, student_code, vai_tro, created_by)
      values (p_org, v_email, v_ten, v_lop, v_ma, v_vai, v_uid)
      on conflict (org_id, email) do update
        set full_name = excluded.full_name, class_name = excluded.class_name, student_code = excluded.student_code,
            vai_tro = excluded.vai_tro;
      if v_vai = 'student' then
        update public.membership m set class_name = v_lop, student_code = v_ma
        from neon_auth."user" u
        where u.id = m.user_id and m.org_id = p_org and m.role = 'student' and m.status <> 'left' and lower(u.email) = v_email;
      end if;
    else
      update public.roster_entry e set full_name = v_ten, class_name = v_lop, vai_tro = v_vai
       where e.org_id = p_org and e.student_code = v_ma
      returning * into v_dong;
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
