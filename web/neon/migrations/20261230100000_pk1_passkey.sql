-- PK1 lô 1: passkey làm bước hai cho cán bộ. Lô này CHƯA chặn gì: app.uid() không đổi.
--  * passkey                khoá công khai (một người nhiều khoá); người dùng chỉ đọc danh sách của mình.
--  * passkey_thach          lời thách dùng một lần, gắn với người dùng và phiên.
--  * passkey_bang_chung     phiên đã qua bước hai: CSDL chỉ giữ SHA-256 của bằng chứng, có hạn.
--  * passkey_ma_du_phong    mã khôi phục dùng một lần (chỉ lưu băm).
--  * passkey_thu            đếm lần thử mã khôi phục.
-- Mọi lần ghi đi qua hàm app.pk_* và chỉ service_role gọi được; máy chủ web đã kiểm phiên trước khi gọi.
-- Tham số `p_phien` là SHA-256 (hex, 64 ký tự) của bằng chứng ứng với phiên hiện tại.

create table if not exists public.passkey (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references neon_auth."user" (id) on delete cascade,
  credential_id text not null unique check (credential_id ~ '^[A-Za-z0-9_-]+$' and char_length(credential_id) between 16 and 1400),
  public_key    text not null check (public_key ~ '^[A-Za-z0-9_-]+$' and char_length(public_key) <= 4000),
  counter       bigint not null default 0 check (counter >= 0),
  loai          text not null check (loai in ('thiet_bi', 'dong_bo')),
  transports    text[] not null default '{}'
                check (cardinality(transports) <= 7 and transports <@ array['ble', 'cable', 'hybrid', 'internal', 'nfc', 'smart-card', 'usb']),
  ten           text not null check (char_length(ten) between 1 and 60),
  tao_luc       timestamptz not null default now(),
  dung_luc      timestamptz
);
create index if not exists passkey_nguoi on public.passkey (user_id);

create table if not exists public.passkey_thach (
  id      uuid primary key default gen_random_uuid(),
  user_id uuid not null references neon_auth."user" (id) on delete cascade,
  phien   bytea not null check (octet_length(phien) = 32),
  loai    text not null check (loai in ('dang_ky', 'xac_nhan')),
  thach   text not null check (char_length(thach) between 22 and 200),
  het_luc timestamptz not null
);
create index if not exists passkey_thach_nguoi on public.passkey_thach (user_id);

create table if not exists public.passkey_bang_chung (
  ban_bam bytea primary key check (octet_length(ban_bam) = 32),
  -- SHA-256 của token phiên, chỉ để bỏ bản ghi khi phiên bị đóng từ trang phiên đăng nhập.
  token_bam bytea check (octet_length(token_bam) = 32),
  user_id uuid not null references neon_auth."user" (id) on delete cascade,
  het_luc timestamptz not null,
  tao_luc timestamptz not null default now()
);
create index if not exists passkey_bang_chung_nguoi on public.passkey_bang_chung (user_id);

create table if not exists public.passkey_ma_du_phong (
  user_id  uuid not null references neon_auth."user" (id) on delete cascade,
  ma_bam   bytea not null check (octet_length(ma_bam) = 32),
  tao_luc  timestamptz not null default now(),
  dung_luc timestamptz,
  primary key (user_id, ma_bam)
);

create table if not exists public.passkey_thu (
  id      bigint generated always as identity primary key,
  user_id uuid not null references neon_auth."user" (id) on delete cascade,
  luc     timestamptz not null default now()
);
create index if not exists passkey_thu_nguoi on public.passkey_thu (user_id, luc);

alter table public.passkey enable row level security;
alter table public.passkey_thach enable row level security;
alter table public.passkey_bang_chung enable row level security;
alter table public.passkey_ma_du_phong enable row level security;
alter table public.passkey_thu enable row level security;
revoke all on public.passkey, public.passkey_thach, public.passkey_bang_chung, public.passkey_ma_du_phong, public.passkey_thu
  from public, anonymous, authenticated;
grant all on public.passkey, public.passkey_thach, public.passkey_bang_chung, public.passkey_ma_du_phong, public.passkey_thu
  to service_role;

-- Chế độ chỉ đọc (A6) chỉ chặn lượt gọi mang token; máy chủ ghi bằng vai dịch vụ nên bước hai vẫn dùng được.
select app.gan_chan_chi_doc('public.passkey');
select app.gan_chan_chi_doc('public.passkey_thach');
select app.gan_chan_chi_doc('public.passkey_bang_chung');
select app.gan_chan_chi_doc('public.passkey_ma_du_phong');
select app.gan_chan_chi_doc('public.passkey_thu');

drop policy if exists passkey_select on public.passkey;
create policy passkey_select on public.passkey for select to authenticated using (user_id = app.uid());
grant select (id, user_id, ten, loai, tao_luc, dung_luc) on public.passkey to authenticated;

-- Hạn của bằng chứng (một hằng).
create or replace function app.pk_han() returns interval
language sql immutable set search_path = '' as $$ select interval '8 hours' $$;

create or replace function app.pk_loi(p_code text) returns jsonb
language sql immutable set search_path = ''
as $$ select jsonb_build_object('ok', false, 'data', null, 'errors', jsonb_build_array(jsonb_build_object('code', p_code, 'params', '{}'::jsonb))) $$;

create or replace function app.pk_ok(p_data jsonb default 'null'::jsonb) returns jsonb
language sql immutable set search_path = ''
as $$ select jsonb_build_object('ok', true, 'data', p_data, 'errors', '[]'::jsonb) $$;

-- Mỗi người một hàng đợi: đếm rồi ghi không bị hai yêu cầu cùng lúc vượt giới hạn.
create or replace function app.pk_khoa_nguoi(p_user uuid) returns void
language sql set search_path = ''
as $$ select pg_advisory_xact_lock(hashtextextended('pk:' || p_user::text, 0)) $$;

create or replace function app.pk_da_xac_nhan(p_user uuid, p_phien text) returns boolean
language sql stable set search_path = ''
as $$
  select exists (select 1 from public.passkey_bang_chung b
                  where b.ban_bam = decode(p_phien, 'hex') and b.user_id = p_user and b.het_luc > now())
$$;

create or replace function app.pk_ghi_bang_chung(p_user uuid, p_phien text) returns void
language sql set search_path = ''
as $$
  delete from public.passkey_bang_chung where user_id = p_user and het_luc <= now();
  insert into public.passkey_bang_chung (ban_bam, user_id, het_luc)
  values (decode(p_phien, 'hex'), p_user, now() + app.pk_han())
  on conflict (ban_bam) do update set user_id = excluded.user_id, het_luc = excluded.het_luc, tao_luc = now();
$$;

create or replace function app.pk_la_can_bo(p_user uuid) returns boolean
language sql stable set search_path = ''
as $$
  select exists (select 1 from public.membership m where m.user_id = p_user and m.status = 'active'
                   and m.role in ('school_admin', 'club_staff', 'homeroom'))
      or exists (select 1 from public.platform_admin a where a.user_id = p_user)
$$;

create or replace function app.pk_trang_thai(p_user uuid, p_phien text) returns jsonb
language sql stable set search_path = ''
as $$
  select app.pk_ok(jsonb_build_object(
    'can_bo', app.pk_la_can_bo(p_user),
    'da_xac_nhan', app.pk_da_xac_nhan(p_user, p_phien),
    'so_ma_con', (select count(*) from public.passkey_ma_du_phong d where d.user_id = p_user and d.dung_luc is null),
    'khoa', coalesce((select jsonb_agg(jsonb_build_object('id', k.id, 'ten', k.ten, 'loai', k.loai, 'tao_luc', k.tao_luc,
                        'dung_luc', k.dung_luc, 'credential_id', k.credential_id, 'transports', to_jsonb(k.transports),
                        'public_key', k.public_key, 'counter', k.counter) order by k.tao_luc, k.id)
                      from public.passkey k where k.user_id = p_user), '[]'::jsonb)))
$$;

create or replace function app.pk_tao_thach(p_user uuid, p_phien text, p_loai text, p_thach text) returns jsonb
language plpgsql set search_path = ''
as $$
begin
  delete from public.passkey_thach
   where user_id = p_user and (het_luc <= now() or (phien = decode(p_phien, 'hex') and loai = p_loai));
  insert into public.passkey_thach (user_id, phien, loai, thach, het_luc)
  values (p_user, decode(p_phien, 'hex'), p_loai, p_thach, now() + interval '5 minutes');
  return app.pk_ok();
end $$;

-- Lấy lời thách và tiêu huỷ trong cùng một câu lệnh: chỉ một yêu cầu nhận được nó.
create or replace function app.pk_dung_thach(p_user uuid, p_phien text, p_loai text) returns jsonb
language sql set search_path = ''
as $$
  with d as (
    delete from public.passkey_thach
     where user_id = p_user and phien = decode(p_phien, 'hex') and loai = p_loai and het_luc > now()
    returning thach)
  select case when exists (select 1 from d) then app.pk_ok(to_jsonb((select thach from d limit 1))) else app.pk_loi('pk_het_han') end
$$;

-- Đã có khoá thì mọi thay đổi về khoá và mã cần phiên đã xác nhận: người mới qua lớp đăng nhập không tự cấp được lớp hai.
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
  if v_n >= 10 then return app.pk_loi('pk_qua_nhieu_khoa'); end if;
  insert into public.passkey (user_id, credential_id, public_key, counter, loai, transports, ten)
  values (p_user, p_credential_id, p_public_key, p_counter, p_loai,
          array(select distinct x from unnest(p_transports) x
                 where x in ('ble', 'cable', 'hybrid', 'internal', 'nfc', 'smart-card', 'usb')), p_ten)
  on conflict (credential_id) do nothing;
  if not found then return app.pk_loi('pk_khoa_da_co'); end if;
  perform app.pk_ghi_bang_chung(p_user, p_phien);
  return app.pk_ok();
end $$;

-- Sau khi máy chủ đã kiểm chữ ký. `p_counter_cu` chặn hai lượt cùng dùng một số đếm.
create or replace function app.pk_xac_nhan(p_user uuid, p_phien text, p_credential_id text, p_counter_cu bigint, p_counter bigint)
returns jsonb
language plpgsql set search_path = ''
as $$
begin
  update public.passkey set counter = p_counter, dung_luc = now()
   where user_id = p_user and credential_id = p_credential_id and counter = p_counter_cu;
  if not found then return app.pk_loi('pk_khong_xac_nhan_duoc'); end if;
  perform app.pk_ghi_bang_chung(p_user, p_phien);
  return app.pk_ok();
end $$;

create or replace function app.pk_doi_ten(p_user uuid, p_phien text, p_id uuid, p_ten text) returns jsonb
language plpgsql set search_path = ''
as $$
begin
  if not app.pk_da_xac_nhan(p_user, p_phien) then return app.pk_loi('pk_can_xac_nhan'); end if;
  update public.passkey set ten = p_ten where id = p_id and user_id = p_user;
  if not found then return app.pk_loi('pk_khong_tim_thay'); end if;
  return app.pk_ok();
end $$;

-- Gỡ một khoá: bằng chứng của các phiên khác và mọi mã khôi phục hết hiệu lực (người giữ khoá bị gỡ có thể đã lấy
-- chúng). Gỡ khoá cuối thì bỏ luôn bằng chứng của phiên này.
create or replace function app.pk_go_khoa(p_user uuid, p_phien text, p_id uuid) returns jsonb
language plpgsql set search_path = ''
as $$
begin
  perform app.pk_khoa_nguoi(p_user);
  if not app.pk_da_xac_nhan(p_user, p_phien) then return app.pk_loi('pk_can_xac_nhan'); end if;
  delete from public.passkey where id = p_id and user_id = p_user;
  if not found then return app.pk_loi('pk_khong_tim_thay'); end if;
  delete from public.passkey_bang_chung where user_id = p_user and ban_bam <> decode(p_phien, 'hex');
  delete from public.passkey_ma_du_phong where user_id = p_user;
  if not exists (select 1 from public.passkey where user_id = p_user) then
    delete from public.passkey_bang_chung where user_id = p_user;
  end if;
  return app.pk_ok();
end $$;

create or replace function app.pk_tao_ma(p_user uuid, p_phien text, p_bam text[]) returns jsonb
language plpgsql set search_path = ''
as $$
begin
  perform app.pk_khoa_nguoi(p_user);
  if not exists (select 1 from public.passkey where user_id = p_user) then return app.pk_loi('pk_chua_co_khoa'); end if;
  if not app.pk_da_xac_nhan(p_user, p_phien) then return app.pk_loi('pk_can_xac_nhan'); end if;
  delete from public.passkey_ma_du_phong where user_id = p_user;
  insert into public.passkey_ma_du_phong (user_id, ma_bam) select p_user, decode(x, 'hex') from unnest(p_bam) x;
  return app.pk_ok();
end $$;

-- Tối đa 5 lần thử mỗi giờ cho một người, tính cả lần đúng.
create or replace function app.pk_dung_ma(p_user uuid, p_phien text, p_bam text) returns jsonb
language plpgsql set search_path = ''
as $$
begin
  perform app.pk_khoa_nguoi(p_user);
  delete from public.passkey_thu where user_id = p_user and luc <= now() - interval '1 hour';
  if (select count(*) from public.passkey_thu where user_id = p_user) >= 5 then return app.pk_loi('pk_thu_qua_nhieu'); end if;
  insert into public.passkey_thu (user_id) values (p_user);
  update public.passkey_ma_du_phong set dung_luc = now()
   where user_id = p_user and ma_bam = decode(p_bam, 'hex') and dung_luc is null;
  if not found then return app.pk_loi('pk_ma_sai'); end if;
  perform app.pk_ghi_bang_chung(p_user, p_phien);
  return app.pk_ok();
end $$;

create or replace function app.pk_gan_phien(p_user uuid, p_phien text, p_token_bam text) returns jsonb
language plpgsql set search_path = ''
as $$
begin
  update public.passkey_bang_chung set token_bam = decode(p_token_bam, 'hex')
   where user_id = p_user and ban_bam = decode(p_phien, 'hex');
  return app.pk_ok();
end $$;

-- Phiên bị đóng từ trang phiên đăng nhập: đóng một phiên, hoặc mọi phiên trừ phiên đang dùng.
create or replace function app.pk_dong_phien(p_user uuid, p_token_bam text) returns jsonb
language plpgsql set search_path = ''
as $$
begin
  delete from public.passkey_bang_chung where user_id = p_user and token_bam = decode(p_token_bam, 'hex');
  return app.pk_ok();
end $$;

create or replace function app.pk_dong_phien_khac(p_user uuid, p_phien text) returns jsonb
language plpgsql set search_path = ''
as $$
begin
  delete from public.passkey_bang_chung where user_id = p_user and ban_bam <> decode(p_phien, 'hex');
  return app.pk_ok();
end $$;

-- Đăng xuất.
create or replace function app.pk_xoa_bang_chung(p_user uuid, p_phien text) returns jsonb
language plpgsql set search_path = ''
as $$
begin
  delete from public.passkey_bang_chung where user_id = p_user and ban_bam = decode(p_phien, 'hex');
  delete from public.passkey_thach where user_id = p_user and phien = decode(p_phien, 'hex');
  return app.pk_ok();
end $$;

do $$
declare f text;
begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'app' and p.proname like 'pk\_%' loop
    execute format('revoke all on function %s from public, anonymous, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;
