# QM2: tối ưu cơ sở dữ liệu

Ngày 28/12/2026. Tiếp theo `QM1_MO_RONG.md`. Mọi số đo là trên Postgres 16 cục bộ, dữ liệu **MÔ PHỎNG**.

## 1. Người khác làm gì, và ta lấy gì

| Nguồn | Điều rút ra | ClubMatch |
|---|---|---|
| NIST SP 800-122 (chính phủ Mỹ), mục 4.2.1 và 4.3 | Chỉ thu, giữ dữ liệu tối thiểu cần dùng; mỗi người chỉ đọc đúng phần việc mình cần; có thể buộc đi qua ứng dụng thay vì chạm thẳng CSDL | Đã có RLS và lịch xoá (LT). Hàm đếm chỗ mới chỉ trả số, không trả dòng |
| OWASP Database Security Cheat Sheet | Quyền tối thiểu, ứng dụng không làm chủ CSDL, kết nối mã hoá, sao lưu | Đã có vai riêng, TLS. Sao lưu Neon Free chỉ giữ 6 giờ: nên có bản xuất định kỳ |
| Google SRE, chương Handling Overload | Quá tải thì từ chối sớm; thử lại có ngân sách; chỉ thử lại ở một tầng | Đã có lùi dần ở bộ đếm, thử lại đúng một lần khi bế tắc |
| Google, The Tail at Scale | Hệ lớn phải chịu được phần chậm (mới đọc được tóm tắt, không trích kỹ thuật) | Đo p95, p99 thay vì trung bình |
| JPMorgan, blog data mesh | Chia sẻ tại chỗ thay vì sao chép; giới hạn tới cột, dòng; thay giá trị nhạy cảm bằng token; có danh mục ai dùng gì | Cùng hướng với RLS và nhật ký. Data mesh quá lớn cho một trường |
| Aave, trang security | Nhiều lớp kiểm (audit, kiểm chứng hình thức, thưởng tìm lỗi), giám sát liên tục, công khai hậu kiểm sự cố | Aave là hợp đồng trên chuỗi công khai, không phải CSDL riêng tư, nên chỉ học cách kiểm: test đối chiếu quyền, hậu kiểm |
| Supabase RLS performance, repo GaryAustin1/RLS-Performance | Đừng gọi hàm trên từng dòng; lập chỉ mục cột mà policy lọc; luôn lọc rõ trong truy vấn | Đúng cách đã làm ở GL9 và đợt này |

## 2. Đã sửa

| Đường đọc (vai học sinh, 8 kết nối) | Trước | Sau |
|---|---|---|
| Danh sách câu lạc bộ | 35 ms, 228 lượt/giây | 3 ms, 2664 lượt/giây |
| Đếm chỗ (riêng phần CSDL) | 71 ms, 113 lượt/giây | 5,7 ms, 1397 lượt/giây |
| Lời gọi Data API cho mỗi lần hỏi số chỗ | 2 | 1 |

Kiểm: `tests/test_qm2_doc_nhanh.py` so policy và hàm mới với cách cũ theo từng vai và tình huống; toàn bộ test CSDL và web đạt.

## 3. Đã xem và chưa sửa

- `term`, `session_day`, `organization`, `membership`, `profile` trên đường học sinh đều dưới 1 ms.
- Khoảng 20 policy khác còn kiểm quyền theo từng dòng (chủ yếu trang quản trị, giáo viên). Đo trước khi sửa.
- Trang quản trị học kỳ: đã sửa (QM3), đếm trên máy chủ thay vì tải 800 dòng. Số đếm qua `count=exact` chưa thử trên Neon thật; không có thì đọc như cũ.
- Data API: giữ `db_max_rows` trống. Đặt giới hạn thì các lần đọc lớn thiếu dòng mà không báo (GL5).
- Chưa đo trên Neon thật và chưa thử tải qua mạng.

### Đối chiếu với cách các công ty lớn làm

| Cách làm | ClubMatch | Khi nào cần |
|---|---|---|
| Nhiều loại CSDL | Chưa: một Postgres là đủ | Có nhu cầu tìm kiếm hay phân tích riêng |
| Phân vùng, sharding, bản sao đọc | Chưa: CSDL 14 MB | Bảng hàng chục triệu dòng hoặc CPU luôn cao sau khi đã sửa truy vấn |
| Cache trước CSDL (Redis) | Chưa | Thử tải cho thấy đếm chỗ vẫn là nghẽn |
| Sửa truy vấn, chỉ mục, chỉ lấy đúng dữ liệu | Đang làm: GL6, GL9, QM2, QM3 | Liên tục |
| Lưu giữ và xoá dữ liệu cũ | Đã có (LT) | |
| Gộp kết nối | Data API và driver HTTP, ứng dụng không giữ kết nối | |
| Quan sát | QM3 ghi lời gọi chậm; `pg_stat_statements` chờ Truong | |

## 4. Học thêm (cho Truong)

| Thứ tự | Tài liệu | Phí |
|---|---|---|
| 1 | https://use-the-index-luke.com/ (chỉ mục, phân trang, N+1) | Bản web miễn phí |
| 2 | https://www.postgresql.org/docs/current/using-explain.html (đọc `EXPLAIN`) | Miễn phí |
| 3 | https://www.enterprisedb.com/training (khoá tự học PostgreSQL) | Khoá học miễn phí; phí thi chứng chỉ chưa kiểm được |
| 4 | https://github.com/GaryAustin1/RLS-Performance | Miễn phí |
| 5 | CMU 15-445 (https://15445.courses.cs.cmu.edu/) | Trang trả lỗi 503 lúc kiểm, chưa xác nhận |

Nguồn khác: https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-122.pdf, https://cheatsheetseries.owasp.org/cheatsheets/Database_Security_Cheat_Sheet.html, https://sre.google/sre-book/handling-overload/, https://research.google/pubs/pub40801/, https://www.jpmorganchase.com/about/technology/blog/evolution-of-data-mesh-architecture, https://aave.com/security, https://supabase.com/docs/guides/database/postgres/row-level-security-performance

## Cần Truong

- Duyệt chạy `20261231130000_qm2_doc_nhanh.sql` trên Neon chính. Chưa thử trên nhánh Neon (gói Free đã hết hạn mức nhánh ngày 25/12) và Neon chạy Postgres 18, máy đo chạy 16.
