# Báo cáo soát mã W3-L4 (web): đăng ký của học sinh, bộ đếm chỗ, tiến độ admin

Phạm vi: migration `20261210150000_w3_l4_dang_ky.sql`; `web/src/lib/{hoc_ky/phieu_dang_ky,dang_ky/du_lieu,auth/phien}.ts`; `web/src/components/dang_ky/DangKyForm.tsx`, `components/hoc_ky/TienDoLive.tsx`; trang `/s/[org]`, `/a/[org]/hoc-ky/[term]/tien-do`; `GET /api/dang-ky/[term]/cho`; messages `dangKy`, `hocKy.tienDo`. Không đụng tệp sản phẩm của kiosk.
Mốc test: vitest 165 ca; pytest `test_w3_l4.py` 10 ca + `test_w3_rls.py` 420 + `test_w2_rls.py` 287 + `test_w3_xuat_auth.py` 20 + `test_w3_xuat_so_nhap.py` 8; `tsc`, `eslint`, `ruff`, `next build` sạch; `kiem_nhanh` 7/7.

## Tầng 1: lõi
Không đổi khoá ưu tiên, STB, hàm lựa chọn. Huy chương mặc định lấy từ hạng CHỈ trong `huy_chuong.ts` (ngoại lệ bất biến 2); mọi cách đặt tới được bằng `datHuyChuongVaoO` (test duyệt 6 cách với 3 CLB, 24 cách với 4 CLB, cả ô trống).

## Tầng 2: backend
| Mục | Kết quả | Bằng chứng |
|---|---|---|
| Lưu nguyên tử, qua RLS của chính học sinh | ĐẠT | `luu_dang_ky` SECURITY INVOKER; CLB chưa duyệt, CLB buổi khác, huy chương lên CLB Tự do, hai huy chương cùng loại: đều bị từ chối và KHÔNG ghi gì; học sinh khác trường / giáo viên / phiếu không phải OPEN bị từ chối |
| Học sinh không đụng phiếu người khác | ĐẠT | s1 lưu lại: 2 nguyện vọng của s2 còn nguyên (đếm bằng quyền chủ sở hữu) |
| Tiến độ chỉ đếm | ĐẠT | cột trả về cố định `lop, da_nop, nhap, chua_bat_dau, tong`; học sinh, giáo viên, admin trường khác, phụ huynh → `khong_du_quyen` |
| Nhắc | ĐẠT | chỉ em chưa nộp; lần hai trong 24 giờ không nhắc lại; chỉ admin; chỉ OPEN; ghi nhật ký |
| Mã lỗi ↔ chữ | ĐẠT | `loi_thong_bao.test.ts` quét thêm `actions.ts` của học sinh, route đếm chỗ, migration L4 |
| Bất biến 6 | ĐẠT | mọi hàm trả `{ok, data, errors:[{code, params}]}` |

Phát hiện:
| # | Mức | Vấn đề | Xử lý |
|---|---|---|---|
| 1 | nên sửa (đã sửa) | unique hạng/huy chương là DEFERRED nên hai huy chương Vàng cùng buổi chỉ lỗi lúc commit, sau khi hàm đã trả `ok` | `set constraints all immediate` trong khối bắt lỗi; test |
| 2 | nên sửa (đã sửa) | ô huy chương đang trống (đã chỉnh tay, CLB giữ ô bị bỏ) không đặt lại được; ban đầu hàm thoát sớm | `datHuyChuongVaoO` xử lý ô trống, vẫn chặn CLB Tự do; test |
| 3 | sửa test cũ | `test_ma_loi_guard_cua_sql_co_trong_typescript` quét mọi migration `_w3_` nên nhặt mã lỗi của L4 | loại migration L4 khỏi phép quét (mã L4 có test riêng) |
| 4 | ghi nhận | Nhắc chỉ trong ứng dụng. Repo chưa có bước gửi email nào (W2 chỉ có bảng `email_quota`, chưa có nhà cung cấp thư), nên email không làm được mà không thêm dịch vụ mới | Needs Truong |
| 6 | nên sửa (đã sửa, do vòng checker) | gọi thẳng `luu_dang_ky(nop=false)` trên phiếu ĐÃ nộp có thể để phiếu đã nộp thiếu buổi | kiểm đủ buổi cả khi sửa phiếu đã nộp; test |
| 5 | đã làm | FLIP khi đổi thứ tự (xem Tầng 3); kéo-thả chỉ qua tay nắm (đúng DESIGN.md), Lên/Xuống luôn có | xong |

## Tầng 3: giao diện
Chạy `next dev` với trang thử (không commit) dựng `DangKyForm` bằng dữ liệu giả, Chromium 360 px.
| Mục | Kết quả | Bằng chứng |
|---|---|---|
| Tràn ngang 360 px | ĐẠT | `scrollWidth <= innerWidth` ở bước chọn và bước xếp |
| Thông báo vị trí | ĐẠT | bấm "Đưa Robot xuống": vùng `role=status aria-live=polite` đọc "Câu lạc bộ Robot, vị trí 2 trên 4" |
| Trạng thái không chỉ bằng màu | ĐẠT | chip loại có chữ; "Đông" bằng chữ khi vượt chỗ; "Đã chọn" kèm dấu ✓ |
| Hạn đóng cổng không đỏ | ĐẠT | chữ thường, màu `muted` |
| Gói học sinh không có Realtime | ĐẠT | test quét `components/dang_ky`, trang và hành động học sinh: không `channel(`, `postgres_changes`, `@supabase/`; chỉ trang tiến độ admin import `TienDoLive` |
| Chu kỳ bộ đếm | ĐẠT | hằng số 15 giây, chỉ khi tab hiện và ở bước chọn; route `private, max-age=10` |
| Đi bàn phím toàn luồng | ĐẠT | Playwright, chỉ bàn phím: Space chọn 3 CLB, Enter qua bước, Enter trên "Đưa Robot xuống" (thông báo "vị trí 2 trên 3"), đổi ô Vàng bằng `<select>` (thẻ huy chương đổi theo), tới nút "Nộp phiếu"; viền focus 3px |
| 200 % zoom (viền 180 px) | ĐẠT cho L4 | thanh hành động từng tràn 10 px, đã sửa (`min-width: 0`); phần còn tràn ở 180 px là logo SVG của đầu trang chung (W1/W2), không thuộc L4 |
| Hiệu ứng FLIP khi đổi thứ tự | ĐÃ LÀM | Web Animations API 200 ms, bỏ qua khi `prefers-reduced-motion: reduce` |
| Supabase thật | CHƯA | chưa có dự án Supabase |

## Tầng 4: vệ sinh, tài liệu, test
Gây hỏng tạm 6 chỗ, mỗi lần chạy nhóm test đúng chủ đề: bỏ `set constraints immediate` (ĐỎ), bỏ kiểm quyền admin của `tien_do_dang_ky` (ĐỎ), bỏ giới hạn 24 giờ của nhắc (ĐỎ), đổi chu kỳ đếm thành 5 giây (ĐỎ), bỏ chặn CLB Tự do ở ô trống (lọt lần đầu → thêm test → ĐỎ). Hoàn tác bằng `git checkout` về bản đã stage.
`ruff`, `tsc`, `eslint`, `next build` sạch. Không thêm thư viện.

## Việc cần Truong quyết
1. FA_DAA_VISION §4.3: học sinh KHÔNG thấy nhu cầu khi đăng ký, còn kế hoạch W3 cho hiện bộ đếm chỗ. L4 làm theo kế hoạch; muốn ẩn: một dòng trong `club_demand_visible`.
2. Email nhắc: làm ở bước gửi thư (hạn mức ngày W2) hay chỉ giữ thông báo trong ứng dụng.
