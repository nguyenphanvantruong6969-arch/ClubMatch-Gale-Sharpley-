# W0 (web) — Hướng dẫn tạo tài khoản và triển khai (cho Truong)

> Tài liệu vận hành. Không nhập mật khẩu hay mã bí mật vào cuộc trò chuyện với Claude; chỉ dán **địa chỉ trang** (URL) khi được yêu cầu.
> Giao diện của Vercel và Supabase đổi nhãn khá thường. Nếu nút bên dưới không giống, tìm mục có nghĩa gần nhất.

## A. Vercel (chạy trang web và hàm xếp)

1. Mở vercel.com → **Sign Up** → chọn **Continue with GitHub** → đăng nhập GitHub của Truong → cho phép.
2. Chọn gói **Hobby** (miễn phí) khi được hỏi. Tên nhóm cứ để mặc định.
3. Bấm **Add New… → Project**. Ở danh sách kho, nếu không thấy `ClubMatch-Gale-Sharpley-`, bấm **Adjust GitHub App Permissions**, chọn đúng kho đó, lưu, rồi quay lại.
4. Bấm **Import** cạnh kho `ClubMatch-Gale-Sharpley-`.
5. Ở màn **Configure Project**:
   - **Branch**: chọn nhánh `claude/w0-web-khung` (xem thử trước khi hợp vào `main`).
   - **Root Directory**: bấm **Edit** → chọn thư mục **`web`** → **Continue**.
   - **Framework Preset**: phải tự hiện **Next.js**. Không đổi.
   - Mở **Build and Development Settings**: để **trống** (đã có sẵn trong `web/vercel.json`).
   - Mở **Root Directory** một lần nữa, bảo đảm ô **Include source files outside of the Root Directory in the Build Step** đang **bật**. Hàm xếp cần đọc mã ở thư mục gốc của kho (bản sao được tạo lúc dựng).
6. Bấm **Deploy** và đợi 2–4 phút. Thành công thì hiện địa chỉ dạng `https://….vercel.app`.
7. Mở địa chỉ đó: phải thấy trang «ClubMatch — Đang xây dựng» và nút đổi ngôn ngữ.
8. Thử hàm xếp (không cần cài gì): trong PowerShell dán
   ```
   curl.exe -X POST https://<địa-chỉ-của-Truong>/api/engine/run -H "Content-Type: application/json" -d "{\"dataset\":\"dqt120\",\"seed\":42}"
   ```
   Kết quả phải bắt đầu bằng `{"ok": true`. Nếu `ok` là `false` hoặc trang lỗi 500, vào Vercel → dự án → **Logs**, chụp màn hình dòng đỏ.
9. **Việc cần báo lại cho Claude:** dán vào mục «Needs Truong» trong `docs/phien/claude__w0-web-khung.md` một dòng: `Deploy URL: https://….vercel.app`. Chỉ vậy. Claude sẽ đo 5 lần lạnh + 5 lần ấm.

Nếu bước 5 không có ô «Include source files outside…»: vào dự án → **Settings → General → Root Directory** và tìm ô tương tự. Không thấy thì ghi lại, kế hoạch dự phòng là bước CI đóng gói rồi triển khai.

## B. Supabase (cơ sở dữ liệu — chuẩn bị cho W2, **chưa dùng ở W0**)

1. Mở supabase.com → **Start your project** → **Continue with GitHub** → đăng nhập.
2. Tạo tổ chức (**Organization**) nếu được hỏi: tên tuỳ ý, loại **Personal**, gói **Free**.
3. Bấm **New project**:
   - **Name**: `clubmatch-test`
   - **Database Password**: bấm **Generate a password**, **lưu vào trình quản lý mật khẩu** (không gửi cho ai, không dán vào chat).
   - **Region**: **Southeast Asia (Singapore)**.
   - Bấm **Create new project** và đợi vài phút.
4. Lặp lại bước 3 với **Name** `clubmatch-prod`, cùng khu vực Singapore, mật khẩu khác.
5. Gói Free cho tạo 2 dự án đang hoạt động; nếu báo vượt hạn mức, dừng ở đây và ghi vào «Needs Truong» (không nâng gói).
6. Chưa cần lấy khoá, chưa cần cấu hình gì khác. W2 sẽ hướng dẫn tiếp.

## C. Sau khi xong

- Tên đăng nhập và mật khẩu: giữ trong trình quản lý mật khẩu.
- Nếu dừng Vercel hoặc Supabase để tránh phát sinh phí: Hobby và Free không tự tính tiền; vượt hạn mức thì Vercel có thể tạm dừng nhóm khoảng 30 ngày, và Supabase Free tự tạm dừng dự án ít hoạt động (xem `W0_KET_QUA_SPIKE.md`). Gói Hobby còn có thể giới hạn dùng thương mại: đọc điều khoản trước khi bán dịch vụ.
