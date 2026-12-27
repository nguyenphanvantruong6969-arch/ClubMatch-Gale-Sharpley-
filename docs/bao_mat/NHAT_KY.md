# Kiểm kê nhật ký (ASVS 16.1.1, 16.2.3)

Mô tả hệ thống ngày 27/12/2026.

| Tầng | Ghi gì | Dạng | Lưu ở | Ai đọc | Giữ bao lâu | Dùng để |
|---|---|---|---|---|---|---|
| Ứng dụng (`audit_log`) | thao tác quản trị và thao tác đổi dữ liệu quan trọng: ai, làm gì, trên đâu, giá trị trước và sau, lúc nào (UTC) | dòng Postgres, nối chuỗi băm, chỉ thêm | Neon | quản trị trường (trường mình), PA mở khoá | chưa đặt hạn (giữ) | đối chất, điều tra |
| Dọn dữ liệu (`lan_don_du_lieu`) | số dòng đã xoá mỗi lần | dòng Postgres, chỉ thêm | Neon | PA | giữ | kiểm việc dọn |
| Đếm lần thử (`lan_thu_*`) | số lần sai theo IP băm hoặc tài khoản | dòng Postgres | Neon | không ai qua ứng dụng | 1 ngày (khi bật dọn) | chặn dò |
| Sự kiện bảo mật (`web/src/lib/bao_mat/nhat_ky_bao_mat.ts`) | xem mục "Sự kiện bảo mật" | một dòng JSON | log của Vercel | chủ dự án | theo gói Vercel (ngắn) | phát hiện, điều tra |
| Máy chủ Next và hàm Python | tên lỗi (`loi`, `loi_kiem_soat`), chỉ thị CSP bị vi phạm (`csp`); không thông điệp lỗi, không dữ liệu người | một dòng JSON có `loai`, `luc` | log của Vercel | chủ dự án | theo gói Vercel (ngắn) | gỡ lỗi |
| Lỗi máy chủ Next, cron | tên lỗi, ngăn xếp, đường dẫn không chuỗi truy vấn | sự kiện PostHog | PostHog | chủ dự án | theo cài đặt dự án PostHog | cảnh báo lỗi |
| Lỗi trình duyệt | loại lỗi và ngăn xếp (người không từ chối đo lường) | sự kiện PostHog | PostHog | chủ dự án | như trên | gỡ lỗi |
| Neon Auth (mục Logs của nhánh chính, đang bật) | mọi lần đăng ký, đăng nhập, kể cả lời gọi thẳng không qua ứng dụng: việc, kết quả, mã lỗi, đường, nhà cung cấp, IP, trình duyệt, id người dùng khi thành công ([tài liệu](https://neon.com/docs/auth/guides/manage-auth-api.md)) | JSON | Neon | chủ dự án | xem được 7 ngày | điều tra đăng nhập |
| Neon, Vercel | truy vấn, yêu cầu HTTP theo mặc định của họ | của nhà cung cấp | của họ | chủ dự án qua bảng điều khiển | theo gói | điều tra |
| CI, sao lưu | kết quả chạy, không dữ liệu người | log GitHub Actions | GitHub (công khai) | mọi người | 90 ngày | kiểm bản dựng |

Ứng dụng không gửi nhật ký đến nơi nào ngoài bảng này.

## Dữ liệu được ghi theo mức bảo vệ (ASVS 16.2.5)
- `audit_log` giữ giá trị trước và sau của dòng bị đổi (dữ liệu mức 2, chỉ quản trị đọc). Không có mã mời, bản băm mã cá nhân, mật khẩu, token hay đáp án: bảng chứa chúng không được ghi, hoặc cột đó được bỏ trước khi ghi (`tests/test_av1_nhat_ky_khong_bi_mat.py`).
- Hạt giống bốc thăm và mã cam kết được ghi vì là bằng chứng công bằng.
- Sự kiện bảo mật và lỗi máy chủ chỉ nhận giá trị đúng dạng (xem dưới).

## Sự kiện bảo mật (ASVS 16.3.3)
| Sự kiện (`su_kien`) | Khi nào | Kết quả ghi |
|---|---|---|
| `gui_ma_email` | xin mã qua email | thành công, thất bại kèm mã lý do (kể cả Turnstile trượt, quá giới hạn) |
| `dang_nhap_ma_email` | nhập mã email | thành công, thất bại |
| `dang_nhap_ngoai` | địa chỉ quay về từ Google, Microsoft được mở | thành công khi có phiên hợp lệ (kèm id người dùng; mở lại địa chỉ khi đã đăng nhập cũng ghi), thất bại; ghi Google hay Microsoft theo địa chỉ quay về (người dùng sửa được địa chỉ này) |
| `dang_nhap_ma_ca_nhan` | bấm vào bằng mã ở `/vao` | thành công (kèm loại mã: học sinh hay giáo viên), thất bại kèm mã lý do (gõ sai, mã sai, cần Turnstile, quá nhiều lần); không bao giờ có mã, email hay IP |
| `dang_xuat`, `dong_phien` | đăng xuất, đóng phiên | thành công, thất bại; đóng phiên bị từ chối vì chưa vừa đăng nhập |
| `xac_thuc_lai` | thao tác rất nhạy cảm, gắn Google hay thêm passkey đầu tiên khi phiên đã cũ (`phien_cu`) hoặc không đọc được phiên | từ chối |
| `them_passkey`, `go_passkey`, `xac_nhan_passkey`, `dung_ma_khoi_phuc` | thêm, gỡ passkey; xác nhận bước hai; dùng mã khôi phục | thành công, thất bại kèm mã lý do, từ chối khi phiên chưa xác nhận; kèm id người dùng |
| `dung_ma_dang_ky` | cán bộ chưa có passkey nhập mã đăng ký của trường | thành công, thất bại kèm mã lý do; không có mã |
| `cap_ma_passkey`, `dat_lai_passkey`, `doi_buoc_hai_truong` | quản trị của trường cấp mã đăng ký, đặt lại passkey của đồng nghiệp, đổi mức áp dụng bước hai | thành công, từ chối, thất bại; kèm id người làm. Người được cấp hay đặt lại nằm trong `audit_log` của trường |
| `phan_quyen` | vào cổng không đúng vai; tải tệp hoặc chạy xếp không đủ quyền; lời gọi Data API qua `Rest` từ máy chủ Next bị Data API hay hàm SQL từ chối quyền, hoặc sửa, xoá không trúng dòng nào | từ chối |
| `tu_choi_du_lieu` | lời gọi Data API qua `Rest` bị từ chối vì dữ liệu sai, sai giai đoạn hay quá giới hạn (mã lý do của hàm SQL); không tính hàm chạy thử `kiem_tra_chuyen` và các mã `chua_cong_bo`, `chua_chon_lan_xep`, `chua_gan_lop` | từ chối |
| `dau_vao_sai` | ứng dụng loại dữ liệu trước khi gọi cơ sở dữ liệu: ô sai dạng, trường ẩn của biểu mẫu bị sửa (`bieu_mau_bi_sua`), thao tác quá nhanh, tệp nhập sai; hàm Python trả 400 hay 413. Trần 200 dòng mỗi giờ mỗi tiến trình, dòng cuối là `bo_bot` | từ chối |
| `nguon_goc` | yêu cầu ghi từ trang khác | từ chối |
| `bi_mat_cron` | gọi việc theo lịch sai bí mật | từ chối |
| `loi_kiem_soat` | không gọi được Turnstile, dịch vụ đăng nhập (hoặc nó trả 5xx), Data API, kho tệp; quá thời gian chờ có mã riêng (`…_cho`); header hoặc địa chỉ gửi đi quá dài nên không gửi | thất bại |

Mỗi dòng luôn có `luc` (UTC), `su_kien`, `ket_qua`, `duong` (nơi phát sinh, bắt buộc theo kiểu TypeScript), và khi biết thì `ly_do`, `cach`, `uid`. `audit_log` có người làm, thao tác, bảng và dòng bị đổi, trường, lúc nào (ASVS 16.2.1). Hàm ghi chỉ nhận giá trị đúng dạng, nên không có email, mã, token hay địa chỉ IP.

## Còn thiếu
- Lần đăng nhập thất bại không có `uid` (chưa biết là ai); lần thành công bằng email và bằng mã cũng không có `uid` ở dòng của ứng dụng, nhưng Neon Auth ghi id người dùng của chính lần đó.
- Chỉ ghi lần từ chối, chưa ghi MỌI quyết định cho phép và mọi lần đọc dữ liệu nhạy cảm (phần mức 3 của 16.3.2). Lần đọc bị RLS lọc rỗng, lời gọi SQL trực tiếp bằng vai máy chủ và lời gọi thẳng tới Data API không qua ứng dụng cũng không có dòng riêng.
- Ở vài route tải tệp, một lần từ chối có thể thành hai dòng. Dòng do lời gọi dữ liệu bị từ chối có trần 30 dòng mỗi người mỗi giờ trong một tiến trình.
- Chưa chuyển nhật ký sang hệ thống riêng để cảnh báo (16.4.3).
