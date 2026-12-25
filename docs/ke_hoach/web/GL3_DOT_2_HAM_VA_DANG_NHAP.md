# GL3 đợt 2 — đọc tay hàm quyền cao, server action, route API, giới hạn thử đăng nhập (25/12/2026)

Đợt 1: `GL3_PHAN_QUYEN_DANG_NHAP.md`. Đợt này đọc phần đợt 1 còn để ngỏ.

## Kết quả ngắn
| # | Phát hiện | Mức | Xử lí |
|---|---|---|---|
| 1 | Quản trị nền tảng (PA) **chưa mở khoá khẩn** vẫn gọi được: xếp thử (máy chủ đọc toàn bộ phiếu của trường), mở / đóng / công bố vòng 2 và cơ hội 2 (đổi chỗ của học sinh), tải bản xuất nghiên cứu. Trái luật LT4. | Vừa (chỉ tài khoản PA, hiện là của Truong) | Đã sửa: `20261226130000_gl3_pa_mo_khoa.sql`, `tests/test_gl3_pa_mo_khoa.py` (8 test đỏ trước khi sửa). **Chưa chạy trên Neon chính.** |
| 2 | Neon Auth không chặn số lần **gửi mã** đăng nhập và số lần sai mật khẩu theo IP (đo trên nhánh thử). | Vừa | Không sửa được trong mã; xem «Giới hạn thử» |

Ngoài hai điểm trên, không thấy lỗ hổng phân quyền nào.

## Hàm `SECURITY DEFINER`
- Danh sách lấy từ Postgres cục bộ đã nạp toàn bộ migration (không đọc Neon chính): 284 hàm trong `public` và `app`; vai `authenticated` gọi được **177** (171 ở `public`, khớp số đo trên Neon; 6 ở `app`).
- **Đã đọc tay cả 177 hàm** (bản đã bỏ chú thích và gộp khoảng trắng). Đã đọc thêm các hàm phụ quyết quyền: `duoc_diem_danh`, `ban_can_su_cua_toi`, `duoc_sua_ban_giao`, `cung_truong`, `kiem_tra_xep`, `kiem_tra_vong2`, `kiem_tra_doi_clb`, `xt1_hoc_sinh`, `khao_sat_hoc_sinh`, và các hàm `app.*` của cơ hội 2.
- **Chưa đọc tay:** 107 hàm còn lại mà người đăng nhập không gọi trực tiếp được (trigger, hàm của `service_role`, hàm phụ khác).

Kiểu kiểm quyền bảo vệ từng nhóm:

| Nhóm | Câu kiểm |
|---|---|
| Quản trị trường (học kỳ, lịch, vòng 2, khiếu nại, đổi chỗ, sự kiện, thống kê) | `term_admin` (= `school_admin` đang hoạt động, hoặc PA đang mở khoá) |
| Theo trường (danh sách, mời, chủ nhiệm, xoá dữ liệu) | `has_role(org, school_admin)` hoặc `app.pa_mo_khoa(org)` |
| Phụ trách câu lạc bộ (điểm danh, thông báo, hồ sơ, thử thách, chấm) | `app.duoc_diem_danh`, `is_club_staff`, `challenge_manage`, `grader_assignment` |
| Học sinh (phiếu, bài làm, khiếu nại, lời mời, khảo sát, vòng 2) | dòng `membership` của chính `app.uid()` (`my_student_membership`, `xt1_hoc_sinh`) |
| Phụ huynh | `guardian_link` đã xác minh |
| Của riêng mình (thông báo, máy đẩy, đơn đăng ký trường) | so `user_id`/`applicant_id` với `app.uid()` |
| Chỉ PA | `is_platform_admin` (duyệt trường, chế độ chỉ đọc, mở khoá khẩn) |

Giữ nguyên, cần biết:
- `ky_thoa_thuan_du_lieu` cho PA ký thay trường không cần mở khoá: LT4 ghi rõ là việc của nền tảng. Nếu Truong muốn chữ ký chỉ do quản trị trường ký thì đổi một dòng.
- PA tạo / xoá trường, tạo học kỳ, xoá dòng danh sách không cần mở khoá (policy `organization_*`, `term_insert`, `roster_entry_delete`). Không đọc được dữ liệu học sinh qua các policy này.

## Server action và route API
- **34 tệp `actions.ts`, 108 hàm xuất, đã đọc.** Mọi thao tác dữ liệu gọi Data API bằng token của chính người bấm, nên quyền do RLS và hàm SQL quyết. Ngoại lệ:
  - `vao/actions.ts` (đăng nhập bằng mã) dùng kết nối dịch vụ, có giới hạn thử (`md4_gioi_han`) và Turnstile.
  - Xếp thử / xếp vòng 2 dùng kết nối dịch vụ, kiểm quyền bằng `term_admin` rồi `app.kiem_tra_*` (chỗ sửa ở trên).

| Route | Ai gọi được | Kiểm ở đâu |
|---|---|---|
| `auth/callback` | ai cũng được | Neon Auth; `next` chỉ nhận đường dẫn cùng gốc |
| `auth/toi` | ai cũng được | chỉ trả trạng thái của chính phiên |
| `moi/dung-ma` | có cookie mã mời | `tham_gia` (mã + giới hạn thử) |
| `cron/thong-bao` | có `CRON_SECRET` | so bí mật, độ dài cố định |
| `dang-ky/[term]/cho` | đăng nhập | `nhu_cau_clb` |
| `danh-sach/[term]` | đăng nhập | `danh_sach_xep` |
| `hoc-ky/[term]/nghien-cuu` | đăng nhập | `xuat_nghien_cuu` (sửa ở trên) |
| `hoc-ky/[term]/so-nhap` | đăng nhập | RLS, rồi Python gọi `term_admin` |
| `lich/[term]` | đăng nhập | `lich_cua_toi` |
| `lam-bai/[hanhDong]` | đăng nhập | hàm thử thách theo chủ bài; cookie `SameSite=Lax` chặn gửi từ trang khác |
| `media/[...]` | đăng nhập | `media_read_ok` |
| `ma-dang-nhap/phat` | quản trị | kiểm cùng gốc, phiên, `phat.ts` + SQL |
| `thu-thach/[club]/ngan-hang` | phụ trách / quản trị | `challenge_manage` rồi mới đọc đáp án bằng kết nối dịch vụ |
| `thu-thach/nhap-diem` | đăng nhập | `nhap_diem_csv` |
| Python `phan_bo/chay`, `phan_bo/goi_y_chi_tieu`, `so_nhap/xuat` | có token quản trị | gọi `rpc/term_admin` |

`engine/run.py` đã đóng ở đợt 1.

## Giới hạn thử khi đăng nhập (giáo viên, quản trị)
Đo ngày 25/12/2026 trên nhánh thử `md4a-thu`, địa chỉ `@example.invalid`, không dùng dịch vụ của nhánh chính:

| Lời gọi | Kết quả |
|---|---|
| Sai mã OTP của **một** mã | sai 3 lần, lần 4 trả `TOO_MANY_ATTEMPTS` và mã bị huỷ |
| Gửi mã 6 lần liền | cả 6 đều 200 |
| `sign-in/email` sai mật khẩu 20 lần liền | 20 lần 401, không lần nào 429 |
| `sign-in/email-otp` sai 12 lần (chưa có mã) | 12 lần 400, không lần nào 429 |

- Tài liệu Neon (`docs/auth/guides/plugins/email-otp`) chỉ nói mã có giới hạn thử, không nêu số; không có nút chỉnh giới hạn trong cấu hình.
- Hệ quả: người biết địa chỉ Neon Auth gọi thẳng được, bỏ qua Turnstile của trang: gửi mã, đoán 3 lần, lặp lại. Mỗi vòng đúng với xác suất 3 / 1.000.000 và gửi một thư tới chủ tài khoản. 10.000 vòng ≈ 3 %, 100.000 vòng ≈ 26 %. SMTP dùng chung có hạn mức riêng (chưa đo) làm chậm việc này.
- Nên làm: đặt SMTP riêng có trần gửi mỗi giờ; hỏi Neon về giới hạn gửi mã; quản trị dùng đăng nhập Google.
- Đường vào bằng mã của học sinh: trang có giới hạn riêng (`md4_gioi_han`). Gọi thẳng Neon Auth thì cần email tổng hợp ngẫu nhiên của học sinh, không đoán được.

## Secret và dữ liệu người thật trong kho công khai
Kho đang để **công khai**. Quét ngày 25/12/2026, gồm cả lịch sử; chỉ ghi đường dẫn và loại, không ghi giá trị.

| Đã chạy | Kết quả |
|---|---|
| gitleaks 8.24.3 trên mọi nhánh (2325 commit) | 11 cảnh báo, **không cái nào là secret thật**: giá trị giả `sentinel…` trong `.github/workflows/web.yml`, khoá giả trong `web/scripts/cong/may_gia.mjs`, tên định danh hoặc token thử trong 3 tệp `docs/` và `du_lieu_test/stress/ket_qua/s8_bao_mat.json` |
| Tệp `.env`, khoá riêng (`.pem`, `.key`, `.p12`) từng được thêm vào | chỉ có `web/.env.example` |
| Chuỗi nối Postgres có mật khẩu trong lịch sử | chỉ địa chỉ `localhost` của CI, địa chỉ giả `example.neon.tech` và chuỗi giả trong `tests/test_a6_sao_luu.py` |
| Email và số điện thoại trong 12967 phiên bản tệp (kể cả trong `.xlsx`, `.zip`, `.db`, `.docx`) và các bản PDF | mọi địa chỉ đều thuộc miền giả hoặc mẫu (`t.test`, `x.vn`, `truong.edu.vn`, `*.example*`…), không có hộp thư công cộng nào; chuỗi giống số điện thoại duy nhất là dữ liệu thử chèn công thức trong `tests/test_nap_xuat_ca_hiem.py`; PDF không có email hay số điện thoại |
| Tên và mã học sinh trong `du_lieu_test/`, `mau_csv/` | do script ghép họ tên ngẫu nhiên; README ghi là dữ liệu mô phỏng |

**Không kiểm được:** không thể chứng minh một họ tên ghép ngẫu nhiên không trùng người thật; 298 ảnh PNG (ảnh chụp màn hình) không được đọc; nội dung chữ trong PDF chỉ tìm email và số điện thoại, không soát tên.

**Ghi nhận:** 157 lượt ghi tác giả / người commit trong lịch sử mang một địa chỉ Gmail (địa chỉ của chính người làm dự án). Kho công khai nên ai cũng xem được. Em không viết lại lịch sử.

## Chưa kiểm
- Hạn mức gửi thư của SMTP dùng chung; giới hạn đăng ký (MD4A đã thấy 429) không đo lại.
- Chính sách RLS của từng bảng không đọc lại trong đợt này (ma trận W2–W4 và BM2 đã kiểm).
- Cấu hình Neon Console (đợt 1 liệt kê) vẫn chờ Truong.

## Cần Truong
1. Duyệt rồi chạy `web/neon/migrations/20261226130000_gl3_pa_mo_khoa.sql` trên Neon chính.
2. Nếu không muốn lộ email trong các commit sau này: bật «Keep my email addresses private» ở GitHub. Commit cũ giữ nguyên.
3. Neon đã đủ 10 / 10 nhánh nên em không tạo được nhánh thử mới. Xoá bớt nhánh thử cũ nếu muốn có nhánh mới (em không xoá).
