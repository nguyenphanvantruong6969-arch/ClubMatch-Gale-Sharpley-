# Phân loại và bảo vệ dữ liệu (ASVS 14.1.1, 14.1.2, 14.2.3)

Mô tả hệ thống ngày 26/12/2026. Phần lớn người dùng là trẻ vị thành niên.

## Ba mức
| Mức | Gồm |
|---|---|
| 1, bí mật hệ thống và xác thực | mã cá nhân và bản băm, cookie phiên, token, bí mật ở biến môi trường, đáp án, hạt giống trước công bố, muối |
| 2, dữ liệu cá nhân | họ tên, email, lớp, mã học sinh, năm sinh, liên kết phụ huynh, nguyện vọng, điểm, huy chương, kết quả, khiếu nại, khảo sát, bài quay và ảnh, điểm danh, nhật ký kiểm toán, địa chỉ IP (chỉ dạng băm) |
| 3, không nhạy cảm | tên câu lạc bộ, lịch, nội dung trang công khai, số liệu gộp không chỉ ra ai |

Base64 và nội dung JWT tính như dữ liệu rõ.

## Yêu cầu theo mức
| Yêu cầu | Mức 1 | Mức 2 |
|---|---|---|
| Truyền | TLS | TLS |
| Lưu | chỉ dạng băm hoặc trong kho bí mật; mã hoá đĩa | mã hoá đĩa của nhà cung cấp; tệp ở kho riêng tư |
| Toàn vẹn | đổi qua hàm | nhật ký kiểm toán có chuỗi băm cho thao tác quản trị |
| Truy cập | chỉ máy chủ; riêng hạt giống bốc thăm thì quản trị trường đọc được (bằng chứng công bằng) | RLS theo `PHAN_QUYEN.md`; PA cần mở khoá có lý do |
| Nhật ký | không bao giờ ghi | không ghi vào log máy chủ hay công cụ lỗi; `audit_log` giữ giá trị trước và sau, chỉ quản trị đọc |
| Bên ngoài | không gửi | chỉ bên xử lý cần thiết: Neon, Vercel (lưu và chạy), Brevo (email và nội dung thư), dịch vụ đẩy (nội dung mã hoá), Cloudflare (IP khi kiểm Turnstile) |
| Đo lường | không gửi | PostHog không nhận tên, email, mã, chuỗi truy vấn, thông điệp lỗi |
| Giữ và xoá | hết hạn thì vô hiệu | theo bảng thời hạn trong `docs/ke_hoach/LT_LUU_TRU_DU_LIEU.md`; xoá theo yêu cầu: ẩn ngay, xoá hẳn sau 30 ngày |
| Sao lưu | GPG AES-256 | GPG AES-256, giữ 90 ngày |
| Nghiên cứu | không xuất | khử định danh, muối mới mỗi lần xuất |

## Chưa thực hiện đúng (ASVS 14.2.4)
Việc tự xoá theo bảng thời hạn đang tắt (`DON_DU_LIEU` chưa bật), nên dữ liệu hết hạn vẫn còn.

## Tối thiểu hoá khi xử lý (ASVS 11.7.2)
- Truy vấn chỉ chọn cột cần; mã cá nhân không được lưu, chỉ bản băm; danh sách mã chỉ hiện 4 ký tự cuối.
- Bản xuất nghiên cứu khử định danh ngay trong cơ sở dữ liệu. Gói tự kiểm khử định danh trong hàm Python (hàm này nhận dữ liệu thật) trước khi được lưu.
- Dữ liệu trong bộ nhớ của hàm chỉ tồn tại trong một yêu cầu; chưa có biện pháp xoá bộ nhớ chủ động.
