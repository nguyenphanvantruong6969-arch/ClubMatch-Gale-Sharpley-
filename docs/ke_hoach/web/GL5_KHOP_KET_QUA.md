# GL5: kết quả xếp web so với kiosk, và thao tác cùng lúc (25/12/2026)

Mọi dữ liệu ở đây là **MÔ PHỎNG**.

## Đã kiểm gì, bằng cách nào

| Việc | Cách | Kết quả |
|---|---|---|
| Web ra cùng kết quả với kiosk | `tests/test_gl5_khop_nhieu_bo.py`: 6 bộ (30 tới 200 học sinh, 1 tới 3 buổi, CLB Tự do / Giới hạn / Tuyển chọn, có và không thi, điểm hoà; 2 bộ có chỗ giữ). So từng dòng `match_results` và số bốc thăm | Khớp 6/6 |
| Bản sao động cơ đúng với nguồn | Cùng test: tạo lại bằng `dong_goi_dong_co.py`, chạy đường web ở tiến trình riêng chỉ thấy `web/api/_dong_co/`. Thư mục này không nằm trong git, Vercel tạo lại mỗi lần dựng | Đúng |
| Thứ tự buổi, mã CLB, thứ tự dòng (web đặt khác kiosk) | Thử tạm 40 bộ ngẫu nhiên: đảo thứ tự buổi, đổi mã CLB, xáo học sinh và CLB (không đưa vào kho) | 0/40 bộ đổi kết quả |
| Hai người thao tác cùng lúc | `tests/test_gl5_dong_thoi.py`: 12 tình huống, mỗi tình huống hai kết nối Postgres 16 thật; giao dịch đầu giữ 2 giây chưa commit | 10 đạt ngay, 2 đỏ (lỗi 3), sau sửa 12 đạt |
| Trường lớn | Gọi Data API thật của Neon **không đăng nhập** với danh sách uuid dài dần (chỉ đọc); chạy động cơ cục bộ với 400 tới 1200 học sinh | Lỗi 1 |

Đường kiosk của 4 bộ không giữ chỗ là đúng đường người dùng (bảng `dk_*` rồi "Chốt và xếp"). Kiosk không có màn đăng ký giữ chỗ nên
2 bộ còn lại đi đường nhập Sổ nhập rồi chạy xếp; hai phía dùng chung mã đổi JSON thành Sổ nhập.

## Lỗi tìm thấy và đã sửa

1. **Nặng. Trường từ khoảng 400 học sinh không xếp được và không xuất được Sổ nhập.** Web đọc tên học sinh bằng một địa chỉ
   `profile?user_id=in.(<mọi uuid>)`. Máy chủ Data API của Neon trả `431` từ khoảng 16 KB (430 uuid còn nhận, 440 bị từ chối, chưa tính
   header đăng nhập), người dùng chỉ thấy lỗi chung. Sửa: `chonTheoDanhSach` chia nhỏ (cả danh sách giáo viên phụ trách và ô dán mã học sinh).
   Test: `web/tests/gl5_url_dai.test.ts`.
2. **Bài thử thách đã nộp mà chưa chấm bị coi là "không thi".** Kiosk từ chối "Chốt và xếp" (`dk_thieu_diem`); web vẫn xếp và loại em đó
   khỏi CLB Tuyển chọn. Sửa: web từ chối xếp thử với mã `thieu_diem_cham`, chỉ tính CLB em còn chọn. Test: `web/tests/gl5_bai_chua_cham.test.ts`.
3. **Phiếu đã nộp vẫn sửa được sau khi đóng cổng** nếu học sinh bấm đúng lúc quản trị đang chuyển giai đoạn (`luu_dang_ky` đọc giai đoạn
   mà không khoá). Sửa: migration `20261227100000_gl5_khoa_dong_cong.sql` (khoá chia sẻ trên học kỳ). **Chưa chạy trên Neon chính.**

## Chưa kiểm, hoặc biết mà chưa sửa

- **Chưa thử trên Neon**: dự án đã hết hạn mức số nhánh (`branches limit exceeded`), nên không tạo được `thu-gl-b`. Migration chỉ thử trên
  Postgres 16 cục bộ (Neon chính đang dùng Postgres 18).
- **Chưa đi trọn đường web có đăng nhập với 800 học sinh** (trang → Data API → hàm Python → ghi). Lỗi 1 được chứng minh bằng yêu cầu
  không đăng nhập và test giả lập.
- Phản hồi của hàm xếp: 1,6 MB (800 em, 2 buổi), 3,1 MB (800 em, 5 buổi), 4,9 MB (1200 em, 5 buổi). Vercel giới hạn 4,5 MB, nên trường
  cỡ 1100 em trở lên học 5 buổi sẽ lỗi. Chưa sửa (ngoài mục tiêu 800 em).
- Đường ghi thẳng bằng Data API (không qua `luu_dang_ky`) vẫn kiểm giai đoạn theo ảnh chụp lúc câu lệnh bắt đầu; muốn lọt phải cố ý gọi
  đúng trong vài mili giây lúc đóng cổng. Chưa sửa.
- `closes_at` hiện cho học sinh là "giờ đóng" nhưng không tự đóng: cổng chỉ đóng khi quản trị chuyển giai đoạn.
- Hai quản trị cùng sửa một CLB, hay hai giáo viên cùng chấm một bài: người ghi sau thắng, không cảnh báo. Chưa viết test.
- Vòng 2 / đổi CLB và nút "Tải Sổ nhập" chưa chặn bài chưa chấm (Sổ nhập xuất ra sẽ ghi em đó là không thi).
- Data API chưa đặt `db_max_rows` (mặc định không giới hạn). Nếu sau này đặt, web sẽ đọc thiếu dòng mà không báo: đừng đặt.

## Cần Truong

- Duyệt chạy `20261227100000_gl5_khoa_dong_cong.sql` trên Neon chính (chỉ thêm một hàm khoá và thay `luu_dang_ky`).
- Nếu muốn thử trên Neon trước: dọn bớt nhánh thử cũ (Claude không tự xoá nhánh).
