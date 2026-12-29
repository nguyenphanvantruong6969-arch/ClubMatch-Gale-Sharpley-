# LB4: luồng của trang web và số lần bấm

Yêu cầu (Truong, 2026-12-29): làm một việc gì thì số nút phải bấm tối đa là 4.

## Cách đếm
- Bắt đầu ở trang đầu của cổng, sau khi đăng nhập.
- Mỗi liên kết, hàng gấp phải mở, nút và ô chọn tệp là một lần, tính cả nút gửi cuối. Xoá có xác nhận là hai lần.
- Gõ chữ, đánh dấu ô, chọn trong danh sách là nội dung của việc, không đếm. Thanh bên và menu không được tính là đường tắt.
- Mỗi việc lấy đường ngắn nhất. Trang quản trị đếm riêng từng giai đoạn rồi lấy giai đoạn dài nhất.

## Luồng theo vai
| Vai | Trang đầu | Đi tiếp |
|---|---|---|
| Học sinh | `/s/<trường>` | Đăng ký (chọn, xếp, nộp), Thử thách, kết quả, sự kiện, ban cán sự |
| Giáo viên | `/t/<trường>` | Câu lạc bộ phụ trách, Thử thách (soạn, kết quả, chấm), Điểm danh, Thông báo, Sự kiện |
| Quản trị | `/a/<trường>` | Năm bước xếp câu lạc bộ, Học kỳ, Thành viên; sau công bố có thêm Chỗ trong câu lạc bộ, Hoạt động, Tài liệu |

Vòng đời học kỳ: thiết lập, mở đăng ký, đóng, chạy phân bổ, công bố, khiếu nại, theo dõi, lưu trữ.

## Kết quả đếm (trang thật, dữ liệu giả)
| Số lần bấm | 1 | 2 | 3 | 4 | 5 | 6 | 7 | Tổng |
|---|---|---|---|---|---|---|---|---|
| Trước | 5 | 29 | 46 | 24 | 19 | 13 | 2 | 138 |
| Sau | 5 | 43 | 71 | 42 | 0 | 0 | 0 | 161 |

Tổng tăng vì bộ đếm sau nhìn thêm vài cảnh và biểu mẫu, không phải vì có thêm 23 chức năng.
Phiếu đăng ký đếm riêng (không tính lần chọn câu lạc bộ): trước 2n+1 lần cho n buổi, nay không quá 4 lần với 1 đến 6 buổi.

## Giới hạn
- Chỉ tính học kỳ đang chạy. Việc ở học kỳ cũ có thể tốn thêm một hoặc hai lần bấm.
- Đăng nhập không nằm trong số đếm.

## Đếm lại
Trong `web/`: `npx next build`, `npx vitest run --config scripts/soi/vitest.config.ts`, rồi `node scripts/kiem-lan-bam.mjs --soi scripts/soi/out --bang`.
