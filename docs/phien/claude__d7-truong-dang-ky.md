# Bàn giao: claude/d7-truong-dang-ky (D7)

- Xong: thầy cô đăng nhập, gửi đơn đăng ký trường; platform admin duyệt (tạo trường active, người nộp thành school_admin) hoặc từ chối kèm lý do; thông báo cho cả hai phía.
- Trường mới vẫn phải ký thoả thuận dữ liệu (A5) trước khi dùng; luồng đó đã có sẵn ở trang admin trường.
- Chưa xác minh tự động trường có thật: platform admin tự kiểm qua ghi chú (trang web, số văn phòng). Không có Turnstile riêng cho form vì đã phải đăng nhập (đăng nhập có Turnstile) và có giới hạn 3 đơn / 30 ngày.
- Thư báo đơn mới cho platform admin đi qua thông báo B2 (thư nhắc khi chưa đọc), không có thư riêng.
- Nhánh xếp chồng trên D5 (#93). Sau merge: chạy migration trên nhánh chính Neon.
