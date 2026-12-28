# CHU1: Typography của Apple HIG, áp dụng cho web ClubMatch

Ngày 2026-12-28. Yêu cầu của Truong: nghiên cứu Apple Human Interface Guidelines, lần này tập trung vào chữ, viết báo cáo để áp dụng vào web.
Đây là báo cáo, **chưa sửa mã sản phẩm**. Mã mục `CHU1` là mã tạm đề xuất, chưa ghi vào sổ đăng ký.

## 1. Kết luận

Bộ chữ hiện tại đã đúng phần lớn hướng dẫn của Apple: một họ chữ, không dùng nét mảnh, có thang cỡ chữ, không có chữ dưới 15px.
Năm điểm nên sửa, theo thứ tự ưu tiên:

| # | Vấn đề đo được | Cách sửa | Cỡ |
|---|---|---|---|
| 1 | Đoạn văn trên máy tính quá dài: dòng dài nhất của mỗi đoạn có trung vị 84 ký tự, 152 trên 261 đoạn vượt 80 | `--measure: 54ch` (đang là `68ch`) | S |
| 2 | Tiêu đề lớn xuống dòng thì dấu tiếng Việt có thể chạm nhau (giãn dòng 1.12) | giãn dòng 1.25, giãn chữ -0.01em | S |
| 3 | Phóng chữ 130 % ở màn 360px: 13 trên 178 cảnh bị tràn ngang | cho ô nhập co lại, cho chữ dài xuống dòng | S rồi M |
| 4 | Chữ nhấn trong câu đậm 700, bằng độ đậm của tiêu đề | `strong, b` dùng 600 | S |
| 5 | Tên câu lạc bộ (20px) dùng giãn dòng của đoạn văn (1.6) | giãn dòng 1.3 | S |

## 2. Phạm vi và cách làm

- Tải đủ 173 trang HIG đi tới được từ trang gốc. Đọc kỹ Typography, Writing, Labels, phần lớn Layout và phần thị giác của Accessibility. Các trang còn lại chỉ
  **lọc bằng từ khóa** về chữ (font, legibility, truncate, contrast...), không đọc từng câu.
- Đo 178 cảnh tiếng Việt dựng bằng dữ liệu giả (`web/scripts/soi/`), Chromium, ở 360 và 1280px. Các cảnh này không có đầu trang và chân trang.
  Các cảnh có trang gần giống nhau, nên con số cho biết mức độ, không phải tỉ lệ người dùng gặp lỗi.
- Phóng chữ được mô phỏng bằng cách tăng cỡ chữ gốc của trang. Chưa thử trên điện thoại thật, chưa đo với học sinh thật.
- HIG là hướng dẫn của chuyên gia cho ứng dụng Apple, không phải thí nghiệm. Điểm nào suy ra cho web hoặc tiếng Việt đều ghi rõ là **suy luận**.

## 3. Apple nói gì, web đang ở đâu

Nguồn chính: [Typography](https://developer.apple.com/design/human-interface-guidelines/typography). Nguồn khác ghi tại chỗ.

| Hướng dẫn của Apple | Web hiện tại | Đánh giá |
|---|---|---|
| Cỡ mặc định 17pt trên iOS, 13pt trên macOS; nhỏ nhất 11pt và 10pt | 61 % ký tự ở 16px, 30 % ở 15px, nhỏ nhất 15px | Đạt. Dưới mặc định iOS 1px, xem mục 5 |
| Tránh nét Ultralight, Thin, Light | Chỉ 400, 500, 600, 700 | Đạt |
| Dùng ít họ chữ | Một họ, cộng chữ số mượn từ phông của máy (BT14); mã mời dùng phông monospace | Gần đạt, xem mục 5 |
| Phân cấp bằng độ đậm, cỡ và màu; giữ phân cấp khi đổi cỡ chữ | Thang Page > Section > Title > Figure > Body > Label, có test | Đạt |
| Chữ nhấn: Bold cho Large Title đến Title 2, Semibold từ Title 3 trở xuống | Tiêu đề đúng; `strong` trong câu là 700 | Sửa (#4) |
| Giãn dòng rộng cho cột rộng và đoạn dài; không dùng giãn dòng chặt từ ba dòng trở lên | Đoạn văn 1.6 (tốt); tiêu đề lớn 1.1 đến 1.12 | Sửa (#2, #5) |
| Giới hạn bề rộng chữ để dễ đọc ([Layout](https://developer.apple.com/design/human-interface-guidelines/layout), không nêu số) | Có `--measure` nhưng dài hơn dự định | Sửa (#1) |
| Cho phép phóng chữ ít nhất 200 % ([Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)); bố cục tự thích ứng | Có `rem` và thẻ `text-scale`; một số trang tràn ngang | Sửa (#3) |
| Hạn chế cắt chữ, trừ khi mở được bản đầy đủ | Mô tả câu lạc bộ cắt ở 2 dòng; chú thích mã nguồn ghi bản đầy đủ ở "Chi tiết" | Đạt |
| Tương phản tối thiểu 4.5:1, nên đạt 7:1 với chữ nhỏ ([Dark Mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode)) | Luật L15 và test đã đòi mức này cho chữ ở bản đêm | Đạt theo test có sẵn, không đo lại |
| Chữ hữu ích thì cho chọn và sao chép ([Labels](https://developer.apple.com/design/human-interface-guidelines/labels)) | Không có `user-select` trong CSS nguồn | Đạt |
| Kiểu viết hoa nhất quán ([Writing](https://developer.apple.com/design/human-interface-guidelines/writing)) | Sentence case | Đạt. Không theo title case mà Apple dùng cho nút tiếng Anh |

## 4. Năm việc nên làm

### 4.1 Bề rộng đoạn văn
`ch` là bề rộng số "0". Trong Be Vietnam Pro số "0" rộng 0.676em, còn chữ tiếng Việt trung bình khoảng 0.50em. Vì vậy `68ch` thực ra chứa khoảng 90 ký tự.
WCAG 1.4.8 (mức AAA) khuyên [không quá 80 ký tự](https://www.w3.org/WAI/WCAG21/Understanding/visual-presentation.html).

| Bề rộng ở 1280px | Trung vị | 90 % đoạn dưới | Đoạn trên 80 ký tự |
|---|---|---|---|
| `68ch` (hiện tại) | 84 | 91 | 152 / 261 |
| **`54ch` (đề xuất)** | **66** | **73** | **17 / 347** |
| `50ch` | 62 | 67 | 17 / 374 |

Chọn `54ch`: đủ ngắn để đọc, không để trống nhiều (luật 15). 17 đoạn còn lại không theo `--measure`; cần đặt giới hạn riêng khi làm.

### 4.2 Giãn dòng tiêu đề
Tiếng Việt có dấu chồng phía trên (ẳ, ổ) và dấu nặng phía dưới. Đo từ tệp phông Bold: chữ thường cần 1.26 lần cỡ chữ để hai dòng không bao giờ chạm nhau.
Apple dùng khoảng 1.21 cho Large Title (34/41) và Title 1 (28/34).

![Giãn dòng 1.12 và 1.25](chu1_anh/gian_dong.png)

Ảnh dùng câu dựng riêng để thử trường hợp xấu: bên trái, chữ "g" chạm dấu của "sổ". Trong 178 cảnh thật **chưa có tiêu đề nào chạm nhau**, nhưng
"Phiếu giải trình kết quả" ở 360px chỉ còn hở 0.9px. Với 1.25, khoảng hở đó là 5px. Tên câu lạc bộ do nhà trường nhập nên không đoán trước được.

Giãn chữ âm (-0.022em) làm các dấu sát nhau hơn; đề xuất -0.01em (**suy luận**, nhìn bằng mắt). Không chép bảng tracking của Apple, vì bảng đó dành cho phông San Francisco.

### 4.3 Phóng chữ
Số cảnh tràn ngang ở 360px, trên 178:

| Cỡ chữ | Hiện tại | Sau bản sửa thử |
|---|---|---|
| 100 % | 0 | 0 |
| 130 % | 13 | 3 |
| 150 % | 21 | 10 |
| 200 % | 48 | 45 |

- Bản sửa thử chỉ có hai dòng: `overflow-wrap: break-word` cho tiêu đề và đoạn văn; `min-inline-size: 0; max-inline-size: 100%` cho ô nhập. Nên làm ngay.
- Phần còn lại ở 130 %: danh sách trường của quản trị hệ thống, trang đầu quản trị lúc thiết lập, trang lớp. Cần xem từng trang.
- Mức 200 % là mục tiêu của Apple và của [WCAG 1.4.4](https://www.w3.org/WAI/WCAG21/Understanding/resize-text.html) (AA). Đây là một đợt riêng (cỡ M): xếp dọc các phần nằm cạnh nhau.
  Tràn ngang chưa chắc làm mất nội dung, nên con số 48 không đồng nghĩa với 48 trang trượt WCAG.
- Thẻ `text-scale` có trong Chrome từ bản 146; Safari trên iOS [chưa hỗ trợ](https://caniuse.com/wf-meta-text-scale) theo dữ liệu tra ngày 2026-12-28.
  Người dùng iPhone vẫn phóng được bằng nút "aA" của Safari.

### 4.4 Chữ nhấn 600
Đổi `strong, b` sang 600 để tiêu đề (700) luôn đậm hơn chữ trong câu. Giữ 700 ở `.gv-can` vì test PC1 đang đòi. Đầu bảng `th` cũng đang 700 và là nhóm chữ
đậm nhiều nhất; DESIGN.md ghi đầu bảng là Label 500, nên đưa về một mức duy nhất khi làm.

### 4.5 Tên trong danh sách
`.club-row-name`, `.tile-name`, `.check-name`: đặt giãn dòng 1.3, đúng mức Title trong DESIGN.md. Tên dài hai dòng sẽ gọn thành một khối.

## 5. Hội đồng bàn các điểm còn phân vân

Bốn góc nhìn dưới đây là cách trình bày lập luận, không phải ý kiến của người thật.

- **Nhà thiết kế chữ:** chữ số Arial đứng cạnh Be Vietnam Pro là chỗ lệch dễ thấy nhất với lời khuyên "ít họ chữ". Giấy phép OFL cho phép tự làm bộ mười chữ số
  rộng bằng nhau từ chính Be Vietnam Pro. Đổi lại là thêm một tệp phông.
- **Người lo khả năng đọc:** chữ 17px giống iOS sẽ dễ đọc hơn trên điện thoại, nhưng chưa có bằng chứng 16px đang gây khó cho học sinh.
- **Kỹ sư giao diện:** đổi cỡ Body kéo theo mọi trang, khung chờ và ô giữ chỗ hai ngôn ngữ. Năm việc ở mục 4 phần lớn chỉ đổi token và vài dòng CSS.
- **Người thay mặt học sinh:** học sinh mở web một hai lần mỗi năm, trên điện thoại. Việc #2 và #3 có ích cho nhóm này; việc #1 chủ yếu giúp giáo viên và quản trị trên máy tính.

| Lựa chọn | Lợi | Hại | Quyết định |
|---|---|---|---|
| Body 17px trên điện thoại | Bằng mặc định iOS | Trang dài hơn, phải đo lại toàn bộ | Chưa làm; thử với vài học sinh trước |
| Chữ số riêng từ Be Vietnam Pro | Đồng nhất, giống nhau trên mọi máy | Thêm tệp, phải làm lại BT14 | Để sau, làm mẫu trước |
| Đổi sang phông San Francisco | Giống Apple | Apple bảo không nhúng phông hệ thống; máy Android không có; mất nhận diện | Không làm |
| Thêm cỡ chú thích 11 đến 13px | Giống thang của Apple | Trái luật 9 (không dưới 15px) | Không làm |

## Kết luận của hội đồng

Giữ Be Vietnam Pro và thang cỡ chữ hiện tại; sửa **nhịp chữ** (bề rộng dòng, giãn dòng, độ đậm) và **khả năng phóng chữ**. Lý do: đây là các chỗ có số đo cho thấy
lệch, chi phí thấp, và không đổi diện mạo Truong đã duyệt.

1. **Đợt 1 (S, một PR web):** việc 4.1, 4.2, 4.4, 4.5 và hai dòng CSS của 4.3.
2. **Đợt 2 (S):** ba trang còn tràn ở 130 %, thêm kiểm tra tự động ở 130 %.
3. **Đợt 3 (M):** 150 % rồi 200 %.
4. **Để sau:** chữ số riêng; thử Body 17px với học sinh.

## 6. Mã cho đợt 1

```css
/* tokens.css */
--lh-head: 1.25;      /* đang 1.2 */
--lh-title: 1.3;      /* mới */
--ls-head: -0.01em;   /* mới */
--measure: 54ch;      /* đang 68ch; số 0 của Be Vietnam Pro rộng 0.676em nên 54ch là khoảng 73 ký tự */

/* globals.css: thay giá trị tại chỗ trong các luật có sẵn, không chép thêm luật */
.page-head h1, .aud h2, .hero h1, .o-chinh h3 { line-height: var(--lh-head); letter-spacing: var(--ls-head); }
.truong-grid h2 { line-height: var(--lh-head); }
.club-row-name, .tile-name, .check-name { line-height: var(--lh-title); }
strong, b { font-weight: 600; }
h1, h2, h3, p { overflow-wrap: break-word; }
.form-row > .field, .field > * { min-inline-size: 0; max-inline-size: 100%; }
```

`.dau-gon h1` giữ 1.35. Số đo ở mục 4 lấy từ bản thử có cùng các giá trị này, nhưng tiêu đề chính được chèn đè từ ngoài; phải đo lại trên mã thật.
`--lh-head` còn dùng ở `.result-club`, `.gy-kn`, `.dau-buoi`; các chỗ đó cũng tăng từ 1.2 lên 1.25 và chưa được đo.

**Điều kiện xong**
- [ ] Ở 1280px, đoạn văn dùng `--measure` có dòng dài nhất không quá 80 ký tự.
- [ ] Tiêu đề từ 24px trở lên có giãn dòng ít nhất 1.25.
- [ ] Ở 360px và 130 %, số cảnh tràn ngang không quá 3 (đợt 2: bằng 0).
- [ ] Trang chủ 360 × 640 vẫn thấy tiêu đề và nút Đăng nhập (V16); xem cả bản đêm và tiếng Anh.
- [ ] `KhungCho.css` dùng cùng giãn dòng với tiêu đề thật, để trang không nhảy khi tải xong (L18).

**Cần Truong duyệt:** test `pc1_phan_cap.test.ts` ghi cứng `calc(var(--fs-page) * 1.12)`. Đợt 1 phải đổi dòng này sang giá trị mới. Ý nghĩa của test không đổi (khung chờ cao
bằng một dòng tên trang), nhưng đây là sửa test nên ghi rõ ra đây.

## 7. DESIGN.md lệch với mã

Nên sửa cùng đợt 1 để tài liệu và mã khớp nhau:

| DESIGN.md mục 3 ghi | Mã đang có |
|---|---|
| Display giãn dòng 1.05 | `.hero h1` là 1.1 |
| Label giãn chữ 0.01em | Không có trong CSS |
| Không dùng monospace ở đâu cả | `.invite-code` dùng `ui-monospace` |
| Body tối đa 68ch | Thực tế khoảng 90 ký tự |
| Cỡ chữ lấy từ token | Còn cỡ viết thẳng: `.read-only-bar` 0.95rem, `.btn-primary` 1.0625rem, `.invite-code` 1.4rem, `.gy-moi` 2rem |

Ngoài ra, chữ gợi ý trong ô nhập đang `italic`, nhưng web không tải kiểu nghiêng nên trình duyệt tự bẻ nghiêng chữ. Test SP2 đang giữ kiểu này; chỉ ghi nhận, chưa đề xuất đổi.

## 8. Đợt 1 đã làm và phần đính chính (2026-12-28)

**Đính chính số đo.** Trong lượt đo lại, trang dữ liệu giả hiện bằng phông dự phòng, vì `web/scripts/soi/khung.ts` chỉ tìm lớp phông trong tệp CSS lớn nhất.
Số ở mục 1 và mục 4 có thể đã đo bằng phông đó. Công cụ đã sửa: thiếu lớp phông thì dừng và báo lỗi. Bảng dưới đo lại cả hai bản bằng đúng phông, thay cho các số cũ:

| Phép đo (178 cảnh tiếng Việt, dữ liệu giả) | Trước | Sau |
|---|---|---|
| Dòng dài nhất của đoạn, trung vị, 1280px | 87 ký tự | 69 ký tự |
| Đoạn có dòng vượt 80 ký tự | 146 trên 264 | 20 trên 340 |
| Chỗ dấu hai dòng tiêu đề chồng nhau, 360px | 1 (chồng 2.6px) | 0 (hẹp nhất còn hở 1.3px) |
| Cảnh tràn ngang ở 360px, chữ 130 % / 150 % / 200 % | 8 / 23 / 66 | 5 / 12 / 46 |

**Đổi so với đề xuất:** `--ls-head` là -0.02em, không phải -0.01em. Trị số -0.01em trước đây chỉ là suy luận. Đo thật thì nó làm thêm 19 tiêu đề xuống dòng ở 360px,
và câu mở đầu trang chủ thành 4 dòng nên thanh cookie che nút Đăng nhập (trái luật V16).

**Chưa đạt:** điều kiện "không quá 3 cảnh tràn ở 130 %" còn 5: `b_super`, `c_home_thietlap`, `c_lop`, `ck_privacy`, `ck_terms`. Chuyển sang đợt 2.

## 9. Kết quả đợt 2 (2026-12-28)

Phép đo mới chặt hơn mục 8: đo cả hai thứ tiếng, cả trang công khai thật (có đầu trang và chân trang), cả lúc mọi hàng gấp đang mở. Màn 360px, chữ 130 %, 375 trang.

| Trang tràn ngang ở 130 % | Trước | Sau |
|---|---|---|
| Trang trong cổng (347, dữ liệu giả) | 20 | 0 |
| Trang công khai (28) | 26 | 0 |

- Lỗi lớn nhất nằm ở đầu trang công khai: nút menu bị đẩy ra ngoài màn hình 26px. Đợt 1 không thấy vì trang dữ liệu giả không có đầu trang.
- Đầu trang hết chỗ thì tên web nhường, còn logo; trình đọc màn hình vẫn đọc tên. Nút Đăng nhập và menu giữ nguyên.
- Tự động: `web/scripts/kiem-phong-chu.mjs` chạy trong CI. Ở 150 % còn 20 trang tràn, để đợt 3.
- Ở cỡ chữ thường, vị trí và kích thước mọi phần tử trong 347 cảnh giữ nguyên ở 360 và 1280px.
- Giới hạn: phép đo đổi cỡ chữ gốc của trang trong Chromium, chưa thử trên điện thoại thật.

## 10. Kết quả đợt 3 (2026-12-28)

Màn 360px, 375 trang, hai thứ tiếng. "Trước" là bản đã gộp ở đợt 2.

| Trang tràn ngang | Trước | Sau |
|---|---|---|
| Chữ 150 % | 20 | 0 |
| Chữ 200 % | 117 | 0 |

- Cách làm theo Dynamic Type: chữ nội dung phóng đủ, tiêu đề và lề phóng ít hơn vì có trần theo bề ngang màn hình. Khối hai cột tự đo chỗ của mình rồi về một cột.
- Cho phép ngắt chữ ở mọi chỗ cũng hết tràn, nhưng làm vỡ từ ngắn ("Trườ/ng") nên đã bỏ. Bộ kiểm có thêm hai phép: không ngắt giữa từ ngắn, chữ không trào khỏi nút hay bị hình cắt.
- Phép mới tìm ra một lỗi có sẵn ở cỡ chữ thường: hình bản chạy thử tiếng Anh cắt chữ "seats". Đã sửa, nên CI đo cả 100 %.
- Ở cỡ chữ thường, vị trí và kích thước mọi phần tử trong 347 cảnh trong cổng giữ nguyên ở 360 và 1280px (so CSS cũ với CSS mới).
- Giới hạn: chữ trong hình của bản chạy thử không phóng theo, nhật ký từng bước bên dưới thì có. Ở 200 %, bảng cookie cao tới 85 % màn hình và phải cuộn trong bảng để thấy hết nút. Chưa thử trên điện thoại thật.
