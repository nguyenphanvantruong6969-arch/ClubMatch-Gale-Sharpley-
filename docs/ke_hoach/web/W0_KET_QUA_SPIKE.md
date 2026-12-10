# W0 (web) — Kết quả spike động cơ và quyết định A hay D

> Ngày đo và kiểm hạn mức: **10/12/2026**. Dữ liệu là bộ MÔ PHỎNG của kiosk, không phải khảo sát thật.
> Đo cục bộ bằng `web/scripts/do_spike.py` (mỗi bộ 5 lần, lấy trung vị). **Chưa có số trên Vercel** (chờ Truong triển khai, xem cuối tệp).

## 1. Khuyến nghị: **A (Python Function trên Vercel)**, có điều kiện
- Kết quả trùng khít với kiosk (từng dòng `match_results` và số bốc thăm, 3 bộ × 5 seed): `tests/test_w0_dong_co_web.py`.
- Một lần chạy 800 học sinh mất **0,69 s** cục bộ; hạn mức hàm Hobby là **300 s** (dư gấp hơn 400 lần). Gói chỉ **2,1 MB** mã + dữ liệu mẫu, cộng `openpyxl` 0,8 MB; trần Python là 500 MB.
- Điều kiện để giữ A: (1) lần triển khai thật chạy ra **cùng sha256** như bảng dưới; (2) điều khoản Hobby cho phép dùng thương mại hay không (xem mục 4) — nếu không, đây là quyết định về gói trả tiền, không phải về kỹ thuật. Nếu (1) hỏng vì Vercel không thấy mã ở thư mục gốc, phương án D (GitHub Actions) chỉ cần thêm bước đóng gói trong CI.

## 2. Số đo cục bộ (1 máy Linux, Python 3.13; cùng sha256 trên 3.11, 3.12, 3.13)
| Bộ (khoá) | Học sinh · buổi | Dòng kết quả | Nạp Sổ nhập (s) | Giải (s) | Cả lần gọi, trung vị (s) | sha256 (seed 42, 12 ký tự đầu) |
|---|---|---|---|---|---|---|
| `dqt120` | 120 · 3 | 360 | 0,19 | 0,03 | 0,26 | 586fbf84d41e |
| `doiche150` | 150 · 2 | 300 | 0,21 | 0,03 | 0,29 | 4b8a1e653f31 |
| `dqt800` | 800 · 4 | 3200 | 0,41 | 0,21 | 0,69 | 9f5d1048ac2d |

- Khởi động (`import api`, 51 module): **0,27 s**. `_dong_co/`: **2,07 MB** (mã 1,51 + dữ liệu mẫu 0,56).
- Gói bên thứ ba thực sự được import: chỉ `openpyxl==3.1.5` (+ `et_xmlfile`). **Không cần `reportlab`.** Kiểm trong venv sạch chỉ có openpyxl: cùng sha256.
- Phần lớn thời gian là **nạp Sổ nhập (xlsx)**, không phải giải. Ở W5 dữ liệu đến từ cơ sở dữ liệu nên bước này đổi (bộ chuyển Postgres↔SQLite, rủi ro riêng).
- Số trên Vercel (lạnh/ấm): **chưa đo** — ô này để trống cho tới khi có địa chỉ triển khai.

## 3. Hạn mức miễn phí, kiểm ngày 10/12/2026
| Dịch vụ | Con số cần cho kế hoạch | Nguồn |
|---|---|---|
| Vercel Hobby, hàm | 300 s mặc định và tối đa; 2 GB / 1 vCPU; bó Python tối đa 500 MB | https://vercel.com/docs/functions/limitations · https://vercel.com/changelog/python-vercel-functions-bundle-size-limit-increased-to-500mb |
| Vercel Hobby, dùng | 4 giờ CPU hoạt động, 1 triệu lần gọi mỗi tháng; vượt thì có thể bị tạm dừng nhóm | https://vercel.com/docs/functions/usage-and-pricing · https://vercel.com/docs/limits/fair-use-guidelines |
| Vercel Python | 3.12 (mặc định), 3.13, 3.14; đặt bằng `.python-version` | https://vercel.com/docs/functions/runtimes/python/python-version |
| Supabase Free | 2 dự án đang chạy; 500 MB CSDL mỗi dự án; 50.000 MAU; tự **tạm dừng** sau ~1 tuần ít hoạt động | https://supabase.com/pricing · https://supabase.com/kb/faqs/platform/free-project-pausing |
| Brevo Free | 300 email/ngày, không hạn thời gian | https://help.brevo.com/hc/en-us/articles/208580669-FAQs-What-are-the-limits-of-the-Free-plan |
| Cloudflare Turnstile Free | không giới hạn số lần xác minh; 20 widget, 10 tên miền mỗi widget (diễn đàn báo số này có lúc lệch) | https://developers.cloudflare.com/turnstile/plans/ |
| Sentry Developer | 1 người dùng; **5.000 lỗi/tháng** (trang giá) hay 50.000 (trang tài liệu): hai nguồn mâu thuẫn, chưa chốt | https://sentry.io/pricing/ · https://docs.sentry.io/pricing/ |

Kiểm lại trước khi dựa vào: Supabase (trang giá lưu đệm cũ ~14 tháng), Sentry (mâu thuẫn), Turnstile (số widget).

## 4. Rủi ro còn mở
1. **Thương mại.** Gói Hobby của Vercel dành cho dùng cá nhân/phi thương mại; tìm kiếm hôm nay **chưa xác nhận** điều khoản. Kế hoạch có mô hình kinh doanh về sau → phải đọc https://vercel.com/docs/plans/hobby trước W2.
2. **Cấu hình Vercel chưa chạy thật.** `web/vercel.json` (vùng `sin1`, `includeFiles`, lệnh dựng đóng gói trước `next build`) chưa được triển khai. Điểm rủi ro: Vercel dựng từ thư mục `web` nhưng cần đọc `../api.py`; ô «Include source files outside of the Root Directory» phải bật.
3. **Khởi động lạnh** của hàm chưa đo; cục bộ 0,27 s chưa tính thời gian Vercel tải hàm.
4. **Không có trạng thái.** Mỗi lần gọi dựng CSDL tạm rồi xoá; `run_history` chỉ có 1 dòng mỗi lần. Bất biến 3 và 4 trên web phải do lớp lưu trữ (W5) giữ.
5. **Cấu hình mặc định.** Web chạy luật mặc định của kiosk (Wharton BẬT); nhiều sổ mẫu cũ bị chặn vì thiếu điểm Wharton (vốn được tắt trong bộ kiểm của kiosk). Chế độ thuật toán trên web là câu hỏi mở số 6 (KIEN_TRUC_WEB §12).
6. **Mã lỗi.** Web dùng mã có sẵn (`tep_khong_hop_le`, `dk_chot_seed_sai`); mã riêng cho web cần sửa `i18n_errors.py` — để W2.
7. Supabase Free tạm dừng giữa kỳ; Brevo 300 email/ngày khi mở cổng (đã nêu ở KIEN_TRUC_WEB §11).

## 5. Việc cần Truong để hoàn tất đo trên Vercel
Làm theo `W0_HUONG_DAN_TAI_KHOAN.md` mục A, dán «Deploy URL» vào mục «Needs Truong» của tệp nhánh, rồi chạy:
```
python web/scripts/do_spike.py --url https://<địa-chỉ>/api/engine/run --lan 5
```
Lệnh in giây lạnh/ấm và `KHỚP`/`LỆCH` sha256 cho từng bộ. Điền kết quả vào mục 2 và xác nhận lại mục 1.
