# 01 — Đo đạc hiện trạng: thời gian thật sự đi đâu?

Ngày đo: 2026-12-20, máy chứa của phiên cloud (Linux, Python 3.13). Số liệu **mô phỏng/đo máy**, không phải khảo sát.
Tái lập: `python3 docs/kien_truc_10x/do_toc_do_xep_web.py` (chạy từ gốc repo).

## 1. Đường xếp trên web (`web/api/phan_bo/chay.py::xep`), dữ liệu mẫu 16 học sinh × 8 CLB

| Bước | Thời gian | Tỉ lệ |
|---|---:|---:|
| Dựng tệp Sổ nhập `.xlsx` có định dạng từ JSON (`so_nhap.ghi_so_nhap`, openpyxl) | **0,95 s** | ~80 % |
| Đọc lại chính tệp `.xlsx` đó vào SQLite (`import_so_nhap`) | 0,17 s | ~14 % |
| Tạo `app.db` tạm | 0,03 s | ~2 % |
| Thuật toán + kiểm ổn định + ghi kết quả + lý do | ~0,05 s | ~4 % |
| **Tổng** | **~1,2 s** | |

Hồ sơ cProfile: 145 388 lần gán kiểu ô (`openpyxl/styles/styleable.py:__set__`) và 1,16 triệu lần băm đối tượng
kiểu — tức là gần hết thời gian dùng để **tô màu ô Excel mà không ai nhìn thấy**. Tệp trung gian 168 KB.

## 2. Động cơ kiosk (trích `docs/ke_hoach/BAO_CAO_STRESS_TEST.md`)

| Quy mô | `run_pipeline` | trong đó bước *giải* (Gale–Shapley + dự trữ) |
|---|---:|---:|
| 800 em × 20 CLB, 1 buổi | 0,08 s | **0,007 s** |
| 5 000 em × 100 CLB, 3 buổi, ĐQT bật | 1,95 s | 0,12 s (bước lâu nhất là `verify_stability` 0,81 s) |

Điểm nghẽn kiosk đo được: lần đầu mở thẻ Kết quả ~13,6 s, lật trang đầu danh sách học sinh 8–20 s (giao diện vẽ
5 000 dòng một lúc), không phải thuật toán.

## 3. Hạ tầng

| Mục | Hiện trạng | Hệ quả |
|---|---|---|
| Vercel `sin1` ↔ Neon `aws-ap-southeast-1` | Cùng Singapore | Độ trễ mạng tốt, giữ nguyên |
| Neon compute 0,25–2 CU, tự ngủ | Lần gọi đầu sau khi ngủ chậm thêm ~0,5–1 s (giả định theo tài liệu Neon) | Ngay giờ mở cổng có thể gặp |
| Lưu lịch sử khôi phục (PITR) | **6 giờ** | Lỗi phát hiện sau 6 giờ thì không quay lại được bằng Neon; đã có A6 sao lưu ngoài |
| Hàm Python trên Vercel | Khởi động lạnh + gói `api/**` | Thêm ~1–3 s lần đầu (giả định, chưa đo trên Vercel) |
| 49 trang, phần lớn `force-dynamic` | Mỗi lần mở trang là một lượt gọi Data API | Ổn ở quy mô hiện tại |

## 4. Kết luận đo đạc: có nên viết lại bằng Rust không?

| Phương án | Tăng tốc thời gian người dùng chờ khi xếp | Rủi ro | Kết luận |
|---|---|---|---|
| Viết lại động cơ bằng Rust | Bước giải 0,05 s → ~0,005 s: **người dùng không thấy khác** (vẫn ~1,15 s vì Excel) | Rất cao: mất tính trùng khít kiosk ↔ web, 2 859 test phải viết lại, báo cáo khoa học dựa trên mã Python | **Không** |
| Bỏ đường vòng Excel: JSON → bảng SQLite trực tiếp, dùng chung bộ kiểm dữ liệu | 1,2 s → ~0,1 s (**~10–15×**) | Thấp, có test trùng khít `test_c1_phan_bo_dong_co.py` làm lưới an toàn | **Làm trước (P1)** |
| Ghi Excel không định dạng (chỉ khi người dùng tải về) | 0,95 s → ~0,1 s | Rất thấp | Làm cùng P1 |
| Rust/NumPy cho mô phỏng nghiên cứu (hàng nghìn seed) | Có ích thật: 10 000 seed × 0,08 s = 13 phút → vài giây | Trung bình, chỉ trong `du_lieu_test/` | Tuỳ chọn, sau |

Nguyên tắc: **đo trước, tối ưu chỗ nghẽn thật**. Đổi ngôn ngữ ở chỗ không nghẽn là tốn công mà không lợi.
