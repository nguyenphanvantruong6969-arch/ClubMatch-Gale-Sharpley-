# 05 — Lộ trình: làm gì, theo thứ tự nào, khi nào là xong

Mỗi mục: một nhánh `claude/<ma>-…`, test trước, PR có Before/After, "Defaults I chose", "Needs Truong".
Quy mô: S ≤ 1 ngày, M 2–4 ngày, L ≥ 1 tuần (một phiên agent).

## Mặc định anh chọn (Truong chưa trả lời 6 câu hỏi ngày 2026-12-20; đổi được)

| Câu hỏi | Mặc định | Vì sao an toàn |
|---|---|---|
| Mã là mật khẩu vĩnh viễn hay mã kích hoạt? | Mã **dùng được đến khi admin cấp lại**; sau lần đầu gợi ý (không bắt) gắn passkey/Google | Không khoá ngoài học sinh không có Google |
| Một học kỳ hay nhiều năm? | Gắn với **thành viên của một trường**, qua nhiều học kỳ | Chuyển trường = trường mới phát mã mới |
| Giáo viên dùng mã? | Có, cùng cơ chế | Giảm số luồng phải dạy |
| Phát mã bằng gì? | PDF phiếu theo lớp có QR | Không cần email/Zalo |
| Bỏ Google/email? | **Giữ song song**; admin bắt buộc thêm lớp thứ hai | Không làm hỏng tài khoản đang có |
| Quy mô | ≤ 100 trường, ≤ 5 000 em/trường | Khớp số đo stress test |

## Giai đoạn 1 — Nhanh và nền móng (tuần 1–2)

| Mã | Việc | Quy mô | Xong khi | Phụ thuộc |
|---|---|---|---|---|
| P1 | Đường web JSON → bảng SQLite trực tiếp, bỏ `.xlsx` trung gian (K2) | M | `test_c1_phan_bo_dong_co.py` vẫn trùng khít kiosk; `do_toc_do_xep_web.py` ≤ 0,15 s | — |
| P2 | `ghi_so_nhap` có chế độ không định dạng cho đường máy | S | Tệp tải về cho người vẫn có định dạng | — |
| MD1 | Thư viện mã: sinh, chuẩn hoá, ký tự kiểm tra, HMAC (TS thuần) | S | Test: 1 triệu mã không trùng, mọi lỗi gõ 1 ký tự bị bắt | — |
| BM6 | CSP có nonce + HSTS | S | Không lỗi CSP trên mọi trang (Playwright) | — |
| BM7 | Xử lý cảnh báo Dependabot, `npm audit --audit-level=high` trong CI | S | CI xanh | — |

## Giai đoạn 2 — Đăng nhập bằng mã (tuần 2–4)

| Mã | Việc | Quy mô | Xong khi | Phụ thuộc |
|---|---|---|---|---|
| MD2 | Migration `ma_dang_nhap`; `roster_entry` email tuỳ chọn + vai giáo viên; RLS | M | Test ma trận RLS; thử trên nhánh Neon trước | MD1 |
| MD4a | **Thử nghiệm**: người dùng Neon Auth bóng, đăng nhập email tổng hợp + mật khẩu = mã | S | Có/không làm được, ghi kết quả; nếu không → phương án dự phòng dưới | MD2 |
| MD3 | Phát mã hàng loạt + PDF phiếu theo lớp + cấp lại/thu hồi | M | 800 phiếu < 10 s; mã không xuất hiện trong log | MD2 |
| MD4 | Trang `/vao` + giới hạn tần suất IP/trường/toàn cục (BM3) | M | Phễu PostHog chạy; 1 000 lần dò sai bị chặn | MD4a |
| MD5 | Gắn passkey/Google sau lần đầu | S | — | MD4 |

Phương án dự phòng nếu MD4a thất bại: phiên do máy chủ ký (cookie HttpOnly) + Postgres role riêng với
`set_config('request.jwt.claims')`; tốn hơn, cần thêm test RLS.

## Giai đoạn 3 — Tin cậy và rõ ràng (tuần 4–6)

| Mã | Việc | Quy mô |
|---|---|---|
| BM1 | Passkey/TOTP bắt buộc cho admin trường | M |
| BM2 | Test quét mọi hàm `security definer` (search_path, kiểm quyền, không rò trường khác) | M |
| BM4 | Cam kết–tiết lộ hạt giống + trang "tự kiểm kết quả" | M |
| BM5 | Chuỗi băm trong `audit_log` | S |
| K5 | Bảng kết quả đọc sẵn khi công bố | S |
| UX1 | Trình hướng dẫn 5 bước cho admin + bảng theo dõi % nộp theo lớp | M |
| UX2 | Trang kết quả 1 thẻ + 1 câu lý do mỗi nguyện vọng | S |
| BM8 | Diễn tập khôi phục hằng tháng (script + nhật ký) | S |

## Giai đoạn 4 — Tuỳ chọn (chỉ khi có nhu cầu đo được)

- Tăng tốc `verify_stability` (NumPy/PyPy) nếu trường > 5 000 em.
- Module Rust (PyO3) cho mô phỏng nghiên cứu hàng loạt.
- Redis/Upstash nếu giới hạn tần suất bằng Postgres vượt 1 000 lượt/giây.

## Cần Truong (không làm thay được)

1. Trả lời 6 câu hỏi (hoặc chấp nhận bảng mặc định ở trên).
2. Tạo biến môi trường `MA_DANG_NHAP_PEPPER` (32 byte ngẫu nhiên) trên Vercel — là bí mật, anh không tự đặt.
3. Cân nhắc nâng gói Neon để PITR > 6 giờ (tốn tiền).
4. Đồng ý thêm mã MD/P/BM/UX vào `docs/ke_hoach/SO_DANG_KY_33_MUC.md`.
