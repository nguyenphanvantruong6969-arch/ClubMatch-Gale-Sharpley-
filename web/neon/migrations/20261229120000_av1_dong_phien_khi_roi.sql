-- AV1 (ASVS 7.4.2): khi một người không còn là thành viên đang hoạt động ở trường nào (bị cho rời, bị ẩn danh, bị xoá
-- dòng cuối) thì xoá mọi phiên đăng nhập của họ. Quyền dữ liệu đã mất ngay nhờ RLS; đây là đóng cả phiên. Token đã cấp
-- còn hiệu lực tới khi hết hạn (khoảng 15 phút). Quản trị nền tảng được giữ phiên. Còn trường khác thì giữ phiên.
-- Trigger hoãn tới lúc chốt giao dịch: đổi vai bằng xoá rồi thêm không đăng xuất ai. Chạy lại được.
-- Lỗi khi xoá phiên chỉ thành cảnh báo: việc rời trường không bao giờ bị huỷ vì nó.
create or replace function app.av1_dong_phien_khi_roi() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.membership m where m.user_id = old.user_id and m.status = 'active')
     and not exists (select 1 from public.platform_admin p where p.user_id = old.user_id) then
    begin
      delete from neon_auth.session where "userId" = old.user_id;
    exception when others then
      -- Không đóng được phiên thì vẫn cho rời trường (quyền dữ liệu đã mất nhờ RLS); chỉ ghi cảnh báo.
      raise warning 'av1_dong_phien_khi_roi: % %', sqlstate, sqlerrm;
    end;
  end if;
  return null;
end $$;
revoke all on function app.av1_dong_phien_khi_roi() from public;

drop trigger if exists av1_dong_phien_doi on public.membership;
create constraint trigger av1_dong_phien_doi after update of status on public.membership
  deferrable initially deferred for each row
  when (old.status = 'active' and new.status = 'left')
  execute function app.av1_dong_phien_khi_roi();

drop trigger if exists av1_dong_phien_xoa on public.membership;
create constraint trigger av1_dong_phien_xoa after delete on public.membership
  deferrable initially deferred for each row
  when (old.status = 'active')
  execute function app.av1_dong_phien_khi_roi();
