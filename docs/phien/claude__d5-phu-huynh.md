# Bàn giao: claude/d5-phu-huynh (D5)

- Xong: học sinh tạo mã 8 ký tự (hạn 7 ngày, dùng một lần); phụ huynh đăng nhập, nhập mã, đánh dấu đồng ý; từ đó xem CLB từng buổi, nguyện vọng mấy và số buổi có mặt / vắng của con. Hai bên đều gỡ được.
- Văn bản đồng ý của phụ huynh là BẢN NHÁP (`phuHuynh.nhap.dongY`, `phuHuynh.nhap.dongYChiTiet`, phiên bản `draft-2026-12` trong bảng `consent`): cần Truong / cố vấn pháp lý duyệt rồi đổi phiên bản.
- Phụ huynh không đọc thẳng `allocation_result`; mọi dữ liệu đi qua `con_cua_toi()` (SECURITY DEFINER), không có câu lý do của động cơ (chỉ tiếng Việt và có thể cũ sau đổi chỗ).
- Học sinh thấy email của phụ huynh đã liên kết để nhận ra người lạ.
- Chưa có: thư báo cho phụ huynh khi công bố kết quả (thông báo B2 chỉ gửi học sinh). Có thể thêm sau.
- Nhánh xếp chồng trên D2 (#92). Sau merge: chạy migration trên nhánh chính Neon.
