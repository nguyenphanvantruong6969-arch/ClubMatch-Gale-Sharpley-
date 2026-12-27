# Bàn giao nhánh claude/av1w-prb (AV1, PR B)

## Đã làm
- Bốn migration `20261229180000` (hạn mức tệp), `20261229190000` (báo cấp lại mã), `20261229200000` (đóng phiên), `20261229210000` (nhịp thao tác); test `tests/test_av1_prb.py`.
- Web: kiểm hạn mức khi xác nhận tệp, thư `cap_lai_ma` trong cron, mục "Phiên đăng nhập" ở trang Thành viên, kiểm nhịp trước ba loại thao tác; test `web/tests/av1w_prb.test.ts`.
- Mọi lời gọi hàm mới đều chạy tiếp như cũ khi cơ sở dữ liệu chưa có hàm.
- Đã xem trang Thành viên ở 360 và 1280 px (dữ liệu giả): không tràn ngang.

## Chưa làm / chờ
- Chờ Truong duyệt chữ mới; phiên điều phối không merge trước đó.
- Chưa migration nào chạy trên Neon chính; các dòng 2.4.1, 5.2.4, 6.3.7, 7.4.5 giữ `mot_phan`.
- Mức 30 tệp và 300 MB chưa đo trên bài làm thật.
- Nếu #246 merge trước: merge main vào nhánh này, chú ý `web/src/lib/lam_bai/api.ts`.
- Lựa chọn mặc định: hạn mức tính theo học kỳ, chỉ tính tệp mới nhất của mỗi câu; tệp đã thay và chỗ chưa xác nhận có trần 60 tệp, 1 GiB trong 24 giờ; thư cấp lại mã tối đa 30 mỗi ngày; ghi lại đúng đăng ký thông báo đẩy đã có thì không tính vào nhịp.
