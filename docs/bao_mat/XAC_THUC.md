# Chống dò mật khẩu, chống tự động hoá và chống khoá tài khoản ác ý (ASVS 6.1.1)

Mô tả hệ thống ngày 26/12/2026. Phần do Neon Auth, Google hoặc Microsoft thực hiện được ghi rõ là của họ.

## Không có mật khẩu do người dùng đặt
Giao diện ClubMatch không có ô mật khẩu. Người lớn vào bằng Google (hoặc Microsoft khi bật) hoặc mã 6 số gửi email. Học sinh vào bằng mã cá nhân ngẫu nhiên 75 bit do máy chủ sinh, chỉ lưu bản băm có khoá. Vì vậy không có mật khẩu yếu hay mật khẩu dùng lại để nhồi qua trang.

## Biện pháp theo từng đường
| Đường | Chống tự động hoá | Giới hạn | Phản ứng thêm |
|---|---|---|---|
| Mã cá nhân (`/vao`) | Turnstile khi một địa chỉ IP sai từ 3 lần mỗi giờ, hoặc toàn hệ thống sai từ 1000 lần mỗi giờ | IP sai từ 100 lần mỗi giờ: chỉ lượt đã qua Turnstile mới được tra. Mỗi trường tối đa 3000 lần vào thành công mỗi giờ | Báo "đăng nhập từ thiết bị mới" |
| Mã qua email | Turnstile trước khi gửi mã | Số lần thử một mã do Neon Auth giới hạn (đo 25/12/2026: mã bị huỷ sau 3 lần sai) | Thư báo khi thêm cách đăng nhập |
| Google, Microsoft | của nhà cung cấp | của nhà cung cấp | của nhà cung cấp |
| Mã mời trường, mã phụ huynh | phải đăng nhập trước | 5 lần sai trong 60 phút cho một tài khoản | |

Cấu hình: ngưỡng của đường mã cá nhân nằm trong `web/neon/migrations/20261220130000_md4_vao_bang_ma.sql` và `20261227140000_gl9_khoa_ip.sql`; khoá IP là HMAC của địa chỉ (IPv6 tính theo khối /64), không lưu địa chỉ thật (`web/src/lib/ma_ca_nhan/vao.ts`). Bí mật Turnstile nằm ở biến môi trường; thiếu bí mật thì kiểm luôn thất bại.

## Chống khoá tài khoản ác ý
- Hệ thống không có chức năng khoá tài khoản sau nhiều lần sai.
- Giới hạn của đường mã cá nhân tính theo địa chỉ IP, không theo người bị nhắm; qua Turnstile thì mã đúng vẫn vào được, nên người dùng chung một IP của trường không bị một người làm khoá.
- Giới hạn mã mời và mã phụ huynh tính theo chính tài khoản đang thử.

## Giới hạn đã biết
Giới hạn gửi mã và thử đăng nhập ở phía dịch vụ Neon Auth do Neon quản, dự án không chỉnh được (ASVS 6.3.1 còn `mot_phan`).
