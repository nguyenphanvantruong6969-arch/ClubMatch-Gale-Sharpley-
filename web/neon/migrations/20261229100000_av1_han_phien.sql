-- AV1 (ASVS 7.3.1, 7.3.2): xoá phiên đăng nhập quá tuổi tối đa hoặc bỏ không quá lâu. Con số do máy chủ truyền vào
-- (một hằng ở web/src/lib/auth/han_phien.ts). Chỉ việc chạy theo lịch (service_role) gọi được. Token đã cấp còn hiệu lực
-- tới khi hết hạn (khoảng 15 phút). Chạy lại được (mốc dời về lần chạy sau cùng).
--
-- Không kết thúc hàng loạt: phiên có trước khi migration chạy được tính tuổi từ lúc chạy (v_moc).
-- Không đăng xuất người đang dùng: chỉ coi là bỏ không khi cả cột cập nhật lẫn hạn do dịch vụ gia hạn đều đã cũ.
do $do$
declare
  v_moc timestamptz := now();
begin
  execute format($f$
    create or replace function public.av1_don_phien(p_toi_da integer, p_khong_dung integer) returns integer
    language plpgsql security definer set search_path = ''
    as $ham$
    declare
      v integer;
    begin
      if p_toi_da is null or p_khong_dung is null or p_toi_da < 1 or p_khong_dung < 1 then
        raise exception 'av1_han_phien';
      end if;
      delete from neon_auth.session
       where greatest("createdAt", %L::timestamptz) < now() - make_interval(days => p_toi_da)
          or greatest("updatedAt", "expiresAt" - make_interval(days => p_khong_dung))
             < now() - make_interval(days => p_khong_dung);
      get diagnostics v = row_count;
      return v;
    end;
    $ham$
  $f$, v_moc);
end;
$do$;

revoke all on function public.av1_don_phien(integer, integer) from public, anonymous, authenticated;
grant execute on function public.av1_don_phien(integer, integer) to service_role;
