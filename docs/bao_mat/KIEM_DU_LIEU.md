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
`web/tests/av1l_dau_vao.test.ts` gọi mọi server action với từng ô sai dạng và ghi lại những gì gửi tới Data API. Chỉ các ô trong danh sách `DI_NGUYEN` (chữ tự do, ngày giờ, mã câu hỏi) được đi nguyên xuống hàm SQL. Thêm action, ô chữ hay route mới mà chưa khai thì test đỏ. Trang có `params` hay `searchParams` do `web/tests/av1p_trang.test.ts` dò theo cùng cách.

## Tổ hợp dữ liệu phải khớp nhau (ASVS 2.2.3)
Cơ sở dữ liệu giữ các luật dưới đây. `tests/test_av1_to_hop.py` đọc bảng này và đỏ khi một ràng buộc không còn trong migration.

| Luật | Migration | Ràng buộc |
|---|---|---|
| Hạn đóng cổng sau lúc mở (học kỳ) | `20261210130000_w3_hoc_ky.sql` | `check (opens_at is null or closes_at is null or closes_at > opens_at)` |
| Hạn đóng sau lúc mở (thử thách) | `20261211090000_w4_thu_thach.sql` | `check (closes_at > opens_at)` |
| Sĩ số đi với loại CLB: CLB tự do không có sĩ số, loại khác phải có số dương | `20261210130000_w3_hoc_ky.sql` | `(type = 'FREE' and capacity is null) or (type <> 'FREE' and capacity is not null and capacity > 0)` |
| Số nhóm tối đa chỉ cho CLB tự do | `20261210130000_w3_hoc_ky.sql` | `check (type = 'FREE' or max_groups is null)` |
| CLB thuộc đúng buổi của đúng học kỳ | `20261210130000_w3_hoc_ky.sql` | `foreign key (day_id, term_id) references public.session_day (id, term_id)` |
| Nguyện vọng trỏ tới CLB của đúng buổi, đúng học kỳ | `20261210130000_w3_hoc_ky.sql` | `foreign key (club_id, term_id, day_id) references public.club (id, term_id, day_id)` |
| Huy chương chỉ gắn với một nguyện vọng đã có; mỗi buổi mỗi loại một | `20261210130000_w3_hoc_ky.sql` | `references public.preference (registration_id, club_id, day_id, term_id)` |
| Phụ huynh và học sinh không phải cùng một người | `20261210120000_w2_dinh_danh.sql` | `check (parent_user_id <> student_user_id)` |
| Lịch học kỳ: ngày cuối không trước ngày đầu, tối đa 366 ngày | `20261213220000_d2_lich.sql` | `check (den >= tu and den - tu <= 366)` |
| Giờ sinh hoạt: đủ cả hai đầu, giờ kết thúc sau giờ bắt đầu | `20261213220000_d2_lich.sql` | `ket_thuc > bat_dau` |
| Đợt nghỉ: tối đa 60 ngày và nằm trong lịch học kỳ | `20261227100000_nc1_ngay_nghi.sql` | `p_tu < k.tu or p_den > k.den` |
| Lần xếp vòng 2 phải dựa trên một lần vòng 1 | `20261215110000_bs2_vong_2.sql` | `(vong = 1 and base_run_id is null) or (vong = 2 and base_run_id is not null and chosen_at is null)` |
| Vòng 2 đã công bố thì có lần xếp và thời điểm công bố | `20261215110000_bs2_vong_2.sql` | `(trang_thai = 'cong_bo') = (published_at is not null and run_id is not null)` |
| Trần số em rời CLB chỉ có khi vòng đổi CLB | `20261221090000_t15_doi_clb.sql` | `(pham_vi = 'doi_clb' or (not cho_vang and tran_roi_clb is null))` |
| Mở khoá khẩn tối đa một giờ | `20261220160000_lt4_mo_khoa_khan.sql` | `check (het_luc > mo_luc and het_luc <= mo_luc + interval '1 hour')` |
| Danh sách học sinh có email hoặc mã số | `20261220110000_md2_ma_dang_nhap.sql` | `check (email is not null or student_code is not null)` |

## Đích xuất và cách làm sạch (ASVS 1.3.3)
| Đích | Cách làm sạch và cắt độ dài | Nơi |
|---|---|---|
| Trang HTML | React tự thoát; `dangerouslySetInnerHTML` chỉ cho mã QR do thư viện sinh từ liên kết mời | `web/src/app/` |
| Thư (HTML, tiêu đề) | thoát HTML; bỏ ký tự điều khiển, cắt tên; địa chỉ người nhận kiểm dạng, tối đa 254 | `web/src/lib/thong_bao/email.ts` |
| CSV | dấu nháy đơn trước ký tự mở công thức, bọc ngoặc kép | `web/src/lib/phan_bo/goi_y_chi_tieu.ts` |
| Excel | ô chữ kiểu chuỗi, thoát XML, dấu nháy đơn, tối đa 32767 ký tự, tên trang hợp lệ | `web/src/lib/xuat/xlsx.ts` |
| Lịch (.ics) | thoát ký tự phân cách và xuống dòng, gập dòng | `web/src/lib/lich/ics.ts` |
| PDF phiếu mã | bỏ ký tự điều khiển, cắt theo bề rộng ô | `web/src/lib/ma_ca_nhan/phieu_pdf.ts` |
| Tên tệp tải về | chỉ chữ, số, gạch; phần còn lại là hằng hay giá trị đã kiểm | các route tải tệp |
| Truy vấn CSDL | tham số của SQL; chuỗi truy vấn Data API chỉ nhận giá trị đã kiểm (test dò action và trang) | `web/tests/av1l_dau_vao.test.ts`, `web/tests/av1p_trang.test.ts` |
| Nhật ký | chỉ giá trị đúng mẫu | `web/src/lib/bao_mat/nhat_ky_bao_mat.ts` |
| Tin đẩy | câu chung theo loại, cắt 240 ký tự | `web/src/lib/thong_bao/push.ts` |

Sổ Excel do mã kiosk sinh khi web xuất Sổ nhập không nằm trong bảng này; xem dòng 1.2.10.
