# MD4a — Kết quả thử người dùng Neon Auth "bóng" (2026-12-20)

**Kết luận: ĐƯỢC.** Người dùng Neon Auth với email tổng hợp `<uuid>@ma.clubmatch.invalid` và mật khẩu = mã cá nhân đăng nhập
được bằng email + mật khẩu từ máy chủ, KHÔNG cần xác minh email, nhận cookie phiên, đổi được JWT, và RLS (`app.uid()`)
nhận đúng người. Không cần phương án dự phòng (phiên tự ký). MD4 dùng cơ chế này.

## Cách thử

- Nhánh thử Neon `md4a-thu` (`br-wild-violet-bi6wfuia`, tách từ `production` lúc 15:15 UTC 20/12). Nhánh chính không bị đụng.
  Neon Auth của nhánh thử có URL riêng (mỗi nhánh một bản Neon Auth + bảng `neon_auth.*` riêng).
- Cấu hình Neon Auth (giống nhánh chính): email/mật khẩu bật, `require_email_verification = false`,
  `verify_email_on_sign_in = false`, cho phép đăng ký.
- Script `web/scripts/md4a_thu_tai_khoan_bong.mjs` (Node 22, chỉ `fetch`), chạy trên GitHub Actions (máy chạy CI ở ngoài
  Neon, như máy chủ Vercel). Dữ liệu dựng sẵn bằng SQL trên nhánh thử: một trường `md4a-thu`, một người dùng bóng tạo
  THẲNG bằng SQL (`neon_auth."user"` + `neon_auth.account` với mật khẩu băm scrypt kiểu Better Auth) và một membership
  học sinh của người đó.

## Kết quả (lần chạy 50642754330)

| # | Khẳng định | Kết quả |
|---|---|---|
| 1 | `POST /sign-up/email` với email `<uuid>@ma.clubmatch.invalid` | ĐẠT, HTTP 200, `emailVerified = false` |
| 2 | `POST /sign-in/email` (mật khẩu = mã) khi email CHƯA xác minh | ĐẠT, HTTP 200, cookie `__Secure-neon-auth.session_token` |
| 3 | `GET /token` với cookie đó trả JWT (EdDSA) | ĐẠT; `sub` = id người dùng, `role = authenticated` |
| 4 | Mã sai | Bị từ chối, HTTP 401 |
| 5 | Data API nhận JWT (`rpc/is_platform_admin`) | ĐẠT, HTTP 200 → `false`; `membership` → `[]` (RLS chạy) |
| 6 | Người dùng tạo bằng SQL, mật khẩu đặt bằng SQL (scrypt) | Đăng nhập ĐẠT, HTTP 200 |
| 6b | RLS: `app.uid()` = `sub` | ĐẠT: thấy đúng 1 membership của chính mình; thấy trường của mình |
| 7 | Độ trễ đăng nhập từ máy CI (Mỹ → ap-southeast-1) | trung vị 227 ms (5 lần: 225–308 ms) |
| 8 | Đăng ký lại cùng email | Bị từ chối, nhưng mã là **HTTP 429** (giới hạn tần suất), không phải "đã tồn tại" |

Claims JWT có `email` tổng hợp và `emailVerified: false`; không có gì khác cần ẩn. JWT sống 15 phút (như hiện tại).

## Đoạn mã tối thiểu cho MD4

Mã băm mật khẩu kiểu Better Auth (khớp kết quả 6): `salt` = 16 byte ngẫu nhiên dạng hex; khoá = scrypt(mật khẩu NFKC,
salt (chuỗi hex dạng UTF-8), N = 16384, r = 16, p = 1, dkLen = 64); lưu `"<salt>:<khoá hex>"`.

```ts
import { randomBytes, scryptSync } from "node:crypto";
export function bamMatKhauBetterAuth(matKhau: string): string {
  const salt = randomBytes(16).toString("hex");
  const khoa = scryptSync(matKhau.normalize("NFKC"), salt, 64, { N: 16384, r: 16, p: 1, maxmem: 128 * 16384 * 16 * 2 });
  return `${salt}:${khoa.toString("hex")}`;
}
```

Đăng nhập trong server action (ghi được cookie), như `neon-api.ts` đang làm với OTP:

```ts
const auth = neonAuth();                       // @neon/auth/next/server
const { error } = await auth.signIn.email({ email: emailBong, password: maChuan });
// error null => cookie phiên đã ghi; layJwt()/RLS chạy như mọi người dùng khác.
```

## Đề xuất cho MD4 (rút từ thử nghiệm)

1. **Tạo người dùng bóng bằng SQL, không qua `/sign-up`.** Kết quả 8 cho thấy Neon Auth giới hạn tần suất đăng ký theo IP;
   mọi lời gọi từ Vercel đi ra từ ít IP, nên 800 học sinh đăng nhập lần đầu trong 5 phút có thể bị 429. Một hàm SQL
   `security definer` (chỉ `service_role` gọi) chèn `neon_auth."user"` + `neon_auth.account` (mật khẩu = băm scrypt ở
   trên) trong cùng giao dịch với việc gắn `ma_dang_nhap.user_id`, `roster_entry.claimed_by` và membership. Kết quả 6 chứng
   minh đường này đăng nhập được.
2. **Mật khẩu = mã hiện hành.** Lần đầu vào bằng mã: tạo người dùng bóng với mật khẩu = mã. Sau khi admin cấp lại: lần
   đầu vào bằng mã mới, máy chủ (đã kiểm `ma_bam`) đặt lại `neon_auth.account.password` = băm mã mới rồi mới đăng nhập.
   Mã cũ vì thế hết dùng được cả ở Neon Auth.
3. **Thu hồi phiên khi cấp lại.** Cấp lại phải xoá `neon_auth.session` của người dùng bóng đó (người cầm mã cũ đang đăng
   nhập sẽ bị đăng xuất). Làm trong cùng hàm SQL với việc thu hồi mã.
4. **Email tổng hợp không đoán được** (uuid ngẫu nhiên, không trùng `user.id`) và không bao giờ hiện ra; ai biết email đó
   cũng phải biết mã mới đăng nhập được.
5. **Giới hạn tần suất của Neon Auth cho `/sign-in/email`** chưa đo được ngưỡng (5 lần liên tiếp vẫn qua). MD4 phải có
   giới hạn riêng (bảng Postgres) trước khi gọi Neon Auth, và xử lý 429 của Neon Auth thành "thử lại sau vài giây".

## Phương án dự phòng (không cần, ghi lại để đối chiếu)

Phiên do máy chủ tự ký + `set_config('request.jwt.claims', …)`: chỉ dùng được với cửa `service_role` (DATABASE_URL), vì Data
API của Neon chỉ tin JWT do Neon Auth ký (JWKS). Rủi ro: mọi truy vấn của người dùng mã phải đi qua cửa bỏ qua RLS và tự
đặt claims; một chỗ quên đặt = đọc toàn bộ dữ liệu. Vì thử nghiệm chính đã ĐẠT nên KHÔNG dùng.

## Dọn dẹp

- Mật khẩu người dùng thử tạo bằng SQL đã được đổi thành chuỗi ngẫu nhiên sau lần chạy. Nhánh thử `md4a-thu` vẫn còn
  (MD4 cần thử tiếp trên đó); xoá nhánh là việc của Truong khi xong Làn A.
- Lưu ý: nhánh chính Neon chưa có các migration từ A7 trở đi (`roster_entry` chưa tồn tại), nên nhánh thử cũng vậy.
