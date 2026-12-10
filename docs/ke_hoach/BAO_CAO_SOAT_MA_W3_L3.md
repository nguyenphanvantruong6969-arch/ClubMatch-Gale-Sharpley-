# Báo cáo soát mã W3-L3 (web): màn hình quản trị và giáo viên, cổng xác thực xuất Sổ nhập

Phạm vi: migration `20261210140000_w3_l3_giai_doan_sao_chep.sql`; `web/src/lib/{supabase,auth,portal,hoc_ky}/`; `web/src/components/hoc_ky/`; trang `/a/[org]/hoc-ky`, `/a/[org]/hoc-ky/[term]`, `/t/[org]`; `GET /api/hoc-ky/[term]/so-nhap`; `web/api/so_nhap/xuat.py` (cổng xác thực); messages `hocKy`; test mới. Không đụng tệp sản phẩm của kiosk.
Mốc test: vitest 117 ca; pytest `test_w3_rls.py` 420 ca + `test_w2_rls.py` 287 ca + `test_w3_xuat_auth.py` 20 ca + `test_w3_xuat_so_nhap.py` 8 ca; `tsc`, `eslint`, `ruff`, `next build` sạch; `kiem_nhanh` 7/7 (so với `origin/claude/w3-hoc-ky-dang-ky`).

## Việc lead yêu cầu
| Việc | Kết quả |
|---|---|
| (a) Cổng xác thực cho `xuat.py` | XONG. Hàm hỏi Supabase `rpc/term_admin(t)` bằng CHÍNH token của người gọi; chỉ `true` mới qua. Đóng kín: thiếu token / token sai dạng / thiếu cấu hình / Supabase lỗi hoặc không trả lời → từ chối. Địa chỉ Supabase từ biến môi trường, chỉ nhận `https` hoặc `localhost` (không SSRF). 20 ca với Supabase giả |
| (b) Lệch SQL ↔ TypeScript ở "đủ chỗ" | XONG theo hướng thống nhất: SQL luôn so với TỔNG học sinh đang học; câu chữ màn hình nói đúng điều đó ("cần đủ chỗ cho tất cả N học sinh đang học"), có test khớp; comment trong `giai_doan.ts` nêu rõ web truyền cùng một số cho mọi ngày |
| (c) Nit của checker L2 | `opens_at/closes_at` khóa từ CLOSED (gia hạn được khi OPEN): có test. `free_du_bao_vuot_phong` chưa có bản SQL (chưa có dữ liệu nhu cầu kỳ trước): ghi trong CHANGELOG và trong SQL |

## Tầng 1: lõi
Không đổi khoá ưu tiên, STB, hàm lựa chọn. Huy chương và xếp hạng chỉ ĐỌC để xuất; không phép tính nào mới.

## Tầng 2: backend
| Mục | Kết quả | Bằng chứng |
|---|---|---|
| Màn PRECHECK hiện lỗi bằng lời từ CHÍNH hàm SQL | ĐẠT | `kiem_tra_chuyen` (chạy thử, `stable`) và `chuyen_giai_doan` dùng chung một thân kiểm tra; test: cùng lỗi, cùng thứ tự, chạy thử không đổi pha và không ghi nhật ký. Chạy trang thật với Supabase giả: 3 điều cần làm hiện đúng chữ vi và en, nút chuyển bị vô hiệu |
| `sao_chep_hoc_ky` không sao chép dữ liệu học sinh | ĐẠT | số dòng `registration/preference/medal` không đổi; nhóm dự trữ chỉ mang TÊN (`reserve_member` mới = 0); Tuyển chọn phải duyệt lại; nhân sự chỉ giữ khi còn là `club_staff` active; không sao chép `allocation_done_at`, hạn đăng ký; chỉ admin của trường nguồn (học sinh, giáo viên, admin trường khác, admin chờ duyệt, phụ huynh, người lạ → `khong_du_quyen`); ghi nhật ký |
| Tải Sổ nhập | ĐẠT | đọc bằng token người gọi (RLS), JSON dựng bằng TypeScript, đổi sang xlsx bằng mã kiosk qua hàm Python có cổng; chỉ phiếu ĐÃ NỘP (test); học sinh chưa nộp vẫn có dòng, kiosk nhận (đã thử `import_so_nhap` + `run_pipeline`) |
| SELECTIVE cần duyệt trước OPEN | ĐẠT | nút Duyệt chỉ admin; PRECHECK→OPEN chặn bằng `tuyen_chon_chua_duyet`; giáo viên tự duyệt bị trigger chặn (test L2) |
| Mã lỗi ↔ chữ | ĐẠT | test quét mã trong TypeScript, SQL, Python: mọi mã đều có câu chữ ở vi và en (chống quét rỗng) |
| Bất biến 6 | ĐẠT | mọi hàm trả `{ok, data, errors:[{code, params}]}`; mã riêng của web nằm ở `messages/*.json` (quyết định W0) |

Phát hiện:
| # | Mức | Vấn đề | Xử lý |
|---|---|---|---|
| 1 | nên sửa (đã sửa) | `ghepDauVaoXuat` sắp nguyện vọng chỉ theo hạng (hạng tính theo buổi), nên hai buổi lẫn thứ tự | sắp theo (buổi, hạng); test |
| 2 | nên sửa (đã sửa) | `docNguonXuat` lọc phiếu nháp chỉ nhờ truy vấn; đột biến bỏ lọc phía máy khách không bị test bắt | thêm test kiểm truy vấn `status=eq.submitted` và loại nguyện vọng/huy chương của phiếu khác |
| 3 | ghi nhận | Đăng nhập (W2-L2) chưa có: trang đọc token từ cookie `sb-access-token` (chỗ duy nhất đổi khi W2-L2 vào: `lib/auth/phien.ts::layToken`). Chưa có token thì trang nói "Cần đăng nhập" | hoãn W2-L2 |
| 4 | ghi nhận | Điểm thử thách chưa có bảng (W4): Sổ nhập xuất không có điểm, nên kiosk bỏ nguyện vọng Tuyển chọn không điểm (đúng luật của kiosk) | ghi trong Needs Truong |
| 5 | ghi nhận | Tải Sổ nhập là GET dùng cookie: kẻ khác chỉ khiến trình duyệt của CHÍNH admin tải một tệp, không lấy được dữ liệu. W2-L2 nên đặt cookie `SameSite=Lax` | nhắc W2-L2 |

## Tầng 3: giao diện
Chạy `next start` thật với Supabase giả (PostgREST) và cookie token, ba vai trò trang: danh sách học kỳ, chi tiết học kỳ (vi và en), trang giáo viên.
| Mục | Kết quả | Bằng chứng |
|---|---|---|
| Lỗi chặn chuyển giai đoạn bằng lời | ĐẠT | 3 điều hiện đúng chữ ở vi và en; tham số điền đủ ("tổng chỗ là 4 ... 100 học sinh") |
| XSS | ĐẠT | tên học kỳ `<b>1</b>` và tên CLB `<img src=x onerror=alert(1)>`: không có thẻ thật trong HTML (đếm 0); test dựng chữ người dùng cũng bị thoát |
| Phản hồi `ok=false` | ĐẠT | mọi hàm đi qua `moTaLoi`: mã lạ ra câu chung, không ra mã trần hay `undefined` |
| Trạng thái không chỉ bằng màu | ĐẠT | thanh giai đoạn có chữ "Hiện tại" + `aria-current="step"`; lỗi có `role="alert"`; thành công có dấu ✓ và chữ |
| Chưa đăng nhập / chưa cấu hình | ĐẠT | trang chữ rõ, không lộ dữ liệu |
| Phiếu thiết lập | ĐẠT | loại tự động hiện ngay kèm lý do (cùng `phanLoai` với máy chủ, máy chủ tính lại khi lưu); Tuyển chọn hiện "Cần duyệt"; từ OPEN các ô bị vô hiệu |
| 360 px, bàn phím, độ tương phản | CHƯA ĐO | chưa chụp ảnh ở 360 px; lead làm lượt tay theo kế hoạch. CSS dùng đúng token, ô nhập 48 px, một cột trên điện thoại |
| Đã thử với Supabase thật | CHƯA | chỉ chạy với bản giả (PostgREST) vì chưa có dự án Supabase |

## Tầng 4: vệ sinh, tài liệu, test
Gây hỏng tạm 14 chỗ (TypeScript 7, Python 2, SQL 5), mỗi lần chạy nhóm test đúng chủ đề: 13 chỗ làm test đỏ; 1 chỗ lọt (phát hiện 2) đã thêm test. Hoàn tác bằng ghi lại nội dung gốc, `git status` sạch.
`ruff`, `tsc`, `eslint`, `next build` sạch. Không thêm thư viện (không `server-only`, không `@supabase/*`: máy khách PostgREST viết bằng `fetch`).

## Việc cần Truong quyết
1. Điểm thử thách vào Sổ nhập: cho đến W4, Sổ nhập xuất không có điểm. Muốn dùng được ngay thì điểm CLB Tuyển chọn nhập ở kiosk, hoặc W4 đi trước. Đề xuất: giữ nguyên, làm ở W4.
