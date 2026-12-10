# Soát mã W4-L1 (thử thách: lược đồ, RLS, đồng hồ phía máy chủ)

Phạm vi: `web/supabase/migrations/20261211090000_w4_thu_thach.sql`, `tests/test_w4_rls.py`, `.github/workflows/web.yml`. Không đụng kiosk.
Lệnh: `python .claude/skills/soat-ma/scripts/kiem_nhanh.py --co-so origin/main` → 7/7 ĐẠT sau khi bỏ một `import re` thừa trong test.
Test: `tests/test_w2_rls.py tests/test_w3_rls.py tests/test_w4_rls.py` = 863 ca qua.

| Tầng | Kết quả | Bằng chứng |
|---|---|---|
| 1 Lõi thuật toán | Không áp dụng | Không có mã kiosk; W4 chưa ghi `score` (L4). |
| 2 Backend (SQL) | Đạt | RLS 7/7 bảng; `question_key` không policy, không quyền (`has_table_privilege` = f cho anon/authenticated/public); không view/RPC của authenticated đọc đáp án (test quét `prosrc`); hạn nộp, giới hạn câu, một lượt, cửa sổ, giai đoạn đều ở SQL. |
| 3 Giao diện | Không áp dụng | Lô này không có giao diện. |
| 4 Test yếu | Đạt | Gây hỏng 6 chỗ (bỏ kiểm deadline, nới 30 s → 300 s, cấp SELECT `question_key`, bỏ giới hạn câu, bỏ giới hạn một lượt, bỏ `bank_group`): 6/6 làm test đỏ; hoàn tác bằng `cmp`. |

Phát hiện đã sửa trong lúc làm: (1) `jsonb_typeof(NULL) <> 'number'` cho NULL nên `{}` lọt kiểm hình dạng câu trả lời (test tìm ra, đã đổi sang `is distinct from`); (2) `club_term_of` thiếu EXECUTE cho policy và nếu cấp thì lộ học kỳ của CLB lạ: nay chỉ trả cho người quản lý CLB.
Chưa đo: chạy trên Actions; Supabase thật; tải nhiều học sinh đồng thời (có khoá hàng `membership` khi bắt đầu).
Ngoài phạm vi: bài hết hạn mà chưa nộp vẫn `submitted_at is null` (L4 phải chốt).
