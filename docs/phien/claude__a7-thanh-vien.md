# Bàn giao: claude/a7-thanh-vien (A7)

- Xong: nhập danh sách CSV (xem trước rồi ghi), mã mời có QR, tên miền email của trường, hàng chờ duyệt, trang tham gia, tự nhận theo danh sách khi đăng nhập.
- Tự vào thẳng chỉ khi email đã xác minh (`neon_auth.user."emailVerified"`): đăng nhập bằng mã email của Neon Auth đặt cờ này.
- Chưa làm: liên kết từ trang chủ admin tới "Thành viên" và "Thỏa thuận dữ liệu" (chờ PR giao diện #68 merge để tránh xung đột); xoá từng dòng danh sách trên giao diện.
- Nhánh tạo từ `claude/a5-dong-y`; merge sau A5 (#77). Sau merge: chạy migration trên nhánh chính Neon.
