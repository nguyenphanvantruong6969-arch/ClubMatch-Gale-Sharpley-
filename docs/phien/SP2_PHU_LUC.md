# SP2 appendix: words, examples, page verdicts

## A. New sentences of `/register-school` (`dangKyTruong`, both languages; adjust only for `DESIGN.md` wording rules)
| Where | Tiếng Việt | English |
|---|---|---|
| Group 1, 2 | Thông tin trường / Người gửi đơn | School details / Sender |
| Refused notice | Đơn của {ten} chưa được duyệt. Lý do: {ly_do} Có thể sửa thông tin rồi gửi đơn mới. | The application for {ten} was not approved. Reason: {ly_do} Correct the details and send a new one. |
| Side heading, step one | Gửi đơn | Send the application |
| Left to send | Còn {n} lần gửi trong 30 ngày. Mỗi lần chỉ có một đơn chờ duyệt. | {n} sends left in 30 days. Only one application can wait at a time. |
| Button, step one | Kiểm tra đơn | Check the application |
| Heading, step two | Kiểm tra trước khi gửi | Check before sending |
| Summary labels | Tên trường, Đường dẫn, Tỉnh thành, Số học sinh, Chức vụ, Ghi chú | School, Address, Province, Students, Position, Note |
| Under the summary | Sau khi gửi còn {n} lần gửi trong 30 ngày. Đơn đã rút vẫn được tính. | After this, {n} sends are left in 30 days. Withdrawn applications count. |
| Buttons, step two | Gửi đơn / Sửa lại | Send / Edit |
| None left | Đã dùng đủ 3 lần gửi trong 30 ngày. Có thể gửi đơn mới từ ngày {ngay}. | All 3 sends in 30 days are used. A new application can be sent from {ngay}. |
| Withdraw, question | Rút đơn này? Đơn đã rút vẫn được tính vào 3 lần gửi trong 30 ngày. | Withdraw this application? It still counts toward the 3 sends in 30 days. |
| Older applications | Đơn trước đây | Earlier applications |
| Address hint | Nếu để trống, ClubMatch sẽ tạo từ tên trường. | If left empty, ClubMatch makes it from the school name. |
| `/vao` button | Hiện mã / Ẩn mã | Show code / Hide code |

## B. Examples and widths
Every example starts with "Ví dụ:" / "Example:". An example already written in a hint moves into the field: never in both. A rule never moves.

| Field | Example | Width | Lot |
|---|---|---|---|
| Đơn trường: tên / đường dẫn | THPT Chu Văn An / thpt-chu-van-an | full | B |
| tỉnh / chức vụ | Hà Nội / Phó hiệu trưởng | `.be-vua` | B |
| số học sinh / ghi chú | 800 / thpt-vidu.edu.vn | `.be-so` / full | B |
| Học kỳ: tên (`hoc-ky/page.tsx`, three forms) | Học kỳ 1 năm 2026-2027 | full | C |
| Tên buổi, tên câu lạc bộ, tên nhóm (`[term]/page.tsx`) | Thứ Hai, Bóng rổ, Đội tuyển Toán | `.be-vua` | C |
| Thoả thuận: tên, chức vụ | Nguyễn Văn An, Hiệu trưởng | `.be-vua` | C |
| Ngày nghỉ: tên (`NgayNghiChung.tsx`) | Tết Nguyên đán | `.be-vua` | C |
| Sự kiện: tên, địa điểm (`DsSuKien.tsx`) | Đêm nhạc gây quỹ, Hội trường A | full | C |
| Thông báo: tiêu đề (câu lạc bộ, ban cán sự) | Đổi phòng sinh hoạt tuần này | full | C |
| Phiếu thiết lập: lịch | 15:30 đến 17:00 | `.be-vua` | C |
| Thử thách: tên | Kiểm tra đầu vào | full | C |
| Email đăng nhập | ten@truong.edu.vn | full | C |
| Every other `type="number"` outside `.o-ngan` | none | `.be-so` | C |

**No example, on purpose:** the word typed to confirm a deletion; reasons, survey answers, comments and appeals (an example steers the answer); the six digit code; the code a parent types; the text and options of a test question; anything already filled in.

## C. The 71 pages whose typical line is short (1280px)
- **42 fit one screen: no change** (`DESIGN.md` rule 15). Decided by height, not looked at one by one.
- The 29 taller ones were looked at as small pictures.
- **21 of them: no change.** Reading text, tables, lists of steps, or already two columns: `a_goiy`, `b_bb`, `b_bc`, `b_cb_chua_chon`, `b_dc_xem_truoc`, `b_gy`, `b_th`, `b_v2_xem_truoc`, `c_a_hoso`, `c_home_nhucau`, `c_hoso_trong`, `c_sk_homnay`, `c_sk_trong`, `c_tt_soan`, `c_tt_soan_trong`, `c_tt_xem`, `ck_faq`, `dk_xem`, `kq_day`, `ph_con`, `tu_kiem`.
- **8 change** (three forms and five states of the calendar page), plus one gap found on the way:

| Scene | File | Change |
|---|---|---|
| `dk_truong` | `register-school/page.tsx` | Lot B |
| `c_home_thietlap` | `PhieuThietLapForm.tsx` | Number fields to `.be-so` |
| `c_tt_tao` | `CaiDatForm.tsx` | Numbers to `.be-so`; opening and closing time in one row (`.o-ngan`) |
| `nn_trong`, `nn_chua_lich`, `nn_mot_moi_them`, `nn_ten_dai`, `nn_truoc_cong_bo` | `lich/page.tsx` | First and last day in one row (`.o-ngan`) |
| Export bar at 1280, filter row at 360 | `.ds-thanh` (60px, 4 scenes) and `.form-row` (109px, 4 scenes) under the page title | Other pages have 19 to 51px there. Find the cause first, then bring both to 24 to 48px |
| `a_pb_luu`, `a_pb_publish`, `b_thoa_thuan`, `c_tt_soan_khoa` | notice above `.hai-cot` | Notice starts 16px right of the sheet: same treatment as `.bao-don`, left edge equal to the sheet's. `.draft-banner` of `b_thoa_thuan` too. Measured on all 54 two-column scenes; the other 50 are fine |

A start and an end may share a row; other fields stay in one column (S8).

## D. How the numbers were made
`scripts/soi`, 159 Vietnamese scenes, simulated data. "Typical line" is `dung` in `chup.mjs` (median over bands of 80px). "Empty right side" is the furthest right edge of any text, field or button, under 0.6 of the content width.
Prototype: the refused scene, rearranged in the browser, tried with ordinary and longest allowed values. It shows layout and the double click; it does not prove the server part.
