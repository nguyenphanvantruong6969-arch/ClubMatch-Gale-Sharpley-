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

**Đề xuất ban đầu: A** (xem thêm mục B bên dưới). Ghi 6.3.3 và 6.3.6 là còn mở, lý do "nhà cung cấp chưa hỗ trợ", xem lại mỗi khi lộ trình đổi. B chỉ đáng làm nếu Truong cần đạt hai dòng này ngay; khi đó phải thử trước (nửa buổi) xem tầng dữ liệu có nhận ra được phiên đã qua lớp thứ hai không. Nếu không, B không đạt và nên bỏ.

## Phương án B chi tiết: tự làm bước passkey cho giáo viên, quản trị (không chờ Neon)

**Cách chạy.** Giáo viên, quản trị vẫn đăng nhập như nay (Google hoặc mã email). Trước thao tác của cán bộ, máy chủ đòi một lượt WebAuthn và tự kiểm chữ ký. Khoá công khai nằm ở bảng của ta. Kiểm xong, máy chủ ghi một bản ghi "đã qua bước hai" có hạn ngắn; cơ sở dữ liệu đòi bản ghi đó trước khi cho làm việc của cán bộ (cả đọc lẫn ghi). Mặc định tắt, bật theo từng trường.

| Mục | Nội dung |
|---|---|
| Cỡ | L, hai lô: (1) đăng ký và kiểm khoá, khôi phục; (2) chặn ở cơ sở dữ liệu. Lô 2 đụng nhiều hàm và chính sách RLS (kho có 133 lệnh tạo chính sách, chưa đếm bao nhiêu thuộc cán bộ) |
| Gói mới | `@simplewebauthn/server` và `@simplewebauthn/browser` trong `web/` (được phép theo CLAUDE.md; kiosk không đụng) |
| Bảng mới | khoá passkey, lời thách một lần, bản ghi bước hai, mã khôi phục (chỉ lưu dạng băm). Thử trên nhánh Neon trước |
| Khôi phục | Khuyên đăng ký hai khoá; mã khôi phục dùng một lần; quản trị khác của trường đặt lại cho đồng nghiệp (ghi nhật ký, báo email); cuối cùng là người vận hành nền tảng. Trường chỉ có một quản trị là chỗ yếu nhất |
| Đăng ký lần đầu | Chỉ dựa vào đăng nhập một lớp: ai giữ được email trước khi chủ tài khoản đăng ký thì đăng ký được khoá. Giảm bằng báo email và cho quản trị xem, gỡ khoá |

**Gọi thẳng Data API bằng token hợp lệ thì còn gì hỏng.**
- Nếu chỉ chặn ở trang và Server Action: bước hai bị đi vòng hoàn toàn. Không được làm kiểu này.
- Nếu cơ sở dữ liệu chỉ kiểm "người này vừa qua bước hai": trong thời gian bản ghi còn hạn, mọi token của người đó đều qua, kể cả token không đến từ phiên đã bấm passkey. Lớp hai khi đó chỉ che được lúc chủ tài khoản không làm việc.
- Muốn gắn bản ghi với đúng phiên cần một trong hai, **cả hai chưa kiểm**: (i) token có mã phiên; (ii) Data API cho hàm SQL đọc tiêu đề yêu cầu, để máy chủ gửi kèm một bí mật riêng của phiên và cơ sở dữ liệu so bản băm.
- Bước đầu tiên của B vì thế là thử nửa buổi trên nhánh thử: xem tên các claim trong token và xem (ii) có dùng được không. Cả hai không được thì B không đạt mức cần và nên dừng.

**B đạt được gì ở mức 3.**
- 6.3.3: đạt cho cán bộ nếu gắn được với phiên và bắt người dùng xác nhận. Mức 3 đòi yếu tố phần cứng: phải quyết có chấp nhận passkey đồng bộ qua tài khoản đám mây hay chỉ khoá gắn thiết bị.
- 6.3.6: **không đạt**, vì mã email vẫn là lớp đầu. Muốn đạt phải bỏ email khỏi đường đăng nhập của cán bộ, việc mà bước hai này không làm.
- Học sinh: vẫn là ngoại lệ có lý do.

| So sánh | A. Chờ | B. Tự làm |
|---|---|---|
| 6.3.3 (cán bộ) | mở, không có ngày | đóng được, sau khi thử thành công |
| 6.3.6 | mở | mở |
| Mã bảo mật tự viết và tự giữ | không | nhiều |
| Nguy cơ khoá người dùng ở ngoài | không | có, cần đường khôi phục |

**Ý kiến của em:** nếu Truong muốn hướng tới mức 3 thì làm bước thử của B trước rồi mới quyết; nếu thử không đạt thì A. Đề xuất A ở trên là khi chưa có yêu cầu mức 3.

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

1. Passkey: chờ Neon (A), hay cho làm bước thử của B.
2. Hai con số thời hạn phiên.
