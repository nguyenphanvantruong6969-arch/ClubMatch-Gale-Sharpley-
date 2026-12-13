# C0 (web) — Thử nền Neon: cơ sở dữ liệu của web chạy được trên Neon không?

> Ngày: **12/12/2026**. Phương án C (Truong duyệt 12/12): Neon + Neon Auth + Vercel + Brevo + PostHog.
> C0 là bước "đi hay dừng" trước C1–C8. Chưa có dự án Neon thật: đây là thử trên Postgres 16 thường, giả lập
> đúng những gì Neon cung cấp (theo tài liệu Neon đọc ngày 12/12/2026).

## 1. Kết luận: **ĐI** (có 4 điều cần kiểm trên Neon thật, mục 4)
- Cả 9 migration chạy sạch trên nền kiểu Neon sau **3 phép thay chữ** (`scripts/neon/chuyen_doi.py`), không sửa tay dòng nào.
- Cùng ma trận RLS của CI: **996 ca đạt, 0 ca đỏ, 30 ca bỏ qua** (30 ca đều là kho tệp, xem mục 3). Nền Supabase cũ vẫn **1025 ca đạt**.
- Realtime và kho tệp của Supabase vốn đã được migration bọc trong điều kiện, nên trên Neon tự bỏ qua; tải tệp "đóng cửa" (từ chối mọi tệp) đúng như thiết kế W4-L3, có test riêng.

## 2. Đã đổi gì (chỉ để thử, chưa đổi migration thật)
| Supabase | Neon | Số chỗ |
|---|---|---|
| `auth.uid()` | `app.uid()` (bọc `auth.user_id()` của Neon, đổi chữ sang uuid) | 66 |
| `auth.users` | `neon_auth."user"` (bảng người dùng của Neon Auth, id uuid) | 14 |
| vai `anon` | vai `anonymous` | 29 (gồm chú thích) |

- `web/neon/tests/stub_neon.sql`: giả lập phần Neon có sẵn (vai `authenticated`/`anonymous`, `auth.user_id()` trả chữ, `neon_auth."user"`). Chỉ cho test.
- `web/neon/00_nen_neon.sql` (C1 chuyển thành migration `20261210110000_c1_nen_xac_thuc.sql`): phần CỦA ỨNG DỤNG, sẽ chạy thật trên Neon: `app.uid()` là chỗ DUY NHẤT gọi nhà cung cấp xác thực (đổi nhà sau này chỉ sửa một hàm, giữ khả năng chuyển nhà khi thương mại hoá); vai `service_role` cho máy chủ cùng quyền mặc định mà Supabase vốn cấp sẵn.
- Test: `W2_DB_KIEU=neon` cho `tests/test_w2_rls.py` (mọi đoạn SQL của migration và test đi qua bộ đổi); `tests/test_c0_neon.py` (bộ đổi, 4 ca); CI job `rls` chạy thêm bước Neon.

## 3. Việc còn lại đã biết (đúng như kế hoạch C1–C8)
- **Kho tệp** (30 ca bỏ qua ở `tests/test_w4_l3.py`, dấu `CAN_KHO`): Neon không có kho; C4 chuyển sang Vercel Blob và viết lại các ca này.
- **Realtime** (màn tiến độ đăng ký): C5 thay bằng hỏi lại định kỳ.
- Mã web (41 tệp dùng `@supabase/*`) chưa đụng: C2–C3.

## 4. Cần kiểm trên Neon thật (cần Truong tạo dự án Neon miễn phí)
1. Có vùng Singapore không (Vercel đang ở `sin1`).
2. `auth.user_id()` trả về kiểu gì, và có tạo được hàm trong schema `app` không.
3. Khoá ngoại tới `neon_auth."user"(id)` có được phép không (14 chỗ dựa vào nó; nếu không, giữ bảng `profile` làm gốc).
4. Tạo được vai `service_role` có `BYPASSRLS` không; nếu không, máy chủ dùng vai chủ sở hữu của Neon.

## 5. Kết quả trên Neon thật (12/12/2026, làm trong C1)
Dự án `shiny-haze-16071879`, Postgres 18, gói miễn phí. Kiểm trên nhánh thử, không đụng nhánh chính.
1. **Vùng:** `aws-ap-southeast-1` (Singapore). Đạt.
2. **Kiểu id:** bật Data API (Neon Auth) thì có `pg_session_jwt`: `auth.user_id()` trả `text`, `auth.uid()` trả `uuid`. Tạo được schema `app`. **Điều bất ngờ:** schema `auth` thuộc `cloud_admin`; vai `authenticated`/`anonymous` KHÔNG có quyền dùng schema này và `neondb_owner` không cấp được (lệnh `grant` không báo lỗi nhưng không có tác dụng). Cách làm: `app.uid()` là `SECURITY DEFINER` do vai chạy migration sở hữu. Đã kiểm: chạy được với vai `authenticated`.
3. **Khoá ngoại tới `neon_auth."user"(id)`:** `id` kiểu `uuid`, chủ cơ sở dữ liệu có quyền `REFERENCES`. 14 khoá ngoại tạo được; xoá người dùng thì xoá dây chuyền. Đạt.
4. **`service_role` có `BYPASSRLS`:** tạo được (chủ có `bypassrls`). Trên Postgres 16 trở lên cần `grant service_role to <vai chạy migration> with set true, inherit false` thì mới `set role` được. Đạt.
- Bật Data API phải chọn KHÔNG cấp quyền mặc định: migration tự cấp từng quyền.
- Một lần duy nhất ngay sau khi bật Data API, `app.uid()` trả rỗng; chạy lại thì đúng và không tái hiện được. Nếu có xảy ra thì người dùng thấy ít hơn chứ không thấy nhiều hơn.

