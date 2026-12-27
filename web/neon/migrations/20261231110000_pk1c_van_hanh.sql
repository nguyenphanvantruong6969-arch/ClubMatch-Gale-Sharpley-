-- PK1 lô 3: vận hành bước hai. Mã đăng ký do quản trị của trường cấp, đặt lại passkey cho đồng nghiệp, bật theo hai mức
-- (quản trị trước, rồi mọi cán bộ), thông báo và thư mỗi lần passkey thay đổi. Chưa công tắc nào bật thì không ai bị đòi gì.
-- Cần 20261230100000 và 20261230110000. Chạy lại được.

-- Một người có tối đa một mã còn dùng được; cấp mã mới thì mã cũ hết hiệu lực. CSDL chỉ giữ băm.
create table if not exists public.passkey_ma_dang_ky (
  user_id uuid primary key references neon_auth."user" (id) on delete cascade,
  -- Trống khi người vận hành cấp cho quản trị nền tảng không thuộc trường nào.
  org_id  uuid references public.organization (id) on delete cascade,
  ma_bam  bytea not null check (octet_length(ma_bam) = 32),
  het_luc timestamptz not null,
  -- Phiên đã nhập đúng mã: từ lúc đó chỉ phiên ấy thêm được passkey đầu tiên.
  phien   bytea check (octet_length(phien) = 32),
  tao_luc timestamptz not null default now(),
  tao_boi uuid references neon_auth."user" (id) on delete set null
);
alter table public.passkey_ma_dang_ky enable row level security;
revoke all on public.passkey_ma_dang_ky from public, anonymous, authenticated;
grant all on public.passkey_ma_dang_ky to service_role;
select app.gan_chan_chi_doc('public.passkey_ma_dang_ky');

alter table public.passkey_truong add column if not exists pham_vi text not null default 'can_bo';
alter table public.passkey_truong drop constraint if exists passkey_truong_pham_vi_check;
alter table public.passkey_truong add constraint passkey_truong_pham_vi_check check (pham_vi in ('quan_tri', 'can_bo'));

create or replace function app.can_buoc_hai(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.membership m join public.passkey_truong t on t.org_id = m.org_id and t.bat
                  where m.user_id = p_user and m.status = 'active'
                    and (m.role = 'school_admin' or (t.pham_vi = 'can_bo' and m.role in ('club_staff', 'homeroom'))))
      or exists (select 1 from public.app_setting h, public.platform_admin a where h.pk_bat_pa and a.user_id = p_user)
$$;

-- Thông báo trong ứng dụng, thư gửi theo lịch (pk1_thu_passkey). Lỗi khi ghi thông báo không chặn việc chính.
create or replace function app.pk_bao(p_user uuid, p_kind text, p_org uuid default null) returns void
language plpgsql set search_path = ''
as $$
begin
  insert into public.notification (user_id, org_id, kind) values (p_user, p_org, p_kind);
exception when others then
  raise warning 'pk_bao: % %', sqlstate, sqlerrm;
end $$;

create or replace function app.pk_trang_thai(p_user uuid, p_phien text) returns jsonb
language sql stable set search_path = ''
as $$
  select app.pk_ok(jsonb_build_object(
    'can_bo', app.pk_la_can_bo(p_user),
    'bat_buoc', app.can_buoc_hai(p_user),
    'da_xac_nhan', app.pk_da_xac_nhan(p_user, p_phien),
    'da_nhap_ma', exists (select 1 from public.passkey_ma_dang_ky d
                           where d.user_id = p_user and d.phien = decode(p_phien, 'hex') and d.het_luc > now()),
    'so_ma_con', (select count(*) from public.passkey_ma_du_phong d where d.user_id = p_user and d.dung_luc is null),
    'khoa', coalesce((select jsonb_agg(jsonb_build_object('id', k.id, 'ten', k.ten, 'loai', k.loai, 'tao_luc', k.tao_luc,
                        'dung_luc', k.dung_luc, 'credential_id', k.credential_id, 'transports', to_jsonb(k.transports),
                        'public_key', k.public_key, 'counter', k.counter) order by k.tao_luc, k.id)
                      from public.passkey k where k.user_id = p_user), '[]'::jsonb)))
$$;

-- Trường đã bật: khoá đầu tiên cần mã đăng ký đã nhập đúng ở CHÍNH phiên này. Thêm được khoá thì mã hết hiệu lực.
create or replace function app.pk_them_khoa(p_user uuid, p_phien text, p_credential_id text, p_public_key text,
                                            p_counter bigint, p_loai text, p_transports text[], p_ten text) returns jsonb
language plpgsql set search_path = ''
as $$
declare
  v_n integer;
begin
  perform app.pk_khoa_nguoi(p_user);
  -- Vai trò có thể vừa bị gỡ sau bước đầu: CSDL mới là ranh giới.
  if not app.pk_la_can_bo(p_user) then return app.pk_loi('khong_du_quyen'); end if;
  select count(*) into v_n from public.passkey where user_id = p_user;
  if v_n > 0 and not app.pk_da_xac_nhan(p_user, p_phien) then return app.pk_loi('pk_can_xac_nhan'); end if;
  if v_n = 0 and app.can_buoc_hai(p_user) and not app.pk_da_xac_nhan(p_user, p_phien)
     and not exists (select 1 from public.passkey_ma_dang_ky d
                      where d.user_id = p_user and d.phien = decode(p_phien, 'hex') and d.het_luc > now()) then
    return app.pk_loi('pk_can_ma_dang_ky');
  end if;
  if v_n >= 10 then return app.pk_loi('pk_qua_nhieu_khoa'); end if;
  insert into public.passkey (user_id, credential_id, public_key, counter, loai, transports, ten)
  values (p_user, p_credential_id, p_public_key, p_counter, p_loai,
          array(select distinct x from unnest(p_transports) x
                 where x in ('ble', 'cable', 'hybrid', 'internal', 'nfc', 'smart-card', 'usb')), p_ten)
  on conflict (credential_id) do nothing;
  if not found then return app.pk_loi('pk_khoa_da_co'); end if;
  delete from public.passkey_ma_dang_ky where user_id = p_user;
  perform app.pk_ghi_bang_chung(p_user, p_phien);
  perform app.pk_bao(p_user, 'passkey_them');
  return app.pk_ok();
end $$;

create or replace function app.pk_go_khoa(p_user uuid, p_phien text, p_id uuid) returns jsonb
language plpgsql set search_path = ''
as $$
begin
  perform app.pk_khoa_nguoi(p_user);
  if not app.pk_da_xac_nhan(p_user, p_phien) then return app.pk_loi('pk_can_xac_nhan'); end if;
  if app.can_buoc_hai(p_user)
     and not exists (select 1 from public.passkey where user_id = p_user and id <> p_id) then
    return app.pk_loi('pk_khoa_cuoi');
  end if;
  delete from public.passkey where id = p_id and user_id = p_user;
  if not found then return app.pk_loi('pk_khong_tim_thay'); end if;
  delete from public.passkey_bang_chung where user_id = p_user and ban_bam <> decode(p_phien, 'hex');
  delete from public.passkey_ma_du_phong where user_id = p_user;
  if not exists (select 1 from public.passkey where user_id = p_user) then
    delete from public.passkey_bang_chung where user_id = p_user;
  end if;
  perform app.pk_bao(p_user, 'passkey_go');
  return app.pk_ok();
end $$;

-- Mọi loại mã dùng chung một bộ đếm: tối đa 5 lần thử mỗi giờ cho một người, tính cả lần đúng.
create or replace function app.pk_dem_thu(p_user uuid) returns boolean
language plpgsql set search_path = ''
as $$
begin
  delete from public.passkey_thu where user_id = p_user and luc <= now() - interval '1 hour';
  if (select count(*) from public.passkey_thu where user_id = p_user) >= 5 then return false; end if;
  insert into public.passkey_thu (user_id) values (p_user);
  return true;
end $$;

create or replace function app.pk_dung_ma(p_user uuid, p_phien text, p_bam text) returns jsonb
language plpgsql set search_path = ''
as $$
begin
  perform app.pk_khoa_nguoi(p_user);
  if not app.pk_dem_thu(p_user) then return app.pk_loi('pk_thu_qua_nhieu'); end if;
  update public.passkey_ma_du_phong set dung_luc = now()
   where user_id = p_user and ma_bam = decode(p_bam, 'hex') and dung_luc is null;
  if not found then return app.pk_loi('pk_ma_sai'); end if;
  perform app.pk_ghi_bang_chung(p_user, p_phien);
  perform app.pk_bao(p_user, 'passkey_ma');
  return app.pk_ok();
end $$;

-- Nhập mã đăng ký: mã gắn với phiên này và còn 30 phút để thêm passkey. Không mở thêm quyền nào khác.
create or replace function app.pk_dung_ma_dang_ky(p_user uuid, p_phien text, p_bam text) returns jsonb
language plpgsql set search_path = ''
as $$
begin
  perform app.pk_khoa_nguoi(p_user);
  if not app.pk_dem_thu(p_user) then return app.pk_loi('pk_thu_qua_nhieu'); end if;
  update public.passkey_ma_dang_ky set phien = decode(p_phien, 'hex'), het_luc = least(het_luc, now() + interval '30 minutes')
   where user_id = p_user and ma_bam = decode(p_bam, 'hex') and phien is null and het_luc > now();
  if not found then return app.pk_loi('pk_ma_dang_ky_sai'); end if;
  return app.pk_ok();
end $$;

-- Quản trị đang hoạt động của trường, phiên đã xác nhận bằng passkey. Trả mã lỗi, null là được.
create or replace function app.pk_kiem_quan_tri(p_user uuid, p_phien text, p_org uuid) returns text
language sql stable set search_path = ''
as $$
  select case
    when not exists (select 1 from public.membership m where m.org_id = p_org and m.user_id = p_user
                        and m.role = 'school_admin' and m.status = 'active') then 'khong_du_quyen'
    when not app.pk_da_xac_nhan(p_user, p_phien) then 'pk_can_xac_nhan' end
$$;

-- Trang của quản trị: công tắc và cán bộ của trường. Không trả khoá, tên khoá hay mã.
create or replace function app.pk_doc_truong(p_user uuid, p_phien text, p_org uuid) returns jsonb
language plpgsql stable set search_path = ''
as $$
declare
  v_loi text := app.pk_kiem_quan_tri(p_user, p_phien, p_org);
begin
  if v_loi is not null then return app.pk_loi(v_loi); end if;
  return app.pk_ok(jsonb_build_object(
    'bat', coalesce((select t.bat from public.passkey_truong t where t.org_id = p_org), false),
    'pham_vi', coalesce((select t.pham_vi from public.passkey_truong t where t.org_id = p_org), 'quan_tri'),
    'nguoi', (select coalesce(jsonb_agg(jsonb_build_object('id', x.user_id, 'ten', u.name, 'email', u.email, 'quan_tri', x.qt,
                       'toi', x.user_id = p_user, 'so_khoa', (select count(*) from public.passkey k where k.user_id = x.user_id),
                       'ma_het_luc', (select d.het_luc from public.passkey_ma_dang_ky d where d.user_id = x.user_id
                                         and d.org_id = p_org and d.phien is null and d.het_luc > now()))
                       order by x.qt desc, lower(u.name), u.email), '[]'::jsonb)
                from (select m.user_id, bool_or(m.role = 'school_admin') as qt from public.membership m
                       where m.org_id = p_org and m.status = 'active' and m.role in ('school_admin', 'club_staff', 'homeroom')
                       group by m.user_id) x
                join neon_auth."user" u on u.id = x.user_id)));
end $$;

-- Bỏ mọi thứ của bước hai: khoá, mã khôi phục, phiên đã xác nhận, lời thách.
create or replace function app.pk_xoa_het(p_nguoi uuid) returns void
language sql set search_path = ''
as $$
  delete from public.passkey where user_id = p_nguoi;
  delete from public.passkey_ma_du_phong where user_id = p_nguoi;
  delete from public.passkey_bang_chung where user_id = p_nguoi;
  delete from public.passkey_thach where user_id = p_nguoi;
$$;

-- Cấp mã đăng ký (24 giờ) cho một cán bộ của trường chưa có passkey; `p_dat_lai` thì bỏ passkey cũ trước rồi cấp mã.
-- Người còn là quản trị nền tảng, hoặc là cán bộ của một trường KHÁC đã bật bước hai, thì một trường không tự đặt lại được:
-- người vận hành làm (pk_van_hanh_dat_lai).
create or replace function app.pk_cap_ma(p_user uuid, p_phien text, p_org uuid, p_nguoi uuid, p_bam text, p_dat_lai boolean)
returns jsonb
language plpgsql set search_path = ''
as $$
declare
  v_loi text := app.pk_kiem_quan_tri(p_user, p_phien, p_org);
  v_co boolean;
begin
  if v_loi is not null then return app.pk_loi(v_loi); end if;
  if p_nguoi = p_user then return app.pk_loi('pk_khong_tu_cap'); end if;
  perform app.pk_khoa_nguoi(p_nguoi);
  if not exists (select 1 from public.membership m where m.org_id = p_org and m.user_id = p_nguoi and m.status = 'active'
                    and m.role in ('school_admin', 'club_staff', 'homeroom')) then
    return app.pk_loi('pk_khong_phai_can_bo');
  end if;
  if exists (select 1 from public.platform_admin a where a.user_id = p_nguoi)
     or exists (select 1 from public.membership m join public.passkey_truong t on t.org_id = m.org_id and t.bat
                 where m.user_id = p_nguoi and m.org_id <> p_org and m.status = 'active'
                   and m.role in ('school_admin', 'club_staff', 'homeroom')) then
    return app.pk_loi('pk_ngoai_truong');
  end if;
  v_co := exists (select 1 from public.passkey k where k.user_id = p_nguoi);
  if v_co and not p_dat_lai then return app.pk_loi('pk_nguoi_da_co_khoa'); end if;
  if v_co then perform app.pk_xoa_het(p_nguoi); end if;
  insert into public.passkey_ma_dang_ky (user_id, org_id, ma_bam, het_luc, tao_boi)
  values (p_nguoi, p_org, decode(p_bam, 'hex'), now() + interval '24 hours', p_user)
  on conflict (user_id) do update set org_id = excluded.org_id, ma_bam = excluded.ma_bam, het_luc = excluded.het_luc,
    phien = null, tao_luc = now(), tao_boi = excluded.tao_boi;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id)
  values (p_org, p_user, case when v_co then 'dat_lai_passkey' else 'cap_ma_passkey' end, 'user', p_nguoi);
  perform app.pk_bao(p_nguoi, case when v_co then 'passkey_dat_lai' else 'passkey_ma_dang_ky' end, p_org);
  return app.pk_ok();
end $$;

drop function if exists app.pk_bat_truong(uuid, text, uuid, boolean);
create or replace function app.pk_bat_truong(p_user uuid, p_phien text, p_org uuid, p_bat boolean, p_pham_vi text default 'can_bo')
returns jsonb
language plpgsql set search_path = ''
as $$
declare
  v_loi text;
  v_n integer;
begin
  perform app.pk_khoa_nguoi(p_user);
  v_loi := app.pk_kiem_quan_tri(p_user, p_phien, p_org);
  if v_loi is not null then return app.pk_loi(v_loi); end if;
  if p_pham_vi is null or p_pham_vi not in ('quan_tri', 'can_bo') then return app.pk_loi('du_lieu_sai'); end if;
  if p_bat then
    select count(*) into v_n from public.passkey where user_id = p_user;
    if v_n < 2 and not (v_n = 1 and exists (select 1 from public.passkey_ma_du_phong d
                                             where d.user_id = p_user and d.dung_luc is null)) then
      return app.pk_loi('pk_can_du_phong');
    end if;
  end if;
  insert into public.passkey_truong (org_id, bat, pham_vi, doi_boi) values (p_org, p_bat, p_pham_vi, p_user)
  on conflict (org_id) do update set bat = excluded.bat, pham_vi = excluded.pham_vi, doi_boi = excluded.doi_boi, doi_luc = now();
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after)
  values (p_org, p_user, case when p_bat then 'bat_buoc_hai' else 'tat_buoc_hai' end, 'organization', p_org,
          case when p_bat then jsonb_build_object('pham_vi', p_pham_vi) end);
  return app.pk_ok();
end $$;

-- NGƯỜI VẬN HÀNH, chạy trên SQL Editor của Neon sau khi đã xác minh người đó (docs/huong_dan/PASSKEY_VAN_HANH.md):
--   select app.pk_van_hanh_dat_lai('email-cua-can-bo');
-- Dùng khi trường chỉ có một quản trị và người đó mất mọi passkey lẫn mã. Trả mã đăng ký 24 giờ, chỉ hiện một lần.
create or replace function app.pk_van_hanh_dat_lai(p_email text) returns text
language plpgsql set search_path = ''
as $$
declare
  v_nguoi uuid;
  v_org uuid;
  v_ma text := upper(left(encode(sha256(convert_to(gen_random_uuid()::text || gen_random_uuid()::text, 'UTF8')), 'hex'), 16));
begin
  select u.id into strict v_nguoi from neon_auth."user" u where lower(u.email) = lower(trim(p_email));
  perform app.pk_khoa_nguoi(v_nguoi);
  select m.org_id into v_org from public.membership m where m.user_id = v_nguoi and m.status = 'active'
     and m.role in ('school_admin', 'club_staff', 'homeroom') order by m.role = 'school_admin' desc, m.created_at limit 1;
  if not app.pk_la_can_bo(v_nguoi) then raise exception 'khong_phai_can_bo'; end if;
  perform app.pk_xoa_het(v_nguoi);
  insert into public.passkey_ma_dang_ky (user_id, org_id, ma_bam, het_luc)
  values (v_nguoi, v_org, sha256(convert_to(v_nguoi::text || ':' || v_ma, 'UTF8')), now() + interval '24 hours')
  on conflict (user_id) do update set org_id = excluded.org_id, ma_bam = excluded.ma_bam, het_luc = excluded.het_luc,
    phien = null, tao_luc = now(), tao_boi = null;
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id)
  select distinct m.org_id, null::uuid, 'dat_lai_passkey', 'user', v_nguoi from public.membership m
   where m.user_id = v_nguoi and m.status = 'active' and m.role in ('school_admin', 'club_staff', 'homeroom');
  perform app.pk_bao(v_nguoi, 'passkey_dat_lai', v_org);
  return regexp_replace(v_ma, '(.{4})(.{4})(.{4})(.{4})', '\1-\2-\3-\4');
end $$;

-- Thư báo thay đổi passkey: cùng cách với av1_thu_cap_lai_ma (hạn mức chung mỗi ngày, riêng loại này tối đa 30).
create or replace function public.pk1_thu_passkey(p_toi_da integer) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_ngay date := (now() at time zone 'utc')::date;
  v_tran integer := least(greatest(coalesce(p_toi_da, 0), 0), 100);
  v_loai constant text[] := array['passkey_them', 'passkey_go', 'passkey_ma', 'passkey_ma_dang_ky', 'passkey_dat_lai'];
  v_da integer; v_muc jsonb; v_n integer;
begin
  if app.chi_doc_dang_bat() then
    return '[]'::jsonb;
  end if;
  insert into public.email_quota (day, sent) values (v_ngay, 0) on conflict (day) do nothing;
  select q.sent into v_da from public.email_quota q where q.day = v_ngay for update;
  with chon as (
    select n.id from public.notification n join neon_auth."user" u on u.id = n.user_id
     where n.kind = any (v_loai) and n.emailed_at is null and n.created_at > now() - interval '2 days'
       and u."emailVerified" and u.email not like '%@ma.clubmatch.invalid'
     order by n.created_at
     limit least(greatest(v_tran - v_da, 0), greatest(30 - (select count(*) from public.notification d
             where d.kind = any (v_loai) and d.emailed_at >= v_ngay::timestamp at time zone 'utc'), 0))
     for update of n skip locked
  ), danh_dau as (
    update public.notification n set emailed_at = now() from chon where n.id = chon.id returning n.id, n.user_id, n.kind
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'kind', d.kind, 'email', u.email, 'ten', null, 'term_name', null,
           'closes_at', null, 'org_slug', null, 'org_name', null)), '[]'::jsonb), count(*)
    into v_muc, v_n
    from danh_dau d join neon_auth."user" u on u.id = d.user_id;
  update public.email_quota set sent = sent + v_n where day = v_ngay;
  return v_muc;
end $$;
revoke all on function public.pk1_thu_passkey(integer) from public, anonymous, authenticated;
grant execute on function public.pk1_thu_passkey(integer) to service_role;

do $$
declare f text;
begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'app' and p.proname like 'pk\_%' loop
    execute format('revoke all on function %s from public, anonymous, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;
-- Chỉ chủ CSDL (SQL Editor) chạy được; máy chủ web thì không.
revoke all on function app.pk_van_hanh_dat_lai(text) from service_role;
