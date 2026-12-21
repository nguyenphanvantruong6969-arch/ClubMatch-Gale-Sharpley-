# LT — Dữ liệu đang được lưu thế nào, và nâng cấp theo cách các công ty lớn làm

Ngày: 2026-12-20. Phạm vi: web ClubMatch (Neon Postgres + Vercel Blob). Kiosk lưu `app.db` trên máy trường, không đổi.

## 1. Học gì từ công ty lớn (chỉ những gì họ công bố công khai)

Anthropic **không công bố** chi tiết kỹ thuật bên trong của hệ lưu trữ, nên ở đây chỉ chép các **nguyên tắc họ công bố**
trên trang quyền riêng tư (privacy.claude.com), rồi áp vào ClubMatch:

| Nguyên tắc công bố | Áp vào ClubMatch | Trạng thái |
|---|---|---|
| Dữ liệu mã hoá khi truyền và khi lưu | Neon mã hoá ổ đĩa (AES-256) + TLS; bản sao lưu A6 mã hoá GPG AES256 | Đã có |
| Mỗi loại dữ liệu có thời hạn giữ rõ ràng, hết hạn thì tự xoá | Bảng thời hạn + hàm dọn (LT1, mục 3) | **Làm trong LT1** |
| Xoá cuộc trò chuyện: biến mất ngay khỏi giao diện, xoá khỏi hệ thống trong 30 ngày | Yêu cầu xoá dữ liệu học sinh: ẩn ngay, xoá hẳn trong 30 ngày (LT2) | Kế hoạch |
| Dữ liệu dùng cho nghiên cứu được khử định danh | Bản xuất cho nghiên cứu: bỏ tên, thay mã bằng băm có muối (LT3) | Kế hoạch |
| Mặc định nhân viên không đọc được dữ liệu; mọi truy cập đặc biệt đều có lý do và được ghi | Quản trị nền tảng (PA) hiện đọc được mọi trường; cần "mở khoá khẩn" có lý do + ghi nhật ký (LT4) | Kế hoạch |

## 2. Kiểm kê: đang lưu gì (45 bảng, 100 % bật RLS)

| Nhóm | Bảng tiêu biểu | Có dữ liệu cá nhân? | Thời hạn đề xuất |
|---|---|---|---|
| Định danh | `profile`, `membership`, `roster_entry`, `guardian_link` | Có (tên, lớp, mã HS, năm sinh) | Theo thời gian học ở trường + 1 năm (LT2) |
| Học tập | `registration`, `preference`, `attempt`, `answer`, `score`, `attendance_*` | Có | Như trên |
| Kết quả xếp | `allocation_run`, `allocation_result`, `term_lottery`, `placement_change` | Có (gắn mã HS) | Giữ lâu, là bằng chứng công bằng |
| Phản hồi | `appeal`, `result_feedback`, `khao_sat_tuan3` | Có (ý kiến chữ) | 2 năm rồi khử định danh (LT3) |
| Nhật ký | `audit_log` (chỉ thêm), `lan_don_du_lieu` (mới, chỉ thêm) | Có (id người làm) | Giữ lâu |
| **Tạm** | `lan_thu_that_bai`, `invite`, `parent_link_code`, `notification`, `email_quota`, `school_application` | Một phần | **LT1 tự dọn** (mục 3) |
| Tệp | Vercel Blob (`media_object`) | Có thể | Theo học kỳ (LT2) |

Mật khẩu, phiên đăng nhập: do Neon Auth giữ (schema `neon_auth`), ứng dụng không đọc được mật khẩu.

## 3. LT1 — bảng thời hạn cho dữ liệu tạm (đã làm)

| Bảng | Xoá khi | Vì sao an toàn |
|---|---|---|
| `lan_thu_that_bai` | khối đếm cũ hơn 1 ngày | Chỉ dùng chặn dò mã trong 60 phút |
| `invite` | hết hạn ≥ 30 ngày, hoặc dùng hết lượt và tạo ≥ 30 ngày | Không bảng nào trỏ tới; việc xoá vẫn để vết trong `audit_log` (không chứa mã) |
| `parent_link_code` | hết hạn ≥ 30 ngày | Mã 7 ngày, đã vô dụng |
| `notification` | đã đọc và ≥ 180 ngày; mọi thông báo ≥ 365 ngày | Chỉ là chuông nhắc |
| `email_quota` | ngày cũ hơn 90 ngày | Đếm thư mỗi ngày |
| `school_application` | bị từ chối/huỷ, ≥ 180 ngày | Đơn có tên, chức vụ người nộp |

Cách chạy:
- `public.don_du_lieu_het_han()` mặc định **chỉ đếm**; `(false)` mới xoá, trong một giao dịch, ghi một dòng vào
  `lan_don_du_lieu` (chỉ thêm, chỉ quản trị nền tảng đọc). Chế độ chỉ đọc (A6) đang bật thì từ chối.
- Cron hằng ngày (`/api/cron/thong-bao`) chỉ gọi chế độ xoá khi biến môi trường `DON_DU_LIEU=1`.

## 4. Việc tiếp theo

| Mã | Việc | Quy mô | Cần Truong? |
|---|---|---|---|
| LT2 | Xoá dữ liệu một học sinh theo yêu cầu: ẩn ngay, xoá hẳn sau 30 ngày; tệp Blob đi cùng | M | Duyệt chính sách (đụng dữ liệu thật) |
| LT3 | Bản xuất nghiên cứu khử định danh (băm có muối, bỏ chữ tự do, gộp nhóm < 5) | M | Không |
| LT4 | Quản trị nền tảng: mở khoá khẩn có lý do, hết hạn sau 1 giờ, ghi `audit_log` | M | Không |
| LT5 | Diễn tập khôi phục hằng tháng từ bản sao lưu A6, ghi kết quả | S | Không |
| LT6 | Thêm cột `loai_du_lieu` vào danh mục bảng (bảng `danh_muc_du_lieu`) và test: bảng mới phải khai loại + thời hạn | S | Không |

## 5. Cần Truong

1. Đọc bảng thời hạn mục 3; đồng ý thì chạy migration trên nhánh chính và đặt `DON_DU_LIEU=1` trên Vercel.
   Nên chạy thử `select public.don_du_lieu_het_han();` (chỉ đếm) trước để xem số dòng sẽ xoá.
2. Gói Neon hiện chỉ giữ lịch sử khôi phục 6 giờ: cân nhắc nâng gói (tốn tiền).
