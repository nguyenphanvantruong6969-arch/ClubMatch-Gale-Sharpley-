# Sao lưu và khôi phục CSDL (A6)

## Sao lưu hằng tuần

- Workflow `.github/workflows/sao-luu.yml` chạy 02:00 sáng thứ Hai (giờ Sài Gòn), hoặc bấm **Run workflow** trong tab Actions.
- Các bước: `pg_dump` nhánh chính Neon → thử khôi phục vào Postgres 18 sạch → so bảng và số dòng (`.github/sao_luu_kiem.py`) → mã hoá GPG AES256 → lưu artifact `sao-luu-YYYY-MM-DD` 90 ngày.
- Repo công khai: ai đăng nhập GitHub cũng tải được artifact, nên chỉ bản đã mã hoá được tải lên. Bản chưa mã hoá bị `shred` trước bước tải.
- Cần hai secret (Settings → Secrets and variables → Actions):
  - `NEON_BACKUP_DATABASE_URL`: chuỗi kết nối trực tiếp (không có `-pooler` trong tên máy) tới nhánh chính. Nên dùng một vai chỉ đọc riêng cho sao lưu.
  - `BACKUP_PASSPHRASE`: cụm mật khẩu dài (từ 20 ký tự), cất ở nơi khác ngoài GitHub (trình quản lý mật khẩu). Mất cụm này là mất mọi bản sao lưu.
- Thiếu secret thì workflow báo đỏ và ghi rõ tên secret còn thiếu.

## Chế độ chỉ đọc

- Trang `/super` (chỉ platform_admin): bật/tắt, có thể ghi lý do hiện cho mọi người.
- Khi bật: mọi lệnh ghi đến từ người dùng (có JWT) bị CSDL chặn với lỗi `che_do_chi_doc` (trigger `a0_chi_doc` trên mọi bảng `public`), kể cả qua hàm SECURITY DEFINER. Xem trang vẫn được; đầu mỗi cổng có dải thông báo. Việc của máy chủ (`DATABASE_URL`, migration, sao lưu) vẫn chạy.
- Bảng mới ở migration sau phải gọi `select app.gan_chan_chi_doc('public.<bang>');` (test `tests/test_a6_chi_doc.py` bắt lỗi nếu quên).

## Khôi phục

1. Bật chế độ chỉ đọc ở `/super`.
2. Tải artifact từ lần chạy cần dùng, kiểm `sha256sum -c csdl.dump.gpg.sha256`.
3. Giải mã: `gpg --decrypt --output csdl.dump csdl.dump.gpg` (nhập `BACKUP_PASSPHRASE`).
4. Tạo một nhánh Neon mới (không ghi đè nhánh chính), lấy chuỗi kết nối trực tiếp của nhánh đó.
5. `pg_restore --no-owner --no-privileges --dbname="<chuoi nhanh moi>" csdl.dump`, rồi chạy lại các migration trong `web/neon/migrations/` theo thứ tự (idempotent) để dựng lại quyền và policy.
6. So với bản gốc: `NGUON="<chuoi nhanh chinh cu>" DICH="<chuoi nhanh moi>" python .github/sao_luu_kiem.py --nguon-env NGUON --dich-env DICH`. `--nguon` là nhánh chính CŨ (bản gốc), `--dich` là nhánh MỚI vừa khôi phục (mật khẩu đi qua biến môi trường, không nằm trên dòng lệnh). Lệnh thoát với mã 1 khi nhánh mới thiếu bảng hoặc có bảng 0 dòng trong khi nhánh cũ có dữ liệu.
7. Khi đã chắc: đặt nhánh mới làm nhánh mặc định trên Neon (hoặc đổi `DATABASE_URL`/`NEON_DATA_API_URL` trên Vercel), rồi tắt chế độ chỉ đọc. Bước đổi nhánh và xoá nhánh cũ cần người phụ trách đồng ý.
