# Diễn tập khôi phục hằng tháng (LT5)

Sao lưu chỉ có giá trị khi khôi phục được. Mỗi tháng, workflow `.github/workflows/dien-tap-khoi-phuc.yml` làm lại đúng các bước khôi phục trong [SAO_LUU_KHOI_PHUC.md](SAO_LUU_KHOI_PHUC.md), nhưng vào một Postgres 18 tạm trên máy chạy của GitHub (không đụng Neon):

1. Chọn bản sao lưu `sao-luu-YYYY-MM-DD` mới nhất còn hạn (artifact của `sao-luu.yml`).
2. Tải, kiểm `sha256sum`, giải mã bằng `BACKUP_PASSPHRASE`.
3. `pg_restore` vào CSDL sạch, đo thời gian từ lúc tải tới lúc khôi phục xong (RTO).
4. Chấm điểm bằng `.github/dien_tap_khoi_phuc.py`: số bảng, tổng số dòng, mọi bảng `public` bật RLS, `audit_log` còn trigger chỉ-thêm, mọi hàm SECURITY DEFINER có `search_path` rỗng, tuổi bản sao lưu (RPO) không quá 8 ngày.
5. In một dòng kết quả trong phần Summary của lần chạy; bản giải mã bị `shred` khi xong.

Lịch: 03:00 sáng ngày 2 hằng tháng (giờ Sài Gòn), hoặc bấm **Run workflow** trong tab Actions. Cần secret `BACKUP_PASSPHRASE` (như sao lưu); không cần chuỗi kết nối Neon.

## Ghi kết quả

Sau mỗi lần chạy, chép dòng trong Summary vào bảng dưới (mới nhất ở cuối). Nếu kết quả TRƯỢT: mở issue, sửa nguyên nhân, chạy lại bằng tay.

| Ngày | Bản sao lưu | Tuổi bản (ngày) | Thời gian khôi phục (giây) | Số bảng | Tổng dòng | Kết quả |
|---|---|---:|---:|---:|---:|---|
| 2026-12-26 | sao-luu-2026-12-26 | 0 | 10 | 75 | 8 | DAT |
