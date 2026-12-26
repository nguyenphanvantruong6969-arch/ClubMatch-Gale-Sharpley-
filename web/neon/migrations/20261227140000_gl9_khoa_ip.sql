-- GL9 lô C: một người không khoá được cả trường (chung một IP) khỏi vào bằng mã.
-- Trước: IP đủ 100 lần sai/giờ thì md4_vao từ chối mọi lần thử, kể cả mã đúng. Nay: lần thử đã qua Turnstile vẫn được tra;
-- mã đúng vào được, mã sai nhận `qua_nhieu_lan_thu`. Chưa qua Turnstile: từ chối như cũ, trước khi tra bất cứ gì.
-- Mã có 75 bit ngẫu nhiên nên đoán mò không khả thi; Turnstile là hàng rào chính. Bộ đếm, ngưỡng và quyền EXECUTE giữ nguyên.
-- Phần còn lại của hàm chép nguyên từ 20261220130000_md4_vao_bang_ma.sql.

create or replace function app.md4_vao(p_bam bytea, p_ip text, p_mat_khau_bam text, p_thiet_bi_moi boolean default false,
                                       p_da_xac_minh boolean default false)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  d public.ma_dang_nhap%rowtype;
  e public.roster_entry%rowtype;
  v_org public.organization%rowtype;
  v_u uuid;
  v_email text;
  v_vai text;
  v_tai_khoan_moi boolean := false;
  v_lan_dau_ma boolean;
  v_ip text := coalesce(p_ip, '?');
  v_qua boolean;   -- IP da du 100 lan sai trong gio
begin
  if app.chi_doc_dang_bat() then return app.loi_f2('che_do_chi_doc'); end if;
  if p_bam is null or octet_length(p_bam) <> 32 or p_mat_khau_bam is null
     or p_mat_khau_bam !~ '^[0-9a-f]{32}:[0-9a-f]{128}$' then
    return app.loi_f2('du_lieu_sai');
  end if;
  -- Tuan tu hoa theo IP: N yeu cau song song khong cung thay so_lan < nguong.
  perform pg_advisory_xact_lock(hashtextextended('md4:' || v_ip, 0));
  v_qua := app.md4_dem('ip', v_ip) >= 100;
  if v_qua and not coalesce(p_da_xac_minh, false) then
    return app.loi_f2('qua_nhieu_lan_thu', jsonb_build_object('toi_da', 100));
  end if;
  if not coalesce(p_da_xac_minh, false) and (app.md4_dem('ip', v_ip) >= 3 or app.md4_dem('toan_cuc', '*') >= 1000) then
    return app.loi_f2('can_xac_minh');
  end if;

  select * into d from public.ma_dang_nhap m where m.ma_bam = p_bam for update;
  if not found or d.trang_thai <> 'hieu_luc' then
    perform app.md4_ghi_that_bai(v_ip);
    -- Qua 100 lan: ma sai (ke ca da thu hoi) chi nhan loi gioi han.
    if v_qua then return app.loi_f2('qua_nhieu_lan_thu', jsonb_build_object('toi_da', 100)); end if;
    return app.loi_f2('ma_sai');
  end if;
  select * into e from public.roster_entry r where r.id = d.roster_id for update;
  select * into v_org from public.organization o where o.id = d.org_id;
  if v_org.status <> 'active' then return app.loi_f2('truong_chua_hoat_dong'); end if;
  if app.md4_dem('truong', d.org_id::text) >= 3000 then return app.loi_f2('thu_lai_sau'); end if;
  v_vai := case when e.vai_tro = 'teacher' then 'club_staff' else 'student' end;

  v_u := coalesce(d.user_id, e.claimed_by);
  if v_u is not null then
    -- Dong da duoc mot tai khoan email that nhan (A7): khong bao gio dat mat khau cho tai khoan do.
    if not exists (select 1 from public.nguoi_dung_bong b where b.user_id = v_u) then
      return app.loi_f2('da_co_tai_khoan');
    end if;
    -- Da roi truong: tu choi TRUOC khi doi bat cu gi.
    if exists (select 1 from public.membership m where m.org_id = d.org_id and m.user_id = v_u and m.role = v_vai
               and m.status = 'left') then
      return app.loi_f2('khong_con_thanh_vien');
    end if;
    select u.email into v_email from neon_auth."user" u where u.id = v_u;
  else
    v_u := gen_random_uuid();
    v_email := gen_random_uuid()::text || '@ma.clubmatch.invalid';   -- khong trung id, khong doan duoc
    insert into neon_auth."user" (id, name, email, "emailVerified", "createdAt", "updatedAt")
    values (v_u, coalesce(nullif(e.full_name, ''), 'ClubMatch'), v_email, false, now(), now());
    insert into neon_auth.account (id, "accountId", "providerId", "userId", password, "createdAt", "updatedAt")
    values (gen_random_uuid(), v_u::text, 'credential', v_u, p_mat_khau_bam, now(), now());
    insert into public.nguoi_dung_bong (user_id) values (v_u);
    update public.roster_entry set claimed_by = v_u, claimed_at = now() where id = e.id;
    v_tai_khoan_moi := true;
  end if;

  if d.user_id is null then
    if not v_tai_khoan_moi then
      -- Ma moi (cap lai) cho nguoi dung bong da co: mat khau = ma moi, phien cua ma cu bi xoa.
      update neon_auth.account set password = p_mat_khau_bam, "updatedAt" = now()
       where "userId" = v_u and "providerId" = 'credential';
      delete from neon_auth.session where "userId" = v_u;
    end if;
    update public.ma_dang_nhap set user_id = v_u where id = d.id;
  end if;

  -- Membership dung vai (hoc sinh kem lop + ma HS). Da active thi giu nguyen; 'left' thi khong tu quay lai.
  begin
    perform public._a7_dat_thanh_vien(d.org_id, v_u, v_vai, 'active',
                                      case when v_vai = 'student' then e.class_name end,
                                      case when v_vai = 'student' then e.student_code end, false);
  exception when unique_violation then
    perform public._a7_dat_thanh_vien(d.org_id, v_u, v_vai, 'active',
                                      case when v_vai = 'student' then e.class_name end, null, false);
  end;
  if not exists (select 1 from public.membership m where m.org_id = d.org_id and m.user_id = v_u and m.role = v_vai
                 and m.status = 'active') then
    -- Khong ngo toi (da kiem 'left' o tren): huy ca lenh, khong de lai gi.
    raise exception 'md4_vao: membership khong hoat dong' using errcode = 'MD401';
  end if;

  v_lan_dau_ma := d.dung_lan_cuoi is null;
  update public.ma_dang_nhap set dung_lan_cuoi = now() where id = d.id;
  perform app.md4_cong('truong', d.org_id::text);
  if p_thiet_bi_moi and not v_tai_khoan_moi then
    insert into public.notification (user_id, org_id, kind, payload)
    values (v_u, d.org_id, 'dang_nhap_thiet_bi_moi', jsonb_build_object('luc', now()));
  end if;
  return jsonb_build_object('ok', true, 'errors', '[]'::jsonb, 'data', jsonb_build_object(
    'email', v_email, 'vai', v_vai, 'org', v_org.slug, 'tai_khoan_moi', v_tai_khoan_moi, 'lan_dau_ma', v_lan_dau_ma));
end $$;
