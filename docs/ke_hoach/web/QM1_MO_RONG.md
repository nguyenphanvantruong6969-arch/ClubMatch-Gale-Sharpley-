# QM1: chuẩn bị mở rộng (cache, cơ sở dữ liệu, thử tải)

Ngày 28/12/2026. Đây là nghiên cứu, chưa đổi mã sản phẩm. Số đo cục bộ dùng dữ liệu **MÔ PHỎNG**.

## 1. Hiện trạng đã kiểm

| Hạng mục | Số đo hoặc sự thật | Nguồn |
|---|---|---|
| Trang chủ | HTML 30 KB (brotli), 20 tệp tĩnh 266 KB; byte đầu 0,8 đến 1,6 s đo từ Mỹ (máy chủ ở Singapore, chưa đo từ Việt Nam) | `curl` tới web thật, vài lần đo |
| Trang HTML | `private, no-store`: mỗi lượt xem đều dựng ở máy chủ, vì CSP có nonce và trang đọc cookie | `src/proxy.ts`, `[locale]/layout.tsx` |
| Tệp `/_next/static` | `immutable` 1 năm, CDN HIT: đã tốt | `curl` |
| `logo.svg` | `max-age=0`: hỏi lại máy chủ mỗi lần | `curl` |
| Trang đăng ký | 17 lời gọi Data API mỗi lần mở; p95 270 ms khi 50 em vào trong 1 phút; 4,4 s khi 50 em cùng một giây (cục bộ, trước GL9) | `GL6_TAI.md` |
| Xác thực | Mỗi yêu cầu (trang, bộ đếm chỗ) gọi Neon Auth `/token` một lần; `currentUser()` không bọc `cache()` | `lib/auth/token.ts`, `session.ts` |
| Bộ đếm chỗ | Hỏi mỗi 15 đến 21 s khi đang ở bước chọn; `max-age=10` ngắn hơn chu kỳ nên không tiết kiệm được lần hỏi nào | `api/dang-ky/[term]/cho` |
| Neon | Gói Free, Postgres 18, Singapore, 0,25 đến 2 CU, CSDL 14 MB | Neon |
| RLS | Khoảng 22 policy đọc vẫn gọi hàm kiểm quyền theo từng dòng (dò bằng biểu thức, cần đo từng cái); khoảng 80 khoá ngoại chưa có chỉ mục dẫn đầu | `pg_policies`, `pg_constraint` |

## 2. Đo mới: câu đếm chỗ

800 học sinh, 700 phiếu, 20 câu lạc bộ; Postgres 16 cục bộ, 4 nhân.

| Cách đọc | Thời gian một câu |
|---|---|
| View `club_demand` như hiện nay, vai học sinh (RLS) | 34 đến 38 ms |
| Một câu gộp `group by`, không RLS (mốc so sánh) | 1,3 ms |

`pgbench` 8 kết nối trong 10 s: 113 lượt đọc mỗi giây, tức khoảng 28 lượt mỗi nhân mỗi giây.

Suy ra (giả định: mọi em mở phiếu cùng lúc, hỏi trung bình mỗi 18 s):

| Số em cùng mở | Yêu cầu mỗi giây | Số nhân CSDL bận chỉ vì đếm chỗ |
|---|---|---|
| 50 | 3 | 0,1 |
| 200 | 11 | 0,4 |
| 800 | 44 | khoảng 1,6 (trần gói Free là 2) |

Nhân của Neon không giống nhân máy đo, nên đây là ước lượng bậc độ lớn, phải thử tải để xác nhận.

## 3. Cache

| Lớp | Việc | Lợi | Rủi ro |
|---|---|---|---|
| Trong một yêu cầu | Bọc `cache()` cho `currentUser`, `docOrg`, các lần đọc lặp giữa khung và trang | Bớt lời gọi Data API | Gần như không |
| Trình duyệt | Cho `logo.svg` cùng quy tắc với biểu tượng (7 ngày); bộ đếm: chu kỳ 30 s | Giảm nửa số lần hỏi | Số chỗ cũ hơn tối đa 30 s |
| Máy chủ, dữ liệu chung | Bộ đếm chỗ và danh sách câu lạc bộ theo học kỳ, giữ 10 s, **sau khi** kiểm người gọi có quyền | 800 em còn khoảng một câu mỗi 10 s cho mỗi máy chủ | Sai khoá cache là lộ dữ liệu; cần test |
| Máy chủ, token | Nhớ JWT 60 s theo mã băm cookie phiên | Giảm mạnh lời gọi Neon Auth | Đăng xuất hay đóng phiên chậm tối đa 60 s: là quyết định bảo mật |
| CDN cho trang công khai | Bỏ nonce ở trang công khai (hoặc SRI thử nghiệm của Next) | Byte đầu nhanh hơn | Đổi CSP (BM6) và cách đọc cookie giao diện; SRI còn thử nghiệm |

Cấm: cache dùng chung cho HTML đã đăng nhập hay kết quả đọc qua RLS theo từng người; dùng cache `fetch` của Next cho Data API.

## 4. Cơ sở dữ liệu

1. Viết hàm SQL đếm chỗ: kiểm quyền một lần cho học kỳ, rồi `group by` (mốc 1,3 ms). Migration web, thử trên nhánh Neon trước, test đối chiếu quyền như `test_gl9_rls_tuong_duong.py`.
2. Bật `pg_stat_statements` để biết câu nào chậm thật (cần Truong đồng ý vì ghi vào CSDL).
3. RLS theo từng dòng: đo và sửa trước ở bảng lớn (`allocation_result`, `attendance_mark`, `round2_preference`, `seat_offer`), theo cách của GL9.
4. Chỉ mục: thêm khi `EXPLAIN` cho thấy cần, không thêm cả 80.
5. Chưa cần: read replica, Redis, chia bảng. CSDL mới dùng 14 MB trên 1 GB.

Kết nối: ứng dụng đọc ghi qua Data API và driver HTTP, không tự giữ kết nối Postgres.

## 5. Thử tải

**Không bắn tải vào Vercel khi chưa được phép:** quy tắc sử dụng cấm "Load Testing without authorization" ở mọi gói.

| Bậc | Môi trường | Mục đích |
|---|---|---|
| 1 | `web/scripts/tai/chay.sh` (cục bộ, đã có) | So trước và sau mỗi lần sửa; thêm kịch bản bộ đếm chỗ 50, 200, 800 em |
| 2 | Bản triển khai thử và nhánh Neon riêng, sau khi Vercel cho phép | Giới hạn thật: Neon Auth, khởi động nguội, CPU CSDL |
| 3 | Một lớp thật trong phòng máy | Mạng trường, máy trường |

| Kịch bản | Tải | Đạt khi |
|---|---|---|
| Giờ đăng ký | 200 em vào trong 1 phút, hỏi bộ đếm 5 phút, nộp | p95 dưới 1 s, 0 lỗi |
| Đỉnh | 800 em trong 5 phút | p95 dưới 2 s, lỗi dưới 0,1% |
| Cùng một giây | 50 em | Không lỗi, ghi lại p95 |
| Khởi động nguội | Sau 10 phút không ai vào | Ghi lại thời gian trang đầu |
| Công bố kết quả | 800 em xem trong 2 phút | p95 dưới 1,5 s |

Theo dõi: p50, p95, p99, tỉ lệ lỗi, CPU và kết nối Neon, CPU hàm Vercel, lỗi 429 của Neon Auth. Bậc 2 dùng email giả, không gửi thư thật.

## 6. Hạn mức gói miễn phí

| Giới hạn | Mức | Khi vượt |
|---|---|---|
| Vercel Hobby | 1 triệu lời gọi hàm, 4 giờ CPU, 100 GB truyền mỗi tháng | Có thể bị tạm dừng, thường phải chờ 30 ngày |
| Neon Free | 100 CU-giờ, 1 GB lưu, 5 GB ra mỗi tháng; ngủ sau 5 phút | Hết 5 GB ra: compute bị treo |
| Neon Auth | 60 000 người dùng mỗi tháng; không công bố giới hạn tốc độ | Phải đo ở bậc 2 |
| Brevo | Chưa kiểm được (trang trả 403) | Xem trong tài khoản |

Nguồn: https://vercel.com/docs/limits/fair-use-guidelines, https://vercel.com/docs/plans/hobby, https://neon.com/docs/introduction/plans, https://neon.com/docs/auth/about, https://nextjs.org/docs/app/guides/content-security-policy

## 7. Thứ tự đề nghị

1. QM1-a: kịch bản bộ đếm chỗ trong bộ đo cục bộ (có số "trước").
2. QM1-b: hàm SQL đếm chỗ.
3. QM1-c: `cache()` trong một yêu cầu, `logo.svg`, chu kỳ 30 s.
4. QM1-d: cache máy chủ 10 s, chỉ khi số đo sau QM1-b còn cần.
5. QM1-e: thử tải bậc 2.

## 8. Kết quả QM1-a: bộ đếm chỗ (28/12/2026)

Đo bằng `KICH_BAN=do_bo_dem bash scripts/tai/chay.sh` (trong `web/`): `next start` và PostgREST thật trên Postgres 16 cục bộ 4 nhân, dữ liệu **MÔ PHỎNG** 800 học sinh, yêu cầu đến đều trong 45 giây. Đăng nhập là giả.

| Cách đọc | Số em | Chu kỳ | Yêu cầu/giây | p95 | Nhân CSDL bận |
|---|---|---|---|---|---|
| Trước QM2 (đọc view, 3 lời gọi) | 800 | 15 s | 53 | 57 ms | 1,75 |
| Hàm `dem_cho` | 800 | 15 s | 53 | 10 ms | 0,22 |
| Hàm `dem_cho`, sau QM1-c | 800 | 30 s | 27 | 12 ms | 0,11 |
| Hàm `dem_cho`, sau QM1-c | 200 | 30 s | 7 | 16 ms | 0,03 |

Không lượt nào lỗi. Hàng "trước QM2" được dựng bằng cách xoá hàm `dem_cho` (web tự đọc view), với policy `club` mới, nên số thật lúc đó không thấp hơn.

**Quyết định:** chưa làm QM1-d (máy chủ giữ số đếm 10 giây). CSDL chỉ bận khoảng 0,1 nhân cho 800 em, không đáng thêm rủi ro sai khoá cache.

**Chưa đo được:** Neon thật, Neon Auth (mỗi lần hỏi gọi `/token` một lần), mạng, và cảnh mọi em hỏi cùng một giây. Thuộc QM1-e.

## 9. Tổng duyệt giờ đăng ký trên máy cục bộ (28/12/2026)

`SO_HS=... TRONG_GIAY=... TRE_MS=15 bash scripts/tai/chay.sh` (trong `web/`): một tiến trình `next start`, PostgREST thật, Postgres 16, 4 nhân, cộng 15 ms mỗi lời gọi Data API. Dữ liệu **MÔ PHỎNG**, đăng nhập giả. Mỗi lần mở trang: 18 lời gọi Data API.

| Kịch bản | Mở trang p95 | Nộp phiếu p95 | Lỗi | Tiêu chí ở mục 5 |
|---|---|---|---|---|
| 50 em trong 30 giây | 220 ms | 68 ms | 0 | |
| 200 em trong 1 phút | 205 ms | 73 ms | 0 | Đạt (dưới 1 s) |
| 800 em trong 5 phút | 208 ms | 73 ms | 0 | Đạt (dưới 2 s) |
| 50 em cùng một giây | 2,4 s | 0,7 s | 0 | Đạt (không lỗi) |
| 200 em cùng một giây | 8,0 s | 2,6 s | 0 | Ngoài kế hoạch |
| 800 em cùng một giây | 31 s | 9,4 s | 0 | Ngoài kế hoạch |

**Đọc kết quả:** đến đều thì ổn. Dồn vào cùng một giây thì không lỗi nhưng chờ lâu vì một tiến trình phải dựng lần lượt từng trang; Vercel chạy nhiều tiến trình nên số này không dùng để đoán web thật. Vẫn nên cho các lớp vào lệch giờ.

**Chưa đo:** bộ đếm chỗ chạy cùng lúc (đo riêng ở mục 8), Neon Auth thật, khởi động nguội, mạng trường. Thuộc QM1-e.

## 10. Thử quá sức bằng Locust (28/12/2026)

`KICH_BAN=do_locust TRE_MS=15 bash scripts/tai/chay.sh` (trong `web/`), Locust 2.48.0, chỉ chạy với máy cục bộ. Một tiến trình `next start`, PostgREST, Postgres 16 và Locust chung 4 nhân. Dữ liệu **MÔ PHỎNG**. Mỗi người nghỉ 1 đến 3 giây giữa hai việc (mở trang, hỏi số chỗ, nộp theo tỉ lệ 1:3:1), mỗi mức 60 giây.

| Người cùng dùng | Yêu cầu/giây | Lỗi | p95 mở trang | p95 nộp | p95 hỏi chỗ |
|---|---|---|---|---|---|
| 25 | 12 | 0/727 | 0,25 s | 76 ms | 43 ms |
| 50 | 23 | 0/1400 | 0,32 s | 88 ms | 51 ms |
| 100 | 46 | 0/2773 | 0,59 s | 0,18 s | 0,10 s |
| 200 | 76 | 0/4559 | 4,2 s | 0,91 s | 0,54 s |
| 400 | 65 | 0/4035 | 32 s | 3,5 s | 2,2 s |
| 800 | 57 | 177/4015 | 61 s | 3,8 s | 2,4 s |

Máy này đạt đỉnh khoảng 75 yêu cầu mỗi giây và chậm rõ từ 200 người. Lỗi ở mức 800 đều là mở trang không nhận được phản hồi. Nghi nghẽn ở khâu dựng trang, **chưa đo để xác nhận**. Không dùng số này để đoán web thật.

## Cần Truong

- Đồng ý bật `pg_stat_statements` trên Neon chính?
- Chấp nhận đăng xuất chậm tối đa 60 s để nhớ token? (đề nghị: chỉ quyết sau khi đo bậc 2)
- Gửi yêu cầu cho Vercel xin phép thử tải (cần tài khoản của Truong).
- Mục tiêu quy mô: một trường 800 em, hay nhiều trường cùng tuần đăng ký?

## 11. QM6: bớt lời gọi của trang đăng ký (28/12/2026, mô phỏng)

Một lần mở trang: 18 lời gọi Data API xuống 15. Đo Locust 200 người ảo, 60 giây, cùng một máy 4 nhân, xen kẽ bản cũ và bản mới:

| Bản | Yêu cầu/giây (các lượt) | p95 mở trang, giây |
|---|---|---|
| Cũ | 70,8; 74,2; 64,2; 64,2 | 5,1; 4,9; 6,9; 7,1 |
| Mới | 66,0; 67,7; 63,7; 69,7 | 4,6; 5,8; 6,9; 6,6 |

Kết luận: chênh lệch nằm trong mức dao động của máy, **không chứng minh được là nhanh hơn**. Lợi ích chắc chắn chỉ là ít yêu cầu hơn tới Data API. Cách giảm lỗi khi dồn đông vẫn là cho các lớp đăng ký lệch giờ. Chưa đo trên Neon và Vercel thật.

Đo riêng ở ba lượt đọc đồng thời mười yêu cầu: phiếu đọc lồng 1,1 ms so với 1,9 ms khi đọc ba lần; câu lạc bộ kèm thử thách không khác đáng kể.

