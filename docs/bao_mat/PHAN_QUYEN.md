# Luật phân quyền của web (ASVS 8.1.1)

Mô tả hệ thống ngày 26/12/2026, rút từ Postgres đã nạp mọi tệp trong `web/neon/migrations/`. Ranh giới là Row-Level Security (RLS) và hàm SQL; kiểm ở trang (`web/src/lib/auth/guard.ts`) và ở giao diện chỉ để tiện dùng. Ma trận được kiểm bằng `tests/test_w2_rls.py`, `tests/test_bm2_quet_definer.py` và `tests/test_gl3_cung_truong.py`.

## Người dùng
| Vai | Điều kiện | Cổng |
|---|---|---|
| Khách | chưa đăng nhập | trang công khai |
| Học sinh | `membership` vai `student`, trạng thái `active` | `/s/[trường]` |
| Phụ huynh | `guardian_link` đã xác minh | `/parent` |
| Phụ trách câu lạc bộ | vai `club_staff` và có dòng `club_staff` của câu lạc bộ đó | `/t/[trường]` |
| Chủ nhiệm | vai `homeroom` và có lớp được giao | `/t/[trường]` |
| Quản trị trường | vai `school_admin` `active` | `/a/[trường]` |
| Quản trị nền tảng | có trong `platform_admin`; muốn xem dữ liệu một trường phải mở khoá khẩn (`mo_khoa_khan`) có lý do và hạn giờ | `/super` |
| Máy chủ (`service_role`) | chỉ mã máy chủ, qua `DATABASE_URL` | không |

Trạng thái `invited`, `pending`, `left` không có quyền.

## Quyền theo chức năng
- Vai `anonymous` không đọc bảng nào và chỉ gọi được một hàm công khai: trang tự kiểm kết quả (`tu_kiem_ket_qua`).
- Người đăng nhập gọi hàm quyền cao (`SECURITY DEFINER`); mỗi hàm tự kiểm:

| Nhóm chức năng | Câu kiểm |
|---|---|
| Học kỳ, lịch, vòng 2, khiếu nại, đổi chỗ, sự kiện, thống kê | `term_admin` (quản trị trường, hoặc PA đang mở khoá) |
| Danh sách, mời, chủ nhiệm, xoá dữ liệu | `has_role(trường, school_admin)` hoặc `app.pa_mo_khoa` |
| Điểm danh, thông báo, hồ sơ, thử thách, chấm | `app.duoc_diem_danh`, `is_club_staff`, `challenge_manage`, phân công chấm |
| Phiếu, bài làm, khiếu nại, lời mời, khảo sát | dòng `membership` của chính người gọi |
| Phụ huynh | `guardian_link` đã xác minh |
| Thông báo, máy nhận đẩy, đơn đăng ký trường | chính chủ |
| Duyệt trường, chế độ chỉ đọc, mở khoá khẩn | `is_platform_admin` |

- Route API: mọi route đọc ghi dữ liệu đi qua Data API bằng token của người gọi; các việc cần `service_role` (đăng nhập bằng mã, xếp thử, đáp án) kiểm danh tính trước.
- Chế độ chỉ đọc (`app_setting.read_only`) chặn mọi lệnh ghi.

## Quyền theo dữ liệu và thuộc tính
Đọc theo bảng (RLS). "Quản trị" gồm PA đang mở khoá.

| Bảng | Đọc được |
|---|---|
| `profile` | chính mình; quản trị của trường người đó; phụ huynh của người đó; PA theo luật riêng |
| `organization` | thành viên; PA |
| `membership` | chính mình; quản trị trường; phụ huynh; PA mở khoá (dòng đã ẩn chỉ PA) |
| `roster_entry`, `invite`, `ket_qua_an_danh`, `allocation_run`, `term_lottery` | quản trị trường (hạt giống bốc thăm mở cho mọi người sau khi đóng cổng) |
| `term`, `session_day` | quản trị và nhân sự trường; học sinh, phụ huynh từ giai đoạn mở cổng |
| `club` | quản trị; phụ trách của nó; người khác chỉ câu lạc bộ đã duyệt, từ giai đoạn mở |
| `registration`, `preference`, `medal` | chủ phiếu; phụ huynh; quản trị học kỳ. Ghi: chỉ chủ phiếu, chỉ khi giai đoạn `OPEN` |
| `allocation_result` | quản trị; học sinh chỉ sau khi công bố |
| `ket_qua_cong_bo`, `khao_sat_tuan3`, `result_feedback` | chính học sinh |
| `appeal`, `seat_offer`, `placement_change`, `round2_preference`, `attendance_*` | quản trị; phụ trách (điểm danh); chính học sinh |
| `challenge`, `question`, `attempt`, `answer`, `score`, `grader_assignment` | người quản thử thách; người chấm được giao; học sinh chỉ bài của mình; chấm ẩn danh tới khi đóng |
| `question_key` | không ai qua Data API (chỉ máy chủ) |
| `notification`, `push_subscription`, `parent_link_code` | chính chủ |
| `audit_log` | quản trị trường; dòng không thuộc trường nào thì PA |
| `ma_dang_nhap` | quản trị trường, không có cột băm mã |
| Bảng còn lại không có policy (bí mật, hàng đợi, đếm lần thử) | chỉ qua hàm hoặc máy chủ |

Ghi: phần lớn bảng chỉ có `SELECT` cho người đăng nhập, ghi qua hàm. Ghi trực tiếp được: `term`, `session_day`, `club`, `reserve_group`, `reserve_member`, `club_staff`, `challenge`, `question` (xoá), `grader_assignment`, `guardian_link`, `invite`, `membership`, `profile`, `consent`, `registration`, `preference`, `medal`, `notification` (đánh dấu đã đọc), mỗi bảng theo policy và quyền cột.

Khi thêm bảng hoặc hàm mới: bật RLS, thu quyền thừa, ghi vào tài liệu này.

## Quyền theo từng trường (ASVS 8.1.2)
Người đăng nhập chỉ ghi trực tiếp được các cột sau; cột khác chỉ đổi qua hàm.

| Bảng | Thêm | Sửa | Điều kiện theo trạng thái |
|---|---|---|---|
| `term` | tên, giờ mở, giờ đóng, cấu hình, trường, nguồn chép | tên, giờ mở, giờ đóng, cấu hình | quản trị; `phase` chỉ đổi qua hàm |
| `club` | mọi cột thiết lập | loại, sức chứa, mô tả, ảnh, duyệt, buổi | quản trị hoặc phụ trách; thêm và xoá chỉ khi `SETUP`, `PRECHECK` |
| `registration` | thành viên, học kỳ, trạng thái | trạng thái | chủ phiếu, `OPEN` |
| `preference` | đủ cột của một nguyện vọng | thứ hạng | chủ phiếu, `OPEN` |
| `medal` | đủ cột | huy chương, cờ mặc định | chủ phiếu, `OPEN` |
| `challenge` | cấu hình đề | cấu hình đề, trừ `club_id` và loại | người quản câu lạc bộ, giai đoạn đầu |
| `grader_assignment` | bài, người chấm, lượt | điểm (chỉ người chấm được giao) | |
| `notification` | không | `read_at` | chính chủ |
| `reserve_group` | đủ cột | tên, câu lạc bộ | quản trị, trước khi công bố |

Đọc theo cột: `ma_dang_nhap` không trả cột băm mã; `yeu_cau_xoa` chỉ trả các cột theo dõi yêu cầu; `question.answer_key` nằm ở bảng riêng `question_key` không ai đọc qua Data API; danh tính người làm bài bị ẩn với người chấm tới khi đóng thử thách.

## Yếu tố ngữ cảnh (ASVS 8.1.3, 8.1.4)
| Yếu tố | Ngưỡng | Quyết định |
|---|---|---|
| Giai đoạn và giờ mở, giờ đóng của học kỳ, thử thách | theo cấu hình của trường | cho hoặc từ chối ghi |
| Địa chỉ IP (dạng băm) khi vào bằng mã | sai từ 3 lần mỗi giờ; từ 100 lần | đòi Turnstile; chỉ tra khi đã qua Turnstile |
| Tổng số lần sai toàn hệ thống | từ 1000 mỗi giờ | đòi Turnstile |
| Thiết bị đã từng vào (cookie ngẫu nhiên) | thiết bị mới | cho vào, gửi thông báo |
| Tuổi phiên | quá 15 phút từ lúc đăng nhập | không cho xem và đóng phiên, gắn Google, thêm passkey đầu tiên; phải đăng nhập lại |
| Tuổi phiên | quá 60 phút từ lúc đăng nhập | không cho làm các thao tác rất nhạy cảm (mục dưới); phải đăng nhập lại |
| Phiên | quá 30 ngày hoặc 7 ngày không dùng | xoá |
| Nguồn yêu cầu | khác trang của ứng dụng | từ chối (route ghi dùng cookie) |
| Chế độ chỉ đọc | bật | từ chối mọi lệnh ghi |
| Mở khoá khẩn của quản trị nền tảng | có lý do, còn hạn giờ | cho đọc dữ liệu một trường |

Không dùng vị trí địa lý, giờ trong ngày hay loại thiết bị để quyết định quyền.

## Thao tác rất nhạy cảm (ASVS 7.5.3)
Đủ quyền rồi vẫn phải đăng nhập trong 60 phút gần nhất. Máy chủ hỏi thẳng dịch vụ đăng nhập (`web/src/lib/auth/vua_dang_nhap.ts`), không đọc được phiên thì từ chối.

| Thao tác | Vì sao |
|---|---|
| Yêu cầu xoá dữ liệu một học sinh (quản trị, phụ huynh) | ẩn ngay, sau 30 ngày không lấy lại được |
| Phát hay cấp lại mã đăng nhập cá nhân | người cầm mã vào được tài khoản của người khác |
| Tạo mã mời phụ trách, chủ nhiệm; đặt tên miền tự duyệt | mở quyền xem dữ liệu học sinh |
| Đóng phiên của người khác hoặc cả trường | làm gián đoạn cả trường |
| Duyệt trường, mở khoá khẩn, chế độ chỉ đọc (quản trị nền tảng) | tạo quản trị trường, xem dữ liệu một trường, dừng mọi lệnh ghi |
| Bật, tắt bước hai của trường; cấp mã đăng ký; đặt lại passkey của đồng nghiệp | đổi cách cán bộ vào tài khoản; ngoài 60 phút còn phải xác nhận bằng passkey, và hàm SQL kiểm điều này |

Việc rút lại hoặc siết lại (huỷ yêu cầu xoá, xoá mã mời, đóng mở khoá, từ chối đơn) không cần, để lúc gấp làm được ngay. Lần kiểm nằm ở máy chủ web: hàm SQL vẫn chỉ kiểm vai, nên người gọi thẳng Data API bằng token còn hạn không bị hỏi tuổi phiên (token sống khoảng 15 phút).

## Đọc theo trường dữ liệu cá nhân (ASVS 8.1.2)
Đọc trực tiếp từ bảng: ai đọc được dòng thì đọc mọi cột của dòng, trừ `ma_dang_nhap` và `yeu_cau_xoa` (nêu trên). Qua hàm SQL, mỗi hàm chỉ trả các trường của màn nó phục vụ. Luật chính cho dữ liệu gắn với tên:

| Trường | Ai đọc | Điều kiện |
|---|---|---|
| Họ tên, lớp, mã học sinh | quản trị; phụ trách (học sinh của câu lạc bộ mình); chủ nhiệm (lớp mình); chính em; phụ huynh | phụ trách và chủ nhiệm thấy danh sách xếp từ khi công bố |
| Email | quản trị; học sinh thấy email phụ huynh đã liên kết; quản trị nền tảng thấy email người nộp đơn đăng ký trường | |
| Năm sinh | chính mình, phụ huynh, quản trị | không hàm nào trả |
| Nguyện vọng, phiếu | chủ phiếu, phụ huynh, quản trị | con số gộp (nhu cầu) cho phụ trách từ khi đóng cổng |
| Điểm thử thách | quản trị, người quản thử thách, người chấm được giao (bài của mình) | học sinh thấy điểm của mình trong phiếu giải trình sau công bố |
| Đáp án | không vai người dùng nào | chỉ máy chủ |
| Kết quả xếp | quản trị; chính em và phụ huynh | chính em, phụ huynh, phụ trách: sau công bố |
| Nhận xét khảo sát | chính em | người khác chỉ thấy số gộp, từ 5 phiếu trở lên |
| Khiếu nại (chữ) | chính em, quản trị | |
| Điểm danh | quản trị, phụ trách, ban cán sự, chính em, phụ huynh (số gộp) | |

Dữ liệu giả danh (gói tự kiểm kết quả, bản xuất nghiên cứu) có luật riêng ở `DU_LIEU.md` và không nằm trong bảng này. Bảng được rút từ các hàm đọc chính; chưa đối chiếu hết mọi hàm.
