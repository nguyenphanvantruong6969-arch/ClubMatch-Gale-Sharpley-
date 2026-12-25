-- GL6: chỉ mục cho bộ đếm chỗ (`club_demand`), chạy ở mọi lần mở trang đăng ký và mỗi lần trang hỏi lại số chỗ.
-- Bộ đếm lọc preference theo club_id; bảng này lớn dần theo mỗi học kỳ. Đo trên Postgres 16 với 56 000 dòng (MÔ PHỎNG,
-- 10 học kỳ): 159 ms còn 71 ms. Với một học kỳ (5 600 dòng) chênh lệch chỉ khoảng 8 ms.
-- 72 khoá ngoại còn lại chưa thêm chỉ mục: không thấy truy vấn nào trên đường đã đo được lợi (docs/ke_hoach/web/GL6_TAI.md).
create index if not exists preference_club_idx on public.preference (club_id);
