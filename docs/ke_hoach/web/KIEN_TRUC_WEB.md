# Kiến trúc website hệ sinh thái phân bổ CLB (VISEF 21-03)

> Bản thiết kế, 10/12/2026. Đầu vào: *VISEF Club Allocation Ecosystem — Decision Record* (9/12/2026) và mã kiosk hiện có trong kho.
> Trạng thái: **đề xuất để Truong duyệt**. Chưa có mã. Website nằm NGOÀI sổ đăng ký 33 mục (Z1…G5): cần Truong duyệt mã mục mới W0…W5 (§10) trước khi làm (quy tắc 1).
> Mọi hạn mức miễn phí ghi ở đây lấy từ trang giá của nhà cung cấp; **kiểm lại ở bước W0** vì giá đổi thường xuyên.

---

## 1. Tóm tắt (10 dòng)

1. **Một ứng dụng Next.js (TypeScript) trên Vercel** chứa cả trang giới thiệu, cổng học sinh/phụ huynh, cổng giáo viên, cổng quản trị trường và quản trị hệ thống.
2. **Neon (vùng Singapore, aws-ap-southeast-1)** giữ dữ liệu (Postgres + RLS, gọi qua Data API) và đăng nhập (**Neon Auth**: Google + mã email). Tệp (video bài thi) nằm ở **Vercel Blob** riêng tư. Màn tiến độ của admin tự làm mới bằng hỏi định kỳ (C5). *(C8, 12/12/2026: thay Supabase; xem §8.)*
3. **Tách dữ liệu giữa trường bằng Row-Level Security**: mọi bảng nghiệp vụ có `org_id`; chính sách RLS đọc bảng `membership`.
4. **Thuật toán: KHÔNG port sang TypeScript ở bước đầu.** Đề xuất chạy chính mã Python hiện có (`rbda_priority_pipeline.py`, `fa_daa.py`…) trong một **Vercel Python Function** (cùng dự án, không thêm dịch vụ). Lý do: bất biến 1 (kết quả trùng khít từng byte) và 3400+ dòng lõi đã kiểm. Bản port TS chỉ dùng cho **bản demo tương tác** trên trang giới thiệu (§6.3).
5. **Email: Brevo (300/ngày)** làm SMTP riêng cho Neon Auth và cho thông báo. **Google sign-in là đường đăng nhập chính** để không cháy hạn mức email ngày mở cổng.
6. **Bộ đếm chỗ "trực tiếp" cho học sinh dùng thăm dò có cache (15 giây)**, không mở kết nối thời gian thực. Màn quản trị cũng hỏi định kỳ (C5).
7. **GitHub Actions**: CI, triển khai, sao lưu CSDL hằng tuần, chạy kiểm trùng khít Python↔web (Neon không tạm dừng dự án, chỉ ngủ máy tính sau 5 phút rảnh).
8. Thêm: Cloudflare Turnstile (chống bot), PostHog (phân tích + lỗi, từ C6), nhật ký kiểm toán trong CSDL, i18n VI/EN.
9. Mô hình dữ liệu dùng **`organization` chung** (loại = trường) để sau này mở cho 12 ngành khác mà không đổi lược đồ.
10. Làm theo 6 giai đoạn W0…W5, mỗi giai đoạn dùng được trước khi sang giai đoạn sau (§10).

---

## 2. Hiện trạng: tính năng kiosk phải giữ (đọc từ mã)

Kiosk là ứng dụng Windows offline (Python + SQLite + giao diện HTML trong pywebview). Danh sách theo mô-đun API:

| Nhóm | Mô-đun | Tính năng | Trên web ở |
|---|---|---|---|
| Workspace | `api_workspace.py`, `cau_hinh_ws.py` | Nhiều không gian làm việc, mẫu, nhập/xuất workspace, từ vựng theo ngành | `term` (học kỳ) trong `organization`; từ vựng = `org_settings` |
| Tài khoản | `api_tai_khoan.py`, `phan_quyen.py` | Tài khoản cục bộ, mật khẩu, chế độ học sinh | Neon Auth + `membership` |
| Cổng đăng ký | `api_dang_ky.py`, `api_dang_ky_excel.py` | Giai đoạn, hạn, phòng, GV tự đăng ký / tạo hàng loạt, nạp HS, PIN, CLB (lưu/duyệt/sửa sau mở), nguyện vọng, điểm, tiến độ, nhật ký, xuất Sổ nhập | W2–W4 |
| Nhập dữ liệu | `api_nhap.py`, `so_nhap.py` | Sổ nhập Excel, CSV CLB / nguyện vọng / chọn bài thi, xem trước, tự nhận dạng | Nhập CSV/Excel ở cổng quản trị (giữ hợp đồng CSV, bất biến 7) |
| Google Forms | `api_forms*.py`, `forms_dot.py` | Tạo bộ biểu mẫu, nạp phiếu, đối chiếu hai lần, ai chưa đăng ký | Bị thay bằng biểu mẫu trong web; giữ **nhập Forms** làm đường dự phòng |
| Quản lý | `api_quan_ly.py` | CLB, loại CLB (FREE/LIMITED/SELECTIVE), buổi, nhóm dự trữ, học sinh, lớp, huy chương, điểm quyết tâm (wharton) | W2–W3 |
| Chấm điểm | `api_cham_diem.py` | Chấm theo người / theo CLB | W4 |
| Chỉ tiêu | `api_chi_tieu.py`, `chi_tieu_ct1.py` | Xem xét chỉ tiêu (DEMAND_REVIEW), đề xuất chỉ tiêu | W5 |
| Tiêu chí / mục tiêu | `api_tieu_chi.py`, `api_muc_tieu.py` | Chạy thử, so sánh lần chạy, áp dụng tiêu chí, chọn mục tiêu | W5 (quản trị nâng cao) |
| Phương án | `api_phuong_an.py` | Chốt phương án, văn bản PDF | W5 |
| Xếp | `api.py::run_pipeline`, `fa_daa.py` | Pipeline backup → validate → khoá STB → giải → kiểm → ghi → xuất | W5 (động cơ Python, §6) |
| Kết quả & giải trình | `api_bao_cao.py`, `giai_trinh.py`, `fa_ly_do.py` | Kết quả, độ phủ, lý do từng em, phiếu giải trình, mã tra cứu | W5 |
| Sau xếp | `api_sau_xep.py`, `fa_sau_xep.py`, `fa_vong_doi_cho.py` | Điểm danh, mời chỗ trống, khiếu nại, vòng 2, phản hồi, vòng đổi chỗ, dashboard | W5 |
| Xuất | `api_xuat.py`, `xuat_pdf.py`, `danh_sach_pdf.py` | Excel/CSV/PDF theo lớp, biên bản bốc thăm, bảng nhu cầu, báo cáo tổng hợp | W5 |
| Nhật ký | `api_nhat_ky.py`, `nhat_ky.py` | Nhật ký thao tác | `audit_log` (W1) |
| Khôi phục | `recovery.py` | Khôi phục CSDL | Sao lưu tuần + PITR không có ở gói free (§8) |

**Chênh lệch cần Truong xác nhận:** Decision Record gọi thuật toán là "FA-DAA"; kho có cả RB-DA (mặc định, CLAUDE.md) và lớp FA-DAA (`fa_daa.py`, huy chương, loại CLB, ưu tiên bù). Đề xuất: web chạy **cùng pipeline với cùng cấu hình** như kiosk, chọn chế độ theo cài đặt học kỳ, không đặt ra chế độ mới.

---

## 3. Kiến trúc tổng

```text
                    Người dùng (điện thoại / máy tính)
                                 │ HTTPS
                                 ▼
┌──────────────────────── Vercel (Hobby) ────────────────────────┐
│  Next.js App Router (TypeScript)                                │
│   ├─ (marketing)  /  /demo  /faq  /how-it-works  [tĩnh + ISR]  │
│   ├─ (portal)     /s/[org]/...  học sinh, phụ huynh            │
│   ├─ (staff)      /t/[org]/...  giáo viên / trưởng CLB         │
│   ├─ (admin)      /a/[org]/...  quản trị trường                │
│   ├─ (root)       /super/...    quản trị hệ thống              │
│   ├─ Server Actions + Route Handlers (/api/*)                   │
│   └─ Python Function  /api/engine/run   ← mã Python của kiosk   │
└──────────┬──────────────────────┬───────────────────────────────┘
           │ Data API (RLS, JWT)  │ DATABASE_URL, vai service_role (chỉ máy chủ)
           ▼                      ▼
┌──────── Neon (aws-ap-southeast-1, Free) ────────┐      ┌─ Brevo ─┐
│ Postgres + RLS │ Data API │ Neon Auth (Google,  │─SMTP─│ 300/ngày│
│ OTP email)                                      │      └─────────┘
└─────────────────────────────────────────────────┘
┌──────── Vercel Blob (riêng tư) ─────────────────┐
│ Video/ảnh bài thi MEDIA; sổ cái public.media_object│
└─────────────────────────────────────────────────┘
           ▲
┌──────── GitHub ─────────────────────────────────┐
│ Mã │ Actions: CI, kiểm trùng khít Python↔web,   │
│    │ sao lưu tuần (pg_dump → artifact mã hoá),  │
│    │ cron đóng/mở cổng                          │
└─────────────────────────────────────────────────┘
Phụ: Cloudflare Turnstile (chống bot), PostHog (phân tích + lỗi, từ C6).
```

**Nguyên tắc:**
- Một codebase, một lần triển khai. Không máy chủ riêng.
- Mọi đọc/ghi của người dùng đi qua Data API của Neon bằng JWT Neon Auth của CHÍNH họ, nên RLS là ranh giới; thao tác nhạy cảm (chạy xếp, chấm bài, đổi giai đoạn) đi qua Server Action kiểm quyền rồi mới dùng cửa máy chủ `DATABASE_URL` (vai `service_role`).
- Hợp đồng `{ok, data, errors}` + `errors=[{code, params}]` (bất biến 6) giữ nguyên cho API web; mã lỗi sinh từ cùng nguồn `i18n_errors.py` (bước build xuất JSON).
- Ứng dụng giữ tính **di động** (không dùng tính năng chỉ Vercel có ngoài Python Function) để chuyển sang Netlify nếu trường trả tiền.

---

## 4. Vai trò và quyền

| Vai trò | Phạm vi | Làm được |
|---|---|---|
| `super_admin` | Toàn hệ thống | Duyệt trường mới, khoá trường, xem số liệu tổng, hỗ trợ |
| `school_admin` | 1 trường | Cài đặt trường, học kỳ, buổi, CLB, duyệt HS/GV, nhập CSV, mã mời, đổi giai đoạn, chạy xếp, công bố, khiếu nại, xuất, phân tích |
| `club_staff` (giáo viên / trưởng CLB) | CLB được gán | Phiếu thiết lập CLB, chỗ (chỉ tăng trong DEMAND_REVIEW), soạn đề thi, chấm, danh sách thành viên, điểm danh, danh sách chờ |
| `homeroom` (GVCN, tuỳ chọn) | Lớp được gán | Xem tiến độ đăng ký của lớp, nhắc HS |
| `student` | Bản thân, trong các trường đã là thành viên | Đăng ký, huy chương, làm thử thách, xem kết quả + lý do, khiếu nại, phản hồi, nhận chỗ chờ |
| `parent` | Con đã liên kết | Xem (không sửa) nguyện vọng, kết quả; đồng ý xử lý dữ liệu |

Một người có thể có nhiều vai trò ở nhiều trường (bảng `membership`). Học sinh chuyển trường = thêm `membership` mới, đóng cái cũ (`status='left'`); lịch sử giữ nguyên.

---

## 5. Mô hình dữ liệu (Postgres)

```text
-- Định danh
profile          (user_id PK→auth.users, full_name, dob_year, locale, created_at)
organization     (id, kind='school', name, slug UNIQUE, country, status: pending|active|suspended,
                  data_consent_signed_at, settings jsonb /* từ vựng, chế độ thuật toán */)
membership       (id, org_id, user_id, role, status: invited|pending|active|left,
                  student_code, class_name, joined_at, left_at)   UNIQUE(org_id,user_id,role)
guardian_link    (parent_user_id, student_user_id, org_id, verified_at)
invite           (id, org_id, role, code UNIQUE, max_uses, used, expires_at, created_by)
consent          (id, user_id, org_id, kind: tos|privacy|parent, version, accepted_at, ip_hash)

-- Học kỳ và CLB (tương ứng workspace + dk_* + clubs của kiosk)
term             (id, org_id, name, phase: SETUP|PRECHECK|OPEN|CLOSED|DEMAND_REVIEW|ALLOCATED|
                  PUBLISHED|APPEAL|MONITORING|ARCHIVED, opens_at, closes_at, engine_config jsonb)
session_day      (id, term_id, label, weekday)                     -- "buổi"
club             (id, term_id, day_id, name, description, photo_path,
                  type: FREE|LIMITED|SELECTIVE, capacity, room_capacity, min_members,
                  approved, created_by)
club_staff       (club_id, user_id)
reserve_group    (id, term_id, name) / reserve_member (group_id, membership_id)

-- Đăng ký
registration     (id, term_id, membership_id, status: draft|submitted, submitted_at, version)
preference       (registration_id, day_id, rank, club_id)          UNIQUE(registration_id,day_id,rank)
medal            (registration_id, day_id, club_id, medal: GOLD|SILVER|BRONZE, is_default bool)

-- Thử thách
challenge        (id, club_id, kind: QUIZ|MEDIA, duration_sec, pass_mark, opens_at, closes_at)
question         (id, challenge_id, kind: mcq|short|upload, body jsonb, answer_key jsonb /* chỉ service role */,
                  points, sort)
attempt          (id, challenge_id, membership_id, started_at, deadline_at, submitted_at,
                  flags jsonb /* rời tab, nộp quá nhanh */)
answer           (attempt_id, question_id, response jsonb, auto_score, manual_score, graded_by)
score            (club_id, membership_id, final_score, source: auto|manual|import)

-- Xếp (tương ứng stb_lock, stb_buoi, run_history, match_results, fa_ly_do)
lottery          (term_id, day_id, seed_text, seed, order int[] , locked_at)   -- bất biến 3
run              (id, term_id, started_by, config jsonb, input_hash, status, started_at,
                  finished_at, engine_version)                                  -- append-only (bất biến 4)
assignment       (run_id, membership_id, day_id, club_id, pref_rank, reason_code, reason_params jsonb)
published_run    (term_id, run_id, published_at)
compensation     (membership_id, org_id, earned_term_id, used_term_id)

-- Sau xếp
appeal           (id, term_id, membership_id, body, status, resolution, handled_by)
waitlist_offer   (id, club_id, membership_id, offered_at, expires_at, response)
attendance       (club_id, membership_id, session_no, status: present|absent|excused)
feedback         (term_id, membership_id, satisfaction 1-5, understood bool, hardest text)
survey / survey_question / survey_response  (khảo sát chung trong web)

-- Hệ thống
notification     (id, user_id, org_id, kind, payload jsonb, read_at, emailed_at)
email_quota      (day date PK, sent int)                       -- chặn trước khi vượt 300/ngày
audit_log        (id, org_id, actor_id, action, entity, entity_id, before jsonb, after jsonb, at)
```

**RLS (mẫu):** hàm `has_role(org uuid, roles text[])` đọc `membership` của `auth.uid()`. Bảng có `org_id` (trực tiếp hoặc qua `term`) chỉ cho đọc khi `has_role(org_id, …)`. Học sinh chỉ đọc dòng của mình (`membership.user_id = auth.uid()`). `answer_key`, `lottery.order` trước công bố, `run` chi tiết: chỉ service role.

**Thống kê công khai cho trang giới thiệu**: view tổng hợp `public_stats` (số trường, số HS đã xếp, % NV1) chỉ chứa số đếm, không có dòng cá nhân.

---

## 6. Động cơ xếp chỗ

### 6.1 Lựa chọn (đề xuất: A)

| Phương án | Ưu | Nhược |
|---|---|---|
| **A. Python Function trên Vercel chạy mã kiosk** | Cùng mã ⇒ trùng khít từng byte (bất biến 1, 3) theo cấu trúc, không phải kiểm lại thuật toán; không thêm dịch vụ | Python runtime của Vercel và giới hạn thời gian hàm ở gói Hobby phải kiểm (W0 spike); gói kích thước hàm |
| B. Port sang TypeScript (như Decision Record) | Một ngôn ngữ | Viết lại 3.400+ dòng; phải chứng minh trùng khít 3 bộ × 20 seed; crc32/PRNG phải tái tạo y hệt; hai bản mã phải giữ đồng bộ mãi |
| C. Pyodide (Python trong trình duyệt quản trị) | Không giới hạn máy chủ | Tải ~10 MB; kết quả phải gửi lên và được máy chủ tin |
| D. GitHub Actions chạy Python | Không giới hạn thời gian | Chậm (khởi động ~30 giây), khó dùng tương tác |

**Đề xuất:** A làm chính; D làm dự phòng nếu hàm vượt thời gian. B chỉ làm bản rút gọn cho **demo trên trang giới thiệu** (§6.3), không dùng cho kết quả thật.

### 6.2 Luồng chạy (giữ bất biến 5)

```text
Admin bấm "Xếp"  → Server Action kiểm quyền + phase=DEMAND_REVIEW xong
  1 snapshot: đọc term → dựng SQLite tạm (đúng lược đồ kiosk) qua bộ chuyển đổi
  2 validate (mã kiosk)            3 khoá seed/STB (đã khoá thì dùng lại)
  4 solve                          5 sanity/verify
  6 ghi: 1 giao dịch Postgres (run + assignment) ; lỗi → rollback
  7 audit_log + thông báo
```
`input_hash` = băm của snapshot; chạy lại cùng `input_hash` + seed phải ra cùng `assignment` (test CI).

### 6.3 Demo tương tác (trang giới thiệu)
Bản TS nhỏ (Gale–Shapley học sinh đề nghị + một CLB SELECTIVE + bốc thăm) chạy trong trình duyệt, từng bước có hoạt ảnh: học sinh đề nghị → CLB giữ tạm → từ chối → đề nghị tiếp. Nhãn rõ "minh hoạ, không phải động cơ thật". CI so kết quả demo với Python trên vài ví dụ nhỏ.

---

## 7. Danh sách tính năng đầy đủ

### 7.1 Trang giới thiệu (công khai, VI/EN)
- Hero: một câu giá trị + 2 nút (Trường đăng ký / Học sinh đăng nhập).
- Tính năng theo 3 đối tượng: Trường, Học sinh, Giám khảo VISEF (trang "Nghiên cứu": câu hỏi nghiên cứu, cơ chế, tính chất ổn định và không thao túng được, tài liệu tham khảo).
- Demo thuật toán tương tác (§6.3), video "cách hoạt động", thống kê thật (`public_stats`, ghi rõ nguồn và ngày), FAQ, chính sách quyền riêng tư, điều khoản, liên hệ.
- SEO cơ bản, Open Graph, sitemap, đo truy cập không cookie (Vercel Web Analytics free hoặc không dùng).

### 7.2 Tài khoản và trường
- Đăng nhập Google (chính), mã OTP email / magic link (dự phòng), Turnstile ở form đăng ký.
- Trường tự đăng ký → super admin duyệt → trường tải lên biên bản đồng ý của trường (bắt buộc trước khi mở cổng học sinh).
- 3 đường vào cho học sinh: tự đăng ký + trường duyệt; nhập CSV; mã/đường link mời. Tuỳ chọn giới hạn tên miền email (vd. `@vas.edu.vn`) để tự duyệt.
- Liên kết phụ huynh (mã từ tài khoản con); màn đồng ý cho HS dưới 18 tuổi.
- Đa trường, chuyển trường; đổi vai trò; khoá tài khoản; xuất/xoá dữ liệu cá nhân theo yêu cầu.

### 7.3 Học kỳ và CLB (quản trị + giáo viên)
- Tạo học kỳ, buổi, máy trạng thái giai đoạn (SETUP → … → ARCHIVED) với nút chuyển và kiểm điều kiện (PRECHECK).
- Phiếu thiết lập CLB của giáo viên → tự phân loại FREE/LIMITED/SELECTIVE; admin duyệt SELECTIVE.
- Nhóm dự trữ (thành viên cũ / ban điều hành), lớp học, GVCN.
- Sao chép học kỳ trước (CLB, giáo viên, gợi ý chỉ tiêu từ nhu cầu kỳ trước).

### 7.4 Đăng ký (học sinh, mobile-first)
- Danh sách CLB theo buổi có ảnh, mô tả 1 dòng, loại, **bộ đếm "số người đã chọn / số chỗ"** cập nhật 15 giây.
- Kéo-thả xếp nguyện vọng; huy chương mặc định từ thứ tự + cho đổi đủ 6 cách đặt (bất biến 2, ngoại lệ D2).
- Lưu nháp tự động, nộp, sửa đến hạn; xác nhận qua thông báo trong app (email chỉ khi còn hạn mức).
- Bảng tiến độ đăng ký cho admin/GVCN (Realtime), nút nhắc người chưa đăng ký.

### 7.5 Thử thách (quiz có giờ)
- Giáo viên soạn câu hỏi (trắc nghiệm, trả lời ngắn, tải tệp), đặt thời lượng, mốc đạt, khung giờ mở.
- Bắt đầu = máy chủ ghi `started_at`, `deadline_at`; đề trộn thứ tự theo học sinh; **đáp án không bao giờ gửi về trình duyệt**; nộp sau hạn bị từ chối ở máy chủ.
- Cờ nghi vấn: rời tab, nộp quá nhanh, trùng đáp án bất thường (chỉ cờ, không tự loại).
- Tự chấm trắc nghiệm; chấm tay câu tự luận; hai người chấm + độ lệch; nhập điểm CSV dự phòng.
- Phân tích câu hỏi sau thi (tỉ lệ đúng, câu lỗi) trước khi xếp.

### 7.6 Xếp và sau xếp
- DEMAND_REVIEW: giáo viên xem nhu cầu, chỉ được tăng chỗ.
- Chạy thử nhiều cấu hình (so sánh lần chạy), chốt, công bố.
- Trang kết quả có **lý do** sinh từ `reason_code` (mẫu câu §9.1 của `FA_DAA_VISION.md`), số bốc thăm, vị trí danh sách chờ; 3 câu phản hồi 1 chạm.
- Cửa sổ khiếu nại (3 ngày, chỉ lỗi dữ liệu) → sửa dữ liệu → chạy lại cùng seed.
- Danh sách chờ tự lấp: điểm danh 3 buổi → vắng 2/3 → giải phóng chỗ → mời người đầu danh sách (hết hạn trả lời → mời người tiếp).
- Vòng 2 cho học sinh chưa có CLB mong muốn; khảo sát tuần 3.
- Ưu tiên bù kỳ sau.

### 7.7 Báo cáo, xuất, phân tích
- Xuất Excel (SheetJS, phía máy chủ) và PDF (theo lớp, theo CLB, biên bản bốc thăm, phiếu giải trình, báo cáo tổng hợp).
- Dashboard công bằng: % NV1, % top-2, tỉ lệ quyết định bằng bốc thăm vs dữ liệu, HS thua bốc thăm ≥ 1 lần, phân bố theo lớp/giới (nếu có), hài lòng, hiểu lý do, tỉ lệ đổi huy chương.
- Lịch sử theo học kỳ; so sánh kỳ.
- Mọi số liệu mô phỏng gắn nhãn "mô phỏng" (liêm chính học thuật).

### 7.8 Nền tảng (xuyên suốt)
- Thông báo trong app (chuông) + email theo hàng đợi có trần ngày (`email_quota`): ưu tiên email OTP > kết quả > nhắc hạn.
- Nhật ký kiểm toán cho mọi thay đổi của admin/giáo viên.
- i18n VI/EN (`next-intl`), mặc định VI.
- Giao diện đáp ứng, dùng tốt trên điện thoại 360 px, khả năng truy cập (WCAG AA cơ bản).
- Trang super admin: danh sách trường, duyệt, hạn mức đã dùng (email, CSDL MB).
- Bảo trì: trang trạng thái đơn giản, chế độ "chỉ đọc" khi bảo trì.

---

## 8. Dịch vụ cần dùng (tất cả gói miễn phí, không thẻ)

| Dịch vụ | Dùng cho | Hạn mức cần để ý (kiểm lại ở W0) | Claude điều khiển qua |
|---|---|---|---|
| **GitHub** | Mã, CI/CD, cron, sao lưu | Actions free cho kho công khai; kho riêng có phút giới hạn | `gh` |
| **Vercel Hobby** | Next.js + Python Function, tên miền `*.vercel.app` | Phi thương mại; giới hạn thời gian/kích thước hàm | Vercel MCP |
| **Neon Free** (C0–C8, thay Supabase) | Postgres + RLS, Data API, Neon Auth (Google, OTP email) | 100 CU-giờ/tháng, dung lượng gói Free (kiểm lại ở trang giá), ngủ sau 5 phút rảnh, không tạm dừng dự án; Neon Auth 60.000 MAU | Neon MCP (nhánh thử; nhánh chính chỉ qua migration đã duyệt) |
| **Vercel Blob** (C4) | Tệp MEDIA của bài thi (kho riêng tư) | Theo gói Hobby (kiểm lại) | Bảng điều khiển Vercel (Truong) |
| **Brevo Free** | SMTP cho Auth + thông báo | 300 email/ngày | Brevo MCP |
| **Cloudflare Turnstile** | Chống bot ở form đăng ký/đăng nhập | Free | Bảng điều khiển (Truong) |
| **PostHog Free** (C6, thay Sentry) | Phân tích trang + theo dõi lỗi (trình duyệt, máy chủ Next, hàm động cơ) | 1 triệu sự kiện/tháng, 100.000 lỗi/tháng, chỉ 1 dự án (tách test/prod bằng thuộc tính `environment`); chế độ không cookie, không hồ sơ người, không ghi phiên | Bảng điều khiển (Truong) |
| Google Cloud Console | OAuth client cho đăng nhập Google | Free; cần màn đồng ý OAuth | Truong tạo |

Không cần: máy chủ Python riêng, Redis, hàng đợi trả tiền.

**Lưu ý quan trọng:**
- Neon Auth cần SMTP riêng (Brevo) trước ngày mở cổng để gửi mã email.
- Neon: thử trên nhánh riêng (ví dụ `c1-chay-sach`), nhánh chính chỉ thay đổi qua migration đã duyệt trong kho (`web/neon/migrations/`).
- C8 (12/12/2026): đã gỡ hết Supabase (gói npm, biến môi trường, nền thử `stub_supabase.sql`, khối Realtime/Storage trong migration).

---

## 9. Lưu trữ ở đâu (câu hỏi cơ bản)

| Câu hỏi | Trả lời |
|---|---|
| Website chạy ở đâu? | **Vercel**, gói Hobby, địa chỉ `<ten>.vercel.app`. Vùng hàm: Singapore (`sin1`) cho gần CSDL. |
| Dữ liệu nằm ở đâu? | **Neon, vùng Singapore (aws-ap-southeast-1)** — gần Việt Nam nhất trong các vùng có sẵn. Trường phải đồng ý lưu ngoài Việt Nam (câu hỏi mở, Nghị định 13/2023). |
| Mã nằm ở đâu? | **GitHub**, kho hiện tại, thư mục mới `web/` (monorepo: động cơ Python dùng chung với kiosk). |
| Tệp (ảnh CLB, video) ở đâu? | Vercel Blob, kho riêng tư (C4). Video "cách hoạt động" đặt YouTube (không tốn dung lượng). |
| Email gửi từ đâu? | Brevo; địa chỉ gửi tạm là email đã xác minh của dự án, sau này tên miền riêng. |
| Sao lưu ở đâu? | GitHub Actions `pg_dump` hằng tuần → mã hoá → artifact riêng tư (giữ 90 ngày). |
| Khi trường trả tiền? | Chuyển Vercel sang gói trả phí hoặc hosting khác cho phép thương mại; Neon giữ nguyên (mã không dùng tính năng chỉ một nhà cung cấp có). |
| Kiosk Windows còn dùng? | Có: là chế độ offline và công cụ đối chiếu; web xuất được Sổ nhập cho kiosk và ngược lại. |

**Tải cao điểm** (1.000 HS/giờ): trung bình < 1 yêu cầu/giây, đỉnh ước ~20–50/giây — trong khả năng của Vercel + Neon free nếu: dùng connection pooler của Neon, cache trang CLB 15 giây, bộ đếm chỗ đọc từ một view tổng hợp, chỉ hỏi định kỳ (không kết nối thời gian thực). Thử tải bằng k6 trên dự án TEST trước khi dùng thật (W2).

---

## 10. Kế hoạch triển khai

Mã mục mới đề xuất (cần Truong duyệt để thêm vào sổ đăng ký, quy tắc 1). Cỡ theo `_GIAO_THUC_GON.md`.

| Mục | Tên | Cỡ | Nội dung chính | Dùng được khi xong |
|---|---|---|---|---|
| **W0** | Khung + spike | M | Trả lời câu hỏi mở; tạo tài khoản; `web/` Next.js + TS + Tailwind + next-intl; CI (lint, typecheck, test); triển khai Vercel; 2 dự án Supabase; **spike Python Function chạy `run_pipeline` trên bộ dữ liệu mẫu, đo thời gian, so trùng khít với kiosk** | Trang trống chạy trên `vercel.app`; quyết định động cơ A hay D |
| **W1** | Trang giới thiệu | M | Hero, tính năng, trang VISEF, demo tương tác TS, FAQ, VI/EN, chính sách quyền riêng tư (bản nháp để cố vấn đọc) | Gửi link cho giám khảo/trường |
| **W2** | Tài khoản + trường | L | Lược đồ định danh + RLS + test RLS; Google + OTP; Brevo SMTP; Turnstile; đăng ký trường, duyệt, mã mời, CSV, phụ huynh, đồng ý; audit_log; thông báo trong app; thử tải k6 | Trường tạo được tài khoản cho HS |
| **W3** | Học kỳ + đăng ký | L | term/day/club, máy trạng thái giai đoạn, phiếu thiết lập CLB, nguyện vọng + huy chương (6 cách đặt), bộ đếm chỗ, dashboard tiến độ, xuất Sổ nhập cho kiosk | **Dùng thật được**: đăng ký trên web, xếp bằng kiosk |
| **W4** | Thử thách | L | Soạn đề, quiz có giờ phía máy chủ, cờ nghi vấn, chấm tự động/tay, hai người chấm, phân tích câu hỏi | Thay hẳn Google Forms |
| **W5** | Xếp + sau xếp | L (bất biến 1–5) | Bộ chuyển Postgres↔SQLite, động cơ trên web, run append-only, kết quả + lý do, khiếu nại, danh sách chờ, điểm danh, vòng 2, phản hồi/khảo sát, dashboard công bằng, Excel/PDF, lưu trữ học kỳ | Hệ thống trọn vẹn trên web |

**Cách giữ bất biến khi lên web:**
- Bất biến 1: CI chạy kiosk và web trên 3 bộ × 20 seed, so từng dòng `assignment` với `match_results`.
- Bất biến 3: khoá STB lưu ở `lottery`, sinh bằng đúng mã Python (crc32).
- Bất biến 4: `run` không có quyền UPDATE/DELETE (RLS + trigger chặn).
- Bất biến 7: nhập/xuất CSV dùng đúng hợp đồng cột hiện có.

**Đường găng:** W0 spike động cơ → W3 (dùng thật sớm nhất, kết hợp kiosk) → W5. W1 có thể làm song song với W2.

---

## 11. Rủi ro (bổ sung cho Decision Record)

| Rủi ro | Mức | Giảm thiểu |
|---|---|---|
| Python Function của Vercel không đủ thời gian/kích thước cho pipeline | Trung bình | Spike ở W0; dự phòng GitHub Actions (D) hoặc Pyodide (C) |
| Hỏi định kỳ quá dày làm cạn CU-giờ của Neon | Trung bình | Cache 15 s cho HS; admin hỏi định kỳ có giãn cách (C5) |
| Email OTP vượt 300/ngày | Cao ngày mở cổng | Google là chính; hàng đợi có trần; mã mời không cần email |
| Rò đáp án quiz | Trung bình | Đáp án chỉ service role; chấm ở máy chủ; test RLS |
| Lệch kết quả web vs kiosk | Cao (mất tin cậy) | Cùng mã Python + test trùng khít trong CI |
| Neon ngủ máy tính làm chậm lần gọi đầu | Thấp | Ngủ sau 5 phút rảnh, thức lại trong vài trăm ms; không cần ping |
| Dữ liệu trẻ vị thành niên | Cao | Đồng ý của trường + phụ huynh, thu tối thiểu (không SĐT, không ngày sinh đầy đủ), xoá theo yêu cầu, cố vấn pháp lý |

---

## 12. Câu hỏi mở (cần Truong trả lời trước W2)

Từ Decision Record (5 câu) và thêm:
1. HS VAS có email Google Workspace của trường không? (quyết định tự duyệt theo tên miền)
2. Hạn nộp/demo VISEF? 3. Ngày dùng thật đầu tiên ở VAS? 4. Tên sản phẩm + logo?
5. Trường đồng ý lưu dữ liệu ở Singapore?
6. Web chạy chế độ nào: RB-DA mặc định hay lớp FA-DAA (huy chương, loại CLB)? Hay cho mỗi trường chọn?
7. Duyệt phương án động cơ A (Python trên Vercel) thay cho port TS trong Decision Record?
8. Kho GitHub công khai hay riêng tư? (ảnh hưởng phút Actions miễn phí)
9. Duyệt mã mục W0…W5 để thêm vào sổ đăng ký?
