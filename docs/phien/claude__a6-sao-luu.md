# Bàn giao: claude/a6-sao-luu (A6)

- Xong: workflow sao lưu hằng tuần (dump, thử khôi phục, so bảng/dòng, mã hoá, artifact 90 ngày); chế độ chỉ đọc (bảng `app_setting`, hàm `dat_che_do_chi_doc`, trigger `a0_chi_doc`, nút ở `/super`, dải thông báo ở các cổng).
- Cần Truong: đặt secret `NEON_BACKUP_DATABASE_URL` và `BACKUP_PASSPHRASE`; chạy tay workflow một lần để kiểm.
- Luật mới cho migration sau: bảng mới gọi `select app.gan_chan_chi_doc('public.<bang>');`.
- Nhánh xếp chồng trên A7 (#80) và A5 (#77); merge theo thứ tự A5 → A7 → A6. Sau merge: chạy migration trên nhánh chính Neon.
