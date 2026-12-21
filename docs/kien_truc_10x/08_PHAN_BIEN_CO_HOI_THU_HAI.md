# 08 — Phản biện cơ chế "Cơ hội thứ hai" (§3.5) và "Tuần học thử" (§3.2)

Ngày 2026-12-20. Phiên phản biện độc lập, chỉ đọc, 4 vai: lý thuyết ghép cặp, tâm lý học đường, trung thực nghiên cứu, kỹ sư vận hành.
Anh đã tự kiểm lại các điểm then chốt trong mã (ghi ở cột "Đã kiểm").

**Phán quyết: THIẾT KẾ LẠI.** Không bỏ: mục tiêu đúng (em xếp nhầm CLB hiện không có lối ra). Bản §3.5 cũ sai ở 3 chỗ gốc:
gắn quyền đổi vào câu trả lời khảo sát; định nghĩa "chỗ trống" sai nên giẫm lên danh sách chờ C6; thêm luật thứ ba lệch với vòng 2 của kiosk.

## 1. Lỗi xếp theo mức độ

| # | Mức | Lỗi | Kịch bản hỏng | Đã kiểm |
|---|---|---|---|---|
| 1 | Nghiêm trọng | Lách ngưỡng CLB Tuyển chọn | Em chưa thi được nhóm 2 (chỉ STB) nên vào chỗ mà em đã thi dưới ngưỡng bị từ chối | `rbda_priority_pipeline.py:189` (tier2 chỉ STB) |
| 2 | Nghiêm trọng | Khảo sát thành "vé đổi chỗ" | Chỉ số thật chính `chon_lai` bị bơm/nén; em rời CLB ngay sau khảo sát lộ ra ai trả lời "không" (phá ẩn danh k≥5) | BS1 sửa được câu trả lời (`on conflict … do update`, dòng 153) |
| 3 | Lớn | Chen hàng danh sách chờ | B6 cố ý để trống 1 chỗ cho W1 đang giữ lời mời 48 giờ ở CLB khác; vòng đổi trao chỗ đó cho M ưu tiên thấp hơn | `sua_f1_xep_cho_ngoi.sql:328` (`exit when … e.vuong`) |
| 4 | Lớn | Bỏ sót đúng nhóm cần giúp | Em bị nhả do vắng (D6) hoặc chưa có CLB không làm được khảo sát nên không xin được; thực tế chạy ở tuần 5–7 chứ không phải tuần 3 | BS1 mở ngày 21, đóng ngày 35 (dòng 4) |
| 5 | Lớn | Luật thứ ba lệch luật cũ | Kiosk `fa_vong_2` xếp chỗ còn lại chỉ theo STB; §3.5 dùng điểm + STB | `fa_sau_xep.py`, `api_sau_xep.py` |
| 6 | Lớn | Đổi nhiều lần qua cửa sau | CLB mới có `rank` rỗng thì C6 coi là hạng 1.000.000, em vẫn nhận lời mời từ mọi danh sách chờ cũ | `sua_f1…sql:324` |
| 7 | Nhỏ | Bỏ qua suất ưu tiên mềm; trần 3 CLB phá chống khai gian trong vòng; cả nhóm bạn rời đi làm CLB tụt dưới `min_members`; nhãn "không bảo đảm ổn định" mơ hồ | | |

Anh nhận sai: bản §3.5 cũ do anh viết. Lỗi 1, 3 và 6 lẽ ra anh phải thấy khi đọc C6/F1.

## 2. Thiết kế tối thiểu chấp nhận được (đã ghi vào §3.5 mới)

- **Không đọc khảo sát.** BS1 giữ nguyên, đo CLB em thật sự đang đi.
- **Cửa sổ:** ngày 14–18 sau công bố, trước khi BS1 mở (ngày 21).
- **Ai được xin:** mọi học sinh đang hoạt động, gồm em chưa có CLB. Em bị nhả do vắng (D6): chỉ khi admin bật.
- **Xin:** danh sách CLB có thứ tự, không giới hạn số lượng; nộp là ràng buộc.
- **Xếp** (chỉ ở pha MONITORING, một giao dịch, khoá theo thứ tự của F1):
  1. chỗ đang có lời mời C6 mở hoặc đang giữ (B6) tính là đã có người;
  2. CLB còn người trong danh sách chờ đủ điều kiện thì **không mở** (danh sách chờ đi trước);
  3. còn lại: Gale–Shapley trên chỗ dư với khoá ưu tiên đóng băng: Tuyển chọn chỉ nhận em **đã thi và đạt ngưỡng** (−điểm, −huy chương, STB); Giới hạn: −huy chương, STB; suất ưu tiên mềm xếp hai lượt; CLB Tự do: ai xin cũng vào.
- **Sau khi đổi:** lý do mới `co_hoi_2` trong `placement_change`; rút em khỏi mọi danh sách chờ, huỷ lời mời mở; chỗ cũ đưa ngay cho `moi_cho_trong` trong cùng giao dịch.
- **Giới hạn:** 1 lần/học kỳ; trần số em rời mỗi CLB; chặn nếu CLB cũ tụt dưới `min_members`.
- **Học sinh thấy:** CLB mở hay không (không hiện số chỗ); một câu luật: "Danh sách chờ được trước, sau đó theo ưu tiên sẵn có của CLB". Giáo viên cũ, mới và phụ huynh được báo.
- **Nhãn đúng:** "Ổn định trên phần chỗ dư, với điều kiện không ai đang giữ chỗ bị đẩy ra" thay cho "không bảo đảm ổn định".

### Test bắt buộc
Kết quả chính byte-identical (`kiem_nhanh`); đổi `khao_sat_tuan3` không đổi kết quả; không ai ngoài người xin bị đổi chỗ; không CLB nào nhận người xin khi còn
người chờ đủ điều kiện; không ai chưa thi/dưới ngưỡng vào CLB Tuyển chọn; đúng số suất ưu tiên; không có cặp chặn trong người xin trên chỗ dư; thị trường nhỏ
ngẫu nhiên: hoán vị/cắt danh sách không có lợi; chạy lần hai bị từ chối; test Postgres đồng thời với `tra_loi_loi_moi`: không vượt sức chứa, không deadlock;
người đã đổi không nhận lời mời sau đó; kiosk và web cùng kết quả (nếu gộp).

## 3. Tuần học thử (§3.2): sửa 2 chỗ
- **Ai đến trước được trước → bốc thăm với hạt giống riêng**, không dùng STB (lộ STB trước khi xếp nguyện vọng khiến học sinh xếp chiến thuật). Dự án đã bác "ai nộp trước thắng" (`FA_DAA_VISION.md`).
- **Rò rỉ do con người:** giáo viên gặp em đi thử sẽ nhận ra mặt và giọng trong bài thi MEDIA, nên "người chấm không thấy ai đi thử" không cưỡng chế được bằng mã. Ghi rõ là rủi ro còn lại; đóng băng danh sách `giu_cho` trước tuần thử và ghi nhật ký mọi thay đổi.

## 4. Trung thực nghiên cứu: phải ghi trong báo cáo
Tính năng có tồn tại; khảo sát không dùng để quyết định; báo riêng nhóm đổi và nhóm ở lại; "% tìm được chỗ mới" là tự chọn, chỉ tương quan;
mọi mô phỏng ghi MÔ PHỎNG; kết luận do học sinh viết.

## 5. Quyết định — Truong duyệt theo mặc định ngày 2026-12-20 (câu 10 còn mở)

| # | Câu hỏi | Đã duyệt |
|---|---|---|
| 1 | Bản mạnh hơn: Gale–Shapley mỗi ngày cho mọi người, người đang giữ chỗ có "quyền ở lại" (gần với Guillen–Kesten 2012 ở MIT; **anh chưa kiểm nguồn**). Chạy được chuỗi và hoán đổi, nhưng "quyền ở lại" có thể bị coi là ưu tiên phụ thuộc kết quả cũ (bất biến luật 2). | **Không làm** bản này; chỉ xếp trên chỗ dư (không đụng bất biến) |
| 2 | Danh sách chờ đi trước hay ưu tiên thuần? | Danh sách chờ đi trước |
| 3 | Bỏ điều kiện khảo sát? | Bỏ |
| 4 | Cửa sổ trước BS1 (ngày 14–18) hay sau (ngày 35+)? | Ngày 14–18 |
| 5 | CLB Tuyển chọn: loại hẳn, hay chỉ em đã thi và đạt ngưỡng? | Chỉ em đã thi và đạt ngưỡng |
| 6 | Trần số em rời mỗi CLB + chặn `min_members`? | Bật |
| 7 | Cho em bị nhả do vắng (D6) xin? | Chỉ khi admin bật |
| 8 | Nộp là ràng buộc, hay có bước nhận/huỷ? | Ràng buộc |
| 9 | Gộp với `fa_vong_2` của kiosk hay chỉ web? | Chỉ web trước; kiosk giữ nguyên (chế độ đối chứng) |
| 10 | Tính năng này có vào báo cáo nghiên cứu? | Truong quyết; nếu có, theo mục 4 |
