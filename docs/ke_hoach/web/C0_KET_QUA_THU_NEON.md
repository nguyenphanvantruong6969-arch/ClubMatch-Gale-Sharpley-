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
- `web/neon/00_nen_neon.sql`: phần CỦA ỨNG DỤNG, sẽ chạy thật trên Neon: `app.uid()` là chỗ DUY NHẤT gọi nhà cung cấp xác thực (đổi nhà sau này chỉ sửa một hàm, giữ khả năng chuyển nhà khi thương mại hoá); vai `service_role` cho máy chủ cùng quyền mặc định mà Supabase vốn cấp sẵn.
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
