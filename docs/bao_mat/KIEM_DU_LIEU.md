# Luật kiểm dữ liệu vào của web (ASVS 2.1.1)

Mô tả hệ thống ngày 26/12/2026. Nguồn đúng cuối cùng là hàm SQL và ràng buộc `check` trong `web/neon/migrations/`; kiểm ở trình duyệt chỉ để báo sớm, máy chủ kiểm lại.

## Nguyên tắc
- Kiểm ở máy chủ (Server Action, route, hàm SQL); không tin giá trị từ trình duyệt.
- Kiểm dương: giá trị phải đúng dạng hoặc thuộc danh sách cho phép, sai thì từ chối (mã lỗi, không sửa hộ), trừ các chuẩn hoá nêu dưới.
- Câu SQL luôn dùng tham số, không ghép chuỗi.

## Định danh và đăng nhập
| Dữ liệu | Luật | Nơi kiểm |
|---|---|---|
| Email | cắt khoảng trắng, chữ thường, tối đa 254, dạng `a@b.cc` | `web/src/lib/auth/validate.ts`, ràng buộc SQL |
| Mã đăng nhập qua email | đúng 6 chữ số (bỏ khoảng trắng) | `validate.ts` |
| Mã cá nhân | chuẩn hoá (chữ hoa, bỏ gạch và cách, O thành 0, I và L thành 1), 16 ký tự Crockford, có ký tự kiểm tra | `web/src/lib/ma_ca_nhan/ma_chung.ts` |
| Mã Turnstile | tối đa 2048 ký tự, kiểm với Cloudflare ở máy chủ | `web/src/lib/auth/turnstile.ts` |
| Đường quay lại `next` | chỉ đường dẫn cùng gốc, tối đa 512, không `..`, không ký tự điều khiển | `web/src/lib/auth/safe-next.ts` |
| Nhà đăng nhập ngoài | danh sách cho phép (`google`, `microsoft`) | `web/src/lib/auth/nha_cung_cap.ts` |
| UUID | dạng 8-4-4-4-12 hệ 16 | `web/src/lib/portal/dieu_huong.ts`, kiểu `uuid` của Postgres |
| Tên đường dẫn trường (slug) | chữ thường, số, gạch nối, 2 đến 63 ký tự | `dieu_huong.ts`, ràng buộc SQL |

## Văn bản và số
| Dữ liệu | Luật |
|---|---|
| Tên người, tên trường | tối đa 200 (tên trường 3 đến 200) |
| Lớp, mã học sinh | tối đa 64; mã học sinh chỉ gồm chữ, số, `. _ -` |
| Thông báo câu lạc bộ | tiêu đề 1 đến 120, nội dung 1 đến 2000 |
| Khiếu nại | 10 đến 1000 |
| Nhật ký buổi, sự kiện | nội dung tối đa 2000, địa điểm 120, lý do 500 |
| Ghi chú, khảo sát | ghi chú 1000, nhận xét 300 |
| Thứ hạng nguyện vọng | số nguyên 1 đến 10 |
| Điểm | số 0 đến 10 |
| Sức chứa, số phút, thứ trong tuần | khoảng cho phép đặt trong ràng buộc `check` |
| Ngày | dạng `YYYY-MM-DD`, kiểu `date` của Postgres |
| Lựa chọn cố định (vai, huy chương, giai đoạn) | chỉ giá trị trong danh sách |

## Tệp và dữ liệu hàng loạt
| Đầu vào | Loại | Giới hạn | Kiểm |
|---|---|---|---|
| Danh sách học sinh | CSV | 5000 dòng | đọc theo RFC 4180, từng cột theo luật trên; hàm `nhap_danh_sach` kiểm lại |
| Điểm thử thách | CSV | 1 000 000 byte, 5000 dòng | `web/src/lib/thu_thach/diem.ts`, hàm `nhap_diem_csv` |
| Ngân hàng câu hỏi | JSON | 400 000 ký tự, 300 câu, 2 đến 6 đáp án | `web/src/lib/thu_thach/ngan_hang.ts` |
| Bài quay, ảnh | video hoặc ảnh trong danh sách MIME | 30 MiB, video tối đa 30 giây | token tải lên giới hạn loại và cỡ; byte đầu phải khớp loại (`web/src/lib/lam_bai/noi_dung_tep.ts`) |
| Địa chỉ nhận thông báo đẩy | URL | `https`, tối đa 1000, máy chủ đẩy trong danh sách cho phép | `web/src/lib/thong_bao/push_khach.ts` |

Khi thêm trường dữ liệu mới: thêm ràng buộc trong SQL, thêm dòng vào bảng này.

## Nhất quán giữa các trường (ASVS 2.1.2)
Kiểm trong hàm SQL và ràng buộc, lỗi thì không ghi gì.

| Luật | Áp ở |
|---|---|
| Buổi, câu lạc bộ, phiếu, huy chương phải cùng một học kỳ | khoá ngoại ghép và hàm ghi |
| Nguyện vọng của một buổi chỉ chọn câu lạc bộ của buổi đó, mỗi thứ hạng một lần | `luu_dang_ky` |
| Phiếu chỉ sửa khi học kỳ ở giai đoạn `OPEN`; người ghi phải là chủ phiếu | policy RLS |
| Giai đoạn học kỳ chỉ đổi theo bước cho phép | `chuyen_giai_doan`, `kiem_tra_chuyen` |
| Ngày buổi, ngày nghỉ, ngày sự kiện phải nằm trong khoảng cho phép của lịch học kỳ | hàm lịch và nhật ký buổi |
| Nhóm dự trữ chỉ nhận thành viên của cùng học kỳ | `reserve_member_ok` |
| Kết quả xếp chỉ công bố được khi dữ liệu đầu vào chưa đổi từ lúc xếp | dấu vân tay trong `allocation_run` |

## Giới hạn nghiệp vụ (ASVS 2.1.3, 2.3.2)
| Việc | Giới hạn | Tính theo |
|---|---|---|
| Nguyện vọng | 10 mỗi buổi | học sinh |
| Khiếu nại | 3 | học sinh, mỗi học kỳ |
| Mã phụ huynh còn hiệu lực | 5 | học sinh, mỗi trường |
| Đơn đăng ký trường | 3 trong 30 ngày | người nộp |
| Xếp, xếp thử | 20 trong 1 giờ, hỏi trước khi động cơ chạy và hỏi lại khi ghi | học kỳ |
| Xếp lại vòng 2 | 20 trong 1 giờ, hỏi khi ghi | học kỳ |
| Bản nháp thông báo của ban cán sự | 5 | câu lạc bộ |
| Đề xuất sự kiện đang chờ | 10 | câu lạc bộ |
| Thông báo câu lạc bộ | 10 trong 24 giờ | câu lạc bộ |
| Ngày nghỉ | 30 | học kỳ |
| Vào bằng mã thành công | 3000 mỗi giờ | trường |
| Sức chứa câu lạc bộ | không nhận quá số chỗ | câu lạc bộ |
| Thư gửi đi | trần mỗi ngày (`email_quota`) | toàn hệ thống |

Giới hạn thử sai khi đăng nhập: `XAC_THUC.md`.

## Tệp tải lên (ASVS 5.1.1)
Loại, phần mở rộng và cỡ tối đa: bảng "Tệp và dữ liệu hàng loạt" ở trên. Ứng dụng không nhận tệp nén nên không có cỡ sau giải nén.

Cách giữ an toàn cho người tải về:
- Tệp bài làm nằm ở kho riêng tư, chỉ tải qua `/api/media/...` sau khi hàm `media_read_ok` cho phép.
- Byte đầu không khớp loại đã khai, cỡ sai hoặc loại ngoài danh sách: không ghi sổ, nên không ai tải lại được.
- Phản hồi phục vụ tệp có CSP `sandbox`, `nosniff`, không lưu đệm công khai.
- Không có quét mã độc. CSV và JSON được phân tích thành dữ liệu, không lưu nguyên tệp.

## Test giữ việc kiểm đầu vào (ASVS 2.2.1)
`web/tests/av1l_dau_vao.test.ts` gọi mọi server action với từng ô sai dạng và ghi lại những gì gửi tới Data API. Chỉ các ô trong danh sách `DI_NGUYEN` (chữ tự do, ngày giờ, mã câu hỏi) được đi nguyên xuống hàm SQL. Thêm action, ô chữ hay route mới mà chưa khai thì test đỏ. Trang (`params`, `searchParams`) chưa được test này dò: trang chỉ đọc, sau cổng vai và RLS.
