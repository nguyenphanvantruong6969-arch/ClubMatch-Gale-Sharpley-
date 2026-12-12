# Bàn giao: claude/b2-thong-bao (B2)

- Xong: biên nhận khi nộp (trigger trên `registration`), nhắc hạn 48 giờ / 6 giờ (tạo lười khi người dùng mở cổng + cron), chuông ở đầu cổng, trang `/thong-bao`, route `GET /api/cron/thong-bao`, hàng đợi thư trong `email_quota`.
- Trong ứng dụng là kênh chính. Thư chỉ cho nhắc hạn, chỉ khi người dùng chưa mở thông báo trong ứng dụng; biên nhận không gửi thư (giữ hạn mức 300/ngày cho mã đăng nhập).
- Cần Truong đặt (chưa có): trên Vercel `BREVO_API_KEY`, `EMAIL_GUI_TU` (địa chỉ gửi đã xác minh trong Brevo), `CRON_SECRET` (chuỗi ngẫu nhiên ≥ 16 ký tự); tuỳ chọn `EMAIL_TEN_GUI`, `EMAIL_THONG_BAO_TOI_DA`. Trên GitHub: secret `CRON_SECRET` (cùng giá trị) và biến kho `THONG_BAO_BAT=1` để bật workflow mỗi giờ. Thiếu khoá Brevo thì route vẫn tạo nhắc trong ứng dụng.
- Vercel Authentication đang bảo vệ địa chỉ vercel.app: nếu workflow GitHub nhận 401/403 từ Vercel thì cần tên miền riêng hoặc bỏ bảo vệ cho bản production (cron của chính Vercel không bị ảnh hưởng).
- Nhánh xếp chồng trên B1 (#82); merge theo thứ tự A5 → A7 → A6 → B1 → B2. Sau merge: chạy migration trên nhánh chính Neon.
