# MD — Đăng nhập bằng mã cá nhân (bản nháp kiến trúc, chờ Truong trả lời câu hỏi)

Trạng thái: **bản nháp brainstorm** (2026-12-20). Chưa có mã nguồn. Mã mục đề xuất: **MD1–MD5** (chưa có trong
`SO_DANG_KY_33_MUC.md`; thêm vào sổ khi Truong chốt).

## 0. Luồng Truong mô tả, đối chiếu với web hiện có

| Bước | Truong muốn | Web hiện có (đã gộp vào main) | Khoảng trống |
|---|---|---|---|
| 1 | Admin đăng ký, tạo trường | D7 `register-school`, `organization` | Không |
| 2 | Nhập toàn bộ học sinh/giáo viên | A7 `roster_entry` + `nhap_danh_sach` (≤5000 dòng, xem trước, một giao dịch) | Roster **bắt buộc email**; chưa có giáo viên trong roster |
| 3 | Mỗi người một mã, ai có mã là vào được, không cần Google | Mã mời **cấp trường** (10 ký tự, dùng chung) + đăng nhập email/Google qua Neon Auth | **Toàn bộ phần này là mới** |
| 4 | Học sinh/giáo viên vào đúng tài khoản | Trang `/s/[org]`, `/t/...`, RLS theo `auth.uid()` | Cần `uid` cho người đăng nhập bằng mã |
| 5 | Admin đóng, chạy thuật toán | C1 `phan_bo` (RB-DA) | Không |

→ Việc thật sự mới chỉ là bước 2 (bỏ bắt buộc email, thêm giáo viên) và bước 3 (mã cá nhân).

## 1. Mã trông thế nào

`K7QM-3XPD-9RTA-WF2C` — 16 ký tự Crockford Base32 (bỏ I, L, O, U để khỏi nhầm 1/0) = **80 bit ngẫu nhiên**
từ `crypto.randomBytes` (CSPRNG), cộng 1 ký tự kiểm tra (mod 37) để bắt lỗi gõ trước khi chạm CSDL.

**Không cần "mã hoá kiểu Bitcoin".** BTC dùng khoá 256 bit vì khoá bị tấn công *ngoại tuyến* vô hạn lần. Mã của
ta chỉ thử được *trực tuyến* qua máy chủ có giới hạn tần suất. 80 bit là thừa:

| Chỉ số (giả định 1 triệu mã đang dùng) | Giá trị |
|---|---|
| Xác suất hai mã trùng nhau khi sinh | ≈ 4 × 10⁻¹³ (và vẫn có ràng buộc `unique` chặn tuyệt đối) |
| Thời gian đoán trúng *một* mã bất kỳ, 1000 lần thử/giây | ≈ 38 triệu năm |

## 2. Lưu và tra mã nhanh, an toàn

- **Không lưu mã gốc.** Lưu `ma_bam = HMAC-SHA256(PEPPER, mã chuẩn hoá)`; `PEPPER` là biến môi trường Vercel, không
  nằm trong CSDL → lộ CSDL cũng không dùng được mã.
- Không cần bcrypt/argon2 (vốn chậm có chủ đích): chúng bù cho mật khẩu yếu; mã 80 bit đã đủ mạnh, nên băm nhanh là đúng.
- Tra: `unique index (ma_bam)` → một lần tra B-tree, ~1 ms dù 10 triệu dòng. Không cần Redis hay hệ tìm kiếm riêng.
- Mã chỉ hiện **một lần** lúc phát (in phiếu/QR). Quên mã = admin "cấp lại": sinh mã mới, mã cũ chết ngay.

## 3. Đăng nhập bằng mã gắn với Neon Auth (giữ nguyên RLS)

RLS hiện dựa vào JWT của Neon Auth (`app.uid()`). Đề xuất không tự viết hệ phiên riêng:

1. Lúc phát mã, máy chủ tạo một người dùng Neon Auth "bóng": email tổng hợp `<uuid>@ma.clubmatch.invalid`,
   **mật khẩu = chính mã**. Neon Auth (Better Auth) tự băm mật khẩu bằng scrypt.
2. Người dùng gõ mã → máy chủ chuẩn hoá, kiểm ký tự kiểm tra → tra `ma_bam` → ra email tổng hợp → gọi đăng nhập
   email/mật khẩu của Neon Auth → cookie phiên như mọi người dùng khác.
3. Từ đây mọi thứ (RLS, `membership`, trang học sinh/giáo viên) chạy y nguyên.

Cần kiểm trên nhánh Neon thử: bật email/mật khẩu mà không bắt xác minh email cho miền `.invalid`.

## 4. Mô hình dữ liệu (dự kiến, migration mới, không đụng `app.db` kiosk)

```sql
create table public.ma_dang_nhap (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references public.organization(id) on delete cascade,
  roster_id   uuid not null references public.roster_entry(id) on delete cascade,
  user_id     uuid references neon_auth."user"(id) on delete set null,
  ma_bam      bytea not null unique,          -- HMAC-SHA256, 32 byte
  goi_y       text not null,                  -- 4 ký tự cuối để admin đối chiếu khi cấp lại, vd "…WF2C"
  trang_thai  text not null check (trang_thai in ('hieu_luc','da_thu_hoi')),
  tao_luc     timestamptz not null default now(),
  thu_hoi_luc timestamptz,
  dung_lan_cuoi timestamptz
);
create unique index on public.ma_dang_nhap (roster_id) where trang_thai = 'hieu_luc';
```

`roster_entry`: `email` thành tuỳ chọn, thêm `vai_tro in ('student','teacher')`. Mọi lần phát/cấp lại/thu hồi ghi
`audit_log` (append-only như hiện có).

## 5. Chống lạm dụng

| Rủi ro | Biện pháp |
|---|---|
| Dò mã | Turnstile (đã có) + giới hạn theo IP và toàn cục; tái dùng bộ đếm thử mã F2/F3 |
| Học sinh đưa mã cho bạn ("đăng ký hộ") | Không chặn được hoàn toàn bằng kỹ thuật. Giảm thiểu: nhật ký thiết bị, admin thấy "đăng nhập từ thiết bị mới" |
| Mã lộ trên ảnh chụp lớp/Zalo | Cấp lại 1 nút; tuỳ chọn: lần đầu đăng nhập phải đặt mã PIN 6 số hoặc gắn Google |
| Admin làm mất cả xấp phiếu | "Cấp lại hàng loạt" cho một lớp |
| Dữ liệu trẻ vị thành niên (NĐ 13/2023) | Không cần email học sinh → thu ít dữ liệu hơn hiện nay. Đây là điểm cộng về quyền riêng tư |

## 6. Hiệu năng ở quy mô lớn

Đỉnh tải thực tế: 800 học sinh đăng nhập trong 5 phút đầu giờ đăng ký ≈ 3 lần/giây. Mỗi lần: 1 truy vấn index +
1 scrypt của Neon Auth (~50 ms). 100 trường cùng lúc ≈ 300 lần/giây vẫn trong khả năng Neon autoscale + Vercel.
Giả định: các trường không mở cổng đúng cùng một phút; nếu có, giới hạn hàng đợi theo trường.

## 7. Các mục đề xuất (thứ tự làm)

| Mã | Việc | Quy mô |
|---|---|---|
| MD1 | Thư viện mã: sinh, chuẩn hoá, ký tự kiểm tra, HMAC (thuần TS, có test) | S |
| MD2 | Migration `ma_dang_nhap`, roster không bắt buộc email, thêm giáo viên; RLS + test ma trận | M |
| MD3 | Phát mã hàng loạt + in phiếu PDF/QR theo lớp; cấp lại, thu hồi | M |
| MD4 | Trang `/dang-nhap-ma` + tạo người dùng Neon Auth bóng + giới hạn tần suất | M |
| MD5 | Nâng cấp tuỳ chọn: gắn Google/passkey sau lần đầu | S |

## 8. Câu hỏi chờ Truong (chặn MD2–MD4)

Chưa có trả lời; bảng "Mặc định anh chọn" ở `docs/kien_truc_10x/05_LO_TRINH.md` đang áp dụng.
