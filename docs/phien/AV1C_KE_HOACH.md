# AV1 lô C: kế hoạch (đăng nhập và phiên), chờ phiên điều phối soát

Ngày 26/12/2026. Chưa viết mã nào cho lô C. Kho công khai nên chỉ mô tả ở mức chung.

## Đã kiểm

- Neon Auth (Managed Better Auth) **chưa hỗ trợ passkey**: không có trong danh sách plugin (https://neon.com/docs/auth/guides/plugins, cập nhật 02/11/2026). MFA ghi "Coming soon" (https://neon.com/docs/auth/roadmap, 09/11/2026), chưa nêu ngày và chưa nói có gồm passkey.
- Gói `@neon/auth` 0.8.2 đã có lời gọi xem và đóng phiên (`listSessions`, `revokeSession`, `revokeOtherSessions`). Mới thấy trong gói, chưa gọi thử với dịch vụ thật.

## Passkey cho quản trị và giáo viên

| Phương án | Được | Mất | Công |
|---|---|---|---|
| A. Chờ Neon | Không thêm mã bảo mật tự viết | 6.3.3, 6.3.6 vẫn mở, không có ngày | 0 |
| B. Tự thêm lớp WebAuthn trên phiên Neon | Đạt 6.3.3 nếu chặn được ở tầng dữ liệu | Thêm bảng, gói `@simplewebauthn/*`, đường khôi phục; chỉ chặn ở trang thì chưa đủ | Lớn |
| C. Chuyển sang tự chạy Better Auth | Có sẵn plugin passkey | Di chuyển tài khoản, tự vận hành đăng nhập | Rất lớn |
| D. Yêu cầu giáo viên, quản trị dùng Google | Rẻ, hưởng bảo vệ của Google | Ứng dụng không kiểm được Google đã xác thực mấy lớp; trường không dùng Google bị ảnh hưởng | Nhỏ |

**Đề xuất: A.** Ghi 6.3.3 và 6.3.6 là còn mở, lý do "nhà cung cấp chưa hỗ trợ", xem lại mỗi khi lộ trình đổi. B chỉ đáng làm nếu Truong cần đạt hai dòng này ngay; khi đó phải thử trước (nửa buổi) xem tầng dữ liệu có nhận ra được phiên đã qua lớp thứ hai không. Nếu không, B không đạt và nên bỏ.

## Việc làm được ngay, không cần passkey

| Thứ tự | Việc | Dòng | Ghi chú |
|---|---|---|---|
| 1 | Trang "Phiên đang mở": xem, đóng một phiên, đóng mọi phiên khác; đòi mã email mới trước khi đóng | 7.5.2, 7.4.3 | Giao diện mới: theo DESIGN mục 8 |
| 2 | Đóng phiên cũ khi đăng nhập lại; đóng phiên khi vô hiệu hoá thành viên | 7.2.4, 7.4.2 | Cần thử quyền quản trị của Neon Auth |
| 3 | Đặt tuổi phiên tối đa và ghi lý do cho thời gian không hoạt động | 7.3.1, 7.3.2 | Chọn con số: Needs Truong (đề xuất 30 ngày tối đa, 7 ngày không dùng) |
| 4 | Đòi xác thực lại trước thao tác nhạy cảm (gắn Google, công bố kết quả, đổi vai) | 7.5.1, 7.5.3 | Dùng mã email |
| 5 | Email báo khi đổi cách đăng nhập | 6.3.7 | Dùng Brevo sẵn có |

Các dòng còn lại của lô C (mật khẩu 6.2, token 9.2 và 10.x) phụ thuộc nhà cung cấp: cần hỏi Neon hoặc đo trên nhánh thử, không sửa được bằng mã của ứng dụng.

## Needs Truong

1. Đồng ý phương án A cho passkey.
2. Hai con số thời hạn phiên.
