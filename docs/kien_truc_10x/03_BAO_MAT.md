# 03 — Bảo mật: mô hình mối đe doạ và việc cần làm

Phạm vi: web ClubMatch (Next.js + Neon). Kiosk ngoại tuyến có tài liệu riêng.

## 1. Tài sản cần bảo vệ (xếp theo mức hại nếu lộ/sửa)

1. Kết quả xếp và số bốc thăm (sửa được = gian lận phân bổ).
2. Dữ liệu cá nhân học sinh vị thành niên (tên, lớp, điểm thi, ý kiến khảo sát).
3. Tài khoản admin trường (cầm cả 1 và 2).
4. Mã đăng nhập cá nhân (mới, MD).

## 2. Mối đe doạ và biện pháp (STRIDE rút gọn)

| Mối đe doạ | Ví dụ thực tế | Hiện có | Cần thêm | Mục |
|---|---|---|---|---|
| Giả danh | Học sinh dùng mã của bạn để đổi nguyện vọng | Mã mời cấp trường | Mã cá nhân + nhật ký thiết bị + thông báo "có đăng nhập mới" | MD4, BM3 |
| Giả danh | Chiếm tài khoản admin bằng mật khẩu lộ | Neon Auth email | **Passkey/TOTP bắt buộc cho admin** | BM1 |
| Sửa dữ liệu | Admin chọn hạt giống đẹp | Máy chủ khoá hạt giống | Công bố mã băm hạt giống **trước** khi đóng cổng (cam kết–tiết lộ) để ai cũng kiểm được | BM4 |
| Chối bỏ | "Tôi không sửa danh sách" | `audit_log` chỉ-thêm | Chuỗi băm nối tiếp trong `audit_log` (mỗi dòng chứa băm dòng trước) | BM5 |
| Lộ thông tin | Lỗi RLS ở 1 trong 188 hàm `security definer` | Test ma trận RLS theo mục | **Test quét tự động mọi hàm definer**: có `search_path=''`, có kiểm quyền, không trả dữ liệu trường khác | BM2 |
| Lộ thông tin | XSS chèn mã vào tên CLB | React tự thoát ký tự | **Content-Security-Policy có nonce + HSTS** (hiện chưa có trong `next.config.ts`) | BM6 |
| Từ chối dịch vụ | Dò mã hàng loạt lúc mở cổng | Turnstile, giới hạn 5 lần/60 phút theo người | Giới hạn theo IP + theo trường + toàn cục; trang chờ khi quá tải | BM3 |
| Nâng quyền | Học sinh gọi thẳng Data API | RLS | Giữ; thêm test "vai học sinh gọi mọi RPC" | BM2 |
| Chuỗi cung ứng | Gói npm độc | lockfile, Dependabot (đang có 1 cảnh báo) | Xử lý cảnh báo, `npm audit` trong CI, ghim phiên bản hàm Python | BM7 |
| Mất dữ liệu | Xoá nhầm, PITR chỉ 6 giờ | A6 sao lưu ngoài | Diễn tập khôi phục mỗi tháng, có kết quả ghi lại | BM8 |

## 3. Vì sao cam kết–tiết lộ hạt giống (BM4) quan trọng nhất cho uy tín

Hiện máy chủ khoá hạt giống, nhưng phụ huynh vẫn phải tin máy chủ. Với BM4:
1. Lúc mở cổng, hệ thống công bố `SHA-256(hạt_giống ‖ term_id)`.
2. Sau khi công bố kết quả, hệ thống tiết lộ hạt giống.
3. Bất kỳ ai chạy lại động cơ với dữ liệu ẩn danh + hạt giống sẽ được đúng kết quả.

Đây mới là phần "giống Bitcoin" có ích: **kiểm chứng công khai**, không phải mã đăng nhập dài.

## 4. Quy tắc cho mã đăng nhập cá nhân

- 80 bit CSPRNG, Crockford Base32, ký tự kiểm tra; chỉ lưu HMAC-SHA256(pepper); pepper xoay vòng được (cột `phien_ban_pepper`).
- Không bao giờ ghi mã vào log, PostHog, URL có lưu lịch sử (QR dùng `#ma=` để không gửi lên máy chủ trong Referer).
- Cấp lại = thu hồi cũ ngay, ghi `audit_log`.
- Phiếu PDF tạo trong bộ nhớ, không lưu Blob.
