# Khoá, bí mật và mật mã (ASVS 11.1.1, 11.1.2, 13.1.4)

Mô tả hệ thống ngày 26/12/2026. Không ghi giá trị bí mật ở đây.

## Chính sách (theo vòng đời khoá của NIST SP 800-57)
- Sinh: bằng nguồn ngẫu nhiên mật mã (`openssl rand`, `crypto.randomBytes`, `gen_random_uuid`), từ 32 byte trở lên cho khoá tự đặt.
- Lưu: biến môi trường Vercel, secret của GitHub Actions, hoặc trong dịch vụ cấp khoá. Không nằm trong mã, bản dựng hay nhật ký (CI kiểm `check-bundle-secrets.mjs`).
- Chia sẻ: một bí mật chỉ cho hai bên cần nó (nơi phát và nơi kiểm); khoá riêng chỉ một nơi giữ.
- Đổi: theo lịch dưới; đổi ngay khi nghi lộ hoặc khi người giữ rời dự án.
- Thu hồi và huỷ: xoá ở nơi lưu và ở dịch vụ cấp; bản sao lưu cũ vẫn cần cụm mật khẩu cũ tới khi hết hạn 90 ngày.

## Danh mục bí mật và lịch đổi
Chưa bí mật nào được đổi theo lịch này; mốc đầu là 26/12/2027.

| Tên | Dùng để | Nơi giữ | Lịch đổi | Đổi thì mất gì |
|---|---|---|---|---|
| `DATABASE_URL` | máy chủ nối Postgres | Vercel | 12 tháng | không |
| `NEON_BACKUP_DATABASE_URL` | sao lưu | GitHub | 12 tháng | không |
| `BACKUP_PASSPHRASE` | mã hoá bản sao lưu | GitHub và chủ dự án | 12 tháng | giữ cụm cũ 90 ngày |
| `NEON_AUTH_COOKIE_SECRET` | ký cookie phiên | Vercel | 12 tháng | mọi người đăng nhập lại |
| `BLOB_READ_WRITE_TOKEN` | kho tệp | Vercel | 12 tháng | không |
| `MA_DANG_NHAP_PEPPER` | băm mã cá nhân | Vercel | chỉ khi nghi lộ | phải phát lại mã (có số phiên bản) |
| `TURNSTILE_SECRET_KEY` | kiểm Turnstile | Vercel | 12 tháng | không |
| `CRON_SECRET` | việc chạy theo lịch | Vercel và GitHub | 12 tháng | không |
| `BREVO_API_KEY` | gửi thư | Vercel | 12 tháng | không |
| `VAPID_PRIVATE_KEY` | thông báo đẩy | Vercel | chỉ khi nghi lộ | người dùng bật lại thông báo |
| Khoá riêng OAuth (Google, Microsoft) | đăng nhập | Neon Auth | theo hạn của nhà cung cấp, tối đa 24 tháng | không |

Khoá công khai (`NEXT_PUBLIC_*`, khoá PostHog chỉ ghi) không phải bí mật.

## Thuật toán, khoá và chứng chỉ
| Việc | Thuật toán | Khoá | Bảo vệ dữ liệu gì |
|---|---|---|---|
| Đường truyền | TLS do Vercel và Neon cấp chứng chỉ, tự gia hạn | của nhà cung cấp | mọi lời gọi |
| Lưu trữ | mã hoá đĩa của Neon và Vercel Blob | của nhà cung cấp | toàn bộ cơ sở dữ liệu và tệp |
| Token Data API | EdDSA (Neon Auth ký) | của Neon Auth | danh tính người gọi |
| Cookie phiên | chữ ký HMAC của `@neon/auth` | `NEON_AUTH_COOKIE_SECRET` | phiên |
| Mã cá nhân, địa chỉ IP | HMAC-SHA256 | `MA_DANG_NHAP_PEPPER` | mã, IP |
| Mật khẩu của tài khoản bóng | scrypt (N 16384, r 16, p 1) | muối 16 byte mỗi bản | mã cá nhân ở Neon Auth |
| Nhật ký kiểm toán | SHA-256 nối chuỗi | không | phát hiện sửa nhật ký |
| Cam kết hạt giống, băm kết quả, khử định danh | SHA-256 kèm muối 256 bit | muối trong cơ sở dữ liệu | công bằng, ẩn danh |
| Thông báo đẩy | ECDSA P-256 (VAPID), mã hoá theo chuẩn Web Push | `VAPID_PRIVATE_KEY` | nội dung thông báo |
| Bản sao lưu | GPG AES-256 | `BACKUP_PASSPHRASE` | toàn bộ dữ liệu |
| Số ngẫu nhiên | CSPRNG của Node và Postgres | | nonce, mã, hạt giống |

Không dùng khoá nào ở trên cho việc khác ngoài cột "Việc". Thứ tự câu hỏi và cách chọn biến thể trong thử thách dùng `random()` của Postgres, không phải việc mật mã.
