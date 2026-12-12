# Bàn giao: claude/d6-diem-danh (D6)

- Xong: điểm danh từng buổi (giáo viên CLB và admin, cùng một giao diện), lịch sử 6 buổi, trả chỗ khi vắng không phép từ 2 trong 3 buổi gần nhất của em (người bấm xác nhận, không tự động), mời người chờ qua C6; học sinh xem điểm danh của mình và được báo khi bị ghi vắng.
- "3 buổi gần nhất" tính theo các buổi em có điểm danh (em vào giữa kỳ thì không bị tính buổi trước đó).
- Cổng giáo viên `/t/[org]` chưa có nút tới điểm danh (tệp đó do PR giao diện sửa); lối vào hiện là trang danh sách C5.
- Nhánh xếp chồng trên C6 (#89). Sau merge: chạy migration trên nhánh chính Neon.
