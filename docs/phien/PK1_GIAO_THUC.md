# PK1 (web): passkey làm bước hai cho giáo viên và quản trị — giao thức (cỡ L)

Truong duyệt 26/12/2026: "Tự làm passkey". Mẫu chung: `docs/phien/_GIAO_THUC_GON.md`. Bước thử và lý do: `docs/phien/AV1C_KE_HOACH.md` (vào `main` cùng PR #214). Chuẩn: ASVS 5.0 dòng 6.3.3, 6.4.4, 6.7.1, 6.7.2, 7.5.3.

## Thiết kế đã chốt
1. Đăng nhập giữ nguyên (Google, mã email...). Cán bộ (vai `school_admin`, `club_staff`, `homeroom` còn hoạt động ở trường đã bật) phải bấm passkey thêm một lần cho mỗi phiên. Học sinh, phụ huynh và trường chưa bật: không đổi gì.
2. **Chặn ở cơ sở dữ liệu, tại một chỗ: `app.uid()`.** Đã kiểm trên Neon chính 26/12: đây là hàm duy nhất đọc danh tính từ token; mọi chính sách và RPC đi qua nó. Người cần bước hai mà lượt gọi chưa có bằng chứng thì `app.uid()` trả null, nên mọi quyền tự đóng. Chỉ chặn ở trang là không đạt.
3. Một hàm riêng (gợi ý `app.uid_lop_mot()`) giữ nghĩa cũ, chỉ dùng cho các RPC của chính bước hai (hỏi trạng thái, đăng ký khoá, xin lời thách). Test canh: danh sách hàm được gọi nó là danh sách đóng, và không hàm hay chính sách nào khác đọc thẳng `request.jwt.*`.
4. Bằng chứng: tiêu đề riêng do máy chủ web gắn trong `web/src/lib/db/rest.ts`, giá trị = HMAC của mã phiên bằng khoá dẫn xuất (HKDF, nhãn riêng) từ bí mật máy chủ sẵn có; không thêm biến môi trường. Cơ sở dữ liệu chỉ giữ SHA-256 của giá trị, kèm người dùng và hạn. Giá trị không bao giờ xuống trình duyệt, nhật ký hay thông báo lỗi. Hạn 8 giờ, một hằng.
5. Các hàm Python (`web/api/phan_bo`, `web/api/so_nhap`) và mọi `fetch` khác mang token cũng phải chuyển tiếp tiêu đề này, nếu không quản trị sẽ không chạy được phân bổ.
6. Lời thách: ngẫu nhiên từ 128 bit, dùng một lần, hạn 5 phút, gắn với người dùng và phiên, tiêu huỷ trong cùng câu lệnh kiểm. Bắt `userVerification: required`; kiểm origin, RP ID, bộ đếm.
7. RP ID là tên miền đầy đủ của trang (lấy từ `NEXT_PUBLIC_SITE_URL`). Đổi tên miền thì mọi khoá phải đăng ký lại: ghi rõ trong tài liệu và "Needs Truong".
8. Chỉ máy chủ (`service_role`) ghi được khoá, bằng chứng, mã khôi phục. Người dùng chỉ đọc danh sách khoá của mình.

## Không để ai bị kẹt, không mở cửa sau
- Tắt mặc định hai tầng: biến `PASSKEY_BAT` (chưa có thì ẩn mọi thứ) và công tắc theo trường. Cả hai tắt thì kết quả `app.uid()` giống hệt cũ với mọi người (test bắt buộc).
- Quản trị chỉ bật được cho trường khi chính mình có ít nhất hai khoá, hoặc một khoá cùng mã khôi phục đã lưu, và vừa bấm passkey.
- Khi trường đã bật, cán bộ chưa có khoá **không** tự đăng ký chỉ bằng lớp một: cần mã đăng ký dùng một lần do quản trị của trường cấp (hạn 24 giờ). Trước khi bật thì tự đăng ký được, và chủ tài khoản nhận email báo.
- Mất khoá: mã khôi phục dùng một lần (lưu băm, giới hạn số lần thử); hoặc quản trị khác của trường đặt lại. Trường một quản trị: người vận hành nền tảng, theo quy trình viết ra. Mọi lần đặt lại ghi nhật ký và gửi email.
- Tắt công tắc cũng đòi vừa bấm passkey. Có câu lệnh tắt khẩn cấp ghi trong tài liệu vận hành cho Truong.
- Quản trị nền tảng (`is_platform_admin`, `pa_mo_khoa`): tính luôn trong thiết kế, công tắc riêng.

## Các lô
- **1. Nền (bắt buộc).** Migration bảng và hàm; `lib/passkey`; đăng ký, xem, đổi tên, gỡ khoá; mã khôi phục; bấm passkey và ghi bằng chứng; xoá bằng chứng khi đăng xuất. Chưa chặn gì.
- **2. Chặn (bắt buộc).** `app.uid()` mới, công tắc trường, chuyển tiếp tiêu đề, trang "Xác nhận bằng passkey" rồi quay lại đúng chỗ. Đo `EXPLAIN` trước và sau trên bảng lớn (phiếu, học sinh): không chậm quá 10%.
- **3. Vận hành (bắt buộc).** Mã đăng ký do quản trị cấp, đặt lại cho đồng nghiệp, email báo, nhật ký, hướng dẫn VI/EN cho thầy cô, cập nhật ASVS.
- Mỗi lô một PR xếp chồng, một checker riêng (Sonnet) với vai người tấn công trước, người dùng bị kẹt sau.

## Test bắt buộc
Token hợp lệ không tiêu đề; tiêu đề sai, hết hạn, của người khác, của phiên khác, sau đăng xuất; dùng lại lời thách; người vừa là học sinh trường này vừa là cán bộ trường kia; công tắc tắt thì mọi test RLS cũ giữ nguyên. Trình duyệt: Chromium có bộ xác thực ảo (CDP `WebAuthn.addVirtualAuthenticator`), 360 và 1280 px.

## Luật riêng
- Dùng `@simplewebauthn/server` và `@simplewebauthn/browser`, ghim phiên bản; không tự viết phần kiểm chữ ký.
- Neon chính chỉ đọc. Migration thử trên nhánh Neon tạm có hạn (tối đa 10 nhánh, không xoá nhánh nào), chờ Truong duyệt. Không đổi cấu hình Neon Auth, Vercel.
- Kho công khai: không mô tả cách khai thác thứ chưa sửa. Không nới lỏng test canh, RLS, CSP.
- Giao diện: `DESIGN.md` mục 8. Câu chữ trung tính ("bạn", "thầy cô"), không dấu chấm giữa dòng, không ngoặc kép kiểu Pháp. Gom câu chữ mới để Truong duyệt một lần.

## Mặc định đã chọn (Truong đổi được)
- Nhận cả passkey đồng bộ (iCloud, Google) lẫn khoá rời, có ghi loại; vì vậy 6.3.3 chỉ ghi `dat` cho phần cán bộ nếu đọc kỹ chuẩn thấy đủ, còn không thì `mot_phan`. 6.3.6 vẫn mở.
- Bước hai cho mỗi phiên, hạn 8 giờ. Email vẫn là một cách đăng nhập ở lớp một.

## Cần Truong (gom một lần)
- Duyệt migration trước khi chạy trên Neon chính; câu chữ mới; tên miền chính thức trước khi thầy cô đăng ký khoá; bật `PASSKEY_BAT` trên Vercel.
