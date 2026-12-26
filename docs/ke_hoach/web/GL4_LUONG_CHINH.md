# GL4: đi trọn một học kỳ theo từng vai (25/12/2026)

Mọi dữ liệu ở đây là **MÔ PHỎNG**. Không đọc, ghi hay gửi gì tới học sinh, giáo viên thật.

## Cách làm: cái gì thật, cái gì đóng thế

| Thành phần | Thật hay đóng thế |
|---|---|
| Bản dựng web (`next build` + `next start`), server action, route API | thật |
| Postgres 16 với mọi migration trên `main`, RLS và hàm SQL | thật (Neon chính dùng Postgres 18) |
| Data API | PostgREST 12.2.3 (Docker), **không phải** Data API của Neon |
| Đăng nhập (Neon Auth) | **đóng thế** bởi `web/scripts/gl4/may_thu.py`: JWT HS256 (thật là EdDSA), mã email cố định, không gửi thư |
| Cửa SQL qua HTTPS của máy chủ (`DATABASE_URL`) | **đóng thế** trong cùng tệp; chạy bằng chủ CSDL rồi `set local role service_role` |
| Ba hàm Python (xếp, gợi ý chỉ tiêu, Sổ nhập) | thật, chạy bằng máy chủ HTTP cục bộ thay Vercel |
| Turnstile | khoá thử công khai của Cloudflare, gọi Cloudflare thật |
| Vercel Blob (tệp video, ảnh), PostHog, Brevo, thông báo đẩy | **không có** |

Chạy lại: `bash web/scripts/gl4/chay.sh <thư mục tạm>` rồi `node web/scripts/gl4/quet.cjs <thư mục phiên> <cấu hình.json>`.
Các bước bấm của một học kỳ làm bằng kịch bản Playwright viết tay theo từng bước, **không** đưa vào kho.

## Đã đi qua

Đăng nhập mã email (đóng thế) và mã cá nhân; đăng ký trường; duyệt trường; đồng ý điều khoản; ký thoả thuận dữ liệu; nhập 30 học sinh
bằng CSV; phát mã (PDF); mã mời và duyệt giáo viên; tạo học kỳ, 2 buổi, 7 câu lạc bộ; phiếu thiết lập; 2 thử thách trắc nghiệm, mỗi
cái 10 câu nạp từ tệp; 24 học sinh nộp phiếu; 16 học sinh làm bài; xem nhu cầu; xếp thử bằng động cơ thật (48 lượt, 0 chưa có chỗ);
công bố; kết quả, thông báo, liên kết phụ huynh; điểm danh; báo sai dữ liệu và trả lời; giáo viên chủ nhiệm; đủ 10/10 giai đoạn.

Để không phải chờ các mốc 5 ngày, 48 giờ, 3 ngày, đã **lùi `phase_changed_at` bằng SQL** trên CSDL thử.

**Quét trang:** 84 địa chỉ × 360 và 1280 px = 168 lượt, theo quản trị, giáo viên, học sinh, phụ huynh, quản trị nền tảng và khách.
Không trang nào trả 500, không trang nào tràn ngang. Kết quả quét lại sau khi sửa ghi ở cuối tài liệu.

## Lỗi tìm thấy và đã sửa (mỗi lỗi có test đỏ trước)

1. **Tên học sinh bỏ trống.** Học sinh trong danh sách trường không có hồ sơ tên (cố ý, DT2), tên nằm ở `roster_entry`, nhưng nhiều chỗ
   chỉ đọc hồ sơ. Thấy trên trang thật: phụ huynh thấy «, Lớp 10A2»; quản trị thấy «Học sinh chưa có tên» ở Báo sai dữ liệu; **Sổ nhập tải
   từ web để trống cột Họ tên**. Cùng lỗi trong mã: bảng điểm thử thách, danh sách con có thể xoá, yêu cầu xoá dữ liệu.
2. **Ô chọn giáo viên chỉ hiện 8 ký tự của mã** khi giáo viên đăng nhập bằng mã email (tài khoản không có tên). Trên Neon chính, tài
   khoản duy nhất hiện có cũng để trống tên (đếm, chỉ đọc). Nay hiện tên, hoặc email, chỉ cho quản trị của trường.
3. **Trang Kết quả thử thách nói «đã qua giai đoạn chấm bài»** khi học kỳ còn đang chuẩn bị.

Sửa: migration `web/neon/migrations/20261227120000_gl4_ten_nguoi.sql`, `web/src/lib/hoc_ky/du_lieu.ts`, `web/src/lib/thu_thach/cham_diem.ts`.
Test: `tests/test_gl4_ten_hoc_sinh.py`, `web/tests/gl4_ten_nguoi.test.ts`, `web/tests/gl4_khoa_cham.test.ts`.

**Chưa chạy migration trên Neon chính.** Trước khi chạy: Sổ nhập đã có tên, câu báo đã đúng; năm hàm SQL và tên giáo viên vẫn như cũ.

## Giờ đóng đăng ký (`closes_at`) — quyết định của Truong

- Web **không có chỗ nào để đặt** `opens_at` / `closes_at` của học kỳ: tạo học kỳ chỉ nhập tên. Cột này chỉ có giá trị nếu ghi thẳng
  vào CSDL hoặc sao chép từ nơi khác. Vì thế trên thực tế học sinh **không thấy giờ đóng nào**; cổng đóng khi quản trị bấm chuyển giai đoạn
  (sớm nhất sau 5 ngày mở).
- Thử đặt bằng SQL một giờ đã qua: trang học sinh vừa ghi «Cổng đăng ký đã đóng», vừa cho sửa và nộp lại với câu «còn sửa được đến 24/12»;
  máy chủ vẫn nhận. Phía quản trị không thấy gì khác thường.
- Lựa chọn: (a) để nguyên và bỏ hiển thị giờ đóng; (b) thêm ô đặt giờ đóng, cổng tự đóng; (c) thêm ô đặt giờ dự kiến, ghi rõ là dự kiến.
  Chưa đổi gì.

## Thấy nhưng chưa sửa

- Bước Kiểm tra ghi «Trường có 0 học sinh đang học, mỗi buổi cần ít nhất 0 chỗ» khi 30 học sinh đã nhập nhưng chưa ai đăng nhập: phép đếm
  không tính danh sách trường. Mỗi buổi vẫn bắt buộc có CLB tự do nên không ai bị mất chỗ.
- Sau khi tải PDF mã, trang vẫn hiện «0/30 có mã» và nút «Phát 30 mã» cho tới khi tải lại trang.
- `/favicon.ico` trả 404 (trình duyệt hỏi ở lượt mở đầu). Sửa ở GL8.
- Nhập giáo viên bằng CSV: hàm SQL nhận cột `vai_tro`, web không đọc cột này. Giáo viên hiện vào bằng mã mời.
- **Cho GL7:** danh sách biến môi trường Vercel (chỉ xem tên) **không có `CRON_SECRET`**, nên `/api/cron/thong-bao` trả 503 và thư, thông
  báo theo lịch không được gửi.
- **Cho GL3:** `/api/hoc-ky/[term]/so-nhap` gọi hàm Python theo `req.url`, không qua `gocHamPython` như đường xếp.

## Chưa kiểm

- Đăng nhập thật: Google, thư mã OTP, liên kết Google cho tài khoản mã. Data API và Postgres 18 của Neon.
- Thử thách nộp video hoặc ảnh và hàng đợi chấm (cần Vercel Blob). Câu điền số.
- Vòng 2, đổi CLB, danh sách chờ, đổi chỗ, sự kiện, ban cán sự, khảo sát, xoá dữ liệu: chỉ **mở trang**, chưa thao tác.
- Quản trị nền tảng mở khoá khẩn và chế độ chỉ đọc. Trang bảng điều khiển khi có nhiều trường, nhiều học kỳ.
- Service worker và chế độ ngoại tuyến (chứng chỉ tự ký nên trình duyệt không đăng ký). Tải, độ trễ (GL6).

## Quét lại sau khi sửa

168 lượt, không trang nào 500 hay tràn ngang, không còn chỗ nào ghi «chưa có tên». 5 lượt có ghi chú: `/favicon.ico` 404 (1 lượt), một địa
chỉ tiếng Anh do kịch bản đoán sai `/en/s/.../results` (địa chỉ đúng là `/en/s/.../ket-qua`, 2 lượt), và trang không tồn tại cố ý mở (2 lượt).
