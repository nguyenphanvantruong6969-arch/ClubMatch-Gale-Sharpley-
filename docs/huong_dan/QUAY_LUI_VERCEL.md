# Quay lui bản web trên Vercel

Dùng khi bản vừa lên làm trang hỏng. Mất vài giây, không dựng lại. **Chưa tập lần nào trên trang thật.**

## Trước khi bấm

- Gói Hobby chỉ quay được về **đúng một bản ngay trước**. Lỗi có từ hai bản trở lên thì không quay được: phải revert trên GitHub rồi gộp.
- Quay lui **không** đổi cơ sở dữ liệu. Migration đã chạy trên Neon vẫn còn, dữ liệu đã ghi vẫn còn.
- Biến môi trường vừa sửa không áp vào bản cũ. Lịch cron quay về đúng như bản đích.

## Bấm

1. Vercel, project **clubmatch**, trang Overview, ô **Production Deployment**, nút **Instant Rollback**.
2. Chọn bản trước, **Continue**, đọc lại tên miền và biến, **Confirm Rollback**.
3. Mở `https://clubmatch-mauve.vercel.app/` và `/dang-nhap`, đăng nhập thử một tài khoản.

## Sau khi quay lui

- Vercel **tắt tự đưa bản mới lên trang thật**: gộp thêm vào `main` cũng không lên.
- Khi đã có bản sửa: Overview, ô Production Deployment, **Manage**, chọn bản mới, **Confirm** (hoặc `vercel promote <địa chỉ bản>`).
  Sau đó bản mới lại tự lên.

## Cơ sở dữ liệu

| Tình huống | Làm gì |
|---|---|
| Migration chỉ thêm bảng, hàm, chỉ mục | Để nguyên; mã cũ chạy được |
| Migration thay một hàm và mã cũ không chạy với hàm mới | Viết migration mới trả hàm về bản trước, thử trên Postgres cục bộ hoặc nhánh thử, rồi mới chạy trên Neon chính |
| Dữ liệu bị ghi sai hoặc mất | Khôi phục theo `SAO_LUU_KHOI_PHUC.md`. Lịch sử khôi phục của Neon chỉ 6 giờ và bản sao lưu tuần **hiện chưa chạy được** (GL2) |

Đường lùi an toàn khi ra bản có migration: chạy migration (chỉ thêm, mã cũ vẫn chạy) **trước**, rồi mới gộp mã.
