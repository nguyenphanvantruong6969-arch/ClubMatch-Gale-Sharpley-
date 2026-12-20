-- MD4: vao bang ma ca nhan (trang /vao). Co che theo docs/ke_hoach/MD4A_KET_QUA.md: nguoi dung Neon Auth "bong"
-- (email <uuid>@ma.clubmatch.invalid, mat khau = ma hien hanh), TAO BANG SQL (dang ky qua API bi gioi han tan suat 429).
-- Chi may chu goi (service_role qua DATABASE_URL). May chu da: kiem dang ma, bam HMAC (ma_bam), bam scrypt kieu Better Auth
-- cua ma (mat khau), bam HMAC cua IP. CSDL khong bao gio thay ma goc hay IP goc.
--
--  * lan_thu_ma_dang_nhap(loai, khoa, cua_so, so_lan): bo dem theo gio. loai 'ip' (that bai theo IP da bam), 'toan_cuc'
--    (that bai moi noi), 'truong' (lan vao THANH CONG theo truong, chan dung kich ban dung phieu bi lo hang loat).
--    Khong ai doc/ghi thang ngoai service_role. Mo rong y tuong cua lan_thu_that_bai (F2), nhung khoa khong phai user_id.
--  * app.md4_gioi_han(ip): {chan, can_xac_minh}. IP >= 3 lan sai hoac toan cuc >= 1000 lan sai/gio -> can Turnstile;
--    IP >= 100 lan sai/gio -> chan (nguong cao vi ca truong co the chung mot IP; Turnstile moi la hang rao chinh).
--    md4_vao kiem LAI ca hai nguong duoi khoa theo IP (yeu cau song song khong lot qua).
--  * nguoi_dung_bong(user_id): danh dau nguoi dung bong do md4_vao tao (khong dua vao mau email, vi email co the doi).
--  * Trigger thu hoi: ma co user_id chuyen sang da_thu_hoi -> xoa phien cua nguoi dung bong va doi mat khau thanh chuoi
--    khong dung duoc (ma cu het dung ca o Neon Auth, ke ca khi chua phat ma moi).
--  * app.md4_ghi_that_bai(ip): +1 cho IP va toan cuc (dung cho ma sai dang, truoc khi cham CSDL ma).
--  * app.md4_vao(ma_bam, ip, mat_khau_bam, thiet_bi_moi): kiem gioi han, tra ma (hieu_luc), tao/nhan nguoi dung bong, gan
--    membership (hoc sinh -> student, giao vien -> club_staff), cap lai -> dat mat khau moi + xoa phien cu, cap nhat
--    dung_lan_cuoi, bao "dang nhap tu thiet bi moi". Tra email bong de may chu goi dang nhap Neon Auth.
--    Ma sai VA ma da thu hoi tra cung mot loi `ma_sai` (khong lo ma nao tung ton tai).

create table if not exists public.lan_thu_ma_dang_nhap (
  loai   text not null check (loai in ('ip', 'toan_cuc', 'truong')),
  khoa   text not null check (char_length(khoa) between 1 and 128),
  cua_so timestamptz not null,
  so_lan integer not null default 0 check (so_lan >= 0),
  primary key (loai, khoa, cua_so)
);
alter table public.lan_thu_ma_dang_nhap enable row level security;   -- khong policy: khong ai doc/ghi thang
revoke all on public.lan_thu_ma_dang_nhap from public, anonymous, authenticated;
grant all on public.lan_thu_ma_dang_nhap to service_role;
select app.gan_chan_chi_doc('public.lan_thu_ma_dang_nhap');

create table if not exists public.nguoi_dung_bong (
  user_id uuid primary key references neon_auth."user" (id) on delete cascade,
  tao_luc timestamptz not null default now()
);
alter table public.nguoi_dung_bong enable row level security;      -- khong policy: khong ai doc/ghi thang
revoke all on public.nguoi_dung_bong from public, anonymous, authenticated;
grant all on public.nguoi_dung_bong to service_role;
select app.gan_chan_chi_doc('public.nguoi_dung_bong');

-- Chuoi bam khong ung voi mat khau nao (dung dang Better Auth de khong lam hong bang).
create or replace function app.md4_mat_khau_vo_hieu() returns text
language sql volatile set search_path = ''
as $$ select md5(random()::text || clock_timestamp()::text) || ':' || md5(random()::text) || md5(random()::text)
             || md5(random()::text) || md5(random()::text) $$;
revoke all on function app.md4_mat_khau_vo_hieu() from public, anonymous, authenticated;

create or replace function app.md4_khi_thu_hoi() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.trang_thai = 'da_thu_hoi' and old.trang_thai = 'hieu_luc' and new.user_id is not null
     and exists (select 1 from public.nguoi_dung_bong b where b.user_id = new.user_id) then
    delete from neon_auth.session where "userId" = new.user_id;
    update neon_auth.account set password = app.md4_mat_khau_vo_hieu(), "updatedAt" = now()
     where "userId" = new.user_id and "providerId" = 'credential';
  end if;
  return null;
end $$;
revoke all on function app.md4_khi_thu_hoi() from public, anonymous, authenticated;
drop trigger if exists ma_dang_nhap_khi_thu_hoi on public.ma_dang_nhap;
create trigger ma_dang_nhap_khi_thu_hoi after update of trang_thai on public.ma_dang_nhap
  for each row execute function app.md4_khi_thu_hoi();

create or replace function app.md4_dem(p_loai text, p_khoa text) returns integer
language sql stable security definer set search_path = ''
as $$
  select coalesce((select t.so_lan from public.lan_thu_ma_dang_nhap t
                    where t.loai = p_loai and t.khoa = p_khoa and t.cua_so = app.cua_so_gio()), 0)
$$;

create or replace function app.md4_cong(p_loai text, p_khoa text) returns void
language sql volatile security definer set search_path = ''
as $$
  insert into public.lan_thu_ma_dang_nhap (loai, khoa, cua_so, so_lan) values (p_loai, p_khoa, app.cua_so_gio(), 1)
  on conflict (loai, khoa, cua_so) do update set so_lan = public.lan_thu_ma_dang_nhap.so_lan + 1
$$;

create or replace function app.md4_gioi_han(p_ip text) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_ip integer := app.md4_dem('ip', coalesce(p_ip, '?'));
  v_tc integer := app.md4_dem('toan_cuc', '*');
begin
  return jsonb_build_object('chan', v_ip >= 100, 'can_xac_minh', v_ip >= 3 or v_tc >= 1000);
end $$;

create or replace function app.md4_ghi_that_bai(p_ip text) returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if app.chi_doc_dang_bat() then return; end if;   -- dang bao tri: khong ghi duoc, van tra loi cho nguoi goi
  perform app.md4_cong('ip', coalesce(p_ip, '?'));
  perform app.md4_cong('toan_cuc', '*');
end $$;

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
begin
  if app.chi_doc_dang_bat() then return app.loi_f2('che_do_chi_doc'); end if;
  if p_bam is null or octet_length(p_bam) <> 32 or p_mat_khau_bam is null
     or p_mat_khau_bam !~ '^[0-9a-f]{32}:[0-9a-f]{128}$' then
    return app.loi_f2('du_lieu_sai');
  end if;
  -- Tuan tu hoa theo IP: N yeu cau song song khong cung thay so_lan < nguong.
  perform pg_advisory_xact_lock(hashtextextended('md4:' || v_ip, 0));
  if app.md4_dem('ip', v_ip) >= 100 then return app.loi_f2('qua_nhieu_lan_thu', jsonb_build_object('toi_da', 100)); end if;
  if not coalesce(p_da_xac_minh, false) and (app.md4_dem('ip', v_ip) >= 3 or app.md4_dem('toan_cuc', '*') >= 1000) then
    return app.loi_f2('can_xac_minh');
  end if;

  select * into d from public.ma_dang_nhap m where m.ma_bam = p_bam for update;
  if not found or d.trang_thai <> 'hieu_luc' then
    perform app.md4_ghi_that_bai(v_ip);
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

revoke all on function app.md4_dem(text, text), app.md4_cong(text, text), app.md4_gioi_han(text), app.md4_ghi_that_bai(text),
  app.md4_vao(bytea, text, text, boolean, boolean) from public, anonymous, authenticated;
grant execute on function app.md4_gioi_han(text), app.md4_ghi_that_bai(text), app.md4_vao(bytea, text, text, boolean, boolean)
  to service_role;
