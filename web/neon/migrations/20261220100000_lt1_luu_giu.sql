-- LT1: luu giu du lieu co thoi han (data retention). Du lieu tam het han thi xoa theo lich, co dem thu truoc.
-- Hoc cach cong ty lon lam (Anthropic cong bo: du lieu da xoa duoc xoa khoi he thong trong 30 ngay; moi loai du lieu
-- co thoi han giu ro rang). O day chi ap dung cho du lieu TAM, khong dung du lieu hoc tap, ket qua xep hay audit_log.
--
-- Bang thoi han (doi o day = doi chinh sach; docs/kien_truc_10x/06_LUU_TRU_DU_LIEU.md giai thich):
--   lan_thu_that_bai    khoi dem sai ma cu hon 1 ngay (chi dung de chan do ma trong 60 phut)
--   invite              het han tu 30 ngay truoc, hoac da dung het luot va tao tu 30 ngay truoc
--   parent_link_code    het han tu 30 ngay truoc
--   notification        da doc va cu hon 180 ngay; moi thong bao cu hon 365 ngay
--   email_quota         ngay cu hon 90 ngay
--   school_application  bi tu choi / huy, xu ly xong tu 180 ngay truoc (co ten, chuc vu nguoi nop)
--
-- public.don_du_lieu_het_han(p_chi_dem default true): chi vai may chu (service_role). Mac dinh CHI DEM, khong xoa.
-- p_chi_dem=false: xoa trong MOT giao dich, ghi mot dong vao lan_don_du_lieu (chi them). Che do chi doc (A6) dang bat thi
-- tu choi, khong xoa gi. Cron chi goi che do xoa khi bien moi truong DON_DU_LIEU=1 (mac dinh: hanh vi cu, khong xoa).
-- Tra {ok, data, errors}.

create table if not exists public.lan_don_du_lieu (
  id      bigint generated always as identity primary key,
  chay_luc timestamptz not null default clock_timestamp(),
  so_dong jsonb not null check (jsonb_typeof(so_dong) = 'object')
);
alter table public.lan_don_du_lieu enable row level security;
drop policy if exists lan_don_du_lieu_select on public.lan_don_du_lieu;
create policy lan_don_du_lieu_select on public.lan_don_du_lieu for select to authenticated
  using ((select public.is_platform_admin()));
revoke all on public.lan_don_du_lieu from public, anonymous, authenticated;
grant select on public.lan_don_du_lieu to authenticated;
grant all on public.lan_don_du_lieu to service_role;
select app.gan_chan_chi_doc('public.lan_don_du_lieu');

create or replace function app.lan_don_chi_them() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'lan_don_du_lieu is append-only' using errcode = '42501';
end $$;
drop trigger if exists lan_don_chi_them on public.lan_don_du_lieu;
create trigger lan_don_chi_them before update or delete on public.lan_don_du_lieu
  for each row execute function app.lan_don_chi_them();
drop trigger if exists lan_don_chi_them_cat on public.lan_don_du_lieu;
create trigger lan_don_chi_them_cat before truncate on public.lan_don_du_lieu
  for each statement execute function app.lan_don_chi_them();

create or replace function public.don_du_lieu_het_han(p_chi_dem boolean default true)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_bay_gio timestamptz := clock_timestamp();
  n_thu integer; n_moi integer; n_ph integer; n_tb integer; n_quota integer; n_don integer;
  v_so jsonb;
begin
  if not p_chi_dem and app.chi_doc_dang_bat() then
    return jsonb_build_object('ok', false, 'data', null,
                              'errors', jsonb_build_array(jsonb_build_object('code', 'chi_doc_dang_bat', 'params', '{}'::jsonb)));
  end if;

  if p_chi_dem then
    select count(*) into n_thu from public.lan_thu_that_bai where window_start < v_bay_gio - interval '1 day';
    select count(*) into n_moi from public.invite
      where expires_at < v_bay_gio - interval '30 days' or (used >= max_uses and created_at < v_bay_gio - interval '30 days');
    select count(*) into n_ph from public.parent_link_code where het_han < v_bay_gio - interval '30 days';
    select count(*) into n_tb from public.notification
      where (read_at is not null and created_at < v_bay_gio - interval '180 days') or created_at < v_bay_gio - interval '365 days';
    select count(*) into n_quota from public.email_quota where day < (v_bay_gio - interval '90 days')::date;
    select count(*) into n_don from public.school_application
      where trang_thai in ('tu_choi', 'huy') and coalesce(reviewed_at, created_at) < v_bay_gio - interval '180 days';
  else
    delete from public.lan_thu_that_bai where window_start < v_bay_gio - interval '1 day';
    get diagnostics n_thu = row_count;
    delete from public.invite
      where expires_at < v_bay_gio - interval '30 days' or (used >= max_uses and created_at < v_bay_gio - interval '30 days');
    get diagnostics n_moi = row_count;
    delete from public.parent_link_code where het_han < v_bay_gio - interval '30 days';
    get diagnostics n_ph = row_count;
    delete from public.notification
      where (read_at is not null and created_at < v_bay_gio - interval '180 days') or created_at < v_bay_gio - interval '365 days';
    get diagnostics n_tb = row_count;
    delete from public.email_quota where day < (v_bay_gio - interval '90 days')::date;
    get diagnostics n_quota = row_count;
    delete from public.school_application
      where trang_thai in ('tu_choi', 'huy') and coalesce(reviewed_at, created_at) < v_bay_gio - interval '180 days';
    get diagnostics n_don = row_count;
  end if;

  v_so := jsonb_build_object('lan_thu_that_bai', n_thu, 'invite', n_moi, 'parent_link_code', n_ph,
                             'notification', n_tb, 'email_quota', n_quota, 'school_application', n_don);
  if not p_chi_dem then
    insert into public.lan_don_du_lieu (so_dong) values (v_so);
  end if;
  return jsonb_build_object('ok', true, 'data', jsonb_build_object('chi_dem', p_chi_dem, 'so_dong', v_so), 'errors', '[]'::jsonb);
end $$;
revoke all on function public.don_du_lieu_het_han(boolean) from public, anonymous, authenticated;
grant execute on function public.don_du_lieu_het_han(boolean) to service_role;
