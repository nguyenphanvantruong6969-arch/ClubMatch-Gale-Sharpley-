# Audit UI/UX ClubMatch web (30/12/2026)

## Phạm vi và cách lấy bằng chứng

- Tin nhắn không kèm ảnh màn hình, nên ảnh được dựng từ mã hiện tại (`bce5f85`) bằng `web/scripts/soi`, Chromium, 360 / 1280 / 1440 px.
- **Mọi số liệu trong ảnh là dữ liệu MÔ PHỎNG**, không phải số của một trường thật.
- Đầu trang và thanh bên được ghép thêm để đo khung. Chuông thông báo trong ảnh ghép là bản giả, không dùng làm bằng chứng.
- Chưa kiểm: bản chạy thật có đăng nhập, trình đọc màn hình, máy Windows / iOS thật, lưới chọn biểu tượng (dữ liệu mô phỏng không bật).

## Hội đồng

| Chuyên gia | Góc nhìn |
|---|---|
| Staff UI/UX | Ai bấm gì, có nhìn ra việc cần làm không |
| Kiến trúc frontend | Sửa ở đâu, có vỡ luật chung và bài canh không |
| QA dữ liệu | Số và hình có khớp nhau không |
| Trợ năng | Tương phản, điện thoại, trình đọc màn hình |

## 1. Executive summary

Nền giao diện khá kỷ luật: ở 360 và 1280 px không trang nào tràn ngang hay có quá một nút đầy; chỉ một trang công khai có chữ dưới 15 px (14,4 px).
Không thấy lỗi P0. Ba lỗi nặng nhất:

1. **Bảng các lần xếp không cộng đủ tổng**: nguyện vọng 4 đến 10 không nằm ở cột nào.
2. **Điện thoại mất cột "Tỉ lệ nộp"** (bảng 419 px trong khung 321 px, không có dấu hiệu cuộn), và nút nhắc chen giữa con số với thanh của nó.
3. **Cùng một phép tính, hai kết quả**: trang giáo viên làm tròn xuống, trang quản trị làm tròn gần nhất.

**Một điểm phản biện đề bài.** Đề bài muốn `#C86442` là accent duy nhất và bỏ nút đen. Ngày 30/12, Truong đã chốt phương án ngược lại (NM1, `DESIGN.md` mục 2): nút và liên kết màu mực, đất nung chỉ cho logo và hình, vì bản nút đất nung "nhìn hơi AI". Xem mục 4.

## 2. Ma trận lỗi

| ID | Màn hình | Mức | Lỗi quan sát được | Bằng chứng / gốc rễ | Đề xuất sửa | Effort |
|---|---|---|---|---|---|---|
| D1 | Xếp câu lạc bộ | P1 | NV 1 + NV 2-3 + Tự do + Chưa xếp = 803, tổng 824 | SQL chỉ đếm `rank = 1` và `2..3`; cho phép `rank` đến 10 | Thêm `nv4` vào `stats`, thêm cột "NV 4+". Lượt chạy cũ tính bù: `so_dong - nv1 - nv2_3 - tu_do_thay - chua_xep` | S |
| D2 | Lớp chủ nhiệm và Tiến độ | P1 | 12/45 hiện 26% ở giáo viên; công thức quản trị cho 27% | `Math.floor` (`lib/chu_nhiem/du_lieu.ts`) và `Math.round` (`tien-do/page.tsx`) | Một hàm chung (mục 7) | S |
| D3 | Tiến độ, trang chủ quản trị | P1 | 199/200 sẽ hiện 100% dù còn một người; 1/300 hiện 0% | `Math.round` | Làm tròn xuống; lớn hơn 0 mà dưới 1 thì ghi "<1%" | S |
| R1 | Tiến độ, 360 px | P1 | Cột "Tỉ lệ nộp" nằm ngoài màn hình | Đo: `clientWidth` 321, `scrollWidth` 419 | Dưới 40rem: gộp "Đang làm dở" và "Chưa bắt đầu" thành dòng phụ dưới tên lớp | M |
| R2 | Tiến độ, 360 px | P1 | Nút "Nhắc học sinh chưa nộp" nằm giữa "315/648" và thanh | Trong DOM, `form` đứng trước thanh | Đưa thanh lên ngay dưới con số, nút đứng sau | S |
| R3 | Lớp chủ nhiệm | P1 | Danh sách chưa nộp bị cắt nửa hàng, không báo còn nữa | Đo: khung 448 px, nội dung 1065 px (`max-block-size: 28rem`) | Thêm lớp `bang-du` (bỏ trần cao), cuộn theo trang | S |
| R4 | Giáo viên, 360 px | P1 | Tên CLB, thứ, "Điểm danh" căn giữa trong khi phần còn lại căn trái | Ảnh 05 | Hàng CLB căn trái ở mọi bề rộng | S |
| C1 | Lớp chủ nhiệm | P1 | Thanh tiến độ màu xanh lá của trình duyệt, khác mọi thanh khác | Dùng `<meter>` gốc (`t/[org]/lop/page.tsx`) | Dùng `ProgressBar` chung | S |
| S1 | Khung quản trị từ 72rem | P1 | Thanh đầu trang nổi không thẳng mép nào với thanh bên và tờ nội dung | 1280 px: đầu trang 73 đến 1193, thanh bên từ 16, tờ đến 1265. `.site-header` rộng tối đa 70rem còn `--wrap` là 90rem | Trong cổng quản trị, cho đầu trang rộng theo `--wrap` và cùng `--gutter` | M |
| H1 | Trang học kỳ, cột phải | P1 | Cảnh báo "Robot chỉ có 21 chỗ..." lặp hai lần; 4 nhóm việc trộn chữ, link, mục gấp | Ảnh 06 | Cảnh báo chỉ ở nhóm liên quan; gộp thành 3 mục gấp: Tiến độ, Theo dõi, Thiết lập | M |
| H2 | Giáo viên, thẻ CLB | P1 | Một hàng có ba kiểu bấm: chữ gạch chân, hình kèm chữ, chữ kèm mũi tên | Ảnh giáo viên; dễ bỏ sót "Điểm danh" là việc chính | "Điểm danh" là nút phụ; bốn lối đi một kiểu; hai mục gấp xuống cuối | M |
| V1 | Kết quả của học sinh | P1 | "Có thể mất chỗ" đóng khung trung tính, giống thông tin thường | Ảnh kết quả | Dùng kiểu cảnh báo (dấu chấm than, chữ, viền đỏ gạch) | S |
| V2 | Tiến độ | P2 | "Đã nhắc, nhắc lại sau..." tô đỏ dù là trạng thái bình thường | `.td-lai { color: var(--danger) }` | Đổi sang `--text-2` | S |
| E1 | Tiến độ | P2 | Nộp đủ 100% vẫn còn nút nhắc; không có lớp nào thì bảng chỉ có đầu cột | Không nhánh nào xét `tong.nop === tong.tong` hay `lop.length === 0` | Thêm hai trạng thái rỗng | S |
| O1 | Tiến độ, trang chủ quản trị | P2 | Trường từ 10 lớp một khối sẽ xếp 10A1, 10A10, 10A2 | SQL `order by x ->> 'lop'` theo chữ | Sắp bằng `Intl.Collator('vi', { numeric: true })` ở trang | S |
| T1 | Lớp chủ nhiệm | P2 | "Nhận đăng ký    , đóng lúc" hở một khoảng trước dấu phẩy | Chỗ giữ sẵn cho chữ tiếng Anh dài hơn | Đưa dấu phẩy vào cùng chuỗi, hoặc tách "đóng lúc" xuống dòng | S |
| T2 | Bảng số | P2 | Chữ số dùng Arial / Roboto, chữ cái dùng Be Vietnam Pro | Phông `so-deu` (BT14), đánh đổi có chủ ý | Giữ. Chỉ đổi nếu tự lưu được bộ chữ số đều cùng dáng | M |
| T3 | Xếp câu lạc bộ | P2 | Một cột có "74%" và "72,9%" | `maximumFractionDigits: 1` | Đặt cả `minimumFractionDigits: 1` cho cột bảng | S |
| N1 | Thanh bên | P2 | Nút thu gọn chỉ có hình, không tooltip; nhãn đọc là tên vùng, không nói việc | `KhungBen.tsx`: `aria-label={t("qtNhan")}` | Nhãn "Thu gọn thanh bên" / "Mở thanh bên", thêm `title` | S |
| N2 | Thanh mục dưới 72rem | P2 | Ở quản trị thanh mục co theo chữ, ở giáo viên / học sinh trải hết cột | Biến thể `tab-rong` | Chọn một kiểu co theo chữ | S |
| L1 | Trang học kỳ, danh sách CLB | P2 | Tên dài xuống 4 dòng, hàng cao gấp đôi; cột giáo viên còn thừa | Cột tên hẹp cố định | Chia cột `minmax(0, 2fr) minmax(0, 1fr)` | S |
| M1 | Kết quả của học sinh | P2 | Tiêu đề "Cầu lông" đứng cạnh câu "Chưa có chỗ ở buổi này" | Hai mốc thời gian (hiện tại và lúc công bố) đặt cạnh nhau | Ghi nhãn "Chỗ hiện tại" và "Lúc công bố" | S |
| G1 | Thông báo CLB, vài trang khác | P2 | Còn dấu chấm giữa, trái quy tắc đã đặt ngày 23/12 cho nội dung mới | `ThongBaoClbCuaEm.tsx:19`, `phu-huynh/page.tsx:96`, `self-check:37`, `vi.json:3054` | Thay bằng dấu phẩy | S |
| I1 | Trang học kỳ | P2 | Lưới chọn biểu tượng luôn mở, mỗi CLB một thẻ | `page.tsx` quanh dòng 415 | Gấp lại, ghi "Còn {n} câu lạc bộ chưa có biểu tượng" | S |

### Đã xét và loại (không phải lỗi)

| Nghi ngờ | Kết luận |
|---|---|
| "3 câu lạc bộ chờ duyệt" mà không có nút Duyệt | Dữ liệu mô phỏng sai. Bước kiểm tra chặn mở cổng khi còn CLB chưa duyệt |
| Thứ tự 10A1, 11A1, 12A1, 10A2 | Do dữ liệu mô phỏng. Bản thật sắp theo tên (xem O1) |
| Mọi lớp 36 học sinh, "Đang làm dở" lặp 0-1-2-3, mọi học kỳ 86% có mặt | Mẫu của dữ liệu mô phỏng |
| Thanh tab lệch mép nội dung trong ảnh 1280 px | Từ 72rem thanh tab ẩn, thanh bên thay thế |
| Xoá ghi chú không hỏi lại | Có hỏi lại (`XoaCoXacNhan`). Trả chỗ cũng bắt đánh dấu xác nhận |
| Badge đếm thông báo giành chú ý | Nền xám nhạt, không tranh với nút chính |

## 3. Audit data và toán

Công thức: tỉ lệ = đã nộp / sĩ số. Ở bản thật, `status` chỉ có `draft` hoặc `submitted` và `unique (term_id, membership_id)`, nên "Đã nộp + Đang làm dở + Chưa bắt đầu = sĩ số" luôn đúng.

| Bảng / thanh | Số đối chiếu | Kiểm tra | Kết luận |
|---|---|---|---|
| Thanh tổng, Tiến độ | 315/648 = 48,61% | Bề rộng 49% (làm tròn) | Pass, lệch 0,39 điểm |
| Thanh tổng, trang chủ quản trị | 315/648 | Bề rộng đúng 48,61%, khác thanh trên | Pass, nên dùng chung |
| 18 hàng lớp | nộp + dở + chưa = 36 | Đúng cả 18 | Pass |
| Tổng ba cột | 315 + 25 + 308 | = 648 | Pass |
| Trang chủ quản trị | 648 - 315 | = 333 "chưa nộp" | Pass |
| Phần trăm ở 0 và 100 | 0/36, 36/36 | 0%, 100% | Pass; biên 99,5% Fail (D3) |
| Chia cho 0 | `tong = 0` | Trang Tiến độ và lớp chủ nhiệm trả 0% | Pass; thiếu trạng thái rỗng (E1) |
| Lớp chủ nhiệm | 12/45 = 26,67% | Hiện 26% | Fail nhất quán (D2) |
| Lớp chủ nhiệm, danh sách | 45 - 12 = 33 | "Chưa nộp (33)" | Pass |
| Lớp chủ nhiệm, đang làm dở | Ghi 3 | Riêng phần thấy được đã có 5 dòng | Fail trong mô phỏng, cần kiểm bản thật |
| Lần xếp 1 | 610 + 150 + 40 + 3 = 803 | Tổng 824, thiếu 21 | Fail (D1) |
| Lần xếp 2 | 601 + 154 + 41 + 0 = 796 | Thiếu 28 | Fail |
| Lần xếp 3 | 592 + 158 + 42 + 0 = 792 | Thiếu 32 | Fail |
| Tỉ lệ NV 1 | 610/824 = 74,03%; 601/824 = 72,94% | Đúng, khác số chữ số thập phân | Pass (T3) |
| Điểm danh | Vắng 2/3, ngưỡng 2 | Cảnh báo đúng ngưỡng | Pass |
| Ví dụ trong đề bài | 473/720 = 65,69% | Công thức hiện tại cho thanh 66% | Pass |

## 4. Design tokens và spec component

### Quyết định màu (cần Truong chốt)

| Phương án | Được | Mất |
|---|---|---|
| **A. Giữ NM1, thêm đất nung cho thanh số liệu** | Đúng lựa chọn của Truong; nút không lẫn với "xoá / lỗi"; sửa ít | Đất nung ít xuất hiện hơn đề bài muốn |
| B. Đất nung cho nút, liên kết, tab | Đúng đề bài | Đảo NM1; `#C86442` chỉ đạt 3,92:1; đậm hơn thì sát màu lỗi `#A04037` |

| Cặp màu | Tỉ lệ | AA chữ nhỏ |
|---|---|---|
| `#C86442` trên trắng (hay chữ trắng trên nền này) | 3,92 | Không (chỉ chữ lớn và hình) |
| `#C86442` trên `#FBF0EC` | 3,50 | Không |
| `#A8502F` trên trắng | 5,45 | Đạt |
| `#A8502F` trên `#FBF0EC` | 4,87 | Đạt |
| `#E08A68` trên `#252524` (đêm) | 5,85 | Đạt |

### CSS variables (đủ cho phương án B; phương án A chỉ lấy `--accent` cho thanh)

```css
:root {
  --accent: #c86442;         /* hình, thanh, vạch; không dùng cho chữ nhỏ */
  --accent-strong: #a8502f;  /* chữ và nền nút */
  --accent-hover: #8f4126;
  --accent-soft: #fbf0ec;
  --on-accent: #ffffff;      /* chỉ đặt trên --accent-strong */
  --bg-canvas: #f6f6f5;
  --bg-surface: #ffffff;
  --border: #dadad7;
  --text-primary: #1d1d1c;
  --text-secondary: #535351;
  --track: #e7e7e5;
  --status-success: #416f52;  --status-success-soft: #dff0e4;
  --status-warning: #815b1f;  --status-warning-soft: #f7e6c3;
  --status-danger: #a04037;   --status-danger-soft: #ffe4e0;
  --status-info: #535351;     --status-info-soft: #eeeeec;
}
:root[data-theme="dark"] {
  --accent: #e08a68; --accent-strong: #e08a68; --accent-hover: #eca184;
  --accent-soft: #3a2a24; --on-accent: #1d1d1c;
  --bg-canvas: #161615; --bg-surface: #252524; --border: #424240;
  --text-primary: #f2f2f0; --text-secondary: #c0c0bd; --track: #3a3a38;
}
```

`--status-warning` dùng màu vàng, mà luật hiện tại dành vàng cho số bốc thăm. Nếu giữ luật đó thì cảnh báo dùng đỏ gạch kèm dấu chấm than.

### Tailwind

```css
/* v4 (dự án đang dùng) */
@theme inline {
  --color-accent: var(--accent);
  --color-accent-strong: var(--accent-strong);
  --color-accent-soft: var(--accent-soft);
  --color-canvas: var(--bg-canvas);
  --color-surface: var(--bg-surface);
  --color-track: var(--track);
}
```

```js
// v3
module.exports = { theme: { extend: { colors: {
  accent: { DEFAULT: "var(--accent)", strong: "var(--accent-strong)", soft: "var(--accent-soft)" },
  canvas: "var(--bg-canvas)", surface: "var(--bg-surface)", track: "var(--track)",
} } } };
```

### Sáu component lõi

| Component | Cấu trúc | Kích thước | Trạng thái | Cấm |
|---|---|---|---|---|
| `AppShell` | đầu trang, thanh bên 14rem, một tờ chính, cột phụ 18rem | một `--wrap`, một `--gutter` cho cả đầu trang | thanh bên mở / thu | thẻ lồng thẻ |
| `SubNavTabs` | liên kết, `aria-current`, gạch chân hoặc nền chọn | cao `--tap` 48 px, co theo chữ | chọn, rê, focus | hiện cùng lúc với thanh bên |
| `ProgressMetric` | số lớn, câu đơn vị, thanh, theo đúng thứ tự | thanh tổng 1rem, thanh hàng 0.5rem, cùng màu | 0, một phần, đủ, rỗng | làm tròn lên 100% |
| `StatusBadge` | dấu hình và chữ | chữ từ 15 px, góc 2 px | info, success, warning, danger | chỉ dùng màu |
| `ActionChipGroup` | tối đa 1 nút, còn lại cùng một kiểu chữ bấm | cách `--s-md`, cao `--tap` | tắt thì ghi lý do | trộn ba kiểu bấm |
| `DataTableRow` | `th scope="row"`, số căn phải, `tabular-nums` | đệm dọc `--s-md` | rê, lỗi | cột bị đẩy khỏi màn hẹp |

## 5. Blueprint 9 màn hình

| Màn | Giữ | Bỏ | Đổi |
|---|---|---|---|
| 1. Trang chủ quản trị | Năm bước, số lớn "315", bảng lớp thấp trước | Nhãn gạch chân trùng với hàng có mũi tên | Cột phải gộp "Học kỳ" và "Trường" thành mục gấp |
| 2. Trang học kỳ | Một nút theo giai đoạn | Cảnh báo lặp, link "Tiến độ đăng ký" trùng thanh bên | 3 mục gấp ở cột phải; gấp lưới biểu tượng; nới cột tên CLB |
| 3. Tiến độ đăng ký | Bảng phẳng, số căn phải | Chữ đỏ cho giờ nhắc lại | Số, thanh, nút theo thứ tự đó; gọn cột ở điện thoại; trạng thái 100% và rỗng |
| 4. Xếp câu lạc bộ | So sánh các lần xếp, bảng theo CLB | Số phần trăm lệch chữ số | Thêm cột "NV 4+"; thanh "Đã xếp" rộng hơn |
| 5. CLB phụ trách | Vạch 5 chặng, "cần theo dõi" | Căn giữa ở điện thoại | Một nút "Điểm danh", bốn lối đi một kiểu |
| 6. Lớp chủ nhiệm | Danh sách chưa nộp, nút in | `<meter>`, khung cuộn trong | `ProgressBar` chung; sửa khoảng hở dấu phẩy |
| 7. Điểm danh | Bảng ba ô chọn, một nút lưu | Không | "Trả chỗ" đặt sau cảnh báo có mức độ; nhật ký vẫn gấp |
| 8. Đăng ký của học sinh | Nút theo buổi, thanh bước dính đáy, lý do khi nút tắt | Không | Kiểm thanh dính trên máy 360 x 640 thật (chiếm khoảng 100 px) |
| 9. Kết quả của học sinh | Lý do đánh số, số bốc thăm màu vàng | Khung trung tính cho cảnh báo vắng | Nhãn "Chỗ hiện tại" / "Lúc công bố"; cảnh báo đúng mức |

## 6. Lộ trình

| Phase | Việc | Bài canh |
|---|---|---|
| 1. Sửa nhanh | D1, D2, D3, R2, R3, C1, V1, V2 | kiểm thử đơn vị cho tỉ lệ; RPC thống kê (migration, thử trên nhánh Neon thử) |
| 2. Cấu trúc | R1, R4, S1, H1, H2, L1, E1, O1 | so ảnh 360 / 1280; khung chờ phải dựng lại (`rut-khung-cho.mjs`) |
| 3. Đánh bóng | T1, T3, N1, N2, M1, G1, I1, quyết định màu | tương phản, `tu_vung.test.ts`, VI / EN đứng yên |

Danh sách hồi quy: không tràn ngang ở 360 px; mỗi trang một nút đầy; sáng và đêm; tên CLB 90 ký tự; dữ liệu rỗng và đầy; phóng chữ 200%.

Phương án dự phòng nếu chỉ có nửa ngày: D1, D2, D3, R3.

## 7. Code ví dụ

### ProgressBar dùng chung cho tổng và hàng

```tsx
// web/src/lib/ti_le.ts
export function tiLe(a: number, tong: number) {
  const rong = tong > 0 ? Math.min(100, (a * 100) / tong) : 0; // bề rộng: số đúng
  const chu = a > 0 && rong < 1 ? "<1%" : `${Math.floor(rong)}%`; // chữ: không bao giờ làm tròn lên
  return { rong, chu };
}

// web/src/components/ui/ProgressBar.tsx
export default function ProgressBar({ a, tong, co = "hang" }: { a: number; tong: number; co?: "tong" | "hang" }) {
  return (
    <span aria-hidden="true" className={`block overflow-hidden rounded-full bg-track ${co === "tong" ? "h-4" : "h-2"}`}>
      <span className="block h-full bg-accent" style={{ width: `${tiLe(a, tong).rong}%` }} />
    </span>
  );
}
```

Thanh là trang trí (`aria-hidden`); con số bên cạnh là nội dung cho trình đọc màn hình.

### Thanh bên và badge thông báo

```diff
 // web/src/components/trang/KhungBen.tsx
+  const viec = t(dangGap ? "moThanhBen" : "gapThanhBen");
-  <button type="button" className="ben-nut" aria-expanded={!dangGap} aria-controls="khung-ben-muc" aria-label={t("qtNhan")} ...>
+  <button type="button" className="ben-nut" aria-expanded={!dangGap} aria-controls="khung-ben-muc" aria-label={viec} title={viec} ...>
```

```tsx
export function NotificationBadge({ so }: { so: number }) {
  if (so <= 0) return null;
  return (
    <span aria-hidden="true" className="min-w-6 rounded-full bg-track px-1.5 text-center text-[0.9375rem] font-bold leading-6 tabular-nums">
      {so > 99 ? "99+" : so}
    </span>
  );
}
```

Liên kết chứa badge mang nhãn đầy đủ ("Thông báo, 2 chưa đọc"), như `ChuongThongBao.tsx` đang làm. Thêm khoá chữ mới ở cả `vi.json` và `en.json`.

## 8. Cần xác minh trước khi chốt PR

1. `stats` của các lượt xếp đã lưu có đủ `so_dong` để tính bù NV 4+ không; RPC vòng 2 và đổi chỗ (`da_xep`, `chua_xep`) có cần cột này không.
2. "Đang làm dở" và danh sách chưa nộp của lớp chủ nhiệm có đọc cùng một nguồn không.
3. Trường thật đặt tên lớp kiểu gì (10A1 đến 10A12, hay 10/1), để chọn cách sắp.
4. Lệch mép đầu trang (S1) trên bản chạy thật, vì ảnh ở đây là ảnh ghép.
5. Buổi điểm danh hiện "Thứ Tư 30/12" trong khi CLB sinh hoạt "Thứ Sáu": mô phỏng sai, hay trang cho chọn ngày lệch thứ.
6. Thông báo nghỉ buổi lưu sẵn tiếng Việt nên hiện tiếng Việt trên trang EN: có chấp nhận không.
7. Lưới chọn biểu tượng với 20 CLB, chụp khi có dữ liệu.
8. Đối chiếu VI / EN: quét 9 trang EN chỉ thấy tiếng Việt ở tên riêng, dữ liệu nhà trường nhập và thông báo đã lưu; chưa quét tooltip.

## Kết luận của hội đồng

**Quyết định:** không thiết kế lại. Sửa độ đúng của số trước, điện thoại sau, khung và cột phải cuối cùng. Về màu, hội đồng chọn phương án A.

**Vì sao:** lỗi đáng ngại nằm ở con số và ở màn hẹp. Đổi màu nút không sửa lỗi nào trong số đó, lại đảo một lựa chọn Truong vừa chốt và làm nút chính gần màu báo lỗi.

**Việc tiếp theo:** D1, D2 và D3, R1 đến R3, C1, V1, rồi Phase 2.

## Ảnh

![Khung và trang tiến độ, 1280 px](anh/01_khung_tien_do_1280.png)
![Tiến độ ở 360 px, mất cột tỉ lệ](anh/02_tien_do_360.png)
![Lớp chủ nhiệm: thanh khác màu, bảng bị cắt](anh/03_lop_chu_nhiem.png)
![Xếp câu lạc bộ: các cột không cộng đủ](anh/04_xep_cau_lac_bo.png)
![CLB phụ trách ở 360 px: căn giữa lẫn căn trái](anh/05_giao_vien_360.png)
![Trang học kỳ: cột phải dày, cảnh báo lặp](anh/06_trang_hoc_ky.png)

## Đính chính sau khi sửa (31/12/2026)

| Mục | Sai ở đâu | Đã làm |
|---|---|---|
| R4 | Căn giữa ở điện thoại là yêu cầu của Truong (NT3, 30/12) | Giữ nguyên |
| H2 | Ba kiểu bấm đúng luật gạch chân và "một nút đầy, một nút phụ" (DESIGN.md mục 8) | Giữ nguyên |
| I1 | Thẻ chọn biểu tượng được quyết định luôn mở (BT17, có bài canh) | Giữ nguyên |
| N1 | Nút không thêm chữ mới (LG14, có bài canh) | Chỉ thêm tooltip bằng tên sẵn có |
| H1 | Gộp ba mục gấp sẽ thành gấp trong gấp (L25); link "Tiến độ" cần cho luật bốn lần bấm | Chỉ bỏ câu lặp |
