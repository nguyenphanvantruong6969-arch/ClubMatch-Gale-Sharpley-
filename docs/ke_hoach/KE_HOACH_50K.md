# Kế hoạch chịu tải 50.000 người cùng lúc (web)

Ngày lập: 27/12/2026. Trạng thái: đề xuất, chờ Truong duyệt. Chưa đổi mã, cấu hình hay gói dịch vụ nào.

Mọi con số tải và chi phí dưới đây là **tính toán hoặc mô phỏng**, chưa phải kết quả kiểm tra tải.

## 1. Mục tiêu đề xuất

| Chỉ số | Mục tiêu |
|---|---|
| Cùng mở phiếu đăng ký | 50.000, giữ trong 30 phút |
| Độ trễ API, mức 95% | 500 ms trở xuống |
| Độ trễ nộp phiếu, mức 95% | 1,5 s trở xuống |
| Tỉ lệ lỗi | dưới 0,1% |
| LCP, INP, CLS ở mức 75% lượt xem | 2,5 s, 200 ms, 0,1 trở xuống |

Giả định: 50.000 là số người **cùng lúc**. Nếu là tổng số học sinh và mở đăng ký rải trong nhiều giờ thì tải thấp hơn nhiều, có thể chỉ cần xong chặng 1 và 2.

## 2. Gói đang dùng

| Dịch vụ | Gói hiện tại | Giới hạn liên quan | Cần làm |
|---|---|---|---|
| Vercel | Hobby | 1 triệu lần gọi hàm, 4 CPU-giờ, 100 GB truyền tải mỗi tháng. Vượt thì có thể phải chờ 30 ngày. Chỉ cho dùng cá nhân, phi thương mại | Lên Pro (20 USD mỗi tháng, kèm 20 USD tín dụng) |
| Neon (CSDL, Data API) | Free | 100 CU-giờ, tối đa 2 CU, 5 GB dữ liệu ra, khôi phục 6 giờ, không cam kết uptime | Lên Launch (0,106 USD mỗi CU-giờ, tối đa 16 CU). Scale (0,222 USD) nếu cần cam kết uptime |
| Neon Auth | kèm Neon Free | 60.000 người dùng mỗi tháng. Không công bố giới hạn tần suất | Hỏi Neon về giới hạn tần suất |
| Thư đăng nhập | nhà cung cấp dùng chung của Neon | Bị giới hạn tần suất, không công bố số | Gắn SMTP riêng, hoặc cho học sinh vào bằng mã |
| Đăng nhập Google | khoá dùng chung của Neon | Theo hiểu biết của người lập, chỉ hợp cho thử nghiệm (cần kiểm lại) | Tạo khoá OAuth riêng |
| Brevo (thư thông báo) | chưa xem được tài khoản, mã giả định gói Free | 300 thư mỗi ngày, mã chặn 100 thư thông báo | Gói trả theo lượng thư, giá chưa kiểm được ở trang chính thức |
| PostHog | Free | 1 triệu sự kiện, 100.000 lỗi mỗi tháng | Chưa cần đổi |
| GitHub | kho công khai | Actions không tính phí | Chưa cần đổi |
| Turnstile, Vercel Blob | chưa kiểm | | Kiểm ở chặng 1 |

## 3. Chỗ nghẽn, xếp theo mức nặng

1. **Bộ đếm chỗ.** Mỗi phiếu đang mở hỏi 15 giây một lần: 50.000 người là khoảng 3.333 yêu cầu mỗi giây, tức khoảng 3.333 lần gọi Neon Auth và 6.667 lần gọi Data API mỗi giây. View `club_demand` đếm lại nguyện vọng ở mỗi lần hỏi. Với giả định 60 trường, mỗi trường 800 học sinh và 15 nguyện vọng mỗi em, đó là khoảng 40 triệu dòng phải đếm mỗi giây. Một trường 50.000 người còn nặng hơn nhiều.
2. **Đăng nhập bằng mã.** `md4_vao` chỉ cho 3.000 lượt vào thành công mỗi trường mỗi giờ. Một trường đông sẽ bị chặn. Các lần vào từ cùng một địa chỉ IP cũng bị xếp hàng lần lượt. Đây là hàng rào bảo mật, đổi ngưỡng cần Truong quyết.
3. **Đăng nhập bằng thư.** 50.000 mã qua gói 300 thư mỗi ngày là không thể.
4. **Mỗi trang đều dựng lại trên máy chủ** (CSP có nonce theo từng yêu cầu), trang chủ khoảng 151 KB chưa nén và không lưu đệm được.
5. **Mỗi yêu cầu có đăng nhập đều hỏi Neon Auth** để lấy token.
6. **Bước phân bổ.** Vercel mặc định chỉ nhận 4,5 MB mỗi yêu cầu, mã cho phép 8 MB, hàm có hạn 60 giây. Riêng thuật toán chạy 40.000 học sinh mô phỏng (1.000 CLB, sức chứa 44, 10 nguyện vọng) mất 0,33 s. Chưa đo phần đọc và ghi dữ liệu.

## 4. Các chặng

Chỉ sang chặng sau khi đạt cổng của chặng trước.

### Chặng 1: đo (chưa tốn tiền)
- Viết kịch bản k6 cho: mở trang, vào bằng mã, mở phiếu, hỏi bộ đếm, nộp phiếu.
- Chạy trên bản sao (nhánh Neon và bản preview), không chạy vào trang thật.
- Đọc chính sách kiểm tra tải của Vercel và Neon trước khi chạy quá vài trăm người.
- Bật đo Core Web Vitals từ người dùng thật, giữ nguyên nguyên tắc riêng tư cho trẻ vị thành niên.
- **Cổng:** có bảng số ở mức 100 và 800 người.

### Chặng 2: sửa mã (đây là phần giảm độ trễ)
- Bộ đếm: lưu đệm ở máy chủ theo học kỳ, làm mới 10 đến 30 giây một lần. Trang phiếu cấp một vé ký ngắn hạn, nên lần hỏi trúng đệm không gọi Neon Auth hay CSDL. Cần rà soát bảo mật.
- Giãn nhịp hỏi từ 15 giây lên 30 đến 60 giây khi đông.
- Dùng lại token trong thời hạn thay vì hỏi ở mỗi yêu cầu, có rà soát bảo mật.
- Xem lại ngưỡng 3.000 lượt mỗi trường mỗi giờ.
- Phân bổ: đẩy dữ liệu qua kho tệp hoặc chia theo buổi để không vượt 4,5 MB.
- **Cổng:** ở 800 người đạt mục tiêu mục 1, và số truy vấn CSDL của bộ đếm không tăng theo số học sinh.

### Chặng 3: nâng gói và thử lớn
- Vercel Pro, Neon Launch, SMTP và OAuth riêng.
- Đặt trần chi tiêu và cảnh báo.
- Tăng tải 5.000, 15.000, 50.000 người. Hỏi Vercel và Neon trước đợt 50.000.
- **Cổng:** đạt mục tiêu mục 1 ở 50.000 người trong 30 phút.

### Chặng 4: vận hành ngày mở đăng ký
- Đặt compute tối thiểu của Neon cao sẵn trước giờ mở, hạ lại sau đó.
- Có người theo dõi độ trễ, lỗi, CPU, số kết nối.

## 5. Phương án dự phòng
- Mở đăng ký theo đợt (theo khối hoặc theo trường). Đây là cách rẻ nhất: 10 đợt thì đỉnh còn khoảng 5.000.
- Tắt bộ đếm trực tiếp khi quá tải, phiếu vẫn nộp được.
- Chuyển sang chỉ đọc nếu CSDL nghẽn (đã có chế độ này).

## 6. Chi phí ước lượng

Giả định: Vercel Pro, Neon Launch, một đợt cao điểm 4 giờ ở 16 CU, đã xong chặng 2.

| Khoản | USD mỗi tháng |
|---|---|
| Vercel Pro, một ghế | 20, cộng phần vượt tín dụng nếu có |
| Neon nền 0,25 CU chạy cả tháng | khoảng 19 |
| Neon đợt cao điểm | khoảng 7 mỗi đợt |
| Thư | 0 nếu học sinh vào bằng mã, chưa kiểm giá nếu gửi thư |

Tổng thô: khoảng 50 đến 150 USD trong tháng mở đăng ký. Đây không phải báo giá. 16 CU có đủ hay không phải chờ chặng 3.

## 7. Cần Truong
1. 50.000 là cùng lúc hay tổng? Một trường hay nhiều trường?
2. Ngày mở đăng ký thật?
3. Ngân sách mỗi tháng, và ai đứng tên thanh toán?
4. Đồng ý cài `pg_stat_statements` vào CSDL thật để tìm truy vấn chậm?

## 8. Nguồn (đọc ngày 27/12/2026)
- https://vercel.com/docs/plans/hobby
- https://vercel.com/docs/plans/pro-plan
- https://vercel.com/pricing
- https://vercel.com/docs/functions/limitations
- https://vercel.com/docs/functions/concurrency-scaling
- https://neon.com/docs/introduction/plans
- https://neon.com/docs/auth/production-checklist
- https://help.brevo.com/hc/en-us/articles/208580669
- https://posthog.com/pricing
- https://web.dev/articles/defining-core-web-vitals-thresholds

## 9. Phương án miễn phí và mã nguồn mở (nghiên cứu ngày 27/12/2026)

Không tìm thấy gói miễn phí nào chắc chắn chịu được 50.000 người cùng lúc.

| Phương án | Tiền | Điểm mạnh | Điểm yếu |
|---|---|---|---|
| A. Giữ như hiện tại | 0 | Không phải chuyển | Không đủ cho 50.000; Vercel Hobby chỉ cho dùng cá nhân |
| B. Tự vận hành trên Oracle Always Free (2 OCPU, 12 GB, 200 GB, 10 TB ra mỗi tháng), Cloudflare Free đứng trước | 0 | Mã nguồn mở, không giới hạn số lần gọi | Một máy, không dự phòng; phải chuyển mã; tự lo vá lỗi và sao lưu; máy nhàn rỗi có thể bị thu hồi |
| C. Trả phí một tháng khi mở đăng ký | khoảng 50 đến 150 USD | Ít việc nhất | Có phí |

Phần cần chuyển cho phương án B: Neon Auth sang Better Auth tự chạy; Data API sang PostgREST; `@neondatabase/serverless` sang `pg`; Vercel Blob sang lưu tệp khác; hàm Python và cron sang dịch vụ trên máy.

Ước tính thô, chưa đo: nếu mỗi lượt dựng trang tốn 50 ms CPU thì 2 lõi dựng khoảng 40 trang mỗi giây, 50.000 lượt mất khoảng 21 phút. Phương án B chỉ hợp khi mở đăng ký theo đợt.

Chương trình tài trợ: Neon Open Source cần giấy phép được OSI công nhận và GitHub Sponsors; kho này chưa có tệp giấy phép. Vercel Open Source đang đóng đơn.

Nguồn: https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm , https://developers.cloudflare.com/workers/platform/limits/ , https://supabase.com/pricing , https://neon.com/programs/open-source , https://vercel.com/open-source-program
