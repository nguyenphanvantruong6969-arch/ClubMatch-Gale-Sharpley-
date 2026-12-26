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
