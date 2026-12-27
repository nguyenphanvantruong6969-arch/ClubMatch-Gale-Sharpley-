-- PK1 lô 2: bước hai được đòi ở CSDL, tại một chỗ là app.uid(). Công tắc theo trường và cho quản trị nền tảng, mặc định TẮT.
-- Khi không công tắc nào bật, app.uid() trả đúng như trước với mọi người.
--
-- TẮT KHẨN CẤP (người vận hành, chạy trên SQL Editor của Neon):
--   update public.passkey_truong set bat = false;            -- mọi trường
--   update public.app_setting set pk_bat_pa = false;         -- quản trị nền tảng

create table if not exists public.passkey_truong (
  org_id  uuid primary key references public.organization (id) on delete cascade,
  bat     boolean not null default false,
  doi_luc timestamptz not null default now(),
  doi_boi uuid references neon_auth."user" (id) on delete set null
);
-- Công tắc của cả nền tảng nằm ở dòng cài đặt duy nhất sẵn có (app_setting): người đăng nhập đọc được, không ai ghi qua API.
alter table public.app_setting add column if not exists pk_bat_pa boolean not null default false;

alter table public.passkey_truong enable row level security;
revoke all on public.passkey_truong from public, anonymous, authenticated;
grant all on public.passkey_truong to service_role;
select app.gan_chan_chi_doc('public.passkey_truong');

create or replace function app.can_buoc_hai(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.membership m join public.passkey_truong t on t.org_id = m.org_id and t.bat
                  where m.user_id = p_user and m.status = 'active' and m.role in ('school_admin', 'club_staff', 'homeroom'))
      or exists (select 1 from public.app_setting h, public.platform_admin a where h.pk_bat_pa and a.user_id = p_user)
$$;
revoke all on function app.can_buoc_hai(uuid) from public, anonymous, authenticated;
grant execute on function app.can_buoc_hai(uuid) to service_role;

-- app.uid() vẫn là chỗ DUY NHẤT đọc token. null giữ nguyên nghĩa "không có người" (máy chủ, khách). Người cần bước hai mà
-- lượt gọi không mang bằng chứng còn hạn của CHÍNH họ thì câu lệnh bị từ chối (PT403, can_buoc_hai): không nhánh
-- "uid is null" nào có thể coi họ là máy chủ. Bằng chứng nằm ở tiêu đề do máy chủ web gắn; CSDL chỉ giữ SHA-256 của nó.
create or replace function app.uid() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare
  v_sub text := coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub',
                         nullif(current_setting('request.jwt.claim.sub', true), ''));
  v_uid uuid;
begin
  if v_sub is null or v_sub !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return null;
  end if;
  v_uid := v_sub::uuid;
  if not app.can_buoc_hai(v_uid) then return v_uid; end if;
  if exists (select 1 from public.passkey_bang_chung b
              where b.user_id = v_uid and b.het_luc > now()
                and b.ban_bam = sha256(convert_to(
                      coalesce(nullif(current_setting('request.headers', true), '')::jsonb ->> 'x-cm-buoc-hai', ''), 'UTF8'))) then
    return v_uid;
  end if;
  raise exception 'can_buoc_hai' using errcode = 'PT403', hint = 'Xac nhan bang passkey roi goi lai.';
end $$;

create or replace function app.pk_trang_thai(p_user uuid, p_phien text) returns jsonb
language sql stable set search_path = ''
as $$
  select app.pk_ok(jsonb_build_object(
    'can_bo', app.pk_la_can_bo(p_user),
    'bat_buoc', app.can_buoc_hai(p_user),
    'da_xac_nhan', app.pk_da_xac_nhan(p_user, p_phien),
    'so_ma_con', (select count(*) from public.passkey_ma_du_phong d where d.user_id = p_user and d.dung_luc is null),
    'khoa', coalesce((select jsonb_agg(jsonb_build_object('id', k.id, 'ten', k.ten, 'loai', k.loai, 'tao_luc', k.tao_luc,
                        'dung_luc', k.dung_luc, 'credential_id', k.credential_id, 'transports', to_jsonb(k.transports),
                        'public_key', k.public_key, 'counter', k.counter) order by k.tao_luc, k.id)
                      from public.passkey k where k.user_id = p_user), '[]'::jsonb)))
$$;

-- Trường đã bật: chỉ qua lớp một thì không tự cấp được khoá đầu tiên (mã đăng ký của quản trị: lô 3).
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
  if v_n = 0 and app.can_buoc_hai(p_user) and not app.pk_da_xac_nhan(p_user, p_phien) then
    return app.pk_loi('pk_can_ma_dang_ky');
  end if;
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
  return app.pk_ok();
end $$;

-- Công tắc trường. Bật và tắt đều đòi phiên đã xác nhận; bật còn đòi người bật không thể tự khoá mình ngoài.
create or replace function app.pk_bat_truong(p_user uuid, p_phien text, p_org uuid, p_bat boolean) returns jsonb
language plpgsql set search_path = ''
as $$
declare
  v_n integer;
begin
  perform app.pk_khoa_nguoi(p_user);
  if not exists (select 1 from public.membership m where m.org_id = p_org and m.user_id = p_user
                    and m.role = 'school_admin' and m.status = 'active') then
    return app.pk_loi('khong_du_quyen');
  end if;
  if not app.pk_da_xac_nhan(p_user, p_phien) then return app.pk_loi('pk_can_xac_nhan'); end if;
  if p_bat then
    select count(*) into v_n from public.passkey where user_id = p_user;
    if v_n < 2 and not (v_n = 1 and exists (select 1 from public.passkey_ma_du_phong d
                                             where d.user_id = p_user and d.dung_luc is null)) then
      return app.pk_loi('pk_can_du_phong');
    end if;
  end if;
  insert into public.passkey_truong (org_id, bat, doi_boi) values (p_org, p_bat, p_user)
  on conflict (org_id) do update set bat = excluded.bat, doi_boi = excluded.doi_boi, doi_luc = now();
  insert into public.audit_log (org_id, actor_id, action, entity, entity_id)
  values (p_org, p_user, case when p_bat then 'bat_buoc_hai' else 'tat_buoc_hai' end, 'organization', p_org);
  return app.pk_ok();
end $$;

revoke all on function app.pk_bat_truong(uuid, text, uuid, boolean) from public, anonymous, authenticated;
grant execute on function app.pk_bat_truong(uuid, text, uuid, boolean) to service_role;
