# Bàn giao: claude/d1-cong-bang (D1)

- Xong: bảng công bằng cho admin trường (hàm chỉ đọc `cong_bang`), mặc định lần xếp đã chọn (số thật), có thể xem lần xếp thử (ghi rõ là số mô phỏng).
- Đơn vị đếm là một em ở một buổi; "có bốc thăm chạm tới" là dòng kết quả có ít nhất một dòng lý do LOTTERY; "vào nhờ bốc thăm" là dòng LOTTERY được nhận đúng CLB em đang ở.
- Lớp dưới 5 lượt chỉ có tổng số để ảnh chụp màn hình không lộ kết quả từng em.
- Số là của lần xếp gốc, chưa tính đổi chỗ sau công bố (C6, D6).
- Nhánh xếp chồng trên D6 (#90). Sau merge: chạy migration trên nhánh chính Neon.
