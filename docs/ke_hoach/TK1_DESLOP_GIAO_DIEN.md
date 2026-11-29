# TK1 — Gỡ "slop" giao diện kiosk: bản soát và hướng nghiên cứu (28/11/2026)

> Phạm vi: §1–§5 giao diện kiosk; **§6 (29/11) mở rộng phần ngôn từ ra TOÀN phần mềm** (kiosk, cổng đăng ký, màn phục hồi,
> thông báo lỗi, tiêu đề tệp xuất). KHÔNG đụng thuật toán, schema, tên cột CSV (bất biến 7), tên khoá i18n.
> Bằng chứng: đo trực tiếp `style.css` + chụp 6 thẻ ở 1366×768 và 1024×700 với bộ 120 HS (seed 42).
> "Slop" ở đây = những dấu hiệu khiến giao diện trông như ghép vội: kích thước đoán mò, nhiều kiểu cho cùng một việc,
> bố cục nhảy khi đổi thẻ, trang trí không mang nghĩa.

## 1. Số đo (hiện trạng)
| Đại lượng | Hiện có | Nên có | Nguồn chuẩn |
|---|---|---|---|
| Cỡ chữ khác nhau | **43** (có 11.5 / 12.5 / 13.5 / 14.5 px) | 6 bậc | Thang chữ module (Bringhurst; Refactoring UI) |
| Chiều cao nút đo được | 24, 26, 28, 34, 36, 37, 38, 40, 44, 53 px | 2 bậc: 36 (gọn) / 44 (mặc định) | Apple HIG 44 pt; WCAG 2.5.8 ≥ 24 px |
| Giá trị padding/margin/gap | **188** | thang 4-pt: 4·8·12·16·24·32·48 | Lưới 8-pt (Material) |
| Bo góc | 6, 10, 999 + 3, 4, 8 px viết tay | 3 token: 6 / 10 / pill | — |
| `box-shadow` khác nhau | 21 | 2 (nổi nhẹ / lớp phủ) | — |
| `transition` khác nhau | 23 | 2 token thời lượng | — |
| Mã màu hex viết tay | 54 (32 token) | chỉ dùng token | — |
| `scrollbar-gutter` | 0 | 1 (`html`) | CLS — web.dev |

## 2. Phát hiện chính (theo mức ảnh hưởng)
1. **Bố cục nhảy ngang khi đổi thẻ (Windows).** Trang cuộn ở `body`; WebView2 trên Windows dùng thanh cuộn
   cổ điển (~17 px). Thẻ ngắn (Nhập điểm) không có thanh cuộn, thẻ dài (Kết quả, ~4 900 px) có → toàn bộ nội dung
   dịch ~17 px mỗi lần bấm. Sửa: `html { scrollbar-gutter: stable; }`. (Cần xác nhận trên máy Windows thật.)
2. **Một hàng công cụ, bốn kiểu nút** (thẻ Kết quả): tab phân đoạn + nút xám + nút viền đen dày 2 px có bóng đèn
   (`.btn-goi-y`) + nút vàng. Cao 36/38/44 px lẫn lộn. Quy tắc: tối đa 1 nút chính (vàng)/vùng, còn lại phụ (xám)
   hoặc liên kết chữ; bỏ biến thể viền đen và icon bóng đèn (dấu hiệu "AI gợi ý" điển hình).
3. **Hai kiểu tab cho cùng một việc**: Kết quả dùng tab phân đoạn (khung trắng), Quản lý dùng tab gạch chân có viền
   vàng trên. Chọn một; tab có `min-width` cố định và giữ chỗ cho chữ đậm để không xô khi chọn hoặc đổi vi↔en.
4. **Hai kiểu ô nhập**: ô tìm "Tra cứu một học sinh" nền xám cao 46 px; ô "Tìm mã hoặc tên" nền trắng viền cao 38 px;
   `select` nền trắng cạnh `input` nền xám ở form "Thêm hoặc sửa CLB". Gộp về một kiểu, cao bằng nút cùng hàng.
5. **Thanh cảnh báo trên cùng lặp ở mọi thẻ**, viền đậm màu mực — to hơn cả tiêu đề trang, nút "Xử lý" mơ hồ.
   Đổi thành dải trạng thái nhẹ, chiều cao cố định; chữ nút nói rõ việc ("Xem 32 em chưa có CLB").
6. **Thẻ KPI viền trái màu** (`.kpi-o.is-nguy` 4 px đỏ) — mẫu "accent bar" rất phổ biến ở giao diện sinh tự động.
   Ý nghĩa đã có ở chữ "⚠ Cần xử lý"; giữ một tín hiệu (chữ + icon), bỏ thanh.
7. **Phần tử mồ côi / khoảng trống thừa**: nút "?" nằm riêng một dòng dưới ô "Chia CLB theo loại"; thẻ "1. Nhập sổ"
   có đệm dưới gần gấp đôi nội dung. Đưa "?" vào cùng dòng nhãn; đệm thẻ theo token.
8. **Native `select` lẫn nút thả xuống tự vẽ** ("Thêm tuỳ chọn ▾", "Báo cáo và phiếu in ▾", "Theo buổi"): cùng
   hàng nhưng khác mũi tên, khác viền. Một kiểu mũi tên, một kiểu viền.
9. **Nút "Tài khoản" ở chân thanh bên**: khối trắng lớn, sáng nhất màn hình, cho việc ít dùng nhất. Hạ xuống kiểu phụ.

## 2b. Chữ thừa trong tiêu đề (Truong, 29/11/2026)
Quy tắc: **tiêu đề, tab, mục menu = danh từ** (tên của vùng); **nút = động từ + đối tượng** (việc sẽ xảy ra).
Tiêu đề không cần "Xem / Tra cứu / Tải … về máy" vì người dùng đã đang ở đó. Bỏ "một", "của mình", "về máy" khi không thêm nghĩa.
| Khoá i18n | Hiện tại (vi / en) | Đề xuất (vi / en) | Loại |
|---|---|---|---|
| `ux1a_nut_canh_bao` | Xem cảnh báo / View warnings | Cảnh báo / Warnings | tiêu đề bước 2 |
| `gt_tieu_de` | Tra cứu một {person_l} / Look up one … | Tra cứu {person_l} / Look up … | tiêu đề khối |
| `xuat_title` | Tải kết quả về máy / Save results | Xuất kết quả / Export results | tiêu đề khối |
| `xuat_tuy_chon_khac` | Chọn thêm tệp để xuất | Tệp xuất khác / Other export files | gập (summary) |
| `admin_club_form_title` | Thêm hoặc sửa {slot_sl} | **GIỮ NGUYÊN** (Truong duyệt 29/11) | tiêu đề form |
| `gt_hs_tieu_de` | Xem kết quả của mình | **Tra cứu kết quả** / Look up results (Truong chốt 29/11) | tiêu đề trang HS |
| `btn_tai_so_mau` | Tải sổ nhập mẫu | Sổ mẫu (nút có icon tải) — hoặc giữ | nút: giữ động từ nếu bỏ icon |
Từ phổ thông (tra 29/11): phần mềm trường học và kế toán VN (SMAS, VnEdu, MISA) dùng "Xuất Excel" cho việc lưu tệp
và "Tra cứu" cho việc tìm/xem điểm → ưu tiên hai từ này; tránh "Tải … về máy", "Save". Nếu một nhãn không chắc,
coder ghi vào "Decisions" để Truong xem, không tự sáng tác từ mới.
GIỮ động từ khi nó phân biệt hai việc khác nhau: "Nhập nguyện vọng", "Nhập điểm" (nhập ≠ xem), "Chạy sắp xếp", "Xuất theo lớp".
Phạm vi: chỉ chữ hiển thị trong `i18n.js` (vi + en) và chữ mặc định trong `index.html`; KHÔNG đổi tên khoá, KHÔNG đổi thông báo lỗi (`i18n_errors.py`).

## 3. Điều đã tốt — giữ nguyên
Bảng màu ít, trung tính, có token và bản tối; font Be Vietnam Pro đóng gói offline; `tabular-nums` cho số;
`:focus-visible` (38 chỗ) và `prefers-reduced-motion` (24 chỗ); thanh bên đánh số theo luồng việc 1→2→3.

## 4. Nguyên tắc "tự nhiên, ổn định" áp dụng
- **Ổn định không gian**: cùng loại phần tử → cùng kích thước ở mọi thẻ; không gì đổi kích thước khi hover/chọn/đổi ngôn ngữ;
  chỗ cho nội dung động (thanh cảnh báo, thông báo lỗi) được giữ sẵn.
- **Ít biến thể, nhiều nhất quán** (Nielsen heuristic #4 "Consistency and standards").
- **Thứ bậc bằng khoảng cách và độ đậm, không bằng khung và màu** (Refactoring UI, Wathan & Schoger).
- **Trang trí phải mang nghĩa**: icon, viền màu, bóng chỉ dùng khi truyền thông tin không có ở chỗ khác.
- **Lời nói như người**: nhãn nút = động từ + đối tượng cụ thể.

## 5. Đề xuất triển khai (4 lô, chỉ giao diện)
| Lô | Nội dung | Bắt buộc? |
|---|---|---|
| L1 | Token: thang chữ 6 bậc, thang khoảng cách, chiều cao điều khiển 36/44, bo góc, bóng, thời lượng; `scrollbar-gutter` | Bắt buộc |
| L2 | Nút + ô nhập + select + dropdown: một hệ, cùng chiều cao theo hàng; bỏ `.btn-goi-y` viền đen/bóng đèn | Bắt buộc |
| L3 | Tab: một thành phần, `min-width`, giữ chỗ chữ đậm; thanh cảnh báo chiều cao cố định, chữ nút rõ | Bắt buộc |
| L3b | Gọt chữ thừa ở tiêu đề/tab/menu theo §2b (soát toàn bộ `h1`/`h2`/`summary`/tab, không chỉ bảng trên) | Bắt buộc |
| L4 | Dọn chi tiết: KPI bỏ viền trái, "?" mồ côi, đệm thẻ, nút Tài khoản | Tuỳ chọn |
Kiểm nhận: test Chromium đo (a) mọi nút trong một hàng cùng cao, (b) tọa độ trái của `h1` bằng nhau ở mọi thẻ,
(c) bề rộng tab không đổi khi chọn và khi đổi vi↔en, (d) số cỡ chữ khác nhau trong `style.css` ≤ 8.

## 6. Ngôn từ toàn phần mềm — nghiên cứu sâu (29/11/2026)

### 6.1 Quét số liệu (vi)
| Đo | Số | Nhận xét |
|---|---|---|
| Chuỗi giao diện vi (`i18n.js`) | 1 621 | — |
| Thông báo lỗi (`i18n_errors.py`) | 490 mã; 136 có "Hãy/Vui lòng" | "Hãy …" trong lỗi là tự nhiên trong tiếng Việt → giữ; chỉ bỏ ở tiêu đề/nút |
| Tiêu đề bắt đầu bằng động từ thừa | 9 | xem bảng 6.3 |
| Nút dài > 5 từ | 12 | xem bảng 6.3 |
| "tệp" vs "file" | kiosk 60/2, cổng 14/7 | cổng đăng ký lẫn tiếng Anh "file" → thống nhất **tệp** |
| "xoá/khoá" vs "xóa/khóa" | 113 / 0 | đã nhất quán kiểu đặt dấu cũ (xoá, khoá) → GIỮ, không trộn |
| "Bấm" vs "Nhấn" | 22 / 0 | nhất quán → giữ "Bấm" |
| "không hợp lệ" | 9+ (lỗi) | từ máy móc; nói rõ sai gì ("Chỉ tiêu phải lớn hơn 0") — chỉ sửa khi câu đã có phần giải thích thì bỏ cụm này |

### 6.2 Nguồn và điều rút ra
- **Hệ điều hành điện thoại tiếng Việt** (Apple vi-VN): việc nguy hiểm được gọi thẳng tên hậu quả — "Xoá tất cả nội dung và
  cài đặt", tách bạch với "Đặt lại tất cả cài đặt" (không mất dữ liệu). → Gọi đúng việc: **"Xoá dữ liệu"**, không nói tránh
  "Làm lại từ đầu" (vừa mơ hồ, vừa nghe như trách người dùng làm hỏng).
- **GitHub Primer "danger zone"**: việc xoá lớn để trong vùng riêng ở phần cài đặt, nhãn chữ rõ ("Delete repository"),
  không chỉ dựa vào màu đỏ. **GOV.UK**: nút đỏ dùng rất ít; nhãn nêu hậu quả ("Delete draft").
- **NN/g UI copy**: nhãn lệnh nói đúng việc bằng ít chữ nhất; nút xác nhận lặp lại động từ, không dùng "OK".
- **Phần mềm trường học/kế toán VN** (SMAS, VnEdu, MISA): "Xuất Excel", "Tra cứu" là từ quen → dùng.
- **Material (bản vi)** và bài UX tiếng Việt: viết như người nói với người, đơn giản, nhất quán một tên cho một việc.
- **Chưa kiểm được**: Microsoft Vietnamese Style Guide (PDF) — không mở được trong phiên này; Quyết định 1989/QĐ-BGDĐT
  về vị trí dấu thanh — tìm thấy văn bản nhưng không đọc được điều khoản. Vì vậy giữ kiểu "xoá" đang dùng nhất quán.

### 6.3 Đổi cụ thể (vi / en) — ngoài bảng §2b
| Khoá | Hiện tại | Đề xuất | Ghi chú |
|---|---|---|---|
| `ql_tab_du_lieu`, `danger_zone_title` | Làm lại từ đầu / Start over | **Xoá dữ liệu / Delete data** | Truong chốt 29/11 |
| `danger_zone_desc` | "…Muốn làm lại với bộ dữ liệu khác, hãy xoá ở đây trước…" | thêm câu trấn an: "Trước khi xoá, chương trình tự sao lưu." | đúng thực tế: toast có `{backup_name}` |
| `btn_reset_students` | Xoá toàn bộ {person_l} (giữ {slot_sl}) | Xoá {person_l}, giữ {slot_sl} | bỏ "toàn bộ" + ngoặc |
| `btn_reset_all` | Xoá toàn bộ dữ liệu (cả {slot_sl}) | Xoá tất cả dữ liệu | phần "cả CLB" đã có trong câu xác nhận |
| `btn_reset_entry` | Xoá toàn bộ phiếu của {person_l} này | Xoá phiếu của em này | |
| `btn_wh_xoa_tat_ca` | Xoá điểm quyết tâm của tất cả {person_l} | Xoá mọi điểm quyết tâm | |
| `btn_restore_backup` | Khôi phục từ bản sao lưu gần nhất | Khôi phục bản sao lưu gần nhất | |
| `btn_start_fresh` | Bắt đầu với dữ liệu trống | Bắt đầu dữ liệu mới | |
| `ws_chon_title` | Chọn không gian làm việc | Không gian làm việc | tiêu đề = danh từ |
| `cb_duong_title` | Chọn đường làm việc | Cách làm việc | Truong duyệt |
| `admin_tai_buoi_title` | Tải theo {session_l} | Theo {session_l} | |
| `mt1_chon_nhom` | Chọn nhóm: | Nhóm | nhãn ô chọn không cần động từ |
| cổng: "Tải file mẫu" | — | Tải tệp mẫu | thống nhất "tệp" |
| cổng: "Xem trước và kết quả" | — | Xem trước, kết quả | |
| recovery: "Cách sửa — làm MỘT trong hai cách:" | — | Chọn một trong hai cách: | bỏ CHỮ HOA để nhấn mạnh (nghe như quát) |
| recovery: "Chi tiết kỹ thuật (gửi cho người hỗ trợ nếu cần)" | — | Chi tiết kỹ thuật | phần ngoặc thành dòng gợi ý nhỏ |

### 6.4 Bộ quy tắc ngôn từ (dán vào đầu giao thức coder)
1. Tiêu đề / tab / menu / nhãn ô = **danh từ**. Nút = **động từ + đối tượng**, ≤ 4 từ nếu được.
2. Việc nguy hiểm gọi **thẳng tên hậu quả** ("Xoá…"), lịch sự bằng câu trấn an (có sao lưu), không bằng nói tránh.
3. Một việc một tên: **tệp** (không "file"), **Xuất** (lưu ra máy), **Tra cứu** (tìm xem), **Bấm**, **xoá/khoá** (kiểu dấu đang dùng).
4. Không viết HOA để nhấn mạnh; không dấu "!" trong thông báo; ngoặc đơn trong nút → chuyển vào câu gợi ý.
5. Thông báo lỗi: nói **sai gì + làm gì**; "Hãy …" được giữ ở lỗi; bỏ "không hợp lệ" khi câu đã nói rõ sai gì.
6. en đổi song song vi; không đổi tên khoá; lỗi chỉ sửa trong `i18n_errors.py` rồi chạy `python tao_i18n_js.py` (bất biến 6).
7. Không đổi tiêu đề cột CSV (bất biến 7). Chữ trong PDF/Excel người đọc thấy được sửa theo cùng quy tắc.
