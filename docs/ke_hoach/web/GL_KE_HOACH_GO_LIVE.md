# GL: Kế hoạch audit trước khi mở web (25/12/2026)

Truong chọn (25/12/2026): đi theo thứ tự dưới đây; thấy lỗi thì sửa luôn, mỗi phần một PR; mở thử trước cho **một lớp hoặc nhóm nhỏ**; làm càng nhanh càng tốt nhưng giữ chất lượng; Claude tự chạy.

Thứ tự xếp theo mức thiệt hại nếu hỏng: mất dữ liệu, lộ dữ liệu, trang hỏng, kết quả sai, chậm, không biết là hỏng, chưa đẹp. GL2 đến GL4 là bắt buộc trước khi mở thử; GL5 bắt buộc trước khi công bố kết quả thật.

| Mã | Phần | Việc | Đạt khi | Cỡ |
|---|---|---|---|---|
| GL1 | Sửa ngay | `/notifications` hỏng với người có thông báo chưa đọc; kế hoạch này | Test đỏ trước, xanh sau; trang thật hết lỗi | S |
| GL2 | Sao lưu, khôi phục | Workflow `sao-luu.yml` chưa từng chạy xong; nhịp sao lưu; diễn tập khôi phục | Một bản sao lưu xanh và một lần khôi phục đạt, ghi vào `DIEN_TAP_KHOI_PHUC.md` | S |
| GL3 | Phân quyền | Mọi hàm `SECURITY DEFINER`, server action, route API: người trường khác và vai thấp hơn bị chặn; secret; tệp dữ liệu trong repo công khai | Bảng hàm và kết quả; mỗi lỗ hổng có test | L |
| GL4 | Luồng chính | Đi hết một học kỳ trên bản dựng thật theo vai quản trị, giáo viên, học sinh, phụ huynh | Không trang nào 500 | M |
| GL5 | Kết quả xếp | Cùng dữ liệu thì web và kiosk ra cùng kết quả; hai người thao tác cùng lúc | Khớp từng dòng; test đồng thời xanh | M |
| GL6 | Tải | Mô phỏng 50 học sinh nộp phiếu trong 1 phút trên nhánh Neon thử; khoá ngoại thiếu chỉ mục; lời gọi tuần tự | p95 dưới 1 giây, 0 lỗi (ngưỡng do Claude chọn) | M |
| GL7 | Giám sát, quay lui | Lỗi máy chủ có cảnh báo; lịch nhắc; các bước quay lui bản Vercel | Lỗi thử báo tới nơi; quay lui đã tập một lần | S |
| GL8 | Giao diện | Trợ năng, tốc độ tải trang, SEO | Danh sách kiểm mục 8 của `DESIGN.md` | S |

## Số đo ban đầu (chỉ đọc, 25/12/2026)
- Neon chính: 0 trường, 0 thành viên, 0 học kỳ. 74/74 bảng `public` bật RLS. Lịch sử khôi phục 6 giờ.
- `sao-luu.yml`: 2 lần chạy theo lịch, cả 2 dừng ở bước kiểm secret (thiếu `NEON_BACKUP_DATABASE_URL`, `BACKUP_PASSPHRASE`).
- 202 hàm `SECURITY DEFINER` trong `public`; người đã đăng nhập gọi được 171, người chưa đăng nhập gọi được 1 (`tu_kiem_ket_qua`, cố ý, BM4). 171 hàm này đều đặt `search_path` rỗng. Lọc theo từ khoá còn 22 hàm không thấy câu kiểm quyền trực tiếp; đọc tay cả 22 thì đều kiểm qua hàm phụ. 149 hàm còn lại CHƯA đọc tay (GL3).
- 73 khoá ngoại không có chỉ mục bắt đầu bằng cột đó (GL6 xét cái nào đáng thêm).
- Vercel, 7 ngày: 1 nhóm lỗi, chính là GL1.

## Cần Truong
- GL2: đặt hai secret ở GitHub (Settings, Secrets and variables, Actions), theo `docs/huong_dan/SAO_LUU_KHOI_PHUC.md`.
- Mọi migration trên Neon chính vẫn chờ Truong duyệt.
