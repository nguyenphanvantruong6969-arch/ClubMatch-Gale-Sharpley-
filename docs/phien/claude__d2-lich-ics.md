# Bàn giao: claude/d2-lich-ics (D2)

- Xong: admin đặt khoảng ngày sinh hoạt, thứ và giờ từng buổi; học sinh và giáo viên CLB tải tệp .ics (sự kiện lặp hằng tuần) sau khi công bố.
- Thứ của lịch lưu riêng ở `day_time.thu` (1 = thứ Hai) vì `session_day.weekday` trên trang học kỳ chỉ là số 1..7 không ghi rõ nghĩa.
- Chỉ tải về một lần, chưa có đường dẫn đăng ký (webcal) tự cập nhật: cần token riêng cho từng người, để sau. Em đổi chỗ thì tải lại.
- Chưa bỏ các ngày nghỉ (Tết, thi): có thể thêm EXDATE sau.
- Nhánh xếp chồng trên D1 (#91). Sau merge: chạy migration trên nhánh chính Neon.
