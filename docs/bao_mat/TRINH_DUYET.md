# Trình duyệt: tính năng bảo mật cần có và tài nguyên ngoài (ASVS 3.1.1, 3.6.1)

Mô tả hệ thống ngày 26/12/2026.

## Trình duyệt phải hỗ trợ
| Cơ chế | Dùng để | Khi trình duyệt không hỗ trợ |
|---|---|---|
| HTTPS, TLS 1.2 trở lên | mọi kết nối | không vào được trang |
| HSTS | không quay về HTTP | vẫn được chuyển hướng sang HTTPS ở máy chủ |
| CSP mức 2 có nonce | chặn script lạ | trang vẫn chạy, mất lớp phòng thủ này |
| Cookie `Secure`, `HttpOnly`, `SameSite=Lax`, tiền tố `__Host-` (cookie của ứng dụng) và `__Secure-` (cookie phiên của Neon Auth) | giữ phiên | trình duyệt cũ bỏ qua thuộc tính lạ, mất lớp phòng thủ tương ứng |
| `X-Frame-Options`, `frame-ancestors` | chống nhúng trang | mất lớp phòng thủ này |
| `Cross-Origin-Opener-Policy` | cách ly cửa sổ | mất lớp phòng thủ này |

Cách xử lý (ASVS 3.7.5): trình duyệt cũ thấy một lời nhắc cập nhật ở đầu mọi trang; ứng dụng không chặn. Dấu hiệu "cũ" là không có hàm màu `color-mix()` của CSS (trước Chrome 111, Safari 16.2, Firefox 113); đó là dấu hiệu theo tuổi trình duyệt, không dò từng cơ chế trong bảng. Lời nhắc hiện bằng CSS nên không cần script. Bấm "Đã hiểu" thì ẩn 30 ngày (cookie `cm_trinh_duyet`). Quyền và kiểm dữ liệu nằm ở máy chủ nên trình duyệt cũ không mở thêm quyền.

## Tài nguyên nạp từ ngoài và quyết định không dùng SRI
CSP dùng nonce với `strict-dynamic`: danh sách máy chủ không giới hạn nguồn script, một script đã được tin có thể nạp thêm script khác.

Phần còn lại của JavaScript, CSS và phông chữ do chính ứng dụng phục vụ.

| Tài nguyên | Vì sao không có SRI | Biện pháp bù |
|---|---|---|
| Script Turnstile (`challenges.cloudflare.com`) | Cloudflare đổi nội dung mà không đổi địa chỉ; ghim mã băm làm hỏng việc kiểm người | script chỉ chạy được khi trang gắn nó bằng nonce; chỉ nạp ở trang cần |
| Phần mở rộng của PostHog (máy chủ tài nguyên của PostHog) | thư viện tự nạp theo phiên bản phía máy chủ | chỉ nạp khi đã cấu hình và người dùng đã đồng ý đo lường; `connect-src` chỉ cho gửi tới máy chủ PostHog đã cấu hình; đã tắt ghi phiên, tự bắt dữ liệu, khảo sát |

Người quyết định: chủ dự án. Xem lại khi một trong hai nhà cung cấp phát hành địa chỉ có phiên bản cố định.
