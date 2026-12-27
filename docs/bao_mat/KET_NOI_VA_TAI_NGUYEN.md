# Kết nối ra ngoài và việc tốn tài nguyên (ASVS 13.1.1, 13.2.4, 15.1.3)

Mô tả hệ thống ngày 27/12/2026.

## Mọi nơi hệ thống nói chuyện
| Ai gọi | Đến đâu | Địa chỉ lấy từ |
|---|---|---|
| Máy chủ | Neon (Postgres, Data API, Auth) | biến môi trường |
| Máy chủ | Vercel Blob | khoá kho |
| Máy chủ | Cloudflare Turnstile | cố định trong mã |
| Máy chủ | Brevo (gửi thư) | cố định trong mã |
| Máy chủ | PostHog (lỗi máy chủ) | biến môi trường |
| Máy chủ | dịch vụ đẩy của trình duyệt | do trình duyệt cấp, chỉ nhận máy chủ trong danh sách cho phép (Google, Mozilla, Microsoft, Apple) |
| Máy chủ | hàm Python của chính dự án | cùng gốc |
| Trình duyệt | chính ứng dụng, Turnstile, PostHog, Vercel Blob (tải lên) | CSP `connect-src` (`web/src/lib/bao_mat/csp.ts`) |
| GitHub Actions | Neon (sao lưu), ứng dụng (việc theo lịch) | secret và biến của kho |

Người dùng không chỉ định được địa chỉ nào để máy chủ gọi tới, trừ địa chỉ nhận thông báo đẩy đã nêu.

## Danh sách đích cho phép (ASVS 13.2.4)
Thực hiện ở tầng ứng dụng: các đích ở bảng trên nằm trong mã hoặc biến môi trường do chủ dự án đặt; địa chỉ đẩy được kiểm bằng `endpointHopLe` (`web/src/lib/thong_bao/push_khach.ts`); trình duyệt bị giới hạn bởi CSP. Tầng nền tảng không chặn đích đi ra (ASVS 13.2.5 còn thiếu).

## Việc tốn thời gian hoặc tài nguyên (ASVS 15.1.3, 15.2.2)
| Việc | Ai gọi được | Chống quá tải | Người chờ tối đa |
|---|---|---|---|
| Xếp và xếp thử | quản trị trường | tối đa 8 MiB đầu vào, hàm chạy tối đa 60 giây, máy gọi bỏ sau 58 giây, 20 lần mỗi giờ mỗi học kỳ; không giới hạn số lượt chạy song song | 60 giây |
| Gợi ý chỉ tiêu | quản trị trường | như trên | 60 giây |
| Xuất Sổ nhập Excel | quản trị trường | hàm chạy tối đa 30 giây | 30 giây |
| Phát mã và phiếu PDF | quản trị trường | theo danh sách của một trường (tối đa 5000 dòng mỗi lần nhập) | một lượt tải |
| Băm scrypt khi vào bằng mã | ai cũng được | chỉ chạy sau kiểm giới hạn thử và kiểm dạng mã; Turnstile chỉ được đòi theo ngưỡng ở `XAC_THUC.md`; khoảng 50 ms mỗi lần | vài giây |
| Gửi thư, đẩy | việc theo lịch | trần thư mỗi ngày, mỗi tin đẩy chờ tối đa 5 giây, thư 10 giây | không ai chờ |
| Đếm chỗ trực tiếp | học sinh | hỏi theo chu kỳ có giãn ngẫu nhiên | |

Không có hàng đợi; mỗi yêu cầu chạy ngay. Giới hạn số hàm chạy song song là của Vercel và chưa được đặt riêng.

## Thời gian chờ, thử lại và giới hạn kết nối (ASVS 13.1.2, 13.1.3)
| Dịch vụ | Thời gian chờ trong mã | Thử lại | Khi lỗi hoặc đầy |
|---|---|---|---|
| Neon Data API từ phần Next | 30 giây | một lần, chỉ khi giao dịch bị huỷ vì bế tắc hay xung đột | trả mã lỗi; lỗi kết nối và quá chờ ghi `loi_kiem_soat` |
| Postgres qua HTTP (quyền máy chủ) | 30 giây | không | báo lỗi cho lời gọi đó |
| Neon Data API từ hàm Python | 8 giây | không | trả mã lỗi |
| Lời gọi bên trong thư viện `@neon/auth` | không đặt được từ mã ứng dụng, theo hạn chạy của hàm Vercel | theo thư viện | trả mã lỗi, người dùng bấm lại |
| Vercel Blob | hỏi thông tin và đọc đầu tệp 15 giây; phát lại và tải lên không đặt | theo thư viện | trả mã lỗi |
| Turnstile | 10 giây | không | coi là kiểm thất bại, ghi `loi_kiem_soat` |
| Đổi token và kiểm phiên với Neon Auth | 10 giây | không | coi là chưa đăng nhập (kiểm phiên: không rõ, giữ nguyên trang) |
| Brevo | 10 giây | không trong lượt; thư hỏng được trả lại hàng đợi | gửi ở lượt sau |
| Dịch vụ đẩy | 5 giây | không | bỏ máy đẩy hỏng |
| Hàm xếp Python | 58 giây | không | báo lỗi |
| Hàm xuất Sổ nhập | 28 giây ở bên gọi; bên trong gọi Data API chờ tối đa 8 giây | không | trả mã lỗi |
| PostHog | theo thư viện | theo thư viện | bỏ qua, không chặn việc chính |

### Số kết nối đồng thời tối đa
Ứng dụng không giữ hồ kết nối riêng: mỗi lời gọi là một yêu cầu HTTP, kết thúc khi có trả lời hoặc quá thời gian chờ, nên không có kết nối nào phải trả lại bằng tay. Luồng đọc tệp từ kho đóng khi trình duyệt nhận xong hoặc ngắt.

| Dịch vụ | Trần của dịch vụ | Trần do mã đặt | Khi chạm trần |
|---|---|---|---|
| Postgres (bản chính, tối đa 2 CU) | 901 kết nối trực tiếp (`max_connections`, đọc ngày 27/12/2026); hồ kết nối của Neon nhận tới 10.000 kết nối, tối đa 90% của `max_connections` chạy cùng lúc cho mỗi vai ([tài liệu](https://neon.com/docs/connect/connection-pooling)) | câu lệnh của người dùng bị huỷ sau 8 giây (`statement_timeout`) | lời gọi chờ trong hồ, quá thời gian chờ ở bảng trên thì trả mã lỗi; người dùng bấm lại |
| Neon Data API | Neon không công bố số riêng; đi qua cùng Postgres | như trên | như trên |
| Neon Auth | không công bố | không | 429 hoặc quá chờ thì trả mã lỗi, người dùng bấm lại |
| Hàm Vercel | tự tăng theo nhu cầu; mỗi máy tối đa 1.024 tệp và kết nối đang mở ([tài liệu](https://vercel.com/docs/functions/limitations)) | việc xếp 20 lần mỗi giờ mỗi học kỳ | Vercel trả lỗi, trang báo thử lại |
| Vercel Blob (gói Hobby) | 1.200 lượt đọc và 1.500 lượt ghi mỗi phút ([tài liệu](https://vercel.com/docs/vercel-blob/usage-and-pricing)) | hạn mức tệp mỗi học sinh | trả mã lỗi, học sinh tải lại tệp |
| Brevo | 1.000 lời gọi mỗi giây ([tài liệu](https://developers.brevo.com/docs/api-limits)) | 8 lời gọi cùng lúc, 100 thư mỗi ngày | 429: thư về lại hàng đợi, gửi ở lượt sau |
| Dịch vụ đẩy | không công bố | 20 lời gọi cùng lúc | bỏ lượt đó |
| Turnstile | không công bố | một lời gọi mỗi lần gửi biểu mẫu | coi là kiểm thất bại |

`tests/test_av1_tai_lieu.py` kiểm rằng các con số "do mã đặt" ở đây và ở bảng thời gian chờ khớp với mã (ASVS 13.2.6).
