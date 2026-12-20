# 02 — Kiến trúc đích (ClubMatch web)

Mục tiêu "10×" được đổi thành chỉ số đo được (xem `05_LO_TRINH.md` để biết mục nào đạt chỉ số nào):

| Trục | Chỉ số | Hiện tại | Đích |
|---|---|---|---|
| Nhanh | Thời gian một lần "xếp thử" trên web (800 em) | ~1,2 s + khởi động lạnh | ≤ 0,15 s nóng, ≤ 2 s lạnh |
| Nhanh | Học sinh mở trang kết quả (p95) | chưa đo | ≤ 300 ms |
| An toàn | Số đường vào tài khoản cần email/mật khẩu do người dùng tự đặt | 1 (email) | 0 bắt buộc (mã cá nhân) |
| An toàn | Hàm `security definer` được test tự động kiểm quyền | một phần | 100 % (188 hàm) |
| Rõ ràng | Số bước để học sinh từ "nhận phiếu mã" đến "đã nộp nguyện vọng" | ≥ 6 (đăng ký email, xác minh, mã mời, chờ duyệt…) | 3 (gõ/quét mã → xếp nguyện vọng → nộp) |
| Rõ ràng | Học sinh hiểu vì sao được xếp vào CLB | có `fa_ly_do` | 1 câu + 1 hình cho mỗi nguyện vọng |

## 1. Sơ đồ tổng thể

```mermaid
flowchart LR
  subgraph Nguoi_dung
    A[Admin trường]
    T[Giáo viên]
    S[Học sinh]
  end
  subgraph Vercel_sin1
    N[Next.js: trang + server actions]
    P[Hàm Python: động cơ RB-DA dùng chung với kiosk]
    C[Cron: thông báo, dọn mã hết hạn]
  end
  subgraph Neon_ap_southeast_1
    DB[(Postgres + RLS)]
    AU[Neon Auth]
  end
  S -- mã cá nhân / QR --> N
  T -- mã cá nhân --> N
  A -- email + Google + passkey --> N
  N -- JWT người gọi --> DB
  N -- đăng nhập người dùng bóng --> AU
  N -- JSON + seed --> P
  P -- kết quả --> N
  N -- ghi_lan_xep (1 giao dịch) --> DB
```

## 2. Các quyết định kiến trúc (ADR ngắn)

| # | Quyết định | Lý do | Phương án bị loại |
|---|---|---|---|
| K1 | **Giữ động cơ Python**, một nguồn cho kiosk và web | Thuật toán chỉ chiếm ~4 % thời gian; trùng khít kiosk↔web là tài sản khoa học | Rust, viết lại bằng TypeScript |
| K2 | **Bỏ tệp Excel trung gian** trên đường web: JSON → bảng `dk_*`/`students` của SQLite tạm, qua cùng bộ kiểm dữ liệu | 95 % thời gian nằm ở đây (`01_DO_DAC_HIEN_TRANG.md`) | Giữ nguyên |
| K3 | **Mã cá nhân 80 bit, lưu HMAC-SHA256 + pepper**, người dùng Neon Auth bóng (chi tiết `docs/ke_hoach/MD_MA_DANG_NHAP_KIEN_TRUC.md`) | RLS giữ nguyên; tra 1 lần chỉ mục | "Mã hoá kiểu Bitcoin", hệ phiên tự viết |
| K4 | **Giới hạn tần suất bằng bảng Postgres** (đã có cho mã mời F3), mở rộng theo IP + theo trường | Không thêm dịch vụ | Redis/Upstash (chỉ khi > 1 000 lượt/giây) |
| K5 | **Bảng kết quả đọc sẵn** khi admin công bố: mỗi học sinh một dòng (CLB, lý do, vị trí chờ) | Trang kết quả = 1 truy vấn theo khoá chính | Tính lại khi mở trang |
| K6 | **Admin bắt buộc 2 lớp** (Google/email + passkey hoặc mã TOTP) | Admin cầm dữ liệu cả trường | Chỉ mật khẩu |
| K7 | Kiosk ngoại tuyến **giữ riêng**, không đồng bộ hai chiều | Trường không mạng vẫn chạy; đồng bộ hai chiều là nguồn lỗi lớn | Đồng bộ thời gian thực |
| K8 | Giữ Postgres làm hàng đợi việc nền (bảng + cron) | Khối lượng nhỏ | Hệ hàng đợi riêng |

Khi nào xem lại K1: nếu phải chạy > 10 000 lần mô phỏng mỗi ngày cho nghiên cứu, hoặc một trường > 50 000 em.
Khi đó thứ tự thử: NumPy hoá `verify_stability` → PyPy → module Rust (PyO3) chỉ cho bước giải, giữ test trùng khít.

## 3. Luồng chính sau khi đổi

1. **Admin tạo trường** (D7, đã có) → bật 2 lớp bảo vệ (K6).
2. **Nhập danh sách** CSV/Excel: học sinh + giáo viên, **email không bắt buộc**. Xem trước lỗi theo dòng (đã có).
3. **Phát mã**: một nút → sinh mã cho mọi người chưa có → tải **PDF phiếu theo lớp** (tên, lớp, mã, QR). Mã chỉ hiện ở
   PDF này; trong CSDL chỉ còn bản băm + 4 ký tự cuối.
4. **Học sinh/giáo viên vào** `clubmatch…/vao` → quét QR hoặc gõ mã → vào thẳng trang của mình (không email, không
   chờ duyệt). Lần đầu: tuỳ chọn gắn Google/passkey để lần sau khỏi gõ.
5. **Admin đóng cổng** → động cơ chạy (K2, ~0,1 s) → xem trước → công bố → bảng kết quả đọc sẵn (K5) → thông báo.

## 4. Ranh giới không được vượt (bất biến)

- Ưu tiên không phụ thuộc thứ tự nguyện vọng hay kết quả lần trước (luật 2, CLAUDE.md).
- Hạt giống bốc thăm do máy chủ khoá (`term_lottery`), admin không chọn.
- Ghi kết quả trong **một** giao dịch, từ chối nếu dữ liệu đã đổi (`ghi_lan_xep`).
- Tham số mới mặc định giữ hành vi cũ; kiosk không thêm phụ thuộc runtime.
