# Bàn giao: claude/c1-phan-bo (C1)

- Xong: xếp CLB trên web bằng ĐÚNG động cơ kiosk (`web/api/phan_bo/chay.py`), lưu mỗi lần xếp (`allocation_run`, `allocation_result`), hạt giống bốc thăm khoá theo học kỳ (`term_lottery`), trang admin `/a/[org]/hoc-ky/[term]/phan-bo` (xếp thử, so sánh, chọn lần mới nhất).
- Bất biến: cùng kết quả với kiosk (test trùng khít 3 seed, gồm `fa_ly_do`); ghi kết quả chỉ qua hàm `service_role` `ghi_lan_xep` (một giao dịch); hạt giống do máy chủ sinh và khoá, admin không chọn được.
- Luồng giai đoạn: đóng cổng (CLOSED) -> xếp thử bao nhiêu lần cũng được -> chọn lần mới nhất (`chon_lan_xep`, đặt `allocation_done_at`) -> chuyển ALLOCATED -> PUBLISHED như cũ. Học sinh chỉ thấy kết quả của mình từ PUBLISHED (trang kết quả là C2).
- Hàm Python gọi từ server action bằng địa chỉ của chính trang; nếu đặt `VERCEL_AUTOMATION_BYPASS_SECRET` thì gửi kèm để qua Vercel Authentication.
- Nhánh xếp chồng trên B2 (#83); merge theo thứ tự A5 → A7 → A6 → B1 → B2 → C1. Sau merge: chạy migration trên nhánh chính Neon.
