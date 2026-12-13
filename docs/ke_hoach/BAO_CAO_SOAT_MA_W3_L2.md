# Báo cáo soát mã W3-L2 (web): lược đồ học kỳ + RLS

Phạm vi: `web/supabase/migrations/20261210130000_w3_hoc_ky.sql` (mới), `tests/test_w3_rls.py` (mới), `.github/workflows/web.yml` (job `rls` chạy thêm tệp W3).
Không đụng tệp sản phẩm của kiosk. Đã gộp `origin/claude/w2-tai-khoan-truong` (6138d59) và `origin/claude/w1-trang-gioi-thieu` từng nhánh một; xung đột chỉ ở CHANGELOG/TIEN_DO, giữ cả hai phía; `messages/*.json` không xung đột (W1 là bên duy nhất đổi). Migration W3 mang mốc `20261210130000`, xếp sau W2 `20261210120000`.
Mốc test: `tests/test_w3_rls.py` 401 ca + `tests/test_w2_rls.py` 287 ca = 688 ca qua trên Postgres 16 thật (~34 s); `ruff` sạch; `kiem_nhanh` 7/7 (so với `origin/claude/w3-hoc-ky-dang-ky`). Chưa chạy job `rls` trên Actions (việc của lead đọc CI).

## Tầng 1 — Lõi thuật toán
Không áp dụng: không đổi `compute_club_priority`, khoá ưu tiên, STB, hàm lựa chọn. Bất biến 2: huy chương chỉ LƯU ở `medal`; không có cột thứ hạng nào được bộ xếp đọc thêm. `trung_khit` 15 ca ĐẠT.
Bảng chuyển giai đoạn của SQL == của `giai_doan.ts`: test chạy cả 100 cặp (tu, den) và so với bảng `CHO_PHEP` đọc từ chính tệp TypeScript; mã lỗi của SQL phải có trong tệp TypeScript.

## Tầng 2 — Backend / RLS
| Mục | Kết quả | Bằng chứng |
|---|---|---|
| RLS bật mọi bảng, mặc định từ chối | ĐẠT | `test_moi_bang_w3_bat_rls`, anon không đọc/ghi 9 bảng + view; W2 `test_moi_bang_bat_rls` quét toàn bộ `public` |
| Hàm SECURITY DEFINER ghim `search_path` | ĐẠT | test W2 quét mọi hàm (cả hàm W3) |
| Học sinh chỉ ghi phiếu CỦA MÌNH và chỉ khi OPEN | ĐẠT | 60+ ca: SETUP, PRECHECK, CLOSED, DEMAND_REVIEW, hết hạn; phiếu người khác; trường khác; admin/PA/staff/phụ huynh ghi hộ → từ chối |
| Giáo viên không đọc được xếp hạng | ĐẠT | `registration`, `preference`, `medal` rỗng với `c1` ở mọi bảng; chỉ có `club_demand` (số đếm) |
| `club_demand` chỉ số đếm | ĐẠT | cột `club_id, chosen, capacity`; chỉ đếm phiếu ĐÃ NỘP; từng vai nhìn đúng tập CLB |
| Khoá loại CLB từ OPEN; capacity chỉ tăng ở DEMAND_REVIEW | ĐẠT | cả admin lẫn staff; giữ nguyên/ tăng được, giảm bị chặn; `max_groups` (null = vô hạn = tăng) |
| Chuyển giai đoạn chỉ qua `chuyen_giai_doan` | ĐẠT | `UPDATE term SET phase` của admin và PA bị từ chối (cột không có quyền UPDATE; trigger chặn tiếp kể cả khi cấp quyền cột); hàm kiểm vai, bảng chuyển, điều kiện; ghi `audit_log` |
| Nhật ký | ĐẠT | thay đổi CLB/ngày/term/gán staff/nhóm dự trữ có hàng nhật ký với actor đúng; admin trường khác không đọc được; tự lưu nháp KHÔNG ghi (tránh phình) |
| Bài học tấn công xuyên trường của W2 | ĐẠT | khoá ngoại ghép `(day_id, term_id)`, `(club_id, term_id, day_id)`, `(registration_id, term_id)`: ngày/CLB của học kỳ khác bị từ chối; membership `invited/pending/left` không có quyền; phụ huynh chỉ khi đã xác minh VÀ con còn active; `created_by` giả; tự duyệt SELECTIVE; gán staff không đúng vai/trường; `copied_from` xuyên trường |
| SQL tham số hoá | ĐẠT | không có SQL động |
| Hiệu năng | chưa đo | số dòng nhỏ; chính sách gọi hàm `stable` trong `SELECT`; chưa đo 1000 HS × 20 CLB (việc L4/CI) |

Phát hiện:
| # | Mức | Tệp | Vấn đề | Đường xảy ra | Sửa | Chắc chắn? |
|---|---|---|---|---|---|---|
| 1 | chặn (đã sửa) | migration, bảng `club` | `check (... or (type <> 'FREE' and capacity > 0))` cho qua `capacity = NULL` (kết quả NULL không vi phạm) | admin tạo CLB LIMITED không chỉ tiêu → vào được; PRECHECK tính sức chứa 0 im lặng | thêm `capacity is not null` | đã tái hiện bằng test `club: LIMITED khong chi tieu`; **ĐÃ SỬA** |
| 2 | nên sửa (ghi nhận) | `guard_club` | Khi term đổi sang OPEN, `approved` của SELECTIVE bị đóng băng; admin không huỷ duyệt được giữa kỳ | cần huỷ CLB Tuyển chọn đã mở | quyết định có chủ ý; huỷ qua service role/PA hỗ trợ | suy luận |

## Tầng 3 — Giao diện
Không áp dụng (L2 không có giao diện).

## Tầng 4 — Vệ sinh, tài liệu, test
Gây hỏng tạm migration 12 chỗ then chốt, chạy `test_w3_rls.py`: 9 chỗ làm test đỏ; 3 chỗ lọt, đã xử lý:
- cấp lại quyền UPDATE cột `phase` (trigger vẫn chặn: phòng thủ hai lớp) → thêm test cấu trúc `test_authenticated_khong_co_quyen_cot_phase` và `test_trigger_chan_doi_phase_ke_ca_khi_co_quyen_cot`;
- tắt chặn đổi loại ở OPEN (khối `ok_keys` vẫn chặn) → thêm test kiểm đúng lý do lỗi ("type is locked");
- mốc 5 ngày `120 → 12` giờ → thêm test ranh giới 119/120 giờ.
Hoàn tác bằng ghi lại đúng nội dung gốc, `git status` sạch.
Tài liệu: CHANGELOG, TIEN_DO, tick Plan L2, "Needs Truong" cập nhật.

## Việc cần Truong quyết (ghi cả ở branch file)
1. FA_DAA_VISION §4.3 nói học sinh KHÔNG thấy nhu cầu khi đăng ký, còn kế hoạch W3 (L4) cho học sinh xem Seat Counter từ `club_demand`. L2 làm theo kế hoạch (thành viên thấy số đếm từ OPEN). Muốn ẩn với học sinh: sửa một dòng trong `club_demand_visible` (bỏ nhánh thành viên). Đề xuất: giữ theo kế hoạch cho tới khi Truong quyết.
2. `club.max_groups` (số nhóm FREE) và `term.allocation_done_at` là hai cột THÊM so với KIEN_TRUC §5 (cần để tính sức chứa FREE và điều kiện "đã xếp"); `term.phase_changed_at` cũng thêm (tính 5 ngày / 48 giờ / 3 ngày).
3. CLB Tuyển chọn "thử thách hợp lệ" tạm đọc `club.setup_answers` (`diem_san`, `loai_thu_thach`) cho tới khi W4 có bảng `challenge`.
