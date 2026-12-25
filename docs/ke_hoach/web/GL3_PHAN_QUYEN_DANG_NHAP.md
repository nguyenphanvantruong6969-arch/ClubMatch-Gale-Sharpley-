# GL3 — Soát phân quyền và đăng nhập (25/12/2026)

## Cách soát (không đụng Neon chính)
- Người cùng trường và khác trường thử đọc/sửa dữ liệu riêng của một học sinh: `tests/test_bm2_quet_definer.py` (khác trường) và `tests/test_gl3_cung_truong.py` (cùng trường). **Không tìm thấy lỗ hổng.**
- Đọc 202 hàm `SECURITY DEFINER` trực tiếp từ Neon: tất cả đặt `search_path` rỗng; người đã đăng nhập gọi được 171, người chưa đăng nhập 1 (`tu_kiem_ket_qua`, công khai có chủ đích, BM4). Mỗi hàm đọc tay đều kiểm quyền qua `app.uid()` hoặc hàm vị từ.
- Server action: mỗi hàm ghi đều đi qua `batDau`/`layPhien`/`chuanBi` rồi mới gọi RLS hoặc hàm quyền. `vaoBangMa` có giới hạn thử theo IP + Turnstile (`app.md4_gioi_han`, `app.md4_vao`, khoá song song theo IP).
- Thử luồng đăng nhập Neon Auth trên nhánh thử `md4a-thu` với email giả; đã dừng trước khi hoàn tất một lần đăng nhập vì bước đó không cần cho kết luận. Tài khoản thử đã xoá khỏi nhánh thử.

## Cấu hình Neon Auth (nhánh production) so với danh sách production của Neon
Nguồn: `get_neon_auth_config` và https://neon.com/docs/auth/production-checklist. Đây là thiết lập trong Neon Console, **chỉ Truong đổi được**.

| Mục | Hiện tại | Khuyến nghị trước khi mở rộng |
|---|---|---|
| Allow Localhost | **bật** trên production | Tắt trước khi mở (danh sách Neon mục 6) |
| OAuth Google | dùng khoá **dùng chung** (development) | Tạo OAuth app riêng, dán Client ID/Secret (mục 4) |
| Nhà cung cấp email | **dùng chung** `auth@mail.myneon.app`, bị giới hạn tần suất | SMTP riêng (Resend/Gmail…) cho thư ổn định (mục 2) |
| Xác minh email | **tắt** | Cân nhắc bật; xem phần dưới |
| Tên ứng dụng trong thư | mặc định = tên dự án Neon | Đặt tên trường/ứng dụng (mục 3) |
| Cho đăng ký | **mở** (`allow_sign_up`) | Xem phần dưới |

## Vì sao «cho đăng ký mở» và «tắt xác minh email» hiện KHÔNG phải lỗ hổng
- Người lạ tự đăng ký một tài khoản Neon Auth thì **không có `membership`**. Ma trận RLS (W2, BM2) chứng minh người đã đăng nhập mà không có membership không đọc được dòng nào của bất kỳ trường nào và không ghi được gì. Họ chỉ có quyền khi một quản trị trường cấp vai (qua mã mời, nhập danh sách, hoặc duyệt).
- Học sinh không dùng đăng ký email: họ vào bằng mã cá nhân (người dùng «bóng», MD4), email tổng hợp không đoán được.
- Vì thế rủi ro của «đăng ký mở» thấp. Nhưng SMTP dùng chung bị giới hạn tần suất là rủi ro vận hành thật: 800 học sinh hiếm khi dùng email, nhưng giáo viên và quản trị đăng nhập bằng mã OTP qua email này, nên lúc cao điểm thư OTP có thể chậm hoặc rớt. Đây là lý do nên đặt SMTP riêng.

## Giới hạn tần suất chưa đo
- Ngưỡng giới hạn của Neon Auth cho `/sign-in/email-otp` và `/email-otp/send-verification-otp` chưa đo (MD4A ghi điều này cho `/sign-in/email`). Giới hạn riêng của ứng dụng chỉ bọc đường vào bằng mã (`md4_vao`), không bọc đường OTP của giáo viên/quản trị. SMTP riêng (có hạn mức cao hơn) giảm nhẹ việc này.

## Cần Truong
1. Trong Neon Console → Settings → Better Auth: tắt Allow Localhost, đặt SMTP riêng, đặt tên ứng dụng, dán OAuth Google riêng.
2. Quyết định có bật xác minh email cho giáo viên/quản trị đăng ký bằng email hay không (học sinh không ảnh hưởng).
