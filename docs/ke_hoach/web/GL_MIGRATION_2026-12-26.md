# Chạy migration GL3 đến GL6 trên Neon chính (26/12/2026)

**Trạng thái: ĐÃ CHẠY trên Neon chính ngày 26/12/2026** (Truong: «Chạy GL3 đến GL6»).

## Sao lưu
- Snapshot `truoc-gl3-gl6-2026-12-26` (`snap-lucky-surf-bilti08g`) của nhánh `production`, tạo 00:33 UTC 26/12.
- Lúc sao lưu: 0 trường, 0 thành viên, 0 học kỳ, 1 tài khoản.

## Thứ tự chạy (một giao dịch)
1. `20261226130000_gl3_pa_mo_khoa.sql`
2. `20261227100000_gl5_khoa_dong_cong.sql`
3. `20261227110000_gl6_chi_muc_nguyen_vong.sql`
4. `20261227120000_gl4_ten_nguoi.sql`

Không có `drop`, `truncate` hay xoá dữ liệu; chỉ thay 10 hàm, thêm 3 hàm và 1 chỉ mục.

## Đã kiểm
- 11 hàm liên quan trên Neon chính trùng khớp với bản dựng cục bộ từ kho (so `md5` thân hàm), tổng số hàm `app` + `public` cùng là 337.
- Chạy thử trên Postgres 16 cục bộ: áp được, chạy lần hai vẫn được, kèm cả NC1 cũng được. Neon chính dùng Postgres 18.
- Hoàn tác `GL_HOAN_TAC_GL3_GL6.sql`: áp rồi hoàn tác trả đúng thân hàm, quyền và chỉ mục như trước.
- Không thử trên nhánh Neon: dự án đã đủ 10 nhánh.

## Lưu ý
- NC1 (`20261227100000_nc1_ngay_nghi.sql`, PR #188) **cũng chưa chạy** trên Neon chính, không nằm trong yêu cầu lần này.
- Ưu tiên hoàn tác bằng tệp SQL. Khôi phục snapshot có thể cần một nhánh mới, mà dự án đã đủ nhánh.

## Sau khi chạy
- 20 câu lệnh trong một giao dịch, không lỗi. Số hàm `app` + `public`: 337 → 340.
- 13 hàm (thân hàm, quyền gọi, `security definer`) trùng khớp bản dựng cục bộ; chỉ mục `preference_club_idx` đã có.
- Đã làm mới bộ đệm cấu trúc của Data API; cài đặt Data API không đổi.
- Vercel: không có lỗi chạy trong 2 giờ quanh lúc đó. **Chưa** đăng nhập web thật để thử các chức năng.
- NC1 chưa nằm trong lần chạy này; đã chạy riêng, xem mục dưới.

## NC1, chạy riêng sau đó (26/12/2026, Truong: «Chạy NC1»)

`20261227100000_nc1_ngay_nghi.sql` **ĐÃ CHẠY trên Neon chính**, một giao dịch.

- Sao lưu: **không tạo được snapshot mới** (Neon chỉ cho một snapshot thủ công, chỗ đó đang giữ bản trước GL3; không xoá). Thay bằng tệp `GL_HOAN_TAC_NC1.sql`; Neon giữ lịch sử khôi phục 6 giờ.
- Snapshot `truoc-gl3-gl6-2026-12-26` tạo trước cả GL3 đến GL6: khôi phục nó sẽ mất luôn GL3 đến GL6.
- Trước khi chạy: 8 hàm sắp thay trùng khớp bản cục bộ; 340 hàm, 128 trigger, chưa có bảng `term_ngay_nghi`.
- Thử cục bộ: áp NC1 rồi hoàn tác trả đúng trạng thái cũ.
- Sau khi chạy: 14 hàm (thân hàm, quyền gọi, `security definer`, `search_path`) trùng khớp bản cục bộ; 346 hàm, 129 trigger; bảng bật RLS, `anonymous` và `authenticated` không có quyền trực tiếp; có chỉ mục và trigger chế độ chỉ đọc.
- Đã làm mới bộ đệm Data API, cài đặt không đổi. Vercel không có lỗi chạy trong 1 giờ.
- **Chưa** đăng nhập web thật để thử nhập ngày nghỉ.
