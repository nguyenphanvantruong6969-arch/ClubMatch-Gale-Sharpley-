# 07 — Tầng 1: đặc tả từ góc nhìn người dùng (2026-12-20)

Bản này thay "Tầng 1" của buổi brainstorm. Đã đối chiếu với mã nguồn: vài ý tưởng **đã có sẵn**, nên tầng 1 được sắp lại
theo khoảng trống thật. Nguyên tắc: lạc quan về đích, cẩn thận về cách làm. Mọi số liệu dự kiến là **giả định**, phải đo lại.

## 0. Kiểm thực tế: ý tưởng nào đã có?

| Ý tưởng buổi brainstorm | Đã có trong web | Khoảng trống thật |
|---|---|---|
| "Vì sao em ở đây" | **Có**: `/s/[org]/ket-qua` hiện câu lý do cho từng nguyện vọng (`lib/phan_bo/ly_do.ts`, khớp từng chữ với động cơ) | Thiếu "bước tiếp theo": khi nào, ở đâu, mang gì, thêm vào lịch |
| Câu "xếp thật lòng" | **Có bản nháp** trong phiếu (F4/A4), chờ Truong duyệt lời | Thiếu bước xem lại phiếu trước khi nộp + biên nhận |
| Điểm danh nhanh | **Có**: D6, mặc định sẵn trạng thái, giáo viên chỉ sửa em vắng | QR học sinh tự quét **không nên làm** (xem 3.6) |
| Nhân bản học kỳ | **Có**: `sao_chep_hoc_ky` (không chép dữ liệu học sinh) | Admin không biết là có: thiếu lối vào ở trang chủ |
| Thẻ CLB | **Có**: mô tả ≤ 500 ký tự + ảnh (F3/A3) | Mô tả tự do nên CLB viết sơ sài; thiếu "một buổi diễn ra thế nào" |
| Khảo sát tuần 3, danh sách chờ | **Có**: BS1, C6 | Chưa nối thành "cơ hội thứ hai" |
| Tuần học thử, hồ sơ hoạt động, báo cáo cuối kỳ | **Chưa** | Mới hoàn toàn |

## 1. Người dùng thật (chân dung giả định, dựa trên bối cảnh THPT Việt Nam)

| Ai | Tình huống | Điều họ sợ | Một câu họ sẽ nói nếu hài lòng |
|---|---|---|---|
| **Minh**, lớp 10 | Mới vào trường, chưa biết CLB nào ra sao, chọn theo bạn | Vào CLB chán, bị kẹt cả năm | "Em được thử trước rồi mới chọn." |
| **Lan**, lớp 11 | Định nộp hồ sơ du học, cần chứng minh hoạt động | Hoạt động 2 năm mà không có giấy tờ gì | "Em tải được hồ sơ có xác nhận của trường." |
| **Cô Hạnh**, phụ trách CLB Robotics | 30 em, 2 buổi/tuần, dạy thêm 4 lớp | Thêm việc giấy tờ | "Điểm danh 10 giây, cuối kỳ có báo cáo sẵn." |
| **Thầy Tuấn**, phó hiệu trưởng | 800 em, 20 CLB, phụ huynh hay gọi điện | Bị khiếu nại "xếp không công bằng" | "Phụ huynh hỏi gì cũng có câu trả lời trên điện thoại." |
| **Chị Hoa**, phụ huynh | Dùng Zalo, ít đọc email | Không biết con có đi CLB thật không | "Tôi thấy con đi đủ buổi." |

## 2. Hành trình một học kỳ và điểm đau

| Thời điểm | Minh (học sinh) | Cô Hạnh (giáo viên) | Thầy Tuấn (admin) | Điểm đau lớn nhất |
|---|---|---|---|---|
| Trước khi mở cổng | Lướt danh sách CLB | Viết mô tả CLB | Chuẩn bị học kỳ | Thẻ CLB sơ sài → chọn theo bạn |
| Mở cổng (3–7 ngày) | Xếp nguyện vọng | — | Theo dõi số đã nộp | Không chắc "nộp xong chưa", sợ xếp sai thứ tự |
| Công bố | Xem kết quả | Nhận danh sách | Trả lời phụ huynh | "Rồi giờ làm gì? Buổi đầu ở đâu?" |
| Tuần 1–3 | Đi sinh hoạt | Điểm danh | — | Em vào nhầm CLB không có lối ra |
| Tuần 3 | Khảo sát (BS1) | — | Xem tổng hợp | Khảo sát xong không có gì xảy ra |
| Cuối kỳ | Cần chứng nhận | Viết báo cáo tay | Báo cáo Sở/BGH | Làm báo cáo và giấy tờ bằng tay |

## 3. Tầng 1 mới: 6 tính năng

Mỗi tính năng: câu chuyện người dùng, phạm vi tối thiểu (MVP), **không làm**, rào chắn, tiêu chí xong, chỉ số, quy mô.

### 3.1 Thẻ CLB "đọc là hiểu" (S) — làm đầu tiên
- **Câu chuyện:** Minh mở một CLB và trong 20 giây biết: một buổi làm gì, ai dạy, mấy giờ ở đâu, bao nhiêu chỗ, CLB hợp với ai.
- **MVP:** thay ô mô tả tự do bằng 4 ô có gợi ý: "Một buổi diễn ra thế nào" (≤ 200 ký tự), "Hợp với em nếu…", "Cần chuẩn bị gì",
  "Năm trước làm được gì" (tuỳ chọn); hiện giờ/phòng (D2 đã có), người phụ trách, số chỗ. Admin thấy CLB nào **thẻ còn trống** trước khi mở cổng.
- **Không làm:** video tải lên (tốn Blob, cần kiểm duyệt) → để sau, chỉ cho dán liên kết YouTube không công khai.
- **Rào chắn:** chữ do giáo viên viết; giới hạn ký tự; không chứa thông tin học sinh.
- **Xong khi:** thẻ hiển thị tốt ở 390 px; kiểm tra trước khi mở cổng cảnh báo thẻ trống (`kiem_tra_chuyen` thêm cảnh báo, không chặn).
- **Chỉ số:** % CLB có đủ 3 ô bắt buộc trước khi mở cổng (đích ≥ 90 %).

### 3.2 Tuần học thử (M) — lạc quan nhất, phải cẩn thận nhất
- **Câu chuyện:** trước khi mở cổng một tuần, Minh đăng ký thử tối đa 3 buổi ở 3 CLB, đi thử, rồi mới xếp nguyện vọng.
- **MVP:** admin bật "tuần học thử" + chọn ngày; mỗi CLB đặt số chỗ thử mỗi buổi; học sinh đăng ký thử (tối đa 3); khi quá chỗ thì **bốc thăm với hạt giống riêng** (không dùng STB, không "ai đến trước
  được trước"); huỷ được trước 12 giờ; giáo viên thấy **số lượng** và danh sách tên để đón; nhắc trước 1 ngày (B2).
- **Không làm:** chấm điểm buổi thử; ghi "đã thử" vào hồ sơ.
- **Rào chắn (bất biến luật 2):** việc đi thử **không bao giờ** vào ưu tiên. Với CLB Tuyển chọn, người chấm bài thi **không thấy** ai đã đi
  thử (tránh thiên vị); **rủi ro còn lại:** giáo viên vẫn có thể nhận ra mặt/giọng trong bài thi MEDIA, nên đóng băng danh sách
  `giu_cho` trước tuần thử và ghi nhật ký mọi thay đổi. Test bảo vệ: ưu tiên và kết quả xếp không đổi khi thêm/xoá dữ liệu học thử.
- **Xong khi:** giữ chỗ an toàn khi đông (khoá dòng, như C6); test RLS; test bất biến trên.
- **Chỉ số:** % học sinh lớp 10 đi ít nhất 1 buổi thử; tỉ lệ "muốn chọn lại" ở khảo sát tuần 3 của nhóm có thử so với nhóm không thử
  (**chỉ là tương quan**, không phải nhân quả, vì em chủ động đi thử có thể khác em không đi).

### 3.3 Xem lại phiếu trước khi nộp + biên nhận (S)
- **Câu chuyện:** Minh bấm "Nộp" thì thấy trang tóm tắt: thứ tự nguyện vọng, huy chương, buổi. Có 3 dấu kiểm: đủ nguyện vọng chưa,
  có CLB trùng buổi không, huy chương có đúng ý không. Nộp xong nhận biên nhận có giờ nộp và mã ngắn.
- **Rào chắn:** chỉ cảnh báo, không chặn; câu "xếp thật lòng" dùng bản Truong duyệt; không hiện "cơ hội trúng tuyển" (dễ làm học sinh
  xếp chiến thuật khi danh sách có giới hạn).
- **Chỉ số:** số lần nộp lại sau khi nộp (giảm), khiếu nại "em bấm nhầm" (giảm).

### 3.4 Kết quả có "bước tiếp theo" (S)
- **Câu chuyện:** đầu trang kết quả là một thẻ: "Em vào CLB Robotics · Thứ 3, 16:30 · Phòng B204 · Cô Hạnh · Mang laptop nếu có",
  nút "Thêm vào lịch" (.ics) và "Chia sẻ cho phụ huynh" (đường dẫn chỉ đọc, có hạn).
- **Đã có:** câu lý do từng nguyện vọng; danh sách chờ; khiếu nại; phản hồi. Chỉ ghép lại và đưa thẻ lên đầu.
- **Rào chắn:** đường dẫn cho phụ huynh dùng cơ chế liên kết phụ huynh D5 hiện có, không tạo cửa mới.
- **Chỉ số:** % em có mặt ở buổi đầu (D6), đích ≥ 90 %.

### 3.5 Cơ hội thứ hai (M) — Truong đã duyệt 2026-12-20, mục T1-5 (xem `08_PHAN_BIEN_CO_HOI_THU_HAI.md`)
- **Câu chuyện:** ngày 14–18 sau công bố, Minh thấy CLB mình chọn không hợp. Minh mở "Xin đổi CLB", xếp các CLB đang mở theo thứ tự,
  nộp (ràng buộc). Hết cửa sổ, hệ thống xếp vào **chỗ dư**.
- **Không đọc khảo sát.** Khảo sát tuần 3 (BS1, ngày 21–35) giữ nguyên, không mở quyền gì.
- **Chỗ dư** = sức chứa − người đang giữ − lời mời C6 đang mở − chỗ B6 đang giữ. CLB còn người chờ đủ điều kiện thì **không mở**.
- **Cách xếp:** Gale–Shapley trên chỗ dư, khoá ưu tiên đóng băng; Tuyển chọn chỉ nhận em **đã thi và đạt ngưỡng**; suất ưu tiên mềm hai lượt;
  CLB Tự do ai xin cũng vào. Không ai đang giữ chỗ bị đẩy ra. Chỉ chạy ở pha MONITORING, một giao dịch, khoá như F1.
- **Sau khi đổi:** lý do `co_hoi_2`; rút em khỏi mọi danh sách chờ và huỷ lời mời mở; chỗ cũ đưa ngay cho `moi_cho_trong`.
- **Giới hạn:** 1 lần/học kỳ; trần số em rời mỗi CLB; chặn khi CLB cũ tụt dưới `min_members`. Admin bật/tắt.
- **Nhãn:** "Ổn định trên phần chỗ dư, với điều kiện không ai đang giữ chỗ bị đẩy ra".
- **Chỉ số:** số em đổi; tỉ lệ đi đủ buổi ở CLB mới so với nhóm ở lại (**chỉ là tương quan**, nhóm đổi là tự chọn).

### 3.6 Bớt giấy tờ cho thầy cô (S + M)
- **(S) Lối vào cho thứ đã có:** trang chủ admin gợi ý "Học kỳ mới? Sao chép từ HK trước" (`sao_chep_hoc_ky`).
- **(M) Báo cáo cuối kỳ một nút:** PDF cho BGH: số em mỗi CLB, % đi đủ buổi, số trả chỗ, tổng hợp khảo sát (chỉ nhóm ≥ 5 em, như BS1), tỉ lệ được vào NV1–3.
- **(M) Hồ sơ hoạt động của học sinh** (cho Lan): theo học kỳ, gồm CLB, số buổi có mặt / tổng số buổi, vai trò (thành viên / trưởng nhóm do giáo viên đặt),
  một dòng nhận xét **do giáo viên viết** (tuỳ chọn). Admin "xác nhận" cả học kỳ một lần. Học sinh tải PDF có mã QR dẫn tới trang kiểm tra chỉ hiện:
  tên, trường, CLB, học kỳ, % chuyên cần. Học sinh thu hồi được đường dẫn.
- **Không làm:** QR để học sinh tự điểm danh. Lý do: học sinh chụp mã gửi bạn là "có mặt hộ"; muốn chống thì phải đổi mã liên tục + giáo viên
  xác nhận lại, chậm hơn cách hiện tại (mặc định có mặt, chỉ sửa em vắng). Bảng xếp hạng học sinh, chuỗi ngày đi học kiểu trò chơi.
- **Rào chắn hồ sơ:** không có điểm thi, không có lý do vắng, không có dữ liệu em khác; chữ ký xác nhận của trường là việc của admin.

## 4. Thứ tự làm và quy mô

| Thứ tự | Mục | Quy mô | Phụ thuộc | Cần Truong? |
|---|---|---|---|---|
| 1 | 3.1 Thẻ CLB đọc là hiểu | S | — | Không |
| 2 | 3.4 Kết quả có bước tiếp theo | S | — | Không |
| 3 | 3.3 Xem lại phiếu + biên nhận | S | Lời "xếp thật lòng" đã duyệt | **Duyệt lời** |
| 4 | 3.6a Lối vào sao chép học kỳ | S | — | Không |
| 5 | 3.6c Hồ sơ hoạt động | M | D6 | Không (admin trường tự xác nhận) |
| 6 | 3.6b Báo cáo cuối kỳ | M | BS1, D6 | Không |
| 7 | 3.2 Tuần học thử | M | D2, B2 | Không, nhưng phải có test bất biến |
| 8 | 3.5 Cơ hội thứ hai | M | BS1, C6, F1 | Đã duyệt 2026-12-20 |

## 5. Đo "hài lòng" thế nào (không đo thì không biết có 10× hay không)

| Chỉ số | Nguồn | Hiện tại | Đích (giả định) |
|---|---|---|---|
| "Có muốn chọn lại CLB này" | BS1 | chưa có số thật | +20 điểm % sau 2 học kỳ |
| Có mặt buổi đầu | D6 | chưa đo | ≥ 90 % |
| Khiếu nại / 100 em | C4 | chưa đo | giảm một nửa |
| Thời gian từ mở phiếu tới nộp | PostHog | chưa đo | ≤ 3 phút (trung vị) |
| Trường dùng lại học kỳ sau | Neon | — | ≥ 80 % |

Ghi chú khoa học: số đo trên trường thật là dữ liệu THẬT; số trong `du_lieu_test/` là MÔ PHỎNG. Không trộn hai loại trong báo cáo.

## 6. Tầm nhìn (lạc quan) và rủi ro (cẩn thận)

**Lạc quan:** sau 2 học kỳ, mỗi học sinh lớp 10 thử trước khi chọn, vào đúng CLB ngay lần đầu hoặc tìm được chỗ ở tuần 3, ra trường với
hồ sơ hoạt động có xác nhận; giáo viên không còn làm báo cáo tay; phụ huynh hỏi gì cũng có câu trả lời trên điện thoại.

| Rủi ro | Xác suất | Cách chặn |
|---|---|---|
| Tuần học thử làm lệch chấm thi CLB Tuyển chọn | Trung bình | Người chấm không thấy ai đi thử; test bất biến |
| Cơ hội thứ hai chen hàng danh sách chờ, lách ngưỡng Tuyển chọn, làm hỏng khảo sát | Cao | Danh sách chờ đi trước; chỉ em đạt ngưỡng; không đọc khảo sát (xem 08) |
| Hồ sơ hoạt động bị làm giả | Thấp | Trang kiểm tra trên tên miền của ClubMatch, mã ký HMAC, thu hồi được |
| Giáo viên không điền thẻ CLB | Cao | Cảnh báo trước khi mở cổng; mẫu câu gợi ý; admin thấy danh sách thẻ trống |
| Thêm tính năng làm trang rối | Trung bình | Mỗi màn hình một việc chính; kiểm 390 px; xem lại theo DESIGN.md |

## 7. Prompt giao việc (dán vào phiên mới)

```
Mục T1-1 (thẻ CLB đọc là hiểu). Đọc docs/kien_truc_10x/07_TANG1_DAC_TA.md mục 3.1. Migration: thêm cột tuỳ chọn cho club
(mot_buoi, hop_voi, chuan_bi, nam_truoc; mặc định ''; giới hạn ký tự), giữ description cũ (luật 1). Cấp quyền sửa như description.
Cảnh báo (không chặn) trong kiem_tra_chuyen khi CLB thiếu 3 ô đầu. Thẻ ở bước chọn (web/src/components/dang_ky/ChiTietClb.tsx).
Tests Postgres + vitest; Playwright 390 px; đủ vi/en.
```
```
Mục T1-4 (kết quả có bước tiếp theo). Mục 3.4. Thẻ đầu trang /s/[org]/ket-qua: CLB, giờ, phòng (D2), người phụ trách, cần chuẩn bị;
nút tải .ics (tạo ở máy chủ, không lưu); nút chia sẻ phụ huynh dùng liên kết D5 hiện có. Không đổi quyền đọc. Tests vitest + Playwright.
```
```
Mục T1-3 (xem lại phiếu + biên nhận). Mục 3.3. Bước tóm tắt trước khi gửi trong DangKyForm; 3 cảnh báo không chặn; biên nhận có giờ nộp.
Không hiện cơ hội trúng tuyển. Câu "xếp thật lòng" giữ khoá dangKy.goiY.thatLong (chờ Truong duyệt lời: ghi Needs Truong).
```
```
Mục T1-6a/6b/6c. Mục 3.6. (a) gợi ý sao_chep_hoc_ky trên trang chủ admin; (b) báo cáo cuối kỳ PDF (nhóm < 5 em thì che như BS1);
(c) hồ sơ hoạt động: bảng vai trò CLB + nhận xét giáo viên, admin xác nhận theo học kỳ, PDF + trang kiểm tra công khai tối thiểu
(mã ký HMAC, thu hồi được). Mỗi phần một nhánh/PR; test RLS cho trang kiểm tra công khai.
```
```
Mục T1-2 (tuần học thử). Mục 3.2. Bảng trial_slot/trial_booking; tối đa 3/em; quá chỗ thì bốc thăm hạt giống riêng (không STB); nhắc B2.
BẮT BUỘC test bất biến: kết quả xếp và ưu tiên byte-identical khi thêm/xoá mọi dữ liệu học thử; người chấm CLB Tuyển chọn không đọc được trial_booking.
```
```
Mục T1-5 (cơ hội thứ hai). Mục 3.5 + 08_PHAN_BIEN_CO_HOI_THU_HAI.md. Đã duyệt 2026-12-20; giao thức docs/phien/T1-5_GIAO_THUC.md. Không đọc khao_sat_tuan3.
Chỗ dư trừ lời mời C6 + chỗ B6; danh sách chờ đi trước; Tuyển chọn chỉ em đạt ngưỡng; ly_do co_hoi_2; chỗ cũ → moi_cho_trong cùng giao dịch.
Làm đủ bộ test ở mục 2 của 08 (gồm test đồng thời với tra_loi_loi_moi).
```
