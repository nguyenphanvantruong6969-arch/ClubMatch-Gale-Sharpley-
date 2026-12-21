# PX0 — quét PR #104–#120 (phiên B: phần pháp lý và lời văn)

> Phiên A viết phần giao diện; phiên B (PX4, PX3) thêm phần này. Chỉ đọc danh sách tệp và tiêu đề qua `gh api`, chưa đọc từng diff; ghi rõ chỗ chưa kiểm.

## Phần pháp lý (PX4): PR nào đổi điều Chính sách quyền riêng tư nói
| PR | Việc | Cần cập nhật sau khi gộp |
|---|---|---|
| #109 LT1 | dữ liệu tạm có thời hạn, tự dọn | mục "Giữ bao lâu và xoá": điền thời hạn thật |
| #119 LT2 | xoá dữ liệu một học sinh theo yêu cầu | mục "Quyền của em": nói cách gửi yêu cầu xoá |
| #120 LT3 | bản xuất nghiên cứu đã khử định danh | thêm mục mục đích nghiên cứu và điều kiện khử định danh |
| #110, #113, #115, #117, #118 | mã đăng nhập cá nhân, roster không bắt buộc email, gợi ý gắn Google | mục "thu gì": thêm mã đăng nhập; phụ huynh cần đồng ý như học sinh |
| #104 | dùng khi mất mạng (service worker) | nói rõ trang lưu bộ nhớ đệm gì trên máy |
| #112 | CSP, HSTS | không đổi chữ; kiểm lại PostHog và Turnstile còn được CSP cho phép |

Phiên bản đồng ý (`web/src/lib/dong_y/phien_ban.ts`) giữ `2026-12-draft`. Khi bản chính thức ra, tăng phiên bản để hỏi lại một lần.

## Phần lời văn (PX3): PR thêm khối lời lớn (cần quét sau khi gộp)
#105 BS3 (+102 dòng mỗi ngôn ngữ), #106 BS1 (+66), #107 BS2 (+79), #115 MD3 (+28), #117 MD4 (+34), #119 LT2 (+45). Các khối này nằm ngoài PR PX3; PX3 chỉ sửa bản trên `main`, nên các PR trên cần chạy lại bảng từ vựng `docs/ke_hoach/ux/PX3_TU_VUNG.md` sau khi gộp. Chưa kiểm: lời trong từng PR.
