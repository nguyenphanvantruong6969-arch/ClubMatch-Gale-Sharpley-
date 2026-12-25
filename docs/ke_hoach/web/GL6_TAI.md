# GL6: tải (25/12/2026)

Mọi dữ liệu và số đo ở đây là **MÔ PHỎNG, đo trên máy cục bộ**. Không phải số đo trên Vercel và Neon.

## Đo bằng gì

`web/scripts/tai/chay.sh`: Postgres 16 cục bộ đủ migration, **PostgREST 12 thật** (RLS và hàm SQL thật), `next start` của bản dựng
thật trên máy 4 nhân; chỉ phần đăng nhập là giả. 800 học sinh, 20 câu lạc bộ, 2 buổi, 700 phiếu đã nộp; 50 em còn lại mở trang đăng ký
rồi gọi đúng server action mà nút Nộp gọi. `TRE_MS=15` cộng 15 ms vào mỗi lời gọi Data API cho gần khoảng cách Vercel tới Neon.

Không dùng nhánh Neon thử vì dự án đã hết hạn mức nhánh (10/10). Neon chính chạy Postgres 18 và compute nhỏ (từ 0,25 CU), nên con số
trên đó có thể khác, nhất là thời gian cơ sở dữ liệu.

## Kết quả

Ngưỡng của kế hoạch: p95 dưới 1 giây, 0 lỗi, với 50 em trong 1 phút.

| 50 em trong 60 giây | Trước | Sau |
|---|---|---|
| Mở trang đăng ký, p95 (0 ms trễ) | 558 và 716 ms (hai lần) | 270 ms |
| Mở trang đăng ký, p95 (15 ms trễ) | 702 ms | 353 ms |
| Nộp phiếu, p95 (0 ms / 15 ms) | 53 và 72 / 77 ms | 70 / 90 ms |
| Lỗi | 0 | 0 |

**Đạt** cả trước lẫn sau. Nộp phiếu không đổi (chênh lệch nằm trong dao động giữa các lần đo); có thêm khoá chia sẻ của GL5.

| Cả 50 em cùng một khoảnh khắc (ngoài ngưỡng, để biết giới hạn) | Trước | Sau |
|---|---|---|
| Mở trang, p95 (0 ms / 15 ms trễ) | 8,5 đến 9,8 s / 10,6 s | 4,4 s / 4,5 s |
| Nộp phiếu, p95 (0 ms / 15 ms trễ) | 0,9 đến 1,0 s / 1,2 s | 1,3 s / 1,1 s |
| Lỗi | 0 | 0 |

Trường hợp này vượt 1 giây. Máy đo chạy một tiến trình Node, Postgres và bộ đo trên cùng 4 nhân; Vercel chạy nhiều hàm song song nên
không suy thẳng ra được. Chưa đo trên Vercel.

## Đã sửa

1. **Đọc phiếu của chính em mất 317 ms.** Câu đọc `registration` không lọc theo em, nên RLS gọi ba hàm kiểm quyền trên từng phiếu của cả
   trường; thời gian tăng theo số phiếu. Nay lọc theo `membership_id` (chỉ mục đã có). RLS giữ nguyên.
2. Trang đăng ký đọc danh sách câu lạc bộ hai lần và đợi nối tiếp: còn tối đa 3 lượt đi về trong phần đọc đăng ký.
3. Migration `20261227110000_gl6_chi_muc_nguyen_vong.sql`: chỉ mục `preference(club_id)`. Với 10 học kỳ tích luỹ (56 000 dòng), bộ đếm
   chỗ từ 159 ms còn 71 ms; với một học kỳ chỉ bớt khoảng 8 ms. **Chưa chạy trên Neon chính.**

## Khoá ngoại thiếu chỉ mục

Kế hoạch đếm 73 khoá không có chỉ mục. Chỉ thêm một (`preference.club_id`). `preference(term_id)` đã thử: không nhanh hơn (2,38 s và
2,54 s) vì thời gian nằm ở RLS. Các khoá còn lại chưa thấy trên đường đã đo; **chưa** đo trang quản trị, giáo viên, phụ huynh.

## Biết mà chưa sửa

- **Quản trị đọc bảng nguyện vọng mất khoảng 2 giây cho 5 600 dòng** (Postgres cục bộ), do RLS gọi `term_admin` trên từng dòng. "Xếp thử"
  đọc bảng này hai lần; 800 em thật (khoảng 8 000 dòng) ước chừng 6 giây cơ sở dữ liệu, trên Neon nhỏ có thể lâu hơn. Vẫn dưới hạn 58
  giây của lời gọi động cơ. Sửa được bằng cách viết lại policy cho RLS tính một lần mỗi câu lệnh, nhưng đó là đổi lớp phân quyền nên
  không làm trong đợt này.
- Câu đọc danh sách câu lạc bộ và bộ đếm chỗ mất 45 đến 70 ms mỗi câu cho học sinh (cùng lý do, số dòng nhỏ).
- Một lần mở trang còn 17 lời gọi Data API, có vài lời gọi lặp giữa khung trang và trang.
- Phiếu đang mở hỏi lại số chỗ mỗi 15 giây: 50 em là khoảng 3 yêu cầu mỗi giây.

## Cần Truong

- Duyệt chạy `20261227110000_gl6_chi_muc_nguyen_vong.sql` trên Neon chính (chỉ thêm một chỉ mục).
