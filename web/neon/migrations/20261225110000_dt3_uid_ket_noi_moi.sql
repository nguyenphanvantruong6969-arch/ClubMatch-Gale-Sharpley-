-- DT3 (diễn tập học kỳ 2026-12-23): app.uid() đúng ngay ở lượt gọi ĐẦU của mỗi kết nối tới CSDL.
--
-- Đo trên Neon (pg_session_jwt 0.5.0): Data API kiểm chữ ký JWT rồi đặt `request.jwt.claims` đúng, nhưng hàm uid của Neon trả null ở lượt
-- đầu của mỗi kết nối mới (sau khi máy CSDL ngủ, hoặc khi đông người nên mở thêm kết nối). Người vừa đăng nhập bị coi như chưa đăng nhập.
-- Chỉ cần câu lệnh NHẮC tới hàm đó là claims của lượt ấy cũng đọc ra rỗng, nên không được giữ nó làm đường dự phòng.
-- Sửa: đọc thẳng `sub` mà Data API đã xác minh (dự phòng: `request.jwt.claim.sub`, kiểu PostgREST cũ, bộ test RLS dùng). Cùng nguồn tin
-- cậy, không nới quyền: qua Data API không ai chạy được SQL tuỳ ý để tự đặt claims. `sub` không phải uuid thì vẫn null (đóng kín).

create or replace function app.uid() returns uuid
language sql stable security definer set search_path = '' as $$
  select case when c.sub ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then c.sub::uuid end
    from (select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub',
                          nullif(current_setting('request.jwt.claim.sub', true), '')) as sub) c
$$;
revoke all on function app.uid() from public;
grant execute on function app.uid() to anonymous, authenticated, service_role;
