# Kiểm kê nhật ký (ASVS 16.1.1, 16.2.3)

Mô tả hệ thống ngày 26/12/2026.

| Tầng | Ghi gì | Dạng | Lưu ở | Ai đọc | Giữ bao lâu | Dùng để |
|---|---|---|---|---|---|---|
| Ứng dụng (`audit_log`) | thao tác quản trị và thao tác đổi dữ liệu quan trọng: ai, làm gì, trên đâu, giá trị trước và sau, lúc nào (UTC) | dòng Postgres, nối chuỗi băm, chỉ thêm | Neon | quản trị trường (trường mình), PA mở khoá | chưa đặt hạn (giữ) | đối chất, điều tra |
| Dọn dữ liệu (`lan_don_du_lieu`) | số dòng đã xoá mỗi lần | dòng Postgres, chỉ thêm | Neon | PA | giữ | kiểm việc dọn |
| Đếm lần thử (`lan_thu_*`) | số lần sai theo IP băm hoặc tài khoản | dòng Postgres | Neon | không ai qua ứng dụng | 1 ngày (khi bật dọn) | chặn dò |
| Máy chủ Next và hàm Python | tên lỗi, chỉ thị CSP bị vi phạm; không thông điệp lỗi, không dữ liệu người | văn bản | log của Vercel | chủ dự án | theo gói Vercel (ngắn) | gỡ lỗi |
| Lỗi máy chủ Next, cron | tên lỗi, ngăn xếp, đường dẫn không chuỗi truy vấn | sự kiện PostHog | PostHog | chủ dự án | theo cài đặt dự án PostHog | cảnh báo lỗi |
| Lỗi trình duyệt | loại lỗi và ngăn xếp (người không từ chối đo lường) | sự kiện PostHog | PostHog | chủ dự án | như trên | gỡ lỗi |
| Neon Auth, Neon, Vercel | đăng nhập, truy vấn, yêu cầu HTTP theo mặc định của họ | của nhà cung cấp | của họ | chủ dự án qua bảng điều khiển | theo gói | điều tra |
| CI, sao lưu | kết quả chạy, không dữ liệu người | log GitHub Actions | GitHub (công khai) | mọi người | 90 ngày | kiểm bản dựng |

Ứng dụng không gửi nhật ký đến nơi nào ngoài bảng này.

Còn thiếu: chưa ghi lần đăng nhập thành công và thất bại, lần bị từ chối quyền (16.3.1, 16.3.2); chưa chuyển nhật ký sang hệ thống riêng để cảnh báo (16.4.3).
