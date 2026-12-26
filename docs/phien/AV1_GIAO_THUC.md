# AV1 (web): theo OWASP ASVS 5.0 mức 3 — giao thức (cỡ L)

Mẫu chung: `docs/phien/_GIAO_THUC_GON.md`. Chuẩn và nghĩa trạng thái: `docs/bao_mat/CHUAN.md`. Test canh: `tests/test_av1_asvs.py`.

## Luật riêng
1. **Bảng là nguồn duy nhất.** Mỗi thay đổi ghi vào đúng dòng `ASVS_5_0.csv`. Không tự thêm tiêu chí ngoài chuẩn.
2. **Không đoán.** `dat` chỉ khi đã đọc mã hoặc chạy test chứng minh. Nghi ngờ thì `mot_phan`. Đọc hết câu yêu cầu, kể cả phần "For L3".
3. **Kho công khai.** Không ghi cách khai thác một lỗ hổng chưa sửa vào CSV, PR, commit hay CHANGELOG. Lỗ hổng khai thác được ngay: nhắn phiên điều phối, sửa trước rồi mới ghi.
4. Neon chính, Vercel, Neon Auth, GitHub ruleset: chỉ đọc. Migration thử trên nhánh Neon tạm, chờ Truong duyệt mới chạy trên Neon chính. Không giải mã hay in bí mật.
5. Tham số mới mặc định giữ hành vi cũ. Không nới lỏng CSP, RLS hay test canh. Đổi giao diện thì theo `DESIGN.md` mục 8.

## Các lô (mỗi lô một PR)
- **A. Soát (chỉ tài liệu).** Điền hết các dòng `chua_soat`: V1 đến V5, V6 đến V10, V11 đến V16. Gán `lo` B, C hoặc D cho từng dòng `mot_phan`, `chua_dat`. Cuối CHUAN.md thêm bảng đếm theo mức và trạng thái.
- **B. Sửa mã và cấu hình trong kho.** Dòng gán B, mức 1 trước, rồi 2, rồi 3. Đã biết chưa có: `Cross-Origin-Opener-Policy` (3.4.8), nơi nhận báo cáo CSP (3.4.7), `Clear-Site-Data` khi đăng xuất (14.3.1). Mỗi mục có test.
- **C. Đăng nhập và phiên.** Trước tiên tìm hiểu Neon Auth có hỗ trợ passkey không (tài liệu và gói `@neon/auth`, không đoán). Có: thêm đăng ký và dùng passkey cho quản trị, giáo viên, bắt buộc hay không là tùy chọn, mặc định tắt. Không: viết phương án và ghi "Needs Truong". Không bỏ email OTP khi chưa có đường vào khác, để không ai bị khóa ngoài. Kèm xem và kết thúc phiên đang mở (7.4.5, 7.5.2).
- **D. Nhật ký, dữ liệu, quy trình.** V14, V16, danh mục thư viện (SBOM), lịch đổi khóa, thời hạn vá; bảng đối chiếu SSDF và Phụ lục A của ISO 27001.

Bắt buộc: A, B. Lô C và D làm tiếp sau khi A được phiên điều phối soát.

## Cần Truong (gom một lần, không dừng việc khác)
- Tách cơ sở dữ liệu và khóa của bản xem trước (13.x), thiết lập Neon Auth (localhost, Google, SMTP), CI bắt buộc trong ruleset.
- Nội dung checklist Cloudflare.
- Mục nào đòi thêm tiền, dịch vụ hoặc thiết bị.
