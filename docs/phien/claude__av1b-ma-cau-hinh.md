# claude/av1b-ma-cau-hinh: bàn giao

- Mục: AV1 lô B. Nhánh xếp trên `claude/av1-asvs` (PR #202); gộp A trước. Phiên điều phối gộp.
- Xong đợt đầu: xem `CHANGELOG.md` mục AV1 lô B và cột `trang_thai` trong `docs/bao_mat/ASVS_5_0.csv`.
- Còn lại: mọi dòng `mot_phan` / `chua_dat` có `lo` = B.
- Tránh các tệp DN1 đang sửa: SignInForm, sign-in/actions, lib/auth/flows, neon-api, vao, gan_actions. Sau khi DN1 gộp: đổi tên cookie của đường vào bằng mã.
- Cần Truong: cho phép đổi biểu thức sinh hạt giống (test_bm4 K4) để bỏ MD5; đổi chế độ mã hoá bản sao lưu (11.3.x); duyệt chạy migration trên Neon chính.

## Nhánh claude/av1b2-ma-cau-hinh (xếp trên nhánh này)

- Đợt ba của lô B: 3.4.3, 3.4.6, 13.4.7 đạt; 14.3.1 làm thêm một phần. Gộp sau #204.
- Sao lưu: giữ nguyên cách mã hoá. Seed MD5 và migration trên Neon chính: chờ Truong qua phiên điều phối.
