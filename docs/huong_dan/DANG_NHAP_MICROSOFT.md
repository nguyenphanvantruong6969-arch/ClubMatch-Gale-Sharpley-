# Bật đăng nhập bằng Microsoft (DN1)

Dành cho Truong và bộ phận công nghệ thông tin của trường. Nguồn: [Neon Auth, Set up OAuth](https://neon.com/docs/auth/guides/setup-oauth) (đọc ngày 26/12/2026, trang ghi cập nhật 21/12/2026). Khi giao diện của Microsoft hoặc Neon khác tài liệu này thì theo trang của họ.

Trên web, nút **Tiếp tục với Microsoft** đang TẮT. Làm xong mục 1 đến 5 rồi mới bật ở mục 6.

## 1. Đăng ký ứng dụng trong Microsoft Entra

1. Vào [Microsoft Entra admin center](https://entra.microsoft.com), chọn **Entra ID**, **App registrations**, **New registration**.
2. **Supported account types**: chọn cho khớp với mục 3.
3. **Redirect URI**: chọn nền tảng **Web** và nhập đúng `{NEON_AUTH_BASE_URL}/callback/microsoft`, không có dấu gạch thừa trước `/callback`. `NEON_AUTH_BASE_URL` là địa chỉ Auth của nhánh Neon (cũng là biến cùng tên trên Vercel). Đây là địa chỉ của Neon, không phải địa chỉ trang web.
4. Đăng ký xong, chép **Application (client) ID**.

Mỗi nhánh Neon có địa chỉ Auth riêng: muốn thử trên nhánh thử thì thêm một Redirect URI cho nhánh đó.

## 2. Thêm ba claim để email được tính là đã xác minh

Vào **Token configuration**, **Add optional claim**, loại **ID**, chọn `acct`, `xms_edov` và `email`. Nếu được hỏi bật quyền `email` của Microsoft Graph thì đồng ý.

Có thể sửa thẳng trong **Manifest** (giữ các claim đã có):

```json
"optionalClaims": {
  "idToken": [
    { "name": "acct", "essential": false },
    { "name": "xms_edov", "essential": false },
    { "name": "email", "essential": false }
  ]
}
```

Neon chỉ coi email là đã xác minh khi `xms_edov` là `true` (trường đã xác minh tên miền của email) và `acct` là `0` (thành viên của trường, không phải khách).

Không có claim thì vẫn đăng nhập được, nhưng email bị coi là chưa xác minh, và:

- Email đã có tài khoản (Google hoặc mã qua email) thì đăng nhập Microsoft bị từ chối (`account_not_linked`). Web hiện câu yêu cầu dùng lại cách đăng nhập trước đây.
- Người mới không được nhận tự động vào danh sách của trường.

## 3. Chọn ai được đăng nhập (tenant)

| Giá trị đặt trong Neon | Ai đăng nhập được | Supported account types tương ứng | Ghi chú |
| --- | --- | --- | --- |
| Tenant ID (GUID) hoặc tên miền tenant của trường | Chỉ tài khoản thuộc tenant đó, kể cả khách được mời | Chỉ tổ chức này | **Nên chọn** khi chỉ có một trường |
| `organizations` | Tài khoản cơ quan, trường học của mọi tenant | Nhiều tổ chức | Dùng khi nhiều trường |
| `common` (mặc định) | Như trên, cộng tài khoản Microsoft cá nhân | Nhiều tổ chức và tài khoản cá nhân | Rộng nhất |
| `consumers` | Chỉ tài khoản cá nhân | Tài khoản cá nhân | Không phù hợp với trường |

Ai đăng nhập được KHÔNG đồng nghĩa với được vào trường: vai trò và danh sách vẫn do ClubMatch quyết định.

**Tài khoản Microsoft cá nhân và tài khoản khách luôn ở trạng thái chưa xác minh.** Những người này cần mã mời của trường (và được quản trị trường duyệt), hoặc dùng mã cá nhân trên phiếu, Google, hay mã qua email.

## 4. Khoá bí mật

1. **Certificates & secrets**, **New client secret**, chép ngay cột **Value** (Microsoft chỉ hiện một lần).
2. Dán **thẳng vào Neon** (mục 5). Không gửi qua chat, email, không ghi vào kho mã, không đặt trên Vercel.
3. Khoá có hạn. Ghi ngày hết hạn vào lịch, tạo khoá mới và thay trong Neon trước ngày đó, nếu không đăng nhập Microsoft sẽ ngừng.

## 5. Khai báo trong Neon

Trong Neon Console, đúng nhánh: **Auth**, thêm nhà cung cấp **Microsoft**, dán Client ID, Client Secret và tenant (mục 3). Kiểm tra địa chỉ trang web đã nằm trong danh sách tên miền tin cậy (trusted domains) của Auth.

## 6. Bật nút trên web

Trên Vercel, **Settings**, **Environment Variables**, đặt `AUTH_MICROSOFT_BAT` = `1` rồi triển khai lại. Muốn tắt: xoá biến hoặc đặt `0`, triển khai lại. Nút tắt thì web cũng không gọi sang Microsoft.

Thử trên nhánh và bản xem trước trước khi bật bản chính: (1) một tài khoản thành viên của trường vào đúng trường; (2) một tài khoản khách hoặc cá nhân không tự vào được trường nào.

## Những gì chưa có

- **Gắn Microsoft cho người đã vào bằng mã:** chưa làm. Tài liệu Neon chỉ nói việc gắn sẽ thất bại khi thiếu claim, không xác nhận nó thành công khi email của tài khoản Microsoft khác email của tài khoản đang đăng nhập (tài khoản tạo từ mã dùng một email giả). Nút gắn tài khoản giữ nguyên chỉ Google.
- **Passkey:** chưa có. Danh sách plugin của Neon Auth mà dự án đọc được không có passkey.
