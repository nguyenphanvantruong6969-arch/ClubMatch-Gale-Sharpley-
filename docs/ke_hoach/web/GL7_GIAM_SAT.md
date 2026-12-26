# GL7: giám sát và quay lui (25/12/2026)

Chỉ đọc cấu hình thật (Vercel, GitHub, PostHog). Không đổi gì trên đó, không quay lui thử.

## Trả lời ba câu hỏi

| Câu hỏi | Trả lời | Căn cứ |
|---|---|---|
| Lỗi máy chủ có tới ai không? | **Không.** Lỗi tới được PostHog, nhưng không có cảnh báo nào đặt ở đó | 4 sự kiện `$exception` lúc 01:22-01:23 ngày 25/12 khớp lỗi `/notifications`; PostHog chỉ có một phép biến đổi GeoIP, không có đích báo |
| Nhắc hạn theo lịch có chạy không? | **Không.** | Dự án Vercel không có biến `CRON_SECRET` nên route cron trả 503; 40 lần chạy của `thong-bao.yml` đều `skipped` vì biến `THONG_BAO_BAT` chưa bật |
| Chạy hỏng thì sao? | Trước đợt này: im lặng | route cron nuốt lỗi; thư hỏng vẫn trả 200 và workflow xanh |

Khi nhắc hạn không chạy: không có thư và thông báo đẩy nhắc nộp phiếu, và lời mời danh sách chờ quá 48 giờ chỉ hết hạn khi có người khác
trả lời hay trả chỗ. Cũng không thấy biến `BREVO_*` trong dự án, nên thư không gửi được kể cả khi cron chạy.

## Đã sửa (chỉ cần mã)

- Route cron gửi lỗi sang PostHog (lỗi SQL, thư gửi hỏng, thông báo đẩy hỏng) và ghi một dòng vào nhật ký. Chỉ tên lỗi, không thông điệp.
- `thong-bao.yml` đỏ khi có thư hoặc thông báo đẩy gửi hỏng, để GitHub gửi thư báo.
- Workflow mới `kiem-song.yml`: mỗi giờ mở `/` và `/dang-nhap` của trang thật; không mở được thì đỏ.
- `docs/huong_dan/QUAY_LUI_VERCEL.md`: các bước quay lui và những gì quay lui không trả lại.

Test: `web/tests/gl7_giam_sat.test.ts`.

## Chưa kiểm, hoặc biết mà chưa sửa

- **Chưa gây lỗi thử trên trang thật** nên chưa chứng minh được "lỗi thử báo tới nơi". Chỉ có 4 sự kiện cũ làm chứng là đường gửi chạy.
- Lỗi trong các hàm Python (xếp, xuất Sổ nhập) không gửi sang PostHog; chỉ nằm ở nhật ký Vercel, gói Hobby giữ **1 giờ**.
- Server Action và route trả lỗi có mã (không ném) thì không được báo: người dùng thấy câu lỗi, không ai khác biết.
- Lỗi phía trình duyệt: mã bật `capture_exceptions`, nhưng chỉ sau khi người dùng đồng ý cookie; chưa kiểm sự kiện thật. PostHog đang để
  `cookieless_server_hash_mode = 0`, trong khi `web/.env.example` dặn phải bật.
- `kiem-song.yml` chỉ biết trang công khai còn mở, không biết Data API hay đăng nhập còn chạy. Lịch của GitHub có thể trễ nhiều giờ.
- Sao lưu tuần vẫn đỏ (GL2); diễn tập khôi phục chưa chạy lần nào.

## Cần Truong (theo thứ tự)

1. **Cảnh báo lỗi**: PostHog, Error tracking, Alerts: báo qua thư khi có lỗi mới.
2. **Bật nhắc hạn** nếu muốn dùng khi mở thử: đặt `CRON_SECRET` ở Vercel (Production) và GitHub secret cùng giá trị, đặt biến kho
   `THONG_BAO_BAT = 1`; thư cần thêm các biến Brevo. Sau khi đặt, chạy tay `thong-bao.yml` một lần và xem xanh.
3. **Tập quay lui** một lần theo `QUAY_LUI_VERCEL.md`, lúc chưa có người dùng.
4. Bật "Cookieless server hash mode" trong cài đặt PostHog.
