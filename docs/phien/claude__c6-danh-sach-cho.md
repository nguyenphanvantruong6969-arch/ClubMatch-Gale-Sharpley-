# Bàn giao: claude/c6-danh-sach-cho (C6)

- Xong: lời mời từ danh sách chờ (48 giờ), nhận / từ chối, trả chỗ, mời lại tự động khi có chỗ trống (trả chỗ, từ chối, hết hạn, nhận chỗ khác, admin tăng sức chứa rồi bấm "Mời ngay"); trang admin danh sách chờ; mục học sinh trên trang kết quả; cron quét hết hạn.
- Lần xếp đã chọn không bao giờ bị sửa: chỗ hiện tại = `placement_change` mới nhất, không có thì kết quả gốc (`app.cho_hien_tai`). D6 (trả chỗ sau vắng) sẽ thêm lý do `vang` vào `placement_change`.
- Hết hạn chạy mỗi khi có người trả lời / trả chỗ / admin mở trang, và mỗi lần cron B2 chạy (cron cần `CRON_SECRET`; xem bàn giao B2). Trang học sinh hiện lời mời quá hạn là "Đã hết hạn" ngay cả khi chưa quét.
- Chỉ CLB LIMITED / SELECTIVE có sức chứa mới có danh sách chờ; CLB tự do không.
- Nhánh xếp chồng trên C5 (#88). Sau merge: chạy migration trên nhánh chính Neon.
