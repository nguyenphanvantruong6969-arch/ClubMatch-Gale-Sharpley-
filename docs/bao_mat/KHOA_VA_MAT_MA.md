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
| `NEON_AUTH_COOKIE_SECRET` | ký cookie phiên; dẫn xuất khoá bằng chứng bước hai (HKDF, nhãn riêng) | Vercel | 12 tháng | mọi người đăng nhập lại và xác nhận passkey lại |
| `BLOB_READ_WRITE_TOKEN` | kho tệp | Vercel | 12 tháng | không |
| `MA_DANG_NHAP_PEPPER` | băm mã cá nhân | Vercel | chỉ khi nghi lộ | phải phát lại mã (có số phiên bản) |
| `TURNSTILE_SECRET_KEY` | kiểm Turnstile | Vercel | 12 tháng | không |
| `CRON_SECRET` | việc chạy theo lịch | Vercel và GitHub | 12 tháng | không |
| `BREVO_API_KEY` | gửi thư | Vercel | 12 tháng | không |
| `VAPID_PRIVATE_KEY` | thông báo đẩy | Vercel | chỉ khi nghi lộ | người dùng bật lại thông báo |
| Khoá riêng OAuth (Google, Microsoft) | đăng nhập | Neon Auth | theo hạn của nhà cung cấp, tối đa 24 tháng | không |

Khoá công khai (`NEXT_PUBLIC_*`, khoá PostHog chỉ ghi) không phải bí mật. `PASSKEY_BAT` cũng không phải bí mật: đó là công tắc hiện trang passkey.

## Thuật toán, khoá và chứng chỉ
| Việc | Thuật toán | Khoá | Bảo vệ dữ liệu gì |
|---|---|---|---|
| Đường truyền | TLS do Vercel và Neon cấp chứng chỉ, tự gia hạn | của nhà cung cấp | mọi lời gọi |
| Lưu trữ | mã hoá đĩa của Neon và Vercel Blob | của nhà cung cấp | toàn bộ cơ sở dữ liệu và tệp |
| Token Data API | EdDSA (Neon Auth ký) | của Neon Auth | danh tính người gọi |
| Cookie phiên | chữ ký HMAC của `@neon/auth` | `NEON_AUTH_COOKIE_SECRET` | phiên |
| Passkey (WebAuthn) | chữ ký do `@simplewebauthn/server` kiểm (ES256, RS256, EdDSA) | khoá riêng nằm ở thiết bị người dùng | bước hai của cán bộ |
| Bằng chứng bước hai, mã khôi phục | HKDF và HMAC-SHA256; CSDL chỉ giữ SHA-256 | dẫn xuất từ `NEON_AUTH_COOKIE_SECRET`; mã khôi phục 80 bit ngẫu nhiên | phiên đã xác nhận |
| Mã cá nhân, địa chỉ IP | HMAC-SHA256 | `MA_DANG_NHAP_PEPPER` | mã, IP |
| Mật khẩu của tài khoản bóng | scrypt (N 16384, r 16, p 1) | muối 16 byte mỗi bản | mã cá nhân ở Neon Auth |
| Nhật ký kiểm toán | SHA-256 nối chuỗi | không | phát hiện sửa nhật ký |
| Cam kết hạt giống, băm kết quả, khử định danh | SHA-256 kèm muối 256 bit | muối trong cơ sở dữ liệu | công bằng, ẩn danh |
| Thông báo đẩy | ECDSA P-256 (VAPID), mã hoá theo chuẩn Web Push (ECDH P-256, AES-128-GCM) | `VAPID_PRIVATE_KEY` | nội dung thông báo |
| Bản sao lưu | GPG AES-256 | `BACKUP_PASSPHRASE` | toàn bộ dữ liệu |
| Số ngẫu nhiên | CSPRNG của Node và Postgres | | nonce, mã, hạt giống |

Không dùng khoá nào ở trên cho việc khác ngoài cột "Việc". Thứ tự câu hỏi và cách chọn biến thể trong thử thách dùng `random()` của Postgres, không phải việc mật mã.

## Dò mọi chỗ dùng mật mã (ASVS 11.1.3)
`tests/test_av1_tai_lieu.py` quét mã web, mã Python của động cơ được đóng gói và các migration; một tệp mới có lời gọi mật mã quen thuộc, hoặc một hàm băm mới trong migration, mà không có trong bảng dưới thì test đỏ. Test dò theo tên hàm nên không thấy mọi cách gọi, và không soát cách dùng mới trong tệp đã liệt kê.

| Tệp | Dùng |
|---|---|
| `web/src/lib/ma_ca_nhan/ma.ts` | số ngẫu nhiên, HMAC-SHA256, so sánh thời gian hằng |
| `web/src/lib/passkey/bi_mat.ts` | HKDF, HMAC-SHA256, SHA-256, số ngẫu nhiên |
| `web/src/lib/ma_ca_nhan/vao.ts` | HMAC-SHA256 địa chỉ IP |
| `web/src/lib/ma_ca_nhan/mat_khau.ts` | scrypt |
| `web/src/app/[locale]/vao/actions.ts` | số ngẫu nhiên nhận thiết bị |
| `web/src/lib/bao_mat/csp.ts` | nonce |
| `web/src/lib/lam_bai/api.ts` | UUID cho đường dẫn tệp |
| `web/src/lib/phan_bo/ket_qua.ts` | SHA-256 đầu vào |
| `web/src/components/tu_kiem/KiemCamKet.tsx` | SHA-256 kiểm cam kết ở trình duyệt |
| `web/src/app/api/cron/thong-bao/route.ts` | khoá VAPID |
| `web/api/engine/run.py`, `web/api/phan_bo/chay.py` | SHA-256 băm kết quả |

Động cơ đóng gói từ gốc kho: `rbda_priority_pipeline`, `phuong_an_xep`, `fa_bien_ban` (SHA-256); `ma_tra_cuu` (số ngẫu nhiên); `tai_khoan`, `api_dang_ky` (PBKDF2, thuộc tài khoản của kiosk, web không gọi); `api_xuat` (so sánh thời gian hằng).

Migration: `sha256` (cam kết, chuỗi nhật ký, khử định danh), `md5` (chỉ còn trong định nghĩa cũ đã bị migration sau thay; không hàm đang chạy nào dùng), `gen_random_uuid` (nguồn ngẫu nhiên).

## Kế hoạch chuyển thuật toán (ASVS 11.1.4)
| Thuật toán | Trước máy tính lượng tử | Việc sẽ làm |
|---|---|---|
| SHA-256, HMAC-SHA256, HKDF, AES-256, AES-128-GCM (thông báo đẩy), scrypt | còn an toàn với cỡ khoá hiện tại | giữ |
| EdDSA (token), ECDSA P-256 (VAPID), ECDH P-256 (mã hoá thông báo đẩy), trao đổi khoá TLS | bị ảnh hưởng | chuyển khi Neon, trình duyệt và Vercel hỗ trợ thuật toán hậu lượng tử đã chuẩn hoá (ML-KEM, ML-DSA) |

Thời hạn theo dõi theo NIST IR 8547 (đang là dự thảo, mốc xa nhất 2035). Xem lại mỗi năm cùng lịch đổi khoá. Mã băm cá nhân có số phiên bản pepper; đổi thuật toán băm mã thì phải phát lại mã.

## Đổi thuật toán băm (ASVS 11.2.2)
Mỗi dòng `audit_log` có cột `bam_thuat_toan`, mỗi dòng `term_lottery` có cột `cam_ket_thuat_toan`; hiện chỉ nhận `sha256-v1` (migration `20261229160000_av1_phien_ban_thuat_toan.sql`, đã chạy trên Neon chính ngày 27/12/2026). Test `tests/test_av1_phien_ban_thuat_toan.py` kiểm rằng dòng ghi trước khi có cột vẫn kiểm được.

Khi cần đổi, một migration phải làm đủ các bước sau, theo thứ tự:
1. Mở ràng buộc của cột cho phiên bản mới.
2. Cho `app.audit_bam` và `app.bam_cam_ket` chọn cách tính theo phiên bản của từng dòng, đưa phiên bản vào phần được băm của phiên bản mới, giữ nguyên cách tính `sha256-v1`.
3. Thêm cột phiên bản vào danh sách cột bị khoá của `term_lottery`.
4. Sửa phần kiểm cam kết ở trình duyệt (`web/src/components/tu_kiem/KiemCamKet.tsx`), rồi mới đổi mặc định.

Dòng cũ không được băm lại: nhật ký chỉ thêm và cam kết đã công bố.

Chưa có cách đổi tương tự cho: băm kết quả xếp, khử định danh, mật khẩu scrypt, HMAC của mã cá nhân (đổi là phát lại mã), và việc mã hoá lại dữ liệu đang lưu (do nhà cung cấp giữ khoá).
