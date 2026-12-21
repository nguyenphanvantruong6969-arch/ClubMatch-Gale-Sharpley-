# PX0 — Quét giao diện của các PR #104–#121 (chỉ đọc)

> Item PX0 (size S). Nguồn: `gh api repos/.../pulls/N/files` + `patch` của `web/messages/vi.json`, ngày 2026-12-20.
> Không đẩy gì lên các nhánh PR này (PX_GIAO_THUC §0 câu 1). Phiên B/C/D thêm mục riêng ở cuối tệp.
> Primitive = `web/src/components/ui/*` của PX1 (Button, Field, Dialog, Toast, Skeleton, Badge, Kbd, EmptyState).
> "Sau khi gộp" = việc nhận primitive làm ở một PR sau, khi PR đó đã vào `main`. Không làm trước.

## 1. Bảng tổng

| PR | Màn / thành phần mới | Primitive nên nhận sau khi gộp | Câu chữ cần sửa (PX3) |
|---|---|---|---|
| #104 BS5 mất mạng | `DangKyOffline.tsx` (đăng ký service worker), trang offline VI/EN, `manifest.ts` | Không có giao diện mới; trang offline nên dùng `EmptyState` | — |
| #105 BS3 biên bản | `bien_ban/BienBanView`, `PhieuView`, `BaoCaoView` + 6 trang (`bien-ban`, `phieu`, `bao-cao` cho admin; `s/phieu`, `t/phieu`) | `Button` (In/PDF, Về trang xếp), `Badge` ("Đã chọn", "Mô phỏng"), `EmptyState` (chưa có lần xếp), `Skeleton` cho `loading.tsx` | "Dấu vết dữ liệu vào (SHA-256)" là biệt ngữ; "Số lượt xếp (một em ở một buổi)" khó đọc; "Hạt giống bốc thăm" nên có một câu giải thích cạnh nhãn |
| #108 P1 | Chỉ kiosk/Python, không có giao diện web | — | — |
| #109 LT1 | Chỉ cron, không có giao diện | — | — |
| #110 MD1 | Chỉ thư viện | — | — |
| #111 UX16 | `thanh_vien/OMaMoi.tsx` (ô nhập mã mời có đếm ký tự) | `Field` (nhãn + gợi ý + lỗi + `aria-describedby`), `Button` | "10 chữ và số" ở đây nhưng #117 ghi "16 ký tự": hai loại mã khác nhau, nên đặt tên rõ ("mã mời" / "mã đăng nhập") |
| #112 BM6+BM7 | Nonce CSP trong `layout.tsx` | Không có giao diện. **Lưu ý khi làm PX1/PX2:** mọi `<script>` / `<style>` nội tuyến (chống nháy chế độ tối) phải mang nonce | — |
| #113 MD2 | `thanh-vien/nhap` (thêm 2 thông báo lỗi) | `Field` | "student/teacher" để nguyên tiếng Anh trong câu tiếng Việt: viết "học sinh (student)" cho nhất quán |
| #114 BM2 | Chỉ SQL | — | — |
| #115 MD3 | `thanh_vien/MaDangNhap.tsx` (phát mã, cấp lại, tải PDF) | `Button` (nút có `pending`), `Field`, `Dialog` xác nhận trước "Cấp lại" (làm mã cũ hết hiệu lực ngay), `Toast` báo đã tải PDF | `chuaCauHinh` hiện tên biến môi trường `MA_DANG_NHAP_PEPPER` ra cho người dùng cuối: đưa vào nhật ký máy chủ, màn hình chỉ nói "Chưa cấu hình phát mã. Báo quản trị nền tảng." |
| #116 MD4a | Thử nghiệm, không đổi giao diện | — | — |
| #117 MD4 | `/vao` (`VaoForm`, `SuKienVao`), thông báo thiết bị mới | `Field` (đếm ký tự, `aria-live`), `Button` (pending), `Toast` | `phu_huynh_bo_lien_ket` gọi người dùng là "bạn", các câu khác là "em": thống nhất theo giọng PRODUCT.md. "Hệ thống đang đông" / "đang bận" / "đang bảo trì": 3 cách nói cho lỗi tạm thời, nên còn 2 (bận, bảo trì) |
| #118 MD5 | `vao/GoiYGan.tsx` (gợi ý gắn Google) | `Dialog` không chặn hoặc `Toast` có nút; `Button` | Tiêu đề "Lần sau khỏi gõ mã?" thân mật quá mức so với phần còn lại; "Để sau" ổn |
| #119 LT2 | `a/[org]/xoa-du-lieu` (trang xoá dữ liệu), mục trong `parent/page.tsx` | `Dialog` xác nhận (hành động không hoàn tác sau 30 ngày), `Field`, `Badge` (Đang chờ / Đã huỷ / Đã xoá hẳn), `EmptyState` ("Không có yêu cầu nào đang chờ"), `Toast` | `buoc1`: "em biến khỏi mọi danh sách" nghe cụt; đề xuất "em không còn hiện trong danh sách nào". Viết lẫn **Xóa**/**Xoá**, **Huỷ**/**Hủy** trong cùng một tệp |
| #120 LT3 | Nút tải bản xuất nghiên cứu ở `hoc-ky/[term]/page.tsx` | `Button` (pending + tải xuống) | "mã băm" là biệt ngữ trên trang quản trị: ổn cho admin, nhưng thêm "(không đọc ngược được)" như ở #119 |
| #121 LT4 | `super/page.tsx` (mở khoá khẩn), mục lịch sử ở `a/[org]/page.tsx` | `Dialog` xác nhận mở khoá (cần lý do 10–500 ký tự), `Field` có đếm ký tự, `Badge` ("mở đến …"), `EmptyState` ("Chưa có lần nào") | Dùng "Admin" trong câu ("Admin trường thấy lần mở này"): đổi thành "quản trị trường". Viết lẫn **Khoá**/**Khóa** |

## 2. Việc lặp lại ở nhiều PR (làm một lần ở primitive)

1. **Nút đang xử lý.** #115, #117, #119, #120, #121 đều tự viết `disabled={pending}`. `Button` có prop `pending` (giữ chiều rộng, đọc "đang xử lý" cho trình đọc màn hình).
2. **Ô nhập có đếm ký tự** (#111, #117, #119, #121): `Field` có `hint`, `error`, `count` và nối `aria-describedby` đúng.
3. **Xác nhận trước việc khó hoàn tác** (#115 cấp lại mã, #119 xoá dữ liệu, #121 mở khoá khẩn): `Dialog` (`<dialog>` gốc, Esc và trả focus miễn phí).
4. **Trạng thái rỗng** (#105, #119, #121): `EmptyState` thay cho câu trơn.
5. **Thông báo thành công** (#115 tải PDF, #118 gắn Google, #119 đã ghi yêu cầu): `Toast` vùng `aria-live`, tự tắt, không che nút.
6. **`loading.tsx`** cho các trang mới của #105 và #119 (kế thừa `DangTai` của cổng, không cần viết mới nếu nằm dưới `a/[org]/`).

## 3. Câu chữ chung (chuyển cho PX3)

| Vấn đề | Ví dụ | Đề xuất |
|---|---|---|
| Chính tả dấu: oà/òa, uỷ/ủy | "Xóa hẳn" / "Xoá hẳn"; "Khoá" / "Khóa"; "Huỷ" / "Hủy" | Chọn một kiểu cho cả sản phẩm (kiểu đang chiếm đa số: `oá`, `oả`, `uỷ`) và ghi vào bảng thuật ngữ PX3 |
| Xưng hô | "bạn" (#117) và "em" (#117, #118, #119) trong cùng PR | Học sinh: "em". Quản trị, phụ huynh: câu trung tính, không xưng |
| Từ mượn tiếng Anh trong câu tiếng Việt | "Admin", "student/teacher" | "Quản trị", "học sinh / giáo viên" |
| Lỗi tạm thời có 3 cách nói | "đang bận", "đang đông", "đang bảo trì" | "đang bận" (tạm thời, thử lại), "đang bảo trì" (chỉ đọc) |
| Biệt ngữ trên trang học sinh / phụ huynh | "SHA-256", "mã băm", "hạt giống" | Giữ ở trang quản trị; thêm một câu giải thích ngắn |
| Lộ chi tiết kỹ thuật | `MA_DANG_NHAP_PEPPER` trong `maDangNhap.chuaCauHinh` | Nói việc cần làm, không nói tên biến |

## 4. Phiên B, C, D thêm mục riêng bên dưới (không sửa mục trên)
# PX0 — quét PR #104–#120 (phiên B: phần pháp lý và lời văn)

> Phiên A viết phần giao diện; phiên B (PX4, PX3) thêm phần này. Chỉ đọc danh sách tệp và tiêu đề qua `gh api`, chưa đọc từng diff; ghi rõ chỗ chưa kiểm.

## Phần pháp lý (PX4): PR nào đổi điều Chính sách quyền riêng tư nói
| PR | Việc | Cần cập nhật sau khi gộp |
|---|---|---|
| #109 LT1 | dữ liệu tạm có thời hạn, tự dọn | mục "Giữ bao lâu và xoá": điền thời hạn thật |
| #119 LT2 | xoá dữ liệu một học sinh theo yêu cầu | mục "Quyền của em": nói cách gửi yêu cầu xoá |
| #120 LT3 | bản xuất nghiên cứu đã khử định danh | thêm mục mục đích nghiên cứu và điều kiện khử định danh |
| #110, #113, #115, #117, #118 | mã đăng nhập cá nhân, roster không bắt buộc email, gợi ý gắn Google | mục "thu gì": thêm mã đăng nhập; phụ huynh cần đồng ý như học sinh |
| #104 | dùng khi mất mạng (service worker) | nói rõ trang lưu bộ nhớ đệm gì trên máy |
| #112 | CSP, HSTS | không đổi chữ; kiểm lại PostHog và Turnstile còn được CSP cho phép |

Phiên bản đồng ý (`web/src/lib/dong_y/phien_ban.ts`) giữ `2026-12-draft`. Khi bản chính thức ra, tăng phiên bản để hỏi lại một lần.

## Phần lời văn (PX3): PR thêm khối lời lớn (cần quét sau khi gộp)
#105 BS3 (+102 dòng mỗi ngôn ngữ), #106 BS1 (+66), #107 BS2 (+79), #115 MD3 (+28), #117 MD4 (+34), #119 LT2 (+45). Các khối này nằm ngoài PR PX3; PX3 chỉ sửa bản trên `main`, nên các PR trên cần chạy lại bảng từ vựng `docs/ke_hoach/ux/PX3_TU_VUNG.md` sau khi gộp. Chưa kiểm: lời trong từng PR.
