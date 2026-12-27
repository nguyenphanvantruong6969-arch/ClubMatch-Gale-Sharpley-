# Chống dò mật khẩu, chống tự động hoá và chống khoá tài khoản ác ý (ASVS 6.1.1)

Mô tả hệ thống ngày 26/12/2026. Phần do Neon Auth, Google hoặc Microsoft thực hiện được ghi rõ là của họ.

## Không có mật khẩu do người dùng đặt
Giao diện ClubMatch không có ô mật khẩu. Người lớn vào bằng Google (hoặc Microsoft khi bật) hoặc mã 6 số gửi email. Học sinh vào bằng mã cá nhân ngẫu nhiên 75 bit do máy chủ sinh, chỉ lưu bản băm có khoá. Vì vậy không có mật khẩu yếu hay mật khẩu dùng lại để nhồi qua trang.

## Biện pháp theo từng đường
| Đường | Chống tự động hoá | Giới hạn | Phản ứng thêm |
|---|---|---|---|
| Mã cá nhân (`/vao`) | Turnstile khi một địa chỉ IP sai từ 3 lần mỗi giờ, hoặc toàn hệ thống sai từ 1000 lần mỗi giờ | IP sai từ 100 lần mỗi giờ: chỉ lượt đã qua Turnstile mới được tra. Mỗi trường tối đa 3000 lần vào thành công mỗi giờ | Báo "đăng nhập từ thiết bị mới" |
| Mã qua email | Turnstile trước khi gửi mã | Số lần thử một mã do Neon Auth giới hạn | Thư báo khi thêm cách đăng nhập |
| Google, Microsoft | của nhà cung cấp | của nhà cung cấp | của nhà cung cấp |
| Mã mời trường, mã phụ huynh | phải đăng nhập trước | 5 lần sai trong 60 phút cho một tài khoản | |

Cấu hình: ngưỡng của đường mã cá nhân nằm trong `web/neon/migrations/20261220130000_md4_vao_bang_ma.sql` và `20261227140000_gl9_khoa_ip.sql`; khoá IP là HMAC của địa chỉ (IPv6 tính theo khối /64), không lưu địa chỉ thật (`web/src/lib/ma_ca_nhan/vao.ts`). Bí mật Turnstile nằm ở biến môi trường; thiếu bí mật thì kiểm luôn thất bại.

## Chống khoá tài khoản ác ý
- Hệ thống không có chức năng khoá tài khoản sau nhiều lần sai.
- Giới hạn của đường mã cá nhân tính theo địa chỉ IP, không theo người bị nhắm; qua Turnstile thì mã đúng vẫn vào được, nên người dùng chung một IP của trường không bị một người làm khoá.
- Giới hạn mã mời và mã phụ huynh tính theo chính tài khoản đang thử.

## Giới hạn đã biết
Giới hạn gửi mã và thử đăng nhập ở phía dịch vụ Neon Auth do Neon quản, dự án không chỉnh được (ASVS 6.3.1 còn `mot_phan`).

## Mọi đường xác thực và độ mạnh (ASVS 6.1.3)
| Đường | Ai dùng | Yếu tố | Kiểm soát áp dụng chung |
|---|---|---|---|
| Google, Microsoft (khi bật) | người lớn | tài khoản của nhà cung cấp (độ mạnh do họ quyết) | phiên theo hạn dưới đây; quyền theo `membership` |
| Mã 6 số qua email | người lớn | quyền đọc hộp thư | Turnstile; cùng phiên và quyền |
| Mã cá nhân | học sinh, giáo viên chưa có tài khoản | một bí mật 75 bit được phát trên phiếu | giới hạn thử; thu hồi mã thì xoá phiên |
| Trang tự kiểm kết quả | ai có đường dẫn | không đăng nhập (chỉ dữ liệu công khai theo thiết kế) | chỉ đọc |
| Việc chạy theo lịch `/api/cron/thong-bao` | máy | bí mật `CRON_SECRET` | so sánh thời gian hằng |

Không đường nào được bỏ qua RLS. Không có đường đăng nhập bằng mật khẩu do người đặt.

## Từ theo ngữ cảnh không được dùng làm mật khẩu (ASVS 6.1.2)
Áp dụng nếu sau này có mật khẩu do người đặt: `clubmatch`, `club match`, `visef`, `rbda`, `gale`, `shapley`, `clb`, `caulacbo`, `hocsinh`, `giaovien`, `quantri`, `admin`, tên và tên viết tắt của trường, tên miền của ứng dụng, và biến thể có số hoặc năm đi kèm. Hiện chưa có chỗ nào đặt mật khẩu nên danh sách chưa được cài.

## Phiên đăng nhập (ASVS 7.1.1, 7.1.2, 7.1.3, 7.6.1)
- Tuổi tối đa 30 ngày, hết hạn sau 7 ngày không dùng (`web/src/lib/auth/han_phien.ts`, việc chạy theo lịch xoá phiên quá hạn). Lịch chạy hằng ngày và hằng giờ nên phiên có thể sống quá hạn tới lần chạy kế tiếp.
- Token gửi kèm lời gọi dữ liệu sống khoảng 15 phút; đóng phiên có hiệu lực hẳn sau tối đa chừng đó.
- Lệch so với NIST SP 800-63B, bản 3 (AAL1 đăng nhập lại mỗi 30 ngày; AAL2 mỗi 12 giờ và sau 30 phút không dùng): ClubMatch đặt theo mức AAL1 cho mọi vai, vì dùng theo đợt đăng ký ngắn trên máy cá nhân. Quản trị trường chưa có hạn chặt hơn; đây là rủi ro còn lại.
- Số phiên song song: không giới hạn. Người dùng xem và đóng phiên ở trang "Phiên đang mở" (phải vừa đăng nhập trong 15 phút). Gắn Google hay thêm passkey đầu tiên cũng cần vậy, và xong thì có lời mời đóng các phiên khác. Thao tác rất nhạy cảm của quản trị và phụ huynh cần đăng nhập trong 60 phút (danh sách ở `PHAN_QUYEN.md`).
- Liên kết với nhà cung cấp (Google, Microsoft): họ chỉ xác nhận danh tính lúc đăng nhập. Phiên ClubMatch do Neon Auth tạo, độc lập với phiên ở nhà cung cấp: đăng xuất Google không đăng xuất ClubMatch, đăng xuất ClubMatch không đăng xuất Google. Ứng dụng không yêu cầu đăng nhập lại ở nhà cung cấp theo chu kỳ; lần đăng nhập mới xảy ra khi phiên ClubMatch hết hạn.
- Bước hai bằng passkey cho cán bộ (PK1): trang quản lý đã hiện cho cán bộ từ 27/12/2026, chưa trường nào đòi. Cách vận hành: `docs/huong_dan/PASSKEY_VAN_HANH.md`.
- Cấp lại mã cá nhân hoặc thu hồi mã: phiên cũ bị xoá ngay trong cơ sở dữ liệu.

## Dịch vụ đăng nhập làm gì (đọc tài liệu và mã, 27/12/2026)
Neon ghi Neon Auth chạy Better Auth 1.7.12 ([nguồn](https://neon.com/docs/auth/about.md)). Các điều dưới đây đọc từ mã của đúng bản đó. Neon không công bố cấu hình họ đặt, và chưa lời gọi thử nào được gửi tới dịch vụ thật, nên giá trị mặc định chỉ là mặc định.

| Việc | Trong mã Better Auth 1.7.12 | Đổi được bằng cấu hình | Nguồn |
|---|---|---|---|
| Độ dài mật khẩu | tối thiểu 8, tối đa 128 | có | [create-context](https://unpkg.com/better-auth@1.7.12/dist/context/create-context.mjs) |
| Luật thành phần mật khẩu | không có, chỉ kiểm độ dài | không | [password](https://unpkg.com/better-auth@1.7.12/dist/utils/password.mjs) |
| Đổi mật khẩu | bắt buộc gửi mật khẩu hiện tại và mật khẩu mới | không | [update-user](https://unpkg.com/better-auth@1.7.12/dist/api/routes/update-user.mjs) |
| Băm mật khẩu | chuẩn hoá Unicode NFKC rồi scrypt; không cắt, không đổi hoa thường | có (thay hàm băm) | [@better-auth/utils](https://unpkg.com/@better-auth/utils@0.5.0/dist/password.node.mjs) |
| Mật khẩu phổ biến, đã lộ | không kiểm; phần bổ sung `haveibeenpwned` không có trong [danh sách Neon hỗ trợ](https://neon.com/docs/auth/guides/plugins.md) | | |
| Token phiên | 32 ký tự a-z, A-Z, 0-9 từ `crypto.getRandomValues` (khoảng 190 bit) | không | [internal-adapter](https://unpkg.com/better-auth@1.7.12/dist/db/internal-adapter.mjs), [random](https://unpkg.com/@better-auth/utils@0.5.0/dist/random.mjs) |

### Token, đăng nhập ngoài và mã email
| Việc | Điều đọc được | Nguồn |
|---|---|---|
| Audience của token | Neon ghi `iss` và `aud` đều là gốc của địa chỉ đăng nhập; Data API chưa kiểm audience, chờ thay đổi cấu hình | [JWT](https://neon.com/docs/auth/guides/plugins/jwt.md), [aud ở Data API](https://neon.com/docs/data-api/custom-authentication-providers.md) |
| Google | địa chỉ uỷ quyền và đổi mã cố định trong mã, không đọc metadata; dùng PKCE, không dùng `nonce`; ID token lấy thẳng từ Google qua TLS | [google](https://unpkg.com/@better-auth/core@1.7.12/dist/social-providers/google.mjs) |
| Nối tài khoản | nhận theo cặp nhà cung cấp và mã tài khoản; tự nối theo email chỉ khi email đã xác minh | [link-account](https://unpkg.com/better-auth@1.7.12/dist/oauth2/link-account.mjs) |

## Passkey của cán bộ: cấp và khôi phục (ASVS 6.4.4, 6.7.1, 6.7.2)
Cán bộ thêm được passkey từ 27/12/2026. Chưa trường nào bật việc đòi bước hai.

| Tình huống | Ai làm | Bằng chứng cần có |
|---|---|---|
| Thêm passkey đầu tiên khi trường chưa bật | chính người đó | đăng nhập trong 15 phút |
| Thêm passkey đầu tiên khi trường đã bật | chính người đó | mã đăng ký do quản trị cấp: 24 giờ, dùng một lần, gắn với phiên đã nhập, CSDL giữ băm |
| Thêm, gỡ passkey khi đã có một cái | chính người đó | phiên đã xác nhận bằng passkey hoặc mã khôi phục |
| Mất passkey, còn mã khôi phục | chính người đó | một mã khôi phục, tối đa 5 lần thử mỗi giờ |
| Mất cả hai | một quản trị khác của trường | quản trị đã xác nhận bằng passkey, đã gặp hoặc gọi người đó; sau đó như thêm passkey đầu tiên |
| Trường chỉ có một quản trị, quản trị nền tảng, hoặc người làm ở trường khác đã bật | người vận hành | xác minh ngoài hệ thống theo `PASSKEY_VAN_HANH.md` |

- Đặt lại không yếu hơn lúc cấp: cả hai đều đi qua một mã đăng ký do người có thẩm quyền trao trực tiếp.
- Khoá công khai chỉ máy chủ ghi được qua hàm `app.pk_*`; vai của Data API không đọc được cột khoá và không ghi được bảng.
- Lời thách do `@simplewebauthn/server` sinh (256 bit ngẫu nhiên), dùng một lần, hạn 5 phút, gắn với người và phiên.
- Mỗi lần thêm, gỡ, dùng mã khôi phục, cấp mã, đặt lại: chủ tài khoản có thông báo trong ứng dụng và một thư.
