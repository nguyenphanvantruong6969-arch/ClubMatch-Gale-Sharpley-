# CHANGELOG

## AU4 (2026-12-31, web): hai bảng không còn bị cắt ở điện thoại

- Danh sách chờ (quản trị): ở màn hẹp, câu trạng thái hay nút mời đứng ở hàng riêng cả bề ngang, không còn chiếm cột làm tên câu lạc bộ bị bóp và chữ bị cắt.
- Trang phụ huynh: ở màn hẹp, số buổi có mặt và vắng nằm dưới tên câu lạc bộ, cột Vắng không còn bị cắt. Màn rộng và bản in giữ đủ cột.
- Tệp: `danh-sach-cho/page.tsx`, `parent/page.tsx`, `globals.css`, `web/public/anh-ph-con-{vi,en}.png` (chụp lại). Test: `web/tests/au4_bang_dien_thoai.test.ts`.

## AU3 (2026-12-31): bỏ chữ phụ, số liệu chính nổi bật, đổi tab mượt

- Bỏ các câu dưới tiêu đề hoặc cạnh nút chỉ nhắc lại điều đã thấy; câu chờ chỉ còn tên việc cạnh vòng quay. Số đã nộp, số của lớp và lần xếp mới nhất nổi hơn bằng cỡ và độ đậm. Tab của cổng tải trước cả trang khi rê hoặc chạm, giữ tối đa 30 giây.
- AU3, trang Gợi ý chỉ tiêu: bốn con số trên một hàng, bỏ ô vuông và các thanh màu, mỗi bước một hàng gọn, biểu đồ thiếu / thừa chỗ gấp lại (`GoiYChiTieu.tsx`, `ThuThayDoi.tsx`).
- AU3 đợt 2: trang kết quả bỏ tiêu đề mục danh sách chờ (còn cho trình đọc màn hình) và câu nhắc Cơ hội thứ hai, chỉ còn liên kết; trang học kỳ khi cổng còn mở chỉ nói một lần rằng tệp chỉ có phiếu đến lúc này.
- AU3 đợt 3 (trang nhiều chữ nhất): rút ngắn dòng điểm danh theo câu lạc bộ, thông báo (bỏ câu bảo mở trang), trang tự kiểm, mốc Cơ hội thứ hai, ghi chú độ phân biệt; bỏ câu nhắc số bốc thăm ở vòng 2. Văn bản pháp lý giữ nguyên (`messages/`, `vong-2/page.tsx`).
- AU3, trang tự kiểm: câu trả lời (khớp hay không) đứng đầu, mã và cách chạy lại nằm chung một hàng gấp, một cột hẹp ở giữa (`globals.css` `.page.tk`), ngày dạng DD/MM/YYYY (`self-check/[term]/page.tsx`, `KiemCamKet.tsx`, `khung_cho.ts`).
- Tệp: các trang trong `web/src/app`, `PortalTabs.tsx`, `globals.css`, `next.config.ts`, `messages/`. Kiểm: `web/tests/au3_chu_phu.test.ts`.

## 2026-12-31 — AU2 (web): Phase 2 và 3 của audit giao diện

- Truong: "Merge rồi làm cả 2 phase một lúc". Tiến độ ở điện thoại thấy lại cột "Tỉ lệ nộp" (số đã nộp, đang dở, chưa xuống dưới tên lớp); nộp đủ thì thay nút nhắc bằng dòng xong, chưa có lớp thì chỉ sang Thành viên; lớp sắp theo số (10A2 trước 10A10); đầu trang quản trị thẳng mép với thanh bên và nội dung; thanh mục giáo viên, học sinh co theo chữ; cảnh báo nhóm đông hơn số chỗ chỉ hiện một lần; cột tên câu lạc bộ rộng hơn; hết khoảng hở trước dấu phẩy ở lớp chủ nhiệm; phần trăm trong bảng xếp cùng một chữ số thập phân; kết quả đã đổi thì ghi "Chỗ hiện tại"; nút thu gọn có tooltip; bỏ dấu chấm giữa còn sót. Trang đăng nhập ở 320 px: hộp Turnstile 300px không còn kéo rộng cả biểu mẫu (lỗi có từ trước, làm job VI và EN trên `main` đỏ).
- Tệp: web/src/lib/{ten_lop,phan_bo/cong_bang,trang_chu_admin/viec_tiep,giao_dien/hinh_trang}.ts, các trang tien-do, phan-bo, học kỳ, lop, ket-qua, KhungBen.tsx, globals.css, messages và vài chỗ có dấu chấm giữa. Test: web/tests/au2_phase23.test.ts, ux1_thuat_si.test.ts (cùng tỉ lệ thì 9A đứng trước 10B).

## 2026-12-30 — AU1 (web): Phase 1 của audit giao diện, số đúng và đọc được trên điện thoại

- Truong: "Sửa Phase 1, giữ mực". Tỉ lệ nộp tính một cách ở mọi trang (làm tròn xuống, còn thiếu một người thì chưa 100%, dưới 1% ghi "<1%"); bảng các lần xếp thêm cột "NV 4+" để cộng đủ tổng (tính từ số đã lưu, không migration); ở màn hẹp nút nhắc đứng sau thanh tổng; lớp chủ nhiệm dùng cùng thanh tiến độ và hiện đủ danh sách; vắng tới ngưỡng mất chỗ thì là khung đỏ; dòng "nhắc lại được lúc" đổi từ đỏ sang màu chữ phụ. Màu nút giữ nguyên.
- Tệp: web/src/lib/{ti_le,phan_bo/ket_qua,trang_chu_admin/viec_tiep,giao_dien/hinh_trang}.ts, các trang tien-do, phan-bo, lop, trang chủ quản trị, BangLop.tsx, DiemDanhCuaEm.tsx, globals.css, messages. Test: web/tests/au1_phase1.test.ts, ux1_thuat_si.test.ts, nm2_goi_y_va_quan_tri.test.ts. Báo cáo audit: docs/audit_ui_2026-12-30/BAO_CAO.md.

## 2026-12-30 — NM16 (web): bớt khoảng trống, chân trang gọn khi đã đăng nhập

- Truong: "space ở dưới nó trống quá", "người dùng vào rồi thì không nên hiện cái này ở dưới nữa", kèm góp ý của Gemini. Đã đăng nhập thì chân trang chỉ còn liên kết pháp lý; tấm nội dung quản trị kéo tới đáy màn hình, nối liền chân trang; trang Tiến độ có thanh tổng màu xanh, hàng cao hơn, cột số đứng gần nhau và thanh tỉ lệ dài cùng màu; chấm số thông báo nhạt đi. Gấp thanh bên đổi bố cục một lần rồi trượt và mở dần.
- Tệp: web/src/components/{SiteFooter,trang/KhungBen}.tsx, layout.tsx, tien-do/page.tsx, globals.css, motion.css, hinh_trang.ts. Test: web/tests/nm16_cho_trong.test.ts, nm15_tien_do.test.ts. Bảng lớp hiện đủ mọi hàng (trước đó bị cắt ở 28rem).

## 2026-12-30 — NM15 (web): trang Tiến độ gọn lại, khóa nút nhắc, gấp thanh bên có chuyển động

- Truong: bỏ hai dòng đã gạch, bớt khoảng trống, trong 24 giờ đã nhắc thì khóa nút. Nút nhắc lên cùng hàng tên trang; đã nhắc thì nút ghi "Đã nhắc" và một dòng đỏ ghi giờ nhắc lại được (đọc từ nhật ký, không đổi cơ sở dữ liệu). Gấp thanh bên quản trị thì cột và nội dung nở ra trong 300 ms; tắt chuyển động thì đổi ngay.
- Tệp: web/src/app/[locale]/a/[org]/hoc-ky/[term]/tien-do/page.tsx, lib/hoc_ky/{nhac_lai,du_lieu}.ts, globals.css, motion.css, VachTab.tsx, hinh_trang.ts, messages, DESIGN.md. Test: web/tests/nm15_tien_do.test.ts.

## 2026-12-30 — NM14 (web): phản hồi khi bấm nút và khi tiến độ đi tới

- Truong: "đối với mỗi cái nút được bấm phải có animation", thanh tiến độ dịch chuyển cũng vậy. Bấm nút thì lún nhẹ rồi toả một vòng sáng; tab chọn ngày và menu quản trị có vạch trượt; bước vừa hoàn thành được tô đoạn nối, hiện dấu tích; thanh tỉ lệ chạy tới số mới. Không pháo giấy, không nảy quá đà; tắt chuyển động thì không có hiệu ứng.
- Tệp: web/src/components/{PhanHoiVui,VachTab,MucQuanTri}.tsx, dang_ky/DangKyForm.tsx, web/src/lib/giao_dien/moc_moi.ts, motion.css, layout.tsx, DESIGN.md. Test: web/tests/nm14_phan_hoi_vui.test.ts.

## 2026-12-30 — NM13 (web): vạch tab trượt khi đổi tab

- Truong: "phần đầu đi trước phần đuôi theo sau giống như slide qua". Vạch mực trượt sang tab mới ngay khi bấm (340 ms), mép đi đầu chạy trước, mép đuôi bắt kịp sau; qua cả khung chờ và lần nạp lại trang. Người tắt chuyển động chỉ thấy vạch đổi chỗ. Không có script thì viền tab như cũ.
- Tệp: web/src/components/{VachTab,PortalTabs}.tsx, web/src/lib/giao_dien/vach_tab.ts, motion.css, hai thanh tab riêng (danh sách xếp, vòng 2), DESIGN.md. Test: web/tests/nm13_vach_truot.test.ts.

## 2026-12-30 — NM12 (web): tab nhìn ra là tab, gạch chân dưới dấu ở mọi nơi

- Truong: "sửa ở mọi tab", "làm nó rõ hơn như một cái tab". Mục chưa chọn là thẻ nền phủ bo hai góc trên, mục đang xem là thẻ trắng có vạch mực; trên điện thoại các tab chia hết bề ngang. Áp dụng cho mọi thanh tab. Gạch chấm của chữ viết tắt cũng hạ xuống dưới dấu.
- Tệp: web/src/app/{globals,motion}.css, DESIGN.md. Test: web/tests/nm12_tab_ro.test.ts.

## 2026-12-30 — NM11 (web): gạch chân liền nét, GMT+7, hai tab một hàng

- Truong đánh dấu trên ảnh: gạch chân che dấu và bị đứt, tab thứ hai kê lệch, "GMT+7". Gạch chân hạ xuống 0.35em và không né chân chữ; liên kết quay lại (có mũi tên) không gạch chân.
- "Giờ Việt Nam" viết là GMT+7; bỏ dòng "ít nhất 5 ngày sau khi mở" dưới ô hạn đóng (lỗi vẫn báo khi chọn quá gần). Tab đổi thành "Chưa có câu lạc bộ" để đứng cùng hàng.
- Tệp: web/src/app/{globals,giu_cho}.css, web/messages/{vi,en}.json, web/src/lib/giao_dien/hinh_trang.ts, DESIGN.md. Test: web/tests/nm11_gach_chan.test.ts.

## 2026-12-30 — NM10 (web): cách phân cấp của lời mời dùng cho các trang khác

- Truong: "Apply like this in another pages". Thêm `HanLon` (lời dặn, rồi ngày giờ lớn, đậm) ở lời mời trên trang học sinh, vòng 2 (học sinh và quản trị), đơn báo sai. Hệ quả của việc trả chỗ, đổi câu lạc bộ và công bố viết chữ đậm màu thường và đứng trước việc.
- Tệp: web/src/components/ui/HanLon.tsx và các trang gọi nó, web/messages/{vi,en}.json. Test: web/tests/th1_trang_hoc_sinh.test.ts (hạn nay ở dòng riêng), nm9_loi_moi_thu_bac.test.ts.

## 2026-12-30 — NM9 (web): lời mời danh sách chờ có thứ bậc chữ

- Truong khoanh khối lời mời: "typography visual hierarchy can be applied here". Đọc theo ba chặng: chỗ, hạn (dòng lớn, đậm), rồi mỗi hệ quả đứng ngay trên việc của nó.
- Tệp: web/src/components/ket_qua/DanhSachCho.tsx, web/src/app/globals.css, web/messages/{vi,en}.json. Test: web/tests/nm9_loi_moi_thu_bac.test.ts.

## 2026-12-30 — NM8 (web): trên điện thoại nút chính rộng hết khung

- Truong: "yes do it the full width". Dưới 40rem nút đầy (và nút Google, Microsoft) rộng bằng cột chữ; thanh nút dính đáy và máy tính giữ nguyên.
- Tệp: web/src/app/globals.css, web/src/lib/giao_dien/hinh_trang.ts (khung chờ sinh lại), DESIGN.md. Test: web/tests/nt1_nut_gon.test.ts.

## 2026-12-30 — NM7 (web): bỏ thêm chữ phụ quanh tiêu đề

- Truong: "further remove aggressively any eye brow text that is unnecessary". Không còn eyebrow theo nghĩa hẹp, nên lượt này bỏ các dòng phụ chỉ nhắc lại tiêu đề, nút hoặc điều đã thấy, và cắt câu thừa.
- Bỏ: Chạy thử, phiên đăng nhập, thông báo câu lạc bộ và phiếu giải trình (giáo viên), "Vì sao" (một dòng), gợi ý in (danh sách, phiếu), dòng ghi chú lặp ở đơn báo sai.
- Cắt ngắn: đổi chỗ, thành viên (3 dòng), passkey (2 trang), ngày nghỉ chung, đơn báo sai.
- Giữ: hạn, số liệu, hậu quả, quyền riêng tư, trạng thái rỗng, văn bản pháp lý và nghiên cứu.
- Tệp: web/src (9 tệp), web/messages/{vi,en}.json, web/src/lib/giao_dien/hinh_trang.ts (khung chờ sinh lại). Test: toàn bộ `npm test` của web, `so-khung-cho.mjs`.
## 2026-12-30 — DN2 (web): nút đăng nhập và đăng xuất rộng bằng ô nhập

- Ở trang đăng nhập, mã cá nhân và đăng xuất, nút và hộp xác minh Cloudflare rộng bằng ô nhập. Trước đó nút rộng cố định 14,5rem nên lệch khỏi cột.
- Thanh đầu trang: nền khi rê hoặc bấm một mục cũng là hình viên thuốc, cùng cỡ với mục đang chọn.
- Mọi bóng ở giao diện sáng (thanh đầu trang, trình đơn, hộp thoại, thanh dính mép, hộp dữ kiện) là đen 8%; giao diện đêm giữ như cũ.
- Thanh mục trong cổng (học sinh, giáo viên, quản trị, phụ huynh) cũng là viên thuốc như đầu trang; mục đang xem nền trắng, bóng đen 8%, thay gạch chân. Sửa kỳ vọng trong `web/tests/nm4_thang_hang.test.ts`.
- Trang đăng xuất gom hai liên kết thành một nhóm dưới một đường kẻ.
- Tệp: `web/src/app/globals.css`, `web/src/app/[locale]/sign-out/page.tsx`, `web/src/components/SignOutForm.tsx`, `web/src/lib/auth/turnstile_widget.ts`, `DESIGN.md`. Kiểm thử: `web/tests/dn2_nut_rong_o.test.ts`, `web/tests/auth/turnstile_widget.test.ts`.

## 2026-12-30 — NT3 (web): trang giáo viên căn giữa, bỏ chữ phụ

- Bỏ dòng số học sinh và số buổi, dòng không có cảnh báo, câu đang sinh hoạt. Cảnh báo vẫn hiện khi có việc cần xem. Trên điện thoại khối câu lạc bộ căn giữa.
- Dòng báo nghỉ ghi "ngày {ngay}" thay cho "buổi {ngay}" ("buổi 1/1" đọc thành một trên một buổi). Ngày viết DD/MM/YYYY theo NM6.
- Tệp: web/src/components/giao_vien/TrangGiaoVienView.tsx, web/src/app/globals.css, web/messages. Test: web/tests/gv1_trang_giao_vien.test.ts.

## 2026-12-30 — NT2 (web): ít nút hơn, mọi nút một cỡ

- Mỗi màn hình nhiều nhất một nút (nút đầy). Nút phụ và việc mở ra trở lại thành chữ bấm được, không bỏ chức năng nào.
- Mọi nút trong thân trang cùng cỡ (14,5rem x 3,25rem), ở điện thoại và máy tính.
- Tệp: `web/src/app/{globals,tokens}.css`, `DESIGN.md`. Kiểm thử: `web/tests/nt1_nut_gon.test.ts`.

## 2026-12-30 — NM6 (web): ngày viết DD/MM/YYYY ở mọi nơi, bỏ thêm dòng nhỏ
- Truong đánh dấu trên ảnh: ngày phải là 02/01/2027, ô chọn ngày cũng theo ngày/tháng/năm. Ô ngày của trình duyệt viết theo ngôn ngữ của máy (12/30/2026), nên mọi biểu mẫu dùng ô mới `ONgay`:
  gõ được, tự thêm dấu gạch, bấm hình tờ lịch để chọn; máy chủ vẫn nhận dạng cũ. Áp dụng cho 15 ô ngày và ô ngày giờ.
- Báo sai dữ liệu: "9/34 đơn chưa xử lý.", bỏ câu "Chấp nhận đơn không tự đổi kết quả…". Điểm danh: bỏ "Buổi này chưa được lưu.", lối tắt "Báo nghỉ, đổi phòng", câu giải thích trả chỗ và
  các dòng nhỏ dưới tên hàng ("Chưa ghi", "2 buổi", "Chưa có"). Phòng đã ghi và số học sinh chờ xác nhận vẫn hiện. Trang điểm danh của ban cán sự theo cùng cách.
- Tệp: `web/src/components/bieu_mau/ONgay.tsx`, `web/src/lib/giao_dien/o_ngay.ts` (mới), `web/src/i18n/ngay_gio.ts`, `web/src/app/globals.css`, các trang có ô ngày, `messages/{vi,en}.json`, `hinh_trang.ts` (sinh lại), `DESIGN.md`.
- Test: `web/tests/nm6_ngay_va_bot_chu.test.ts` (mới); `bn2_diem_danh_gon`, `gg1_b`, `th1_trang_hoc_sinh`, `tu_vung`, `lg11_luong_nhanh` theo cách mới.

## 2026-12-30 — NM5 (web): trang điểm danh có màu mang nghĩa
- Truong: "nhìn không có tí sức sống nào". Có mặt màu xanh, vắng không phép màu đỏ và cả hàng phủ đỏ nhạt, vắng có phép màu mực trên nền xám. Ô chọn to hơn (24px), "Đã điểm danh" màu xanh.
- Dòng ngày không còn dính vào ô chọn ngày; bỏ nhãn "Ngày" (trình đọc màn hình vẫn đọc). Trên điện thoại "Có mặt" không còn chạm "Không phép". Mục đầu của thanh mục thẳng với mép cột, ở mọi cổng.
- Tệp: `web/src/app/globals.css`, `web/src/components/diem_danh/DiemDanhClbView.tsx`, `web/src/lib/giao_dien/hinh_trang.ts` (sinh lại), `DESIGN.md`.
- Test: `web/tests/nm4_thang_hang.test.ts`.

## 2026-12-30 — NM4 (web): mọi thứ thẳng một đường, bỏ chữ nhỏ quanh tiêu đề
- Truong: "các element phải align với nhau bao gồm cả nút", mẫu là khung trắng thẳng với "Học kỳ". Trên mọi trang hai cột, cột phụ bắt đầu đúng ở mép trên của tờ trắng.
- Bảng rộng đúng bằng cột: chữ, đường kẻ và nút dưới bảng cùng một mép (trước đây nền đầu bảng thò ra 8px mỗi bên). "Mở khoá khẩn" và "Bản xuất cho nghiên cứu" có hình như các hàng cùng nhóm.
  Vòng tròn tiến độ học kỳ thẳng với tiêu đề; tên giáo viên cùng dòng với tên câu lạc bộ; tình trạng đơn báo sai và nút "Công bố lượt này" nằm ở mép cuối.
- Bỏ các câu nhỏ chỉ nhắc lại tiêu đề: năm bước ở trang quản trị, nhật ký, hồ sơ câu lạc bộ, gợi ý chỉ tiêu, Hỏi đáp, Cách hoạt động, Chạy thử, tham gia, vào bằng mã, đăng xuất. Giữ hạn, số liệu, hậu quả và văn bản pháp lý.
- Hợp nhất NT1: nút thứ hai vẫn phủ màu và tối đa 5 từ, màu phủ là mực thay cho đất nung (NM1).
- Tệp: `web/src/app/{globals,tokens}.css`, `components/ui/HangGap.tsx`, `components/phan_bo/GoiYChiTieu.tsx`, các trang trên, `messages/{vi,en}.json`, `lib/giao_dien/hinh_trang.ts` (sinh lại), `scripts/kiem-thang-hang.mjs` (mới), `.github/workflows/web.yml`, `DESIGN.md`.
- Test: `web/tests/nm4_thang_hang.test.ts` (mới) và phép đo bằng Chromium trong CI; `gg1_a`, `pm2_trang_sau_dang_nhap` theo cách bày mới.

## 2026-12-30 — NM2, NM3 (web): trang Gợi ý chỉ tiêu và trang quản trị trường đọc bằng hình
- **NM2, Gợi ý chỉ tiêu.** Kết quả chung hiện bằng hình ngay đầu trang (thanh nguyện vọng 1, ô từng lượt, hai thanh tốt hơn và kém hơn cùng thang đo). Mỗi bước là một
  hàng: bên bớt chỗ, số chỗ chuyển, bên thêm chỗ; bấm một lần thấy cả lý do, số liệu và ai đổi. Mọi bước đều hiện (trước đây gấp từ bước 6, thành gấp trong gấp).
  Câu lạc bộ thiếu hay thừa chỗ có thanh với vạch chỗ hiện có và chỗ đề xuất. Tự thử, bảng số chỗ và cách tính là ba hàng ở cuối. Bỏ câu tổng kết lặp lại số đầu trang.
- **NM3, trang quản trị trường (Truong khoanh trên ảnh).** Bỏ tiêu đề năm bước (còn cho trình đọc màn hình), dòng tiến độ, chú thích bảng và ba hình lịch giống nhau.
  Phiếu đã nộp là số lớn với thanh; việc còn lại là các hàng có số. Bảng theo lớp có thanh dài hơn và xếp được theo "Tỉ lệ" hai chiều, tính cả các lớp đang gấp.
- Tệp: `web/src/components/phan_bo/GoiYChiTieu.tsx`, `web/src/components/truong/BangLop.tsx` (mới), `web/src/app/[locale]/a/[org]/page.tsx`, `web/src/app/globals.css`,
  `web/messages/{vi,en}.json`, `web/src/lib/giao_dien/hinh_trang.ts` (sinh lại), `DESIGN.md`.
- Test: `web/tests/nm2_goi_y_va_quan_tri.test.ts` (mới), `ct2_trang`, `gg1_a` theo cách bày mới.

## 2026-12-30 — NM1 (web): nền xám trung tính, nút màu mực, đất nung chỉ còn ở logo
- Nút ngày đang chọn ở trang đăng ký dùng lớp phủ đậm khi bấm (`bam.css`): với màu mới, lớp phủ thường trùng màu nền nên bấm không thấy đổi.

- Truong: "màu đất nung của chúng ta nhìn hơi AI", chọn phương án C trong bốn bảng màu dựng trên trang thật. Nền `#f6f6f5`, chữ, nút và liên kết `#1d1d1c`; giao diện Đêm đổi theo.
- Đất nung còn ở logo, các hình của logo, dải đồi chân trang và mốc trong hình số liệu (`--so-lieu`). Quầng sau máy ở trang chủ đổi sang xám. Không đổi chữ, bố cục, dữ liệu.
- Ảnh máy ở trang chủ (`web/public/anh-*.png`) chụp lại từ màn hình thật với dữ liệu mô phỏng.
- Tệp: `web/src/app/{tokens,globals,khung_ke,vat_lieu}.css`, `app/{manifest.ts,global-error.tsx}`, `components/trang/{DaiThe,MoPhong,VaiTro}.css`, `lib/giao_dien/che_do.ts`, `public/offline.html`, `scripts/{chup-anh-san-pham,anh_du_lieu_en}.mjs`, `DESIGN.md`.
- Kiểm thử: `web/tests/nm1_nen_trung_tinh.test.ts` (mới); `gg2_nut_mau`, `px2_che_do_toi`, `ung_dung_cai_dat` theo bảng màu mới, ngưỡng tương phản giữ nguyên.

## 2026-12-30 — NT1 (web): nút ngắn, một dòng, nổi hơn

- Mọi nhãn nút tối đa 5 từ và nằm trên một dòng; chỉ khi chữ phóng to quá khổ màn hình (khổ dưới 19rem) mới xuống dòng. Nhãn ngắn khi ngữ cảnh đã rõ ("Duyệt", "Gán", "Đóng cổng"), dài hơn khi chưa rõ ("Kiểm tra trước mở cổng", "Xem số lượng đăng ký").
- Nút thứ hai và việc mở ra (như "Đổi giáo viên") phủ màu đất nhạt, chữ đậm, theo kiểu tinted của Apple, thay nền xám. Góc vẫn 4px.
- Tệp: `web/src/app/{globals,tokens,giu_cho}.css`, `messages/{vi,en}.json`, trang học kỳ, `DESIGN.md`.
- Kiểm thử: `web/tests/nt1_nut_gon.test.ts` (mới); đổi theo nhãn và kiểu mới: `gg1_a`, `gg1_d`, `gg2_nut_mau`, `bt9_thay_doi_chua_gui`.

## 2026-12-30 — LG13, LG14 (web): tối ưu không gian, thanh bên gấp được (không thêm chữ nào)

- LG13, điện thoại: tên học sinh và tên câu lạc bộ được phần rộng nhất của hàng; mã, lớp và số liệu phụ nằm ngay dưới tên thay vì chiếm cột riêng (danh sách xếp, lớp chủ nhiệm, kết quả thử thách, đổi chỗ, danh sách chờ). Bản in vẫn đủ cột. Lý do đổi chỗ nằm một hàng riêng, đủ bề ngang.
- LG13, điện thoại: "Từ chối" và "Đổi giáo viên" đứng cuối hàng thay vì chiếm một dòng; chọn biểu tượng mỗi câu lạc bộ một hàng; tiến độ lớp có câu trạng thái ở hàng dưới từ khung 30rem trở xuống (trước là 19rem).
- LG14: thanh bên của cổng quản trị (từ 72rem) gấp còn cột hình, nội dung rộng thêm 176 px. Trạng thái giữ khi đi giữa các trang và khi đổi ngôn ngữ, tải lại trang thì mở ra. Không thêm cookie.
- Sửa: email dài ở hàng chờ duyệt tràn màn hình khi phóng chữ 150 % và 200 %.
- Tệp: `web/src/components/trang/{KhungBen (mới),KhungCong}.tsx`, `MucQuanTri.tsx`, `danh_sach/DanhSachXepView.tsx`, `app/[locale]/{a,t}`, `globals.css`, khung chờ (`KhungCho.css`, `lib/giao_dien/hinh_trang.ts` sinh lại), `scripts/kiem-trang-cong.mjs`, `DESIGN.md`.
- Kiểm thử: `web/tests/lg13_khong_gian.test.ts` (mới), `chu1_phong_chu` theo ngưỡng 30rem, bước gấp và mở thanh bên trong `kiem-trang-cong.mjs`.

## 2026-12-30 — LG11, LG12 (web): bớt lần bấm, bớt lần chờ (không thêm chữ nào)

- Phiếu đăng ký còn hai bước (chọn, xếp) thay cho ba. "Nộp phiếu" nằm ngay ở bước xếp. Phiếu đã nộp mở ra là thấy phiếu, có "Sửa buổi này".
- Mã đăng nhập qua email: đủ sáu số thì tự gửi, nút vẫn còn.
- Duyệt thành viên: đánh dấu nhiều người rồi duyệt một lần (chia đợt 100). Từ chối vẫn làm từng người.
- Trang học kỳ của quản trị: tạo hoặc sao chép học kỳ xong thì vào thẳng học kỳ đó; thêm câu lạc bộ hay buổi xong thì biểu mẫu vẫn mở, con trỏ ở ô đầu, giữ buổi và loại vừa chọn; gán giáo viên xong thì về đúng hàng vừa làm. Chọn thứ thì tên buổi được điền theo. Loại có giới hạn mà thiếu số chỗ thì trình duyệt báo ngay tại ô.
- Điểm danh: chọn ngày trên lịch là mở ngày đó; lưu buổi cũ thì ở lại buổi đó.
- LG12: các lần đọc không phụ thuộc nhau đi cùng lúc, trường chỉ đọc một lần mỗi lượt mở trang. Không đổi quyền, luật hay dữ liệu; không có migration.
- Tệp: `web/src/components/bieu_mau/DienNhanh.tsx` (mới), `components/{SignInForm,dang_ky/DangKyForm,diem_danh/DiemDanhClbView,cong_cu_clb/HangGap}.tsx`, `app/[locale]/{s,t,a}`, `lib/{auth,dang_ky,hoc_ky,phan_bo,thanh_vien}`, `globals.css`, `messages/{vi,en}.json`, `scripts/{cong/may_gia,kiem-trang-cong}.mjs`, `scripts/soi/d_hs.render.ts`.
- Kiểm thử: `web/tests/lg11_luong_nhanh.test.ts` (mới); `bt9_thay_doi_chua_gui`, `lb4_toi_da_bon_lan_bam`, `px30_nut_gui` theo luồng hai bước.

## 2026-12-30 — LG1 đến LG10 (web): rà lại luồng người dùng

- LG1: hạn đóng đăng ký đặt được ở trang học kỳ (ít nhất 5 ngày sau khi mở) và máy chủ từ chối thay đổi phiếu sau hạn, cả khi ghi thẳng qua Data API. Quá hạn thì trang học sinh hiện "đã đóng". Migration `20261231150000_lg1_han_dong.sql` (chưa chạy trên Neon chính).
- LG2: khi cổng đang mở, trang học sinh vẫn có lối tới Phụ huynh, Sự kiện, Hồ sơ tham gia, Ban cán sự.
- LG3: người có nhiều vai có liên kết chuyển trang; trang đăng xuất có lối sang trang phụ huynh.
- LG4: sau khi đổi chỗ, lý do được ghi rõ là của kết quả lúc công bố; số bốc thăm không lặp.
- LG5: đăng nhập xong quay lại đúng trang; máy từng vào bằng mã thì được đưa tới trang nhập mã.
- LG6, LG7: nút "Xem cổng đăng ký" khi cổng đã mở; năm bước có "Chuẩn bị học kỳ" thay cho "Tạo trường".
- LG8: bỏ nút và mục "Đăng ký" (cùng một biểu mẫu với đăng nhập).
- LG9: ô mã cá nhân nhận ra mã mời (10 ký tự) và mã phụ huynh (8 ký tự) và chỉ đường.
- LG10: trang chọn câu lạc bộ chỉ hiện số chỗ, không hiện số người đang chọn.
- Kiểm thử: `tests/test_lg1_han_dong.py`, `web/tests/lg_luong.test.ts` (mới); `gg1_a`, `px9_trang_chu`, `ux1_thuat_si` theo thiết kế mới.

## 2026-12-30 — NH6 (web): tiến độ là một đường thẳng có tick

- Theo Truong: mọi chỗ nói về tiến độ được vẽ thành một đường nối các mốc, tick xanh cho mốc đã xong, chấm cam cho mốc hiện tại, kèm việc cần làm.
- Trang học kỳ của quản trị: mười giai đoạn đứng cột phải, luôn mở. Trang chủ quản trị: năm bước nối bằng đường, bỏ thanh phần trăm và nhãn chữ. Học sinh: bốn chặng (bên phải từ 75rem). Giáo viên: năm chặng dưới tên học kỳ. Phiếu đăng ký: vạch ba bước và số bước nằm ở thanh nút, giữa «Quay lại» và nút đi tiếp.
- Không đổi dữ liệu hay luật chuyển giai đoạn. Tệp: `web/src/components/ui/{TienTrinh,MocTienDo,VachBuoc}.tsx`, `components/hoc_ky/{PhaseBar,ChangHocKy}.tsx`, `lib/hoc_ky/chang.ts`, các trang `s/[org]`, `a/[org]`, `a/[org]/hoc-ky/[term]`, `TrangGiaoVienView`, `DangKyForm`, `globals.css`, `messages/{vi,en}.json`, `hinh_trang.ts` (sinh lại).
- Kiểm thử: `web/tests/nh6_tien_trinh.test.ts` (mới).

## 2026-12-30 — NH5 (web): mép tờ trắng nhạt dần vào nền hồng

- Theo Truong: chuyển từ trắng sang hồng mượt hơn. Từ 64rem, mép tờ trắng có quầng cùng màu nhạt dần; trang hai cột dùng quầng hẹp. Điện thoại không đổi.
- `web/src/app/globals.css`, `DESIGN.md`.

## 2026-12-30 — NH4 (web): trạng thái "Đang mở", cùng một kiểu cho các tab khác

- Theo Truong: chỗ "Còn 4 ngày." thay bằng trạng thái "Đang mở." hoặc "Đã đóng."; trang đang mở tự đổi khi hết hạn.
- Thử thách của học sinh: mỗi hàng nói đang mở đến lúc nào, đã đóng lúc nào hay bao giờ mở.
- Điểm danh: danh sách câu lạc bộ thành hàng kẻ mảnh, không còn bảng bị cắt trên điện thoại. Câu lạc bộ phụ trách: ba ô số thành một dòng.
- Trang đọc trước: một cột, nút "i". Trang học sinh và giáo viên có thanh tab chung một cột ở giữa. Thông báo ở cột phụ không còn đóng khung.
- `web/src/components/dang_ky/HanDangKy.tsx` (thay `DemNguoc.tsx`), `ChiTietClb.tsx`, `diem_danh/DsClbDiemDanh.tsx`, `giao_vien/TrangGiaoVienView.tsx`, `PortalTabs.tsx`, `trang/KhungCho.tsx`, trang `s/thu-thach`, `t/diem-danh`, hai trang học kỳ của quản trị, `globals.css`, `ui.css`, `messages/{vi,en}.json`, `hinh_trang.ts` (sinh lại), `DESIGN.md`.
- Tests: `web/tests/{hd1_dong_ho,hd1_hop_du_kien,gg1_d,gv1_trang_giao_vien,nh1_bot_nhua,pc1_phan_cap}.test.ts` theo thiết kế mới.

## 2026-12-29 — NH3 (web): trang đăng ký của học sinh thành danh sách một dòng

- Truong duyệt bản mẫu dựng sau khi đo các trang của Apple. Mỗi câu lạc bộ là một hàng ngăn bằng đường mảnh: vòng chọn, tên, một dòng (loại, số chọn và số chỗ), nút "i" mở chi tiết.
- Đồng hồ ba ô thành một câu cạnh hạn đóng ("Còn 4 ngày."). Có hai buổi trở lên thì có dải nút ngày dính dưới thanh đầu trang. Cả trang chung một cột ở giữa.
- Bỏ khỏi danh sách: hình chủ đề, mô tả ngắn, vạch số chỗ, chữ "Đông". Mô tả vẫn xem được sau nút "i". Số chọn và số chỗ giữ nguyên.
- `web/src/components/dang_ky/{DangKyForm,DemNguoc,ChiTietClb}.tsx`, `web/src/app/{globals,ui,motion}.css`, `web/messages/{vi,en}.json`, `web/src/lib/giao_dien/hinh_trang.ts` (sinh lại), `web/scripts/kiem-trang-cong.mjs`, `DESIGN.md`.
- Tests: `web/tests/{bt1_chu_de,gg1_d,hd1_dong_ho,hd1_hop_du_kien,nh1_bot_nhua}.test.ts` theo thiết kế mới.

## 2026-12-29 — NH2 (web): bớt chữ ở các cổng học sinh, phụ huynh, giáo viên, quản trị

- Theo Truong ("minimize instruction and words where possible"): hơn 250 câu hướng dẫn và thông báo được viết ngắn lại (tiếng Việt và tiếng Anh), 4 câu giới thiệu hiển nhiên được bỏ. Hạn chót, hệ quả, quyền riêng tư và lý do kết quả xếp giữ nguyên.
- Sửa theo góp ý của Truong cùng ngày: câu nghe gắt hoặc cụt được viết lại thành câu đầy đủ, nhẹ; khi cần tìm người thì dùng "liên lạc với" thay cho "hỏi", "báo" (cả VI và EN).
- Không đổi trang công khai, văn bản pháp lý, lời đồng ý và `ketQua.lyDo.*`.
- `web/messages/{vi,en}.json`, trang `nhat-ky`, `parent`, `s/phieu`, `t/danh-sach`, `web/src/lib/giao_dien/hinh_trang.ts` (sinh lại), `DESIGN.md`.
- Tests: `web/tests/ct2_trang.test.ts` theo câu mới.

## 2026-12-29 — NH1 (web): phiếu đăng ký của học sinh bớt cảm giác "nhựa"

- Theo phản hồi của một người xem thiết kế. Đồng hồ tới hạn bỏ khung xám viền đậm bao ngoài, còn ba ô số.
- Thẻ câu lạc bộ trong phiếu là một ô viền mảnh, liên kết "Chi tiết" nằm trong ô. Vạch số chỗ mảnh và xám, không còn vạch đen.
- Nút đang tắt ở mọi trang bỏ viền nét đứt. Bóng của hộp dữ kiện và dòng trạng thái nhẹ đi.
- `web/src/app/{globals,ui,tokens}.css`, `web/src/components/dang_ky/DangKyForm.tsx`, `web/src/lib/giao_dien/hinh_trang.ts` (sinh lại), `DESIGN.md`.
- Tests: `web/tests/nh1_bot_nhua.test.ts` (mới).

## 2026-12-29 — TD5 (web): thanh trên cùng thành viên kính nổi

- Theo Truong ("reimagine cái thanh ở trên cùng", "sang trọng hơn", "có thể bo tròn"), học cách Apple làm thanh điều hướng: nền kính, ít đường kẻ, mục để trần.
- Thanh là một viên bo tròn, thẳng mép cột chữ; liên kết nằm giữa từ 72rem; mục đang mở có nền viên; VI/EN là công tắc trượt; nút biểu tượng tròn; Đăng ký có viền viên.
- Ngoại lệ luật 6 chỉ cho thanh này và trình đơn của nó: `DESIGN.md`, `web/tests/px24_luat_thiet_ke.test.ts`.
- `web/src/app/{globals.css,vat_lieu.css,tokens.css}`.
- Tests: bộ test web sẵn có và các phép đo trình duyệt của CI.

## 2026-12-29 — TD4 (web): dòng quảng bá nêu vấn đề thật, ô theo vai có quầng sáng và chuyển động

- Theo Truong: dòng quảng bá của bốn ô nói đúng nỗi phiền từng người muốn bỏ (thức khuya dậy sớm để đăng ký, xếp chỗ thiếu minh bạch, danh sách giấy, đoán việc đi sinh hoạt).
- Ô tối và ô sáng có quầng màu đất sau máy và bóng dưới máy, ở cả giao diện sáng và đêm. Cuộn tới thì máy xoè ra; bật giảm chuyển động thì máy đứng yên.
- `web/src/components/trang/VaiTro.css`, `web/src/app/tokens.css`, `web/messages/{vi,en}.json`.
- Tests: bộ test web sẵn có và các phép đo trình duyệt của CI.

## 2026-12-29 — TD3 (web): trang đầu tối giản theo ô sản phẩm, có tab Đăng ký

- Theo Truong: trang đầu còn phần mở đầu với một nút và bốn ô lớn theo vai (Học sinh, Nhà trường, Giáo viên, Phụ huynh), mỗi ô có máy xếp quạt hiện màn hình thật (dữ liệu mô phỏng), theo kiểu ô sản phẩm của apple.com/vn.
- Bỏ mục "Lối vào cho từng người", mục đăng ký trường và hai liên kết dưới nút mở đầu.
- Ba phần tự thử chuyển sang trang Chạy thử; thẻ lợi ích chuyển sang trang Cách hoạt động.
- Đầu trang có thêm "Đăng ký"; trang đăng nhập có hai mục Đăng nhập và Đăng ký (cùng biểu mẫu, tài khoản được tạo ở lần xác nhận mã đầu tiên).
- Ảnh màn hình bản tiếng Anh dùng cả dữ liệu mẫu tiếng Anh (tên câu lạc bộ, học sinh, buổi).
- Cuối trang đầu có lời mời "Đã sẵn sàng khám phá?" và nút sang trang Chạy thử. Logo lớn nằm cùng nền với lời mở đầu (bỏ dải nền và đường kẻ riêng); màn rộng thì lời bên trái, logo bên phải (`khung_ke.css`).
- `web/src/components/trang/{VaiTro.tsx,VaiTro.css}` (mới, thay `CachDung.tsx`), `web/src/app/[locale]/{page,demo/page,how-it-works/page,sign-in/page}.tsx`, `web/src/components/TaiKhoanNav.tsx`, `web/src/app/{globals,khung_ke,tokens}.css`, `web/messages/{vi,en}.json`, `web/scripts/{chup-anh-san-pham,anh_du_lieu_en}.mjs`, `web/public/anh-*.png`, `web/scripts/kiem-trang-cong.mjs`.
- Sửa theo phép kiểm trình duyệt: dải thẻ ở trang Cách hoạt động không còn đẩy trang rộng ra (`DaiThe.css`); nhãn hai mục đăng nhập giữ chỗ cho cả hai ngôn ngữ; `kiem-doi-ngon-ngu.mjs` chờ hình cả trường hiện rồi mới so chữ, `do-muot-ngon-ngu.mjs` chỉ tính thứ mới mờ sau các lượt bấm.
- Tests: `web/tests/{px9_trang_chu,px5_mo_phong,bt1_chu_de,vl2_khung_ke}.test.ts` khoá bố cục mới thay bố cục cũ.

## 2026-12-29 — TD2 (web): trang đầu nói ClubMatch là gì và cách dùng, có ảnh sản phẩm

- Theo phản hồi của một người dùng thật: câu mở đầu nói rõ ClubMatch làm gì, thêm liên kết "Xem cách dùng".
- Mục mới "Dùng ClubMatch qua bốn bước" theo kiểu ô sản phẩm: mỗi ô một lợi thế, một câu cách dùng và ảnh chụp màn hình thật (dữ liệu mô phỏng) trong khung điện thoại hoặc máy tính vẽ sẵn. Ảnh đổi theo VI / EN.
- Thẻ câu lạc bộ trong phiếu đăng ký: "30 chỗ, Đông" dùng dấu phẩy thay dấu chấm giữa.
- `web/src/components/trang/CachDung.tsx` (mới), `web/scripts/chup-anh-san-pham.mjs` (mới, chụp lại ảnh), `web/public/anh-*.png` (mới), `web/src/app/[locale]/page.tsx`, `globals.css`, `web/messages/{vi,en}.json`, `web/src/components/dang_ky/DangKyForm.tsx`, `web/scripts/soi/d_hs.render.ts`.
- Tests: bộ test web sẵn có và các phép đo trình duyệt của CI.

## 2026-12-29 — TD1 (web): tên học sinh mẫu đổi theo ngôn ngữ

- Bản tiếng Anh của trang đầu, trang Cách hoạt động và trang Demo dùng tên tiếng Anh: Alex, Ben, Chloe, Daniel, Emma, Finn, Grace, Henry (tiếp Isla, Jack, Kate, Leo, Mia, Noah). Bản tiếng Việt giữ nguyên. Dữ liệu mẫu của kiosk và kết quả xếp không đổi.
- `web/src/lib/demo/ten.ts` (mới), `web/src/components/trang/{demo_chung,ThayCoDemo,ClbDemo,SoSanhDemo,HocSinhDemo}.tsx`, `web/src/components/demo/DemoClient.tsx`, `web/messages/en.json`.
- Tests: `web/tests/px5_mo_phong.test.ts`.

## 2026-12-29 — SK1 (web): khung chờ trùng với nội dung sắp hiện

- Khung chờ của 63 trang trong cổng nay rút từ chính trang thật: cùng thẻ, cùng lớp CSS, chữ thay bằng vạch dài tương đương. Trước đây 63 trang dùng chung 8 hình vẽ tay.
- Nội dung về thì tên trang, thanh mục, đường về và thanh nút đứng yên, chỉ phần dữ liệu hiện dần, không trượt.
- Trang kết quả giữ một hình cho mọi kết quả, không hé lộ em có chỗ hay chưa.
- Trang So sánh học kỳ: hết tràn ngang khi chữ 150 % trở lên trên điện thoại; tên chỉ số trong biểu đồ đổi ngay khi bấm VI / EN.
- CI đo từng khung chờ cạnh trang thật ở 360 và 1280 px.
- `web/src/lib/giao_dien/{hinh_khung,hinh_trang}.ts` (mới), `web/src/components/trang/{KhungChoTrang (mới),KhungCho,DangTai}.tsx`, `KhungCho.css`, `web/src/app/{motion,globals}.css`, trang `a/[org]/so-sanh`, `components/so_sanh/BieuDoCot.tsx`, `web/scripts/{rut-khung-cho,so-khung-cho}.mjs` (mới), `web/scripts/soi/*`, `.github/workflows/web.yml`, `DESIGN.md` mục 8 (L18).
- Tests: `web/tests/sk1_khung_cho_dong_bo.test.ts` (mới).

## 2026-12-29 — LB5 (web): liên kết đã có hình thì bỏ gạch chân, trang đầu quản trị kín chỗ hơn

- Hàng liên kết và liên kết câu lạc bộ của giáo viên đã có hình đứng trước thì không gạch chân nữa. Rê chuột hoặc đi bằng bàn phím thì gạch chân hiện lại. Liên kết không có hình giữ gạch chân.
- "Đổi chỗ bằng tay" đổi tên thành "Đổi chỗ thủ công" ở mọi nơi.
- Trang đầu quản trị trên màn rộng: nhóm Tài liệu trải hai cột, không còn khoảng trống bên phải.
- Trong các cổng, câu chú thích đi hết bề ngang khung, tiêu đề không còn chia đều dòng, nên không xuống dòng giữa chừng.
- Dòng thông báo: câu chính in đậm, có biểu tượng đứng trước và viền đậm.
- `web/src/app/globals.css`, `web/src/components/hoc_ky/ThongBao.tsx`, `web/src/lib/giao_dien/hinh_di.ts`, `web/messages/{vi,en}.json`, `DESIGN.md` mục 8 điều 15, 16, 17.
- Tests: `web/tests/lb5_dong_chu.test.ts` (mới), `web/tests/gg2_nut_mau.test.ts` theo quyết định mới của Truong.

## 2026-12-29 — LB4 sửa (web): trả lại viền cho ô ở trang Điểm danh của quản trị

- Ô chọn câu lạc bộ và ô ngày mất viền từ bản LB4 trước; nay có viền và thẳng hàng với nút như các biểu mẫu khác. Ô ngày rộng hơn một chút để không cắt mất năm.
- `web/src/app/globals.css`, `docs/ke_hoach/TIEN_DO.md`.
- Tests: `web/tests/lb4_toi_da_bon_lan_bam.test.ts`.

## 2026-12-29 — LB4 (web): từ trang đầu tới mọi việc tối đa 4 lần bấm

- Trước: 34 trong 138 việc cần 5 đến 7 lần bấm, và phiếu đăng ký cần 2n+1 lần cho n buổi (5 buổi là 11 lần). Nay: 161 việc đếm được đều từ 1 đến 4 lần.
- Phiếu đăng ký còn ba bước cho mọi số buổi: chọn, xếp thứ tự, xem lại rồi nộp. Buổi còn thiếu được gọi tên. Dữ liệu gửi đi không đổi.
- Quản trị: sau khi công bố, trang đầu có sẵn liên kết tới mọi việc của học kỳ đang chạy; trước đó có liên kết Lịch.
- Đổi chỗ bằng tay: một biểu mẫu cho mọi buổi. Điểm danh: chọn câu lạc bộ và ngày rồi mở thẳng buổi đó.
- Ô đổi ngày, ghi chú bàn giao, nhập điểm và nhập ngân hàng câu hỏi không còn nằm trong hàng gấp. Danh sách thử thách có liên kết thẳng tới kết quả và hàng đợi chấm.
- `web/src/components/{dang_ky/DangKyForm,hoc_ky/LoiVaoHocKy (mới),diem_danh/DiemDanhClbView,ho_so/HoSoClbView}.tsx`, các trang `a/[org]`, `phan-bo`, `doi-cho`, `diem-danh`, `s/[org]/ban-can-su`, `t/[org]/thu-thach`, `web/src/app/globals.css`, `web/messages/{vi,en}.json`, `web/scripts/kiem-lan-bam.mjs` (mới, chạy trong CI), `web/scripts/kiem-trang-cong.mjs`, `DESIGN.md` mục 8 điều 18, `docs/ke_hoach/ux/LB4_LUONG_BAM.md`.
- Tests: `web/tests/lb4_toi_da_bon_lan_bam.test.ts` (mới); `av1l_dau_vao`, `gg1_b`, `gg1_c`, `gg1_d` theo hình dạng biểu mẫu mới.

## 2026-12-29 — MN3 (web): mở chi tiết thì chỉ còn hộp để đọc, chữ bấm được dễ bấm hơn

- Mở chi tiết câu lạc bộ: trang phía sau tối và mờ đi, không cuộn. Máy giảm trong suốt hoặc không làm mờ được thì nền tối hơn.
- Trong hộp chi tiết, loại câu lạc bộ và tên từng dữ kiện (Chủ đề, Số chỗ...) in đậm.
- Vùng bấm của chữ bấm được, đường về và liên kết trong hàng rộng hơn chữ 8px mỗi bên. Riêng "Chi tiết": từ 55 lên 79px ở trang xem trước, lên 127px ở trang đăng ký. Không gì trên trang đổi chỗ.
- `web/src/app/{ui,globals,tokens,vat_lieu}.css`, `DESIGN.md` mục 5.
- Tests: `web/tests/mn3_de_bam.test.ts` (mới).

## 2026-12-29 — MN1, MN2 (web): hộp chi tiết mở ra từ nút đã bấm, khối ở góc thẻ trễ theo tay vuốt

- MN1: hộp chi tiết câu lạc bộ trước đây bật ra tức thì; nay lớn lên từ đúng nút "Chi tiết" đã bấm (250 ms) và lùi về đó khi đóng (150 ms). Đóng giữa chừng không giật.
- MN2: ở dải thẻ lợi ích trang chủ, khối hình ở góc đi trễ sau thẻ khi vuốt; thẻ nằm trọn trong dải thì khối ở đúng chỗ, chữ không dời.
- Máy đặt giảm chuyển động: cả hai đều không chạy.
- `web/src/lib/giao_dien/mo_tu_nut.ts` (mới), `web/src/components/dang_ky/ChiTietClb.tsx`, `web/src/app/motion.css`, `web/src/components/trang/KhoiHinh.css`, `DESIGN.md` mục 5, 8.
- Tests: `web/tests/mn1_mo_tu_nut.test.ts`, `web/tests/mn2_khoi_tre.test.ts` (mới).

## 2026-12-28 — HD1 (web): hộp dữ kiện và thời gian còn lại tới hạn

- Tình hình câu lạc bộ, hồ sơ câu lạc bộ và đơn đăng ký trường: dữ kiện nằm trong hộp nền nhạt, mỗi ô một nhãn và một giá trị, thông tin cùng loại một cụm. Màn rộng của hai trang câu lạc bộ thành bốn cột thẳng nhau.
- Trang đăng ký của học sinh: đồng hồ tới hạn gồm ba ô ngày, giờ, phút rộng bằng nhau, luôn hai chữ số. Theo giờ máy chủ, đổi đúng lúc sang phút mới; chỉ chữ số vừa đổi trượt xuống, máy đặt giảm chuyển động thì không trượt.
- Hộp dữ kiện và đồng hồ có viền đậm và bóng nhẹ.
- Phiếu chưa nộp, thay đổi chưa nộp, email chưa xác minh và thử thách quá hạn nằm trong khung đỏ riêng, có dấu chấm than. Đã nộp và đã xác minh có dấu tích, nền xanh.
- Đơn đăng ký trường: ô đường dẫn và ô lý do từ chối có nhãn và viền thấy được.
- `web/src/components/ui/{HopDuKien,TrangThai}.tsx` (mới), `web/src/lib/giao_dien/hinh_di.ts`, `web/src/components/viec_can_lam/ViecCanLam.tsx`, `web/src/components/dang_ky/{DemNguoc (mới),DangKyForm}.tsx`, `web/src/components/ho_so/{HangClb,HoSoClbView}.tsx`, `web/src/components/truong/DonDangKyPa.tsx`, `web/src/lib/hoc_ky/phieu_dang_ky.ts`, `web/src/app/{globals,ui,tokens}.css`, `web/messages/{vi,en}.json`, trang tình hình câu lạc bộ và trang học sinh, `DESIGN.md` mục 2, 3, 4, 6 và 8.
- Tests: `web/tests/hd1_hop_du_kien.test.ts`, `web/tests/hd1_dong_ho.test.ts` (mới); `bt9_thay_doi_chua_gui`, `sl1_sau_dang_nhap` thêm giờ máy chủ vào dữ liệu mẫu.

## 2026-12-28 — CHU1 đợt 3 (web): chữ phóng tới 200 % vẫn vừa khung

- Ở màn 360px, chữ 100, 130, 150 và 200 %: 375 trang (hai thứ tiếng, cả khi mọi hàng gấp đang mở) không tràn ngang, không ngắt giữa từ ngắn, chữ không trào khỏi nút hay khỏi hình. Trước đó 20 trang tràn ở 150 % và 117 trang ở 200 %.
- Tiêu đề và lề phóng tới mức bề ngang màn hình cho phép; bảng, thẻ và danh sách hai cột tự về một cột khi hết chỗ. 347 trang trong cổng giữ nguyên bố cục ở cỡ chữ thường.
- Sửa lỗi có sẵn: dấu phẩy đứng đầu dòng ở trang lớp, trang phụ huynh và hai trang thông báo; ô chọn dài hiện dấu ba chấm; hình ở bản chạy thử tiếng Anh cắt chữ "seats" ở cỡ chữ thường.
- `web/src/app/{globals,ui}.css`, `web/src/components/trang/{MoPhong,KhungCho}.css`, `web/src/components/demo/DemoClient.tsx`, `web/src/components/bien_ban/{BaoCaoView,BienBanView}.tsx`, bốn trang có dấu phẩy, `web/scripts/kiem-phong-chu.mjs`, `.github/workflows/web.yml`, `DESIGN.md` mục 3, `docs/ke_hoach/web/CHU1_TYPOGRAPHY_APPLE_HIG.md` mục 10.
- Tests: `web/tests/chu1_phong_chu.test.ts`.

## 2026-12-28 — VL4 (web): các phần trang chủ phân nhau bằng màu nền, bỏ đường kẻ

- Bỏ đường kẻ ngang giữa các phần và hai đường khung dọc; cứ cách một phần là một dải màu đất nhạt chạy hết bề rộng. Dải họa tiết thẳng mép với chữ. Đường kẻ giữa các dòng "Lối vào cho từng người" giữ nguyên.
- `web/src/app/{globals,khung_ke,tokens}.css`, `DESIGN.md` mục 5.
- Tests: `web/tests/{vl2_khung_ke,vl1_vat_lieu}.test.ts`.

## 2026-12-28 — VL3 (web): lợi ích ở trang chủ thành dải thẻ trượt, bỏ ô "Xếp cả trường trong một lần"

- Sáu ô trắng thành sáu thẻ trượt ngang: vuốt, bàn phím hoặc hai mũi tên không khung nằm giữa, dưới dải thẻ (máy cảm ứng chỉ vuốt, không có mũi tên); bên nào còn thẻ thì mép bên đó mờ; dải họa tiết ở chế độ tối dùng một nền và hai màu hình (`KhoiHinh.css`); không tự chạy. Thẻ "Kết quả nào cũng có lý do" dùng câu giải thích của Truong thay cho bảng kết quả mẫu. Ô lớn bị bỏ theo yêu cầu của Truong; phần thử xếp cả trường ở cuối trang giữ nguyên.
- `web/src/components/trang/{DaiThe,LoiIch,LuoiCham}.tsx`, `web/src/components/trang/{DaiThe,ChamNay,KhoiHinh,MoDau}.css`, `web/src/app/{globals,khung_ke,vat_lieu}.css`, `web/messages/{vi,en}.json`, `DESIGN.md` mục 1, 2, 5.
- Tests: `web/tests/vl3_dai_the.test.ts`; `px9_trang_chu.test.ts`, `chu1_nhip_chu.test.ts` bỏ các dòng canh ô đã bỏ; `px9`, `px19_cham_nay.test.ts` theo lời và khối hình mới của thẻ đầu.

## 2026-12-28 — VL2 (web): trang chủ theo bố cục của trang mẫu Truong gửi (dub.co)

- Lời mở đầu căn giữa, lưới kẻ mảnh hai bên, logo mở ra nằm trên sân khấu màu nhạt; hai đường khung chạy dọc trang trên màn hình rộng. Nền ấm, nút màu đất và lời chữ giữ nguyên.
- `web/src/app/{khung_ke,tokens,globals}.css`, `web/src/app/[locale]/page.tsx`, `DESIGN.md` mục 1, 5.
- Tests: `web/tests/vl2_khung_ke.test.ts`.

## 2026-12-28 — BT9 (web, sửa lỗi): tiêu đề trang đăng ký không còn nhảy khi đổi thứ tự sau khi nộp

- Câu ẩn giữ chỗ có cùng độ đậm với câu hiện nên xuống dòng như nhau. Trước đây ở điện thoại, tuỳ ngày giờ nộp, tiêu đề nhảy 26px và CI trượt lúc có lúc không.
- `web/src/components/dang_ky/DangKyForm.tsx`, `web/src/app/globals.css`.
- Tests: `web/tests/bt9_giu_cho_phieu.test.ts`.

## 2026-12-28 — VL1 (web): vật liệu mờ kiểu Apple và màu ấm cho trang công khai

- Thanh đầu trang, trình đơn, bảng cookie và thanh nút dính đáy dùng vật liệu mờ; ở đầu trang thanh hoà vào nền, cuộn xuống thì vật liệu hiện. Nội dung không dùng. Máy giảm trong suốt, tăng tương phản hoặc trình duyệt cũ giữ nền đặc.
- Trang công khai: tấm nền, nút phụ và đường kẻ pha cùng sắc ấm với nền trang (trước đây xám ngả xanh; ban đêm tấm gần như không thấy). Ô lợi ích ở trang chủ là mặt sáng không viền, bỏ hộp trong hộp.
- DESIGN.md mục 2, 4, 6: luật "không kính mờ" đổi thành "chỉ ở lớp điều khiển nổi" theo yêu cầu của Truong.
- `web/src/app/{vat_lieu,tokens,globals}.css`, `DESIGN.md`.
- Tests: `web/tests/vl1_vat_lieu.test.ts`.

## 2026-12-28 — CHU1 đợt 2 (web): chữ phóng 130 % không còn làm trang tràn ngang

- Ở màn 360px, chữ 130 %: 375 trang (trang công khai và trang trong cổng, hai thứ tiếng) đều vừa khung, cả khi mọi hàng gấp đang mở. Đầu trang hết chỗ thì tên web nhường, còn logo; nút Đăng nhập và menu luôn nằm trong màn hình.
- Sửa lỗi có sẵn: báo "đã nộp" chữ đậm hơn dòng giữ chỗ của nó, nên có giờ trong ngày nội dung nhảy một dòng (lỗi làm CI của `main` đỏ).
- CI đo tràn ngang ở 130 % trên mỗi PR đổi web. Cỡ chữ thường giữ nguyên bố cục.
- `web/src/app/globals.css`, `web/scripts/kiem-phong-chu.mjs` (mới), `.github/workflows/web.yml`, `DESIGN.md` mục 3, `docs/ke_hoach/web/CHU1_TYPOGRAPHY_APPLE_HIG.md` mục 9.
- Tests: `web/tests/chu1_phong_chu.test.ts`.

## 2026-12-28 — CHU2 (web): kiểu chữ theo mục đích của trang

- Trang để đọc (cách hoạt động, hỏi đáp, dành cho trường, dành cho học sinh, an toàn, nghiên cứu, quyền riêng tư, điều khoản): từ 768px trở lên chữ 17px, giãn dòng 1.7; điện thoại giữ 16px. Câu trả lời và phần giải thích dùng màu mực chính.
- Bảng: giãn dòng 1.4, thấp hơn khoảng 8 đến 10 %. Trang thao tác giữ nguyên. Vẫn một họ chữ.
- `web/src/app/{tokens,globals}.css`, `web/src/components/ProsePage.tsx`, `web/src/components/trang/TrangGioiThieu.tsx`, `web/src/app/[locale]/{how-it-works,faq,research}/page.tsx`, `DESIGN.md` mục 3.
- Tests: `web/tests/chu2_chu_theo_muc_dich.test.ts`.

## 2026-12-28 — CHU1 đợt 1 (web): nhịp chữ theo báo cáo typography

- Đoạn văn hẹp lại (`--measure` 68ch thành 54ch, khoảng 73 ký tự). Tiêu đề lớn dùng chung giãn dòng 1.25 và giãn chữ -0.02em để dấu tiếng Việt hai dòng không chạm nhau. Tên trong danh sách giãn dòng 1.3. Chữ nhấn đậm 600, đầu bảng 500.
- Khi phóng chữ, chữ dài xuống dòng và ô nhập co theo khung. Khoảng cách ở đầu trang chủ nhỏ lại để nút chính nằm trên thanh cookie ở 360 x 640.
- Công cụ soi trang tìm lớp phông trong mọi tệp CSS, thiếu thì báo lỗi (trước đây âm thầm dùng phông dự phòng).
- `web/src/app/{tokens,globals}.css`, `web/src/components/trang/KhungCho.css`, `web/scripts/soi/khung.ts`, `DESIGN.md` mục 3, `docs/ke_hoach/web/CHU1_TYPOGRAPHY_APPLE_HIG.md` mục 8.
- Tests: `web/tests/chu1_nhip_chu.test.ts` (mới), `web/tests/pc1_phan_cap.test.ts` (một dòng, Truong duyệt).

## 2026-12-28 — QM6 (web): trang đăng ký gọi dữ liệu 15 lần thay vì 18

- Phiếu đọc kèm thứ tự và huy chương, câu lạc bộ đọc kèm khung giờ thử thách (quan hệ lồng của Data API, RLS vẫn áp trên từng bảng); mã thành viên lấy từ lần đọc khi đăng nhập. Không đổi CSDL, không đổi giao diện.
- Đo trên máy cục bộ (mô phỏng): không thấy nhanh hơn rõ ở 200 người ảo.
- `web/src/lib/dang_ky/du_lieu.ts`, `web/src/lib/auth/{session,portal}.ts`, `web/src/app/[locale]/s/[org]/page.tsx`, `web/scripts/cong/may_gia.mjs`.
- Tests: `web/tests/gl6_doc_trang.test.ts`, `web/tests/the_clb.test.ts`.

## 2026-12-28 — QM1 (web, đo tải): thử quá sức bằng Locust trên máy cục bộ

- Kịch bản Locust tăng dần số người, từ chối chạy với địa chỉ ngoài máy cục bộ; không đổi mã sản phẩm. Kết quả: `docs/ke_hoach/web/QM1_MO_RONG.md` mục 10.
- `web/scripts/tai/{locustfile.py,do_locust.mjs,requirements-locust.txt}`.

## 2026-12-28 — QM5 (web): thu nhỏ ảnh trên máy học sinh

- Ảnh bài nộp JPEG, WebP có cạnh dài trên 2560 điểm được thu nhỏ ngay trên máy trước khi tải lên. PNG, HEIC, video giữ nguyên; máy không xử lý được thì gửi bản gốc. Giới hạn 30 MB của tệp chọn giữ nguyên.
- Trình duyệt giữ `hat.png` 7 ngày như biểu tượng ứng dụng.
- `web/src/lib/lam_bai/thu_nho_anh.ts`, `web/src/components/lam_bai/LamBai.tsx`, `web/next.config.ts`.
- Tests: `web/tests/qm5_thu_nho_anh.test.ts`.

## 2026-12-28 — QM1-a (web, đo tải): kịch bản bộ đếm chỗ

- Thêm kịch bản đo bộ đếm chỗ 50, 200, 800 học sinh mô phỏng trên máy cục bộ; không đổi mã sản phẩm.
- Kết quả và quyết định chưa làm cache máy chủ: `docs/ke_hoach/web/QM1_MO_RONG.md` mục 8.
- `web/scripts/tai/do_bo_dem.mjs`, `web/scripts/tai/chay.sh`.

## 2026-12-28 — QM1-c (web): bớt lời gọi lặp

- Trong một lượt dựng trang, phiên, người đang đăng nhập và trường chỉ đọc một lần (React `cache`, không dùng chung giữa các yêu cầu). Khung và trang của cổng học sinh trước đây mỗi bên hỏi trường một lần.
- Trình duyệt giữ `logo.svg` 7 ngày như biểu tượng ứng dụng.
- Bộ đếm chỗ của học sinh hỏi mỗi 30 giây thay vì 15: giảm khoảng một nửa số lần hỏi, số chỗ trên màn hình có thể cũ hơn.
- `web/src/lib/auth/{phien,session}.ts`, `web/src/lib/hoc_ky/{du_lieu,phieu_dang_ky}.ts`, `web/next.config.ts`.
- Tests: `web/tests/qm1c_cache.test.ts`.

## 2026-12-28 — QM4 (web, CSDL): các bảng lớn không còn kiểm quyền trên từng dòng

- Policy đọc của `answer`, `attempt`, `score`, `attendance_mark`, `attendance_session`, `allocation_result`, `round2_preference`, `placement_change`, `seat_offer`, `appeal`, `audit_log` tính quyền một lần mỗi câu lệnh. Ai đọc được gì giữ nguyên.
- Đo trên Postgres 16 cục bộ, dữ liệu **mô phỏng** (800 học sinh, 21 000 dòng điểm danh): học sinh đọc điểm danh cả học kỳ 3,5 s còn 6 ms; quản trị đọc điểm thử thách 309 ms còn 7 ms. Số dòng trả về không đổi.
- Migration `web/neon/migrations/20261231140000_qm4_rls_mot_lan.sql` (chưa chạy trên Neon chính).
- Tests: `tests/test_qm4_rls_tuong_duong.py`.

## 2026-12-28 — QM3 (web): trang quản trị tải ít hơn, ghi lại lời gọi chậm

- Trang học kỳ của quản trị đếm học sinh trên máy chủ và chỉ đọc mã của em thuộc nhóm dự trữ, thay vì tải cả trường (800 em mô phỏng: 68 kB mỗi lần mở). Data API không trả số đếm thì đọc như cũ.
- Lời gọi Data API từ 500 ms được ghi vào nhật ký máy chủ: chỉ tên bảng hay hàm và thời gian.
- `web/src/lib/db/rest.ts`, `web/src/lib/hoc_ky/du_lieu.ts`, `web/scripts/soi/gia.ts`.
- Tests: `web/tests/qm3_doc_gon.test.ts`.

## 2026-12-28 — QM2 (web, CSDL): đường đọc của học sinh nhanh hơn

- Đếm chỗ dùng hàm `dem_cho` (kiểm quyền một lần rồi đếm gộp), một lời gọi Data API thay cho hai. Chưa chạy migration thì web đọc như cũ.
- Policy đọc câu lạc bộ tính quyền một lần mỗi câu lệnh. Ai đọc được gì giữ nguyên.
- Đo trên Postgres cục bộ, dữ liệu **mô phỏng** (800 học sinh, 700 phiếu, 8 kết nối): danh sách câu lạc bộ 35 ms còn 3 ms; đếm chỗ 71 ms còn 5,7 ms.
- Migration `web/neon/migrations/20261231130000_qm2_doc_nhanh.sql` (chưa chạy trên Neon chính), `web/src/lib/dang_ky/du_lieu.ts`.
- Tests: `tests/test_qm2_doc_nhanh.py`, `web/tests/gl6_doc_trang.test.ts`.
- Nghiên cứu: `docs/ke_hoach/web/QM2_TOI_UU_CSDL.md`.

## 2026-12-27 — BT17 (web): chủ đề câu lạc bộ thành thẻ, mỗi câu lạc bộ một thẻ

- Trang học kỳ của quản trị: bỏ hàng gập, mỗi câu lạc bộ là một thẻ nổi trên nền trang, hình đứng cùng tên, ô chọn nằm dưới.
- Bỏ câu giải thích phía trên danh sách và dòng «gợi ý theo tên» ở trang giáo viên; thay bằng chữ «Chưa lưu» ở thẻ nào đang hiện khác bản đã lưu.
- Ai được chọn chủ đề không đổi: quản trị trường và giáo viên phụ trách. Không migration.
- `web/src/components/xem_truoc/ChonChuDe.tsx`, `web/src/app/[locale]/a/[org]/hoc-ky/[term]/page.tsx`, `web/src/app/[locale]/t/[org]/page.tsx`, `web/src/app/globals.css`, `web/messages/{vi,en}.json`.
- Tests: `web/tests/bt17_the_chu_de.test.ts`, `web/tests/gg1_a.test.ts`.
## 2026-12-27 — BT18 (web): bớt chữ giải thích ở trang quản trị

- Bỏ bảy câu chỉ giải thích trang hay cách hệ thống chạy: gợi ý chỉ tiêu, lịch sinh hoạt, xếp thử, tiến độ nộp phiếu, so sánh học kỳ, giải thích bốc thăm ở trang công bằng, danh sách học sinh.
- Giữ mọi câu nói hệ quả, hạn, cách nhập, riêng tư và chỗ trống. Trang nhật ký chưa đụng vì PR 266 đang viết lại.
- Hộp báo thiếu cấu hình ở trang Thành viên nói bằng lời cho nhà trường, không còn nêu tên biến máy chủ; mép trên hộp bằng mép trên thẻ chính (`web/tests/bt18_hop_bao_cho_nha_truong.test.ts`).
- `web/src/app/[locale]/a/[org]/…`, `web/messages/{vi,en}.json`. Không migration.
- Tests: `web/tests/gg1_b.test.ts`.
## 2026-12-27 — BT16 (web): sửa các chỗ còn sai luật mới L21, L22, L25

- Trang chủ, điện thoại: tên cột trong bảng so sánh cả trường rút câu tiếng Anh còn «Fastest wins», hết dòng trống ở trang tiếng Việt; bảng kiểm chờ phần mô phỏng nạp xong rồi mới đo (`web/scripts/kiem-trang-cong.mjs`).
- Ô gập trong ô gập (L25): phân tích câu hỏi của thử thách nay là một phần luôn mở; trả chỗ trong danh sách chờ không gập riêng; danh sách học sinh đổi chỗ trong gợi ý chỉ tiêu là ô gập đứng riêng.
- Chỗ trống (L21): thêm câu nói cái gì sẽ hiện ở đây hoặc ai làm bước tiếp, ở điểm danh, thông báo câu lạc bộ, chấm bài, kết quả, lớp chủ nhiệm, so sánh học kỳ, sự kiện, lịch, phụ huynh, tình hình câu lạc bộ.
- Nút tắt (L22): «Xem trước» khi nhập danh sách luôn bấm được và nói còn thiếu gì; nút gửi thông báo ghi lý do khi câu lạc bộ chưa có học sinh.
- Chưa sửa: trang nhật ký (PR 266 đang viết lại). Không migration.
- Tests: `web/tests/bt16_luat_moi.test.ts`.

## 2026-12-27 — BT15 (tài liệu): cách kiểm từng luật, kịch bản thử với người thật

- DESIGN.md có bảng «How each law is checked»: 64 luật, mỗi luật ghi test giữ nó (đủ hoặc một phần) hoặc ghi là lời khuyên. Hôm nay: 2 đủ, 29 một phần, 33 lời khuyên.
- `docs/ke_hoach/THU_NGHIEM_NGUOI_DUNG.md`: bản nháp kịch bản thử cho 5 học sinh, 3 giáo viên và phiếu đồng ý; nhà trường duyệt trước khi dùng. Chưa thử với ai.
- Không đổi mã của trang, không migration.
- Tests: `web/tests/bt15_cach_kiem_luat.test.ts`.

## 2026-12-27 — BT14 (web): chữ số rộng bằng nhau

- Be Vietnam Pro không có chữ số đều bề rộng. Mười chữ số ở bảng, bộ đếm, số ghế, hạng và giờ nay lấy từ phông có sẵn trên máy (Arial, Helvetica, Roboto, Liberation Sans); chữ cái giữ nguyên, không tải thêm tệp nào.
- Máy không có phông nào trong số đó thì chữ số như trước. Chưa thử trên điện thoại thật.
- `web/src/app/globals.css`, `DESIGN.md` mục 7 luật 7. Không migration.
- Tests: `web/tests/bt14_so_deu.test.ts`, `web/scripts/kiem-trang-cong.mjs` đo «111» và «444» bằng Chromium.
## 2026-12-27 — BT13 (web): nút nói vì sao, danh sách trống có bước tiếp, một tầng gập

- Nút lưu câu trả lời và nút Vào (mã cá nhân) luôn bấm được; bấm khi còn thiếu thì nói thiếu gì (L21).
- Trang danh sách và trang phiếu khi trống nói bao giờ sẽ có.
- Trang học kỳ: không còn mục gập nằm trong mục gập (L25); nhóm dự trữ thành một mục có tiêu đề.
- `web/src/components/{lam_bai/LamBai,vao/VaoForm}.tsx`, `web/src/app/[locale]/a/[org]/hoc-ky/[term]/page.tsx`, `web/messages/{vi,en}.json`. Không migration.
- Tests: `web/tests/bt13_nut_noi_vi_sao.test.ts`, `web/tests/bt13_mot_tang_gap.test.ts`.
## 2026-12-27 — BT12 (web): phiếu đăng ký

- Đầu mỗi bước ghi «Bước {b} trên {tong}», tính cả bước xem lại (L23); buổi chưa có câu lạc bộ nói khi nào danh sách hiện (L21).
- Trên điện thoại: tên trang nhỏ hơn, tiêu đề bước ẩn (còn cho trình đọc màn hình), dòng «đã lưu nháp» xuống dưới danh sách, lời nhắc ngắn hơn: tên và nút Chọn của câu lạc bộ đầu tiên thấy được ở 360 × 640. Cả thẻ chưa vừa.
- Lời giải thích xếp thật mới (đổi câu Truong đã duyệt ngày 24/12, chờ duyệt lại), đối chiếu với động cơ: huy chương, điểm thi và số bốc thăm quyết định ưu tiên; thứ tự chỉ quyết định nhận câu lạc bộ nào trong số nhận được.
- Số người đang chọn giữ nguyên, thêm lời dặn chọn theo sở thích thật.
- Đã nộp thì có nút In hoặc lưu phiếu (tên, học kỳ, lúc nộp, danh sách).
- `web/src/components/dang_ky/DangKyForm.tsx`, `web/src/app/[locale]/s/[org]/page.tsx`, `web/src/app/globals.css`, `web/messages/{vi,en}.json`. Không migration.
- Tests: `web/tests/goi_y_dang_ky.test.ts`, `web/tests/bt9_thay_doi_chua_gui.test.ts`, `web/scripts/kiem-trang-cong.mjs`.
## 2026-12-27 — BT11 (web): trang công khai gọn hơn

- Chạy thử: nút Bước tiếp theo và sân khấu đứng trước, chọn tình huống đứng sau (màn rộng: cột phải).
- Trang chủ, cách hoạt động, hỏi đáp, cho học sinh, dữ liệu và bảo mật: rút câu tiếng Anh để trang tiếng Việt hết dòng trống. Quyền riêng tư và trang nghiên cứu giữ nguyên.
- Hộp xác minh Cloudflare theo ngôn ngữ và nền sáng / đêm của trang.
- Thay hai câu mơ hồ ở trang chủ (đổi câu Truong đã chọn ở PX18).
- Chưa làm: chỉ hiện hộp xác minh khi cần bấm, vì chỗ 65 px sẽ để trống hoặc nút phải nhảy.
- `web/src/components/demo/DemoClient.tsx`, `web/src/components/TurnstileWidget.tsx`, `web/src/lib/auth/turnstile_widget.ts`, `web/src/app/globals.css`, `web/messages/{vi,en}.json`. Không migration.
- Tests: `web/tests/auth/turnstile_widget.test.ts`, `web/tests/px9_trang_chu.test.ts`, `web/scripts/kiem-trang-cong.mjs` (đo dòng trống VI, nút của bản chạy thử).
## 2026-12-27 — NK1 (web): nhật ký thao tác bằng lời thường
- Trang gọi là «biểu tượng» thay cho «chủ đề»: đầu mục, dòng đếm, nút lưu, nhãn, câu báo đã lưu và nhật ký (VI, EN).
- Tên câu lạc bộ được cả bề ngang còn lại của thẻ, hình ngang dòng đầu; chữ Chưa lưu chuyển xuống dưới ô chọn.

- Trang Nhật ký hiện tên người, câu lạc bộ, học kỳ thay cho mã; vai trò, trạng thái, giai đoạn thành chữ (VI và EN); giờ ISO thành giờ Việt Nam. Dòng tiêu đề nói rõ việc gì, với ai («Thêm thành viên: …»).
- Ẩn cột nội bộ (mã dòng, mã trường, mã băm), cột trống và giờ trùng với giờ của chính mục đó.
- Chỉ đổi cách hiện: dòng đã lưu trong `audit_log` và chuỗi băm không đổi. Không migration. Tên được đọc bằng đúng quyền của quản trị đang xem (RLS).
- `web/src/lib/nhat_ky/de_doc.ts`, `web/src/components/nhat_ky/NhatKyBang.tsx`, `web/src/app/[locale]/a/[org]/nhat-ky/page.tsx`, `web/messages/{vi,en}.json`.
- Tests: `web/tests/nhat_ky.test.ts`.

## 2026-12-27 — BT6 (web): cổng quản trị dùng được hai bên trống trên màn rộng

- Khung quản trị (đầu trang, thanh bên, nội dung, chân trang) rộng tối đa 90rem thay vì 72rem; thanh bên 14rem, cột phụ 18rem, khoảng cách giữa thanh bên, cột chính và cột phụ rộng hơn.
- Trang một tấm (nhật ký, thành viên…) giữ tối đa 64rem, đứng sát trái để mép trái không đổi giữa các trang.
- Địa chỉ email dài ở cột phụ xuống dòng, không còn tràn ra ngoài cột.
- Chỉ CSS; khung rộng không đổi gì ở màn dưới 72rem và ngoài cổng quản trị. Không migration.
- `web/src/app/globals.css`.

## 2026-12-27 — BT10 (web): học sinh có nút vào bằng mã

- Logo lớn mở ra đúng một lần: trên điện thoại, đổi VI / EN không còn làm nhãn câu lạc bộ co lại rồi bật ra lần nữa.
- Phần mở đầu: Đăng nhập (nút chính), Vào bằng mã cá nhân (nút phụ), chạy thử thành liên kết. Đăng ký trường ở mục riêng bên dưới, dự án nghiên cứu ở chân trang.
- Đổi một lựa chọn trước của Truong: trang chủ nói với nhà trường trước (PX11). Hiệu ứng mờ dần khi cuộn giữ nguyên.
- `web/src/app/[locale]/page.tsx`, `web/src/components/trang/{MoDau.css,TheoChuot.tsx}`, `web/messages/{vi,en}.json`, `DESIGN.md`. Không migration.
- Tests: `web/tests/px20_mo_dau.test.ts`, `web/tests/px9_trang_chu.test.ts`, `web/scripts/kiem-trang-cong.mjs`.

## 2026-12-27 — BT9 (web): không mất thay đổi sau khi nộp phiếu

- Lỗi: đã nộp rồi đổi thứ tự thì không được gửi, nhưng đầu trang vẫn báo «Phiếu đã nộp», đóng trang cũng không hỏi.
- Dựng trên SV1 (PR 268), thay lời nhắc và lời hỏi khi đóng trang của SV1 ở phiếu này để chỉ còn một: câu của SV1, cách nhận thay đổi của BT9 (đổi rồi đổi lại như cũ thì thôi nhắc).
- Nay: thôi báo đã nộp, nói «Thay đổi chưa được nộp», có nút Nộp lại ở mọi bước, và hỏi lại trước khi rời trang (kể cả bản nháp chưa kịp lưu). Phiếu đã nộp không tự bị ghi đè.
- Giới hạn: Safari trên iPhone không hỏi khi đóng thẻ; nút Quay lại của trình duyệt chưa bắt được.
- `web/src/components/dang_ky/DangKyForm.tsx`, `web/src/lib/portal/canh_roi_trang.ts`, `web/src/lib/hoc_ky/phieu_dang_ky.ts`, `web/src/app/globals.css`, `web/messages/{vi,en}.json`. Không migration.
- Tests: `web/tests/bt9_thay_doi_chua_gui.test.ts`, `web/scripts/kiem-trang-cong.mjs` (`web/scripts/cong/may_gia.mjs` thêm phiếu đã nộp).

## 2026-12-27 — SV3 (web): các chỗ nhỏ còn dễ hiểu lầm

- Vòng 2, Cơ hội thứ hai: đã lưu rồi mà đổi ô chọn thì dòng «đã lưu» đổi thành «Thay đổi chưa được lưu».
- Tham gia trường: đăng nhập xong quay lại thì nói chưa tham gia, còn phải bấm «Tham gia».
- Chạy thử: hàng «Đổi điểm hoặc thứ tự nguyện vọng» có dấu gập, không còn trông như tiêu đề trống.
- Không đổi dữ liệu, không migration.
- Tests: `web/tests/sv3_cho_de_hieu_lam.test.ts`.

## 2026-12-27 — SV2 (web): điểm danh buổi cũ hiện lại đúng dấu đã ghi

- Giáo viên, quản trị: chọn một buổi cũ hơn 6 buổi gần nhất thì bảng hiện dấu đã ghi, không còn «có mặt» cho mọi em; bấm Lưu không còn ghi đè nhầm. Đọc không được thì báo lỗi, không dựng bảng.
- Bỏ câu cảnh báo ghi đè của SV1. Không migration: đọc thẳng hai bảng điểm danh, quyền đọc do RLS sẵn có quyết định.
- `web/src/lib/phan_bo/diem_danh.ts`, `web/src/components/diem_danh/DiemDanhClbView.tsx`, hai trang điểm danh, `web/messages/{vi,en}.json`.
- Tests: `web/tests/sv2_diem_danh_buoi_cu.test.ts`.

## 2026-12-27 — BT8 (tài liệu): DESIGN.md thêm luật từ danh sách của Truong

- Luật mới L21 đến L25 (chỗ trống, nút đang tắt, chỗ kết thúc của việc nhiều bước, hiện trước khi máy chủ trả lời, hai tầng ẩn hiện) và S13 (căn bằng mắt).
- Làm rõ L7, L10, L11, L17. Ghi đúng sự thật: phông đang phục vụ không có chữ số đều bề rộng, nên `.num` chưa có tác dụng.
- Ghi những mục không lấy và lý do. Không đổi mã của trang, không migration.

## 2026-12-27 — BT7 (web): chân trang thấp lại

- Dải đồi cao 7 đến 10rem, theo cả bề cao cửa sổ (trước tới 17rem). Từ 64rem bớt khoảng trống trên, dưới.
- Cả chân trang nằm trọn dưới thanh đầu trang ở cửa sổ 1900 × 700. Điện thoại giữ nguyên.
- `web/src/app/globals.css`. Không migration.
- Tests: `web/scripts/kiem-trang-cong.mjs` đo chân trang ở 1900 × 700.

## 2026-12-27 — SV1 (web): trang nói rõ đã lưu hay chưa

- Phiếu đăng ký: đã nộp rồi mà còn sửa thì dấu «đã nộp» đổi thành «Thay đổi chưa được nộp», nhắc ở mọi bước, có lối đi thẳng tới bước nộp; tải lại hoặc đóng trang thì trình duyệt hỏi. Dòng lưu nháp nói phiếu chỉ được tính sau khi nộp.

- Phiếu đăng ký: đã nộp rồi mà còn sửa thì dấu «đã nộp» đổi thành «Thay đổi chưa được nộp», nhắc ở mọi bước, có lối đi thẳng tới bước nộp; tải lại hoặc đóng trang thì trình duyệt hỏi.
- Vòng 2 và Cơ hội thứ hai: mỗi buổi tự nói đã lưu hay chưa; có hơn một buổi thì nút lưu gọi tên buổi.
- Điểm danh (giáo viên, quản trị, ban cán sự): buổi chưa lưu thì nói chưa lưu; ngày cũ hơn 6 buổi gần nhất thì báo lưu sẽ ghi đè.
- Xoá cả thử thách: phải đánh dấu xác nhận, câu xác nhận nói số câu hỏi sẽ mất. Lời mời chỗ trống: nói hệ quả của «Từ chối» trước khi bấm.
- Không đổi dữ liệu, không migration.
- `web/src/components/{dang_ky/DangKyForm,vong2/FormVong2,diem_danh/DiemDanhClbView,ket_qua/DanhSachCho}.tsx`, `web/src/app/[locale]/{s/[org]/vong-2,s/[org]/ban-can-su,t/[org]/thu-thach/[club]}/page.tsx`, `web/messages/{vi,en}.json`.
- Tests: không thêm; chạy bộ kiểm sẵn có trên CI.

## 2026-12-27 — PK1 (web): trang «Bước xác nhận thứ hai» nói rõ đã lưu chưa và còn thiếu gì

- Luôn hiện «Cài đặt đang lưu». Chọn mà chưa bấm Lưu thì hiện «Chưa lưu», và đóng, tải lại hay bấm liên kết rời trang đều hỏi lại.
- Phiên chưa xác nhận passkey: nói «Chưa có gì được lưu», liệt kê ba bước, và xác nhận ngay tại trang (không phải sang trang Passkey rồi quên quay lại).
- Thiếu passkey dự phòng hoặc mã khôi phục thì báo trước khi bấm Lưu. Đi sang trang Passkey từ đây thì trang đó nhắc là chưa bật gì cho trường và có lối quay lại.
- Không đổi quyền, hàm SQL hay dữ liệu; không migration.
- `web/src/components/passkey/PasskeyTruong.tsx`, `web/src/app/[locale]/a/[org]/passkey/page.tsx`, `web/src/app/[locale]/passkeys/page.tsx`, `web/messages/{vi,en}.json`.
- Tests: `web/tests/pk1c_man_hinh.test.ts`.

## 2026-12-27 — BT5 (web): ba trang giới thiệu sản phẩm

- Trang mới: «Dành cho trường» (`/cho-truong`, `/en/for-schools`), «Dành cho học sinh» (`/cho-hoc-sinh`, `/en/for-students`), «Dữ liệu và bảo mật» (`/du-lieu-va-bao-mat`, `/en/security`). Liên kết ở chân trang; thanh trên giữ ba mục.
- Chỉ nói điều web làm được hôm nay; trang dữ liệu dẫn tới bản nháp Quyền riêng tư. Không migration.
- `web/src/components/trang/TrangGioiThieu.tsx`, `web/src/app/[locale]/{for-schools,for-students,security}`, `web/src/i18n/routes.ts`, `web/messages/{vi,en}.json`.
- Tests: ba trang mới vào `kiem-dung-yen`, `kiem-csp`, `kiem-phan-ung`.

## 2026-12-27 — BT4 (web): chân trang mới

- Chân trang: dấu hiệu và một câu bên trái; bốn cột có tên (Tìm hiểu, Vào hệ thống, Dự án, Pháp lý), chỉ liên kết tới trang đang có; vạch mảnh, dòng bản quyền; dải đồi bằng màu của ClubMatch có hạt mịn (`public/hat.png`, tự sinh), đổi theo sáng / đêm.
- Trong cổng và các trang làm việc: chỉ còn cột pháp lý và dòng cuối.
- Không thêm gói, không nút mạng xã hội. Không migration.
- `web/src/components/{SiteFooter,CanhDoi}.tsx`, `web/src/i18n/routes.ts` (`FOOTER_COT`), `web/src/app/globals.css`, `web/messages/{vi,en}.json`.
- Tests: `web/tests/gg1_chung.test.ts`, `web/scripts/kiem-doi-ngon-ngu.mjs`, `web/scripts/kiem-trang-cong.mjs`.

## 2026-12-27 — BT3 (web): điều hướng gọn hơn

- Trong cổng, đầu trang không còn các mục giới thiệu web và nút «Trang chính»; logo đưa về trang chính của cổng. Đăng xuất hiện ngay, không chờ hỏi phiên.
- Cổng quản trị, màn rộng từ 72rem: thanh bên đứng yên, nhóm có tên (Học kỳ đang xem, Trường), mục đang xem tô nền; chuông thông báo nằm trong thanh bên. Thanh mục và ba hàng liên kết trùng ở trang chính được ẩn. Màn hẹp: cùng danh sách ấy trong menu.
- Trang công khai: còn ba mục trên đầu trang (Cách hoạt động, Chạy thử, Hỏi đáp); «Nghiên cứu» xuống chân trang và vẫn có liên kết ở trang chủ.
- Cổng giáo viên và học sinh giữ thanh mục 2 đến 3 mục như cũ.
- Theo góp ý của Truong trên bản xem trước: thanh bên dùng tên ngắn và không còn thanh cuộn ngang; cột phụ hẹp lại để cột giữa rộng; thứ, ngày học in đậm; «Vắng nhiều» đổi thành «Chuyên cần» / «cần theo dõi»; buổi sinh hoạt xếp theo thứ trong tuần (trước đây theo vần: «Thứ Ba» đứng trước «Thứ Hai»); nền xám pha chút cam.
- Không đổi dữ liệu, không migration.
- `web/src/components/{MucQuanTri,ThuongHieu}.tsx`, `web/src/lib/portal/muc_dieu_huong.ts`, `web/src/components/trang/KhungCong.tsx`, `web/src/app/globals.css`.
- Tests: `web/tests/muc_dieu_huong.test.ts`, `web/scripts/kiem-trang-cong.mjs` (thanh bên, menu, ảnh chụp).

## 2026-12-27 — BT2 (web): bố cục theo luật, hình cho từng nơi đi tới

- Các hàng liên kết dài đứng dưới tên nhóm (V6): trang xếp câu lạc bộ (Chỗ trong câu lạc bộ, Hoạt động, Tài liệu), trang học kỳ (Theo dõi, Thiết lập), trang quản trị (Học kỳ, Trường). Trang quản trị có thêm lối vào Thành viên; trước đây xong năm bước thì không còn liên kết nào tới trang đó.
- Hàng liên kết, thanh mục của cổng, menu trên điện thoại và «Lối vào cho từng người» có hình đứng trước chữ (V1, V3, V4). Hình chép từ Phosphor Icons (MIT), không thêm gói. Thanh ba mục của giáo viên bỏ hình ở điện thoại để vẫn nằm một hàng.
- Liên kết dùng đúng tên trang nó mở (V5): «Tiến độ đăng ký», vòng 2, cơ hội thứ hai, báo cáo, phiếu giải trình, so sánh, danh sách câu lạc bộ.
- Phiếu đăng ký: câu lạc bộ lên trước, dòng «sửa được đến khi đóng cổng» và «Đọc về các câu lạc bộ» xuống sau phiếu (V12). Học sinh sau công bố thấy ba nơi đi tới thành ba hàng. Giáo viên trên điện thoại thấy bốn lối vào của một câu lạc bộ thành lưới 2 × 2.
- Không đổi dữ liệu, không migration.
- `web/src/lib/giao_dien/hinh_di.ts`, `web/src/components/ui/HinhDi.tsx`, `web/src/lib/portal/tab_cong.tsx`, các trang của `a/[org]`, `s/[org]`, `components/{hoc_ky/HangLienKet,cong_cu_clb/LienKetHocSinh,giao_vien/TrangGiaoVienView,NavLinks,PortalTabs}.tsx`, `web/messages/{vi,en}.json`.
- Tests: `web/tests/tab_cong.test.ts` (mục có hình đứng trước chữ).

## 2026-12-27 — BT1 (web): hình câu lạc bộ ở trang chủ

- Phần "Thử làm học sinh" ở trang chủ có hình của từng câu lạc bộ (Robot, Sân khấu, Cờ vua), cùng bộ hình và cùng thứ tự với thẻ đăng ký thật: hình, tên, số chỗ, rồi thứ tự đã chọn ở mép phải (trước đây ở mép trái).
- Hình dựng ở máy chủ nên gói JavaScript của phần thử không mang cả bộ hình. Không có migration.
- Migration `20261231120000_bt1_chu_de_clb.sql` đã chạy trên Neon chính ngày 27/12 sau khi sao lưu.
- `web/src/app/[locale]/page.tsx`, `web/src/components/trang/HocSinhDemo.tsx`, `web/src/components/trang/MoPhong.css`.
- Tests: `web/tests/bt1_chu_de.test.ts`, `web/tests/px9_trang_chu.test.ts`, `web/scripts/kiem-trang-cong.mjs`.

## 2026-12-27 — BT1 (web): chủ đề và hình của câu lạc bộ

- Người phụ trách hoặc quản trị trường chọn chủ đề cho câu lạc bộ: 22 chủ đề và "Chủ đề khác", ứng dụng gợi ý sẵn theo tên. Quản trị chọn cho mọi câu lạc bộ trong một lần lưu ở trang học kỳ; giáo viên chọn trong phần Giới thiệu với học sinh.
- Thẻ câu lạc bộ ở phiếu đăng ký có hình của chủ đề thay cho chữ cái đầu tên, cả trên điện thoại (trước đây bị ẩn dưới 480 px). Trang xem trước và hộp chi tiết cũng có chủ đề. Chưa câu lạc bộ nào có chủ đề thì không hiện hình.
- Hình chép từ Phosphor Icons (MIT), không thêm gói. Chủ đề chỉ để hiển thị, không đi vào phân bổ hay Sổ nhập.
- Migration `20261231120000_bt1_chu_de_clb.sql` (cột `club_gioi_thieu.chu_de`, hàm `dat_chu_de_clb`), **chưa chạy trên Neon chính**. Chưa chạy thì web mở như cũ, chỉ không có ô chọn chủ đề và hình.
- `web/src/lib/xem_truoc/{chu_de,hinh_chu_de,du_lieu}.ts`, `web/src/components/xem_truoc/{HinhChuDe,ChonChuDe,DsXemTruoc,GioiThieuForm}.tsx`, `web/src/components/dang_ky/{DangKyForm,ChiTietClb}.tsx`, trang và `actions.ts` của `a/[org]/hoc-ky` và `t/[org]`.
- Tests: `web/tests/bt1_chu_de.test.ts`, `tests/test_bt1_chu_de_clb.py`, `tests/test_xt1_xem_truoc.py` (thêm trường `chu_de`), `web/scripts/kiem-trang-cong.mjs`.

## 2026-12-27 — PK1 (web): passkey hiện cho cán bộ, chưa trường nào bị đòi

- Ba migration `20261230100000`, `20261230110000`, `20261231110000` đã chạy trên Neon chính sau một bản sao lưu; `PASSKEY_BAT=1` ở Production. Trước đó thử trên một nhánh sao chép với tài khoản giả: 790 cặp vai và bảng cho cùng kết quả trước và sau, 50 bước nghiệp vụ đúng.
- Còn lại: thử với một trường giả xem tiêu đề của bước hai có tới CSDL qua Data API. Trước lúc đó không trường thật nào được bật việc đòi bước hai.
- `docs/huong_dan/PASSKEY_VAN_HANH.md`, `docs/bao_mat/{XAC_THUC.md,ASVS_5_0.csv,CHUAN.md}`, `docs/ke_hoach/TIEN_DO.md`. Bảng ASVS: 6.4.4, 6.7.1, 6.7.2 từ "không áp dụng" thành "đạt".

## 2026-12-27 — AV2 (kiosk): chữ giống công thức trong mọi sổ Excel (ASVS 1.2.10)

- Chữ mở đầu bằng `=`, `+`, `-`, `@` hoặc tab trong sổ Excel do phần mềm ghi nay luôn là chữ và có dấu nháy đơn của Excel, nên mở, sửa rồi lưu lại vẫn không thành công thức. Trước đây Sổ nhập thiếu dấu nháy; phiếu PIN, tệp đề thi và bảng xem lại đáp án còn ghi `=...` thành công thức thật. Giá trị đọc lại không đổi.
- `so_nhap.py` (`giu_o_la_chu`), `so_excel.py`, `fa_bien_ban.py`, `api_dang_ky_excel.py`, `mau_forms_thi_clb/{so_de_thi,tao_mau_forms}.py`.
- Tests: `tests/test_av2_o_cong_thuc.py`.

## 2026-12-27 — PK1 lô 3 (web): vận hành passkey cho cán bộ, vẫn tắt

- Trang "Bước xác nhận thứ hai" của quản trị trường: áp dụng cho chưa ai, quản trị, hoặc quản trị và giáo viên; cấp mã đăng ký 24 giờ dùng một lần; đặt lại passkey của đồng nghiệp. Cả ba cần phiên đã xác nhận bằng passkey và đăng nhập trong 60 phút, và hàm SQL tự kiểm quyền.
- Trường đã bật mà tài khoản chưa có passkey: trang xác nhận có ô nhập mã đăng ký rồi thêm passkey đầu tiên. Mã gắn với phiên đã nhập, CSDL chỉ giữ băm.
- Mỗi lần thêm, gỡ, dùng mã khôi phục, cấp mã, đặt lại: thông báo trong ứng dụng và một thư. Trang Quyền riêng tư nói rõ dữ liệu passkey được lưu.
- Migration `20261231110000_pk1c_van_hanh.sql`, chưa chạy trên Neon chính. Chưa có `PASSKEY_BAT` thì không trang nào đổi.
- `web/src/app/[locale]/{a/[org]/passkey,confirm,passkeys}/`, `web/src/components/passkey/{PasskeyTruong,KhoaDau}.tsx`, `web/src/lib/{passkey,thong_bao}/`, `docs/huong_dan/PASSKEY*.md`.
- Tests: `tests/test_pk1c_van_hanh.py`, `web/tests/pk1c_van_hanh.test.ts`, `web/tests/pk1c_man_hinh.test.ts`, `web/tests/pk1c_truoc_migration.test.ts`.

## 2026-12-27 — AV2 (web): đăng nhập lại trước thao tác rất nhạy cảm (ASVS 7.4.3, 7.5.1, 7.5.3)

- Quá 60 phút từ lúc đăng nhập thì phải đăng nhập lại mới được: yêu cầu xoá dữ liệu học sinh, phát hay cấp lại mã đăng nhập, tạo mã mời cho phụ trách và chủ nhiệm, đặt tên miền tự duyệt, đóng phiên của người khác, duyệt trường, mở khoá khẩn, chế độ chỉ đọc. Gắn Google và thêm passkey đầu tiên: quá 15 phút.
- Gắn Google hoặc đổi passkey xong có lời mời kèm liên kết tới trang Phiên đang mở. Câu chữ mới ở vi và en.
- `web/src/lib/auth/vua_dang_nhap.ts`, các `actions.ts` liên quan, `web/src/components/{hoc_ky/Flash,vao/GoiYGan,passkey/Passkey}.tsx`, `docs/bao_mat/PHAN_QUYEN.md`.
- Tests: `web/tests/av2c_dang_nhap_lai.test.ts`.

## 2026-12-27 — AV2 (web): đóng kín khi lỗi, soát lại bảng ASVS

- Trang cổng đang mở tự che nội dung đúng lúc phiên hết hạn, kể cả khi mất kết nối (14.3.1). Không đọc được dữ liệu đồng ý thì dừng ở trang thử lại thay vì cho qua (16.5.3).
- Ghi trần kết nối của từng dịch vụ và việc xảy ra khi chạm trần; test so con số trong tài liệu với mã, và kiểm mọi gói chỉ lấy từ npmjs hay PyPI (13.1.2, 13.1.3, 13.2.6, 15.2.4).
- Đọc lại Neon chính: chín migration AV1 đã có, nên cập nhật các mục đang chờ chúng (5.2.4, 6.3.7, 7.4.2, 7.4.5, 15.2.2, 15.4.2). Đếm lại: mức 1 60/70, mức 2 140/183, mức 3 62/92.
- `web/src/components/CanhPhien.tsx`, `web/src/lib/auth/trang_thai_phien.ts`, `web/src/lib/dong_y/chan.ts`, `docs/bao_mat/`.
- Tests: `web/tests/av2d_dong_kin.test.ts`, `tests/test_av1_tai_lieu.py`.

## 2026-12-27 — BS4 (web): đưa trang so sánh học kỳ vào main

- Bản BS4 ngày 15/12 (PR 103) đã gộp vào một nhánh cũ nên chưa từng vào main. Nay đưa vào main, giữ cách chạy như cũ, sửa theo luật đã có từ đó.
- Migration đổi số thành `20261231100000_bs4_so_sanh_hoc_ky.sql`; quản trị nền tảng chỉ xem được khi đang mở khoá khẩn (LT4, `app.pa_mo_khoa`). Chưa chạy trên Neon chính.
- `web/src/app/[locale]/a/[org]/so-sanh/page.tsx`: khung trang như các trang cổng hiện nay (`chanChuaDongY`, `requirePortal`, `t.giu`, khung chờ `a/so-sanh`), bảng cuộn được bằng bàn phím. Biểu đồ vẽ bằng thanh HTML nên không chữ nào dưới 15 px và theo chế độ tối.
- Câu chữ theo luật từ vựng (học sinh thay cho em, câu lạc bộ thay cho CLB, không xưng bạn, không dấu « »); lỗi `du_lieu_sai` viết lại. Route xuất Excel ghi lần bị từ chối (`goiCoNhatKy`).
- Liên kết "So sánh các học kỳ" ở cột phụ trang Học kỳ khi trường có từ hai học kỳ.
- Tests: `tests/test_bs4_so_sanh_hoc_ky.py` (quản trị nền tảng cần mở khoá khẩn), `web/tests/so_sanh_ky.test.ts`, `web/tests/av1l_dau_vao.test.ts` (route mới).

## 2026-12-27 — AV2 (web): ghi đủ sự kiện bảo mật (ASVS 16.2.1, 16.3.1, 16.3.3, 16.3.4)

- Ghi thêm: vào bằng mã (chỉ kết quả và mã lý do), dữ liệu bị ứng dụng loại hay biểu mẫu bị sửa, dịch vụ đăng nhập và kho tệp hỏng, lần hàm Python từ chối. Mọi dòng bắt buộc có nơi phát sinh. Không ghi mã, email, IP hay giá trị người dùng gõ.
- Lời gọi đọc phiên và gắn Google nay có thời gian chờ như các lời gọi khác.
- `web/src/lib/bao_mat/{nhat_ky_bao_mat,loi_dau_vao}.ts`, các `actions.ts`, `web/api/`, `docs/bao_mat/NHAT_KY.md`.
- Tests: `web/tests/av2b_nhat_ky.test.ts`, `tests/test_av1_nhat_ky_python.py`.

## 2026-12-27 — AV2 (web): gỡ siêu dữ liệu khỏi ảnh và video bài làm (ASVS 14.2.8)

- Trang làm bài gỡ vị trí GPS, tên máy, XMP, ghi chú và phần dính sau ảnh trước khi tải lên (JPEG, PNG, WebP, HEIC, MP4, MOV, WebM); giữ hướng xoay và chất lượng. Máy chủ không nhận tệp mà phần đầu còn siêu dữ liệu.
- `web/src/lib/lam_bai/sieu_du_lieu.ts`, `web/src/lib/lam_bai/api.ts`, `web/src/components/lam_bai/LamBai.tsx`.
- Tests: `web/tests/av2a_sieu_du_lieu.test.ts` (tệp mẫu thật ở `web/tests/mau_sieu_du_lieu/`).

## 2026-12-27 — AV1 lô D: câu đầy đủ về bản ghi bảo mật trên trang Quyền riêng tư

- `web/messages/{vi,en}.json`, mục "Khi có tài khoản": câu về bản ghi nay kể các sự kiện bảo mật được ghi (đăng nhập, đăng xuất, gửi mã, thay đổi passkey, yêu cầu bị từ chối), khớp `web/src/lib/bao_mat/nhat_ky_bao_mat.ts`. Truong duyệt ngày 27/12/2026.
- Tests: không thêm (chỉ đổi câu chữ; `web/tests/av1d_trinh_duyet.test.ts` vẫn chạy).

## 2026-12-27 — AV1 lô D: câu về bản ghi đăng nhập trên trang Quyền riêng tư

- Thêm một đoạn (vi, en) ở mục "Khi có tài khoản": máy chủ ghi lần đăng nhập và lần bị từ chối quyền. Gộp main vào nhánh nhắc trình duyệt cũ; bảng ASVS đếm lại.
- Tests: `web/tests/av1l_dau_vao.test.ts` (khai báo thao tác `daDocNhacTrinhDuyet`), `web/tests/av1d_trinh_duyet.test.ts`.

## 2026-12-26 — AV1 lô D (web): nhắc cập nhật trình duyệt quá cũ (ASVS 3.7.5)

- Trình duyệt không có `color-mix()` thấy một lời nhắc ở đầu trang (chỉ bằng CSS); bấm "Đã hiểu" thì ẩn 30 ngày. Thêm cookie `cm_trinh_duyet` vào mục cookie của chính sách quyền riêng tư (VI, EN).
- `web/src/components/CanhTrinhDuyet.tsx`, `web/src/lib/giao_dien/trinh_duyet{,_actions}.ts`, `web/src/app/[locale]/layout.tsx`, `globals.css`, `web/messages`.
- Tests: không thêm (chỉ đổi câu chữ; `web/tests/av1d_trinh_duyet.test.ts` vẫn chạy).

## 2026-12-27 — PC1 (web): phân cấp chữ

- Bậc chữ trang > mục > hàng > hạn chót > thân bài (`--fs-page`, `--fs-section`). Hạn chót của học sinh là chữ mực đậm, không mờ (`.han`). Trang giáo viên: tên câu lạc bộ lớn hơn, liên kết phụ và chân trang chữ mờ; thanh chuông bỏ đường kẻ và đệm. Khung chờ theo chiều cao tên trang mới. Không đổi chữ, không có migration.
- Tệp: `web/src/app/tokens.css`, `web/src/app/globals.css`, `web/src/components/trang/KhungCho.{css,tsx}`, `web/src/components/dang_ky/DangKyForm.tsx`, `web/src/components/viec_can_lam/ViecCanLam.tsx`, trang `vong-2` và `khao-sat` của học sinh, `DESIGN.md`. Tests: `web/tests/pc1_phan_cap.test.ts`.

## 2026-12-27 — AV1 (web): thời gian chờ, ghi lỗi kết nối, trần địa chỉ, thử lại khi bế tắc

- Lời gọi Data API và Postgres chờ tối đa 30 giây; đọc kho tệp 15 giây. Lỗi kết nối Data API được ghi `loi_kiem_soat`.
- Địa chỉ Data API quá 12000 ký tự thì không gửi. Bế tắc (`40P01`, `40001`) thì thử lại một lần.
- Bảng ASVS: ghi chú 4.2.5, 13.1.3, 15.4.3, 16.3.4. Tests: `web/tests/av1x_rest.test.ts`; `web/tests/media.test.ts` (khai báo tín hiệu huỷ).

## 2026-12-27 — AV1 (web): đăng nhập lại đóng phiên cũ, đăng xuất che các thẻ khác

- Đăng nhập thành công thì phiên trình duyệt đang cầm bị đóng ở dịch vụ đăng nhập.
- Đăng xuất ở một thẻ thì trang cổng ở thẻ khác che nội dung ngay, rồi tải lại khi phiên đã hết.
- Bảng ASVS: ghi chú 7.2.4, 14.3.1. Tests: `web/tests/av1y_phien.test.ts`, `web/tests/av1b2_canh_phien.test.ts`.

## 2026-12-27 — AV1 lô B (web): hạn mức tệp, báo cấp lại mã, đóng phiên, nhịp thao tác

- Mỗi học sinh, mỗi học kỳ tối đa 30 tệp và 300 MB bài làm; vượt thì báo lỗi `het_han_muc_tep`. Chỉ tệp mới nhất của mỗi câu được tính; tệp đã thay và chỗ xin tải lên chưa xác nhận có trần riêng 60 tệp, 1 GiB trong 24 giờ.
- Cấp lại mã đăng nhập thì chủ tài khoản nhận thông báo và thư.
- Trang Thành viên: quản trị trường đóng phiên của một người hoặc cả trường, có ghi nhật ký.
- Phản hồi, khảo sát, đăng ký sự kiện, thông báo đẩy: tối đa 60 lần mỗi người mỗi giờ cho mỗi việc.
- Bốn migration `20261229180000` đến `20261229210000` chưa chạy trên Neon chính; web chạy như cũ khi chưa có chúng.
- Tests: `tests/test_av1_prb.py`, `web/tests/av1w_prb.test.ts`.

## 2026-12-27 — AV1 lô B (web): ghi sổ tệp bài làm trong một giao dịch

- Hàm SQL `media_xac_nhan` khoá lượt làm, kiểm lại hạn nộp rồi mới ghi sổ. Migration `20261229170000_av1_media_xac_nhan.sql` chưa chạy trên Neon chính; khi chưa chạy web ghi như trước.
- Bảng ASVS: ghi chú 15.4.2 và 4.3.1. Tests: `web/tests/av1v_media_xac_nhan.test.ts`, `tests/test_w4_l3.py`; `web/tests/media.test.ts` đổi một ca theo lời gọi mới.

## 2026-12-27 — PK1 lô 2 (web): trường đã bật thì cán bộ phải xác nhận bằng passkey (công tắc mặc định tắt)

- `app.uid()`: người cần bước hai mà lượt gọi không có bằng chứng còn hạn thì câu lệnh bị từ chối (`PT403`, `can_buoc_hai`). Không công tắc nào bật thì kết quả như trước với mọi người.
- Công tắc theo trường (`passkey_truong`, hàm `app.pk_bat_truong`) và cho quản trị nền tảng (`app_setting.pk_bat_pa`). Chưa có nút bật trên giao diện (lô 3).
- Máy chủ web gắn tiêu đề bằng chứng vào mọi lời gọi mang token, kể cả hàm Python. Trang `/xac-nhan` (`/en/confirm`) rồi quay lại đúng chỗ. Phát mã đăng nhập hỏi quyền bằng token của người gọi trước.
- Trường đã bật: không tự thêm passkey đầu tiên, không gỡ passkey cuối cùng.
- Migration `web/neon/migrations/20261230110000_pk1b_chan.sql`. Chưa chạy trên Neon chính.
- Tests: `tests/test_pk1b_chan.py`, `tests/test_c7_xuat_neon.py`, `web/tests/pk1b_chan.test.ts`, `web/tests/md3_phat_ma.test.ts`.

## 2026-12-26 — PK1 lô 1 (web): passkey cho giáo viên và quản trị, phần nền (chưa chặn gì)

- Trang mới `/passkey` (`/en/passkeys`): thêm, đổi tên, gỡ passkey; xác nhận bằng passkey; 10 mã khôi phục dùng một lần (tối đa 5 lần thử mỗi giờ). Đăng xuất hoặc đóng phiên ở trang Phiên đang mở thì bằng chứng của phiên đó hết hiệu lực.
- Ẩn hoàn toàn khi máy chủ chưa đặt `PASSKEY_BAT=1`. Chỉ tài khoản có vai cán bộ dùng được. Quyền truy cập dữ liệu không đổi.
- Migration `web/neon/migrations/20261230100000_pk1_passkey.sql` (năm bảng, hàm `app.pk_*` chỉ máy chủ gọi). Chưa chạy trên Neon chính.
- Gói mới: `@simplewebauthn/server` 13.3.3, `@simplewebauthn/browser` 13.3.0 (ghim).
- Tests: `tests/test_pk1_passkey.py`, `web/tests/pk1_passkey.test.ts`.

## 2026-12-27 — AV1 lô C: đọc tài liệu, mã và cấu hình của dịch vụ đăng nhập

- `docs/bao_mat/XAC_THUC.md` thêm bảng Better Auth 1.7.12 kèm nguồn. Bảng ASVS: 6.2.x, 6.3.1, 7.2.3 cập nhật bằng chứng; 6.2.3, 6.2.5, 7.2.3, 6.8.1, 9.2.4, 10.5.3 thành `nha_cung_cap`; 9.2.3, 10.3.1 ghi rõ Data API chưa đặt aud.

## 2026-12-27 — AV1 lô B (web): làm sạch ở đích xuất, trần cho header gửi đi

- Tiêu đề và tên trong thư, phiếu PDF bỏ ký tự điều khiển; ô Excel cắt ở 32767 ký tự.
- Header `Cookie`, `Authorization` do ứng dụng gửi đi quá 8192 byte thì không gửi và ghi một sự kiện.
- Bảng ASVS: 1.3.3 thành `dat`, ghi chú 4.2.5 (`mot_phan`). Tests: `web/tests/av1t_dich_va_header.test.ts`.

## 2026-12-27 — AV1 lô B (web): giới hạn điểm ảnh, luật tổ hợp dữ liệu

- Ảnh bài làm trên 120 triệu điểm ảnh (hoặc không đọc được kích thước) bị từ chối bằng thông báo tệp không hợp lệ. Video không đổi.
- `docs/bao_mat/KIEM_DU_LIEU.md` thêm bảng luật tổ hợp. Bảng ASVS: 5.2.6, 2.2.3 thành `dat`.
- Tests: `web/tests/av1s_diem_anh.test.ts`, `tests/test_av1_to_hop.py`.

## 2026-12-27 — AV1 lô B (web): test mật mã hỏng thì đóng

- `web/tests/av1r_mat_ma_hong.test.ts`: lỗi ở băm, captcha, đăng nhập không bao giờ cho vào. Không đổi mã sản phẩm. Bảng ASVS: 11.2.5 thành `dat`.

## 2026-12-27 — AV1 lô B (web): giải mã một chỗ, sửa lỗi dán mã hỏng

- Sửa: dán hay mở liên kết có `#ma=%` (mã hoá hỏng) làm trang vào bằng mã lỗi; nay coi là mã sai.
- `lib/bao_mat/giai_ma.ts` là chỗ giải `%XX` duy nhất cho chuỗi dán. Bảng ASVS: 1.1.1 thành `dat`, ghi chú 3.7.2. Tests: `web/tests/av1q_giai_ma.test.ts`.

## 2026-12-27 — AV1 lô B (web): dò tham số của mọi trang, thôi đọc mã từ địa chỉ

- `web/tests/av1p_trang.test.ts`: mọi trang có tham số không chuyển giá trị sai dạng xuống CSDL. Bảng ASVS: 2.2.1 giữ `dat`.
- Trang Tham gia và Phụ huynh thôi điền mã từ `?ma=`; dán liên kết cũ vào ô vẫn chạy (chưa có mã mời hay thành viên nào trên bản chính). 14.2.1 vẫn `mot_phan` vì mã một lần của dịch vụ đăng nhập.

## 2026-12-27 — AV1 lô B (web): hàm Python đọc JSON chặt, báo lỗi không theo chuyển hướng

- `web/api/*`: thân yêu cầu có khoá lặp, NaN hoặc Infinity bị từ chối; lời gọi PostHog của động cơ không đi theo chuyển hướng.
- Bảng ASVS: 1.5.3 thành `dat`, ghi chú 15.3.2. Tests: `tests/test_av1_doc_json.py`.

## 2026-12-27 — AV1 lô B (web): rà biểu thức chính quy

- `web/tests/av1n_redos.test.ts` quét mọi mẫu bằng `recheck` (gói dev mới, ghim 4.5.0). Đổi vài mẫu bậc hai sang dạng tuyến tính (tên tệp, slug, ô số), thêm chặn độ dài email người nhận. Kết quả không đổi.
- Bảng ASVS: 1.3.12 thành `dat`.

## 2026-12-27 — AV1 lô B (web): danh sách tên máy khi chuyển ra ngoài, tham số lặp

- `lib/auth/dich_ngoai.ts`: đăng nhập ngoài và gắn Google chỉ chuyển tới `accounts.google.com`, `login.microsoftonline.com` hoặc máy chủ Neon Auth.
- Trang Tham gia, Thông báo, Đồng ý, Đăng nhập chịu được tham số lặp trên địa chỉ (trước đây `/join?ma=a&ma=b` lỗi trang).
- Bảng ASVS: 3.7.2, 15.3.6, 15.3.7 thành `dat`. Tests: `web/tests/av1m_dich_va_tham_so.test.ts`.

## 2026-12-27 — AV1 lô B (web): test kiểm đầu vào của mọi server action và route

- `web/tests/av1l_dau_vao.test.ts`: mã định danh, lựa chọn, số sai dạng không tới Data API; action, ô hay route mới phải khai. Không đổi mã sản phẩm.
- Bảng ASVS: 2.2.1 thành `dat` (trang chỉ đọc chưa dò), ghi chú 14.2.1 nêu ai còn giữ liên kết `?ma=`.

## 2026-12-27 — AV1 lô D (web): nhật ký ghi loại nhà cung cấp đăng nhập

- Địa chỉ quay về từ Google, Microsoft mang `cach`; sự kiện `dang_nhap_ngoai` ghi giá trị này (ASVS 16.3.1 vẫn `mot_phan`). Ghi chú 14.2.6 nêu chỗ chưa che email.
- Tests: `web/tests/dn1_dang_nhap.test.ts`, `tests/test_av1_jsonb_ok_truoc.py`.

## 2026-12-26 — DM1 (web): giao diện tối ngang giao diện sáng

- Bảng màu tối mới: càng gần người đọc càng sáng, chữ thân tách rõ khỏi chữ mờ, đất nung đậm hơn, hình trang trí và chấm «đã có chỗ» lặng hơn nút chính; trình đơn, thông báo nổi, bảng cookie nổi trên tờ. Giao diện sáng chỉ đổi ở logo mở đầu trang chủ: đĩa giữ màu cam, chữ 16 px, thẻ chữ có viền mực (cả hai giao diện). Không đổi câu chữ, không migration.
- Tệp: `web/src/app/{tokens,globals,ui,motion}.css`, `web/src/components/trang/{KhoiHinh,LogoLon,KhungCho,MoPhong}.css`, `CaTruongDemo.tsx`, `DESIGN.md`.
- Tests: `web/tests/px2_che_do_toi.test.ts` (thêm), `gg2_nut_mau.test.ts` (cột màu tối mới), `pm2_trang_sau_dang_nhap.test.ts` (nền bước đang làm là `--dang-lam`).

## 2026-12-26 — AV1 lô D (web): ghi lời gọi dữ liệu bị từ chối

- Mọi `new Rest(...)` ở máy chủ Next dùng `goiCoNhatKy()`: bị từ chối quyền, dữ liệu sai hay quá giới hạn thì ghi một dòng sự kiện (mã lý do, người gọi, đường không kèm truy vấn). Không đổi yêu cầu, phản hồi hay `rest.ts`.
- `docs/bao_mat/NHAT_KY.md` và ghi chú ASVS 16.2.1, 16.3.2, 16.3.3 (vẫn `mot_phan`).
- Tests: `web/tests/av1d_tu_choi_du_lieu.test.ts`.

## 2026-12-26 — AV1 lô D (web): cột phiên bản thuật toán băm

- `audit_log.bam_thuat_toan` và `term_lottery.cam_ket_thuat_toan`, mặc định `sha256-v1`; không đổi mã băm, hàm kiểm hay dữ liệu cũ. Migration `20261229160000_av1_phien_ban_thuat_toan.sql` chưa chạy trên Neon chính.
- `docs/bao_mat/KHOA_VA_MAT_MA.md` thêm thiết kế đổi thuật toán; bảng ASVS: 12.1.4 thành `nha_cung_cap`, 11.2.2 cập nhật (vẫn `mot_phan`).
- Tests: `tests/test_av1_phien_ban_thuat_toan.py`.

## 2026-12-26 — AV1 lô D (web): giới hạn xếp hỏi trước khi chạy, nhật ký không chứa bí mật

- `lay_hat_giong` từ chối khi học kỳ đã xếp 20 lần trong một giờ, trước khi động cơ chạy. Migration `20261229150000_av1_gioi_han_truoc_khi_xep.sql` chưa chạy trên Neon chính.
- Test canh: `audit_log` không chứa mã mời, bản băm mã, mật khẩu, token, đáp án (ASVS 16.2.5 thành `dat`).
- Tests: `tests/test_c1_phan_bo.py`, `tests/test_av1_nhat_ky_khong_bi_mat.py`.

## 2026-12-26 — AV1 (web): đề thử thách chỉ trả khi lượt đang làm

- `lay_de_thi` trả `da_nop` sau khi nộp và `het_gio` sau hạn, không kèm câu hỏi; `bat_dau_thu_thach` chỉ tiếp tục lượt dở trong hạn (trước đây thêm 30 giây). Trang làm bài đã xử lí hai mã này (`laLoiKetThuc`). Migration `20261229140000_av1_de_thi_khi_dang_lam.sql` chưa chạy trên Neon chính.
- Tests: `tests/test_av1_de_thi.py`; `tests/test_w4_rls.py` đổi thứ tự bước chuẩn bị của một ca.

## 2026-12-26 — AV1 lô D (web): log máy chủ một dạng JSON, luật đọc theo trường

- Lỗi cron, báo cáo CSP và lỗi hàm Python ghi thành một dòng JSON có `loai`, `luc`; hàm kiểm quyền của Python ghi khi không hỏi được Data API.
- `docs/bao_mat/PHAN_QUYEN.md`: ai đọc trường dữ liệu cá nhân nào (8.1.2, còn `mot_phan`).
- Tests: `tests/test_av1_nhat_ky_python.py`, `web/tests/av1d_nhat_ky.test.ts`.

## 2026-12-26 — AV1 lô D (web): thời gian chờ cho lời gọi ra ngoài

- Turnstile, đổi token, kiểm phiên: 10 giây; gọi hàm xuất Sổ nhập: 28 giây (`web/src/lib/bao_mat/han_cho.ts`). Trước đó chờ tới khi hàm Vercel hết hạn. Lỗi do quá giờ đi vào nhánh lỗi có sẵn.
- Tests: `web/tests/av1d_han_cho.test.ts`.
- ASVS 12.3.2 thành `dat`: lượt sao lưu 51981637766 chạy đạt với `verify-full`. Tests: `tests/test_av1_tai_lieu.py`.

## 2026-12-26 — AV1 lô D (web, CI): sao lưu kiểm chứng chỉ đầy đủ, ghi lỗi lớp kiểm soát

- Sao lưu hằng tuần nối tới Neon bằng `verify-full` với kho chứng chỉ hệ thống (`sao_luu_kiem.py --kiem-chung-chi`; không có cờ thì giữ nguyên). Chưa chạy thật trên Neon.
- Turnstile hoặc đổi token không gọi được thì có một dòng `loi_kiem_soat` trong log máy chủ.
- Tests: `tests/test_a6_sao_luu.py`, `web/tests/av1d_nhat_ky.test.ts`.

## 2026-12-26 — AV1 lô D, phần mức 3 và đối chiếu (web): tài liệu

- `docs/bao_mat/`: tính năng trình duyệt và tài nguyên ngoài, yếu tố ngữ cảnh, kiểm kê và kế hoạch mật mã, thời gian chờ từng dịch vụ, thư viện và chức năng rủi ro, đối chiếu SSDF 1.1 và Phụ lục A nhóm 8 của ISO 27001:2022.
- Tests: `tests/test_av1_tai_lieu.py`.

## 2026-12-26 — AV1 lô D (web): ghi sự kiện bảo mật

- Đăng nhập qua email và Google, đăng xuất, đóng phiên, lần bị từ chối quyền ở trang và route, yêu cầu từ trang khác, gọi cron sai bí mật: mỗi sự kiện một dòng JSON trong log máy chủ, không email, mã, token hay IP. `web/src/lib/bao_mat/nhat_ky_bao_mat.ts`, `docs/bao_mat/NHAT_KY.md`.
- Đường vào bằng mã và route phát mã giữ nguyên, không ghi log.
- Tests: `web/tests/av1d_nhat_ky.test.ts`.

## 2026-12-26 — AV1 (web): thu quyền thừa trên bảng gói tự kiểm

- Vai `anonymous`, `authenticated` không còn quyền nào trên `public.goi_tu_kiem`. Migration `20261229130000_av1_goi_tu_kiem_quyen.sql` chưa chạy trên Neon chính (chạy hay chưa thì quyền ở đó hiện vẫn như vậy).
- Gọn phần giới hạn đăng nhập trong hai tài liệu GL3 và `docs/bao_mat/XAC_THUC.md`.
- Tests: `tests/test_av1_quyen_bang.py`.

## 2026-12-26 — SP2 lô D (web): che mã cá nhân sau khi nhập

- Mã cá nhân đọc được lúc đang gõ; khi đã đủ và rời ô thì che. Nút "Hiện mã" hoặc "Ẩn mã" bên phải nhãn. Mã từ liên kết QR che ngay; mã bị báo sai thì hiện lại để sửa.
- Ô vẫn là ô chữ, không phải ô mật khẩu, để trình duyệt không đề nghị lưu mã trên máy dùng chung. Trình duyệt không che được thì ô đọc được như trước.
- `web/src/components/vao/VaoForm.tsx`, `web/src/app/globals.css`, `web/messages/{vi,en}.json`.
- Tests: `web/tests/sp2_ma_che.test.ts` (D1 đến D4).

## 2026-12-26 — AV1 (web): lỗi khi đóng phiên không chặn việc rời trường

- `app.av1_dong_phien_khi_roi()`: xoá phiên mà lỗi (vd. Neon Auth đổi bảng phiên) thì chỉ ghi cảnh báo; việc rời trường, gỡ liên kết phụ huynh hay xoá trường vẫn chốt. Sửa thẳng trong `20261229120000_av1_dong_phien_khi_roi.sql` vì migration này chưa chạy trên Neon chính.
- Tests: `tests/test_av1_dong_phien.py` (thêm ca xoá phiên hỏng).

## 2026-12-26 — AV1 lô D, phần mức 2 (web): tài liệu bảo mật và danh mục thư viện

- `docs/bao_mat/`: luật nhất quán và giới hạn nghiệp vụ, tệp tải lên, đường đăng nhập và phiên, quyền theo trường, khoá và mật mã, kết nối ngoài, mức dữ liệu, kiểm kê nhật ký.
- `web/scripts/sbom.mjs`: SBOM CycloneDX; CI lưu artifact `sbom-web`.
- Tests: `web/tests/av1d_sbom.test.ts`, `tests/test_av1_tai_lieu.py`.

## 2026-12-26 — AV1 lô D, phần mức 1 (web): luật bảo mật viết ra và hai bước CI

- Bốn tài liệu trong `docs/bao_mat/`: luật kiểm dữ liệu vào, chống dò và chống khoá ác ý, phân quyền, thời hạn vá thư viện. Sáu dòng mức 1 của lô D trong `ASVS_5_0.csv` thành `dat` (2.1.1, 6.1.1, 8.1.1, 13.4.1, 15.1.1, 15.2.1).
- `.github/workflows/web.yml`: thêm `pip-audit` cho gói Python của web. `web/scripts/check-bundle-secrets.mjs`: chặn hàm chạy kéo theo `.git` hay `.svn`.
- Sửa dòng 6.3.7 bị lệch cột trong bảng.
- Tests: `tests/test_av1_tai_lieu.py`, `tests/test_av1_asvs.py`.

## 2026-12-26 — AV1 (web): rời trường cuối cùng thì đóng mọi phiên

- Người không còn là thành viên đang hoạt động ở trường nào bị xoá mọi phiên đăng nhập. Migration `20261229120000_av1_dong_phien_khi_roi.sql` chưa chạy trên Neon chính.
- Tests: `tests/test_av1_dong_phien.py`.

## 2026-12-26 — AV1 lô C (web): báo khi có cách đăng nhập mới

- Tài khoản có sẵn được thêm cách đăng nhập thì chủ tài khoản nhận một thông báo và một thư (cách đăng nhập có trước khi migration chạy thì không báo; thư không mang tên hiển thị). Migration `20261229110000_av1_bao_lien_ket.sql` đã chạy trên Neon chính ngày 26/12/2026.
- Tests: `tests/test_av1_bao_lien_ket.py`, `web/tests/av1c_bao_lien_ket.test.ts`.

## 2026-12-26 — AV1 lô C (web): trang Phiên đang mở

- `/phien-dang-nhap` (`/en/sessions`), vào từ trang Đăng xuất: xem các phiên, đóng một phiên hoặc mọi phiên khác; phải vừa đăng nhập trong 15 phút mới xem và đóng được (dịch vụ cũng chỉ cho liệt kê khi mới đăng nhập). Token không xuống trình duyệt. Dòng thiết bị chỉ hiện khi nhận ra được; lời báo đã đóng nói rõ khoảng 15 phút. Trang đọc phiên qua `lib/auth/phien_dich_vu.ts`, không ghi cookie lúc dựng trang.
- Tests: `web/tests/av1c_phien_mo.test.ts`.

## 2026-12-26 — AV1 lô C (web): hạn phiên đăng nhập

- Phiên quá 30 ngày hoặc bỏ không quá 7 ngày bị xoá bởi việc chạy theo lịch. Một hằng: `web/src/lib/auth/han_phien.ts`. Phiên có trước khi migration chạy tính tuổi từ lúc chạy; phiên dịch vụ còn coi là đang sống theo hạn 7 ngày không bị coi là bỏ không. Migration `20261229100000_av1_han_phien.sql` đã chạy trên Neon chính ngày 26/12/2026.
- Tests: `tests/test_av1_han_phien.py`, `web/tests/av1c_han_phien.test.ts`.

## 2026-12-26 — AV1 (web): cookie đường vào bằng mã mang `__Host-`

- `cm_tb`, `cm_goi_y_gan`, `cm_gan_loi`, `cm_su_kien_vao` đặt dưới tên `__Host-`; tên cũ còn đọc được và được xoá; thiết bị đã biết được chuyển sang tên mới ở lần vào kế tiếp. Mục cookie của chính sách quyền riêng tư (VI, EN) sửa theo.
- `web/src/lib/ma_ca_nhan/cookie.ts`, `web/src/app/[locale]/vao/{actions,gan_actions}.ts`, `web/src/components/vao/{GoiYGan,SuKienVao}.tsx`, `web/messages`.
- Tests: `web/tests/av1b4_cookie.test.ts`, `web/tests/av1b4_su_kien.test.ts`.

## 2026-12-26 — SP2 lô C (web): ví dụ trong ô, ô số hẹp, mép thông báo thẳng

- Các ô tên, chức vụ, địa điểm, tiêu đề, lịch và email có chữ ví dụ. Gợi ý không lặp lại ví dụ.
- Ô số chỉ rộng vừa đủ; ô tên ngắn rộng tối đa 22rem. Giờ mở và đóng thử thách, ngày đầu và ngày cuối của lịch đứng một hàng.
- Thông báo đứng trên trang hai cột thẳng mép với tờ trắng bên dưới. Hàng lọc ngay dưới tiêu đề trang bớt khoảng trống.
- `web/src/app/globals.css`, `web/messages/{vi,en}.json` và các biểu mẫu trong `web/src/{app,components}`.
- Tests: `web/tests/sp2_bieu_mau.test.ts`.
- Chưa làm: thanh xuất danh sách (`.ds-thanh`) giữ nguyên, vì chữ đầu tiên đã cách tiêu đề 23 đến 32px; khoảng trống lớn còn lại ở màn hẹp là dòng giữ chỗ cho tiếng Anh.

## 2026-12-26 — CI4: CI chỉ chạy phần liên quan tới tệp đã đổi, chia nhỏ các job web chậm

- `.github/pham_vi_ci.py`: chọn job theo tệp đã đổi. PR chỉ đổi web, tài liệu: một job Linux chạy test liên quan (thay cho 6 phần), test CSDL chỉ chạy khi đổi lược đồ, API hoặc test CSDL, kiểm bằng trình duyệt chỉ chạy khi trang đổi. Đổi mã kiosk hoặc tệp lạ: chạy đủ.
- `.github/workflows/web.yml`: test CSDL chia 2 máy, mỗi máy 4 tiến trình có Postgres riêng (`tests/test_w2_rls.py` chọn cổng theo tiến trình), kiểm bằng trình duyệt chia 3 máy. Tệp test CSDL được tự nhận diện, không còn danh sách viết tay; `tests/test_c1_fix1.py` trước đây bị sót nay được chạy.
- `.github/workflows/tests.yml`: push lên `main` cũng chạy theo phạm vi; mỗi đêm chạy đủ một lần trên `main` (cả web).
- `.github/chia_test.py`: thêm `--loc`. `.github/chay_rai.py`: rải các test CSDL rất lâu cho từng tiến trình. `CLAUDE.md`: mục CI.
- Tests: `tests/test_ci2_pham_vi.py`.

## 2026-12-26 — CI3 (web): nhánh `claude/` không tự tạo bản xem trước trên Vercel

- `web/vercel.json`: Vercel chỉ tự triển khai `main` và nhánh tên `claude/xem-…`; các nhánh `claude/…` khác không triển khai. Gói miễn phí có 100 lượt mỗi ngày, dùng hết thì `main` cũng không lên được web.
- Tests: `web/tests/ci3_ban_xem_truoc.test.ts`.

## 2026-12-26 — CI2: pull request không đụng phần mềm Windows thì không chạy 9 job Windows

- `.github/pham_vi_ci.py`, `.github/workflows/tests.yml`: PR chỉ đổi web, tài liệu thì bỏ phần Windows; có đổi `tests/test_*.py` thì một job Windows chạy đúng các tệp đó. Đổi tệp nào khác thì chạy đủ 9 phần. (Phần Linux và `main`: xem CI4.)
- Tests: `tests/test_ci2_pham_vi.py`.

## 2026-12-26 — CI1: mỗi commit chạy CI một lần, sửa một test hay hỏng trên Windows

- `web/api/engine/run.py`: đọc thân yêu cầu trước khi trả 404 lúc cổng đo tốc độ đang đóng. Trước đây đóng kết nối khi thân chưa đọc, nên trên Windows máy khách đôi khi mất câu trả lời (WinError 10053). Mã trả về và quyền không đổi.
- `.github/workflows/{tests,web}.yml`: đẩy lên nhánh chỉ chạy CI qua pull request; `main` vẫn chạy khi push. Thêm nút chạy tay.
- Tests: `tests/test_gl3_cong_dong_co.py`.

## 2026-12-26 — SP2 lô B (web): đơn đăng ký trường kiểm trước rồi mới gửi

- Trang đăng ký trường chia hai cột: thông tin bên trái, nút và bản tóm tắt bên phải (đứng yên khi cuộn). Bước một "Kiểm tra đơn" (phím Enter cũng vậy), bước hai mới "Gửi đơn"; bấm đúp không gửi.
- Cho biết còn bao nhiêu lần gửi trong 30 ngày; hết lượt thì chỉ hiện ngày gửi lại được. Lý do chưa được duyệt đứng trên biểu mẫu, thẳng mép với tờ biểu mẫu. "Rút đơn" hỏi lại trước khi rút. Đơn cũ gộp vào một hàng đóng.
- Máy chủ báo lỗi thì giữ nguyên chữ đã gõ; lỗi đường dẫn hiện ở ô đường dẫn.
- Câu báo lỗi ở mọi ô trên web không còn dấu chấm than đứng trước (B8); câu bắt đầu thẳng mép ô.
- `web/src/components/truong/DonTruongForm.tsx` (mới), `web/src/app/[locale]/register-school/{page.tsx,actions.ts}`, `web/src/lib/truong/dang_ky.ts`, `web/messages/{vi,en}.json`, `web/src/app/globals.css`, `web/src/i18n/tin_nhan_khach.ts`.
- Tests: `web/tests/sp2_don_truong.test.ts`, `web/scripts/kiem-trang-cong.mjs` (Chromium: 1280, 1024, 360).

## 2026-12-26 — SP2 lô A (web): hàng không nhô lên, khoảng ô rộng hơn, chữ ví dụ một kiểu

- Rê chuột lên một hàng (thông báo, câu lạc bộ, học kỳ) không còn hiện bóng, nên chữ không còn trông như tràn ra ngoài khung.
- Hai ô trong biểu mẫu cách nhau `--s-md` (trước là `--s-sm`). Thêm lớp `.be-so` (8rem) và `.be-vua` (22rem) cho lô B, C.
- Chữ ví dụ trong ô trống: nghiêng, màu chữ phụ, đặt một lần cho cả web.
- `web/src/app/motion.css`, `web/src/app/globals.css`.
- Tests: `web/tests/sp2_khoang_cach.test.ts`.

## 2026-12-26 — GL9 lô A (web): không tải trước trang khi vừa mở

- Liên kết chỉ tải trước khi người dùng rê chuột, focus hoặc chạm. Trang chủ lúc mở: từ 18 yêu cầu máy chủ (1280 px; 14 ở 360 px) còn 2 (trang và `/api/auth/toi`), đo trên bản dựng thật tại máy.
- `web/src/components/{LienKetYDinh,LienKetNgonNgu}.tsx`, `web/src/i18n/navigation.ts`, `web/src/components/{LienKet,PortalTabs}.tsx`. Không đổi giao diện hay chữ.
- Tests: `web/tests/gl9_tai_truoc.test.ts`.

## 2026-12-26 — GL9 lô B (web): kiểm quyền đọc phiếu tính một lần mỗi câu lệnh

- Policy đọc của `registration`, `preference`, `medal` tính tập dòng được phép một lần, không gọi hàm kiểm quyền trên từng dòng. Ai đọc được gì giữ nguyên.
- Đo trên Postgres cục bộ, dữ liệu **mô phỏng** (800 học sinh, 700 phiếu, 5 600 nguyện vọng): quản trị đọc bảng nguyện vọng 1,15–1,30 s còn khoảng 4 ms; học sinh đọc cả bảng (RLS lọc) 2,75–2,91 s còn khoảng 5 ms.
- Migration `web/neon/migrations/20261227130000_gl9_rls_tinh_mot_lan.sql` (đã chạy trên Neon chính 26/12/2026), `.github/workflows/web.yml`.
- Tests: `tests/test_gl9_rls_tuong_duong.py`.

## 2026-12-26 — GL9 lô C (web): một người không khoá được cả trường khỏi vào bằng mã

- Sau 100 lần sai/giờ từ một IP, lần thử đã qua Turnstile vẫn được tra: mã đúng vào được, mã sai nhận `qua_nhieu_lan_thu`. Chưa qua Turnstile thì từ chối như cũ, trước khi tra. Form hiện ô Turnstile cả khi bị báo quá nhiều lần thử. Các ngưỡng khác giữ nguyên.
- Migration `web/neon/migrations/20261227140000_gl9_khoa_ip.sql` (đã chạy trên Neon chính 26/12/2026), `web/src/lib/ma_ca_nhan/vao.ts`, `web/src/components/vao/VaoForm.tsx`, `web/messages/{vi,en}.json`.
- Tests: `tests/test_md4_vao_bang_ma.py` (đổi kỳ vọng của `test_1000_...` theo quy tắc mới), `web/tests/md4_vao.test.ts`.

## 2026-12-26 — DN1 (web): nhiều cách đăng nhập (thêm Microsoft, mặc định tắt)

- `/sign-in` có nút "Tiếp tục với Microsoft" ngay dưới Google khi máy chủ đặt `AUTH_MICROSOFT_BAT=1`; chưa đặt thì như cũ. Tên nhà cung cấp gửi sang Neon Auth lấy từ danh sách cho phép (`lib/auth/nha_cung_cap.ts`), không từ yêu cầu.
- Email đã đăng nhập bằng cách khác (`account_not_linked`, `unable_to_link_account`): câu chỉ dẫn dùng lại cách cũ, ở trang đăng nhập và ở gợi ý gắn tài khoản.
- Gắn tài khoản sau khi vào bằng mã vẫn chỉ Google. Email Microsoft chưa xác minh không được nhận vai hay dòng danh sách (test CSDL). Không có migration, không đổi CSP.
- Hướng dẫn: `docs/huong_dan/DANG_NHAP_MICROSOFT.md`.
- Tệp: `web/src/{components/SignInForm.tsx,lib/auth/*,app/[locale]/sign-in/*,app/api/auth/callback/route.ts}`, `web/messages/{vi,en}.json`.
- Tests: `web/tests/dn1_dang_nhap.test.ts`, `web/tests/auth/flows.test.ts`, `tests/test_dn1_email_chua_xac_minh.py`.

## 2026-12-26 — AV1-SHA: bỏ MD5 ở hạt giống bốc thăm

- `lay_hat_giong` và trigger `app.cam_ket_hat_giong` lấy 8 hex đầu của `gen_random_uuid()` thay cho MD5 của nó. Miền giá trị không đổi; hạt giống, muối, cam kết đã ghi giữ nguyên.
- Sửa thẳng `web/neon/migrations/20261228100000_av1_sha256.sql`. Hoàn tác: `docs/phien/AV1_SHA_hoan_tac.sql`.
- Đã chạy `20261228100000_av1_sha256.sql` trên Neon chính ngày 26/12/2026 (Truong duyệt); ASVS 11.4.1 chuyển `dat`.
- Tests: `tests/test_bm4_cam_ket.py` (K4 ghim biểu thức mới, cấm `md5(`; Truong duyệt), `tests/test_av1_sha256.py`.

## 2026-12-26 — AV1 lô B đợt bốn (web): tham gia bằng mã đã nhớ phải bấm nút

- Gỡ `GET /api/moi/dung-ma`. Người đã đăng nhập còn mã mời đã nhớ được đưa tới trang Tham gia, mã điền sẵn, bấm nút để tham gia; trang bỏ cookie sau khi đã cầm mã.
- Xoá lựa chọn đồng ý cookie thì xoá cả tên cũ lẫn tên mới. Mục cookie của chính sách ghi thêm tiền tố `__Host-`.
- Tests: `web/tests/av1b3_ma_moi.test.ts`.
- AV1 (3.5.3): mở trang đăng nhập (GET) không còn tự nhận dòng danh sách; người đã đăng nhập mà chưa thuộc trường được gửi biểu mẫu một lần (`sign-in/nhan_actions.ts`, `components/auth/NhanDanhSach.tsx`, `web/messages`; test `av1b3_nhan_danh_sach.test.ts`). Trong lúc gửi, ô trạng thái hiện "Đang tìm trường theo email này." thay vì câu chưa thuộc trường nào.

## 2026-12-26 — AV1 lô B đợt ba (web): CSP cho mọi phản hồi, trang cổng tự dọn khi phiên hết

- CSP tối thiểu cho tệp tĩnh, service worker, trang mất mạng, chuyển hướng, 405 và phản hồi lỗi của `/api/media`.
- Trang cổng tự tải lại khi đã đăng xuất ở thẻ khác hoặc phiên hết hạn (`/api/auth/phien`).
- Tests: `web/tests/av1b2_bao_mat.test.ts`.

## 2026-12-26 — AV1 lô B (web): sửa mã và cấu hình theo ASVS 5.0

- Route dùng cookie kiểm nguồn yêu cầu; trang chỉ nhận GET, HEAD, POST, OPTIONS.
- Header: COOP, CSP và CORP cho API, `base-uri 'none'`, nơi nhận báo cáo CSP, `Clear-Site-Data` khi đăng xuất.
- Tệp tải lên phải khớp byte đầu với loại đã khai; tệp media có tên; Excel và CSV chặn công thức.
- Liên kết mời để mã sau `#` (liên kết cũ vẫn chạy); cookie mã mời đổi sang `__Host-cm_ma_moi`, còn đọc tên cũ.
- Ba cookie tuỳ chọn mang `__Host-` trên https, còn đọc tên cũ. Ba hàm Python nhận POST có bộ bắt lỗi cuối.
- Lời gọi ra ngoài không theo chuyển hướng. Migration `20261228100000_av1_sha256.sql` bỏ MD5 ở ba chỗ (xem AV1-SHA).
- Tests: `web/tests/av1b_bao_mat.test.ts`, `tests/test_av1_sha256.py`.

## 2026-12-26 — AV1 lô A (web): soát 345 yêu cầu ASVS 5.0

- Điền trạng thái, bằng chứng và lô cho mọi dòng `docs/bao_mat/ASVS_5_0.csv`; bảng đếm ở cuối `docs/bao_mat/CHUAN.md`; phép đo trên trang thật ở `docs/bao_mat/DO_TRUC_TIEP_2026-12-26.md`. Chỉ tài liệu, chưa đổi mã.
- Tests: `tests/test_av1_asvs.py` (không đổi).

## 2026-12-26 — SL2 (web): đầu trang tràn ngang ở màn 896 đến 1120px

- Người đã đăng nhập mở trang ở 1024px thì cả trang cuộn ngang 83px. Thanh mục nay nằm ngang từ 72rem (1152px) thay vì 56rem. Hẹp hơn thì các mục, sáng / đêm, ngôn ngữ và Đăng xuất nằm trong Menu.
- `web/scripts/kiem-trang-cong.mjs` đo thêm ở 1024px, đo cả trang công khai (khách và người đã đăng nhập), và đợi đầu trang nhận phiên đăng nhập rồi mới đo.
- `web/src/app/globals.css`, `DESIGN.md` mục 5.
- Tests: `web/scripts/kiem-trang-cong.mjs` (trước khi sửa: tràn 83px ở 1024px; sau khi sửa: không trang nào tràn ở 360, 1024, 1280px, hai ngôn ngữ).

## 2026-12-26 — SP2 (web): luật khoảng cách và kế hoạch

- `DESIGN.md` mục 8 thêm mười hai luật khoảng cách S1 đến S12 (GitHub Primer, Apple HIG, Meta Astryx, GOV.UK, NN/g), mỗi luật có cách kiểm. Chưa đổi giao diện.
- Kế hoạch bốn lô và ảnh trước, sau: `docs/phien/SP2_GIAO_THUC.md`; cảnh soi `web/scripts/soi/sp2.render.ts`.
- Kế hoạch bản 2: kiểm lại tám giả định (đơn đã rút vẫn tính lượt, lớp `.o-ngan` đã có, không che mã bằng ô mật khẩu...), lời văn hai ngôn ngữ và phán quyết từng trang ở `docs/phien/SP2_PHU_LUC.md`.
- Tests: chưa có (chỉ tài liệu và cảnh soi).

## 2026-12-26 — A6, GL3, GG1: ba cảnh báo quét mã (CodeQL)

- Sao lưu hằng tuần: script không còn in mật khẩu CSDL ra màn hình. `--xuat-pg` đổi thành `--voi-pg BIEN -- lệnh`, mật khẩu chỉ đi qua môi trường của lệnh con.
- Hai test web: so đúng tên máy thay vì chuỗi con; bỏ chú thích HTML lặp đến khi hết.
- `.github/sao_luu_kiem.py`, `.github/workflows/sao-luu.yml`.
- Tests: `tests/test_a6_sao_luu.py`, `web/tests/gl3_dia_chi.test.ts`, `web/tests/gg1_chung.test.ts`.

## 2026-12-25 — NC1 (web): ngày nghỉ chung của cả trường

- Trang lịch sinh hoạt có mục «Ngày nghỉ chung»: quản trị nhập một đợt (tên, từ ngày, đến ngày) thì mọi câu lạc bộ cùng nghỉ; trang học sinh, giáo viên, điểm danh, nhật ký buổi và tệp lịch .ics theo đó. Buổi đã điểm danh thì không tính là nghỉ.
- Thêm không gửi gì. Gửi thông báo là một bước riêng, một lần cho mỗi đợt, hiện số người trước khi bấm. Gỡ đợt đã gửi tin thì những người đó được báo lại.
- Trang «Tình hình câu lạc bộ» không tính ngày nghỉ (chung và của câu lạc bộ) là lâu chưa điểm danh.
- Migration `web/neon/migrations/20261227100000_nc1_ngay_nghi.sql` (chưa chạy trên Neon chính), `.github/workflows/web.yml`. Trước khi chạy migration, các trang như cũ.
- Không đi vào phân bổ, điểm, cờ hay Sổ nhập; chép học kỳ không chép ngày nghỉ.
- Tests: `tests/test_nc1_ngay_nghi.py`, `web/tests/nc1_ngay_nghi.test.ts`; cảnh soi `web/scripts/soi/nc1.render.ts`.

## 2026-12-25 — PM3 (web): năm mẫu màn hình (đăng nhập, cài đặt, màn hình trống, thông báo)

- Hộp thông báo chia ba nhóm «Quan trọng» (chưa đọc và còn hạn), «Hôm nay», «Trước đó» (ngày Việt Nam); câu đầu đậm, câu sau thường; tên trường chỉ hiện khi có nhiều trường; hàng «Thông báo trên máy này» nằm trên danh sách và giữ chỗ từ đầu.
- Đăng nhập: chờ mã thì chỉ còn bước nhập mã; «Đổi email hoặc gửi lại mã» quay lại với email còn nguyên; lỗi từ máy chủ không xoá email đã gõ.
- Màn hình trống (thông báo, đăng ký, hai trang thử thách, trang giáo viên): tên ngắn, một câu, việc tiếp theo nếu có; bỏ hộp viền đứt.
- Menu điện thoại: hai hàng «Giao diện» và «Ngôn ngữ», điều khiển ở mép phải.
- `web/src/lib/thong_bao/nhom.ts`, `web/src/app/[locale]/notifications/page.tsx`, `web/src/components/{SignInForm,MenuPopover}.tsx`, `web/src/components/thong_bao/BatThongBaoDay.tsx`, `web/src/components/giao_vien/TrangGiaoVienView.tsx`, các trang `s/[org]`, `s/[org]/thu-thach`, `t/[org]/thu-thach`, `web/src/app/ui.css`, `web/messages/{vi,en}.json`. Không đổi phần máy chủ.
- Khung chờ của trang thông báo theo hình mới (`KhungCho.tsx`, `KhungCho.css`, `khung_cho.ts`).
- Tests: `web/tests/pm3_nam_mau.test.ts`, `web/tests/pm3_trang.test.ts`; cảnh soi `web/scripts/soi/pm3.render.ts`.

## 2026-12-25 — GL8 (web): trợ năng, tốc độ tải

- Nút VI / EN đọc lên có cả chữ đang hiện; bảng cuộn được bằng bàn phím; ô chọn trong bảng cao 48 px; lời gợi ý gắn Google không còn là nút tô đầy; dải «Xem kết quả» không lặp ở trang Phụ huynh; có `/favicon.ico`.
- Khung chờ cao ít nhất một màn hình nên chân trang không bị đẩy khi nội dung về (CLS đo trên máy thử từ 0,164 xuống 0).
- Số đo và phần chưa kiểm: `docs/ke_hoach/web/GL8_GIAO_DIEN.md`; tập lệnh đo `web/scripts/gl8/kiem.cjs`.
- `web/src/components/{LocaleSwitch.tsx,vao/GoiYGan.tsx,ket_qua/DaiKetQua.tsx,trang/KhungCho.css}`, `web/src/app/globals.css`, `web/src/app/favicon.ico`, các khung `table-wrap`.
- Tests: `web/tests/gl8_tro_nang.test.ts`.

## 2026-12-25 — PM2 (web): trang sau đăng nhập yên hơn, thẳng mép hơn

- Truong: «find premium upgrade to make website look more premium. Apply design law from apple». Chỉ đổi CSS và chỗ đặt khối; không đổi chữ, không đổi dữ liệu.
- Trang chủ quản trị: tình trạng của năm bước thẳng một mép cuối; bước đang làm nền trung tính thay mảng hồng lớn; bảng theo lớp thẳng mép với chữ của bước.
- Trang học kỳ (màn rộng): hết khoảng trống bên trái cột phụ, danh sách câu lạc bộ đứng ngay dưới khối giai đoạn. Điện thoại giữ thứ tự cũ.
- Trang kết quả và các trang trong cổng: bớt đường kẻ, không lồng khung viền (khối kết quả, thông báo, Gợi ý chỉ tiêu thành mảng nền hoặc khoảng trống).
- `web/src/app/globals.css`, `web/src/app/[locale]/a/[org]/hoc-ky/[term]/page.tsx`.
- Tests: `web/tests/pm2_trang_sau_dang_nhap.test.ts`.

## 2026-12-25 — PM1 (web): màu trung tính ấm, nút phẳng, header và thanh cookie gọn hơn

- Truong: «find premium upgrade to make website look more premium. Apply design law from apple». Đặc tả: `docs/phien/PM_GIAO_THUC.md` mục 2 và 3.
- Nền và chữ đổi sang xám ấm (mã màu chế độ đêm giữ nguyên; kiểu nút và nhãn đổi ở cả hai chế độ). Màu đất nung nhạt chỉ còn nghĩa «đang chọn».
- Nút đầy phẳng, chữ đậm vừa; nút thứ hai nền trung tính, không viền; nút tắt có viền đứt nét. Dấu VI / EN không còn là khối đen.
- Nhãn trung tính (loại câu lạc bộ, «Đang làm»…) là chữ, không còn hộp xám. Liên kết cuối hàng ở trang công khai chạm mép phải ở cả hai ngôn ngữ.
- Thanh cookie ở điện thoại 360 px cao 199 px (trước 271 px đo ở 360 x 740, giả lập điện thoại); lời giữ nguyên, hai nút bằng nhau.
- `web/src/app/{tokens,globals,ui,giu_cho}.css`, `manifest.ts`, `global-error.tsx`, `lib/giao_dien/che_do.ts`, `web/public/offline.html`, `DESIGN.md`.
- Tests: chỉ đổi giá trị kỳ vọng nói về giao diện cũ: `web/tests/{gg2_nut_mau,px2_che_do_toi,px9_trang_chu,ung_dung_cai_dat}.test.ts`.

## 2026-12-25 — GL4 (web): đi trọn một học kỳ theo từng vai

- Tên học sinh trong danh sách trường không còn bỏ trống ở trang phụ huynh, Báo sai dữ liệu, bảng điểm thử thách, danh sách xoá dữ liệu và trong Sổ nhập tải từ web.
- Ô chọn giáo viên hiện tên hoặc email thay cho 8 ký tự của mã khi giáo viên đăng nhập bằng mã email.
- Trang Kết quả thử thách không còn nói «đã qua giai đoạn chấm bài» khi học kỳ còn đang chuẩn bị.
- Máy thử cục bộ để đi trọn một học kỳ: `web/scripts/gl4/`. Kết quả và phần chưa kiểm: `docs/ke_hoach/web/GL4_LUONG_CHINH.md`.
- Migration `web/neon/migrations/20261227120000_gl4_ten_nguoi.sql` (chưa chạy trên Neon chính), `web/src/lib/hoc_ky/du_lieu.ts`, `web/src/lib/thu_thach/cham_diem.ts`, `.github/workflows/web.yml`.
- Tests: `tests/test_gl4_ten_hoc_sinh.py`, `web/tests/gl4_ten_nguoi.test.ts`, `web/tests/gl4_khoa_cham.test.ts`.

## 2026-12-25 — GL7 (web): giám sát việc chạy theo lịch, hướng dẫn quay lui

- Route cron thông báo gửi lỗi sang PostHog; `thong-bao.yml` đỏ khi có thư hoặc thông báo đẩy gửi hỏng.
- Workflow mới `kiem-song.yml`: mỗi giờ mở hai trang công khai của web thật.
- `web/src/app/api/cron/thong-bao/route.ts`, `.github/workflows/{thong-bao,kiem-song}.yml`, `docs/huong_dan/QUAY_LUI_VERCEL.md`, `docs/ke_hoach/web/GL7_GIAM_SAT.md`.
- Tests: `web/tests/gl7_giam_sat.test.ts`.

## 2026-12-25 — GL6 (web): đo tải, trang đăng ký nhanh hơn

- Trang đăng ký của học sinh: p95 từ 558-716 ms còn 270 ms khi 50 em vào trong 1 phút (đo cục bộ, dữ liệu MÔ PHỎNG, 800 học sinh).
- Đọc phiếu lọc theo đúng em (trước: RLS soát cả 700 phiếu, 317 ms); bỏ lần đọc câu lạc bộ lặp, gộp các lần đợi nối tiếp.
- Chỉ mục `preference(club_id)` (migration `20261227110000_gl6_chi_muc_nguyen_vong.sql`, chờ duyệt chạy trên Neon chính).
- `web/src/lib/dang_ky/du_lieu.ts`, `web/src/app/[locale]/s/[org]/page.tsx`, `web/scripts/tai/`. Chi tiết: `docs/ke_hoach/web/GL6_TAI.md`.
- Tests: `web/tests/gl6_doc_trang.test.ts`; bộ đo `web/scripts/tai/chay.sh`.

## 2026-12-25 — GL5 (web): kết quả xếp khớp kiosk, trường lớn, thao tác cùng lúc

- Trường từ khoảng 400 học sinh không còn lỗi khi xếp và khi xuất Sổ nhập (Data API của Neon trả 431 vì địa chỉ quá dài).
- Còn bài thử thách đã nộp mà chưa chấm thì web từ chối xếp, như kiosk.
- Phiếu không còn sửa được sau khi đóng cổng, kể cả bấm đúng lúc đóng (migration `20261227100000_gl5_khoa_dong_cong.sql`, chờ duyệt chạy trên Neon chính).
- `web/src/lib/db/rest.ts`, `web/src/lib/hoc_ky/du_lieu.ts`, `web/src/lib/phan_bo/chay.ts`, `web/src/app/[locale]/a/[org]/hoc-ky/actions.ts`, `web/messages/{vi,en}.json`, `.github/workflows/web.yml`. Chi tiết: `docs/ke_hoach/web/GL5_KHOP_KET_QUA.md`.
- Tests: `tests/test_gl5_khop_nhieu_bo.py`, `tests/test_gl5_dong_thoi.py`, `web/tests/gl5_url_dai.test.ts`, `web/tests/gl5_bai_chua_cham.test.ts`, `web/tests/sua_f1_web.test.ts`.

## 2026-12-25 — GL3 (web): soát phân quyền trước khi mở, đợt 2

- Quản trị nền tảng phải đang mở khoá khẩn thì mới xếp, mở / đóng / công bố vòng 2 và cơ hội 2, và tải bản xuất nghiên cứu của một trường (luật LT4). Trước đây bốn chỗ này chỉ hỏi «có phải quản trị nền tảng không».
- Đọc tay cả 177 hàm quyền cao mà người đăng nhập gọi được, 34 tệp server action và các route API; đo giới hạn thử đăng nhập trên nhánh thử. Kết quả: `docs/ke_hoach/web/GL3_DOT_2_HAM_VA_DANG_NHAP.md`.
- Migration `web/neon/migrations/20261226130000_gl3_pa_mo_khoa.sql` (chưa chạy trên Neon chính), `.github/workflows/web.yml`.
- Tests: `tests/test_gl3_pa_mo_khoa.py`.

## 2026-12-25 — GL3 (web): soát phân quyền trước khi mở, đợt 1

- Đóng cổng `POST /api/engine/run`: không cần đăng nhập mà mỗi lần gọi chạy cả động cơ, nên ai cũng tiêu được hạn mức máy chủ. Giao diện không dùng cổng này. Mặc định trả 404; chỉ mở khi đặt `W0_DO_SPIKE=1` để đo.
- Địa chỉ dự phòng khi thiếu `NEXT_PUBLIC_SITE_URL` không còn là `clubmatch.vercel.app` (trang của người khác). Trang thật đang đặt đúng biến này nên không đổi gì.
- Test mới: bạn cùng trường, phụ huynh chưa xác minh, quản trị chờ duyệt và phụ trách không thuộc câu lạc bộ nào gọi mọi hàm quyền cao và đọc mọi bảng, không thấy và không sửa được dữ liệu riêng của một học sinh khác. Không tìm thấy lỗ hổng.
- `web/api/engine/run.py`, `web/src/i18n/config.ts`, `web/src/lib/thong_bao/{email,push}.ts`, `.github/workflows/web.yml`.
- Tests: `tests/test_gl3_cung_truong.py`, `tests/test_gl3_cong_dong_co.py`, `tests/test_w0_dong_co_web.py`, `web/tests/gl3_dia_chi.test.ts`.

## 2026-12-25 — GL1 (web): sửa trang thông báo bị hỏng, kế hoạch audit trước khi mở web

- Lỗi: người có thông báo chưa đọc mở `/notifications` thì gặp trang lỗi. SL1 (#179) gộp trước và đã sửa lỗi này; GL1 thêm test chặn cả loại lỗi.
- Test mới đi từ mọi trang và layout qua các tệp được nhập, và báo lỗi nếu một tệp chạy trên máy chủ có `onClick`, `onChange`… Test dựng trang và `next build` không bắt được loại lỗi này.
- Kế hoạch audit GL1 đến GL8: `docs/ke_hoach/web/GL_KE_HOACH_GO_LIVE.md`.
- Tests: `web/tests/gl1_xu_ly_su_kien.test.ts`.

## 2026-12-25 — NN3 (web): bấm VI / EN thì chữ mới hiện ngay, không đợi máy chủ

- Truong: «animation transition ổn nhưng load chậm quá làm nó hơi lag. Hãy nghiên cứu để làm nội dung hiển thị nhanh hơn».
- Đo bằng Chromium thật trên trang đang chạy trước khi sửa (15 lượt bấm, 5 trang): chữ mới đợi 364 tới 750 ms, giữa là 537 ms. Khoảng một nửa là đợi máy chủ dựng lại cả trang và gửi byte đầu, phần còn lại là tải nốt, dựng trang và 90 ms chữ cũ mờ đi. Lần bấm sau không nhanh hơn lần đầu.
- Từ NN2 mỗi ô chữ đã mang sẵn chữ của ngôn ngữ kia để giữ chỗ. Nay bấm là chữ đó hiện ra ngay sau 90 ms mờ; dữ liệu của máy chủ về sau và thay vào đúng chỗ, không thấy nháy. Hiệu ứng giữ nguyên.
- Trong lúc máy chủ chưa trả lời, liên kết và biểu mẫu trên trang đã đi tới đúng bản của ngôn ngữ vừa chọn.
- `web/src/lib/ngon_ngu/{muot,doi}.ts`, `web/src/components/{GiuNgonNgu,ChuCoDinh}.tsx`, `web/src/i18n/{giu_cho,ngay_gio}.ts`, `web/src/app/giu_cho.css`, `DESIGN.md`, `.github/workflows/web.yml`.
- Tests: `web/scripts/do-cho-ngon-ngu.mjs` (đo thời gian chờ, chạy trong CI), `web/scripts/kiem-dung-yen.mjs` (chữ hiện sẵn khớp từng chữ với trang thật), `web/scripts/do-muot-ngon-ngu.mjs`, `web/tests/nn2_doi_ngon_ngu_muot.test.ts`, `web/tests/nn2_giu_cho.test.ts`.

## 2026-12-25 — NN2 (web): đổi VI / EN mượt hơn, mọi nút và khối đứng yên

- Truong: «hãy làm cho animation chuyển qua chuyển lại tiếng Anh và Việt mượt mà hơn»; «tôi không muốn layout của mấy cái nút bị dịch chuyển, các element hay object nên được đồng bộ vị trí cho dù bất cứ ngôn ngữ nào đi nữa».
- Đo bằng Chromium thật trước khi sửa (1280 và 360 px, máy thường và máy chậm 4 lần với mạng trễ 150 ms): chữ thay đột ngột khi còn đậm 100%, khối nhảy 16 tới 44 px trong một khung hình, và chiều về tiếng Việt phải tải 2 tới 4 tệp phông sau khi bấm nên chữ đổi phông trước mắt.
- Vệt chọn trượt ngay giữa VI và EN. Chữ đang đọc còn nguyên tới khi chữ mới về đủ, rồi tan ra và chữ mới hiện lên đúng chỗ đó. Nền nút, khung và hình đứng yên. Người chọn giảm chuyển động thì chữ thay ngay.
- Mỗi ô chữ chừa sẵn chỗ cho bản dài hơn trong hai ngôn ngữ (`t.giu`, `t.ghep`, `t.doan`, `t.chon`), nên nút, hàng, thẻ, bảng có cùng vị trí và kích thước ở VI và EN, trên máy tính và điện thoại, cả trong các cổng. Trình đọc màn hình, Ctrl+F và chép chữ không gặp phần chữ giữ chỗ.
- Trang đăng nhập chừa sẵn chỗ cho hộp xác minh «không phải máy», nên nút gửi mã không bị đẩy xuống khi hộp tới muộn.
- Phông của cả hai bộ chữ tải sẵn lúc máy rảnh; người bật tiết kiệm dữ liệu thì không.
- `web/src/i18n/{giu_cho,dich,dich_may_chu,ngay_gio}.ts`, `web/src/app/giu_cho.css`, `web/src/lib/ngon_ngu/muot.ts`, `web/src/components/{GiuNgonNgu,LocaleSwitch}.tsx`, mọi trang và thành phần có chữ, `DESIGN.md`, `.github/workflows/web.yml`.
- Tests: `web/scripts/kiem-dung-yen.mjs` (so khung mọi phần tử ở VI và EN, trang công khai và các cổng), `web/scripts/do-muot-ngon-ngu.mjs` (đo từng khung hình), cả hai bằng Chromium thật trong CI; `web/tests/nn2_giu_cho.test.ts`, `web/tests/nn2_doi_ngon_ngu_muot.test.ts`.

## 2026-12-25 — SL1 (web): sửa các lỗi thấy khi đi thử trọn một học kỳ

- Truong: «oke fix all of the bugs». Lỗi lấy từ buổi đi thử ngày 24/12/2026, đã kiểm lại trên main mới nhất trước khi sửa.
- Trang Thông báo không còn báo «Trang này đang gặp lỗi» khi có tin chưa đọc (học sinh, giáo viên, quản trị). Nguyên nhân: trang dựng ở máy chủ dùng một nút có gắn hàm `onClick`. Nút chung `Button` nay chỉ gắn hàm khi có việc để làm, nên trang khác không thể vấp lại.
- Chuyển giai đoạn xong, quản trị đọc được «Học kỳ đã chuyển sang nhận đăng ký.» thay vì mã `hocKy.chiTiet.ketQuaChuyen`. Nguyên nhân: tham số có chữ hoa (`giaiDoan`) bị lọc mất trên đường đi.
- Bảng cookie không còn che thanh «Quay lại / Tiếp tục» của phiếu đăng ký: khi bảng đang hiện, thanh nút đứng ngay trên bảng; trả lời xong thì về sát đáy. Thanh nút của bản chạy thử cũng vậy.
- Thanh nút của phiếu đăng ký đứng đúng chỗ ngay khi trang vừa mở, không còn rơi xuống cuối trang trong 0,2 giây đầu (`web/src/app/motion.css`: trang có thanh này chỉ mờ dần, không trượt).
- Nhật ký thao tác gọi tên cột bằng chữ thường ngày ở cả hai ngôn ngữ («Lúc tạo», «Mã học sinh»), đủ mọi cột và khoá mà nhật ký có thể ghi. Giá trị bên cạnh giữ nguyên như đã ghi.
- Chưa chọn câu lạc bộ nào thì nút «Tiếp tục» khoá và nói rõ lý do ngay trên nút. Buổi không có câu lạc bộ nào thì vẫn đi qua được.
- `web/src/app/[locale]/notifications/page.tsx`, `web/src/components/ui/Button.tsx`, `web/src/lib/portal/dieu_huong.ts`, `web/src/components/BangDongYCookie.tsx`, `web/src/app/globals.css`, `web/src/components/nhat_ky/NhatKyBang.tsx`, `web/src/components/dang_ky/DangKyForm.tsx`, `web/messages/{vi,en}.json`, `DESIGN.md`, `.github/workflows/web.yml`.
- Tests: `web/scripts/kiem-trang-cong.mjs` cùng `web/scripts/cong/may_gia.mjs` (mở cả 60 trang sau đăng nhập trên Next và Chromium thật với dữ liệu giả, chạy trong CI), `web/tests/sl1_sau_dang_nhap.test.ts`, `tests/test_sl1_ten_cot_nhat_ky.py`, `web/tests/nhat_ky.test.ts`.

## 2026-12-25 — NN1 (web): VI và EN là một trang, bấm đổi thì chỉ chữ đổi

- Truong: «can we made the en / vi in the same website? bởi vì đổi qua đổi lại giống như 2 web khác nhau».
- Nguyên nhân: ngôn ngữ nằm trong cây trang của Next (`/vi/...`, `/en/...`), nên mỗi lần đổi React bỏ cả trang cũ và dựng trang mới: bản chạy thử về bước 0, câu hỏi đang mở đóng lại, ô đang nhập mất chữ, trang nhảy chỗ.
- Nay hai ngôn ngữ dùng chung một cây trang (proxy đưa mọi địa chỉ về `/web/...`, ngôn ngữ đi trong header của yêu cầu). Bấm VI / EN thì địa chỉ đổi tại chỗ và chữ được thay trên chính trang đang mở. Vị trí đang đọc, menu, ô nhập, thứ tự nguyện vọng và bước đang chạy còn nguyên, cả trong các cổng.
- Nhớ lựa chọn: cookie `cm_ngon_ngu` (1 năm), chỉ ghi khi bấm nút. Lần sau mở web, hoặc mở một liên kết của ngôn ngữ kia, thì vẫn đúng ngôn ngữ đã chọn. Việc này đúng cả khi service worker đã chạy (từ lần vào thứ hai). Người chưa chọn và máy tìm kiếm thấy đúng ngôn ngữ của địa chỉ như trước; địa chỉ, canonical, hreflang và sitemap không đổi.
- Nút Quay lại: đổi ngôn ngữ không thêm bước vào lịch sử, và trang trước hiện bằng ngôn ngữ đã chọn.
- Sửa kèm: đổi ngôn ngữ ở trang có tham số (ngày điểm danh, bộ lọc) không còn làm mất tham số.
- Chính sách quyền riêng tư: thêm một dòng cho `cm_ngon_ngu` ở mục cookie (cần Truong duyệt vì là văn bản pháp lý; phiên bản chính sách không đổi).
- `web/src/proxy.ts`, `web/src/lib/ngon_ngu/`, `web/src/components/{GiuNgonNgu,LocaleSwitch}.tsx`, `web/src/i18n/`, mọi trang trong `web/src/app/[locale]/` (đọc ngôn ngữ bằng `getLocale()`), `web/messages/{vi,en}.json`, `DESIGN.md`, `.github/workflows/web.yml`.
- Tests: `web/tests/nn1_mot_trang.test.ts`, `web/scripts/kiem-doi-ngon-ngu.mjs` (Chromium thật, chạy trong CI), `web/tests/doi_ngon_ngu.test.ts`.

## 2026-12-25 — PX32 (web): việc chờ lâu nói đã chạy bao lâu, dòng nguyện vọng đi theo ngón tay

- Xếp thử, xếp vòng 2, gợi ý chuyển chỗ, thử một thay đổi và nhập danh sách: nói đang làm gì và đã chạy bao nhiêu giây. Không có phần trăm hay tên bước, vì máy chủ không báo tiến độ.
- Kéo thả nguyện vọng: dòng nhấc lên và đi theo ngón tay, các dòng khác nhường chỗ, số thứ tự đổi ngay trong lúc kéo; tới mép màn hình thì trang cuộn theo. Nút Lên và Xuống giữ nguyên. Người chọn giảm chuyển động không thấy hiệu ứng.
- Sửa lỗi: chạm vào nửa dưới tay cầm rồi nhích nhẹ không còn đẩy dòng xuống một bậc; đổi thứ tự sau khi cuộn trang không còn làm cả danh sách trượt; dòng «Đã lưu nháp» có chỗ sẵn nên danh sách không nhảy khi máy tự lưu.
- `web/src/components/ui/DongCho.tsx`, `web/src/components/dang_ky/DangKyForm.tsx`, `web/src/lib/hoc_ky/phieu_dang_ky.ts`, `DESIGN.md`.
- Tests: `web/tests/px32_cho_lau.test.ts`, `web/tests/phieu_dang_ky.test.ts`.

## 2026-12-25 — PX31 (web): lời báo gọi tên kết quả, lỗi chỉ cách đi tiếp

- Phiếu đã nộp nói rõ giờ nộp và hạn sửa của chính phiếu đó, dùng dữ liệu đã có; không thu thập thêm gì.
- Trang học kỳ: mười việc trước đây cùng báo «Đã lưu.» nay có câu riêng, có việc tiếp theo khi cần.
- Sửa lỗi: bảy lời xác nhận không hiện ra vì trang không nhận mã của chúng (nhắc nộp phiếu, yêu cầu và huỷ xoá dữ liệu, mở và đóng khoá khẩn, phân công và chấm bài). Nay đều hiện.
- Hơn mười lỗi thêm cách đi tiếp; không còn «không hợp lệ» hay câu trách người dùng. Năm trang trống nói bước đầu tiên hoặc nơi dữ liệu sẽ hiện.
- Văn bản pháp lý, câu đồng ý có phiên bản và câu lý do kết quả không đổi.
- `web/messages/{vi,en}.json`, `web/src/lib/portal/dieu_huong.ts`, `web/src/app/[locale]/a/[org]/hoc-ky/actions.ts`, `web/src/components/dang_ky/DangKyForm.tsx`, `DESIGN.md`.
- Tests: `web/tests/px31_cau_chu.test.ts`.

## 2026-12-24 — PX30 (web): nút gửi báo đang xử lý, xong thì báo ngay chỗ vừa bấm

- Hơn 110 nút gửi trong app dùng chung một nút: vòng quay hiện cạnh chữ sau 0,2 giây, chữ và cỡ nút giữ nguyên, bấm lần nữa không gửi thêm. Trong một biểu mẫu nhiều nút, chỉ nút vừa bấm quay.
- Phiếu đăng ký: «Đã nộp phiếu» và lỗi hiện ngay trên nút nộp ở đáy màn hình, không chỉ ở đầu trang.
- Nút đang tắt dùng một cặp màu xám chung, chữ đọc rõ; không còn làm mờ cả nút.
- Người bật giảm chuyển động thấy vòng đứng yên; trình đọc màn hình đọc «Đang xử lý». Script chưa tải xong thì biểu mẫu vẫn gửi được như cũ.
- Kiểu dấu chờ (vòng quay cạnh chữ) do Claude chọn sau khi Truong giao quyền quyết định; muốn đổi thì sửa một chỗ, `.nut-cho` trong `ui.css`.
- `web/src/components/ui/{NutGui,Button}.tsx`, `web/src/components/{BaoDangXuLy,DangMo}.tsx`, `web/src/components/dang_ky/DangKyForm.tsx`, `web/src/app/{ui,globals,bam}.css`, các biểu mẫu trong `web/src/`, `web/messages/{vi,en}.json`, `DESIGN.md`.
- Tests: `web/tests/px30_nut_gui.test.ts`.

## 2026-12-24 — PX29 (web): skeleton đúng hình từng trang, hiện ngay khi bấm

- Truong: «khi load thì phải có kiểu skeleton».
- Bảy hình khung chờ (phiếu chọn, kết quả, hàng, điểm danh, bảng, hai cột, chữ) cho mọi trang trong cổng. Tên trang và thanh mục là chữ thật, chỉ dữ liệu là vạch. Hai trang kết quả dùng một hình chung nên không hé lộ kết quả.
- Mở một cổng: khung chờ hiện sau khoảng 0,1 giây; trước đây màn hình trống tới khi máy chủ trả lời (0,8 đến 1,9 giây khi mỗi lần đọc dữ liệu mất 0,4 giây, đo trên máy với dữ liệu giả).
- Liên kết giữa các trang không nạp lại cả trang nữa. Liên kết chỉ đổi ngày hoặc bộ lọc của cùng trang vẫn nạp lại, để ô nhập của ngày cũ không còn sót.
- Lần soát đồng ý điều khoản giữ nguyên: trước khi soát xong chỉ có khung chờ, và từng trang chờ soát xong mới đọc dữ liệu. Văn bản pháp lý và câu đồng ý không đổi.
- Sau 1 giây hiện «Đang tải», sau 10 giây hiện «Vẫn đang tải trang» kèm «Tải lại». Vạch mờ ba nhịp rồi đứng yên; người bật giảm chuyển động không thấy nhịp.
- `web/src/lib/giao_dien/khung_cho.ts`, `web/src/components/trang/{KhungCho,KhungCong,DangTai}.tsx`, `web/src/components/LienKet.tsx`, `web/src/lib/dong_y/chan.ts`, `web/src/lib/auth/guard.ts`, `web/src/app/[locale]/`, `web/messages/{vi,en}.json`, `DESIGN.md`.
- Tests: `web/tests/px29_khung_cho.test.ts`, `web/scripts/soi/e_khung_cho.render.ts`.

## 2026-12-24 — PX28 (web): mọi thứ bấm được phản ứng ngay khi chạm

- Truong: «nút bằt buộc phải phản ứng dưới 0.1s mặc dù nd đã load hay chưa».
- Nút, chữ bấm được, thẻ, tab, hàng liên kết, nút hình, hàng gấp và nhãn ô chọn đậm lên một bậc ngay khi chạm (vào 0 ms, ra 150 ms). Trước đây chỉ nút lớn có phản ứng.
- Phản ứng nằm trọn trong CSS nên có cả khi script chưa tải xong. Người bật giảm chuyển động vẫn thấy bậc màu; người khác thấy thêm nút lún nhẹ.
- Liên kết vừa bấm giữ dấu cho tới khi trang sau hiện. Nút ở đầu trang và nút đóng thông báo cao đủ 48 px.
- Đo bằng Chromium, bấm từng loại nút trên trang công khai và mọi trang trong cổng, sáng và tối: chậm nhất khoảng 22 ms, trần là 100 ms. CI chạy lại phép đo này. Chưa đo trên điện thoại thật.
- `web/src/app/{bam,globals,motion,tokens,ui}.css`, `web/src/components/DangMo.tsx`, `web/src/lib/giao_dien/dang_mo.ts`, `web/src/app/[locale]/layout.tsx`, `web/src/app/global-error.tsx`, `web/src/components/trang/MoPhong.css`, `.github/workflows/web.yml`, `DESIGN.md`.
- Tests: `web/tests/px28_phan_ung_khi_bam.test.ts`, `web/scripts/kiem-phan-ung.mjs`.

## 2026-12-24 — PX27 (web): 20 định luật thiết kế có cách kiểm và nguồn trong DESIGN.md

- Truong: «Hãy research sâu hơn và lần lượt cập nhật design md», «Tôi muốn ít nhất 10 định luật cụ thể để follow», và «nút bằt buộc phải phản ứng dưới 0.1s mặc dù nd đã load hay chưa».
- Hai mục hướng dẫn mới trong `DESIGN.md`: cách giữ phản ứng dưới 0,1 giây kể cả khi script chưa tải xong, và bảy hình skeleton theo loại trang với chín quy tắc.
- `DESIGN.md` mục 8: bảng định luật cũ thành 20 luật đánh số L1 đến L20 (phản hồi và chờ, lựa chọn, kết thúc và phòng lỗi, cảm giác riêng và tích cực, màu và giao diện tối, chuyển động). Mỗi luật có quy tắc, cách kiểm, nơi áp dụng, nguồn và độ tin của bằng chứng. Quy tắc cũ được giữ và gộp vào luật tương ứng.
- Thêm danh sách chỗ giao diện hiện chưa đạt và lựa chọn còn chờ Truong (dấu chờ trên nút). Màu tối mới ghi là chưa làm, theo ý Truong. Mục 1 không còn ghi là chưa có giao diện tối.
- Chỉ đổi tài liệu, không đổi mã giao diện.
- `DESIGN.md`, `docs/ke_hoach/{TIEN_DO,SO_DANG_KY_33_MUC}.md`.

## 2026-12-24 — GG3: câu lý do kết quả viết liền mạch, web và động cơ cùng đổi

- Câu giải thích kết quả FA-DAA viết thành câu đầy đủ, nối nguyên nhân với kết quả. Mã lý do, con số, kết quả xếp, CSV header và `app.db` không đổi.
- Không nơi nào đọc ngược câu chữ. Lần xếp đã lưu trên web giữ câu cũ ở cột `reason` và được hiện nguyên văn.
- `fa_ly_do.py`, `web/messages/{vi,en}.json`, `web/tests/fixtures/ly_do_mau.json`.
- Tests: `tests/test_fa_ly_do.py`, `tests/test_fa_d7l_diem_le.py`, `tests/test_c2_ly_do.py`, `web/tests/ly_do.test.ts`.

## 2026-12-24 — GG2 (web): ít nút hơn, nút chính nổi bật, nền trắng ấm

- Truong: «cố gắng ít nút nhất có thể», «mấy cái nút đó nên nổi bật», «thêm tí viền», «màu trắng hiện tại hơi sterile, áp dụng cách google sử dụng màu trắng».
- Mỗi màn hình một nút chính; nút chỉ mở trang khác thành hàng liên kết; quay lại, huỷ, lọc và việc trong hàng thành chữ bấm được. Không bỏ chức năng hay bước xác nhận nào.
- Tiếng Anh, trang công khai, email nhắc nộp phiếu và trang mất mạng theo cùng cách viết. Câu khuyên xếp thứ tự đã được Truong duyệt.
- Viết lại khoảng 700 câu tiếng Việt: câu đầy đủ, có lý do và việc cần làm, tên giai đoạn viết thường giữa câu, viết đủ «câu lạc bộ», bỏ phần trong ngoặc ở liên kết. Khung thông báo có tiêu đề đậm và không thụt lề.
- Mọi liên kết và chữ bấm được có gạch chân («Áp dụng gạch chân đối với các liên kết ở mọi nơi»). Trang học kỳ bỏ dòng «Trên trang này» vì lặp lại các mục bên dưới.
- Nút chính cao 52 px, có viền và cạnh dưới dày hơn; nút phụ nền nhạt có viền. «Đăng nhập» ở đầu trang là nút phụ để không tranh với nút chính của trang.
- Màu nền tính theo Material 3 (SchemeNeutral, màu gốc là màu đất của logo): nền trang tone 98, khung nội dung chính trắng, vùng phụ đậm dần theo tone. Thay cho xám thuần của PX9.
- `web/src/app/{tokens,globals,ui,motion}.css`, `web/src/components/`, `web/src/app/[locale]/`, `web/messages/{vi,en}.json`, `DESIGN.md`.
- Tests: `web/tests/gg2_nut_mau.test.ts`, `web/tests/px2_che_do_toi.test.ts`.

## 2026-12-24 — GG1 (web): toàn bộ giao diện gọn, dễ đọc, giọng chuyên nghiệp

- Truong: «Audit cả website và tất cả các features để prevent lỗi UI này, dữ liệu quá tải / quá cluster», «bỏ bớt mấy cái eyebrow», «tránh chữ nhỏ quá khó đọc», «Bỏ hoàn toàn cách xưng hô thân mật».
- Mọi cổng: việc chính trước, việc ít dùng là hàng gấp có ghi tình trạng, đường dẫn gom một nhóm, hai cột ở màn hình rộng. Cảnh báo, hạn chót và lời mời đang chờ không bị gấp.
- Bỏ dòng tên trường và học kỳ trên tiêu đề (chỉ còn khi in). Chữ trên màn hình từ 15 px, bảng 16 px. «Vừa» (độ khó, tốc độ) thành «Trung bình».
- Giao diện không còn «bạn», «thầy cô», «anh chị», «con». Giữ nguyên văn bản pháp lý, câu đồng ý có phiên bản và bản nháp chờ duyệt.
- Trang kết quả học sinh ghi câu lạc bộ hiện tại trước kết quả lúc công bố. Hạn nộp vòng 2 hiện theo giờ Việt Nam (trước hiện chuỗi thô của cơ sở dữ liệu). Trang kết quả thử thách không còn truyền hàm từ máy chủ sang trình duyệt.
- `web/src/`, `web/messages/{vi,en}.json`, `web/scripts/soi/` (công cụ chụp và đo mọi trang), `DESIGN.md` mục 8 (luật 7 đến 15 và danh sách kiểm).
- Tests: `web/tests/gg1_{a,b,c,d,chung}.test.ts`.

## 2026-12-24 — BN2 (web): trang điểm danh hai cột ở màn hình rộng, công cụ soi giao diện

- Truong: «trong ảnh bên trái thì có quá nhiều blank space thừa thãi».
- Từ 64rem: bảng điểm danh bên trái; việc của buổi, trả chỗ, cả học kỳ ở cột phải (`.hai-cot`). Ngày tới: việc của buổi nằm cột chính. Điện thoại giữ thứ tự cũ.
- Đầu trang cổng sát hơn; «Đổi ngày» cùng hàng với ngày; hết khoảng trống dưới hàng «Trả chỗ». Bảng «Điểm danh gần đây» mở ra ở buổi mới nhất, cột tên đứng yên.
- `web/scripts/soi/`: dựng trang thật bằng dữ liệu giả, chụp 360 và 1280 px, ghi số đo mỗi trang.
- `web/src/app/globals.css`, `web/src/components/diem_danh/{DiemDanhClbView,LichSuDiemDanh}.tsx`, hai `page.tsx` điểm danh.
- Tests: `web/tests/bn2_diem_danh_gon.test.ts`.

## 2026-12-24 — BN2 (web): trang điểm danh một câu lạc bộ gọn lại

- Truong: «data hiện quá nhiều và cảm giác nó bị cluster lại», «Không có overexplain mấy cái quá hiển nhiên».
- Tiêu đề phần chính là ngày của buổi; ô chọn ngày nằm trong «Đổi ngày». Tên câu lạc bộ cỡ nhỏ hơn, bỏ tên trường.
- Kế hoạch, đổi phòng, báo nghỉ là các hàng gấp, mỗi lúc mở một hàng, không hàng nào mở sẵn; hàng kế hoạch cho thấy phòng và thời lượng. Điểm danh gần đây, nhật ký, ban cán sự, xác nhận hồ sơ gom vào «Cả học kỳ».
- Bảng điểm danh còn bốn cột (lớp và mã nằm dưới tên). Học sinh vắng nhiều vẫn hiện riêng, không bị gấp.
- Bỏ các câu hiển nhiên; tin báo nghỉ xem trước chỉ hiện nội dung vì tiêu đề lặp lại cùng ý. Tin gửi đi không đổi.
- `web/src/components/{cong_cu_clb,diem_danh}/`, `web/src/app/globals.css`, `web/src/app/[locale]/{t,a}/[org]/…/diem-danh/[club]/page.tsx`, `web/messages/{vi,en}.json`, `web/scripts/bn1/trang.render.ts`.
- Tests: `web/tests/bn2_diem_danh_gon.test.ts`.

## 2026-12-24 — BN1 (web): báo nghỉ một buổi hoặc đổi phòng

- Truong: «Làm báo nghỉ buổi». Trước đây giáo viên phải tự viết thông báo; trang học sinh, tệp lịch và trang điểm danh vẫn coi là có buổi.
- Trang điểm danh của câu lạc bộ: hai mục gấp «Báo nghỉ buổi này» và «Đổi phòng» dưới ô ngày, cho thấy số học sinh nhận tin và đúng nội dung tin trước khi bấm; đường tắt tới buổi tới theo lịch. Ngày không có buổi thì không gửi được.
- Buổi đã nghỉ: hiện lý do và nút «Sinh hoạt lại»; không điểm danh được (kể cả ban cán sự) nên không tính là vắng. Buổi đã qua mở lại được và không gửi tin.
- Trang chủ học sinh bỏ qua buổi nghỉ và ghi «Nghỉ 25/12» kèm lý do; trang đầu của giáo viên ghi buổi nghỉ sắp tới; tệp .ics có EXDATE.
- Thay đổi và thông báo là một giao dịch: tin bị từ chối (hạn mức 10 tin trong 24 giờ) thì không đổi gì; bấm hai lần chỉ gửi một lần.
- `web/neon/migrations/20261226120000_bn1_nghi_buoi.sql`, `web/src/components/{cong_cu_clb,diem_danh,giao_vien,hoc_sinh}/`, `web/src/lib/{lich,hoc_sinh,phan_bo,portal}/`, `web/src/app/[locale]/{cong-cu-clb/actions.ts,t/[org]/page.tsx}`, `web/messages/{vi,en}.json`, `web/scripts/bn1/`, `.github/workflows/web.yml`.
- Tests: `tests/test_bn1_nghi_buoi.py`, `web/tests/bn1_nghi_buoi.test.ts`.

## 2026-12-24 — DR1 (web): nhóm dự trữ giữ chỗ thật khi xếp

- Trước: tạo nhóm và dán mã học sinh được, nhưng không gì tới bộ xếp chỗ nên không chỗ nào được giữ.
- Nay: gắn mỗi nhóm với một câu lạc bộ có chỉ tiêu. Thành viên đã chọn câu lạc bộ đó được xét trước; điểm đạt vẫn áp dụng; chỗ không dùng về người khác.
- Không gắn nhóm nào thì đầu vào, băm đầu vào, dấu vân tay và kết quả y hệt trước. Vòng 2 và đổi câu lạc bộ không giữ chỗ.
- Số người được giữ chỗ đã chọn vượt chỉ tiêu: động cơ dừng (không tự bỏ ai), nên không cho sang giai đoạn Đã xếp.
- Quản trị bớt được từng thành viên khỏi nhóm. Gợi ý chỉ tiêu không bớt xuống dưới số chỗ đang giữ.
- Cần chạy migration trên Neon trước khi gộp.
- `web/neon/migrations/20261225130000_dr1_nhom_du_tru_clb.sql`, `dk2_so_nhap.py`, `web/api/phan_bo/{chay,goi_y_chi_tieu}.py`, `web/src/lib/{hoc_ky,phan_bo}/`, trang học kỳ, `web/messages/{vi,en}.json`.
- Tests: `tests/test_dr1_giu_cho.py`, `tests/test_dr1_dong_co.py`, `web/tests/dr1_giu_cho.test.ts`.

## 2026-12-24 — UX1 (web): lối vào của người mới

- Đóng vai người dùng mới và bấm thử phần công khai. Bấm «Đăng ký trường mới» hay «Trang phụ huynh» thì sang màn đăng nhập mà không nói vì sao; bấm lại ở đó thì đứng yên.
- Nay màn đăng nhập nói lý do, đăng nhập xong quay lại đúng trang, và ẩn liên kết trỏ về chính nó.
- Chạy thử: thanh dính chỉ hiện sau bước đầu và khi hàng nút chính đã khuất. Ô điểm nói khoảng 0 đến 10 khi gõ quá.
- Liên kết đứng riêng ở trang chủ và trang đăng nhập cao bằng nút. Thêm dấu phẩy ở phần mô tả đo lường.
- `web/src/app/[locale]/{sign-in,register-school,parent}/page.tsx`, `web/src/components/demo/DemoClient.tsx`, `web/src/app/globals.css`, `web/messages/{vi,en}.json`.
- Tests: `web/tests/ux1_loi_vao_nguoi_moi.test.ts`.

## 2026-12-24 — TH1 (web): trang chủ học sinh sau khi công bố kết quả

- Truong: «Làm trang học sinh». Trước đây trang vẫn ghi «Kết quả sẽ hiện ở đây khi nhà trường công bố» dù đã công bố.
- Đã công bố trở đi: «Câu lạc bộ của bạn», mỗi buổi một hàng (câu lạc bộ đang giữ chỗ bây giờ, thứ và giờ, buổi tới, phòng nếu giáo viên đã ghi). Việc đang chờ trả lời đứng trước; thông báo chưa đọc và đường dẫn phụ đứng sau. Lưu trữ: một dòng và đường tới kết quả.
- Sau audit giao diện vòng 1: lời mời ghi rõ câu lạc bộ, buổi và hạn trả lời (hạn sớm nhất trước); không có lịch thì buổi xếp theo thứ trong tuần; buổi tới là hôm nay hoặc ngày mai thì nói vậy.
- Hàm mới `buoi_toi_cua_toi`: chỉ phòng, từ hôm nay đến 14 ngày tới, chỉ câu lạc bộ của chính học sinh; không trả ghi chú. Chưa chạy migration thì trang chỉ thiếu phòng.
- Tab đầu của học sinh đổi tên «Đăng ký» thành «Câu lạc bộ». Ô địa điểm của giáo viên ghi rõ học sinh thấy phòng.
- `web/neon/migrations/20261225120000_th1_buoi_toi.sql`, `web/src/components/hoc_sinh/`, `web/src/lib/hoc_sinh/`, `web/src/app/[locale]/s/[org]/page.tsx`, `web/src/components/{cong_cu_clb,ket_qua}/`, `web/src/lib/{dang_ky/du_lieu,portal/tab_cong}.ts`, `web/src/app/ui.css`, `web/messages/{vi,en}.json`, `web/scripts/th1/`, `.github/workflows/web.yml`.
- Tests: `tests/test_th1_buoi_toi.py`, `web/tests/th1_trang_hoc_sinh.test.ts`, `web/tests/tab_cong.test.ts`.

## 2026-12-24 — DT6, DT8, DT9 (web): lỗi hiển thị tìm thấy khi diễn tập

- DT6: danh sách thử thách của học sinh ghi cả ngày đóng («25/12 23:32»), trước chỉ có giờ.
- DT8: nhập tệp điểm có dòng sai thì báo đúng số dòng lỗi, trước hiện mã kỹ thuật.
- DT9: trang Lịch sinh hoạt không còn tràn ngang ở 360 px (nhãn ẩn nằm trong khung bảng).
- `web/src/app/[locale]/s/[org]/thu-thach/page.tsx`, `web/src/app/[locale]/t/[org]/thu-thach/[club]/ket-qua/page.tsx`, `web/src/components/thu_thach/NhapCsv.tsx`, `web/src/lib/thu_thach/cau_loi.ts`, `web/src/app/globals.css`.
- Tests: `web/tests/dt6_sau_dien_tap.test.ts`.

## 2026-12-23 — DT1, DT2, DT3, DT5, DT7 (web): năm lỗi tìm thấy khi diễn tập học kỳ

- DT1: quản trị trường không tạo được học kỳ (báo «không đủ quyền»). Web xin trả lại dòng vừa chèn, mà quyền đọc `term` lại tra chính bảng `term` nên luôn bị từ chối. Nay chèn mà không xin trả dòng; RLS vẫn chặn người không có quyền.
- DT2: người vào trường bằng Google hay mã email không có hồ sơ tên, nên ô chọn giáo viên hiện mã. Migration tạo hồ sơ từ tên tài khoản khi vào trường và lấp người cũ. Học sinh có trong danh sách trường vẫn dùng tên trong danh sách.
- DT3: lượt gọi đầu của mỗi kết nối mới tới database coi người vừa đăng nhập như chưa đăng nhập (`auth.uid()` của Neon trả null). `app.uid()` nay đọc thẳng danh tính mà Data API đã xác minh. Đo trên nhánh Neon thử nghiệm ngay sau khi máy khởi động lại: trước, cả loạt lượt gọi đầu đều hỏng; sau, 25/25 lượt đúng.
- DT5: học sinh nộp phiếu xong mà «Việc cần làm» phía trên vẫn ghi chưa nộp. Trang nay tự làm mới sau khi nộp.
- DT7: không xếp được CLB trên web khi tên buổi có dấu cách hoặc chữ hoa («Chiều thứ Ba», «Thứ Ba», «T3»). Động cơ trả mã buổi chuẩn còn web tra theo tên gốc nên từ chối cả lần xếp. Hàm Python nay gửi kèm bảng đổi về tên gốc; hai buổi trùng mã chuẩn thì báo lỗi. Dòng kết quả, mã băm và gói tự kiểm giữ nguyên.
- `web/api/phan_bo/chay.py`, `web/src/lib/phan_bo/ket_qua.ts`, `web/src/components/dang_ky/DangKyForm.tsx`, `web/src/lib/db/rest.ts`, `web/src/app/[locale]/a/[org]/hoc-ky/actions.ts`, `web/neon/migrations/20261225{10,11}0000_dt{2_ho_so_ten,3_uid_ket_noi_moi}.sql`.
- Tests: `tests/test_c1_phan_bo_dong_co.py`, `web/tests/phan_bo.test.ts`, `web/tests/rest.test.ts`, `web/tests/dang_ky.test.ts`, `tests/test_dt2_ho_so_ten.py`, `tests/test_dt3_uid_ket_noi_moi.py`.

## 2026-12-23 — XT1 (web): xem trước câu lạc bộ trước khi mở đăng ký

- Truong chọn từ danh sách tính năng đề xuất. Học sinh đọc về câu lạc bộ đã duyệt từ giai đoạn kiểm tra trước và đánh dấu riêng câu lạc bộ quan tâm. Mặc định tắt; admin trường bật cho từng học kỳ.
- Dấu chỉ học sinh đó thấy: không ai đọc thẳng được bảng, không nhật ký, không số đếm (báo cáo kiểm bản sao lưu cũng không in, `.github/sao_luu_kiem.py`), không xuất. Dấu không đi vào ưu tiên, điểm, nguyện vọng hay huy chương.
- Người phụ trách viết mô tả và ba dòng giới thiệu (buổi thường làm, cần chuẩn bị, người phụ trách). Sao chép học kỳ chép phần giới thiệu, không chép dấu và công tắc.
- Cần chạy migration `web/neon/migrations/20261224140000_xt1_xem_truoc_clb.sql`; chưa chạy thì các trang cũ chạy như trước.
- Hộp thoại Chi tiết (cả ở phiếu đăng ký) mở giữa màn hình, từ đầu nội dung.
- `web/src/app/[locale]/s/[org]/cau-lac-bo/`, `web/src/components/xem_truoc/`, `web/src/lib/xem_truoc/`, trang học sinh, giáo viên, admin, `web/messages/{vi,en}.json`, `.github/workflows/web.yml`.
- Tests: `tests/test_xt1_xem_truoc.py`, `web/tests/xt1_xem_truoc.test.ts`.

## 2026-12-23 — GV1 (web): trang đầu của giáo viên theo giai đoạn

- Truong: «Làm trang giáo viên». Trước đây mọi giai đoạn đều hiện một phiếu thiết lập dài cho mỗi câu lạc bộ, sau khi khoá thì toàn ô xám, và không có đường tới điểm danh.
- Chuẩn bị và Kiểm tra: phiếu sửa được như cũ. Nhận đăng ký, Đã đóng cổng, Đã xếp: một câu nói đang ở đâu và tiếp theo là gì, phiếu đọc bằng chữ trong mục gấp. Xem nhu cầu: nhu cầu và tăng chỗ như cũ.
- Đã công bố trở đi: mỗi câu lạc bộ một hàng (buổi sinh hoạt, số học sinh, số buổi đã điểm danh, học sinh vắng nhiều), nút «Điểm danh», liên kết Danh sách, Thông báo, Sự kiện, Hồ sơ. Không đọc được số liệu thì nói rõ, không hiện số 0. Học kỳ lưu trữ nằm trong «Học kỳ trước».
- Thêm tab «Điểm danh» khi giáo viên có câu lạc bộ đã công bố. Ba tab nằm một hàng ở điện thoại 360px (áp dụng cho mọi cổng).
- Sau audit giao diện vòng 1: danh sách điểm danh (cả cổng quản trị) không còn bị cắt ngang trên điện thoại; hàng câu lạc bộ thấp hơn; lỗi tải số liệu và lời dặn tăng chỗ chỉ nói một lần dưới tên học kỳ; mỗi học kỳ có một câu nói đang ở đâu.
- Không đổi SQL, quyền hay bản kiosk.
- `web/src/app/[locale]/t/[org]/{page,thu-thach,diem-danh}`, `web/src/components/giao_vien/`, `web/src/lib/portal/{trang_giao_vien,tab_cong}.ts`, `web/src/app/globals.css`, `web/messages/{vi,en}.json`, `web/scripts/gv1/` (dựng trang bằng dữ liệu giả để soi giao diện).
- Tests: `web/tests/gv1_trang_giao_vien.test.ts`.

## 2026-12-23 — PX26 (web): giữ giao diện Sáng / Đêm khi đổi ngôn ngữ

- Truong báo: đang ở giao diện Đêm, đổi từ tiếng Việt sang tiếng Anh thì trang tự về giao diện Sáng.
- Nguyên nhân: trang của ngôn ngữ kia được tải sẵn khi chuột tới gần nút VI / EN. Nếu đổi giao diện sau đó thì bản tải sẵn vẫn mang giao diện cũ. Chiều ngược lại (Sáng thành Đêm) cũng bị.
- Sửa: mỗi lần layout được dựng lại, trình duyệt đặt giao diện theo cookie `cm_theme` hiện tại trước khi vẽ trang.
- `web/src/components/GiuCheDo.tsx`, `web/src/lib/giao_dien/che_do.ts`, `web/src/app/[locale]/layout.tsx`.
- Tests: `web/tests/px26_giu_giao_dien.test.ts`.

## 2026-12-23 — PX25 (web): bảng dữ liệu

- Truong: «Sửa bảng dữ liệu» (sau khi xem cách Grist, Odoo, React-admin, OpenProject làm bảng).
- Sửa lỗi in: khung bảng cao tối đa 28rem cả khi in nên danh sách dài bị cắt. Thử với 299 học sinh giả: trước in được 60 em, nay đủ 299.
- Tên cột đứng yên khi bảng cuộn. Cột số căn phải cùng tên cột ở mọi bảng của cổng quản trị, giáo viên và phụ huynh; cột STT vẫn thẳng mép trái.
- Danh sách câu lạc bộ (quản trị và giáo viên): ô tìm theo tên hoặc mã, không cần gõ dấu; lọc theo lớp; số học sinh đang hiện; nút xoá bộ lọc. Không thấy ở kiểu này mà có ở kiểu kia thì chỉ sang. Bản in theo bộ lọc và ghi rõ số học sinh đang hiện, Excel luôn đủ. Chỉ bớt dòng của dữ liệu đã đọc nên phạm vi xem của giáo viên giữ nguyên.
- Đổi chỗ: không tìm thấy thì gợi ý cách tìm khác và có liên kết xoá tìm kiếm.
- `web/src/app/globals.css`, `web/src/lib/phan_bo/danh_sach.ts`, `web/src/components/danh_sach/DanhSachXepView.tsx`, các trang có bảng, `web/messages/{vi,en}.json`.
- Tests: `web/tests/px25_bang_du_lieu.test.ts`.

## 2026-12-23 — QL3 đến QL6 (web): sửa giao diện

- Truong: «Sửa giao diện QL3-QL6».
- Điểm danh: bảng hiện đủ học sinh trên điện thoại, cả ô là vùng bấm, ô chọn dùng màu mực thay cho xanh của trình duyệt, nút lưu cách bảng. Ô ngày và nút cùng một hàng.
- Ban cán sự, xác nhận hồ sơ và danh sách sự kiện: mỗi người hoặc sự kiện một hàng, việc cần làm hoặc trạng thái nằm ở cuối hàng (điện thoại: trạng thái sự kiện xuống dòng dưới). «Xác nhận tất cả» ẩn khi không còn hồ sơ chờ.
- Đề xuất sự kiện: biểu mẫu gấp lại khi đã có sự kiện, ba ô ngắn đứng cạnh nhau. Không còn hai đường kẻ liền nhau giữa các mục.
- `web/src/app/{globals,ui}.css`, `web/src/components/cong_cu_clb/`, `web/src/components/diem_danh/DiemDanhClbView.tsx`, `web/src/app/[locale]/s/[org]/ban-can-su/page.tsx`, `web/messages/{vi,en}.json`. Không đổi SQL hay quyền.
- Tests: `web/tests/px24_luat_thiet_ke.test.ts`.

## 2026-12-23 — QL3, QL4, QL5, QL6 (web): công cụ hằng tuần của CLB

- Truong: «làm các task này» (QL3, QL4, QL5, QL6). Đây là phê duyệt cho bốn mục trước đó ghi «chưa duyệt».
- QL3: kế hoạch và nhật ký buổi (nội dung, địa điểm, thời lượng) ngay trên trang điểm danh. Ngày sắp tới chỉ ghi kế hoạch.
- QL4: ban cán sự (một trưởng, tối đa hai phó) điểm danh hộ hôm nay và 7 ngày trước, không ghi đè bản giáo viên; soạn nháp thông báo (tối đa 5 nháp chờ) để giáo viên sửa rồi gửi. Giáo viên xoá được buổi chỉ do ban cán sự ghi.
- QL5: hồ sơ tham gia (số buổi, số giờ, vai trò), giáo viên xác nhận và huỷ xác nhận được, học sinh in được. Số giờ lấy từ thời lượng ở QL3. Hồ sơ là bản chụp tại lúc xác nhận.
- QL6: sự kiện CLB đi qua đề xuất, duyệt (quản trị trường), đăng ký, điểm danh, tổng kết.
- Không mục nào đi vào phân bổ. Phụ huynh không xem được. Không đụng kiosk.
- Sửa kèm: ô chọn có tên dài không còn đẩy trang điểm danh rộng hơn màn hình 360 px.
- `web/neon/migrations/20261224{10,11,12,13}0000_ql*.sql`, `web/src/lib/phan_bo/cong_cu_clb.ts`, `web/src/app/[locale]/cong-cu-clb/actions.ts`, `web/src/components/cong_cu_clb/`, trang `{s,t,a}/…/{ban-can-su,su-kien,ho-so}`, `web/messages/{vi,en}.json`, `web/src/app/globals.css`, `.github/workflows/web.yml`.
- Tests: `tests/test_ql3_6_cong_cu_clb.py`, `web/tests/ql3_6_cong_cu_clb.test.ts`.

## 2026-12-23 — PX24 (web): luật thiết kế

- Truong: «Hạn chế các vuông bo tròn», «chỉ làm nổi bật ở những chỗ nổi bật», «thêm design law để sau khi thiết kế không bao giờ quên», «cookies nếu mà chọn xong thì phải ẩn».
- `DESIGN.md` mục 8: sáu quy tắc của Truong, bảng định luật UX (Hick, Von Restorff, Proximity, Fitts, Miller, Tesler, Peak-End) và danh sách kiểm trước khi xong. `CLAUDE.md` nhắc đọc mục này trước mọi việc giao diện. Test `px24_luat_thiet_ke` giữ phần máy kiểm được.
- Góc 2 px và 4 px thay cho 6 px và 10 px, bỏ nhãn dạng viên thuốc. Danh sách ở các cổng là hàng kẻ mảnh thay cho hộp.
- Màu: vàng chỉ còn ở bốc thăm và danh sách chờ; nút tài khoản ở đầu trang không tô màu khi đã đăng nhập; bỏ vạch màu bên cạnh ở thông báo.
- Hàng CLB có cột rộng cố định, mép trái thẳng nhau; khoảng cách giữa các mục ở cổng gọn hơn.
- Cookie: chọn xong là ẩn hẳn (trước đây thanh «Đã lưu» nằm lại mãi khi mở từ chân trang); «Chọn từng loại» thành liên kết, Từ chối và Chấp nhận vẫn ngang hàng.
- Đăng ký của học sinh: chọn hay bỏ chọn không làm thẻ xê dịch, thanh nút thẳng mép trang, «Chi tiết» thành liên kết, nhãn «Tuyển chọn» hết màu vàng. Kết quả: câu hỏi khảo sát không còn bị đường kẻ gạch ngang.
- Lời báo lỗi nói cách làm tiếp thay cho «không hợp lệ».
- `web/src/app/{tokens,globals,ui}.css`, `web/src/components/{BangDongYCookie,TaiKhoanNav}.tsx`, `web/src/components/ho_so/`, `web/messages/{vi,en}.json`.
- Tests: `web/tests/px24_luat_thiet_ke.test.ts`, `web/tests/ck1_hop_dong_y.test.ts`.

## 2026-12-23 — QL1 và QL2 (web): rà lại thiết kế

- Truong: «audit lại design của QL1 + QL2», «deslop».
- Tình hình CLB: tách «Cần xem» và «Các câu lạc bộ khác». Mỗi lý do là một câu có số thật (đã bao nhiêu ngày, giảm từ mấy xuống mấy, mấy học sinh) thay cho nhãn vàng; vàng chỉ dành cho bốc thăm. Hàng ngăn bằng đường kẻ thay cho hộp, bỏ dòng «Cần đủ 6 buổi» và số lượt lặp lại; cách tính thu vào mục mở ra.
- Hồ sơ CLB: ghi chú bàn giao lên đầu, từng ô có nhãn riêng; biểu mẫu chỉ mở sẵn khi chưa có ghi chú; câu về khảo sát chỉ hiện một lần; nối / tách hồ sơ thu vào mục mở ra. Thêm liên kết sang điểm danh.
- Điểm danh của giáo viên: hồ sơ thành một cột riêng. Trang phân bổ: nút tình hình CLB nằm chung mục Điểm danh. Vùng bấm cao ít nhất 44 px.
- `tinh_hinh_clb` trả thêm `so_ngay` (migration `20261223100000` chưa chạy trên Neon chính nên sửa tại chỗ). Ngưỡng và quyền giữ nguyên.
- `web/src/components/ho_so/{HangClb,HoSoClbView}.tsx`, `web/src/components/diem_danh/DsClbDiemDanh.tsx`, `web/src/app/ui.css`, `web/src/lib/phan_bo/tinh_hinh.ts`, `web/messages/{vi,en}.json`, `DESIGN.md`.
- Tests: `web/tests/ql1_tinh_hinh.test.ts`, `tests/test_ql1_tinh_hinh_clb.py`.

## 2026-12-23 — QL2 (web): «Hồ sơ CLB» qua các học kỳ

- Mỗi CLB có một hồ sơ (`club_goc`). Sao chép học kỳ giữ liên kết; dữ liệu cũ chỉ được nối khi tên CLB xuất hiện đúng một lần ở cả kỳ nguồn và bản sao. Admin trường nối / tách được (có nhật ký).
- Trang hồ sơ: số liệu từng học kỳ (chỉ từ khi công bố), khảo sát tuần 3 theo ngưỡng 5 câu của BS1, ghi chú bàn giao (việc làm tốt, khó khăn, gợi ý; tối đa 1000 ký tự mỗi ô). Không có tên hay mã học sinh; học sinh và phụ huynh không xem được.
- Ghi chú giữ tới khi admin trường hoặc người viết xoá; nhật ký không chép nội dung; không vào xuất nghiên cứu (LT3). Xoá dữ liệu một học sinh (LT2) không tự sửa chữ trong ghi chú, nên form dặn đừng ghi tên. Không gì ở đây đi vào phân bổ.
- `web/neon/migrations/20261223110000_ql2_ho_so_clb.sql`, `web/src/lib/phan_bo/ho_so.ts`, `web/src/components/ho_so/`, `web/src/app/[locale]/{a/[org]/hoc-ky/[term],t/[org]}/ho-so-clb/`, liên kết ở trang tình hình CLB và danh sách điểm danh của giáo viên.
- Tests: `tests/test_ql2_ho_so_clb.py`, `web/tests/ql2_ho_so.test.ts`, `tests/test_bm2_quet_definer.py` (thêm dữ liệu gieo cho hai bảng mới).

## 2026-12-23 — QL1 (web): «Tình hình CLB»

- Trang chỉ đọc cho admin trường (từ khi công bố kết quả): mỗi CLB có tỉ lệ có mặt, xu hướng 3 buổi gần nhất so với 3 buổi trước, buổi điểm danh cuối và cờ «cần xem» (lâu chưa điểm danh từ 14 ngày, tỉ lệ giảm từ 15 điểm, từ 3 học sinh và 20 % sĩ số hay vắng). CLB cần xem nằm trên, không xếp hạng.
- Thiếu điểm danh hiện là «Chưa điểm danh», không coi là CLB ngừng hoạt động. Không số nào ở đây đi vào phân bổ.
- `web/neon/migrations/20261223100000_ql1_tinh_hinh_clb.sql`, `web/src/lib/phan_bo/tinh_hinh.ts`, `web/src/app/[locale]/a/[org]/hoc-ky/[term]/tinh-hinh-clb/page.tsx`, liên kết ở trang phân bổ, `web/messages/{vi,en}.json`, `.github/workflows/web.yml`.
- Tests: `tests/test_ql1_tinh_hinh_clb.py`, `web/tests/ql1_tinh_hinh.test.ts`.

## 2026-12-23 — PX23 (web): đổi Sáng / Đêm và VN / EN mượt

- Truong: «transition of VN / EN and dark and light mode is not smooth yet».
- Sáng / Đêm: trước đây trình duyệt đổi màu riêng cho từng phần tử, nửa giây chỉ vẽ được khoảng 4 khung. Nay giao diện mới lan ra thành hình tròn từ nút vừa bấm (View Transition, 480 ms).
- VN / EN: trước đây khoảng 1,2 giây sau khi đổi, cả trang mờ rồi hiện lại và logo chạy lại, vì cờ giữ yên bị gỡ theo giờ. Nay cờ chỉ gỡ khi sang trang khác; chữ mới mờ dần đè lên chữ cũ (260 ms), vị trí cuộn trả lại ngay.
- EN sang VN trước đây đi vòng qua `/vi` rồi mới về `/`; nay đi thẳng.
- Trình duyệt chưa hỗ trợ: Sáng / Đêm đổi màu dần như cũ, VN / EN đổi ngay. Giảm chuyển động: đổi ngay. Trang của ngôn ngữ kia được tải sẵn khi chuột tới gần nút hoặc khi chạm; mạng chậm thì chờ tối đa 0,4 giây rồi thả trang.
- `web/src/lib/giao_dien/che_do.ts`, `web/src/components/{ChuyenCheDo,LocaleSwitch}.tsx`, `web/src/app/{ui,globals}.css`, `web/src/components/trang/MoDau.css`, `DESIGN.md`.
- Tests: `web/tests/px2_che_do_toi.test.ts`, `web/tests/doi_ngon_ngu.test.ts`.

## 2026-12-23 — PX22 (web): bỏ các dòng «dữ liệu minh hoạ», chữ to hơn trên màn hình lớn

- Truong: «bỏ mấy dòng dữ liệu minh họa nữa là oke. Với làm chữ to hơn xíu, hơi khó đọc trên màn hình to của tôi».
- Bỏ dòng ghi chú ở thẻ kết quả mẫu và ba phần thử trên trang chủ; hai phần thử ở trang Cách hoạt động chỉ còn câu giải thích. Lời giới thiệu «Thử xếp cả trường» nay nói đây là trường mô phỏng, vì phần đó nêu con số.
- Cỡ chữ toàn web: 18 px từ màn 1360 px, 20 px từ 1840 px, 24 px từ 2400 px (trước đây luôn 16 px). Điện thoại và màn nhỏ không đổi.
- `web/src/app/globals.css`, `web/src/components/ResultBlock.tsx`, `web/src/components/trang/*Demo.tsx`, `web/messages/{vi,en}.json`, `DESIGN.md`.
- Tests: `web/tests/px5_mo_phong.test.ts`, `web/tests/px9_trang_chu.test.ts` (đổi theo yêu cầu).

## 2026-12-23 — PX21 (web): thêm khối cơ bản và chuyển động ở trang chủ

- Truong: «Thêm animation nữa, nhìn hơi đơn giản, thêm modern primitive».
- Quanh logo có sáu khối phẳng: bật lên khi vào trang, đung đưa dưới 5 giây rồi nghỉ, trôi theo chuột xa gần khác nhau, tản ra khi cuộn.
- Dải gạch hình học mới dưới các ô lợi ích: mười hai ô, xoay vào chỗ khi cuộn tới, xoay một góc vuông khi rê hoặc chạm. Hai mươi cột chấm mọc từ dưới lên; khối ở góc ô trượt vào.
- `web/src/components/trang/DaiHinh.tsx`, `TheoChuot.tsx`, `KhoiHinh.css` (mới), `LogoLon.tsx`, `LogoLon.css`, `MoDau.css`, `web/src/app/[locale]/page.tsx`, `DESIGN.md`. Không thêm thư viện; giảm chuyển động thì mọi hình đứng yên.
- Tests: `web/tests/px21_khoi_hinh.test.ts`; `web/tests/px9_trang_chu.test.ts` (mô tả logo nay nằm ở `TheoChuot.tsx`).

## 2026-12-23 — PX20 (web): logo mở ra khi vào trang, các mục hiện nhẹ khi cuộn

- Truong: «thêm một tí animation UX UI, cho trang đầu giới thiệu luôn. Còn lúc scroll nên có một tí UX nhẹ thôi».
- Vào trang: nền logo nở, tia vẽ từ phiếu tới từng câu lạc bộ, tên bật lên lần lượt, câu lạc bộ được chọn nhấn một nhịp (chạy một lần, dưới 2 giây). Rê hoặc nhấn tên câu lạc bộ thì phóng nhẹ hoặc lún. Tiêu đề và nút không chờ hiệu ứng.
- Cuộn: mỗi mục trượt lên một chút và rõ dần; hai khối sau logo trôi nhẹ. Thay quy tắc «hình tĩnh» (PX17) và «không hiện dần khi cuộn» (PX9) theo yêu cầu mới; `motion.css` không đổi.
- `web/src/components/trang/MoDau.css` (mới), `LogoLon.tsx`, `LogoLon.css`, `DESIGN.md`. Không thêm thư viện hay JavaScript.
- Tests: `web/tests/px20_mo_dau.test.ts`; `web/tests/px9_trang_chu.test.ts` đổi tên một ca.

## 2026-12-23 — PX19 (web): khối hình, phóng to nhỏ và phản hồi khi chạm ở trang chủ

- Truong: «thêm một tí animation… modern primitive, zoom to nhỏ và positive feedback khi chạm vào».
- Mỗi ô nhỏ có một khối phẳng ở góc (tròn, vuông, bán nguyệt, tam giác, thoi). Rê chuột: ô và khối phóng nhẹ. Chạm: ô lún rồi nảy lên, khối nở ra và chuyển xanh, nhãn «Trúng nguyện vọng 2» nảy, hai mươi cột chấm nhún thành sóng. Nút ở phần mở đầu và phần đăng ký trường cũng phóng nhẹ và nảy.
- `web/src/components/trang/LuoiCham.tsx`, `ChamNay.css` (mới), `LoiIch.tsx`, `DESIGN.md`. Không thêm thư viện. Vuốt để cuộn không tính là chạm; giảm chuyển động thì chỉ đổi màu.
- Tham khảo cách làm (tự viết lại, không chép mã): Tommyapi/tommy-motion, MaggieAppleton/maggieappleton.com-V3 PR 261, Manjil100/tactile-ui.
- Tests: `web/tests/px19_cham_nay.test.ts`.

## 2026-12-23 — PX18 (web): lời các ô lợi ích ở trang chủ theo ảnh Truong đánh dấu

- Bỏ hẳn ba dòng bị gạch: «Hết hạn nộp mới xếp…», «Phụ huynh hỏi…», «Dữ liệu mô phỏng…» (dòng cuối chỉ bỏ ở ô lợi ích; mô phỏng cuối trang vẫn ghi).
- Viết lại theo lựa chọn của Truong: nhãn «Trúng nguyện vọng 2», dòng phiếu theo lớp, dòng bốc thăm, tiêu đề «Phần mềm chạy offline bảo mật». Câu so sánh ở ô lớn không còn nêu con số và xuống dòng trước «ClubMatch».
- Truong: câu liền, không phẩy giữa câu; «thay bạn bằng học sinh và optimize spacing». Tiêu đề các ô nhỏ viết lại cho vừa một dòng trên máy tính.
- `web/messages/{vi,en}.json`, `web/src/components/trang/LoiIch.tsx`, `web/src/app/globals.css` (ô lớn bớt một hàng; tiêu đề ô nhỏ dùng hết bề ngang, không chia đều hai dòng).
- Tests: `web/tests/px9_trang_chu.test.ts` (ca PX14 đổi theo yêu cầu: ô này không nêu con số; nơi còn nêu con số vẫn phải ghi mô phỏng).

## 2026-12-23 — PX17 (web): logo mở ra ở phần mở đầu trang chủ

- Truong khoanh chỗ trống bên phải phần mở đầu («bên này trống quá»), xem mười mẫu rồi chọn: «Sử dụng thiết kế 1 gốc đi… Thêm một chút modern primitive nữa là oke».
- `web/src/components/trang/LogoLon.tsx`, `LogoLon.css` (mới): logo phóng lớn, phiếu nguyện vọng ở giữa nối tới mười câu lạc bộ; thêm một hình tròn nhỏ và một hình vuông phẳng phía sau. Hình tĩnh, không bóng, không chuyển động, chỉ dùng màu trong bộ token nên có sẵn giao diện Đêm.
- Chữ trong hình giữ cỡ, không co theo hình; màn hẹp nhất (320 px) chỉ ghi tên ba nguyện vọng, còn lại là chấm.
- `web/src/app/globals.css`: từ 1152 px hình đứng cạnh tiêu đề, từ 768 px đứng cạnh lời dẫn, điện thoại thì nằm dưới các nút. `web/src/app/[locale]/page.tsx`, `web/messages/{vi,en}.json`, `DESIGN.md`.
- Tests: `web/tests/px9_trang_chu.test.ts` thêm PX17.

## 2026-12-22 — CT2 (web): gợi ý chỉ tiêu, bảng nhu cầu và ô tăng chỗ

- Truong: «Làm gợi ý chỉ tiêu». Trước đây web không có chức năng này, và giai đoạn «Xem nhu cầu» không có chỗ nào để xem nhu cầu hay tăng chỗ.
- `web/api/phan_bo/goi_y_chi_tieu.py` (mới): đề xuất chuyển chỗ theo luật CT1 (`chi_tieu_ct1.py`, không đổi), giữ nguyên tổng chỗ từng buổi, rồi xếp lại cả trường sau từng bước bằng chính `run_pipeline` ở chế độ huy chương, cùng hạt giống. Học sinh chưa đạt điểm sàn không tính là nhu cầu. Đầu vào là gói ẩn danh của lần đã công bố (BM4).
- `web/api/phan_bo/chay.py`: tách `mo_va_nap` ra khỏi `xep` để dùng chung; kết quả `xep` không đổi. `web/vercel.json` khai báo hàm mới.
- Trang `goi-y-chi-tieu` của quản trị (sau công bố), chỉ đọc, không có nút áp dụng. Truong: «copy từ phần mềm kiosk offline và tinh chỉnh lại»: dựng lại theo màn CT1 của kiosk, đủ năm khung (khuyến nghị và bốn ô số, từng bước kèm hình và lý do, tự thử, thiếu / thừa chỗ, bảng đề xuất) trong `web/src/components/phan_bo/`. Khác kiosk cho hợp web: khung trang hiện trước, kết quả gửi sau; tự thử tại chỗ; CSV tải bằng trình duyệt; bảng đổi chỗ gộp theo câu lạc bộ, không có tên học sinh; màu bớt chỗ là cam đất vì vàng dành cho số bốc thăm; có giao diện Đêm và điện thoại.
- Giai đoạn «Xem nhu cầu»: quản trị và người phụ trách thấy số học sinh chọn đầu tiên / có chọn và tăng được số chỗ (`web/src/lib/hoc_ky/nhu_cau.ts`, `TangCho.tsx`). Quyền và luật chỉ tăng vẫn do RLS và `guard_club`.
- Migration `web/neon/migrations/20261222100000_ct2_nhu_cau_clb.sql`: chỉ thêm hàm đọc `nhu_cau_clb`. Chưa chạy thì ô tăng chỗ vẫn dùng được, chỉ thiếu số đếm.
- Kiosk: màn «Gợi ý chỉ tiêu» không đổi.
- Kiosk, lỗi có sẵn do CI bắt được: ở thẻ Quản lý, menu «Thêm ▾» vừa mở thì tự đóng khi dữ liệu về muộn; `js/05_quan_ly.js` nay chỉ đóng menu khi người dùng chọn xong (`tests/test_giao_dien_diem_chuan.py`).
- Tests: `tests/test_ct2_goi_y_web.py`, `tests/test_ct2_nhu_cau.py`, `web/tests/ct2_goi_y_chi_tieu.test.ts`, `web/tests/ct2_trang.test.ts`.

## 2026-12-22 — PX16 (web): chấm rơi như cát trong hình cả trường

- Truong: «I want this one to have an UI like sand falling», rồi chọn «Làm gộp ý 1, 2, 3» trong mười ý tưởng.
- Rơi có trọng lực: hạt nhanh dần, hàng dưới đầy trước, nảy nhẹ khi chạm đáy, đổi màu đúng lúc có chỗ. Tràn miệng cột: cột đầy thì hạt bị từ chối bật lên khỏi miệng; hạt bị thế chỗ bật ra khi bạn thế chỗ tới nơi. Theo dõi một hạt: bạn đang chọn (hoặc chấm «Bạn») vào chỗ sau cùng và để lại vệt mờ qua từng câu lạc bộ đã thử.
- `web/src/lib/demo/cat_roi.ts` (mới): hàm thuần tính đường đi và thời điểm; ai vào đâu vẫn do `runDemo`, engine không đổi. `web/src/components/trang/CaTruongDemo.tsx`: dùng Web Animations có sẵn của trình duyệt, không thêm thư viện; «Dừng» thì cát đứng yên giữa chừng, bấm tiếp thì rơi tiếp; bấm trúng được cả hạt đang rơi. `MoPhong.css`, `DESIGN.md`.
- Không tự chạy; ai bật giảm chuyển động thì thấy ngay kết quả. Cả lượt khoảng 15 giây (trước đây khoảng 8 giây).
- CI của PR này lộ một lỗi có sẵn ở kiosk (A13.12): bấm F5 đôi khi làm máy chủ dự phòng tắt. `browser_host.py`: ghi giờ báo đóng trước khi trả lời, và trang mới trùng đúng thời điểm báo đóng cũng tính là tải lại (đồng hồ Windows nhảy khoảng 16 ms). `tests/test_a13_12_browser_host.py` thêm hai ca tái hiện.
- Tests: `web/tests/px5_mo_phong.test.ts` thêm PX16 (đi đúng chỗ cũ tới chỗ mới ở mọi vòng, rơi nhanh dần, không cắt qua cột bên cạnh, cột đầy rồi mới tràn, hạt theo dõi vào sau cùng).

## 2026-12-22 — PX15 (web): khoảng cách, chữ xám và demo giáo viên theo ảnh Truong gửi

- Truong: bỏ dòng «Trường được lợi gì»; khoảng cách chưa ổn, giao diện chưa mượt; «Thử làm giáo viên, bấm tên học sinh để ĐỌC lý do», không để ngoặc rớt dòng, Việt và Anh đồng bộ; chữ xám nổi bật hơn.
- `web/src/app/[locale]/page.tsx`: tiêu đề mục lợi ích chỉ còn cho trình đọc màn hình.
- `web/src/components/trang/demo_chung.tsx`: tên kèm điểm hoặc số bốc thăm trong ngoặc luôn cùng một dòng. `LoTrinh` có `khong` (mặc định không có) để liệt kê câu lạc bộ không chọn.
- `HocSinhDemo.tsx`, `ThayCoDemo.tsx`, `MoPhong.css`: bớt khoảng trống trong thẻ kết quả, hai nút cạnh nhau, danh sách tên cao bằng thẻ lý do, câu trả lời mới hiện dần 200 ms, chiều cao không đổi ở máy tính lẫn điện thoại.
- `web/src/app/globals.css`, `ui.css`, `layout.tsx`: tiêu đề demo đứng yên khi cuộn, màn vừa xếp một cột, cuộn mượt tới mục (tắt khi giảm chuyển động).
- `web/src/app/tokens.css`, `DESIGN.md`, `web/public/offline.html`: chữ phụ đậm hơn (8,8:1 lên khoảng 11,7:1), áp dụng cả gợi ý và nhãn nhỏ trên toàn trang web.
- Tests: `web/tests/px9_trang_chu.test.ts` thêm PX15.

## 2026-12-22 — PX14 (web): lợi ích và tính năng lên đầu, phần tự thử xuống cuối

- Truong: «Hãy để phần thử nghiệm ở cuối cùng, phần đầu thì hãy cho ng dùng bt lợi ích và pitch về tính năng… Tính năng nổi bật nhất ô to nhất».
- `web/src/components/trang/LoiIch.tsx` (mới): bảy ô lợi ích; ô lớn nhất là xếp cả trường trong một lần, kèm hình tĩnh 20 câu lạc bộ dựng từ `ca_truong.ts` (dữ liệu mô phỏng, có ghi rõ); ô nhì là lý do cho từng học sinh.
- `web/src/app/[locale]/page.tsx`: mở đầu, lợi ích, lối vào, đăng ký trường, rồi ba demo ở cuối. Mục năm câu hỏi của trường gộp vào các ô. `web/src/app/globals.css`, `web/messages/{vi,en}.json`, `DESIGN.md`.
- Rút chữ theo Truong («hơi nhiều chữ, bạn rút gọn lại được không»): mỗi ô một câu ngắn, ba lối vào ở đầu trang chỉ còn liên kết, `ResultBlock` có `gon` (mặc định như cũ).
- Chỉnh khoảng cách theo ảnh Truong gửi: hình chấm thẳng lề với tiêu đề, ba ô bên phải cao bằng ô lớn, phần đầu trang tách khỏi mục lợi ích. Phần đầu trang thành mục riêng, cao trọn màn hình đầu tiên, tiêu đề to hơn, có đường kẻ ngăn với mục lợi ích.
- Tests: `web/tests/px9_trang_chu.test.ts` thêm PX14 (thứ tự trang, ô lớn nhất, nhãn dữ liệu mô phỏng).

## 2026-12-22 — PX13 (web): sửa theo người dùng thử đóng vai (vòng 1)

- Truong nhờ một phiên khác đóng vai người dùng; đây là AI đóng vai, không phải khảo sát.
- Trang đầu: hình cả trường chuyển lên ngay sau phần đầu, cột có tên, giải thích tại chỗ các bạn chưa có chỗ, bảng đối chiếu với cách ai nhanh thì được (ghi cả chỗ cách kia hơn). `HocSinhDemo`: chọn điểm Robot, nộp sau cùng, so ngay với ai nhanh thì được.
- `BangDongYCookie.tsx`: bản tóm tắt còn một dải thấp; từ chối và chấp nhận vẫn cùng kiểu, cùng cỡ; bản đầy đủ ở «Chọn từng loại».
- Vòng 2: bảng đối chiếu nằm ngay dưới các chấm, có khung sẵn trước khi chạy; tên cột có cả trên điện thoại; hình cả trường bỏ khung xám; khi hai cách ra như nhau thì nói thẳng; phần đầu trang ghi đây là dự án nghiên cứu của học sinh.
- Vòng 3: câu kết của hình cả trường nêu luôn số bạn đổi câu lạc bộ; giải thích câu lạc bộ tự do; nói số bốc thăm nhỏ được xét trước; bỏ từ «hạt giống», «mã cam kết» ở trang đầu; bước 3 ngắn lại. `SoSanhDemo` chuyển sang «Cách hoạt động» vì trang đầu đã có bảng đối chiếu; trên điện thoại demo đầu đứng trước các liên kết phụ.
- Vòng 4: phiếu nộp ở demo đầu thành chấm «Bạn» trong hình cả trường (`web/src/lib/demo/phieu_ban.ts`, chỉ trong bộ nhớ trang; `themBan`); con số ở câu kết to hơn; lời giải thích các chấm còn lại chuyển xuống dưới hình; ghi rõ demo chưa kể huy chương.
- Vòng 5 (cuối): đổi câu dẫn sang hình cả trường, nói rõ đó là ví dụ khác và vì sao con số lệch theo phiếu. Điểm phiên thử qua năm vòng: phó hiệu trưởng 7 lên 8, học sinh 5 lên 7, giám khảo 6 lên 7.
- Bên soát: câu về bốc thăm chỉ hứa điều kiểm tra được (con số tạo dãy bốc thăm, không phải cả dãy); hộp cookie nói đúng thứ được ghi (bỏ «trang tải chậm», thêm ba mốc vào mã, mở phiếu, nộp phiếu) và nhắc cookie thiết yếu luôn bật; thẻ mẫu và bước 3 nhắc huy chương trước số bốc thăm.
- Lý do trong hình cả trường không đổi giữa chừng; thẻ kết quả mẫu khớp với lời về số bốc thăm.
- Tests: `web/tests/px5_mo_phong.test.ts` thêm PX13 (bảng đối chiếu, vai nộp sau cùng, bằng điểm thì xét bốc thăm).

## 2026-12-22 — PX12 (web): năm demo nhỏ thay bảng ghế

- Truong: «Cái demo còn đang hơi ngượng ngạo», rồi chọn bảy trong mười ý tưởng; gom thành năm demo, mỗi demo một việc.
- Trang đầu (`web/src/app/[locale]/page.tsx`): `HocSinhDemo` (tự xếp nguyện vọng, nộp, xem vào đâu và vì sao), `SoSanhDemo` (ai nhanh thì được so với ClubMatch, đổi giờ nộp), `ThayCoDemo` (bấm tên học sinh để xem lý do).
- Trang Cách hoạt động (`how-it-works/page.tsx`): `ClbDemo` (câu lạc bộ đủ chỗ, ai phải nhường) và `CaTruongDemo` (800 học sinh, 20 câu lạc bộ, dữ liệu mô phỏng ghi rõ); phần kết quả mẫu dùng `XemTruocSanPham`.
- `web/src/lib/demo/`: thêm `duong_di.ts`, `nhanh_tay.ts`, `ca_truong.ts`; kết quả đều từ `runDemo`, engine không đổi. Xoá `GsMoPhong*` của PX11. `web/src/components/trang/MoPhong.css`: chiều cao cố định theo SP1.
- Tests: `web/tests/px5_mo_phong.test.ts` thay các ca về cách tải bảng ghế bằng ca PX12 (đường đi khớp kết quả kiosk ở 3 tình huống; mọi thứ tự nộp cho cùng kết quả; cả trường không vượt chỗ).

## 2026-12-22 — PX11 (web): làm lại trang đầu và mô phỏng Gale–Shapley

- Truong: «mấy cái slogan quảng cáo còn hơi dở… hãy redesign landing page», «mô phỏng gale shapley có thể được thiết kế tốt hơn». Lời văn viết lại theo ba câu hỏi của Harry Dry (hình dung được không, kiểm chứng được không, nơi khác nói y vậy được không); không thêm số liệu, lời khen hay khách hàng bịa.
- `web/src/app/[locale]/page.tsx`: tiêu đề «Đăng ký câu lạc bộ, không cần nhanh tay.» (Truong chọn từ mười câu); bảng ghế ngay dưới; rồi màn hình học sinh, năm câu trường hay bị hỏi, lối vào theo vai, đăng ký trường.
- `web/src/components/trang/GsMoPhong.tsx`, `.css`, `GsMoPhongLazy.tsx`: thay sơ đồ chấm và đường bằng bảng ghế (mỗi cột một câu lạc bộ, đúng số chỗ, học sinh trượt vào hoặc bị đẩy ra); 6 khung thay cho từng sự kiện; bấm một bạn để xem lý do. Có sẵn trong HTML, tự chạy một lần khi hiện ra; người chọn giảm chuyển động thì không tự chạy.
- `web/src/lib/demo/khung.ts` (mới): gộp sự kiện của `runDemo` thành khung; `engine.ts` chỉ thêm `export` cho `order`, không đổi thuật toán.
- Tests: `web/tests/px5_mo_phong.test.ts` thêm PX11 (khung cuối khớp engine và kết quả kiosk ở cả 3 tình huống, không vượt số chỗ, khớp `viewAt`); ca «chỉ tải khi gần màn hình» và «danh sách tĩnh khi giảm chuyển động» đổi theo thiết kế mới.

## 2026-12-22 — PX10 (web): rà toàn bộ câu chữ, bỏ câu thừa và câu ngượng

- Truong: «quét toàn bộ các phrasing và các câu trên website, bao gồm cả ở các tab tính năng… sửa các câu thừa thãi và các câu có phrasing có vẻ ngượng». Đã đọc cả 2.282 chuỗi mỗi ngôn ngữ; sửa khoảng 720 câu tiếng Việt và 490 câu tiếng Anh ở mọi trang (công khai, học sinh, giáo viên, quản trị, phụ huynh).
- Sửa lỗi gọi nhầm người: sau PX3-FIX1, hơn 20 câu của giáo viên và quản trị gọi học sinh là «bạn»; nay là «học sinh». Giáo viên được gọi thống nhất là «thầy cô».
- Thống nhất từ: giai đoạn «Khiếu nại» (không còn «phúc khảo»), chính tả «khoá, xoá, huỷ, uỷ»; tiếng Anh dùng «session», «registration», «waiting list», «Free club», «seat». Bớt từ kỹ thuật ở trang quản trị.
- `web/src/lib/thong_bao/email.ts`: thư nhắc 48 giờ ghi «Còn dưới 2 ngày» (trước ghi «Còn 2 ngày»). `web/public/offline.html` ngắn lại.
- Giữ nguyên: văn bản pháp lý (quyền riêng tư, điều khoản, thoả thuận dữ liệu), hộp cookie, và `ketQua.lyDo` tiếng Việt (khớp từng chữ với phần mềm trên máy trường). Không đổi khoá, tham số hay logic.
- Tệp: `web/messages/{vi,en}.json`, `web/src/lib/thong_bao/email.ts`, `web/public/offline.html`. Tests: `web/tests/tu_vung.test.ts` (thêm nhóm PX10).

## 2026-12-22 — PX9 (web): trang đầu có nút đăng nhập và lợi ích, trang đăng nhập nằm giữa, bớt «vẻ AI»

- Truong: «trang đăng nhập trên desktop cũng phải được căn ở giữa», «trang đầu tiên phải có nút đăng nhập và trải nghiệm rõ ràng», «phải có lợi ích», «deslop trang web». Bốn lựa chọn Truong duyệt: giữ cam ở logo và đổi nền; nói với nhà trường trước; nút Đăng nhập + Chạy thử; bớt hiệu ứng, dùng hình sản phẩm, viết lại chữ, rút gọn trang.
- Trang chủ `web/src/app/[locale]/page.tsx`: tiêu đề nêu lợi ích, nút «Đăng nhập» (đã đăng nhập thì «Trang của tôi»), «Chạy thử», lối vào bằng mã cá nhân và đăng ký trường; bốn lợi ích cho nhà trường; mỗi nhóm giáo viên / học sinh / phụ huynh một dòng. Hình đầu trang là phiếu nguyện vọng và kết quả với dữ liệu mẫu (`web/src/components/trang/XemTruocSanPham.tsx`). Phần dành cho giám khảo chuyển sang trang Nghiên cứu; bốn bước đã có ở «Cách hoạt động» nên bỏ khỏi trang chủ.
- `web/src/app/globals.css`: `.auth-page` là một cột hẹp giữa màn hình (đăng nhập, vào bằng mã, tham gia, đăng xuất, đồng ý). Màn hẹp: nút tài khoản luôn ở đầu trang, sáng / đêm và ngôn ngữ vào menu, logo không còn bị ép mất. Hộp cookie nhỏ lại (góc phải trên màn rộng), hai nút từ chối / chấp nhận vẫn ngang hàng.
- `web/src/app/tokens.css`, `DESIGN.md`: màu trung tính là xám thuần ở cả hai giao diện; `che_do.ts`, `manifest.ts`, `global-error.tsx`, `offline.html` theo cùng màu.
- `web/src/app/motion.css`: bỏ chữ lấp lánh, đốm sáng, thẻ nghiêng, nút hút chuột, vệt viền, quầng sáng, hiện dần khi cuộn, thanh tiến độ cuộn; xoá các thành phần tương ứng và `web/src/lib/chuyen_dong/tro_chuot.ts`.
- Tests: mới `web/tests/px9_trang_chu.test.ts`; `chuyen_dong.test.ts`, `px2_che_do_toi.test.ts` bỏ ca của phần đã xoá (hiệu ứng theo con trỏ, băng màu sét), `ung_dung_cai_dat.test.ts` theo màu mới. Mọi ca tương phản WCAG giữ nguyên.

## 2026-12-21 — SP1 (web): khoảng cách cố định khi chuyển chế độ, tab, trang

- Truong: «make the spacing constant… 10x more constant, especially when switching between modes or tabs». `web/src/app/globals.css`: `html { scrollbar-gutter: stable }` (thanh cuộn không làm nội dung nhảy ngang giữa trang dài và ngắn); `body` là cột cao tối thiểu `100dvh`, `main` co giãn, chân trang luôn nằm đáy (trang ngắn như /vao không bị chân trang trôi lên).
- Đo trong Chromium thật (`/vi`, `/vi/dang-nhap`, `/vi/faq`, `/vi/vao`, sáng và đêm): chiều cao tài liệu, header (65 px) và lề `.wrap` giống hệt giữa hai chế độ; /vao chân trang chạm đáy (800 = 800).
- `DESIGN.md` mục 7 «Stability Rules (SP1)»: 10 luật cho mọi thành phần mới (token khoảng cách, sáng/đêm cùng hình học, trạng thái không đổi hộp, tab cố định, chừa chỗ nội dung đến muộn, khung trang, số tabular, kiểm đo).
- Test mới `web/tests/sp1_khoang_cach_co_dinh.test.ts` (4): có `scrollbar-gutter`, bố cục cột, bộ token đêm không đổi `--s/--fs/--lh/--r/--tap`.

## 2026-12-21 — PX3-FIX1 (web): xưng hô trung tính về tuổi, «em» → «bạn» / «học sinh»

- Truong: «Change em into a more age neutral term». `web/messages/vi.json`: mọi chỗ xưng «em» với người dùng (≈250 chuỗi: trang kết quả, đăng ký, thử thách, thông báo, lỗi, cookie, chính sách quyền riêng tư) đổi thành «bạn»; chỗ «em» là danh từ chỉ học sinh (giao diện thầy cô và quản trị: «{n} em», «từng em», «mỗi em», «em này», «số em»…) đổi thành «học sinh». Giữ nguyên «trẻ em» (thuật ngữ pháp lý của Nghị định 13/2023) và tên tham số `{em}` của chuỗi.
- Sửa tay các câu đổi máy móc dễ nhập nhằng (vd. «kết quả của bạn hay của người khác»). `DESIGN.md`: ví dụ tiêu đề «Kết quả của bạn».
- Tests: `web/tests/tu_vung.test.ts` (PX3 từng khoá giọng «em»; nay khoá ngược lại: không chuỗi nào còn xưng «em», trừ «trẻ em»), cập nhật câu mong đợi ở `lam_bai_thanh_phan`, `thu_thach_thanh_phan`, `vao_loi_vao`. Không đổi tiếng Anh và kiosk Python.

## 2026-12-21 — PX2-FIX2 (web): chỉ còn hai giao diện, Sáng (mặc định) và Đêm; đổi mượt

- Bỏ chế độ «theo thiết bị»: `web/src/lib/giao_dien/che_do.ts` chỉ có `light` / `dark`; cookie `cm_theme` thiếu, rỗng hoặc giá trị lạ (kể cả cookie cũ `system`) là SÁNG. `web/src/app/tokens.css` bỏ khối `@media (prefers-color-scheme: dark)`: máy đang để tối vẫn hiện sáng cho tới khi người dùng bấm. Layout luôn đặt `data-theme` và `<meta name="theme-color">` theo cookie (`MAU_THANH`), nên không nháy khi tải trang. Nút ở đầu trang đổi qua lại Sáng ⇄ Đêm (`ChuyenCheDo.tsx`, bỏ khoá dịch `px2.system`).
- Chuyển mượt: `datCheDo` bật lớp `doi-giao-dien` trên `<html>` ~0,4 giây (CSS `globals.css` chạy chuyển nền, chữ, viền, bóng 350 ms) rồi gỡ; đồng thời cập nhật màu thanh địa chỉ. Người dùng chọn «giảm chuyển động» thì đổi ngay, không gắn lớp.
- Tests: `web/tests/px2_che_do_toi.test.ts` (cập nhật theo yêu cầu mới: hai chế độ, mặc định sáng, một khối đêm, lớp chuyển mượt; các ca tương phản WCAG giữ nguyên), `web/tests/ung_dung_cai_dat.test.ts` (màu thanh địa chỉ sáng vẫn phải khớp manifest). Chromium thật: hệ thống tối + chưa có cookie = sáng; bấm đổi chạy qua 24 sắc trung gian rồi gỡ lớp; tải lại giữ Đêm ngay từ máy chủ; giảm chuyển động đổi ngay.

## 2026-12-21 — CK1 (web): hộp đồng ý cookie và đo lường; PostHog chỉ chạy khi đã đồng ý

- Lỗ hổng tìm thấy: chính sách quyền riêng tư viết «PostHog chỉ bắt đầu sau khi bạn đồng ý» nhưng `PhanTich.tsx` tải PostHog ngay cho mọi người không gửi tín hiệu «không theo dõi» (không hỏi). Nay khớp lời văn: mặc định TẮT, chỉ chạy khi có đồng ý còn hạn.
- Mới `web/src/lib/dong_y_cookie/dong_y.ts` (hàm thuần): cookie `cm_dong_y` dạng `v1.pt0.t<giây>`; sai khuôn / sai phiên bản / quá 180 ngày / thời điểm ở tương lai = hỏi lại (không bao giờ coi là đồng ý); GPC và DNT luôn thắng.
- Mới `web/src/components/BangDongYCookie.tsx` (hộp: «Từ chối tất cả» và «Chấp nhận tất cả» cùng cỡ, cùng kiểu, cạnh nhau; «Chọn từng loại» với ô đo lường không tick sẵn; lời nhắc em dưới 16 tuổi hỏi phụ huynh; không chặn trang) và `NutCaiDatCookie.tsx` (nút «Cài đặt cookie» ở chân trang, rút lại dễ như đồng ý).
- `web/src/components/PhanTich.tsx`: qua cổng `duocDoLuong`; đổi lựa chọn có hiệu lực ngay (đồng ý thì tải, rút lại thì `opt_out_capturing`, không cần tải lại trang).
- `web/messages/{vi,en}.json`: nhóm `ck`, `footer.cookie`, mục chính sách «Cookie và bộ nhớ trên máy của em» liệt kê MỌI cookie mã đặt (cm_tb, cm_ma_moi, cm_goi_y_gan, cm_gan_loi, cm_su_kien_vao, cm_theme, cm_dong_y, phiên Neon Auth, Cloudflare Turnstile). `NS_CHUNG` thêm `ck`, `footer`. Không đổi `PHIEN_BAN_QUYEN_RIENG_TU` (không bắt người đã đồng ý làm lại).
- Tests: `web/tests/ck1_dong_y_cookie.test.ts` (22: 16 tình huống cookie hỏng / hết hạn / sửa tay), `ck1_hop_dong_y.test.ts` (10, jsdom: hộp, ngang hàng, GPC, rút lại), `ck1_phan_tich_dong_y.test.ts` (6: chưa trả lời / từ chối / GPC / đồng ý / rút lại / đồng ý lại), `ck1_chinh_sach_cookie.test.ts` (9: chính sách phải liệt kê mọi cookie `cm_*` trong mã; không có bên theo dõi thứ ba). Kiểm tra bằng Chromium thật: 0 yêu cầu tới PostHog trước khi đồng ý và sau khi từ chối; sau khi đồng ý PostHog khởi động; CSP 0 vi phạm / 36 trang.
- Văn bản vẫn là BẢN NHÁP chờ luật sư (xem PR: «Needs Truong»).

## 2026-12-21 — VAO-LINK (web): trang đăng nhập có lối vào «Vào bằng mã cá nhân» và «Đăng ký trường mới»

- `web/src/app/[locale]/sign-in/page.tsx`: khi chưa đăng nhập, thêm hai liên kết dưới biểu mẫu: `/vao` (học sinh có phiếu mã) và `/register-school` (thầy cô). Trước đó `/vao` không được liên kết từ đâu, học sinh chỉ vào được bằng QR hoặc gõ địa chỉ.
- `web/messages/{vi,en}.json`: `auth.coPhieuMa`, `auth.vaoBangMa`, `auth.laQuanTri`.
- Tests: `web/tests/vao_loi_vao.test.ts`.

## 2026-12-21 — PX2-FIX1 (web): chế độ sáng / đêm đọc cookie ở máy chủ

- Sau #112 (CSP có nonce) script nội tuyến trong `<head>` của PX2 bị chặn, nên lựa chọn giao diện bằng cookie không có tác dụng. `web/src/app/[locale]/layout.tsx` nay đọc cookie `cm_theme` ở máy chủ (`cheDoTuCookie`) và đặt `data-theme` trên `<html>`; bỏ `TAP_LENH_CHE_DO`. Layout đã vẽ động từ BM6 nên không mất bản tĩnh. Đã kiểm trên bản build: có cookie thì HTML có `data-theme="dark"`.
- Tests: `web/tests/px2_che_do_toi.test.ts` (thay ca script bằng ca đọc cookie ở máy chủ, cấm `dangerouslySetInnerHTML` trong layout).

## 2026-12-21 — T1-5 + SUA-BS2 (web): gộp lại hai sửa vòng 2 mà migration T1-5 ghi đè

- Migration mới `web/neon/migrations/20261221140000_t15_sua_bs2_hop_nhat.sql` (chỉ thân hàm; chạy sau `20261221090000_t15_doi_clb.sql`). T1-5 viết lại `app.dau_van_tay_vong2`, `public.vong2_dau_vao`, `public.cong_bo_vong_2` từ bản BS2 gốc nên mất sửa của SUA-BS2 (main đỏ: 4 test `tests/test_sua_bs2_vong2.py`). Nay giữ hành vi T1-5 (lọc `pham_vi`, rẽ nhánh `doi_clb`) và thêm lại: V1 danh sách của (em, buổi) không còn đủ điều kiện không vào động cơ / dấu vân tay (cả `doi_clb`: `app.dau_van_tay_doi`, `app.vong2_dau_vao_doi` lọc theo `vong2_du_dieu_kien_doi`); V2 khoá tư vấn `het_han_loi_moi` trước term, rồi membership, rồi CLB khi công bố (cả `app.cong_bo_doi_clb`).

## 2026-12-21 — LT4 sau khi gộp (web): nhập danh sách và xoá theo yêu cầu cũng cần mở khoá khẩn

- Migration mới `web/neon/migrations/20261221130000_lt4_sau_md2_lt2.sql`. Migration LT4 tạo lại `nhap_danh_sach` bản 3 tham số mà MD2 đã bỏ: thành một hàm SECURITY DEFINER mới anonymous gọi được (quét BM2 trên main báo lỗi), gọi 3 tham số bị nhập nhằng giữa hai bản, còn bản 4 tham số của MD2 vẫn cho PA không cần mở khoá. Nay bỏ bản 3 tham số; bản 4 tham số và `yeu_cau_xoa_hoc_sinh`, `huy_yeu_cau_xoa`, `ds_yeu_cau_xoa`, policy đọc `yeu_cau_xoa`, `ket_qua_an_danh` (LT2) chỉ cho PA khi đang mở khoá. Thân hàm giữ nguyên.
- Tests: `test_K1_ham_md2_lt2_cung_can_mo_khoa` trong `tests/test_lt4_mo_khoa_khan.py`.

## 2026-12-21 — NF3 (web): thông báo đẩy (Web Push) cho mọi thông báo trong ứng dụng

- Gộp nhánh BS5 (#104, service worker + trang offline) vào đây vì tin đẩy cần service worker; gộp #104 trước PR này.
- Migration mới `web/neon/migrations/20261221120000_nf3_day_push.sql`: bảng `push_subscription` (endpoint https, khoá p256dh / auth; chỉ chủ đọc; không ai ghi thẳng; trigger chỉ đọc A6; tối đa 10 máy mỗi người), cột `notification.pushed_at`. Hàm `luu_push` (chỉ endpoint của dịch vụ đẩy của trình duyệt: FCM, Mozilla, WNS, Apple; máy đã gắn người khác chỉ chuyển sang người đang đăng nhập khi cùng khoá của trình duyệt), `xoa_push`, `lay_push_can_gui` (chỉ service_role: khoá `skip locked` và đánh dấu thông báo mới trong 24 giờ của người có máy), `xoa_push_hong` (chỉ service_role).
- Web: gói `web-push` 3.6.7 (+ `@types/web-push`); `web/src/lib/thong_bao/push.ts` (nội dung = câu của chuông, gửi theo nhóm 20, 404 / 410 thì xoá máy); route cron `/api/cron/thong-bao` đẩy SAU phần thư, trong khối lỗi riêng (lỗi đẩy không làm hỏng thư), mỗi tin chờ tối đa 5 giây, tối đa 1000 thông báo mỗi lần (GitHub Actions gọi mỗi giờ), 403 / 404 / 410 thì xoá máy, thiếu khoá VAPID thì báo tên biến; `public/sw.js` thêm sự kiện `push` và `notificationclick`, `sw-quy-tac.js` thêm `docTinDay` (chỉ mở đường dẫn cùng trang, kiểm bằng URL, chặn tab / xuống dòng / gạch chéo ngược); bấm tin thì đưa tab đang ở đúng trang lên hoặc mở tab mới (không tải lại tab đang làm dở); trang Thông báo có mục bật / tắt trên máy này (`BatThongBaoDay`: iPhone cần thêm vào Màn hình chính; mở trang thì gắn lại máy cho người đang đăng nhập; đổi khoá VAPID thì đăng ký lại; lưu hỏng thì huỷ đăng ký); `SignOutForm` gỡ máy khỏi tài khoản trước khi đăng xuất (máy dùng chung, tối đa 3 giây); `VAPID_PRIVATE_KEY` vào danh sách canh của `check-bundle-secrets.mjs`; `.env.example`.
- Tests: `tests/test_nf3_day_push.py` (8: bật / tắt máy của mình; dữ liệu sai, chưa đăng nhập, chỉ đọc; máy chuyển người, không thấy máy người khác; biết endpoint không chiếm được máy người khác; endpoint ngoài dịch vụ đẩy bị từ chối; tối đa 10 máy; lấy tin chỉ service_role, đánh dấu một lần, bỏ thông báo cũ và người chưa bật; xoá máy hỏng; không ghi thẳng), thêm vào job `rls`. `web/tests/day_push.test.ts` (6). `tests/test_bm2_quet_definer.py`: `_gia_tri` sinh endpoint / p256dh / auth đúng dạng để bộ quét đi tới phần ghi của `luu_push` (mở rộng phạm vi quét, không nới điều kiện nào).

## 2026-12-20 — LT3 (web): bản xuất nghiên cứu đã khử định danh

- Migration mới `web/neon/migrations/20261220150000_lt3_xuat_nghien_cuu.sql`: `public.xuat_nghien_cuu(term)` (admin trường của học kỳ hoặc PA; ghi `audit_log`). Mỗi học sinh = 16 ký tự đầu của sha256(muối ‖ id thành viên), muối sinh mới mỗi lần xuất và không lưu (không đọc ngược, không nối được hai lần xuất). Bỏ tên, mã HS, lớp, email, id thật, số bốc thăm (học sinh thấy số của mình, và số nối được hai lần xuất) và mọi chữ tự do (nhận xét khảo sát, nội dung / trả lời khiếu nại, lý do xếp); dòng xếp theo mã băm (không lộ thứ tự nộp); chỉ học sinh còn hoạt động. Gộp nhóm < 5: CLB dưới 5 học sinh chọn thành `nhom_nho` và bỏ tên buổi; tầng ưu tiên dưới 5 học sinh thành `nhom_nho`; khảo sát theo CLB, phản hồi cả học kỳ, khiếu nại theo loại chỉ trả khi nhóm từ 5 người (loại nhỏ gộp vào `khac`, vẫn nhỏ thì bỏ).
- Web: `GET /api/hoc-ky/[term]/nghien-cuu` (tải JSON bằng token của người gọi, tên tệp không lộ tên trường), nút "Tải bản xuất nghiên cứu" trên trang học kỳ của admin từ giai đoạn ALLOCATED; `web/src/lib/luu_giu/nghien_cuu.ts`; khoá `hocKy.chiTiet.nghienCuu*` (vi/en).
- `du_lieu_test/nghien_cuu/doc_ban_xuat.py`: đọc tệp JSON, từ chối tệp có cột lạ hoặc định danh không phải mã băm, ghi `nguyen_vong.csv`, `ket_qua.csv`, `clb.csv`, `tong_hop.json` cho phần phân tích của báo cáo (chỉ thư viện chuẩn).
- Tests: `tests/test_lt3_xuat_nghien_cuu.py` (9, thêm vào job `rls`), `tests/test_lt3_doc_ban_xuat.py` (2), `web/tests/lt3_nghien_cuu.test.ts` (2).

## 2026-12-15 — BS5 (web): dùng khi mất mạng (service worker, trang offline VI/EN)

- `web/public/sw.js` + `web/public/sw-quy-tac.js` (mới, không thêm thư viện): tải trước `/offline.html` và biểu tượng; cache-first chỉ cho `/_next/static/*` và biểu tượng; mở trang thì mạng trước, đứt mạng mới trả trang offline. KHÔNG lưu HTML đã đăng nhập hay phản hồi API (máy trường dùng chung); phản hồi `no-store`/`private` không bao giờ được lưu. Cache có phiên bản (`clubmatch-*-v1`), kích hoạt xoá cache cũ.
- `web/public/offline.html` (VI + EN: cái gì dùng được khi mất mạng, nút thử lại); `web/src/components/DangKyOffline.tsx` (chỉ đăng ký ở production) gắn vào `web/src/app/[locale]/layout.tsx`; `web/next.config.ts` header `no-cache` cho `sw.js`; cập nhật chú thích `web/src/app/manifest.ts`.
- `web/scripts/kiem_offline.mjs`: kiểm bằng Chromium thật (tải lại khi mất mạng hiện trang offline, cache không chứa trang động). Không chạy trong CI.
- Tests: `web/tests/mat_mang.test.ts` (23: định tuyến, 5xx, giới hạn cache, riêng tư, cache có phiên bản, mô phỏng sw.js bằng vm, tệp tĩnh).
- Truong đã duyệt (2026-12-15) thay 2 test bảo vệ «không có chế độ ngoại tuyến» (`web/tests/ung_dung_cai_dat.test.ts`) bằng bản siết: chỉ sw.js + sw-quy-tac.js, chỉ DangKyOffline.tsx đăng ký.

## 2026-12-20 — UX1 + UX2 (web): trang chủ quản trị thành thuật sĩ 5 bước; thẻ kết quả lớn cho học sinh, đọc một truy vấn

- UX1: `/a/[org]` có thuật sĩ 5 bước (Tạo trường → Nhập danh sách → Phát mã → Mở/đóng cổng → Xếp và công bố) với thanh tiến độ; bước đang làm nền Clay Wash, có một nút chính và "việc tiếp theo" của học kỳ (dùng lại `viecTiepTheo`); khi cổng đang mở có bảng % đã nộp theo lớp, lớp chậm nhất ở trên. Hàm thuần `buocThuatSi`, `phanTramBuoc`, `phanTramTheoLop` trong `web/src/lib/trang_chu_admin/viec_tiep.ts`. Nút "Tất cả học kỳ" chuyển sang nút phụ (One Clay Action).
- UX2: `/s/[org]/ket-qua` mỗi buổi MỘT thẻ lớn "Bạn vào CLB X" (giữ cách xưng "bạn" của trang), chip nguyện vọng, câu lý do, rồi một câu cho mỗi nguyện vọng CAO HƠN vì sao chưa vào (`lyDoCaoHon` trong `ly_do.ts`), phiếu bốc thăm khi bốc thăm quyết định. Bỏ danh sách các nguyện vọng thấp hơn.
- UX2 SQL: `web/neon/migrations/20261220180000_ux2_ket_qua_cong_bo.sql`: bảng `ket_qua_cong_bo` dựng sẵn lúc học kỳ sang PUBLISHED (trigger `term_ket_qua_cong_bo`, chép lần xếp đã chọn kèm tên học kỳ, nhãn buổi, tên CLB của buổi; dựng một lần cho học kỳ đã công bố); RLS chỉ cho học sinh đọc dòng của mình; trigger chỉ đọc A6. `docKetQuaCuaToi` (`cua_toi.ts`) giờ là MỘT truy vấn (trước 4).
- Sau kiểm tra độc lập: bảng dựng sẵn có `term_created_at` và trang chọn học kỳ mới nhất theo cột này (bản dựng lại cho học kỳ cũ cùng một `published_at`); hàm dựng chỉ ghi khi học kỳ đã công bố; "Việc tiếp theo" luôn hiện dưới thuật sĩ (cả sau công bố); vị trí danh sách chờ hiện bằng phiếu cạnh câu lý do; thẻ ghi "Kết quả lúc công bố" khi chỗ của em đã đổi sau đó; chip "Đã xong" có dấu tích, thanh tiến độ có `aria-valuetext`.
- Tests: `tests/test_ux2_ket_qua_cong_bo.py` (16, thêm vào job `rls`), `web/tests/ux1_thuat_si.test.ts` (7).

## 2026-12-20 — LT4 (web): quản trị nền tảng mặc định không đọc dữ liệu học sinh; mở khoá khẩn có lý do, 1 giờ

- Migration mới `web/neon/migrations/20261220160000_lt4_mo_khoa_khan.sql`: bảng `mo_khoa_khan` (PA, trường, lý do 10–500 ký tự, hết hạn ≤ 1 giờ, đóng sớm; chỉ ghi qua hàm), `public.mo_khoa_khan(org, ly_do)`, `public.dong_mo_khoa(id)`, không mở chồng khi đang có khoá cho trường đó (`dang_mo_khoa`); mỗi lần mở / đóng ghi `audit_log`; chế độ chỉ đọc (A6) chặn cả mở khoá; admin trường đọc được các lần mở của trường mình. `app.pa_mo_khoa(org)`, `app.pa_xem_nguoi(user)` thay `is_platform_admin()` trong policy SELECT của `profile`, `membership` (PA vẫn thấy dòng nhân sự để duyệt admin trường mới), `guardian_link`, `consent`, `roster_entry`, `homeroom_class`, `allocation_run`, `term_lottery`, `audit_log` (dòng của trường), `consent`; policy GHI của `membership`, `guardian_link`, `invite` (PA không tự chèn vai school_admin / liên kết phụ huynh đã xác minh / mã mời cho mình để vào trường mà không mở khoá); trong `term_admin`, `term_readable`, `club_has_role`; và trong 10 hàm SECURITY DEFINER đọc dữ liệu học sinh theo trường (`danh_sach_cho_duyet`, `danh_sach_chu_nhiem`, `tien_do_dang_ky`, `tien_do_lop`, `nhac_dang_ky`, `nhap_danh_sach`, `dat_lop_chu_nhiem`, `chon_lan_xep`, `kiem_tra_chuyen`, `sao_chep_hoc_ky`; thân hàm giữ nguyên, chỉ thay điều kiện PA).
- Web: mục "Mở khoá khẩn" ở `/super` (chọn trường, lý do, đang mở đến giờ nào, đóng ngay), mục "Lần mở khoá khẩn" ở trang chủ admin trường; `web/src/lib/che_do/mo_khoa.ts`; khối `moKhoa` + mã lỗi `ly_do_mo_khoa` (vi/en).
- Tests: `tests/test_lt4_mo_khoa_khan.py` (8, thêm vào job `rls`), `web/tests/lt4_mo_khoa.test.ts` (2). Fixture W2 (`tests/test_w2_rls.py`) mở khoá sẵn cho PA ở hai trường để ma trận cũ giữ nghĩa; kỳ vọng `z1` đọc `profile` bỏ người không thuộc trường nào (o1); `test_luong_tao_truong_duyet_va_admin_hoat_dong` mở khoá trường mới trước khi PA sửa dòng thành viên. Toàn bộ ma trận RLS: 1 649 xanh ở máy.

## 2026-12-20 — MD5 (web): gợi ý gắn Google sau lần đầu vào bằng mã

- Sau lần đầu dùng một mã ở `/vao` (cookie `cm_goi_y_gan`, 1 giờ), cổng học sinh và giáo viên hiện gợi ý KHÔNG bắt buộc "Lần sau khỏi gõ mã? Gắn Google / Để sau" (`web/src/components/vao/GoiYGan.tsx`, `web/src/app/[locale]/{s,t}/[org]/layout.tsx`). Mã trên phiếu vẫn dùng được tới khi admin cấp lại (không đụng mật khẩu).
- `web/src/lib/ma_ca_nhan/gan.ts`: `POST /link-social` của Neon Auth (Better Auth) bằng cookie phiên của chính người dùng, quay về qua `/api/auth/callback`; `web/src/app/[locale]/vao/gan_actions.ts` (`ganGoogle`, `boQuaGan`). Không gắn được thì gợi ý hiện lời giải thích (cookie lỗi 2 phút; cổng học sinh không có flash). Câu chữ `ganTaiKhoan`, lỗi `gan_chua_san_sang`, `gan_that_bai` (vi/en).
- Passkey chưa làm: Neon Auth của dự án chưa có plugin passkey.
- Tests: `web/tests/md5_gan.test.ts` (3).

## 2026-12-20 — MD4 (web): trang /vao, học sinh và giáo viên vào bằng mã cá nhân

- SQL `web/neon/migrations/20261220130000_md4_vao_bang_ma.sql` (chỉ `service_role`): bảng `lan_thu_ma_dang_nhap` (bộ đếm theo giờ: IP đã băm, toàn cục, trường), `app.md4_gioi_han` (IP ≥ 3 lần sai hoặc toàn cục ≥ 1000/giờ: cần Turnstile; IP ≥ 100 lần sai/giờ: chặn, ngưỡng cao vì cả trường có thể chung một IP; IPv6 tính theo khối /64; `md4_vao` kiểm lại cả hai ngưỡng dưới khoá theo IP), bảng `nguoi_dung_bong` (đánh dấu người dùng bóng, không dựa vào mẫu email), trigger thu hồi (mã có người dùng chuyển sang `da_thu_hoi` -> xoá phiên + đổi mật khẩu thành chuỗi không dùng được, nên mã cũ hết dùng ngay cả ở Neon Auth), `app.md4_ghi_that_bai`, `app.md4_vao` (tra `ma_bam`; lần đầu tạo người dùng Neon Auth bóng bằng SQL theo `MD4A_KET_QUA.md` với email `<uuid>@ma.clubmatch.invalid` + mật khẩu scrypt kiểu Better Auth; gắn `claimed_by`, membership học sinh (lớp, mã HS) hoặc `club_staff` cho giáo viên; mã cấp lại: đặt mật khẩu mới và xoá phiên cũ; dòng đã nhận bằng email thật thì trả `da_co_tai_khoan`, không bao giờ đổi mật khẩu tài khoản thật; mã sai và mã đã thu hồi cùng một lỗi `ma_sai`; báo `dang_nhap_thiet_bi_moi`).
- `web/src/lib/ma_ca_nhan/ma_chung.ts` (tách phần thuần của MD1 để dùng ở trình duyệt; `ma.ts` xuất lại như cũ), `vao.ts` (luồng: giới hạn -> Turnstile -> kiểm dạng -> tra -> đăng nhập Neon Auth; IP chỉ vào CSDL dưới dạng HMAC), `mat_khau.ts` (scrypt kiểu Better Auth, khớp véc-tơ đã đăng nhập được thật), `cookie.ts`.
- Trang `/[locale]/vao` (`VaoForm`: một ô mã lớn kiểu ô mã mời UX16, nhóm 4 ký tự, báo "gõ sai" bằng ký tự kiểm tra trước khi gửi, đọc `#ma=` từ QR rồi xoá khỏi địa chỉ, Turnstile khi máy chủ yêu cầu) và action `vaoBangMa` -> `/s/[org]` hoặc `/t/[org]`. Cookie thiết bị `cm_tb` (số ngẫu nhiên) để báo thiết bị mới; `cm_goi_y_gan` cho MD5.
- Chuông thông báo hiện loại mới `dang_nhap_thiet_bi_moi` (vi/en; `web/src/lib/thong_bao/du_lieu.ts`, trang Thông báo không kèm nút Mở đăng ký).
- PostHog: phễu `vao_ma_thanh_cong` -> `mo_phieu` -> `nop_phieu`, không thuộc tính nào; `ghiSuKien` chỉ phát sự kiện DOM, `PhanTich.tsx` (nơi duy nhất nạp posthog-js) nghe và gửi.
- `web/neon/tests/stub_neon.sql`: thêm `neon_auth.account`, `neon_auth.session`, cột `updatedAt` như Neon thật.
- Tests: `tests/test_md4_vao_bang_ma.py` (22: 1000 lần dò sai từ một IP (đã qua Turnstile) chỉ 100 lần được tra, mã đúng cũng bị chặn; không Turnstile thì sau 3 lần sai CSDL đòi xác minh; thu hồi khoá ngay người dùng bóng; cấp lại đổi mật khẩu + xoá phiên; không chiếm tài khoản email thật; RLS của người dùng bóng), `web/tests/md4_vao.test.ts` (15).

## 2026-12-20 — PX1 (đo LCP vòng 2) và sửa theo planner

- LCP của `/vi`: phần tử LCP là đoạn mô tả trong băng giới thiệu (`section.band > .band-copy > p`), không phải tiêu đề; đoạn này đã hiện ngay (không opacity 0), tải 0 ms, 82% thời gian là "render delay". Đo thật (Chromium, mạng 1.6 Mb/s, độ trễ 150 ms, CPU chậm 4 lần): FCP = LCP = 768 ms. Lighthouse mô phỏng cho 2.4–3.5 s giữa các lần đo (trung vị 3.3 s) vì tính cả 172 KB JS và 107 KB phông (12 tệp) trên CPU chậm. Đã thử: bỏ hiệu ứng vào trang của băng (trung vị 3.33 s) và `font-display: optional` (3.24 s): không cải thiện, đã hoàn lại. Ghi chú, không chặn: muốn giảm tiếp thì phải bớt JS hoặc số tệp phông (4 độ đậm × 3 bộ chữ).
- PX2: chữ phụ `--text-3` (ink-quiet) không bao giờ nằm trên nền `--surface-2` (paper-shade): mọi mặt phẳng `--surface-2` đổi `--text-3` sang `--text-2` (`ui.css`); test quét CSS và báo nếu thêm mặt phẳng mới mà quên.
- PX7: thêm test bàn phím trong jsdom (`web/tests/px7_ban_phim.test.ts`: Ctrl+K, ⌘K, mũi tên, Enter, Esc, trả focus) kèm `jsdom@31.3.0` (devDependency, ghim, có lockfile). Người kiểm sửa thêm: đường dẫn Thông báo dùng bản đã dịch (`/thong-bao`), Ctrl+K lần hai đóng bằng chính hộp thoại để trả focus, hàng rào lỗi khi chunk không tải được, cuộn mục đang chọn vào tầm nhìn, `aria-expanded` đúng, test đối chiếu mọi đường dẫn với thư mục thật. Test bắt được lỗi thật: `autoFocus` làm "nơi để trả focus" bị ghi nhầm là chính ô nhập; nay `BangLenhGoi` ghi nhớ phần tử có focus trước khi mở.

## 2026-12-20 — PX7 (web): bảng lệnh Ctrl/⌘K cho quản trị và giáo viên

- `web/src/components/bang_lenh/` (`BangLenhGoi` chỉ nghe phím và nạp trễ `BangLenh` ở lần bấm đầu; `BangLenhCong` dựng mục theo vai trò), `web/src/lib/bang_lenh/muc.ts` (mục theo vai trò, lọc bỏ dấu, phím mũi tên). `<dialog>` gốc + `role="combobox"` / `listbox`; mũi tên, Home/End, Enter, Esc. Không thêm gói nào.
- Chỉ gắn vào layout cổng `a` (quản trị) và `t` (giáo viên); học sinh và trang công khai không có. Mục: các trang không cần mã học kỳ của mỗi cổng, Thông báo, Đăng xuất, Đổi giao diện (dùng chung logic với nút ở đầu trang: `datCheDo` trong `che_do.ts`).
- Lời nhắn: nhóm `px7` (vi/en), nạp qua `TinNhanKhach` chỉ ở hai cổng này.
- Tests: `web/tests/px7_bang_lenh.test.ts` (lọc, vai trò, tiền tố ngôn ngữ, org sai định dạng, phím, tải trễ, nơi gắn). Chưa chạy trong trình duyệt thật vì cổng cần đăng nhập.

## 2026-12-20 — PX2 (web): chế độ đêm

- `web/src/app/tokens.css`: bộ token ĐÊM cùng sắc độ với bộ sáng (`:root[data-theme="dark"]` và `@media (prefers-color-scheme: dark)` cho `:root:not([data-theme="light"])`, hai khối giống hệt nhau). Bộ sáng giữ nguyên từng giá trị DESIGN.md (có test đối chiếu). Thêm token tầng 2 `--scrim`, `--ink-tint`, `--sheen`, `--spot` để `globals.css` / `motion.css` / `ui.css` không còn màu thô. Băng giới thiệu `.band` giữ mực tối trên nền sét ở cả hai giao diện.
- Chọn giao diện: nút `ChuyenCheDo` ở đầu trang (Theo thiết bị → Sáng → Đêm), lưu cookie `cm_theme` (1 năm, `SameSite=Lax`); `web/src/lib/giao_dien/che_do.ts`. Tập lệnh nhỏ trong `<head>` đặt `data-theme` từ cookie trước khi vẽ (đã thử: không nháy, `prefers-color-scheme` hoạt động khi chưa có cookie). `<meta name="theme-color">` có bản đêm.
- Sửa theo người kiểm: `.band` khai báo lại thêm `--text-3`, `--surface-2`, `--border`, `--selected`, `--ok`, `--draw`, `--danger`; thêm các cặp chữ/nền còn thiếu và test hai khối đêm giống nhau từng dòng.
- Tests: `web/tests/px2_che_do_toi.test.ts` (nhiều ca: bộ sáng = DESIGN.md; mọi cặp chữ/nền ≥ 4.5:1 và vòng focus ≥ 3:1 ở cả hai giao diện, tính từ chính tokens.css; băng giới thiệu; cookie; không còn màu thô). Ghi nhận: ink-quiet trên paper-shade ở bộ sáng là 4.36:1 (có từ DESIGN.md, màu không đổi).

## 2026-12-20 — PX0 / PX1 (web): quét PR, bộ thành phần giao diện dùng chung, chuyển trang mượt

- PX0: `docs/ke_hoach/ux/PX_QUET_PR.md` (PR #104–#121: màn mới, thành phần nên dùng sau khi gộp, câu chữ cần sửa cho PX3). Chỉ đọc, không đẩy gì lên nhánh PR khác.
- PX1: `web/src/components/ui/` (`Button` có `pending`, `Field` nối `aria-describedby` + đếm ký tự, `Dialog` gốc `<dialog>`, `Toast` + `ToastCong`, `Skeleton`, `Badge`, `Kbd`, `EmptyState`), kiểu ở `web/src/app/ui.css`. Dùng lại lớp `.btn` / `.field` / `.chip` / `.skel` có sẵn nên ba màn đã chuyển (`SignInForm`, `DangKyForm` thanh bước, `notifications`) không đổi diện mạo. Toast chỉ nạp trong layout cổng `a`/`s`/`t`, không nằm ở layout gốc.
- Chuyển trang: `@view-transition { navigation: auto }` (khi tải trang đầy đủ, trình duyệt hỗ trợ) và đầu trang đứng yên, chỉ trong `prefers-reduced-motion: no-preference`. Điều hướng phía client của Next 16.5 chưa có cấu hình ổn định cho View Transitions: để sau.
- PostHog (`PhanTich.tsx`): nạp lúc trình duyệt rảnh (`requestIdleCallback`) và không nạp khi trình duyệt gửi Global Privacy Control hoặc Do Not Track (`duocPhepPhanTich`). Cấu hình riêng tư tối đa (`cauHinhPostHog`) giữ nguyên.
- Số đo (Lighthouse 12.6, mobile mô phỏng, `/vi`, bản build production, một lần đo mỗi bản; dao động giữa các lần): trước = điểm 0.91, FCP 2.0 s, LCP 3.3 s, CLS 0, JS 172 107 B, CSS 12 899 B; sau = điểm 0.95, FCP 2.0 s, LCP 2.6 s, CLS 0, JS 172 231 B (+124 B), CSS 13 448 B (+549 B). LCP chưa đạt ngân sách ≤ 2.0 s ở cả hai bản (có từ trước PX1).
- Kiểm toán phông / ảnh: phông Be Vietnam Pro 4 độ đậm, `preload: false`, `display: swap` (UI11) giữ nguyên; không có `<img>` ở trang công khai (chỉ ảnh bài làm ở trang chấm của giáo viên); `public/` chỉ có biểu tượng PWA (≤ 33 KB, cache 7 ngày) và `logo.svg` (2 KB). Không cần đổi.
- Sửa theo người kiểm: token `--scrim`; Toast có hai vùng live cố định, ok/info tự tắt và dừng khi rê / focus, lỗi ở lại đến khi đóng; Dialog gọi `onClose` đúng một lần; Button dùng `aria-disabled` để giữ focus; Field giữ `aria-describedby` của người gọi. Chưa có test tương tác (không có jsdom trong repo): thêm khi một màn thật dùng Dialog / Toast.
- Tests: `web/tests/px1_ui.test.ts` (19: từng thành phần, tín hiệu không theo dõi, CSS chuyển động chỉ trong no-preference và không màu thô). Giữ nguyên màu DESIGN.md; không đổi kết quả xếp, RLS, migration, tiêu đề CSV.

## 2026-12-21 — NF2 (web): thông báo một chiều của câu lạc bộ (giáo viên gửi, các em đọc, người gửi thấy số em đã xem)

- Migration mới `web/neon/migrations/20261221110000_nf2_thong_bao_clb.sql`: bảng `club_notice` (tiêu đề 1..120, nội dung 1..2000 ký tự, số em nhận) và `club_notice_recipient` (em được gửi lúc đăng, đã xem lúc nào; em vào CLB sau không thấy thông báo cũ, nên "x/y đã xem" luôn đúng); RLS: bảng chỉ mở cho admin / giáo viên CLB (thông báo) và chính em (dòng nhận của mình); không ai ghi thẳng; trigger chỉ đọc A6. Hàm `dang_thong_bao_clb` (giáo viên CLB / admin; PUBLISHED..MONITORING; không khi chỉ đọc; tối đa 10 lần đăng mỗi CLB trong 24 giờ, đếm trong `audit_log` nên xoá rồi đăng lại vẫn tính, khoá dòng CLB sau khi kiểm quyền; báo mọi em đang giữ chỗ bằng thông báo `thong_bao_clb`; audit), `xoa_thong_bao_clb` (người đăng hoặc admin; xoá cả thông báo trong chuông), `thong_bao_clb_quan_ly`, `thong_bao_clb_cua_toi` (thông báo em được gửi), `da_xem_thong_bao_clb` (chỉ thông báo em được gửi; đánh dấu đã đọc trong chuông); chỉ mục `notification ((payload ->> 'notice_id')) where kind = 'thong_bao_clb'` cho lúc xoá.
- Web: trang giáo viên `/t/[org]/thong-bao-clb` và `/t/[org]/thong-bao-clb/[club]` (gửi, xem "x/y em đã xem", xoá thông báo của mình), liên kết từ trang điểm danh; trang admin `/a/[org]/hoc-ky/[term]/thong-bao-clb` và `/[club]` (xem, gửi, xoá mọi thông báo), liên kết từ trang xếp; một giao diện chung `QuanLyThongBaoClb`; xuống dòng CRLF đổi về LF trước khi đếm; mục "Thông báo của câu lạc bộ" trên trang kết quả của học sinh (mở trang là đã xem); loại thông báo mới `thong_bao_clb` dẫn tới trang kết quả. `web/src/lib/thong_bao_clb/du_lieu.ts`, `web/src/components/thong_bao_clb/ThongBaoClbCuaEm.tsx`, lớp CSS `.giu-dong`.
- Tests: `tests/test_nf2_thong_bao_clb.py` (11: gửi và chỉ em giữ chỗ nhận; admin gửi được, học sinh / admin trường khác / phụ huynh không; giáo viên CLB khác không; độ dài, giai đoạn, chỉ đọc; tối đa 10 / 24 giờ, xoá rồi đăng lại vẫn tính; em vào CLB sau không thấy thông báo cũ; học sinh đọc, đánh dấu, em không giữ chỗ không thấy; người quản lý thấy số đã xem; xoá; không ghi thẳng, học sinh không đọc bảng), thêm vào job `rls`. `web/tests/thong_bao_clb.test.ts` (2, gồm CRLF).

## 2026-12-21 — NF1 (web): nhà trường đổi chỗ một em bằng tay sau công bố, bắt buộc ghi lý do, gắn đơn báo sai

- Migration mới `web/neon/migrations/20261221100000_nf1_doi_cho_tay.sql`: `placement_change.ly_do` thêm `admin_doi` (giữ mọi giá trị cũ, có cả `co_hoi_2` của T1-5 để thứ tự migration nào cũng được). Bảng `manual_move` (lý do 10..500 ký tự, đơn C4 gắn kèm, người đổi, vượt sức chứa): chỉ admin trường và PA đọc; không ai ghi thẳng; trigger chỉ đọc A6. Hàm `doi_cho_tay(term, ms, day, club | null, ly_do, appeal, vuot_suc_chua)`: chỉ admin trường / PA, chỉ PUBLISHED / APPEAL / MONITORING, không khi chỉ đọc; CLB phải cùng buổi; hết chỗ thì `het_cho` trừ khi đánh dấu vượt sức chứa; huỷ lời mời đang mở của em ở buổi đó; mời người kế tiếp vào chỗ cũ và vào CLB có lời mời bị huỷ; báo em (không kèm lý do); ghi `audit_log`. Thứ tự khoá như K1: dọn lời mời hết hạn trước, rồi membership, rồi CLB theo id. Hàm `doi_cho_tay_du_lieu(term)` cho trang admin.
- Web: trang `/a/[org]/hoc-ky/[term]/doi-cho` (tìm học sinh không phân biệt dấu, chọn CLB mới mỗi buổi với số chỗ còn lại, bỏ chỗ, lý do, gắn đơn, ô vượt sức chứa; bảng các lần đổi tay), liên kết từ trang xếp và từ mỗi đơn báo sai đang xem / đã chấp nhận (`?don=`). Lịch sử đổi chỗ của học sinh có câu "Nhà trường đã chuyển em sang …" / "… đã bỏ chỗ …"; thông báo mới `doi_cho_tay`. `web/src/lib/phan_bo/doi_cho_tay.ts`.
- Tests: `tests/test_nf1_doi_cho_tay.py` (14: ghi đủ và báo em không kèm lý do; bỏ chỗ; lý do ngắn; 4 vai không phải admin; hết chỗ và vượt sức chứa; sai giai đoạn, chỉ đọc; cùng CLB, CLB khác buổi; gắn đúng đơn, đơn bị từ chối hoặc khác buổi không gắn được; chỗ cũ được mời cho người kế tiếp; lời mời đang mở bị huỷ; dữ liệu trang; học sinh không đọc được lý do), thêm vào job `rls`. `web/tests/doi_cho_tay.test.ts` (4).

## 2026-12-20 — MD3 (web): phát mã đăng nhập cá nhân + phiếu PDF theo lớp

- SQL `web/neon/migrations/20261220120000_md3_phat_ma.sql` (chỉ `service_role` gọi): `app.md3_ds_phat` (ai cần mã: chưa có mã / cả một lớp / một người theo mã HS), `app.md3_ghi_ma` (MỘT lệnh: chỉ thu hồi đúng các mã cũ đã thấy lúc đọc, thêm mã mới, một dòng `audit_log` tổng không có mã; bấm hai lần / hai admin cùng lúc -> `thu_lai`, không ghi gì, nên không bao giờ thu hồi mã vừa in trong một PDF khác). Mỗi lần phát tối đa 2000 người (PDF < 4,5 MB). `app.audit_ma_dang_nhap` ghi người làm cho từng dòng khi gọi từ máy chủ. Cả hai kiểm người gọi là school_admin đang hoạt động và từ chối khi chế độ chỉ đọc bật.
- `web/src/lib/ma_ca_nhan/phat.ts`: `docPepper` (thiếu `MA_DANG_NHAP_PEPPER` ≥ 32 ký tự -> `chua_cau_hinh`), `taoLo` (taoMa + bamMa, không trùng trong lô), `phatMa`, `xepPhieu` (giáo viên trước, lớp theo số tự nhiên, tên tiếng Việt). Mã gốc chỉ nằm trong bộ nhớ của yêu cầu.
- `web/src/lib/ma_ca_nhan/phieu_pdf.ts` (pdf-lib 1.17.1 + @pdf-lib/fontkit 1.1.1, ghim phiên bản; phông Be Vietnam Pro OFL chép vào `web/src/lib/ma_ca_nhan/phong/`): A4, 8 phiếu/trang, mỗi lớp trang mới, QR vẽ vector tới `/vao#ma=…` (mã nằm sau `#`, không tới máy chủ qua URL). 800 phiếu ~1–2 s (đích < 10 s).
- `POST /api/ma-dang-nhap/phat` (`xu_ly_phat.ts`: đọc + sinh mã trong bộ nhớ -> dựng PDF -> rồi mới ghi, nên PDF lỗi thì không mã nào đổi; kiểm cùng gốc chống CSRF, `Cache-Control: no-store`, không Blob, không log) và mục "Mã đăng nhập cá nhân" ở `/a/[org]/thanh-vien` (`MaDangNhap.tsx`, `docTinhTrangMa`): phát cho người chưa có mã, cấp lại cả lớp, cấp lại một người. `next.config.ts` kèm phông vào hàm. Câu chữ `maDangNhap` vi/en, lỗi `thu_lai`, `khong_co_ai_can_ma`.
- Tests: `tests/test_md3_phat_ma.py` (26, thêm vào job `rls`), `web/tests/md3_phat_ma.test.ts` (20: băm đúng, mã không vào CSDL/console, 800 phiếu < 10 s, QR phủ đúng ô tối).

## 2026-12-20 — BM4 + BM5 (web): cam kết hạt giống bốc thăm, trang tự kiểm kết quả, chuỗi băm cho audit_log

- BM4: `web/neon/migrations/20261220170000_bm4_cam_ket_hat_giong.sql`. Lúc học kỳ sang OPEN, trigger `term_cam_ket_hat_giong` sinh hạt giống bằng ĐÚNG biểu thức của `lay_hat_giong` (không đổi cách chọn) cùng muối 256 bit và ghi `term_lottery.cam_ket = SHA-256(hạt_giống ‖ term_id ‖ muối)`, `cam_ket_luc`, một dòng audit_log. Muối thêm vào công thức của đặc tả vì hạt giống 31 bit dò ngược được từ SHA-256(hạt_giống ‖ term_id) trong vài phút. Học kỳ mở cổng trước migration không được cam kết muộn.
- BM4: bảng `goi_tu_kiem` (không policy, trigger chỉ đọc A6) giữ gói ẩn danh của mỗi lần xếp; `ghi_goi_tu_kiem` (service_role) chạy CÙNG câu lệnh với `ghi_lan_xep` trong `web/src/lib/phan_bo/chay.ts`, gói sai dạng huỷ cả lần xếp. `tu_kiem_ket_qua` (ai cũng gọi được) trả cam kết, và sau công bố hạt giống + muối + băm kết quả; `tai_goi_tu_kiem` chỉ cho thành viên trường (thành viên đang hoạt động, phụ huynh đã xác minh) sau công bố.
- BM4 động cơ: `web/api/phan_bo/chay.py` trả thêm `goi_tu_kiem` (mã học sinh -> HS00001.. giữ thứ tự sắp, bỏ họ tên và lớp; kết quả ẩn danh; băm). `scripts/tu_kiem_ket_qua.py goi.json` kiểm cam kết, chạy lại động cơ, so kết quả.
- BM4 web: trang công khai `/tu-kiem/[term]` (en `/en/self-check/[term]`, `noindex`), trình duyệt tự kiểm cam kết (`KiemCamKet`), route tải gói `/api/tu-kiem/[term]` bằng token của người gọi; liên kết từ trang phân bổ của admin và trang kết quả của học sinh; khối `tuKiem` trong `web/messages/*.json`.
- BM5: `web/neon/migrations/20261220171000_bm5_chuoi_bam_audit.sql`. audit_log thêm `chuoi_so`, `bam_truoc`, `bam`; trigger `zz_audit_log_noi_chuoi` nối mỗi dòng mới vào chuỗi của trường (khoá cố vấn theo trường); `app.kiem_chuoi` / `kiem_chuoi_audit` (quản trị trường) trả chỗ đứt đầu tiên và băm đầu chuỗi. Dòng cũ giữ nguyên (cột mới null), không UPDATE dòng nào. Trang nhật ký của admin hiện kết quả kiểm chuỗi.
- Sau kiểm tra độc lập: chính sách HẠN CHẾ `term_lottery_sau_dong_cong` (không ai, kể cả quản trị trường, đọc hạt giống khi học kỳ còn SETUP/PRECHECK/OPEN, vì hạt giống giờ có từ lúc mở cổng); trigger `term_lottery_khoa` chặn sửa hạt giống/muối/cam kết (kể cả service_role); trang đăng ký của học sinh khi cổng mở có liên kết tới mã cam kết; mã học sinh chuẩn hoá như động cơ (bỏ khoảng trắng), không bao giờ để lọt mã gốc (không đổi được mã thì không có gói); chỉ giữ gói của 5 lần xếp mới nhất; trang nhật ký chỉ kiểm chuỗi khi admin bấm; script tự kiểm nhận `--cam-ket` (mã tự chép lúc mở cổng) và không đạt khi không có cam kết để so.
- Quét BM2 (`tests/test_bm2_quet_definer.py`): `public.tu_kiem_ket_qua` vào `CHO_ANON` (gọi được khi chưa đăng nhập) và danh sách mới `CONG_KHAI` (trường A thấy phần công khai của trường B là đúng thiết kế), chỉ miễn khi kết quả có ĐÚNG các khoá đã duyệt. Đây là thay đổi bài kiểm canh gác: chờ Truong duyệt.
- Tests: `tests/test_bm4_cam_ket.py` (39), `tests/test_bm4_tu_kiem_dong_co.py` (7), `tests/test_bm5_chuoi_bam.py` (16), `web/tests/bm4_tu_kiem.test.ts` (4); hai tệp SQL thêm vào job `rls` của `web.yml`.

## 2026-12-20 — PX3 (web): rà lời văn tiếng Việt, thống nhất từ vựng

- `web/messages/vi.json` (không đổi khoá, EN giữ nguyên): trang kết quả, phản hồi và thông báo gửi học sinh gọi học sinh là "em" thay cho "bạn" (17 chuỗi; "các bạn", "bạn khác" giữ nguyên); "Các lựa chọn khác" thành "Các nguyện vọng khác"; lỗi lưu đồng ý không còn nói "lựa chọn".
- Bảng từ vựng: `docs/ke_hoach/ux/PX3_TU_VUNG.md` (có mục "chưa làm": giọng "bạn" ở trang giới thiệu cần Truong chọn).
- Tests: `web/tests/tu_vung.test.ts`.

## 2026-12-20 — PX6 (web): thẻ «Vì sao bạn vào câu lạc bộ này?» trên trang kết quả

- Mỗi buổi, dưới câu lý do chính, học sinh thấy đường đi qua các nguyện vọng: nguyện vọng nào đủ chỗ vì điểm (điểm chuẩn so với điểm của em), nguyện vọng nào quyết bằng bốc thăm (số bạn ngang nhau, số chỗ cuối, số bốc thăm của em, vị trí chờ), nơi em được xếp, và các nguyện vọng sau đó «không cần xét».
- CHỈ dùng dữ liệu trang kết quả đã đọc dưới RLS (`allocation_result.lines`, `lottery_no`). Không bảng mới, không migration, không đổi độ ưu tiên hay kết quả xếp. Thứ tự nguyện vọng chỉ để trình bày. Không có thông tin của học sinh khác.
- Files: `web/src/lib/phan_bo/duong_di.ts`, `web/src/components/ket_qua/ViSaoClb.{tsx,css}`, `web/src/app/[locale]/s/[org]/ket-qua/page.tsx`, nhóm `px6` trong `web/messages/*.json`.
- Tests: `web/tests/px6_vi_sao_clb.test.ts` (7), cùng `ly_do.test.ts`, `i18n.test.ts`, `tin_nhan_khach.test.ts`.

## 2026-12-20 — PX5 (web): mô phỏng Gale–Shapley chạy từng vòng trên trang chủ

- Khối SVG trên `/vi` và `/en` (sau «Bốn bước», trước lời mời cuối): học sinh đề nghị → câu lạc bộ giữ chỗ → từ chối, chạy/tạm dừng/bước tới/bước lui/làm lại, phím ← → và cách. Mỗi khung hình là `viewAt(events, step)` trên sự kiện của `runDemo` (`web/src/lib/demo/engine.ts`), không có logic xếp riêng; dùng kịch bản «Cơ bản» (khớp kết quả phần mềm thật). Nhãn «Dữ liệu minh hoạ» luôn hiện.
- Tải lười: `GsMoPhongLazy` chỉ `import()` phần nặng (engine, fixture, SVG) khi khối sắp cuộn tới (IntersectionObserver, lề 300 px); chỗ giữ `min-block-size` để không xê dịch bố cục. Reduced motion: thay bằng danh sách bước tĩnh theo từng vòng (`groupByRound`).
- Không đổi kết quả xếp chỗ, độ ưu tiên, RLS, migration hay tiêu đề CSV. Chưa đo Lighthouse (không có trong môi trường phiên này): xem "Needs Truong" ở PR.
- Files: `web/src/components/trang/{GsMoPhong.tsx,GsMoPhongLazy.tsx,GsMoPhong.css}`, `web/src/lib/demo/vong.ts`, `web/src/app/[locale]/page.tsx`, `web/src/i18n/tin_nhan_khach.ts` (nhóm `moPhong`), nhóm `px5` trong `web/messages/*.json`.
- Tests: `web/tests/px5_mo_phong.test.ts` (10), cùng `tin_nhan_khach.test.ts`, `i18n.test.ts`, `demo-engine.test.ts`.

## 2026-12-21 — SUA-MAIN (web): sửa lỗi typecheck sau khi gộp T1-5 và SUA-BS2

- `web/tests/t15_doi_clb.test.ts`: dữ liệu thử thêm `du_dieu_kien` (SUA-BS2 đã bắt buộc trường này). Chỉ đổi test, không đổi mã sản phẩm. `typecheck`, 824 test web và `next build` đều qua ở máy.

## 2026-12-20 — MD2 (web): lược đồ mã đăng nhập cá nhân

- `web/neon/migrations/20261220110000_md2_ma_dang_nhap.sql`: bảng `ma_dang_nhap` (org, roster, người dùng bóng, `ma_bam` bytea 32 byte duy nhất = HMAC-SHA256, `goi_y` 4 ký tự cuối, `phien_ban_pepper`, `trang_thai` hieu_luc/da_thu_hoi, `tao_luc`, `thu_hoi_luc`, `dung_lan_cuoi`). Một mã hiệu lực mỗi dòng roster (unique một phần); FK ghép (roster_id, org_id) nên mã không trỏ sang roster trường khác; trigger giữ bất biến (mã băm, gợi ý, trường, roster không đổi; đã thu hồi không sống lại). RLS: chỉ school_admin đang hoạt động của trường đọc, quyền theo cột KHÔNG có `ma_bam`; không vai người dùng nào ghi thẳng, chỉ `service_role`. Nhật ký riêng `app.audit_ma_dang_nhap` bỏ `ma_bam` và không ghi lần cập nhật chỉ đổi `dung_lan_cuoi`. Chặn chỉ đọc A6 gắn vào bảng mới.
- `roster_entry`: `email` thành tùy chọn (vẫn unique khi có), thêm `vai_tro` ('student' mặc định | 'teacher'), mỗi dòng phải có email hoặc mã học sinh.
- `nhap_danh_sach(p_org, p_rows, p_chi_xem_truoc, p_khong_email default false)`: mặc định giữ y hành vi cũ (thiếu email vẫn `email_sai`). Bật `p_khong_email`: dòng không email lấy `student_code` làm khóa (trùng mã thì cập nhật, giữ email cũ), lỗi mới `thieu_email_va_ma`, `vai_tro_sai`; dòng giáo viên không đụng membership học sinh. Câu chữ hai lỗi mới trong `web/messages/*.json`, trang nhập biết hai mã lỗi. Thiếu khóa `vai_tro` khi nhập lại thì giữ vai đã lưu (giáo viên không bị đổi thành học sinh).
- `tham_gia` (bản F2): dòng danh sách vai `teacher` không bao giờ thành membership học sinh.
- Tests: `tests/test_md2_ma_dang_nhap.py` (58: ma trận đọc HS/GV/admin trường khác/admin chờ duyệt/PA/ẩn danh, không đọc được `ma_bam`, không ai ghi thẳng, ràng buộc, nhật ký, nhập không email); thêm vào job `rls` của `.github/workflows/web.yml`.

## 2026-12-21 — SUA-BS2 (web): danh sách vòng 2 cũ không còn giành chỗ; thứ tự khoá khi công bố vòng 2

- Lỗi: em nộp danh sách vòng 2 rồi nhận lời mời danh sách chờ (C6) thì không còn đủ điều kiện, nhưng danh sách cũ vẫn vào động cơ, chiếm chỗ trống rồi bị bỏ khi ghi (em không đủ điều kiện), nên chỗ bị phí và em xếp sau (vẫn đủ điều kiện) không có chỗ.
- Migration mới `web/neon/migrations/20261221070000_sua_bs2_vong2_ds_du_dieu_kien.sql` (chỉ CREATE OR REPLACE; không đổi bảng, chữ ký, quyền; chạy sau `20261220103000_bm2_vi_tu_cung_truong.sql`):
  - V1 `public.vong2_dau_vao` (`nguyen_vong`) và `app.dau_van_tay_vong2` (phần danh sách) nối `round2_preference` với `app.vong2_du_dieu_kien(term)` theo (membership, buổi). Bảng `round2_preference` không bị xoá.
  - V2 `public.cong_bo_vong_2` lấy khoá tư vấn dọn lời mời của học kỳ (cùng khoá `app.het_han_loi_moi`) trước, rồi term, cửa vòng 2, membership các em được xếp (FOR NO KEY UPDATE, theo id), CLB (theo id), rồi mới kiểm lại dấu vân tay. Trước: công bố giữ term và đợi CLB, `tra_loi_loi_moi` giữ CLB và cần khoá KEY SHARE trên term -> bế tắc 40P01.
- `web/src/lib/phan_bo/vong2_dau_vao.ts`: `dungNguonVong2` cũng bỏ danh sách của (em, buổi) không nằm trong `du_dieu_kien` (lớp thứ hai).
- Tests: `tests/test_sua_bs2_vong2.py` (5, thêm vào job `rls`: đầu vào không có danh sách cũ, dấu vân tay, đầu cuối với động cơ kiosk thật — đổi hạt giống để em có LD đứng trước, chỗ về em xếp sau —, công bố và nhận lời mời trên hai kết nối thật cả hai thứ tự: không 40P01, mỗi em một chỗ, không vượt sức chứa). Trên mã cũ 4/5 test đỏ (thứ tự "nhận trước" ra `deadlock detected`). `web/tests/vong2_dau_vao.test.ts` (+2). Dữ liệu MÔ PHỎNG.

## 2026-12-20 — T1-5 (web): "Cơ hội thứ hai" — vòng 2 của BS2 thêm phạm vi `doi_clb` (đổi CLB trên chỗ dư)

- Migration `web/neon/migrations/20261221090000_t15_doi_clb.sql` (chỉ chạy trên Postgres thường qua tests; CHƯA áp lên nhánh Neon chính): `placement_change.ly_do` thêm `co_hoi_2`; `round2_window` khoá chính `(term_id, pham_vi)`, `pham_vi in ('chua_co_cho','doi_clb')`, một cửa đang mở mỗi học kỳ, cột `cho_vang`, `tran_roi_clb`; `round2_preference.pham_vi` (doi_clb không giới hạn 5); `allocation_run.pham_vi`. Hàm mới `app.c6_ung_vien` (vị từ người chờ C6, `moi_cho_trong` dùng chung), `app.da_doi_co_hoi_2`, `app.vong2_chi_tieu_doi`, `app.vong2_du_dieu_kien_doi`, `app.co_hoi_2_moc`, `app.mo_doi_clb`, `app.gui_doi_clb`, `app.vong2_cua_toi_doi`, `app.dau_van_tay_doi`, `app.vong2_dau_vao_doi`, `app.ghi_doi_clb`, `app.cong_bo_doi_clb`, `app.vong2_ket_qua_doi`, `app.vong2_tong_quan_doi`; các hàm BS2 `mo_vong_2`, `dong_vong_2`, `vong2_cua_toi`, `gui_nguyen_vong_vong2`, `vong2_dau_vao`, `ghi_vong_2`, `vong2_tong_quan`, `vong2_ket_qua_cua_toi` thêm `p_pham_vi` mặc định `chua_co_cho` (hành vi cũ), `cong_bo_vong_2` tự chuyển lần xếp doi_clb.
- Luật: chỉ pha MONITORING, ngày 14 đến trước ngày 18 sau công bố (mốc như BS1), công bố trước khi khảo sát BS1 mở (ngày 21). Chỗ dư = sức chứa − đang giữ − lời mời mở, bằng 0 khi CLB còn người chờ đủ điều kiện C6 (gồm chỗ B6 đang giữ). Ai xin: học sinh đang có chỗ; em bị nhả do vắng chỉ khi admin bật; một lần mỗi học kỳ. Ưu tiên: khoá đóng băng của BS2; CLB tuyển chọn chỉ em đã thi và đạt (như vòng chính FA-DAA). Trần số em rời mỗi CLB và `min_members` chặn theo thứ tự bốc thăm. Công bố một giao dịch: `co_hoi_2`, huỷ lời mời mở của người đổi, người đổi không còn là ứng viên C6, `moi_cho_trong` cho chỗ vừa trống, báo học sinh / giáo viên cũ / giáo viên mới / phụ huynh. Không đọc `khao_sat_tuan3`.
- Web: `web/src/lib/phan_bo/{vong2,vong2_dau_vao,chay_vong2}.ts` (`chanDoiClb`, phạm vi), `web/src/components/vong2/{FormVong2,AdminDoiClb}.tsx`, trang `/s/[org]/vong-2`, `/a/[org]/hoc-ky/[term]/vong-2?pv=doi_clb`, liên kết ở trang phân bổ và trang kết quả, `DanhSachCho` (ly do `co_hoi_2`), chuông 5 loại `co_hoi_2_*`, khoá `bs2.doiClb`, `bs2.admin.doiClb`, lỗi `vong_2_ngoai_cua_so`, `vong_2_pham_vi_khac_dang_mo`, `vong_2_vuot_tran_roi` (thêm câu cho `vong_2_vuot_cho`, `vong_2_stb_lech` của BS2) trong `web/messages/*.json`. CI: `tests/test_t15_doi_clb.py`, `tests/test_t15_dong_thoi.py` vào job `rls`.
- Tests: `tests/test_t15_doi_clb.py` (83), `tests/test_t15_dong_thoi.py` (2, hai kết nối thật), `tests/test_t15_dong_co.py` (403: 200 thị trường chỗ dư — sức chứa, luật tuyển chọn, ổn định; 200 thị trường hoán vị/cắt danh sách; một lần qua động cơ kiosk), `web/tests/t15_doi_clb.test.ts` (12). Dữ liệu MÔ PHỎNG.
- `tests/test_bm2_quet_definer.py`: bộ quét SECURITY DEFINER thử `p_pham_vi` bằng hai phạm vi thật (`chua_co_cho`, `doi_clb`), để mọi hàm vòng 2 đi tới bước kiểm quyền và cả nhánh doi_clb được quét.

## 2026-12-20 — LT5 (vận hành): diễn tập khôi phục hằng tháng từ bản sao lưu A6

- `.github/workflows/dien-tap-khoi-phuc.yml` (mới): 03:00 ngày 2 hằng tháng (giờ Sài Gòn) hoặc chạy tay; tải artifact `sao-luu-*` mới nhất, kiểm sha256, giải mã bằng `BACKUP_PASSPHRASE`, `pg_restore` vào Postgres 18 tạm (không đụng Neon), đo thời gian khôi phục, chấm điểm, `shred` bản giải mã.
- `.github/dien_tap_khoi_phuc.py` (mới): chọn bản còn hạn mới nhất; chấm số bảng, tổng dòng, mọi bảng `public` bật RLS, `audit_log` còn trigger chỉ-thêm, mọi hàm SECURITY DEFINER có `search_path` rỗng, tuổi bản ≤ 8 ngày; in một dòng kết quả Markdown.
- `docs/huong_dan/DIEN_TAP_KHOI_PHUC.md` (mới): quy trình và bảng ghi kết quả từng tháng.
- Tests: `tests/test_lt5_dien_tap.py` (5), thêm vào job `rls` của `web.yml`.

## 2026-12-20 — PX4 (web): viết lại Điều khoản và Chính sách quyền riêng tư (bản nháp)

- Nội dung dựa trên Basecamp open-source policies (github.com/basecamp/policies, `LICENSE.md` = CC BY 4.0, đã kiểm; repo đã lưu trữ ngày 06/10/2026), có dòng ghi nguồn ở cuối mỗi trang (`terms.credit`, `privacy.credit`). Basecamp là CC BY (không SA) nên không cần chuyển trang sang SA.
- Chính sách riêng tư đối chiếu Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 (hiệu lực 01/01/2026); chỉ trích các điều đã đọc nguyên văn: Điều 2 khoản 7, Điều 3 khoản 3, Điều 4 khoản 1, Điều 9, Điều 10 khoản 2, Điều 11 khoản 1, Điều 14, Điều 20, Điều 23, Điều 24. Chưa đọc được Điều 38, 39 và nghị định hướng dẫn nên không trích.
- Sửa câu sai "không có công cụ theo dõi bên thứ ba": nay nêu PostHog ghi gì, không ghi gì (theo `web/src/lib/phan_tich/cau_hinh.ts`) và chỉ chạy sau khi đồng ý. Thêm mục bên kiểm soát, quyền, đồng ý, trẻ vị thành niên, chuyển dữ liệu ra nước ngoài, bên xử lý (Neon, Vercel, Brevo, PostHog, Cloudflare Turnstile), báo lộ dữ liệu, liên hệ. Chỗ giữ: `[TÊN ĐƠN VỊ VẬN HÀNH]`, `[EMAIL LIÊN HỆ]`, `[ĐỊA CHỈ]`. Dải "bản nháp" giữ nguyên; không nói luật sư đã duyệt.
- `web/src/components/ProsePage.tsx`: thân mục tách đoạn bằng dòng trống, in dòng ghi nguồn. Không đổi khoá, phiên bản đồng ý, CSDL, động cơ.
- Tests: `web/tests/dieu_khoan.test.ts` (nguồn CC BY, chỗ giữ, không tự nhận luật sư duyệt, không còn câu sai, chỉ trích điều đã kiểm, vi/en cùng số mục).

## 2026-12-20 — PX8 (kiosk): token dùng chung với web, một kiểu vòng focus, chuyển động theo nhịp chung

- `style.css` (chỉ CSS; không đổi `index.html`, `js/`, `i18n.js`, kết quả xếp): thêm token `--sp-xs…lg`, `--dur-fast/base/slow` (120/160/240 ms), `--focus-w`, `--focus-off` cùng thang với DESIGN.md của web. **Bảng màu giữ nguyên từng mã** (có test khoá).
- 24 `border-radius: 10px/6px` chữ trần → `var(--radius-md)` / `var(--radius-sm)` (cùng giá trị, nên không đổi hình); mọi `transition` dùng `--dur-*` và `--ease-out` (trước: 120/150/160/200/220/240 ms và `ease` lẫn lộn).
- Sửa lỗi tiếp cận: `.hs-card:focus-visible` chỉ có bóng `--gold-soft` (~1,3:1 trên giấy) → vòng `--focus-ring`; `.kpi-o`, `.ux1a-the` dùng màu dữ liệu (`--chart-general`) làm vòng focus → `--focus-ring`. Phương án giảm chuyển động đã có (`prefers-reduced-motion`, `html.tat-hieu-ung`) được khoá bằng test.
- Lô 2 (cùng nhánh): `style.css` cuối tệp, khối «PX8 — LÔ 2»: khung một lề `--sp-lg` và một khoảng cách giữa khung; nút cùng chiều cao tối thiểu 36 px (`.btn-nho` vẫn gọn), `aria-busy="true"` có con trỏ chờ; bảng có tiêu đề dính, số `tabular-nums`, kẻ sọc nhẹ tô ở hàng (hover/trạng thái vẫn thắng; nền tiêu đề riêng như `.gt2-bang-cuon th` vẫn thắng); trạng thái rỗng một kiểu. Ảnh trước/sau: `docs/ke_hoach/ux/anh/px8_*_{truoc,sau}.png`. Checker (subagent) tìm 3 điểm MEDIUM, đã sửa cả ba.
- Lô 3 (cùng nhánh; `index.html`, `i18n.js`, `js/09_the_xem.js`, `style.css`): màn Kết quả — ô lọc bảng vào CÙNG hàng với cách xem (id giữ nguyên), khối «việc làm» căn phải một hàng (≥ ~1400 px; hẹp hơn thì cả khối xuống hàng dưới, vẫn căn phải); banner «Việc tiếp theo» tô theo mức độ (vàng nhạt = cần chú ý, rêu nhạt = xong) có biểu tượng, «Xử lý» là nút chính; cột «Lớp» rỗng ẩn bằng CSS (`kqAnCotLopRong`, DOM/thứ tự cột giữ nguyên); ô lọc đổi chữ «Lọc mã hoặc tên» + `aria-label` (khoá `kq_tim_ph` sửa, `kq_tim_aria` mới, đủ VI/EN); thẻ «Tra cứu một học sinh» gọn hơn. Quản lý — biểu mẫu CLB một hàng với «Lưu CLB», công tắc «Chia CLB theo loại» cùng hàng với «?». Viền đậm 2 px của «Gợi ý thay đổi chỉ tiêu» GIỮ (test CT1 khoá; xem «Needs Truong» ở PR).
- Tests: `tests/test_giao_dien_px8.py` (26; lô 1 gồm 14: màu gốc, token, bo góc, vòng focus, transition, reduced-motion, không `blob:`/URL ngoài; 5 phép đo Chromium). Liên quan đã chạy: `test_giao_dien_ux2_nut/chuyen_canh/tro_nang/t3_l3/phong_chu/dk2_ban_mau`, `test_browser_host`, `test_bat_bien_may` (119 đạt); `kiem_nhanh.py` 7/7 (60 ca trùng khít).

## 2026-12-20 — LT2 (web): xoá dữ liệu một học sinh theo yêu cầu (CHỜ TRUONG DUYỆT CHÍNH SÁCH)

- Migration mới `web/neon/migrations/20261220140000_lt2_xoa_theo_yeu_cau.sql` (cần LT1 #109): admin trường, phụ huynh đã xác minh hoặc PA gửi yêu cầu (`yeu_cau_xoa_hoc_sinh`) → ẩn NGAY: cờ `membership.an_luc` + `status = 'left'` (em không còn quyền ở trường, không được xếp, không nhận nhắc) + policy RESTRICTIVE (không ai đọc dòng đó trừ PA), mã HS / lớp / tên / dòng danh sách được cất vào `yeu_cau_xoa.sao_luu` (không cột nào ra API) rồi xoá khỏi chỗ cũ; chỉ hàm hệ thống đổi được cờ. Huỷ trong 30 ngày (`huy_yeu_cau_xoa`) khôi phục y như cũ. Đến hạn, `don_du_lieu_het_han(false)` (thêm loại `yeu_cau_xoa`) gọi `app.xoa_hoc_sinh_den_han`: cả thư mục tệp Blob của mỗi lượt làm vào hàng đợi `tep_cho_xoa` (kể cả tệp tải lên chưa xác nhận), kết quả xếp chép sang `ket_qua_an_danh` với định danh = sha256(muối riêng mỗi trường ‖ id), rồi xoá membership (kéo theo dữ liệu học tập), liên kết / mã phụ huynh, thông báo, đồng ý, hồ sơ nếu em không còn ở trường nào; yêu cầu đã xử lý bỏ id thành viên, id người dùng và lý do. Phụ huynh huỷ được chỉ khi vẫn là phụ huynh đã xác minh. Mỗi bước ghi `audit_log` không chứa mã HS / lớp (`audit_row_change` bỏ hai cột này khi đang xoá theo yêu cầu). `ds_yeu_cau_xoa`, `con_co_the_xoa` cho admin / phụ huynh; `lay_tep_cho_xoa`, `da_xoa_tep` chỉ vai máy chủ.
- Web: trang `/a/[org]/xoa-du-lieu` (gõ lại mã HS để xác nhận, danh sách đang chờ, nút huỷ), lối vào ở trang chủ admin; mục "Xoá dữ liệu của con" ở `/parent`; cron `/api/cron/thong-bao` xoá tệp trên Vercel Blob TRƯỚC rồi mới gỡ khỏi hàng đợi (`web/src/lib/luu_giu/xoa_tep.ts`, `xoaBlobMedia` trong `web/src/lib/media/kho.ts`), chỉ khi `DON_DU_LIEU=1`. Lib `web/src/lib/luu_giu/yeu_cau_xoa.ts`; khối `xoaDuLieu` + mã lỗi mới trong `web/messages/*.json`.
- Tests: `tests/test_lt2_xoa_theo_yeu_cau.py` (13, thêm vào job `rls`), `web/tests/lt2_xoa_theo_yeu_cau.test.ts` (7).

## 2026-12-20 — MD4a (web): thử người dùng Neon Auth "bóng" đăng nhập bằng mã (chỉ thử nghiệm)

- `docs/ke_hoach/MD4A_KET_QUA.md`: trên nhánh thử Neon, người dùng email `<uuid>@ma.clubmatch.invalid` + mật khẩu = mã đăng nhập được không cần xác minh email, nhận cookie phiên và JWT mà RLS (`app.uid()`) chấp nhận; người dùng tạo thẳng bằng SQL (scrypt kiểu Better Auth) cũng đăng nhập được. Đăng ký qua API bị giới hạn tần suất (429) nên MD4 tạo người dùng bóng bằng SQL.
- `web/scripts/md4a_thu_tai_khoan_bong.mjs`: script thử (chỉ đọc biến môi trường, không in mã); không phải tính năng, không chạy trong CI thường.

## 2026-12-20 — BM6 + BM7 (web): Content-Security-Policy có nonce, HSTS, npm audit trong CI

- BM6: `web/src/lib/bao_mat/csp.ts` (mới) dựng CSP theo từng yêu cầu: script chỉ chạy khi mang nonce của trang (+ `'strict-dynamic'` cho script do chúng nạp: Turnstile, PostHog), không `'unsafe-inline'`/`'unsafe-eval'` ở bản build; khung chỉ Turnstile; kết nối chỉ chính trang, Turnstile, máy chủ PostHog (`NEXT_PUBLIC_POSTHOG_HOST` + máy tài sản), Vercel Blob (tải bài MEDIA); `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`. `web/src/proxy.ts` đặt nonce vào header CSP của yêu cầu (Next tự gắn nonce cho mọi script) và của phản hồi, giữ các header next-intl đã đè. `web/src/app/[locale]/layout.tsx` gọi `connection()`: mọi trang vẽ theo yêu cầu (trang dựng sẵn không có nonce). `web/next.config.ts`: `Strict-Transport-Security: max-age=63072000; includeSubDomains`.
- BM7: `npm audit` báo 4 lỗ hổng high (zod 4.1.11 lồng trong `@vercel/blob` → `@vercel/oidc` → `@vercel/cli-config`); `web/package.json` thêm `overrides` để gói đó dùng zod ^4.6.6 (bản sửa), không đổi phiên bản `@vercel/blob`. CI `web.yml` thêm bước `npm audit --audit-level=high`.
- Kiểm bằng Playwright: `web/scripts/kiem-csp.mjs` mở 36 trang công khai (vi + en) trên `next start` bằng Chromium, trượt nếu có vi phạm CSP trong console hoặc thiếu CSP/HSTS; chạy trong job `web` (thêm `playwright` 1.66.1 vào devDependencies). Bản build CI có khoá PostHog giả để trang thật sự nạp PostHog.
- Tests: `web/tests/bao_mat_csp.test.ts` (9).

## 2026-12-20 — UX16 (web): ô nhập mã mời mượt hơn

- `web/src/components/thanh_vien/OMaMoi.tsx` (mới, client): viết hoa và bỏ cách/gạch ngay khi gõ; dán nguyên đường dẫn `…/join?ma=…` (kể cả kèm chữ khác trong tin nhắn) vẫn lấy đúng mã; đếm `n/10 ký tự`; báo ký tự lạ / thừa ký tự ngay (`aria-live`); nút gửi chỉ bật khi đủ 10 ký tự. Bỏ `maxLength` để dán đường dẫn không bị cắt.
- `web/src/lib/thanh_vien/ma_moi.ts` (mới, thuần): `boMaMoi`, `chuanHoaMaMoi` (nhận thêm gạch và đường dẫn; luật 10 chữ/số giữ nguyên), `trangThaiGo`, `hienMaMoi`; `du_lieu.ts` xuất lại `chuanHoaMaMoi` nên máy chủ và trình duyệt dùng một luật.
- `web/src/app/[locale]/join/page.tsx` dùng `OMaMoi`; `web/messages/{vi,en}.json` (`thamGia.dem/du/kyTuLa/thua`, `maHint`); `globals.css` (`.hint-loi`, viền đỏ khi `aria-invalid`).
- Tests: `web/tests/ux16_o_nhap_ma.test.ts` (4). Kiểm tay bằng Chromium 390 px: gõ "abc d" → "ABCD", nút tắt, "4/10 ký tự"; dán câu có đường dẫn → "ABCDE12345", nút bật.

## 2026-12-20 — MD1 (web): thư viện mã đăng nhập cá nhân

- `web/src/lib/ma_ca_nhan/ma.ts` (chỉ máy chủ, chưa có trang nào dùng): `taoMa` (15 ký tự Crockford Base32 = 75 bit từ CSPRNG + 1 ký tự kiểm tra Luhn mod 32), `kiemMa` (lý do: rong / ky_tu_la / thieu / thua / go_sai), `chuanHoa` (chữ thường, gạch, cách, O→0, I/L→1, dán cả đường dẫn `#ma=`), `dinhDang` (XXXX-XXXX-XXXX-XXXX), `bamMa` (HMAC-SHA256 với pepper ≥ 32 ký tự), `bamBang` (so thời gian hằng), `goiY` (4 ký tự cuối).
- Tests: `web/tests/md1_ma_ca_nhan.test.ts` (9: 200 000 mã không trùng, bắt mọi lỗi sai một ký tự, lọt < 1 % lỗi đổi chỗ kề nhau, chuẩn hoá, băm).

## 2026-12-20 — LT1 (web): dữ liệu tạm có thời hạn, tự dọn khi hết hạn

- Học nguyên tắc công bố của các công ty lớn (mỗi loại dữ liệu có thời hạn giữ, hết hạn thì xoá). Bảng thời hạn và lý do: `docs/ke_hoach/LT_LUU_TRU_DU_LIEU.md`.
- SQL: `web/neon/migrations/20261220100000_lt1_luu_giu.sql`: `public.don_du_lieu_het_han(p_chi_dem default true)` (chỉ service_role; mặc định chỉ đếm; xoá dòng quá hạn của `lan_thu_that_bai`, `invite`, `parent_link_code`, `notification`, `email_quota`, `school_application` trong một giao dịch; từ chối khi chế độ chỉ đọc bật), bảng `lan_don_du_lieu` (chỉ thêm, chỉ quản trị nền tảng đọc, có chặn chỉ đọc A6).
- Web: `web/src/lib/luu_giu/don.ts`; cron `web/src/app/api/cron/thong-bao/route.ts` chỉ gọi chế độ xoá khi `DON_DU_LIEU=1` (mặc định giữ hành vi cũ); lỗi dọn không chặn việc gửi nhắc.
- Tests: `tests/test_lt1_luu_giu.py` (5, Postgres; thêm vào job `rls`), `web/tests/lt1_luu_giu.test.ts` (3).

## 2026-12-20 — P1: xếp trên web và nút "Chốt và xếp" nhanh ~13× (bỏ tô hàng trống của Sổ nhập trung gian)

- Đo (docs/kien_truc_10x/01_DO_DAC_HIEN_TRANG.md): ~80 % thời gian một lần xếp là tô nền/kẻ viền hàng trống của tệp Sổ nhập .xlsx chỉ để máy đọc lại ngay. Thuật toán chỉ ~4 %.
- `so_nhap.ghi_so_nhap(..., trang_tri=True)`: tham số mới; `False` chỉ tô hàng có dữ liệu. Giá trị ô, sheet, tiêu đề, kiểm dữ liệu không đổi. Mặc định giữ sổ y như cũ (sổ tải về cho người vẫn đầy đủ).
- `dk2_so_nhap.ghi_tu_ban_mau`, `dang_ky_sang_xep.so_nhap_b64_tu_dk` truyền tiếp tham số; hai đường chỉ-máy dùng `False`: `web/api/phan_bo/chay.py::xep` và `DangKySangXepMixin.dk_chot_va_xep` của kiosk. `web/api/so_nhap/xuat.py` (tải sổ cho người) giữ nguyên.
- Đo trên dữ liệu mẫu 16 em × 8 CLB: `xep` 1,19 s → 0,088 s. Kết quả xếp trùng khít (kiem_nhanh 60 ca, test trùng khít kiosk ↔ web).
- Tests: `tests/test_p1_so_may_nhanh.py` (4: đọc lại cùng dữ liệu, cùng giá trị ô, mặc định y như cũ, nhanh hơn ≥ 3×).

## 2026-12-15 — BS3 (web): biên bản bốc thăm, phiếu giải trình, báo cáo tổng hợp (in / Lưu PDF)

- `web/neon/migrations/20261215120000_bs3_bien_ban.sql`: `public.bien_ban_boc_tham(term, run)` (admin: hạt giống, giờ khoá, dấu vết dữ liệu, người chạy, số kết quả do bốc thăm / do dữ liệu; ghép `cong_bang`) và `public.phieu_giai_trinh(term, ms)` (admin: mọi em; học sinh: chỉ phiếu mình; giáo viên CLB: chỉ hàng và dòng của CLB mình; chủ nhiệm: lớp được gán; ngoài admin từ PUBLISHED). Chỉ đọc, không bảng mới, không số bốc thăm của từng em.
- `web/src/lib/phan_bo/bien_ban.ts` (hàm đọc, `nguonQuyetDinh`, `baoCaoTongHop` ghép D1 + C3 + C4 + C6, không đường ghi), `web/src/components/bien_ban/{BienBanView,PhieuView,BaoCaoView}.tsx`, trang `/a/[org]/hoc-ky/[term]/{bien-ban,phieu,bao-cao}`, `/t/[org]/phieu`, `/s/[org]/phieu`; liên kết từ trang xếp (admin), kết quả (học sinh), lớp (giáo viên). Khối `bs3` trong `web/messages/{vi,en}.json`. Lần xếp thử ghi «mô phỏng».
- Tests: `tests/test_bs3_bien_ban.py` (28, đã thêm vào dòng pytest của job `rls`), `web/tests/bien_ban.test.ts` (7).

## 2026-12-20 — BM2 (web): test quét mọi hàm SECURITY DEFINER + sửa 7 hàm vị từ lộ một bit sang trường khác

- `tests/test_bm2_quet_definer.py` (mới, 10 test) đọc `pg_proc` nên tự quét cả hàm thêm sau này (hiện 154 hàm ở schema `public` và `app`): (1) mọi hàm có `set search_path = ''`; (2) `anonymous`/PUBLIC không có EXECUTE, trừ `app.uid()` và `app.chi_doc_dang_bat()` (danh sách cho phép ghi rõ lý do); (3) admin, học sinh, phụ trách CLB của trường A gọi mỗi hàm trên id của trường B (2 727 lần mỗi vai; đối số sinh theo kiểu và tên đối số, mỗi giá trị thử ít nhất một lần; mỗi lần gọi bị huỷ ngay): kết quả không chứa chuỗi đánh dấu, hạt giống, mã mời / mã phụ huynh hay id nào khác của trường B (id đọc thẳng từ mọi dòng của B trong CSDL), hàm vị từ chỉ được trả false/null, và không dòng nào của trường B đổi (dấu vân tay mọi bảng; bảng mới không nối được về trường thì test báo lỗi). Gieo đủ 40 bảng cho cả hai trường. Ba test tự kiểm: bắt được hàm cố ý rò, hàm cố ý sửa dữ liệu B, và lời gọi chạy đúng vai + uid.
- Migration mới `web/neon/migrations/20261220103000_bm2_vi_tu_cung_truong.sql` (chỉ CREATE OR REPLACE; không đổi bảng, chữ ký, quyền): hàm mới `app.cung_truong(org)` (người gọi thuộc trường, là phụ huynh có liên kết ở trường, là platform admin, hoặc không có uid = việc của máy chủ). Một dòng mỗi lỗi:
  - `app.ket_qua_da_cong_bo`: trả true cho lần xếp đã công bố của trường khác.
  - `public.can_be_staff` (và `public.attempt_can_grade` gọi nó): trả true khi hỏi người phụ trách CLB của trường khác.
  - `public.reserve_member_ok`: trả true cho nhóm ưu tiên + học sinh của trường khác.
  - `public.challenge_has_attempt`: cho biết thử thách của trường khác đã có bài làm.
  - `public.w4_cham_xong`: trả true cho id không tồn tại hoặc của trường khác (cho biết đã chấm xong).
  - `public.w4_danh_tinh_mo`: trả true cho thử thách QUIZ của trường khác.
- `.github/workflows/web.yml`: thêm file test vào job `rls`. Toàn bộ ma trận RLS chạy lại ở máy (Postgres 16): 1 651 test xanh.

## 2026-12-15 — BS5 (web): dùng khi mất mạng (service worker, trang offline VI/EN)

- `web/public/sw.js` + `web/public/sw-quy-tac.js` (mới, không thêm thư viện): tải trước `/offline.html` và biểu tượng; cache-first chỉ cho `/_next/static/*` và biểu tượng; mở trang thì mạng trước, đứt mạng mới trả trang offline. KHÔNG lưu HTML đã đăng nhập hay phản hồi API (máy trường dùng chung); phản hồi `no-store`/`private` không bao giờ được lưu. Cache có phiên bản (`clubmatch-*-v1`), kích hoạt xoá cache cũ.
- `web/public/offline.html` (VI + EN: cái gì dùng được khi mất mạng, nút thử lại); `web/src/components/DangKyOffline.tsx` (chỉ đăng ký ở production) gắn vào `web/src/app/[locale]/layout.tsx`; `web/next.config.ts` header `no-cache` cho `sw.js`; cập nhật chú thích `web/src/app/manifest.ts`.
- `web/scripts/kiem_offline.mjs`: kiểm bằng Chromium thật (tải lại khi mất mạng hiện trang offline, cache không chứa trang động). Không chạy trong CI.
- Tests: `web/tests/mat_mang.test.ts` (23: định tuyến, 5xx, giới hạn cache, riêng tư, cache có phiên bản, mô phỏng sw.js bằng vm, tệp tĩnh).
- Truong đã duyệt (2026-12-15) thay 2 test bảo vệ «không có chế độ ngoại tuyến» (`web/tests/ung_dung_cai_dat.test.ts`) bằng bản siết: chỉ sw.js + sw-quy-tac.js, chỉ DangKyOffline.tsx đăng ký.

## 2026-12-15 — BS4 (web): so sánh giữa các học kỳ

- Hàm SQL chỉ đọc `public.so_sanh_hoc_ky(org, gom_thu)` (`web/neon/migrations/20261215130000_bs4_so_sanh_hoc_ky.sql`): mỗi học kỳ đã công bố một dòng (lần xếp đã chọn): nv1, top2, chưa có chỗ, bốc thăm, hài lòng C3 (chỉ khi ≥ 5 trả lời), số khiếu nại, nhu cầu từng CLB. Admin trường / platform admin. `gom_thu` mặc định false; học kỳ chưa công bố chỉ hiện khi bật và ghi «mô phỏng».
- Web: `web/src/lib/phan_bo/so_sanh_ky.ts`, trang `/a/[org]/so-sanh` (biểu đồ cột nhỏ SVG + bảng + nhu cầu CLB), `web/src/components/so_sanh/BieuDoCot.tsx`, tải Excel `/api/so-sanh/[org]`, lối vào ở danh sách học kỳ, khối `bs4` trong `web/messages/{vi,en}.json`.
- Tests: `web/tests/so_sanh_ky.test.ts` (6), `tests/test_bs4_so_sanh_hoc_ky.py` (RLS; chạy ở job `rls`, thêm vào `web.yml`).

## 2026-12-15 — BS2 (web): vòng 2 cho học sinh chưa có CLB

- Migration `web/neon/migrations/20261215110000_bs2_vong_2.sql` (chưa áp lên nhánh Neon thử: chỉ chạy trên Postgres thường qua `tests/test_bs2_*.py`): `allocation_run.vong` + `base_run_id` (lần vòng 2 = dòng MỚI, không bao giờ có `chosen_at`), `round2_window`, `round2_preference`, `placement_change.ly_do` thêm `vong_2` (giữ `vang`), hàm `mo_vong_2`, `dong_vong_2`, `vong2_cua_toi`, `gui_nguyen_vong_vong2`, `vong2_tong_quan`, `vong2_dau_vao`, `ghi_vong_2`, `cong_bo_vong_2`, `vong2_ket_qua_cua_toi`.
- Chỗ vòng 1 cố định; vòng 2 chỉ lấy chỗ trống (sức chứa - đang giữ - lời mời C6 mở). Cùng hạt giống khoá, cùng tập học sinh nên cùng bộ số bốc thăm (SQL từ chối nếu lệch), cùng điểm và huy chương; độ ưu tiên không dùng kết quả vòng 1 hay hạng nguyện vọng.
- Web: `web/src/lib/phan_bo/{vong2,vong2_dau_vao,chay_vong2}.ts`, trang học sinh `/s/[org]/vong-2`, trang admin `/a/[org]/hoc-ky/[term]/vong-2`, kết quả vòng 2 ở trang kết quả, thông báo `vong_2_mo` / `vong_2_ket_qua`; trang so sánh lần xếp và công bằng chỉ đọc `vong = 1`. Thông điệp ở khoá `bs2`.
- Tests: `tests/test_bs2_vong_2.py` (32), `tests/test_bs2_hoc_sinh.py` (25), `tests/test_bs2_xep.py` (29), `tests/test_bs2_dong_co.py` (4, động cơ kiosk: STB trùng, chỉ chỗ còn lại, ưu tiên không phụ thuộc vòng 1), `web/tests/vong2.test.ts`, `web/tests/vong2_dau_vao.test.ts`.

## 2026-12-15 — BS1 (web): khảo sát tuần 3 về CLB em thực sự đang học

- Ba tuần sau khi công bố (mở +21 ngày, đóng +35 ngày; mốc công bố = lần đầu sang PUBLISHED trong `audit_log`), mỗi học sinh trả lời cho từng CLB đang học: hài lòng 1–5, có chọn lại không, nhận xét tùy chọn ≤ 300 ký tự. Dữ liệu THẬT, không vào ưu tiên xếp. Sửa được khi cửa sổ còn mở.
- SQL: `web/neon/migrations/20261215100000_bs1_khao_sat_tuan3.sql` (bảng `khao_sat_tuan3` RLS chỉ đọc dòng của mình; `khao_sat_cua_toi`, `gui_khao_sat`, `thong_ke_khao_sat`, `thong_ke_khao_sat_clb`, `app.tao_nhac_khao_sat`; `thong_bao_cua_toi` thêm một dòng gọi nhắc). Admin/phụ trách CLB chỉ thấy tổng hợp từ 5 câu trả lời, che bù để không suy ra nhóm nhỏ; nhận xét chữ không bao giờ được trả ra.
- Web: `web/src/lib/phan_bo/khao_sat.ts`, `web/src/lib/viec_can_lam/khao_sat.ts`, trang `/s/[org]/khao-sat`, `KhaoSatForm`, `ViecKhaoSat` (Việc cần làm), `TongHopKhaoSat` (trang phân bổ của admin), chuông `khao_sat_tuan3`, khối `bs1` trong `web/messages/*.json`.
- Tests: `tests/test_bs1_khao_sat.py` (72), `web/tests/bs1_khao_sat.test.ts`.

## 2026-12-15 — UI13 / UI14 / UI15 (web): đổi VI/EN không xê dịch, phiếu bốc thăm bớt màu, câu chữ liền mạch

- UI13: `web/src/components/ChuCoDinh.tsx` (mới) giữ chỗ cho nhãn điều hướng bằng nhãn dài nhất của mọi ngôn ngữ (bản ẩn `aria-hidden`), nên thanh đầu trang không xê dịch khi đổi VI/EN (đo: lệch tới 34 px → 0 px trên mọi trang, 360–1440 px). `web/src/app/[locale]/layout.tsx` nạp `navMoiNgonNgu`; `NavLinks.tsx`, `TaiKhoanNav.tsx` dùng `ChuCoDinh`. `LocaleSwitch.tsx`: `scroll={false}` và giữ đúng vị trí cuộn (đổi ngôn ngữ ở giữa trang không nhảy về đầu), cờ `data-giu-yen` tắt hiệu ứng vào trang trong 1,2 giây sau khi đổi (`motion.css`).
- UI14: phiếu bốc thăm (`.stub`, `web/src/app/globals.css`) thành phiếu giấy viền nét đứt, số màu mực, chỉ một chấm vàng nhỏ (trước: nền vàng cả phiếu). DESIGN.md cập nhật mô tả Lottery Stub.
- UI15: thanh điều khiển chạy thử trên điện thoại đặt câu trạng thái thành một dòng riêng, xuống dòng thay vì cắt "…", giữ cao 3 dòng nên không nhảy giữa các bước. Câu chữ (`web/messages/vi.json`, `en.json`): làm liền mạch các câu cụt ở trang Cách hoạt động, Chạy thử, Nghiên cứu, Hỏi đáp, bản nháp pháp lý và vài thông báo lỗi ở cổng ("Thử lại." → "Hãy thử lại.").
- Tests: `web/tests/doi_ngon_ngu.test.ts` (6: ChuCoDinh và nhãn ẩn, layout nạp nhãn mọi ngôn ngữ, khoá nav khớp hai ngôn ngữ, giữ cuộn, phiếu không tô vàng, câu trạng thái không bị cắt).

## 2026-12-15 — UI10-FIX1 (web): dải sáng ở eyebrow trang chủ không còn làm mất nửa dòng chữ

- `web/src/app/motion.css`: mask của `.text-shimmer` dùng `repeat-x` thay `no-repeat` (ngoài vùng ảnh mask chữ bị trong suốt, ảnh chụp thấy "Xếp câu lạc bộ cho t…").
- Tests: `web/tests/chuyen_dong.test.ts` (+1: mask lặp ngang, không no-repeat).

## 2026-12-15 — UI10 / UI11 / UI12 (web): chuyển động, tải nhanh hơn, chịu tải đông, dùng thật

- UI10 (chuyển động, chuyển thể các mẫu của motion-primitives, MIT, không thêm thư viện): `web/src/app/motion.css` (cuộn tới đâu hiện tới đó bằng `animation-timeline: view()`, thanh tiến độ cuộn, đầu trang nổi bóng khi cuộn, tiêu đề hiện từng từ, dải sáng chạy qua eyebrow bằng mask, viền sáng chạy quanh thẻ kết quả mẫu, quầng sáng sau nút kêu gọi, số bốc thăm lăn từng chữ số, FAQ mở / đóng mượt, menu popover trượt vào, gạch chân trượt ở thanh cổng, nút co khi nhấn, khung chờ lấp lánh). Thành phần `web/src/components/chuyen_dong/` (`ChuHienTungTu`, `SoTruot` là server, không JS; `Spotlight`, `HieuUngTroChuot` nghiêng / nam châm, `VetDieuHuong` chỉ chạy với chuột chính xác). Mọi dịch chuyển nằm trong `prefers-reduced-motion: no-preference`; chữ LCP không bắt đầu ở opacity 0; không chữ gradient, không vàng ngoài số bốc thăm. DESIGN.md: thay "nothing else moves on load" bằng quy tắc chuyển động mới.
- UI11 (tốc độ): layout chỉ gửi xuống trình duyệt nhóm bản dịch client cần (`web/src/i18n/tin_nhan_khach.ts`, `NS_CHUNG`; trang đăng ký, làm bài, chạy thử bọc `<TinNhanKhach>`): HTML trang chủ 150 KB → 46 KB (gzip 39 KB → 10 KB). Font không tải trước cả 12 tệp (`preload: false`). Thanh cổng dùng `next/link` (chuyển trang phía client, tải trước). `poweredByHeader: false`. Đo (Playwright, Slow 4G mô phỏng, CPU chậm 4 lần, trung vị 3 lần, máy cục bộ): LCP 880–1044 ms → 852–892 ms, dung lượng 345–362 KB → 278–316 KB, CLS 0.
- UI11 (chịu tải): bộ đếm chỗ hẹn lần hỏi bằng `khoangHoiTiep` (`web/src/lib/dang_ky/hoi_cho.ts`): chờ thêm ngẫu nhiên 0–40 % (không bao giờ dưới 15 giây), lùi gấp đôi tới 8 lần chu kỳ khi 429 / 5xx / mất mạng, dừng khi 401 / 400; route thêm `stale-while-revalidate=20`.
- UI12 (dùng thật): `error.tsx` (thử lại, về trang chủ, chỉ hiện mã digest), `global-error.tsx`, `loading.tsx` có khung chờ cho cổng a / s / t, thông báo, phụ huynh, super; header bảo mật (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options: DENY`, `Permissions-Policy`); biểu tượng ứng dụng lưu 7 ngày. Khoá mới `a11y.loading`, `errors.trang.*` (vi / en).
- Tests: `web/tests/tin_nhan_khach.test.ts` (quét mọi tệp "use client": không thiếu nhóm bản dịch), `web/tests/hoi_cho.test.ts` (không nhanh hơn chu kỳ, lùi dần, 800 máy không dồn một giây), `web/tests/chuyen_dong.test.ts` (giảm chuyển động, LCP, quy tắc DESIGN.md, kẹp góc nghiêng). Sửa kỳ vọng cũ theo hành vi mới, cùng độ chặt: `web/tests/dang_ky.test.ts` (setTimeout + khoangHoiTiep thay setInterval, cấm setInterval), `web/tests/tab_cong.test.ts` (thứ tự thuộc tính của `next/link`).

## 2026-12-14 — SUA-F3 (web): khoá tranh chấp khi lời mời hết hạn và giới hạn thử mã 60 phút

- Migration mới `web/neon/migrations/20261214030000_sua_f3_khoa_va_gioi_han_thu.sql` (chỉ CREATE OR REPLACE thân hàm; không đổi bảng, cột, quyền, chữ ký).
- K1: `tra_loi_loi_moi` (nhận / từ chối lời mời), `tra_cho` (trả chỗ), `tra_cho_do_vang` (trả chỗ do vắng) gọi `app.het_han_loi_moi` TRƯỚC rồi mới khoá membership và CLB (trước: khoá rồi mới dọn, hai em cùng làm trên một lời mời đã hết hạn thì bế tắc 40P01). `app.het_han_loi_moi` khoá tư vấn theo học kỳ (một lần dọn mỗi lúc) và khoá CLB có lời mời hết hạn theo id trước khi đổi `seat_offer` (nên các hành động chỗ ngồi của cùng một học kỳ chạy lần lượt); `quet_loi_moi` duyệt học kỳ theo id. `tra_cho` chỉ dọn khi học kỳ đang ở giai đoạn chỗ ngồi (như F1).
- K2: `app.ghi_that_bai_thu` ghi theo khối 10 phút, `app.bi_khoa_thu` cộng các khối trong một giờ qua (khối hiện tại + 6 khối trước): không ai quá 5 lần sai trong bất kỳ 60 phút nào (trước: theo giờ đồng hồ, sai vắt qua đầu giờ vẫn lọt). `app.cua_so_gio()` giữ nguyên, không còn ai gọi.
- Tests: `tests/test_sua_f3_khoa_va_thu.py` (2: hai em cùng làm trên lời mời hết hạn, ba kết nối thật, không lỗi; 5 lần sai vắt qua đầu giờ thì lần 6 bị khoá). `tests/test_sua_f2_dinh_danh.py::test_cua_so_mot_gio_that_bai_cu_khong_tinh` dời dòng thất bại cũ ra ngoài cửa sổ mới (80 phút trước). Thêm file test vào ma trận RLS `.github/workflows/web.yml`.

## 2026-12-14 — F2 (web): sửa danh tính và truy cập (S1–S5, S12, B7–B12, I8, A7, A6)

- Migration mới `web/neon/migrations/20261214020000_sua_f2_danh_tinh.sql` (chỉ CREATE OR REPLACE / ALTER; không sửa migration cũ). Bảng `lan_thu_that_bai` (RLS, không ai ghi thẳng, trigger chỉ đọc A6): sai quá 5 lần / giờ / người / loại (`ma_moi`, `ma_phu_huynh`) thì `tham_gia` và `lien_ket_phu_huynh` trả `qua_nhieu_lan_thu` (hàm trả về chứ không raise nên dòng thất bại được giữ). D5: mã sai / đã dùng / đã huỷ / hết hạn / học sinh đã rời trường cùng trả `ma_ph_khong_hop_le`; chưa đồng ý thì trả `can_dong_y` trước khi tra mã. Mã mời tạo mới hết hạn sau 30 ngày (mã cũ giữ nguyên; chọn "0 ngày" ở giao diện vẫn không hết hạn).
- `tham_gia`: so sánh tên miền email chính xác (`split_part` + đúng một `@`; `a@evil.com@school.edu`, tên miền con, hậu tố đều chờ duyệt) và dòng danh sách chỉ khớp khi `claimed_by` rỗng hoặc chính người dùng. Tên miền email của trường chỉ platform admin đặt / đổi (`guard_organization_update`, ô nhập trên trang Thành viên chỉ hiện cho PA, admin trường thấy giá trị và lời nhờ PA) + chỉ mục duy nhất `organization_email_domain_uq` (nếu dữ liệu đã trùng thì cảnh báo, không tạo).
- D7: `dang_ky_truong` cần email đã xác minh (`email_chua_xac_minh`), PA thấy email người nộp kèm nhãn đã / chưa xác minh; duyệt bắt `unique_violation` → `slug_da_dung`; `dang_ky_truong` tách theo tên ràng buộc (`da_co_don_cho` / `slug_da_dung`); thêm tên đường dẫn dành riêng (`a`, `s`, `t`, `join`, `parent`, `consent`, `contact`, `faq`, `privacy`, `terms`, `research`, `register-school`, `sign-in`, `sign-out`, `notifications`, `how-it-works`, `robots`, `sitemap`), từ chối dấu `-` cuối và `--`, từ chối ký tự điều khiển / rộng bằng không / bidi trong tên, tỉnh, chức vụ, ghi chú (ghi chú cho xuống dòng).
- D5: `tao_ma_phu_huynh` khoá dòng membership của học sinh trước khi đếm (tối đa 5 mã được tuần tự hoá), `unique_violation` → `thu_lai_sau`. `bo_lien_ket_phu_huynh` báo bên còn lại (`phu_huynh_bo_lien_ket`) và ghi rút đồng ý: cột mới `consent.revoked_at` (NULL mặc định; trigger `consent_chi_them` chỉ cho đặt một lần, mọi cột khác bất biến) + `audit_log` `rut_dong_y_phu_huynh`.
- B9 (web): mã mời đã nhớ trong cookie `cm_ma_moi` được dùng ngay sau đăng nhập kể cả khi người dùng đã có cổng (`/api/moi/dung-ma`, xoá cookie trước khi gọi); `src/lib/thanh_vien/dung_ma.ts`.
- A6: tiêu đề `sao-luu.yml` trỏ đúng `docs/huong_dan/SAO_LUU_KHOI_PHUC.md`; bước 6 tài liệu khôi phục nói rõ `--nguon` là nhánh cũ, `--dich` là nhánh mới; `.github/sao_luu_kiem.py` thoát 1 khi bảng nguồn có dữ liệu mà bản khôi phục 0 dòng; workflow truyền chuỗi kết nối qua biến `PG*` (`--xuat-pg`, `--nguon-env`, `--dich-env`) thay vì dòng lệnh. Chặn chỉ đọc chỉ áp dụng cho người có JWT (service_role vẫn ghi): ghi trong header migration và có test.
- Vòng 2 (checker): bộ giới hạn thất bại khoá tư vấn `pg_advisory_xact_lock` theo (người, loại) trước khi kiểm, nên N yêu cầu song song chỉ được chấp nhận tối đa 5 lần đoán (test nhiều kết nối thật, giao dịch commit, kèm kiểm dòng thất bại còn sau commit); tên trường (admin trường cũng sửa được) không chứa ký tự lạ (`guard_organization_update`). Gộp nhánh F1 (#98) vào chồng PR.
- Tests: `tests/test_sua_f2_dinh_danh.py` (62: giới hạn thất bại, mã chung D5, hạn 30 ngày, tên miền chính xác, danh sách đã nhận, tên miền chỉ PA + duy nhất, email xác minh, đường dẫn / ký tự lạ, rút đồng ý, chặn chỉ đọc theo JWT, ba ca chạy đua B10 / B11 / B12 trên CSDL tạm), `tests/test_a6_sao_luu.py` (+3), `web/tests/sua_f2.test.ts`. Sửa kỳ vọng cũ cho đúng hành vi mới: `test_d5_phu_huynh.py` (mã chung), `test_d7_truong_dang_ky.py` (đăng nhập có email xác minh), `test_a7_thanh_vien.py::test_ten_mien_truong` (PA đặt tên miền).

## 2026-12-14 — SUA-F1 (web): sửa lỗi xếp chỗ ngồi và danh sách chờ (7 báo cáo kiểm tra)

- Migration mới `web/neon/migrations/20261214010000_sua_f1_xep_cho_ngoi.sql` (không sửa migration cũ): B1 `ghi_lan_xep` xoá lần đã chọn và `term.allocation_done_at` khi có lần xếp mới (không công bố lần cũ); B2 khoá hàng `term` rồi mới kiểm giai đoạn; I4 `chon_lan_xep` trả `che_do_chi_doc`; B3/B4 `tra_cho`, `tra_cho_do_vang`, `tra_loi_loi_moi` khoá `membership` của em trước (for no key update) rồi đọc lại chỗ hiện tại; B5 nhận lời mời kiểm lại sức chứa, hạ sức chứa thì lời mời vượt thành `huy` + thông báo `loi_moi_huy`; B6 `moi_cho_trong` giữ thứ tự danh sách chờ và chạy lại cho mọi CLB cùng buổi sau mỗi lần trả lời / hết hạn / bỏ chỗ (`app.moi_lai_cho_ngay`); S8 trigger chỉ-thêm cho `placement_change`, `seat_offer` chỉ đổi `trang_thai` / `tra_loi_luc`; I9 một mốc `het_luc`, `placement_change.club_id` ON DELETE RESTRICT, nhận lời mời kiểm `het_luc` sau khoá.
- Web: S6 `web/src/lib/phan_bo/goc.ts` (gốc hàm Python lấy từ `VERCEL_URL` / `NEXT_PUBLIC_SITE_URL`, không từ header; production thiếu cấu hình thì từ chối) dùng trong `phan-bo/actions.ts`; S7 `chay.ts` đọc lại dữ liệu ngay trước `ghi_lan_xep`, đổi thì `du_lieu_da_doi`; B14 route cron `thong-bao` bọc lỗi (500, `loi_chung`, không lộ chữ gốc); thông báo `loi_moi_huy` (vi / en).
- Tests: `tests/test_sua_f1_c1.py` (4), `tests/test_sua_f1_c6.py` (25, gồm thử đồng thời hai kết nối), `web/tests/phan_bo_goc.test.ts`, `web/tests/sua_f1_web.test.ts`; hai chỗ "hết hạn" trong `tests/test_c6_danh_sach_cho.py` đặt `session_replication_role = replica` để lùi giờ (trigger S8 chặn sửa `het_luc`); thêm vào ma trận RLS `.github/workflows/web.yml`.
- Vòng 2 (checker): `app.khoa_clb_cho` khoá mọi CLB liên quan theo id (membership -> CLB -> seat_offer) trong `tra_cho`, `tra_loi_loi_moi`, `tra_cho_do_vang`; `moi_cho_trong` chèn lời mời bằng `on conflict do nothing` (không lộ 23505); test đồng thời + test không hàm nào sửa / xoá `placement_change`; `thanh-vien/page.tsx` lấy gốc liên kết từ `SITE_URL`, không từ header.

## 2026-12-13 — D7 (web): trường tự đăng ký, quản trị nền tảng duyệt

- Migration mới `web/neon/migrations/20261214000000_d7_truong_dang_ky.sql`: bảng `school_application` (tên trường, đường dẫn đề xuất, tỉnh / thành, chức vụ, số học sinh, ghi chú; chờ / duyệt / từ chối / rút). Người nộp đọc đơn của mình, platform admin đọc mọi đơn; không ai ghi thẳng; trigger chỉ đọc A6. Hàm `dang_ky_truong` (đã đăng nhập; mỗi người một đơn chờ, tối đa 3 đơn / 30 ngày; đường dẫn chưa có trường hay đơn chờ nào dùng, không trùng tên trang dành riêng; báo mọi platform admin `truong_dang_ky_moi`; ghi `audit_log`), `huy_dang_ky_truong`, `don_dang_ky_cua_toi`, `ds_don_dang_ky` (PA), `duyet_dang_ky_truong(id, slug)` (PA; tạo trường `active`, người nộp thành `school_admin`; thoả thuận dữ liệu A5 vẫn do admin trường ký; sửa đường dẫn được khi duyệt; báo `truong_duoc_duyet`), `tu_choi_dang_ky_truong(id, ly_do)` (PA; lý do bắt buộc; báo `truong_bi_tu_choi`).
- Web: trang `/dang-ky-truong` (`/en/register-school`: gửi đơn, để trống đường dẫn thì tạo từ tên trường; xem trạng thái, lý do từ chối, rút đơn; khi duyệt có nút vào trang quản trị trường), mục "Đơn đăng ký trường đang chờ" trên `/super` (duyệt hoặc từ chối). Trang đăng nhập (tài khoản chưa thuộc trường nào) có nút "Đăng ký trường mới". Thông báo của ba loại mới mở đúng trang. `web/src/lib/truong/dang_ky.ts`, `web/src/components/truong/DonDangKyPa.tsx`.
- Tests: `tests/test_d7_truong_dang_ky.py` (31: nộp, xem, báo PA, audit; chưa đăng nhập; dữ liệu và đường dẫn sai, dành riêng, đã có trường; viết hoa được hạ thấp; một đơn chờ, đường dẫn đang chờ; 3 đơn / 30 ngày; rút đơn; chỉ đọc; ai đọc bảng; không ghi thẳng; PA xem danh sách; người khác không duyệt; duyệt tạo trường và admin; đổi đường dẫn khi duyệt; đường dẫn trùng; không xử lý hai lần; từ chối cần lý do; nộp lại sau từ chối). `web/tests/dang_ky_truong.test.ts` (2). CI chạy `test_d7_truong_dang_ky.py` trong ma trận RLS.

- Gộp main (UI1–UI9) vào chồng PR: trang giáo viên bỏ nút Thử thách (đã có thẻ mục), giữ nút Lớp chủ nhiệm; `trangCuaToi` đưa phụ huynh tới `/phu-huynh` (`/en/parent`) thay vì đường sai; bỏ khoá `giaoVien.thuThachLink` không còn dùng.

- Bảo mật (A7): `tham_gia` chỉ tự duyệt theo tên miền email trường cho mã mời HỌC SINH (đúng KIEN_TRUC_WEB §7.2). Mã mời `club_staff`/`homeroom` luôn chờ duyệt, để lộ mã giáo viên thì học sinh có email trường cũng không thành giáo viên. Test: `test_ma_moi_giao_vien_luon_cho_duyet_ke_ca_cung_ten_mien` (2 vai). Sửa thẳng tệp migration A7 vì chưa chạy trên Neon.

## 2026-12-13 — D5 (web): phụ huynh liên kết bằng mã của con và xem kết quả của con (chỉ đọc)

- Migration mới `web/neon/migrations/20261213230000_d5_phu_huynh.sql`: bảng `parent_link_code` (mã 8 ký tự không có chữ dễ nhầm, hạn 7 ngày, dùng một lần; chỉ học sinh chủ mã đọc; không ai ghi thẳng; trigger chỉ đọc A6). Hàm `tao_ma_phu_huynh(org)` (học sinh đang học; tối đa 5 mã còn hiệu lực), `huy_ma_phu_huynh(id)`, `phu_huynh_cua_em(org)`, `lien_ket_phu_huynh(ma, dong_y)` (bắt buộc đồng ý; ghi `guardian_link` đã xác minh, vai `parent` của trường, `consent` loại `parent` bản nháp `draft-2026-12`, báo học sinh `phu_huynh_lien_ket`, `audit_log` có cờ dưới 18 tuổi; không biết năm sinh thì coi như dưới 18), `bo_lien_ket_phu_huynh(parent, student)` (một trong hai bên gỡ; phụ huynh hết con ở trường thì vai thành `left`), `con_cua_toi()` (mỗi con đã xác minh: học kỳ đã công bố gần nhất, CLB từng buổi theo chỗ hiện tại C6, nguyện vọng mấy, số buổi có mặt / vắng / vắng có phép). Không mở RLS của `allocation_result` hay `profile` cho phụ huynh. Mã lỗi mới `ma_ph_sai`, `ma_ph_da_dung`, `ma_ph_het_han`, `qua_nhieu_ma`, `can_dong_y`, `khong_tu_lien_ket`.
- Web: trang học sinh `/s/[org]/phu-huynh` (tạo, huỷ mã; xem và gỡ phụ huynh; liên kết từ trang kết quả và từ thông báo), trang phụ huynh `/phu-huynh` (`/en/parent`: nhập mã kèm ô đồng ý, văn bản BẢN NHÁP chờ pháp lý; bảng CLB và điểm danh của từng con; thôi theo dõi). Tài khoản chỉ có vai phụ huynh đăng nhập thì vào trang này; trang đăng nhập có nút "Tôi là phụ huynh". `web/src/lib/phu_huynh/du_lieu.ts`.
- Tests: `tests/test_d5_phu_huynh.py` (35: tạo, xem, huỷ mã; tối đa 5 mã; chỉ học sinh chủ mã thấy; liên kết ghi đủ guardian_link, vai, đồng ý, thông báo, audit; dưới 18 và không rõ năm sinh; mã sai, đã dùng, hết hạn, tự liên kết, học sinh đã rời trường; cần đồng ý và không ghi gì; chỉ đọc; không ghi thẳng; hai bên gỡ, người khác không gỡ; phụ huynh thấy kết quả sau công bố, trước công bố chưa thấy; chưa xác minh không thấy; vẫn không đọc thẳng bảng kết quả). `web/tests/phu_huynh.test.ts` (4), `web/tests/auth/portal.test.ts` (phụ huynh vào trang phụ huynh). CI chạy `test_d5_phu_huynh.py` trong ma trận RLS.

## 2026-12-13 — D2 (web): lịch sinh hoạt CLB tải về dạng .ics

- Migration mới `web/neon/migrations/20261213220000_d2_lich.sql`: bảng `term_calendar` (khoảng ngày CLB sinh hoạt của học kỳ, tối đa một năm) và `day_time` (mỗi buổi vào thứ mấy, 1 = thứ Hai .. 7 = Chủ nhật, ghi rõ vì `session_day.weekday` chỉ là số tự do; giờ bắt đầu / kết thúc, để trống là cả ngày). Chỉ admin của học kỳ đọc bảng; không ai ghi thẳng; trigger chỉ đọc A6. Hàm `dat_lich(term, tu, den, gio)` (admin trường / platform admin; kiểm ngày, thứ, giờ, buổi thuộc học kỳ; lỗi thì không ghi gì; ghi `audit_log`), `lich_hoc_ky(term)` (admin), `lich_cua_toi(term)` (học sinh: CLB đang giữ chỗ theo C6; giáo viên CLB: CLB mình phụ trách; chỉ từ khi công bố).
- Web: trang admin `/a/[org]/hoc-ky/[term]/lich` (liên kết từ trang xếp), tải lịch `/api/lich/[term]` (iCalendar: sự kiện lặp hằng tuần, giờ Asia/Ho_Chi_Minh, cả ngày khi không có giờ) từ trang kết quả của học sinh và trang điểm danh của giáo viên. `web/src/lib/lich/ics.ts`.
- Tests: `tests/test_d2_lich.py` (31: admin và PA đặt / đọc lịch; người khác không đặt; ngày sai; giờ, thứ, buổi sai không ghi gì; cả ngày; bỏ buổi khỏi lịch; audit; chỉ đọc; không ghi thẳng; học sinh thấy CLB của mình; giáo viên thấy CLB phụ trách; đổi chỗ theo chỗ hiện tại; trước công bố; chưa có lịch; người ngoài trường; học sinh không đọc bảng). `web/tests/lich_ics.test.ts` (7). CI chạy `test_d2_lich.py` trong ma trận RLS.

- Sửa (CodeQL): `thoat` trong `web/src/lib/lich/ics.ts` thoát dấu `;` thành `\;` như iCalendar yêu cầu (trước đó chuỗi `"\;"` trong JS chỉ là `;`). Hai khẳng định trong `web/tests/lich_ics.test.ts` mang cùng lỗi đã sửa theo.

## 2026-12-13 — D1 (web): bảng công bằng của lần xếp (nguyện vọng 1, bốc thăm, theo lớp)

- Migration mới `web/neon/migrations/20261213210000_d1_cong_bang.sql`: hàm chỉ đọc `public.cong_bang(term, run)` cho admin trường và platform admin. Mặc định lần xếp đã chọn; truyền một lần xếp thử của cùng học kỳ để so sánh. Đếm theo lượt (một em ở một buổi): nguyện vọng 1, có nguyện vọng, CLB tự do, chưa có chỗ, có bốc thăm chạm tới, vào CLB nhờ bốc thăm; chia theo hạng nguyện vọng, theo buổi, theo lớp. Lớp dưới 5 lượt chỉ có tổng số. Không bảng mới.
- Web: trang `/a/[org]/hoc-ky/[term]/cong-bang` (ghi rõ số thật của lần đã chọn hay số mô phỏng của lần xếp thử; chọn lần xếp để xem), liên kết từ trang xếp khi đã có lần xếp. `web/src/lib/phan_bo/cong_bang.ts`.
- Tests: `tests/test_d1_cong_bang.py` (14: người ngoài, chưa chọn, lần xếp khác học kỳ, số của lần đã chọn, lần thử, lớp nhỏ ẩn phân bố, lớp đủ 5 lượt có phân bố, bốc thăm, chế độ chỉ đọc). `web/tests/cong_bang.test.ts` (3). CI chạy `test_d1_cong_bang.py` trong ma trận RLS.

## 2026-12-13 — D6 (web): điểm danh từng buổi CLB, trả chỗ sau 2 trong 3 buổi vắng không phép

- Migration mới `web/neon/migrations/20261213200000_d6_diem_danh.sql`: bảng `attendance_session` (một buổi của một CLB, mỗi ngày một buổi) và `attendance_mark` (có mặt / vắng không phép / vắng có phép) cho các em đang giữ chỗ (chỗ hiện tại của C6). Admin trường, platform admin và giáo viên CLB đọc buổi của CLB; học sinh đọc điểm danh của mình; không ai ghi thẳng; trigger chỉ đọc A6. Hàm `clb_diem_danh(term)`, `diem_danh_clb(club)`, `diem_danh(club, ngay, marks)` (ngày không ở tương lai, không quá 120 ngày; ghi đè được; em mới bị ghi vắng không phép được báo `vang_canh_bao`; ghi `audit_log`), `tra_cho_do_vang(club, ms)` (chỉ khi vắng không phép từ 2 trong 3 buổi gần nhất; ghi `placement_change` lý do `vang`, báo em `tra_cho_vang`, mời em kế tiếp trong danh sách chờ). Không bao giờ tự trả chỗ. `placement_change.ly_do` thêm `vang`.
- Web: trang giáo viên `/t/[org]/diem-danh` và `/t/[org]/diem-danh/[club]` (liên kết từ trang danh sách C5), trang admin `/a/[org]/hoc-ky/[term]/diem-danh` và `/[club]` (liên kết từ trang xếp sau công bố). Một giao diện chung: chọn ngày, mọi em mặc định có mặt, lưu; bảng 6 buổi gần nhất; mục "Có thể trả chỗ" với ô xác nhận. Trang kết quả của học sinh có mục "Điểm danh của em" và lời nhắc khi đã vắng. `web/src/lib/phan_bo/diem_danh.ts`.
- Tests: `tests/test_d6_diem_danh.py` (29: giáo viên CLB, admin, PA ghi và đọc; báo vắng không lặp; 2 trong 3 thì trả chỗ được, có thông báo, lý do và audit; chỉ tính 3 buổi gần nhất; vắng có phép không tính; em đã rời CLB; chỉ em đang giữ chỗ; ngày sai; dữ liệu sai; người khác và giáo viên CLB khác không điểm danh; danh sách CLB theo phạm vi; ngoài giai đoạn; chỉ đọc; ai đọc được gì; không ghi thẳng; trả chỗ mời người chờ). `web/tests/diem_danh.test.ts` (5). CI chạy `test_d6_diem_danh.py` trong ma trận RLS.

## 2026-12-13 — C6 (web): danh sách chờ có lời mời 48 giờ, trả chỗ, mời lại tự động

- Migration mới `web/neon/migrations/20261213190000_c6_danh_sach_cho.sql`: bảng `seat_offer` (lời mời vào một CLB cho một em đang ở danh sách chờ: chờ / nhận / từ chối / hết hạn; hạn 48 giờ; mỗi em một lời mời cho mỗi CLB và một lời mời đang mở mỗi buổi) và `placement_change` (mỗi thay đổi chỗ sau công bố; lần xếp đã chọn không bị sửa). Học sinh đọc dòng của mình, admin trường và platform admin đọc của học kỳ; không ai ghi thẳng; trigger chỉ đọc A6. `app.cho_hien_tai(term)` = kết quả lần xếp đè bởi thay đổi mới nhất. `app.moi_cho_trong(club)`: còn chỗ (sức chứa - đang giữ - lời mời mở) thì mời em kế tiếp theo vị trí danh sách chờ, chỉ khi CLB đó đứng trước chỗ hiện tại của em trong nguyện vọng; báo em (`moi_vao_clb`), ghi `audit_log`. Hàm `tra_loi_loi_moi(offer, nhan)` (nhận thì đổi chỗ và mời người cho chỗ cũ), `tra_cho(term, day)`, `moi_tiep_theo(club)` (admin, sau khi tăng sức chứa), `tong_quan_cho(term)` (admin), `quet_loi_moi()` (chỉ service_role, cho cron). Chỉ PUBLISHED / APPEAL / MONITORING. `danh_sach_xep` (C5) nay dùng chỗ hiện tại.
- Web: trang kết quả của học sinh có mục "Danh sách chờ và đổi chỗ" (lời mời đang mở với giờ hết hạn, Nhận chỗ / Từ chối; trả chỗ cần đánh dấu xác nhận; lịch sử thay đổi) và dòng "Chỗ hiện tại" trong buổi đã đổi. Trang admin `/a/[org]/hoc-ky/[term]/danh-sach-cho` (sức chứa, đang giữ, đang chờ trả lời, đã nhận, còn chờ; nút "Mời ngay"); trang xếp có liên kết từ khi công bố. Cron `/api/cron/thong-bao` gọi thêm `quet_loi_moi()`. Thông báo `moi_vao_clb` mở trang kết quả. `web/src/lib/phan_bo/danh_sach_cho.ts`.
- Tests: `tests/test_c6_danh_sach_cho.py` (30: trả chỗ mời người kế tiếp với hạn 48 giờ và thông báo; nhận đổi chỗ, có audit; từ chối giữ chỗ cũ; không trả lời hai lần; hết hạn; cron chỉ service_role; tăng sức chứa rồi mời; hết chỗ không mời; tổng quan cho admin, CLB tự do không có danh sách chờ; người khác không quản lý; chỉ chủ lời mời trả lời; trả chỗ khi không có chỗ; chỉ học sinh của kỳ; ngoài giai đoạn; chỉ đọc; không ghi thẳng; ai thấy gì; danh sách C5 dùng chỗ hiện tại). `web/tests/danh_sach_cho.test.ts` (6). CI chạy `test_c6_danh_sach_cho.py` trong ma trận RLS.

## 2026-12-13 — C5 (web): danh sách CLB và danh sách lớp để in, lưu PDF và tải Excel cho buổi CLB đầu tiên

- Migration mới `web/neon/migrations/20261213180000_c5_danh_sach.sql`: hàm `danh_sach_xep(term)` đọc lần xếp đã chọn theo phạm vi người gọi: admin trường / platform admin thấy hết (ngay khi đã chọn lần xếp); giáo viên CLB thấy CLB mình phụ trách; giáo viên chủ nhiệm thấy các lớp được gán (kể cả em chưa có chỗ); giáo viên chỉ thấy từ PUBLISHED. Chỉ trả tên, mã, lớp; không số bốc thăm, nguyện vọng hay lý do. Không mở RLS của `profile` / `allocation_result` cho giáo viên. Trigger khi công bố: giáo viên CLB và chủ nhiệm nhận MỘT thông báo `danh_sach_san_sang` mỗi học kỳ.
- Web: trang admin `/a/[org]/hoc-ky/[term]/danh-sach` (liên kết từ trang xếp khi đã chọn lần xếp) và trang giáo viên `/t/[org]/danh-sach` (chọn học kỳ đã công bố; liên kết từ trang lớp chủ nhiệm và từ thông báo). Hai kiểu: theo CLB (mỗi CLB một bảng có cột "Có mặt" để điểm danh tay, mỗi CLB sang trang mới khi in) và theo lớp (cột CLB từng buổi). Nút "In hoặc lưu PDF" (hộp in của trình duyệt) và "Tải Excel" (`GET /api/danh-sach/<term>?kieu=clb|lop`, đọc bằng token của người gọi). `web/src/lib/xuat/xlsx.ts`: tệp .xlsx tối giản không thêm thư viện (ZIP lưu thẳng, ô chữ `inlineStr` nên không thành công thức, dòng đầu in đậm và cố định). `web/src/lib/phan_bo/danh_sach.ts`.
- Tests: `tests/test_c5_danh_sach.py` (21: admin và PA thấy hết ngay khi chọn; không lộ cột thừa; giáo viên CLB chỉ thấy CLB mình; chủ nhiệm chỉ thấy lớp mình, chưa gán lớp thì không; giáo viên chưa thấy trước công bố; chưa chọn lần xếp; người khác, trường khác, giáo viên đã rời trường không xem được; anon không gọi được; giáo viên vẫn không đọc thẳng kết quả; công bố báo đúng giáo viên một lần). `web/tests/danh_sach.test.ts` (11: nhóm theo CLB / lớp, phạm vi giáo viên, CRC32, tên trang, tệp đủ phần và chuỗi không thành công thức, cùng dữ liệu cùng tệp, `unzip -t`, tên tệp). CI chạy `test_c5_danh_sach.py` trong ma trận RLS.

## 2026-12-13 — C4 (web): học sinh báo sai dữ liệu trong 3 ngày; mọi đơn ở một chỗ cho admin

- Migration mới `web/neon/migrations/20261213170000_c4_khieu_nai.sql`: bảng `appeal` (học sinh, học kỳ, buổi tuỳ chọn, loại: điểm / huy chương / phiếu / khác, nội dung 10..1000 ký tự, trạng thái chờ / đang xem / chấp nhận / không chấp nhận, câu trả lời). Học sinh đọc đơn của mình, admin trường và platform admin đọc đơn của học kỳ; không ai ghi thẳng; trigger chỉ đọc A6. Hàm `gui_khieu_nai(term, day, loai, noi_dung)`: chỉ học sinh có kết quả trong lần xếp đã chọn, học kỳ APPEAL và chưa quá 72 giờ từ lúc vào APPEAL (cùng mốc APPEAL -> MONITORING), tối đa 3 đơn mỗi học kỳ; ghi `audit_log`, báo admin trường (`khieu_nai_moi`). Hàm `xu_ly_khieu_nai(id, trang_thai, tra_loi)`: admin; chấp nhận / không chấp nhận cần câu trả lời; không khi đã lưu trữ; ghi `audit_log`, báo học sinh (`khieu_nai_tra_loi`). Hàm `ds_khieu_nai(term)` cho admin (kèm tên, mã học sinh, buổi). Chấp nhận không tự đổi kết quả xếp.
- Web: trang kết quả của học sinh có mục "Báo sai dữ liệu" (form khi còn hạn, giờ hết hạn, số đơn còn lại; danh sách đơn đã gửi với trạng thái và câu trả lời). Trang admin `/a/[org]/hoc-ky/[term]/khieu-nai` (đơn chưa xong lên trước; trả lời, chấp nhận, không chấp nhận, đánh dấu đang xem); trang xếp có liên kết tới đó từ khi công bố. Trang thông báo có nút mở đúng trang cho hai loại mới. `web/src/lib/phan_bo/khieu_nai.ts`.
- Tests: `tests/test_c4_khieu_nai.py` (38: gửi được và báo admin, có audit; dữ liệu sai, buổi của học kỳ khác; không có kết quả; quá 72 giờ hoặc chưa vào APPEAL; tối đa 3 đơn; chỉ đọc; anon không gọi được; ai đọc được đơn nào; không ai ghi thẳng; admin xử lý và học sinh được báo; đang xem không báo; xử lý thiếu câu trả lời; người ngoài không xử lý; đã lưu trữ; danh sách cho admin). `web/tests/khieu_nai.test.ts` (5). CI chạy `test_c4_khieu_nai.py` trong ma trận RLS.

## 2026-12-13 — C3 (web): ba câu hỏi một chạm sau khi xem kết quả; admin xem tổng hợp

- Migration mới `web/neon/migrations/20261213160000_c3_phan_hoi.sql`: bảng `result_feedback` (mỗi học sinh mỗi học kỳ một dòng: hài lòng, hiểu lý do, thấy công bằng; mỗi câu 1..3). Học sinh chỉ đọc dòng của mình; không ai ghi thẳng; trigger chỉ đọc A6. Hàm `gui_phan_hoi(term, cau, gia_tri)`: chỉ học sinh có kết quả trong lần xếp đã chọn, học kỳ PUBLISHED/APPEAL/MONITORING, không khi chỉ đọc; trả lời hoặc đổi từng câu. Hàm `thong_ke_phan_hoi(term)`: admin trường và platform admin; dưới 5 người trả lời thì chỉ có số người, không có phân bố.
- Web: trang kết quả của học sinh có mục "Ba câu hỏi nhanh" (mỗi nút một form, nút đang chọn `aria-pressed`); trang xếp của admin có mục "Phản hồi của học sinh" từ khi công bố (số thật, chỉ tổng). `web/src/lib/phan_bo/phan_hoi.ts`.
- Tests: `tests/test_c3_phan_hoi.py` (29: trả lời và đổi ý; dữ liệu sai; không có kết quả, chưa công bố, đã lưu trữ, chưa chọn lần xếp, chỉ đọc đều bị từ chối; anon không gọi được; không ai ghi thẳng; chỉ đọc dòng của mình; thống kê ẩn phân bố dưới 5 người, đúng phân bố khi đủ; chỉ admin và platform admin xem). `web/tests/ly_do.test.ts` thêm 3. CI chạy `test_c3_phan_hoi.py` trong ma trận RLS.

## 2026-12-13 — C2 (web): học sinh xem kết quả câu lạc bộ, lý do bằng lời, số bốc thăm, vị trí danh sách chờ

- Web: trang `/s/[org]/ket-qua` (chỉ đọc): mỗi buổi một khối với CLB được xếp, nguyện vọng mấy và câu lý do; các lựa chọn khác của em kèm nhãn (Đã vào, CLB Tự do, Danh sách chờ thứ n, Chưa vào, Không mở kỳ này) và vì sao; số bốc thăm của em và giải thích ngắn. Dải báo "Kết quả đã công bố" trên cổng học sinh (ẩn trên chính trang kết quả). Thông báo `ket_qua_cong_bo` có nút "Xem kết quả" ở trang thông báo. `web/src/lib/phan_bo/ly_do.ts` dựng câu theo ngôn ngữ: bản tiếng Việt trùng từng chữ `fa_ly_do.cau_ly_do` của động cơ; `cua_toi.ts` đọc kết quả qua RLS của C1.
- Động cơ web (`web/api/phan_bo/chay.py`): mỗi dòng lý do gửi kèm số của câu (điểm chuẩn CLB, điểm của chính em, số em hoà, số chỗ cuối) như bảng `fa_ly_do` của kiosk; không gửi số bốc thăm của em khác.
- Migration mới `web/neon/migrations/20261213150000_c2_ket_qua.sql`: trigger khi học kỳ chuyển sang PUBLISHED -> mỗi học sinh có dòng trong lần xếp đã chọn nhận MỘT thông báo trong ứng dụng (không trùng khi đổi giai đoạn qua lại; không email). Không bảng mới, không đổi quyền đọc.
- Tests: `tests/test_c2_ket_qua.py` (7: công bố báo đúng học sinh có kết quả; chưa chọn lần nào thì không báo; không trùng; giai đoạn khác không báo; học sinh chỉ thấy thông báo của mình; học sinh đọc được đủ dữ liệu trang, em trường khác không). `tests/test_c2_ly_do.py` (2: tệp mẫu câu khớp động cơ; số gửi đi trùng kiosk và không có số bốc thăm của em khác). `web/tests/ly_do.test.ts` (7: câu tiếng Việt trùng động cơ cho 14 dòng mẫu, đủ mọi mã lý do). CI chạy `test_c2_ket_qua.py` trong ma trận RLS.

## 2026-12-13 — C1 (web): xếp CLB trên web bằng đúng động cơ kiosk; xếp thử, so sánh các lần, chọn một lần để công bố

- Hàm Python mới `web/api/phan_bo/chay.py` (`xep(JSON, seed)`): JSON đăng ký `dinhDang` 1 -> Sổ nhập -> bật luật `fa_daa` + `wharton` -> `import_so_nhap` -> `run_pipeline(seed)`, đúng đường của nút "Chốt và xếp" (`dk_chot_va_xep`); trả `match_results`, số bốc thăm (`stb`) và bảng lý do `fa_ly_do` kèm câu tiếng Việt (`fa_ly_do.cau_ly_do`, không lộ mã em khác hay số bốc thăm của em khác). Cổng xác thực dùng lại `xac_thuc_admin` (Neon `term_admin` bằng token người gọi). `web/vercel.json`: hàm mới, 60 giây.
- Migration mới `web/neon/migrations/20261213140000_c1_phan_bo.sql`: bảng `term_lottery` (hạt giống bốc thăm của học kỳ, máy chủ sinh ở lần xếp đầu và khoá, admin không chọn), `allocation_run` (mỗi lần xếp: hạt giống, dấu đầu vào, dấu kết quả, thống kê % nguyện vọng 1 / 2–3 / Tự do thay thế / chưa có chỗ, lần được chọn), `allocation_result` (học sinh x buổi: CLB, hạng nguyện vọng, vòng, số bốc thăm, câu lý do, các dòng lý do kèm vị trí danh sách chờ). RLS: admin/PA đọc; học sinh chỉ đọc dòng của mình của lần đã chọn khi học kỳ từ PUBLISHED trở đi; không ai ghi thẳng; trigger chỉ đọc A6. Hàm chỉ cho `service_role`: `lay_hat_giong`, `ghi_lan_xep` (kiểm lại quyền admin, giai đoạn CLOSED/DEMAND_REVIEW/ALLOCATED, hạt giống đã khoá, 20 lần/giờ, mọi dòng thuộc đúng trường/học kỳ/buổi, mỗi em mỗi buổi một dòng; một giao dịch; ghi `audit_log`). Hàm admin `chon_lan_xep(run)`: chỉ lần mới nhất, đặt `term.allocation_done_at` (mở bước ALLOCATED -> PUBLISHED), không đổi được từ PUBLISHED.
- Web: trang `/a/[org]/hoc-ky/[term]/phan-bo` (nút Xếp thử, số bốc thăm đã khoá, bảng các lần xếp với % nguyện vọng 1, nguyện vọng 2–3, Tự do thay thế, chưa có chỗ, số đổi chỗ so với lần trước, báo dữ liệu đăng ký đã đổi; nút chọn lần mới nhất; bảng số đã xếp theo CLB). Trang học kỳ có mục "Xếp câu lạc bộ" từ CLOSED. `web/src/lib/phan_bo/` (`ket_qua.ts` hàm thuần nối mã động cơ về id web; `chay.ts` điều phối, ghi qua cửa dịch vụ). `ghepDauVaoXuat` tách `maClbXuat` để dùng chung.
- Tests: `tests/test_c1_phan_bo_dong_co.py` (11: web trùng khít kiosk `dk_chot_va_xep` từng dòng `match_results`, số bốc thăm và `fa_ly_do` với 3 seed; cùng seed cùng kết quả, seed khác đổi bốc thăm; seed sai; dữ liệu sai; dọn thư mục tạm). `tests/test_c1_phan_bo.py` (50: hạt giống sinh một lần và khoá; vai khác, trường khác, sai giai đoạn bị từ chối; hàm dịch vụ không gọi được bằng anon/người dùng/PA; thống kê; hạt giống khác bị từ chối; 9 kiểu dữ liệu sai không ghi gì; chỉ đọc; giới hạn 20 lần/giờ; chỉ chọn lần mới nhất rồi chuyển PUBLISHED được; người khác không chọn được; đã công bố không đổi; ai đọc được gì trước và sau công bố; không ai sửa thẳng). `web/tests/phan_bo.test.ts` (7). CI chạy `test_c1_phan_bo.py` trong ma trận RLS.
- Sửa (soát bảo mật, Truong duyệt): không công bố được lần xếp đã cũ. Mỗi lần xếp lưu `allocation_run.dau_van_tay` = sha256 của buổi, CLB (sức chứa, loại, duyệt...), học sinh đang học, phiếu đã nộp, nguyện vọng, huy chương, bài thi và điểm (`app.dau_van_tay_xep`). `lay_hat_giong` trả dấu vân tay TRƯỚC khi động cơ đọc dữ liệu; `ghi_lan_xep(..., p_dau_van_tay)` từ chối nếu dữ liệu đổi trong lúc xếp; `chon_lan_xep` từ chối (`du_lieu_da_doi`) nếu dữ liệu đổi sau lần xếp, admin phải xếp lại. `xepThu` chốt bài thi quá hạn rồi lấy dấu vân tay trước khi đọc. Tests: 7 ca mới trong `tests/test_c1_phan_bo.py`.

## 2026-12-13 — B2 (web): chuông thông báo, biên nhận khi nộp, nhắc hạn 48 giờ và 6 giờ; thư nhắc chỉ trong hạn mức ngày

- Migration mới `web/neon/migrations/20261213130000_b2_thong_bao.sql` (không thêm bảng; dùng `notification` và `email_quota` có từ W2). Trigger trên `registration`: khi chính học sinh nộp hoặc lưu lại phiếu đã nộp thì có biên nhận `bien_nhan_nop` (chỉ giữ biên nhận mới nhất mỗi học kỳ; ghi của hệ thống không sinh biên nhận). `app.tao_nhac_han` tạo `nhac_han_48h` / `nhac_han_6h` cho học sinh chưa nộp khi cổng OPEN sắp đóng, mỗi loại một lần; tắt khi chế độ chỉ đọc. Hàm người dùng `thong_bao_cua_toi(giới hạn)` (tự tạo nhắc của mình rồi trả số chưa đọc + danh sách, 0 = chỉ đếm) và `danh_dau_da_doc(id|null)`. Hàm chỉ cho `service_role`: `quet_nhac_han`, `lay_thu_can_gui(trần)` (giữ chỗ trong `email_quota` theo ngày UTC, trần tối đa 100; chỉ thư nhắc hạn chưa đọc trong ứng dụng, học sinh vẫn chưa nộp, email đã xác minh; nhắc 48 giờ chờ 3 giờ để ứng dụng đi trước; nhắc 6 giờ ưu tiên), `tra_lai_thu(ids)` (thư hỏng: bỏ đánh dấu, trả hạn mức).
- Web: chuông ở đầu cổng `/a`, `/s`, `/t`, `/super` (số chưa đọc); trang `/thong-bao` (`/en/notifications`) liệt kê, đánh dấu một hoặc tất cả đã đọc, nút mở trang đăng ký. Route `GET /api/cron/thong-bao` (cần `Authorization: Bearer CRON_SECRET`): tạo nhắc cho mọi học sinh rồi gửi thư qua API Brevo theo đợt, thư hỏng được trả lại. Thiếu `BREVO_API_KEY` hoặc `EMAIL_GUI_TU` thì chỉ tạo nhắc trong ứng dụng và báo tên biến thiếu. Trần thư thông báo 100/ngày (`EMAIL_THONG_BAO_TOI_DA` chỉ hạ được) để chừa 200 thư cho mã đăng nhập. Lịch: cron Vercel mỗi ngày 08:00 giờ Sài Gòn (`web/vercel.json`) và workflow `.github/workflows/thong-bao.yml` mỗi giờ (chỉ chạy khi biến kho `THONG_BAO_BAT=1`, cần secret `CRON_SECRET`).
- Tests: `tests/test_b2_thong_bao.py` (19: biên nhận khi nộp và chỉ giữ một; lưu nháp và ghi hệ thống không có biên nhận; nhắc 6 giờ/48 giờ đúng cửa sổ, không lặp, không nhắc khi đã nộp, chưa OPEN, đã quá hạn hoặc đang chỉ đọc; chỉ đếm; chưa đăng nhập; anonymous và người dùng không gọi được hàm hàng đợi; đánh dấu đã đọc chỉ của mình; cron tạo nhắc; trần ngày và không vượt 300; không gửi khi đã đọc, chưa xác minh, đã nộp; trả lại thư). `web/tests/thong_bao.test.ts` (11). CI chạy `test_b2_thong_bao.py` trong ma trận RLS. `check-bundle-secrets` canh thêm `CRON_SECRET`.
- Sửa (Truong duyệt): trần thư nhắc hạ còn 100/ngày (mặc định và tối đa; `lay_thu_can_gui` chặn cứng 100, `EMAIL_THONG_BAO_TOI_DA` chỉ hạ được) để chừa 200 thư Brevo Free cho mã đăng nhập. Tests cập nhật trong `tests/test_b2_thong_bao.py` và `web/tests/thong_bao.test.ts`.

## 2026-12-13 — B1 (web): giáo viên chủ nhiệm xem tiến độ đăng ký của lớp và in danh sách em chưa nộp

- Migration mới `web/neon/migrations/20261213120000_b1_chu_nhiem.sql`: bảng `homeroom_class` (trường, giáo viên, lớp; RLS: giáo viên đọc dòng của mình, admin/PA đọc hết; không ghi thẳng; có trigger chỉ đọc A6). Hàm `dat_lop_chu_nhiem` (admin/PA gán cả bộ lớp, tối đa 20, chỉ cho giáo viên chủ nhiệm đang hoạt động; ghi `audit_log`), `danh_sach_chu_nhiem` (admin xem giáo viên kèm email và lớp), `tien_do_lop(học kỳ)` (giáo viên chỉ thấy lớp được gán, admin/PA thấy mọi lớp): số đã nộp/đang làm/tổng theo lớp và từng em (tên, mã, trạng thái, giờ nộp), không lộ nguyện vọng. Quyền đọc mới chỉ qua hàm này; RLS của `registration`/`preference`/`profile` không mở cho homeroom.
- Web: trang `/t/[org]/lop` (chọn học kỳ, thanh tiến độ từng lớp, bảng em chưa nộp hoặc tất cả, nút In; khi in chỉ còn nội dung bảng). Trang giáo viên có nút "Lớp chủ nhiệm" khi đã được gán lớp. Trang Thành viên của admin có mục gán lớp cho giáo viên chủ nhiệm.
- Tests: `tests/test_b1_chu_nhiem.py` (19: giáo viên chỉ thấy lớp mình và đúng trạng thái; tên lấy từ danh sách khi hồ sơ trống; chưa gán lớp; 5 vai khác bị chặn; học kỳ trường khác; giáo viên đã rời trường; admin/PA thấy hết; homeroom vẫn không đọc thẳng nguyện vọng; gán lớp thay cả bộ, chỉ admin, chỉ cho homeroom, giới hạn; RLS bảng mới; danh sách giáo viên). `web/tests/chu_nhiem.test.ts` (5). CI chạy `test_b1_chu_nhiem.py` trong ma trận RLS.

## 2026-12-13 — A6 (web): sao lưu CSDL hằng tuần (mã hoá, có thử khôi phục) và chế độ chỉ đọc khi bảo trì

- Workflow mới `.github/workflows/sao-luu.yml` (02:00 thứ Hai giờ Sài Gòn, hoặc chạy tay): `pg_dump` 18 nhánh chính Neon, thử khôi phục vào Postgres 18 sạch, so bảng và số dòng bằng `.github/sao_luu_kiem.py` (thiếu bảng thì đỏ, lệch số dòng chỉ cảnh báo), mã hoá GPG AES256, lưu artifact 90 ngày. Repo công khai nên chỉ tải lên bản đã mã hoá. Cần secret `NEON_BACKUP_DATABASE_URL` và `BACKUP_PASSPHRASE` (chưa đặt; thiếu thì workflow báo rõ). Hướng dẫn: `docs/huong_dan/SAO_LUU_KHOI_PHUC.md`.
- Migration mới `web/neon/migrations/20261213110000_a6_chi_doc.sql`: bảng một dòng `app_setting` (người đã đăng nhập đọc, không ai ghi thẳng); hàm `dat_che_do_chi_doc(bật, lý do)` chỉ platform_admin, ghi `audit_log`; trigger `a0_chi_doc` trên mọi bảng `public` chặn ghi từ người dùng (có JWT) với lỗi 25006 `che_do_chi_doc`, kể cả qua hàm SECURITY DEFINER; việc của máy chủ không bị chặn. Bảng mới phải gọi `app.gan_chan_chi_doc`.
- Web: trang `/super` có bật/tắt chế độ chỉ đọc kèm lý do; cổng `/a`, `/s`, `/t`, `/super` hiện dải thông báo khi đang bật (`BangChiDoc`). `maLoiTuHttp`: 25006 → `che_do_chi_doc`.
- Tests: `tests/test_a6_chi_doc.py` (12: chỉ PA bật; không ghi thẳng; chặn ghi qua RLS và qua hàm definer; vẫn đọc được; UPDATE không chạm dòng không bị chặn; máy chủ vẫn ghi; tắt lại; nhật ký; mọi bảng có trigger). `tests/test_a6_sao_luu.py` (4: dump/khôi phục đủ bảng và dòng; thiếu bảng thì đỏ; lệch dòng chỉ cảnh báo; workflow mã hoá trước khi tải lên, không chạy trên PR). `web/tests/chi_doc.test.ts` (3), `web/tests/rest.test.ts` (+2). CI chạy hai tệp A6 trong ma trận RLS.

## 2026-12-13 — A7 (web): đưa học sinh và giáo viên vào trường bằng danh sách CSV, mã mời có QR, tên miền email trường và hàng chờ duyệt

- Migration mới `web/neon/migrations/20261213100000_a7_thanh_vien.sql`: cột `organization.email_domain` (chặn hộp thư công cộng như gmail.com); bảng `roster_entry` (email, họ tên, lớp, mã học sinh; RLS chỉ admin/PA đọc và xoá, không ghi thẳng). Hàm `nhap_danh_sach(org, rows, chỉ xem trước)` kiểm mọi dòng (email, độ dài, trùng trong tệp, mã đã thuộc học sinh khác), có lỗi thì không ghi gì; ghi thì cập nhật lớp/mã của học sinh đã vào trường. Hàm `tham_gia(mã)`: không mã thì nhận các dòng danh sách khớp email đã xác minh; có mã thì kiểm mã (sai, hết hạn, hết lượt, trường chưa hoạt động), học sinh có trong danh sách hoặc email thuộc tên miền trường vào thẳng, còn lại chờ duyệt; không tốn lượt khi đã là thành viên. `danh_sach_cho_duyet(org)` cho admin xem người chờ kèm email.
- Web: trang `/a/[org]/thanh-vien` (duyệt/từ chối người chờ, số học sinh trong danh sách, tạo/xoá mã mời kèm mã QR và liên kết, lưu tên miền email); trang `/a/[org]/thanh-vien/nhap` đọc CSV ngay ở trình duyệt (`web/src/lib/thanh_vien/csv.ts`: BOM, dấu phẩy/chấm phẩy/tab, ngoặc kép, tiêu đề có dấu), xem trước lỗi từng dòng rồi mới ghi. Trang `/tham-gia` (`/en/join`) nhận mã mời hoặc `?ma=` từ QR, nhớ mã qua đăng nhập (cookie 1 giờ). Trang đăng nhập: người chưa thuộc trường nào được tự nhận theo danh sách, hoặc chuyển tới `/tham-gia` khi có mã đã nhớ; thêm nút "Nhập mã mời". Gói mới `qrcode`.
- Tests: `tests/test_a7_thanh_vien.py` (44 ca: quyền nhập, kiểm từng loại lỗi, xem trước không ghi, ghi và cập nhật, đổi mã giữa hai học sinh trong cùng tệp, nhận theo danh sách chỉ khi email đã xác minh, mã mời mọi nhánh, tên miền, phụ huynh không tự duyệt, không tốn lượt lần hai, người ngoài không đọc được danh sách). `web/tests/thanh_vien.test.ts` (13). CI chạy `test_a7_thanh_vien.py` trong ma trận RLS.

## 2026-12-13 — A5 (web): đồng ý điều khoản và quyền riêng tư khi vào cổng; trường ký thỏa thuận xử lý dữ liệu trước khi mở đăng ký

- Migration mới `web/neon/migrations/20261213090000_a5_dong_y.sql`: `consent.kind` thêm `school_data`; hàm `ky_thoa_thuan_du_lieu(org, phiên bản, tên, chức vụ)` (chỉ school_admin của trường hoặc PA) đặt `organization.data_consent_signed_at`, thêm bản ghi `consent` `school_data`, ghi `audit_log` kèm tên và chức vụ người ký. Người dùng vẫn không tự thêm được `school_data` (policy `consent_insert` giữ nguyên). `kiem_tra_chuyen` (bản đầy đủ chép từ W3-L3) thêm lỗi `chua_ky_thoa_thuan_du_lieu` ở bước PRECHECK → OPEN, nằm sau các lỗi cũ.
- Web: trang `/dong-y` (`/en/consent`, `web/src/app/[locale]/consent/`) hiện bản nháp, liên kết Điều khoản và Quyền riêng tư, ô đánh dấu bắt buộc; ghi `consent` tos + privacy cho chính người dùng ở phiên bản hiện tại (`web/src/lib/dong_y/phien_ban.ts`). Cổng `/a`, `/s`, `/t`, `/super` có `layout.tsx` gọi `chanChuaDongY` (`web/src/lib/dong_y/chan.ts`): chưa đồng ý thì sang `/dong-y`. Đổi phiên bản văn bản = hỏi lại một lần.
- Web: trang `/a/[org]/thoa-thuan-du-lieu` cho admin đọc nội dung (bản nháp), xem trạng thái đã ký và ký (họ tên, chức vụ, xác nhận ủy quyền). Trang học kỳ có liên kết tới đây khi lỗi chặn mở cổng là chưa ký. `giai_doan.ts` có trường tuỳ chọn `chuaKyThoaThuan` (mặc định như cũ). Thông báo vi/en: `dongY`, `thoaThuan`, `hocKy.loi.chua_ky_thoa_thuan_du_lieu`, `meta./consent`.
- Văn bản pháp lý đều đánh dấu BẢN NHÁP, chờ cố vấn pháp lý; phiên bản `2026-12-draft`.
- Tests: `tests/test_a5_dong_y.py` (admin ký; 6 vai khác bị chặn; admin trường khác bị chặn; dữ liệu sai; không tự thêm `school_data`; tos/privacy vẫn tự thêm được; lỗi PRECHECK → OPEN có rồi mất sau khi ký; admin không sửa thẳng cột). `tests/test_w3_rls.py`: hai ca PRECHECK → OPEN đặt trường đã ký. `web/tests/dong_y.test.ts` (8), `web/tests/giai_doan.test.ts` (+2). CI chạy `test_a5_dong_y.py` trong ma trận RLS.
- Tests (máy tính, không đổi khẳng định): `test_giao_dien_tom_tat_ket_qua.py::test_nhieu_thu_hang_thi_cung_dung_ti_le_va_cong_du_vong` cuộn vành vào khung nhìn trước khi rê chuột và tính lại toạ độ điểm giữa cung tới khi chú thích hiện (tối đa 2 giây). Thêm tệp test làm đổi cách chia mảnh CI, khiến bài này chạy sau bài khác và vành nằm ngoài khung nhìn.

## 2026-12-12 — F6/D3 (web, nửa đầu): ứng dụng cài được lên điện thoại (không có chế độ ngoại tuyến)

- Mới: `web/src/app/manifest.ts` (tên, tên ngắn, `start_url` là trang chủ công khai, `display: standalone`, màu nền và màu giao diện `#f9f5f0` lấy từ `--c-paper` trong `tokens.css`, trùng `viewport.themeColor`); biểu tượng PNG 192 và 512 (loại any) và 512 maskable sinh từ `web/public/logo.svg`; `web/src/app/apple-icon.png` 180 px nền đặc cho "Thêm vào màn hình chính" trên iOS Safari. Next tự thêm `<link rel="manifest">` và `<link rel="apple-touch-icon">` vào đầu trang.
- Không làm: không service worker, không lưu trang để dùng khi mất mạng (đúng yêu cầu "no offline"). Không đụng trang đăng nhập, `lib/auth`, `lib/db`, migration, `web/api`, mã Python, `package.json`.
- Kiểm trên bản build chạy cục bộ: `Page.getInstallabilityErrors` của Chrome trả danh sách rỗng, manifest không lỗi. Chưa kiểm trên bản xem trước trên Vercel.
- Tests: `web/tests/ung_dung_cai_dat.test.ts` (trường manifest, màu trùng tokens và layout, tệp PNG có thật và đúng kích thước khai báo, không có tệp hay lời gọi đăng ký service worker).

## 2026-12-13 — F4/A4 (web): gợi ý khi đăng ký (chỉ là lời khuyên)

- Bước xếp hạng (khi đã chọn từ 2 CLB): một dòng khuyên xếp đúng thứ tự em thích thật, kèm liên kết tới trang "Cách hoạt động". Lời `dangKy.goiY.thatLong` là BẢN NHÁP, chờ Truong duyệt.
- Bước xem lại: nếu ở một buổi mọi CLB em chọn đều đang có nhiều người chọn hơn số chỗ, không có CLB Tự do nào, và buổi đó có CLB Tự do để chọn, hiện một lời nhắc thêm CLB Tự do ở cuối danh sách. Không chặn nộp, không đổi nguyện vọng, huy chương hay dữ liệu gửi đi.
- `web/src/lib/dang_ky/goi_y.ts` (mới, thuần). Lời mới `dangKy.goiY` (vi/en). Tests: `web/tests/goi_y_dang_ky.test.ts` (6, gồm payload và kiểm tra nộp y hệt).

## 2026-12-13 — F3/A3 (web): thẻ chi tiết câu lạc bộ ở bước chọn

- `web/src/components/dang_ky/ChiTietClb.tsx` (mới): cạnh mỗi thẻ CLB ở bước chọn có nút "Chi tiết" mở hộp thoại (thẻ `<dialog>` gốc): tên, loại, mô tả, sức chứa phòng, và với CLB Tuyển chọn là khung giờ thử thách (hoặc câu "giờ thử thách hiện sau khi em chọn câu lạc bộ này" khi RLS chưa cho thấy). Escape hoặc nút Đóng đóng hộp, focus về lại nút đã mở. Nút chọn CLB không đổi.
- `web/src/lib/dang_ky/chi_tiet.ts` (mới, thuần) dựng nội dung; `du_lieu.ts` đọc thêm `room_capacity` và `ganThuThach` đọc khung giờ thử thách qua phiên của học sinh (lỗi đọc thì bỏ qua). `ClbDangKy` thêm hai trường tuỳ chọn chỉ để hiển thị. Chưa có ảnh: route media hiện chỉ phục vụ bài làm, không phục vụ ảnh CLB.
- Lời mới `dangKy.chiTiet` (vi/en). Tests: `web/tests/the_clb.test.ts` (11, gồm payload gửi đi y hệt).

## 2026-12-13 — F2/A2 (web): trang chủ quản trị có "Việc tiếp theo" và lối vào nhật ký

- `web/src/app/[locale]/a/[org]/page.tsx`: thêm mục "Việc tiếp theo" cho học kỳ đang chạy (mới nhất, chưa lưu trữ): giai đoạn hiện tại, số học sinh đã nộp phiếu (từ OPEN), còn mấy điều kiện trước bước kế (gọi đúng hàm SQL `kiem_tra_chuyen` như trang học kỳ, không chép logic), mỗi dòng dẫn tới trang học kỳ hoặc trang tiến độ. Thêm mục "Nhật ký thao tác" dẫn tới `/a/[org]/nhat-ky` (F5, PR #74). Danh sách học kỳ và mục tài khoản giữ nguyên (UI2).
- Mới: `web/src/lib/trang_chu_admin/viec_tiep.ts` (hàm thuần `chonHocKyHienTai`, `congTienDo`, `coTienDo`, `viecTiepTheo`); lời mới `trangChuAdmin.*` (vi/en).
- Chỉ đọc: không form, không server action, không nút chuyển giai đoạn. Không đổi migration, `lib/auth`, `lib/db`, Python.
- Tests: `web/tests/trang_chu_admin.test.ts`.

## 2026-12-12 — F5/D4 (web): trang nhật ký thao tác cho quản trị trường (chỉ đọc)

- Mới: `/a/[org]/nhat-ky` hiện các dòng `audit_log` của trường, mới nhất trước, 50 dòng một trang (trang trước/sau), lọc theo hành động và khoảng ngày (giờ Việt Nam, ngày cuối tính cả ngày). Mỗi dòng nêu hành động, đối tượng, giờ, mã người làm (tám ký tự đầu) và các cột đổi dưới dạng so sánh trước/sau (thêm, xóa, đổi). Hành động hay đối tượng chưa có nhãn hiện nguyên mã.
- Chỉ đọc: một lệnh GET `audit_log` bằng phiên của chính quản trị; RLS `audit_log_select` quyết quyền. Trang bảo vệ bằng `requirePortal(locale, "/a/[org]", org)`. Không đụng `lib/auth`, `lib/db`, migration, `web/api`, mã Python.
- Tệp: `web/src/lib/nhat_ky/nhat_ky.ts` (bộ lọc, truy vấn, so sánh), `web/src/components/nhat_ky/NhatKyBang.tsx`, `web/src/app/[locale]/a/[org]/nhat-ky/page.tsx`, `web/messages/vi.json` và `en.json` (namespace `nhatKy`).
- Chưa làm: liên kết tới trang từ trang chủ quản trị (đang do PR giao diện khác sửa); chưa hiện tên người làm vì trang chỉ đọc bảng nhật ký.
- Tests: `web/tests/nhat_ky.test.ts` (đọc bộ lọc, dựng truy vấn và phân trang 50/51 dòng, so sánh trước/sau, định dạng giờ, lỗi quyền, giao diện vi/en không có đường ghi).

## 2026-12-12 — F1/A1 (web): trang học sinh có danh sách "Việc cần làm" ở đầu trang

- Mới: ở đầu `/s/[org]` (khi học kỳ OPEN) hiện một danh sách gồm trạng thái phiếu đăng ký (chưa bắt đầu / đang làm dở / đã nộp, có nút tới phiếu), từng thử thách em phải làm kèm giờ mở, giờ đóng và trạng thái (chưa mở, chưa làm, đang làm dở, đã nộp, quá hạn), và đếm ngược tới giờ đóng cổng. Các giai đoạn khác OPEN giữ nguyên thông điệp cũ.
- Chỉ đọc: dùng đúng `docTrangDangKy` và `docDanhSachHs` mà hai trang học sinh đã gọi, bằng phiên của chính học sinh. Không đụng `lib/auth`, `lib/db`, migration, `web/api`, mã Python, phiếu đăng ký và dữ liệu gửi đi.
- Tệp: `web/src/lib/viec_can_lam/tong_hop.ts` (logic thuần), `web/src/components/viec_can_lam/ViecCanLam.tsx`, `web/src/app/[locale]/s/[org]/page.tsx` (gắn danh sách, bọc phiếu trong `#dang-ky`), `web/messages/vi.json` và `en.json` (namespace `viecCanLam`).
- Tests: `web/tests/viec_can_lam.test.ts` (36 ca: mọi tổ hợp phiếu × trạng thái thử thách, đếm ngược, giờ Việt Nam, giao diện vi/en có/không có nút).

## 2026-12-12 — TL2: agent tự chạy tới xong, không cần Truong trông (ngoài sổ 33 mục; Truong yêu cầu)

- `CLAUDE.md`: thêm mục Autonomy (chọn mặc định an toàn rồi làm tiếp; chỉ hỏi về tài khoản, khoá bí mật, tiền, thao tác phá CSDL Neon chính, force-push, đổi bất biến; gom câu hỏi một lần), Done (5 bước tới PR + CI xanh), CI (chờ sự kiện PR, không poll; tối đa 3 vòng sửa), lệnh kiểm cho `web/`. Luật 6: việc vướng thì bỏ qua + ghi «Needs Truong», không dừng cả việc; gói web/dev và migration web không còn là việc vướng. Luật 7: cho subagent đọc, và làm checker chỉ cho việc cỡ M/L (Truong chọn 12/12; cỡ S tự soát). Quy trình nhiều phiên: phiên tự mở phiên kế/phiên soát, không nhờ Truong dán prompt.
- `.claude/settings.json`: danh sách lệnh chạy không cần hỏi (pytest, kiem_nhanh, ruff, npm lint/typecheck/test/build, git trên `claude/…`, gh đọc), lệnh phải hỏi (force-push ở mọi dạng kể cả cờ đặt sau tên nhánh `claude/x --force`/`-f`/`--force-with-lease` và refspec `+claude/x`, push lên main kể cả `claude/x:main`, xoá nhánh, `--mirror`/`--all`, `reset --hard`, `rm -rf`, xoá/khôi phục Neon; luật «ask» thắng luật «allow» theo tài liệu Claude Code), cấm đọc `.env`.
- `.claude/hooks/chua_xong_khi_dung.py` (mới): hook Stop nhắc một lần khi nhánh `claude/…` còn tệp chưa commit hoặc commit chưa đẩy. `handoff_khi_day_ngu_canh.py`: phiên không vai ghi bàn giao rồi làm tiếp (trước: bảo Truong mở phiên mới), tệp bàn giao còn mới (< 1 giờ) thì không nhắc lại.
- `docs/phien/_GIAO_THUC_GON.md`: coder tự mở checker. `TAI_LIEU_DU_LIEU.md` mục 4 tả settings mới.
- Tests: `tests/test_hook_chua_xong.py` (mới, 6), `tests/test_hook_ban_giao.py` (8, đổi 2 test theo hành vi mới, thêm 2). Không đổi mã sản phẩm, thuật toán, schema, CSV.

## 2026-12-12 — UI9 (web): ô điểm trống trong bản chạy thử nói rõ nghĩa là "chưa thi"

- `web/src/components/demo/DemoClient.tsx`: trong bảng "Đổi điểm hoặc thứ tự nguyện vọng", ô điểm của một số bạn để trống mà không giải thích, trông như bị lỗi. Nay ô trống hiện chữ mờ "chưa thi" / "no test", và dòng gợi ý giải thích bạn không có điểm thì xếp sau các bạn có điểm (đúng quy tắc của phần mềm). Không đổi dữ liệu mẫu hay cách xếp.
- Lời mới `demo.edit.scoreEmpty`; `demo.edit.hint` thêm một câu (vi/en). Ô điểm rộng 6rem cho vừa chữ.
- Tests: `web/tests/demo_o_diem.test.ts`.

## 2026-12-12 — UI8 (web): hỏi lại trước khi xóa một buổi

- `web/src/app/[locale]/a/[org]/hoc-ky/[term]/page.tsx`: nút "Xóa" của buổi trước đây xóa ngay, và xóa buổi kéo theo mọi câu lạc bộ của buổi đó cùng phân công giáo viên (khóa ngoại on delete cascade). Nay bấm "Xóa" chỉ mở câu hỏi nêu tên buổi và số câu lạc bộ sẽ mất, với hai nút "Xóa hẳn" và "Hủy". Hành động máy chủ `xoaBuoi` không đổi.
- `web/src/components/hoc_ky/XoaCoXacNhan.tsx` (mới, nút xóa hai bước) và `web/src/lib/hoc_ky/xoa_buoi.ts` (mới, câu hỏi theo số câu lạc bộ).
- Tiêu đề "Bước tiếp theo" trong phần Giai đoạn đổi từ h2 thành h3 (nằm trong phần, không phải phần riêng).
- Lời mới `hocKy.chiTiet.xoaBuoiHoi`, `xoaBuoiHoiCoClb`, `xoaHan`, `hocKy.chung.huy` (vi/en). CSS `.confirm-inline`, `.section-sub`.
- Tests: `web/tests/xoa_xac_nhan.test.ts`.

## 2026-12-12 — UI7 (web): hỏi đáp chia ba nhóm có tiêu đề; bước 1 của "Cách hoạt động" tách nhỏ

- `web/src/app/[locale]/faq/page.tsx`: 13 câu hỏi trước nằm một danh sách dài; nay chia ba nhóm có tiêu đề (Đăng ký và xếp chỗ; Ai xem được, và khi có sai sót; Về dự án và bản chạy thử), mỗi nhóm tối đa 6 câu (luật Miller, luật Hick). Không bỏ câu nào. `faq.items` đổi thành `faq.groups[].items` (vi/en).
- Tiếng Việt: "Mỗi ngày" thành "Mỗi buổi" (huy chương), "trong ngày" thành "trong buổi đó" (đăng ký muộn), cho khớp cách gọi buổi ở trang đăng ký. Câu "Con số trên trang này…" nói rõ là "trang web này".
- `web/src/app/[locale]/how-it-works/page.tsx`: bước 1 trước là một đoạn dài; nay là một câu, danh sách ba loại câu lạc bộ, rồi một câu về huy chương. Lời mới `how.steps.s1.typesLead`, `.types[]`, `.medals`.
- CSS: `.faq-group`, `.flow-list`; câu hỏi nhỏ hơn tiêu đề nhóm một bậc.
- Tests: `web/tests/hoi_dap_nhom.test.ts`.

## 2026-12-12 — UI6 (web): bản chạy thử trên điện thoại giữ nút "Bước tiếp theo" trong tầm tay

- `web/src/components/demo/DemoClient.tsx`: trên màn hẹp (dưới 64rem), sân khấu nằm trên và nút điều khiển nằm dưới, nên mỗi lần bấm "Bước tiếp theo" phải cuộn xuống rồi cuộn lên xem. Nay có thanh dính đáy (Quay lại, "Bước n/tổng" kèm một dòng việc vừa xảy ra, Bước tiếp theo) chỉ trong vùng bản chạy thử; màn rộng ẩn thanh này. Nút cũ giữ nguyên.
- Lời mới `demo.controls.dockLabel` (vi/en). CSS `.demo-dock` (có chừa vùng an toàn đáy màn hình iPhone).

## 2026-12-12 — UI5 (web): lời tự nhiên hơn, thống nhất từ ngữ (vi/en)

- Tiếng Việt: "động cơ" thành "phần mềm" (nhãn bản chạy thử, hỏi đáp, trang chủ); "Mục lục" thành "Menu"; "Bước {n} trên {total}" thành "Bước {n}/{total}" (cùng kiểu cho vị trí, số câu, số phiếu đã nộp); dòng tiếng Anh trên trang chủ được dịch; "hạt giống" thành "mã khởi tạo"; "Sân khấu minh hoạ" thành "Khu minh hoạ" (khỏi trùng tên CLB Sân khấu).
- Tiếng Anh: "buổi" thống nhất là "Session" (trước đây trang quản trị gọi "Day", trang học sinh gọi "Session"); "engine" thành "software"; "school board" thành "school admin"; "Busy" thành "Popular".
- Bỏ các dòng đã lỗi thời: "sẽ có ở bước tiếp theo" (`portal.soon`, đã gỡ khỏi `PortalPlaceholder`), "đăng nhập sẽ có ở bước tài khoản kế tiếp", và câu hỏi đáp "khi bản có tài khoản ra mắt" (nay nói cơ sở dữ liệu tài khoản đặt ở Singapore).
- Không sửa nội dung bản nháp quyền riêng tư và điều khoản (đang chờ cố vấn pháp lý).

## 2026-12-12 — UI4 (web): trang học kỳ của quản trị có menu nhảy; chọn thứ bằng tên

- `web/src/app/[locale]/a/[org]/hoc-ky/[term]/page.tsx`: thêm hàng "Trên trang này" (Giai đoạn, Buổi, Câu lạc bộ, Nhóm dự trữ, Tải tệp) nhảy tới từng phần của trang dài.
- Ô chọn thứ của buổi hiện tên ("Thứ Hai" … "Chủ nhật") thay cho số 1–7; giá trị gửi đi vẫn là số 1–7 như cũ (quy ước ISO: 1 là Thứ Hai, 7 là Chủ nhật). Danh sách buổi hiện thêm thứ nếu có.
- Lời mới `hocKy.chung.thu.*`, `hocKy.chiTiet.nhay.*` (vi/en). CSS `.jump-nav`.
- Tests: `tests/thu_trong_tuan.test.ts`.

## 2026-12-12 — UI3 (web): thanh mục nhỏ trong mỗi cổng

- `web/src/components/PortalTabs.tsx` (mới) và `web/src/lib/portal/tab_cong.ts` (mới): một hàng liên kết ở đầu trang, mục đang xem có `aria-current="page"`, chữ đậm và gạch chân dày (không chỉ dựa vào màu).
- Học sinh: Đăng ký | Thử thách (`/s/[org]`, `/s/[org]/thu-thach`); trước đây trang đăng ký không có lối sang thử thách. Giáo viên: Câu lạc bộ | Thử thách. Quản trị, trong một học kỳ: Học kỳ | Tiến độ.
- Bỏ hai nút thay thế bằng thanh mục: "Quay lại đăng ký" (`lamBai.ds.veDangKy`) và "Soạn thử thách…" (`hocKy.giaoVien.thuThachLink`). Trang Tiến độ: đường quay lại dẫn về danh sách học kỳ, tên học kỳ chuyển lên dòng trên tiêu đề.
- `TrangCan` nhận thêm `tabs` (mặc định không có, như cũ) để trang đăng ký vẫn hiện thanh mục khi chưa có học kỳ mở.
- Lời mới `congTab.*` (vi/en). CSS `.portal-tabs`.
- Tests: `tests/tab_cong.test.ts`.

## 2026-12-12 — UI2 (web): trang chủ quản trị thật thay cho trang "sắp có"

- `web/src/app/[locale]/a/[org]/page.tsx`: trước đây quản trị viên vào `/a/[trường]` chỉ thấy dòng "sẽ có ở bước tiếp theo", không có lối tới trang Học kỳ đã có sẵn. Nay trang hiện tên trường, ba học kỳ gần nhất (giai đoạn, nút "Mở" và "Tiến độ đăng ký"), nút "Xem tất cả học kỳ" (hoặc "Tạo học kỳ đầu tiên" khi chưa có) và email tài khoản. Đọc lỗi thì vẫn hiện lối vào Học kỳ.
- Lời mới `portal.adminHome.*` (vi/en). Trang `/super` giữ nguyên.

## 2026-12-12 — UI1 (web): nút Đăng nhập ở đầu trang; đã đăng nhập thì có "Trang của tôi" và "Đăng xuất"

- Trước đây không trang nào dẫn tới trang đăng nhập, và người đã đăng nhập không có lối về trang riêng của mình.
- `web/src/components/TaiKhoanNav.tsx` (mới): mặc định hiện "Đăng nhập"; sau khi trang hiện, hỏi `/api/auth/toi` rồi đổi thành "Trang của tôi" + "Đăng xuất". Màn rộng (≥56rem) nằm cạnh nút ngôn ngữ; màn hẹp nằm cuối menu. Ẩn ở chính trang đăng nhập.
- `web/src/app/api/auth/toi/route.ts` (mới): GET, không lưu đệm, chỉ trả `{dangNhap, trang}` (một đường dẫn trong site, không email hay vai trò). Trang công khai vẫn tĩnh.
- `web/src/lib/auth/trang_cua_toi.ts` (mới): đường tới cổng theo vai và ngôn ngữ; chưa thuộc trường thì về trang đăng nhập.
- Lời mới `nav.signIn`, `nav.myPage`, `nav.signOut` (vi/en). CSS `.account-nav`.
- Tests: `tests/auth/trang_cua_toi.test.ts` (đường theo vai/ngôn ngữ; chỉ tin đường dẫn trong site).

## 2026-12-12 — C2-FIX1 (web): hộp "Verify you are human" ở trang đăng nhập luôn hiện, kể cả khi tới bằng điều hướng phía khách

- Lỗi (mức cao): Turnstile chạy ở chế độ tự quét (`div.cf-turnstile`), chỉ quét trang một lần khi api.js tải xong. Tới trang đăng nhập bằng điều hướng phía khách (đổi VI/EN, bấm liên kết trong trang) thì api.js đã tải từ trước nên hộp không được vẽ: không có mã Turnstile, không gửi được mã email. Đã thấy trên trang thật: tải thẳng `/dang-nhap` có hộp, bấm EN sang `/en/sign-in` thì hộp mất.
- Sửa: thành phần mới `web/src/components/TurnstileWidget.tsx` tải `api.js?render=explicit` và tự gọi `turnstile.render` mỗi lần gắn vào trang (ngay nếu api.js đã có, hoặc ở `onReady` của Script), gỡ hộp khi rời trang, đặt lại đúng hộp sau mỗi lần gửi. Logic thuần ở `web/src/lib/auth/turnstile_widget.ts`. `SignInForm.tsx` dùng thành phần này. Máy chủ vẫn kiểm mã như cũ (`cf-turnstile-response`).
- Tests: `web/tests/auth/turnstile_widget.test.ts` (6 ca: render=explicit; vẽ khi api sẵn; không vẽ hai lần; lỗi render không làm vỡ trang; gỡ/đặt lại theo id; HTML không còn class tự quét).

## 2026-12-12 — C1-FIX1 (web): vai máy chủ luôn vào được service_role; policy gọi app.uid() một lần mỗi câu lệnh

- Migration mới `web/neon/migrations/20261212140000_c1_fix1_quyen_va_policy.sql` (không sửa tệp C1 vì đã chạy trên nhánh chính Neon). Idempotent.
- Quyền vai máy chủ (mức vừa): ở C1, lệnh cấp `service_role` cho vai chạy migration nằm trong khối "if not exists", nên chỉ chạy khi vai được tạo lần đầu. Nhánh Neon có sẵn `service_role` thì vai của `DATABASE_URL` không `set local role service_role` được, làm hỏng cửa máy chủ C3 (`lib/db/admin.ts`) và sổ cái tệp Blob C4. Nay lệnh cấp chạy mọi lần.
- Tốc độ policy (mức thấp): mọi policy trong `public` gọi `app.uid()` trực tiếp được viết lại thành `(select app.uid())`, để Postgres gọi hàm một lần mỗi câu lệnh thay vì từng dòng. Kết quả RLS không đổi.
- Kiểm trên nhánh chính Neon (chỉ đọc): `DATABASE_URL` đăng nhập bằng `neondb_owner` (vai mật khẩu duy nhất ngoài `authenticator` của Data API); vai này đang `set local role service_role` được và đọc được `media_object`. Lỗi chỉ xảy ra ở nhánh mới hoặc khi chạy lại.
- Tests: `tests/test_c1_fix1.py` (4 ca: thành viên `service_role` sau mọi migration; `service_role` có sẵn thì C1 bỏ qua còn C1-FIX1 cấp lại; chạy lại không đổi gì; không policy nào còn gọi `app.uid()` trực tiếp). `test_c1_neon.py::test_dem_cho_doi` không đếm tệp C1-FIX1. Ma trận RLS W2–W4 trên Postgres 16 (nền Neon) đạt.

## 2026-12-12 — C8 (web): gỡ hẳn Supabase; dự án chỉ chạy trên Neon (Data API + Neon Auth), Vercel Blob, Brevo, PostHog

- Gỡ gói `@supabase/ssr` và `@supabase/supabase-js` (`package.json`, `package-lock.json`). `@supabase/auth-js` còn trong khoá vì là gói con của `@neon/auth`, mã của ta không nhập.
- `web/src/lib/supabase/rest.ts` chuyển thành `web/src/lib/db/rest.ts`: `cauHinhTuMoiTruong` chỉ đọc `NEON_DATA_API_URL` (https, kết thúc `/rest/v1`); bỏ `anonKey` và tiêu đề `apikey`. Mọi chỗ nhập đổi đường dẫn.
- Migration chuyển `web/supabase/migrations/` sang `web/neon/migrations/`. Bỏ khối Realtime (`supabase_realtime`) ở W3-L4 và khối kho + policy `storage.objects` ở W4-L3: hai khối này vốn tự bỏ qua trên Neon nên danh mục CSDL của Neon không đổi.
- `web/api/so_nhap/xuat.py`: bỏ đường dự phòng Supabase; chỉ còn `NEON_DATA_API_URL` (http chỉ cho 127.0.0.1/localhost để thử).
- CI (`.github/workflows/web.yml`): bỏ bước "Cùng ma trận trên stub Supabase" và các biến Supabase giả. Bỏ `SUPABASE_SERVICE_ROLE_KEY` khỏi `check-bundle-secrets.mjs`; `.env.example` bỏ 4 biến Supabase; thông báo `chua_cau_hinh` (vi/en) nói `NEON_DATA_API_URL`.
- Thử: xoá `web/supabase/tests/stub_supabase.sql`, `chuyen_doi.sang_supabase` và biến `W2_DB_KIEU`; ma trận RLS chỉ chạy trên `stub_neon.sql`. Bỏ các test policy `storage.objects` trong `test_w4_l3.py` và `test_doi_nguoc_sang_supabase` trong `test_c1_neon.py`. `test_w3_xuat_auth.py` dùng Data API Neon giả (không apikey); `test_c7_xuat_neon.py`: biến Supabase không còn tác dụng.
- `KIEN_TRUC_WEB.md` §1, §3, §8, §9, rủi ro: Neon + Neon Auth + Vercel Blob thay Supabase.
- Kiểm: vitest 444 đạt; lint, typecheck, `next build` với khoá canh + `check-bundle-secrets` sạch; ma trận RLS W2–W4 trên Postgres 16 (nền Neon) đạt.

## 2026-12-12 — C7 (web): cơ sở dữ liệu đủ trên Neon (nhánh thử), cổng xuất Sổ nhập hỏi Data API của Neon, động cơ trùng khít 20 seed

- Nhánh thử Neon `c1-chay-sach` (chưa phải nhánh chính): đã chạy đủ 9 migration còn lại sau W2 theo đúng thứ tự (học kỳ W3, sao chép, đăng ký; thử thách W4, làm bài, chấm điểm, hai bản sửa; sổ cái tệp C4). So danh mục với một Postgres 16 cục bộ chạy cùng các tệp: trùng 27 bảng, 93 hàm (khác duy nhất một dòng chú thích trong `guard_guardian_link_update` của W2, đã có từ C1), cột, 73 policy, quyền bảng, quyền gọi hàm, ràng buộc, chỉ mục, trigger. Khối `supabase_realtime` và kho `storage` tự bỏ qua trên Neon như thiết kế. Không xoá hay đặt lại gì.
- `web/api/so_nhap/xuat.py`: cổng xác thực (`dich_xac_thuc`) ưu tiên `NEON_DATA_API_URL` (https, kết thúc `/rest/v1`, không userinfo/truy vấn), gọi `<url>/rpc/term_admin` bằng chính JWT Neon Auth của người gọi, KHÔNG gửi apikey, giống `cauHinhTuMoiTruong` bên TypeScript. Địa chỉ Neon sai dạng thì không dùng; chưa có Neon thì Supabase như cũ (gỡ ở C8). Vẫn đóng kín khi lỗi.
- `tests/test_w0_dong_co_web.py`: biến `W0_SEEDS` để chạy nhiều seed; đã chạy 3 bộ × 20 seed (1, 7, 42, 99, 12345, 2, 3, 5, 11, 13, 17, 23, 29, 31, 101, 2024, 2026, 65535, 777, 31337): `match_results` và số bốc thăm trùng khít với mã gốc (bất biến 1, 3). CI giữ 5 seed.
- Tests: `tests/test_c7_xuat_neon.py` (10 ca: đúng địa chỉ, không apikey, Neon trước Supabase, 7 dạng địa chỉ sai, false/401/500/mất mạng); `test_w3_xuat_auth.py` xoá `NEON_DATA_API_URL` khỏi môi trường của ca Supabase.

## 2026-12-12 — C6 (web): PostHog cho phân tích trang và theo dõi lỗi (trình duyệt, máy chủ Next, hàm động cơ), thay Sentry

- Gói mới `posthog-js` 1.458.9, `posthog-node` 6.9.0. Chỉ bật khi đặt CẢ `NEXT_PUBLIC_POSTHOG_KEY` (khoá dự án `phc_…`, công khai chỉ-ghi) và `NEXT_PUBLIC_POSTHOG_HOST` (https); thiếu thì không tải gì, không gửi gì.
- Trình duyệt (`web/src/lib/phan_tich/cau_hinh.ts`, `web/src/components/PhanTich.tsx` trong layout `[locale]`): học sinh là trẻ vị thành niên nên mặc định riêng tư tối đa: không cookie/localStorage (`cookieless_mode: "always"`), không hồ sơ người, không ghi phiên, không tự bắt cú nhấp, che chữ và thuộc tính phần tử, tắt khảo sát/cờ tính năng/heatmap. Chỉ gửi lượt xem trang (cả khi chuyển trang trong ứng dụng) và lỗi. `before_send` bỏ chuỗi truy vấn và `#…` khỏi mọi địa chỉ, bỏ referrer/UTM, xoá thông điệp lỗi (chỉ giữ loại lỗi + ngăn xếp). Thuộc tính `environment` (từ `NEXT_PUBLIC_VERCEL_ENV`) tách test với production vì gói miễn phí chỉ có một dự án. PostHog chỉ nạp sau khi trang hiện (import động).
- Máy chủ Next (`web/src/instrumentation.ts`, `web/src/lib/phan_tich/loi_may_chu.ts` `server-only`): `onRequestError` gửi lỗi của trang, route handler, Server Action ngay lập tức (`captureExceptionImmediate`), không hồ sơ người, không IP/vị trí, bỏ thông điệp lỗi và chuỗi truy vấn, giữ tuyến, loại tuyến, digest. Gửi hỏng thì bỏ qua, không che lỗi gốc.
- Hàm động cơ (`web/api/engine/run.py`): lỗi BẤT NGỜ (không phải lỗi nghiệp vụ `{ok:false}`) được báo bằng thư viện chuẩn (`urllib`, không thêm gói) rồi ném lại như cũ; chỉ loại lỗi + khung ngăn xếp (tệp, hàm, dòng), không thông điệp, không biến cục bộ. Logic động cơ không đổi (bất biến 1).
- `KIEN_TRUC_WEB.md` §8 và phần dịch vụ phụ: PostHog thay Sentry. `.env.example` thêm hai biến và lời nhắc bật "Cookieless server hash mode" trong dự án PostHog.
- Tests: `web/tests/phan_tich.test.ts` (7 ca), `auth/boundary.test.ts` (`posthog-node` chỉ ở máy chủ, `posthog-js` chỉ ở `PhanTich.tsx`), `tests/test_c6_bao_loi.py` (4 ca: không cấu hình thì không gửi; không lộ thông điệp; gửi hỏng không che lỗi; run.py chỉ dùng thư viện chuẩn).

## 2026-12-12 — C5 (web): trang tiến độ của admin hỏi định kỳ thay Realtime của Supabase

- `web/src/lib/hoc_ky/hoi_dinh_ky.ts` (mới): làm mới mỗi 15 giây, CHỈ khi tab đang hiện và có mạng; tab ẩn hay mất mạng thì dừng hẳn, quay lại hay có mạng lại thì làm mới ngay một lần. `TienDoLive.tsx` dùng nó với `router.refresh()`; mỗi lần vẫn đọc qua RLS bằng token của admin, không giữ kết nối nào.
- Gỡ `web/src/lib/supabase/browser.ts`, `web/src/lib/supabase/env.ts` (client Supabase phía trình duyệt). Gói `@supabase/*` còn trong `package.json`, gỡ ở C8.
- Tests: `web/tests/hoi_dinh_ky.test.ts` (4 ca), `dang_ky.test.ts` (trang học sinh vẫn không tự làm mới; `TienDoLive` không còn kênh Realtime); vitest 437 đạt; lint, typecheck, build sạch.

## 2026-12-12 — C4 (web): tệp MEDIA chuyển sang Vercel Blob (kho riêng tư), máy chủ xem tệp thật rồi mới ghi sổ

- Gói mới `@vercel/blob` 2.9.0. `web/src/lib/media/kho.ts` (`server-only`, tệp DUY NHẤT đọc `BLOB_READ_WRITE_TOKEN`): token tải lên cho trình duyệt chỉ đúng một đường dẫn `challenge-media/<lượt>/<câu>/<tên>`, đúng một MIME, tối đa 30 MiB, 10 phút, không ghi đè; xem tệp (`head`), đọc tệp riêng tư (`get`, có khoảng byte), ghi sổ cái qua `lib/db/admin.ts`.
- Migration `web/supabase/migrations/20261212130000_c4_media_blob.sql`: bảng `public.media_object` (sổ cái tệp: đường dẫn, lượt, dung lượng, MIME; ràng buộc 30 MiB, 8 MIME, đường dẫn đúng lượt), bật RLS, không policy, chỉ `service_role` đọc/ghi. `media_kiem_tra` đọc sổ cái thay cho `storage.objects`; không có dòng thì từ chối như trước.
- Làm bài (`lib/lam_bai/api.ts`): `tai-len` hỏi `media_upload_ok` bằng token của chính học sinh rồi mới xin token tải lên; hành động mới `xac-nhan-tep`: sau khi trình duyệt tải xong, máy chủ hỏi lại quyền, xem tệp THẬT trên kho (dung lượng, MIME do kho báo, không tin trình duyệt) rồi ghi sổ. `LamBai.tsx` tải bằng `@vercel/blob/client` (chỉ nạp khi có bài MEDIA).
- Chấm (`/api/media/[...duong]`, `lib/media/phuc_vu.ts`): tệp đi qua máy chủ, hỏi `media_read_ok` bằng token người xem; không quyền hay không có tệp đều 404; tiêu đề `no-store`, `nosniff`, CSP `sandbox`; hỗ trợ khoảng byte (Safari cần để phát video). Gỡ `kyUrlMedia` (URL ký của kho Supabase).
- CI: bản dựng mẫu có giá trị giả cho `BLOB_READ_WRITE_TOKEN`; `check-bundle-secrets.mjs` kiểm GIÁ TRỊ của khoá này (thư viện Blob phía trình duyệt có sẵn tên biến, rỗng ở trình duyệt). `.env.example` thêm `BLOB_READ_WRITE_TOKEN`.
- Tests: `web/tests/media.test.ts` (12 ca), `lam_bai_api.test.ts` (tai-len, xac-nhan-tep), `auth/boundary.test.ts`; `tests/test_w4_l3.py` viết lại phần MEDIA theo sổ cái (chạy cả kiểu Neon), `tests/test_c1_neon.py` đếm `anonymous` 30. vitest 433 đạt; pytest SQL kiểu Neon 594 đạt, kiểu Supabase 309 đạt; lint, typecheck, build sạch.

## 2026-12-12 — C3 (web): cửa máy chủ bỏ qua RLS chuyển sang Postgres của Neon (vai `service_role`), gỡ client service role của Supabase

- Gói mới `@neondatabase/serverless` 1.2.2. `web/src/lib/db/admin.ts` (`server-only`, tệp DUY NHẤT đọc `DATABASE_URL`): nối Postgres của Neon qua HTTPS, mỗi truy vấn chạy trong giao dịch riêng với `set local role service_role` (vai C1), nên chỉ có quyền migration cấp cho vai đó; câu SQL luôn có tham số. Gỡ `web/src/lib/supabase/admin.ts`.
- `lib/thu_thach/dich_vu.ts`: đọc `question_key` bằng `question_id = any($1::uuid[])`, mã không phải uuid bị bỏ trước khi tới SQL; chưa cấu hình thì trang vẫn chạy (không điền sẵn đáp án) như cũ. Mọi lời gọi dữ liệu khác đã đi qua `Rest` (Data API Neon khi có `NEON_DATA_API_URL`, từ C2).
- CI: bản dựng mẫu thêm giá trị giả cho `DATABASE_URL`, `NEON_AUTH_*`; `check-bundle-secrets.mjs` kiểm cả hai tên mới. `.env.example`: `DATABASE_URL` thay `SUPABASE_SERVICE_ROLE_KEY`.
- Tests: `web/tests/db_admin.test.ts` (4 ca), `thu_thach_du_lieu.test.ts`, `thu_thach_khoa.test.ts` (chuỗi nối CSDL và vai service_role chỉ ở `lib/db/admin.ts`; `.env.example` không có giá trị), `auth/boundary.test.ts`; vitest 412 đạt; lint, typecheck, build sạch.

## 2026-12-12 — C2 (web): đăng nhập bằng Neon Auth (mã email 6 số, Google), Turnstile vẫn kiểm trước

- Gói mới `@neon/auth` 0.8.2 (`web/package.json`, `web/package-lock.json`). `web/src/lib/auth/neon.ts`: một phiên bản Neon Auth, đọc `NEON_AUTH_BASE_URL` (https) và `NEON_AUTH_COOKIE_SECRET` (từ 32 ký tự); thiếu thì coi như chưa cấu hình (`auth.not_configured`). `neon-api.ts` nối các luồng với `emailOtp.sendVerificationOtp`, `signIn.emailOtp`, `signIn.social` (tự khai kiểu vì gói chưa khai plugin email OTP phía máy chủ).
- `flows.ts`: giữ nguyên hợp đồng và mã lỗi; Turnstile vẫn trước khi gửi mã; quá nhiều lần thử tính là `auth.rate_limited`, Neon Auth không trả lời thì `auth.failed` (không đổ lỗi cho mã); URL Google phải là https. KHÔNG gắn trình xử lý `/api/auth/[...path]` của gói: trình duyệt không gọi thẳng Neon Auth được, nên không lách được Turnstile.
- Google: `/api/auth/callback` nay đổi mã xác minh một lần của Neon lấy cookie phiên (qua middleware của gói), lần sau hỏi Neon Auth có phiên không rồi mới về `next` (vẫn chặn chuyển hướng ra ngoài); không phiên thì `auth_error=1`.
- Phiên: `lib/auth/token.ts` lấy JWT 15 phút từ `/token` của Neon Auth (bỏ qua Set-Cookie vì trang không được ghi cookie); `currentUser` và `layPhien` dùng JWT này, đọc `membership` và `is_platform_admin` qua `Rest`. `lib/auth/proxy.ts` làm mới phiên trong proxy, không chặn trang nào. Đăng xuất bằng `auth.signOut()`.
- `lib/supabase/rest.ts`: ưu tiên `NEON_DATA_API_URL` (Data API của Neon, không gửi `apikey`), chưa có thì dùng Supabase như cũ. Gỡ `lib/supabase/server.ts`, `lib/supabase/proxy.ts`.
- Tests: `web/tests/auth/neon.test.ts` (10 ca), `flows.test.ts`, `sign-out.test.ts`, `boundary.test.ts` (khoá ký cookie chỉ đọc ở `neon.ts`), `rest.test.ts`; vitest 408 đạt; lint, typecheck, build sạch.

## 2026-12-12 — C1 (web): migration chạy thật trên Neon (`app.uid()`, `neon_auth."user"`, vai `anonymous`), kiểm trên Neon thật

- Migration mới chạy ĐẦU TIÊN `web/supabase/migrations/20261210110000_c1_nen_xac_thuc.sql`: kiểm có `auth.uid()` và vai `authenticated`/`anonymous` (chưa bật Data API thì dừng với lời nhắc rõ); tạo `service_role` (`BYPASSRLS`, không đăng nhập) và cấp cho vai chạy migration để `set role` được; schema `app` và `app.uid()` là `SECURITY DEFINER` (trên Neon thật, vai API KHÔNG có quyền dùng schema `auth` và chủ cơ sở dữ liệu không cấp được, nên RLS phải gọi qua hàm này); quyền mặc định cho `service_role`. Thay `web/neon/00_nen_neon.sql` (đã xoá).
- 9 migration W2–W4 đổi tại chỗ: `auth.uid()` thành `app.uid()` (66 chỗ), `auth.users` thành `neon_auth."user"` (14 khoá ngoại), `anon` thành `anonymous` (29 chỗ). Chưa có dữ liệu thật nên sửa tại chỗ an toàn.
- `scripts/neon/chuyen_doi.py`: thêm chiều ngược `sang_supabase` (và `--supabase`) để ma trận RLS vẫn chạy được trên nền Supabase để so sánh cho tới C8. `stub_neon.sql` giống Neon thật hơn: có `auth.uid()`, vai API không có quyền schema `auth`.
- Neon thật (nhánh thử `c1-chay-sach`, Postgres 18, Singapore): migration nền + W2 chạy sạch; người đăng nhập chỉ thấy hồ sơ của mình, không sửa được hồ sơ người khác, không gọi thẳng `auth.uid()` được; khách không đọc được bảng; `service_role` thấy hết; xoá người dùng Neon Auth thì xoá dây chuyền hồ sơ. Bốn điều mở ở C0 đều đạt.
- Tests: `tests/test_c1_neon.py` (9 ca), `tests/test_c0_neon.py` còn 2 ca bộ đổi; ma trận RLS mặc định nay là kiểu Neon (996 đạt, 30 bỏ qua là kho tệp, mục C4), kiểu Supabase 1030 đạt; CI job `rls` chạy kiểu Neon trước, Supabase sau.

## 2026-12-12 — C0 (web): thử nền Neon cho phương án C (không đổi migration, không đụng kiosk)

- Mục/tệp: `scripts/neon/chuyen_doi.py` (đổi SQL Supabase sang Neon: `auth.uid()` thành `app.uid()`, `auth.users` thành `neon_auth."user"`, vai `anon` thành `anonymous`), `web/neon/tests/stub_neon.sql` (giả lập Neon, chỉ cho test), `web/neon/00_nen_neon.sql` (nền của ứng dụng trên Neon: `app.uid()`, `service_role`), `tests/test_w2_rls.py` (biến `W2_DB_KIEU=neon`), `tests/test_w4_l3.py` (30 ca kho tệp bỏ qua ở kiểu Neon, thêm 1 ca đóng cửa), `.github/workflows/web.yml` (bước Neon trong job `rls`), `docs/ke_hoach/web/C0_KET_QUA_THU_NEON.md`.
- Kết quả: kiểu Neon 996 ca đạt, 30 bỏ qua (kho tệp, mục C4); kiểu Supabase vẫn 1025 đạt. Kết luận: đi tiếp C1, còn 4 điều kiểm trên Neon thật.
- Tests: `tests/test_c0_neon.py` (4 ca), `tests/test_w4_l3.py::test_neon_khong_co_kho_thi_tu_choi_moi_tep`.

## 2026-12-12 — W4 (web): kiểm tra địa chỉ blob: trước khi đọc thời lượng video

- `web/src/components/lam_bai/LamBai.tsx` (`docThoiLuong`): tạo địa chỉ blob: từ một `Blob` mới bọc tệp (không chép dữ liệu) và chỉ gán `src` khi địa chỉ bắt đầu bằng `blob:`. Cảnh báo CodeQL js/xss-through-dom trên PR #52 (thẻ video tách rời, chỉ đọc thời lượng tệp của chính học sinh). Không đổi hành vi.

## 2026-12-10 — W4-L4 FIX 3 (web): nhập CSV trên MEDIA chỉ cho quản trị trường, không mở khoá danh tính sớm

- Migration `20261212110000_w4_l4_fix_csv_media.sql`: `nhap_diem_csv` trên thử thách MEDIA từ chối người không phải quản trị trường (mã `khong_du_quyen`, có chữ vi/en) và kiểm CLB/quyền TRƯỚC khi tra mã học sinh nên không còn dò được mã nào tồn tại; `w4_cham_xong` chỉ tính điểm do người chấm hoặc chấm tự động, bỏ điểm `import`.
- Tests: `tests/test_w4_l4.py` thêm 5 ca (96 ca; bỏ migration thì 5 ca đỏ): người chấm và giáo viên nhập CSV trên MEDIA bị từ chối, không ghi gì, vẫn ẩn danh; xem trước không lộ mã; admin nhập được; điểm import không mở khoá; QUIZ do giáo viên nhập không đổi.

## 2026-12-10 — W4-L4 FIX 1+2 (web): chấm MEDIA ẩn danh thật sự, chốt lượt bỏ dở khi xuất Sổ nhập

- FIX 1: migration `20261212100000_w4_l4_fix_an_danh.sql`. Với thử thách MEDIA, giáo viên không phải quản trị trường (kể cả người chấm) không đọc được `attempt`, `answer` (đường dẫn clip), `score` và danh tính trong `bang_diem_thu_thach` cho tới khi mọi bài đã nộp đều có điểm (`w4_cham_xong`, `w4_danh_tinh_mo`); quản trị trường và thử thách QUIZ không đổi. Người chấm vẫn làm việc qua `hang_doi_cham` và `cham_bai`.
- FIX 2: `chot_qua_han_hoc_ky(p_term)` (quản trị trường, chỉ giai đoạn OPEN đến DEMAND_REVIEW) được `docNguonXuat` gọi trước khi đọc điểm; `chot_qua_han` cũng không chốt sau khi đã xếp.
- Tests: `tests/test_w4_l4.py` thêm 9 ca (91 ca; bỏ migration mới thì 5 ca đỏ), `web/tests/xuat_chot_qua_han.test.ts`.

## 2026-12-10 — W4-L4 (web): chấm điểm, phân tích câu hỏi, điểm vào Sổ nhập (mục W4 (web), không đụng kiosk)

- Mục/tệp: `web/supabase/migrations/20261212090000_w4_l4_cham_diem.sql` (chấm tự động khi `nop_bai`, `w4_chot_qua_han` cho dịch vụ + `chot_qua_han` cho quản lý, MEDIA: `phan_cong_cham` / `hang_doi_cham` ẩn danh / `cham_bai` + trigger trung bình hai người chấm làm tròn, `bang_diem_thu_thach`, `phan_tich_cau_hoi`, `huy_cau_hoi` + chấm lại + nhật ký, `nhap_diem_csv` xem trước rồi một giao dịch, đồng bộ `challenge.pass_mark` với `club.setup_answers.diem_san`), `web/src/lib/thu_thach/{diem,cham_diem,api_diem}.ts`, `components/thu_thach/NhapCsv.tsx`, trang `/t/[org]/thu-thach/[club]/{ket-qua,cham}`, `app/api/thu-thach/nhap-diem`, `lib/hoc_ky/du_lieu.ts` (cột điểm và điểm sàn của Sổ nhập đọc từ `score`/`challenge`), messages vi/en (kể cả câu chữ cho mã lỗi mới), `.github/workflows/web.yml`.
- Quy ước: `final_score` nguyên 0 đến 10 (làm tròn xa số 0: 7,5 thành 8); QUIZ = 10 x điểm đúng / tổng điểm các câu (bỏ câu đã huỷ) của bộ đề lượt đó; học sinh làm lại thì lấy điểm lượt đã nộp mới nhất; điểm `import` không bị chấm tự động ghi đè. Dưới mốc (BELOW_PASS) xuất NGUYÊN điểm vào Sổ nhập (kiosk tự áp `diem_san`), chưa làm (NOT_ATTEMPTED) để ô trống = không thi; không đổi cột Sổ nhập (bất biến 7), không có dữ liệu thứ hạng nào ghi vào điểm (bất biến 2).
- Tests: `tests/test_w4_l4.py` (82 ca), `tests/test_w4_diem_so_nhap.py` (6 ca: Postgres chấm, rồi Sổ nhập, rồi kiosk `run_pipeline`, 3 seed trùng khít với kiosk nhận điểm trực tiếp), vitest `thu_thach_diem.test.ts` (13 ca) và `loi_thong_bao` quét mã mới; đã sửa `tests/test_a13_12_tai_lieu` (số tệp test 476). Gây hỏng thử 16 chỗ ở SQL: cả 16 làm test đỏ.
- Kèm: W4-L3 FIX 1 (`LamBai.tsx`: `lay-de` mang mã lượt đang giữ; nhắc nhanh hiện cả ở màn xác nhận; `tests/lam_bai_lay_de.test.ts`).

## 2026-12-10 — W4-L3 (web): học sinh làm thử thách trên điện thoại `/s/[org]/thu-thach/[id]` (mục W4 (web), không đụng kiosk)

- Migration `web/supabase/migrations/20261211110000_w4_l3_lam_bai.sql` (chạy lại an toàn): `w4_de_thi` và `luu_cau` trả thêm `server_now` (giờ máy chủ, trình duyệt chỉ hiển thị); `luu_cau` trả `fast` (trả lời nhanh hơn ngưỡng của câu, chỉ để nhắc: FA §7.2) và với câu upload gọi `media_kiem_tra` (đường dẫn đúng dạng `<lượt>/<câu thuộc bài>/<tên>`, loại `video` hoặc `photo`, dung lượng và MIME đọc THẬT từ `storage.objects` (30 MiB, danh sách MIME), video khai ≤ 30 giây; đóng cửa khi không có kho); `bao_co(lượt, số lần rời tab)` (chỉ tăng, 0 đến 1000, chỉ chủ bài, trước hạn nộp + 30 giây); kho riêng tư `challenge-media` (giới hạn 30 MiB và MIME ở cấp kho) cùng policy `storage.objects`: chỉ học sinh tải lên bài MEDIA CỦA MÌNH đang làm (chưa nộp, chưa hết giờ, đúng đường dẫn), đọc chỉ chủ bài, người chấm được phân công và admin, không sửa/xóa; chỉ chạy khi có schema `storage`. `stub_supabase.sql` thêm kho giả để test.
- Web (không thêm thư viện): `lib/lam_bai/trang_thai.ts` (đồng hồ theo giờ máy chủ, câu hiện tại, `thanTraLoi`, `docSo` chấp nhận dấu phẩy, kiểm tệp MEDIA, tên tệp ngẫu nhiên, áp kết quả lưu), `api.ts` (cầu nối thuần: mỗi hành động gọi MỘT hàm SQL bằng token của học sinh, chỉ chuyển trường trong danh sách trắng, URL ký tải lên kho), `du_lieu.ts`; `POST /api/lam-bai/[hanhDong]` (bat-dau, lay-de, luu-cau, nop-bai, bao-co, tai-len); `components/lam_bai/LamBai.tsx` (một câu mỗi màn hình, hạn nộp cố định và "Còn khoảng N phút" làm tròn lên phút, không đếm ngược từng giây; lưu sau mỗi câu; tải lại là làm tiếp; mất mạng giữ câu trả lời và có nút thử lại; hết giờ câu thì gửi bỏ trống cho máy chủ quyết; nhắc "Em trả lời rất nhanh – hãy đọc kỹ câu hỏi."; mời làm lại một lần; đếm rời tab chỉ để báo; MEDIA quay hoặc chụp bằng `<input capture>` rồi tải thẳng lên kho); trang `/s/[org]/thu-thach` (danh sách) và `/s/[org]/thu-thach/[id]` (CHỈ ĐỌC khi tải trang, việc bắt đầu là một lời gọi riêng). Trang giáo viên L2 thêm `requirePortal` và `noindex` (W2).
- ĐÁP ÁN không có đường nào tới học sinh: `lib/lam_bai`, `components/lam_bai`, `api/lam-bai`, `app/[locale]/s/**` không nhập gì từ `lib/thu_thach` (test quét); `dich_vu.ts` nay dùng client service role của W2 (`lib/supabase/admin.ts`, file duy nhất đọc khóa, `server-only`) nạp động.
- Giới hạn đã biết / Needs Truong: tải tệp thật lên Storage và chấm thật CHƯA thử (cần dự án Supabase test); thời lượng video do trình duyệt khai, máy chủ ép thật dung lượng và MIME (người chấm cho 0 nếu clip dài hơn); bài hết hạn mà chưa nộp vẫn `submitted_at is null` (L4 chốt); ngưỡng "quá nhanh" mặc định 3 giây vẫn chờ Truong xác nhận.
- Tests: `tests/test_w4_l3.py` (45 ca: `fast`, `server_now`, `bao_co`, MEDIA hợp lệ và các kiểu sai, dung lượng và MIME, policy kho cho từng vai, chạy lại migration); vitest 376 ca (thêm `lam_bai_trang_thai` 46, `lam_bai_api` 28, `lam_bai_thanh_phan` 14, mở rộng `thu_thach_khoa`, `loi_thong_bao`). Gây hỏng 6 chỗ SQL và 5 chỗ TypeScript: đều làm test đỏ. Đi bộ thật bằng Chromium (360 px, máy chủ PostgREST giả): danh sách, giới thiệu, bàn phím (Tab, mũi tên, Space, Enter), nhắc trả lời nhanh, tải lại giữa chừng làm tiếp, mất mạng giữ câu trả lời rồi thử lại, nộp, làm lại, tên chứa HTML bị thoát, không cuộn ngang, phản hồi mạng không có `answer_key`/`question_key`; `.next/static` không chứa khóa. `kiem_nhanh` 7/7, lint, typecheck, `next build` sạch.

## 2026-12-10 — W4-L2 (web): giáo viên soạn thử thách `/t/[org]/thu-thach` (mục W4 (web), không đụng kiosk, không đổi SQL)

- Trang (không thêm thư viện): `/t/[org]/thu-thach` (CLB Tuyển chọn của giáo viên, tạo hoặc soạn), `/t/[org]/thu-thach/[club]` (cài đặt: loại QUIZ hoặc MEDIA, thời gian theo phút, giới hạn mỗi câu, điểm đạt, cửa sổ mở/đóng theo giờ Việt Nam, cơ cấu độ khó 4/4/2, cờ `first_session_check`, ngưỡng "quá nhanh"; tình trạng ngân hàng so với cơ cấu; thêm, sửa, xóa câu; nhập JSON; mẹo ra đề theo FA §7.3), `/t/[org]/thu-thach/[club]/xem-thu` (bộ rút thử như học sinh, KHÔNG tạo lượt làm, `?mau=N` đổi bộ), `GET /api/thu-thach/[club]/ngan-hang` (tải JSON ngân hàng kèm đáp án, chỉ người quản lý). `/t/[org]` có nút sang trang mới.
- `lib/thu_thach/ngan_hang.ts` (thuần): kiểm từng câu (trắc nghiệm đúng MỘT đáp án đúng, 2 đến 6 lựa chọn; điền số có sai số không âm), kiểm ngân hàng so với cơ cấu (đếm theo nhóm ý như phép rút của SQL, MEDIA cần câu upload), `rutBoXemThu` (cùng cách rút với SQL, xáo câu và đáp án, hạt giống để lặp lại), nhập/xuất JSON nghiêm ngặt (một câu sai là không nhập câu nào, lỗi kèm vị trí, giới hạn 300 câu và 400 000 ký tự). `form.ts` (FormData và giờ Việt Nam), `du_lieu.ts` (đọc/ghi bằng token của giáo viên, RLS quyết quyền; ghi câu qua `soan_cau_hoi`), `loi.ts`.
- ĐÁP ÁN: chỉ đọc ở `lib/thu_thach/dich_vu.ts` bằng client service role của W2 (`lib/supabase/admin.ts`), và chỉ sau khi RPC `challenge_manage` (RLS của chính người gọi) xác nhận người quản lý. Chỉ trang giáo viên và đường xuất JSON được nhập file này; thiếu khóa thì trang vẫn chạy, đáp án đúng không điền sẵn khi sửa. Kiểm tra gói: không có `SERVICE_ROLE`, `question_key` hay `answer_key` trong `.next/static`.
- Messages: namespace `thuThach` (vi và en) và 36 mã lỗi mới trong `hocKy.loi` (mã SQL của L1 và mã TypeScript); `OK_HOP_LE` thêm 5 mã thành công.
- Giới hạn đã biết: nhập JSON ghi theo lô 10 câu song song, KHÔNG nguyên tử (đã kiểm trước toàn bộ, lỗi giữa chừng báo `da_nhap`); chưa chạy với Supabase thật (đã duyệt trang bằng máy chủ PostgREST giả); chưa đo 360 px; `pass_mark` chưa đồng bộ với `setup_answers.diem_san` của phiếu W3 (lô L4 đối chiếu); `fast_threshold_ms` và `mix` của thử thách mình đã liệt kê vẫn đọc được qua REST (nit L1).
- Tests: vitest 241 ca (thêm `thu_thach_ngan_hang` 56, `thu_thach_form` 40, `thu_thach_du_lieu` 10, `thu_thach_thanh_phan` 11, `thu_thach_khoa` 5, và `loi_thong_bao` quét mã của W4). Gây hỏng thử 6 chỗ (bỏ gộp nhóm khi rút, nhận sai loại tệp, cho phép sai số âm, bỏ múi giờ, lệch chỉ số đáp án đúng, nhập `dich_vu` từ thành phần client): cả 6 làm test đỏ. `kiem_nhanh` 7/7, lint, typecheck, `next build` sạch.

## 2026-12-10 — W4-L1 (web): thử thách vào CLB Tuyển chọn, lược đồ + RLS + đồng hồ phía máy chủ (mục W4 (web), không đụng kiosk)

- Migration `web/supabase/migrations/20261211090000_w4_thu_thach.sql` (chạy lại an toàn; sau W2/W3): 7 bảng `challenge, question, question_key, attempt, answer, score, grader_assignment`, RLS bật cả 7, mặc định từ chối. ĐÁP ÁN nằm riêng ở `question_key`: bảng bật RLS, KHÔNG policy, KHÔNG quyền nào cho `anon`/`authenticated`/`public` (chỉ service role và hàm SECURITY DEFINER); không view nào, không RPC nào của `authenticated` đọc nó (`soan_cau_hoi` chỉ GHI). Nội dung câu hỏi không được chứa khoá `answer_key`/`answer`/`key`.
- Hàm (SECURITY DEFINER, `search_path` ghim, trả `{ok, data, errors}`): `bat_dau_thu_thach` (chỉ học sinh đã liệt kê CLB, CLB đã duyệt, học kỳ OPEN, trong cửa sổ `opens_at..closes_at`; một lượt, hoặc một lượt làm lại khi `retake_offered`; đang có lượt dở thì trả lại lượt đó; rút bộ câu theo cơ cấu độ khó của `mix`, mỗi `bank_group` tối đa một câu; xáo câu và đáp án; `deadline_at` đặt ở máy chủ), `lay_de_thi` (vào lại sau mất mạng, chỉ ghi khoảng trống vào `flags.reconnect`, đồng hồ KHÔNG dừng), `luu_cau` (đúng câu đang đến lượt, trước deadline, giới hạn mỗi câu 60 giây tính bằng giờ máy chủ: quá giới hạn thì ghi `timed_out` và trả `het_gio_cau`), `nop_bai` (từ chối sau deadline + 30 giây; tính `fast_ratio`, `> 0,3` ở lượt 1 và còn trong cửa sổ thì `retake_offered`), `soan_cau_hoi` (giáo viên/admin ghi câu và đáp án, kiểm hình dạng; khoá khi đã có lượt làm). Không có hàm nào tính điểm (L4).
- Ma trận quyền: học sinh chỉ thấy lượt của mình và chỉ câu của lượt ĐANG diễn ra (hết khi nộp hay quá deadline); giáo viên và admin thấy thử thách và lượt của CLB mình, không bao giờ thấy đáp án qua trình duyệt; phụ huynh, người lạ, trường khác không thấy gì. `attempt/answer/score` không ghi trực tiếp từ API. Trigger: chỉ CLB Tuyển chọn, `mix` hợp lệ, cấu hình khoá sau lượt làm đầu (chỉ gia hạn `closes_at`), loại câu đúng loại thử thách; nhật ký `audit_log` cho `challenge` và `question` (không có đáp án).
- `.github/workflows/web.yml`: job `rls` chạy thêm `tests/test_w4_rls.py`.
- Tests: `tests/test_w4_rls.py` (mới, 156 ca, ~10 giây, dùng lại hạ tầng W2/W3): cấu trúc, đáp án không đọc được bằng mọi vai, ngoài cửa sổ/giai đoạn, rút 50 lần đúng cơ cấu 2/2/1, xáo, một lượt + làm lại, giới hạn mỗi câu và hạn nộp ở SQL, mất kết nối, khoá cấu hình, ma trận ghi `challenge`, người chấm. Gây hỏng thử 6 chỗ then chốt (bỏ kiểm deadline, nới hạn nộp, cấp SELECT `question_key`, bỏ giới hạn câu, bỏ giới hạn một lượt, bỏ `bank_group`): cả 6 đều làm test đỏ. Dữ liệu MÔ PHỎNG. `kiem_nhanh` 7/7. Chưa chạy trên Actions.
- FIX 1 (checker): `soan_cau_hoi` sửa theo `id` (biến plpgsql `body` trùng tên cột, đã đổi `v_body`); `exception` thu hẹp còn các mã kiểm tra/ép kiểu; thêm 3 test (sửa theo id đổi cả nội dung, độ khó, đáp án; sửa hỏng không để lại đáp án cũ lệch; sửa câu của thử thách khác bị từ chối). Còn để ngỏ (nit): `fast_threshold_ms` và `mix` học sinh đọc được qua REST.
- Chưa làm (lô sau): màn hình giáo viên (L2) và học sinh (L3), chấm điểm, bài hết hạn mà chưa nộp, thông báo chữ cho các mã lỗi mới (`het_gio`, `het_gio_cau`, `qua_han_nop`, `da_lam_thu_thach`, `ngan_hang_thieu`, `ngoai_thoi_gian`, `chua_mo_thu_thach`, `thu_thach_da_khoa`, `cau_hoi_khong_hop_le`, `dap_an_khong_hop_le`, `sai_thu_tu`, `da_tra_loi`, `da_nop`, `cau_khong_thuoc_bai`, `khong_co_thu_thach`).

## 2026-12-10 — W3-L4 (web): đăng ký của học sinh, bộ đếm chỗ, bảng tiến độ cho admin (mục W3 (web), không đụng kiosk)

- Merge W2-L2 và W1 vào nhánh; `lib/auth/phien.ts::layToken` đổi sang phiên `@supabase/ssr` (đúng chỗ duy nhất đã hẹn); trang giáo viên cũ của W2 được thay bằng trang W3 (có `requirePortal` ở trang học sinh).
- Migration `20261210150000_w3_l4_dang_ky.sql`: `luu_dang_ky(term, ngay jsonb, nop)` SECURITY INVOKER, một giao dịch, chạy bằng quyền của CHÍNH học sinh nên RLS vẫn là ranh giới (chỉ phiếu của mình, chỉ OPEN, chỉ CLB đã duyệt, không huy chương cho CLB Tự do); `set constraints all immediate` để lỗi trùng hạng/huy chương nằm trong khối bắt lỗi; nộp thiếu buổi, hoặc sửa phiếu đã nộp thành thiếu buổi → `ngay_chua_chon`. `tien_do_dang_ky(term)` (admin; chỉ đếm theo lớp, không có hàng nguyện vọng). `nhac_dang_ky(term)` (admin; thông báo trong ứng dụng, 1 lần / 24 giờ / em, ghi nhật ký; chưa gửi email). `registration` vào publication `supabase_realtime` (nếu có) cho admin.
- Web: `lib/hoc_ky/phieu_dang_ky.ts` (thuần: Lên/Xuống, kéo-thả, `datHuyChuongVaoO` tới đủ 6 cách, kiểm nộp, payload, dựng lại phiếu, bộ đếm, hạn), `lib/dang_ky/du_lieu.ts`, `GET /api/dang-ky/[term]/cho` (chỉ số đếm, `private, max-age=10`), `components/dang_ky/DangKyForm.tsx` (chọn CLB → xếp hạng + huy chương cho từng buổi → xem lại và nộp; lưu nháp tự động sau 1,5 giây; đã nộp thì chỉ lưu khi bấm Nộp lại; bộ đếm tra mỗi 15 giây khi tab hiện; không Realtime ở gói học sinh), `/s/[org]`, `/a/[org]/hoc-ky/[term]/tien-do` (Realtime CHỈ ở admin, gom 2 giây) và nút nhắc; messages `dangKy`, `hocKy.tienDo`.
- Giới hạn đã biết: email nhắc chưa làm được (repo chưa có bước gửi thư); chưa chạy với Supabase thật. Đã làm thêm: FLIP khi đổi thứ tự (tôn trọng giảm chuyển động); đã đi hết luồng chỉ bằng bàn phím bằng Playwright ở 360 px và 180 px (200 % zoom), thanh hành động hết tràn ngang.
- Tests: vitest 165 ca (thêm `phieu_dang_ky` 14, `dang_ky` canh Realtime/chu kỳ/chữ vi-en); `tests/test_w3_l4.py` 12 ca với Postgres thật; `web.yml` job `rls` chạy thêm tệp này. Soát mã: `docs/ke_hoach/BAO_CAO_SOAT_MA_W3_L4.md`. `kiem_nhanh` 7/7.

## 2026-12-10 — W3-L3 (web): màn hình quản trị và giáo viên, sao chép học kỳ, cổng xác thực xuất Sổ nhập (mục W3 (web), không đụng kiosk)

- Migration `20261210140000_w3_l3_giai_doan_sao_chep.sql`: `kiem_tra_chuyen(term, to)` (chạy thử, không đổi gì) và `chuyen_giai_doan` dùng chung MỘT thân kiểm tra nên màn hình PRECHECK hiện đúng lỗi mà nút bấm sẽ gặp; `sao_chep_hoc_ky(src, name)` (buổi, CLB, nhân sự còn hiệu lực, TÊN nhóm dự trữ; KHÔNG sao chép phiếu, nguyện vọng, huy chương, thành viên nhóm dự trữ, điểm, hạn đăng ký; Tuyển chọn phải duyệt lại); `opens_at/closes_at` khóa từ CLOSED (gia hạn được khi OPEN). Nit L2: cảnh báo `free_du_bao_vuot_phong` chưa có bản SQL (chưa có dữ liệu nhu cầu kỳ trước); SQL đếm TỔNG học sinh đang học cho mọi buổi, TypeScript và câu chữ màn hình đã thống nhất theo đó.
- `web/api/so_nhap/xuat.py`: CỔNG XÁC THỰC. Hỏi Supabase `rpc/term_admin` bằng token của người gọi; đóng kín khi thiếu cấu hình, token sai, Supabase lỗi; địa chỉ chỉ từ biến môi trường (https hoặc localhost). Yêu cầu đổi thành `{term_id, du_lieu}`. `.env.example` (chỉ tên biến).
- Web (không thêm thư viện): `lib/supabase/rest.ts` (máy khách PostgREST bằng `fetch`, RLS quyết quyền, ghi không dòng nào = `khong_du_quyen`), `lib/auth/phien.ts` (token từ cookie `sb-access-token`, chờ W2-L2), `lib/hoc_ky/du_lieu.ts`, `loi.ts`, `lib/portal/dieu_huong.ts`; trang `/a/[org]/hoc-ky` (danh sách, tạo, sao chép), `/a/[org]/hoc-ky/[term]` (thanh 10 giai đoạn, lỗi chặn bằng lời, buổi, CLB, duyệt Tuyển chọn, gán giáo viên, nhóm dự trữ bằng mã học sinh dán vào, tải Sổ nhập), `/t/[org]` (phiếu 5 câu hỏi, loại tự động kèm lý do), `GET /api/hoc-ky/[term]/so-nhap`; messages `hocKy` (vi và en).
- Giới hạn đã biết: chưa có đăng nhập (W2-L2); chưa chạy với Supabase thật (chỉ bản giả); Sổ nhập chưa có điểm thử thách (W4) nên kiosk bỏ nguyện vọng Tuyển chọn không điểm; chưa đo 360 px.
- Tests: vitest 117 ca (thêm `rest`, `du_lieu`, `dieu_huong`, `loi_thong_bao` quét mã lỗi ở TypeScript, SQL, Python, `thanh_phan` dựng HTML); `tests/test_w3_rls.py` thêm 19 ca (chạy thử, sao chép, khóa hạn); `tests/test_w3_xuat_auth.py` 20 ca. Soát mã: `docs/ke_hoach/BAO_CAO_SOAT_MA_W3_L3.md`. `kiem_nhanh` 7/7.

## 2026-12-10 — W3-L2 (web): lược đồ học kỳ / CLB / đăng ký + RLS + ma trận test (mục W3 (web), không đụng kiosk)

- `web/supabase/migrations/20261210130000_w3_hoc_ky.sql` (mới, chạy lại an toàn; sau migration W2): 9 bảng `term, session_day, club, club_staff, reserve_group, reserve_member, registration, preference, medal` + view `club_demand(club_id, chosen, capacity)` (chỉ số đếm, phiếu đã nộp). RLS bật cả 9 bảng, mặc định từ chối, mọi policy `to authenticated`. Khoá ngoại ghép `(day_id, term_id)`, `(club_id, term_id, day_id)`, `(registration_id, term_id)`... để CSDL tự ép mọi dòng con thuộc đúng học kỳ. Cột thêm so với KIEN_TRUC §5: `club.setup_answers`, `club.max_groups`, `term.copied_from`, `term.phase_changed_at`, `term.allocation_done_at`.
- `chuyen_giai_doan(term, to)` (SECURITY DEFINER, `search_path` ghim): kiểm vai (admin của trường hoặc platform admin), bảng chuyển, điều kiện (cùng mã lỗi và tham số với `giai_doan.ts`), ghi `audit_log`; trả `{ok, data, errors}`. `term.phase` không có quyền UPDATE cho authenticated (+ trigger chặn dự phòng).
- Trigger: loại CLB khoá từ OPEN; capacity/max_groups chỉ TĂNG ở DEMAND_REVIEW, ngoài SETUP/PRECHECK chỉ sửa được mô tả và ảnh; duyệt SELECTIVE chỉ admin; `engine_config` khoá từ OPEN; `registration.version/submitted_at` do hệ thống đặt; nhật ký cho bảng W3 (tự lưu nháp không ghi).
- Quyền: học sinh chỉ ghi phiếu của mình và chỉ khi OPEN (huy chương: tối đa 1 mỗi CLB, mỗi loại 1 lần mỗi ngày, không cho CLB Tự do, hoán đổi vàng/bạc/đồng trong một giao dịch); giáo viên KHÔNG đọc được nguyện vọng của ai; phụ huynh đã xác minh chỉ đọc; admin đọc để xuất Sổ nhập.
- `.github/workflows/web.yml`: job `rls` chạy thêm `tests/test_w3_rls.py`.
- Tests: `tests/test_w3_rls.py` (mới, 401 ca, ~20 s, dùng lại hạ tầng Postgres của `test_w2_rls.py`): đọc 14 vai × 8 bảng + `club_demand`, ~190 ca ghi, đúng bảng chuyển giai đoạn của TypeScript (100 cặp), điều kiện PRECHECK→OPEN và các mốc giờ, nhật ký, vai mất quyền (invited/pending/left), phụ huynh chưa xác minh. Soát mã: `docs/ke_hoach/BAO_CAO_SOAT_MA_W3_L2.md` (1 lỗi chặn do test tìm ra và đã sửa: `capacity` NULL lọt ràng buộc). `kiem_nhanh` 7/7. Chưa chạy trên Actions.

## 2026-12-10 — W3-L1 (web): logic thuần của học kỳ + xuất Sổ nhập qua mã kiosk (mục W3 (web), không đụng kiosk)

- `web/src/lib/hoc_ky/giai_doan.ts` (mới): 10 giai đoạn SETUP → … → ARCHIVED, bảng chuyển cho phép (tiến một bước, và PRECHECK → SETUP để sửa phiếu) kèm điều kiện từng lần chuyển: PRECHECK→OPEN theo FA_DAA_VISION §4.2 (mỗi ngày ≥ 1 CLB Tự do, sức chứa ngày ≥ số học sinh, CLB Tuyển chọn đã duyệt + có thử thách; cảnh báo từ kỳ 2), OPEN→CLOSED ≥ 5 ngày, DEMAND_REVIEW→ALLOCATED ≥ 48 giờ, ALLOCATED→PUBLISHED có lần xếp, APPEAL→MONITORING ≥ 3 ngày. Lỗi là `{code, params}`; câu chữ để i18n ở L3.
- `huy_chuong.ts` (mới): FA_DAA_VISION §6.1 — vàng/bạc/đồng cho 3 CLB không Tự do đầu danh sách, hoán đổi tự do (kể cả sang CLB chưa có huy chương), tự suy lại khi đổi thứ tự CHỈ khi còn `laMacDinh`, đã chỉnh tay thì giữ và nhắc; liệt kê mọi cách đặt (3 CLB = 6, 4 CLB = 24). Ngoại lệ bất biến 2: mặc định lấy từ thứ hạng chỉ ở lớp đăng ký này.
- `loai_clb.ts` (mới): phiếu 5 câu → FREE / LIMITED / SELECTIVE (§4.1), điểm sàn số nguyên 0–10 như `so_nhap.kiem_thuoc_tinh`, loại khoá từ OPEN, mặc định khi giáo viên không nộp.
- `xuat_so_nhap.ts` (mới): dựng JSON `dinhDang` 1 từ mô hình web. KHÔNG ghi xlsx trong TypeScript. `web/api/so_nhap/xuat.py` (mới): JSON → `dang_ky_sang_xep.so_nhap_b64_tu_dk` → Sổ nhập base64 (một nguồn sự thật định dạng là `so_nhap.py`); lỗi dữ liệu → `dk_khong_xuat_duoc`, không có tệp. `web/scripts/dong_goi_dong_co.py`: thêm `DIEM_VAO_THEM` (module vào gói), `web/vercel.json`: khai hàm `api/so_nhap/xuat.py`. Cổng xác thực quản trị cho đường xuất gắn ở L3.
- Soát mã: `docs/ke_hoach/BAO_CAO_SOAT_MA_W3_L1.md` (bốn tầng; 1 lỗi nhỏ ở `hoanDoi` đã sửa, xác thực cho `xuat.py` hoãn L3).
- Tests: vitest `giai_doan` / `huy_chuong` / `loai_clb` / `xuat_so_nhap` (55 ca) + mẫu `web/tests/fixtures/dang_ky_mau.json` (+ `.dau_vao.json`: mô hình web, TypeScript phải dựng ra đúng mẫu); `tests/test_w3_xuat_so_nhap.py` (8 ca): mẫu == `dk_xuat_ban_mau` do kiosk tự xuất (có huy chương chỉnh tay), nội dung Sổ nhập web == kiosk, `match_results` + số bốc thăm trùng khít qua đường kiosk (`dk_xuat_so_nhap`) và đường web, 3 seed. Dữ liệu MÔ PHỎNG. `kiem_nhanh` 7/7 (so với `origin/claude/w3-hoc-ky-dang-ky`, vì kho chưa có `origin/main`).

## 2026-12-10 — W2-L2 FIX 1 (web): đăng xuất trả đúng hợp đồng; `safeNextPath` chặn `..`

- `signOut` (Server Action) trả `{ok, data, errors}`: lỗi `auth.failed` / `auth.not_configured` hiện cho người dùng qua `SignOutForm` (`useActionState`), không còn nuốt lỗi; thành công mới chuyển về trang chủ. `safeNextPath` từ chối đoạn `.` và `..`.
- Tests: `tests/auth/sign-out.test.ts` (mới, 3 ca; thêm alias `@` cho vitest) và 4 ca `..` trong `safe-next.test.ts`; vitest 44. Ghi chú cho L4: Turnstile chỉ được ép trong Server Action; cần bật CAPTCHA protection của Supabase Auth và truyền `captchaToken` (token dùng một lần, không xác minh hai lần).

## 2026-12-10 — W2-L2 (web): Supabase client, đăng nhập (Google + mã email 6 số + Turnstile), cổng theo vai trò

- Thư viện mới (đã duyệt cùng lựa chọn Supabase): `@supabase/supabase-js`, `@supabase/ssr`, `server-only`. Đã gộp nhánh W1 (`[locale]`, next-intl) trước khi làm.
- `web/src/lib/supabase/`: `server.ts` (theo từng yêu cầu, cookie phiên, RLS áp dụng), `browser.ts`, `admin.ts` (service role, `import "server-only"`, tệp DUY NHẤT đọc `SUPABASE_SERVICE_ROLE_KEY`), `proxy.ts` (làm mới phiên bằng `getClaims`, chép cookie + header chống cache). `src/proxy.ts` chạy next-intl rồi làm mới phiên.
- `web/src/lib/auth/`: `result.ts` (hợp đồng `{ok, data, errors:[{code, params}]}`), `safe-next.ts` (chỉ nhận đường dẫn cùng gốc; chặn `//`, `\`, mã hóa `%2f`, ký tự điều khiển, scheme), `turnstile.ts` (xác minh phía máy chủ, đóng khi thiếu khóa/lỗi), `flows.ts` (logic có thể tiêm phụ thuộc để test), `portal.ts` (vai trò mạnh nhất → `/a|/t|/s/[org]`, platform admin → `/super`), `session.ts`, `guard.ts`.
- Trang/đường: `/dang-nhap` (`/en/sign-in`: nút Google chính, email + mã 6 số một ô `autocomplete="one-time-code"`, Turnstile, lỗi qua `errors.auth.*`), `/dang-xuat` (POST bằng Server Action, không phải GET), `/api/auth/callback` (PKCE, `next` qua `safeNextPath`), trang rỗng `/s|t|a/[org]` và `/super` (có kiểm quyền, `noindex`, không vào sitemap). Đa ngôn ngữ vi/en, thông báo lỗi trong `messages/*.json` (`errors.auth.*`).
- `.env.example` (chỉ tên biến + khóa THỬ công khai của Cloudflare), `.gitignore` chặn `.env.local`. `scripts/check-bundle-secrets.mjs` + bước CI: build với giá trị mồi, rồi quét `.next/static` không thấy tên hay giá trị bí mật.
- Tests (vitest, tổng 8 tệp / 41 ca, mới 20 ca trong `web/tests/auth/`): open-redirect 23 kiểu tấn công, Turnstile (đóng khi lỗi), luồng OTP/Google với Supabase giả + hợp đồng + mọi mã lỗi có thông báo, `portalFor`, ranh giới máy chủ/trình duyệt (không client component nào nhập module server-only, không `NEXT_PUBLIC_*SECRET`). Đã chạy thật: build, `next start`, 4 cổng chuyển hướng về đăng nhập khi chưa đăng nhập, ảnh chụp 360 px không cuộn ngang. CHƯA kiểm với Supabase thật (cần `clubmatch-test`, mục Needs Truong).

## 2026-12-10 — W2-L1 FIX 2 (web): sửa lỗi vòng `invited → left → active` (checker vòng 2)

- Migration: `guard_membership_update` viết lại thành bảng chuyển trạng thái: chính người đó chỉ `invited→active` hoặc `→left`; admin chỉ `pending→active|left`, `active|invited→left`, `left→pending|active` CHỈ khi `old.joined_at` không null; không đặt lại `invited`, không hạ `active→pending`. `joined_at`/`left_at` do trigger đặt (không ghi được từ API, kể cả khi thêm); thêm trigger `guard_membership_insert`.
- Rà đường trạng thái khác: không còn đường nào để admin đưa người chưa từng chấp nhận/được duyệt thành `pending|active` (là điều kiện để đọc hồ sơ qua `is_admin_of_member`).
- Tests: 276 → 287 ca (vòng left cho cả `active` và `pending`, không đọc được hồ sơ HS O2 sau vòng left, cho vào lại người từng vào, `joined_at` do hệ thống đặt, admin không sửa/đặt `joined_at`/`left_at`). `kiem_nhanh` 7/7.

## 2026-12-10 — W2-L1 FIX 1 (web): sửa 2 lỗi checker — đọc hồ sơ xuyên trường, giả mạo đồng ý của phụ huynh

- Migration: admin chỉ được thêm `membership` ở trạng thái `invited` (người được mời tự chấp nhận `invited→active`; admin không kích hoạt hộ); `is_admin_of_member` chỉ tính dòng `pending|active`; `guardian_link` chỉ tạo/xác nhận khi con LÀ học sinh `active` của `org_id` (hàm mới `admin_has_student`); mọi nhánh phụ huynh (`is_member`, `is_guardian_of`, hàm mới `is_guardian_of_any`) đòi con còn là học sinh active (con rời trường → phụ huynh mất quyền). `consent`: `tos/privacy` không có `subject_user_id`; `parent` chỉ khi là phụ huynh đã xác minh của con.
- Tests: `tests/test_w2_rls.py` 258 → 276 ca (tấn công xuyên trường của admin O1 lên học sinh O2 bằng `guardian_link` giả và bằng `membership` giả; chấp nhận lời mời; con rời trường; đồng ý phụ huynh). `kiem_nhanh` 7/7.

## 2026-12-10 — W2-L1 (web): lược đồ định danh + Row-Level Security + ma trận test RLS (mục W2 (web), không đụng kiosk)

- `web/supabase/migrations/20261210120000_w2_dinh_danh.sql` (mới, chạy lại nhiều lần an toàn): 10 bảng `profile, organization, membership, guardian_link, invite, consent, audit_log, notification, email_quota, platform_admin` đúng KIEN_TRUC_WEB §5. Dữ liệu tối thiểu (chỉ `dob_year`). RLS BẬT cả 10 bảng, mặc định từ chối; mọi policy `to authenticated` (anon không đọc/ghi được gì); quyền cấp bảng thu hồi rồi cấp lại đúng mức (`notification` chỉ cột `read_at`).
- Hàm hỗ trợ `has_role(org, roles[])`, `is_platform_admin()`, `is_member`, `is_guardian_of`, `is_admin_of_member`: `SECURITY DEFINER`, `search_path = ''`, chỉ nhìn `auth.uid()` (không thành "oracle" khi gọi qua RPC).
- Bất biến bằng trigger: `audit_log` chỉ thêm (chặn UPDATE/DELETE/TRUNCATE với mọi vai, kể cả service role và superuser); thành viên không tự đổi `role`/`status`/`org_id` (chỉ được tự rời → `left`); `organization.status/slug/data_consent_signed_at` chỉ platform admin đổi; `invite.code/org_id` bất biến; học sinh chỉ xác nhận (không rút) liên kết phụ huynh. Trigger nhật ký trên `organization`, `membership`, `invite` (actor = `auth.uid()`; mã mời không ghi vào nhật ký).
- Không có đường ghi trực tiếp để vào trường / tạo trường / đổi mã: để hàm `SECURITY DEFINER` hoặc service role ở L3. Phụ huynh chỉ thấy con khi `guardian_link.verified_at` có giá trị.
- `web/supabase/tests/stub_supabase.sql` (mới): chỉ dựng phần Supabase cung cấp (`auth.users`, `auth.uid()` đọc `request.jwt.claim.sub`, vai `anon/authenticated/service_role`).
- Tests: `tests/test_w2_rls.py` (mới, 258 ca, ~8 s, `psql`, giao dịch hủy sau mỗi ca): 12 người dùng × 10 bảng đọc (hai trường không đọc chéo, HS chỉ thấy mình, phụ huynh chỉ thấy con đã xác minh, anon rỗng), 100+ ca ghi (giả `org_id`, tự nâng quyền, tự duyệt, phụ huynh tự liên kết, mã mời `school_admin`, ghi/sửa/xóa/cắt nhật ký…), cấu trúc (RLS bật hết, hàm ghim `search_path`, không policy cho anon), luồng tạo trường → duyệt → admin hoạt động. Tự dựng Postgres tạm; không có Postgres thì skip (tests.yml không đỏ).
- CI: job `rls` trong `web.yml` với service `postgres:16` (`W2_PG_HOST`). Chưa chạy trên Actions (chờ lead đọc CI). `kiem_nhanh` 7/7 (trùng khít 3 bộ × 5 seed so với `5d69de9`).

## 2026-12-10 — W1-L4 (web): trang nghiên cứu, rà chất lượng, sổ đăng ký

- `/nghien-cuu` (en `/research`): cơ chế RB-DA (4 phần), tính chất NHƯ TÀI LIỆU NÊU (ổn định, tối ưu phía học sinh, khai thật là tốt nhất, điều kiện thay thế được, tín hiệu tách riêng kiểu Abdulkadiroğlu-Che-Yasuda), 6 tài liệu tham khảo (đúng chính tả Gale–Shapley). Các mục «Câu hỏi nghiên cứu», «Kết quả», «Nhận định» để TRỐNG cho tác giả (toàn vẹn học thuật); trang không nêu con số nào.
- Rà chất lượng bằng Chromium: 15 URL x 4 độ rộng (320, 360, 640 = 200 % phóng của 1280 theo bề rộng, 1280) không cuộn ngang; mọi điểm dừng Tab có viền focus; CLS hero = 0; trọng lượng trang ~420 KB (chủ yếu JS khung + phông). Menu hẹp ở 320 px chỉ còn biểu tượng (đã gắn aria-label).
- DESIGN.md: thêm mục «Public-site components (W1)» (hàng sổ cái, sân khấu demo, ô chờ tác giả). Sổ đăng ký: W1 xong.

## 2026-12-10 — W1-L3 (web): trang /demo: động cơ mini TypeScript, đối chiếu với động cơ kiosk

- `web/src/lib/demo/engine.ts`: thuật toán đề nghị-giữ-từ chối thuần hàm (ưu tiên hai tầng: có điểm trước, điểm cao trước, rồi số bốc thăm), số bốc thăm là ĐẦU VÀO (không viết lại crc32/STB); trả kết quả cuối và nhật ký sự kiện.
- `web/scripts/tao_mau_demo.py` dựng 3 tình huống (8, 10, 14 em; 3-4 CLB; đúng một CLB có thi) thành Sổ nhập nhỏ, chạy `api.run_pipeline` THẬT, ghi `web/tests/fixtures/demo_*.json` (đầu vào, số bốc thăm, `match_results`). Cấu hình = mặc định của kiosk, chỉ TẮT điểm quyết tâm/huy chương (`rules.wharton=False`; mặc định của kiosk đang BẬT và đòi 100 điểm mỗi em, bản mini không có huy chương). Vitest so toàn bộ phân bổ và hạng nguyện vọng; pytest sinh lại và so từng byte.
- Giao diện: chọn tình huống, Bước tiếp theo / Bước trước / Chạy tự động / Làm lại, tốc độ; nhật ký dạng danh sách chữ, vùng `aria-live=polite` cho bước hiện tại, giảm chuyển động thì không vẽ đường; nhãn «Minh hoạ, không phải động cơ thật» luôn hiện; sửa điểm / đổi thứ tự (nút Lên, Xuống) thì ẩn nhãn «khớp phần mềm».

## 2026-12-10 — W1-L2 (web): trang chủ, cách hoạt động, hỏi đáp, riêng tư và điều khoản (bản nháp), liên hệ, sitemap

- Trang chủ (hero đất nung, đường đề nghị vẽ một lần, ba khối khác bố cục cho trường / học sinh-phụ huynh / giám khảo, bốn bước, lời kêu gọi), Cách hoạt động (kèm khối Kết quả mẫu có nhãn dữ liệu mẫu), Hỏi đáp 13 câu (`<details>`), Quyền riêng tư và Điều khoản có biểu ngữ DRAFT, Liên hệ (email chờ Truong).
- Metadata từng trang (tiêu đề, mô tả, Open Graph, canonical, hreflang), `sitemap.ts`, `robots.ts`. Kiểm bằng Chromium: 11 URL không cuộn ngang ở 360 px, menu popover mở và tự đóng sau khi chuyển trang.

## 2026-12-10 — W1-L1 (web): bộ thiết kế, khung trang, định tuyến vi/en

- Token «The Open Ledger» chép vào `web/src/app/tokens.css`, ánh xạ vào Tailwind `@theme` (xoá bảng màu mặc định để không dùng màu thô); Be Vietnam Pro qua `next/font/google` (latin + vietnamese); `text-scale` meta.
- Ngôn ngữ nằm trong URL: `/` = vi, `/en/...` = en (next-intl `localePrefix: as-needed`, `proxy.ts`, không cookie, không chuyển hướng theo Accept-Language); bảng đường dẫn duy nhất `web/src/i18n/routes.ts` (vi: /cach-hoat-dong, /hoi-dap...).
- Khung: header (logo, tên từ MỘT khoá `brand.name`, menu native `popover` ở màn hẹp, liên kết ngang ở màn rộng, `aria-current`), công tắc VI/EN là liên kết, chân trang, liên kết bỏ qua, trang 404.
- Tests: `web/tests/routes.test.ts` (5 ca). Không đụng mã kiosk.

## 2026-12-10 — W0-L3/L4 (web): cấu hình Vercel, hướng dẫn tài khoản, bản ghi quyết định A/D, sổ đăng ký W0–W5

- `web/vercel.json` (vùng `sin1`; hàm `api/engine/run.py`: `maxDuration` 60, `includeFiles` `api/_dong_co/**`; lệnh dựng = đóng gói rồi `next build`), `web/requirements.txt` (chỉ `openpyxl==3.1.5`, đúng phiên bản ghim ở gốc; không pywebview/reportlab), `web/.python-version` (3.12, mặc định của Vercel). Engine đã chạy ra cùng sha256 trên Python 3.11, 3.12, 3.13 chỉ với openpyxl.
- `docs/ke_hoach/web/W0_HUONG_DAN_TAI_KHOAN.md` (mới, tiếng Việt, từng bước bấm): Vercel qua GitHub, Root Directory `web`; hai dự án Supabase `clubmatch-test`/`clubmatch-prod` (Singapore), CHƯA dùng ở W0.
- `docs/ke_hoach/web/W0_KET_QUA_SPIKE.md` (mới): bảng số đo, hạn mức miễn phí kiểm ngày 10/12/2026 kèm nguồn, khuyến nghị **A (có điều kiện)**, rủi ro mở. Đo trên Vercel CHƯA làm (cần địa chỉ triển khai của Truong).
- Sổ đăng ký: thêm W0–W5 vào `ke_hoach_thay_doi.json` (chỉ thêm 6 mục; mục cũ không đổi) và `SO_DANG_KY_33_MUC.md`; W0 = xong.
- Tests: thêm 1 ca vào `tests/test_w0_dong_co_web.py` (cấu hình vercel.json, phiên bản thư viện khớp gốc); tổng 26 ca. `kiem_nhanh` 7/7.

## 2026-12-10 — W0-L2 (web): động cơ kiosk chạy trong Vercel Python Function, đo cục bộ (mục W0 (web))

- `web/scripts/dong_goi_dong_co.py` (mới): chép module động cơ vào `web/api/_dong_co/` (gitignore, bản sao SINH RA). Danh sách module do DÒ import từ `api.py` bằng AST (gồm import trong hàm, `__import__`/`import_module`): 51 module; chặn nếu kéo theo `main`, `browser_host`, pywebview… Chép thêm 3 Sổ nhập mẫu (`dqt120`, `dqt800`, `doiche150`) vào `_dong_co/du_lieu_mau/`. Chạy lại bao nhiêu lần cũng ra cùng kết quả.
- `web/api/engine/run.py` (mới): `chay(dataset, seed)` dựng workspace tạm dưới thư mục tạm, nạp Sổ nhập, `run_pipeline(seed)`, trả `{ok, data{rows, stb, sha256, seconds_import, seconds_solve, runs_in_history}, errors}`; lớp `handler` (HTTP POST). Chỉ nhận khoá trong danh sách trắng (không nhận đường dẫn). Mã lỗi dùng toàn mã CÓ SẴN trong `i18n_errors.py` (`tep_khong_hop_le`, `dk_chot_seed_sai`); mã riêng cho web để W2, không sửa tệp sản phẩm.
- `web/scripts/do_spike.py` (mới): đo giây và MB trong tiến trình riêng chỉ thấy bản sao; `--url` để đo bản đã triển khai và so sha256.
- Số cục bộ (Python 3.13, 1 máy): `dqt120` 0,26 s, `doiche150` 0,29 s, `dqt800` (800 em, 4 buổi, 3200 dòng) 0,69 s cả nạp + giải; khởi động `import api` 0,27 s; `_dong_co` 2,07 MB (mã 1,51 + dữ liệu mẫu 0,56). Chỉ cần `openpyxl==3.1.5` (+ `et_xmlfile`); `reportlab` không được import trên đường chạy. Kiểm bằng venv sạch chỉ có openpyxl: cùng sha256.
- Tests: `tests/test_w0_dong_co_web.py` (mới, 25 ca): bản đóng gói (tiến trình `-I` lạ thư mục) so với mã gốc, TỪNG DÒNG `match_results` và số bốc thăm, 3 bộ × 5 seed (cấu hình mặc định); seed khác → số khác; mỗi lần chạy đúng 1 dòng `run_history`; danh sách trắng chặn `../`, đường tuyệt đối, tên lạ, kiểu sai; mã lỗi ⊂ `i18n_errors.MESSAGES`; handler HTTP trả `{ok,data,errors}`; thư mục tạm được dọn. Đã thử gây hỏng (`seed+1` trong run.py) → test đỏ.
- Ghi chú: `SO_NHAP_MAU_120HS_3BUOI` và vài sổ mẫu khác bị luật Wharton MẶC ĐỊNH chặn (vốn được tắt trong bộ kiểm của kiosk); web ở W0 chạy cấu hình mặc định nên chọn các sổ chạy được. Không đổi mã sản phẩm kiosk, schema, CSV hay thuật toán.

## 2026-12-10 — W0-L1 (web): khung `web/` + CI web (mục W0 (web), ngoài sổ 33 mục; Truong duyệt bảng W0–W5 ngày 10/12)

- `web/` (mới): Next.js 16 (App Router) + TypeScript strict + Tailwind 4 + next-intl (vi mặc định, en; ngôn ngữ lưu cookie `NEXT_LOCALE`, đổi bằng server action). Một trang `/`: tên sản phẩm tạm + «Đang xây dựng». `package-lock.json` đã commit; `npm audit` 0 lỗ hổng (vitest 5).
- Test: `web/tests/i18n.test.ts` (2 ca: `vi.json` và `en.json` cùng bộ khoá, không giá trị rỗng).
- `.github/workflows/web.yml` (mới): chỉ chạy khi đổi `web/**` hoặc chính tệp này; `npm ci`, lint, typecheck, test, `next build`. Không sửa `tests.yml`.
- `.gitignore`, `pyproject.toml` (coverage `omit` + ruff `extend-exclude` cho `web/node_modules`, `web/api/_dong_co` — bản sao SINH RA của động cơ, L2).
- Không đổi mã sản phẩm kiosk. `kiem_nhanh` 7/7. Soát `soat-ma`: tầng 1–3 không áp dụng (không chạm lõi, backend, giao diện kiosk); tầng 4 ruff sạch.

## 2026-12-10 — UX7: đánh bóng giao diện (chữ trung tính, bớt chữ giải thích, chuyển động nhẹ, một điểm nhìn mỗi màn đầu)

- Chữ: cổng đăng ký (`js/dang_ky_gv_hs.js`, `dang_ky_nen.js`, `dang_ky_quan_tri.js`, `dang_ky_quan_tri_2.js`) không còn gọi học sinh là «em»/«bạn»: «Đúng là em chứ?» → «Xác nhận học sinh» (nút «Đúng học sinh này» / «Không phải học sinh này»), «nhận mọi em» → «nhận mọi học sinh», «N em đã gửi» → «N học sinh đã gửi», v.v. Phần bổ sung (Truong duyệt): chuỗi Python hiển thị/in cho học sinh (`fa_ly_do.py`, `giai_trinh.py`, `phieu_giai_trinh.py`, `muc_tieu.py`, `phuong_an_xep.py`, hướng dẫn trong `so_nhap.py`) bỏ «Em»/«các bạn» → «Học sinh»/«học sinh khác» (chỉ đổi chữ, không đổi logic hay `match_results`); spec `docs/he_sinh_thai/T4M_DAC_TA_SUA_APP.md` §12 khớp chữ mới; thanh «Việc tiếp theo» bị ẩn khi sổ trống (`js/17_viec_tiep_theo.js`, trạng thái `nap_so`), chỉ còn dòng «Việc tiếp theo: nhập sổ.» và ô thả tệp (`tests/test_giao_dien_ux1_tiep_theo.py` đổi theo).
- Bớt chữ: câu chọn nguyện vọng, huy chương, bài thi, gửi/sửa lại (bỏ câu lặp «giới hạn tính riêng từng buổi», «Em bấm tiếp»); `i18n.js` rút `danger_zone_desc`, `fallback_step3_hint`, `dk_loi_dan`, `hc_nhac_da_chinh` (vi + en).
- Chuyển động (`style.css`, khối «UX7», chỉ transform/opacity, 200 ms, trong `prefers-reduced-motion: no-preference`): khối trong thẻ vừa mở và thẻ vai trò hiện lần lượt; nút vàng nhấc 1 px khi rê chuột.
- Sửa bố cục (`style.css`, `.ux1b-sx-hang .ux1a-so`): ô số ngày ở bảng sau xếp về 72 px (trước bị `.text-input { min-width: 240px }` đè thành 240 px nên hàng nút + ô + «ngày» gãy dòng; `tests/test_giao_dien_ux1b_l5c.py` hỏng trên CI). Nguyên nhân thật của lỗi đó: thanh «Việc tiếp theo» hiện lại bất đồng bộ sau khi nạp sổ qua API, đẩy trang xuống giữa ba lần đo; test nay đợi thanh xong trạng thái rồi đo ba khung trong một lần (điều kiện giữ nguyên). `tests/test_giao_dien_dk2_ban_mau.py::test_toi_da_5_bai_moi_buoi_co_canh_bao` (hỏng lúc có lúc không trên main từ sau TL1): test thêm CLB vào `S` mà không `save()`, nên vòng `pull()` 3 giây của bản mẫu ghi đè lại; nay gọi `save()`.
- Điểm nhìn: sổ trống thì ô thả tệp to hơn, nền vàng nhạt, thanh «Việc tiếp theo» lùi về màu giấy; cổng đăng ký: thẻ vai trò đang mở có viền vàng (`dk-cua-mo`), nút «+ Thêm» đậm hơn.
- Tests: `tests/test_giao_dien_ux7.py` (mới, 6); cập nhật chữ trong 10 tệp `test_giao_dien_*`/`test_dk4_*` và `tests/test_ws_nhan.py` (`SUA_CO_Y` cho `danger_zone_desc`). Không đổi backend, thuật toán, schema, CSV.

## 2026-12-09 — TL1-B: cắt văn bản agent theo ablation đăng ký trước (ngoài sổ 33 mục; Truong yêu cầu)

- Ablation 18 phiên (2 tác vụ × 3 điều kiện × 3 bản sao), kết quả và luật: `docs/ke_hoach/TL1_ABLATION_DANG_KY.md`; probe, bảng điểm: `docs/ke_hoach/tl1_probe/`. Số liệu mô phỏng.
- `CLAUDE.md` 6,9 KB → 3,1 KB (bản B + khối quy trình nhiều phiên). Bỏ: Read order (~210 KB), bản đồ mã, phần chữ đã có máy giữ.
- Xoá: `docs/ke_hoach/CLAUDE_CHI_TIET.md` (không phiên nào mở), `.claude/skills/soat-ma/SKILL.md` (phần máy đã vào CI `bat-bien`; `kiem_nhanh.py` giữ nguyên), `LATEST_INSTRUCTION.md`, `INSTRUCTION_FILL_GAPS.md`, `START_HERE.md` (cũ, tự xưng "mới nhất").
- Tests: bỏ test chỉ canh văn bản đã xoá (`test_a13_12_tai_lieu`: 4 test bản đồ mã; `test_skill_soat_ma`: khung SKILL.md, dòng CLAUDE.md). `pyproject.toml`: bỏ qua F401 cho probe công bố nguyên văn.

## 2026-12-09 — TL1-A: luật trong CLAUDE.md chuyển thành kiểm bằng máy (ngoài sổ 33 mục; Truong yêu cầu)

- `rbda_priority_pipeline.py` `DEFAULT_SCHEMA`: trigger `run_history_khong_sua` / `run_history_khong_xoa` (bất biến 4 do CSDL giữ; `init_db` chạy lại schema nên app.db cũ cũng nhận). Không đổi kết quả xếp (`kiem_nhanh trung_khit` 3 bộ × 20 seed trùng khít).
- CI `bat-bien`: `kiem_nhanh.py --so-seed 20` so với điểm rẽ nhánh (bất biến 1, 4, 6, i18n) + `.github/kiem_changelog.py` (luật 6). Trước đây chỉ chạy khi agent tự nhớ gọi skill `soat-ma`.
- Tests: `tests/test_bat_bien_may.py` (mới, 7: BB2 chữ ký + thân `compute_club_priority`, BB3 cấm `hash()`, BB4 trigger, BB7 tiêu đề CSV mẫu), `tests/test_kiem_changelog.py` (mới, 3); thêm BB2 hành vi (đảo thứ tự nguyện vọng không được đổi `base_rank` với mọi tuỳ chọn của `run_rbda`; tham số mới phải khai vào `THAM_SO_MAU`) — sinh ra từ lỗi lặp lại ở ablation TL1; sửa có chủ đích `tests/test_giao_dien_ct1.py::test_chua_co_ket_qua_hien_cau_thuong` (bỏ trigger trước khi xoá). 71 tệp test đụng `run_history`: 1587 xanh.

## 2026-11-28 — Sửa CI đỏ do bộ demo: luật F1 (script trong `du_lieu_test/` phải ghi tường minh `"wharton": False`)

- CI run 46114453369 đỏ ở `tests/test_a13_13_kiem_nhan.py::test_F1_script_do_tat_wharton_ro_rang` (Windows 7/9 và Linux 3/6, 1 test, 711+839 test còn lại xanh): `bo_demo_hackathon/tao_bo_demo.py`, `tao_excel_dang_ky.py` dựa vào mặc định.
- `tao_excel_dang_ky.py`: CSDL tạm chỉ dùng cổng đăng ký → `update_workspace_config({"rules": {"wharton": False}})`. `tao_bo_demo.py`: workspace cổng đăng ký tạo với `{"rules": {"wharton": False}}` («Chốt và xếp» tự bật luật cổng cần); workspace kiosk giữ mặc định BẬT (demo điểm quyết tâm). Sinh lại bộ demo: `KIEM_CHUNG.json` không đổi; PIN và mã tra cứu MỚI (CSV khớp zip mới). Đã kiểm: cổng demo đăng nhập HS/GV, chốt và xếp tới «Xuất».

## 2026-11-28 — Sửa: bước 5 «Nhập điểm» của cổng đăng ký không dẫn tới «Xuất» (Truong báo; ngoài sổ 33 mục)

- Lỗi (tái hiện được, ổn định trong test): ô điểm chỉ lưu khi rời ô (`change`); gõ điểm cuối rồi bấm ngay «Chốt và xếp» thì lệnh lưu điểm và `dk_chot_va_xep` chạy song song (pywebview và `browser_host` mỗi lời gọi một luồng) -> chốt thấy còn thiếu và báo «Còn 1 bài thi chưa có điểm.» dù đã gõ đủ.
- `js/dang_ky_quan_tri_2.js`: `QT2.ghiNhanLuuDiem` ghi mọi lệnh lưu điểm đang dở; `QT2.choLuuDiem` rời ô đang gõ rồi chờ chúng xong. `QT2.khungThieuDiem` (`#dkThieuDiem`): còn thiếu thì liệt kê ngay cạnh nút (số bài, theo CLB, mã em). «Chốt điểm» chờ lưu xong, rồi vẽ lại màn (số «x/y bài đã có điểm» cập nhật) thay vì một dòng chữ nhỏ cuối trang.
- `js/dang_ky_quan_tri.js`: `nutXep` chờ `choLuuDiem()` trước khi chốt; chốt bị từ chối vì thiếu điểm thì vẽ lại để khung liệt kê đúng em. Giữ đúng MỘT nút vàng ở bước 5.
- Tests: `tests/test_giao_dien_dk_buoc5.py` (mới, 3, Chromium; ca chạy song song làm chậm lệnh lưu điểm phía Python, đỏ trên mã cũ). Không đổi backend, thuật toán, schema, CSV.
- «Chốt điểm» vẫn ghi câu kết quả vào `#dkChotDiemKq` dưới nút sau khi vẽ lại (giữ hợp đồng của `tests/test_giao_dien_dkl_quan_tri.py::test_4`).
- Hồi quy toàn bộ test cổng (483): 481 xanh. Đỏ: `test_giao_dien_dkl_giao_vien::test_3` (đỏ sẵn trên mã `105683c~1`, trước hai lần sửa hôm nay) và `test_giao_dien_dkl_quan_tri::test_4` (do bản sửa này, đã sửa, nay xanh). Nhóm `test_giao_dien_dk3_cong::test_11/test_12`, `test_giao_dien_dk5_toan_trinh::test_4` đỏ ở lượt chạy trước (cả trên mã cũ) nhưng xanh ở lượt này: chập chờn / phụ thuộc thứ tự chạy, chưa sửa.

## 2026-11-28 — Sửa: cổng đăng ký không tải được phiếu PIN / tệp mẫu trên bản .exe (Truong yêu cầu; ngoài sổ 33 mục)

- Lỗi: «Xuất phiếu PIN» và «Tải file mẫu» tải tệp bằng `blob:` của trình duyệt; cửa sổ pywebview (WebView2) chặn kiểu tải này mà không báo, nên không có tệp nào về. Nặng hơn: phiếu PIN ĐẶT LẠI PIN của mọi người trước khi tải, nên PIN cũ chết mà PIN mới không ai thấy. Test giao diện chạy trên Chromium (cho tải) nên CI không bắt được.
- `api_dang_ky_excel.py`: `_dk_ghi_tep_xuat` ghi tệp bằng Python qua `_duong_xuat` (thư mục Tải xuống, không ghi đè, như mọi nút xuất khác). `dk_pin_xuat_excel` ghi tệp TRONG giao dịch đặt lại PIN: ghi hỏng → `dk_xuat_tep_hong` + rollback (PIN cũ giữ nguyên); commit hỏng sau khi ghi → xoá tệp. `dk_excel_mau` cũng ghi ra đĩa. Cả hai trả thêm `path`, `dir` (giữ `file_base64` cho bên gọi cũ).
- `js/dang_ky_quan_tri_2.js`: bỏ tải `blob:`, thông báo tên tệp và thư mục đã lưu. Mã lỗi mới `dk_xuat_tep_hong` (`i18n_errors.py` → `i18n_loi.js`).
- Tests: `tests/test_dk_xuat_tep_ghi_dia.py` (mới, 7); sửa có chủ đích `tests/test_giao_dien_vg1.py::test_l2_*` và `tests/test_giao_dien_dk9_l2.py::test_b_tai_file_mau_*` (đọc tệp Python đã ghi thay vì chờ trình duyệt tải). Liên quan xanh: 74 backend + 18 giao diện; `kiem_nhanh` 7/7. Chưa kiểm được trên cửa sổ pywebview thật của Windows (môi trường chỉ có Linux). Không đổi thuật toán, schema, CSV.

## 2026-11-28 — Bộ demo hackathon (dữ liệu thử, ngoài sổ đăng ký 33 mục; Truong yêu cầu)

- `du_lieu_test/bo_demo_hackathon/` (mới, DỮ LIỆU MÔ PHỎNG): `tao_bo_demo.py` sinh hai workspace `.zip` nạp sẵn (`demo-truong-thpt-mo-phong`: 240 em · 12 CLB · 3 buổi · lớp · suất ưu tiên · thi tuyển · điểm quyết tâm · mã tra cứu · 3 tài khoản GT3; `demo-cong-dang-ky`: cổng DK ở giai đoạn học sinh đăng ký, 4 GV, 8 CLB đã duyệt, 60 em/50 đã nộp), sổ 240 em + sổ 6 em đến muộn, `TAI_KHOAN_DEMO.csv` (mọi mật khẩu/PIN demo), `MA_TRA_CUU_DEMO.csv`, `DIEM_DAN_CONG_DANG_KY.txt`, `KIEM_CHUNG.json`, `README.md` (kịch bản demo theo tính năng).
- Dựng chỉ qua API công khai; tự kiểm bằng phần mềm thật trên bản sao (nạp 0 cảnh báo, sức khoẻ chỉ `health_oversubscribed_buoi`, đăng nhập sai/đúng, giáo viên bị chặn chạy, đến muộn giữ thứ tự bốc thăm của em cũ, xuất Excel/PDF, tra cứu + khoá, khoá PIN DK). Không đổi mã sản phẩm, schema, CSV hay thuật toán; không thêm test.

## 2026-11-28 — CT1-FIX5 (sửa 6 test đỏ của bộ đầy đủ trên CI, run 46102624745)

- `tests/test_gt4_nhat_ky_doc.py` (vi, en): thiếu nhãn nhật ký cho hai hàm xuất mới → thêm `nkhd_export_de_xuat_chi_tieu_csv`, `nkhd_export_xem_xet_chi_tieu_csv` (vi + en) trong `i18n.js`.
- `tests/test_giao_dien_ux6_l1.py::test_toi_da_25_phan_tu_goi_y_trong_index_html` (33 > 25): áp luật chữ UX6 cho màn CT1. `ct1_mo_ta`, `ct1_thu_goi_y` chuyển vào nút "?" (`ux6-hoi`); `ct1_bang_mo_ta`, `ct1_t_mo_ta` bỏ (chú giải màu đã nói cùng ý; khung "CLB nào thiếu chỗ" giữ 0 điều khiển); ba dòng chữ do JS điền số liệu/lỗi (`#ct1KnGhiChu`, `#ct1BuocMoTa`, `#ct1ThieuGhiChu`) dùng lớp riêng `ct1-ghi-chu`; dòng liên kết Tiêu chí bỏ lớp `hint-text`. `index.html` về đúng 25.
- `tests/test_giao_dien_ux6_l2.py` (quản trị, giáo viên): bảng ẩn của CT1 đứng trước bảng kết quả chính nên `#view-results table` đầu tiên không có kích thước → chuyển khối `#ct1Khung` xuống CUỐI thẻ Kết quả (khi mở, phần còn lại vẫn bị ẩn bởi `.ct1-dang-mo`, nên hiển thị không đổi).
- `tests/test_mt1_api.py::test_ma_loi_mt_co_vi_va_en`: ca kiểm vị trí khối mã lỗi `mt_` bỏ qua thêm tiền tố `ct1_` (giống sửa đã làm ở `tests/test_mt1_uoc_tinh.py`).
- Gộp với commit song song `f6abcd4` (cùng sửa nhãn nhật ký, tiền tố `ct1_`, test UX6-L2 nhắm `#kqBang`, chờ 90 s cho bộ 800HS trong `tests/test_giao_dien_ct1.py`); bỏ hai khoá `nkhd_` bị thêm trùng ở cả vi và en (JS ghi đè âm thầm).
- `tests/test_giao_dien_sua_loi_p1.py::test_bam_dup_luu_diem_chi_gui_mot_lan` đỏ chập chờn trên CI (run 46107115207; không liên quan CT1, CT1 không đổi `js/06_cham_diem.js`): test chờ cố định 800 ms rồi đòi nút đã mở lại. Nay chờ tới khi nút mở lại (≤ 10 s) rồi mới đếm số lần gửi; vẫn bắt lỗi gửi hai lần và lỗi nút không mở lại.
- Không đổi `.py` sản phẩm, schema, CSV hay thuật toán. Bộ đầy đủ chạy cục bộ trước khi sửa: 6 đỏ / 8074 xanh; sau sửa: các tệp liên quan + CT1 351 xanh, `kiem_nhanh` 7/7.

## 2026-11-28 — CT1-FIX4 (lối vào: nút riêng "Gợi ý chỉ tiêu")

- Truong yêu cầu một nút riêng ở góc phải thay cho mục trong menu. `#btnCt1Mo` (giữ id) nay là nút PHỤ (`btn-secondary btn-goi-y`: viền đậm, chữ đậm, biểu tượng bóng đèn; KHÔNG phải nút vàng) "Gợi ý thay đổi chỉ tiêu" ở góc phải thanh công cụ thẻ Kết quả, ngay cạnh nút vàng "Tải bảng này (Excel)"; chỉ quản trị (`data-quyen`); `title` "Gợi ý và thay đổi chỉ tiêu CLB: nên tăng hay giảm chỗ ở đâu". Đã gỡ khỏi menu "Báo cáo và phiếu in".
- Luật thiết kế: ngân sách Hick của `#view-results` (quản trị) 9 → 10 điều khiển, vẫn trong mức ≤ 10 của UX5A; `#ux1bPanel` không đổi; vẫn đúng MỘT nút vàng. Test UX5A l2–l4 không phải sửa.
- Test: `test_loi_vao_la_mot_nut_phu_o_goc_phai_chi_quan_tri` (thay test cũ về menu). Nhãn `ct1_menu` đổi vi + en, thêm `ct1_menu_goi_y`.

## 2026-11-28 — CT1-FIX (sửa các phát hiện của soát mã CT1; vẫn chỉ đọc)

- Phát hiện 1: dữ liệu NHIỀU buổi (`SO_NHAP_DQT_800HS_HOP_LE`: 2836 lượt, 800 học sinh) không còn gọi lượt là "học sinh". `get_xem_xet_chi_tieu` thêm `so_buoi`; khi > 1, giao diện dùng các khoá `ct1_*_luot` (13 chuỗi vi + en, `ct1T()` trong `js/20_xem_xet_chi_tieu.js`) và thêm một câu giải thích `ct1_luot_ghi_chu`. Một buổi: chữ và số y như trước.
- Phát hiện 2: `o_chua_co` chỉ tính lượt CÓ nguyện vọng (`len(o_chua_co) == truoc.chua_co`, trước đây 2280 ≠ 1916); chỉ vẽ tối đa 300 ô, phần còn lại ghi bằng chữ (`ct1_b_o_con_lai`).
- Phát hiện 3, phương án (b): khi số "kém hơn" LỚN HƠN số "tốt hơn", dưới dòng tổng kết có một dòng chữ cảnh báo (`#ct1KemNhieuHon`, kiểu `.ct1-luu-y`, không phải nút; Hick và Von Restorff không đổi). Luật đề xuất không đổi.
- Phát hiện 4: chữ "Hiện tại" trên dải xám đổi sang `#111418` (tương phản 5,9:1, trước 3,2:1); `--chart-khong-nhan` không đổi.
- Phát hiện 5: thêm test `test_nguong_chua_dap_khong_bi_buoc_can_bang_che`; đột biến `chua_dap >= 1` → `>= 99` giờ làm test đỏ.
- Tests: `tests/test_ct1_nhieu_buoi.py` (mới, 3), thêm 2 ca Chromium trong `tests/test_giao_dien_ct1.py`, 1 ca trong `tests/test_ct1_khuyen_nghi.py`. Không đổi `chi_tieu_ct1.py`, không đổi schema, CSV hay thuật toán (bất biến 1 giữ: CT1 chỉ đọc).

## 2026-11-28 — CT1 (Xem xét chỉ tiêu: màn chỉ đọc, đề xuất chỉ tiêu kỳ sau giữ nguyên tổng chỗ)

- Mục mới CT1 (Truong yêu cầu 28/11/2026). Chỉ ĐỌC: không ghi `match_results` / `run_history` / chỉ tiêu, không sao lưu, không đổi schema hay hợp đồng CSV, không thư viện mới; chỉ dùng bộ số bốc thăm ĐÃ KHOÁ (bất biến 1–5 không bị chạm).
- `chi_tieu_ct1.py` (mới, thuần hàm): `chi_so_clb_ct1`, `khuyen_nghi_chi_tieu` (mục tiêu = round(T·nv1/N), chỉ tăng khi có người "muốn vào mà chưa được", kẹp ±20 % và tối thiểu 8 chỗ nhưng không vượt chỗ hiện tại, không bớt dưới chỗ giữ dự trữ, cân ±1 để Σ chỗ giữ nguyên, theo từng buổi), `ghep_buoc_chuyen`, `kiem_buoc_tu_chon`, `hang_ket_qua`, `thong_ke_ket_qua`.
- `api_chi_tieu.py` (mới, `ChiTieuMixin` trong `api.py`): `get_xem_xet_chi_tieu(buoc_tu_chon=None)`, `export_xem_xet_chi_tieu_csv`, `export_de_xuat_chi_tieu_csv`; giải lại từng bước bằng `_giai_trong_bo_nho(..., sao_luu=False, sua_clb=...)`; danh sách em đổi chỗ dựng bằng `tieu_chi.so_sanh_lan_chay` (cùng định nghĩa GT2). Chỉ quản trị (`phan_quyen.py`). Mã lỗi mới `ct1_*` (`i18n_errors.py`, `i18n_loi.js`).
- Giao diện: một mục "Xem xét chỉ tiêu CLB" trong menu "Báo cáo và phiếu in" của thẻ Kết quả (quản trị); khung `#ct1Khung` (`index.html`, `js/20_xem_xet_chi_tieu.js`, `style.css`, 102 khoá `ct1_*` vi + en). Luật Hick + Von Restorff cho từng khung; không có nút "Áp dụng", không có PDF. Chạy được ở 390 px.
- Số trên `SO_NHAP_TEST.xlsx` (seed khoá 42, DỮ LIỆU MÔ PHỎNG): bốn bước Bóng rổ→Bóng đá 4, Âm nhạc→Tiếng Anh 3, Tình nguyện→Tin học 2, Văn học→Mỹ thuật 2; NV1 64→67→69→73→74; chưa có CLB 12→11→11→10→8; 15 em tốt hơn / 0 kém hơn.
- Tests mới: `tests/test_ct1_khuyen_nghi.py` (29), `tests/test_ct1_api.py` (22), `tests/test_ct1_ca_kiem_tay.py` (ba ca kiểm tay × 5 seed), `tests/test_giao_dien_ct1.py` (13, Chromium). Sửa có chủ đích: `tests/test_gt3_phan_quyen.py` (danh sách hàm `get_*` chỉ quản trị), `tests/test_mt1_uoc_tinh.py` (khối khoá cuối), `tests/_ux5a_chung.py` (tham số tuỳ chọn `so_nhap`, `rules`, `rong`).
- Lỗi đã biết (mục riêng, KHÔNG sửa ở CT1): `fa_daa.goi_y_chi_tieu` không giữ tổng chỗ (đề xuất 566–653 chỗ cho 800 học sinh) nên CT1 không dùng hàm này.
- Lệch nhỏ so với kế hoạch: nhiều hơn 6 bước thì hiện 5 bước + "Xem thêm bước" (giữ khung ≤ 7 điều khiển); khi hoà, bên nhận chỗ ghép theo "chưa đáp ứng trên chỗ" rồi mới đến mã CLB; liên kết "Tiêu chí" dùng `ux1aMoNangCao()` (GT2 nay ở Quản lý › Cách xếp).

## 2026-11-27 — VG3 vòng CI 1 (sửa test đỏ sau L1–L3)

- `docs/ke_hoach/CLAUDE_CHI_TIET.md`: số tệp `test_*.py` 451 → 452 (thêm `test_giao_dien_vg3.py`).
- Hai test cũ đỏ sẵn trên đầu VG1, sửa phía test (ý nghĩa giữ nguyên): `tests/test_giao_dien_dk3_cong.py::test_10` (lùi giai đoạn cần `xac_nhan=True`, VG1-L3) và `tests/test_giao_dien_dkl_giao_vien.py::test_3` (tắt `bat_buoc_tu_do` để duyệt CLB duy nhất, VG1-L4).
- `style.css`: viền focus của nút tab lùi vào trong (thanh tab cuộn ngang cắt viền ngoài).
- Soát giao diện (`soat-ma`, tầng 3): bảng cuộn ngang ≤ 720 px có thể cắt viền focus ở mép bảng (nhỏ, để Truong cân nhắc).

## 2026-11-27 — VG3 (dọn giao diện cổng đăng ký; chỉ trình bày)

- Không đụng `api*.py`, `i18n_errors.py`, payload `dk_*`, giao diện chính: mọi CSS mới nằm cuối `style.css` và chỉ nhắm `.dk-*`.
- Quản trị: thanh trên bỏ chip «Giai đoạn n/6 · …» (chỉ ở màn quản trị; trang đầu, giáo viên, học sinh giữ chip); nhãn «Quản trị · …» là nhãn vai trò nhạt; thanh sáu bước gọn (số trong vòng tròn nhỏ ngay trước tên, bước xong nhạt, bước hiện tại nổi; ≤ 640 px một hàng, chỉ bước hiện tại hiện tên); thanh tab một hàng, cuộn ngang trong thanh; header điện thoại hai hàng.
- Trang đầu: logo thật (`logo.png`) thay chữ «RB»; thẻ vai trò có «Vào →», chip đúng cỡ, hết khoảng trống giữa thẻ.
- Bảng `.dk-bang`: dòng gọn, cột thao tác sát phải (tiêu đề ẩn «Thao tác» cho trình đọc màn hình), ≤ 720 px bảng cuộn ngang trong thẻ (không cuộn cả trang); form «Thêm phòng» một hàng; Duyệt CLB: ô «Chỉ tiêu» rộng 7rem, CLB Tự do hiện «Không giới hạn», trạng thái là chip.
- Màn Xuất: bỏ dòng trống, thứ bậc chữ đúng. Học sinh: nút ↑ ↓ ✕ lớn hơn, bộ đếm là chip, nhãn NV cùng phông chữ thân, bỏ hộp «Đã đặt sẵn…» khi không có CLB nào để đặt huy chương, bảng xem lại cột «Buổi» hẹp + bài kiểm tra là chip. Giáo viên: ô «Phòng» hiện «Chọn phòng…» khi chưa có phòng trống.
- Tệp: `style.css`, `js/dang_ky_nen.js`, `js/dang_ky_quan_tri.js`, `js/dang_ky_quan_tri_2.js`, `js/dang_ky_gv_hs.js`. Test mới: `tests/test_giao_dien_vg3.py` (5). Sửa 1 dòng `tests/test_giao_dien_dk8_l1.py` (màn quản trị không còn chip giai đoạn ở thanh trên).

## 2026-11-27 — VG1 vòng CI 2 + lỗi 7 (tab giáo viên)

- 2 test giao diện cũ cập nhật theo thiết kế mới: `tests/test_giao_dien_dk3_cong.py::test_10_...` (lùi qua giai đoạn học sinh có nguyện vọng cần `xac_nhan=True`), `tests/test_giao_dien_dkl_giao_vien.py::test_3_...` (dữ liệu thử không có CLB Tự do nên tắt ràng buộc trước khi duyệt).
- Lỗi 7 («Đặng Văn Nam 4»): NGUYÊN NHÂN CHƯA XÁC NHẬN (chưa có ảnh). Giả thuyết dựa trên `docs/phien/VG1_KIEM_TRA_TOAN_DIEN.md` #8: thẻ «Giáo viên (N)» ở tab Danh sách gấp sẵn nên sau khi nạp Excel chỉ thấy tiêu đề kèm số đếm. `js/dang_ky_quan_tri.js`: danh sách giáo viên ≤ 50 người MỞ SẴN. Test hồi quy `tests/test_giao_dien_vg1.py::test_l7_tab_danh_sach_thay_ngay_ten_giao_vien`. Nếu Truong gửi ảnh cho thấy khác thì mở lại.

## 2026-11-27 — VG2 (vá gấp 2: tài khoản, toàn vẹn dữ liệu, giao diện, đơn giản hoá; từ kiểm tra theo vai)

- `api_dang_ky.py`: khoá đăng nhập QUẢN TRỊ leo thang 1→2→4→5 phút (`dn_bac:quan_tri`), đăng nhập đúng xoá bậc; dọn token hết hạn khi đăng nhập; `dk_gv_xoa` (chặn `dk_gv_con_clb`), trần `TOI_DA_GV=300` (`dk_gv_qua_nhieu`); PIN dễ đoán bị từ chối (`dk_pin_de_doan`) và `_pin_moi` không sinh; mã trường ≥ 4 khi khởi tạo; phòng / CLB trùng tên sau chuẩn hoá bị chặn; `dk_phong_xoa` chặn khi còn CLB nào trỏ tới (kể cả đã từ chối); `dk_hs_luu` kiểm dạng (`dk_nv_sai_dang`) + cảnh báo `dk_mat_diem`; `dk_hs_nguyen_vong` không nổ khi em đã bị xoá; lỗi `dk_sai_giai_doan` dùng tên giai đoạn tiếng Việt.
- Giao diện (`js/dang_ky_*.js`, `style.css`): danh sách GV / HS mở sẵn (≤ 60 dòng), nút «Xoá» giáo viên, nhãn «Đặt lại PIN — tên», xác nhận cho «Đóng ngay» và «Xoá» CLB, bảng cuộn ngang trong khung (`.dk-cuon-ngang`), lỗi cũ biến mất ở lần lưu kế, `maxlength=80` tên CLB, tiêu đề `h1`, gợi ý màn thiết lập lần đầu, bỏ chữ «hạt giống»; học sinh chỉ đi qua màn huy chương / bài thi khi có CLB tương ứng (payload `dk_hs_luu` không đổi).
- Tests mới: `tests/test_vg2_repro.py` (16), `tests/test_giao_dien_vg2.py` (6). Tests cũ đổi cho khớp hành vi mới có chủ đích (mã trường ≥ 4, PIN không dễ đoán, danh sách mở sẵn, hộp xác nhận).
- Phiên gỡ lỗi CI (VG2): 5 test đỏ trên CI — `test_giao_dien_dk3_cong.py::test_10` (lùi giai đoạn qua nguyện vọng đã gửi cần `xac_nhan=True`, VG1-L3), `test_giao_dien_dkl_giao_vien.py::test_3` (buổi T2 cần CLB Tự do được duyệt trước, VG1-L4), `test_van_phong_tu_nhien.py` (bỏ chữ HOA nhấn mạnh trong `dk_can_xac_nhan_pin` và hộp xác nhận JS), `test_a13_12_tai_lieu.py` (bản đồ mã: 453 tệp test). Lỗi tìm thêm khi soát: «← Quay lại» ở màn xem lại của học sinh về màn bài thi bị bỏ qua rồi «Tiếp» nhảy về buổi 1 (`js/dang_ky_gv_hs.js`, test thêm trong `test_giao_dien_vg2.py`); `<h1>` đầu trang chỉ cho quản trị (GV/HS bị hai `<h1>`); dọn phiên duyệt `list(ds.items())` (luồng đọc pop cùng lúc → RuntimeError).
- Chưa làm trong VG2: bảng khoá cho mã lạ (#21) và khoá form đăng nhập học sinh khi «Chưa mở» (#27).

## 2026-11-27 — VG2-L1 (một phần: đăng nhập nhận tên/mã không dấu, khác font, khác hoa/thường)

- `api_dang_ky.py`: hàm mới `_chuan_khong_dau` (NFKD, bỏ dấu tiếng Việt kể cả đ→d, bỏ ký tự ẩn Cf, chữ toàn khổ → thường, gộp khoảng trắng, casefold), `_chuan_pin` (NFKC: số toàn khổ «１２３４» thành ASCII; số Ả Rập vẫn `dk_pin_sai_dang` như VG1-L1), `_ung_vien`. `dk_dang_nhap` giáo viên/học sinh: khớp ĐÚNG dấu trước (`_chuan_ten`), không có mới khớp không dấu; nhiều người trùng tên không dấu thì PIN quyết định (đúng một người khớp PIN mới vào; hai người cùng PIN thì từ chối). `_dk_khoa_dn` dùng khoá không dấu: đổi dấu/font không né được bộ đếm khoá (hai người trùng tên không dấu dùng chung một bộ đếm). Mật khẩu quản trị không đổi.
- Không đụng thuật toán xếp (bất biến 1 không liên quan). Khoá đếm sai đang tồn tại theo định dạng cũ (tên có dấu) bị bỏ qua sau khi cập nhật (tối đa 5 phút).
- Soát (`soat-ma`, đã tái hiện): `_dk_khoa_dn` ghép cả `ten` vào khoá đếm của quản trị, gọi API với `ten` khác nhau mỗi lần thì đoán mật khẩu quản trị không bao giờ bị khoá (lỗi có từ trước). Nay quản trị dùng một bộ đếm duy nhất.
- Test: `tests/test_vg2_dang_nhap_khong_dau.py` (19).

## 2026-11-27 — VG1 vòng CI 1 (sửa 3 test đỏ trên CI sau L1–L4)

- `i18n_errors.py` `dk_can_xac_nhan_pin`: bỏ chữ viết HOA nhấn mạnh (quy tắc `test_van_phong_tu_nhien`); `i18n_loi.js` sinh lại.
- `docs/ke_hoach/CLAUDE_CHI_TIET.md`: số tệp `test_*.py` 447 → 451 (`test_a13_12_tai_lieu`).
- `tests/test_giao_dien_dk4_mo_khoa.py`: PIN sai «xxxx» đổi thành PIN sai ĐÚNG DẠNG 4 chữ số (như L1; ý nghĩa test giữ nguyên).

## 2026-11-27 — VG1-L4 (vá gấp: ràng buộc CLB Tự do chặn sớm + công tắc, lỗi 4–5)

- `api_dang_ky.py`: cài đặt `bat_buoc_tu_do` (mặc định BẬT = hành vi cũ, bất biến 1). Khi BẬT: (a) `dk_chuyen_giai_doan` chặn vào «duyet» (và mọi cú nhảy đi ngang nó) nếu một buổi có CLB chờ duyệt/đã duyệt mà không có CLB Tự do (`dk_thieu_clb_tu_do`); (b) `dk_clb_duyet` từ chối, `dk_clb_xoa` (quản trị), `dk_clb_sua_sau_mo` (xoá / đổi buổi) không gỡ được CLB Tự do cuối của buổi còn CLB khác; (d) hết hạn tự đóng GV → Duyệt thì `dk_clb_duyet(..., "duyet")` CLB không Tự do bị từ chối khi buổi chưa có CLB Tự do sống. Kiểm cũ ở `_dk_kiem_dieu_kien_mo_hs` giữ làm lưới an toàn. Khi TẮT: các kiểm trên và cảnh báo `dk_khong_co_tu_do` bị bỏ qua.
- `dk_cai_dat_doi(..., bat_buoc_tu_do=None, xac_nhan_rui_ro=False)`: chỉ tới giai đoạn Duyệt; tắt cần `xac_nhan_rui_ro=True` (`dk_can_xac_nhan_rui_ro`); bật lại chạy lại kiểm (a); lựa chọn ghi nhật ký (`bat_buoc_tu_do`). `dk_cai_dat_doc` trả thêm `bat_buoc_tu_do`, `buoi_thieu_tu_do`.
- Giao diện (`js/dang_ky_quan_tri.js`, `js/dang_ky_quan_tri_2.js`): (c) nút vàng «Đóng đăng ký giáo viên» và «Đóng ngay» bị KHOÁ (`disabled` + `aria-disabled`) khi còn buổi thiếu CLB Tự do, dòng đỏ nêu buổi và hai lối thoát; màn Duyệt có cùng dòng đỏ; ô chọn «Không bắt buộc có CLB Tự do» ở Cài đặt với hộp xác nhận rủi ro; màn Duyệt và Xuất nhắc một dòng khi đang TẮT. Chữ rủi ro để trong JS cổng (không dùng khoá `i18n.js` vì quy tắc chữ cấm «em» chỉ áp cho i18n).
- KIỂM TRƯỚC (kết quả): bộ xếp FA (`fa_daa.kiem_truoc_fa`) có lỗi CHẶN `fa_thieu_clb_tu_do` khi một buổi không có CLB Tự do, nên Sổ nhập thiếu CLB Tự do vẫn xuất được nhưng LẦN XẾP bị chặn. Sửa thuật toán nằm ngoài phạm vi: KHÔNG sửa; ghi «Needs Truong» ở branch file; màn Duyệt/Xuất nhắc điều này khi công tắc TẮT.
- Checker L4 #1: `dk_clb_sua_sau_mo` đổi buổi của CLB không Tự do sang buổi chưa có CLB Tự do sống bị chặn (`dk_thieu_clb_tu_do`) khi BẬT; test `test_b_doi_buoi_clb_khong_tu_do_sang_buoi_chua_co_tu_do_bi_chan`.
- `tests/test_dk3_api.py` (2 test cũ cập nhật theo thiết kế chặn sớm, ý nghĩa giữ nguyên): `test_mo_cho_hoc_sinh_can_clb_tu_do_moi_buoi_d2` nay mong `dk_thieu_clb_tu_do` ngay khi đi ngang «duyet» rồi kiểm tiếp `dk_con_clb_cho_duyet`; `test_toi_da_5_bai_thi_moi_buoi_d44` tạo CLB Tự do trước khi duyệt CLB khác.
- Test: `tests/test_vg1_tu_do.py` (4), `tests/test_va_gap_tai_hien.py` (2 test CLB Tự do xanh), `tests/test_giao_dien_vg1.py` (+3: nút đóng khoá kể cả bàn phím, mở lại khi đủ, tắt cần xác nhận, huỷ hộp thì vẫn bật).

## 2026-11-27 — VG1-L3 (vá gấp: lùi giai đoạn nhiều bước, không để nguyện vọng mồ côi, lỗi 6)

- `api_dang_ky.py` `dk_chuyen_giai_doan(token, giai_doan, xac_nhan=False)`: lùi được BẤT KỲ số bước; lùi khỏi giai đoạn học sinh về trước nó mà đã có nguyện vọng thì cần `xac_nhan=True` (không thì `dk_lui_co_nguyen_vong`, n); lùi xoá hạn chót của giai đoạn đích và các giai đoạn sau (hạn đã qua không tự đóng lại ngay). Nhảy tới phải qua cổng của MỌI ranh giới đi ngang (trước đây nhảy thẳng tới «nhap_diem»/«xuat» bỏ qua cổng mở cho học sinh). Không xoá dữ liệu.
- `dk_clb_duyet(..., xac_nhan=False)`: từ chối CLB đã có học sinh chọn cần `xac_nhan` (`dk_clb_co_nguyen_vong`, n); khi xác nhận chỉ gỡ nguyện vọng của CLB đó, `hang` đánh lại liền nhau theo (học sinh, buổi), `nop_luc` giữ, nhật ký ghi số lượng.
- Từ báo cáo kiểm tra toàn diện (#3): `dk_hs_luu` từ chối phiên của học sinh không còn trong danh sách; nạp «thay» danh sách huỷ mọi phiên học sinh cũ.
- `js/dang_ky_quan_tri.js` + `js/dang_ky_quan_tri_2.js` (`QT2.luiVe`): thẻ «Lùi giai đoạn» có ô chọn giai đoạn đích + nút «Lùi», hộp xác nhận nêu số học sinh. `tests/test_giao_dien_dk8_l2.py` dòng kiểm nút cũ đổi theo.
- Test: `tests/test_va_gap_tai_hien.py` (test lùi viết lại + 3 test mới), `tests/test_giao_dien_vg1.py` (2).

## 2026-11-27 — VG1-L2 (vá gấp: xuất phiếu PIN ra Excel, lỗi 3)

- `api_dang_ky_excel.py`: `dk_pin_xuat_excel(token, pham_vi, lop=None, xac_nhan=False)`. PIN chỉ lưu băm nên «xuất» = đặt PIN MỚI cho từng người rồi ghi .xlsx (trang «Học sinh»: Mã HS | Họ tên | Lớp | PIN; «Giáo viên»: Họ tên | PIN). Chỉ quản trị; thiếu `xac_nhan=True` → `dk_can_xac_nhan_pin` (n) và không đổi gì; xoá bộ đếm khoá của người được đặt lại; nhật ký chỉ ghi số người. Mã lỗi mới (cuối `i18n_errors.py`, đã sinh lại `i18n_loi.js`): `dk_pham_vi_la`, `dk_can_xac_nhan_pin`, và sẵn cho L3–L4: `dk_lui_co_nguyen_vong`, `dk_clb_co_nguyen_vong`, `dk_can_xac_nhan_rui_ro`.
- `js/dang_ky_quan_tri_2.js`: khối «Phiếu PIN» ở Cài đặt (`QT2.phieuPinXuat`: chọn phạm vi, lọc lớp, hộp xác nhận nêu số người bị đặt lại PIN, tải tệp).
- Từ báo cáo kiểm tra toàn diện (#2): đặt lại PIN (từng người hoặc xuất phiếu) huỷ phiên đang mở của người đó (`_dk_huy_phien`). Lỗi «số giáo viên» ở thẻ vai trò (test thứ 8): `so_gv` chỉ đếm giáo viên tự đăng ký hoặc đã có CLB (mặc định an toàn, ghi ở branch file).
- Test: `tests/test_va_gap_tai_hien.py` (test cũ «nạp lại danh sách» viết lại thành 4 test xuất PIN), `tests/test_giao_dien_vg1.py` (2, tệp Chromium dùng chung VG1).

## 2026-11-27 — VG1-L1 (vá gấp cổng đăng ký: đăng nhập chuẩn hoá tên/mã/PIN, lỗi 1–2)

- `api_dang_ky.py`: `_chuan_ten` (NFC + gộp khoảng trắng + casefold) dùng cho `dk_dang_nhap` (tên giáo viên, mã học sinh), khoá đếm sai `_dk_khoa_dn`, kiểm trùng tên giáo viên (`_dk_gv_trung`) và trùng mã học sinh khi nạp danh sách (`dk_hs_nap_danh_sach`: mã trùng sau chuẩn hoá = trùng, em đã có thì giữ cách viết mã đã lưu). PIN được cắt khoảng trắng; PIN không đúng 4 chữ số ASCII bị từ chối bằng `dk_pin_sai_dang` TRƯỚC khi băm và KHÔNG tính một lần sai (chống khoá hộ tài khoản người khác). Tên/mã lưu và xuất giữ nguyên cách viết gốc (bất biến 7).
- Test: `tests/test_vg1_cong_dang_nhap.py` (4); 3 test lỗi 1–2 trong `tests/test_va_gap_tai_hien.py` xanh; `tests/test_dk4_l0b_khoa_dang_nhap.py` đổi PIN sai «xxxx» thành PIN sai ĐÚNG DẠNG (`_sai()`), ý nghĩa giữ nguyên.

## 2026-11-27 — UX6 (giao diện gọn, trông có người thiết kế; ngoài sổ 33 mục, như UX1–UX5)

- Chỉ giao diện: `index.html`, `i18n.js`, `style.css`, `js/00_nen.js`, `js/02_van_hanh.js`, `js/05_quan_ly.js`, `js/06_cham_diem.js`, `js/075_workspace.js`, `js/dang_ky_nen.js`. Không đổi `*.py` ngoài `tests/`, không đổi lược đồ, tệp CSV, thuật toán (bất biến 1–5, 7–8 không bị đụng).
- **L1 bớt chữ:** phần tử `hint-text` / `view-desc` / `hint` trong `index.html` từ 78 xuống 25 (quy tắc a/b/c trong `docs/phien/UX6_GIAO_THUC.md` §0); 32 khoá i18n bị xoá ở cả vi và en; 16 khoá chuyển sau nút «?» (`<details class="ux6-hoi">`). Thanh «Việc tiếp theo» một câu ngắn + một nút không lặp số («32 học sinh chưa có CLB» · [Xử lý]); `.main` rộng như nhau ở mọi thẻ nên nút không nhảy chỗ.
- **L2 màn hình đổi theo trạng thái:** Xếp CLB sau khi có sổ thì một dòng tóm tắt + «Đổi sổ» thay ô thả tệp (`ux6VeTomSo`); bước «Xem cảnh báo» gọn một dòng khi không có mục chặn, có «Xem lại» (`ux6GonBuocCanhBao`); thanh trạng thái có «x/y đã có CLB», thanh tiến độ, nút «n chưa có CLB» (cùng hành động với thanh Việc tiếp theo). Kết quả: bảng không còn nằm trong khung, một thanh công cụ phía trên bảng (`#kqThanhCongCu`).
- **L3 chi tiết nhất quán:** logo ảnh (`logo.png`, đã nằm trong gói PyInstaller) thay chữ «RB»; ký tự «▾» và «⋯» thay bằng biểu tượng SVG (ảnh nền / mặt nạ CSS) kèm `aria-label` và `title` (khoá mới `data-i18n-title`); nút phân đoạn của Kết quả cùng cỡ chữ và màu nhấn với các nút tab khác; mono chỉ cho mã máy; tiêu đề cột kiểu câu; bảng CLB: mã dưới tên, nút xoá là biểu tượng (hiện khi rê chuột hoặc có tiêu điểm, 44 px, vẫn hai bước xác nhận); biểu mẫu thiết lập lần đầu của cổng đăng ký có ví dụ, hai khối cùng hàng, nút không rộng hết thẻ.
- Test mới: `tests/test_giao_dien_ux6_l1.py` (51), `tests/test_giao_dien_ux6_l2.py` (7), `tests/test_giao_dien_ux6_l3.py` (7).
- Test có assert CHỮ đã đổi (không làm yếu test hành vi): `test_ws_nhan.py` (bảng khoá đã bỏ, mẫu 20 chuỗi), `test_gt4_cau_giai_trinh.py`, `test_ws_luat_giao_dien.py`, `test_giao_dien_xoa_du_lieu.py`, `test_giao_dien_ux5a_l2.py`, `test_giao_dien_ux5a_l3.py`, `test_giao_dien_ux4_l2.py`, `test_giao_dien_ux5b_l3.py`, `test_giao_dien_ux5b_l4.py`, `test_giao_dien_ux1_ket_qua.py`, `test_giao_dien_ux1_tiep_theo.py`, `test_giao_dien_dk3_cong.py` (test 13: mũi tên là ảnh nền), `test_giao_dien_fa_quan_ly.py` (bỏ cột «Mã CLB»), `test_giao_dien_xp1_xuat_pdf.py`, `test_ux1i_i2_xp1_trong_menu.py`. 67 tệp test chờ `#dropZone` ở trạng thái `attached` (ô thả ẩn khi đã có sổ).
- Quyết định: nút ba chấm dùng `title` + `aria-label`; dấu «…» cuối nhãn nút mở hộp thoại giữ nguyên (quy ước, không phải biểu tượng); không chuyển tài liệu (L4 bỏ, Truong 2026-11-27); logo dùng `logo.png` vì `kiosk.spec` chỉ gói `logo.png` (không sửa `kiosk.spec` ngoài phạm vi).

## 2026-11-26 — DN-NL vòng 2 (VÁ KHẨN: làm việc nhầm workspace trống sau khi đăng nhập)

- Nguyên nhân gốc của ảnh Truong gửi («quanly (Quản trị)» + «Chưa có dữ liệu» + «Cần đăng nhập»): có NHIỀU workspace thì `main.khoi_dong_workspace` mở tạm workspace SỬA GẦN NHẤT (`da_chon=False`) và trông vào giao diện hiện màn chọn. Nhưng `get_workspace_state` thuộc mức giáo viên nên bị từ chối khi chưa đăng nhập → màn chọn KHÔNG BAO GIỜ hiện, tên workspace không hiện → người dùng đăng nhập (tài khoản đi theo từng CSDL) và làm việc trong workspace sai, ví dụ bản nhân bản đã «Làm lại từ đầu». Tái hiện trên mã cũ (21cfdd4): khớp ảnh từng chi tiết.
- Sửa chính đã có ở DN-NL (48f0c9b: hỏi lại `wsTaiTrangThai()` sau khi đăng nhập). Vòng này: `js/075_workspace.js` không tự bật màn chọn (không đóng được) cho GIÁO VIÊN, vì `open_workspace` là việc của quản trị; nếu bật, giáo viên bị khoá cứng.
- Test mới (`tests/test_giao_dien_gt3_dang_nhap.py`): `test_nhieu_workspace_dang_nhap_xong_hien_man_chon_khong_lam_viec_nham_workspace_trong` (đỏ trên mã cũ: màn chọn không hiện), `test_nhieu_workspace_giao_vien_khong_bi_khoa_trong_man_chon` (đỏ khi bỏ điều kiện giáo viên). Chỉ giao diện; không đổi phân quyền, backend, thuật toán, schema, CSV.
- Còn mở (cần Truong quyết): workspace sửa gần nhất có tài khoản mà người dùng không biết mật khẩu thì vẫn không tới được màn chọn (có từ trước). Muốn sửa phải cho `get_workspace_state` / `list_workspaces` / `open_workspace` chạy trước khi đăng nhập khi `da_chon=False`, tức là thay đổi phân quyền.

## 2026-11-26 — DN-NL (đăng nhập xong không nạp lại thẻ đang mở; ngoài sổ, Truong báo lỗi kèm ảnh)

- Lỗi: có tài khoản mà chưa đăng nhập (mở máy, hoặc phiên hết 15 phút) thì mọi lời gọi lúc đó bị cổng phân quyền từ chối (`gt3_can_dang_nhap`). Sau khi đăng nhập, `taiLaiGiaoDien()` chỉ nạp lại thẻ Xếp CLB, nên thẻ đang mở (vd. Quản lý) giữ bản rỗng: ô chọn buổi 2/5 lựa chọn, ô lớp 1/7, ô CLB 0/13, bảng CLB 0/90 dòng cho tới khi bấm sang thẻ khác rồi quay lại. Trạng thái workspace (`get_workspace_state`: nhãn, tên, màn chọn) cũng không được hỏi lại; các thông báo đỏ «Cần đăng nhập» cũ nằm lại trên màn.
- `js/16_tai_khoan.js` `taiLaiGiaoDien`: chạy SAU `capNhat()` (đã biết vai), nạp lại thẻ Xếp CLB + thẻ đang mở (qua `TAB_LOADERS`, bỏ qua thẻ vai đó không được xem), gọi `wsTaiTrangThai()`, gỡ thông báo có mã `gt3_can_dang_nhap`.
- `js/075_workspace.js`: tách lời hỏi `get_workspace_state` của `initWorkspace` thành `wsTaiTrangThai()` (hành vi khởi động không đổi).
- `js/00_nen.js` `showToast`: thông báo lỗi mang `data-ma` (mã lỗi) để gỡ có chọn lọc.
- Test mới: `tests/test_giao_dien_gt3_dang_nhap.py::test_dang_nhap_xong_nap_lai_the_dang_mo_workspace_va_bo_thong_bao_cu` (đỏ trước khi sửa). Chỉ giao diện; không đổi backend, phân quyền, thuật toán, schema, CSV.

## 2026-11-26 — UX2-VB (vùng bấm UX2 ghi đè ::after riêng của nút; ngoài sổ, Truong yêu cầu trực tiếp)

- Nguyên nhân chung: khối UX2-L3 `:where(button, .btn, [role="button"])` (độ ưu tiên 0) đặt `position: relative` cho nút và `::after` tuyệt đối ở tâm 50 %/50 %, `max(100%, 44px)`, `translate(-50%, -50%)`. Quy tắc riêng chỉ ghi đè MỘT phần thuộc tính nên phần còn lại của UX2 vẫn áp dụng.
- `style.css`: (1) thẻ vai trò cổng `.dk-cua-nut` — đã sửa ở 21cfdd4 (`position: static`, đặt lại top/left/width/height/transform), giữ nguyên; (2) dấu ✓/! DK8-L5 `.dk-app/.dk-dau .btn.is-xong::after, .is-loi::after`: thêm `left: auto; transform: none` → dấu về góc phải-trên (trước: giữa mép trên, lệch thêm −9 px khi giảm chuyển động); (3) mũi tên « ▾» của `#ux1aNangCao > summary`, `.club-them > summary` (summary.btn): `::after` về lại trong dòng chữ (static), vùng bấm 44 px chuyển sang `summary.btn::before` cùng hình học UX2 (test vùng bấm 44 px UX2 vẫn đạt).
- Test mới trong `tests/test_giao_dien_dk3_cong.py`: `test_11_ca_the_vai_tro_bam_duoc_bang_toa_do` (1000/600/375 px × 3 vai trò × 3 điểm bấm), `test_12_dau_xong_loi_dk8_o_goc_phai_tren` (thường + giảm chuyển động), `test_13_mui_ten_summary_btn_nam_sau_chu`. Chỉ CSS + test; không đổi thuật toán, schema, CSV. Báo cáo: `docs/phien/claude__soat-vung-bam-ux2.md`.

## 2026-11-26 — DK9-L2: khối «Nạp từ Excel» ở thẻ Cài đặt của cổng quản trị

- `js/dang_ky_quan_tri_2.js`: `QT2.napExcel(c)` (chèn trong `QT2.caiDat`, dưới lưới thẻ): nút «Tải file mẫu», vùng thả + «Chọn tệp .xlsx», xem trước (bảng Hợp lệ / Mới / Đã có / Dòng lỗi mỗi trang; mỗi trang có dòng lỗi mở một bảng «Dòng · Lý do», tối đa 50 dòng hiện), MỘT nút vàng «Nạp» chỉ bật khi xem trước có ≥ 1 dòng hợp lệ, rồi phiếu PIN gộp học sinh và giáo viên (hiện một lần). Giai đoạn học sinh đã bắt đầu đăng ký: giao diện gửi `bo_hoc_sinh` nên trang «Học sinh» bị bỏ qua (như ô dán). `QT2.phieuPin`: nhãn đăng nhập theo từng phiếu (`x.vai`), không đổi hành vi cũ.
- `api_dang_ky_excel.py`: tham số tuỳ chọn `bo_hoc_sinh=False` (mặc định = như L1) cho `dk_excel_xem_truoc` / `dk_excel_nap`; kết quả xem trước có thêm `hs_bi_khoa`.
- `style.css` (khối cuối, chỉ `.dk-*`): `.dk-tha`, `.dk-excel-xem`, `.dk-excel-loi`. Giao diện chính không đổi.
- Soát mã (tầng 3): tên chứa `<img onerror>` hiện là chữ, không chạy (test `test_j`); tiêu đề bước 3 thành «Xem trước và kết quả».
- Chỉnh thiết kế (Truong: «make sure the design is nice»): bốn bước đánh số (Tải mẫu · Chọn tệp · Xem trước · Nạp), chip màu cho số mới / số lỗi, dòng gợi ý trước khi có kết quả; CSS `.dk-buoc*` (chỉ cổng).
- Sửa theo checker vòng 1: (1) sau «Nạp» kết quả và bảng dòng lỗi ở lại trên thẻ (`#dkExcelKq`); (2) bảng PIN ghi tên · mã · lớp (`QT2.phieuPin` nhận `x.nhan` tuỳ chọn) và có khoảng cách với nút; (3) `_dk_excel_hang` chỉ đọc 10 cột đầu (`TOI_DA_COT`) nên trang tính khai kích thước XFD1048576 bị từ chối tức thì. Test mới: 1 backend, 2 dòng kiểm thêm ở UI.
- Test mới: `tests/test_giao_dien_dk9_l2.py` (9, một fixture trang); `tests/test_dk9_nap_excel.py` thêm 2 (tổng 16). Không đổi schema, CSV, thuật toán; không sửa test cũ.

## 2026-11-26 — DK9-L1: nạp Excel cho cổng đăng ký (backend)

- Mới `api_dang_ky_excel.py` (`DangKyExcelMixin`, ghép vào `PipelineAPI` ở `api.py`, đăng ký công khai-tự-kiểm-quyền ở `phan_quyen.py` như mọi hàm `dk_*`): `dk_excel_mau` (tệp mẫu: ba trang chỉ có tiêu đề + trang «Hướng dẫn» bị bỏ qua), `dk_excel_xem_truoc` (chỉ đọc: đếm mới / đã có / dòng lỗi kèm số dòng và lý do), `dk_excel_nap` (đọc lại tệp, nạp dòng hợp lệ qua `dk_phong_luu`, `dk_gv_tao_hang_loat`, `dk_hs_nap_danh_sach` chế độ "them"; học sinh cũ giữ PIN; PIN chỉ trả một lần). Chỉ quản trị. Giới hạn: .xlsx, ≤ 5 MB, ≤ 5 000 dòng mỗi trang. Không đổi schema, CSV, thuật toán, giao diện.
- `i18n_errors.py`: mười lăm mã `dk_excel_*` ở CUỐI bảng (lỗi mức tệp + lý do từng dòng); `i18n_loi.js` sinh lại.
- Test mới: `tests/test_dk9_nap_excel.py` (14).

## 2026-11-26 — DK8-L6: chỉnh giao diện cổng sau khi soát màn hình (Truong yêu cầu)

- `js/dang_ky_nen.js`: thứ tự thẻ vai trò **Giáo viên → Học sinh → Quản trị** (Truong); dòng đếm luôn có (có thể trống) và chip dồn xuống đáy thẻ nên ba chip cùng một hàng; logo «RB» ở thanh trên. `js/dang_ky_quan_tri.js`: tab «Thêm» vẽ mũi tên bằng CSS (tên truy cập «Thêm»); «Danh sách» có trạng thái trống kèm nút đi tới nơi thêm (ẩn khi danh sách đã khoá). `js/dang_ky_quan_tri_2.js`: cảnh báo «Chưa đi tiếp được» thành khối đỏ nhạt có biểu tượng, `role="alert"`.
- `style.css` (khối DK8-L6, chỉ `.dk-*`): thẻ vai trò cao hơn, chữ to hơn; dòng đếm `.dk-dem` bỏ chữ mono cỡ nhỏ. Giao diện chính không đổi.
- Test cũ chỉ đổi chỉ số thẻ và tên tab: `tests/test_giao_dien_dk8_l1.py`, `_l2.py`, `_l4.py`. Không đổi backend, schema, CSV, thuật toán.

## 2026-11-26 — DK8-L5: phản hồi tích cực cho nút và ô nhập của cổng

- `js/dang_ky_nen.js`: `DK.phanHoi(nut, lam)` (DK.chay dùng nó nên mọi nút của cổng được hưởng): `.is-luu` lúc chạy, `.is-xong` (ok) / `.is-loi` (lỗi, ném lỗi) ~0,8 giây; chữ nút không đổi; vùng đọc màn hình `#dkPhanHoiLive`; nút vừa lưu mà màn được dựng lại thì dấu ✓ sang nút mới cùng id / cùng chữ duy nhất (MutationObserver ≤ 1,5 giây). Dấu hợp lệ CHỈ theo định dạng (`data-hl`): mã học sinh, PIN 4 chữ số, tên bắt buộc (tên giáo viên, tên CLB); KHÔNG ở nguyện vọng, huy chương, đáp án (bất biến 2).
- `js/dang_ky_gv_hs.js`: màn «Đã gửi» có đúng một dấu ✓ vẽ một lần (tái dùng `ux2Xong`), tiêu đề giữ chữ.
- `js/dang_ky_quan_tri_2.js`: hai chỗ trả `ok:true` giả khi lỗi nhập («Dán ít nhất một dòng trước.», «Hai lần nhập mật khẩu mới không giống nhau.») nay trả `ok:false` cùng nội dung thông báo, để không hiện ✓ cho thao tác lỗi.
- `style.css` (khối cuối, chỉ `.dk-*`): chuyển động ≤ 600 ms, tắt khi `prefers-reduced-motion` (dấu vẫn hiện), dấu là `::after` cỡ cố định ở góc nên không đổi chữ/cỡ/bố cục; chặn luật UX2 chung `.btn.is-xong` làm nút cổng đổi đệm. Giao diện chính không đổi.
- `js/dang_ky_quan_tri.js` (`DK.quanTri`): dựng xong nội dung rồi mới hiện cả màn một lần. Trước đó khung rỗng hiện trước nên `tests/test_giao_dien_dk3_cong.py::test_9` (đếm `ol.dk-gd li` ngay khi thấy tiêu đề) đỏ từ DK8-L2; test không sửa.
- `style.css`: sửa lỗi L1 CI đỏ (`test_giao_dien_dk8_l1.py::test_d`, thanh trên không dính khi trang dài): `#dkTop` dính và `body.dk-body { height: auto }` (luật chung `html, body {height:100%}` làm khối chứa chỉ cao bằng khung nhìn). Chỉ cổng. Test mới `test_q` chạy ở khổ thấp để trang thực sự cuộn.
- Test mới: `tests/test_giao_dien_dk8_l5.py` (19). Không đổi backend, schema, CSV, thuật toán.

## 2026-11-26 — CI xanh cho DK8 (vòng 1: sửa CI, không đổi tính năng)

- `du_lieu_test/chup_dk8.py`: tắt `wharton` RÕ RÀNG sau `PipelineAPI(...)` (như các script `du_lieu_test` khác) — sửa `test_F1_script_do_tat_wharton_ro_rang`.
- `docs/ke_hoach/CLAUDE_CHI_TIET.md`: số tệp `tests/test_*.py` 439 → 444 (thêm 5 tệp DK8-L1..L4) — sửa `test_ban_do_ma_so_tep_test_la_so_that` (cũng là nguyên nhân duy nhất của job Linux 6/6, xác nhận bằng log).
- Không thêm / không sửa test; không đổi backend, schema, CSV, thuật toán.

## 2026-11-26 — DK8-L4: khổ hẹp 390 px và focus (chỉ thêm test)

- `tests/test_giao_dien_dk8_l4.py` (2): không cuộn ngang ở trang đầu, đăng nhập, bốn thẻ quản trị, giáo viên (390 px); Tab đi qua ba thẻ vai trò, vòng focus hiện trên cả thẻ, Enter mở màn đăng nhập. Bảng khác biệt không còn dòng «còn khác». Không đổi mã sản phẩm.

## 2026-11-26 — DK8-L3: giáo viên và học sinh giống bản mẫu v8

- `js/dang_ky_gv_hs.js`: «CLB của tôi» kèm chip giai đoạn, danh sách CLB dạng thẻ (chip trạng thái, dòng «buổi · phòng · nhận · khối · loại», Sửa/Xoá giữ nhãn cũ); form trong thẻ hẹp với nhãn như v8 (tuỳ chọn «Tự do – nhận mọi em…», «Số học sinh nhận (tối đa N)», «Mô tả CLB (học sinh đọc khi chọn)», dòng tóm tắt); học sinh: «Đúng là em chứ?» và màn chưa mở/hết hạn trong thẻ hẹp, «Không phải em» nút viền. `style.css` (khối DK8-L3, chỉ `.dk-*`): thẻ CLB / hàng nguyện vọng bo góc 10 px, tên lớn.
- Ô đặt huy chương cho học sinh giữ nguyên (ngoại lệ bất biến 2); không đụng `compute_club_priority`. Test mới `tests/test_giao_dien_dk8_l3.py` (4); test cũ không sửa. Không đổi backend, schema, CSV, thuật toán.

## 2026-11-26 — DK8-L2: màn quản trị giống bản mẫu v8 (thanh thẻ trên, thẻ giai đoạn, thẻ nội dung)

- `js/dang_ky_quan_tri.js`: thanh thẻ nằm TRÊN; «Việc bây giờ» = MỘT thẻ giai đoạn (`theGd`: thanh sáu bước bên trong + tiêu đề + giải thích + dòng đếm mono + dòng hạn chót với «Gia hạn +1 giờ / +1 ngày» và «Đóng ngay» bên phải) rồi các thẻ nội dung (`DK.theCon`): Chuẩn bị (danh sách kiểm 3 mục + «Phòng» + «Danh sách học sinh»), Giáo viên đăng ký (+ «CLB đã gửi», «Tạo hộ tài khoản giáo viên»), Duyệt (bảng trong thẻ, đếm), Học sinh đăng ký (hai thẻ cạnh nhau), Nhập điểm, Xuất. «Danh sách» và «Thêm ▾» chia thẻ.
- `js/dang_ky_quan_tri_2.js`: `giaHan` (nhãn + ba nút viền), `caiDat` lưới thẻ hai cột, `nhuCau`/`saoLuu` thành thẻ, `nhapDiem`/`xemTruoc` nhận dữ liệu có sẵn (bớt một lần gọi). `style.css` (khối DK8-L2, chỉ `.dk-*`). Giữ nguyên mọi nhãn nút, `id` và hành vi cũ (một nút vàng mỗi màn, tự làm mới, phiếu PIN, thẻ gấp theo khối).
- Test mới `tests/test_giao_dien_dk8_l2.py` (7). Test cũ không sửa. Không đổi backend, schema, CSV, thuật toán.

## 2026-11-26 — DK8-L1: khung cổng giống bản mẫu v8 (thanh trên, thẻ vai trò, đăng nhập hẹp)

- `du_lieu_test/chup_dk8.py` (mới): chụp CẶP màn hình v8 / cổng thật (19 màn, dữ liệu MÔ PHỎNG, ảnh không commit); `docs/phien/DK8_KHAC_BIET.md` (mới): bảng khác biệt theo màn × lô.
- `dang_ky.html` (thêm `#dkTop`), `js/dang_ky_nen.js` (thanh trên dính `DK.dauTren`: thương hiệu + chip «Giai đoạn k/6 · tên» + vai trò + «Đăng xuất» + lối về phần mềm xếp; trang đầu = ba thẻ vai trò `DK.theVaiTro` + `DK.chipVai`; đăng nhập/thiết lập/GV tự đăng ký trong cột hẹp `DK.hep`, nút vàng rộng hết thẻ), `js/dang_ky_quan_tri.js` (dùng `DK.TEN_GD`, `DK.conLai` chung), `js/dang_ky_gv_hs.js` (lưu `DK.S.tt`), `style.css` (khối DK8-L1, chỉ `.dk-*`).
- `api_dang_ky.py`: `dk_trang_thai` (công khai) trả thêm `so_gv`, `so_da_gui` — chỉ số đếm, không tên/mã. Giữ nhãn nút cũ («Đăng nhập», «Đăng xuất», «Quản trị»).
- Test mới: `tests/test_dk8_l1_dem_cong_khai.py` (3), `tests/test_giao_dien_dk8_l1.py` (5). Không đổi schema, CSV, thuật toán.

## 2026-11-26 — DK6 fix 1 (CI run 1699, Linux 3/6): test cũ DK4 còn kiểm nhãn cũ

- `tests/test_giao_dien_dk4_chot_xep.py` dòng 45: «Ngoài nguyện vọng: 1» → «Xếp ngoài nguyện vọng: 1» (nhãn đổi ở DK6-L1; test cũ bị bỏ sót vì lần chạy cục bộ chỉ chọn vài test liên quan). Không đổi mã sản phẩm.

## 2026-11-26 — DK6-L4: tài liệu cổng đăng ký + test gói phát hành (L3 bỏ)

- `docs/huong_dan/DK6_BAT_DAU_NHANH.md` (cài đặt, thiết lập lần đầu, sáu giai đoạn `CAC_GIAI_DOAN`) và `docs/huong_dan/DK6_XU_LY_SU_CO.md` (quên PIN, quên mật khẩu quản trị — nói thật: chưa có đường đặt lại trong phần mềm, mất điện, **khôi phục sao lưu BẰNG TAY** theo quyết định A, thiếu WebView2).
- Test mới `tests/test_dk6_goi_phat_hanh.py` (4): mọi tệp `dang_ky.html` nạp có trong kho và có trong `kiosk.spec`; mọi `js/dang_ky_*.js` đều được trang nạp; bước soát SHA256 của workflow kiểm đủ tệp gốc của cổng; `api.py` nạp hai mô-đun cổng. (`test_dong_goi_du_tep.py` cũ chỉ soát `index.html`/`recovery.html`.) `kiosk.spec` không cần sửa (đã gói `js/` nguyên cụm và `dang_ky.html`).
- **L3 bỏ (không sửa mã):** bản sao lưu trước «Chốt và xếp» và bản «Sao lưu ngay» dùng chung `_backup_db` và cùng cách đặt tên, không có dấu hiệu phân biệt; bảo vệ bản trước khi xếp cần đổi cách đặt tên hoặc thêm khoá ghi nhớ trong `_backup_db` (dùng ở ~10 nơi, thuộc bước sao lưu của bất biến 5). Theo giao thức DK6: bỏ, ghi «Needs Truong». Tài liệu nói rõ giới hạn (chỉ giữ 10 bản; chép bản trước khi xếp đi ngay).
- Sổ đăng ký: thêm dòng DK6 vào `SO_DANG_KY_33_MUC.md` (`ke_hoach_thay_doi.json` không có dòng DK nên không sửa). Số tệp test trong `CLAUDE_CHI_TIET.md`: 439. Không đổi schema, CSV, thuật toán.

## 2026-11-26 — DK6-L2: đổi mật khẩu quản trị + «Danh sách» chia thẻ gấp theo khối

- `api_dang_ky.py`: `dk_doi_mat_khau(token, mat_khau_cu, mat_khau_moi)` — chỉ quản trị; mật khẩu cũ phải đúng (`dk_mat_khau_cu_sai`), mới ≥ 4 ký tự (`dk_mat_khau_ngan`), băm lại với muối mới (`_bam`), nhật ký chỉ ghi `doi_mat_khau` (không ghi mật khẩu), huỷ mọi phiên quản trị KHÁC (phiên người gọi và phiên giáo viên/học sinh giữ nguyên). Không có bộ đếm sai riêng: phải đang đăng nhập quản trị mới gọi được. Hợp đồng `{ok,data,errors}`.
- `i18n_errors.py` + `i18n_loi.js` (sinh lại bằng `tao_i18n_js.py`): mã lỗi mới `dk_mat_khau_cu_sai`.
- `js/dang_ky_quan_tri_2.js` (`QT2.caiDat`): khối «Đổi mật khẩu quản trị» (cũ, mới, nhập lại; nhập lại không khớp bị chặn ở máy khách).
- `js/dang_ky_quan_tri.js` (`danhSach`): học sinh chia `<details>` theo khối («Khối 10 · 268 HS · 240 đã nộp»); trạng thái mở/đóng mọi thẻ gấp giữ trong `moDs` nên còn sau tự làm mới (DK6-L1). Chỉ có một khối thì mở sẵn.
- Test mới: `tests/test_dk6_doi_mat_khau.py` (6), `tests/test_giao_dien_dk6_l2.py` (5); sửa `tests/test_giao_dien_dk6_l1.py` test_b (mở thẻ Khối 10). Số tệp test trong `CLAUDE_CHI_TIET.md`: 438. Không đổi schema, CSV, thuật toán.

## 2026-11-26 — DK6-L1: tự làm mới mở rộng + nhãn «Xếp ngoài nguyện vọng»

- `js/dang_ky_quan_tri.js` (`DK.quanTri`): vòng tự làm mới (`QT2.tuLamMoi`, hỏi `dk_dau_van_tay` mỗi 5 giây) chạy thêm ở thẻ «Danh sách» và ở thẻ «Việc bây giờ» giai đoạn Nhập điểm (ngoài ba giai đoạn cũ). Giữ nguyên các lớp bảo vệ DKL-N/P (phiếu PIN, chữ chưa lưu, ô đang focus, hộp xác nhận).
- **Quyết định:** KHÔNG tự làm mới «Cài đặt», «Thêm», giai đoạn Chuẩn bị và Xuất — chỉ quản trị đổi các màn này; vẽ lại thêm rủi ro mà không thêm giá trị.
- `bangKetQua`: nhãn «Ngoài nguyện vọng» → «Xếp ngoài nguyện vọng» kèm `title` giải thích. Nghĩa thật (đã kiểm `dang_ky_sang_xep._dk_tom_tat_xep`): `rank_in_student_pref` NULL = em không vào được CLB nào trong danh sách, được xếp bù vào CLB còn chỗ.
- Test mới: `tests/test_giao_dien_dk6_l1.py` (7 ca; 3 đỏ trước, xanh sau). Không đổi backend, schema, CSV, thuật toán.

## 2026-11-26 — DKL-P: đóng mục M3 của checker vòng 3 (vẽ lại do vòng hỏi dùng đúng dấu đã thấy)

- `js/dang_ky_quan_tri.js` (`DK.quanTri`) gọi `DK.QT2.tuLamMoi(false, !!tuDong)`; `js/dang_ky_quan_tri_2.js` (`QT2.tuLamMoi(bat, giuDau)`): khi vẽ lại là do chính vòng hỏi thì KHÔNG xoá dấu đã thấy (`dauCho`), nên lần bật lại dùng nó thay vì gọi `dk_dau_van_tay` thêm lần nữa (trước đây mã đó chết vì `tuLamMoi(false)` xoá `dauCho` trước, mở cửa sổ ~100–300 ms làm một thay đổi xen giữa bị coi như đã thấy). Vẽ lại thủ công / rời màn vẫn xoá `dauCho` và dừng vòng hỏi cũ như trước.
- Test mới: `tests/test_giao_dien_dkl_m_lam_moi.py::test_6` (đếm lời gọi `dk_dau_van_tay` sau một thay đổi + một vòng hỏi = đúng 1; đỏ trước, xanh sau). Không đổi backend, schema, CSV, thuật toán; không thêm tệp test (số tệp vẫn 435).

## 2026-11-26 — DKL-O: sửa CI đỏ run 1689 (lời dẫn DKL-I chỉ ở workspace trường học; số tệp test trong bản đồ)

- `js/17_viec_tiep_theo.js`: lời dẫn sang cổng Đăng ký CLB (`#ghiChuDangKy`) chỉ hiện khi từ vựng workspace là mặc định trường học (`I18N.getLabels()`: Học sinh / Câu lạc bộ). Trước đó chữ «học sinh» lọt ra màn hình workspace công ty, làm đỏ `tests/test_ws_nhan_giao_dien.py::test_cong_ty_thay_tu_cua_minh_tren_man_hinh` (Linux 3/6).
- `docs/ke_hoach/CLAUDE_CHI_TIET.md`: số tệp `test_*.py` 428 → 432 (bốn tệp mới của DKL-I/K/M), làm đỏ `tests/test_a13_12_tai_lieu.py::test_ban_do_ma_so_tep_test_la_so_that` (Linux 2/6 và Windows 8/9).
- Test mới: `tests/test_giao_dien_dkl_loi_dan_cong.py::test_workspace_khong_phai_truong_hoc_khong_hien_loi_dan` (đỏ trước, xanh sau). Không đổi backend, schema, CSV, thuật toán.

## 2026-11-26 — DKL-N: sửa DKL-M theo checker vòng 2 (tự cập nhật không được làm mất dữ liệu đang có)

- `js/dang_ky_quan_tri_2.js` (`QT2.tuLamMoi`): **không vẽ lại** khi (1) phiếu PIN vừa tạo còn hiện (`#dkPin`, chỉ hiện một lần), (2) có chữ đã gõ chưa lưu ở bất kỳ ô nhập nào (so với giá trị chụp lúc vẽ xong, kể cả khi con trỏ đã rời ô), (3) ô nhập đang focus, (4) hộp «Thay cả danh sách» đang mở; dấu cũ giữ nguyên nên vòng sau thử lại. Vẽ lại do chính vòng hỏi dùng dấu ĐÃ thấy (`dauCho`) thay vì đọc lại, để không bỏ sót thay đổi xen giữa (M3).
- `docs/ke_hoach/TIEN_DO.md`: gỡ dấu xung đột gộp nhánh em để sót ở f2db78f; thêm cột test cho DKL-H/I/J; thêm dòng DKL-N.
- Test mới: `tests/test_giao_dien_dkl_m_lam_moi.py` test_4 (phiếu PIN còn sau khi dữ liệu đổi + 12 giây) và test_5 (chữ chưa lưu còn nguyên kể cả khi đã rời ô; xoá sạch thì vẽ lại).
- Không đổi backend, schema, CSV, thuật toán.

## 2026-11-26 — DKL-J: sửa ba lỗi màn «Xuất» do checker DKL tìm ra (cổng đăng ký)

- `dang_ky_sang_xep.py` (`_dk_tom_tat_xep`): học sinh xếp bù (hạng NULL, ví dụ em không gửi nguyện vọng) nay có khoá `"ngoai"` thay cho `"None"`; mỗi buổi thêm `ten_buoi` (tên cổng đã khai, ví dụ «T2», ánh xạ ngược từ mã chuẩn «thu_2» bằng `so_nhap.ma_buoi`; `match_results` không đổi).
- `js/dang_ky_quan_tri.js` (`bangKetQua`): cột «Theo nguyện vọng» in «Ngoài nguyện vọng: N» (xếp cuối) thay «NVNone: N»; cột «Buổi» in `ten_buoi`. `js/dang_ky_quan_tri_2.js` (`xemTruoc`): thẻ «Xem trước Sổ nhập» mở sẵn, không còn chỉ thấy tiêu đề.
- Test: `test_dk4_chot_va_xep.py::test_tom_tat_xep_hang_null_la_ngoai_nguyen_vong_va_co_ten_buoi` (mới), `test_giao_dien_dk4_chot_xep.py` (thêm khẳng định NVNone/thu_2), `test_giao_dien_dkl_quan_tri.py` test_6 (bảng hiện sẵn) và test_4 (nhập «8.5» dấu chấm), `test_giao_dien_dkl_hoc_sinh.py::test_2b_khong_tick_bai_thi_thi_khong_co_link_lam_bai` (mới; fixture thêm học sinh H3).
- Không đổi thuật toán, schema, CSV, `i18n_errors.py`.

## 2026-11-26 — DKL-M và DKL-K: tự cập nhật nhanh cho màn quản trị; id trả về đúng

- **DKL-M** (`api_dang_ky.py` `dk_dau_van_tay`, `js/dang_ky_quan_tri.js`, `js/dang_ky_quan_tri_2.js` `QT2.tuLamMoi`): API công khai, không mở CSDL, không cần phiên, KHÔNG làm mới giờ nghỉ phiên quản trị; trả dấu vân tay (thời điểm sửa + kích thước của app.db; chế độ nhật ký là DELETE nên không có tệp WAL), đổi với mọi ghi kể cả học sinh gửi nguyện vọng (không ghi nhật ký). Màn quản trị hỏi mỗi 5 giây (trước: vẽ lại cả màn mỗi 30 giây, chỉ ở giai đoạn Học sinh đăng ký) và CHỈ vẽ lại khi dấu đổi; bật ở thẻ «Việc bây giờ» của ba giai đoạn Giáo viên đăng ký / Duyệt CLB / Học sinh đăng ký; hoãn khi đang gõ vào ô nhập hoặc hộp xác nhận «Thay cả danh sách» đang mở. Vẽ lại qua `DK.quanTri(true)` nên không đặt lại đồng hồ nghỉ 2 phút của máy khách. Màn học sinh KHÔNG đổi (không tự vẽ lại, tránh mất phần đang xếp).
- **DKL-K**: `dk_phong_luu` và `dk_gv_tu_dang_ky` trả `cur.lastrowid` SAU khi ghi nhật ký nên trả id dòng nhật ký thay vì id phòng / giáo viên; nay lấy id TRƯỚC khi ghi nhật ký. (`dk_clb_luu` đã đúng.) Giao diện chưa dùng hai giá trị này nên chưa ai gặp lỗi.
- Test mới: `tests/test_dkl_m_dau_van_tay.py` (3, API), `tests/test_giao_dien_dkl_m_lam_moi.py` (3, đồng hồ giả: dữ liệu đổi thì cập nhật trong 6 giây; không đổi thì không vẽ lại; đang gõ thì giữ nguyên), `tests/test_dkl_k_id_tra_ve.py` (2). Không đổi schema, CSV, thuật toán.

## 2026-11-26 — DKL-I: lời dẫn sang cổng Đăng ký CLB khi chưa có dữ liệu

- `index.html` (khung «1. Nhập sổ»): đoạn `#ghiChuDangKy` + liên kết «Mở Đăng ký CLB», chỉ hiện khi thanh «Việc tiếp theo» ở trạng thái `nap_so` (chưa có dữ liệu); nói cổng làm gì (giáo viên lập CLB, học sinh đăng ký, xuất Sổ nhập tự động) và việc lần đầu (đặt mật khẩu quản trị cho cổng). `js/17_viec_tiep_theo.js` bật/tắt và giữ `?t=<token>`; `i18n.js` hai khoá `dk_loi_dan`, `dk_loi_dan_lien_ket` (vi, en).
- Test mới: `tests/test_giao_dien_dkl_loi_dan_cong.py` (2 ca: hiện + bấm sang cổng thấy «Thiết lập lần đầu»; có dữ liệu thì ẩn). Không đổi backend, schema, CSV, thuật toán.

## 2026-11-26 — DKL-H: giải thích giới hạn nguyện vọng và bài thi tính riêng từng buổi (cổng đăng ký)

- `js/dang_ky_gv_hs.js` (`vRank`, `vTests`): câu «Giới hạn N CLB tính riêng cho từng buổi (không phải cả tuần)» ở bước xếp nguyện vọng; khi đủ: «Buổi X đã đủ N CLB … bấm ✕ để bỏ bớt», nút «+ Thêm» khoá có `title` nêu lý do. Bước bài kiểm tra: câu «Giới hạn M bài thi tính riêng cho từng buổi», khi đủ «Buổi X đã tick đủ M bài thi … bỏ tick một CLB trước», ô tick bị khoá có `title`. Không đổi backend, schema, CSV hay thuật toán.
- Test mới: `test_giao_dien_dkl_hoc_sinh.py::test_3d_gioi_han_nguyen_vong_va_bai_thi_noi_ro_la_tinh_rieng_tung_buoi` (đặt giới hạn 3 và 1 để chạm trần, trả 10 và 5 ở cuối).

## 2026-11-26 — DK5-CI: sửa đỏ run 1683 (chỉ `du_lieu_test/dien_tap_dk5.py`)

- Máy CI Windows chạy pha «học sinh nộp» (798 em) lâu hơn 120 s nên phiên quản trị hết giờ nghỉ (`dk_het_phien_nghi`). Bộ sinh nay đăng nhập quản trị lại đầu mỗi pha `duyet`, `hoc_sinh_nop`, `nhap_diem`. Không đổi test, không đổi mã sản phẩm.

## 2026-11-26 — DK5-L3: diễn tập qua giao diện, ba vai trò (chỉ tệp mới)

- `tests/test_giao_dien_dk5_toan_trinh.py` (4, Playwright): giáo viên tạo CLB Tự do bằng giao diện và chỉ thấy CLB của mình → quản trị «Đóng ngay», duyệt, «Mở cho học sinh» → học sinh H01 chọn ba CLB, đánh dấu thi, gửi, thấy «Đã gửi lúc …» và link bài thi → quản trị dán điểm, «Chốt và xếp», thấy «Đã xếp». Bộ dữ liệu nhỏ (24 em, 3 CLB), MÔ PHỎNG.
- Sổ đăng ký: thêm hàng DK5; `CLAUDE_CHI_TIET.md`: 431 tệp test.

## 2026-11-26 — DK5-L2: vùng chịu lỗi của diễn tập (chỉ tệp mới)

- `tests/test_dk5_vung_chiu_loi.py` (6): (a) sao lưu → khôi phục (chép `.bak` sang chỗ khác) giống từng dòng 7 bảng; (b) khoá khi nghỉ (đồng hồ giả `_dong_ho`: 119 s còn dùng, +121 s khoá); (c) quá hạn chót (đồng hồ giả `_dk_bay_gio`): nộp bị từ chối `dk_hs_chua_mo`, lần nộp cũ còn nguyên; (d) nộp lại chỉ giữ lần cuối; (e) lỗi giả lập TRONG giao dịch ghi của `run_pipeline` (sau kết quả + khoá STB, trước `run_history`) → mọi bảng nguyên trạng (băm), `stb_lock` chưa khoá, +1 dòng `dk_nhat_ky`; (f) `run_history` chỉ thêm, hạt giống khác bị từ chối.
- `dien_tap_dk5.chay(..., dung_den="nhap_diem")` để dừng trước «Chốt và xếp». Không sửa tệp sản phẩm.

## 2026-11-26 — DK5-L1: diễn tập toàn trình 798 HS / 40 CLB (chỉ tệp mới)

- `du_lieu_test/dien_tap_dk5.py`: bộ sinh tất định (`random.Random(seed)`, không `hash()`) + `chay()` đi qua API DK3/DK4: cài đặt → giáo viên (một nửa tự đăng ký, một nửa quản trị tạo) → duyệt → 798 em nộp xen kẽ 4 máy → nhập điểm → «Chốt và xếp» → xuất Sổ nhập. Dữ liệu MÔ PHỎNG.
- Test mới: `tests/test_dk5_dien_tap.py` (6): sinh tất định, 1 dòng kết quả/em/buổi, `run_history` +1, nộp xen kẽ ≥ 4 máy, xuất Sổ nhập, ngân sách thời gian (≈ 10 s ở máy này).
- Không sửa tệp sản phẩm. Phát hiện (chưa sửa): `dk_phong_luu` trả `phong_id` = `lastrowid` SAU dòng nhật ký nên lệch 1 — xem "Needs Truong" ở tệp nhánh.

## 2026-11-26 — DKL-G: bốn khoảng cách còn lại với bản mẫu v8 (cổng đăng ký)

- **G1 xác nhận danh tính** (`js/dang_ky_gv_hs.js`, `js/dang_ky_nen.js`): sau đăng nhập học sinh thấy «Đúng là em chứ?» (tên, «Lớp … · Khối … · Mã …», câu «Em đã gửi lúc … lần gửi cuối cùng được tính.» nếu đã nộp), nút «Đúng là em» / «Không phải em» (đăng xuất). Dùng dữ liệu đăng nhập đã trả về (`ten`, `lop`, `khoi`, `id`); không lưu PIN.
- **G2 tự khoá quản trị**: hằng `DK.GIAY_NGHI_QUAN_TRI = 120` (bằng `GIAY_NGHI_QUAN_TRI` của máy chủ, trước là 110) và dòng «Tự khoá sau 2 phút không thao tác.» ở màn đăng nhập quản trị.
- **G3 test A12** + ba lỗi thật test này lộ ra: (a) `DK.dangXuatCuc` hiện thông báo trước khi trang đầu dựng xong nên chữ bị xoá — nay chờ `dauTrang()`; (b) tự làm mới 30 giây của tab «Việc bây giờ» gọi lại `DK.quanTri()` và đặt lại đồng hồ nghỉ nên quản trị không bao giờ bị khoá — nay `DK.quanTri(tuDong)` không đặt lại; (c) lời gọi còn bay sau khi khoá không còn vẽ đè/ghi đè thông báo (`DK.goi` bỏ qua khi đã đăng xuất, `quanTri` thoát nếu đã đăng xuất, `khungHan` chịu `DK.S.tt` rỗng).
- **G4 D37**: mỗi buổi hiện tối đa 7 thẻ CLB, phần còn lại sau nút «Xem thêm (N)» (`TOI_DA_THE`).
- Test mới: `test_giao_dien_dkl_hoc_sinh.py` test_3b (xác nhận), test_3c (7 thẻ + Xem thêm; fixture thêm 7 CLB Tự do buổi T3), `test_giao_dien_dkl_quan_tri.py` test_8 (chữ «Tự khoá…» + đồng hồ giả, thông báo «Đã khoá quản lý vì không thao tác.»). Helper `_vao_hs` nay bấm «Đúng là em»; test_4 (hết hạn) bỏ qua bước này. Đổi kỳ vọng ở `test_giao_dien_dk3_cong.py` (test_5, `_vao_hs`) và `test_dk4_l0c_gioi_han_tu_backend.py`: thêm bước bấm «Đúng là em».
- Ngoài phạm vi: khôi phục bản sao lưu từ cổng (ghi ở "Needs Truong").

## 2026-11-25 — DKL: đóng khoảng cách giữa cổng đăng ký thật và bản mẫu v8

- **L2 quản trị** (`js/dang_ky_quan_tri_2.js`, `api_dang_ky.py`): màn **nhập điểm** (dán "mã ⇥ điểm" theo CLB + bảng gõ, dấu phẩy/chấm, chip "Dưới sàn", «Chốt điểm»); «Đóng ngay», «+1 giờ», «+1 ngày»; phiếu PIN in được (`@media print`, PIN chỉ hiện ngay sau khi tạo/đặt lại); «Thay cả danh sách» có xác nhận; xoá phòng; sửa chỉ tiêu và phòng khi duyệt; nhu cầu theo CLB và danh sách «Chưa đăng ký»; tự làm mới 30 giây; danh sách lý do chưa đi tiếp được. Hàm mới: `dk_diem_danh_sach`; `dk_phong_danh_sach` thêm `dang_dung` (và `ban` khi có `buoi`).
- **L3 giáo viên**: sửa/xoá CLB của mình khi còn «chờ duyệt» (`dk_clb_xoa` mới), báo lỗi từng bước bằng tiếng Việt, link bài thi phải bắt đầu `https://`, chỉ hiện phòng còn trống theo buổi.
- **L1 học sinh**: dòng «Dưới N thì không xét» trên CLB Tuyển chọn; hết hạn hiện «Nguyện vọng em đã gửi vẫn được tính»; thêm test hành vi cho các hàng DK4-UI đã làm.
- **L4 cài đặt**: thẻ «Cài đặt» (mã trường, buổi và khối chỉ đổi ở Chuẩn bị, giới hạn nguyện vọng/bài thi), xem trước Sổ nhập, số phiên bản mỗi lần xuất, «Sao lưu ngay», thông báo khoá quản trị. Hàm mới: `dk_cai_dat_doc`, `dk_cai_dat_doi`, `dk_xuat_xem_truoc`, `dk_sao_luu`.
- Không đổi thuật toán, schema SQLite, hợp đồng CSV. Nhãn nhật ký `nkhd_dk_*` đủ vi/en cho 6 hàm mới (`dk_diem_danh_sach`, `dk_clb_xoa`, `dk_cai_dat_doc`, `dk_cai_dat_doi`, `dk_xuat_xem_truoc`, `dk_sao_luu`).
- Đổi có chủ ý hai kỳ vọng cũ của `test_giao_dien_dk3_cong.py` theo bản mẫu v8: giáo viên chọn phòng trống ĐẦU TIÊN của buổi (phòng được lọc theo buổi); nút «Mở đăng ký giáo viên» chỉ hiện khi đã có phòng và danh sách học sinh (test vẽ lại màn sau khi dựng dữ liệu bằng API); bước 1 cần «Chỉ tiêu là số nguyên từ 1.» và CLB Tuyển chọn cần link `https://` mới sang bước kế (test_3, test_10 điền thêm).
- Test mới: `tests/test_dkl_cai_dat.py` (5), `tests/test_giao_dien_dkl_quan_tri.py` (7), `tests/test_giao_dien_dkl_giao_vien.py` (3), `tests/test_giao_dien_dkl_hoc_sinh.py` (4). Sửa `test_giao_dien_dk3_cong.py` (chọn phòng trống đầu tiên). Chưa chạy bộ đầy đủ/CI.

## 2026-11-25 — DK4-UI: cổng đăng ký trông và dẫn đường như bản mẫu v8

- `js/dang_ky_gv_hs.js`: học sinh đi theo từng buổi (Buổi k/N · Xếp nguyện vọng → Đặt huy chương → Bài kiểm tra), rồi Xem lại và gửi, biên nhận "Đã gửi lúc hh:mm, thứ …"; hai cột (CLB còn chọn | nguyện vọng NV1… với ↑ ↓ ✕), thẻ CLB có chip loại ngắn, giáo viên · phòng · khối, mô tả; nút kế tiếp là nút vàng duy nhất. Giáo viên: biểu mẫu ba bước có thanh bước, nút "Tiếp theo" màu vàng.
- `js/dang_ky_quan_tri.js`: thanh sáu giai đoạn, hạn chót + thời gian còn lại, ô đặt hạn cho giai đoạn học sinh, thanh tiến độ mỗi lớp. `js/dang_ky_nen.js`: tiêu đề không lặp nhãn vai trò.
- `style.css` (khối DK4-UI, chỉ dùng token), `api_dang_ky.py`: `dk_hs_clb_hop_le` trả thêm `giao_vien`, `chi_tieu` (khoá mới, các khoá cũ giữ nguyên).
- Test: `tests/test_giao_dien_dk3_cong.py` (+5 ca: thanh bước, hai cột 1366 / một cột 390, chip không đè nút, mục tiêu ≥44 px, một nút vàng, thanh giai đoạn quản trị, ba bước giáo viên); `tests/test_dk4_l0c_gioi_han_tu_backend.py` đi qua bước Bài kiểm tra.

## 2026-11-25 — DK4-CI-2: sửa 3 test đỏ trên CI

- `tests/test_gt3_nhat_ky.py`: hàm `dk_*` (kể cả hàm ghi) cố ý ở ngoài nhật ký chung vì đối số có PIN/mật khẩu; có `dk_nhat_ky` riêng. Test cho phép tiền tố `dk_` và thêm ca khoá quy ước này.
- `tests/test_giao_dien_fg9_ux_nho.py`, `tests/test_giao_dien_a14_lop.py`: danh sách thẻ thanh bên chỉ đếm `.nav-item[data-tab]` (liên kết "Đăng ký CLB" của DK4-L5 không phải thẻ).
- `dang_ky_sang_xep.py`: `ORDER BY buoi COLLATE THU_TU_BUOI`.

## 2026-11-25 — DK4-CI: sửa các test cấu trúc đỏ trên CI (run 1650)

- `nhat_ky.nen_ghi`: hàm `dk_*` không ghi nhật ký thao tác GT3 (cổng có `dk_nhat_ky` riêng; đối số `dk_dang_nhap` chứa PIN). `api_dang_ky.py`: `ORDER BY buoi COLLATE THU_TU_BUOI`. `rbda_priority_pipeline.di_tru_schema`: nạp `dang_ky_schema` theo tên, bỏ qua nếu thiếu (tập lệnh tham khảo nạp tệp riêng lẻ). `i18n_errors.py`: hai câu tiếng Anh về hạt giống không dùng chữ "seed".
- Test: thêm tiền tố `dk_` vào các danh sách mã mới của `test_mt1_api`, `test_mt1_uoc_tinh`, `test_ws_nhan`; "PIN" là từ viết tắt hợp lệ trong `test_van_phong_tu_nhien`; cập nhật số tệp test (424) trong `CLAUDE_CHI_TIET.md`.

## 2026-11-25 — DK4: gộp hai bản L0 (khoá PIN 5 phút + giới hạn từ cài đặt)

- Gộp `DK4-FIX` (phiên khác) với DK4-L0a–e: giữ khoá đăng nhập 5 phút lưu trong `dk_cai_dat` + `dk_mo_khoa` (thay khoá 60 giây trong bộ nhớ); giữ `dk_dat_gioi_han` và `_dk_gioi_han` (giới hạn 10/5 đổi được), `dk_trang_thai` trả `toi_da_nv`/`toi_da_thi` từ đó; giữ `#dkLuuY` cho luật tự bật; thêm dòng nhật ký `bat_luat`.

## 2026-11-25 — DK4-L0e: luật tự bật được ghi nhật ký và hiện trong tóm tắt

- `dk_chot_va_xep`: khi `_dk_bao_dam_luat` tự bật `fa_daa` và `wharton`, ghi dòng `bat_luat` vào `dk_nhat_ky`; kết quả trả `da_bat_luat`; `dk_ket_qua_xep` cũng trả `da_bat_luat` (lần "Chốt và xếp" gần nhất). `js/dang_ky_quan_tri.js`: dòng `#dkBatLuat` trong bảng tóm tắt.
- Test: `tests/test_dk4_l0e_bat_luat_ghi_nhat_ky.py` (2); `tests/test_giao_dien_dk4_chot_xep.py` thêm một khẳng định.

## 2026-11-25 — DK4-L0d: hoàn nguyên "Chốt và xếp" không làm mất dòng nhật ký chỉ-thêm

- Chứng minh bằng test: hoàn nguyên cả CSDL từ ảnh chụp KHÔNG làm mất dòng `run_history` đã có trước khi bấm (ảnh chụp chứa chúng), nhưng LÀM MẤT dòng của chính lần xếp đã ghi rồi mới hỏng (vi phạm "mỗi lần chạy thêm một dòng").
- `dang_ky_sang_xep._dk_hoan_nguyen`: trước khi trả ảnh chụp, đọc các dòng hiện có của `run_history`, `wharton_nhat_ky`, `fa_dieu_chinh`, sau đó chép lại (`INSERT OR IGNORE`, giữ nguyên rowid). Không UPDATE/DELETE các bảng này.
- Test: `tests/test_dk4_l0d_hoan_nguyen_nhat_ky.py` (2).

## 2026-11-25 — DK4-L0c: giới hạn nguyện vọng / bài thi đọc từ phần mềm

- `dk_trang_thai` trả thêm `toi_da_nv` và `toi_da_thi` (lấy từ `TOI_DA_NV_BUOI`, `TOI_DA_THI_BUOI`); `js/dang_ky_gv_hs.js` dùng hai trường này thay cho số 10 và 5 viết cứng.
- Test: `tests/test_dk4_l0c_gioi_han_tu_backend.py` (3, gồm một ca Chromium đặt giới hạn 2/1 để thấy giao diện đổi theo).

## 2026-11-25 — DK4-L0b: khoá đăng nhập sau 5 lần sai PIN

- `dk_dang_nhap`: sai 5 lần liên tiếp cho cùng một mã (kể cả mã không có thật, cùng một mã lỗi) -> `dk_tam_khoa` 5 phút, đúng PIN trong lúc khoá cũng bị từ chối; đăng nhập đúng xoá bộ đếm. Bộ đếm lưu trong `dk_cai_dat` (khoá `dn_sai:<vai>:<mã>`, không đổi lược đồ), nên mở lại phần mềm không xoá khoá. Quản trị mở khoá bằng `dk_mo_khoa(token, vai, ten)` (ghi nhật ký `mo_khoa`).
- `dk_gv_danh_sach` / `dk_hs_danh_sach` có trường `bi_khoa`; `js/dang_ky_quan_tri.js`: nút "Mở khoá" cạnh "Đặt lại PIN" khi đang khoá. Mã lỗi mới `dk_tam_khoa` (cuối `i18n_errors.py`).
- Test: `tests/test_dk4_l0b_khoa_dang_nhap.py` (6), `tests/test_giao_dien_dk4_mo_khoa.py` (1).

## 2026-11-25 — DK4-L0a: không lộ chi tiết lỗi lên giao diện

## 2026-11-25 — DK4-FIX: sửa theo checker + mục L0

- `dk_chot_va_xep`: lỗi không còn lộ chi tiết nội bộ (câu cố định, chi tiết vào `dk_nhat_ky`); sao lưu hỏng thì từ chối (`buoc=sao_luu`); hạt giống đã khoá có câu riêng `dk_chot_seed_khoa`; không kiểm lại phiên sau khi đã ghi kết quả (hết phiên giữa chừng vẫn chuyển giai đoạn); luật giữ chỗ + huy chương vừa bật được báo trên bảng tóm tắt (`da_bat_luat` lưu ở `dk_cai_dat`).
- `api_dang_ky.py`: `dk_loi_chung` không lộ `str(e)`; đăng nhập sai 5 lần liên tiếp khoá tạm 60 giây (`dk_tam_khoa`); giới hạn nguyện vọng/bài thi mỗi buổi đọc từ cài đặt, mặc định 10/5, đổi bằng `dk_dat_gioi_han`.
- Test: +5 ca trong `tests/test_dk4_chot_va_xep.py` (tổng 11), `tests/test_giao_dien_dk4_chot_xep.py` kiểm lưu ý.

## 2026-11-25 — DK4-L5: cổng đăng ký mở từ phần mềm và ngược lại

- `index.html`: thanh bên có "Đăng ký CLB" (`#navDangKy`, chỉ quản trị) mở `dang_ky.html` trong cùng cửa sổ. `js/01_khung.js`: liên kết không có `data-tab` không gọi `switchTab`; giữ `location.search` (token `?t=` của bản trình duyệt dự phòng); `#ket-qua` mở thẻ Kết quả. `i18n.js`: `nav_dang_ky` (vi/en).
- Cổng: quản trị có "← Mở phần mềm xếp CLB" (`#dkVePhanMem`); sau "Chốt và xếp" có "Xem kết quả trong phần mềm" (`#dkXemKq`). HS/GV không thấy lối ra. `style.css`: `a.nav-item`, `.dk-ve-phan-mem`.
- Test: `tests/test_giao_dien_dk4_cong_vao.py` (phần mềm → cổng → chốt và xếp → Kết quả → cổng). Chưa thử trong pywebview trên Windows.

## 2026-11-25 — DK4-L3/L4: hai đường trùng khít + nút "Chốt và xếp"

- `dk_ket_qua_xep` (chỉ đọc) + `dk_chot_va_xep(token, seed=None)`: không chỉ định seed thì dùng lại seed lần xếp trước (đã khoá), mặc định 42.
- `js/dang_ky_quan_tri.js`: giai đoạn Nhập điểm có đúng một nút vàng "Chốt và xếp" (thay "Chốt điểm"); giai đoạn Xuất hiện bảng tóm tắt theo buổi (đã xếp / chưa xếp / theo nguyện vọng) + "Xuất Sổ nhập" + "Xếp lại (cùng hạt giống)".
- Test: `tests/test_dk4_hai_duong_trung_khit.py` (60: 3 bộ MÔ PHỎNG × 20 seed, đường A `dk_chot_va_xep` = đường B xuất Sổ + `import_so_nhap` + `run_pipeline`, mọi dòng `match_results` bằng nhau), `tests/test_giao_dien_dk4_chot_xep.py` (1, Chromium). Đếm tệp test: 417.

## 2026-11-25 — DK4-L1/L2: nối đăng ký → Sổ nhập → "Chốt và xếp"

- `dang_ky_sang_xep.py` (mới): `so_nhap_b64_tu_dk` (dữ liệu đăng ký → `dk2_so_nhap.ghi_tu_ban_mau` → base64, đi đúng đường `import_so_nhap`); `DangKySangXepMixin.dk_chot_va_xep(token, seed)`: quản trị, từ giai đoạn Nhập điểm, thiếu điểm thì từ chối; sao lưu → bảo đảm luật FA+Wharton (chỉ ghi khi chưa bật) → nhập Sổ (một giao dịch) → `run_pipeline` (khoá STB + xếp + ghi một giao dịch) → giai đoạn "xuat". Hỏng sau khi nhập: CSDL hoàn nguyên bằng ảnh chụp trong bộ nhớ, trả `dk_chot_that_bai`. Hạt giống đã khoá thì seed khác bị từ chối (như `run_pipeline`).
- `api.py`, `phan_quyen.py`: gắn mixin; 2 mã lỗi `dk_chot_*` (`i18n_errors.py`, đã chạy `tao_i18n_js.py`).
- Test: `tests/test_dk4_chot_va_xep.py` (5).

## 2026-11-25 — DK3-L3/L4: giao diện cổng đăng ký + xuất Sổ nhập

- `dang_ky.html` + `js/dang_ky_nen.js`, `js/dang_ky_quan_tri.js`, `js/dang_ky_gv_hs.js` + khối CSS "DK3" cuối `style.css`: trang riêng (không đụng `index.html`), DOM dựng bằng `textContent`. Quản trị: ba thẻ "Việc bây giờ · Danh sách · Thêm", mỗi giai đoạn đúng một nút vàng. Giáo viên: đăng ký CLB ba bước. Học sinh: từng buổi, + Thêm / ↑ / ↓ / ✕, huy chương mặc định + ô chọn ghi đè, tự đăng xuất sau 60 giây không thao tác và 30 giây sau khi nộp. Đóng gói: `kiosk.spec` và danh sách soát của workflow có `dang_ky.html`.
- L4: `dk_xuat_ban_mau` / `dk_xuat_so_nhap` (`api_dang_ky.py`) → JSON `dinhDang` 1 → `dk2_so_nhap.ghi_tu_ban_mau`; còn bài thi chưa điểm thì từ chối.
- Test: `tests/test_giao_dien_dk3_cong.py` (5, một trang dùng chung), thêm ca xuất trong `tests/test_dk3_api.py` (nhập 0 lỗi + xếp được). Đếm tệp test: 414.

## 2026-11-25 — DK3-L2: API cổng đăng ký (`api_dang_ky.py`)

- `DangKyMixin` (`dk_*`, hợp đồng `{ok,data,errors}`): khởi tạo + mật khẩu quản trị, đăng nhập ba vai (token trong bộ nhớ, quản trị khoá sau 2 phút nghỉ), giai đoạn + hạn chót tự đóng (D1), điều kiện mở cho học sinh (D2), phòng (D5), giáo viên tự đăng ký / quản trị tạo (D13), một GV một CLB mỗi buổi (D14), luật CLB (D15), duyệt (D18), sửa sau khi mở có đếm "N học sinh bị ảnh hưởng" (D19), danh sách học sinh thêm/thay (D6), nguyện vọng ≤ 10 mỗi buổi, đúng khối (D21), ≤ 5 bài thi mỗi buổi (D44), huy chương mặc định + ghi đè (D2 đường A), điểm nhập tay / dán, tiến độ (D31). PIN và mật khẩu chỉ lưu băm PBKDF2 + muối.
- 40 mã lỗi mới `dk_*` ở cuối `i18n_errors.py` (đã chạy `tao_i18n_js.py`); `phan_quyen`: hàm `dk_*` là công khai với cổng chung vì tự kiểm phiên.
- Test: `tests/test_dk3_api.py` (11); sửa `tests/test_gt3_phan_quyen.py` (bỏ `dk_*` khỏi danh sách công khai gốc).

## 2026-11-25 — DK3-L1: bảng của cổng đăng ký thật

- `dang_ky_schema.py` (mới): tám bảng `dk_*` (cài đặt, giai đoạn, phòng, giáo viên, CLB đăng ký, học sinh, nguyện vọng + huy chương, nhật ký), toàn bảng mới; `di_tru_schema` thêm bước "dk3" (sao lưu trước nếu CSDL có dữ liệu, chạy lại không đổi).
- Test: `tests/test_dk3_schema.py` (2).

## 2026-11-25 — DK2: cầu nối bản mẫu cổng đăng ký → Sổ nhập thật

- `dk2_so_nhap.py` (mới): JSON xuất của bản mẫu (`dinhDang` 1) → `SO_NHAP_CLB.xlsx` CHỈ qua `so_nhap.ghi_so_nhap` (chế độ huy chương, cột Lớp). Soát trước khi ghi (mã trùng, loại, chỉ tiêu, điểm sàn nguyên 0–10 theo `kiem_thuoc_tinh`, huy chương, trần 10 NV / 5 bài mỗi buổi); lỗi thì không ghi tệp. NV Tuyển chọn không thi / không điểm bị bỏ (cùng kết quả DA; tránh `fa_clb_tuyen_chon_chua_co_diem`, lỗi thấy ở CI). CLI `python dk2_so_nhap.py vao.json ra.xlsx`. Không đổi hợp đồng cột, schema, thuật toán.
- `docs/phien/DK1_BAN_MAU_V8.html` (mới, từ v7): xuất một dãy NV1…NVk theo buổi; học sinh đi từng buổi (xếp → huy chương → bài kiểm tra) rồi xem lại (D39); nhãn loại ngắn + câu giải thích xuống dòng (D40); bỏ mã biên nhận, ghi "Đã gửi lúc" (D41); tối đa 5 bài thi mỗi buổi + cảnh báo (D44); thiết kế khớp phần mềm: phông cục bộ `assets/fonts`, chỉ giao diện sáng, bo góc 6/10 px.
- Hướng dẫn `docs/huong_dan/DK2_CAU_NOI.md`. Test: `tests/test_dk2_so_nhap.py` (6), `tests/test_giao_dien_dk2_ban_mau.py` (5; dữ liệu xuất "Demo nhỏ" và "Cả trường" nhập 0 lỗi và chạy xếp được).

## 2026-11-25 — KD1-L1 fix: dò renderer an toàn (không đổi đường cũ khi không biết)

- CI Windows đỏ: test `test_do_phu_bo_sung.py` tiêm module `webview` giả (không phải package) nên `_renderer_winforms()` ném lỗi trước `create_window`. Nay `_renderer_winforms()` bắt `Exception` và trả `""` (không biết); chỉ `"mshtml"` mới chuyển sang `browser_host`. Log `renderer <tên|unknown>`.
- Test: sửa `test_nhap_winforms_loi_thi_duong_cu_khong_doi`, thêm 3 ca tái hiện test_do_phu_bo_sung với `sys.platform="win32"`. Cập nhật đếm tệp test (409) trong `CLAUDE_CHI_TIET.md`.

## 2026-11-25 — KD1-L3: hướng dẫn cài đặt + mục KD1 trong sổ đăng ký

- `HUONG_DAN_CAI_DAT.md`: ghi chú 2 dòng về `renderer mshtml` / WebView2 Runtime. `SO_DANG_KY_33_MUC.md`: dòng + mục KD1 (theo mẫu MT2, `ke_hoach_thay_doi.json` không có MT2 nên không thêm). Chỉ tài liệu.

## 2026-11-25 — KD1-L2: nhật ký khởi động có tên renderer và mốc thời gian

- `loi_khoi_dong.txt` ghi thêm `renderer <tên>` (win32) và `moc <bước> +<n> ms` tại: main bắt đầu, workspace đã mở, trước `webview.start`, trước `browser_host.serve`. Thêm `_T0`, `_ghi_moc` trong `main.py`. Không đổi hành vi nào khác.
- Test mới: 4 test trong `tests/test_kd1_khoi_dong.py` (tổng 8).

## 2026-11-25 — KD1-L1: Windows thiếu WebView2 thì dùng cửa sổ Edge/Chrome thay vì MSHTML

- Lỗi: pywebview lặng lẽ vẽ bằng MSHTML (IE11) khi máy thiếu WebView2 Runtime; IE11 không chạy nổi JS của app nên giao diện đứng hình, không bấm được.
- Sửa: `main._show_ui` (win32) đọc `webview.platforms.winforms.renderer`; nếu `mshtml` thì ghi một dòng vào `loi_khoi_dong.txt` và đi thẳng `browser_host.serve`. Thêm `_renderer_winforms`, `_DungMshtml`. Không đổi thuật toán, schema, API, CSV.
- Test mới: `tests/test_kd1_khoi_dong.py` (4, dùng module webview giả).

## 2026-11-24 — CI-WIN-PYPDF: sửa bộ test Windows trong workflow build exe (không có mã mục, Truong yêu cầu trực tiếp)

- Lỗi: run #21 của *Build Windows executable (rbda-kiosk)* đỏ ở `tests/test_cb1_pdf_trung_tinh.py::test_pdf_in_ten_truong_len_bang_dau_trang_khi_co` — `ModuleNotFoundError: No module named 'pypdf'`. Bước cài đặt của workflow này thiếu `pypdf`, trong khi `tests.yml` (job Windows) đã có.
- Sửa: thêm `"pypdf>=4,<6"` vào dòng `pip install` test của `.github/workflows/build-windows-exe.yml` (khớp `requirements-dev.txt`). Không đổi mã sản phẩm.

## 2026-11-24 — SN-COT-LA: cảnh báo cột lạ có dữ liệu khi nạp Sổ nhập (mã mục tạm, chờ Truong xác nhận)

- Trước đây cột có tiêu đề mà phần mềm không nhận ra (vd "Email", "Ghi chú", "Phòng") bị bỏ qua IM LẶNG; chỉ cột không tiêu đề mới có cảnh báo. Nay `so_nhap_canh_bao_cot_la` (sheet, số cột, tối đa 3 tên) báo ở xem trước lẫn nạp thật, cho cả sheet CLB và sheet học sinh; cột lạ trống thì không báo.
- Chỉ thêm cảnh báo: không đổi dữ liệu được đọc/ghi, không đổi CSV/schema (mặc định giữ nguyên hành vi cũ).
- Files: `so_nhap.py` (`_ten_cot_la`, khoá `cot_la`), `api_nhap.py` (`_canh_bao_so_nhap`), `i18n_errors.py` + `i18n_loi.js`. Test mới: `tests/test_so_nhap_cot_la.py`.
- Chưa làm: lượt thi ngoài nguyện vọng vẫn không vào Sổ (đã có thông báo `xuat_kq_dau_vao_thieu`); đổi cần mục riêng vì đụng hợp đồng Sổ nhập.

## 2026-11-24 — CB1-FIX3: sửa giao diện khung "Văn bản phương án xếp" sau khi xem ảnh; bỏ nhãn "Đề xuất" (Truong yêu cầu)

- Mục: CB1 (đợt sửa sau chụp ảnh). Tệp: `index.html`, `js/2x_phuong_an.js`, `js/18_cai_dat.js`, `style.css`, `i18n.js`, `api_phuong_an.py`, tests (xem dưới).
- Khung "Văn bản phương án xếp" ra khỏi mục gập "Tuỳ chỉnh thêm": nút Chốt và Xuất bản dự kiến hiện ngay. Ngân sách nút ở tab Cách xếp (`tests/test_giao_dien_ux4_l4.py`) nâng từ 9 lên 11 (thêm đúng hai nút đó); vẫn một nút vàng (`gt2ThuChay`).
- Hộp xác nhận chốt: tiêu chí hiện theo hai nhóm có tiêu đề ("Học sinh đã có điểm thi của CLB" / "chưa có") thay vì một danh sách lặp dòng (API thêm `tom_tat_luat_tang`; `tom_tat_luat` giữ nguyên); hộp trung tính thay vì đỏ; nút Chốt và Huỷ nằm dưới danh sách.
- Khoảng cách dòng gợi ý dưới ba nút và dưới ô "In hạt giống".
- PDF phương án xếp viết lại cho tự nhiên và có bố cục (Truong yêu cầu): băng đầu trang kèm nhãn bản, thẻ mục tiêu, thứ tự xét chia hai cột có số, ô lưu ý, các mốc quy trình có chấm trạng thái và giờ dạng 24/11/2026, 11:13, thẻ "Dấu xác nhận" (mã in chữ đều), các bước bốc thăm; tiêu đề hỏi-đáp ("Nhà trường ưu tiên điều gì?", "Khi một câu lạc bộ hết chỗ, ai được xét trước?"). Chỉ đổi `phuong_an_xep.dung_pdf` và câu trong `CAU`; `xuat_pdf` dùng chung không đụng; nội dung (`dung_noi_dung`) và mọi khoá giữ nguyên.
- PDF phương án xếp vừa MỘT trang (Truong, 24/11): giờ các mốc nằm cùng dòng với tên mốc, tên trường cạnh nhãn bản, "Dấu xác nhận" và "Bốc thăm có người chứng kiến" xếp hai cột, khoảng cách gọn hơn. Test: `n_trang == 1` cho cả hai bản (`tests/test_cb1_api_pdf.py`).
- PDF chỉ dùng màu trung tính (Truong, 24/11): bảng màu `_MAU` toàn mức xám, băng đầu trang đen với nhãn bản trắng. Thêm tên trường/không gian làm việc lên băng đầu trang (khoá tuỳ chọn `truong` trong `KHOA_NOI_DUNG`, tham số `truong=None` của `dung_noi_dung`; API truyền `cfg["name"]`). Test mới: `tests/test_cb1_pdf_trung_tinh.py` (bảng màu chỉ xám, mã nguồn không gọi màu lạ, tên trường).
- Gỡ bớt dòng gợi ý (Truong yêu cầu): đoạn mô tả dưới tiêu đề và dòng gợi ý dưới ô "In hạt giống" (khoá `cb1_mo_ta`, `cb1_ghi_chu_hat`, `cb1_ly_do_hat` bỏ vi và en); giữ dòng lý do khoá nút "Xuất bản chốt".
- Bỏ nhãn "Đề xuất" ở thẻ "Chia 100 điểm" (`js/18_cai_dat.js`, `style.css`, khoá `ux4_de_xuat` vi và en).
- Test: `tests/test_cb1_ui.py` (hai tiêu đề nhóm, hộp không đỏ, nút dưới danh sách), `tests/test_cb1_api_pdf.py` (`tom_tat_luat_tang`), `tests/test_giao_dien_ux1_cai_dat.py` (không còn "Đề xuất"). 66 ca liên quan đạt; `kiem_nhanh.py` 7/7. Thuật toán không đụng.

## 2026-11-24 — CB1: sửa 4 lỗi CI của vòng 1 (tests.yml run 1546)

- `docs/ke_hoach/CLAUDE_CHI_TIET.md`: tên `workspace_settings` không để trong dấu huyền (test bản đồ mã chỉ chấp nhận tên có trong mã Python). `js/_danh_sach.txt`: thêm `2x_phuong_an` trước `08_khoi_dong` (khớp thứ tự `<script>` ở `index.html`). `index.html`: khung `#paPanel` chuyển vào mục "Tuỳ chỉnh thêm" (gập sẵn) và nút "Chốt phương án" đổi sang `btn-secondary`, để tab Cách xếp giữ đúng ngân sách điều khiển (≤ 9) và MỘT nút vàng duy nhất của `test_giao_dien_ux4_l4`. `tests/test_cb1_ui.py` mở mục đó trước. Không sửa test cũ.

## 2026-11-24 — CB1-L4: tài liệu văn bản phương án xếp

- `HUONG_DAN_SU_DUNG.md`: mục "Văn bản phương án xếp (bản dự kiến và bản chốt)". `docs/ke_hoach/CB1_KICH_BAN_DEMO.md`: kịch bản 5 bước (dữ liệu MÔ PHỎNG, hạt giống 3). `CLAUDE_CHI_TIET.md`: hàng bản đồ mã CB1 và số tệp test. Không đổi mã.

## 2026-11-24 — CB1-L3: giao diện "Văn bản phương án xếp" (tab Cách xếp của Quản lý)

- `index.html`: khung `#paPanel` (quản trị) trong mục "Tuỳ chỉnh thêm" (gập sẵn, để không vượt ngân sách điều khiển của tab Cách xếp): nút "Chốt phương án" (hộp xác nhận liệt kê mục tiêu và luật sẽ chốt; chốt lại cũng hỏi lại), "Xuất bản dự kiến", "Xuất bản chốt" (khoá kèm lý do cho tới khi đủ điều kiện), ô "In hạt giống" (tắt mặc định, chỉ bật cho bản chốt đã khoá số bốc thăm), dòng trạng thái và cảnh báo. Mới `js/2x_phuong_an.js` (nạp trước `08_khoi_dong.js`; `initPhuongAn` ở `08_khoi_dong.js`; `datTabConQl` làm mới khi mở tab Cách xếp; giáo viên không gọi API để khỏi để lại dòng "bị từ chối"). `style.css`: `.run-confirm-bar[hidden]`. `i18n.js`: khoá `cb1_*` vi + en.
- Test mới: `tests/test_cb1_ui.py` (7 ca, một Chromium, một trang dùng chung).
- Siết test rò rỉ (`test_cb1_api_pdf.py`): đặt số bốc thăm và điểm riêng từng học sinh thành giá trị lạ rồi khẳng định không có trong PDF hai bản.

## 2026-11-24 — CB1-L2: API + PDF "Văn bản phương án xếp"

- Mới `api_phuong_an.py` (`PhuongAnMixin`, nối vào `PipelineAPI`): `get_phuong_an_xep()` (chỉ đọc), `chot_phuong_an()` (MỘT hàng `workspace_settings` khoá `chot_phuong_an` = `{nguoi, vai, luc, bam_luat, muc_tieu, luat_xep}`; `luat_xep` là chuỗi `luat_xep_de_ghi(rules)` lúc chốt, thêm so với kế hoạch để so được với `run_history.luat_xep`; dòng nhật ký do cổng `phan_quyen`), `export_van_ban_phuong_an_pdf(output_path, ban, in_hat_giong)`. Bản chốt cần: đã chốt + có lần xếp chính thức + đã khoá số bốc thăm; hạt giống chỉ ở bản chốt đã khoá. Không đụng `run_history`, `match_results`, `stb_lock`, cấu hình; `doc_cau_hinh` chỉ đọc khoá `config`.
- `phuong_an_xep.dung_pdf` (PDF A4 qua `xuat_pdf`); `xuat_pdf.doan(chu)` (đoạn chữ 10,5 pt). `phan_quyen._QUAN_TRI` += 3 hàm; `i18n.js` `nkhd_*` vi+en; `i18n_errors.py` nối ở CUỐI: `cb1_ban_la`, `cb1_chua_du_dieu_kien_ban_chot`, `cb1_hat_giong_chua_khoa`, `cb1_khong_chot_duoc` (rồi `tao_i18n_js.py`).
- Test mới: `tests/test_cb1_api_pdf.py` (23 ca: rò rỉ mã/tên, hạt giống mặc định/dự kiến/chưa khoá, cảnh báo đổi sau chốt, chạy thử + chọn mục tiêu không ghi đè chốt, giáo viên bị từ chối, `run_history` không đổi, thiếu reportlab). Cập nhật 5 test đếm/liệt kê có sẵn cho khối `cb1_` và ba hàm mới (không nới lỏng): `test_mt1_api`, `test_mt1_uoc_tinh` (khối `mt_` nằm trước khối `cb1_`), `test_ws_nhan` (tiền tố `cb1_`), `test_gt3_phan_quyen` (ba hàm chỉ quản trị).

## 2026-11-24 — CB1-L1: bộ dựng nội dung "Văn bản phương án xếp" (hàm thuần)

- Mới `phuong_an_xep.py`: `bam_luat(cfg)` (SHA-256 của `{rules, muc_tieu:{id,nhom}}`, bỏ `truoc` và mọi khoá ngoài luật), `trang_thai_quy_trinh(moc)` (năm mốc Đã/Chưa kèm thời điểm), `dung_noi_dung(...)` (dict chỉ gồm khoá danh sách trắng `KHOA_NOI_DUNG`). Bản dự kiến không bao giờ có hạt giống hay dấu vân tay dữ liệu; bản chốt chỉ có hạt giống khi tick và đã khoá. Câu chữ ở `CAU = {"vi", "en"}`; luật xếp lấy từ `tieu_chi.mo_ta_tieu_chi`, bước lễ dùng `fa_bien_ban.THU_TU_LE` (import, không chép). Không đụng thuật toán, CSV, schema.
- Test mới: `tests/test_cb1_noi_dung.py` (20 ca, thuần).

## 2026-11-24 — DC1-FIX2: sửa theo báo cáo checker

- `kiem_doc_lap.py`: K0 đối chiếu cả `club_id` lẫn tên khi Sổ nhập đã điền Mã CLB (trước đây rơi sang tên, lọt `club_id` giả); lỗi đầu vào in một lần; không ghi được `--ra` → mã thoát 2.
- Test mới (+8, nay 27 trong `tests/test_dc1_kiem_doc_lap.py`): hai đột biến K0, ba test khoá riêng từng phép con của K3 (đã thử tắt từng phép: đúng một test đỏ), thiếu thư mục theo CLB → K6 FAIL mã 1, `--ra` không ghi được → 2, lỗi in một lần.
- README và `HUONG_DAN_CHAY.md` mục 10: nói rõ Mã CLB và hành vi khi thiếu tệp đi kèm (giữ FAIL, mã 1). Số tệp test 403.

## 2026-11-24 — DC1-FIX1: sửa hai test tài liệu đỏ trên CI

- `docs/giai_trinh/HUONG_DAN_CHAY.md`, `KICH_BAN_DEMO.md`: bỏ mã nội bộ K0/K7 và dấu nháy quanh tên tệp sinh ra (`test_gt3_tai_lieu.py`); `docs/ke_hoach/CLAUDE_CHI_TIET.md`: 401 → 402 tệp test (`test_a13_12_tai_lieu.py`). Không đổi mã.

## 2026-11-24 — DC1-L4: phép kiểm K7 (tệp tổng hợp)

- `kiem_doc_lap.py`: K7 đối chiếu "Đã xếp" và "Trong đó diện dự trữ" của mục "TỪNG …" trong `_tong_hop.csv` với số đếm từ tệp chính; README và hai tài liệu giải trình đổi K0–K6 → K0–K7.
- Test mới: `test_k7_tong_hop_lech` (`tests/test_dc1_kiem_doc_lap.py`, nay 19 test; ba bộ hợp lệ đòi `8 PASS`).

## 2026-11-24 — DC1-L3: tài liệu cho script kiểm độc lập

- Mới `du_lieu_test/kiem_doc_lap/README.md`; thêm mục 10 vào `docs/giai_trinh/HUONG_DAN_CHAY.md` và bước tuỳ chọn 13b vào `docs/giai_trinh/KICH_BAN_DEMO.md`. Chỉ tài liệu; không test mới.

## 2026-11-24 — DC1-L1+L2: script kiểm độc lập đầu vào ⇄ kết quả (phạm vi B, chỉ bảo toàn)

- Mục DC1 (chưa có trong sổ đăng ký; xem "Needs Truong" ở tệp nhánh). Không đổi mã sản phẩm, không đổi hợp đồng CSV.
- Mới: `du_lieu_test/kiem_doc_lap/kiem_doc_lap.py` — chỉ dùng thư viện chuẩn + openpyxl; đọc Sổ nhập và bộ xuất CSV mặc định;
  in bảng K0–K6 (PASS/FAIL) và ghi `dau_vao_ket_qua.csv`. Mã thoát 0 / 1 (có FAIL) / 2 (nhiều buổi hoặc không đọc được).
- G2 đo trên 3 bộ: em không còn nguyện vọng nào vẫn có một dòng (chưa xếp); thứ hạng = vị trí trong danh sách nguyện vọng.
- Test mới: `tests/test_dc1_kiem_doc_lap.py` (18: 8 đột biến K0–K6, thoát 2 hai ca, cô lập import bằng ast, 3 bộ hợp lệ × 2).

## 2026-11-24 — SEC-1: sửa hai cảnh báo CodeQL "Uncontrolled data used in path expression" (browser_host.py)

- Mục: SEC-1 (Truong yêu cầu trực tiếp, không thuộc sổ 33 mục). Tệp: `browser_host.py` (`_tep_tinh`, nhánh phục vụ trang HTML trong `do_GET`), `tests/test_browser_host.py`.
- `_tep_tinh`: từ chối byte NUL; thêm rào `that.startswith(goc + os.sep)` trên đường dẫn đã `realpath` (mẫu CodeQL nhận là rào chắn) bên cạnh kiểm `commonpath` sẵn có. Trước khi `open(full)` chốt lại cùng rào. Hành vi cho đường dẫn hợp lệ không đổi; thuật toán không đụng.
- Test mới: `test_duong_dan_la_deu_tra_404_khong_loi` (NUL, gạch chéo ngược, thư mục anh em). `tests/test_browser_host.py` 41 ca đạt; `kiem_nhanh.py` 7/7.
- Còn mở: cảnh báo trên GitHub chỉ đóng sau khi bản sửa vào `main` và CodeQL quét lại.

## 2026-11-24 — SFB-L3: dọn sau các lần gộp SF/UX5/UX1F (chỉ tài liệu và hạ tầng test)

- Xoá `docs/phien/claude__great-edison-6ry675__TU_CHAY.md` và `claude__ux1-tich-hop-vao-main__TU_CHAY.md` (việc đã xong, nội dung đã ở main).
- `docs/ke_hoach/TIEN_DO.md`: các dòng SF-*, UX5B-FIX-CI, UX1F-L* còn ghi "chờ CI/chờ checker" sửa theo thực tế (đã gộp vào main, CI #1522 xanh); thêm dòng SFB. `CLAUDE_CHI_TIET.md`: đếm tệp test = 402.
- `tests_stress/b/conftest.py`: ảnh chụp mặc định ghi vào thư mục tạm (đặt `RBDA_ANH_ST_B` để lưu vào kho) nên chạy stress không còn sửa các PNG đã theo dõi.
- SFB-L4 (tiến trình PDF, mã lỗi zip riêng) là lô tuỳ chọn: BỎ, để mục riêng.

## 2026-11-24 — SFB-L2: menu UX5A không còn bị cắt ở màn hình hẹp (CSS, commit riêng để revert được)

- `style.css`: một khối `@media (max-width: 800px)` cuối tệp, gồm hai luật. (1) `.menu-khac-hop.ux5a-hop-rong` thành hộp `position: fixed` sát đáy (`left/right: 12px`, `max-height: 70vh`): sửa "Báo cáo và phiếu in ▾" (Kết quả) và "Xuất tệp khác ▾" (Chi tiết) bị cắt mép trái (x = -132 ở 390 px; -12 ở 768 px không chọn lớp). (2) `.panel:has(.menu-khac[open] > .ux5a-hop-rong):hover { transform: none; transition: none; }`: luật (1) một mình CHƯA ĐỦ — hiệu ứng nhấc 2 px khi rê chuột (`.panel:hover`) biến `.panel` thành khung chứa của `position: fixed`, nên hộp lệch (top = -127) ngay khi chuột còn ở trên panel; chỉ panel đang mở menu rộng mất hiệu ứng nhấc. Màn hình > 800 px không đổi (test khẳng định vẫn `position: absolute`, rộng ≤ 360 px). Không đổi chữ, id, i18n. CI vòng 1 (run #1549) đỏ ở `test_giao_dien_ux2_chuyen_canh.py::test_css_chuyen_canh_nam_trong_supports_...`: test đọc `style.css` từ mốc `/* UX2 — L8` đến hết tệp và cấm chữ `overflow`; khối SFB nằm cuối tệp nên lọt vào. Sửa: chuyển khối SFB lên TRƯỚC mốc UX2 — L8 (độ ưu tiên selector không phụ thuộc thứ tự), không đổi test.
- Test mới `tests/test_giao_dien_sfb_menu_hep.py` (6 ca: 390/768 × có/không ô chọn lớp, và 1280 giữ nguyên neo tuyệt đối; đỏ trước khi sửa). `test_b4_do_rong_man_hinh[390,768]` nay đạt.
- Ảnh cho Truong xem: `docs/ke_hoach/ux/anh/sfb/` (390 px Kết quả, 390 px Chi tiết, 1280 px). Dữ liệu MÔ PHỎNG.

## 2026-11-24 — SFB-L1: `tests_stress/b` chạy lại được sau UX4/UX5 (chỉ sửa test)

- Áp `docs/phien/ST_B_SUA_GIAO_DIEN_MOI.patch`: `ho_tro.py` thêm `mo_the_che_do`, `mo_menu_them`, `tab_ql_hien`, `clic_tab_ql`; `test_b1`, `test_b2_quan_ly`, `test_b4_hien_thi` theo giao diện UX4-L2/L3/L4 (menu "Thêm ▾", "Thêm tuỳ chọn", ô Buổi là ô thả xuống, nút Gán ẩn khi chưa tick). Không bỏ/skip/xfail test nào, không nới ngưỡng thời gian.
- Chạy từng tệp (DỮ LIỆU MÔ PHỎNG): 63/65 đạt; 2 test `test_b4_do_rong_man_hinh[390,768]` còn đỏ vì lỗi giao diện thật (menu UX5A tràn trái), sửa ở SFB-L2.

## 2026-11-24 — SF: gộp UX1F vào nhánh SF, CI xanh vòng 1 (tự chạy)

- Gộp `origin/claude/ux1-tich-hop-vao-main` (PR #32) để #31 và #32 merge theo thứ tự nào cũng được. Xung đột: `xuat_pdf.py`, CHANGELOG.md, đếm tệp test ở `CLAUDE_CHI_TIET.md` (nay 401).
- `xuat_pdf.py`: giữ ĐỒNG THỜI bố cục UX1F (`LE_MM`, `_chia_cot`, `_rong_toi_thieu`, `_DEM_NGANG_PT`) và tăng tốc SF-A4/A5 (ô chuỗi `_o_chuoi`, bộ nhớ đệm, `useA85 = 0` có khôi phục, `khi_xong_em`). Lỗi giữa hai bên (git không báo): ô chuỗi của SF ghi cứng chữ 9 pt / dòng cách 12 làm phiếu 40 em thành 51 trang; nay dùng `_CO_O` (8,5) và `_LEADING_O` (10,5). Đo (DỮ LIỆU MÔ PHỎNG, `SO_NHAP_FA_MAU_120HS.xlsx`, seed 3, 40 em): bản nền UX1F 40 trang, 73 590 ký tự; SF cũ 75 trang; sau gộp 40 trang, 73 590 ký tự (chữ y hệt), tệp 126 602 byte (nền 144 561, nhờ tắt ASCII85).
- Sửa test (không đổi mã giao diện): `tests/test_giao_dien_sf_b_lo2.py` (st_b_006 mở "Thêm tuỳ chọn" cho Mã CLB; st_b_004 mở `#ux5bTaoMoi`), `tests_stress/b/test_b2_quan_ly.py::_tao_hs` (cùng nếp UX5B-L3), `tests/test_sf_a_4.py` (cỡ chữ đọc từ `xuat_pdf._CO_O`).

## 2026-11-24 — SF+UX5: gộp nhánh SF vào main (sửa hai chỗ test của SF theo giao diện UX4/UX5)

- Gộp `origin/main` (đã có UX5) vào nhánh SF; xung đột chỉ ở CHANGELOG.md, TIEN_DO.md, đếm tệp test (nay 398) và style.css (giữ cả hai bên).
- `tests/test_giao_dien_sf_b_lo5.py`: mở "Thêm tuỳ chọn" (Mã CLB nằm sau nút này theo UX4-L3) và tab Cách xếp + "Tuỳ chỉnh thêm" (ba thẻ chế độ theo UX4-L4) trước khi thao tác. Chỉ đổi test, không đổi mã sản phẩm.
- `tests_stress/b/test_b2_quan_ly.py`: mở "Thêm tuỳ chọn" ở `_vao_clb`. Các test giao diện khác của `tests_stress/b/` (không nằm trong CI) còn lỗi vì viết theo giao diện cũ: xem hồ sơ nhánh.

## 2026-11-23 — SF-B9: CI Linux 6/6 (id trùng `ux1aMtCanhBao`), sửa lỗi của SF-B7

- Nguyên nhân gốc: vùng cảnh báo của SF-B7 đặt id `tienTo + "CanhBao"` trong `ux1aTaoThe`, mà thẻ mục tiêu MT1 cũng dùng `ux1aTaoThe` (tiền tố `ux1aMt`) và đã có `#ux1aMtCanhBao` (`js/19_muc_tieu.js`): hai phần tử cùng id làm `tests/test_giao_dien_mt1.py::test_che_do_huy_chuong_khoa_co_hoi_mot_dong_ly_do_va_uoc_tinh_khong_co` lỗi strict mode (chạy cục bộ tái hiện đỏ trước khi sửa). Bộ test liên quan em chạy trước khi push không có tệp này.
- Sửa: `js/18_cai_dat.js` đổi id thành `tienTo + "CanhBaoDuLieu"` (`#ux1aCanhBaoDuLieu`); test của SF-B7 đổi theo; thêm `test_st_a_001_vung_canh_bao_khong_trung_id_voi_the_muc_tieu` (không id `ux1a*` nào trùng trong trang Cài đặt) ở `tests/test_giao_dien_sf_b_lo5.py`.

## 2026-11-23 — SF-B8: test bàn phím `test_b4_chi_ban_phim_nhap_chay_xuat` (lỗi chập chờn của test) + bản hồi quy SF-B5..B7

- Nguyên nhân gốc: KHÔNG phải thứ tự focus sau ST-B-009 (Tab vẫn tới đúng `#dropZone`, `keydown` Enter chạy và `input.click()` được gọi). Chạy riêng 8 lần: 5 lần đỏ, kể cả với `index.html` nguyên bản. `expect_file_chooser` đăng ký chặn hộp chọn tệp bằng thông điệp không chờ phản hồi; nhấn Enter ngay thì đôi khi hộp chọn tệp mở trước khi chặn có hiệu lực nên sự kiện không bao giờ tới. Thêm một vòng khứ hồi `p.evaluate("0")` trước khi nhấn phím: 6/6 xanh. Thời gian chờ giữ nguyên 5000 ms.
- Phát hiện kèm (lỗi thật, nhỏ, không phải nguyên nhân của chập chờn): `<input id="fileAny">` nằm TRONG `#dropZone`, nên `input.click()` nổi bọt lên và `zone` gọi `input.click()` lần hai. `js/02_van_hanh.js` (`initCsvImportHandlers`): bỏ qua cú bấm xuất phát từ chính ô chọn tệp. Test khoá: cùng test bàn phím đếm `HTMLInputElement.prototype.click` bằng đúng 1 sau một lần Enter.
- Thêm `tests/test_giao_dien_sf_b_lo5.py` (5 ca): bản hồi quy nhỏ cho ST-B-006, ST-B-007 (CLB, học sinh), ST-A-001. Đếm lại tệp test: 388.

## 2026-11-23 — SF-B7: ST-A-001 (cảnh báo thiếu dữ liệu dưới các thẻ chế độ)

- `js/18_cai_dat.js` (`ux1aTaoThe`): thêm vùng `#ux1aCanhBao` (`role="status"`) dưới các thẻ chế độ (#ux1aChiXep, #ux1aChia100, #ux1aHuyChuong) và hàm `datCanhBao`; sau `update_workspace_config`, nếu `data.warnings` có `che_do_thieu_du_lieu` thì hiện câu của backend (`n_thieu_loai`, `n_buoi_thieu_tu_do`, `n_thieu_diem_san`, `n_huy_chuong_sai`, `che_do`), không có thì ẩn; đổi chế độ thì xoá cảnh báo cũ rồi vẽ lại theo lần lưu mới; "Hoàn tác" cũng cập nhật. `style.css`: `.ux1a-canh-bao`. Chữ từ `i18n_loi.js` của A, không có chữ mới.
- Test mới (đỏ trước): `tests_stress/b/test_b5_canh_bao_che_do.py` (thiếu dữ liệu thì có cảnh báo và hết khi đổi lại; đủ dữ liệu thì không có); bản hồi quy trong `tests/test_giao_dien_sf_b_lo5.py` (thêm ở SF-B8).

## 2026-11-23 — SF-B6: ST-B-007 (xoá CLB / học sinh đã có dữ liệu: xác nhận lần hai)

- `js/00_nen.js`: `hoiXacNhanXoaKem` / `boXoaKemBar` (thanh xác nhận `#xoaKemBar`, dùng kiểu `.run-confirm-bar`, không `confirm()` native; Esc hoặc "Huỷ" thì không gọi gì; con trỏ mặc định ở "Huỷ").
- `js/05_quan_ly.js`: khi `delete_club(id)` bị từ chối bằng `cannot_delete_club_referenced`, vẫn hiện thông báo lỗi như trước rồi hỏi lần hai; xác nhận thì gọi `delete_club(club_id, true)`. `xoaClbXong` dùng chung cho hai đường, báo số nguyện vọng bỏ, kết quả thành chưa có suất và tên tệp sao lưu (`backup_path`), làm mới dải "kết quả đã cũ" (`veXuatPanel`).
- `js/04_nhap_tai_cho.js`: tương tự cho `cannot_delete_student_matched` và `delete_student(student_id, true)` (`xoaHocSinhXong`); thanh hỏi bị gỡ khi mở học sinh khác.
- `i18n.js` (vi + en): `xoa_kem_clb_hoi`, `xoa_kem_hs_hoi`, `xoa_kem_nut`, `toast_xoa_kem_clb`, `toast_xoa_kem_hs` (không in hoa, không `{detail}`, tiếng Anh không dùng "you").
- Test mới (đỏ trước): 4 ca trong `tests_stress/b/test_b2_quan_ly.py` (CLB và học sinh: hỏi lần hai rồi xoá được; huỷ ở bước hai thì chỉ có đúng một lần gọi, dữ liệu và `run_history` nguyên; dải "kết quả cũ" bật); bản hồi quy trong `tests/test_giao_dien_sf_b_lo5.py` (thêm ở SF-B8).

## 2026-11-23 — SF-B5: ST-B-006 (chỉ tiêu CLB: báo đúng chữ ngay ở ô)

- `js/05_quan_ly.js`: bảng `UX2_LOI_CLB` thêm `club_capacity_not_integer` và `capacity_too_large` (mã backend của SF-A3) vào ô `clubFormCapacity`; bỏ kiểm phía trình duyệt `Number.isInteger(Number(capacity))` (báo sai chữ "phải lớn hơn 0" cho 1.5). Chữ lấy từ `i18n_loi.js` của A, nên không có chữ mới trong `i18n.js`.
- Test mới (đỏ trước khi sửa): `tests_stress/b/test_b2_quan_ly.py::test_b2_form_clb_chi_tieu_thap_phan_hien_dung_chu_o_o` (1.5 và số rất lớn); bản hồi quy trong `tests/test_giao_dien_sf_b_lo5.py` (thêm ở SF-B8).

## 2026-11-23 — SF-A5: PDF phiếu cả trường ≤ 30 s ở 3 000 em + báo tiến độ (ST-A-008)

- `giai_trinh.py`: bộ nhớ đệm theo CLB trong dữ liệu một buổi (`_nhan_cuoi_nho`, `_so_nhan`, `_chuan_clb_fa` nhớ kết quả; `_nguoi_nhan_cuoi`, đếm suất và quét `fa_rows` từng quét cả danh sách xếp cho MỖI nguyện vọng của MỖI em, nên chuẩn bị 3 000 phiếu tốn 4,7 s (Chia 100) / 6,8 s (Huy chương), nay 0,1 s). Kết quả không đổi: dữ liệu phiếu 3 000 em × 2 chế độ và 800 em × 2 chế độ so trước/sau bằng nhau từng trường (trừ `run_at`).
- `xuat_pdf.py` (`dung_pdf`): luồng trang chỉ nén Flate, tắt ASCII85 của reportlab trong lúc dựng (đặt `rl_config.useA85 = 0`, trả lại ngay cả khi lỗi); ~7 % nhanh hơn, tệp nhỏ hơn. `ngat_trang(khi_qua=None)` + `_tai_lieu_bao_tien_do`: gọi hàm báo sau mỗi ngắt trang.
- `phieu_giai_trinh.py` (`dung_phieu_pdf(..., khi_xong_em=None)`) + `api_xuat.py`: API mới `get_tien_do_xuat()` (chỉ đọc, KHÔNG lấy khoá ghi; mức giáo viên trong `phan_quyen.py`) trả `{dang_xuat, xong, tong, ten}`; `xong`/`tong` đếm học sinh, cộng dồn qua các lớp khi `theo_lop=True` (`ten` = lớp đang dựng). Xuất xong hoặc lỗi thì về trạng thái rảnh. Khung giao diện (B) hỏi định kỳ để hiện thanh tiến độ.
- Đo (mô phỏng, máy cloud 4 nhân, một PDF cả trường): 800 em 6,5 / 5,8 s; 3 000 em 26,3 s (Huy chương) / 24,3 s (Chia 100); trước SF-A: 68-76 s. Số trang không đổi (5 902 ở 3 000 em Chia 100; 1 578 ở 800). Chia theo lớp tuần tự không nhanh hơn một tệp (thời gian tuyến tính theo số phiếu), nên nhanh hơn nữa cần dựng song song nhiều tiến trình: chưa làm (xem tệp bàn giao).
- Test mới: `tests/test_sf_a_5.py` (9 ca). Bỏ nhánh `xfail` ST-A-008 ở `tests_stress/a/test_a4_exports_timing.py` (nay là `assert` ≤ 30 s).

## 2026-11-23 — SF-A (sửa CI 2): kiểm toàn vẹn không chờ khoá

- `api_chung.py` (`kiem_toan_ven_db`): chờ khoá 0,2 s (trước 5 s) rồi bỏ qua; CSDL đang bị khoá ngoài thì `run_pipeline` / `reset_data` vẫn báo `csdl_dang_ban` dưới 7 s (`tests/test_a13_11_stress.py` đỏ trên CI: 8-10 s).

## 2026-11-23 — SF-A (sửa CI): chữ cảnh báo mới theo luật văn phong, bản chụp chữ ws_nhan

- `i18n_errors.py`: bỏ `{detail}` thô và chữ IN HOA nhấn mạnh khỏi `csdl_hong_can_khoi_phuc`, `so_nhap_canh_bao_giu_diem`, `so_nhap_canh_bao_o_bo_qua` (`tests/test_van_phong_tu_nhien.py`). `tests/test_ws_nhan.py`: ba câu đổi chủ ý (`csv_student_id_case_conflict`, `cannot_delete_club_referenced`, `cannot_delete_student_matched`) vào `SUA_CO_Y`; bảy mã mới vào `MA_MOI_SAU_ANH_CHUP`.

## 2026-11-23 — SF-A4: PDF phiếu cả trường nhanh hơn ~1,8-2 lần (ST-A-008, một phần)

- `xuat_pdf.py`: ô bảng là chuỗi tự xuống dòng bằng `simpleSplit` (cache theo chữ + bề rộng cột; khoảng trắng gộp như `Paragraph`; ô có từ dài hơn cột vẫn dùng `Paragraph` để cắt từ) thay cho `Paragraph` mỗi ô; `Paragraph` của khối dùng chung nhớ kết quả `wrap` theo bề rộng (dựng lại `blPara` nếu `split` đã xoá).
- Đo (mô phỏng, máy cloud, phiếu cả trường một PDF): 800 em 18,8 s → 9,1 s; 3 000 em 68-76 s → 32,4 s (Chia 100) / 38,4 s (Huy chương) ở lần chạy stress cuối (lần đo đầu 40,6 s). Mục tiêu ≤ 30 s ở 3 000 em CHƯA đạt: phần còn lại là reportlab thuần Python (định dạng số, `drawString`, ghi PDF); xem "Needs Truong" trong tệp bàn giao. Số trang 800 em không đổi (1 589).
- Test mới: `tests/test_sf_a_4.py` (5 ca).

## 2026-11-23 — SF-A3: xoá có xác nhận, chỉ tiêu, đổi chế độ, biểu mẫu (ST-A-005, ST-B-007, ST-A-003, ST-B-006, ST-A-001, ST-A-007)

- `api_quan_ly.py`: `delete_student(student_id, xac_nhan_xoa_ket_qua=False)` chỉ chặn khi em có suất thật hoặc có nguyện vọng mà vẫn có dòng kết quả (em nhập nhầm không nguyện vọng xoá được); xác nhận thì sao lưu rồi xoá kèm dòng kết quả (lịch sử `run_history`/`fa_*` giữ nguyên, kết quả hiện tại thành cũ). `delete_club(club_id, xac_nhan_xoa_kem=False)`: xác nhận thì sao lưu, xoá nguyện vọng của CLB, dòng kết quả thành "chưa có suất". Mặc định chặn như cũ; thông báo `cannot_delete_*` nay nói rõ lối thoát. `create_or_update_club`: chỉ tiêu không nguyên (`club_capacity_not_integer`, thay cho "Hãy thử lại" + câu Python thô; số thực 1.5 không còn bị cắt thành 1) hoặc quá lớn (`capacity_too_large`).
- `so_nhap.py` (`TRAN_SUC_CHUA = 2**31-1`) + `api_nhap.py` (`import_clubs_csv`): chỉ tiêu vượt trần bị `so_nhap_chi_tieu_sai` ở cả xem trước lẫn nạp (trước: xem trước ổn, nạp vỡ `error_importing_clubs_csv`).
- `api_workspace.py` (`update_workspace_config`, `_canh_bao_doi_che_do`): data có thêm `warnings`; vừa bật Huy chương / Chia CLB theo loại mà dữ liệu CLB còn thiếu (Loại, CLB Tự do, điểm sàn, huy chương) thì báo `che_do_thieu_du_lieu`.
- `api_forms.py`, `api_forms_nap.py`: gọi `forms_dot.nap_mau_forms()` trước mọi `import` mô-đun của `mau_forms_thi_clb` (ST-A-007).
- `api_chung.py` (`kiem_toan_ven_db`): bỏ qua dòng vi phạm CHECK / NOT NULL của integrity_check (dữ liệu cũ, di trú cố ý không đụng) — chỉ hỏng cấu trúc mới là "hỏng" (sửa lỗi của SF-A2 làm vỡ `test_run_pipeline_reports_validation_errors`).
- `i18n_errors.py` + `i18n_loi.js`: `che_do_thieu_du_lieu`, `club_capacity_not_integer`, `capacity_too_large`; câu của hai mã `cannot_delete_*` sửa.
- Test mới: `tests/test_sf_a_3.py` (25 ca; chỉ tiêu, xoá em/CLB, đổi chế độ, biểu mẫu); các ca chỉ tiêu / xoá nằm trong `tests/test_sf_a_3.py`. Bỏ `xfail` ST-A-001, 003, 005, ST-B-006, ST-B-007.

## 2026-11-23 — SF-B2 (nốt): ST-B-009 (UI), ST-B-004 (hộp xác nhận kiosk)

- ST-B-009 (`js/14_giai_trinh.js` `moHs`, `js/16_tai_khoan.js` `window.tkMoHopTaoDau`, `i18n.js` `gt_hs_can_tai_khoan`): chưa có tài khoản thì "Chế độ học sinh" không dựng lớp phủ giả, báo và mở hộp tạo tài khoản quản trị (backend A trả `can_tao_tai_khoan`).
- ST-B-004 (`js/04_nhap_tai_cho.js`, `i18n.js` `kiosk_ma_khac_hoa_thuong`): "Nhập tại chỗ" hỏi lại khi mã chỉ khác hoa/thường với mã đã có (tìm bằng `search_students`; bấm Tạo lần hai thì tạo).
- Test cũ chỉnh theo luồng mới (cần tài khoản để vào chế độ học sinh): `test_giao_dien_gt1_hoc_sinh.py`, `_gt3_hoc_sinh.py`, `_gt4_man_hoc_sinh.py`, `_ux1_dieu_huong.py`, `_ux1b_phieu.py`; stress `test_b3_vai_tro.py` (nhánh chưa-có-tài-khoản chuyển thành khẳng định luồng mới). Test mới: 2 ca trong `test_giao_dien_sf_b_lo2.py`.

## 2026-11-23 — SF-B3 (một phần) + SF-B4: ST-B-005, 010, 012, 013

- ST-B-005 (`js/02_van_hanh.js`, `i18n.js` `so_nhap_bo_qua_tep`): thả nhiều tệp thì hàng đợi nói rõ tệp nào bị bỏ qua.
- ST-B-010 (`recovery.js`): bấm "Khôi phục" lần hai sau khi đã khôi phục xong không chạy lại (không thay câu thành công).
- ST-B-012 (`js/00_nen.js`): đổi ngôn ngữ thì đóng các thông báo đang hiện (chuỗi đã dịch sẵn, không dịch lại được).
- ST-B-013 (`style.css`, `index.html`): ≤900 px `.main` rộng bằng cột (hết co theo nội dung), `.scroll-x` thành khối chứa cho `.sr-only`, bảng CLB nằm trong `.scroll-x`.
- Chờ A: ST-A-001 (khung cảnh báo), ST-B-009, ST-B-004. Test mới: `tests/test_giao_dien_sf_b_lo4.py` (2 ca), thêm 2 ca vào `test_giao_dien_sf_b_lo2.py`; gỡ 4 xfail.

## 2026-11-23 — SF-B2 (một phần): ST-B-006, ST-B-011

- ST-B-006 (`js/05_quan_ly.js`, nút Lưu CLB): chỉ tiêu thập phân báo lỗi ngay ở ô chỉ tiêu (không gửi xuống backend); xoá dòng phản hồi cũ trước mỗi lần lưu.
- ST-B-011 (`js/075_workspace.js` `wsNhapZip`, `i18n.js` `ws_nhap_zip_loi`): nhập zip hỏng nói đúng nguyên nhân (backend vẫn trả `ws_du_lieu_sai`; chi tiết kỹ thuật giữ nguyên).
- Chờ backend của A: ST-B-009 (UI), ST-B-004 (hộp xác nhận kiosk). Test mới: `tests/test_giao_dien_sf_b_lo2.py` (2 ca); gỡ 2 xfail.

## 2026-11-23 — SF-B1: ST-B-001, ST-B-002, ST-B-008 (màn hình cũ)

- ST-B-001 (`js/09_the_xem.js`, `loadKetQuaTab`): tab Kết quả bỏ hàng của lần chạy trước ngay khi mở, hiện khung chờ nếu tải chậm.
- ST-B-002 (`js/18_cai_dat.js`, `ux1aApDungSong`): vẽ lại công tắc "Chia CLB theo loại" sau khi đổi chế độ.
- ST-B-008 (`i18n.js`, `ux1a_cau_canh_bao` vi/en): câu thanh "Việc tiếp theo" không còn hứa chặn chạy ("nên xem lại").
- Test mới: `tests/test_giao_dien_sf_b_lo1.py` (3 ca). `tests_stress/b/ho_tro.py`: `_doc_bang` bỏ qua hàng khung chờ (`.ux2-khung-hang`); gỡ 3 xfail.

## 2026-11-23 — SF-A2: an toàn (ST-A-006 CSDL hỏng, ST-B-009 khoá chế độ học sinh ở backend)

- `api_chung.py` (`kiem_toan_ven_db`): kiểm `PRAGMA integrity_check(1)` (không dùng `quick_check`: đo trên 8 ca lật byte thì 3 ca "row N missing from index" lọt quick_check). `api.py`: `PipelineAPI.__init__` từ chối mở CSDL hỏng (ném `sqlite3.DatabaseError` → `main.py` vào trang phục hồi); `run_pipeline` chặn ở Bước 00 bằng mã `csdl_hong_can_khoi_phuc` TRƯỚC sao lưu; `_backup_db` không chép trang hỏng (không đẩy bản tốt ra khỏi vòng 10 bản). `api_nhap.py` (`import_so_nhap`): cùng mã, trước mọi đọc/ghi. `recovery.py` (`_quick_check_ok`): dùng `integrity_check` để trang phục hồi không coi tệp hỏng chỉ mục là đọc được.
- `api_tai_khoan.py` (`vao_che_do_hoc_sinh`): chưa có tài khoản thì `{khoa: False, can_tao_tai_khoan: True}` (hợp đồng cũ giữ nguyên) để giao diện dẫn tới tạo tài khoản; có tài khoản thì khoá như cũ (đã khoá mọi hàm ngoài tra cứu, F5 không bỏ).
- `i18n_errors.py` + `i18n_loi.js`: mã mới `csdl_hong_can_khoi_phuc`.
- Test mới: `tests/test_sf_a_2.py` (6 ca); `tests/test_gt_tich_hop.py` thêm khẳng định `can_tao_tai_khoan`. Bỏ `xfail` ST-A-006.

## 2026-11-23 — SF-A1: nạp Sổ an toàn (ST-B-003, ST-A-004, ST-B-004 phần backend, ST-A-002)

- `so_nhap.py` (`_doc_sheet_hs`, `doc_so_nhap`): sheet học sinh báo thêm `co_cot_thi` (có cột điểm thi nào không) và `n_o_bo_qua` (ô có chữ nằm ở cột không có tiêu đề, tức không được đọc).
- `api_nhap.py` (`import_so_nhap`, `_canh_bao_so_nhap`, `xem_truoc_so_nhap`): sổ KHÔNG có cột điểm thi thì bỏ bước ghi đè ô thi/điểm — ô tick và điểm đã lưu được GIỮ, kèm cảnh báo `so_nhap_canh_bao_giu_diem`; sổ có cột mà bỏ ô thi đã lưu thì xem trước báo `so_nhap_canh_bao_mat_diem` (N); ô ở cột không tên báo `so_nhap_canh_bao_o_bo_qua`; xem trước báo mã học sinh chỉ khác mã đã có ở chữ hoa/thường (`csv_student_id_case_conflict`, câu chữ nói rõ "gần như trùng"); `import_so_nhap` sao lưu (`_backup_db`) trước khi ghi, hỏng sao lưu không chặn.
- `cau_hinh_ws.py` (`doc_cau_hinh(conn=)`), `api_workspace.py` (`_cfg_ws`): trong giao dịch chung, đọc cấu hình qua chính kết nối giao dịch, không mở kết nối thứ hai (gốc của `csdl_dang_ban` khi nạp sổ ~3 000 em, ST-A-002).
- `i18n_errors.py` + `i18n_loi.js`: ba mã cảnh báo mới, một câu sửa. `pyproject.toml`: per-file-ignores cho `tests_stress/**` (SIM115, B023, PLE2502/2515: ký tự độ rộng 0 là dữ liệu thử cố ý); bỏ import/biến thừa trong `tests_stress/a/`.
- Test mới: `tests/test_sf_a_1.py` (8 ca). Bỏ `xfail` ở ST-B-003, ST-B-004 (nhập sổ), ST-A-002, ST-A-004 trong `tests_stress/`.

## 2026-11-23 — ST2 (kế hoạch): stress test vòng 2, cố ý làm sập chương trình

- `docs/phien/ST2_GIAO_THUC.md` (kill -9, thiếu tài nguyên, fuzz chuỗi thao tác, cỡ cực lớn; fuzz HTTP, monkey test, backend chết dưới giao diện, chạy dài) và `docs/phien/SF_ST2_PROMPTS.md` (bốn prompt). Chỉ chạy sau khi SF đã gộp và CI xanh. Không đổi mã sản phẩm.

## 2026-11-23 — SF (kế hoạch): sửa toàn bộ lỗi stress test

- `docs/phien/SF_GIAO_THUC.md`: phân 21 lỗi ST-A/ST-B cho hai coder trên hai nhánh con (A: mã Python, B: giao diện), vòng lặp đỏ → xanh từng lỗi, điều kiện dừng (tests_stress 0 failed/0 xfail, CI xanh, trùng khít 3×20), kiểm chéo, một PR về nhánh mẹ. Không đổi mã sản phẩm.

## 2026-11-22 — ST (chuẩn bị thử nghiệm): sổ nhập đổi chế độ + giao thức stress test

- `du_lieu_test/tao_so_nhap_doi_che_do.py` → `du_lieu_test/SO_NHAP_DOI_CHE_DO_150HS.xlsx` (DỮ LIỆU MÔ PHỎNG, 150 em, 2 buổi × 7 CLB: 1 Tự do, 3 Giới hạn, 3 Tuyển chọn). Một sổ hợp lệ cho Chỉ xếp / Chia 100 / Huy chương và bật/tắt chia loại: huy chương 60/30/10 nằm trọn trong một quỹ (= 100). Nạp khi workspace đang ở chế độ Huy chương. Đã kiểm bằng API thật: 0 cảnh báo nhập, 8 lần đổi chế độ + 3 lần bật/tắt chia loại đều chạy được.
- `docs/phien/ST_GIAO_THUC.md`: giao thức stress test hai nhánh con (`-st-a` backend, `-st-b` giao diện), chỉ báo lỗi, không sửa mã sản phẩm. Không đổi mã sản phẩm, không thêm test vào `tests/`.

## 2026-11-24 — UX1F vào main: gộp nhánh `ux1-tich-hop` (sau UX5), sửa test theo giao diện mới

- Gộp `origin/claude/ux1-tich-hop` (UX1F-L1..L5: pypdf cho test PDF, phiếu PDF vừa một trang, giáo viên lưu PDF một em, MỘT ô Chọn lớp `#kqChonLop`) vào `main` đã có UX5. Xung đột chữ: `.github/workflows/tests.yml` (gộp cả `pytest-xdist` và `pypdf`), CHANGELOG.md, TIEN_DO.md, đếm tệp test (nay 392).
- Xung đột ngữ nghĩa với UX5A (git không báo): UX1F-L4 bỏ ô `#ux1bLop` để dùng `#kqChonLop`. Sửa test UX5A cho khớp: `tests/test_giao_dien_ux5a_l2.py` (danh sách điều khiển của khối Theo lớp), `tests/test_giao_dien_ux5a_l4.py` (bỏ `ux1bLop` khỏi danh sách id phải còn; chọn lớp bằng `#kqChonLop`).
- Hai test CÓ SẴN lỗi trên `main` (không do UX1F): `tests/test_ux1i_i3_phieu_bao_cao.py::test_giao_vien_in_phieu_lop_pdf_mot_lan_bam_sau_khi_vao` và `::test_giao_vien_bao_cao_tong_hop_pdf_mot_lan_bam`, vì UX5A-L2 gập các nút này vào nếp "Báo cáo và phiếu in". Sửa test: mở nếp (`#ux1bThemTom`) trước khi bấm. Chỉ đổi test, không đổi mã sản phẩm.

## 2026-11-23 — UX5B-FIX1 (checker vòng 1): không mất điểm im lặng khi bấm "‹ Danh sách"

- `js/06_cham_diem.js`, `index.html`, `i18n.js`: ô điểm nhớ giá trị đã lưu (`data-cu`); có điểm chưa lưu thì hiện "• Chưa lưu" (`#chuaLuuDiem`) cạnh nút Lưu điểm và nút "‹ Danh sách" bấm lần đầu chỉ cảnh báo (khoá mới `ux5b_diem_chua_luu_canh_bao`, vi + en), bấm lại trong 4 giây mới bỏ; lưu xong thì hết dấu và quay lại không hỏi. Chữ cảnh báo là chữ mới ngoài bảng duyệt (Truong cân nhắc).
- Test mới trong `tests/test_giao_dien_ux5b_l3.py` (+2).

## 2026-11-23 — UX5B-L4: test Hick + Von Restorff cả ba thẻ, vai quản trị và giáo viên; test cùng payload (MILESTONE 2)

- Chỉ test (không sửa mã sản phẩm): `tests/test_giao_dien_ux5b_l4.py` (11 ca): số ô ≤ 7 (Nhập nguyện vọng: quản trị ≤ 7, giáo viên ≤ 6, trạng thái "đã chọn một em"; Nhập điểm: danh sách ≤ 7, đang chấm ≤ 2), tối đa một nút vàng mỗi thẻ, không nút đỏ, không nút bị làm mờ thay vì ẩn, giáo viên không thấy thẻ Xếp CLB/Tạo mới/điểm quyết tâm; test từ cấm và chữ trần "i"; "cùng payload": ba lần Lưu gọi đúng `submit_test_selection`, `submit_preferences`, `submit_wharton` (giáo viên: hai lần đầu) với đúng tham số, Lưu Bước 1 không kéo theo lưu Bước 2. Cách đếm: ngoài hàng bảng, ngoài dữ liệu dạng danh sách (thẻ kết quả tìm và phân trang, hàng thứ tự nguyện vọng, lưới CLB) và nút "Sửa" của mục gập (điều hướng giữa các bước). Số đo là dữ liệu MÔ PHỎNG.

## 2026-11-23 — UX5B-L3: thẻ Nhập nguyện vọng (ba bước là ba mục gập) và Nhập điểm (Hick + Von Restorff)

- `index.html`, `js/04_nhap_tai_cho.js`, `js/06_cham_diem.js`, `js/00_nen.js`, `i18n.js`, `style.css` (khối `/* UX5B */`): D2 ba bước là ba mục gập, MỘT mục mở (nút Lưu của mục đó là nút vàng duy nhất); mục gập còn dòng "Đã lưu: …" hoặc "• Chưa lưu" + nút "Sửa"; Lưu Bước 1 thì Bước 2 tự mở, Lưu Bước 2 thì Bước 3 (nếu có) tự mở. Ba lời gọi lưu giữ riêng, tham số y như cũ.
- D3: giáo viên không thấy mục "Điểm quyết tâm" (`data-quyen="quan_tri"` trên `#fbWhartonStep`) và thấy câu mô tả cũ; quản trị thấy bản "Tìm …". D6: "Xoá hết" chỉ hiện khi đã có nguyện vọng. "Tạo {person_l} mới ▾" thành mục gập (`#ux5bTaoMoi`, giữ id ba ô và nút Tạo); `ux2DiToi` mở mọi `<details>` chứa ô cần đưa con trỏ tới. Nút "i" của khối quyết tâm đọc "Giải thích".
- Nhập điểm: dòng trạng thái `#ux5bTtDiem`, nút vàng "Chấm tiếp" ở CLB đầu tiên chưa chấm xong, D4 nút `#btnScoringQuayLai` (đang chấm một CLB thì danh sách lui đi).
- Khoá i18n mới `ux5b_*` (vi + en); đổi tại chỗ `fallback_step0_title`; ghi vào `SUA_CO_Y` của `tests/test_ws_nhan.py` (ghi chú UX5B, không nới lỏng).
- Test mới: `tests/test_giao_dien_ux5b_l3.py` (13); `tests/_mo_muc.py` (mở đúng bước trước khi thao tác). Test cũ chỉnh vì UI đổi: 15 tệp giao diện (mở đúng bước/mục gập, chờ lưới ở trạng thái `attached`), `test_giao_dien_t3_l1.py` (nút "Chấm tiếp"). Số ô (ngoài danh sách dữ liệu và nút "Sửa"): quản trị 7, giáo viên 6 (trước: 27 và 23). Số đo là dữ liệu MÔ PHỎNG.

## 2026-11-23 — UX5B-FIX-CI (sửa CI nền run #1443, commit L2 8441218)

- Nguyên nhân gốc 1: L2 đổi chữ catalog `i18n.js` (`import_panel_title`, `import_hint`, `health_panel_title`, `btn_validate`, `health_panel_hint`, `steps_panel_title`, `btn_toggle`) nhưng chữ dự phòng trong `index.html` còn bản cũ → `tests/test_t3_l1_chu_du_phong.py` đỏ (Linux 4/6, Windows 5/9). Sửa: `index.html` khớp catalog.
- Nguyên nhân gốc 2: `pipeline_desc` mới không còn chỗ giữ của ngành, nên `tests/test_ws_nhan_giao_dien.py` (2 ca) đòi câu mô tả cũ (Linux 6/6). Sửa test: kiểm tên bước `step_title_rbda` ("Xếp nhân viên vào dự án" / "Place employees in projects") để vẫn chứng minh từ của ngành lên màn hình. Không nới lỏng.

## 2026-11-23 — UX5B-L2: thẻ Xếp CLB (Hick + Von Restorff); đã nhập `origin/main` (MT2) trước

- P0: gộp `origin/main` (có MT2) vào nhánh; xung đột `CHANGELOG`, `CLAUDE_CHI_TIET`, `TIEN_DO` (giữ hai bên), `index.html`, `style.css` (giữ công tắc MT2 và thẻ UX4/UX5A). CI run #1435 xanh.
- `index.html`, `js/02_van_hanh.js`, `js/05_quan_ly.js`, `i18n.js`, `style.css` (khối `/* UX5B */`): dòng trạng thái `#ux5bTtPipeline` (nhập sổ / có tệp chờ / đã nạp N / đã xếp xong); mục gập "Tuỳ chọn khi chạy" (`#nangCao`) giờ chứa mã bốc thăm, dòng khoá bốc thăm và "Buổi sẽ xếp"; chọn một phần buổi thì dòng nhắc `#ux5bBuoiTom` hiện ngoài mục gập; danh sách cảnh báo trong `#healthChiTiet` (tự mở khi có mục nghiêm trọng). Số ô thấy được: 3 / 5 / 7 (trước 3 / 8 / 10). Chữ đổi theo bảng UX5B §2.1; nút "Chạy" và mọi `id` giữ nguyên, không đụng backend.
- Ghi chú: câu "{n} cảnh báo, {s} nghiêm trọng" đã có sẵn ở `#healthSummary`; mục gập chỉ mang nhãn "Xem chi tiết" (khoá `ux5b_xem_chi_tiet`) để không lặp hai lần.
- Test mới: `tests/test_giao_dien_ux5b_l2.py` (8), dùng `tests/_ux5b_chung.py`. Test cũ chỉnh vì UI đổi (mở `#nangCao` trước khi thao tác chip/khoá bốc thăm; nhãn "Kiểm tra lại"); `test_ws_nhan.py`: `SUA_CO_Y` ghi chú UX5B.

## 2026-11-23 — UX5B: Truong duyệt MILESTONE 1; prompt tự động L2-L4

- Chỉ tài liệu: ghi duyệt M1 (từ ngữ, D1-D6, câu hỏi mở theo mặc định) trong `docs/ke_hoach/ux/UX5B_TU_NGU.md`, hồ sơ nhánh, `TIEN_DO.md`; thêm `docs/phien/UX5B_L2_L4_AUTO_PROMPT.md` (P0 nhập main, L2-L4, checker tự động, vòng CI). Không đổi mã.

## 2026-11-22 — Sửa CI đỏ trên nhánh UX5B (run #1401): gộp bản sửa UX5A, bỏ chạy đua trong một test

- Nguyên nhân: nhánh UX5B rẽ ra từ `edf7526`, trước 16 commit sửa của UX5A (trả từ về "Chỉ tiêu" / "Suất ưu tiên", nút 44px, chữ dự phòng `index.html`, số tệp test trong tài liệu). Nền UX4 có chữ mới nhưng test đòi chữ cũ nên 7 lỗi ở Linux 1-6 và Windows 3, 5 (`test_giao_dien_ux2_nut`, `ux1_nhap_so`, `sg2_diem_quyet_tam`, `t3_l3`, `fa_quan_ly`, `ux1_tiep_theo`, `fg8_cau_chu`, `t3_l1_chu_du_phong`, `a13_12_tai_lieu`).
- Cách sửa: gộp `claude/ux5a-ket-qua-de-hieu` vào nhánh (chỉ xung đột `CHANGELOG.md`, `TIEN_DO.md`; giữ cả hai bên). Không sửa mã ngoài bản gộp.
- Lỗi riêng: `tests/test_giao_dien_a13_10_nhan.py::test_nhan_moi_en_co_mat_nhan_cu_het` chỉ chờ tiêu đề h2 đổi sang tiếng Anh, còn bảng Tổng quan vẽ lại sau khi gọi lại API nên test chụp chữ lúc bảng còn tiếng Việt (đỏ ổn định ở máy chậm/nhanh khác CI). Thêm bước chờ bảng có "By test score".

## 2026-11-22 — UX5B-L1: kiểm kê + bảng từ ngữ + bản đồ lựa chọn (Xếp CLB, Nhập nguyện vọng, Nhập điểm)

- Chỉ tài liệu: `docs/ke_hoach/ux/UX5B_TU_NGU.md` (số ô và số nút vàng đo bằng Chromium thật, vai quản trị và giáo viên; bảng từ ngữ; bản đồ lựa chọn; sáu quyết định D1–D6) và ba ảnh hiện trạng trong `docs/ke_hoach/ux/anh/ux5b/`. Chưa sửa mã. Chờ Truong duyệt (MILESTONE 1).
- Phát hiện chính: Nhập nguyện vọng có 3 nút vàng cùng một màn (27 ô; giáo viên 2 vàng, 23 ô); Xếp CLB có 2 vàng khi có tệp chờ; giáo viên thấy ô điểm quyết tâm nhưng không có nút Lưu.

## 2026-11-22 — Sửa test đỏ trên nhánh UX5A (Truong chọn B2: giữ từ cũ "Chỉ tiêu" / "Suất ưu tiên")

- Từ giao diện: trả `ux4_so_cho`, `ux4_cho_rieng`, `ux4_cho_rieng_cot`, `dc_thuong`, `dc_du_tru` và họ `du_tru_*`, `dem_suat`, `kpi_du_tru_thua`, `legend_*` về chữ cũ; bỏ 7 dòng đổi chữ tương ứng trong `tests/test_ws_nhan.py`; `index.html` đồng bộ chữ dự phòng với `i18n.js` (26 chỗ).
- Lỗi thật: nút "mở tính năng" ở khung lỗi chạy không mở tab "Cách xếp" (`wsMoTinhNangDangMo`, js/075_workspace.js); nút `tkNutMoHop` cao 36 px (nay ≥ 44 px, style.css); quy tắc `.panel:has(details.menu-khac[open])` đặt trước khối UX2-L8.
- Test cập nhật: `test_giao_dien_ux1_tiep_theo.py` (nút "Xử lý" là nút cảnh báo từ UX4), `test_giao_dien_ux4_l3.py`, `test_giao_dien_ux5a_l3.py`/`l4.py` (bỏ cấm chữ "suất"), số tệp test trong `CLAUDE_CHI_TIET.md`.
- Test cập nhật theo chữ mới của UX4/UX5A (chưa có lệnh trả chữ, Truong có thể đổi ý): `test_giao_dien_fg8_cau_chu.py` ("Một buổi chung"), `test_ux1i_i2_xp1_trong_menu.py` ("Xuất tệp khác ▾").

## 2026-11-22 — UX5A giai đoạn 2: soát tổng thể, đo lại, sửa lỗi

- Lỗi tìm khi kiểm tay bằng Chromium: menu "Báo cáo và phiếu in ▾" bị khung bên dưới đè; dòng "Chọn thêm tệp để xuất" dính sát hàng nút. Sửa trong `style.css` (`.panel:has(details.menu-khac[open])` nổi lên; margin cho `summary`).
- Hai test cũ do UX5A đổi: `test_giao_dien_xp1_xuat_pdf.py` (nhãn menu), `test_giao_dien_fa_gap5_phan_hoi.py` (câu "khó nhất" nay trong nếp "Thêm ý kiến").
- Test mới: `tests/test_giao_dien_ux5a_loi.py` (7 ca: menu không bị đè × 2 vai, menu xuất, khoảng cách, tiếng Anh × 4).
- Báo cáo: `docs/ke_hoach/BAO_CAO_SOAT_MA_UX5A.md` (số đo trước/sau, 12 test đỏ có sẵn từ UX4, điểm còn mở). `kiem_nhanh.py` 7/7.

## 2026-11-22 — UX5A-L4: thẻ Kết quả + Chi tiết cho giáo viên, bài test Hick / Von Restorff / từ cấm

- Không đổi mã sản phẩm: lô này khoá hành vi bằng test, cho cả quản trị lẫn giáo viên. Giáo viên: không thấy phần `data-quyen="quan_tri"`, không có nút chết, vẫn tới tra cứu, "Theo lớp", "Xuất theo lớp", báo cáo (≤ 2 lần bấm).
- Test mới: `tests/test_giao_dien_ux5a_l4.py` (13 ca: một nút vàng + không đỏ + ngân sách tổng mỗi thẻ × 2 vai, từ cấm × 2 thẻ × 2 vai, id còn nguyên, nút của quản trị ≤ 2 lần bấm). Banner cảnh báo không vàng.
- Không đổi backend.

## 2026-11-22 — UX5A-L3: thẻ Chi tiết và xuất tệp (đúng một nút vàng, bỏ "suất"/"Chọi", gợi ý gọn, nút theo hàng đã chọn)

- Chữ: "Tải kết quả về máy" (tiêu đề khung xuất), "Chọn thêm tệp để xuất", menu "Xuất tệp khác ▾"; "suất" → "chỗ dành riêng/chỗ thường" ở chú giải, khung "Chỗ dành riêng đã dùng", số đếm và dòng tóm tắt; "Chọi cao nhất" → "Nhiều học sinh muốn nhất"; dòng mục tiêu "Được vào CLB mình chọn đầu tiên: x%". Khoá mới `ux5a_nhom_chi_tiet`, `ux5a_xuat_canh_bao` (khoá cũ `xuat_canh_bao_diem` giữ cho thẻ Nhập tại chỗ). Bỏ đề xuất đổi "Học sinh trên mỗi chỗ" (cũ đã rõ).
- Bố cục: tiêu đề nhóm "Số liệu chi tiết" trên 7 khung gập; gợi ý huy chương chuyển vào trong menu "Xuất tệp khác"; chỉ còn một đoạn gợi ý + một dòng cảnh báo đỏ trong khung xuất; "Chạy vòng 2" và "Gửi khiếu nại" thành nút thường (D2) → đúng một nút vàng ("Xuất kết quả (Excel)").
- D4: "Xuất CSV học sinh đã chọn", "Bỏ chọn" và ô tick "Hồ sơ học sinh đã chọn" ẩn tới khi tick ít nhất một em (vẫn giữ id; `disabled` giữ nguyên).
- File: index.html, style.css, i18n.js, js/03_ket_qua.js. Không đổi backend; `kiem_nhanh.py` 7/7.
- Test mới: `tests/test_giao_dien_ux5a_l3.py` (12 ca). Test cũ sửa có chủ: `test_giao_dien_ux1_ket_qua.py` (nhãn menu), `test_ws_nhan.py` (`SUA_CO_Y`, nhãn UX5A, 11 khoá).

## 2026-11-22 — UX5A-L2: thẻ Kết quả (một nút vàng, nếp "Báo cáo và phiếu in", chữ dễ hiểu)

- "Tải bảng này (Excel)" là nút vàng duy nhất của thẻ; "Khoá máy cho học sinh tự tra cứu" (trước là vàng) thành nút thường (D1). "Gửi" ở khung phản hồi thành nút thường (D2).
- Khung "Theo lớp và báo cáo": 5 → 3 điều khiển; "Báo cáo tổng hợp", "In phiếu cả lớp", "Báo cáo tổng hợp (PDF)" vào nếp `ux1bThemMenu` (id nút giữ nguyên, 2 lần bấm).
- Chữ: `kq_desc`, `gt_tim_ph`, `ux1b_ma_tra_cuu`, `gt_che_do_hs`, `gt_buoc_3`, `ux1b_bao_cao_hint`, `ph_tieu_de`, `ph_cau_kho` đổi tại chỗ; khoá mới `ux5a_gt_mo_ta`, `ux5a_ux1b_them`, `ux5a_kq_mo_bang`, `ux5a_ph_them`. `kq_desc` giữ cụm "bảng này"/"tra cứu" (test GT4 đòi). O1: câu "khó nhất" của khung phản hồi vào nếp "Thêm ý kiến ▾".
- File: index.html, style.css, i18n.js. Không đổi backend; `kiem_nhanh.py` 7/7 (cần `git fetch origin main` để có nhánh so sánh).
- Test mới: `tests/test_giao_dien_ux5a_l2.py` (+ `tests/_ux5a_chung.py`, 9 ca: ngân sách Hick, một nút vàng, nếp báo cáo, chữ, EN). Test cũ sửa có chủ: `test_giao_dien_ux1b_vai_gv.py` (báo cáo nay 2 lần bấm), `test_giao_dien_ux1b_l5c.py` (nhãn "Mã tra cứu…").
- Đã có sẵn từ UX4, không phải của lô này: `test_giao_dien_t3_l3.py::test_chu_giao_dien_dung_chu_cua_so_nhap_khong_con_du_tru` đỏ (đòi "Chỉ tiêu" trong thẻ Quản lý); xử lý ở giai đoạn 2.

## 2026-11-22 — UX5A-L1: đo thẻ Kết quả + Chi tiết và xuất tệp, bảng từ ngữ, bản đồ lựa chọn (chưa có mã)

- Tài liệu `docs/ke_hoach/ux/UX5A_TU_NGU.md`: số điều khiển nhìn thấy hiện nay (quản trị và giáo viên, nếp đóng/mở), sáu quyết định D1–D6 kèm mặc định, bảng từ ngữ VI/EN, bản đồ lựa chọn (một nút vàng mỗi thẻ).
- Không đổi mã, không đổi backend. Chờ Truong duyệt (MILESTONE 1) trước khi làm L2.

## 2026-11-22 — UX4-L4: tab Cách xếp (một câu hỏi, "Tuỳ chỉnh thêm", "Thử cách xếp này")

- Câu hỏi MT1 thành "Khi CLB hết chỗ, ai được xét trước?" với ba thẻ "Điểm bài thi cao hơn · Bốc thăm · Dành chỗ cho một nhóm" (quyết định D1: không dựng bộ thẻ thứ hai; vẫn lưu qua `chon_muc_tieu` có Hoàn tác). Nút "Thay đổi…" ẩn (id giữ), thay bằng mục gập "Tuỳ chỉnh thêm" (`#ux1aNangCao` lại là `<details>`, chỉ chứa bảng Tiêu chí). Thẻ mặc định "Chia 100 điểm" mang nhãn "Đề xuất".
- Ba ô chọn cũ (`gt2TcPriority/TierMode/ScoreScope`) giữ nguyên giá trị gửi đi; nhãn và tiêu đề đọc dễ hiểu theo mã (`gt2TcChu` + khoá `ux4_tc_*`, không sửa `tieu_chi.py`); ô không áp dụng thì ẩn (`gt2TcAnHien`): chọn "điểm" thì ẩn cách dùng nhóm + danh sách nhóm, chọn "nhóm" thì ẩn phạm vi điểm. Lưu đi cùng ba giá trị như trước (test so payload).
- Thử cách xếp: nút vàng duy nhất "Thử cách xếp này" (tự so với lần chính thức gần nhất như trước); hai ô chọn lần chạy, So sánh/Xuất và danh sách "Dùng cách xếp này" vào mục gập "So sánh với lần khác"; ba bước hướng dẫn ẩn. Tên lần chạy "Xếp chính thức lần {id} (dd/mm/yyyy HH:mm)" / "Thử lần {id} (...)".
- Chữ tuỳ chọn: Điểm quyết tâm (giờ khoá dd/mm/yyyy, "Tự cộng cho đủ 100", "Có thi / Không thi", nút "Giải thích" thay chữ "i"), Điểm chuẩn ("Theo điểm thi / Theo điểm quyết tâm", "Chưa có ai", "Chưa cần điểm (còn n chỗ trống)"). Chưa làm ngân sách Hick cho hai khung này (tuỳ chọn).
- File: index.html, style.css, i18n.js, js/05_quan_ly.js, js/15_tieu_chi.js, js/18_cai_dat.js, js/19_muc_tieu.js. Không đổi backend; `kiem_nhanh.py` 7/7.
- Test mới: `tests/test_giao_dien_ux4_l4.py` (9 ca: ngân sách Hick, một nút vàng, ô ẩn theo lựa chọn, nhãn, payload lưu 4 tổ hợp, chữ cấm + bất biến 2, ngày giờ). Test cũ sửa có chủ đích: gt2_thu, gt2_tieu_chi, gt4_tieu_chi (mở hai mục gập; tên lần chạy; "Không dùng"), mt1 (tên thẻ, câu hỏi), ux1_cai_dat ("Đề xuất", `ux1aMoNangCao`), ux1_dieu_huong, a13_10_diem_chuan, a13_10_nhan, diem_chuan (nhãn mới, "Chưa có ai"), wharton_quan_ly ("Đã khoá từ", "Kind of points"), xoa_du_lieu; `test_ws_nhan.py` (`SUA_CO_Y`, UX4).
- Bỏ qua so với bảng L1: dòng "Với lựa chọn này:" trước dòng tác động của MT1 (nhiều test MT1 so đúng chữ); `test_a13_10_nhan::test_nhan_moi_en_...` có lúc chớp đỏ (vẽ lại bảng sau khi đổi ngôn ngữ), chạy lại thì xanh.

## 2026-11-22 — UX4-L2 + L3: thẻ Quản lý dễ hiểu (luật Hick + Von Restorff), chỉ giao diện và chữ

- L2 (cấu trúc): dải tab còn 4 mục "Danh sách CLB · Học sinh · Cách xếp · Thêm ▾"; Điểm quyết tâm*, Điểm chuẩn*, Bảng điều khiển* và "Làm lại từ đầu" nằm trong "Thêm ▾" (id và `data-ql-tab` giữ nguyên; `rbda_ql_tab_con` cũ vẫn mở đúng khung). Khung Cài đặt (thẻ MT1) và Tiêu chí/Thử chuyển vào tab Cách xếp, bỏ mục gập "Nâng cao" (`#ux1aNangCao` thành `div`). Mỗi tab con có một dòng mục đích và một dòng trạng thái (`#qlTtClb`, `#qlTtHs`, `#qlTtCachXep`, `#qlTtDuLieu`). Nút thanh "Việc tiếp theo" đổi từ vàng sang kiểu cảnh báo (`.btn-canh-bao`); "Lưu tiêu chí" và hai nút xoá điểm quyết tâm của tất cả thành nút thường (đỏ chỉ còn ở "Làm lại từ đầu").
- L3 (CLB + Học sinh): form CLB còn Tên, Số chỗ, Buổi (ô thả xuống: "Một buổi chung", các buổi đã có, "Thêm buổi mới…") và "Lưu CLB"; Mã (tự điền từ tên, không ghi đè mã đã có), Chỗ dành riêng, Nhóm gập trong "Thêm tuỳ chọn" (tự mở khi sửa CLB hoặc khi có lỗi ở các ô đó). Cột buổi có nhãn "Buổi sinh hoạt". Học sinh: nút Gán (vàng) và Xuất chỉ hiện khi đã chọn ≥ 1 em ("Đã chọn n học sinh"); "Sắp xếp" vào "Thêm tuỳ chọn". Nút ở trạng thái rỗng dẫn tới ô Tên.
- File: index.html, style.css, i18n.js, js/00_nen.js, js/03_ket_qua.js, js/05_quan_ly.js, js/09_the_xem.js, js/18_cai_dat.js, js/19_ux1b_gv.js. Không đổi backend/API/schema; `kiem_nhanh.py` 7/7 (so với nhánh gốc 7e9d673 vì máy không có `origin/main`).
- Test mới: `tests/test_giao_dien_ux4_l2.py` (7 ca), `tests/test_giao_dien_ux4_l3.py` (7 ca); trợ giúp `tab_ql` trong `tests/_trinh_duyet.py`.
- Test cũ sửa có chủ đích (cấu trúc/chữ mới, đi qua "Thêm ▾" hoặc "Thêm tuỳ chọn" hoặc tab Cách xếp): test_giao_dien_quan_ly_tab_con, ux1_dieu_huong, ux1_cai_dat, mt1, mt1_bang_loai, ux1b_l5c, gt2_thu, gt2_tieu_chi, gt4_tieu_chi, fa_gap8_dashboard, a13_8_quan_ly, a13_10_diem_chuan, a13_10_nhan, a13_12_ql_diem_chuan, a14_lop, diem_chuan, diem_quyet_tam_gon, doi_ngon_ngu, loi_chan_gon, sg9_nut_ban, t3_l0, t3_l1, t3_l2_van_hanh, ux2_chuyen_canh, ux2_loi_o, ux2_rong, ux_xuat, wharton_quan_ly, xoa_du_lieu, test_khoi_dong_backend; `test_ws_nhan.py` (`SUA_CO_Y`, chú thích UX4).
- Đã có từ trước (không do UX4): `tests/test_giao_dien_ux2_nut.py::test_moi_nut_nhin_thay_co_vung_bam_44px` đỏ ở nhánh gốc 7e9d673 (`tkNutMoHop` 216×36).
- Khác bảng từ ngữ L1: dòng trạng thái Học sinh chỉ ghi "{n} học sinh" (số "đã có nhóm" cần thêm API); thêm dòng trạng thái cho "Làm lại từ đầu".

## 2026-11-22 — MT2-CI1: vùng bấm 44 px của nút khối tài khoản ở thanh bên

- CI (PR #28, shard Linux 1/6) đỏ 5 ca `test_giao_dien_ux2_nut.py::test_moi_nut_nhin_thay_co_vung_bam_44px[*]` (`tkNutMoHop 216x36`). Nguyên nhân gốc: mã UX3 trên nhánh này (commit 91a5453, khối tài khoản thành lưới hai cột) để nút `#tkNutMoHop` cao 36 px; điểm thử cách tâm 21 px rơi vào `.sidebar-footer` (không phải nút). Không phải lỗi MT2.
- Sửa: `style.css` `.tk-thanh-ben .btn { min-height: 44px }`. Không đổi test, không đổi logic.
- Kiểm: 79 ca giao diện (ux2_nut, ux2_khung, gt3, gt4, ux1_dieu_huong, ux3_thanh_ben, mt2) đạt với Chromium thật, không bỏ qua.

## 2026-11-22 — MT2-FIX-R1-FIX: đếm lại số tệp test trong tài liệu

- `docs/ke_hoach/CLAUDE_CHI_TIET.md`: 378 → 379 tệp `test_*.py` (thêm `tests/test_mt2_r1_nap_loai.py`) để `test_ban_do_ma_so_tep_test_la_so_that` đạt. Không thêm/bớt tệp test.

## 2026-11-22 — MT2-FIX-R1: Sổ nhập / CSV nạp cột Loại khi "Chia CLB theo loại" bật

- Lỗi (checker, tái hiện): `chia_loai` bật, `fa_daa` tắt → cột Loại / Điểm sàn bị bỏ qua khi nạp (`fa_cot_bo_qua`), lần chạy sau bị chặn vì thiếu loại. Nguyên nhân: `api_nhap.py` cổng cột FA bằng `dung_fa_daa`.
- Sửa: `dung_chia_loai` thay `dung_fa_daa` ở (a) `import_clubs_csv` (đường duy nhất ghi cột CLB; Sổ nhập đi qua đó): cả bốn cột Loại, Điểm sàn, Tối thiểu, Sức chứa phòng, vì lớp loại dùng cả bốn khi chạy; (b) sheet "Giữ chỗ" khi nạp; (c) xem trước `_canh_bao_fa_xem_truoc`: chỉ kiểm loại, hồ sơ huy chương chỉ khi `fa_daa`; (d) câu nhắc "chế độ huy chương tắt" không còn bắn chỉ vì có cột Loại khi chia loại bật (cột Huy chương vẫn nhắc); (e) `api_xuat.py`: Sổ xuất mang cột loại và sheet Giữ chỗ khi chia loại bật, để nạp lại được. Việc của huy chương (chuẩn hoá Vàng/Bạc/Đồng, soát hồ sơ huy chương) vẫn chỉ theo `fa_daa`. Tắt và `fa_daa` cũ: đúng như trước. Không thêm cột (bất biến 7).
- Test mới: `tests/test_mt2_r1_nap_loai.py` (6 ca: Sổ FA mẫu 8/8 loại bằng workspace Huy chương, CSV, TẮT / fa_daa cũ giữ hành vi cũ, xem trước, xuất rồi nạp lại, chạy không còn thiếu loại).

## 2026-11-22 — MT2-L4: tài liệu "Chia CLB theo loại"

- Mục MT2 (L1 khoá `chia_loai`, L2 pipeline, L3 công tắc giao diện, L4 tài liệu). Tệp tài liệu: `HUONG_DAN_SU_DUNG.md` (mục 17 mới + mục lục), `docs/ke_hoach/SO_DANG_KY_33_MUC.md` (dòng và mục MT2), `docs/ke_hoach/CLAUDE_CHI_TIET.md` (đếm lại số tệp test: 378, để `test_ban_do_ma_so_tep_test_la_so_that` đạt). Không đổi cột Sổ nhập / CSV (bất biến 7).
- Câu nói "thẻ Cài đặt cho biết chia loại đang bật hay tắt" (mục 6 của thiết kế) KHÔNG làm: cần chữ theo trạng thái động, không phải đổi chữ nhỏ; công tắc đã có ghi chú riêng và chế độ Huy chương hiện "đang bật vì Huy chương".
- Test mới ở L4: không (chỉ sửa số đếm trong tài liệu). Mọi số đo trong tài liệu là dữ liệu MÔ PHỎNG.

## 2026-11-22 — MT2-L3 FIX 1: chữ chú thích loại "Giới hạn" ở bảng MT2 không nhắc huy chương

- Checker F5: chữ "i" của Giới hạn nói "xếp theo huy chương" dù chế độ chia loại không có huy chương. `ux1aVeSanSang` nhận `tuyChon.khoaGt` {loại: khoá chữ}; MT2 dùng `mt2_gt_GIOI_HAN` (vi + en: điểm quyết tâm nếu có, rồi bốc thăm). Khoá cũ `ux1a_ss_gt_GIOI_HAN` giữ cho chế độ Huy chương.
- Test mới: `test_chu_i_cua_gioi_han_khong_nhac_huy_chuong` (tests/test_giao_dien_mt2.py; 7 ca, chạy thật với Chromium, không bỏ qua).

## 2026-11-22 — MT2-L3: công tắc "Chia CLB theo loại" ở Quản lý › Câu lạc bộ

- Giao diện: khối `#mt2ChiaLoai` (index.html) đầu thẻ con "Câu lạc bộ": MỘT công tắc `#mt2CongTac` (mặc định TẮT), bật thì hiện bảng đặt loại `#mt2Bang` (dùng lại `ux1aVeSanSang`, thêm tuỳ chọn `giuBang` / `khoaConThieu`; lưu vẫn qua `dat_loai_clb`), tắt thì ẩn (loại vẫn nằm trong `clubs.loai`). Lưu `rules.chia_loai` qua `update_workspace_config` (chỉ quản trị); bấm đúp bị chặn; lỗi backend đưa công tắc về trạng thái thật. Chế độ Huy chương: công tắc khoá ở BẬT, bảng chỉ vẽ ở Cài đặt (không trùng id). Chữ mới `mt2_*` (vi + en, i18n.js); ghi chú nói rõ CLB Giới hạn bỏ qua điểm thi (phán quyết checker L2).
- Backend: `get_san_sang_loai` (đọc, không xét huy chương, dùng `fa_daa.kiem_loai_tu_csdl`); `get_data_health_report` chạy `kiem_loai_tu_csdl` khi chia loại bật mà không Huy chương (lỗi chặn "high" nên thanh "Việc tiếp theo" chỉ vào cảnh báo; cảnh báo "medium"); `list_clubs_admin` gửi cột loại khi `dung_chia_loai`.
- Test mới: `tests/test_mt2_l3_backend.py` (7 ca, gồm F4: cảnh báo không chặn hiện ở sức khoẻ và ở bước validate; bật→tắt→bật giữ `loai`; giáo viên bị chặn), `tests/test_giao_dien_mt2.py` (6 ca Chromium: mặc định tắt/ngân sách điều khiển, XSS tên CLB, lưu + cột Loại, bấm đúp, lỗi backend, Huy chương khoá). `kiem_nhanh` 7/7; trùng khít 60 ca.

## 2026-11-22 — MT2-L2: "Chia CLB theo loại" chạy trong pipeline, không cần huy chương

- `api.py` (`run_pipeline`): khi `dung_chia_loai` bật mà `fa_daa` tắt → kiểm loại CLB bằng `fa_daa.kiem_loai_tu_csdl` (mỗi buổi một CLB Tự do, mọi CLB có loại, Tuyển chọn có điểm sàn; lỗi chặn trước khi bốc/khoá/ghi), rồi chạy `fa_daa.chay_fa_daa` với `diem_wharton` hiệu lực: rỗng (chỉ xếp: điểm thi rồi bốc thăm) hoặc điểm quyết tâm hai quỹ (`chia_100`). Hai chốt `sanity_check_result` / `verify_stability` vẫn chạy trên đầu vào đã chuẩn bị; một giao dịch như cũ. `fa_daa` bật: đường cũ, không đổi.
- `fa_daa.chay_fa_daa(..., diem_wharton=None)` (mặc định = lấy từ huy chương, như cũ). Khoá ưu tiên không đọc hạng nguyện vọng (bất biến 2).
- Chạy thử / ước tính (`_giai_trong_bo_nho`) từ chối khi bật: mã mới `mt_thu_chua_ho_tro_loai` (cuối `i18n_errors.py`, đã sinh lại `i18n_loi.js`) — đường đó không qua lớp loại nên sẽ cho số sai.
- Đo bất biến 8 (dữ liệu MÔ PHỎNG, 30 em, 3 CLB, 12 seed × 2 chế độ): 0 cặp phá vỡ. Lý do lý thuyết: mỗi CLB dùng một thứ tự ưu tiên cố định theo từng em (điểm thi, điểm quyết tâm, bốc thăm) + chỉ tiêu, lọc điểm sàn chỉ loại cặp không hợp lệ → hàm chọn thay thế được; giữ chỗ dùng suất dự trữ mềm hai lượt.
- Test mới: `tests/test_mt2_l2_chay.py` (15 ca; gồm F1 dấu vân tay `fa_clb` khi bật, F2 `_luat_ap_dung` mang `chia_loai`). `kiem_nhanh` 7/7; trùng khít 3 bộ × 20 seed (60 ca).

## 2026-11-22 — MT2-L1: khoá luật `chia_loai` ("Chia CLB theo loại") — cấu hình + công tắc

- `rules.chia_loai` (bool, mặc định False) trong `LUAT_XEP_MAC_DINH` và `MAC_DINH_TRUONG_HOC`; kiểm bool trong `cau_hinh_ws._chuan_hoa`. Hiệu lực = `dung_chia_loai(rules)` = `chia_loai` HOẶC `fa_daa` (workspace Huy chương cũ chạy y nguyên). Không cần `wharton`.
- `_luat_de_ghi_hoac_bam` bỏ khoá khi False: chuỗi `run_history.luat_xep` và dấu vân tay của workspace cũ (kể cả `fa_daa`) giữ từng byte. Phần `fa_clb` của dấu vân tay nay theo `dung_chia_loai` (với `fa_daa` bật thì như cũ).
- `get_chia_loai` (api_quan_ly.py, quản trị) trả `{chia_loai, fa_daa, hieu_luc}` cho giao diện; `tieu_chi.py` / `api_tieu_chi.py` biết khoá mới. Thuật toán chưa đổi (L2).
- Test mới: `tests/test_mt2_l1_cau_hinh.py` (18 ca). `kiem_nhanh.py` 7/7.

## 2026-11-22 — UX3-L3: nhóm menu "Nhập tay" → "Nhập thủ công"

- `ux1a_nhom_nhap_tay` (vi) và chữ dự phòng trong index.html; bảng nhóm trong HUONG_DAN_SU_DUNG.md. Tiếng Anh giữ "Manual entry". Áp cho cả vai giáo viên và quản trị (cùng một nhãn).
- Test sửa có chủ đích: `tests/test_giao_dien_ux3_thanh_ben.py` (nhãn mới).

## 2026-11-22 — UX3-L2: sau khi xoá dữ liệu không còn hiện số liệu cũ

- Thẻ Nhập nguyện vọng vẫn hiện "Trang 1/15 · 120 học sinh" sau "Xoá toàn bộ học sinh": `.pagination-row { display:flex }` đè thuộc tính `hidden`. Thêm `.pagination-row[hidden] { display: none; }` (style.css) — áp cho cả phân trang thẻ Quản lý và điểm quyết tâm (vốn cũng không ẩn được).
- Khung "Tra cứu một học sinh" (thẻ Kết quả) vẫn giữ phiếu của em đã xoá. `noiNutXoa` (js/05_quan_ly.js) phát sự kiện `duLieuDaXoa`; js/14_giai_trinh.js nghe và bỏ phiếu đang xem, ô tìm, danh sách, danh sách lớp.
- Test mới: `tests/test_giao_dien_ux3_xoa_du_lieu.py` (2 ca, đỏ trước khi sửa).

## 2026-11-22 — UX3: thanh bên — đánh số nhóm theo nhóm đang hiện, khối tài khoản gọn

- Giáo viên không thấy nhóm "Nạp & xếp" nên menu từng bắt đầu ở "2. Nhập tay". Số nhóm nay do `capNhatNhomDieuHuong` (js/01_khung.js) điền vào `<span class="nav-nhom-so">` theo các nhóm đang hiện; chuỗi `ux1a_nhom_nap_xep/nhap_tay/ket_qua` (vi + en, i18n.js) bỏ tiền tố số. Quản trị vẫn thấy 1/2/3 như cũ.
- Khối tài khoản ở chân thanh bên (cả hai vai): dòng 1 tên + vai (cắt "…", có `title`), dòng 2 hai nút cùng cỡ (style.css `.tk-thanh-ben`, js/16_tai_khoan.js `veThanhBen`).
- Test mới: `tests/test_giao_dien_ux3_thanh_ben.py` (4 ca). Không đụng backend/thuật toán.

## 2026-11-21 — SM2-CI1: ảnh chụp chữ giao diện ghi nhận đổi chữ `import_hint` có chủ đích

- CI run 44911841737 (Linux 5/6, Windows 8/9): `tests/test_ws_nhan.py::test_moi_chuoi_giao_dien_mac_dinh_giong_het_anh_chup` đỏ vì `import_hint` (vi + en) đổi ở SM2-L2. Thêm mục `("ui", "import_hint")` vào `SUA_CO_Y` (cách các mục trước ghi chữ đổi có chủ đích); mọi chuỗi khác vẫn phải trùng ảnh chụp.

## 2026-11-21 — SM2-FIX1: từ điển cột chỉ ghi ở từ vựng trường học (checker lỗi 1)

- `so_nhap.ghi_so_nhap(day_du=True)`: bảng TỪ ĐIỂN CỘT viết bằng từ vựng trường ("1. CLB", "Mã HS", "học sinh") nên chỉ ghi khi tên sheet và tiêu đề cột là mặc định của trường; workspace nhãn riêng (vd. công ty "1. Dự án" / "2. Nhân viên") vẫn đủ cấu trúc nhưng không có từ điển, để không chỉ tới sheet / cột không có trong tệp. Sổ mẫu trường học không đổi (băm FG-2, T1a xanh).
- Test mới trong `tests/test_sm2_mot_so_mau.py`: `test_tu_dien_khong_chi_toi_sheet_khong_co_o_workspace_nhan_rieng` (đỏ khi bỏ điều kiện), `test_tu_dien_van_co_o_truong_hoc_mac_dinh`. kiem_nhanh 7/7.

## 2026-11-21 — SM2-L2: MỘT nút "Tải sổ nhập mẫu", sổ luôn đủ cấu trúc

- `so_nhap.py`: `TU_DIEN_COT` + `_ghi_tu_dien_cot(wb, tieu_de, ghi_chu, che_do_fa)` (nguồn duy nhất của từ điển cột; dòng cột thứ ba theo chế độ: FA nói Huy chương, không nói quỹ) và tham số `ghi_so_nhap(..., day_du=False)`: True thì luôn có 4 cột FA, Giờ, Địa điểm, sheet Giữ chỗ (chỉ tiêu đề) và bảng TỪ ĐIỂN CỘT. Mặc định không đổi.
- `api_xuat.tao_so_nhap_mau` truyền `day_du=True`; chữ ký giữ nguyên, `kieu="huy_chuong"` vẫn ép nhãn Huy chương. `mau_csv/tao_so_nhap.py` (`tao_mau_trong`) cũng `day_du=True` để `mau_csv/SO_NHAP_CLB.xlsx` vẫn trùng sổ phần mềm (T1a); sinh lại tệp đó. `du_lieu_test/tao_so_nhap_day_du.py` dùng lại `_ghi_tu_dien_cot` (bỏ `TU_DIEN` riêng); sinh lại `SO_NHAP_MAU_DAY_DU.xlsx` (từ điển: "em" → "học sinh", theo luật chữ của sheet Hướng dẫn).
- Giao diện: bỏ nút `btnTaiSoMauHuyChuong` (`index.html`, `js/02_van_hanh.js`); `taiSoNhapMau` luôn dùng `btnTaiSoMau` và hiện dấu ✓ UX2 (`nutDaXong`). Khoá i18n `ux1a_btn_so_mau_huy_chuong` GIỮ vì nút lời nhắc sai chế độ (`ux1bSsTaiSoMau`, js/18_cai_dat.js) còn dùng. Chữ `import_hint` (vi + en). `HUONG_DAN_SU_DUNG.md`, `mau_csv/HUONG_DAN_SO_NHAP.md`.
- Test mới: `tests/test_sm2_mot_so_mau.py` (6 ca). Test sửa có chủ đích (sổ mẫu nay có Giữ chỗ + cột FA/Giờ): `test_giao_dien_ux1_nhap_so.py` (ca "hai nút" → `test_mot_nut_so_mau_day_du_cau_truc`), `test_fg2_xem_truoc_fa.py` (băm `BAM_SO_MAU_MAC_DINH`, đọc sheet Hướng dẫn theo tên), `test_ws_so_nhap.py` (2 ca), `test_ws_so_nhap_giao_dien.py` (2 ca), `test_so_nhap.py::test_mau_trong_doc_duoc_va_dung_bo_cuc`. `CLAUDE_CHI_TIET.md` (372 tệp test). kiem_nhanh 7/7.

## 2026-11-21 — SM2-L1: chế độ FA không còn cảnh báo `wharton_chua_dung_het` giả

- `api_nhap.py` (`import_preferences_csv`, chỗ gọi `_soat_ho_so_wharton`): bỏ qua khi `dung_fa_daa(luat)`; huy chương FA soát bằng `fa_daa.kiem_ho_so_huy_chuong` / `kiem_fa_tu_csdl`. Trước: 657 cảnh báo khi nạp `SO_NHAP_MAU_DAY_DU.xlsx`, 434 với `SO_NHAP_FA_MAU_120HS.xlsx`; nay 0.
- `api_quan_ly.py` (`list_wharton_canh_bao`, thẻ Quản lý): ở FA bỏ mã `wharton_chua_dung_het`, các lỗi khác giữ nguyên. Báo cáo sức khoẻ (`api.py`) đã tách nhánh FA từ trước, không sửa.
- Test mới: `tests/test_sm2_canh_bao_fa.py` (3 ca, gồm ca hồi quy không FA vẫn cảnh báo). `CLAUDE_CHI_TIET.md` (371 tệp test). kiem_nhanh 7/7.

## 2026-11-21 — Sổ mẫu đầy đủ (dữ liệu mẫu, không đổi mã sản phẩm)

- `du_lieu_test/tao_so_nhap_day_du.py` sinh `du_lieu_test/SO_NHAP_MAU_DAY_DU.xlsx` bằng `so_nhap.ghi_so_nhap` (nguồn duy nhất của định dạng): 12 CLB, ba buổi, đủ bốn cột FA (Loại, Điểm sàn, Tối thiểu, Sức chứa phòng), Giờ, Địa điểm; 120 học sinh mô phỏng có Lớp, điểm thi (CLB Tuyển chọn), huy chương 60/30/10; sheet Giữ chỗ (3 dòng); sheet Hướng dẫn thêm bảng "Từ điển cột".
- Kiểm: nạp ở workspace bật FA rồi chạy xếp: 120/120 em có chỗ. Workspace thường: các cột FA và Giữ chỗ bị bỏ qua kèm cảnh báo; chạy bị chặn vì cột huy chương được đọc như điểm quyết tâm (giống sổ `SO_NHAP_FA_MAU_120HS.xlsx` sẵn có).
- Test mới: `tests/test_so_mau_day_du.py` (2 ca). `HUONG_DAN_SU_DUNG.md` (mục cột FA), `CLAUDE_CHI_TIET.md` (370 tệp test).

## 2026-11-21 — UX2-CI1: `<details>` mở nhẹ, KHÔNG cắt nội dung (sửa test đỏ trên CI)

- Lỗi (CI run 44887663728, shard 1/6): `test_giao_dien_ux2_nut.py::test_bam_chuot_vao_o_tick_xuat_khong_kich_nut_xuat[quan_tri|giao_vien]`: bấm chuột thật vào ô tick ngay sau khi mở mục "Nâng cao" không bật ô. Chẩn đoán: hoạt ảnh mở của L8 (`block-size` 0 → auto + `overflow: hidden` trên `::details-content`) cắt phần nội dung chưa mở tới khỏi hit-test; đo `elementFromPoint` tại tâm ô: ô chỉ trúng sau ~20 đến 36 ms. Máy CI chậm thì cú bấm đầu rơi vào khoảng đó. Đây là lỗi SẢN PHẨM (bấm ô trong ~30 ms đầu bị hụt), không chỉ lỗi test.
- Sửa ở CSS (`style.css`, khối L8): `ux2Abre` giờ chỉ mờ dần + trượt xuống 4 px, KHÔNG đổi chiều cao, KHÔNG `overflow`, bỏ `interpolate-size`; `@supports selector(::details-content)` + `no-preference`; `html.tat-hieu-ung ::details-content` vẫn tắt riêng. Ô nhập bấm được từ khung hình đầu tiên. (Chuyển cảnh `<details>` không còn "theo chiều cao" như L8 mô tả ở trên; dòng đó nay chỉ còn ý "mở nhẹ".)
- Test: `test_o_nhap_trong_details_bam_duoc_tu_khung_hinh_dau_tien_ca_khi_cpu_cham` (lấy mẫu `elementFromPoint` ngay khung hình đầu và mỗi 8 ms trong 400 ms với CPU thường và CPU bóp 6 lần qua CDP + bấm chuột thật vào ô tick NGAY sau khi mở): THẤT BẠI với CSS cũ (1/50 mẫu hụt), qua với CSS mới. Test tĩnh cập nhật: `@supports selector(::details-content)`, không có `overflow` trong khối. Test CI-1 gốc và cả hai tệp `ux2_chuyen_canh` + `ux2_nut` chạy 3 lần: 32 qua mỗi lần; 187 test liên quan qua.

## 2026-11-21 — UX2-L9: tài liệu, ảnh chụp, kiểm chứng cả mục UX2

- `HUONG_DAN_SU_DUNG.md`: mục mới "Phần mềm báo lại thế nào khi bấm, khi sai, khi chờ" (cuối §4): nút bận + chống bấm đúp, dấu ✓, lỗi ngay tại ô, bốn pha (gồm "Cảnh báo" khi sao lưu hỏng mà vẫn chạy xong), hộp rỗng có nút theo vai, khung chờ, hiệu ứng trượt, nút "Hiệu ứng" tắt mọi chuyển động. Tài liệu vận hành; không có kết luận cho báo cáo khoa học.
- `docs/ke_hoach/CLAUDE_CHI_TIET.md` (Bản đồ mã): dòng mới cho các hàm UX2 (`datNutBan`, `nutDaXong`, `goDauXong`, `baoLoiTaiO`, `xoaLoiTaiO`, `baoLoiForm`, `focusODau`, `ux2TinhPha`, `ux2VePha`, `ux2DatPha`, `veTrangThaiRong`, `ux2DiToi`, `hienKhungCho`, `ux2QuanSatBang`; bảng UX2_PHA, UX2_KHOA_HANG; sự kiện "langchange" / "ux2vai"); dòng `tests/`: 360 → 369 tệp (9 tệp UX2; `test_a13_12_tai_lieu.py` đòi số khớp thật).
- Ảnh chụp lại bằng `docs/ke_hoach/ux/chup_luong_chinh.py` (Chromium, dữ liệu MÔ PHỎNG, hạt giống 42): đủ 14 ảnh script này ghi vì cả thanh bên (hàng 44 px), nút (lớp trạng thái, vòng focus) và thẻ Xếp CLB (4 pha) đổi giao diện: `01_trang_dau`, `02_co_dl_admin`, `02_co_dl_chua_co_cho`, `02_co_dl_fallback`, `02_co_dl_others`, `02_co_dl_results`, `03_tra_cuu_HS004`, `05_sau_chon_tep`, `06_sau_nhap`, `07_sau_chay`, `08_tieu_chi`, `09_gvcn_ket_qua_lop`, `10_ws_menu`, `11_cai_dat` (`.png` trong `docs/ke_hoach/ux/anh/`). Không đụng `04_phieu.png`, `phieu_mau.pdf` và các thư mục `danh_gia_*` (ảnh của báo cáo UX1).
- Kiểm chứng: `kiem_nhanh.py --co-so origin/main --so-seed 20` 7/7; `ruff check .` sạch; toàn bộ `tests/test_giao_dien_*.py` + `tests/test_*ux2*.py` chạy một lượt: 810 qua, 0 hỏng (23 phút 13 giây); thêm các test tài liệu / i18n (`test_a13_12_tai_lieu`, `test_vi_du_huong_dan`, `test_giao_dien_tieng_viet_sach`, `test_i18n_sync`, `test_van_phong_tu_nhien`, `test_ws_nhan`): 94 qua.

## 2026-11-21 — UX2-L8: chuyển cảnh mượt (hàng mới trượt vào, `<details>` mở theo chiều cao)

- `js/00_nen.js`: `ux2QuanSatBang(dsId)` (MutationObserver trên 4 `tbody`: `resultsTableBody`, `adminStudentTableBody`, `adminClubTableBody`, `historyTableBody`; gọi ở `init()` của `08_khoi_dong.js`). Hàng dữ liệu mới → tối đa 20 hàng đầu gắn lớp `ux2-vao` (180 ms, trễ xếp chồng ≤ 19 ms nên tổng ≤ 200 ms), tự gỡ khi xong. Không gắn cho hàng khung chờ L7, không gắn từ hàng thứ 21 (bảng 800 dòng), không gắn khi tắt hiệu ứng / giảm chuyển động. Hàng bấm được ngay (không `pointer-events:none`, không chờ).
- `style.css` (`/* UX2 — L8 */`): `@keyframes ux2Vao` trong `prefers-reduced-motion: no-preference`; `<details>` mở theo chiều cao (`::details-content` + `interpolate-size`, keyframes `ux2Abre`) bọc trong `@supports (interpolate-size: allow-keywords) and selector(::details-content)` + `no-preference` → WebView2 cũ: bỏ qua hết, mở tức thì. Chỉ `.nang-cao`, `.ux1a-nang-cao`, `.wh-thao-tac`, `.mt1-chi-tiet`, `.chi-tiet-ky-thuat`; KHÔNG `.menu-khac` (hộp nút trôi tuyệt đối sẽ bị cắt). `overflow:hidden` chỉ nằm trong keyframes nên xong là trả về `visible` (vòng focus / chữ không bị cắt). `html.tat-hieu-ung ::details-content` tắt riêng vì `*::before/::after` không phủ `::details-content` (bắt được bằng test).
- fix1 (checker): chỉ hàng THẬT SỰ MỚI mới trượt vào. `ux2QuanSatBang` giữ, theo từng `tbody`, một tập khoá hàng TÍCH LUY (`UX2_KHOA_HANG`: kết quả = mã học sinh + tên CLB; học sinh quản lý = `data-student-id`; CLB quản lý = `data-club-id`; lịch sử = mã lần chạy) và chỉ gắn `ux2-vao` cho khoá chưa từng thấy. Vẽ lại cùng dữ liệu (tải lại, sắp xếp, đổi ngôn ngữ, tìm kiếm rồi bỏ lọc) → 0 hàng trượt, không nhấp nháy; thêm một CLB / học sinh → đúng hàng đó; bảng bị làm trống hẳn rồi có dữ liệu → tối đa 20 hàng đầu (tập khoá được quên khi bảng trống). Test thêm (+5, tổng 15): vẽ lại cùng dữ liệu (tải lại / sắp xếp / `setLang` / lọc / bỏ lọc) = 0; thêm 1 học sinh = đúng hàng HS9999; thêm CLB (trống → 1 → tải lại 0 → thêm = 1); `<details>` nội dung 40 dòng sau khi mở: `scrollHeight == clientHeight`, overflow `visible`; hàng 55 px có ô nhập khi vẽ lại không bị `transform`/`opacity` phủ lên. Ghi chú: hàng bảng quản lý vốn được DỰNG LẠI khi vẽ lại (focus/caret trong ô lớp mất như trước L8, không do L8) — L8 không làm tệ thêm.
- Test mới: `tests/test_giao_dien_ux2_chuyen_canh.py` (10): đúng 20 hàng / 180 ms / tổng ≤ 200 ms / không `pointer-events:none`; hàng bấm được ngay; không hàng nào trượt khi `tat-hieu-ung` và `reduce`; khung chờ L7 không bị gắn; `#xuatNangCao` mở theo chiều cao rồi trả overflow, chữ không bị cắt, focus vào nội dung được; `details` không chuyển động khi tắt hiệu ứng / giảm chuyển động; `.menu-khac` không bị hoạt ảnh; tĩnh: CSS nằm trong `@supports` + `no-preference`. Sửa test L7 (`test_khung_khong_lam_nhay_bo_cuc_120_hs`) đo `offsetTop/offsetHeight` thay `getBoundingClientRect` để không dính `transform` của hiệu ứng trượt (đổi có chủ ý, không nới lỏng). 259 test liên quan qua.
- Gộp `origin/main` (MT1) vào nhánh: xung đột chỉ ở `CHANGELOG.md` / `docs/ke_hoach/TIEN_DO.md`, giữ cả hai phía.

## 2026-11-21 — UX2-L7: khung chờ (skeleton) của bảng đang tải

- `js/00_nen.js`: `hienKhungCho(tbody, soCot, soDong, hoi, caoHang)`. Chỉ chèn khung khi tải lâu hơn 300 ms (`UX2_KHUNG_TRE_MS`) VÀ `tbody` đang trống (còn dữ liệu cũ thì để dữ liệu cũ); mỗi hàng khung là MỘT ô `colspan` toàn chiều ngang (không làm cột nào giãn ra, tiêu đề cột đứng yên như lúc bảng trống), `aria-hidden="true"`; bảng `aria-busy` true → false. `hoi.then(ket, ket)` gỡ khung cả khi thành công lẫn khi lỗi / bị từ chối (không kẹt). Gọi lần hai khi lần một chưa xong: huỷ khung cũ, chỉ còn một bộ; lần tải cũ về muộn không gỡ nhầm khung mới. Gỡ khung TRƯỚC khi người gọi vẽ dữ liệu hoặc trạng thái rỗng (L6).
- Nối vào: bảng kết quả `resultsTableBody` (`03_ket_qua.js`), học sinh quản lý `adminStudentTableBody` (hàng khung cao 55 px = hàng thật có ô nhập) và CLB quản lý `adminClubTableBody` (`05_quan_ly.js`), lịch sử chạy `historyTableBody` (`02_van_hanh.js`). `loadMatchResults` / `loadAdminStudents` giữ nguyên hành vi (chỉ tách `hoi`).
- `style.css`: `.ux2-khung` (xung sáng `ux2Khung` chỉ khi cho phép chuyển động; tĩnh khi `reduce` và `tat-hieu-ung`).
- Đo: 800 học sinh vào thẻ Quản lý → có dữ liệu ~0,4 s (không hiện khung). Cột co giãn theo dữ liệu khi dữ liệu về là hành vi cũ của bảng tự co giãn, khung không làm nó tệ hơn (đo: cột / đầu bảng khi có khung = khi giấu khung).
- Test mới: `tests/test_giao_dien_ux2_khung.py` (11): tải chậm → khung sau 300 ms rồi gỡ; tải nhanh không bao giờ chèn (MutationObserver); API bị từ chối vẫn gỡ khung; kết quả rỗng → trạng thái rỗng L6; tải lần hai chỉ một bộ khung; xung sáng tắt khi `tat-hieu-ung` / `reduce`; độ trễ 300 ms xác định; bố cục không nhảy (120 HS); 800 HS; tĩnh: bốn bảng đều nối. Không test cũ phải sửa; 217 test liên quan qua.

## 2026-11-21 — UX2-L6: trạng thái rỗng có hướng dẫn + một nút chính

- `js/00_nen.js`: `veTrangThaiRong(hop, {chu, thamSo, huongDan, nut:{nhan, quyen, tab, oId}})` (tham số là KHOÁ i18n; vẽ lại khi `langchange`), `ux2DiToi(tab, oId)` (bấm nút thẻ rồi đưa con trỏ vào ô đích). Mỗi trạng thái rỗng = câu nêu hiện trạng cũ (test cũ vẫn khớp) + hướng dẫn + tối đa MỘT nút `btn btn-primary` (hệ nút L3). Nút mang `data-quyen="quan_tri"`: `giao_vien` chỉ thấy hướng dẫn.
- Nối vào: `resultsEmptyState`, `clbEmpty` (`03_ket_qua.js`), `adminClubEmptyState` (nút → ô mã {CLB}), `adminStudentEmptyState` (nút → thẻ Nhập nguyện vọng, ô mã học sinh mới) (`05_quan_ly.js`), `scoringPersonEmpty` (`06_cham_diem.js`), `kqRong` (`09_the_xem.js`: chưa có kết quả → thẻ Xếp; chưa có CLB → thẻ Quản lý; không tìm thấy → chỉ hướng dẫn). `index.html`: bỏ `data-i18n` ở 5 hộp (nếu giữ, `applyStaticText` xoá mất nút). `scoringOverviewEmpty` chưa đổi (ngoài danh sách L6).
- `i18n.js`: `ux2_rong_*` (10 khoá, vi + en; câu không dùng gạch ngang dài, không xưng hô). `style.css`: `.ux2-rong-*`.
- Lưu ý khi dùng thử: các mục kết quả mặc định ĐÓNG (`MAC_DINH_DONG`) nên hộp rỗng trong đó chỉ thấy sau khi mở mục (hành vi cũ, không đổi).
- fix1 (lead): (1) hộp rỗng theo VAI: `cfg.gv = {chu?, huongDan}` — `giao_vien` không còn bị bảo đi tới thẻ Xếp / Quản lý (họ không thấy) mà được dặn nhờ quản trị viên, không có nút; vẽ lại cả khi đổi vai (`ganVai()` trong `16_tai_khoan.js` phát `ux2vai`) chứ không chỉ khi đổi ngôn ngữ. (2) Tên thẻ trong hướng dẫn / nhãn nút lấy từ nav (`ux2TenThe()`: `nav_pipeline`, `nav_admin`, `nav_fallback`, tham số `{the_xep}`, `{the_quan_ly}`, `{the_nhap}`) nên tiếng Anh luôn khớp thanh bên ("Run allocation"). Câu nêu hiện trạng của hộp kết quả đổi sang `ux2_rong_chu_ket_qua` ("Chưa có kết quả." / "No results yet."); câu cũ `results_empty_state` / `the_xem_chua_co_ket_qua` GIỮ NGUYÊN trong `i18n.js` vì `test_ws_nhan.py` đóng băng chuỗi mặc định (sửa chúng là đổi ảnh chụp). Test: bỏ hai `pytest.skip`, giao_vien kiểm khẳng định (hai nav-item ẩn, 0 nút, nhắc quản trị viên), đổi vai vẽ lại, tên thẻ tiếng Anh khớp nav.
- Test mới: `tests/test_giao_dien_ux2_rong.py` (11 + 2 bỏ qua theo vai): chữ + hướng dẫn + đúng một nút theo vai (quan_tri / giao_vien), nút bằng bàn phím → con trỏ vào đúng ô (`clubFormId`, `newStudentId`, `dropZone`), chấm điểm theo người, `kqRong`, đổi ngôn ngữ giữ nút, hộp không còn `data-i18n`, khoá i18n đủ hai tiếng. Không test cũ phải sửa; 224 test liên quan qua.

## 2026-11-21 — UX2-L5: 4 pha tiến trình (chỉ hiển thị)

- `index.html`: `<ol id="ux2Pha">` 4 pha (Kiểm tra / Xếp / Ghi / Xuất) + dòng ghi chú `#ux2PhaGhiChu` đặt trên `#stepper`. `js/02_van_hanh.js`: bảng `UX2_PHA` (backup, validate | stb_lottery, rbda_cascade | write_results, rollback | export; `unknown` bỏ qua có chủ ý), `ux2TinhPha(steps, ok)` (hàm thuần), `ux2VePha`, `ux2DatPha`; gọi từ `resetSteps` (chưa chạy), `danhDauDangChay` (cả 4 pha "Đang chạy…", `aria-current="step"`, `aria-busy`), `executeRun` sau khi có kết quả (suy từng pha từ `steps`), `loadPipelineTab`, và `reapplyDynamicTextForLangChange` (`07_ngon_ngu.js`).
- Luật: pha có bước `error` → "Lỗi"; khi `!ok` mọi pha sau → "Chưa tới"; lỗi không gắn bước (`unknown`, API ném lỗi, không có bước) → pha ĐANG CHẠY, không có thì pha đầu chưa xong — không im lặng; `rollback` KHÔNG BAO GIỜ làm pha Ghi thành "Xong", chỉ bật dòng "đã hoàn tác" (dùng lại câu `pipeline_rolled_back` của `i18n_errors.py`). Sao lưu hỏng nhưng vẫn chạy (`ok`) → Kiểm tra "Lỗi", các pha sau giữ "Xong"; xuất hỏng sau khi đã ghi → chỉ pha Xuất "Lỗi".
- Chỉ hiển thị: `run_pipeline` chỉ trả `steps` khi xong nên trong lúc chạy cả 4 pha cùng "đang chạy" (không phần trăm). Ô btnRun vẫn dùng chung `datNutBan` (L1), không khoá mới. Danh sách `#stepper` và T3-06 thu gọn giữ nguyên.
- `i18n.js`: `ux2_pha_nhan`, `ux2_pha_kiem_tra|xep|ghi|xuat|xong|loi|chua_den` (vi + en); chữ "Chưa chạy"/"Đang chạy…" dùng lại `step_not_run_yet`/`step_running`. `style.css`: `.ux2-pha*`, `@keyframes ux2PhaNhap` (chỉ khi cho phép chuyển động).
- fix1 (checker/lead): sao lưu hỏng nhưng lần chạy VẪN thành công (`ok`) → pha Kiểm tra hiện "Cảnh báo" (`ux2_pha_canh_bao` vi+en, lớp vàng riêng, không đỏ) và chi tiết bước sao lưu hiện ở `#ux2PhaGhiChu`; các pha sau giữ "Xong". Sao lưu hỏng mà chạy dừng ngay (`ok:false`, CSDL bị giữ) và lỗi xuất tệp khi `ok` vẫn là "Lỗi". Thêm test: ca thuần + ca Chromium, xung nhịp `animation-name: none` khi `tat-hieu-ung` và `reducedMotion: reduce`, giao_vien không thấy thẻ Vận hành (nên không có 4 pha lẫn nút Chạy — đúng `data-quyen` của nav-item).
- Test mới: `tests/test_ux2_tien_trinh.py` (3, tĩnh: bảng phủ mọi `"step"` trong `api.py`, đúng thứ tự bất biến 5) và `tests/test_giao_dien_ux2_tien_trinh.py` (5: 8 tình huống `ux2TinhPha`, đang chạy → xong + thu gọn, lỗi kiểm tra thật + hoàn tác, đổi ngôn ngữ, tắt hiệu ứng). Không test cũ phải sửa; 237 test liên quan qua.

## 2026-11-21 — UX2-L4: lỗi ngay tại ô nhập

- `js/00_nen.js`: `baoLoiTaiO(o, chu, tuyChon)`, `xoaLoiTaiO(o)`, `focusODau(dsO)`, `baoLoiForm(goc, errors, bangMaO, tuyChon)`. Ô lỗi có `aria-invalid="true"`, lớp `is-loi`, `<div.loi-o>` nối bằng `aria-describedby`; gõ chữ vào ô thì lỗi tự xoá; con trỏ về ô sai ĐẦU TIÊN (mở `<details>` đóng bọc nó); lắc `ux2Rung` 200 ms chỉ khi cho phép chuyển động (không `reduce`, không `tat-hieu-ung`). Chữ luôn qua `trErr`/`t` (không chuỗi mới); mã lỗi không có ô → `tuyChon.khac` hoặc toast, không im lặng.
- Nối vào: ô hạt giống (`02_van_hanh.js`, toast cũ giữ nguyên); form CLB (`05_quan_ly.js`: ô thiếu + bảng `UX2_LOI_CLB` mã backend → ô: `club_id_required`, `capacity_must_be_positive`, `reserve_capacity_negative`, `reserve_capacity_exceeds_capacity`, mã khác → khung phản hồi cũ); form thêm học sinh (`04_nhap_tai_cho.js`: mã/tên/lớp thiếu, `student_id_required`, mã khác → toast); ô điểm (`06_cham_diem.js`, 3 chỗ: giữ `is-invalid` + `title`, thêm `.loi-o` + focus ô đầu).
- Không gộp vào `04_nhap_tai_cho.js` phần `wh-diem` (kiểm tra sống khi gõ, đã có dòng `.wh-loi` tổng hợp): giữ nguyên hành vi.
- `style.css`: `.loi-o`, `.is-loi`, `@keyframes ux2Rung` (chỉ trong `prefers-reduced-motion: no-preference`).
- fix1 (checker): đổi ngôn ngữ lúc lỗi còn hiện → chữ theo ngôn ngữ mới, KHÔNG xoá lỗi: `baoLoiTaiO` nhận `() => chữ` (các nơi gọi truyền hàm `t(…)`/`trErr(e)`), nghe `langchange` ở `00_nen.js` vẽ lại `.loi-o` + `title`. Bảng điểm CLB bị dựng lại khi đổi ngôn ngữ (`07_ngon_ngu.js`): lỗi trên ô điểm được chụp và vẽ lại sau khi nạp (tuỳ chọn `khongRung`).
- Test mới: `tests/test_giao_dien_ux2_loi_o.py` (12 sau fix1: +form CLB/hạt giống đổi ngôn ngữ, lỗi theo mã backend, ô điểm cho cả quan_tri và giao_vien). Không test cũ phải sửa; 191 test liên quan qua; không đổi `api*.py`, `i18n_errors.py`.

## 2026-11-21 — UX2-L3: vùng bấm 44 px, một vòng focus, lớp trạng thái (CSS nút)

- `style.css` (khối `/* UX2 — L3 */`): `touch-action: manipulation` cho `button, .btn, [role=button]`; vùng bấm là `::after` trong suốt rộng tối thiểu 44 px quanh tâm nút (kích thước nhìn thấy không đổi; `::before` giữ nguyên cho × của toast, mũi tên panel). Nút chữ trần trong bảng (`td`) chỉ nới tới 34 px, trong danh sách dày (`li`, vd `.ranking-list`) tới 20 px, để hàng liền kề không đè vùng bấm nhau.
- MỘT vòng focus: `--focus-ring` đổi `#2F6FD0` → `#173F8C` (≥ 3:1 trên `--paper`, trắng VÀ `--gold`; cũ chỉ 1,7:1 trên nút vàng); gỡ bản lặp `.nut-i:focus-visible`, `.ql-tab:focus-visible`; nền tối (`.menu-khac-nen-toi`, `.nav-item`) dùng `#9CC2FF`.
- Lớp trạng thái hover 8 % / focus 10 % / nhấn 12 % (`--ux2-lop-*`) bằng `background-image` + `color-mix(currentColor)` — không đổi màu nền gốc; không có lớp khi `:disabled`. Gỡ `.btn-primary:hover{filter}` và `.btn-secondary:hover{background}` cũ (lớp mới thay).
- `i18n.js`: `applyStaticText` dọn dấu ✓ cũ (min-width/lớp `is-xong`) khi đổi ngôn ngữ. `js/00_nen.js`: `datNutBan`/`nutDaXong` đo `offsetWidth` (bỏ qua `scale` của `:active`).
- Ngoại lệ có chủ đích (báo lead): hàng thanh bên `.nav-item` (cao 40 px) và `.nav-nhom-nut` (cao 23 px) xếp sát toàn chiều rộng — không nới thành 44 px để khỏi chồng hàng / kéo dài thanh bên; test loại hai lớp này.
- fix1 (quyết định của lead): `.nav-item` `min-height: 44px` (hết ngoại lệ); `.nav-nhom-nut` `min-height: 24px`; test đòi ≥ 24 px (WCAG 2.5.8 AA) cho tiêu đề nhóm thanh bên và nút chữ trần trong `td`/`li`, riêng `.ranking-list` giữ 20 px (hàng cách ~22 px, 24 px sẽ đè hàng bên). Thanh bên cao thêm ~4 px mỗi mục.
- fix2 (checker): vùng bấm `::after` của nút hẹp có thể đè ô nhập / summary / nhãn kề bên → `:where(input, select, textarea, summary, label) { position: relative; z-index: 1 }` (các ô nằm TRÊN vùng bấm của nút); riêng nội dung `<details>` đang đóng giữ `position: static` (toạ độ ma của nó không được đè lên nút). Test: `elementFromPoint` tại tâm mọi ô nhập/summary/nhãn trên 6 thẻ × 2 vai (quan_tri, giao_vien) trả đúng ô; ô tick sát nút hẹp (dựng đúng lỗi, thất bại khi bỏ dòng CSS); bấm chuột thật vào ô tick Xuất sau khi mở "Nâng cao" không kích nút Xuất. Vùng nới của nút trùng ô kề bên thì ô thắng (test chấp nhận).
- Test mới: `tests/test_giao_dien_ux2_nut.py` (10: vùng bấm 5 thẻ, nút nhỏ, một vòng focus + tương phản, không vòng khi bấm chuột, lớp trạng thái, CSS tĩnh) + 1 test dọn ✓ khi đổi ngôn ngữ. Không test cũ phải sửa.

## 2026-11-21 — UX2-L2: dấu ✓ sau khi lưu / xuất xong

- `js/00_nen.js`: `nutDaXong(nut)` / `goDauXong(nut)` (✓ là `<span.ux2-xong aria-hidden>` ~1,2 s, min-width khoá, dọn lại cả khi đổi ngôn ngữ hay bấm bận lại); `chayNut` và `khiBan` nhận `tuyChon.xongKhi(ketQua)` (✓ chỉ khi true; API ném lỗi / `ok:false` thì không).
- Nối ✓ — nút lưu: `btnSaveClub`, `btnWhLuu` (`05_quan_ly.js`), `btnSavePersonScores`, `btnSaveScores` (`06_cham_diem.js`, khiBan). Nút xuất qua `chayXuat(…, nutXuat)` (tham số thứ 4, ✓ khi không có lỗi): `btnXuatTuyChon`, `btnXuatHsDaChon`, `btnXuatTheoLop` (`03_ket_qua.js`), `btnXuatPhanHoi`, `btnXuatDashboard`, `btnXuatKhieuNai`, `btnXuatDiemDanh` (`10_theo_doi.js`), `btnAdminXuatHs` (`05_quan_ly.js`), `btnGtXuatMa` (`14_giai_trinh.js`). Nút trong menu "Khác" và các nút lưu khác chưa nối (ngoài danh sách L2).
- `style.css`: `.ux2-xong`, `@keyframes ux2Xong` (chỉ hiện dần khi cho phép chuyển động; ✓ vẫn hiện khi tắt hiệu ứng).
- Test mới: `tests/test_giao_dien_ux2_xong.py` (6). Không test cũ phải sửa; 277 test liên quan qua.

## 2026-11-21 — UX2-L1: nút đang bận + chống bấm đúp (một hàm `datNutBan`)

- `js/00_nen.js`: hàm mới `datNutBan(nut, bat, khoaNhan)` (giữ nút con thật, khoá min-width, vòng xoay `<span.ux2-xoay>`, `aria-busy`, lớp `is-ban`); `chayNut` và `khiBan` gọi nó (nút có icon không còn mất icon).
- `js/02_van_hanh.js` (`capNhatKhoaVanHanh`): btnRun dùng `datNutBan` với nhãn mới `ux2_dang_xep` ("Đang xếp…" / "Allocating…"), bận từ lúc bấm (kể cả lúc hỏi cảnh báo chạy lại).
- `i18n.js`: khoá `ux2_dang_xep` (vi + en). `style.css`: khối `/* UX2 */` (`.ux2-xoay`, `@keyframes ux2Xoay`, tĩnh khi `reduce` và `html.tat-hieu-ung`).
- Test mới: `tests/test_giao_dien_ux2_ban.py` (5). Không test cũ phải sửa: không test nào khẳng định nhãn "Đang chạy…" của btnRun.
- Không đụng thuật toán/API/CSV/schema; `kiem_nhanh.py` 7/7 (60 ca trùng khít).
- fix1 (checker): đổi ngôn ngữ lúc nút đang bận không còn ghi đè nhãn/vòng xoay — `applyStaticText` (`i18n.js`) bỏ qua nút `__ux2Ban`, `datNutBan` nhớ khoá nhãn + nghe `langchange`, trả nhãn tĩnh theo ngôn ngữ hiện tại; thêm 1 test.
- fix2 (checker): nút có icon + con `[data-i18n]` — sau khi khôi phục nút con, `datNutBan` dịch lại các con `[data-i18n]` theo ngôn ngữ hiện tại; thêm 1 test.

## 2026-11-21 — UX2 (lập kế hoạch): phản hồi tích cực của giao diện khi tương tác

- Mục mới UX2 (Truong yêu cầu; theo dõi ở `TIEN_DO.md`, ngoài sổ 33 mục như UX1/XP1). Nhánh `claude/ux2-phan-hoi-nut`.
- `docs/phien/claude__ux2-phan-hoi-nut.md`: mục tiêu, quyết định, kế hoạch 9 lượt (L1 nút bận + chống bấm đúp → L2 dấu ✓ → L3 vùng bấm 44 px, vòng focus, lớp trạng thái → L4 lỗi tại ô → L5 thanh 4 pha → L6 trạng thái rỗng → L7 khung chờ → L8 chuyển cảnh → L9 tài liệu), tiêu chí kiểm nhận đo được.
- `docs/phien/UX2_GIAO_THUC.md`: giao thức lead / coder / checker, rủi ro, phương án lùi. Chưa đổi mã sản phẩm.

## 2026-11-21 — CI: tăng tốc bộ test Windows (ngoài sổ đăng ký, Truong yêu cầu)

- `.github/workflows/tests.yml`: Linux 4 → 6 và Windows 2 → 6 phần song song (`chia_test.py`), thêm `cache: pip` (Windows + Linux). Bước chạy lại test hỏng (`--lf`) trên Linux chỉ chạy khi phần đó thật sự có test hỏng cũ (`.github/test_hong_cu.py` mới) — trước đây pytest chạy lại CẢ PHẦN khi test hỏng cũ nằm ở phần khác (mất 8–16 phút mỗi phần).
- `.github/workflows/build-windows-exe.yml`: job test chia 6 phần song song (trước: 72 phút nối tiếp; mục tiêu cả lượt ~15–17 phút) thay vì chạy nối tiếp cả bộ; job build vẫn chờ cả 4 phần xanh. Không bỏ/giảm test nào.
- `pytest-xdist` (Truong đồng ý 2026-11-21, chỉ cho test — không vào `requirements-build.txt`): mọi phần CI chạy `-n auto` (4 nhân/máy). `chia_test.py` chia theo thời gian đo (`.github/thoi_gian_test.json`, tạo bằng `.github/do_thoi_gian_test.py`; thiếu thì ước theo kích thước); `--windows` coi 108 tệp giao diện (bị bỏ qua trên Windows) gần 0. Tệp NHẠY THỜI GIAN (117: giao diện Chromium + 4 tệp đo tốc độ có ngưỡng giây) chạy tuần tự ở bước riêng (`--tuan-tu`), vì chạy song song làm chúng hỏng giả (CI 44866898234: 5 hỏng, ngưỡng 30 s đo ra 42–67 s). Không hạ ngưỡng, không bỏ test. Số đo thời gian lấy THẬT từ CI (mỗi job in dòng `THOI_GIAN_TEP_JSON`): `.github/thoi_gian_test.json` (Linux, 359 tệp) và `.github/thoi_gian_test_windows.json` (Windows, 247 tệp). Windows 9 phần (GitHub chạy cùng lúc ~15 job; 6 Linux + 9 Windows + lint = 16). Kết quả: CI 42–75 phút → 14 phút (run 44869841085, 44871202387), mục tiêu ~10.

## 2026-11-21 — MT1-X1-L3 sửa (CI đỏ): số tệp test trong bản đồ mã

- `docs/ke_hoach/CLAUDE_CHI_TIET.md` ("Bản đồ mã", dòng `tests/`): 357 → 360 tệp `test_*.py`. Nhánh nền `claude/mt1-bang-loai-clb` đã có 359 tệp (con số cũ lỗi thời từ trước), MT1-X1 thêm `tests/test_mt1_x1_xuat_so_nhap.py` thành 360. Test `test_ban_do_ma_so_tep_test_la_so_that` không đổi.

## 2026-11-21 — MT1-X1-L3: kiểm chứng và tài liệu

- D5 (MÔ PHỎNG, so SHEET + MỌI Ô, không so byte zip): xuất Sổ nhập từ `SO_NHAP_DQT_120HS_HOP_LE.xlsx`, `SO_NHAP_MAU_120HS_3BUOI.xlsx`, `SO_NHAP_DQT_800HS_HOP_LE.xlsx` (nạp vào workspace thường) bằng mã cũ (`f809b3f`, trước L1) và mã mới: cả ba trùng khít (sheet `1. CLB`, `2. Học sinh`, `Hướng dẫn`; không cột FA, không sheet "Giữ chỗ"). `match_results` 3 bộ × 5 seed: `kiem_nhanh.py` `trung_khit` đạt (bộ giải không đụng).
- `api_xuat.py`: docstring `export_du_lieu_dau_vao` nêu cột FA, cổng sheet "Giữ chỗ", và việc không truyền `che_do_fa` (D3: có thể thành mục riêng sau). Không đổi hành vi.

## 2026-11-21 — MT1-X1-L2: Sổ nhập xuất ra mang sheet "Giữ chỗ"; khứ hồi đủ năm loại dữ liệu

- `api_xuat.py` (`export_du_lieu_dau_vao`): đọc bảng `giu_cho` (ORDER BY club_id, student_id) trong cùng khối `_ket_noi_doc()` và truyền `giu_cho=` cho `ghi_so_nhap` CHỈ KHI FA bật; FA tắt thì không có sheet (bước nạp bỏ qua sheet đó). Bảng rỗng + FA bật → sheet chỉ có tiêu đề (nạp lại = không giữ chỗ nào). `_du_lieu_so_nhap` giữ nguyên bộ trả về 4 giá trị (D4). Không đổi schema, CSV, i18n, giao diện.
- `tests/test_mt1_x1_xuat_so_nhap.py` (+3 ca, đỏ trước khi sửa): khứ hồi `loai, diem_san, so_toi_thieu, suc_chua_phong` và tập `giu_cho`; sheet "Giữ chỗ" chỉ khi FA bật và rỗng thì chỉ có tiêu đề; giữ chỗ của học sinh không có nguyện vọng vẫn khứ hồi.

## 2026-11-21 — MT1-X1-L1: Sổ nhập xuất ra mang cột FA của CLB (Loại, Điểm sàn, Tối thiểu, Sức chứa phòng)

- `api_xuat.py` (`_du_lieu_so_nhap`): thêm bốn khoá `so_nhap.KHOA_FA` vào từng CLB CHỈ KHI chế độ FA bật HOẶC có CLB đã khai một trong bốn cột; không thì không thêm khoá nào, nên Sổ nhập chế độ thường y như cũ (bất biến 1, 7). Không đổi schema, cột CSV, i18n, giao diện.
- `tests/test_mt1_dong_bo_loai_clb.py`: bỏ `xfail(strict=True)` của `test_xuat_so_nhap_mang_loai_va_diem_san_hien_tai` (đỏ trước khi sửa, xanh sau).
- `tests/test_mt1_x1_xuat_so_nhap.py` (mới): chế độ thường không thêm cột và mọi ô mọi sheet bằng đường cũ; FA bật + loại NULL → cột có, ô trống, nạp lại ra NULL; FA tắt nhưng một CLB có loại → cột có, khứ hồi vào CSDL FA bật giữ nguyên (nạp vào CSDL FA tắt thì bước nạp bỏ qua cột Loại, hành vi có sẵn).
- Ghi chú D3: xuất không truyền `che_do_fa=True` (sẽ đổi tên cột huy chương và Hướng dẫn); có thể là mục riêng sau. Còn lại: L2 (sheet "Giữ chỗ").

## 2026-11-21 — MT1 (gom): kiểm đồng bộ loại CLB / điểm sàn (giao diện ↔ CSDL ↔ lần chạy ↔ Excel)

- `tests/test_mt1_dong_bo_loai_clb.py` (mới, chỉ backend): (1) `dat_loai_clb` ghi vào CSDL, bảng Quản lý (`list_clubs_admin`), `get_san_sang_huy_chuong` và lần chạy đều đọc đúng giá trị vừa đặt (thiếu loại thì lần chạy bị chặn); (2) nạp lại sổ CÓ cột Loại / Điểm sàn ghi đè giá trị đặt tay; (3) ô Loại để trống xoá về NULL; (4) sổ KHÔNG có các cột đó giữ nguyên giá trị đã đặt.
- Lỗ hổng ĐÃ ĐO, chưa sửa (ghi bằng `xfail(strict=True)`): `export_du_lieu_dau_vao` (`_du_lieu_so_nhap` trong `api_xuat.py`) không chọn `loai` / `diem_san`, nên Sổ nhập xuất ra thiếu cột Loại, Điểm sàn; nạp vào CSDL trống thì mất loại, trái với lời hứa "dựng lại y nguyên" trong docstring. Cần mục riêng để sửa (đụng hợp đồng cột của Sổ nhập, bất biến 7).
- Đã chạy: 196 ca liên quan đạt, 1 xfail có chủ ý; `ruff` sạch.

## 2026-11-21 — MT1 (gom): chữ "i" nhỏ giải thích mục đích từng loại CLB

- `js/18_cai_dat.js`, `i18n.js` (vi + en), `style.css`: thay ba dòng giải thích luôn hiện bằng hàng "Các loại: Tự do (i) Giới hạn (i) Tuyển chọn (i)"; đưa chuột vào chữ "i" (hoặc focus bàn phím / chạm) thì hiện mục đích của loại đó. Chữ có trong DOM (`aria-label` + `role="tooltip"`) nên trình đọc màn hình đọc được. Nội dung bám đúng `fa_daa.py` / `uu_tien_wharton` (Tự do không từ chối ai và là chỗ xếp cho em chưa trúng; Giới hạn bỏ điểm thi, xếp theo huy chương rồi bốc thăm; Tuyển chọn lọc điểm sàn rồi xếp theo điểm thi).
- `tests/test_giao_dien_mt1_bang_loai.py`: ca `test_chu_i_nho_hien_muc_dich_tung_loai_khi_dua_chuot_hoac_focus` (đỏ trước khi dựng). 40 ca liên quan đạt, `ruff` sạch, `soat-ma` kiem_nhanh 7/7.

## 2026-11-21 — MT1 (gom): khối "Để dùng Huy chương" ở Cài đặt dựng lại thành BẢNG đặt loại CLB

- `js/18_cai_dat.js` (`ux1aVeSanSang`): mỗi CLB một dòng, ba nút Tự do / Giới hạn / Tuyển chọn có trạng thái chọn (`aria-pressed`), điểm sàn của Tuyển chọn nhập ngay tại dòng, nhóm theo buổi kèm dấu "Đã có / Cần ít nhất một CLB Tự do", bộ đếm "Đã chọn loại: x/y", ba câu giải thích loại; bỏ ô chọn xổ xuống (trùng với nút Tự do). Sau mỗi lần lưu vẽ lại từ dữ liệu đã lưu và trả tiêu điểm về ô vừa bấm. Vẫn lưu qua `dat_loai_clb`; không đổi backend, CSV hay schema.
- `i18n.js` (vi + en): `ux1a_ss_con_thieu` đổi chữ; thêm `ux1a_ss_dem`, `ux1a_ss_gt_*`, `ux1a_ss_buoi_*`; bỏ `ux1a_ss_chon_tu_do`, `ux1a_ss_thieu_tu_do`. `style.css`: `.ux1a-ss-*`.
- Tests: `tests/test_giao_dien_mt1_bang_loai.py` (mới, 6 ca; đỏ trước khi dựng); `tests/test_giao_dien_ux1_cai_dat.py` (ca cũ giả định dòng biến mất và có ô xổ xuống, cập nhật theo bảng). 66 ca liên quan đạt; `ruff` sạch. Chưa chạy cả bộ.
- Nhánh `claude/mt1-bang-loai-clb` (từ `claude/pensive-turing-s02bgi` @ 6c97791); handoff `docs/phien/claude__mt1-bang-loai-clb.md`.

## 2026-11-21 — MT1 sửa đồng bộ: đặt loại CLB tại chỗ làm tươi bảng CLB và thanh "Việc tiếp theo"

- `js/18_cai_dat.js` (`luu` trong `ux1aVeSanSang`, dùng cho nút Tự do / Giới hạn / Tuyển chọn, ô điểm sàn và ô chọn CLB Tự do của buổi): sau `dat_loai_clb` thành công gọi thêm `loadAdminClubs()` và `capNhatViecTiepTheo()`. Trước đây chỉ khối "còn thiếu" vẽ lại, cột "Loại" của bảng CLB cũ cho tới khi tải lại trang. Không đổi backend, không thêm đường lưu.
- `tests/test_giao_dien_mt1.py`: ca `test_dat_loai_clb_tai_cho_lam_tuoi_bang_clb_khong_can_tai_lai` (đỏ trước khi sửa vì ô "Loại" vẫn "—"; xanh sau sửa).
- Đã chạy: `test_giao_dien_mt1.py` + `test_giao_dien_ux1_cai_dat.py` 42 đạt; `ruff check .` sạch. Chưa chạy cả bộ test.

## 2026-11-21 — MT1 sửa chữ: mô tả thẻ "Theo năng lực" cho đúng thứ tự xếp thật

- `muc_tieu.py` (`BO_MUC_TIEU["nang_luc"]["cau"]`), `i18n.js` (`mt1_the_nang_luc_mt`, vi + en), `HUONG_DAN_SU_DUNG.md`: câu cũ "CLB không thi bốc thăm công bằng" sai khi đang dùng "Chia 100 điểm" / huy chương, vì `khoa_uu_tien_wharton` xét điểm quyết tâm TRƯỚC số bốc thăm (tầng 2: `(1, -w2, stb, sid)`). Câu mới: điểm thi, rồi điểm quyết tâm (nếu có), cuối cùng bốc thăm.
- Chỉ đổi chữ hiển thị; không đổi luật xếp, không đổi kết quả. Test: `tests/test_mt1_muc_tieu.py`, `tests/test_i18n_sync.py` (40 ca đạt).

## 2026-11-20 — MT1 CI-fix2: khối mục tiêu chỉ hiện khi đã có dữ liệu; bỏ phản hồi cũ về muộn

- `js/19_muc_tieu.js`: khối câu hỏi mục tiêu ẩn cho tới khi `get_muc_tieu` trả về (trước đó hiện ba thẻ còn bấm được mà chưa biết thẻ nào bị khoá — khoảng hở cho người dùng bấm nhầm, và cho kiểm tra "thẻ bị khoá" đọc quá sớm khi máy chậm); `lamMoi` bỏ phản hồi `get_muc_tieu` cũ về muộn (đếm lần hỏi, như `viecTiepTheoLanGoi`).
- `tests/test_giao_dien_mt1.py`: ca "Chia 100 điểm → Cơ hội như nhau" đợi đúng điều kiện cuối (dòng tác động có câu ghi chú) trước khi so; khẳng định giữ nguyên.
- Nguyên nhân gốc: khối hiện sớm hơn trạng thái khoá (cặp 1–2) và dòng tác động vẽ sau thông báo (cặp 3). Tái hiện cục bộ bằng chạy 12 bản song song: trước sửa 4/12 hỏng, sau sửa 0/12; cả tệp 6 bản song song 26/26.

## 2026-11-20 — MT1 CI-fix1: mã `mt_*` đăng ký ở bản chụp lỗi; thanh "Việc tiếp theo" không còn chạy đua với danh sách cảnh báo

- `tests/test_ws_nhan.py`: tiền tố `mt_` (MT1) vào danh sách tiền tố mã lỗi mới sau ảnh chụp, như `gt3_` / `xp1_`; phép so từng chữ giữ nguyên.
- `js/02_van_hanh.js` (`loadHealthReport`) + `js/17_viec_tiep_theo.js` (`capNhatViecTiepTheo` trả promise): danh sách cảnh báo chỉ hiện SAU khi thanh "Việc tiếp theo" đã có trạng thái. Nguyên nhân gốc (có sẵn từ trước, không do MT1: bản `main` cũng hỏng 3/14 lần khi máy bận): thanh còn chờ thêm hai lời gọi (`get_dashboard_status`, `get_em_chua_co_cho`) SAU khi danh sách đã hiện, nên nơi đọc (và `test_r1_canh_bao_huy_chuong…`) thấy danh sách mà `data-trang-thai` còn trống. Sau sửa: 0/14 lần hỏng ở cùng điều kiện (trước 4/14).

## 2026-11-20 — MT1 fix3 (L2 + L4): rời "Cơ hội như nhau" trả lại "Chia 100 điểm"; câu hỏi đầu chạy theo thẻ

- `cau_hinh_ws.py` (`_kiem_muc_tieu`): khoá tuỳ chọn `muc_tieu.wharton_truoc` (bool) = "Chia 100 điểm" đang bật TRƯỚC khi `co_hoi` tắt nó. `api_muc_tieu.py` (`_ke_hoach`): vào `co_hoi` thì nhớ; áp lại `co_hoi` giữ nguyên; rời `co_hoi` sang thẻ khác khi chưa sửa tay (không phải `tuy_chinh`) thì trả `rules.wharton` (không chạm `fa_daa`), không thêm ghi chú; `bao_cao_muc_tieu`: mốc "không dùng thẻ" của `co_hoi` gồm cả điểm chia đã nhớ. Hoàn tác giữ nguyên ngữ nghĩa (gói có cả `muc_tieu`).
- `js/18_cai_dat.js` + `js/19_muc_tieu.js`: câu hỏi đầu vẽ lại từ cấu hình đã lưu sau mỗi lần chọn / hoàn tác / "Về mục tiêu mẫu" (dấu ✓ chuyển sang "Chỉ xếp thứ tự" và trở lại).
- `HUONG_DAN_SU_DUNG.md`: câu về điểm chia nói cả Hoàn tác lẫn chuyển thẻ.
- Test: 6 ca mới ở `tests/test_mt1_api.py`, 1 ở `tests/test_mt1_uoc_tinh.py`, 1 ở `tests/test_giao_dien_mt1.py` (26 ca).

## 2026-11-20 — MT1-L4 fix2: "Dành chỗ" nhiều nhóm không giả vờ đã lưu

- `js/19_muc_tieu.js`: bấm thẻ "Dành chỗ" khi có nhiều nhóm chỉ mở các nút nhóm (tiêu điểm nhảy tới nút đầu; thẻ có `aria-expanded`, viền nét đứt, KHÔNG ✓, `aria-checked` giữ false). Thẻ đã lưu giữ dấu ✓, dòng tác động và thông báo của nó cho tới khi bấm một nhóm (bấm thứ hai mới lưu, rồi mới ✓ + thông báo + ước tính). Bấm thẻ khác hoặc chính thẻ đã lưu thì nút nhóm biến mất. `style.css`: `.ux1a-the.is-cho`.
- Test: `tests/test_giao_dien_mt1.py` 25 ca (sửa ca hai lần bấm, thêm ca bấm thẻ khác khi đang chờ).

## 2026-11-20 — MT1-L5 fix1: hướng dẫn nói đúng khi nào có nút "Về mục tiêu mẫu"

- `HUONG_DAN_SU_DUNG.md`: nút chỉ có nếu trước đó đã chọn một thẻ; ví dụ số ghi "(số minh hoạ)".

## 2026-11-20 — MT1-L5 (phần tài liệu): hướng dẫn "Chọn mục tiêu"

- `HUONG_DAN_SU_DUNG.md` (mục 4): đoạn "Chọn mục tiêu" (ba thẻ, một/hai lần bấm, Hoàn tác, ghi chú điểm chia, khoá khi huy chương, dòng tác động, dòng kết quả, "dưới 5", dòng xám "cài đặt riêng"); bảng nhóm "Cài đặt và quản lý" nói hai câu hỏi. Bản đồ mã (`CLAUDE_CHI_TIET.md`) đã có `muc_tieu.py`, `muc_tieu_do.py`, `api_muc_tieu.py`, `js/19_muc_tieu.js`. Chưa viết bản đánh giá của lead (§5).

## 2026-11-20 — MT1-L4 fix1: dòng "đã theo mục tiêu", ghi chú ở trình tạo workspace, thông báo cũ, câu cảnh báo

- `js/19_muc_tieu.js`: ước tính 0/0 nay nói kết quả ("Không học sinh nào đổi chỗ so với lần xếp gần nhất."; khoá `mt1_khong_doi` thay `mt1_da_theo`, vì lần xếp trước có thể dùng luật khác); lần chọn thẻ mới đóng thông báo "Đã chuyển sang…" cũ, Hoàn tác luôn là của lần mới nhất.
- `js/075_workspace.js` (bước 3): chọn "Cơ hội như nhau" khi đang "Chia 100 điểm" hiện cùng dòng "Điểm chia không được dùng với mục tiêu này." (`#wzMtGhiChu`).
- `i18n_errors.py` (`mt_khong_co_khoang_cach`): câu rõ hơn, "Lần xếp gần nhất chưa thấy nhóm này bị thiệt hơn các nhóm khác, nên có thể chưa cần giữ chỗ." (câu do lead chốt)
- "Xem từng CLB" vốn đã thu gọn sẵn (ảnh cũ do script chụp mở ra); đã có test canh. Test: `tests/test_giao_dien_mt1.py` 24 ca (+3, sửa 2); ảnh làm mới ở `docs/phien/anh_mt1/`.

## 2026-11-20 — MT1-L4: giao diện ba thẻ mục tiêu

- Mới: `js/19_muc_tieu.js` (`mt1TaoCauHoi`, `mt1VeKetQua`, `mt1NhanNhom`; nạp trong `index.html`, `js/_danh_sach.txt`, `initMucTieu` ở `js/08_khoi_dong.js`). Câu hỏi thứ hai ở Cài đặt, "Khi một CLB đông người, trường ưu tiên điều gì?", đặt ngay dưới câu hỏi đầu, vẽ bằng CÙNG thành phần `ux1aTaoThe` (thêm tham số `bo`, `khoaCauHoi`, `moiTheTab`; lưới thẻ có `id`); thay dòng "Cách xét khi đông" (`ux1aVeCachXet` bỏ), "Thay đổi…" nằm dưới câu hỏi mới. 1 lần bấm (`nang_luc`, `co_hoi`, `danh_cho` một nhóm), 2 lần (nhiều nhóm: bấm thẻ hiện nút nhóm đọc được "khối 10", bấm nhóm mới lưu). Lưu ngay, thông báo "Đã chuyển sang …" + Hoàn tác 10 giây (luật VÀ chỗ giữ từng CLB), ghi chú "Điểm chia không được dùng với mục tiêu này." khi `co_hoi` tắt điểm chia. Một dòng tác động (lời trước lần xếp đầu; "Ước tính so với lần xếp gần nhất…" sau đó; "dưới 5" từ `{n: null, duoi_5: true}`), `<details>` "Xem từng CLB", cảnh báo vàng mỗi loại một dòng, lý do khoá một dòng (huy chương / không có cột nhóm), dòng xám "Đang dùng cài đặt riêng · Về mục tiêu mẫu".
- Dòng kết quả `#mt1KetQua` ở thẻ "Chi tiết và xuất tệp" (`index.html`, gọi từ `loadTomTatKetQua` ở `js/03_ket_qua.js`): một dòng + `<details>`; không có số được giúp / nhường chỗ khi backend không so được; ẩn khi lần xếp không theo thẻ hiện tại. Giáo viên không thấy (`data-quyen`, và JS không gọi).
- `js/075_workspace.js` (bước 3 trình tạo workspace): cùng câu hỏi, cùng thành phần; hai thẻ đặt ô "Thứ tự ưu tiên", "Dành chỗ" khoá (chưa có danh sách học sinh).
- `i18n.js`: khoá `mt1_*` (vi + en, qua nhãn `{person_l}`, `{slot_s}`; không "dự trữ", "STB", "Wharton", "tier"); `style.css`: lớp `.mt1-*` (chữ ≥ 14px, nút ≥ 36px, vòng tiêu điểm 3px) chỉ thêm, không đổi lớp cũ.
- Test: `tests/test_giao_dien_mt1.py` (22 ca, Chromium); `tests/test_giao_dien_ux1_cai_dat.py` bỏ khẳng định dòng "Cách xét khi đông". Ảnh trước/sau: `docs/phien/anh_mt1/`.

## 2026-11-20 — MT1-L3 fix1: báo cáo không bịa "0 em được giúp" khi thiếu chỗ giữ ban đầu

- `api_muc_tieu.py` (`bao_cao_muc_tieu`): thẻ `danh_cho` mà `muc_tieu.truoc` thiếu hoặc rỗng thì `co_so_sanh` = False, bỏ `duoc_giup` / `nhuong_cho` / `nhom_duoc_giup` / `an_toan_truoc`; vẫn có `dat` và `an_toan`. Test: 2 ca trong `tests/test_mt1_uoc_tinh.py`.

## 2026-11-20 — MT1-L3: ước tính và dòng kết quả của thẻ mục tiêu (chỉ đọc)

- Mới: `muc_tieu_do.py` (phép đo thuần: `an_so` ẩn số 1–4 thành "dưới 5", `so_sanh_hang`, `dat_o_clb`, `co_khoang_cach`, `pct_nguyen_vong_1`…). `api_muc_tieu.py`: `uoc_tinh_muc_tieu(muc_tieu, nhom)` (thẻ GIẢ ĐỊNH chưa áp; giải trong bộ nhớ với bộ số đã khoá, so với lần chính thức mới nhất; chưa có lần xếp thì chỉ có lời; huy chương → `mt_uoc_tinh_fa`) và `bao_cao_muc_tieu(run_id)` (đạt ở mấy CLB được chọn nhiều nhất, em được giúp / nhường chỗ so với cùng dữ liệu không dùng thẻ, nguyện vọng 1, chưa có chỗ). Cả hai không ghi bảng nào, không sao lưu, không gọi `run_thu`; chỉ quản trị, không vào nhật ký (hàm đọc).
- `api_tieu_chi.py`: tách `_giai_trong_bo_nho` ra khỏi `_run_thu_da_khoa` (không đổi hành vi; thêm `sao_luu=False`, `sua_clb`).
- Mã mới `mt_cho_it`, `mt_khong_co_khoang_cach`, `mt_uoc_tinh_fa`, `mt_chua_co_ket_qua` (cuối `i18n_errors.py`, `i18n_loi.js` sinh lại); `phan_quyen.py`, `nhat_ky.py` (`_KHONG_GHI`).
- Test: `tests/test_mt1_uoc_tinh.py` (31 ca: tính tay 10/10 và 3/3, tổng kiểm mọi bảng trước/sau, nhiều buổi, lần chạy thử không làm mốc, dòng kết quả khớp hai lần chạy thật); `tests/test_mt1_api.py` thêm ca rò rỉ với `co_hoi` (luật ghi lịch sử và dấu vân tay y hệt khi không có `muc_tieu`).

## 2026-11-20 — MT1-L2: API ba thẻ mục tiêu (chỉ quản trị)

- Mới: `api_muc_tieu.py` (`MucTieuMixin`: `get_muc_tieu`, `chon_muc_tieu`, `hoan_tac_muc_tieu`); gắn vào `PipelineAPI`. Chọn thẻ = MỘT giao dịch (luật + khoá `muc_tieu` + chỗ giữ của CLB), sao lưu trước, không chạy xếp, không đụng `run_history` / `match_results` / `stb_lock`. Hoàn tác trả đúng luật, `muc_tieu` và từng CLB; rời thẻ "Dành chỗ" thì trả chỗ giữ nhập ban đầu.
- `cau_hinh_ws.py`: khoá cấp trên TUỲ CHỌN `muc_tieu` `{id, nhom, truoc?}` (`_kiem_muc_tieu`; không có thì cấu hình y như cũ, nằm ngoài `rules` nên không vào `luat_xep` / dấu vân tay); `ghi_cau_hinh(..., cung_giao_dich=f)` chạy `f(conn)` trong cùng giao dịch, lỗi thì rollback cả hai. `workspace.py` (`luu_mau`): mẫu không mang `muc_tieu`.
- `muc_tieu.py`: thẻ `danh_cho` đặt lại cả `tiers=[]` và `score_scope=per_slot` (thẻ sáng lại sau khi luật từng bị sửa tay).
- `co_hoi`: huy chương bật → lỗi `mt_the_can_diem`; "Chia 100 điểm" bật → chạy được, `wharton` tự tắt theo luật nhất quán sẵn có của `cau_hinh_ws`, kèm ghi chú `mt_diem_chia_khong_dung`, Hoàn tác trả lại.
- `phan_quyen.py` (ba hàm, cả hàm đọc, chỉ quản trị), `i18n.js` (`nkhd_chon_muc_tieu`, `nkhd_hoan_tac_muc_tieu`), `i18n_errors.py` (tám mã `mt_*` ở cuối) + `i18n_loi.js` sinh lại.
- Test: `tests/test_mt1_api.py` (28 ca, viết trước); `tests/test_gt3_phan_quyen.py` thêm `get_muc_tieu` vào danh sách hàm đọc chỉ quản trị.

## 2026-11-20 — MT1-L1: danh mục ba thẻ mục tiêu (phần thuần)

- Mới: `muc_tieu.py` (`BO_MUC_TIEU`, `rules_cua_muc_tieu`, `nhan_dien_muc_tieu`, `de_xuat_cho_giu`, `cac_nhom`). Chỉ đặt khoá của `LUAT_XEP_MAC_DINH`, không chạm `wharton`/`fa_daa`; số chỗ giữ = `ceil(tỉ lệ nhóm × sức chứa)` chỉ đọc danh sách học sinh. Chưa nối vào API/giao diện (L2, L4).
- Test: `tests/test_mt1_muc_tieu.py` (bản vá qua `_chuan_hoa`, mặc định ⇒ `nang_luc`, công thức ca 10 em tính tay, `co_hoi` = bốc thăm thuần so với Gale–Shapley viết riêng, 2 bộ × 3 seed). Số liệu MÔ PHỎNG.
- `docs/ke_hoach/CLAUDE_CHI_TIET.md`: bản đồ mã thêm `muc_tieu.py`, số tệp test 354.

## 2026-11-20 — MT0 (mục mới MT, ngoài sổ; mục cha C3/A1): nghiên cứu mục tiêu giáo dục (chỉ đo)

- Mới: `du_lieu_test/do_muc_tieu_mt0.py` (gọi `run_rbda`, `verify_stability` thật; 3 kịch bản × 20 seed), `docs/fable/08_MT0_MEMO.md`.
- Không đổi mã sản phẩm, không test mới. Số liệu MÔ PHỎNG.

## 2026-11-20 — UX1F-L4: một ô "Chọn lớp" ở thẻ Kết quả

- `index.html`, `js/09_the_xem.js`, `js/19_ux1b_gv.js`, `style.css`: bỏ `#ux1bLop`; ô `#kqChonLop` (bọc trong `#kqChonLopHang`) chuyển lên khối "Theo lớp và báo cáo" và hiện ở mọi tầng khi có lớp. Chọn lớp ở tầng khác tự mở "Theo lớp" (như `#ux1bLop` trước đây); "In phiếu cả lớp" dùng đúng giá trị này và tắt khi chọn "Chưa có lớp". "Xuất theo lớp" và "Báo cáo tổng hợp" vốn là việc cả trường nên không nhận lớp (không đổi hành vi). Bỏ chú thích cũ trên `#ux1bPanel`. Khoá i18n `ux1b_chon_lop` không còn dùng trong HTML (để lại, không hại).
- Test: `tests/test_giao_dien_ux1f_l4_mot_o_chon_lop.py` (4 ca; quản trị và giáo viên đúng MỘT ô, chọn lớp lọc bảng và quyết định phiếu cả lớp: PDF đúng các em của lớp đó; đỏ trước khi sửa); đổi selector `#ux1bLop` → `#kqChonLop` trong `test_giao_dien_ux1b_vai_gv.py`, `test_ux1i_i3_phieu_bao_cao.py`, `docs/ke_hoach/ux/chup_tich_hop.py`; `test_giao_dien_t2_ket_qua.py::test_tang1_ba_nut…` nay mong ô chọn lớp hiện ở mọi tầng. Bản đồ mã: 355 → 356 tệp test.

## 2026-11-20 — UX1F-L3: giáo viên lưu PDF phiếu của MỘT học sinh

- `index.html`: `#btnGtPdfMot` bỏ `data-quyen="quan_tri"`, giáo viên thấy nút "Lưu PDF" ở khung tra cứu. Backend không đổi: `phan_quyen.QUYEN["export_phieu_giai_trinh_pdf"]` vốn đã là giáo viên; chế độ học sinh vẫn bị chặn (`gt3_che_do_hoc_sinh`), chưa đăng nhập bị chặn (`gt3_can_dang_nhap`).
- Riêng tư: tệp chỉ chứa em đã chọn (`student_ids=[mã]`).
- Test mới: `tests/test_ux1f_l3_giao_vien_pdf_mot_em.py` (3 ca backend + 1 ca Chromium: giáo viên tìm → chọn → Lưu PDF = 3 lần bấm, tệp chỉ có em đó). Ca Chromium đỏ trước khi sửa (nút ẩn). Bản đồ mã: 354 → 355 tệp test.

## 2026-11-20 — UX1F-L2 fix1: tiêu đề buổi không nằm một mình ở đáy trang

- `phieu_giai_trinh.py` (`_khoi_pdf`): mỗi buổi là MỘT khối `giu_cung` (từ tiêu đề buổi); buổi cuối gộp luôn chú thích, khiếu nại, mã tra cứu. Trước đó khối giữ chung chỉ bắt đầu ở bảng nên "Thứ 6" có thể ở đáy trang 10 còn bảng ở trang 11.
- Test: thêm `test_tieu_de_buoi_cuoi_khong_mot_minh_o_day_trang` (quét 3–8 buổi × 4 độ dài lời giải thích; đỏ trước khi sửa). 800 em vẫn 1278 trang.

## 2026-11-20 — UX1F-L2: bố cục phiếu giải trình PDF (một trang, tiêu đề cột không gãy từ)

- `xuat_pdf.py`: lề 12 mm (trước 18/18/16/18), chữ bảng 8,5 pt (trước 9), đoạn và đệm ô chặt hơn; `bang` tính độ rộng tối thiểu từng cột từ TỪ DÀI NHẤT của tiêu đề (`_rong_toi_thieu`, `_chia_cot`) nên tiêu đề chỉ xuống dòng ở dấu cách ("Huy chương", "Mức vào được" không còn gãy "Huy ch/ương"); thêm `giu_cung` (KeepTogether).
- `phieu_giai_trinh.py` (`_khoi_pdf`): bảng cuối + ghi chú + khiếu nại + mã tra cứu đi liền nhau (`giu_cung`), không để chú thích/chân phiếu rơi một mình sang trang sau. Nội dung phiếu không đổi, chỉ bố cục.
- `.github/workflows/tests.yml`: job test-windows cài thêm `pypdf>=4,<6` (chỉ CI; không đụng `requirements.txt`, `kiosk.spec`).
- Số trang (dữ liệu MÔ PHỎNG, seed 3): 40 em của `SO_NHAP_FA_MAU_120HS.xlsx` 74 → 40 trang (đo lại trước khi sửa: 74, kế hoạch ghi 75; mỗi em một trang, trang ngắn nhất 1577 ký tự); toàn bộ 120 em 225 trang trước đó; 800 em `SO_NHAP_DQT_800HS_HOP_LE.xlsx`: 1519 → 1278 trang (phiếu quá 3 buổi vẫn cần 2 trang; trang 2 luôn có bảng cuối + chú thích, không chỉ chân trang).
- Test mới: `tests/test_ux1f_l2_phieu_pdf_bo_cuc.py` (3 ca: ≤ 44 trang, mỗi trang ≥ 200 ký tự, tiêu đề không gãy giữa từ). Bản đồ mã: 353 → 354 tệp test.

## 2026-11-20 — UX1F-L1: pypdf là phụ thuộc DEV

- `requirements-dev.txt`: thêm `pypdf>=4,<6` (CHỈ tệp dev; không đụng `requirements.txt`, `kiosk.spec`). CI (`tests.yml`) cài `requirements-dev.txt` nên các test đọc PDF nay chạy thật thay vì tự bỏ qua.
- Kiểm cục bộ: `tests/test_xp1_phieu_pdf.py`, `test_xp1_danh_sach_pdf.py`, `test_xp1_pdf_loi.py`, `test_ux1i_i3_phieu_bao_cao.py` → 70 qua, 0 bỏ qua. Không có test mới (chỉ bật test sẵn có).

## 2026-11-19 — UX1I-I4 fix1: CI #1 (shard 3) đỏ vì bản đồ mã

- `docs/ke_hoach/CLAUDE_CHI_TIET.md` ("Bản đồ mã"): số tệp test 344 → 353 (đếm `tests/test_*.py`), thêm các nhóm XP1 và UX1I; dòng `bao_cao_tong_hop.py` ghi `dung_pdf` và `export_bao_cao_tong_hop_pdf`.
- Chạy cả bộ Linux một lượt (Chromium + pypdf): 6977 qua, 4 bỏ qua (numpy ×2, người dùng POSIX, ưu tiên bù hoãn kỳ 2).

## 2026-11-19 — UX1I-I3 fix1: cột Buổi của Báo cáo tổng hợp không lộ mã nội bộ

- `bao_cao_tong_hop.py` (`dung_html`, `dung_pdf`): cột Buổi dùng thẳng `giai_trinh.nhan_buoi` (rỗng cho buổi mặc định), bỏ phần dự phòng in mã `__mac_dinh__`.
- Test: 2 ca mới trong `tests/test_ux1i_i3_phieu_bao_cao.py` (workspace một buổi, HTML và PDF).

## 2026-11-19 — UX1I-I3: gộp nhánh B (phiếu, vai giáo viên) với XP1 (PDF)

- Gộp `origin/claude/ux1-b-phieu` (xung đột ở `phieu_giai_trinh.py`, `api_xuat.py`, `i18n_errors.py`, tài liệu): bảng phiếu có cột "Loại CLB" (XP1) rồi "Huy chương" (B, chỉ khi bật huy chương); `i18n_loi.js` sinh lại bằng `tao_i18n_js.py`.
- `phieu_giai_trinh.py` (`_khoi_pdf`): bản PDF của phiếu có thêm dòng tóm tắt, cột Huy chương, bảng điểm các CLB đã thi, ghi chú huy chương và "Em nên làm gì tiếp", như bản HTML.
- `bao_cao_tong_hop.py` (`dung_pdf`), `api_xuat.py` (`export_bao_cao_tong_hop_pdf`): "Báo cáo tổng hợp" dạng PDF qua `xuat_pdf.py`, cùng số liệu gộp (không tên, mã, điểm).
- `phan_quyen.py`: giáo viên được gọi `export_phieu_giai_trinh_pdf` và `export_bao_cao_tong_hop_pdf`; `export_danh_sach_pdf` vẫn chỉ quản trị.
- `index.html`, `js/19_ux1b_gv.js`, `i18n.js`: khối "Theo lớp và báo cáo" thêm "In phiếu cả {cohort_l}" (MỘT tệp PDF của lớp đang chọn) và "Báo cáo tổng hợp (PDF)"; giáo viên cần 1 lần bấm sau khi vào thẻ Kết quả.
- Test: thêm `tests/test_ux1i_i3_phieu_bao_cao.py`; sửa `tests/test_ux1b_l7_phieu.py` (nay có cả hai cột) và `tests/test_xp1_phieu_pdf.py` (quyền). `docs/giai_trinh/CA_MAU.md` sinh lại: không đổi.

## 2026-11-19 — UX1I-I2: XP1 gộp vào menu "Xuất…" của A

- `index.html`, `js/03_ket_qua.js`: bỏ menu riêng `#xuatPdfMenu`; ba mục PDF (`btnPdfDsClb`, `btnPdfDsLop`, ô `pdfLop`, `btnPdfPhieuLop`) nằm trong `#xuatMenu`, menu này nay luôn hiện cho quản trị (`data-quyen="quan_tri"`), bốn nút chỉ-huy-chương vẫn ẩn khi tắt chế độ. Bỏ khoá `xp1_menu` ở `i18n.js` (không còn dùng).
- Test: thêm `tests/test_ux1i_i2_xp1_trong_menu.py` (một menu, giáo viên không thấy, "Lưu PDF" một em ≤ 4 lần bấm từ thẻ Kết quả, loại CLB đặt bằng `dat_loai_clb` vào phiếu); sửa `test_giao_dien_xp1_xuat_pdf.py` và `test_giao_dien_ux1_ket_qua.py` theo menu gộp.

## 2026-11-19 — UX1I-I1: gộp nhánh A vào nhánh tích hợp

- Lead gộp `origin/claude/ux1-a-giao-dien` (`--no-ff`, không xung đột). Không đổi mã sản phẩm; `python tao_i18n_js.py` sinh lại `i18n_loi.js` không đổi byte nào.
- Kiểm: 150 test của bộ I1 qua (`test_giao_dien_ux1_*`, `test_ux1_*`, `test_khoi_dong_backend`, `test_ws_nhan`, `test_van_phong_tu_nhien`, `test_gt4_nhat_ky_doc`, `test_gt_tich_hop`); `kiem_nhanh.py --co-so origin/main --so-seed 20` 7/7 (60 ca trùng khít).

## 2026-11-19 — XP1-L5 fix3: danh sách PDF (từ lượt xem của lead trên sổ mẫu 3 buổi)

- `xuat_pdf.py` (`bang`): tham số `cot_dau_mm` (cột đầu rộng cố định). `danh_sach_pdf.py`: cột STT rộng 13 mm (đủ "STT" in đậm và số 4 chữ số; trước đó 0,5/(0,5 + 2 x số cột) nên "STT" bị cắt dọc thành S/T/T và số 2 chữ số xuống dòng ở bảng nhiều buổi), `hoa_dau` viết hoa chữ cái đầu mọi tiêu đề và nhãn đứng đầu dòng (trước: "học sinh chưa có câu lạc bộ").
- `api_xuat.py`: `_chua_duoc_xep.pdf` nhiều buổi đếm EM khác nhau ("Số học sinh: 112", trước 222 là số lượt em x buổi) và thêm dòng "Số lượt chưa có chỗ: 222" khi hai số khác nhau.
- Test mới trong `tests/test_xp1_danh_sach_pdf.py` (+5 ca, 24 ca): độ rộng cột STT (luôn chạy), "STT" không bị cắt (pypdf), đếm em / lượt, tiêu đề viết hoa, `hoa_dau`. Xem ảnh trang trên sổ `SO_NHAP_MAU_120HS_3BUOI.xlsx` seed 3.

## 2026-11-19 — XP1-L5: tài liệu, đóng gói, hiệu năng

- `HUONG_DAN_SU_DUNG.md`: mục "Xuất PDF hàng loạt" (ba mục menu, ô chọn lớp, phiếu một em, ghi chú: CLB không có em nào được xếp thì không có tệp danh sách). `CLAUDE_CHI_TIET.md`: bản đồ mã (`xuat_pdf.py`, `danh_sach_pdf.py`, hai hàm API), số tệp test 346.
- `.github/workflows/build-windows-exe.yml`: bước soát bản đóng gói kiểm thêm hai phông `.ttf` và tệp giấy phép OFL (reportlab không đọc `.woff2`). `kiosk.spec` đã có `assets/fonts` và `collect_all("reportlab")` từ L1.
- `xuat_pdf.py`: kiểu đoạn tạo một lần (không tạo lại cho từng ô). Không đổi kết quả đầu ra.
- Hiệu năng, sổ mô phỏng `SO_NHAP_DQT_800HS_HOP_LE.xlsx` (800 em, 27 lớp, seed 3, Linux). Mục tiêu của kế hoạch: phiếu giải trình cả trường < 30 giây trên CI Linux.

  | Xuất | Không đo độ phủ | Có `--cov` |
  |---|---|---|
  | Phiếu theo lớp (28 tệp, 1.519 trang) | 12,6 giây | 21,6 giây |
  | Phiếu một tệp | 15,8 giây | 23,3 giây |
  | Danh sách theo CLB (21 tệp) | 2,7 giây | 4,1 giây |
  | Danh sách theo lớp (28 tệp) | 0,8 giây | 1,2 giây |

  Số đo thật trên CI (lần chạy 44551113280, ngưỡng cũ 30 giây): bước chạy KHÔNG đo độ phủ, các ca hiệu năng đạt; bước CÓ đo độ phủ, phiếu theo lớp 30,08 giây và phiếu một tệp 30,04 giây nên đỏ (đo độ phủ làm chậm thêm khoảng 50 %); Windows (không đo độ phủ) đạt. Vì vậy test tạm dừng đo độ phủ (`coverage.Coverage.current().stop()`, bật lại sau) CHỈ trong đoạn bấm giờ; sau sửa, máy phát triển có `--cov`: phiếu theo lớp 12,8 giây, một tệp 14,3 giây (không `--cov`: 13,2 và 14,5 giây). Mục tiêu 30 giây trên CI Linux giữ nguyên.

  Ngưỡng test: 30 giây trên Linux (mục tiêu của kế hoạch), 90 giây trên Windows (kế hoạch không đặt mục tiêu cho Windows), đổi được bằng biến môi trường `XP1_NGUONG_GIAY`; luôn in số giây đo được, không bỏ qua test.
- Test mới: `tests/test_xp1_hieu_nang.py` (4 ca, ngưỡng 30 giây), `tests/test_xp1_dong_goi.py` (5 ca: phông, giấy phép, spec, ghim phiên bản, workflow). `kiem_nhanh.py` 7/7.

## 2026-11-19 — XP1-L4: menu "Xuất PDF…" ở thẻ Xuất dữ liệu

- `index.html`, `js/03_ket_qua.js`: menu riêng `#xuatPdfMenu` (chỉ quản trị, `data-quyen="quan_tri"`) với "Danh sách theo CLB (PDF)", "Danh sách theo lớp (PDF)", ô chọn lớp `#pdfLop` (dùng lại `napOLocLop`, không có mục "chưa có lớp") và "Phiếu giải trình theo lớp (PDF)": "Tất cả lớp" ra thư mục mỗi lớp một tệp, chọn một lớp ra MỘT tệp. Ba nút khoá khi chưa có kết quả / đang chạy / đang xuất (như "Xuất theo lớp"); bấm xong menu tự đóng. Menu riêng vì "Xuất…" cũ chỉ hiện ở chế độ Huy chương và `test_giao_dien_ux1_ket_qua.py` khoá điều đó.
- `i18n.js`: khoá `xp1_menu`, `xp1_pdf_ds_clb`, `xp1_pdf_ds_lop`, `xp1_pdf_phieu_lop`, `xp1_pdf_lop_aria`, `xp1_kq_thu_muc`, `xp1_kq_mot_tep` (vi/en). Quyền backend và nhãn nhật ký đã có từ L2/L3.
- Sửa có chủ ý `tests/test_giao_dien_ux1_ket_qua.py`: "nút đang hiện" không đếm nút nằm trong menu `<details>` đang đóng (menu PDF mới có nút trong đó).
- Test mới: `tests/test_giao_dien_xp1_xuat_pdf.py` (7 ca Chromium: menu, khoá khi chưa có kết quả, gọi đúng hàm, một lớp / mọi lớp, giáo viên không thấy menu). Số tệp test trong `CLAUDE_CHI_TIET.md`: 344.

## 2026-11-19 — XP1-L3: danh sách thành viên PDF (theo CLB, theo lớp)

- `api_xuat.py`: `export_danh_sach_pdf(output_path, theo)` ("clb" hoặc "lop") ra một THƯ MỤC PDF; cùng nguồn `_du_lieu_xuat` với `export_theo_lop`, không điểm / số bốc thăm / diện trúng tuyển. Theo CLB: mỗi CLB (nhiều buổi: mỗi CLB mỗi buổi) một tệp có mã, loại CLB, giờ, địa điểm; CLB không ai được xếp không có tệp (như CSV); `_chua_duoc_xep.pdf` cho em chưa có chỗ. Theo lớp: mỗi lớp một tệp, em chưa có chỗ ở mục riêng, `_chua_co_lop.pdf`. Thêm `_loai_clb_theo_ma`.
- `danh_sach_pdf.py` (mới): bố cục hai kiểu tệp. `i18n_errors.py`: `xp1_kieu_xuat_la`. `phan_quyen.py`: hàm mới chỉ QUAN_TRI; `i18n.js`: nhãn `nkhd_export_danh_sach_pdf`.
- `docs/ke_hoach/CLAUDE_CHI_TIET.md`: số tệp test 343, bản đồ mã.
- Test mới: `tests/test_xp1_danh_sach_pdf.py` (19 ca, gồm sổ mẫu 3 buổi 120 HS).

## 2026-11-19 — XP1-L2: phiếu giải trình PDF theo lớp, có loại CLB

- `giai_trinh.py` (`dung_du_lieu_run`, `_lua_chon_rbda`, `_lua_chon_fa`): mỗi `cac_lua_chon` có thêm khoá `loai_clb` (mã `TU_DO`/`GIOI_HAN`/`TUYEN_CHON` hoặc None); chỉ thêm khoá, thuật toán xếp không đọc nó.
- `phieu_giai_trinh.py`: cột "Loại CLB" ở phiếu HTML; `dung_phieu_pdf` (cùng dữ liệu, mỗi học sinh một trang mới).
- `api_xuat.py`: `export_phieu_giai_trinh_pdf(output_path, lop, theo_lop)` (một tệp, hoặc thư mục `phieu_giai_trinh_theo_lop` mỗi lớp một PDF + `_chua_co_lop.pdf`); tách `_phieu_chuan_bi`, `_phieu_cac_em` dùng chung với phiếu HTML và `_thu_muc_xuat_moi` dùng chung với `export_theo_lop`. `_giai_trinh_dung_lai` đọc thêm `clubs.loai`.
- `xuat_pdf.py`: `dem_trang`, `san_sang`. `i18n_errors.py`: mã lỗi `xp1_thieu_thu_vien_pdf` (+ `i18n_loi.js` sinh lại). `phan_quyen.py`: hàm mới chỉ QUAN_TRI; `i18n.js`: nhãn nhật ký `nkhd_export_phieu_giai_trinh_pdf` (vi/en).
- Phiếu MỘT em: `export_phieu_giai_trinh_pdf(..., student_ids=[mã])` ra một tệp `phieu_giai_trinh_<mã>.pdf`; nút "Lưu PDF" (`#btnGtPdfMot`, chỉ quản trị) ở khung tra cứu thẻ Kết quả (`index.html`, `js/14_giai_trinh.js`, khoá i18n `xp1_luu_pdf`, `xp1_pdf_mot_xong`): tìm → chọn → Lưu PDF = 3 bước.
- Test: `tests/test_xp1_phieu_pdf.py` (22 ca), `tests/test_giao_dien_xp1_luu_pdf_mot_em.py` (Chromium). Sửa có chủ ý: `test_gt4_cau_giai_trinh.py` (cột "Mức vào được" dời từ 4 sang 5 vì thêm cột), `test_van_phong_tu_nhien.py` (thêm "PDF" vào viết tắt cho phép), `test_ws_nhan.py` (cho phép tiền tố mã lỗi `xp1_`).
- `docs/ke_hoach/CLAUDE_CHI_TIET.md`: số tệp test sửa thành 342 (đếm thật; CI #44514194103 đỏ vì còn 339), thêm hàng `xuat_pdf.py` vào bản đồ mã.
- `docs/phien/claude__ux1-b-phieu.md`: ghi chú L6/L7 đã được XP1 thay/làm. `kiem_nhanh.py` 7/7.

## 2026-11-19 — XP1-L1: lõi xuất PDF (chưa có giao diện)

- `xuat_pdf.py` (mới): `dung_pdf`, `tieu_de`, `dong_khoa_gia_tri`, `bang` (lặp tiêu đề cột, ô tự xuống dòng, thoát ký tự markup), `ngat_trang`; A4 dọc, chân trang "Trang x/y", ghi qua tệp tạm rồi đổi tên, không ghi đè (`duong_dan_khong_de`); thiếu reportlab/phông thì `ThieuThuVienPdf`.
- `assets/fonts/BeVietnamPro-Regular.ttf`, `BeVietnamPro-Bold.ttf`, `OFL-BeVietnamPro.txt` (SIL OFL; `assets/fonts` đã nằm trong `kiosk.spec` datas).
- `requirements.txt`: `reportlab==5.1.0` (thư viện mới, Truong duyệt 2026-11-18). `pypdf` KHÔNG thêm vào requirements: test đọc chữ tự bỏ qua khi thiếu nó.
- `kiosk.spec`: `collect_all("reportlab")`.
- Test mới: `tests/test_xp1_pdf_loi.py` (13 ca: 8 ca mức byte luôn chạy, 5 ca đọc chữ cần pypdf tuỳ chọn). Không đụng thuật toán/DB; `kiem_nhanh.py` 7/7.

## 2026-11-19 — UX1B R1 fix2 (từ checker)

- `giai_trinh._chuan_clb_fa`: mức vào được của CLB có thi (FA) lấy từ các dòng REJECTED đã lưu của CLB (cùng nguồn với câu "Vì sao"): có dòng RESERVED -> "Chỗ dành riêng" (không số), ngược lại `cut_score`; chưa ai bị từ chối -> "Còn chỗ". Không còn lấy điểm thấp nhất của người nhận (kể cả người giữ chỗ). Cột, thanh SVG và câu cùng một mức.
- `phieu_giai_trinh._o_chuan`: số điểm in như câu ("8" thay "8.0").
- Test: 3 ca mới trong `tests/test_ux1b_l7_phieu.py` (giữ chỗ 3 điểm + t 8 + x 7; người nhận cuối giữ chỗ; chưa ai bị từ chối).

## 2026-11-19 — UX1B R1 (từ lượt duyệt của lead)

- `giai_trinh._chuan_clb_fa`: chế độ FA, CLB có thi giờ có "Mức vào được" (điểm thấp nhất trong số người đã nhận khi CLB đầy, hay "Còn chỗ"), kể cả dòng ACCEPTED; thanh SVG có vạch đỏ. CLB không thi, dòng MEDAL: ghi huy chương của người nhận cuối ("Huy chương Vàng", `ux1b_gt_chuan_huy_chuong`). Chỉ con số của CLB.
- Lý do MEDAL chỉ còn MỘT câu: "Em đặt huy chương Bạc; các bạn đặt Vàng ở {CLB} được xét trước." (hoặc "Em chưa đặt huy chương ở {CLB}; …"); `CA_MAU.md` không đổi.
- `bao_cao_tong_hop.py`: buổi hiện "Thứ 2" (`giai_trinh.nhan_buoi`), mọi tiêu đề viết hoa chữ đầu sau khi điền nhãn, bảng nguyện vọng ghi "Số lượt xếp ({person_l} × {session_l})" (đếm lượt, không phải người).
- Test: `tests/test_ux1b_l7_phieu.py` (+1 trên sổ FA mẫu, sửa 2 câu cũ), `tests/test_ux1b_l4_bao_cao.py` (+1), `tests/test_giao_dien_ux1b_phieu.py` (sửa câu).

## 2026-11-19 — UX1B CI-1

- `index.html`: chữ dự phòng của nhóm `ux1a_nhom_cai_dat` đổi thành "Cài đặt và quản lý" cho khớp `i18n.js` (`tests/test_t3_l1_chu_du_phong.py`). Không đổi test.

## 2026-11-19 — UX1B-L8-B: tài liệu phiếu, ảnh, bảng "Sau"

- `HUONG_DAN_SU_DUNG.md`: mục "Phiếu giải trình và Báo cáo tổng hợp" (nội dung phiếu mới, khối "Theo lớp và báo cáo", thẻ học sinh không số khoá); hàng Kết quả; nhóm "Cài đặt và quản lý". `docs/giai_trinh/HUONG_DAN_CHAY.md`, `KICH_BAN_DEMO.md`: tên nhóm mới.
- `docs/ke_hoach/ux/anh/04_phieu.png`, `phieu_mau.pdf`, `03_tra_cuu_HS004.png` chụp lại bằng `chup_phieu.py` (Chromium, dữ liệu MÔ PHỎNG, hạt giống 42).
- `UX1_RA_SOAT.md` bảng "Sau": phiếu một em đo 5 lần bấm, CHƯA đạt mục tiêu 4 (cần nút PDF của XP1, tích hợp I3); báo cáo tổng hợp 1 lần bấm (HTML).
- `docs/ke_hoach/CLAUDE_CHI_TIET.md`: hai hàng bản đồ mã (`bao_cao_tong_hop.py`, `js/19_ux1b_gv.js`, `_huy_chuong_ca_so_sai`).
- `CA_MAU.md` và gói minh chứng: câu chữ không đổi từ L7, test sinh lại giống từng byte vẫn qua.

## 2026-11-19 — UX1B-L5c fix1 (từ checker)

- `api_quan_ly._huy_chuong_ca_so_sai`: MỘT nơi giữ ngưỡng "cả sổ sai" (từ một nửa số học sinh có nguyện vọng); `get_data_health_report` chỉ trả `gop_huy_chuong` khi qua ngưỡng, `get_san_sang_huy_chuong` thêm `huy_chuong_ca_so`. Ít em sai: giữ từng dòng có mã, thanh "Việc tiếp theo" không nhảy sang Cài đặt, khung Cài đặt vẫn cho đặt loại CLB (kèm nút Quay lại).
- Không in "ví dụ ở: " rỗng: mã lỗi mới `ux1b_huy_chuong_gop_khong_clb`.
- Dòng đỏ quyền riêng tư của khung Xuất trở lại hiện sẵn: tệp xuất mặc định có sheet "Điểm chuẩn" và "Dấu vết" (hạt giống, bộ số bốc thăm).
- Test: `tests/test_giao_dien_ux1b_l5c.py` thêm r1b (ít em sai), r1c (không có tên CLB), r5 đổi (dòng đỏ vẫn hiện).

## 2026-11-19 — UX1B-L5c: năm đề xuất của UX1_DANH_GIA_A §4 (chỉ thông điệp / bố cục)

- Đề xuất 1: `api.get_data_health_report` trả thêm `gop_huy_chuong` {n_em, n_clb, clb (tên, tối đa 3)} (danh sách `warnings` và `n_high` GIỮ NGUYÊN); `js/02_van_hanh.js` gộp các dòng `fa_huy_chuong_*` thành MỘT dòng `ux1b_huy_chuong_gop` (mã mới trong `i18n_errors.py`) có số em và tên CLB, kèm nút "Mở Cài đặt"; thanh "Việc tiếp theo" (`js/17_viec_tiep_theo.js`) có trạng thái `huy_chuong_sai` trỏ khung Cài đặt (`ux1bMoCaiDat`, `js/19_ux1b_gv.js`); nút "Quay lại Chia 100 điểm" cạnh câu "nạp lại sổ" (`js/18_cai_dat.js`).
- Đề xuất 2: `get_san_sang_huy_chuong` thêm `n_hoc_sinh`; khi có ô huy chương sai, khung sửa tại chỗ chỉ còn câu "nạp lại sổ" + "Tải sổ mẫu có huy chương" + "Quay lại Chia 100 điểm", ẩn nút loại CLB. `tests/test_giao_dien_ux1_cai_dat.py`: tách bài "chưa sẵn sàng" thành hai (cả sổ sai: không nút loại; sổ không có huy chương: sửa loại tại chỗ đến "Sẵn sàng").
- Đề xuất 3: "Sau khi xếp": mỗi hành động có một dòng hệ quả, nút/ô số/chữ "ngày" cùng một hàng; đang bật thì nút nói trọn câu ("Nhận khiếu nại trong 3 ngày"). Nhãn nút khi tắt giữ nguyên.
- Đề xuất 4: khung tra cứu: ô tìm to ở đầu, chữ gợi ý khác ô lọc bảng; dải 4 bước + ba nút mã tra cứu gập vào "Mã tra cứu…" (`#gtMaFold`, chỉ quản trị). Test cũ mở gập bằng `mo_gap_ma` (`tests/_trinh_duyet.py`); chỉ đổi cách chọn, không bỏ test.
- Đề xuất 5: nhóm "Cài đặt" đổi tên "Cài đặt và quản lý" (khớp trang Quản lý); dòng đỏ quyền riêng tư của khung Xuất chuyển vào "Tuỳ chọn khác".
- `tests/test_ws_nhan.py`: thêm mã `ux1b_huy_chuong_gop` vào `MA_MOI_SAU_ANH_CHUP`.
- Test mới: `tests/test_giao_dien_ux1b_l5c.py` (5, mỗi đề xuất một test).

## 2026-11-19 — UX1B-L7 fix2 (từ checker)

- `tests/test_giao_dien_gt1_tra_cuu.py`, `tests/test_gt4_cau_giai_trinh.py`: chọn ô "Vì sao" / "Mức vào được" theo vị trí cuối (không theo chỉ số cố định), để cột Huy chương (và cột Loại CLB của XP1 sau này) không làm lệch. Chỉ sửa bộ chọn, không bỏ test.

## 2026-11-19 — UX1B-L7 fix1 (từ checker)

- `fa_ly_do.cau_ly_do` (MEDAL): CLB không có điểm thi (`diem_em` rỗng) nói "Các bạn đặt huy chương cao hơn ở {CLB} được xét trước." thay vì "bằng điểm"; `docs/giai_trinh/HUONG_DAN_CHAY.md` sửa ví dụ cho khớp.
- `api_xuat.tra_cuu_hoc_sinh`: phản hồi cho học sinh bỏ `run.seed` và `stb_em` từng dòng (đường quản trị / giáo viên giữ nguyên).
- Test thêm trong `tests/test_ux1b_l7_phieu.py` (3).

## 2026-11-19 — UX1B-L7: nội dung phiếu giải trình (không gồm loại CLB — XP1)

- `giai_trinh.py`: `tom_tat_dong`, `cac_buoc_tiep`, `_diem_da_thi`, `NHAN_HUY_CHUONG`, `CHU_THICH_HUY_CHUONG`; `giai_trinh_mot_hoc_sinh` trả thêm `tom_tat_dong`, `buoc_tiep` (chỉ khi có buổi chưa có chỗ), `chu_thich_huy_chuong` (FA), `diem_da_thi` mỗi buổi; FA: mỗi dòng có `huy_chuong` (chỉ của chính em), dòng lý do MEDAL nối câu "Em đặt huy chương X; các bạn đặt Y được xét trước."
- `api_xuat._giai_trinh_dung_lai`: đọc `wharton_bids` (FA) và cờ `fa_vong_2` / `fa_diem_danh` / `fa_khieu_nai` thành `tinh_nang`.
- `phieu_giai_trinh.py`: dòng tóm tắt, bảng điểm CLB đã thi + thanh SVG (chỉ số, đã thoát, không tệp ngoài), khối "Em nên làm gì tiếp", cột "Huy chương" ngay sau cột CLB (chỉ FA) + chú giải; cột "Điểm thi", "Chỗ đã nhận / tối đa"; "Mức vào được" = "Chọn ngẫu nhiên khi bằng điểm" thay cho "Bốc thăm".
- `js/14_giai_trinh.js`, `i18n.js` (`ux1b_gt_*`, đổi `gt_th_diem`, `gt_th_cho`, `gt_chuan_boc_tham`), `style.css`: thẻ trên màn hình cùng nội dung; thẻ học sinh bỏ "số khoá bốc thăm" (quản trị / giáo viên vẫn thấy).
- `bao_cao_tong_hop.py`: thêm dòng "dữ liệu đã sửa sau lần xếp" khi kết quả cũ (gợi ý của checker L4-B).
- `docs/giai_trinh/CA_MAU.md` sinh lại (không đổi byte), `GOI_MINH_CHUNG.docx/.pdf` sinh lại.
- Test mới: `tests/test_ux1b_l7_phieu.py` (10), `tests/test_giao_dien_ux1b_phieu.py` (3, Chromium), thêm 1 test ở `tests/test_ux1b_l4_bao_cao.py`.

## 2026-11-19 — UX1B-L4-B: "Báo cáo tổng hợp" + khối chọn lớp ở thẻ Kết quả

- `bao_cao_tong_hop.py` (mới): `gom_du_lieu` (số liệu từ `get_dashboard_status`, `get_do_phu`, `get_club_fill_stats`, `get_phan_bo_nguyen_vong` + số em chưa có chỗ theo lớp; danh sách trắng khoá, không mã/tên/điểm/số bốc thăm) và `dung_html` (thuần, `html.escape`, một tệp tự đủ).
- `api_xuat.py`: `export_bao_cao_tong_hop` (HTML, không ghi đè, từ chối khi chưa có kết quả); `phan_quyen.py`: `giao_vien`; nhật ký thao tác: một dòng tự động, nhãn `nkhd_export_bao_cao_tong_hop` (vi/en).
- Giao diện: khối `<!-- UX1B -->` (`#ux1bPanel`) ngay sau `#gtPanel` ở thẻ Kết quả: chọn lớp (mở bảng Theo lớp), "Xuất theo {cohort_l}", "Báo cáo tổng hợp"; `js/19_ux1b_gv.js`, khoá i18n `ux1b_*`. KHÔNG có nút "In phiếu cả lớp" (XP1, nối ở bước tích hợp I3).
- Test mới: `tests/test_ux1b_l4_bao_cao.py` (7), `tests/test_giao_dien_ux1b_vai_gv.py` (3, Chromium).

## 2026-11-18 — UX1A-L2b fix4: CI #1014 còn 2 job đỏ

- `js/02_van_hanh.js` (`loadHealthReport`), `js/17_viec_tiep_theo.js` (`capNhatViecTiepTheo`, `initViecTiepTheo`): thanh "Việc tiếp theo" dùng lại kết quả `get_data_health_report` vừa có hoặc lần hỏi đang bay, và không tự vẽ lúc `init()`; lúc khởi động chỉ còn MỘT lần gọi (trước: 4).
- `tests/test_ws_nhan.py`: `SUA_CO_Y` của `health_oversubscribed_buoi` khớp câu mới (bỏ gạch ngang ở fix3).

## 2026-11-18 — UX1A-L2b fix3: sửa CI #1013 đỏ

- `js/18_cai_dat.js` (`ux1aVeSauXep`, `ux1aTaiCaiDat`): đọc `(data.config || {}).rules`, hết lỗi JS `Cannot read … 'rules'` khi backend trả `data: {}`.
- `i18n.js`: thêm nhãn nhật ký `nkhd_dat_loai_clb` (vi/en); bỏ gạch ngang nối câu ở `ux1a_ss_huy_chuong_sai`, `ux1a_ss_thieu_tu_do`.
- `i18n_errors.py` (+ `i18n_loi.js` sinh lại): bỏ gạch ngang nối câu ở `so_nhap_canh_bao_huy_chuong_che_do_tat`, `health_oversubscribed_buoi`; `so_nhap_canh_bao_wharton_trong` (vi) lại nói "tắt điểm quyết tâm".
- `index.html`: chữ dự phòng `import_hint` khớp catalog.
- Không thêm test mới; sửa để các test sẵn có qua lại.

## 2026-11-18 — UX1A-L2b fix2 (từ lượt duyệt của lead)

- `get_san_sang_huy_chuong` thêm `huy_chuong_sai` (+ `huy_chuong_sai_vd`): số học sinh có ô không phải huy chương hợp lệ hoặc có huy chương ở CLB Tự do, đọc bằng `fa_daa.kiem_ho_so_huy_chuong` (chỉ đọc, không đổi dữ liệu). Còn > 0 thì `san_sang = false` và bảng sửa tại chỗ nói MỘT dòng "n học sinh có giá trị không phải huy chương … nạp lại sổ có cột Huy chương (Vàng/Bạc/Đồng)" thay vì "Sẵn sàng" (trước đây báo sẵn sàng mà lần chạy vẫn bị chặn).
- Khung "Sau khi xếp": "Mở vòng 2" chỉ hiện khi còn em chưa có chỗ, "Mời danh sách chờ" chỉ khi còn chỗ trống (đang bật thì vẫn hiện để tắt).
- Nút "Hoàn tác" ở thông báo nổi: chữ trắng, gạch chân, rõ trên nền xanh.
- Test: `tests/test_ux1_cai_dat_backend.py` (sổ chế độ thường chưa sẵn sàng; sổ huy chương hợp lệ sẵn sàng VÀ chạy được), `tests/test_giao_dien_ux1_cai_dat.py` (+4).

## 2026-11-18 — UX1A-L8-A: tài liệu, ảnh chụp, bảng "Sau" đo được

- `HUONG_DAN_SU_DUNG.md`: bảng điều hướng thành 4 nhóm; mục mới về thanh "Việc tiếp theo", Cài đặt (ba thẻ), sổ mẫu có huy chương, Vàng/Bạc/Đồng; bỏ số thứ tự thẻ cũ (01–06). `docs/giai_trinh/HUONG_DAN_CHAY.md`, `KICH_BAN_DEMO.md`, `KICH_BAN_VIDEO.md`: cách bật chế độ huy chương theo giao diện mới. `docs/ke_hoach/CLAUDE_CHI_TIET.md`: bản đồ mã (`js/17`, `js/18`, `get_san_sang_huy_chuong`, `dat_loai_clb`, lớp đọc huy chương), số tệp/ca test (339 / 6.845).
- Chữ hiển thị trỏ tới hộp "Tính năng sau khi xếp…" đã bỏ nay trỏ tới Cài đặt / khung "Sau khi xếp": `i18n_errors.py` (`so_nhap_canh_bao_wharton_trong`), `mau_forms_thi_clb/tao_mau_forms.py` (+ `tests/test_fg7_bieu_mau_sau_ket_qua.py`).
- Poster: `poster/DU_LIEU_POSTER.md` (tên thẻ), ảnh giao diện chụp lại (`poster/hinh/giao_dien_*.png`). CHƯA dựng lại `poster_*.pdf/pptx` (cần python-pptx, matplotlib: thư viện chưa có trong môi trường) -> mục "Cần Truong".
- `docs/ke_hoach/ux/chup_luong_chinh.py` viết lại: chụp ảnh mới VÀ in số lần bấm; ảnh trong `docs/ke_hoach/ux/anh/` thay mới (`11_ws_tinh_nang.png` bỏ, `11_cai_dat.png` thêm; `04_phieu.png`, `phieu_mau.pdf` KHÔNG đụng: nhóm B). `UX1_RA_SOAT.md` mục 2b: bảng "Sau" với số đo (nạp→chạy→tải = 4; xử lý em chưa có CLB = 1; GV chủ nhiệm ≤ 2; học sinh 2); dòng phiếu PDF và báo cáo BGH ghi "nhóm B, sau tích hợp".

## 2026-11-18 — UX1A-L5b: ô huy chương nhận Vàng/Bạc/Đồng

- Chế độ huy chương BẬT: ô huy chương của Sổ nhập nhận `Vàng/Bạc/Đồng` (không phân biệt hoa/thường, dấu; cả `vang/bac/dong`, `gold/silver/bronze`), đổi về 60/30/10 ngay ở lớp đọc (`so_nhap.chuan_hoa_chu_huy_chuong`, gọi trong `api_nhap._doc_so_nhap`); giá trị lưu (`wharton_bids`), `fa_daa.kiem_ho_so_huy_chuong` và kết quả xếp không đổi. Chữ lạ vẫn báo `fa_huy_chuong_gia_tri_sai`. Chế độ tắt: không ánh xạ (như cũ). Đường Forms đi qua sổ nhập nên được phủ cùng chỗ.
- Sổ mẫu có huy chương: ô chọn sổ xổ xuống `Vàng,Bạc,Đồng,60,30,10`; Hướng dẫn: "Vàng / Bạc / Đồng hoặc 60 / 30 / 10". Sổ mẫu thường KHÔNG có dòng này nên giữ nguyên (đã so với bản cũ: giá trị ô và quy tắc nhập giống hệt).
- Sửa nhỏ của L5: nút "Bật chế độ huy chương" chỉ hiện khi đang mở một workspace.
- Test mới: `tests/test_ux1_l5b_huy_chuong_chu.py` (9: số vs chữ cho `wharton_bids` VÀ `match_results` giống hệt, hoa/thường/không dấu/tiếng Anh, chữ lạ, chế độ tắt, Hướng dẫn), thêm 1 test giao diện ở `tests/test_giao_dien_ux1_nhap_so.py`.

## 2026-11-18 — UX1A-L5: cảnh báo đúng mức và đúng lời; sổ huy chương sai chế độ; hai sổ mẫu

- Ba cảnh báo "vượt chỉ tiêu" (`health_oversubscribed`, `_buoi`, `_chua_khai_buoi`) từ "info" lên "medium" (vẫn không chặn: chỉ "high" chặn; không chỗ nào chặn theo mức này) và rút còn MỘT câu + MỘT hành động (`i18n_errors.py`).
- Xem trước sổ (`xem_truoc_so_nhap`): sổ có cột Huy chương (`so_nhap.TEN_COT_HUY_CHUONG`, cờ `co_cot_huy_chuong` của `doc_so_nhap`) hoặc cột Loại mà chế độ huy chương TẮT → cảnh báo mới `so_nhap_canh_bao_huy_chuong_che_do_tat` kèm nút "Bật chế độ huy chương" (`#btnBatHuyChuong`: `update_workspace_config {wharton, fa_daa}` rồi đọc thử lại sổ đang chờ; quản trị, có dòng nhật ký; không bật ngầm). Chỉ đổi thông điệp: cái được lưu và cách chạy không đổi (60 ca trùng khít).
- Nạp sổ huy chương khi chế độ tắt: thêm một dòng tóm tắt "n … chưa đặt đủ điểm quyết tâm (huy chương)" trên danh sách gom (5 ví dụ + "và N nữa" giữ nguyên); gợi ý ở khung lỗi chạy nói tới chế độ huy chương.
- "Tải sổ nhập mẫu": giữ nguyên (sổ mẫu thường) + nút mới "Tải sổ mẫu có huy chương" (`tao_so_nhap_mau(output_path, kieu)`, kiểu "huy_chuong" → `che_do_fa=True`; Hướng dẫn nói chế độ phải bật).
- Test mới: `tests/test_ux1_l5_backend.py` (7), `tests/test_giao_dien_ux1_nhap_so.py` (5). Cập nhật theo chủ ý đổi chữ: `tests/test_data_health.py` (mức "medium"), `tests/test_ws_nhan.py` (`SUA_CO_Y` + mã mới), `tests/du_lieu_ws/chu_ui_doi_co_y_t3.json` (`import_hint`).

## 2026-11-18 — UX1A-L3 fix1

- `nhapTatCa()` xoá dòng `#feedbackImportAll` cũ trước khi thử lại (lỗi lần trước không còn dính sau khi nạp thành công); test fail→thử lại→thành công trong `test_giao_dien_upload.py`.
- Thanh "Việc tiếp theo", trạng thái "Xử lý n …": thêm nút PHỤ `#viecTiepTheoNut2` "Xuất kết quả" (cùng hành động với trạng thái "xuất") để sổ mẫu thật (còn em chưa có CLB) vẫn tải kết quả trong 4 lần bấm; test không giả lập trong `test_giao_dien_ux1_tiep_theo.py`.

## 2026-11-18 — UX1A-L3: thẻ Kết quả tra cứu trước, một menu "Xuất…", thông báo nạp sổ một lần

- `#gtPanel` (tra cứu một học sinh) lên ĐẦU thẻ Kết quả, trên `#kqBang`; bỏ liên kết nhảy `#gtNhay` và khoá i18n `gt_nhay`.
- Thẻ "Chi tiết": chỉ hai nút xuất chính hiện sẵn ("Xuất kết quả (Excel)", "Xuất theo lớp"); bốn nút phụ (lý do, nhu cầu, gợi ý chỉ tiêu, biên bản bốc thăm) vào menu `#xuatMenu` "Xuất…" (chỉ có ở chế độ Huy chương). Giữ nguyên id và trình xử lý.
- Nạp sổ: câu kết quả (số CLB, học sinh) chỉ hiện ở hàng của tệp; bỏ dòng `#feedbackImportAll` khi thành công; thông báo nổi chỉ xác nhận "Đã nạp sổ".
- Thanh "Việc tiếp theo": trạng thái "Xuất" bấm là xuất luôn (tuỳ chọn mặc định) → luồng nạp → chạy → tải = 4 lần bấm (test `test_luong_chinh_nap_chay_tai_ket_qua_bon_lan_bam`).
- Test mới: `tests/test_giao_dien_ux1_ket_qua.py` (4). Sửa test cũ theo vị trí: fa_ket_qua, sg11a_ve_sinh (mở menu / chờ ở trạng thái attached), gt4_man_hoc_sinh (bỏ `#gtNhay`), upload, xoa_du_lieu (kết quả nạp ở hàng tệp).

## 2026-11-18 — UX1A-L2b: Cài đặt = một câu hỏi, ba thẻ, lưu ngay

- Mới: thẻ "Chỉ xếp thứ tự" / "Chia 100 điểm" (mặc định) / "Huy chương" (`js/18_cai_dat.js`, thành phần `ux1aTaoThe`) ánh xạ `wharton` + `fa_daa`; lưu ngay bằng MỘT lời gọi `update_workspace_config` (ghi một dòng nhật ký thao tác như mọi lần gọi khi có tài khoản), áp dụng tại chỗ, thông báo "Đã chuyển sang … · Hoàn tác" 10 giây; lỗi hiện dưới thẻ, thẻ không đổi. Một dòng "Cách xét khi đông" sinh từ Tiêu chí xếp; "Thay đổi…" mở mục Nâng cao.
- Một nơi duy nhất: panel `#ux1aCaiDat` (đầu thẻ Quản lý), mục ⋯ "Cài đặt…" (thay "Tính năng sau khi xếp…", hộp `wsMoTinhNang` đã xoá), bước 3 trình tạo workspace (cùng thành phần; ô điểm quyết tâm / huy chương / 4 ô theo dõi bỏ). Ô "Xét điểm quyết tâm" của Tiêu chí xếp bỏ (chỉ tự tắt cờ khi lựa chọn làm nó vô nghĩa).
- Huy chương mà dữ liệu chưa sẵn sàng: sửa tại chỗ (viên "Tự do · Giới hạn · Tuyển chọn" theo CLB, chọn CLB Tự do cho buổi thiếu, điểm sàn) cho tới "Sẵn sàng". Backend mới: `get_san_sang_huy_chuong` (đọc), `dat_loai_clb` (ghi, dùng lại `fa_daa.ghi_thuoc_tinh_clb`); thêm vào `phan_quyen.py`.
- Việc sau khi xếp thành hành động ở thẻ "Chi tiết và xuất tệp" (`#ux1aSauXep`, chỉ ở chế độ Huy chương): Mở vòng 2, Nhận khiếu nại trong [n] ngày, Điểm danh, Mời danh sách chờ, Thu phản hồi.
- Test mới: `tests/test_giao_dien_ux1_cai_dat.py` (10), `tests/test_ux1_cai_dat_backend.py` (7). Viết lại theo thẻ: ws_wharton_giao_dien, a13_13_kiem_nhan, fa_cai_dat, fa_gap1/gap3, fg8_cau_chu, fg1_bat_tinh_nang, sg2_diem_quyet_tam, sg11b, gt2_tieu_chi, gt4_tieu_chi, ws_giao_dien (một test cũ "FA bật, điểm quyết tâm tắt" nay không tạo được từ giao diện; backend vẫn từ chối, test ở test_a13_13_kiem_nhan.py).
- L2: nhóm điều hướng ẩn theo thuộc tính (hidden / vai giáo viên), không theo getClientRects.

## 2026-11-18 — UX1A-L2: thanh bên 4 nhóm

- Thanh bên: 4 nhóm "1. Nạp & xếp" (pipeline), "2. Nhập tay" (fallback, scoring), "3. Kết quả & phiếu" (results, others), "Cài đặt" (admin, chuan_bi). Nút nhóm mở thẻ đầu còn hiện; nhóm không còn thẻ hiện (vai giáo viên, thẻ ẩn) tự ẩn (`capNhatNhomDieuHuong`, `js/01_khung.js`). Mọi `.nav-item[data-tab]` và id giữ nguyên, vẫn bấm được từ nhóm khác. Giáo viên vào "Kết quả" như cũ.
- Cài đặt: "Tiêu chí xếp" + "Thử cấu hình" gấp vào `<details id="ux1aNangCao">` đóng mặc định, đặt SAU phần sửa CLB/học sinh.
- Việc tiếp theo (L1): trạng thái "đã chạy" dùng `has_results` (hoặc `n_matched > 0`).
- Test mới: `tests/test_giao_dien_ux1_dieu_huong.py` (5). Sửa test theo selector: GT2/GT4 mở `#ux1aNangCao` sau khi vào thẻ Quản lý; `test_giao_dien_a14_lop.py` đổi thứ tự thẻ kỳ vọng.

## 2026-11-18 — UX1A-L1: thanh "Việc tiếp theo"

- Mới: `#viecTiepTheo` ở đầu `<main>` (chỉ quản trị) — một nút chính theo trạng thái: nạp sổ → xem cảnh báo chặn → chạy → xử lý n {person_l} chưa có {slot_l} → xuất. Ô "Cần xử lý" ở thẻ "Chi tiết" dùng chung hành động. Mã: `js/17_viec_tiep_theo.js` (mới), móc ở `js/02_van_hanh.js`, `js/03_ket_qua.js`, `js/08_khoi_dong.js`; khoá i18n `ux1a_*`.
- Test mới: `tests/test_giao_dien_ux1_tiep_theo.py` (6). Không đổi backend/thuật toán; invariant 1 trùng khít (60 ca).

## 2026-11-18 — UX1a: rà soát thao tác người dùng (mục mới UX1, Truong duyệt)

- Mới: `docs/ke_hoach/ux/UX1_RA_SOAT.md` (số lần bấm theo 4 nhóm người dùng, 10 vấn đề, đề xuất UX1b/UX1c), ảnh `docs/ke_hoach/ux/anh/`, script chụp `docs/ke_hoach/ux/chup_luong_chinh.py`, `chup_phieu.py` (dữ liệu MÔ PHỎNG).
- Không đổi mã sản phẩm; không test mới.

## 2026-11-18 — GT4 fix 2: các ghi chú nhỏ của checker (L2, L3, L5, L6, L7) + Gate

- L2: thông báo nổi sau khi xuất chỉ nói đã xuất gì (đường dẫn đầy đủ vẫn ở dòng dưới nút) nên không che bảng kết quả.
- L2 (còn sót): nút do JS sinh (`xu_ly_khieu_nai`, `tra_loi_moi`) mang `data-quyen="quan_tri"` — giáo viên không còn thấy.
- L3: thẻ "Bước tiếp theo" ghi "tệp hướng dẫn cài đặt đi kèm" (không còn nhắc `.md`); thẻ đang chọn của hộp Tài khoản thấy rõ; "Đổi mật khẩu" xuống cuối hộp (danh sách + "Thêm tài khoản" lên trước); `HUONG_DAN_CAI_DAT.md` nói rõ trường hợp `.exe` ở thư mục chỉ-đọc.
- L5: nút xác nhận thoát đổi thành "Có, thoát" (không trùng tên nút "Thoát"); ô "Hiện mã" cho mã tra cứu; chỉ còn một dòng chờ khi bị khoá (dòng lỗi `gt1_tam_khoa` bỏ câu "đợi một phút", đồng hồ đếm nói số giây; đổi sang mã khác thì dòng lỗi mất); nhấn dòng kết quả cuộn tức thì tới khung; tên trường cập nhật cả khi nạp muộn sau khi tải lại trang; nút Xem thẳng hàng với ô nhập.
- L6: hộp rộng `min(960px, 92vw)` ở thẻ nhật ký; bộ lọc xếp ngang; nhãn "Ngày" (không còn "năm-tháng-ngày" sai với ngôn ngữ trình duyệt); chi tiết hiện "Vai trò: Quản trị" thay vì `quan_tri`.
- L7: chỉ một nút chính trong khung Thử cấu hình ("So sánh" thành nút phụ).
- Không sửa (quyết định nội dung của Truong): câu "dành một số chỗ cho nhóm được giữ chỗ" của L4 có đúng điều nhà trường muốn nói với phụ huynh không.
- Gate: `ruff` sạch; `kiem_nhanh` 7/7 với 20 seed (60 ca trùng khít); dựng lại `GOI_MINH_CHUNG.docx/.pdf`.
- Test mới: 3 ca vào `test_giao_dien_gt4_man_hoc_sinh.py`/`test_giao_dien_gt4_phien_rieng_tu.py`.

## 2026-11-18 — GT4 fix: sửa các lỗi checker báo (B1–B3, OL1, OL2) và các test hỏng trên CI

- B1 (L3): xoá tệp rỗng `--xoa-tai-khoan` bị commit nhầm ở thư mục gốc.
- B2 (L5, `js/14_giai_trinh.js`): khoá tạm chỉ chặn nút "Xem" khi ô mã học sinh đang là mã bị khoá (backend khoá theo từng mã); đổi mã thì mở lại, quay lại mã cũ thì khoá lại.
- B3 (L5, `style.css`): nút ngôn ngữ trên màn học sinh dùng chữ tối, 14 px, vùng bấm ≥ 40 px (trước: chữ trắng 75 % trên nền sáng, tương phản ~1,1:1).
- OL1 (GT3, `js/16_tai_khoan.js` + `style.css`): lớp phủ đăng nhập/đăng xuất đục (`.tk-kin`) — không còn đọc được tên, mã, CLB học sinh phía sau; hộp "Tài khoản" giữ nền mờ.
- OL2 (GT3, `js/00_nen.js`): mọi lỗi `gt3_can_dang_nhap` (hiện qua toast hoặc ô báo lỗi) hỏi lại phiên ngay → mở hộp đăng nhập, không đợi vòng hỏi 30 giây.
- CI: `test_ws_nhan` thêm 3 mã lỗi GT4 vào danh sách mã mới (`gt4_ngay_sai`, `tep_khong_hop_le`, `tep_khong_mo_duoc`); `i18n.js` đổi "Xuất so sánh (HTML)" → "(trang web)" / "(web page)" và "Seed" → "Draw number" (test văn phong); hai test Chromium dễ chập chờn trên CI chậm được sửa: đo nhãn–ô trong MỘT lần đánh giá và đợi danh sách tài khoản dàn xong; đợi `inert` về false sau khi thoát chế độ học sinh (không nới điều kiện, vẫn khẳng định trạng thái cuối).
- Test mới: `tests/test_giao_dien_gt4_phien_rieng_tu.py` (2), thêm 2 ca vào `tests/test_giao_dien_gt4_man_hoc_sinh.py`.
- Chưa sửa (ghi nhận): `test_a13_12_browser_host.py::test_tai_lai_trang_khong_tat_may_chu` hỏng một lần trên Windows CI, qua trên Linux — cần chạy lại trên CI để biết có chập chờn không.

## 2026-11-17 — GT4-L7: thiết kế lại khung Tiêu chí xếp / Thử cấu hình / so sánh (R8)

- Nguyên nhân gốc: nhãn và ô chọn là các phần tử flex rời nhau trong `.admin-form-grid`, `.check-row` không có CSS, `<ol>` mặc định. Làm lại bằng mẫu `.club-field` (nhãn trên ô) và các biến màu sẵn có (`style.css`, khối "GT4-L7"); `index.html` dựng lại hai khung; không dùng kỹ năng `formal-uidesign` (không có trong môi trường).
- Tiêu chí xếp: hai cột ≥ 1000 px (thẻ thứ tự bên trái với số thứ tự dạng huy hiệu, biểu mẫu bên phải), một cột dưới đó; nhãn trên ô, ô chọn ≤ 360 px, ô văn bản có nhãn + gợi ý một dòng, ô tích có hàng riêng và gợi ý thụt vào, nút Lưu căn phải; dòng "chưa dùng" là danh sách màu xám.
- Thử cấu hình: dải ba bước, hai ô chọn lần cạnh nhau, nút So sánh chính + hai nút xuất phụ, khối "Dùng tiêu chí…" tách bằng đường viền có câu nói rõ chỉ lưu tiêu chí; cảnh báo vàng (không chặn) khi chỉ theo nhóm mà chưa có nhóm, hoặc "nhóm đứng trước điểm" với danh sách rỗng.
- So sánh: `tieu_chi.tom_tat_so_sanh` (một câu chỉ có số, vi/en), `tieu_chi.chenh` (+3 / −2), `so_sanh_lan_chay` thêm `run_at`, `tang`, `tom_tat` (khoá thêm, không đổi khoá cũ); giao diện: câu tóm tắt, hai thẻ lần chạy với tiêu chí hai tầng tách riêng, bảng tiêu đề cố định + số căn phải + chênh lệch có chữ, danh sách đổi chỗ gập mặc định (nút "Hiện danh sách (n)"), cột Buổi chỉ khi nhiều buổi, không in `__mac_dinh__`. Tệp HTML xuất (`dung_html_so_sanh`) có cùng cấu trúc (thẻ, `<details>`, sticky, +/−).
- Cùng nhịp cho khung tra cứu, hộp tài khoản, màn học sinh (lớp `.gt-ui`: nhãn trên ô, chữ ≥ 14 px, ô ≥ 36 px, tương phản ≥ 4,5:1, vòng focus 3 px).
- Ảnh trước/sau ở 1280 px (MÔ PHỎNG): `docs/phien/anh_gt4/l7_{truoc,sau}_{tieu_chi,thu}_1280.png`.
- Test mới: `tests/test_gt4_so_sanh.py` (7), `tests/test_giao_dien_gt4_tieu_chi.py` (13 ca Chromium: 1280/1024 px, nhãn–ô, hai cột, ô tích, thẻ so sánh, cảnh báo, tương phản/cỡ chữ/ô bấm, focus).

## 2026-11-17 — GT4-L6: nhật ký thao tác đọc được (R7)

- `nhat_ky.py` + `api_nhat_ky.py`: lọc phía máy chủ thêm `chi_tu_choi` (kết quả khác `ok`) và `ngay` (`YYYY-MM-DD`, sai dạng → lỗi mới `gt4_ngay_sai` ở `i18n_errors.py`); `get_nhat_ky_thao_tac` trả thêm `hanh_dong_co` (các tên hành động có mặt, cho ô chọn). CSV xuất vẫn DẠNG THÔ (tên hành động, mã kết quả nguyên văn), chỉ thêm hai tham số lọc.
- `js/16_tai_khoan.js` + `i18n.js` (vi+en): nhật ký ra khỏi phần đầu hộp Tài khoản sang thẻ riêng "Nhật ký thao tác" (hai thẻ, thẻ đang mở được giữ khi đổi ngôn ngữ); một từ điển `nkhd_*` (87 hàm có ghi nhật ký), `nkvai_*`, `nkkq_*`, `nkkey_*` với nhãn Việt/Anh, tên lạ giữ nguyên chữ; ô lọc "Thao tác" là `<select>` điền từ `hanh_dong_co`; ô "chỉ bị từ chối hoặc lỗi"; ô ngày; giờ hiện `dd/mm/yyyy hh:mm`; `chi_tiet` hiện `khoá: giá trị`; dòng `tra_cuu_hoc_sinh` không có người → "Học sinh tự tra cứu".
- Sửa test cũ theo L6: `tests/test_giao_dien_gt3_dang_nhap.py::test_nhat_ky_thao_tac_hien_trong_hop_tai_khoan_cua_quan_tri` (mở thẻ nhật ký, nhãn tiếng Việt, chọn hành động bằng `<select>`).
- `docs/giai_trinh/HUONG_DAN_CHAY.md` §8 cập nhật mô tả nhật ký (gói `GOI_MINH_CHUNG` dựng lại ở lô cuối).
- Test mới: `tests/test_gt4_nhat_ky_doc.py` (8 test + từ điển đủ khoá vi/en cho mọi hàm có ghi nhật ký), `tests/test_giao_dien_gt4_nhat_ky.py` (4 test Chromium).

## 2026-11-17 — GT4-L5: màn học sinh và vị trí khung tra cứu (R9)

- Màn học sinh (`index.html`, `js/14_giai_trinh.js`, `style.css`, `i18n.js` vi+en): nhãn thấy được "Mã {person_l}" / "Mã tra cứu" (theo từ vựng workspace), tên workspace nếu có (workspace chưa có trường logo nên chỉ tên), nút đổi ngôn ngữ ngay trên màn, Enter gửi, lỗi thì con trỏ về ô đầu, khoá tạm thì đếm ngược số giây còn lại và khoá nút Xem.
- `api_xuat.tra_cuu_hoc_sinh`: lỗi `gt1_tam_khoa` kèm tham số `giay` (số giây còn lại; thông báo giữ nguyên).
- Thẻ Kết quả: liên kết "Tra cứu một {person_l} ↓" ở đầu thẻ; bấm một dòng của bảng (`js/09_the_xem.js`) mở lời giải thích của em đó ở khung tra cứu (`window.gtMoHocSinh`); khung tra cứu có dải bốn bước (tạo mã → xuất mã/in phiếu → chế độ học sinh → thoát bằng tài khoản quản trị), chỉ quản trị thấy (`data-quyen`).
- "Mở tệp": `api_xuat.mo_tep(path)` mới (mức giáo viên như `mo_thu_muc`, không ghi nhật ký): chỉ mở TỆP có thật trong chỗ xuất và đuôi .html/.csv/.xlsx/.pdf/.docx; lỗi mới `tep_khong_hop_le`, `tep_khong_mo_duoc` (`i18n_errors.py`, đã chạy `tao_i18n_js.py`). Nút "Mở tệp" cạnh "Mở thư mục" sau khi xuất phiếu / mã tra cứu (`chayXuat(..., kemMoTep)` ở `js/03_ket_qua.js`).
- Test mới: `tests/test_giao_dien_gt4_man_hoc_sinh.py` (6 test Chromium, đồng hồ giả `page.clock`), `tests/test_gt4_mo_tep.py` (16 ca).

## 2026-11-17 — GT4-L4: lời giải trình không bị hiểu sai (R5, R6)

- `fa_ly_do.py`: `cau_ly_do_rbda(dong, ten_clb, giong="hoc_sinh")` — giọng `giao_vien` trung tính (ngôi thứ ba), mặc định giữ nguyên từng byte; hằng `CAU_GIU_CHO` (một nguồn) cho câu chú thích chỗ dành riêng. Câu chế độ FA (`cau_ly_do`) không đổi.
- `giai_trinh.py`: hàng `RESERVED` không còn `diem_chuan` (loại `giu_cho`); mỗi buổi có thêm `chu_thich` (câu cố định khi có hàng chỗ dành riêng); `giai_trinh_mot_hoc_sinh(..., giong)`.
- `api_xuat.py`: khung tra cứu (`get_giai_trinh_hoc_sinh`) dùng giọng `giao_vien`; phiếu in và màn học sinh (`tra_cuu_hoc_sinh`) giữ giọng "Em". `phieu_giai_trinh.py`: ô "Chỗ dành riêng" + câu chú thích dưới bảng. `js/14_giai_trinh.js`, `i18n.js` (`gt_chuan_giu_cho`; `kq_desc` vi/en nói rõ bảng không có điểm còn khung tra cứu thì có), `index.html` (phụ đề `kq_desc`).
- Sinh lại `docs/giai_trinh/CA_MAU.md`, `GOI_MINH_CHUNG.docx/.pdf` (câu trong khung tra cứu nay ở giọng trung tính; gói cũng nhận các ghi chú L1/L3).
- Test mới: `tests/test_gt4_cau_giai_trinh.py` (7 test: mặc định giữ từng byte, giọng giáo viên không "Em", RESERVED không số + chú thích ở khung/màn học sinh/phiếu, phụ đề), `tests/test_giao_dien_gt4_giai_trinh.py` (Chromium: ô "Chỗ dành riêng" + chú thích + giọng trung tính).

## 2026-11-17 — GT4-L3: thiết lập tài khoản và lấy lại quyền (R2, R4, D4-4, D4-5)

- `js/16_tai_khoan.js` + `i18n.js` (vi, en): ô nhập lại mật khẩu và ô "Hiện mật khẩu" ở form tạo tài khoản đầu tiên, "Thêm tài khoản" và "Đổi mật khẩu" (lệch → một câu báo lỗi, không gọi backend); sau khi tạo quản trị ĐẦU TIÊN hộp mở lại với thẻ "Bước tiếp theo" (tạo giáo viên / ghi nhớ mật khẩu / cách lấy lại quyền) và con trỏ ở ô tên của "Thêm tài khoản"; khi chưa có tài khoản nào hộp có dòng cảnh báo "tạo quản trị đầu tiên trước khi đưa máy cho học sinh" (D4-5: chỉ bằng lời + nhập lại mật khẩu + tài liệu, không thêm bí mật).
- `recovery.chay_xoa_tai_khoan_dong_lenh` + `main.py` (`--xoa-tai-khoan [app.db] [--yes]`, chạy trước khi nạp pywebview): hỏi gõ `XOA`, sao lưu rồi xoá hết tài khoản; không đường dẫn thì quét mọi workspace cạnh chương trình; bản đóng gói (không console) còn ghi `QUEN_MAT_KHAU_ket_qua.txt`. Không có nút nào trong ứng dụng xoá tài khoản (D4-4).
- Mới: `QUEN_MAT_KHAU.bat` (cạnh `.exe`; hỏi `XOA`, gọi exe với `--yes`, in kết quả), được chép bởi `build_windows.bat` và `.github/workflows/build-windows-exe.yml`. Không kiểm được trên Linux.
- Tài liệu: `HUONG_DAN_CAI_DAT.md` (mục "Quên mật khẩu quản trị"), `docs/giai_trinh/HUONG_DAN_CHAY.md` §8.
- Sửa test cũ theo L3: `tests/test_giao_dien_gt3_dang_nhap.py` điền thêm ô nhập lại mật khẩu.
- Test mới: `tests/test_giao_dien_gt4_tai_khoan.py` (5 test: cảnh báo, nhập lại lệch, hiện/ẩn, thẻ bước tiếp + con trỏ, đổi mật khẩu), `tests/test_gt4_khoi_phuc.py` (5 test, subprocess `main.py --xoa-tai-khoan`: sao lưu, 0 tài khoản, kết quả xếp nguyên, xác nhận sai không xoá, quét workspace).

## 2026-11-17 — GT4-L2: nút hiện ra khớp với vai (R3, D4-1)

- `phan_quyen.py`: `vao_che_do_hoc_sinh` chuyển từ `_GIAO_VIEN` sang `_QUAN_TRI` (D4-1: vào = thoát = quản trị; giáo viên không còn tự khoá được kiosk).
- `index.html`: `data-quyen="quan_tri"` trên `btnGtTaoMa`, `btnGtXuatMa`, `btnGtCheDoHs`, `btnChayVong2`, `btnSubmitWharton`, `btnResetStudentEntry`, `btnDeleteStudent` và khối `.new-student-row` (đều gọi hàm mức quản trị). Các điều khiển GT2 (tiêu chí, chạy thử) nằm trong thẻ Quản lý, đã ẩn với giáo viên. Không bao phủ: nút do JS sinh động trong danh sách (xử lý khiếu nại `xu_ly_khieu_nai`, trả lời mời `tra_loi_moi`) — còn nếu giáo viên bấm thì vẫn bị từ chối và ghi nhật ký.
- Sửa test cũ theo D4-1: `tests/test_gt_tich_hop.py` (bảng quyền `vao_che_do_hoc_sinh` = quản trị; ba test chế độ học sinh đăng nhập bằng quản trị), `tests/test_giao_dien_gt3_hoc_sinh.py` (đăng nhập quản trị trước khi bấm "Chế độ học sinh").
- Test mới: `tests/test_giao_dien_gt4_vai.py` (quét vai giáo viên: bấm mọi nút nhìn thấy, nhật ký không có `gt3_khong_du_quyen`, kiosk không bị khoá; không đạt trên mã cũ) và `tests/test_gt_tich_hop.py::test_giao_vien_khong_vao_duoc_che_do_hoc_sinh`.

## 2026-11-17 — GT4-L1: nhật ký thao tác không giữ mã tra cứu (R1, D4-2, D4-3)

- `nhat_ky.py`: `tra_cuu_hoc_sinh` chỉ giữ `student_id` (`_CHI_GIU`); tham số tên `ma` bị ẩn ở mọi hàm (`_AN`); `get_giai_trinh_hoc_sinh` được ghi (`_GHI_DU_LA_DOC`, chỉ `student_id`, `run_id`).
- `phan_quyen._ghi_nhat_ky`: dòng `tra_cuu_hoc_sinh` ghi `nguoi = NULL, vai = NULL`; mã học sinh chỉ ghi khi là mã có thật (dán mã tra cứu vào ô mã em thì `chi_tiet = {}`).
- `docs/giai_trinh/HUONG_DAN_CHAY.md` §8: ghi chú CSDL cũ có thể còn mã trong nhật ký cũ → tạo lại toàn bộ mã trước khi dùng thật.
- Test mới: `tests/test_gt4_nhat_ky.py` (4 test: quét mọi cột + CSV xuất; ẩn tham số `ma`; một dòng cho lượt xem giải trình; ô mã em dán nhầm).

## 2026-11-17 — GT4-L0: lời giải trình chỉ đọc lần chạy chính thức (R0)

- `api_xuat._giai_trinh_dung_lai`: truy vấn `run_history` qua `loc_chinh_thuc(cur)` (bỏ lần chạy thử). Trước đó, sau một lần "Chạy thử", màn tra cứu, phiếu in và học sinh tự tra cứu hiện kết quả của lần thử thay cho `match_results` (49/120 em lệch).
- Rà các nơi đọc `run_history`: chỉ-chính-thức = `api.get_run_history`, `api_xuat` (lý do FA mới nhất), `fa_sau_xep`, `rbda_priority_pipeline` (lần chạy mới nhất), và nay `_giai_trinh_dung_lai`. Cố ý KHÔNG lọc: `api_tieu_chi` (danh sách/đọc theo run_id/áp dụng lần thử), `api.py` `MAX(run_id)` ngay sau khi ghi (cùng giao dịch), `api_sau_xep` (đọc theo run_id của kết quả đã lưu), `rbda_priority_pipeline` `COUNT(*)` kiểm tra đã chạy chưa (mọi lần chạy đều tính).
- Test mới: `tests/test_gt4_chay_thu_giai_trinh.py` (4 test: giải trình/tra cứu/phiếu in khớp `match_results` sau 1–2 lần thử và sau `ap_dung_tieu_chi`; không đạt trên mã cũ).

## 2026-11-17 — I4 sửa (tích hợp): tên thẻ trong kịch bản demo/video

- `docs/giai_trinh/KICH_BAN_DEMO.md` (bước 10), `KICH_BAN_VIDEO.md` (dòng 9): "thẻ Quản trị" → "thẻ Quản lý" (nhãn thật, i18n `nav_admin`); dựng lại `GOI_MINH_CHUNG.docx/.pdf`.
- Test mới: `tests/test_gt3_tai_lieu.py::test_ten_the_trong_kich_ban_khop_nhan_giao_dien` (mọi "thẻ X" trong hai kịch bản phải là nhãn thẻ có thật).

## 2026-11-17 — I4 (tích hợp GT1+GT2+GT3): ca mẫu và gói minh chứng

- Mới: `du_lieu_test/tao_ca_mau_giai_trinh.py` sinh `docs/giai_trinh/CA_MAU.md` (bộ TEST_0* 120 em MÔ PHỎNG, hạt giống 42): 3 em được nguyện vọng 1, 3 em không (câu giải trình + bảng), 1 lần chạy bị chặn vì thiếu dữ liệu, 1 tiêu chí mâu thuẫn bị từ chối khi lưu, bảng so sánh mặc định với một tiêu chí thử (số em đổi chỗ, theo nhóm, theo CLB). Chỉ dữ kiện và câu của phần mềm, không có nhận xét.
- Mới: `docs/giai_trinh/tao_goi_minh_chung.py` dựng `GOI_MINH_CHUNG.docx` (python-docx, đã có trong requirements-dev) và `.pdf` (Chromium in); hai tệp đã dựng kèm theo.
- Điền các bước "(sau tích hợp)" trong `KICH_BAN_DEMO.md`, `KICH_BAN_VIDEO.md`, `HUONG_DAN_CHAY.md`, `SO_DO_LUONG.md` bằng tên nút thật trên giao diện; `test_gt3_tai_lieu.py::test_kich_ban_khong_con_buoc_cho_tich_hop` thay cho test cũ đòi dấu "(sau tích hợp)".
- Test mới: `tests/test_gt_tich_hop.py::test_i4_*` (3 test: sinh lại CA_MAU.md giống từng byte, mỗi ca khớp đầu ra thật, gói dựng được).

## 2026-11-17 — I3 (tích hợp GT1+GT2+GT3): nhật ký thao tác cho chạy thử, áp dụng tiêu chí, mã tra cứu, phiếu

- Không đổi mã sản phẩm: cơ chế `phan_quyen._boc` + `nhat_ky` đã ghi đúng MỘT dòng cho `run_thu`, `ap_dung_tieu_chi` (lời gọi lồng `update_workspace_config` không ghi thêm), `tao_ma_tra_cuu`, `tao_lai_ma_tra_cuu`, `export_ma_tra_cuu_csv`, `export_phieu_giai_trinh`; giáo viên bị từ chối vẫn để lại một dòng kèm mã lỗi. Test mới (khoá hành vi này): `tests/test_gt_tich_hop.py::test_i3_*` (4 test).

## 2026-11-17 — I2 fix3: trả lời phiên cũ không mở lại lớp phủ học sinh

- `js/16_tai_khoan.js` `capNhat`: bộ đếm lượt hỏi, bỏ trả lời cũ hơn lần hỏi mới nhất (kể cả sau khi quản trị thoát). `js/14_giai_trinh.js`: lớp phủ do `tkPhien` mở lại sẽ đóng khi `che_do_hs` là false. Test mới: `test_giao_dien_gt3_hoc_sinh.py::test_tra_loi_phien_cu_...` (giữ một trả lời 1,5 giây).

## 2026-11-17 — I2 fix1: tải lại trang ở chế độ học sinh

- `api_tai_khoan.get_phien_dang_nhap` trả thêm `che_do_hs`; `js/16_tai_khoan.js` phát sự kiện `tkPhien`; `js/14_giai_trinh.js` mở lại lớp phủ học sinh khi cờ còn bật (trước đó tải lại trang để lại backend khoá mà không có nút thoát). `CLAUDE_CHI_TIET.md`: thêm dòng bản đồ mã GT3 (cờ nằm trong bộ nhớ). Test mới: `test_giao_dien_gt3_hoc_sinh.py::test_tai_lai_trang_...`.

## 2026-11-17 — I2 (tích hợp GT1+GT2+GT3): chế độ học sinh khoá ở backend khi có tài khoản

- `api_tai_khoan.py`: `vao_che_do_hoc_sinh` (giáo viên trở lên; đặt cờ khi CÓ tài khoản) và `thoat_che_do_hoc_sinh(ten, mat_khau)` (công khai; có tài khoản thì chỉ tài khoản quản trị mới thoát được, mọi lý do không vào được trả cùng `gt3_sai_thong_tin`; tên và mật khẩu không vào nhật ký). Không có tài khoản: không khoá gì, như cũ.
- `phan_quyen.py`: khi cờ bật, chỉ `tra_cuu_hoc_sinh`, `thoat_che_do_hoc_sinh`, `get_phien_dang_nhap` chạy được, bất kể phiên đăng nhập (lỗi mới `gt3_che_do_hoc_sinh` trong `i18n_errors.py`).
- `js/14_giai_trinh.js`, `index.html`, `i18n.js`, `style.css`, `js/16_tai_khoan.js`: nút Thoát hỏi tài khoản quản trị khi có tài khoản; sau khi thoát giao diện cập nhật phiên ngay.
- Tests mới: `tests/test_gt_tich_hop.py` (5), `tests/test_giao_dien_gt3_hoc_sinh.py` (3, Chromium). Không đổi hành vi xếp.

## 2026-11-17 — I1 (tích hợp GT1+GT2+GT3): bảng quyền cho hàm GT1/GT2

- `phan_quyen.py`: `tra_cuu_hoc_sinh` → công khai; `get_giai_trinh_hoc_sinh`, `export_phieu_giai_trinh` → giáo viên; `tao_ma_tra_cuu`, `tao_lai_ma_tra_cuu`, `export_ma_tra_cuu_csv` và 7 hàm GT2 (`get_tieu_chi`, `run_thu`, `list_lan_chay`, `so_sanh_lan_chay`, `export_so_sanh_html`, `export_so_sanh_csv`, `ap_dung_tieu_chi`) → quản trị (danh sách so sánh lộ kết quả học sinh khác).
- `tests/test_gt3_phan_quyen.py`: cập nhật danh sách công khai và kiểm các hàm mới. Không đổi hành vi xếp.

## 2026-11-16 — GT1 sửa lỗi CI (không đổi hành vi xếp)

- `i18n.js`: `gt_the_ten` bỏ gạch ngang nối ("{ten} ({ma}), {cohort_l} {lop}"), `gt_khong_co` thành "Không có" / "None", tiếng Anh `gt_lan_chay` bỏ từ "seed".
- `index.html` + `js/14_giai_trinh.js`: lớp phủ học sinh chỉ mang `role="dialog"` / `aria-modal` khi đang mở (trước đây luôn nằm trong DOM làm các test chờ hộp thoại treo).
- `tests/test_ws_nhan.py`: thêm khối `GT1` vào danh sách mã mới sau ảnh chụp (`gt1_*`).

## 2026-11-16 — GT1-L4 (mục cha C3): mã tra cứu và chế độ học sinh tự tra cứu

Không đổi cách xếp (`kiem_nhanh` trùng khít). Số liệu MÔ PHỎNG.
- Bảng MỚI `ma_tra_cuu(student_id PK, ma, tao_luc)` (`rbda_priority_pipeline.py`, sau khối `giu_cho`, `CREATE TABLE IF NOT EXISTS`;
  không có dòng nào cho tới khi quản trị bấm tạo mã). Xoá học sinh / `reset_data` cũng xoá mã (`api_quan_ly.py`).
- `ma_tra_cuu.py` (mới): mã 8 ký tự `secrets`, bảng chữ không ký tự dễ nhầm; không liên quan số khoá bốc thăm.
- API (`api_xuat.py`, khối GT1-L4): `tao_ma_tra_cuu(chi_hs_chua_co=True)`, `tao_lai_ma_tra_cuu(student_id)`,
  `export_ma_tra_cuu_csv(output_path, lop)`, `tra_cuu_hoc_sinh(student_id, ma)` (`hmac.compare_digest`; sai mã và mã học sinh lạ cùng
  lỗi `gt1_ma_sai`; 5 lần sai → `gt1_tam_khoa` 60 giây theo từng mã học sinh, đồng hồ thay được `_gt1_dong_ho`). Lỗi mới: `gt1_ma_sai`,
  `gt1_tam_khoa`, `gt1_chua_co_ma`. Phiếu in (L3) in mã của CHÍNH em khi đã có.
- Giao diện: ba nút ở khung tra cứu (tạo mã, xuất CSV, "Chế độ học sinh tra cứu"); lớp phủ toàn màn hình, phần còn lại của ứng dụng
  `inert`, 60 giây không thao tác thì xoá thẻ, thoát có hỏi lại (`js/14_giai_trinh.js`, `index.html`, `i18n.js` `gt_*`, `style.css`).
- Test mới: `tests/test_gt1_ma_tra_cuu.py` (13 ca), `tests/test_giao_dien_gt1_hoc_sinh.py` (9 ca; fix1: phản hồi về muộn không hiện thẻ em trước cho em sau, `luotHs` huỷ khi gửi lại, hết giờ, mở, thoát).

## 2026-11-16 — GT1-L3 (mục cha C3): phiếu giải trình in cho từng học sinh

Chỉ ĐỌC (`kiem_nhanh` 60 ca trùng khít). Số liệu MÔ PHỎNG.
- `phieu_giai_trinh.py` (mới, hàm thuần): MỘT tệp HTML tự đủ (CSS in, không địa chỉ ngoài, mọi giá trị qua `html.escape`), mỗi học sinh một trang:
  mã, tên, lớp, bảng nguyện vọng của chính em, câu giải thích, cảnh báo "dữ liệu đã đổi" ở mọi trang, cách xin xem lại (số ngày chỉ khi
  khiếu nại BẬT), chỗ trống cho mã tra cứu (L4).
- API `export_phieu_giai_trinh(output_path="", student_ids=None, lop=None)` (`api_xuat.py`): dựng lại lần chạy MỘT lần
  (`_giai_trinh_dung_lai`, tách từ `_giai_trinh_hoc_sinh`) rồi lặp; chỗ đặt theo `_duong_xuat` (không ghi đè); lỗi `gt1_chua_chay`,
  `gt1_khong_co_hoc_sinh`.
- Giao diện: hai nút "In phiếu cho học sinh này" / "In phiếu cả lớp" ở khung tra cứu (`js/14_giai_trinh.js`, `i18n.js` `gt_in_*`).
- Test mới: `tests/test_gt1_phieu.py` (9 ca), thêm 1 ca vào `tests/test_giao_dien_gt1_tra_cuu.py`.

## 2026-11-16 — GT1-L2 (mục cha C3): khung "Tra cứu một học sinh" ở thẻ Kết quả

Chỉ ĐỌC (`kiem_nhanh` 60 ca trùng khít). Số liệu MÔ PHỎNG.
- `js/14_giai_trinh.js` (mới, thêm vào `js/_danh_sach.txt` và `index.html`, khối `<!-- GT1 -->`): ô tìm (có / không dấu), lọc theo lớp,
  thẻ mỗi buổi: nguyện vọng, điểm của chính em, chỗ, mức vào được, câu giải thích, hàng được xếp tô nổi, cảnh báo "dữ liệu đã đổi".
  Chữ vi/en trong `i18n.js` (`gt_*`); CSS cuối `style.css`.
- `api_xuat.get_giai_trinh_hoc_sinh` thêm `ten`, `lop` của CHÍNH em; `search_students(query, lop=None)` thêm lọc lớp (mặc định như cũ).
- Sửa vòng 1 (checker): chọn một em huỷ mọi lần tìm đang bay, kết quả tìm về muộn không vẽ lại danh sách (không lộ tên em khác).
- Test mới: `tests/test_giao_dien_gt1_tra_cuu.py` (6 ca, Chromium).

## 2026-11-16 — GT1-L1 (mục cha C3): động cơ giải trình một học sinh

Chỉ ĐỌC, không đụng đường chạy (cấu hình mặc định giống từng byte: `kiem_nhanh` 60 ca trùng khít). Số liệu MÔ PHỎNG.
- `giai_trinh.py` (mới): `giai_trinh_mot_hoc_sinh` (hàm thuần), `dung_du_lieu_run` (dựng lại lần chạy RB-DA trong bộ nhớ bằng bộ số
  đã khoá; không ghi). Mã kết cục: ACCEPTED, HIGHER_CHOICE_ACCEPTED, FULL_SCORE, FULL_LOTTERY, FULL_GROUP, FULL_WHARTON, RESERVED, NOT_TESTED.
- `fa_ly_do.cau_ly_do_rbda`: câu cho lần chạy thường (FA bật dùng lại `fa_ly_do` đã lưu).
- API `get_giai_trinh_hoc_sinh(student_id, run_id=None)` (`api_xuat.py`): cờ `du_lieu_da_doi` (dấu vân tay khác, dựng lại khác kết quả
  đã lưu); lỗi `gt1_chua_chay`, `gt1_khong_co_hoc_sinh`, `gt1_lan_chay_cu`, `gt1_khong_tim_thay_lan_chay` (`i18n_errors.py`, `i18n_loi.js` sinh lại).
- Sửa vòng 1 (checker): mã NO_CHOICES cho em chưa đăng ký nguyện vọng; `run_id` cũ -> `gt1_lan_chay_cu`; `run_id` lạ -> `gt1_khong_tim_thay_lan_chay`.
- Test mới: `tests/test_gt1_giai_trinh.py` (26 ca).

## 2026-11-17 — GT2-L4 (mục GT2, mục cha A1/Z7-lite): Dùng tiêu chí của một lần chạy thử

Quản trị chọn một lần chạy thử, xem thứ tự tiêu chí bằng lời thường rồi lưu làm tiêu chí đang dùng; lần xếp chính thức
kế tiếp sẽ dùng nó. Chỉ LƯU cấu hình (qua `update_workspace_config`, giữ nguyên khoá ngoài tiêu chí); không chạy xếp,
không chép kết quả thử vào `match_results`. Bất biến 1: mặc định TẮT, `kiem_nhanh.py` 7/7. Số liệu MÔ PHỎNG.

- `api_tieu_chi.py`: `ap_dung_tieu_chi(run_id, slug="")` (chỉ nhận lần chạy thử; lần chính thức hoặc mã lạ → `gt2_lan_chay_khong_co`).
- `index.html`, `js/15_tieu_chi.js`, `style.css`, `i18n.js`: danh sách lần thử có nút "Dùng tiêu chí này cho lần chạy chính thức", thanh xác nhận nội tuyến hiện mô tả L1, nhắc chạy xếp chính thức sau khi lưu.
- Sửa sau soát (fix1): lưu từ luật ĐÃ LƯU, chỉ ghi đè khoá có tác dụng của lần thử (khoá vô tác dụng, nhóm đã nhập giữ nguyên); sau khi lưu luật hiệu lực phải bằng luật lần thử, nếu không thì từ chối `gt2_ap_dung_khong_khop`, không ghi gì.
- Test mới: `tests/test_gt2_ap_dung.py` (8 ca), `tests/test_giao_dien_gt2_thu.py` (+1 ca, fixture chuyển sang chế độ workspace).

## 2026-11-17 — GT2-L3 (mục GT2, mục cha A1/Z7-lite): So sánh hai lần chạy

So sánh một lần chạy thử với lần chính thức (hoặc hai lần thử) ngay trong thẻ Quản lý. Chỉ ĐỌC, không bốc thăm, không ghi
`match_results`. Bất biến 1: mặc định TẮT, `kiem_nhanh.py` trùng khít. Số liệu MÔ PHỎNG.

- `tieu_chi.py`: `so_sanh_lan_chay(a, b, ctx)` (hàm thuần: tổng quan, từng CLB gồm điểm chuẩn, nhóm ưu tiên, lớp, danh sách em
  đổi chỗ; chỉ so các buổi cả hai lần cùng có) và `dung_html_so_sanh` (HTML một tệp, không nạp gì từ ngoài, mọi chữ qua `escape`).
- `api_tieu_chi.py`: `list_lan_chay`, `so_sanh_lan_chay(run_a, run_b=None)`, `export_so_sanh_html`, `export_so_sanh_csv`
  (UTF-8 có BOM). Lần chính thức cũ không còn dòng kết quả → `gt2_so_sanh_lan_cu` (không bịa số); mã mới `gt2_lan_chay_khong_co`.
- Giao diện: khung "Thử cấu hình" (`index.html`, `js/15_tieu_chi.js`, `style.css`, khoá `gt2_thu_*` / `gt2_ss_*` trong `i18n.js`).
- Sửa kèm: `tests/test_ws_nhan.py` (khối GT2 cho mã lỗi mới của L1–L3), chữ gợi ý ô nhóm trong `index.html` khớp danh mục.
- Test mới: `tests/test_gt2_so_sanh.py` (9 ca, kiểm tay 10 em), `tests/test_giao_dien_gt2_thu.py` (4 ca, Chromium).

## 2026-11-17 — GT2-L2 (mục GT2, mục cha A1/Z7-lite): Chạy thử tiêu chí (ghi riêng, không công bố)

Chạy thử một bộ tiêu chí trong giới hạn đã duyệt (D-GT1) mà KHÔNG đụng kết quả chính thức. Mặc định TẮT: chưa ai chạy
thử thì mọi hành vi y như cũ. Bất biến 1: `kiem_nhanh.py --co-so origin/main --so-seed 20` trùng khít 60 ca. Số liệu MÔ PHỎNG.

Sửa vòng 1 (fix1): `run_thu` quyết định FA theo luật HIỆU LỰC (đã trộn luật đã lưu với luật thử), không theo luật đã lưu; luật thử chỉ nhận khoá của `LUAT_XEP_MAC_DINH` (khoá lạ → `gt2_tieu_chi_khong_hop_le`). +4 ca trong `tests/test_gt2_chay_thu.py`.
- Lược đồ (D-GT8, idempotent, sao lưu trước): cột `run_history.loai_chay` (NULL = chính thức, 'thu' = chạy thử; thêm vào
  `di_tru_schema` và `CREATE TABLE`), bảng `ket_qua_thu` (sau khối `fa_phan_hoi`).
- Mới: `PipelineAPI.run_thu(rules_thu, chi_buoi=None)` ở `api_tieu_chi.py`: kiểm luật bằng `cau_hinh_ws._chuan_hoa`,
  dùng đúng bộ số bốc thăm đã khoá (không vẽ lại, không khoá), giải + hai chốt như lần chính thức, ghi MỘT giao dịch
  (một dòng `run_history` + `ket_qua_thu`); không ghi `match_results`, `ket_qua_truoc`, `dau_van_tay_chay`, `stb_lock`, `fa_*`,
  tệp xuất. Trợ giúp dùng chung `loc_chinh_thuc`, `run_chinh_thuc_moi_nhat` (`rbda_priority_pipeline.py`).
- Mọi chỗ đọc `run_history` chính thức bỏ lần thử: `get_run_history`, `api_xuat._doc_ly_do_moi_nhat`, `fa_sau_xep.run_goc_theo_buoi`.
- Mã lỗi mới (`i18n_errors.py`, `i18n_loi.js` sinh lại): `gt2_tieu_chi_khong_hop_le`, `gt2_chua_co_lan_chinh_thuc`,
  `gt2_thu_chua_ho_tro_fa` (chế độ huy chương chưa hỗ trợ chạy thử), `gt2_thu_stb_chua_day`.
- Test mới: `tests/test_gt2_chay_thu.py` (25 ca).

## 2026-11-17 — GT2-L1 (mục GT2, mục cha A1/Z7-lite): Tiêu chí xếp bằng lời thường

Chỉ ĐỌC và hiển thị; thuật toán, CSDL và tệp xuất không đổi. Không có tiêu chí mới: chỉ mô tả luật xếp đã có
(`LUAT_XEP_MAC_DINH`) theo luật hiệu lực (`luat_xep_hieu_luc`), và cho chọn lại trong đúng tập giá trị đã duyệt (D-GT1).
Bất biến 1: `kiem_nhanh.py --co-so origin/main --so-seed 20` trùng khít 60 ca. Số liệu trong test là MÔ PHỎNG.
- Mới: `tieu_chi.py` (`mo_ta_tieu_chi`, `cac_lua_chon_hop_le`, `tieu_de_tang`, `KHOA_NGOAI_LUAT_XEP`, `GHI_CHU`),
  `api_tieu_chi.py` (`TieuChiMixin.get_tieu_chi`, nối vào `PipelineAPI`), `js/15_tieu_chi.js`, khung "Tiêu chí xếp" ở thẻ
  Quản lý (`index.html`, khối `GT2`), chuỗi `gt2_tc_*` trong `i18n.js`. Lưu vẫn qua `update_workspace_config`.
- Kiểm khoá lạ / giá trị lạ của `rules` đã có sẵn ở `cau_hinh_ws._chuan_hoa` (báo `ws_du_lieu_sai`), nên chưa thêm mã
  `gt2_tieu_chi_khong_hop_le`; lô L2 thêm khi `run_thu` cần.
- Test mới: `tests/test_gt2_tieu_chi.py` (107 ca: mọi tổ hợp luật, khoá chặt tập khoá, API), `tests/test_giao_dien_gt2_tieu_chi.py`
  (6 ca Chromium). `CLAUDE_CHI_TIET.md` hàng `tests/`: 300 tệp, 6.430 ca.

## 2026-11-16 — GT3 CI fix2
- `tests/test_gt3_tai_khoan.py::test_recovery_cho_lenh_dong_dong_goi`: đọc đầu ra của lệnh con bằng `encoding="utf-8"` (nghiêm ngặt) thay vì bảng mã mặc định của máy (Windows cp1252 làm luồng đọc ném lỗi). Không sửa mã sản phẩm.

## 2026-11-16 — GT3 CI fix1 (Windows)
- `recovery.py` (dòng lệnh): ép stdout/stderr sang UTF-8 (`reconfigure`, có kiểm `hasattr`) — `--help` không còn UnicodeEncodeError trên console cp1252.
- `api_tai_khoan._co_tai_khoan_nho`: đã có giá trị nhớ thì làm mới với thời gian chờ khoá 50 ms, thất bại do khoá thì 5 s sau mới thử lại; `tao_tai_khoan` cập nhật bộ nhớ ngay. Lần đầu (chưa từng đọc được) vẫn đóng khi lỗi. Đo trên Linux, CSDL bị khoá, tài khoản tắt: cổng cộng ≈ 0,05 s mỗi lời gọi (trước: ≈ 3 s).
- Test mới: `test_recovery_help_chay_duoc_tren_console_cp1252`, `test_cong_khong_cong_them_thoi_gian_cho_khi_csdl_bi_khoa`.

## 2026-11-16 — GT3-L4 fix1: luồng nạp sổ mẫu đúng chế độ huy chương
- `HUONG_DAN_CHAY.md` mục 4–6, `KICH_BAN_DEMO.md` bước 3–8, `KICH_BAN_VIDEO.md` bước 4–7: sổ `SO_NHAP_FA_MAU_120HS.xlsx` phải nạp vào không gian đã tích "Xếp theo loại CLB và huy chương" (chọn lúc tạo); bỏ bước "Phóng cho đủ 100" và lời nhắc `fa_cot_bo_qua`; số FA001/FA002 chạy lại thật (hạt giống 42); ghi chú câu giải thích từng học sinh đã có ở chế độ này.
- Test mới trong `tests/test_gt3_tai_lieu.py` (22 ca): tài liệu dặn bật chế độ trước khi nạp; số liệu FA001/FA002 trong tài liệu khớp một lần nạp + chạy thật (hạt giống 42).

## 2026-11-16 — GT3-L4 (mục cha E1-lite; ngoài sổ): bộ tài liệu minh chứng `docs/giai_trinh/`
- Tệp mới: `VAI_TRO_AI.md`, `SO_DO_LUONG.md` + `so_do_luong.svg` (dựng bằng `ve_so_do.py`, chỉ thư viện chuẩn), `HUONG_DAN_CHAY.md` (các bước 1–7 đã chạy thật), `DU_LIEU_DAU_VAO.md` (trích nguyên văn thông báo lỗi từ `i18n_errors.py`), `PHAN_CONG.md` (mẫu trống), `KICH_BAN_DEMO.md`, `KICH_BAN_VIDEO.md` (bước cần tích hợp đánh dấu "(sau tích hợp)").
- Toàn bộ nhãn "dữ liệu mô phỏng"; không có nhận xét hay kết luận (phần đó học sinh tự viết).
- Test mới: `tests/test_gt3_tai_lieu.py` (20 ca: tệp tồn tại, có chữ "mô phỏng", không lộ mã nội bộ, mã lỗi và đường dẫn nhắc tới có thật, trích đúng nguyên văn, `PHAN_CONG.md` trống).

## 2026-11-16 — GT3-L3 fix1: nhật ký ghi đúng CSDL, không chặn lời gọi
- `phan_quyen._boc` chụp `db_path` TRƯỚC lời gọi (open/delete_workspace không còn đẩy dòng nhật ký sang workspace khác; CSDL đã dời đi thì không tạo tệp rỗng).
- `nhat_ky.ghi` chờ khoá ghi tối đa 1 s; quá hạn thì luồng nền ghi bù khi khoá nhả. Lọc `nguoi` không phân biệt hoa/thường (NFC + casefold).
- Test mới: 4 ca trong `tests/test_gt3_nhat_ky.py` (28 ca).

## 2026-11-16 — GT3-L3 (mục cha E2; ngoài sổ): nhật ký thao tác (chỉ thêm)

Chỉ ghi khi bảng `tai_khoan` có dòng; chưa có tài khoản thì không ghi gì (chỉ thêm `CREATE TABLE/TRIGGER IF NOT EXISTS`). Chỉ là báo cáo, không dính `compute_club_priority`. `kiem_nhanh` 7/7, 60 ca trùng khít.
- Bảng `nhat_ky_thao_tac(id, luc, nguoi, vai, hanh_dong, ket_qua, chi_tiet)` (duyệt D-GT8) + hai trigger chặn UPDATE / DELETE; `reset_data` và các đường xoá khác không đụng tới.
- Ghi ở MỘT chỗ: lớp bọc của cổng phân quyền (`phan_quyen.py:_boc`) cho lời gọi ngoài cùng của mọi hàm GHI (cả hai vai: nhập nguyện vọng, điểm, điểm danh, khiếu nại, xuất tệp…), đăng nhập (đúng / sai / bị khoá), đăng xuất, tạo / đổi mật khẩu / xoá tài khoản. Hàm chỉ đọc (`get_*`, `list_*`, `search_*`…) không ghi (`nhat_ky.nen_ghi`). Lời gọi bị từ chối cũng ghi, `ket_qua` = mã lỗi (`gt3_khong_du_quyen`, `gt3_can_dang_nhap`).
- `chi_tiet` = tóm tắt tham số dạng JSON ≤ 300 ký tự: bỏ tham số giống mật khẩu / mã bí mật / nội dung tệp base64, chuỗi dài chỉ ghi độ dài, danh sách dài chỉ ghi số phần tử; `doi_mat_khau` không ghi gì. Đăng nhập sai chỉ ghi tên khi là tài khoản có thật (tránh lưu mật khẩu gõ nhầm vào ô tên).
- Ghi nhật ký lỗi chỉ đưa cảnh báo vào log (không kèm tham số), kết quả thao tác chính không đổi.
- API mới (`api_nhat_ky.py`, chỉ quản trị): `get_nhat_ky_thao_tac(page, page_size, nguoi, hanh_dong)` (mới nhất trước, 1..500 dòng/trang), `export_nhat_ky_thao_tac_csv(path, nguoi, hanh_dong)` (UTF-8 có BOM, cũ nhất trước). Mã lỗi mới `gt3_loi_nhat_ky`.
- Giao diện: mục "Nhật ký thao tác" (lọc, phân trang, xuất CSV) ngay trong hộp Tài khoản của quản trị (không thêm tab con vào Quản lý, vì test tab con khẳng định đúng danh sách tab).
- Test mới: `tests/test_gt3_nhat_ky.py` (24), thêm 1 ca vào `tests/test_giao_dien_gt3_dang_nhap.py`.
- `tests/test_ws_nhan.py`: danh sách mã lỗi mới sau ảnh chụp cho phép thêm tiền tố `gt3_` (các mã tài khoản / nhật ký).

## 2026-11-16 — GT3-L2 fix1: cổng phân quyền đóng khi đọc bảng tài khoản hỏng

`api_tai_khoan.py:_co_tai_khoan_nho`: bộ nhớ đệm theo từng CSDL (`_co_tk_nho`); đọc hỏng (vd. "database is locked") mà CSDL đó chưa từng đọc được thì coi như ĐÃ CÓ tài khoản (từ chối `gt3_can_dang_nhap`); thiếu bảng = chưa có tài khoản. `api.py` mồi bộ nhớ đệm sau `init_db` trong hàm khởi tạo. Test mới (6) trong `tests/test_gt3_phan_quyen.py`.

## 2026-11-16 — GT3-L2 (mục cha E1-lite; ngoài sổ): cổng phân quyền trung tâm

Chỉ có tác dụng khi bảng `tai_khoan` có dòng; chưa có tài khoản thì mọi hàm chạy y như trước (kết quả, ngoại lệ không đổi). Chỉ là điều khiển truy cập, không dính `compute_club_priority`.
- `phan_quyen.py`: bảng `QUYEN` phân mọi hàm công khai của `PipelineAPI` vào `cong_khai` (5 hàm đăng nhập/tài khoản, tự kiểm bên trong) / `giao_vien` (xem, xuất, nhập điểm, điểm danh, nhập hộ nguyện vọng tại chỗ, khiếu nại/phản hồi) / `quan_tri` (ghi dữ liệu, cấu hình, xoá, nạp tệp, workspace, tài khoản).
  `ap_dung_cong(PipelineAPI)` gọi ở cuối `api.py` bọc từng hàm ở cấp lớp, nên pywebview và `browser_host.py` đi qua cùng một cổng. Chỉ kiểm ở lời gọi ngoài cùng (hàm công khai gọi hàm công khai bên trong không bị kiểm lại).
  Chưa đăng nhập → `gt3_can_dang_nhap`; sai vai → `gt3_khong_du_quyen` với `params.hanh_dong`; hàm chưa có trong bảng bị từ chối cả với quản trị (đóng khi lỗi). Mỗi lời gọi bị kiểm đều làm mới giờ nghỉ 15 phút.
  `api_tai_khoan.py`: thêm `_co_tai_khoan_nho` (không ném lỗi; CSDL tạm không đọc được thì dùng kết quả đọc lần trước).
- Giao diện: `body[data-vai]` + `[data-quyen="quan_tri"]` ẩn các tab Xếp CLB / Quản lý / Chuẩn bị đợt và nút không gian làm việc khỏi giáo viên; giáo viên đang ở tab bị ẩn thì được đưa về Kết quả. Backend vẫn là cổng thật.
- Test mới: `tests/test_gt3_phan_quyen.py` (17), `tests/test_giao_dien_gt3_phan_quyen.py` (3). Test liệt kê hàm công khai sẽ ĐỎ ở nhánh tích hợp cho tới khi hàm của GT1/GT2 được phân loại (đúng thiết kế, mục I1).

## 2026-11-16 — GT3-L1 fix1: chuẩn hoá Unicode NFC cho tên và mật khẩu

`tai_khoan.py`: `chuan_hoa_ten`, `_khoa_ten`, `bam_mat_khau` chuẩn hoá NFC (stdlib `unicodedata`) → tên NFD trùng tên NFC bị chặn (`gt3_ten_da_co`), đăng nhập bằng NFD được; mật khẩu NFC/NFD băm như nhau (mật khẩu ASCII/NFC cũ không đổi). Tên lưu dạng NFC.
Test mới (3): `test_ten_unicode_nfd_trung_nfc_va_dang_nhap_duoc`, `test_ten_nfd_duoc_luu_dang_nfc`, `test_mat_khau_nfc_nfd_nhu_nhau` trong `tests/test_gt3_tai_khoan.py`. `kiem_nhanh` 7/7, 60 ca trùng khít.

## 2026-11-16 — GT3-L1 (mục cha E1-lite; ngoài sổ): tài khoản và đăng nhập (quản trị / giáo viên)

Tuỳ chọn MỚI, mặc định TẮT: bảng `tai_khoan` rỗng thì phần mềm chạy y như trước (không màn đăng nhập; chỉ thêm `CREATE TABLE IF NOT EXISTS`).
`kiem_nhanh` 7/7, 60 ca trùng khít. Số liệu MÔ PHỎNG. Chỉ là điều khiển, không dính `compute_club_priority` (bất biến 2).
- Bảng `tai_khoan(ten, vai, bam, muoi, tao_luc)` (duyệt D-GT8). Mật khẩu băm PBKDF2-SHA256 200.000 vòng + muối ngẫu nhiên; so sánh `hmac.compare_digest`;
  mật khẩu / băm / muối không bao giờ được trả ra, ghi nhật ký hay đưa vào tham số lỗi. Tối thiểu 8 ký tự.
- API mới (`api_tai_khoan.py`, mixin của `PipelineAPI`): `get_phien_dang_nhap`, `tao_tai_khoan`, `dang_nhap`, `dang_xuat`, `doi_mat_khau`,
  `xoa_tai_khoan`, `liet_ke_tai_khoan`. Tài khoản đầu tiên phải là quản trị, không cần đăng nhập, và người tạo được đăng nhập luôn; các tài khoản sau cần phiên
  quản trị. Không xoá quản trị cuối. 5 lần sai liên tiếp (theo từng tên) → khoá 60 giây. Nghỉ 15 phút → đăng xuất (đồng hồ tiêm được `api._dong_ho`;
  hàm nội bộ `_hoat_dong()` để cổng phân quyền L2 làm mới giờ nghỉ). Phiên nằm trong bộ nhớ, gắn với đường dẫn CSDL đang mở (đổi workspace là hết hiệu lực).
- Khôi phục: `recovery.xoa_tai_khoan_sau_sao_luu(db)`, `RecoveryAPI.xoa_tai_khoan_sau_sao_luu`, và `python recovery.py --xoa-tai-khoan <app.db>`: sao lưu bằng
  SQLite Backup API rồi xoá toàn bộ tài khoản (quên mật khẩu; quyền = có máy trong tay).
- Giao diện `js/16_tai_khoan.js`: màn đăng nhập chắn giao diện khi đã có tài khoản mà chưa đăng nhập; thanh bên có tên + vai + Đăng xuất + nút "Tài khoản"
  (hộp: tạo quản trị đầu tiên / đổi mật khẩu / quản trị tạo, xoá tài khoản). Khác kế hoạch: hộp mở từ thanh bên, không phải tab con của Quản lý (để không đổi tab con hiện có).
- Mã lỗi `gt3_*` (14) trong `i18n_errors.py`; khoá `tk_*` trong `i18n.js`.
- Test mới: `tests/test_gt3_tai_khoan.py` (42 ca), `tests/test_giao_dien_gt3_dang_nhap.py` (6 ca). `CLAUDE_CHI_TIET.md` hàng `tests/`: 300 tệp, 6.365 ca.

## 2026-11-15 — GT-KH (kế hoạch, ngoài sổ; mục cha C3, A1, E1, E2): trả lời góp ý của hội đồng

Chỉ tài liệu, mã không đổi. Đối chiếu góp ý vòng trước với kho mã và chia việc cho 3 nhóm tự động (mỗi nhóm: Opus dẫn,
Sonnet viết, Sonnet soát), chạy đến khi xong và CI xanh. Quyết định D-GT1…D-GT9 của Truong (15/11/2026), gồm duyệt đổi
cấu trúc CSDL (quy tắc 7) cho `ma_tra_cuu`, `run_history.loai_chay`, `ket_qua_thu`, `tai_khoan`, `nhat_ky_thao_tac`.
- Mới: `docs/ke_hoach/GT_KE_HOACH.md`, `docs/ke_hoach/gt/GT1_GIAI_TRINH.md`, `GT2_TIEU_CHI.md`, `GT3_QUYEN_TAI_LIEU.md`,
  `docs/phien/GT_GIAO_THUC.md`, `docs/phien/claude__determined-allen-kig6ud.md`.
- Test mới: không có (chỉ tài liệu).

## 2026-11-14 — FA-SC-L4 (FA-SC-2, kế hoạch P1-3): phiếu xác nhận theo lớp cho giáo viên chủ nhiệm

Chỉ bộ chuyển đổi, kiosk không đổi. Tuỳ chọn MỚI, mặc định TẮT: không có nó thì đầu ra giống từng byte (`chuyen_fa_daa` trên đợt giả
với danh sách trường + `can_xu_ly` + `bao_cao_clb` bật, HEAD trước lô và sau lô: 10 tệp, 0 khác; `kiem_nhanh` 7/7, 60 ca trùng khít). Số liệu MÔ PHỎNG.
- `chuyen_fa_daa(..., phieu_lop=False)` và cờ `--phieu-lop`: thư mục `PHIEU_XAC_NHAN_LOP/`, mỗi lớp một tệp `<lớp>.xlsx`, mỗi em MỘT khối:
  nguyện vọng đã lưu từng ngày (kèm huy chương), ba huy chương, bài thi nhận được và "Tính" / "Không tính — lý do" (không tick thi,
  không xếp CLB đó, bài lần hai bị bỏ, xếp CLB Tuyển chọn mà chưa nhận bài). Lớp lấy từ danh sách trường (L1) hoặc cột lớp của phiếu;
  em chưa có lớp vào tệp "Chưa có lớp". Không điểm (cả điểm của chính em), không số bốc thăm, không email, không dữ liệu lớp khác.
  Hàm mới `lap_phieu_lop`, `ghi_phieu_lop`. Kết quả có thêm khoá `phieu_lop`. Chỉ là báo cáo (bất biến 2).
- Test mới: `tests/test_fa_sc_l4_phieu_lop.py` (9 ca). `CLAUDE_CHI_TIET.md` hàng `tests/`: 297 tệp, 6.255 ca.

## 2026-11-14 — FA-SC-L3 (FA-SC-4b, kế hoạch P1-4): báo cáo theo CLB cho giáo viên CLB

Chỉ bộ chuyển đổi, kiosk không đổi. Tuỳ chọn MỚI, mặc định TẮT: không có nó thì đầu ra giống từng byte (so `demo_t4m.py` thường
và `--day-du`, và `chuyen_fa_daa` trên đợt giả, ở HEAD trước lô này: 0 khác; `kiem_nhanh` 7/7, 60 ca trùng khít). Số liệu MÔ PHỎNG.
- `chuyen_fa_daa(..., bao_cao_clb=False)` và cờ `--bao-cao-clb` (cần tệp bài thi): thư mục `BAO_CAO_CLB/`, mỗi CLB có đề thi một tệp
  `<club_id>.xlsx` (hai sheet: "Phiếu thi bị bỏ" = email không có trong danh sách đăng ký đã làm bài CLB này; "Chưa có bài thi" =
  mã em xếp CLB Tuyển chọn này mà chưa có bài). Không điểm, không số bốc thăm, không dữ liệu CLB khác. Hàm mới `lap_bao_cao_clb`,
  `ghi_bao_cao_clb`; `phan_tich_chi_thi(..., bo_phieu=None)` ghi lại CLB của phiếu bị bỏ (chỉ khi được yêu cầu). Kết quả có thêm
  khoá `bao_cao_clb`. Chỉ là báo cáo (bất biến 2).
- Test mới: `tests/test_fa_sc_l3_bao_cao_clb.py` (6 ca). `CLAUDE_CHI_TIET.md` hàng `tests/`: 296 tệp, 6.246 ca.

## 2026-11-14 — FA-SC-L2 (FA-SC-4, kế hoạch P1-2): sheet "Cần xử lý" trong BANG_DIEM.xlsx

Chỉ bộ chuyển đổi, kiosk không đổi. Tuỳ chọn MỚI, mặc định TẮT: không có nó thì đầu ra giống từng byte (so `demo_t4m.py` thường
và `--day-du` ở HEAD trước lô này: 42 tệp, 0 khác; `kiem_nhanh` 7/7, 60 ca trùng khít). Số liệu MÔ PHỎNG.
- `chuyen_fa_daa(..., can_xu_ly=False)` và cờ `--can-xu-ly` (cần tệp bài thi): hàm mới `lap_can_xu_ly` gom thành dòng việc
  [(mã, vấn đề, ai xử lý, việc cần làm)] — làm bài CLB này mà chưa thi CLB em xếp (hai cảnh báo rời gộp MỘT dòng, nêu cả hai CLB);
  chỉ làm bài không xếp / chỉ chưa thi; có bài mà không tick thi; bài thi gửi từ email ngoài danh sách (dòng nêu email, gửi quản
  trị viên); CLB Tự do đứng trước CLB Tuyển chọn em đã thi; giữ chỗ em không xếp CLB đó (gửi giáo viên CLB). `ghi_bang_diem(...,
  can_xu_ly=None)` thêm sheet "Cần xử lý" (Mã HS, Họ tên, Vấn đề, Ai xử lý, Việc cần làm); kết quả có thêm khoá `can_xu_ly`. Sheet
  "Cảnh báo" và danh sách cảnh báo giữ nguyên. Chỉ là báo cáo, không đi vào Sổ nhập hay khoá ưu tiên.
- Từ rà soát L1: `doi_chieu_danh_sach_truong` báo một dòng khi một email có ở hai mã trong danh sách trường (trước đây lặng lẽ lấy mã đầu).
- `du_lieu_test/su_co/chung.py`: `chay(..., can_xu_ly=False)`; d04, d06, d07 thêm dòng "FA-SC L2" (số cũ không đổi): d06 hai cảnh báo
  -> một dòng, d04 một dòng nêu email lạ + một dòng của em, d07 một dòng Tự do đứng trước Tuyển chọn.
- Test mới: `tests/test_fa_sc_l2_can_xu_ly.py` (9 ca).
- Chưa làm (cần Truong): "đổi nguyện vọng sau giờ thi" (phiếu đăng ký không có giờ nộp, cần đổi biểu mẫu); d05 (so tên gõ với tên danh
  sách cần câu hỏi lớp/họ tên trong biểu mẫu thi).

## 2026-11-14 — FA-SC-L1 (FA-SC-6, kế hoạch P1-1): danh sách học sinh của trường làm đầu vào bộ chuyển đổi

Chỉ bộ chuyển đổi (`mau_forms_thi_clb/`), kiosk không đổi. Tuỳ chọn MỚI, mặc định TẮT: không có nó thì đầu ra giống từng byte
(so `demo_t4m.py` thường và `--day-du`, và một đợt đường B 120 em giả; `kiem_nhanh` 7/7, 60 ca trùng khít). Số liệu MÔ PHỎNG.
- `chuyen_fa_daa(..., danh_sach_truong=CSV)` và cờ `--danh-sach-truong` (chỉ đường B): CSV `student_id, class_id[, email]` đọc bằng
  `danh_sach_chua_dang_ky.doc_danh_sach_truong` (hàm mới, `LoiDanhSach` nếu thiếu cột / rỗng). Hàm mới
  `doi_chieu_danh_sach_truong`: mã gõ không có trong danh sách → một dòng cảnh báo; danh sách có cột email → thay mã gõ nhầm
  bằng mã của danh sách và báo chỗ khác (nên mã trùng bạn không còn làm kiosk từ chối); hai email cùng một mã → một dòng nêu
  cả hai email; `class_id` điền vào cột Lớp có sẵn của Sổ nhập (cột Sổ nhập không đổi). Hàm `ghi_chua_dang_ky` ghi
  `CHUA_DANG_KY.xlsx` (sheet "Chưa đăng ký" theo lớp, sheet "Thiếu ngày"); kết quả có thêm khoá `bao_cao_danh_sach`. Chỉ là báo cáo
  và điền lớp, không đổi điểm hay thứ hạng.
- `du_lieu_test/su_co/chung.py`: `chay(..., danh_sach_truong=None)`, `danh_sach_that`, `ghi_danh_sach` (mặc định TẮT; số cũ của
  d01–d14 không đổi). d01, d02, d03, d14 thêm các dòng "[có danh sách trường]": d03(a) không còn bị kiosk chặn, d14 từ 120/120
  em không lớp xuống 0/120, d01 và d02 có em trong báo cáo.
- Test mới: `tests/test_fa_sc_l1_danh_sach.py` (7 ca).
- Chưa làm (cần Truong): đường A (CSV List) chưa dùng được với danh sách trường (báo lỗi rõ); chưa nối vào tab "Chuẩn bị đợt".

## 2026-11-15 — FA-SC-L5 (FA-SC-10 / P2-1, Truong duyệt 15/11 kể cả bảng mới `stb_buoi`): khoá thứ tự bốc thăm THEO NGÀY

Sửa mã sản phẩm (kiosk). Mọi số liệu là MÔ PHỎNG. Cấu hình mặc định giữ từng byte lần chạy ĐẦU: `kiem_nhanh --co-so origin/main
--so-seed 20` = 7/7, 60/60 trùng khít.
- **Việc**: lần chạy đầu gọi đúng `sinh_stb_theo_buoi` rồi LƯU thứ tự từng ngày vào bảng mới `stb_buoi(buoi, student_id, so)`
  (cùng giao dịch với kết quả; `run_history` không đụng). Lần chạy sau giữ thứ tự tương đối của em cũ ở MỌI ngày và chèn đều em
  mới từng ngày (`stb_theo_buoi_da_khoa` → `chen_stb_cho_hoc_sinh_moi`, seed `_seed_cua_buoi(seed, buoi)`). Ba nơi đọc cùng một
  nguồn: lần chạy (`run_rbda_nhieu_buoi`, tham số mới `stb_buoi_da_khoa=None` = cách cũ), `get_so_boc_tham_theo_buoi`, vòng 2
  (`_du_lieu_vong_2`). Một buổi hoặc chế độ khác `stb_ngay`: không lưu, không đổi.
- **Thay đổi hành vi có chủ ý — chạy lại với danh sách học sinh đã đổi giờ cho kết quả KHÁC lần chạy lại của bản cũ**: bản cũ
  hoán vị VỊ TRÍ cả dàn nên thêm một em là em cũ đổi chỗ ở mọi ngày (d12: 20 em cũ đổi CLB → 1; d16: 18 → 0). Chạy lại KHÔNG đổi
  danh sách thì vẫn giống hệt.
- **Workspace cũ** (đã khoá, chưa có `stb_buoi`): lần chạy đầu sau khi nâng cấp tính ĐÚNG như bản cũ (không ai bị xáo lặng lẽ), lưu
  thứ tự đó, và bước bốc thăm ghi `stb_buoi_luu_lan_dau`. Không bao giờ dựng lại âm thầm. "Vẽ lại" (`force_redraw_stb`) xoá thứ tự
  cũ, lập lại từ bộ số mới, ghi `stb_buoi_ve_lai` (+ `run_history.stb_redrawn = 1` như trước). Xoá học sinh: bỏ dòng của em đó,
  không đánh lại số ai. `reset_data`: xoá bảng.
- **Schema**: `stb_buoi` tạo bằng `di_tru_schema` (bước 8; sao lưu `.bak-` trước, chạy lại không làm gì); cố ý KHÔNG nằm trong
  `DEFAULT_SCHEMA` để mọi CSDL cũ đi qua đường di trú có sao lưu.
- **Dấu vân tay (FA-9)**: KHÔNG gồm thứ tự từng ngày (cùng lý do với số bốc thăm gốc: đó là kết quả của lần chạy, không phải dữ
  liệu đầu vào); ghi rõ trong docstring `dau_van_tay_du_lieu` và có test canh.
- Tệp: `rbda_priority_pipeline.py`, `api.py`, `api_bao_cao.py`, `api_sau_xep.py`, `api_quan_ly.py`, `fa_daa.py`,
  `i18n_errors.py` (+ `i18n_loi.js` sinh lại), `docs/ke_hoach/CLAUDE_CHI_TIET.md` (hàng `tests/`).
- Test mới: `tests/test_fa_sc_l5_khoa_so_theo_ngay.py` (62 ca: lần đầu giống cũ × 20 seed, thứ tự em cũ giữ nguyên, phân bố đều
  χ², xoá, vẽ lại, di trú, CSDL cũ, một buổi, dấu vân tay, báo cáo bốc thăm).
- Cần Truong xác nhận: lời hứa bất biến 3 nay mở rộng sang thứ tự TỪNG NGÀY (xem `docs/phien/claude__fa-sc-sua.md`).

## 2026-11-14 — FA-SC (mục mới ngoài sổ, Truong duyệt D-SC1): sự cố do con người, phần nghiên cứu

Chỉ tài liệu và kịch bản diễn tập; **không sửa mã sản phẩm**, không test mới. Mọi số liệu là MÔ PHỎNG (120 học sinh giả).
- `docs/fable/06_CRISIS_MEMO.md`: danh mục 48 sự cố phía học sinh + 13 phía giáo viên/IT (điểm S/O/D là giả định), kết quả 16
  diễn tập, bảng phương án, đề xuất FA-SC-1…9 (chưa mục nào được duyệt), quyết định chờ D-SC2…7.
- `docs/fable/06b_SO_TAY_SU_CO.md`: bản nháp sổ tay sự cố cho IT và giáo viên.
- `du_lieu_test/su_co/`: `chung.py`, `d01`…`d16`, `chay_tat_ca.py`, `README.md` (chỉ đọc mã sản phẩm, tất định theo `--seed`).
- `docs/phien/claude__fable-fa-sc.md`: bàn giao nhánh.
- `docs/fable/07_FA_SC_FIX_PLAN.md`: kế hoạch sửa đề xuất (3 pha, chưa duyệt) và `du_lieu_test/su_co/thu_p1_khoa_so_theo_ngay.py`
  (bản thử trong tiến trình: khoá thứ tự theo ngày thì d12 còn 1 em cũ đổi CLB thay vì 20, d16 còn 0 thay vì 18; số mô phỏng).
- Phát hiện cần Truong quyết (D-SC7, chưa sửa gì): chế độ `stb_ngay` tính lại thứ tự bốc thăm theo ngày của mọi em khi số học
  sinh đổi (`sinh_stb_theo_buoi`); một em đến muộn không tranh chỗ vẫn làm 18–38 em cũ đổi CLB trong dữ liệu giả 120 em.

## 2026-11-14 — SG-1 … SG-12: sửa sau đợt soát giao diện toàn kiosk (ba người song song, gộp ở claude/sg-sua)

Đặc tả: `docs/ke_hoach/SOAT_GIAO_DIEN_KE_HOACH.md` (D1 = A, D2 = b, D3 = NULL đã duyệt). Cách chạy: `docs/ke_hoach/SG_SONG_SONG.md`
(người A `claude/sg-a`, B `claude/sg-b`, C `claude/sg-c`; mỗi mục một phiên viết mã + một phiên soát mã). Mảnh gốc từng người:
`docs/ke_hoach/sg_song_song/MANH_A.md`, `MANH_A_SG11a.md`, `MANH_B.md`, `MANH_C.md` (đủ chi tiết tệp và test). Mọi số liệu là MÔ PHỎNG.
Cấu hình mặc định giữ từng byte (`kiem_nhanh` 7/7, 60 ca = 3 bộ × 20 seed).

- **SG-1 (C3)**: CLB Tuyển chọn có người đăng ký mà chưa em nào có điểm → lỗi chặn `fa_clb_tuyen_chon_chua_co_diem` {club_id, so_dang_ky, so_nv1} ở lần chạy FA và trong báo cáo sức khoẻ (cùng một hàm `fa_daa.kiem_truoc_fa`). `so_nv1` đếm nguyện vọng 1 TRONG BUỔI, dùng chung `dem_nv1_trong_buoi` với bảng nhu cầu. Test: `tests/test_sg1_tuyen_chon_khong_diem.py`.
- **SG-2 (C1)**: không gian `Trường học` giữ `wharton: true`; hộp "Tính năng sau khi xếp…" có công tắc "Dùng điểm quyết tâm" (khoá khi bật FA), xem trước sổ cảnh báo em có ≥ 2 nguyện vọng cùng ngày mà không có điểm, câu "ô trống tính là 0" trong sheet Hướng dẫn được sửa, lần chạy bị chặn có nút mở hộp đó. Test: `tests/test_sg2_wharton_trong.py`, `tests/test_giao_dien_sg2_diem_quyet_tam.py`.
- **SG-3 (C2)**: chế độ FA lưu `rank_in_student_pref` = thứ hạng trong danh sách GỐC trong buổi (bằng `rank_in_list` của lý do); em xếp dự phòng vào CLB không khai → NULL (D3), hiện riêng "Xếp ngoài danh sách nguyện vọng". Lõi DA không đổi. Số FA cũ cần đo lại: xem "Chờ Truong" trong báo cáo. Test: `tests/test_sg3_hang_fa.py`.
- **SG-4 (M3)**: khiếu nại gõ tay khớp mã bằng `fa_sau_xep.khop_ma_hoc_sinh` như đường Forms; hai mã lỗi `khieu_nai_hs_khong_co`, `khieu_nai_chua_co_ket_qua`. Test: `tests/test_sg4_khop_ma.py`.
- **SG-5 (H3)**: câu huy chương có dòng giải thích; câu đổi bạc/đồng chỉ có khi ngày có ≥ 3 CLB nhận huy chương (chỉ đầu ra `--fa-daa*` đổi). Test: `tests/test_sg5_huy_chuong.py`.
- **SG-6 (H1, D1 = A)**: cột rỗng được `clubs.gio`, `clubs.dia_diem` qua `di_tru_schema` (sao lưu trước, chạy lại không đổi gì); hai cột TUỲ CHỌN "Giờ", "Địa điểm" ở sheet CLB của Sổ nhập; hiện ở bảng CLB, kết quả, danh sách, thời khoá biểu, Excel khi có. Hợp đồng CSV học sinh và `match_results` không đổi. Test: `tests/test_sg6_gio_dia_diem.py`, `tests/test_giao_dien_sg6_gio_dia_diem.py`.
- **SG-7 (H4, M1)**: bước 4 và khung cảnh báo thẻ Nhập dùng chung `veCanhBaoGom` (gom theo mã, đếm, tối đa 5 ví dụ). Test: `tests/test_giao_dien_sg7_canh_bao_gom.py`.
- **SG-8 (M5, bất biến 6)**: thông báo bước 1 "Chuẩn bị đợt" đi ra dạng mã `phieu_nd_*` qua `i18n_errors.py`, đổi ngôn ngữ vẽ lại bước 1–2; vòng lưu trước SG-8 vẫn hiện. Test: `tests/test_sg8_thong_bao_buoc1.py`, `tests/test_giao_dien_sg8_buoc1_tieng_anh.py`.
- **SG-9**: `chayNut` / `chayTai` / `noiTiep` (`js/00_nen.js`) cho mọi lời gọi API ở `js/05, 10, 11, 12, 13_*.js`: nút bận, lỗi có thông báo, luôn mở lại nút. Test: `tests/test_giao_dien_sg9_nut_ban.py`.
- **SG-10 (M2)**: CLB Tự do (FA) không còn % lấp đầy hay "x/y chỗ": màn kết quả, Theo CLB, độ chọi và tệp xuất hiện "N <người> · không giới hạn chỗ"; "Chỗ còn trống" bỏ CLB Tự do. Test: `tests/test_sg10_clb_tu_do.py`, `tests/test_giao_dien_sg10_clb_tu_do.py`.
- **SG-11a (M6, M7, L1, L4, L5)**: `color-scheme: light`; bảng kết quả vừa 1024 px; `.hs-buoi-nhan` dùng `--gold-text`; Nhập điểm dùng chung bề rộng nội dung; một dòng gợi ý khi nút xuất chỉ-FA bị ẩn. Test: `tests/test_giao_dien_sg11a_ve_sinh.py`.
- **SG-11b (M4)**: hộp chọn không gian làm việc giữ tiêu điểm trong hộp (Tab/Shift+Tab), Esc đóng đúng lớp, trả tiêu điểm về nút mở. Test: `tests/test_giao_dien_sg11b_focus_man_chon.py`.
- **SG-12 (H2, D2 = b)**: biểu mẫu học sinh dùng tiêu đề thuần (không `[mã]`, `(club_id)`); trình tạo ghi `MAP_*.json` cạnh từng biểu mẫu, bộ đọc khớp chính xác qua bản đồ; tệp xuất cũ có mã vẫn đọc được; `--giu-ma` cho đầu ra giống từng byte trước SG-12. Test: `tests/test_sg12_tieu_de_thuan.py`.
- **Gộp (người A)**: xung đột SG-6 × SG-10 ở `api_bao_cao.get_club_fill_stats`, `api_xuat` (đầu khối "Theo CLB") và `js/09_the_xem.js` (`veKqTheoClb`) giữ cả hai hành vi; `i18n_loi.js` sinh lại. Test: `tests/test_sg_tich_hop_tu_do_gio.py` (3). `CLAUDE_CHI_TIET.md`: số tệp test 293.
- **SG-6 (sửa CI)**: fixture `_csdl_cu` trong `tests/test_sg6_gio_dia_diem.py` dựng lại bảng `clubs` thay vì `ALTER TABLE … DROP COLUMN` (SQLite 3.45.1 của Python 3.11 trên CI báo "incomplete input" khi xoá cột cuối có chú thích `--`; SQLite 3.53 không lỗi). Chỉ đổi test; mã sản phẩm và schema không đổi.

## 2026-11-13 — FG FINISH: báo cáo, sổ sách, chạy thử người mới (chỉ tài liệu, TH)

- `docs/phien/bao_cao_dem/2026-11-13_fg_sua.md`: bảng 9 mục FG-1…FG-9, test đã thêm, quyết định, mục GONE-ON-HEAD, "Chờ Truong", chạy thử người mới theo spec §5 (chế độ trình duyệt, không gian làm việc mới ngoài kho mã): bật 5 tính năng từ menu → nạp sổ mẫu FA 120 em → chạy → nạp tệp Forms sau kết quả MÔ PHỎNG hai lần: cùng số đếm (33 phản hồi, 3 khiếu nại), lần hai báo trùng. Không có lỗi mới. Phần "Vòng xanh" để lead điền.
- `docs/ke_hoach/TIEN_DO.md`, `docs/phien/claude__forms-gop.md` (mục FG): ghi tiến độ. Không đổi mã sản xuất hay test.

## 2026-11-13 — FG-9: thanh bên bỏ số thứ tự, thông báo "Tải sổ nhập mẫu" có nút "Mở thư mục" (TH)

- `index.html` + `style.css`: bỏ 7 số 01–07 ở thanh bên (và luật `.nav-icon`); thứ tự thẻ không đổi.
- `js/00_nen.js` (`showToast`): tuỳ chọn `hanhDong {nhan, khiBam, tooltip}` thêm một nút trong thông báo, đường dài nằm ở tooltip. `js/02_van_hanh.js` (`taiSoNhapMau`): câu thông báo bỏ đường dẫn (khoá mới `so_mau_da_tao_ngan`, vi+en trong `i18n.js`), nút "Mở thư mục" gọi `mo_thu_muc`; vẫn tự mở thư mục như trước (giữ hành vi gần hôm nay nhất); dòng phản hồi dưới vùng thả tệp vẫn có đường đầy đủ.
- Chỉ số "chưa có chỗ nào · Cần xử lý" đã bấm được từ trước (test xanh, giữ).
- Test cũ mở rộng sang trạng thái mới (không bỏ khẳng định): `test_giao_dien_a14_lop.py::test_thanh_ben_sau_khi_gop_va_bao_chua_co_ket_qua` (nhãn không mở đầu bằng số, đúng 7 thẻ theo thứ tự), `test_ws_so_nhap_giao_dien.py::_tai_mau` (chờ tooltip chứa .xlsx + nút "Mở thư mục" thay vì tên tệp trong câu).
- Test: `tests/test_giao_dien_fg9_ux_nho.py` (3; 2 đỏ → xanh, thêm kiểm 7 nhãn không bắt đầu bằng số).

## 2026-11-13 — FG-8: chữ gợi ý cảnh báo, bước 3 trình hướng dẫn, nhóm "Sau khi công bố kết quả", ẩn "Chưa chia buổi" (TH)

- `i18n.js` + `index.html`: `health_panel_hint` (vi+en) nói mục "Nghiêm trọng" chặn việc chạy; `js/02_van_hanh.js`: dòng tóm tắt đỏ (`is-warn`) chỉ khi `n_high > 0`, còn lại trung tính (`style.css`).
- `js/075_workspace.js` (`wsBuoc3`): bốn ô "Theo dõi sau khi xếp…" bị khoá và bỏ tick khi `wzFaDaa` tắt; `style.css`: ô tick cùng dòng nhãn (chỉ `.ws-truong` có checkbox).
- `index.html` + `js/10_theo_doi.js` (`batKhung`): tiêu đề nhóm "Sau khi công bố kết quả" trước hai khung khiếu nại + phản hồi (hiện khi có khung hiện) và một dòng gợi ý nút nào cho biểu mẫu cũ/mới (`ph_goi_y_nut`); khi workspace chỉ có một buổi, ô chọn buổi ẩn và danh sách khiếu nại bỏ nhãn "Chưa chia buổi".
- `i18n_errors.py` (vi+en) + `tao_i18n_js.py`: câu `forms_tep_sau_ket_qua` gọi đúng tên nhóm mới (logic FA-M9 không đổi). `tests/test_ws_nhan.py`: `SUA_CO_Y` ghi nhận chủ ý đổi chữ `health_panel_hint`.
- Test: `tests/test_fg8_goi_y_suc_khoe.py` (2), `tests/test_giao_dien_fg8_cau_chu.py` (6) đỏ → xanh.

## 2026-11-13 — FG-7: biểu mẫu "Sau khi xem kết quả" chỉ liệt kê ngày có CLB, tiêu đề riêng, hướng dẫn đúng đường menu (TH)

- `mau_forms_thi_clb/tao_mau_forms.py`: `--sau-ket-qua` nhận `--so-nhap-clb` (chỉ liệt kê ngày có CLB trong sổ qua `buoi_co_clb_trong_so_nhap`; không có thì như cũ); tiêu đề docx riêng "Phản hồi và báo lỗi sau khi xem kết quả" (`ghi_docx_chi_thi(..., tieu_de=)`); bước 4 hướng dẫn chỉ "Kiosk → Không gian làm việc → ⋯ → Tính năng sau khi xếp…" (không còn khoá cấu hình); bước 5 giải thích vì sao giữ `[mã]`/`(mã)`; `--help` bỏ mã nội bộ; in thư mục ra tuyệt đối ở dòng cuối. Chỉ đầu ra `--sau-ket-qua` và chữ `--help` đổi; `--fa-daa`, `--fa-daa --mot-bieu-mau`, `--phan-hoi`, `--tuan-3` giữ từng byte (băm trong test).
- Test: `tests/test_fg7_bieu_mau_sau_ket_qua.py` (5 đỏ → xanh; sửa lỗi test `c["ten"]` → `c["name"]`).

## 2026-11-13 — FG-2: không gian FA cảnh báo ở bước xem trước, mẫu sổ FA và sổ mẫu 120 em (TH)

- `api_nhap.py`: `_canh_bao_fa_xem_truoc` + `xem_truoc_so_nhap`: workspace bật FA-DAA thì chạy `fa_daa.kiem_truoc_fa` và `kiem_ho_so_huy_chuong` trên dữ liệu đã đọc từ sổ (cột FA vắng thì lấy giá trị đang lưu), gom theo mã lỗi: mỗi mã MỘT cảnh báo mang chính mã đó, `params` = `nhom: true`, `n`, `vd`; thêm một dòng `so_nhap_canh_bao_fa_se_loi` khi có lỗi chặn. Vẫn nhập được; `import_so_nhap` không đổi. Workspace không FA: không thêm gì.
- `so_nhap.py`: `ghi_so_nhap(..., che_do_fa=False)`: True thì cột CLB có đủ 4 cột FA (Loại…), cột điểm quyết tâm có nhãn "Huy chương (60/30/10)" (danh sách thả xuống 60/30/10) và Hướng dẫn nói về huy chương (`_huong_dan_fa`). Bộ đọc nhận thêm tiêu đề "huy chuong" như "Điểm quyết tâm". Mặc định (không FA): sổ y như cũ (test băm). `api_xuat.tao_so_nhap_mau` truyền `che_do_fa=dung_fa_daa(...)`.
- `i18n_errors.py` (vi+en) + `python tao_i18n_js.py`: 11 câu `<mã>_nhom` (chọn khi `params.nhom`) và `so_nhap_canh_bao_fa_se_loi`; `format_message` và `translateError` (`i18n.js`) dùng câu `_nhom`; thêm vào `MA_MOI_SAU_ANH_CHUP` (`tests/test_ws_nhan.py`).
- `du_lieu_test/tao_so_nhap_fa_mau.py` (seed cố định) sinh `du_lieu_test/SO_NHAP_FA_MAU_120HS.xlsx`: 120 em, 2 buổi, mỗi buổi 1 CLB Tự do + 2 Giới hạn + 1 Tuyển chọn; MÔ PHỎNG, ghi rõ ở sheet "Hướng dẫn".
- Test: `tests/test_fg2_xem_truoc_fa.py` (4 đỏ → xanh, thêm 4 test: câu chữ nhóm, không ghi CSDL, sổ mẫu tất định + ghi MÔ PHỎNG, hướng dẫn FA).

## 2026-11-13 — FG-6: mỗi số một đơn vị, danh sách thay cho tường chữ (TH)

- `api_sau_xep.py`: kết quả `nhap_phan_hoi_forms` và `nhap_sau_ket_qua_forms` thêm `hoc_sinh` (số học sinh có dòng/khiếu nại mới), `dong_bo_qua: [{dong, ly_do}]` (số dòng trong tệp + mã lý do); giữ khoá cũ `n_ket_qua`, `n_tuan_3`, `n_khieu_nai`, `bo_qua` vì test cũ còn đọc. Hàm `_tep_rong`: tệp không có dòng trả lời -> mã riêng `phan_hoi_tep_rong` (trước: "không phải tệp phản hồi"). `_chen_phan_hoi` trả thêm tập học sinh có dòng mới.
- `i18n_errors.py` (vi+en) + `python tao_i18n_js.py`: `phan_hoi_tep_rong`; thêm vào `MA_MOI_SAU_ANH_CHUP` (`tests/test_ws_nhan.py`).
- `js/10_theo_doi.js` (`ketQuaNapForms`): thông báo MỘT câu ("Đã nạp phản hồi của 3 học sinh, 1 khiếu nại mới."); khung `#phNhapKetQua` hiện `<ul>` theo lý do (dòng trùng, khiếu nại trùng, mã không khớp được liệt kê, dòng bỏ qua theo lý do, khiếu nại không nhận gom theo mã). `js/02_van_hanh.js` (`showLog`): lỗi cùng mã gom lại, tối đa 5 dòng mỗi mã rồi "và N lỗi nữa". `i18n.js` vi+en.
- `js/00_nen.js` + `style.css`: dấu × của nút đóng thông báo vẽ bằng CSS (`::before`) để chữ thông báo không kèm "×".
- Test: `tests/test_fg6_ket_qua_nap.py` (4 đỏ → xanh, 1 xanh sẵn), `tests/test_giao_dien_fg6_danh_sach_loi.py` (2 đỏ → xanh). Sửa 3 assert cũ theo spec (không nới): `test_fa_gap5_phan_hoi.py`, `test_fa_m6b_sau_ket_qua.py` (thêm khoá mới), `test_giao_dien_fa_m6b_sau_ket_qua.py` (thông báo giờ một câu; chi tiết s3 chuyển xuống danh sách).

## 2026-11-13 — FG-5: mã học sinh gõ khác hoa/thường hay thừa khoảng trắng vẫn khớp (TH)

- `fa_sau_xep.py`: `khop_ma_hoc_sinh(ma_go, tat_ca_ma)` (hàm thuần): khớp đúng thắng; không thì khớp `strip().casefold()` nếu đúng MỘT học sinh; mơ hồ/không có -> None. Mã đã lưu không đổi.
- `api_sau_xep.py`: `_chen_phan_hoi` (đường `nhap_phan_hoi_forms` và nhánh phản hồi của `nhap_sau_ket_qua_forms`) và nhánh khiếu nại của `nhap_sau_ket_qua_forms` dùng hàm trên; cả hai kết quả thêm `ma_khong_khop` (mã gõ không khớp, theo thứ tự gặp, tối đa 20); giữ các khoá cũ (đổi hình dạng là FG-6).
- Test: `tests/test_fg5_khop_ma.py` (6 đỏ → xanh); mở rộng 2 assert từ điển cũ (`test_fa_gap5_phan_hoi.py`, `test_fa_m6b_sau_ket_qua.py`) thêm khoá `ma_khong_khop`, không nới.

## 2026-11-13 — FG-4: hai nút nạp tệp Forms dùng một hàm, có trạng thái bận (TH)

- `js/10_theo_doi.js`: `napTepForms(nut, input, tenApi, khiXong)` thay hai bộ xử lý chép lại; nút khoá + nhãn "Đang nạp…" (`dang_nap`, vi+en trong `i18n.js`) khi gọi API, bấm lần hai không sinh yêu cầu mới, `.catch` hiện thông báo lỗi chung, `finally` luôn xoá ô tệp và mở lại nút.
- Test: `tests/test_giao_dien_fg4_nut_nap.py` (2 đỏ → xanh, 2 đường lỗi giữ nguyên).

## 2026-11-13 — FG-3: nạp lại cùng một tệp Forms không thêm gì (TH)

- `api_sau_xep.py`: `_chen_phan_hoi` bỏ qua dòng trùng hệt `(student_id, nguon, loai, hai_long, hieu_ly_do, kho_nhat, con_di, muon_doi)` và đếm (trả thêm số dòng trùng); `_them_khieu_nai(..., tu_forms)`: khi dòng Forms có giờ hoàn thành thật, cùng `(student_id, buoi, created_at)` ở MỌI trạng thái = "đã nạp" (không phải lỗi, không sinh khiếu nại CHO mới). Khiếu nại gõ tay trên kiosk giữ luật cũ.
- Kết quả `nhap_phan_hoi_forms` / `nhap_sau_ket_qua_forms` thêm `dong_moi`, `dong_trung` (và `khieu_nai_moi`, `khieu_nai_trung` ở đường sau kết quả); giữ khoá cũ (đổi hình dạng đầy đủ là FG-6).
- Test: `tests/test_fg3_nap_lai.py` (5 đỏ → xanh); mở rộng 2 assert từ điển cũ trong `test_fa_gap5_phan_hoi.py`, `test_fa_m6b_sau_ket_qua.py` (thêm khoá, không nới).

## 2026-11-13 — FG-1: bật/tắt tính năng sau khi xếp cho từng không gian làm việc (TH)

- `js/075_workspace.js`: mục "Tính năng sau khi xếp…" trong menu ⋯ của dòng không gian làm việc (`wsMoTinhNang`): hộp thoại 5 ô
  (`CO_SAU_XEP`) + số ngày khiếu nại (1–14), lưu qua `update_workspace_config` (chỉ các khoá này); lỗi hiện trong hộp thoại, hộp
  vẫn mở; không có FA thì ô khoá kèm một dòng giải thích; lưu xong áp lại cấu hình và nạp lại thẻ chi tiết (không cần khởi động lại).
  `wsHienOverlay`: màn chọn chỉ mang `role="dialog"` khi đang hiện (`index.html` bỏ role tĩnh).
- `i18n.js` (vi + en): `ws_btn_tinh_nang`, `ws_tn_*`. Không đổi mã backend (máy chủ đã chặn cờ khi thiếu FA).
- Test: `tests/test_giao_dien_fg1_bat_tinh_nang.py` (3 đỏ → xanh), `tests/test_fg1_bat_tinh_nang.py` (giữ); sửa
  `tests/test_ws_giao_dien.py` (thứ tự menu thêm `tinh_nang`).

## 2026-11-13 — FA-D7L (A13, giảm may rủi): điểm thi lẻ đến 0,1 — tuỳ chọn, mặc định TẮT

- Bộ chuyển đổi: `phan_tich_cau_hoi.cat_mot_chu_so_le` / `diem_dieu_chinh_le` và `chuyen_forms_sang_phan_mem.quy_diem_10_le`
  CẮT BỚT về một chữ số lẻ (Fraction), kẹp 0–10. `chuyen_fa_daa(..., diem_le=False)`, `chuyen_fa_daa_du_lieu(..., diem_le)`,
  cờ dòng lệnh `--diem-le` (chỉ với `--fa-daa`). Tắt: Sổ nhập y hệt từng ô. So sánh đề (D11) vẫn tính trên điểm chưa làm tròn.
- Workspace: `rules.fa_diem_le` (bool, mặc định False; không thuộc luật xếp, không vào `run_history.luat_xep`); API
  `get_fa_diem_le`, `dat_fa_diem_le` (`api_forms.py`); bước 4 "Nạp kết quả từ biểu mẫu" đọc cờ khi chuyển tệp và có ô tick
  "Ghi điểm lẻ đến 0,1" + dòng hướng dẫn (`js/12_chuan_bi_nap.js`, `i18n.js` vi + en).
- Kiosk: `fa_daa.dat_diem_san(diem, san)` = floor(Fraction(str(diem)) + 1/2) >= san, dùng ở `chay_fa_daa` (lọc Tuyển chọn),
  `bang_nhu_cau` (`so_dat_san`), `fa_vong_doi_cho.khoa_tho_fa`. Điểm nguyên: đúng bằng `diem >= san` cũ. Câu lý do
  (`fa_ly_do._so`) hiện điểm lẻ bằng dấu phẩy ("điểm chuẩn 7,3, em 7,1").
- Chứng minh tập đạt sàn không đổi: với x >= 0, t = floor(10x)/10 thì floor(t + 1/2) == floor(x + 1/2) (docstring
  `cat_mot_chu_so_le`). Test tính chất: 10.000 ca mỗi hàm, 0 lệch.
- MÔ PHỎNG (`tests/test_fa_d7l_diem_le.py`, 20 seed, 200 học sinh, 6 CLB/buổi, mô hình `du_lieu_test/mo_phong_fa_daa.py`):
  tỉ lệ lý do "bốc thăm" trong các lần bị từ chối ở CLB Tuyển chọn: điểm nguyên 201/3065 = 6,6 %, điểm lẻ 13/3068 = 0,4 %;
  tập em bị loại vì dưới điểm sàn giống hệt nhau ở cả 20 seed.
- Không đụng lõi DA, khoá ưu tiên, STB, `run_history`, schema hay cột CSV. Bản đồ mã: 268 tệp test, tên hàm mới.
- Test mới: `tests/test_fa_d7l_diem_le.py` (10 ca), `tests/test_giao_dien_fa_d7l.py` (1 ca Chromium).

## 2026-11-13 — FA-CT2 (A13, giảm may rủi): "được thêm X chỗ thì thêm vào đâu" + tệp và nút cho giáo viên

- `fa_daa.py`: `goi_y_tang_them(rows, them, gioi_han)` (hàm thuần): mỗi lần một chỗ cho CLB còn thừa cầu nhiều nhất (hoà:
  NV1 lớn hơn, rồi mã CLB), không vượt giới hạn giáo viên hay nhu cầu; chỉ tăng nên `kiem_chi_tang` luôn sạch.
- `api_xuat.py`: `export_chia_cho(output_path, buoi, tong, them, tep_nhu_cau)` ghi `chia_cho_theo_nhu_cau.xlsx`, mỗi buổi
  một trang (chỉ tiêu hiện tại, xếp đầu tiên, đạt điểm sàn, đã giữ chỗ, giới hạn giáo viên, chỗ gợi ý FA-CT1, chênh lệch,
  ghi chú; có `them` thì thêm "Chỗ thêm", "Chỗ sau khi thêm"). Không có dữ liệu học sinh, chỉ đọc app.db, không ghi chỉ tiêu.
  `tep_nhu_cau`: đường dẫn hoặc `{ten, base64}` (giao diện) của tệp CSV/XLSX `club_id, nhu_cau`, chỉ đọc cho lần xuất.
- Giao diện (`index.html`, `js/03_ket_qua.js`, `i18n.js` vi + en): nút "Gợi ý chia lại chỗ theo nhu cầu" cạnh các nút xuất
  FA, hai ô số tuỳ chọn ("Tổng số chỗ mỗi buổi", "Được thêm bao nhiêu chỗ"), nút chọn tệp nhu cầu tham khảo, dòng hướng dẫn.
- Mã lỗi mới: `chia_cho_so_sai`, `chia_cho_tep_nhu_cau_sai`, `chia_cho_ma_clb_la` (cảnh báo); đã thêm vào
  `MA_MOI_SAU_ANH_CHUP`, đã chạy `tao_i18n_js.py`. Bản đồ mã: 266 tệp test, tên hàm mới.
- Test mới: `tests/test_fa_ct2_tang_them.py` (63 ca: ví dụ tay, 50 bộ ngẫu nhiên tổng / trần / chỉ tăng, tệp xuất một
  trang mỗi buổi, không có mã hay tên học sinh, app.db y hệt byte trước/sau, tệp nhu cầu CSV + XLSX, số sai, FA tắt),
  `tests/test_giao_dien_fa_ct2.py` (3 ca Chromium). Dữ liệu MÔ PHỎNG.

## 2026-11-13 — FA-CT1 (A13, giảm may rủi): gợi ý chia lại chỗ một buổi theo nhu cầu (chỉ báo cáo)

- `fa_daa.py`: `chia_cho_theo_nhu_cau(rows, tong, gioi_han, nhu_cau=None)` (hàm thuần) chia `tong` chỗ của một buổi cho
  CLB Giới hạn / Tuyển chọn theo tỉ lệ nhu cầu (NV1; Tuyển chọn: min(NV1, số đạt sàn); hoặc số giáo viên đưa), sàn
  `max(1, số giữ chỗ)`, trần = giới hạn giáo viên; làm tròn số dư lớn nhất (Hamilton); chỗ thừa ở `du`. Lỗi mới
  `LoiChiaCho` / mã `chia_cho_tong_qua_nho` (vi + en, `MA_MOI_SAU_ANH_CHUP`, đã chạy `tao_i18n_js.py`).
- Không ghi `clubs.capacity`, không đụng lõi DA / khoá ưu tiên / STB / `run_history`.
- Test mới: `tests/test_fa_ct1_chia_cho.py` (105 ca: ví dụ tay, tổng và cận trên 60 bộ ngẫu nhiên, tỉ lệ, tất định,
  giữ chỗ, Tự do / nhu cầu ghi đè / Tuyển chọn, nhu cầu 0 và chỗ thừa). Dữ liệu MÔ PHỎNG.

## 2026-11-13 — GIAM-MAY-RUI-KH (Truong yêu cầu 13/11/2026): kế hoạch giảm may rủi cho Sonnet (chỉ tài liệu)

- `docs/ke_hoach/GIAM_MAY_RUI_KE_HOACH.md` (mới): FA-CT1 chia chỗ theo nhu cầu (gợi ý, không ghi chỉ tiêu), FA-CT2 "được thêm X chỗ thì thêm vào đâu" + nút xuất cho giáo viên, FA-D7L điểm lẻ 0,1 (tuỳ chọn, mặc định tắt; tập đạt điểm sàn giữ nguyên nhờ cắt bớt rồi làm tròn).
- `docs/phien/claude__giam-may-rui.md` (mới, bàn giao nhánh), `docs/ke_hoach/giam_may_rui/PROMPT_SONNET.md` (mới, câu lệnh khởi động).
- Không đổi mã, không test mới.

## 2026-11-12 — DOC-FABLE (ngoài sổ, Truong yêu cầu 12/11/2026): tệp bối cảnh dự án + tệp giao việc cho Fable

- `docs/fable/01_PROJECT_CONTEXT.md` (mới): tóm tắt toàn dự án cho AI đọc (bài toán, RB-DA, lớp FA-DAA, chương trình, bất biến, số liệu MÔ PHỎNG, điểm yếu, thứ tự đọc).
- `docs/fable/02_FABLE_BRIEF.md` (mới): luật nền, 6 mục tiêu nghiên cứu G-A…G-F theo ưu tiên, sản phẩm cần giao, cách chạy phiên Fable, ba câu lệnh dán sẵn.
- Chỉ tài liệu; không đổi mã, không test mới.
- `CLAUDE.md` quy tắc 11: thêm vai trò Fable (nghiên cứu, không sửa mã sản xuất), Truong duyệt 12/11/2026.

## 2026-11-12 — FA-M8, FA-M9, FA-M10: bước 3–5 của thẻ "Chuẩn bị đợt" (TH = chưa thử trên Microsoft thật)

- INTEGRATE-2: gộp `claude/it-ui-b` (FA-M9, FA-M10) và `claude/it-ui-c` (FA-M8) vào `claude/forms-gop` (gộp sạch, khối đánh dấu không xung đột); đếm lại số tệp test trong bản đồ mã (263) — lỗi duy nhất của nhánh B.

**FA-M9 — Nạp tệp Forms / List ngay trong phần mềm (thẻ "Chuẩn bị đợt", bước 4).**
- `api_forms_nap.py` (`FormsNapMixin`): `nhan_dien_tep_forms(files)` phân loại từng tệp (đăng ký / bài thi / List CSV / sau kết quả /
  không rõ), loại tệp sai đường (`forms_tep_sai_duong`), đoán đề A/B/C của tệp bài thi bằng `doan_bien_the` (không ghi gì);
  `chuyen_tep_forms(files, bien_the, lua_chon)` lưu tệp ở `forms/nap/tai_len/`, gọi `chuyen_fa_daa_du_lieu`, ghi
  `forms/nap/SO_NHAP_CLB.xlsx` + `EMAIL_MA_HS.csv` (+ `BANG_DIEM.xlsx`, `PHAN_TICH_CAU_HOI.xlsx`); chênh lệch giữa các đề ->
  `trang_thai: "cho_xac_nhan"` (hai nút "Dịch điểm về trung bình chung" / "Giữ điểm đã chấm", không phải chọn lại tệp); câu bị
  gắn cờ -> `cau_co_co` để tick "Bỏ câu này" rồi chấm lại; lỗi đề / tệp -> `forms_khong_chuyen_duoc`, không ghi Sổ.
  `get_forms_nap()` nhớ các tệp đã tải khi mở lại thẻ; `lay_so_nhap_nap()` trả Sổ nhập base64.
- Nhập vào app.db vẫn bằng `xem_truoc_so_nhap` / `import_so_nhap` CÓ SẴN (không có đường nhập thứ hai).
- Giao diện `js/12_chuan_bi_nap.js` (bước 4): khung thả nhiều tệp, bảng tệp (loại + ô chọn đề, đoán sẵn), nút "Chuyển thành Sổ
  nhập", hộp xác nhận, danh sách "Bỏ câu này" + "Chấm lại", cảnh báo, xem trước, nút "Nhập sổ". Chuỗi `cb_nap_*` (vi + en).
- Mã lỗi mới (khối B): `forms_thieu_tep_nap`, `forms_thieu_tep_dang_ky`, `forms_nhieu_tep_list`, `forms_chua_chuyen_tep`
  (đã thêm vào `MA_MOI_SAU_ANH_CHUP`, đã chạy `tao_i18n_js.py`).
- Tệp test mới: `tests/test_fa_m9_nap_tep_forms.py` (19 ca API), `tests/test_giao_dien_fa_m9_nap.py` (4 ca Chromium: đường B thả
  1 đăng ký + 2 bài thi -> xem trước -> nhập, số học sinh khớp; đường A lệch đề -> xác nhận; tệp lạ / sai đường khoá nút;
  chưa chọn đường). Trước đó: `tests/test_fa_m9_thuan.py`.
- Đột biến đã chạy: API bỏ qua `lua_chon` (`lua_chon=None`) -> 3 ca đỏ (`test_xac_nhan_roi_lua_chon_thi_ghi_so`,
  `test_bo_cau_cham_lai`, `test_duong_a_lech_giua_hai_de_hien_hop_xac_nhan`); khôi phục -> xanh. (`doan_bien_the` luôn "A" đã
  đỏ ở FA-M9-THUAN.)
- Mặc định không đổi: không đụng lõi DA, schema, cột CSV; đầu ra bộ chuyển đổi dòng lệnh y hệt (API == CLI, so từng ô).

**FA-M10 — Ba nút "Sau khi xếp" ngay trong phần mềm (thẻ "Chuẩn bị đợt", bước 5).** TH = chưa thử trên Microsoft thật.
- `api_forms_nap.py`: `xuat_ket_qua_list()` (các dòng `export_ly_do_csv` ghép email bằng `ghep_ket_qua_email.ghep` với
  `forms/nap/EMAIL_MA_HS.csv` -> `KETQUA_NHAP_LIST.csv`; thiếu tệp email -> `forms_thieu_email`; không để lại `ket_qua_ly_do.csv`),
  `ai_chua_dang_ky(file_base64)` (CSV danh sách lớp + mã học sinh đã đăng ký ở lần nạp cuối của bước 4 -> thư mục `chua_dang_ky/`:
  mỗi lớp còn em chưa đăng ký một tệp + `tong_hop.csv`), `doi_chieu_hai_lan(cu_base64, moi_base64)` (-> `DOI_CHIEU_LIST.xlsx`, đề lấy
  từ `forms/de_thi.json`). Mọi tệp ra rơi vào `thu_muc_tai_ve()` qua `_duong_xuat`: không ghi đè tệp cũ (`x (2)`), lỗi thì không ghi gì.
  Dùng lại hàm sẵn có (`ghep`, `chua_dang_ky`, `doi_chieu` + `ghi_bao_cao`); dòng lệnh y hệt (API == CLI, so từng byte / từng ô).
- Giao diện `js/12_chuan_bi_nap.js` (bước 5): ba khối — nút "Xuất KETQUA_NHAP_LIST.csv"; ô chọn CSV danh sách lớp + nút "Tạo danh sách
  chưa đăng ký" (khoá tới khi chọn tệp; cảnh báo vượt giới hạn Power Automate); hai ô chọn CSV cũ / mới + nút "Đối chiếu" (CHỈ đường A).
  Chuỗi `cb_nap_s5_*` (vi + en). Không mã lỗi mới (dùng `forms_thieu_email`, `forms_thieu_danh_sach_lop`, `forms_khong_chuyen_duoc`...).
- Tệp test mới: `tests/test_fa_m10_sau_xep_nut.py` (8 ca API), `tests/test_giao_dien_fa_m10_nut.py` (6 ca Chromium).
- Đột biến đã chạy: (1) API ghi thêm ký tự vào `KETQUA_NHAP_LIST.csv` -> `test_xuat_ket_qua_list_bang_cli_cung_tep` đỏ; (2) giao diện bỏ điều kiện
  "đã chọn tệp" của nút "Ai chưa đăng ký" -> `test_nut_ai_chua_dang_ky_khoa_den_khi_chon_tep_roi_ghi_thu_muc` đỏ; khôi phục -> xanh.
- Mặc định không đổi: không đụng lõi DA, schema, cột CSV; ba tập lệnh dòng lệnh không đổi.

**FA-M8 — Tạo bộ biểu mẫu một lần bấm (R3, R8, R9).**
- Hàm thuần (`mau_forms_thi_clb/tao_mau_forms.py`, `bieu_mau.py`): `sinh_phieu_clb` (R9, biểu mẫu thiết lập CLB, tiêu đề câu hỏi
  y nguyên `PHIEU_THIET_LAP_CLB.md` §1), tham số `dap_an_tren_forms` (mặc định True = như cũ; False = hướng dẫn KHÔNG dặn đặt đáp án
  trên Forms, R3), `ghi_xem_lai_dap_an` (`XEM_LAI_DAP_AN.xlsx`), `tao_bo_bieu_mau` và `ghi_zip_bo` (R8, một tệp zip cho đường đã chọn
  kèm `00_DOC_TRUOC.md`). Đường A gọi lại `tao_bo_dung_t4m.tao_bo_dung(fa=True)`, không sao chép.
- API `api_forms_bo.py` (`FormsBoMixin`): `get_bo_bieu_mau()` -> `{co_de, duong, co_bien_the}`; `tao_bo_bieu_mau_api(tuy_chon, output_path="")`
  (`tuy_chon = {mot_bieu_mau (mặc định True), bien_the (mặc định False)}`) lấy đề từ `forms/de_thi.json`, đường từ `rules.fa_duong`, Loại CLB
  từ `forms/SO_NHAP_CLB_CLB.xlsx` khi có (đường B); ghi `forms/bieu_mau/` và `BO_BIEU_MAU_<ngày>.zip` vào Tải xuống (không ghi đè, trùng
  tên thì "(2)"). Trả `{path, dir, ten_zip, thu_muc, n_tep, duong, mot_bieu_mau, bien_the}`. Lỗi: `forms_chua_co_de`, `forms_duong_chua_chon`,
  `forms_tao_bo_loi`. API KHÔNG có tuỳ chọn nào đổi R3; không ghi app.db.
- Giao diện `js/13_chuan_bi_bo.js`: bước 3 vẽ bằng `ChuanBi.dangKyBuoc(3, ...)`: ô "Một biểu mẫu cho mọi buổi" (tích sẵn; tắt ở đường A vì
  đường A dùng bộ dựng riêng), ô "Hai đề cho CLB Tuyển chọn" (chỉ bật khi đề có CLB có biến thể), nút "Tạo bộ biểu mẫu" (tắt khi chưa chọn đường
  hoặc chưa có đề), thông báo có tên tệp zip, nút "Mở thư mục" (`mo_thu_muc`). Chuỗi `cb_bo_*` (vi + en) trong khối C của `i18n.js`; kiểu `style.css`
  khối C.
- Mã lỗi mới: không (dùng ba mã đã có từ G0).
- Tệp test mới (3): `tests/test_fa_m8_bo_bieu_mau.py` (28 ca, hàm thuần), `tests/test_fa_m8_api.py` (12 ca), `tests/test_giao_dien_fa_m8_bo.py` (6 ca Chromium).
- Đột biến đã chạy: (1) `tao_bo_bieu_mau` truyền `dap_an_tren_forms=True` -> `test_r3_so_voi_dap_an_tren_forms_true` (API) đỏ, và ở lớp thuần
  `test_bo_khong_co_dap_an_tren_forms_o_moi_huong_dan` đỏ; (2) API bỏ qua `mot_bieu_mau` (luôn True) -> `test_mot_bieu_mau_theo_tuy_chon` đỏ;
  (3) giao diện luôn gửi `mot_bieu_mau: true` -> `test_bo_tich_mot_bieu_mau_doi_bo` đỏ. Khôi phục -> xanh.
- Mặc định không đổi: snapshot 8 chế độ của máy sinh (mặc định, `--fa-daa`, `--fa-daa --mot-bieu-mau`, `--chi-thi`, `--phan-hoi`,
  `--sau-ket-qua`, `--tuan-3`, `--bien-the` với đề hai CLB dựng trong thư mục tạm) dựng từ BASE 5196217 và từ nhánh: `diff -rq` KHÔNG khác biệt (23 tệp).
  Không đụng lõi DA, schema, cột CSV.

## 2026-11-11 — FA-M7 (+ G0): thẻ "Chuẩn bị đợt", CLB nhập một lần, đề thi trong một tệp Excel (TH = chưa thử trên Microsoft thật)

- Gộp từ `claude/it-ui-a` (nền G0 + FA-M7). FA-M8, FA-M9, FA-M10 CHƯA làm (hai cộng tác viên B và C không chạy).
- G0 (nền): `forms_dot.py` (đường dẫn thuần của đợt, mọi tệp nằm trong `forms/` cạnh app.db), `api_forms.py` (`FormsMixin`: `get_fa_duong`, `dat_fa_duong`, lưu `rules.fa_duong` A/B, không thuộc luật xếp), hai tệp rỗng `api_forms_nap.py` / `api_forms_bo.py` (dành cho FA-M9/FA-M10/FA-M8), `kiosk.spec` (hiddenimports cho `mau_forms_thi_clb`), thẻ "Chuẩn bị đợt" (chỉ hiện khi FA-DAA bật), `js/11_chuan_bi.js` + hai tệp JS rỗng, khối đánh dấu và mã lỗi dùng chung (vi + en).
- FA-M7: bước "1. CLB" (`nap_phieu_clb`: nạp tệp xuất Phiếu thiết lập CLB, ghi `forms/SO_NHAP_CLB_CLB.xlsx`, không ghi app.db) và bước "2. Đề thi" (`tai_mau_de_thi` ghi `MAU_DE_THI_KIOSK.xlsx`; `nap_de_thi` đọc, gom MỌI lỗi một lần, lỗi thì không ghi gì, thành công ghi `forms/de_thi.json`); `get_forms_buoc_12` trả trạng thái để vẽ lại thẻ. Mô-đun mới `mau_forms_thi_clb/so_de_thi.py`. `chuyen_phieu_clb.chuyen_phieu` trả thêm khoá `kq`; đầu ra dòng lệnh không đổi. FIX1: `loai` của CLB đi theo sang `de_thi.json` để CLB Tự do không vào câu huy chương vàng; sửa chữ lỗi `forms_thieu_email` (hết gạch ngang nối câu).
- Tệp chính: `forms_dot.py`, `api_forms.py`, `api_forms_nap.py`, `api_forms_bo.py`, `mau_forms_thi_clb/so_de_thi.py`, `mau_forms_thi_clb/chuyen_phieu_clb.py`, `js/11_chuan_bi.js`, `js/12_chuan_bi_nap.js`, `js/13_chuan_bi_bo.js`, `index.html`, `i18n.js`, `i18n_errors.py`, `i18n_loi.js`, `kiosk.spec`, `api.py`.
- Test mới (đỏ trước): `tests/test_fa_m7_dong_goi.py`, `tests/test_fa_m7_duong.py`, `tests/test_giao_dien_fa_m7_the.py` (G0); `tests/test_fa_m7_nguon_mot_lan.py` (18 ca), `tests/test_giao_dien_fa_m7_nguon.py` (3 ca Chromium).
- Đột biến đã chạy: bỏ phép đối chiếu CLB của đề thi với bước 1 (`if ma not in theo_ma` -> `if False and ...`) làm 3 ca đỏ; khôi phục thì 18/18 xanh.
- Mặc định không đổi: không đụng lõi DA, schema, cột CSV; kết quả xếp không đổi (bước này không ghi app.db); đầu ra các lệnh `tao_mau_forms.py` giống từng byte.

## 2026-11-11 — FA-M6b: MỘT biểu mẫu "Sau khi xem kết quả" = 3 câu phản hồi + nhánh khiếu nại lỗi dữ liệu (TH = chưa thử trên Microsoft thật)

- `mau_forms_thi_clb/bieu_mau.py`: `CAU_CO_SAI`, `LUA_CHON_CO_SAI`, `CAU_KN_BUOI`, `CAU_KN_GHI_CHU`, `cac_phan_sau_ket_qua(de)` (phần 1: mã học sinh + 3 câu phản hồi + `[co_sai]`; phần 2: `[kn_buoi]` hộp chọn nhiều + `[kn_ghi_chu]`). `cac_phan_phan_hoi()` giữ nguyên.
- `mau_forms_thi_clb/tao_mau_forms.py`: `--sau-ket-qua` (riêng một chế độ, báo lỗi nếu dùng chung chế độ khác) ghi `NHAP_FORMS_SAU_KET_QUA.docx` + `CAI_DAT_FORMS_SAU_KET_QUA.md` (rẽ nhánh `[co_sai]`, bật Multiple answers cho `[kn_buoi]`, Settings, hạn 3 ngày, nộp muộn -> giáo viên chủ nhiệm, xuất và nạp). Docx Quick Import không phân biệt kiểu câu: câu `[kn_buoi]` phải bật "Multiple answers" tay (ghi trong hướng dẫn).
- `fa_sau_xep.py`: `doc_tep_forms_khieu_nai(hang, ma_buoi_hop_le) -> (yeu_cau, bo_qua)` (hàm thuần; chỉ dòng `co_sai` = 1; mỗi (học sinh, buổi) một yêu cầu; giờ Forms từ "Completion time"/"Thời gian hoàn thành", dự phòng "Start time"; thiếu cột `[co_sai]` -> ValueError). `doc_tep_forms_phan_hoi` KHÔNG đổi (đọc tệp gộp, cột thừa bỏ qua).
- `api_sau_xep.py`: tách `_chen_phan_hoi` và `_them_khieu_nai` dùng chung (đầu ra `nhap_phan_hoi_forms`, `gui_khieu_nai` giữ nguyên); mới `nhap_sau_ket_qua_forms(file_base64)`: một giao dịch, hạn khiếu nại theo giờ Forms, lỗi từng khiếu nại (`khieu_nai_qua_han`, `khieu_nai_trung`, `khieu_nai_khong_hop_le`) được BÁO không làm hỏng lần nạp, hai cờ tắt -> `fa_sau_ket_qua_chua_bat`, một cờ tắt -> phần kia bị bỏ qua kèm cảnh báo.
- `i18n_errors.py` (+ `i18n_loi.js`, `tests/test_ws_nhan.py`): mã mới `fa_sau_ket_qua_chua_bat`, `khieu_nai_khong_co_gio_forms`. UI: nút "Nạp biểu mẫu Sau khi xem kết quả" ở khung Phản hồi (`index.html`, `js/10_theo_doi.js`, `i18n.js` vi + en).
- Test mới (đỏ trước): `tests/test_fa_m6b_sau_ket_qua.py` (22), `tests/test_giao_dien_fa_m6b_sau_ket_qua.py` (2, Chromium). Đột biến: dùng giờ nạp thay giờ Forms -> 2 ca đỏ; bỏ lọc `co_sai` -> 1 ca đỏ.
- Tài liệu: `docs/he_sinh_thai/FA_SAU_XEP.md` (mục 3.5 và mục 4). `--phan-hoi` và hướng dẫn của nó giữ nguyên từng byte.

## 2026-11-11 — FA-M2b: MỘT biểu mẫu đăng ký cho mọi ngày, đường B (TH = chưa thử trên Microsoft thật)

- `mau_forms_thi_clb/bieu_mau.py`: `cac_phan_fa_gop(de)` (phần thông tin một lần + mỗi ngày phần Nguyện vọng và phần Huy chương, đúng thứ tự `de["buoi"]`, chữ từng câu giống hệt `cac_phan_fa`) và `dem_cau_fa_gop(de)`.
- `mau_forms_thi_clb/tao_mau_forms.py`: `sinh_dang_ky(de, thu_muc, mot_bieu_mau=False)` ghi MỘT tệp `NHAP_FORMS_DANG_KY_TAT_CA.docx` (mỗi chế độ xoá tệp .docx cũ của chế độ kia; vượt `TRAN_CAU_MOI_BIEU_MAU` thì `LoiDeThi`, không ghi gì); `ghi_cai_dat_dang_ky(de, mot_bieu_mau=False)` thêm mục "Một biểu mẫu cho mọi buổi"; cờ `--mot-bieu-mau` (chỉ với `--fa-daa`, ngược lại `ap.error`).
- Bộ chuyển đổi `doc_dang_ky_fa_forms`: KHÔNG đổi (test chứng minh một tệp gộp cho cùng kết quả hai tệp từng ngày; nộp lại: phiếu cuối thắng mỗi ngày).
- Mặc định không đổi: `--fa-daa`, `--phan-hoi`, `--tuan-3` ra tệp giống từng byte so với trước (`diff -r`).
- Test mới (đỏ trước): `tests/test_fa_m2b_mot_bieu_mau.py` (13; đột biến bỏ một ngày khỏi `cac_phan_fa_gop` làm 5 ca đỏ).
- Tài liệu: `docs/ke_hoach/FA_DAA_KE_HOACH.md` §4 (cột đường B). Không chọn D8.

## 2026-11-10 — GAP-14: bản ghi nhớ D1 (ưu tiên bù), KHÔNG có mã

- Mới `docs/ke_hoach/FA_GAPS_D1_MEMO.md`: ba phương án A/B/C, rủi ro khuyến khích, bảng `hai_ky` đo bằng `du_lieu_test/mo_phong_fa_daa.py --n 100 --so-seed 5 --hai-ky 15` (SỐ LIỆU MÔ PHỎNG), ngoại lệ bất biến 2 mà B/C cần, câu hỏi cho Truong. Trạng thái: chờ Truong.
- Test: thêm 1 ca vào `tests/test_fa_gap12_mo_phong.py` (bản ghi nhớ có nhãn, có lệnh, số khớp lần chạy lại).

## 2026-11-10 — GAP-13: chu trình cải thiện ổn định, chế độ đo (không bảo đảm ổn định)

- Mới `fa_vong_doi_cho.py` (hàm thuần): `tim_chu_trinh`, `chay_chu_trinh` (Erdil & Ergin 2008: em có khoá tốt nhất — cho phép hoà — trong những em muốn CLB đó mới được nhận chỗ; chỉ thứ tự bốc thăm giữa các em hoà khoá bị bỏ qua), `khoa_tho_fa` (khoá FA không có bốc thăm: giữ chỗ, điểm, huy chương), `NHAN_KHONG_BAO_DAM`.
- Cờ mới `rules.fa_vong_doi_cho` (mặc định TẮT, cần `fa_daa`; không vào dấu vân tay). `api_sau_xep.py`: `get_vong_doi_cho` CHỈ ĐỌC (không ghi `match_results` hay `fa_dieu_chinh`), trả các chu trình và số em được lợi kèm nhãn.
- Mô phỏng: bảng `vong_doi_cho_theo_loai` (% em được lợi theo kiểu) chỉ trong `chay_mo_phong_day_du` (`--day-du`).
- Spec sửa khi làm: điều kiện thừa "khoá không kém người đang giữ chỗ" làm chu trình không thể có với bốc thăm đơn (STB); đã bỏ, ghi trong `FA_GAPS_KE_HOACH.md`.
- Test mới (đỏ trước): `tests/test_fa_gap13_vong_doi_cho.py` (5; có 200 ca ngẫu nhiên: không ai thiệt, sức chứa giữ nguyên, không cặp chặn với khoá tốt hơn hẳn).

## 2026-11-10 — GAP-12: mô phỏng đầy đủ — kiểu "tính toán", bảng cũ/mới theo kiểu (SỐ LIỆU MÔ PHỎNG)

- `du_lieu_test/mo_phong_fa_daa.py`: `HANH_VI_DAY_DU` (thêm `tinh_toan`); `dang_ky(..., cat_ky_truoc=None)`: em tính toán xếp thật nhưng bỏ CLB Tuyển chọn khi điểm dưới mốc nhận thấp nhất kỳ trước (`_duoi_cat`) và đặt vàng vào CLB Giới hạn xếp cao nhất không quá tải kỳ trước; `cat_ky_truoc` (mốc mỗi CLB từ kỳ 1); `theo_loai` (kỳ 2, cùng dữ liệu cho hai chế độ: % NV1, top 2, không CLB theo chế độ × kiểu, % thua bốc thăm theo kiểu); `chay_mo_phong_day_du` và cờ `--day-du`. `sinh_du_lieu(..., hanh_vi=HANH_VI)`: mặc định rút ngẫu nhiên y như cũ, nên bảng FA-10 (`chay_mo_phong`) không đổi.
- Test mới: `tests/test_fa_gap12_mo_phong.py` (5; đột biến `<` → `<=` ở luật mốc và bỏ luật dời vàng đều bị bắt).

## 2026-11-10 — GAP-11: công thức Power Fx màn đăng ký FA, đường A (TH)

- Mới `mau_forms_thi_clb/bo_dung_t4m/cong_thuc_fa.py`: `tao_dang_ky_fa` sinh `02_app/DangKyFA.txt` theo đặc tả §12 (R39–R54): xáo thứ tự CLB mỗi lần mở ngày (`Shuffle`), ▲▼ đổi chỗ, tối đa 7 không trùng, tối thiểu 3 (hoặc tất cả), cảnh báo thiếu CLB Tự do, tự lưu MỘT `Patch` đặt DRAFT sau mỗi thao tác (`TU_LUU`), nộp SUBMITTED có đọc lại khoá, widget huy chương (mặc định ba CLB không Tự do, tự cập nhật khi chưa chỉnh, giữ khi `HC_TuChinh = Có`, hoán đổi, không đặt vào Tự do, nhắc vàng ở Tuyển chọn). Lọc trên ECA/CLB qua `soat_loc_uy_quyen`.
- `bo_dung_t4m/sinh_bk1.py`: chỉ khi `fa` mới ghi thêm tệp này (README liệt kê); bộ dựng mặc định giống từng byte (đã so với bản cũ). Ghi chú FA và đặc tả §12.5 cập nhật. Không chọn D8.
- Test mới (đỏ trước): `tests/test_fa_gap11_cong_thuc_fa.py` (5).

## 2026-11-10 — GAP-8: bảng điều khiển quản trị (V§11), chỉ đọc

- `fa_sau_xep.py`: `chi_so_dashboard` (hàm thuần, 12 chỉ số theo thứ tự V§11: không có CLB, NV1, top 2, tỉ lệ bốc thăm, số em từng thua bốc thăm, đăng ký sau 3 ngày, thử thách nghiêm túc, độ lệch chấm, đi đủ 3 buổi, hài lòng, hiểu lý do, đổi huy chương; `gia_tri` None = chưa có dữ liệu, không bao giờ thay bằng 0; ba chỉ số nằm ngoài kiosk ghi nguồn `ngoai_kiosk`), `doc_du_lieu_dashboard` (chỉ SELECT; lý do và điểm danh chỉ của lần chạy gốc mới nhất mỗi buổi), `huy_chuong_mac_dinh` (D2, chỉ để đo tỉ lệ đổi; không vào khoá ưu tiên).
- `api_sau_xep.py`: `get_dashboard`, `export_dashboard` (`dashboard.xlsx` một trang: Chỉ số, Giá trị, Mục tiêu, Đạt, Nguồn; "chưa có dữ liệu"; không mã hay tên học sinh). Chỉ khi `rules.fa_daa` bật.
- Giao diện: khung `#dashboardPanel` ở thẻ Quản lý (bảng `#dbBang`, nút `#btnXuatDashboard`), khoá i18n `db_*` vi + en.
- Test mới (đỏ trước): `tests/test_fa_gap8_dashboard.py` (5), `tests/test_giao_dien_fa_gap8_dashboard.py` (2, Chromium).

## 2026-11-10 — GAP-7: gợi ý chỉ tiêu kỳ sau = NV1 kỳ này, chặn bởi giới hạn giáo viên

- `fa_daa.py`: `goi_y_chi_tieu` (hàm thuần: `goi_y_ky_sau = min(nv1, gioi_han)`, chưa khai giới hạn thì = nv1; `ghi_chu` khong_co_nv1 / khong_gioi_han / chan_boi_gioi_han), `kiem_tang_tu_goi_y` (dùng lại `kiem_chi_tang`: chỉ được tăng từ gợi ý).
- Bảng mới `fa_gioi_han_gv` (qua `DEFAULT_SCHEMA`; không đổi bảng `clubs`, hợp đồng CSV giữ nguyên).
- `api_xuat.py`: `_bang_nhu_cau_goi_y` (chỉ đọc, dùng chung), `export_goi_y_chi_tieu` (`goi_y_chi_tieu.csv`, không dữ liệu học sinh), `luu_gioi_han_gv`, `kiem_chi_tieu_ky_sau`; `export_bang_nhu_cau` thêm MỘT cột cuối `goi_y_ky_sau` (tệp xuất FA, không phải CSV đầu vào). Chỉ khi `rules.fa_daa` bật; mã lỗi mới `gioi_han_gv_sai`.
- Giao diện: nút `#btnXuatGoiY` ở khung xuất (chỉ hiện khi FA bật).
- Test mới (đỏ trước): `tests/test_fa_gap7_goi_y.py` (7); thêm 1 test Chromium vào `tests/test_giao_dien_fa_ket_qua.py`.

## 2026-11-10 — GAP-10: nhắc hạn đăng ký + danh sách chưa đăng ký cho GVCN (TH)

- Tài liệu mới `docs/he_sinh_thai/T4M_FLOW_NHAC_HAN.md`: ba lần nhắc (mở cổng, −2 ngày, −3 giờ) bằng email nhóm, nhắc riêng CLB Tuyển chọn chưa làm bài ×2, luật dưới 50 % sau 3 ngày → danh sách cho GVCN qua `T4M_FLOW_GUI_GVCN.md`, ước lượng theo giới hạn 6.000 yêu cầu/người/ngày. Nhãn TH/GĐ.
- Công cụ mới `mau_forms_thi_clb/danh_sach_chua_dang_ky.py`: `ty_le_dang_ky` (hàm thuần, cờ `DUOI_50` khi < 50 %), `doc_da_dang_ky` (cột "[student_id] …" của Forms hoặc `student_id`), ghi `chua_dang_ky_<lớp>.csv` (chỉ mã + lớp) và `tong_hop.csv`; in số email cần và cảnh báo khi vượt 6.000.
- Test mới (đỏ trước): `tests/test_fa_gap10_nhac_han.py` (4).

## 2026-11-10 — GAP-9: độ lệch giữa hai người chấm (TH)

- `mau_forms_thi_clb/phan_tich_cau_hoi.py`: `NGUONG_LECH_CHAM = 1.5`, `do_lech_cham(rows)` (hàm thuần: độ lệch tuyệt đối trung bình theo câu và theo CLB, cờ `LECH_CHAM` khi ≥ 1,5; dòng thiếu điểm người chấm 2 bị bỏ), `ghi_bao_cao(..., do_lech=None)` thêm trang "Độ lệch chấm" (các trang cũ giữ nguyên), lệnh `lech CHAM.csv --ra BAO_CAO.xlsx` (thiếu cột → báo, mã thoát 1).
- Test mới (đỏ trước): `tests/test_fa_gap9_lech_cham.py` (3).

## 2026-11-10 — GAP-6: khảo sát tuần 3 (2 câu) trên Forms

- `mau_forms_thi_clb/bieu_mau.py`: `cac_phan_tuan_3` (2 câu: còn đi sinh hoạt? muốn đổi CLB?); `mau_forms_thi_clb/tao_mau_forms.py`: `sinh_tuan_3`, cờ `--tuan-3` (dùng riêng, không ghép với cờ khác). Phần Microsoft ghi nhãn TH (chưa thử trên Microsoft thật).
- Nhập: dùng chung `nhap_phan_hoi_forms` / `doc_tep_forms_phan_hoi` (bảng `fa_phan_hoi`, `loai = tuan_3`); tổng hợp `tong_hop_phan_hoi(rows, "tuan_3")`; xuất trong `phan_hoi.xlsx`. Cùng cờ `rules.fa_phan_hoi`.
- Test mới (đỏ trước): `tests/test_fa_gap6_tuan_3.py` (4).

## 2026-11-10 — GAP-5: 3 câu phản hồi sau khi xem kết quả (kiosk + Forms)

- Cờ mới `rules.fa_phan_hoi` (mặc định TẮT, cần `fa_daa`). Bảng mới `fa_phan_hoi` (qua `DEFAULT_SCHEMA`).
- `fa_sau_xep.py`: `KHO_NHAT`, `tong_hop_phan_hoi`, `doc_tep_forms_phan_hoi` (đọc mã câu `[ma]` và mã lựa chọn `(ma)` từ tệp xuất Forms). `api_sau_xep.py`: `gui_phan_hoi`, `get_phan_hoi_tong_hop`, `nhap_phan_hoi_forms`, `export_phan_hoi` (`phan_hoi.xlsx`, không tên học sinh).
- Forms: `bieu_mau.py` thêm phần phản hồi, `tao_mau_forms.py` cờ `--phan-hoi` (`sinh_phan_hoi`), nhãn TH.
- Giao diện: khung `#phanHoiPanel` (bấm một lần mỗi câu), chữ hiển thị không xưng hô (đạt `chu_cam`). Mã lỗi mới `fa_phan_hoi_chua_bat`, `phan_hoi_gia_tri_sai`, `phan_hoi_tep_sai`.
- Nhập tệp Forms: mã ngoài miền (`MIEN_PHAN_HOI`) đọc thành rỗng, không ghi số sai.
- Test mới (đỏ trước): `tests/test_fa_gap5_phan_hoi.py` (8), `tests/test_giao_dien_fa_gap5_phan_hoi.py` (3, Chromium).

## 2026-11-10 — GAP-4: vòng 2 cho học sinh chưa có CLB mong muốn

- Cờ mới `rules.fa_vong_2` (mặc định TẮT, cần `fa_daa`).
- `fa_sau_xep.py`: `can_vong_2`, `cho_con_lai` (chỗ còn = chỉ tiêu − thành viên hiện tại − lời mời đang chờ), `chay_vong_2` (một lượt chọn theo thứ tự bốc thăm của buổi; mỗi lần chọn một dòng `round2` trong `fa_dieu_chinh`, không sửa kết quả xếp). `api_sau_xep.py`: `get_vong_2`, `chay_vong_2_api`.
- Giao diện: khung `#vong2Panel`. Mã lỗi mới `fa_vong_2_chua_bat`, `vong_2_da_chay`, `vong_2_lua_chon_sai`.
- Test mới (đỏ trước): `tests/test_fa_gap4_vong_2.py` (7), `tests/test_giao_dien_fa_gap4_vong_2.py` (2, Chromium).

## 2026-11-10 — GAP-3: khiếu nại lỗi dữ liệu trong hạn, chạy lại với seed đã khoá

- Cờ mới `rules.fa_khieu_nai` (mặc định TẮT, cần `fa_daa`) và `rules.fa_khieu_nai_so_ngay` (số nguyên 1..14, mặc định 3). Bảng mới `fa_khieu_nai`.
- `fa_sau_xep.py`: `SO_NGAY_KHIEU_NAI`, `bay_gio`, `trong_han_khieu_nai`, `anh_huong_sau_chay_lai` (liệt kê học sinh đổi chỗ và các điều chỉnh cũ cần soát lại, không bỏ âm thầm). `api_sau_xep.py`: `gui_khieu_nai`, `get_khieu_nai`, `xu_ly_khieu_nai` (chấp nhận ghi một dòng `appeal_rerun`; sửa dữ liệu rồi chạy lại toàn bộ pipeline với seed đã khoá, thêm dòng `run_history` mới), `export_khieu_nai` (`khieu_nai.csv`).
- Giao diện: khung `#khieuNaiPanel`; lỗi khi mở khung nay hiện thông báo thay vì ẩn khung (W1 N1); mã lỗi chung mới `loi_luu_sau_xep` (W1 N2) và `fa_khieu_nai_chua_bat`, `khieu_nai_da_xu_ly`, `khieu_nai_khong_hop_le`, `khieu_nai_qua_han`, `khieu_nai_trung`.
- Test mới (đỏ trước): `tests/test_fa_gap3_khieu_nai.py` (9), `tests/test_giao_dien_fa_gap3_khieu_nai.py` (4, Chromium).

## 2026-11-10 — GAP-2: mời học sinh đầu danh sách chờ vào chỗ được giải phóng

- `fa_sau_xep.py`: `moi_dang_cho`, `trang_thai_moi`, `hang_cho` (hàm thuần; dùng `fa_ly_do.waitlist_pos` — thứ tự D4 đã tính sẵn; chỉ em thua ở CLB đó và xếp nó cao hơn CLB hiện tại, không đang có lời mời, chưa từ chối), `moi_tiep` (mời khi thành viên + lời mời đang chờ < chỉ tiêu; chỉ CLB Giới hạn / Tuyển chọn).
- `api_sau_xep.py`: `get_moi_cho_trong`, `tra_loi_moi` (nhận / từ chối / hết hạn; mỗi bước một dòng `fa_dieu_chinh`; sau đó tự mời người kế tiếp). Giải phóng chỗ (GAP-1) tự gọi `moi_tiep`. Cùng cờ `rules.fa_diem_danh`.
- Giao diện: khung `#moiPanel` (nút Nhận / Từ chối / Hết hạn). Mã lỗi mới `moi_khong_con_cho`.
- Test mới (đỏ trước): `tests/test_fa_gap2_moi_cho.py` (9), thêm 1 test Chromium vào `tests/test_giao_dien_fa_gap1_theo_doi.py`.

## 2026-11-10 — GAP-1: điểm danh 3 buổi đầu, vắng 2/3 không phép thì giải phóng chỗ

- Cờ mới `rules.fa_diem_danh` (mặc định TẮT, chỉ bật được khi `fa_daa` bật: mã lỗi `fa_tinh_nang_can_fa`); không thuộc luật xếp nên không vào `run_history.luat_xep` hay dấu vân tay.
- `fa_sau_xep.py`: `can_giai_phong`, `NGUONG_VANG = 2`; `api_sau_xep.py` (mới, `SauXepMixin`): `get_diem_danh`, `luu_diem_danh` (đủ 2/3 buổi vắng không phép -> một dòng `release` trong `fa_dieu_chinh`, không sửa kết quả xếp), `export_diem_danh` (`diem_danh.xlsx`, mỗi CLB một trang, chữ an toàn cho Excel). Bảng mới `fa_diem_danh`.
- Giao diện: khung `#diemDanhPanel` ở thẻ Chi tiết (tệp mới `js/10_theo_doi.js`), ô `wzFaDiemDanh` ở bước luật của trình tạo không gian làm việc; 4 mã lỗi mới.
- Test mới (đỏ trước): `tests/test_fa_gap1_diem_danh.py` (10), `tests/test_giao_dien_fa_gap1_theo_doi.py` (3, Chromium).

## 2026-11-10 — GAP-0: nhật ký điều chỉnh sau khi xếp + hàm phát lại

- `fa_sau_xep.py` (mới): `vi_tri_hien_tai` (hàm thuần: kết quả lần chạy gốc + điều chỉnh phát lại theo `id`; dòng của lần chạy cũ hay không khớp chỗ hiện tại bị bỏ và báo `lech`), `run_goc_theo_buoi`, `doc_vi_tri`, `ghi_dieu_chinh` (cách duy nhất ghi, chỉ INSERT).
- `rbda_priority_pipeline.py` (`DEFAULT_SCHEMA`): bảng mới `fa_dieu_chinh` chỉ ghi thêm; CSDL cũ nhận bảng khi mở (`init_db`). `match_results`/`run_history` không bị sửa.
- `.claude/skills/soat-ma/scripts/kiem_nhanh.py`: `BANG_NHAT_KY` thêm `fa_dieu_chinh`.
- Test mới (đỏ trước): `tests/test_fa_gap0_dieu_chinh.py` (16 ca).

## 2026-11-10 — FA-P7/SM-3: kiem_nhanh --so-seed N > 5 chạy đủ N seed

- `.claude/skills/soat-ma/scripts/kiem_nhanh.py`: hàm mới `danh_sach_seed(n)` — n ≤ 5 lấy n seed đầu của `SEED_MAC_DINH` (không cờ: đúng 5 seed cũ); n > 5 thêm 2, 3, 4, … (bỏ số trùng) tới đủ n; tất định. `main` dùng hàm này; chữ trợ giúp ghi rõ luật. `--so-seed 20` nay in "60 ca (3 bộ × 20 seed) trùng khít" (trước đây cắt còn 15 ca).
- Test mới (đỏ trước): `tests/test_skill_soat_ma.py` — 3 test (`danh_sach_seed` mặc định / 20 seed khác nhau / `main --so-seed 20`).

## 2026-11-10 — SM-2: test giao diện chờ điều kiện thật thay cho 800 ms cố định

- `tests/test_giao_dien_fa_n2_luu_mac_dinh.py` (`test_sang_em_khac_giua_luc_luu_van_luu_huy_chuong_em_truoc`): bỏ `wait_for_timeout(800)`; chờ lời gọi bị giữ của HS1 về xong rồi dò CSDL tới khi huy chương HS1 đã lưu (tối đa 5 s). Chỉ đổi test, không đổi mã ứng dụng. Chạy 5 lần liền: 5/5 đạt (mỗi lần 2 biến thể).

## 2026-11-10 — FA-P5: cặp biên bản HTML + Excel luôn cùng tên gốc

- `api_xuat.py` (`_export_bien_ban_da_khoa`): chọn MỘT tên gốc cho cả cặp bằng `_duong_xuat(..., kem_duoi=(".xlsx",))`, đường Excel suy từ đường HTML. Thư mục đã có `bb.xlsx` -> `bb (2).html` + `bb (2).xlsx` (trước đây `bb.html` + `bb (2).xlsx`); không ghi đè tệp cũ.
- Test mới (đỏ trước): `tests/test_fa_bien_ban.py` — `test_api_html_va_xlsx_cung_ten_goc_khi_da_co_tep_xlsx`, `test_api_thu_muc_trong_thi_ten_goc_giu_nguyen`.

## 2026-11-10 — FA-P6: cảnh báo buổi thiếu lý do theo thứ tự ngày

- `api_xuat.py` (`_doc_ly_do_moi_nhat`): `tat_ca_buoi` sắp bằng `khoa_sap_buoi`, nên cảnh báo `fa_ly_do_thieu_buoi` của `export_ly_do_csv` và `thieu_buoi` (FA-P3) liệt kê `thu_2` trước `chu_nhat`.
- Test mới (đỏ trước): `tests/test_fa_n1_ly_do_mot_phan.py::test_buoi_thieu_ly_do_theo_thu_tu_ngay`.

## 2026-11-10 — FA-P4: biên bản bốc thăm liệt kê buổi theo thứ tự ngày

- `fa_bien_ban.py` (`tao_ban_ghi`): `dem_theo_buoi` sắp bằng `khoa_sap_buoi` (như FA-O1), nên `thu_2` đứng trước `chu_nhat` ở cả bản HTML lẫn Excel; mã băm và số liệu không đổi.
- Test mới (đỏ trước): `tests/test_fa_bien_ban.py::test_bien_ban_buoi_theo_thu_tu_ngay_ca_html_lan_xlsx`.

## 2026-11-10 — FA-P3: màn hình kết quả báo buổi thiếu lý do

- `api_xuat.py` (`get_ly_do_ket_qua`): khi FA bật trả thêm khoá `thieu_buoi` (buổi mà lần chạy mới nhất không dùng FA, nên không có lý do); FA tắt trả y như cũ.
- `index.html` + `js/03_ket_qua.js` (`loadMatchResults`): MỘT dòng thông báo `#lyDoThieuBuoi` trên bảng kết quả, chữ từ mã có sẵn `fa_ly_do_thieu_buoi` (không thêm câu mới); không thiếu buổi nào thì ẩn.
- Test mới (đỏ trước): `tests/test_fa_n1_ly_do_mot_phan.py` (3 test API, có test FA tắt không đổi), `tests/test_giao_dien_fa_ket_qua.py` (2 test Chromium).

## 2026-11-10 — SM-1: biên bản Excel không hỏng vì ký tự điều khiển

- `fa_bien_ban.py` (`ghi_xlsx`): mọi ô chữ đi qua `so_excel.lam_sach` (như `so_excel.Trang.o`). Tên workspace `"Kỳ\x01một"` trước đây làm `export_bien_ban_boc_tham` trả `error_exporting_csv` (IllegalCharacterError) và để lại tệp HTML; nay xuất đủ hai tệp. Chặn công thức FA-P1 giữ nguyên.
- Test mới (đỏ trước): `tests/test_fa_bien_ban.py` — `test_xlsx_bo_ky_tu_dieu_khien_ma_khong_hong`, `test_api_ten_workspace_co_ky_tu_dieu_khien_van_xuat_du_hai_tep`.

## 2026-11-10 — FA-KH: hướng dẫn mới nhất cho 7 lỗi nhỏ trước khi merge PR #14 (Truong yêu cầu)

- `LATEST_INSTRUCTION.md` (mới, gốc repo): phần 1 tiếng Việt cho người chạy (5 bước, xử lý sự cố); phần 2 tiếng Anh cho Claude (Sonnet): SM-1, FA-P3, FA-P4, FA-P6, FA-P5, SM-2, FA-P7/SM-3 theo thứ tự, mỗi mục test đỏ trước, quy tắc dừng, báo cáo `docs/phien/bao_cao_dem/<ngày>_sua_nho.md`.
- `docs/phien/claude__keen-ride-72sa7t.md`: thêm mục Plan "Pre-merge small fixes"; `docs/phien/CHAY_DEM_FA_DAA.md`: dòng trỏ sang tệp mới. Chỉ tài liệu, không đổi mã.

## 2026-11-10 — AI-LOG: nhật ký AI chỉ từ dữ liệu trong repo (Truong yêu cầu)

- `docs/nhat_ky_ai/NHAT_KY_AI.md` (mới, thay `NHAT_KY_AI_TAI_KHOAN_TRUONG.md` lấy từ lịch sử phiên): dựng CHỈ từ repo — 7 lời Truong lưu nguyên văn (kèm `FA_DAA_VISION.md`), 21 quyết định của Truong theo tiêu đề `CHANGELOG.md`, 12 luồng việc theo tệp bàn giao (phiên cha chép ô Session log, phiên con lồng bên dưới một dòng), bảng 70 phiên có dòng `Claude-Session` trong git, và phần trước lịch sử git. Không bình luận hay kết luận nghiên cứu.
- `docs/nhat_ky_ai/dung_nhat_ky_ai.py` (mới): script dựng lại tệp trên; chạy hai lần cho cùng kết quả; câu nguyên văn được kiểm có trong tệp nguồn. Nằm trong `docs/` nên không tính vào độ phủ.
- `docs/nhat_ky_ai/NHAT_KY_AI_DE_DOC.md` + `NHAT_KY_AI.docx` (Truong yêu cầu bản dễ đọc): tiếng Việt thường, bảng giải thích từ ngữ, 10 giai đoạn (mục tiêu / Truong quyết định / phiên chính / phiên phụ / kết quả), lời nguyên văn, giới hạn; Word A4 4 trang. `xuat_word.py` (mới) chuyển .md sang .docx có định dạng.
- `docs/nhat_ky_ai/NHAT_KY_AI_DAY_DU.md` (mới, Truong yêu cầu bản vừa dễ đọc vừa đủ chi tiết): mục 1–6 là bản dễ đọc, mục 7 dựng tự động xếp toàn bộ chi tiết vào 10 giai đoạn (24 quyết định, 146 mục `CHANGELOG.md`, 160 dòng phiên chính/phụ, 70 phiên có lưu mã; không sót mục nào). `NHAT_KY_AI.docx` nay dựng từ bản này: A4, 21 trang.

## 2026-11-10 — FA-CI3: CI Windows cài python-docx (PR #14, Truong chọn)

- `.github/workflows/tests.yml` job Windows và job test của `build-windows-exe.yml`: cài thêm `python-docx>=1.1,<2` (cùng ràng buộc với `requirements-dev.txt`). 9 test FA ghi tệp `.docx` (`test_fa_m2_forms_dang_ky.py`, `test_fa_m4_phan_tich.py`, `test_fa_m5_bo_dung.py`, `test_fa_n4_mot_de_khong_thi_lai.py`) chạy thật trên Windows thay vì đỏ `ModuleNotFoundError`; không test nào bị bỏ qua.

## 2026-11-10 — FA-CI2: test giao diện T3-19 hết chập chờn (CI Linux PR #14)

- `tests/test_giao_dien_t3_l3.py` `test_tai_bang_theo_clb_va_theo_ma_co_tim`: chờ bảng hiện đúng số thành viên CLB A (lấy từ `get_danh_sach_clb`) thay vì chỉ chờ `#kqBang` hiện; bảng "theo lớp" vẽ trước vẫn hiện tới khi danh sách CLB về, nên test có lúc đếm 2 dòng cũ. Tái hiện bằng độ trễ 1,5 giây cho `get_danh_sach_clb`: test cũ đỏ, test mới xanh; 5 lần liền xanh. Lỗi có sẵn từ trước PR, không do FA-DAA.

## 2026-11-10 — FA-CI1: sửa CI đỏ của PR #14 (Windows + văn phong)

- `du_lieu_test/mo_phong_fa_daa.py`, `mau_forms_thi_clb/so_sanh_suc_chua.py`: `main` chuyển stdout/stderr sang UTF-8 (`reconfigure`, như `du_lieu_test/sinh_du_lieu_diem_quyet_tam.py`); console Windows cp1252 làm hai script này ném `UnicodeEncodeError` khi in tiếng Việt. Tái hiện trên Linux bằng `PYTHONIOENCODING=cp1252` (4 đỏ trước, xanh sau).
- `tests/test_mo_phong_fa_daa.py` `test_chay_dong_lenh`: đọc đầu ra script bằng `encoding="utf-8"` (như `test_fa_nhu_cau.py`); trên Windows bảng mã mặc định cp1252 làm `stdout` thành `None`. Tái hiện bằng `LC_ALL=C PYTHONUTF8=0 PYTHONCOERCECLOCALE=0`: đỏ trước, xanh sau.
- `i18n_errors.py` (+ `i18n_loi.js` sinh lại): câu tiếng Anh của `bien_ban_chua_boc_tham` bỏ từ nội bộ "seed" (FA-9). `i18n.js`, `index.html`: nút biên bản ghi "bản in và Excel" / "printable page and Excel" thay chữ HOA "HTML" (FA-9, FA-9b). Cả hai do `tests/test_van_phong_tu_nhien.py` bắt.
- Không test nào bị bỏ qua hay tắt.

## 2026-11-10 — FA-P2: nhập tại chỗ, huy chương mặc định vẫn lưu khi người nhập sang em khác giữa lúc lưu (soát đêm 5)

- `js/04_nhap_tai_cho.js`: nút lưu nguyện vọng gọi `hcTheoNguyenVong` cả khi em vừa lưu không còn mở; `hcTheoNguyenVong` vẫn tính và gọi `submit_huy_chuong` cho đúng em đó, chỉ vẽ lại Bước 3 khi em đó còn mở; câu nhắc "đã chỉnh tay" của em đang mở không bị xoá. Trước đây em đó có nguyện vọng mà không có huy chương nào và lần chạy xếp sau không báo gì (FA-N2, đêm 4).
- Test mới: 2 ca Chromium trong `tests/test_giao_dien_fa_n2_luu_mac_dinh.py` (giữ `submit_preferences` hay `get_student_entry_state` của em trước; đỏ trước; 2 đột biến bắt được; 5 lần liền không chập chờn).

## 2026-11-10 — FA-P1: biên bản bốc thăm bản Excel không nhận công thức (soát đêm 5)

- `fa_bien_ban.py` `ghi_xlsx`: ô mà openpyxl hiểu là công thức (tên kỳ hay tên buổi mở đầu `=`, `+`, `-`, `@`) được ép về chữ, giữ nguyên văn (`data_type = "s"`, `quotePrefix`), như `so_excel.Trang.o`. Lỗi do FA-9b (đêm 5).
- Test mới: 2 test trong `tests/test_fa_bien_ban.py` (đỏ trước: có thẻ `<f>`; đột biến bỏ dòng ép kiểu bắt được).

## 2026-11-10 — FA-9b: biên bản bốc thăm bản Excel (đêm 5, Truong duyệt)

- `fa_bien_ban.py` `ghi_xlsx` (cùng bản ghi với HTML, không mã/tên học sinh); `api_xuat.py` `export_bien_ban_boc_tham` ghi thêm `.xlsx` cạnh `.html` (không ghi đè tệp cũ), trả `path_xlsx`; nút ở thẻ Kết quả báo cả hai tệp (`i18n.js`, `index.html`, `js/03_ket_qua.js`).
- Test mới: 5 test trong `tests/test_fa_bien_ban.py` (đỏ trước; 3 đột biến bắt được) + kiểm tệp .xlsx trong test Chromium của `tests/test_giao_dien_fa_ket_qua.py`.

## 2026-11-10 — FA-O1: lý do kết quả sắp theo thứ tự ngày (đêm 5)

- `api_xuat.py` `_doc_ly_do_moi_nhat`: sắp các dòng theo `khoa_sap_buoi` (cùng khoá với `COLLATE THU_TU_BUOI`), không theo chuỗi thường; `chu_nhat` đứng sau `thu_2` ở `ket_qua_ly_do.csv` và cột "Lý do". Lỗi do bản sửa FA-N1 gây ra (soát đêm 4).
- Test mới: 1 test trong `tests/test_fa_n1_ly_do_mot_phan.py` (đỏ trước khi sửa; đột biến bắt được). Vá luôn lỗ hổng FA-O2.

## 2026-11-09 — FA-10: mô phỏng so sánh chế độ cũ và FA-DAA, hành vi hai kỳ của D1 (đêm 4)

- `du_lieu_test/mo_phong_fa_daa.py` (mới, không đụng phần mềm): cùng dữ liệu sinh có hạt giống, chạy chế độ cũ (điểm thi + hai quỹ) và `chay_fa_daa`; in bốn bảng: %NV1 / %top 2 / %không CLB, % dòng theo lý do, % thua bốc thăm theo hành vi (lười / thật thà / chiến lược), và bảng hai kỳ D1 (em xếp CLB Giới hạn hot nhất lên NV1 cố ý; không bù và có bù — bù chỉ mô phỏng bằng cách xếp em lên đầu bốc thăm kỳ 2). Mỗi bảng ghi "SỐ LIỆU MÔ PHỎNG"; KHÔNG có câu nhận định. D1 chưa cài vào phần mềm.
- Test mới: `tests/test_mo_phong_fa_daa.py` (9).

## 2026-11-09 — FA-9: biên bản bốc thăm có người chứng kiến (đêm 4)

- `fa_bien_ban.py` (mới, hàm thuần): `sha256_stb`, `tao_ban_ghi`, `html_bien_ban`. `api_xuat.py` `export_bien_ban_boc_tham` → `bien_ban_boc_tham.html` (kỳ, thời điểm, dấu vân tay dữ liệu, hạt giống, SHA-256 danh sách (mã HS, số bốc thăm) đã sắp, số liệu từng buổi, thứ tự buổi lễ, dòng ký; không tên/mã học sinh; cảnh báo nếu dữ liệu đã sửa sau lần chạy). Chỉ đọc, không đổi schema/CSV. `i18n_errors.py` + `i18n_loi.js`: `bien_ban_chua_boc_tham`. Nút "Xuất biên bản bốc thăm" ở thẻ Kết quả (chỉ khi FA bật): `index.html`, `js/03_ket_qua.js`, `i18n.js`.
- Test mới: `tests/test_fa_bien_ban.py` (9) + 1 test Chromium trong `tests/test_giao_dien_fa_ket_qua.py`.

## 2026-11-09 — FA-N4: cảnh báo CLB chỉ có một đề thì không thi lại được (đêm 4)

- `mau_forms_thi_clb/chuyen_forms_sang_phan_mem.py`: em bị gắn cờ làm quá nhanh ở CLB chỉ có một đề → cảnh báo "không có đề thi lại; giữ điểm bài đầu" (thay câu hứa thi lại). `mau_forms_thi_clb/tao_mau_forms.py`: `CAI_DAT_FORMS_BIEN_THE.md` có thêm dòng nói rõ. CLB có từ hai đề: không đổi.
- Test mới: `tests/test_fa_n4_mot_de_khong_thi_lai.py` (3).

## 2026-11-09 — FA-N3: câu báo rõ khi bật FA mà tắt điểm quyết tâm (đêm 4)

- `cau_hinh_ws.py` `FaCanDiemQuyetTam(ValueError)`, `api_workspace.py` bắt riêng, `i18n_errors.py` + `i18n_loi.js`: mã `fa_can_diem_quyet_tam` (song ngữ) thay lỗi chung `ws_du_lieu_sai` ở bước luật (tạo và sửa cấu hình). Lỗi luật khác vẫn là lỗi chung.
- Test mới: `tests/test_fa_n3_loi_diem_quyet_tam.py` (5); sửa kỳ vọng `tests/test_giao_dien_fa_cai_dat.py` (câu mới) và danh sách mã mới `tests/test_ws_nhan.py`.

## 2026-11-09 — FA-N2: màn nhập tại chỗ lưu huy chương mặc định và đi theo thứ tự mới (đêm 4)

- `js/04_nhap_tai_cho.js` (`hcTheoNguyenVong`), `index.html` (`hcNhacDaChinh`), `i18n.js` (`hc_nhac_da_chinh`): sau khi lưu nguyện vọng ở workspace FA, mỗi ngày: chưa có huy chương → lưu mặc định D2; huy chương = mặc định của thứ tự cũ và thứ tự đổi → lưu mặc định mới; đã chỉnh tay → giữ nguyên + câu nhắc. Chỉ gọi `submit_huy_chuong`; không suy diễn ở máy chủ, không đổi schema.
- Test mới: `tests/test_giao_dien_fa_n2_luu_mac_dinh.py` (3, Chromium chạy thật).

## 2026-11-09 — FA-N1: lý do theo từng buổi sau khi chạy lại một phần (đêm 4)

- `api_xuat.py` `_doc_ly_do_moi_nhat`: mỗi buổi lấy lý do của lần chạy mới nhất CÓ chạy buổi đó (`run_history.buoi_da_chay`); buổi mà lần đó không phải FA thì bỏ và báo `canh_bao` (`fa_ly_do_thieu_buoi`); chỉ lỗi `fa_chua_co_ly_do` khi không buổi nào có lý do. `i18n_errors.py` + `i18n_loi.js`: mã mới.
- Test mới: `tests/test_fa_n1_ly_do_mot_phan.py` (3). FA tắt: không đổi.

## 2026-11-09 — FA-SOAT3: soát đêm 3 và mở đêm 4 (chỉ tài liệu, chưa sửa lỗi)

- `docs/phien/bao_cao_dem/2026-11-09_soat_dem3.md`: kết luận GO; FA-N1 (chạy lại một ngày làm mất lý do của ngày khác, đã tái hiện), FA-N2 (màn nhập tại chỗ không lưu huy chương mặc định, đã tái hiện), FA-N3, FA-N4.
- `docs/ke_hoach/FA_DAA_KE_HOACH.md` §7: spec đêm 4 (FA-N1..N4, FA-9, FA-10). `docs/phien/CHAY_DEM_FA_DAA.md`: giao thức đêm 4. `docs/phien/claude__keen-ride-72sa7t.md`: Plan đêm 4.

## 2026-11-09 — FA-UI-5: mục hướng dẫn sử dụng "Xếp theo loại CLB và huy chương" (đêm 3, chỉ tài liệu)

- `HUONG_DAN_SU_DUNG.md` §15 (mới) + mục lục: bật ở bước luật (cần điểm quyết tâm), bốn cột mới của Sổ nhập và trang Giữ chỗ, bước huy chương, cột Lý do và `ket_qua_ly_do.csv`, `bang_nhu_cau.csv`.
- Test mới (trong tệp cũ): `tests/test_fa_m6_tai_lieu.py` `test_fa_ui_5_huong_dan_su_dung_co_muc_xep_theo_loai_clb`.

## 2026-11-09 — FA-UI-4: câu lý do ở thẻ kết quả và hai nút xuất (đêm 3)

- `api_xuat.py`: `get_ly_do_ket_qua` (mới: câu giải thích của lần chạy mới nhất theo học sinh và buổi; FA tắt thì `fa_bat` false); `_doc_ly_do_moi_nhat` và `_cau_cua_dong` dùng chung với `_export_ly_do_da_khoa` (cùng kết quả như trước).
- `index.html`, `js/03_ket_qua.js` (`veCotLyDo`): cột "Lý do" và nút `#btnXuatLyDo` (`export_ly_do_csv`), `#btnXuatNhuCau` (`export_bang_nhu_cau`) chỉ khi FA bật; tắt thì không cột, nút ẩn. `i18n.js`: chữ vi + en.
- Test mới: `tests/test_giao_dien_fa_ket_qua.py` (3 ca Chromium). `docs/ke_hoach/CLAUDE_CHI_TIET.md`: 221 tệp test.

## 2026-11-09 — FA-UI-3: bước "Huy chương" ở màn nhập tại chỗ (đêm 3)

- `api_quan_ly.py`: `get_student_entry_state` thêm khoá `huy_chuong` khi FA bật (`_trang_thai_huy_chuong`: huy chương đã lưu, loại và buổi của từng CLB trong nguyện vọng, khoá). Tắt: phản hồi như cũ.
- `index.html`, `js/04_nhap_tai_cho.js` (`renderHuyChuongStep`, `hcDoi`, `hcCapNhatNhac`, `hcThuThap`): FA bật thì bước 3 là ba ô vàng / bạc / đồng mỗi ngày thay cho điểm quyết tâm; điền sẵn theo thứ tự nguyện vọng, bỏ CLB Tự do (D2, chỉ ở lớp đăng ký); chọn CLB đang có huy chương khác thì đổi chỗ (đủ 6 cách đặt); câu nhắc V§6.1 khi vàng ở CLB Tuyển chọn; lưu qua `submit_huy_chuong`, lỗi server hiện ra. `i18n.js`: chữ vi + en.
- Test mới: `tests/test_giao_dien_fa_huy_chuong.py` (6 ca Chromium). `docs/ke_hoach/CLAUDE_CHI_TIET.md`: 220 tệp test.

## 2026-11-09 — FA-UI-2: cột FA trong bảng CLB ở thẻ Quản lý (đêm 3)

- `api_quan_ly.py` (`list_clubs_admin`): khi FA bật, mỗi CLB thêm `loai`, `diem_san`, `so_toi_thieu`, `suc_chua_phong`, `n_giu_cho`; tắt thì phản hồi như cũ.
- `js/05_quan_ly.js` (`veCotFaBangClb`, `oFaClb`): năm cột Loại, Điểm sàn, Tối thiểu, Sức chứa phòng, Giữ chỗ chỉ khi có dữ liệu FA; tắt thì không thêm phần tử nào. `i18n.js`: `th_fa_*`, `fa_loai_*` (vi + en).
- Test mới: `tests/test_giao_dien_fa_quan_ly.py` (3 ca Chromium). `docs/ke_hoach/CLAUDE_CHI_TIET.md`: 219 tệp test.

## 2026-11-09 — FA-UI-1: công tắc "Xếp theo loại CLB và huy chương" khi tạo không gian làm việc (đêm 3)

- `js/075_workspace.js`: bước luật có ô `#wzFaDaa` (tắt sẵn, lấy theo mẫu), hàng xem lại `#rvFaDaa`; chỉ gửi `rules.fa_daa: true` khi bật (tắt: cấu hình gửi đi như cũ); bật mà tắt điểm quyết tâm thì backend từ chối bằng lỗi sẵn có `ws_du_lieu_sai`, hiện trên màn hình. `wsApDungCauHinh` đặt `FA_BAT` (khai báo ở `js/05_quan_ly.js`) cho các màn FA sau.
- `i18n.js`: `ws_r_fa_daa`, `ws_r_fa_daa_ngan`, `ws_r_fa_daa_ghi_chu` (vi + en). `docs/ke_hoach/CLAUDE_CHI_TIET.md`: 218 tệp test.
- Test mới: `tests/test_giao_dien_fa_cai_dat.py` (5 ca Chromium, đều chạy thật).

## 2026-11-09 — FA-S10: sửa dòng đường B trong bảng D8 (đêm 3, chỉ tài liệu)

- `docs/ke_hoach/FA_DAA_KE_HOACH.md` §4: đường B ghi "huy chương theo thứ tự + câu vàng và câu đổi bạc/đồng (đủ 6 cách đặt)" thay cho "không đổi được". Không đổi mã.

## 2026-11-09 — FA-S11: ghép email với mã học sinh cho list KetQua (đêm 3, TH)

- `mau_forms_thi_clb/chuyen_forms_sang_phan_mem.py` (`chuyen_fa_daa`): ghi thêm `EMAIL_MA_HS.csv` (Email, student_id; dữ liệu cá nhân, chỉ trên máy IT).
- `mau_forms_thi_clb/ghep_ket_qua_email.py` (mới): `ket_qua_ly_do.csv` + `EMAIL_MA_HS.csv` -> `KETQUA_NHAP_LIST.csv` với các cột list `KetQua`; em thiếu email: cảnh báo, dòng vẫn ghi, Email rỗng.
- `docs/he_sinh_thai/FA_SAU_XEP.md` §2: cách ghép mới, cột `Email` "Lấy từ". `docs/ke_hoach/CLAUDE_CHI_TIET.md`: 217 tệp test.
- Test mới: `tests/test_fa_s11_ghep_email.py` (4 ca).

## 2026-11-09 — FA-S6: bộ sinh biểu mẫu đăng ký đọc Loại CLB từ Sổ nhập CLB (đêm 3, TH)

- `mau_forms_thi_clb/tao_mau_forms.py`: `--fa-daa --so-nhap-clb <Sổ nhập CLB của FA-M1>` đọc Loại bằng `chuyen_forms_sang_phan_mem.doc_clb_fa` (`de_theo_so_nhap_clb`); CLB Tự do không có trong câu vàng; hướng dẫn ghi Loại lấy từ sổ. `--so-nhap-clb` chỉ dùng cùng `--fa-daa`. Không có cờ: tệp sinh ra giống hệt từng byte (đã so `diff -r` trước/sau).
- Test mới (trong tệp cũ): `tests/test_fa_m2_forms_dang_ky.py` `test_fa_s6_so_nhap_clb_bo_clb_tu_do_khoi_cau_vang`, `test_fa_s6_so_nhap_clb_chi_dung_cung_fa_daa`.

## 2026-11-09 — FA-S4: báo khi không đọc được giờ làm bài (đêm 3, TH)

- `mau_forms_thi_clb/chuyen_forms_sang_phan_mem.py` (`_thoi_gian_lam_bai`): nhận ô `datetime` và chữ ISO; trả thêm số phiếu không đọc được (không đoán thứ tự ngày/tháng). `chuyen_fa_daa` thêm MỘT cảnh báo mỗi tệp kèm số phiếu đó.
- Test mới (trong tệp cũ): `tests/test_fa_m4_phan_tich.py` `test_fa_s4_thoi_gian_iso_va_datetime_doc_duoc_dang_khac_dem_loi`, `test_fa_s4_mot_canh_bao_moi_tep_kem_so_phieu`.

## 2026-11-09 — FA-S2: bỏ câu theo từng đề (đêm 3, TH)

- `mau_forms_thi_clb/chuyen_forms_sang_phan_mem.py`: `bo_cau` khoá `(CLB, đề, số câu)`; CLI `--bo-cau CLB-DE-SO` (ví dụ `C3-B-4`, hàm `_doc_bo_cau`); dạng cũ `CLB-SO` chỉ nhận khi CLB có một đề, nếu không là lỗi nêu các đề (`_chuan_bo_cau`). Bỏ câu 4 đề B không đổi điểm đề A.
- `mau_forms_thi_clb/tao_mau_forms.py`: dòng hướng dẫn `--bo-cau` trong `CAI_DAT_FORMS_BIEN_THE.md` (chỉ chế độ `--bien-the`).
- `tests/test_fa_m4_phan_tich.py`: 3 ca mới `test_fa_s2_*`; ca cũ `test_bo_cau_cham_lai_cho_moi_hoc_sinh` dùng dạng mới (CLB có hai đề).

## 2026-11-09 — FA-S5: cảnh báo khi em làm sai đề được giao (đêm 3, TH)

- `mau_forms_thi_clb/chuyen_forms_sang_phan_mem.py` (`chuyen_fa_daa`, khi có `--bien-the-tep`): bài làm đề khác đề giao (`chon_bien_the`, hoặc `chon_bien_the_thi_lai` với bài thi lại hợp lệ) -> một cảnh báo nêu email, CLB, đề đã làm và đề giao; vẫn giữ điểm.
- Test mới (trong tệp cũ): `tests/test_fa_m4_phan_tich.py` `test_fa_s5_lam_sai_de_duoc_giao_thi_canh_bao_giu_diem`; thêm một dòng kiểm vào ca thi lại FA-S1.

## 2026-11-09 — FA-S1: bài thi lại chỉ tính khi lần đầu bị gắn cờ và đúng đề thi lại (đêm 3, TH)

- `mau_forms_thi_clb/chuyen_forms_sang_phan_mem.py`: `--fa-daa` giữ mọi bài của một CLB rồi `_tach_lan_dau` chọn "bài lần đầu" theo đề giao (`chon_bien_the`), không theo thứ tự tệp; trung vị D9 chỉ trên bài lần đầu; bài lần hai thay bài lần đầu CHỈ khi lần đầu bị cờ quá nhanh và bài lần hai là đề `chon_bien_the_thi_lai`; mọi bài lần hai khác: không tính + cảnh báo. Chế độ mặc định (không `--fa-daa`) giữ "giữ bài đầu", đường mã không đổi.
- Test mới (trong tệp cũ): `tests/test_fa_m4_phan_tich.py` 3 ca `test_fa_s1_*` (thi lại hợp lệ, lần hai không cờ bị bỏ, đảo thứ tự tệp cho cùng kết quả).

## 2026-11-09 — FA-S3: cân bằng đề không dịch điểm khi một phía có ít bài (đêm 3, TH)

- `mau_forms_thi_clb/phan_tich_cau_hoi.py` (`so_sanh_bien_the`): `N_NHO` (chỉ báo, không dịch) khi đề này HOẶC phần còn lại có ít hơn `N_TOI_THIEU` bài.
- `tests/test_fa_m4_phan_tich.py`: ca mới `test_fa_s3_mot_phia_nho_thi_khong_dich_ca_hai_de`; ca cũ `test_d11_de_it_hon_5_em_chi_bao_khong_bao_gio_chinh` đổi kỳ vọng của đề A sang `N_NHO` (đúng theo spec §6.2).

## 2026-11-09 — FA-S7, FA-S9: xuất lý do chỉ của lần chạy mới nhất; test rollback bảng FA (đêm 3)

- `api_xuat.py` (`_export_ly_do_da_khoa`): lấy lần chạy mới nhất trong `run_history`; lần đó không có lý do FA thì trả `fa_chua_co_ly_do` (không xuất lý do của lần FA cũ hơn).
- FA-S9 (chỉ test): lỗi ném sau lần ghi FA cuối -> `fa_nhom`, `fa_ly_do`, `match_results`, `run_history` giữ nguyên.
- Test mới (trong tệp cũ): `tests/test_fa_ly_do.py` `test_fa_s7_xuat_ly_do_chi_lay_lan_chay_moi_nhat`, `test_fa_s9_chay_hong_sau_khi_ghi_fa_rollback_ca_hai_bang`.

## 2026-11-09 — FA-S8: nhập CSV CLB khi FA tắt giữ nguyên dòng (đêm 3)

- `api_nhap.py` (`import_clubs_csv`): FA tắt thì không đọc cột FA nữa (ô loại sai không còn làm bỏ dòng); dòng vẫn được tạo, một cảnh báo `fa_cot_bo_qua`. FA bật: như cũ.
- Test mới (trong tệp cũ): `tests/test_fa_du_lieu.py` `test_fa_s8_csv_fa_tat_bo_cot_fa_giu_dong`, `test_fa_s8_csv_fa_bat_giu_hanh_vi_cu`.

## 2026-11-09 — FA-SOAT2: soát đêm 2 và mở đêm 3 (chỉ tài liệu, chưa sửa lỗi)

- `docs/phien/bao_cao_dem/2026-11-09_soat_dem2.md`: kết luận GO; danh sách sửa FA-S1..FA-S11 (6 lỗi mới của bộ chuyển đổi / bộ sinh, 4 phát hiện còn mở của soát đêm 1, 1 chỗ hở email ↔ mã học sinh). Theo yêu cầu của Truong: chưa sửa.
- `docs/ke_hoach/FA_DAA_KE_HOACH.md` §6: spec đêm 3 (sửa lỗi rồi FA-UI-1..5). `docs/phien/CHAY_DEM_FA_DAA.md`: giao thức đêm 3. `docs/phien/claude__keen-ride-72sa7t.md`: Plan đêm 3.

## 2026-11-09 — FA-M6: Tài liệu sau khi xếp (kết quả, phản hồi, khiếu nại, nhắc hạn, điểm danh) (đêm 2, TH = chưa thử trên Microsoft thật)

- `docs/he_sinh_thai/FA_SAU_XEP.md` (mới, chỉ tài liệu): `ket_qua_ly_do.csv` -> list `KetQua` (cách C; IT ghép email), màn kết quả và ba nút phản hồi -> list `PhanHoi`, Forms khiếu nại (3 ngày, chỉ lỗi dữ liệu, chạy lại cùng seed) và khảo sát tuần 3, flow nhắc (mở cổng, -2 ngày, -3 giờ, NOT_ATTEMPTED hai lần, dưới 50 % sau 3 ngày -> GVCN), phép tính hạn mức 6.000 (mỗi em một thư chạm hạn mức; gửi lô Bcc 50 người ≈ 225 yêu cầu), list `DiemDanh` với cột tính `GiaiPhong`, xuất danh sách chờ; bảng kiểm K1..K14 (TH). Không nói đường nào nên chọn (D8 mở).
- Test mới: `tests/test_fa_m6_tai_lieu.py` (6 ca: cột CSV khớp mã xuất `api_xuat.py`, đủ tên list/biểu mẫu/flow, phép tính, nhãn TH, không dữ liệu thật). Không đổi mã.

## 2026-11-09 — FA-M5: Đặc tả Power Apps v2 (đường A) và cột list FA-DAA (đêm 2, TH = chưa thử trên Microsoft thật)

- `T4M_DAC_TA_SUA_APP.md` §12 (mới): màn đăng ký v2 (xáo `Shuffle()`, ▲▼, tự lưu `Patch` DRAFT, tối thiểu 3, cảnh báo thiếu CLB Tự do, nhãn thẻ, Nộp SUBMITTED, ước tính số yêu cầu so với 6.000) và widget huy chương (mặc định theo thứ tự, tự cập nhật khi chưa chỉnh tay, hoán đổi, vàng vào Tuyển chọn có nhắc); yêu cầu R39 đến R54, tất cả TH; không nói đường nào nên chọn (D8 mở).
- `bo_dung_t4m`: `cot_lists.ECA_FA` / `TAT_CA_FA` (`WP1..WP7` = huy chương, `HC_TuChinh`, `TrangThai` DRAFT/SUBMITTED/Đã khóa, không `THIk`); `site_script`, `mau_csv`, `sinh_bk1`, `tao_bo_dung_t4m.py --fa-daa` (+ `00_FA_DAA_GHI_CHU.md`). Không cờ: bộ dựng cho ra đúng như trước (`diff -r` giống hệt).
- `tests/test_t4m_bo_dung_bk34.py`: test "nhắc mọi R1 đến R38" chỉ đếm R1..R38 (R39 trở đi thuộc bộ FA).
- Test mới: `tests/test_fa_m5_bo_dung.py` (10 ca). Công thức Power Fx `02_app/` chưa viết lại cho màn FA.

## 2026-11-09 — FA-M4: Đề biến thể, phân tích câu hỏi và cân bằng điểm giữa các đề (đêm 2, TH = chưa thử trên Microsoft thật)

- `mau_forms_thi_clb/phan_tich_cau_hoi.py`: `chon_bien_the` (crc32(email) % n), `kiem_bien_the`, `phan_tich_cau` (V§7.5: % đúng, độ phân biệt 1/3 trên - 1/3 dưới, cờ PHAN_BIET_AM / QUA_DE / QUA_KHO), `so_sanh_bien_the` (D11: ngưỡng z·√(s²/n+s²/n), z = 1,96 hoặc 2,39; n < 5 chỉ báo; vượt ngưỡng thì dịch về trung bình chung; làm tròn nửa lên, kẹp 0-10), lệnh `chia` (Email -> đề giao, đề thi lại).
- `tao_mau_forms.py --bien-the`: mỗi CLB có `de_thi_bien_the` (đề B, C trong de_thi.json) sinh một biểu mẫu cho từng đề + `CAI_DAT_FORMS_BIEN_THE.md` (time limit BẬT, xáo câu và lựa chọn BẬT). Lệch so với bảng việc: phần hướng dẫn nằm ở tệp riêng này, không chèn vào `CAI_DAT_FORMS_CHI_THI.md`, để chế độ `--chi-thi` vẫn giống hệt từng byte khi không có cờ.
- `chuyen_forms_sang_phan_mem.py --fa-daa`: `--bien-the-tep`, `--ap-dung-dieu-chinh`, `--giu-diem-goc`, `--bo-cau`; có chênh lệch ngoài ngưỡng thì ghi `DIEU_CHINH_BAN_DE.xlsx` rồi dừng (mã thoát 3) tới khi admin chọn một cờ; luôn ghi `PHAN_TICH_CAU_HOI.xlsx`.
- Không cờ: `--chi-thi`, `--moi-clb` (sinh tệp) và chế độ mặc định của bộ chuyển đổi cho ra đúng như trước (so bằng `diff -r` và so nội dung ô).
- Test mới: `tests/test_fa_m4_phan_tich.py` (24 ca).

## 2026-11-09 — FA-M3: Bộ chuyển đổi chế độ FA-DAA (đường A và đường B) (đêm 2, TH = chưa thử trên Microsoft thật)

- `chuyen_forms_sang_phan_mem.py --fa-daa --so-nhap-clb SO_NHAP_CLB.xlsx (--dang-ky FORMS... | --lists LIST.csv) [bài thi...]`: Loại CLB, chỉ tiêu, điểm sàn, giữ chỗ lấy từ Sổ nhập CLB của FA-M1; đường B đọc biểu mẫu FA-M2 và nối `dat_huy_chuong_duong_b` (không đổi hành vi, 19 test cũ xanh); đường A (`doc_lists(fa=True)`) bỏ dòng DRAFT (trừ `--nhan-ban-nhap`), lấy lần lưu cuối, điền huy chương mặc định khi ô trống và HC_TuChinh không đặt; bỏ nguyện vọng trùng và báo; điểm thi quy về nguyên 0-10 (D7, tính bằng phân số); em xếp CLB Tuyển chọn mà chưa thi -> cảnh báo NOT_ATTEMPTED; làm bài dưới 1/3 trung vị -> cờ (D9, chỉ báo); soát huy chương bằng `fa_daa.kiem_ho_so_huy_chuong`; không soát hai quỹ 100 điểm cũ.
- Không cờ: `doc_lists`, `phan_tich_chi_thi`, `ghi_tep_phan_mem` giữ hành vi cũ (nội dung ô SO_NHAP_CLB.xlsx và BANG_DIEM.xlsx của một lần chạy mặc định giống hệt trước thay đổi).
- Test mới: `tests/test_fa_m3_chuyen.py` (25 ca). Chưa thử trên Forms/Lists thật (TH).

## 2026-11-09 — FA-M2: Biểu mẫu đăng ký đường B (--fa-daa) (đêm 2, TH = chưa thử trên Microsoft thật)

- `bieu_mau.cac_phan_fa`, `tao_mau_forms.py --fa-daa`: mỗi ngày một biểu mẫu đăng ký (không câu Ranking; `[<buổi>-nv1..3]` bắt buộc, `[<buổi>-vang]` và `[<buổi>-doi]` tuỳ chọn, có đáp án \"giữ mặc định\" vì Forms không bỏ chọn được), `NHAP_FORMS_DANG_KY_<buổi>.docx` và `CAI_DAT_FORMS_DANG_KY.md` (một dòng mô tả V§5.1, cài đặt, giới hạn đường B). Không nói đường nào được khuyên dùng (D8 còn mở).
- Không cờ: `--chi-thi` và `--moi-clb` sinh ra tệp giống hệt từng byte so với trước thay đổi (so bằng `diff -r`). `ghi_docx_chi_thi` thêm hai tham số tuỳ chọn.
- Test mới: `tests/test_fa_m2_forms_dang_ky.py` (10 ca).

## 2026-11-09 — FA-M1: Phiếu thiết lập CLB trên Forms và bộ chuyển đổi (đêm 2, TH = chưa thử trên Microsoft thật)

- `mau_forms_thi_clb/chuyen_phieu_clb.py`: Excel xuất từ Phiếu thiết lập CLB -> `SO_NHAP_CLB.xlsx` (cột Loại, Điểm sàn, Tối thiểu, Sức chứa phòng, sheet Giữ chỗ) + `BAO_CAO_PHIEU_CLB.md`; phân loại V§4.1, nộp nhiều lần lấy phiếu cuối, CLB chưa nộp phiếu -> Giới hạn với chỉ tiêu kỳ trước (`--ky-truoc`), kiểm trước bằng `fa_daa.kiem_truoc_fa`.
- `PHIEU_THIET_LAP_CLB.md`: hướng dẫn dựng Forms bằng tay (Forms không có API tạo biểu mẫu).
- Test mới: `tests/test_fa_m1_phieu_clb.py` (17 ca). Không đổi mã kiosk, lược đồ hay CSV.

## 2026-11-09 — FA-SOAT: Opus soát đêm 1 (mục cha A13)

- `tests/test_van_phong_tu_nhien.py`: thêm `DAA` vào `VIET_TAT` (tên chế độ FA-DAA là chữ viết tắt, như `DA`, `RB`). Bốn thông báo lỗi mới của đêm 1 (`fa_cot_bo_qua`, `fa_giu_cho_bo_qua`, `fa_chua_bat`, `fa_chua_co_ly_do`) làm test này đỏ; đêm 1 không chạy lại nó sau khi thêm mã lỗi.
- Báo cáo soát: `docs/phien/bao_cao_dem/2026-11-09_soat_dem1.md`. Không có test mới.

## 2026-11-09 — FA-4 đến FA-8: chạy FA-DAA, đóng CLB thiếu người, lý do, bảng nhu cầu, tính chất V§13 (mục cha A13, A5, A6, C3, Z6)

(Bốn mục dùng chung `fa_daa.py`, `api.py`, `i18n_errors.py` nên đi cùng một commit.)

- **FA-4** `fa_daa.chay_fa_daa`: CLB Tự do không giới hạn trong bộ nhớ; lọc Tuyển chọn theo điểm sàn (`NOT_ATTEMPTED` / `BELOW_PASS`); bỏ điểm thi ở CLB Giới hạn; giữ chỗ bằng suất dự trữ mềm; phương án dự phòng (CLB Tự do ít người nhất, theo thứ tự STB của buổi); chia nhóm phòng (`fa_nhom`, chỉ thêm). Lõi `run_rbda_nhieu_buoi` không đổi; `api.py` gọi lớp bọc khi FA bật và chạy hai chốt (sanity, ổn định) trên đầu vào đã chuẩn bị, không ghi danh sách tăng cường vào `preferences`.
- **FA-5** đóng CLB thiếu người: mỗi vòng một CLB (thiếu nhiều nhất trước; hoà: ít người hơn, rồi mã), chạy lại cùng STB; `dong_cua`, `CLUB_CLOSED`, cảnh báo `fa_clb_dong_thieu_nguoi` (nói rõ là xấp xỉ).
- **FA-6** `ly_do_ket_qua` (RESERVED / SCORE / MEDAL / LOTTERY / BELOW_PASS / NOT_ATTEMPTED / CLUB_CLOSED, điểm chuẩn, danh sách chờ theo D4, lỗi ổn định thì ném ValueError); bảng `fa_ly_do` (chỉ thêm); `fa_ly_do.py` (mẫu câu V§9.1, không có mã học sinh khác, không hứa ưu tiên bù); `export_ly_do_csv` → `ket_qua_ly_do.csv`.
- **FA-7** `bang_nhu_cau`, `export_bang_nhu_cau` (không có mã hay tên học sinh), `kiem_chi_tang` và `mau_forms_thi_clb/so_sanh_suc_chua.py` (từ chối giảm chỉ tiêu và đổi loại).
- **FA-8** `tests/test_fa_tinh_chat.py`: 200 bộ nhỏ ngẫu nhiên cho V§13.1-13.9, 13.11 (13.12 bỏ qua có lý do: D1 hoãn).
- Tệp mới: `fa_ly_do.py`, `mau_forms_thi_clb/so_sanh_suc_chua.py`. Bảng mới `fa_nhom`, `fa_ly_do` (CREATE TABLE IF NOT EXISTS, không đổi bảng cũ). Test mới: `tests/test_fa_chay.py`, `test_fa_toi_thieu.py`, `test_fa_ly_do.py`, `test_fa_nhu_cau.py`, `test_fa_tinh_chat.py`. `docs/ke_hoach/CLAUDE_CHI_TIET.md`: 210 tệp test, hàng mới cho `fa_daa.py` / `fa_ly_do.py`.

## 2026-11-09 — FA-3: huy chương một quỹ (mục cha A13)

- `fa_daa.py`: `kiem_ho_so_huy_chuong` (giá trị 60 / 30 / 10 đúng kiểu số nguyên, mỗi giá trị một lần mỗi buổi, mỗi CLB một huy chương, CLB trong nguyện vọng và không phải Tự do; ít hơn 3 huy chương hợp lệ), `diem_huy_chuong_hieu_luc` (một quỹ, bỏ qua `tier`, không đọc thứ hạng nguyện vọng).
- `api_quan_ly.py`: `submit_huy_chuong(student_id, huy_chuong)` (kiểm ở server, thay toàn bộ huy chương cũ của em, ghi `wharton_bids` + `wharton_nhat_ky`, tôn trọng khoá điểm). `api.py`: khi FA bật, hồ sơ huy chương được kiểm thay hồ sơ 100 điểm (chặn chạy, báo cáo sức khoẻ) và huy chương làm `diem_wharton` của lần chạy.
- `i18n_errors.py` (+ `i18n_loi.js`): 5 mã mới. `tests/test_fa_huy_chuong.py` (mới, 20 ca); `tests/test_ws_nhan.py`; `docs/ke_hoach/CLAUDE_CHI_TIET.md`: 205 tệp test.

## 2026-11-09 — FA-2: kiểm trước khi chạy FA-DAA (mục cha A5)

- `fa_daa.py`: `kiem_truoc_fa` (mỗi buổi có CLB Tự do; mọi CLB có loại; Giới hạn / Tuyển chọn có chỉ tiêu; Tuyển chọn có điểm sàn; giữ chỗ không vượt chỉ tiêu; giữ chỗ cho học sinh lạ / em không xếp CLB đó chỉ là cảnh báo và không được tính), `giu_cho_hop_le`, `chi_loi_chan`, `doc_du_lieu_fa`, `kiem_fa_tu_csdl`.
- `api.py`: bước kiểm dữ liệu của `_run_pipeline_da_khoa` và `get_data_health_report` gọi kiểm FA khi `fa_daa` bật (lỗi chặn dừng trước khi bốc hay khoá số, không ghi gì); hồ sơ 100 điểm của Wharton không áp khi FA bật.
- `so_nhap.py`: kiểu CLB và `kiem_thuoc_tinh` chuyển vào đây (skill đóng gói của so_nhap chạy một mình); `fa_daa.py` nhập lại.
- `i18n_errors.py` (+ `i18n_loi.js`): 7 mã `fa_*` mới. `tests/test_fa_kiem_truoc.py` (mới, 15 ca); `tests/test_ws_nhan.py`: thêm mã vào danh sách mã mới; `docs/ke_hoach/CLAUDE_CHI_TIET.md`: 204 tệp test.

## 2026-11-09 — FA-1: mô hình dữ liệu FA-DAA (mục cha A13)

- Luật `rules.fa_daa` (mặc định TẮT; bật cần `wharton`): `cau_hinh_ws.py`, `rbda_priority_pipeline.py` (`dung_fa_daa`, khoá bỏ khỏi `run_history.luat_xep` và dấu vân tay khi tắt; khi bật, dấu vân tay gồm kiểu CLB + giữ chỗ).
- `clubs` thêm bốn cột `loai`, `diem_san`, `so_toi_thieu`, `suc_chua_phong` (`di_tru_schema` idempotent, sao lưu trước); bảng mới `giu_cho(club_id, student_id)`; xoá CLB / học sinh / dữ liệu dọn cả `giu_cho`.
- Sổ nhập: cột CLB tuỳ chọn Loại / Điểm sàn / Tối thiểu / Sức chứa phòng và sheet tuỳ chọn "Giữ chỗ" (đọc, ghi, nạp); CSV CLB nhận bốn cột cùng tên khoá. Không có cột thì giống từng byte như cũ; FA tắt thì bỏ qua kèm cảnh báo `fa_cot_bo_qua` / `fa_giu_cho_bo_qua`. Mã lỗi mới trong `i18n_errors.py` (đã chạy `tao_i18n_js.py`).
- Module mới `fa_daa.py` (kiểu CLB, `kiem_thuoc_tinh`, ghi thuộc tính, `thay_giu_cho`).
- `tests/test_fa_du_lieu.py` (mới, viết trước); `tests/test_rang_buoc_csdl.py`: hàm trợ giúp `_ha_cap` chọn đúng cột của lược đồ cũ (bảng `clubs` nay có thêm cột). `docs/ke_hoach/CLAUDE_CHI_TIET.md`: 203 tệp test.

## 2026-11-08 — FA-KH: báo cáo đêm tự đẩy lên GitHub

- `docs/phien/CHAY_DEM_FA_DAA.md` mục E: phiên chạy đêm ghi `docs/phien/bao_cao_dem/<ngày>.md` (tiếng Việt, dễ hiểu), commit, push, kiểm push đã tới GitHub, in link. Không đổi mã.

## 2026-11-08 — FA-M3 (một phần, Truong duyệt): đặt huy chương trên đường B, đủ 6 cách đặt

- `mau_forms_thi_clb/chuyen_forms_sang_phan_mem.py`: hàm mới `dat_huy_chuong_duong_b` (mặc định theo thứ tự nguyện vọng, câu tuỳ chọn đặt vàng, câu tuỳ chọn đổi bạc/đồng; giá trị không dùng được thì giữ mặc định và báo). Chưa nối vào luồng chuyển (việc của FA-M3, đêm 2); đầu ra hiện có không đổi.
- `tests/test_fa_m3_huy_chuong_b.py` (19 ca, viết trước, đỏ rồi xanh; đột biến tắt bước đổi bạc/đồng làm 8 ca đỏ).
- `CLAUDE.md`: ghi chú ngoại lệ bất biến 2 nay đạt trọn điều kiện "mọi học sinh đổi được". `docs/ke_hoach/FA_DAA_KE_HOACH.md` D12, FA-M2, FA-M3; `docs/ke_hoach/CLAUDE_CHI_TIET.md` 202 tệp test.

## 2026-11-08 — FA-KH (quyết định của Truong): ngoại lệ bất biến 2 cho huy chương mặc định, D11 không chặn

- `CLAUDE.md`: ghi ngoại lệ bất biến 2 (huy chương mặc định theo thứ tự nguyện vọng, chỉ ở tầng đăng ký và chỉ khi học sinh đổi được; lý do: tín hiệu riêng kiểu CADA giữ khai thật thứ tự).
- `docs/ke_hoach/FA_DAA_KE_HOACH.md`: D2 (ngoại lệ), D11 (ngưỡng theo cỡ mẫu, tự điều chỉnh theo chênh lệch trung bình, admin xác nhận, không chặn), D12 (đường B thêm câu tuỳ chọn đặt huy chương vàng), FA-UI, FA-M2, FA-M3, FA-M4.
- `docs/phien/claude__keen-ride-72sa7t.md`: quyết định mới. Không đổi mã; D1 vẫn hoãn.

## 2026-11-08 — FA-KH (sửa sau soát hội đồng): D1, D3, D4, D5, D9, D11, D12, FA-9

- `docs/ke_hoach/FA_DAA_KE_HOACH.md`: D1 sửa lý do (không phá ổn định; vấn đề là động cơ giữa các kỳ, cần mô phỏng trước kỳ 2); D3 đóng CLB thiếu nhiều nhất trước; D4 danh sách chờ Tuyển chọn điểm → huy chương → bốc thăm, Giới hạn huy chương → bốc thăm, chỉ em xếp CLB đó cao hơn; D5 không làm hạt giống công khai, FA-9 thành biên bản bốc thăm có giáo viên chứng kiến; D9 bật giới hạn thời gian Forms, cờ < 1/3 trung vị; D11 so điểm trung bình giữa các bản đề; D12 đường B không dùng câu Ranking, 3 câu chọn NV1–3, huy chương gán theo thứ tự.
- `docs/phien/claude__keen-ride-72sa7t.md`, `docs/phien/CHAY_DEM_FA_DAA.md`: cập nhật theo các quyết định trên. Không đổi mã.

## 2026-11-08 — FA-KH: kế hoạch triển khai FA-DAA và tệp chạy đêm (chỉ tài liệu)

- `docs/ke_hoach/FA_DAA_VISION.md`: vision của Truong (chép nguyên văn).
- `docs/ke_hoach/FA_DAA_KE_HOACH.md`: kế hoạch theo mục FA-0..FA-10, FA-UI, FA-M1..M6; mục cha A13, A5, A6, C3, Z6, A2, T4M-NC; quyết định D1..D10 (D1 ưu tiên bù CHẶN vì bất biến 2).
- `docs/phien/CHAY_DEM_FA_DAA.md`: tệp duy nhất cho phiên chạy đêm; `docs/phien/claude__keen-ride-72sa7t.md`: bàn giao nhánh.
- Không đổi mã, schema, hợp đồng CSV; không test mới.

## 2026-11-06 — T4M-NC: sửa CI đỏ của PR #13 (3 nguyên nhân do nhánh)

- `tests/test_a13_12_tai_lieu.py::test_ban_do_ma_so_tep_test_la_so_that`: `docs/ke_hoach/CLAUDE_CHI_TIET.md` bản đồ mã ghi 194 tệp test, thực tế 201; cập nhật 201 tệp, 3.645 ca.
- `tests/test_a13_13_kiem_nhan.py::test_F1_script_do_tat_wharton_ro_rang`: `du_lieu_test/demo_t4m.py` (từ T4M-Q5c) ghi `{"wharton": bool(day_du)}`; nay ghi tường minh `{"wharton": False}` / `{"wharton": True}`. Hành vi không đổi.
- `tests/test_t4m_bo_dung_bk34.py` (Windows CI không cài `python-docx`): `pytest.importorskip("docx")` như các test Forms khác; tái hiện bằng cách giả lập thiếu `docx` (25 đỏ/lỗi trước, bỏ qua sau).
- Không sửa: `tests/test_giao_dien_t3_l3.py::test_tai_bang_theo_clb_va_theo_ma_co_tim` đỏ một lần trên Linux CI (màn 2 dòng, tệp 3 dòng), xanh ở lần chạy CI kia và 6/6 lần ở máy: chập chờn, test của `main` (T3-L4), tách thành việc riêng.

## 2026-11-06 — T4M-BK3, BK4 (vòng 5, bước K2): bảng flow `DaLam_<ClubId>` và lệnh gộp `tao_bo_dung_t4m.py`

Không đổi lõi, schema, hợp đồng CSV, không thư viện mới (chỉ thư viện chuẩn); không sửa bộ sinh hay đặc tả cũ. Mọi đầu ra nhãn TH (chưa chạy trên Power Apps / SharePoint / Power Automate).
- Mới `mau_forms_thi_clb/bo_dung_t4m/bang_flow.py` (BK3): một hàng mỗi CLB CÓ đề (`bieu_mau.clb_co_thi`): `Flow` = `DaLam_<ClubId>`, `ClubId`, ô trống cho IT (`FormId`, `ChuBieuMau`, `DaThuNgay`), tệp Quick Import; `BANG_FLOW.md` (bảng + biểu thức dán `toLower(responder)`, hằng `ClubId`, OData `ResponseId eq '…'`, nhãn GĐ) và `BANG_FLOW.csv`. Không gói flow `.zip` (quyết định 3).
- Mới `mau_forms_thi_clb/bo_dung_t4m/huong_dan_it.py` (BK4): sinh `HUONG_DAN_IT.md`: bước 0 (HỎI-IT) đến bước 6 (vòng thử), mỗi bước có dòng `☐ Pass ☐ Fail` trỏ về R1..R38 và HDT §9; ba cách A/B/C với quyền và nhãn ĐXM/TT-CXM từ KQ §8.1; site script 46 hành động nên chỉ áp không đồng bộ (Settings > Apply a site template, hoặc `Add-SPOSiteDesignTask`), cấm `Invoke-SPOSiteDesign`; phụ lục R1..R38.
- Mới `mau_forms_thi_clb/tao_bo_dung_t4m.py` (BK4): `--de-thi`, `--ra`, `--zip`; ra `01_lists/` và `02_app/` (gọi `sinh_bk1.ghi_tat_ca` của K1), `03_flow/`, `04_forms/` (gọi `tao_mau_forms.sinh_moi_clb` như hàm), `HUONG_DAN_IT.md`; `<ra>.zip` nằm ngoài thư mục, tên sắp xếp, giờ cố định, sinh lại cho cùng từng byte. Kiểm đề trước khi ghi.
- Test mới `tests/test_t4m_bo_dung_bk34.py` (+25): số flow = số CLB có đề, mọi `ClubId` có trong `CLB.csv`, đủ R1..R38 (đọc từ đặc tả), dòng HDT có thật, `Invoke-SPOSiteDesign` chỉ để cấm, sinh lại giống từng byte kể cả zip (và sinh đè lên thư mục cũ), `04_forms` trùng khít đầu ra của `sinh_moi_clb`, không tên thật/tenantId/URL. Mutation check bắt 3 đột biến (flow cho mọi CLB, bỏ chữ cấm Invoke-SPOSiteDesign, đảo thứ tự zip); một đột biến sống sót lần đầu (kiểm "không" cùng dòng quá lỏng) nên đã siết test.
- `demo_t4m.py` mặc định, `--moi-clb`, `--day-du`: đầu ra trùng khít trước/sau (42, 52, 42 tệp; docx/xlsx so bỏ core.xml). README (mục 0c) và `T4M_VAN_HANH_MOT_DOT.md` (phụ lục) mỗi nơi một đoạn ngắn.

## 2026-11-06 — T4M-BK1, BK2 (vòng 5, bước K1): bộ dựng list và công thức Power Fx cho IT

Không đổi lõi, schema, hợp đồng CSV, không thư viện mới (chỉ `json`, `csv`, `uuid`, `re`); không sửa bộ sinh hay đặc tả cũ. Mọi đầu ra nhãn TH (chưa chạy trên SharePoint / Power Apps).
- Mới `mau_forms_thi_clb/bo_dung_t4m/`: `cot_lists.py` (MỘT định nghĩa cột cho ECA 30 cột, CLB 4, BaiThi 4, NHAT_KY_DA_LAM 4; GUID cố định uuid5), `site_script.py` (createSPList + addSPField / addSPFieldXml cho Choice; in số hành động, cảnh báo > 30, lỗi > 300; hiện 46), `mau_csv.py` (CSV mẫu một dòng ví dụ giả + `KIEM_COT_ECA.md`), `cong_thuc.py` (bốn tệp Power Fx khai triển k = 1..7 và bộ soát `soat_loc_uy_quyen`), `sinh_bk1.py` (một lệnh: `python -m bo_dung_t4m.sinh_bk1 --ra <thư mục>`; ra `01_lists/`, `02_app/`, `README_BK1.md`).
- Test mới (viết trước, đỏ khi thiếu mô-đun; sau đó sửa 3 lỗi sinh do test cú pháp tĩnh bắt: thiếu `;` trong `OnVisible`, `If` lệch dòng, `OnChange` k=7 thừa `;`): `tests/test_t4m_bo_dung_bk1.py` (37 ca). Gây hỏng tạm 3 chỗ (bỏ `WP7` khỏi ECA; khai triển chỉ tới k=6; `Email <>` trong `Filter(ECA…)`): test đỏ cả 3 (3, 3, 1 ca), khôi phục thì xanh.
- PHÁT HIỆN (không sửa, theo luật): `tao_mau_forms.ghi_clb_csv` ghi `Buoi` là "Thứ Hai" còn cột `Thu` của ECA là "Thứ 2"; quyết định 1 của §9 nói "cùng chữ". Bộ dựng dùng ánh xạ `buoi_theo_thu(de)` nên công thức lọc `Filter(CLB, Buoi = "Thứ Hai")` đúng; xfail ghi lại lệch.
- Sửa sau soát Opus (cùng bước K1): `addSPField`/`addSPFieldXml` nay là hành động CON (`subactions`) của `createSPList` (mức trên cùng chỉ có `createSPList`), thêm `$schema`; số hành động đếm cả hành động con (vẫn 46; cảnh báo > 30, lỗi > 300); mọi `addSPField` có `id` = GUID cố định (chạy lại không thêm cột hai lần). Test site script viết lại để ĐỎ trên đầu ra phẳng cũ (4 ca đỏ), đột biến 'làm phẳng' và 'bỏ id' đều bị bắt. Xfail Buoi/Thu đổi thành test thường (ánh xạ: khoá = 5 lựa chọn Thu, giá trị = Buoi của CLB.csv). Nhãn: công thức tên `Nhan` trong App.Formulas thay cho `ClearCollect(colNhan…)` ở App.OnStart (GĐ cú pháp).

## 2026-11-06 — T4M-Q5a/b/c (vòng 4, bước D1): bộ chuyển đổi đọc THIk/WPk, dữ liệu giả, `demo_t4m.py --day-du`

Không đổi lõi (`run_rbda`, `compute_club_priority`, `club_choice_function`), schema hay hợp đồng CSV của kiosk. Cột List cố định theo `T4M_KE_HOACH_TU_DONG.md` §8: `NV1..NV7`, `THI1..THI7`, `WP1..WP7`. List KHÔNG có `THIk`/`WPk` thì `SO_NHAP_CLB.xlsx`, `BANG_DIEM.xlsx` và tệp Lists giả giống hệt từng byte so với trước (băm toàn bộ khối zip trừ `docProps/core.xml`; 3 seed × {một biểu mẫu, `--moi-clb`} + tệp Lists giả mặc định; chạy tay trước và sau khi sửa).
- `mau_forms_thi_clb/chuyen_forms_sang_phan_mem.py`: `doc_lists` nhận `THIk`/`WPk` (khoá "tick", "wp", "dong_buoi" chỉ khi có cột); Q5a: "thi" đi theo tick (tick + bài -> điểm; tick + vắng -> ô `thi`; bài không tick -> bỏ điểm, báo, BANG_DIEM ghi "chưa tick thi"; tick CLB không đề -> bỏ tick, báo; quá 5 tick/ngày -> giữ 5 đầu theo thứ tự NV, báo); Q5b: `diem_w` vào Sổ nhập (`luon_co_cot_w=True`), `_soat_hai_quy` chỉ BÁO quỹ không cộng đúng 100 (quỹ 1 = CLB đã tick, quỹ 2 = còn lại; quỹ một CLB để trống không báo), ô không phải số nguyên >= 0 -> báo, để trống; ghi chú cuối lệnh nói "giữ BẬT" khi có điểm quyết tâm. Hàm mới: `tap_thi`, `_doc_tick`, `_doc_diem_quyet_tam`.
- `du_lieu_test/sinh_xuat_lists_gia.py`: `sinh`/`ghi_csv` thêm `so_nv`, `co_tick`, `co_wp`, `clb_co_de` (bộ ngẫu nhiên riêng cho tick/điểm, nên NV không đổi); `cot_csv`, `ghi_dong`, `gai_quy_khong_du`; cờ `--so-nv --tick --wp`.
- `mau_forms_thi_clb/tao_mau_forms.py`: `ghi_mau_xuat_chi_thi` khi List có tick thì chỉ nộp bài cho CLB đã tick và gài thêm `tick_vang`, `nop_khong_tick`.
- `du_lieu_test/demo_t4m.py`: `--day-du` (kết hợp `--moi-clb`): bật `rules.wharton` trong CSDL tạm, gài một quỹ thiếu 100 -> kiosk CHẶN lần chạy đầu -> demo sửa bằng `admin_save_wharton` rồi chạy lại; tóm tắt LUÔN in "Điểm quyết tâm: BẬT/TẮT"; khoá `diem_quyet_tam`, `bi_chan_lan_dau`, `so_nv`.
- Test mới (viết trước; chạy lần đầu 29 ca đỏ, nay đủ 34 xanh): `tests/test_t4m_day_du.py` (34 ca). Gây hỏng tạm 5 chỗ (`!=100` -> `>100`, bỏ việc bỏ điểm khi không tick, bỏ trần 5, bỏ miễn trừ quỹ một CLB, bỏ ô `thi` theo tick): cả 5 bị bắt.
- Tài liệu: `mau_forms_thi_clb/README.md` (mục 0 và 0b), `T4M_VAN_HANH_MOT_DOT.md` (bước 2, 4, 5, phụ lục; bỏ "Top 3", `NV1..NV3`).

## 2026-11-06 — T4M-M6 (vòng 4, bước D2): app Top 7, tick chọn thi, điểm quyết tâm; chỉ tài liệu

Không có mã, test, schema hay hợp đồng CSV; không đụng lõi. Cột List cố định theo `T4M_KE_HOACH_TU_DONG.md` §8: `NV1..NV7`, `THI1..THI7`, `WP1..WP7`.
- `docs/he_sinh_thai/T4M_DAC_TA_SUA_APP.md`: tối đa 7 nguyện vọng mỗi ngày (số ô = min(7, số CLB ngày)), tick "Thi" chỉ ở CLB có đề (tối đa 5 mỗi ngày), bước điểm quyết tâm (hai khung 100, bộ đếm "Đã dùng X / 100", chặn Gửi khi khung không rỗng khác 100), một `Patch` ghi 21 cột; R2 đến R6 sửa; R15 sửa (thẻ Thi tuyển = CLB đã tick); mục 11 thêm R25 đến R38 (pass/fail, trỏ HDT §9 dòng 14.x).
- `T4M_HUONG_DAN_THU.md`: bảng cột §1, §2 (mô hình dài tới 52.500 dòng, vượt trần 30.000), §5 (7 ô), §10, §12; §9 thêm dòng 14.1 đến 14.5; mục 14 mới. Bộ sinh giả mặc định vẫn NV1..NV3 (ghi rõ; tuỳ chọn tới NV7 chờ T4M-Q5c).
- `T4M_CONG_THI.md` §1, §2, §4.5; `T4M_MICROSOFT.md` (tóm tắt, sơ đồ, ma trận, bảng cột kho, P3, §8 thêm hàng T4M-M6); `T4M_PHIEU_PHONG_VAN.md`: ECA-6 (tối đa 7, số CLB mỗi buổi), ECA-9 (tick tối đa 5), ECA-12 mới (điểm quyết tâm, màn điện thoại), IT-19 mới.
- Không còn chữ "Top 3" lỗi thời trong năm tệp được giao (kiểm bằng grep). Mọi thứ nhãn TH, không có số đo.

## 2026-11-06 — T4M-DEMO-B: `demo_t4m.py --moi-clb` (cách B) và câu hỏi cổng thi cho GĐ2

Không đổi lõi, schema, hợp đồng CSV, bộ chuyển đổi hay bộ sinh mẫu; chế độ mặc định của demo không đổi (test cũ không sửa).
- `du_lieu_test/demo_t4m.py`: `--moi-clb` / `chay_demo(moi_clb=True)`; `tach_moi_clb` tách tệp Forms giả chung thành một tệp xuất mỗi CLB có đề (không câu cổng, cột Points là số); `ghi_bai_thi_gia` sinh `BaiThi.csv` giả, cố ý thiếu một bài của em chỉ nộp một lần; bộ chuyển đổi chạy với `--bai-thi`; tóm tắt in mục đối chiếu.
- Test mới (viết trước, 4 đỏ -> xanh): 5 ca trong `tests/test_demo_t4m.py` (nay 16): kết quả xếp trùng với bản một biểu mẫu chung cùng seed, đúng một tệp mỗi CLB không câu cổng, đối chiếu bắt đúng chỗ gài, mặc định không có tệp mới, lệnh in đối chiếu. Gây hỏng tạm 2 chỗ: cả hai bị bắt.
- `docs/he_sinh_thai/T4M_PHIEU_PHONG_VAN.md`: sửa ECA-9 theo cách B; thêm mục B3 với IT-15 (sửa app hay trang SharePoint dự phòng), IT-16 (chủ biểu mẫu, trần 400), IT-17 (tài khoản dịch vụ, hạn mức flow, số ngày mở), IT-18 (quyền chỉ đọc `BaiThi`, DLP).
- README mục 0b, `T4M_VAN_HANH_MOT_DOT.md` phụ lục: lệnh `--moi-clb`.

## 2026-11-06 — T4M-NC vòng 3: soát C1 (T4M-Q4a/b/c) và C2 (T4M-M5)

Soát theo plan §7 "Nhận khi": 134 test liên quan đạt, ruff sạch, `kiem_nhanh` 7/7 (15 ca trùng khít với main); đầu ra mặc định và `--chi-thi` của `tao_mau_forms.py` trùng khít trước/sau C1 (bỏ qua `docProps/core.xml`). Không đổi mã sản phẩm.
- Gây hỏng tạm 4 chỗ trong `chuyen_forms_sang_phan_mem.py`: 3 bị bắt; `_da_thi` `any` -> `all` sống sót. Thêm `test_q4b_phieu_bo_trong_vai_cau_van_tinh_la_da_thi` (`tests/test_t4m_cong_thi.py`, nay 25): phiếu làm dở vẫn có điểm.
- M5: số dòng HDT §9 đề xuất "7.x" trùng với dòng 7.1/7.2 (flow xuất CSV) đã có. Thêm mục 13 vào `T4M_HUONG_DAN_THU.md` và dòng 13.1 đến 13.4 ở §9; cột "HDT §9" của R15 đến R24 trong `T4M_DAC_TA_SUA_APP.md` và hai chỗ trong `T4M_FLOW_DA_LAM.md` trỏ về 13.x.

## 2026-11-06 — T4M-M5 (vòng 3, bước C2): màn "Thi tuyển" và flow "Đã làm", chỉ tài liệu

Không có mã. `docs/he_sinh_thai/T4M_DAC_TA_SUA_APP.md` thêm mục 10 "Màn Thi tuyển" (CLB có thi mà em đã chọn, `Launch(FormUrl)` chỉ khi chưa có dòng `BaiThi` và còn hạn, "Đã làm"/"Chưa làm", nút Làm mới, lọc `=` uỷ quyền được, không hiện điểm: mức 5a) và bảng yêu cầu R15 đến R24 mỗi dòng một kiểm pass/fail. `docs/he_sinh_thai/T4M_FLOW_DA_LAM.md` (mới, 85 dòng): flow mẫu mỗi biểu mẫu một flow (When a new response is submitted → Get response details → [kiểm trùng] → Create item `BaiThi`), chủ là tài khoản dịch vụ IT, cách nhân flow và Form Id biểu mẫu nhóm, ước tính 9.000 đến 12.000 hành động so với 6.000 mỗi ngày (nhãn ƯL), xử lý lỗi, đường thủ công với `--bai-thi`. Chỉ connector chuẩn; mọi bước TH/GĐ. Không đụng `T4M_VAN_HANH_MOT_DOT.md` và `mau_forms_thi_clb/README.md` (C1 sửa). Không test mới.

## 2026-11-06 — T4M-Q4a, Q4b, Q4c: cổng thi, mỗi CLB một biểu mẫu (vòng 3, bước C1)

Không đổi lõi, schema, hợp đồng CSV. Mặc định và `--chi-thi` giữ nguyên (bất biến 1): test cũ không sửa.
- **Q4a** `bieu_mau.cac_phan_moi_clb`; `tao_mau_forms.py --moi-clb [--ra]`: `sinh_moi_clb`, `ghi_docx_moi_clb`, `ghi_clb_csv`, `ghi_cai_dat_moi_clb`. Mỗi CLB có đề một `NHAP_FORMS_MOI_CLB_<club_id>.docx` (không câu cổng, thẻ `[clb_x-k]` giữ nguyên), `CLB.csv` (ClubId, Ten, Buoi, FormUrl trống; mọi CLB), `CAI_DAT_FORMS_MOI_CLB.md`. Sinh lại giống hệt từng byte; kiểm đề trước khi ghi; tệp cũ của CLB hết đề bị xoá; không chung chế độ với `--chi-thi`.
- **Q4b** `chuyen_forms_sang_phan_mem._cot_chi_thi/_cot_mot_clb/_da_thi`: tệp xuất không câu cổng phải chứa đủ câu của đúng MỘT CLB; trộn CLB, thẻ lạ, thiếu câu thì dừng không ghi gì; phiếu có ít nhất một câu trả lời = đã thi. Tệp có câu cổng chạy như cũ. N tệp một-CLB cho cùng `SO_NHAP_CLB.xlsx` như một biểu mẫu chung.
- **Q4c** `--bai-thi BaiThi.csv` (`doc_bai_thi`, `bai_trong_tep_xuat`, `doi_chieu_bai_thi`): báo bài lệch hai phía, sheet *Đối chiếu BaiThi* chỉ khi có cờ; không đổi điểm; không cờ thì `BANG_DIEM.xlsx` như cũ.
- Test mới (viết trước): `tests/test_t4m_cong_thi.py` (24). Liên quan: test_t4m_chi_thi, test_demo_t4m, test_mau_forms_thi_clb, test_doi_chieu_lists, test_do_t4m_thi: 126 pass; ruff sạch.
- Tài liệu: `mau_forms_thi_clb/README.md` mục 0a; `T4M_VAN_HANH_MOT_DOT.md` bước 1, 4, 5. `demo_t4m.py --moi-clb` chưa làm (không rẻ: demo dựng một tệp chung).

## 2026-11-06 — T4M-NC: thiết kế cổng thi (chọn CLB → mở bài thi → trạng thái → điểm)

Chỉ tài liệu. `docs/he_sinh_thai/T4M_CONG_THI.md` (mới): app Power Apps ECA làm cổng, mỗi CLB có thi một biểu mẫu Forms Quiz, list `CLB` (FormUrl) và `BaiThi` (trạng thái), mỗi biểu mẫu một flow "Đã làm" (connector chuẩn); connector Forms không trả điểm (TT-CXM) nên điểm chính thức vẫn do bộ chuyển đổi chấm lại; ba mức trả điểm 5a/5b/5c; mã đề xuất Q4a–c, M5; phương án lui trang SharePoint.

## 2026-11-06 — T4M-M4 (bước R3): hướng dẫn flow gửi Excel theo lớp cho GVCN, chỉ tài liệu

Không có mã. `docs/he_sinh_thai/T4M_FLOW_GUI_GVCN.md` (mới, 77 dòng): flow Power Automate tuỳ chọn, chỉ connector chuẩn (SharePoint, Outlook/Teams), chủ là tài khoản dịch vụ IT; lấy tệp `export_theo_lop` từ thư viện SharePoint, ghép với tệp ánh xạ lớp → email GVCN (nguồn HỎI-IT, NC-08; khoá ghép theo tên tệp đã làm sạch), gửi từng GVCN. Bảng giới hạn ĐXM của NC-12, NC-13, đoạn DLP (NC-14), xử lý lỗi và đường thủ công; không ghi ngược về list (NC-13). Bước chưa thử nhãn TH, công thức/hành động nhãn GĐ. Không đổi hợp đồng CSV, schema, bất biến hay mã sản phẩm; không test mới.

## 2026-11-06 — T4M-M1 (vòng 2, R1): đặc tả sửa app ECA sang Top 3 mỗi ngày, chỉ tài liệu

Không có mã. `docs/he_sinh_thai/T4M_DAC_TA_SUA_APP.md` (mới, ~113 dòng) cho người sửa app (IT): cột dữ liệu mô hình rộng (`NV1..NV3`, `TrangThai`), hành vi màn hình (không trùng, không ô trống chen giữa, ngày trống hợp lệ, nhãn hai ngôn ngữ, điện thoại), `Patch` + `IfError` kèm báo đúng ngày lỗi, khoá theo `TrangThai`, chỉ dùng phép lọc uỷ quyền được (NC-04), sao lưu / khôi phục phiên bản (NC-21), bảng 14 yêu cầu R1..R14 mỗi yêu cầu một dòng kiểm pass/fail ánh xạ HDT §9, mục gói chỉ giữ chỗ "chờ A8-GOI". Mọi công thức gắn nhãn GĐ. Không đụng app thật, không đổi mã, schema, hợp đồng CSV.

## 2026-11-06 — T4M-M3 (vòng 2, bước R2): đối chiếu hai lần xuất List

Thêm công cụ dòng lệnh, chỉ đọc; không đụng kiosk, lõi, schema hay hợp đồng CSV.
- `mau_forms_thi_clb/doi_chieu_lists.py` (mới): `OLD.csv NEW.csv [--co-so CS1] [--ra bao_cao.xlsx] [--de de_thi.json]`. Dùng lại `doc_lists` của bộ chuyển đổi (không viết lại cách đọc). Liệt kê em mới, em rút, dòng đổi nguyện vọng (theo email chữ thường + Thu, kể cả đổi thứ tự), đổi Lớp, đổi CoSo. Hai tệp giống nhau => báo cáo rỗng; hoa/thường của email và thứ tự dòng không phải thay đổi. Lỗi thiếu cột => mã thoát 1, không ghi tệp.
- `docs/he_sinh_thai/T4M_VAN_HANH_MOT_DOT.md` bước 8: thêm đoạn dùng công cụ trước khi chạy lại.
- Sửa sau soát của điều phối: bản đầu so sánh qua `doc_lists` nên ô có mã CLB không có trong `de_thi.json` bị bỏ trước khi so (báo "không thay đổi" sai). Nay so giá trị THÔ NV1..NVn (bỏ khoảng trắng, phân biệt hoa/thường); ô mã lạ chỉ được đếm (`n_clb_la`) và dòng đầu in `CẢNH BÁO: N ô ...`, không bao giờ in "Không có thay đổi" phía trên cảnh báo chưa đọc.
- Test mới (viết trước, 17 ca + 7 ca sau soát = 24): `tests/test_doi_chieu_lists.py` (kiem_nhan ở T4M_MICROSOFT.md §8: rỗng / đúng một mục mỗi loại / email hoa-thường / lọc cơ sở / kiosk không bị nạp).

## 2026-11-06 — T4M-NC: Truong duyệt vòng 2

Chỉ tài liệu. Quyết định của Truong: duyệt nguyên tắc D1–D5 của thiết kế gói (mã A8-GOI chờ giáo viên ECA trả lời Q1–Q3); duyệt T4M-M1, M3, M4 (M2 chờ tệp xuất mẫu thật); T4-K2 giữ tạm dừng (K2-b). `T4M_KE_HOACH_TU_DONG.md` §6: vòng 2 R1–R3 kèm prompt.

## 2026-11-06 — T4M-GD4-V0 (bước S3): nháp v0 kiến trúc Microsoft, chỉ tài liệu

Không có mã. `docs/he_sinh_thai/T4M_MICROSOFT.md` (mới), ghi rõ "Bản nháp v0 — chưa có kết quả phỏng vấn (GĐ2)", chạy prompt P2 theo dự phòng A: đủ 9 mục (tóm tắt; kiến trúc ô A–H; ma trận §7 điền đủ; mô hình kho rộng + ánh xạ Sổ nhập + điểm kiểm khi `student_id` là email; pha gói tóm tắt và dẫn `T4M_GOI_THIET_KE.md`, D1–D5 ghi là CHỜ DUYỆT; luồng muộn/đổi/rút; rủi ro + lộ trình (ước lượng); mã mục đề xuất T4M-Q1b, T4M-M1..M4, A8-GOI-1..3 kèm `kiem_nhan`; phương án T4-K2 để Truong quyết) và §10 danh sách soát lại sau GĐ2. Điểm phụ thuộc trường mang nhãn HỎI-IT; chỗ đổi thiết kế có hai nhánh (SharePoint List / Dataverse). Dẫn `T4M_VAN_HANH_MOT_DOT.md` (S1) và các bảng của `T4M_DO_MO_PHONG.md` (S4), cả hai có sau `git pull --rebase`; không diễn giải số đo. Không đổi hợp đồng CSV, schema hay bất biến nào; không test mới.

## 2026-11-06 — T4M-DO (bước S4): đo mô phỏng có / không bài thi tuyển, chỉ bảng số

Thêm công cụ đo; không đụng mã sản phẩm, schema hay hợp đồng CSV. Mọi số liệu là MÔ PHỎNG; không có nhận xét.
- `du_lieu_test/do_t4m_thi.py` (mới): 3 bộ giả (120 / 500 / 1.500 học sinh, hạt giống sinh cố định) x 20 hạt giống STB x 2 điều kiện (A không điểm thi, danh sách dự tuyển giữ nguyên; B có điểm thi như `de_thi.json`). Dữ liệu dựng bằng đúng chuỗi T4M (Lists giả → Forms giả → `--chi-thi` → `import_so_nhap`), đọc MỘT lần; mỗi lần chạy gọi `generate_stb_lottery`, `run_rbda_nhieu_buoi` (tham số như `api.run_pipeline`) và `verify_stability_tuan`. Chỉ số: tỉ lệ nguyện vọng 1 / top-3, số em chưa có CLB (tổng và theo buổi), tỉ lệ suất Tầng 1 về nhóm điểm cao nhất, số cặp phá vỡ, thời gian. `--nhanh` (lưới nhỏ cho test; bắt buộc kèm `--ra`, `--tai-lieu`). Cả lưới đủ chạy ~30 giây.
- `docs/he_sinh_thai/T4M_DO_MO_PHONG.md` (sinh ra): phương pháp, tham số, bảng trung bình / nhỏ nhất / lớn nhất, nhãn MÔ PHỎNG ở mọi tiêu đề bảng, lệnh tái lập. `du_lieu_test/ket_qua_t4m/`: CSV từng lần chạy và theo buổi.
- Sửa sau soát: bảng 2 ghi 15 CLB có đề thi, đúng là 10 (chỉ sai số đếm; điều kiện B vốn đã Tầng 1 đúng 10 CLB có `de_thi`); bảng 3 trở đi không đổi trừ số giây. Thêm test canh điều này (10 ca).
- Test mới (viết trước): `tests/test_do_t4m_thi.py` (8 ca): điều kiện A và B trùng khít từng byte với `PipelineAPI.run_pipeline`; tất định; không cặp phá vỡ; nhãn MÔ PHỎNG và không có mục nhận xét. Thử gây hỏng: bỏ danh sách dự tuyển ở điều kiện A làm kết quả không còn phụ thuộc hạt giống — đã bị bắt.

## 2026-11-06 — T4M-Q1b-b (bổ sung của điều phối vào T4M-Q1b): `--co-so` cho `--chi-thi`

`chuyen_forms_sang_phan_mem.py`: tham số tuỳ chọn `co_so` (CLI `--co-so CS1`) ở `doc_lists`, `phan_tich_chi_thi`, `chuyen_chi_thi`: chỉ giữ dòng List có `CoSo` bằng giá trị (bỏ khoảng trắng, không phân biệt hoa thường); phiếu thi của em ngoài danh sách đã lọc báo "ở cơ sở khác hoặc không có trong danh sách"; thiếu cột `CoSo` hoặc không em nào khớp thì lỗi, không ghi tệp. Không truyền `--co-so`: kết quả và cảnh báo y như cũ. `docs/he_sinh_thai/T4M_VAN_HANH_MOT_DOT.md` bước 4-5 dùng `--co-so` thay cho tách tay. Test mới: `test_q1bb_*` (4) trong `tests/test_t4m_chi_thi.py`. Không đổi hợp đồng CSV, schema, lõi.

## 2026-11-06 — T4M-Q1b (trong T4M-Q1 đã duyệt): `--chi-thi` chép Lớp từ Lists vào Sổ nhập

`chuyen_forms_sang_phan_mem.py`: `doc_lists` đọc cột `Lop` (hoặc `Lớp`) của tệp xuất Lists, giữ ô không trống đầu tiên của mỗi em; `phan_tich_chi_thi` mang `lop` theo; `ghi_tep_phan_mem` truyền `class_id` và `co_lop=True` CHỈ khi có ít nhất một em có lớp (Lists không có cột Lop hoặc mọi ô trống thì Sổ nhập y như cũ, không cột Lớp). Chế độ mặc định (Forms có Ranking) không đổi. `du_lieu_test/demo_t4m.py`: bỏ workaround `_lop_theo_email` + `set_student_class`. Test mới trong `tests/test_t4m_chi_thi.py`: `test_q1b_*` (3); sửa kỳ vọng của `test_q1_khong_co_bai_thi_so_nhap_trung_khit_ban_khong_diem` vì dữ liệu Lists của test có lớp 9A1. Không đổi hợp đồng CSV, schema, lõi.

## 2026-11-06 — T4M-VH (bước S1): vận hành một đợt xếp CLB, chỉ tài liệu

Không có mã. `docs/he_sinh_thai/T4M_VAN_HANH_MOT_DOT.md` (mới, 99 dòng): 8 bước cho IT của trường (dựng bài thi, mở/đóng, khoá, xuất, chuyển đổi, nạp kiosk, xuất theo lớp, em đến muộn/rút); mỗi bước có lệnh hoặc đường bấm, chỗ kiểm, cách xử lý lỗi, tệp cần giữ. Phần chưa thử gắn nhãn TH, phụ thuộc trường gắn HỎI-IT. Không đổi mã, schema, hợp đồng CSV. Test mới: không (tài liệu).

## 2026-11-06 — T4M-GOI-TK (bước S2): thiết kế gói nhiều buổi (tiếng Nhật), chỉ tài liệu

Không có mã. `docs/he_sinh_thai/T4M_GOI_THIET_KE.md` (mới): bộ điều phối hai pha đặt trên `run_rbda_nhieu_buoi` (pha 1 DA trên các gói như buổi giả `goi`, cấp độ là bộ lọc điều kiện ở dữ liệu vào, cam kết cả năm chỉ trừ chỉ tiêu; pha 2 từng ngày với ngày của gói bị khoá), so với hai phương án bị loại và một phương án V0 dự phòng; phân tích bất biến 1, 2, 3, 4, 5, 8 kèm phản ví dụ cặp phá vỡ toàn tuần và nhãn "bảo đảm trong từng pha, không bảo đảm ổn định toàn tuần khi có gói"; đề xuất đổi hợp đồng CSV / schema tương thích ngược (chờ Truong, quy tắc 7); ba mục con đề xuất A8-GOI-1..3 kèm `kiem_nhan`; 8 câu hỏi cho giáo viên ECA; 5 quyết định chờ duyệt. Test mới: không có.

## 2026-11-06 — T4M-NC: kế hoạch tự chạy (S1 đến S4)

Chỉ tài liệu. `docs/he_sinh_thai/T4M_KE_HOACH_TU_DONG.md` (mới): Truong duyệt 06/11/2026 bốn quyết định (gói tiếng Nhật chỉ thiết kế, nháp v0 GĐ4, tự chạy chuỗi, đo mô phỏng chỉ bảng số); chuỗi bước S1 T4M-VH, S2 T4M-GOI-TK, S3 T4M-GD4-V0, S4 T4M-DO kèm phụ thuộc, tiêu chí nhận, luật dừng, vòng điều phối và prompt từng bước.

## 2026-11-06 — T4M-DEMO (Truong duyệt 06/11/2026): chạy thử trọn chuỗi bằng một lệnh

Thêm công cụ; không đụng mã sản phẩm, schema hay hợp đồng CSV. Dữ liệu hoàn toàn MÔ PHỎNG.
- `mau_forms_thi_clb/tao_mau_forms.py`: `ghi_mau_xuat_chi_thi(de, duong, danh_sach, hat_giong)` dựng tệp Forms chỉ-thi giả khớp tệp Lists giả và `de_thi.json` (Email, cột câu, cột Points); cố ý gài email viết hoa, một phiếu nộp lần hai, một email lạ, một bài thi CLB không xếp nguyện vọng.
- `du_lieu_test/sinh_xuat_lists_gia.py`: `sinh`/`ghi_csv` nhận thêm `clb_theo_ngay` (mã CLB thật); bỏ trống thì từng byte như cũ.
- `du_lieu_test/demo_t4m.py` (mới): `python du_lieu_test/demo_t4m.py --ra <thư mục>` chạy Lists giả → Forms giả → `--chi-thi` → nạp Sổ nhập vào CSDL tạm (`import_so_nhap`) → `run_pipeline` → `export_theo_lop` → tóm tắt tiếng Việt. Tắt điểm quyết tâm (mặc định BẬT) trong CSDL tạm; gán lớp bằng `set_student_class` vì bộ chuyển đổi chưa chép cột lớp; nhân chỉ tiêu mẫu cho vừa số em (`--he-so-cho`, bản sao trong bộ nhớ).
- `mau_forms_thi_clb/README.md`: mục 0b "Chạy thử trọn chuỗi".
- Test mới (viết trước): `tests/test_demo_t4m.py` (11 ca): hình dạng tệp, xác định, cảnh báo mong đợi, đủ tệp ra, không tạo `.db` ngoài thư mục tạm. Thử gây hỏng 5 chỗ: bỏ email viết hoa sống sót ở lần đầu, đã siết test; 4 chỗ còn lại bị bắt.

## 2026-11-05 — T4M-Q1, T4M-Q2, T4M-Q3 (Truong duyệt 05/11/2026): chế độ "chỉ thi" của mẫu Microsoft Forms

Thêm chế độ mới; chế độ mặc định giữ nguyên (`CAI_DAT_FORMS.md` sinh lại giống hệt tệp trong kho, test cũ 25/25 đạt). Không đụng lõi thuật toán, backend, giao diện, hợp đồng CSV hay bất biến nào; `kiem_nhanh.py` 7/7 ĐẠT (gồm `trung_khit` 15 ca). Dữ liệu thử đều MÔ PHỎNG.
- **Q1** `mau_forms_thi_clb/chuyen_forms_sang_phan_mem.py`: `--chi-thi --lists DANH_SACH.csv` (nhận nhiều tệp `.xlsx` khi biểu mẫu tách theo buổi). Hàm mới `doc_lists`, `phan_tich_chi_thi`, `chuyen_chi_thi`. Khoá là cột Email Forms (`lower().strip()`) ghép với cột Email của tệp xuất List (mô hình rộng, `Thu`, `NV1..NVn`, `HoTen`). Phiếu trùng giữ phiếu ĐẦU; email lạ báo và bỏ; thi CLB mà List không có nguyện vọng CLB đó thì bỏ điểm (vẫn có trong `BANG_DIEM.xlsx`) và báo; không có bài thi thì Sổ nhập chỉ có nguyện vọng, không điểm. Tách nhẹ hàm dùng chung `_doc_cot`, `_ap_tran_thi` (hành vi chế độ cũ không đổi).
- **Q2** `bieu_mau.py`: `cac_phan/re_nhanh(..., chi_thi, buoi)`, `dem_cau`, `chia_theo_buoi`, `TRAN_CAU_MOI_BIEU_MAU = 200`, `cau_cong_thi(..., chi_thi)`. `tao_mau_forms.py --chi-thi [--ra]`: bỏ Ranking và ô gõ mã HS/họ tên (Forms tự ghi Name + Email), settings "Record name" + "One response per person"; tách theo buổi khi tổng câu vượt 200; `.docx` giống hệt từng byte khi `de_thi.json` không đổi (giờ zip và thuộc tính tài liệu cố định). Sinh `CAI_DAT_FORMS_CHI_THI.md`, `NHAP_FORMS_CHI_THI.docx` (60 câu, một biểu mẫu cho `de_thi.json` hiện tại).
- **Q3** `mau_forms_thi_clb/GHI_CHU_GIAO_VIEN.md` (một trang): Quick Import, tick đáp án + điểm, Settings bắt buộc, giới hạn 200 câu / 400 biểu mẫu, Post scores không cần cho kiosk; khớp mục 7.1 của `T4M_KET_QUA_TAI_LIEU.md`. `README.md` của mẫu thêm mục 0.
- Test mới (viết trước): `tests/test_t4m_chi_thi.py` (27 ca). Thử gây hỏng 4 chỗ (bỏ hạ chữ thường email, bỏ giữ phiếu đầu, đổi ranh giới 200, bỏ dedupe List): ban đầu ranh giới 200 sống sót, đã thêm ca biên đúng 200 câu rồi đỏ đúng.
- Lệch nhỏ so với đặc tả cần Truong biết: bỏ cả ô gõ họ tên (không chỉ mã HS) vì Forms ghi Name tự động; tên cột List cố định (`Email`, `Thu`, `NV1..`, `HoTen`) và mã CLB trong List phải là `club_id` của `de_thi.json`.

## 2026-11-05 — T4M-NC P5: đường thu điểm thi trên Microsoft (NC-23, 24, 27)

Chỉ tài liệu. `T4M_KET_QUA_TAI_LIEU.md` mục 7 (mới): Forms Quiz (điểm, cài đặt, giới hạn 200 câu / 400 biểu mẫu, cột xuất Excel), connector Forms chỉ đọc và không có trong Power Apps, không có API được hỗ trợ để tạo biểu mẫu, Quick Import không mang đáp án; bài thi trong Power Apps và rủi ro lộ đáp án; phát hiện `mau_forms_thi_clb/` đã có sẵn đường Forms Quiz; bảng so sánh, khuyến nghị tạm V1 Forms Quiz; đặc tả ghép điểm NC-25; mã mục đề xuất T4M-Q1 đến Q3. `T4M_KE_HOACH_NGHIEN_CUU.md`: thêm NC-27. `T4M_PHIEU_PHONG_VAN.md`: thêm ECA-9 đến 11, IT-14.

## 2026-11-05 — T4M-NC GĐ3 (tài liệu): hướng dẫn thử môi trường Microsoft + bộ sinh tệp xuất Lists giả

`docs/he_sinh_thai/T4M_HUONG_DAN_THU.md` (mới): hai người đọc (Truong nếu có môi trường thử; bản một trang cho IT = dự phòng B); kho SharePoint List, mô hình RỘNG (một dòng mỗi em mỗi ngày, `NV1..NV3`), mô hình dài ghi là phương án bị loại kèm lý do; màn Top 3, màn gói tiếng Nhật, flow xuất CSV và flow gửi Excel theo lớp (không ghi từng dòng, NC-13); bảng pass/fail/lý do; mục Premium kèm phương án chuẩn; thời gian đều là ước lượng mô phỏng. `du_lieu_test/sinh_xuat_lists_gia.py` (mới): chỉ thư viện chuẩn, `random.Random(seed)`, mặc định 1.500 em × 5 ngày = 7.500 dòng, UTF-8 có BOM, email giả (có chữ hoa), có ngày trống và dòng gói tiếng Nhật. `tests/test_sinh_xuat_lists_gia.py` (mới, 7 test, viết trước): tái lập theo seed, số dòng, BOM, không trùng NV, cột khớp tài liệu, email, dòng đặc biệt. Không đổi mã sản phẩm, hợp đồng CSV hay bất biến nào. Dữ liệu hoàn toàn mô phỏng.

## 2026-11-05 — T4M-NC: quyết định thi tuyển theo RB-DA (Truong), thêm NC-23 đến NC-26 và prompt P5

Chỉ tài liệu. `T4M_KE_HOACH_NGHIEN_CUU.md`: dòng "Ưu tiên" mục 1 ghi quyết định 05/11/2026 (trường đổi quy trình theo RB-DA; CLB có thi dùng Tầng 1, bài thi do giáo viên ra, công cụ của dự án dựng giúp); hệ quả với bất biến 2 và 7; bốn câu mới NC-23 (Forms Quiz), NC-24 (tạo form bằng công cụ), NC-25 (ghép điểm vào `score_k`), NC-26 (luật công bằng của bài thi); prompt P5. Tệp bàn giao cập nhật.

## 2026-11-05 — T4M-NC chuẩn bị GĐ2: phiếu phỏng vấn in mang theo

Chỉ tài liệu. `docs/he_sinh_thai/T4M_PHIEU_PHONG_VAN.md` (mới): gộp mục 6 của kế hoạch với mục 4 và cột "Còn hỏi IT" của kết quả GĐ1; 5 câu CHẶN cho IT (NC-01, 02, 03, 08, 16), 8 câu IT khác, 8 câu cho giáo viên ECA, mỗi câu có bối cảnh một dòng và chỗ ghi trả lời; nhắc riêng tư; checklist sau buổi gặp (mốc C2, dự phòng A/B). Kế hoạch bàn giao: P3 sửa sang mô hình kho rộng (một dòng mỗi em mỗi buổi) và hai người đọc (Truong hoặc IT).

## 2026-11-05 — T4M-NC GĐ1 + P4: kết quả đọc tài liệu Microsoft / PowerSchool, hợp đồng nhập của kiosk

Chỉ tài liệu. `docs/he_sinh_thai/T4M_KET_QUA_TAI_LIEU.md` (mới): 16 câu NC loại tài liệu, nhãn ĐXM / TT-CXM / GĐ / HỎI-IT, nguồn và ngày đọc; P4 tóm tắt hợp đồng nhập (`api_nhap.py`, `so_nhap.py`); câu mới cho IT; ma trận quyết định điền trước. Phát hiện chính: Dataverse for Teams và Developer Plan ngừng tạo mới từ 15/11/2026; PowerSchool không có trong danh sách OneRoster của SDS; hồ sơ Low của Power Automate (6.000 yêu cầu/người/ngày) nên V1 không ghi kết quả về app từng dòng; Sổ nhập không biểu diễn được CLB nhiều buổi. `TIEN_DO.md`: T4-K2 tạm dừng (Truong quyết 05/11/2026).

## 2026-11-05 — Z-CLAUDE-GON (ngoài sổ, Truong yêu cầu 05/11/2026; Truong duyệt bản tiếng Anh)

Chỉ tài liệu. `CLAUDE.md` gọn lại (9.112 B → 5.512 B): viết tiếng Anh (vẫn yêu cầu trả lời Truong bằng tiếng Việt); quy tắc 3 và 5 trỏ về bất biến 1 và 8 thay vì lặp; giữ nguyên số quy tắc 1–11 (tệp khác trỏ theo số) và câu "Trước khi push: chạy skill `soat-ma`" (test kiểm). Đoạn "Kiểm verify nhanh" và ghi chú thời gian bộ test chuyển nguyên văn sang `docs/ke_hoach/CLAUDE_CHI_TIET.md`. Test liên quan: `tests/test_skill_soat_ma.py`, `tests/test_a13_12_tai_lieu.py`, `tests/test_hook_ban_giao.py` (61 đạt).

## 2026-11-05 — T4M-NC (ngoài sổ, Truong yêu cầu 05/11/2026): kế hoạch nghiên cứu hệ sinh thái Microsoft của trường

Chỉ tài liệu; không đổi mã, test, hợp đồng CSV hay bất biến nào.

- `docs/he_sinh_thai/T4M_KE_HOACH_NGHIEN_CUU.md` (mới): hồ sơ hệ thống đăng ký ECA của trường (Power Apps, M365 A3/A5, PowerSchool; Truong trả lời, chưa kiểm với IT), gói tiếng Nhật nhiều buổi và hướng xếp hai pha, 22 câu nghiên cứu NC-01 đến NC-22, quy tắc bằng chứng (ĐXM / TT-CXM / GĐ / HỎI-IT / TH), lộ trình 5 giai đoạn kèm hai kế hoạch dự phòng, bộ câu hỏi phỏng vấn IT và giáo viên ECA, mẫu ma trận quyết định, bốn prompt P1 đến P4.
- `docs/phien/claude__upbeat-shannon-g5nnms.md` (mới): tệp bàn giao của nhánh.
- T4-K2 (Google) chưa được đánh dấu tạm dừng: chờ Truong quyết.
- Gọn prompt (cùng ngày): luật chung gom một chỗ (mục 8.0, C1 đến C4) thay vì lặp ở từng prompt; prompt viết tiếng Anh; mỗi prompt chỉ đọc đúng mục cần; mục 4 bỏ phần trùng `CLAUDE.md`; báo cáo cuối có trần độ dài. Nội dung yêu cầu giữ nguyên.

## 2026-11-05 — T3-L5 (ngoài sổ, Truong yêu cầu): Điểm chuẩn cùng nền các thẻ khác, thẻ 05 chỉ ghi "Quản lý"

- `style.css`: bỏ hai khối nền tối riêng của `#adminDiemChuanBlock` (`prefers-color-scheme: dark` và `[data-theme=dark]`); khối giờ dùng nền trắng như các thẻ khác.
- `i18n.js`, `index.html`: `nav_admin` = "Quản lý" / "Manage" (thanh bên). `admin_title` (tiêu đề trang) cũng đổi thành "Quản lý" / "Manage".
- Test: `tests/test_giao_dien_a13_10_diem_chuan.py` (thay test chế độ tối bằng test cùng nền), `tests/test_giao_dien_t3_l3.py`, `tests/du_lieu_ws/chu_ui_doi_co_y_t3.json` (thêm `nav_admin`).

## 2026-11-04 — T3-L4 (ngoài sổ, Truong duyệt 04/11/2026): thứ tự tệp "Tải bảng này", bỏ dòng nhắc chết, Điểm chuẩn gọn

- Chỉ hiển thị / xuất theo màn hình; không đổi CSV, schema hay kết quả xếp.
- `api_xuat.py::export_bang_dang_xem`: thêm tham số tuỳ chọn `thu_tu` (mã theo thứ tự đang hiện); hàng tệp đi theo thứ tự đó, mã lạ xếp cuối. Không truyền thì như cũ. `js/09_the_xem.js`: `kqThuTuMan()` gửi thứ tự sắp hiện tại của tiêu đề cột.
- Bỏ nhánh "Chưa có lớp nào" của Theo lớp (`veKqTheoLop`) và khoá `theolop_khong_co_lop` (vi, en) trong `i18n.js`.
- `style.css`: nút "Xem chi tiết" không xuống dòng; chú giải Điểm chuẩn thành hàng ngang có ô mẫu.
- Test: `tests/test_t3_l3_backend.py::test_xuat_theo_thu_tu_man_hinh_thu_tu`, `tests/test_giao_dien_t3_l3.py` (`test_tai_bang_theo_thu_tu_dang_sap_tren_man_hinh`, `test_diem_chuan_nut_mot_dong_va_chu_giai_gon_trong_css`); `test_giao_dien_a14_lop.py` bỏ test dòng nhắc chết, đếm khoá 25→24.

## 2026-11-04 — T3-L3 fix (điều phối): test "chưa có lớp" theo hành vi thật

- `tests/test_giao_dien_a14_lop.py::test_theo_lop_chua_co_lop_nao_hien_dong_nhac`: bỏ đoạn ép `kq.tang1 = 'lop'` (người dùng không tới được từ T3-16, và lần vẽ lại bất đồng bộ làm test chập chờn trên CI); nay kiểm nút "Theo lớp" ẩn, bảng có dòng, không có ngõ cụt "Chưa có lớp nào". Dòng nhắc trong `js/03_ket_qua.js` thành đường mã chết, ghi ở mục "Cần Truong" của PR #10.

## 2026-11-04 — T3-L2 fix3 (điều phối): test node chạy được trên Windows

- `tests/test_t3_l2_buoi.py::test_loi_co_tham_so_buoi_hien_nhan_khong_hien_ma`: `subprocess.run(["node", ...])` đọc đầu ra bằng `encoding="utf-8"` (CI Windows đọc cp1252 nên gặp chữ Việt thì `stdout` là `None`).

## 2026-11-04 — T3-L3 (ngoài sổ, Truong duyệt 04/11/2026): tên thẻ, thẻ Kết quả gọn, tải bảng, Điểm chuẩn một nơi, chữ Sổ nhập (nghiên cứu T3, lô 3)

Chỉ đổi hiển thị (thêm một API xuất đọc `match_results`); thuật toán, `match_results`, `run_history`, STB, hợp đồng cột CSV không đụng tới.

- **Tên thẻ:** 03 "Dữ liệu khác" thành "Chi tiết và xuất tệp" / "Details and export" (`nav_others`, `others_title`); 05 thành "Quản lý {slot_sl}" / "Manage {slot_pl}" (`nav_admin`, `admin_title`). Chữ báo lỗi nhắc tên thẻ 05 (`i18n_errors.py`) theo tên mới.
- **T3-16/17/18 (`js/09_the_xem.js`, `index.html`, `style.css`):** nút "Theo lớp" chỉ hiện khi đã có lớp (chưa có lớp thì mở sẵn "Theo mã học sinh"); bỏ hàng sắp xếp `#kqTang2` (và khoá `kq_sap_nhan`, `kq_sx_*`, `kq_aria_tang2`), sắp bằng cách bấm tiêu đề cột (`.kq-sx-cot`, `aria-sort`; mã tự nhiên, lớp tự nhiên, còn lại theo vần tiếng Việt, ô trống luôn cuối); bỏ cột "Thứ tự" (`th_stt`), giữ dòng đếm. `localStorage` `rbda_ket_qua_xem_v1` không còn `tang2`.
- **T3-19:** nút "Tải bảng này (Excel)" (`#btnKqTaiBang`) ở thẻ 02, API mới `export_bang_dang_xem(kieu, gia_tri, output_path)` (`api_xuat.py`): một tệp, một trang, đúng lớp / CLB / danh sách theo mã đang xem; không điểm, không số bốc thăm; không ghi đè; chưa có kết quả thì `xuat_chua_co_ket_qua`.
- **T3-22:** Điểm chuẩn chỉ còn ở thẻ 05, tab "Điểm chuẩn" (`#qlTabDc`); bỏ thẻ và nút `#dcKqPanel` / `#btnDcKqMo` ở thẻ 03 (cùng `veDiemChuanKetQua`, `dongDiemChuanKq`, `initDiemChuanKetQua`, khoá `dc_xem`, `dc_an`).
- **T3-31 (`js/05_quan_ly.js`):** Điểm chuẩn mặc định MỘT bảng bằng số (CLB, điểm thi chuẩn, điểm quyết tâm chuẩn, "N đơn · M chỗ") + nút "Xem chi tiết" từng CLB; biểu đồ chấm và bảng hai cách xét x hai mức chuyển vào chi tiết (đóng bằng "Đóng chi tiết"); bỏ thanh điểm, thanh xếp chồng ba màu, ba mức "Đủ chỗ / Đông / Rất đông", hộp chọn CLB và các khoá `dc_muc_*`, `dc_bar_*`, `dc_chu_giai_thanh`, `dc_muc_giai_thich`, `dc_thanh_nhan`, `dc_ti_le_nhan`, `dc_chon_clb`.
- **T3-27:** chữ giao diện = chữ Sổ nhập ở mọi nơi trong `i18n.js`, `index.html`, `i18n_errors.py`: Chỉ tiêu (thay "Tổng chỗ"), Suất ưu tiên (thay "Suất dự trữ"), Nhóm ưu tiên (thay "Nhãn dự trữ"); tiếng Anh Quota / Priority seats / Priority group. Chỉ chữ hiển thị; không đổi mã, cột CSV hay tiêu đề cột trong tệp Excel xuất (`api_xuat.py`).
- **T3-11 (`js/075_workspace.js`):** tạo workspace từ mẫu: bước 1 có nút "Tạo" ngay (2 cú bấm) và nút "Tuỳ chỉnh từ vựng và luật" (`#wzTuyChinh`, kiểm tên trước) mở bước 2 đến 4; thanh bước và bước "Xem lại" chỉ có khi tuỳ chỉnh; dòng "Thứ tự các nhóm" trống ẩn đi.
- **Test mới:** `tests/test_t3_l3_backend.py` (7), `tests/test_giao_dien_t3_l3.py` (Chromium). **Test cũ sửa:** `test_giao_dien_t2_ket_qua.py` (viết lại ca tầng 2, sắp theo tiêu đề cột, không lớp), `test_giao_dien_diem_chuan.py`, `test_giao_dien_a13_10_diem_chuan.py` (một bảng, chi tiết mở theo yêu cầu, thẻ 03 không còn Điểm chuẩn), `test_i18n_khoa_dc_khong_chet.py`, `test_ws_nhan.py` (+ `chu_ui_doi_co_y_t3.json`: bảng thay chữ T3-27), `test_giao_dien_danh_sach_clb.py`, và các test đi qua trình hướng dẫn (`test_ws_giao_dien.py`, `test_giao_dien_a13_12_ws.py`, `test_giao_dien_a13_13_kiem_nhan.py`, `test_giao_dien_a14_lop.py`, `test_giao_dien_t3_l1_ws.py`, `test_ws_wharton_giao_dien.py`: bước 2 mở bằng "Tuỳ chỉnh").
- **Sửa test sau CI (13 ca):** `test_giao_dien_a14_lop.py` (bỏ cột "Thứ tự", tiêu đề cột kèm ▲, 25 khoá i18n, dòng nhắc "chưa có lớp" ép bằng `kq.tang1`), `test_giao_dien_a13_10_nhan.py` (bấm "Xem chi tiết" trước khi chờ `#dcChiTiet`; ≥ 50 khoá `dc_*`), `test_giao_dien_a13_12_ngon_ngu.py` (so thứ tự CLB, nhãn buổi đổi theo ngôn ngữ), `test_giao_dien_t2_ket_qua.py` và `test_giao_dien_wharton_quan_ly.py` (chờ vẽ xong, hết chạy đua). Không đổi mã sản phẩm.
- **Không làm (Truong):** T3-41 (ô trống "—" giữ nguyên), bỏ số 01 đến 06 ở thanh bên.

## 2026-11-04 — T3-L2 fix2 (điều phối): test bảng lỗi theo nhãn buổi

- `tests/test_giao_dien_bang_loi.py`: mẫu `health_thi_qua_tran_buoi` dùng buổi chữ tự đặt ("Buổi tối") thay cho mã `thu_2`, vì từ T3-L2 giao diện đổi mã buổi sang nhãn còn `format_message` giữ mã; phần đổi mã đã có test ở `tests/test_t3_l2_buoi.py`.

## 2026-11-04 — T3-L2 (ngoài sổ, Truong duyệt 04/11/2026): bớt khối, gom nút (nghiên cứu T3, lô 2)

Chỉ đổi hiển thị; thuật toán, `match_results`, `run_history`, STB, hợp đồng cột CSV không đụng tới.

- **T3-14:** nhãn buổi (Thứ 2…) qua `i18n.js`, bảng JS phản chiếu `so_nhap.NHAN_BUOI` (đường a). **T3-07:** bỏ hai ô Từ/đến chọn buổi. **T3-02/03/04:** cảnh báo gọn + nút tới Điểm quyết tâm; ẩn nút khi chưa có tệp (sửa lỗi `.import-actions{display:flex}` đè `hidden`); một nút kiểm tra.
- **T3-06/10/12/15:** dòng kết quả gọn; một nút chính theo trạng thái (`#view-pipeline[data-trang-thai]`); chân thanh bên + menu ⋯; dòng workspace "Mở" + ⋯.
- **T3-20/24/25:** mục "Chi tiết để kiểm tra"; ba ô tóm tắt (số NV1 và suất dự trữ chuyển xuống mục chi tiết, không xoá); tiêu đề cột.
- **T3-21:** bỏ thẻ "Mức lấp đầy của từng CLB" (`#fillPanel`); ô "Sắp xếp" (`#fillSapXep`, vẫn nhớ qua `rbda_sap_xep_lap_day`) chuyển lên thẻ "Theo từng câu lạc bộ"; bảng thêm cột thanh lấp đầy (hai đoạn dự trữ/chung, `veOThanhLapDay`) và cột "Lưu ý" (nhãn `nhanCanDeY` thành chữ, không còn chỉ hiện khi rê chuột); ô tóm tắt "Chỗ còn trống" mở thẻ này và đặt "Vắng nhất". Bỏ `veBieuDoLapDay`/`veDongLapDay`, CSS `.fill-row…`, khoá `fill_panel_title`, `fill_hint`, `fill_nhom_tong`, `fill_choi`; khoá mới `th_muc_lap_day`, `th_luu_y`.
- **T3-23:** khung "Xuất dữ liệu" mặc định chỉ hai nút "Xuất kết quả (Excel)" (`btn_xuat_tuy_chon`) và "Xuất theo lớp"; các ô tích và "Chọn học sinh…" nằm trong `<details id="xuatNangCao">` "Tuỳ chọn khác" (`xuat_tuy_chon_khac`); giữ cảnh báo đỏ.
- **T3-28:** một bảng "Tải theo buổi"; bỏ khối "Lịch tuần" (`loadLichTuan`, `admin_lich_tuan_*`, CSS `.lich-*`); tỉ lệ ghi "2,3" (dấu phẩy), không "2.3×".
- **T3-29/32/33/34/35:** điểm quyết tâm mặc định "Chỉ hồ sơ có vấn đề"; hàng học sinh mới cạnh ô tìm + cuộn tới phiếu; lớp hiện dạng chữ; menu ⋯ ba nút phụ (giữ "Xuất CSV học sinh này"); bỏ mã thô, chấm "Chưa lưu" nổi hơn. Chưa làm: thu gọn danh sách kết quả sau khi chọn (T3-32).
- **Test mới:** `tests/test_t3_l2_buoi.py` (5), `tests/test_giao_dien_t3_l2_van_hanh.py` (Chromium). **Test cũ sửa:** `test_giao_dien_tom_tat_ket_qua.py` (bỏ test chú thích rê chuột và nhóm theo buổi, thêm test cột thanh/Lưu ý), `test_giao_dien_bieu_do.py`, `test_giao_dien_phong_chu.py`, `test_giao_dien_thu_gon_ket_qua.py`, `test_giao_dien_diem_chuan.py` (đọc bảng CLB thay vì `.fill-row`), `test_giao_dien_khoa_xuat.py`, `test_giao_dien_ux_xuat.py`, `test_giao_dien_xuat_du_lieu.py` (mở "Tuỳ chọn khác"), `test_ws_nhan.py` + `du_lieu_ws/chu_ui_doi_co_y_t3.json`.
- **Vòng sửa 1 (tester L2):** `btn_reset_entry` = "Xoá toàn bộ phiếu của {person_l} này" / "Clear this {person_l}'s whole entry" (khớp câu xác nhận); lỗi/cảnh báo có tham số `buoi` là mã (`thu_2`) nay hiện nhãn (`nhanHoaBuoi` trong `translateError`, `i18n.js`); dòng "Lần chạy gần nhất" ở thẻ 03 dùng `dinhDangGio` và bỏ số khởi tạo; cột "Thao tác" trống ở danh sách workspace thành `sr-only`; test `test_t3_l2_buoi.py` canh tập mã `MA_BUOI_CO_NHAN` khớp `so_nhap.NHAN_BUOI` và lỗi có `buoi` hiện nhãn. T3-32 phần "thu gọn danh sách sau khi chọn" vẫn bỏ: nhiều test UI cũ bấm thẻ khác sau khi chọn; cuộn tới phiếu đã có.
- **Bất biến:** `kiem_nhanh.py` 7/7 ĐẠT, `trung_khit` (3 bộ × 5 seed) trùng khít so với `origin/main`.

## 2026-11-04 — CI-HUY (ngoài sổ, Truong yêu cầu 04/11/2026): huỷ lượt CI cũ khi có commit mới

- **`.github/workflows/tests.yml`:** thêm `concurrency` (nhóm theo workflow + loại sự kiện + nhánh; `cancel-in-progress` trừ nhánh `main`). Workflow build `.exe` (chạy tay) không đổi.

## 2026-11-04 — T3-L1 (ngoài sổ, Truong duyệt 04/11/2026): chữ và hiển thị nhỏ (nghiên cứu T3, lô 1)

- **T3-05:** ô mã bốc thăm vào mục "Nâng cao" thu gọn (`<details id="nangCao">`, mặc định 42, mở tự động khi bấm "Bốc thăm lại"); bỏ `#seedLockHint`; `stb_locked_label` thành một dòng "Đã bốc thăm lúc {locked_at}. Muốn bốc thăm lại, bấm "Bốc thăm lại…"." (giờ dạng người đọc).
- **T3-08:** bỏ ô "đã nộp nguyện vọng" (`#statPrefs`) khỏi dải số liệu; giờ chạy dạng `dd/mm/yyyy hh:mm` (`dinhDangGio` ở `js/00_nen.js`) ở chân thanh bên và bảng lịch sử; bỏ "số khởi tạo" khỏi `#lastRunLine`.
- **T3-09:** thẻ Lịch sử sắp xếp chỉ hiện khi có từ 2 lần chạy (`capNhatTheLichSu`); không đụng `run_history`.
- **T3-13:** bỏ dòng phụ "Reserve-Based DA"; tiêu đề trang và cửa sổ không còn "RB-DA" (`page_title`, `APP_TITLE`).
- **T3-30:** tab con "Dữ liệu" đổi thành "Xoá dữ liệu" (en "Delete data").
- **T3-36:** bảng tiến độ chấm bỏ cột mã CLB và thanh tiến độ; nút "Chấm" là nút phụ không mũi tên.
- **T3-37/38/39:** tiêu đề bước hộp tạo workspace "Bước n/4: …"; tiêu đề cửa sổ và `aria-label` dùng " · " hoặc ": " thay gạch dài (`main.py`, `js/075_workspace.js`, `js/04_nhap_tai_cho.js`); khoảng số "(từ 1 đến 20)", "(từ 0 đến 20)".
- **T3-40:** chữ dự phòng của `index.html` khớp catalog (62 chỗ); test mới `tests/test_t3_l1_chu_du_phong.py` canh từng phần tử `data-i18n`, placeholder và aria-label. Sửa kèm `wh_sua_rong` (đầu câu viết thường).
- **T3-43:** chữ trong tệp Excel xuất (`api_xuat.py`, 51 chuỗi): bỏ gạch dài và đại từ "em", dùng `{person_l}` theo từ vựng workspace; hai chuỗi đếm của trang "Theo lớp" nay cũng qua `t.n` (trước đây lọt `em` cứng khi workspace đặt tên khác).
- **Bảng 5.1-5.3 (trừ mục để lô sau):** tên thẻ "Xếp CLB" (`nav_pipeline`, `pipeline_title`), "Nhập nguyện vọng" (`nav_fallback`, `fallback_title`) và mọi chỗ nhắc tên thẻ (catalog, `i18n_errors.py`, `HUONG_DAN_SU_DUNG.md`); sáu mô tả `pipeline_desc`, `others_desc`, `admin_desc`, `scoring_desc`, `fallback_desc`, `import_hint`; nhãn "Chỉ tiêu / Suất ưu tiên / Nhóm ưu tiên"; "Số đơn và số chỗ", "Học sinh trên mỗi chỗ", "Chọn là nguyện vọng 1"; `xuat_hint_hoc_sinh`, `xuat_opt_kem_csv`; nút `ws_btn_*`. Lệch khỏi bảng có chủ ý: tiếng Việt giữ "tệp nén" và en "archive file" (test `test_giao_dien_tieng_viet_sach` cấm chữ zip); "Draw code" thay "Draw seed" (cấm từ kỹ thuật); `pipeline_desc`/`import_hint` viết "sổ nhập" thường, không "Sổ nhập CLB" (từ vựng workspace). Chưa làm ở lô này (để L2/L3): hai dòng cảnh báo gộp T3-02 (hàng 213, 214 của bảng 5.3), `nav_others`, `nav_admin`, `ql_tab_dc`, `kq_sx_ngay`, `kq_sap_nhan`.
- **T3-27 chia hai lô (tester L1, vòng 1):** L1 làm nhãn và placeholder của biểu mẫu CLB ở thẻ Quản lý (`th_capacity`, `th_reserve_capacity`, `th_reserve_group`, `placeholder_capacity`, `placeholder_reserve_capacity`, `placeholder_reserve_group`: Chỉ tiêu / Suất ưu tiên / Nhóm ưu tiên; en Quota / Priority seats / Priority group) và `admin_desc`. Phần còn lại của T3-27 (`th_tong_cho`, `admin_reserve_assign_title`, các chỗ khác nói "dự trữ") để L3.
- **Vòng sửa 1 (tester L1):** test Excel cũ `test_so_excel_de_dung.py` đọc theo chữ mới ("Số học sinh đã có câu lạc bộ", "Số học sinh chưa có chỗ", "mọi học sinh đều"); `th_ti_le_choi` dùng chỗ giữ danh từ (`{person} trên mỗi chỗ`, en `{person_p} per place`).
- **Khoá catalog bỏ:** `brand_sub`, `label_submitted_prefs`, `seed_locked_hint`, `seed_unlocked_for_redraw`; khoá mới `nang_cao`.
- **Test mới:** `tests/test_t3_l1_chu.py` (4), `tests/test_t3_l1_chu_du_phong.py` (1), `tests/test_giao_dien_t3_l1.py` (7, Chromium), `tests/test_giao_dien_t3_l1_ws.py` (1, Chromium). **Test cũ sửa theo chữ mới:** `test_ws_nhan.py` (bảng ảnh chụp: `KHOA_UI_DA_BO`, `THAY_CHU_T3`, `tests/du_lieu_ws/chu_ui_doi_co_y_t3.json`), `test_ws_nhan_giao_dien.py`, `test_giao_dien_khoa_hat_giong.py`, `test_giao_dien_chay.py`, `test_giao_dien_sua_loi_p1.py`, `test_giao_dien_xoa_du_lieu.py`, `test_giao_dien_quan_ly_tab_con.py`, `test_giao_dien_a13_10_diem_chuan.py`. Bản đồ mã: 188 tệp test, 3.396 ca.
- **Bất biến 1:** `kiem_nhanh.py trung_khit` (3 bộ × 5 seed) ĐẠT so với `origin/main`; lô này không đổi thuật toán.

## 2026-11-04 — T3-L0 (ngoài sổ, Truong duyệt 04/11/2026): ba lỗi sản phẩm của nghiên cứu T3 (B1/T3-26, B2/T3-01, B3/T3-42)

- **B1 / T3-26 — sửa CLB không còn xoá suất dự trữ, nhãn, buổi.** `api_quan_ly.py::create_or_update_club`: `reserve_capacity`, `reserve_group`, `buoi` mặc định `None` = "không gửi" — CLB đã có thì GIỮ giá trị đang lưu, CLB mới lấy 0 / không nhãn / không buổi; `name=None` giữ tên cũ; muốn xoá thật thì gửi 0 hoặc `""`. Kiểm suất dự trữ ≤ chỉ tiêu dùng giá trị hiệu lực (kể cả giá trị cũ). Lời gọi tường minh cũ (`("c","C",5,0,"")`) cho kết quả y như trước. Giao diện (`js/05_quan_ly.js`, `index.html`, `style.css`): sáu nhãn thường trực phía trên sáu ô (dùng lại khoá `th_*`); bấm một dòng bảng thì điền biểu mẫu từ dòng đó, khoá ô mã, nút Huỷ; khi đang sửa ô trống = xoá, gõ tay thì ô trống = không gửi (`null`).
- **B2 / T3-01 — chạy trên dữ liệu trống bị chặn.** `api.py::_run_pipeline_da_khoa`: bước 0, TRƯỚC sao lưu / khoá STB / mọi lần ghi, đếm học sinh và CLB; thiếu một trong hai thì trả `chua_co_du_lieu_de_chay` (không ghi `run_history`, không khoá seed). Giao diện (`js/02_van_hanh.js`): `khoa.thieuDuLieu` khoá nút "Chạy sắp xếp" kèm `title` lý do, ô Cảnh báo ghi "Chưa có dữ liệu để xếp…" thay cho dòng xanh.
- **B3 / T3-42 — câu `wharton_ho_so_chua_hop_le`** chỉ việc làm được (thẻ 05, tab Điểm quyết tâm, "Phóng cho đủ 100 theo tỉ lệ"), không còn bảo tắt tính năng. Chỉ đổi chữ (vi + en), không thêm công tắc.
- **Mã lỗi mới** `chua_co_du_lieu_de_chay` (`i18n_errors.py` vi+en, đã sinh lại `i18n_loi.js`); khoá UI mới `health_chua_co_du_lieu` (`i18n.js` vi+en).
- **Sửa CI L0 (fixci1):** nghiệm thu A13.13 đổi chữ theo quyết định B3 của Truong (04/11/2026): `test_a13_13_kiem_nhan.py` (D1, E3) và `test_wharton_mac_dinh_bat.py` nay đòi câu chỉ trỏ tới việc làm được (điền điểm, "Phóng cho đủ 100"), KHÔNG còn đòi chữ "tắt"; `test_a13_9_stress.py::test_8_so_rong_...` nay đòi chạy xếp trên sổ rỗng bị từ chối `chua_co_du_lieu_de_chay` (không sập, không `run_history`, không khoá STB); mã mới thêm vào `MA_MOI_SAU_ANH_CHUP` của `test_ws_nhan.py`.
- **Test mới:** `tests/test_t3_l0_backend.py` (11 ca), `tests/test_giao_dien_t3_l0.py` (7 ca, Chromium).
- **Vòng sửa 1 (tester):** ô "Suất dự trữ" mặc định để TRỐNG (trước là "0" nên gõ tay lại mã cũ vẫn xoá suất dự trữ); câu B3 bản tiếng Việt dùng "mục Điểm quyết tâm" thay "tab" (test `test_giao_dien_tieng_viet_sach`).
- **Bất biến 1:** cấu hình mặc định trùng khít `origin/main` — `kiem_nhanh.py trung_khit` (3 bộ × 5 seed) và `kiem_trung_khit` gọi trực tiếp với 20 seed (3 bộ × 20 seed).

## 2026-11-04 — T3-HT (ngoài sổ, Truong duyệt 04/11/2026): hạ tầng tự động hoá T3 (điều phối + viết mã + soát)

- **`.claude/hooks/handoff_khi_day_ngu_canh.py`:** đọc vai phiên từ `.claude/phien_vai.json` (không vào git): ngưỡng riêng (`nguong`; con 400k, điều phối 700k), tệp bàn giao theo vai (`docs/phien/<nhánh>__impl.md`, `__tester.md`), phiên con được nhắc `send_message` báo phiên điều phối; không có tệp vai thì giữ hành vi cũ. Lấy tên nhánh bằng `git branch --show-current`.
- **Tài liệu:** `docs/phien/T3_GIAO_THUC.md` (giao thức, khuôn tin nhắn, bàn giao), `docs/phien/claude__gallant-mendel-uki8j2.md` (kế hoạch bốn lô T3-L0..L3 và quyết định của Truong).
- **Test:** `tests/test_hook_ban_giao.py` (6 ca).
- **Sửa CI:** `docs/ke_hoach/CLAUDE_CHI_TIET.md` bản đồ mã đếm lại: 184 tệp test, 3.384 ca (test `test_ban_do_ma_so_tep_test_la_so_that`). `tests/test_hook_ban_giao.py` giữ PATH hệ thống (CI Windows không tìm thấy git) và chỉ `git init` một lần mỗi thư mục.

## 2026-11-04 — sửa CI main 3c67776: test giao diện A14 chập chờn

- `tests/test_giao_dien_a14_lop.py::test_theo_lop_nhieu_buoi_cot_theo_ngay_o_trong_va_dong_do`: CI Linux (run 41803199666) báo `IndexError` ở `r.split("\t", 3)[3]` — `innerText` của `<tr>` chỉ có dấu tab khi bảng đã được vẽ bố cục. Nay chờ đủ 3 hàng rồi đọc từng ô bằng `textContent`, kiểm mỗi hàng 6 ô. Chỉ sửa test; máy cloud chạy cả tệp 3 lần đều 24/24 xanh.

## 2026-11-04 — PR #8: sửa CI sau T4-K1 (Windows báo 4 lỗi ở 5a88060)

- `test_a14_sua_sau_soat.py::test_a5_...` (DROP COLUMN): đã khỏi khi gộp main (lấy bản B9 của main).
- **`docs/ke_hoach/tham_khao/_chung.py::nap_rb`:** từ T4-K1 `rbda_priority_pipeline` import `lop_hoc_sinh` theo tên; `_ten_can_nap` nạp `lop_hoc_sinh` (từ cùng thư mục hoặc cùng tệp .exe) trước mô-đun chính khi có, bản cũ không có thì bỏ như `nhan_ws`. `tests/test_tham_khao_verify_nhanh.py` chép thêm `lop_hoc_sinh.py` vào thư mục thử.
- `tests/test_mau_forms_thi_clb.py::test_raw_google_khop_tai_lieu_dinh_dang`: kỳ vọng dòng ghi RAW_PHIEU theo `.gs` mới (cột `lop` tuỳ chọn, T4-K1).

## 2026-11-03 — Z-SOAT-2 (ngoài sổ, Truong duyệt 03/11/2026): `soat-ma` tìm ruff trên PATH

- **`.claude/skills/soat-ma/scripts/kiem_nhanh.py::kiem_ruff`:** trước chỉ chạy `python -m ruff`, nên máy cài ruff bằng pipx / uv (máy cloud) luôn báo KHÔNG ĐẠT "chưa cài ruff" dù mã sạch. Nay khi Python không có mô-đun ruff thì thử `ruff` trên PATH (`shutil.which`); không có ở đâu cả mới báo chưa cài. Máy đã có mô-đun ruff: không đổi.
- **Test:** `tests/test_skill_soat_ma.py` thêm 2 ca (`test_ruff_chi_co_tren_path_van_chay`, `test_ruff_khong_co_o_dau_ca_thi_bao_chua_cai`); `_co_ruff` nhận cả ruff trên PATH nên ca cũ `test_ruff_dat_va_khong_dat` không còn bị bỏ qua trên máy đó. 47 ca xanh.

## 2026-11-03 — A14-B10 (ngoài sổ, Truong duyệt 03/11/2026): bỏ `DROP COLUMN` ở hai test A14 còn lại

Cùng kiểu rủi ro với B9 (SQLite của CI báo "incomplete input"). Chỉ sửa test, không đụng mã sản phẩm.

- Hàm phụ trợ mới `_bo_cot(conn, bang, cot)` (trong từng tệp test): đọc schema thật bằng `PRAGMA table_info`, dựng lại bảng thiếu đúng một cột (giữ khoá chính và dữ liệu) bằng `CREATE TABLE` / `INSERT ... SELECT` / `RENAME`, cú pháp có ở mọi bản SQLite. Không chép cứng schema, nên tự theo khi bảng thêm cột về sau.
- Dùng ở `tests/test_a14_tu_vung_cohort.py::test_di_tru_schema_them_cot_vao_csdl_cu_chay_lap_va_giu_du_lieu` và `tests/test_a14_sua_sau_soat.py::_csdl_cu_co_du_lieu`. Mọi assert giữ nguyên; 48 ca của hai tệp xanh.
- Trên nhánh này `test_a5_sao_luu_dung_mot_lan_truoc_buoc_di_tru_dau_tien` vẫn là bản trước B9; bản sửa B9 có ở `main`, giữ nguyên để gộp không xung đột.

## 2026-11-04 — T4-K1 sửa vòng 1 (tester soát fff0f41)

- **[Chặn] Gói skill chạy ngoài kho:** `chuan_hoa_lop` chuyển sang mô-đun gốc kho mới `lop_hoc_sinh.py` (chỉ thư viện chuẩn, hành vi y hệt). `rbda_priority_pipeline.py` nhập lại và giữ tên công khai, nên mọi nơi gọi cũ và test cũ không đổi. `xu_li_raw.py` nhập từ `lop_hoc_sinh`; `dong_goi_skill.py` đưa `lop_hoc_sinh.py` vào `xu-li-raw-forms.zip` (skill không mang mã thuật toán). PyInstaller: `rbda_priority_pipeline` nhập `lop_hoc_sinh` ở mức mô-đun nên phân tích tĩnh tự gom, không cần đổi `kiosk.spec`.
- **Báo cáo lớp:** phiếu giữ không ghi lớp thì ghi rõ "phiếu giữ N không ghi lớp, phiếu M ghi X; Sổ để trống" (cả khi các phiếu khác nhau lẫn khi chỉ có một lớp ở phiếu khác); Sổ vẫn không mượn lớp. Tiêu đề mục đổi thành "Lớp không thống nhất giữa các phiếu của cùng một mã".
- **`.gs` (hai bộ sinh vẫn trùng):** khớp mã `ma_hs` bằng cắt khoảng trắng và IN HOA ở cả hai phía (`maLop_`); đếm mã học sinh không có trong tab `hoc_sinh` (`maKhongCoLop_`), ghi một dòng vào trang Cảnh báo và Logger. Tài liệu: cột `ma_hs` định dạng văn bản `@`.
- **Test:** `tests/test_t4_k1_lop.py` lên 12 ca (thêm: khớp mã chuẩn hoá và đếm mã không khớp ở `.gs`; gói zip chạy ngoài kho với cột `lop`; mở rộng ca phiếu giữ trống lớp).
- `docs/ke_hoach/CLAUDE_CHI_TIET.md`: thêm `lop_hoc_sinh.py` vào bản đồ mã.

## 2026-11-04 — T4-K1 (ngoài sổ, Truong duyệt 03/11/2026): cột `lop` tuỳ chọn từ `hoc_sinh` tới cột Lớp của Sổ

Thay đổi số 1 ở mục 11.2 của `docs/he_sinh_thai/T4_MO_HINH_HE_SINH_THAI.md` (DEC-2: lớp lấy từ `hoc_sinh` lúc xuất, biểu mẫu KHÔNG hỏi lớp).

- **`xu_li_raw.py`:** `COT_RAW` giữ 19 cột. RAW có cột `lop` (cột thứ 20) thì ghi vào cột Lớp của Sổ (`ghi_so_nhap(co_lop=True)`, A14), lấy lớp từ PHIẾU GIỮ, chuẩn hoá bằng `chuan_hoa_lop` của phần mềm (không viết hàm mới). Các phiếu của cùng một mã ghi lớp (khác rỗng) khác nhau thì thêm mục "lop_khac_giua_cac_phieu" vào `BAO_CAO_BAT_THUONG.md`. Không có cột `lop`: Sổ và báo cáo y như cũ.
- **`TAO_GOOGLE_FORM.gs` và `tao_google_forms.py` (sinh giống hệt):** `chamTheoCLB(ghiLop)`, chỉ `ghiLop === true` mới bật (menu/trigger truyền đối tượng sự kiện không bật nhầm); mặc định TẮT thì RAW 19 cột như cũ. Bật thì thêm cột `lop` đọc từ tab `hoc_sinh` (`ma_hs`, `lop`); hàm mới `chamTheoCLBCoLop`, `docLopHocSinh_`, `themCotLop_`, hằng `ID_BANG_HOC_SINH`. Thiếu tab thì báo lỗi trước khi tạo thư mục. `COT_RAW` của `.gs` vẫn bằng của skill.
- **Tài liệu:** `DINH_DANG_RAW.md` (cột tuỳ chọn thứ 20), `SKILL.md` của `xu-li-raw-forms` và `tao-google-form-clb`.
- **Test mới:** `tests/test_t4_k1_lop.py` (10 ca lúc đầu, 12 sau vòng sửa 1): có `lop`; không có `lop` (Sổ bằng đúng cách cũ); `lop` rỗng; lớp khác nhau giữa các phiếu; phiếu giữ trống lớp; thư mục nhiều phần có `lop`; `.gs` mặc định tắt (kể cả khi truyền sự kiện), bật, thiếu tab `hoc_sinh`; `.gs` khớp `noi_dung()`. Ca ghim `COT_RAW` ở `test_skill_xu_li_raw.py` giữ xanh.
- `docs/ke_hoach/CLAUDE_CHI_TIET.md`: 180 tệp test.
- Không đụng kiosk, hợp đồng cột CSV, `match_results`.

## 2026-11-03 — T4-K3 (ngoài sổ, Truong duyệt 03/11/2026): skill `xu-li-raw-forms` đọc thư mục nhiều phần CSV

Thay đổi số 3 ở mục 11.2 của `docs/he_sinh_thai/T4_MO_HINH_HE_SINH_THAI.md`: đợt trên 1.000 phiếu được xuất thành nhiều phần `<tên>_p01.csv`, `_p02.csv`... nên skill phải ghép được.

- **`xu_li_raw.py`:** hàm mới `doc_raw(duong)`. Tệp đơn: y như `doc_bang` cũ. Thư mục: ghép các phần theo số phần (thứ tự tự nhiên), từ chối bằng `LoiDauVao` (không ghi tệp nào) khi không có phần, nhiều bộ xuất lẫn nhau, thiếu phần / số phần trùng, tiêu đề lệch, hoặc một `phieu_so` ở hai phần. `chay` gọi `doc_raw`; `--raw` nhận thư mục. `COT_RAW` không đổi.
- **`SKILL.md`:** ghi cách dùng thư mục và các trường hợp bị từ chối.
- **Test mới:** `tests/test_skill_xu_li_raw_nhieu_phan.py` (8 ca): thư mục 3 phần cho Sổ và báo cáo giống hệt một tệp; p2 trước p10; tệp đơn như cũ; năm ca từ chối. `tests/test_skill_xu_li_raw.py` (8 ca) giữ xanh.
- `docs/ke_hoach/CLAUDE_CHI_TIET.md`: 179 tệp test (canh bởi `tests/test_a13_12_tai_lieu.py`).
- Không đụng kiosk, hợp đồng cột CSV, `match_results`.

## 2026-11-03 — T1a, T1b (nhánh `claude/epic-knuth-801pkw`; Truong duyệt, bỏ qua sổ đăng ký)

- **T1a — sổ mẫu chính có cột Lớp:** `mau_csv/SO_NHAP_CLB.xlsx` là sổ TRỐNG (không có học sinh nào để gán lớp). Nó giờ có cột **Lớp** ngay sau **Họ tên**, giống hệt sổ phần mềm tạo (`tao_so_nhap_mau`, A14). `mau_csv/tao_so_nhap.py::tao_mau_trong` gọi `ghi_so_nhap(..., co_lop=True)`; tệp sinh lại bằng kịch bản, không sửa tay. `HUONG_DAN_SO_NHAP.md` ghi đây là sổ mẫu chính. Hai sổ ví dụ `vi_du_*` GIỮ NGUYÊN (khớp từng dòng với bộ ba CSV, mà CSV ví dụ không có lớp).
- **T1b — nhãn trùng cũ không chặn lưu:** `cau_hinh_ws.ghi_cau_hinh` chỉ ném `NhanTrung` khi cấu hình mới có cặp danh từ trùng nhãn mà cấu hình ĐANG LƯU chưa có. Workspace cũ đã trùng đổi tên / đổi luật được; thêm cặp trùng thứ hai vẫn bị chặn; sửa hết trùng thì qua. `chuan_hoa()` (kiểm trước khi dựng workspace) và cảnh báo nhập `so_nhap_canh_bao_nhan_trung` giữ nguyên.
- **Test:** mới `tests/test_t1b_nhan_trung_cu.py` (6); sửa `tests/test_so_nhap.py::test_mau_trong_doc_duoc_va_dung_bo_cuc` (tiêu đề có Lớp).

### T2 sửa vòng 3

- Ảnh chụp `tests/du_lieu_ws/so_nhap_truoc_khi_co_cfg.json` (bốn ca `test_mac_dinh_truong_hoc_cho_ra_dung_so_nhu_truoc`): sau vòng 2 (G3) chữ sheet "Hướng dẫn" đổi theo quy tắc chữ của chủ dự án. Đã so từng khoá: CHỈ năm ô `Hướng dẫn/o/A1, A16, A18, A23, A33` khác (hai ảnh `co_du_lieu` và `trong`, cả bốn cấu hình); mọi khoá khác trùng. Chỉ thay hai cây con `Hướng dẫn` bằng lập trình, giữ định dạng tệp; ghi chú ở `tests/test_ws_so_nhap.py`. Đã tìm ảnh chụp khác chứa chữ hướng dẫn: không còn tệp nào.

### T2 sửa vòng 2

- **G1 (T2, tràn ngang):** `.main { min-width: 0 }` (cột `1fr` của lưới không còn nở theo bảng rộng, nên bảng chỉ cuộn ngang trong `.scroll-x`, trang thì không); ô CLB `min-width` 7em. Test mới `test_khong_tran_ngang_trang_voi_ten_clb_rat_dai` (độ rộng 600, 1024, 1280; tên CLB 60 ký tự; ba cách xem; `scrollWidth <= innerWidth`). Đã thử gỡ dòng sửa: test đỏ ở 600 và 1024.
- **G2 (tài liệu):** `HUONG_DAN_SU_DUNG.md` bảng "xuất hồ sơ học sinh" đổi số thẻ (04, 03, 05) và đoạn lớp mô tả đúng: lọc và sắp theo lớp ở thẻ 03, cột Lớp và cách xem Theo lớp ở thẻ 02.
- **G3 (chữ sheet Hướng dẫn):** bỏ dấu gạch dài và xưng "em" trong các dòng hướng dẫn của `so_nhap.py` (cả bản hằng số lẫn bản dựng theo cấu hình); sinh lại `mau_csv/SO_NHAP_CLB.xlsx`. Test kiểm mọi dòng hướng dẫn của sổ mẫu: không "—", không từ "em/tôi/tớ". Các sheet khác không đổi. Sinh lại sáu sổ `du_lieu_test/SO_NHAP_DQT_*.xlsx` bằng `sinh_du_lieu_diem_quyet_tam.py` (test `test_sinh_lai_bang_script_ra_dung_noi_dung_o` đòi tệp khớp script).

### T1/T2 sửa vòng 1 (tester: 2 lớn, 5 vừa, 3 nhỏ)

- **F1 (T1b):** `cau_hinh_ws._cap_trung_day_du` liệt kê MỌI cặp danh từ cùng nhãn kèm ngôn ngữ (ba danh từ cùng nhãn cho ba cặp; `cac_cap_nhan_trung` giữ nguyên cho cảnh báo nhập). `ghi_cau_hinh` chỉ từ chối khi có cặp (ngôn ngữ, a, b) mới so với mốc; báo cặp mới đầu tiên theo thứ tự `DANH_TU`, vi trước en.
- **F2 (T1b):** `ghi_cau_hinh(..., nhan_goc=None)` và `workspace.tao(..., nhan_goc=None)`; `nhan_ban` kiểm không nghiêm phần nhãn trùng và lấy nhãn nguồn làm mốc, cả hai chế độ `kem_du_lieu`: bản sao giữ nhãn trùng cũ, trùng mới vẫn bị chặn.
- **F3 (T1b):** `luu_mau` kiểm nghiêm: workspace cũ trùng nhãn lưu mẫu thì lỗi `nhan_trung_danh_tu`, không ghi tệp.
- **F4 (T1a):** sổ mẫu tĩnh dựng bằng cấu hình mặc định như phần mềm (`chuan_hoa({})`), nên MỌI ô của MỌI sheet (cả Hướng dẫn) trùng sổ phần mềm tạo; `huong_dan(co_lop=True)` thêm một dòng nói cột Lớp tuỳ chọn. README, TAI_LIEU_DU_LIEU, BAN_GIAO ghi đây là sổ mẫu chính có cột Lớp.
- **F5:** số thẻ cũ sửa lại sau khi đánh số lại (`i18n.js`, `index.html`, `i18n_errors.py` và `i18n_loi.js` sinh lại, README, HUONG_DAN_CSV, HUONG_DAN_SO_NHAP, chú thích đầu các tệp js, `api_bao_cao.py`).
- **F6:** bỏ khoá mồ côi `results_title`, `results_desc`, `tkb_title`, `tkb_desc`, `tkb_so_clb` (`tests/test_ws_nhan.py` đổi mẫu `tkb_desc` thành `kq_desc`).
- **F7:** số ít / số nhiều ở bản tiếng Anh: `kq_dem_ma_nhieu`, `theolop_dem_nhieu` (số ít chỉ khi n = 1).
- **F8 (T2):** *Theo CLB*: tầng 2 "Theo ngày trong tuần" chia ô chọn CLB thành nhóm theo buổi (thứ tự ngày), "Theo mã học sinh" là danh sách phẳng theo vần; bảng thành viên luôn theo mã. Cột STT, mã, họ tên, lớp không xuống dòng. Ô tìm ngắn hơn (`kq_tim_ph`). Nhớ cả lớp và CLB đã chọn trong khoá `rbda_ket_qua_xem_v1` (giá trị không còn tồn tại thì lùi về mục đầu).
- **Test cũ sửa có chủ đích:** `tests/test_ws_nhan.py` (ảnh chụp chuỗi mặc định: bỏ năm khoá mồ côi khỏi phép so, cho phép đúng hai chuỗi đổi số thẻ; mẫu 20 chuỗi dùng `fill_hint`); `docs/ke_hoach/CLAUDE_CHI_TIET.md` (178 tệp, 3.299 ca).
- **Test:** `tests/test_t1b_nhan_trung_cu.py` (thêm F1, F2, F3 và so mọi sheet sổ mẫu), `tests/test_giao_dien_t2_ket_qua.py` (thêm nhóm theo buổi, nhớ lớp / CLB, số ít số nhiều); `test_giao_dien_a14_lop.py` (khoá i18n 25 thành 26, tuỳ chọn CLB có nhóm).

### T2 — gộp thẻ 02, 06, 07 thành "Kết quả" và "Dữ liệu khác" (bảy thẻ thành sáu)

- **Thanh bên:** 01 Vận hành sắp xếp, 02 Kết quả (`results`), 03 Dữ liệu khác (`others`), 04 Nhập tại chỗ, 05 Quản lý CLB & dự trữ, 06 Nhập điểm. Bỏ thẻ `members` và `theolop`; `TAB_LOADERS` (`js/01_khung.js`), khởi động (`initKetQuaHandlers`) và vẽ lại khi đổi ngôn ngữ (`reapplyDynamicTextForLangChange`) theo tên mới.
- **02 Kết quả** (`js/09_the_xem.js`, `view-results`, chỉ đọc, không điểm, không số bốc thăm): tầng 1 *Theo lớp | Theo CLB | Theo mã học sinh*; tầng 2 (cách sắp) *Theo ngày trong tuần | Theo mã học sinh | Theo lớp*, mục *Theo lớp* chỉ hiện khi tầng 1 là *Theo mã học sinh* (lựa chọn lưu ở tầng 2 mà không hợp lệ thì lùi về *Theo ngày trong tuần*, không ghi đè). Sắp theo ngày = vị trí buổi sớm nhất em có CLB (thứ tự `ds_buoi` do backend sắp theo ngày), sau đó theo mã; sắp theo mã là sắp tự nhiên (HS9 trước HS10); sắp theo lớp theo thứ tự `list_classes` (tự nhiên, lớp trống cuối). Nhớ hai tầng ở `localStorage` khoá `rbda_ket_qua_xem_v1` (try/catch). Giữ lớp và CLB đã chọn khi đổi cách xem hay rời thẻ. Dùng lại `get_thoi_khoa_bieu`, `get_danh_sach_clb`, `get_club_fill_stats`, `list_classes`, `get_trang_thai_ket_qua`; không thêm backend. Trạng thái rỗng: chưa chạy xếp, chưa có lớp nào, tìm không thấy.
- **03 Dữ liệu khác** (`view-others`, hàm vẫn tên `loadResultsTab`): mọi mục còn lại của thẻ 02 cũ, giữ nguyên thu gọn. Bảng thời khoá biểu từng học sinh (`tkbPanel`, `loadThoiKhoaBieu`) chuyển sang 02 Kết quả, không giữ hai bản.
- **Chữ:** khoá i18n mới `nav_others`, `others_*`, `kq_*` (vi và en); bỏ `nav_members`, `nav_theo_lop`, `members_title|desc|chon|chua_chon`, `theolop_title|desc|chon|chua_chon`. `style.css`: nút chọn hai tầng và `.main:has(#view-results.is-active)` để thẻ không co lại ở *Theo CLB*.
- **Test mới:** `tests/test_giao_dien_t2_ket_qua.py` (11 ca Chromium: đổi tầng 1, tầng 2 và mục *Theo lớp*, sắp theo mã / lớp / ngày, nhớ sau khi mở lại, kho lưu trữ hỏng, giữ lựa chọn, trạng thái rỗng, đổi ngôn ngữ, không điểm và không số bốc thăm). **Test cũ sửa có chủ đích** (thay đổi đã duyệt): các tệp `tests/test_giao_dien_*` bấm `data-tab="results"` cho nội dung cũ nay bấm `others` và `#view-others`; `test_giao_dien_a14_lop.py` (hai thẻ xem cũ thành các ca của thẻ Kết quả, fixture `mo` thêm tham số `them` và ngữ cảnh trình duyệt dựng tường minh, số khoá i18n 35 thành 25); `test_giao_dien_thu_gon_ket_qua.py` (`tkbPanel` bỏ, chín mục thành tám, mục thay thế `doPhuPanel`); `test_giao_dien_a13_12_tkb.py` (ô tìm nay ở *Theo mã học sinh*).

## 2026-11-02 — A14 — phần A (nền, nhập, API): lớp của học sinh

**Đã merge vào main qua PR #6 (b044c4c, 03/11/2026).**

Mỗi học sinh có thể có "lớp" (vd 10H1A) CHỈ để hiển thị, sắp, lọc, xuất cho giáo viên chủ nhiệm. Thuật toán phân bổ KHÔNG đọc lớp. Phần B (xuất + giao diện) ở nhánh `claude/a14-giao-dien`.

**NGOẠI LỆ BẤT BIẾN 7 (Truong duyệt 02/11/2026).** Hợp đồng cột CSV đổi có chủ đích: cột TUỲ CHỌN `class_id` ngay sau `reserve_group` trong CSV nguyện vọng và CSV chọn thi; Sổ nhập thêm cột "Lớp" (nhãn `cohort`) ngay sau "Họ tên". Không có cột / ô trống thì giữ lớp cũ; lần ghi sau cùng thắng. Không lớp nào thì `thanh_csv` và Sổ xuất ra giống từng byte như cũ.

- **Schema:** `students.class_id TEXT` (NULL = chưa có); `di_tru_schema` bước 7 `ALTER TABLE` có sao lưu `.bak-` khi bảng đã có dữ liệu, chạy lặp an toàn.
- **`chuan_hoa_lop(raw)`** (`rbda_priority_pipeline.py`): NFC, bỏ ký tự vô hình (Cf) và điều khiển (Cc), cắt hai đầu, gộp khoảng trắng liên tiếp, IN HOA; rỗng → None. Không ép mẫu. `LOP_TOI_DA = 50`.
- **Từ vựng:** danh từ thứ sáu `cohort` (vi "Lớp", en "Class") ở `nhan_ws.py`; cấu hình cũ thiếu `cohort` lấy mặc định. Kỹ năng `tao-workspace-tu-raw` nhận `labels.cohort` tuỳ chọn. Bản JS (`i18n.js`, `js/075_workspace.js`) thuộc phần B.
- **Nhập:** `import_preferences_csv`, `import_test_selection_csv` (dài: giá trị không trống đầu tiên); `so_nhap` đọc theo tên cột (Lớp, Mã lớp, Lop, Class, Class ID, class_id, nhãn `cohort`), `doc_so_nhap` → `class_id` (None = sổ không có cột; "" = ô trống), `ghi_so_nhap(co_lop=)`; `tao_so_nhap_mau` luôn có cột Lớp; `export_du_lieu_dau_vao` có cột Lớp khi có em có lớp (hai chỗ trong `api_xuat.py`). Cảnh báo `so_nhap_canh_bao_thieu_lop` {n} chỉ khi Sổ có cột mà n ô trống.
- **API:** `list_students_admin(sort_by, class_id)`, `set_student_class`, `list_classes`, `create_student_if_missing(class_id)`, `submit_test_selection(class_id)` và `submit_preferences(class_id)` (đối số vị trí thứ 3; lớp phải nằm trong `list_classes`, sai → `lop_khong_co_trong_danh_sach`), `get_match_results(class_id, sort_by)`. Mã lỗi mới: `error_saving_student_class`, `error_reading_classes`, `lop_khong_co_trong_danh_sach`, `so_nhap_canh_bao_thieu_lop`.
- **Test mới:** `tests/test_a14_lop_backend.py` (13), `tests/test_a14_lop_nhap.py` (18), `tests/test_a14_tu_vung_cohort.py` (22), `tests/test_a14_sua_sau_soat.py` (26, vòng sửa bên dưới) — gồm các bất biến: `match_results` giống hệt khi có / không lớp; `class_id` không có trong lõi phân bổ ngoài schema / `di_tru_schema` / `chuan_hoa_lop`; đổi lớp không làm `ket_qua_cu`; `run_history` không đụng.
- **Vòng sửa sau soát chéo (Truong duyệt 02/11/2026), commit riêng từng mục:**
  - **A1 — nhãn hai danh từ trùng nhau:** `cau_hinh_ws` từ chối (ném `NhanTrung`, mã `nhan_trung_danh_tu` {a, b, nhan}) cấu hình có hai danh từ cùng nhãn sau strip + casefold, vi và en xét riêng, mọi cặp trong sáu danh từ. Cấu hình ĐÃ LƯU mà trùng vẫn đọc được (`doc_cau_hinh` không kiểm trùng); `so_nhap._khop_cot` gán cột trùng tên theo thứ tự Sổ ghi (Lớp trước Nhóm; chỉ một cột trùng thì là Nhóm như cũ) nên khứ hồi không đảo; nạp Sổ báo `so_nhap_canh_bao_nhan_trung`. Lưu ý: ghi một cấu hình trùng đã lưu từ trước (đổi tên workspace…) cũng bị từ chối cho tới khi đặt lại nhãn.
  - **A2 — `_khoa_lop_tu_nhien`:** chỉ chữ số ASCII 0-9 là số (lớp "10²" không còn làm hỏng `list_classes` / sắp theo lớp). Giữ tên và chữ ký.
  - **A3 — `chuan_hoa_lop`:** NFC, bỏ Cf (U+200B, U+FEFF…) trước khi cắt / gộp / IN HOA.
  - **A4 — giới hạn đầu vào:** `set_student_class`, `submit_*`, `create_student_if_missing` từ chối kiểu không phải str / int / float (`lop_sai_kieu`), bỏ ký tự điều khiển (Cc), > 50 ký tự sau chuẩn hoá → `lop_qua_dai` {toi_da: 50}. Nhập CSV / Sổ không chặn: cắt còn 50 và cảnh báo `canh_bao_lop_bi_cat` {n}.
  - **A5 — `di_tru_schema`:** sao lưu chụp MỘT lần ngay trước việc di trú đầu tiên cần sửa schema (trước chỉ ở bước 7, sau các bước 1 và 6) và chỉ khi đã có dữ liệu; lỗi ghi tệp sao lưu không làm hỏng việc mở workspace.
  - **A6 — tài liệu:** mục này, `CLAUDE_CHI_TIET.md`, tiêu đề `SO_DANG_KY_33_MUC.md`, `TIEN_DO.md`, tệp bàn giao.
  - **C1 — ghi lại cấu hình đã lưu có nhãn trùng (Truong duyệt 03/11/2026):** `ghi_cau_hinh` / `chuan_hoa` / `workspace.tao` nhận `cho_phep_trung_nhu`; cặp nhãn trùng Y HỆT cấu hình đang lưu (hoặc nguồn nhân bản) được để qua, nên đổi tên workspace, cập nhật phần khác và nhân bản (có / không kèm dữ liệu) một workspace cũ trùng nhãn đều chạy, nhãn giữ nguyên. Cặp trùng MỚI hoặc bị đổi vẫn bị `nhan_trung_danh_tu`. Test: `tests/test_a14_sua_sau_soat.py` (6 ca `test_c1_*`).
  - **C2 — Sổ / CSV mẫu tĩnh có cột Lớp MÔ PHỎNG (Truong duyệt 03/11/2026: Sổ mẫu tĩnh có cột Lớp mô phỏng):** script mới `du_lieu_test/them_lop_vao_mau.py` (seed cố định 112026201–204, lớp `10A1` … `12A3`, chạy lại ra đúng cùng byte) chèn cột `class_id` NGAY SAU `reserve_group` trong CSV và dựng lại các Sổ bằng `mau_csv/tao_so_nhap.py` (cột "Lớp" ngay sau "Họ tên"). KHÔNG đụng `bo_sach` và dữ liệu của số liệu đã công bố; `SO_NHAP_CO_LOI_CO_Y.xlsx` giữ bố cục cũ (`LOI_CO_Y` trỏ vào ô cụ thể). `match_results` của mọi bộ giống hệt trước (băm chốt trước khi thêm lớp, có test). Nạp các Sổ mới: không có `so_nhap_canh_bao_thieu_lop`. Tệp đổi băm (chỉ băm TỆP, kết quả xếp không đổi):
    - `mau_csv/SO_NHAP_CLB.xlsx` — sổ mẫu trống có thêm cột Lớp.
    - `mau_csv/vi_du_day_du/SO_NHAP_CLB_vi_du.xlsx`, `mau_csv/vi_du_ca_tuan/SO_NHAP_CLB_vi_du.xlsx`, `du_lieu_test/vi_du_huong_dan/SO_NHAP_VIDU.xlsx` — dựng lại từ CSV có `class_id` (24 / 60 / 10 em, chỉ thêm lớp).
    - `mau_csv/vi_du_day_du/{02_chon_CLB_muon_thi,03_xep_hang_nguyen_vong}.csv`, `mau_csv/vi_du_ca_tuan/{02,03}_….csv`, `mau_csv/{07_chon_club_thi_nhieu_buoi,08_nguyen_vong_nhieu_buoi}.csv`, `du_lieu_test/vi_du_huong_dan/VIDU_{02,03}_….csv` và `.xlsx` — thêm cột `class_id`.
    - Tài liệu khớp: `TAI_LIEU_DU_LIEU.md` (header và cỡ tệp), `mau_csv/HUONG_DAN_SO_NHAP.md`, `mau_csv/HUONG_DAN_CSV.md`, hai `GIAI_THICH.md`. Test mới: `tests/test_a14_mau_co_lop.py` (30 ca). Test cũ sửa có chủ đích: `tests/test_so_nhap.py::test_mau_trong_doc_duoc_va_dung_bo_cuc` (bố cục sổ mẫu), `docs/ke_hoach/CLAUDE_CHI_TIET.md` (173 tệp, 3.253 ca của nhánh A). Việc để sau: skill `sinh-du-lieu-clb` chưa có tuỳ chọn lớp mô phỏng.
- **Test cũ sửa có chủ đích:** `tests/test_ws_nhan.py` và `tests/test_wharton_ma_loi.py` (danh sách danh từ thành sáu); `tests/test_ws_nhan.py` thêm đúng 4 mã lỗi mới vào `MA_MOI_SAU_ANH_CHUP` (theo tiền lệ A13).
- **Test cũ khác sửa có chủ đích (thay đổi đã duyệt: Sổ mẫu có cột Lớp, `get_student_entry_state` thêm `class_id`, thêm 3 tệp test):** `tests/test_ws_so_nhap.py` (3 ca), `tests/test_ws_luat.py`, `tests/test_ws_sua_loi_3.py` (dòng học sinh thêm một ô cho cột Lớp; vị trí NV1 dịch một cột), `tests/test_wharton_kiosk.py` (thêm khoá `class_id`), `docs/ke_hoach/CLAUDE_CHI_TIET.md` (168 → 171 tệp test).

## 2026-11-02 — A14 — phần B (xuất theo lớp và giao diện lớp)

Phần B của mục A14 "Lớp của học sinh" (phần A: cột `students.class_id`, `chuan_hoa_lop`, danh từ `cohort`, các API lớp). Lớp chỉ để hiển thị, lọc, sắp và xuất cho giáo viên chủ nhiệm; thuật toán, `match_results`, `run_history` không đổi.

- **`api_xuat.py`:** trang mới **"Theo lớp"** trong Sổ kết quả, LUÔN có, đứng sau "Theo CLB" (sổ từ 6 thành 7 trang; 8 khi bật điểm quyết tâm). Mỗi lớp một khối (thứ tự tự nhiên: 10A2 trước 10A10), ngắt trang giữa các lớp, khối cuối "Chưa có lớp" nếu có em trống lớp. Không có điểm thi, điểm quyết tâm, số bốc thăm hay diện trúng tuyển; nhiều buổi thì mỗi buổi một cột; em chưa có chỗ tô đỏ. Trang Hướng dẫn thêm một dòng nói trang này không có điểm, gửi giáo viên chủ nhiệm được.
- **`export_theo_lop(output_path="")`:** API mới, ra MỘT THƯ MỤC, mỗi lớp một `.xlsx` một trang, thêm `_chua_co_lop.xlsx` nếu cần; tên tệp qua `_ten_file_an_toan` + `_ten_chua_dung`; đường dẫn theo `_duong_xuat` (đường tuyệt đối đã có thì thành `x (2)`, không ghi đè); chạy dưới `_khoa_xuat`; chưa có kết quả → `xuat_chua_co_ket_qua`, không tạo gì. Trả {thu_muc, n_tep}.
- **Cột "Lớp" ngay sau "Họ tên"** (luôn có, kể cả trống): trang Danh sách (một buổi và bảng thời khoá biểu nhiều buổi, CHỈ bản Excel qua `du["tkb_xlsx"]`), trang "Theo CLB", CSV tổng, CSV `_theo_club`. KHÔNG đổi: CSV thời khoá biểu, CSV từng buổi, CSV số bốc thăm, `export_hoc_sinh_csv`, báo cáo Word.
- **Giao diện:** thẻ Quản lý/Học sinh có cột Lớp, ô lọc (Tất cả / từng lớp / Chưa có lớp), ô sắp theo lớp, ô sửa lớp từng em (`set_student_class`). Thẻ Kết quả có cột Lớp, ô lọc, ô sắp, nút **Xuất theo lớp** (khoá khi chưa có kết quả). Kiosk (thẻ 03) có danh sách thả xuống cố định từ `list_classes`: có lớp thì BẮT BUỘC chọn trước khi Lưu (cả tạo em mới), không có lớp nào thì ẩn. Workspace có ô nhãn thứ 6 cho `cohort`. `i18n.js` thêm `cohort` vào bản JS của danh từ (`NHAN_MAC_DINH`, `CHO_GIU_DANH_TU`); chữ mới ở `i18n.js` (vi + en), `js/075_workspace.js` thêm `cohort` vào `WS_DANH_TU`.
- **Hai thẻ XEM chỉ đọc ở thanh bên (yêu cầu thêm của Truong, thuộc A14):** thẻ **06 "Thành viên {CLB}"** (chọn CLB; nhiều buổi ghi kèm buổi, sắp theo thứ tự ngày rồi tên; bảng STT | Mã | Họ tên | Lớp, dòng đầu "Đã xếp x/y chỗ") và thẻ **07 "Theo {lớp}"** (chọn lớp, gồm "Chưa có lớp"; STT | Mã | Họ tên rồi mỗi buổi một cột theo thứ tự NGÀY, ô trống ghi "—", em chưa có CLB nào tô đỏ; một buổi thì một cột CLB). Chưa chạy xếp: cả hai hiện "chưa có kết quả"; chưa có lớp nào: thẻ 07 hiện dòng nhắc. Chỉ kết quả xếp, không điểm, điểm quyết tâm, số bốc thăm hay diện trúng tuyển. Mã: `js/09_the_xem.js` (mới), `index.html`, `js/01_khung.js` (`TAB_LOADERS`), `js/07_ngon_ngu.js`, `js/08_khoi_dong.js`, `style.css`, `i18n.js` (36 khoá vi + en). Backend `api_bao_cao.py`: `get_thoi_khoa_bieu(search="", class_id=None)` (None = hành vi cũ; `""` = chưa có lớp; mỗi em có `class_id`) và `get_danh_sach_clb` có `class_id` mỗi thành viên.
- **Đổi ngôn ngữ vẽ lại chữ trong các ô thả xuống lớp ở thẻ 03** (dòng "— Chọn lớp —" của kiosk và của ô tạo em mới).
- **`export_theo_lop` lỗi giữa chừng thì xoá thư mục dở do chính lần xuất đó tạo** (không bao giờ thư mục có sẵn; trả `error_exporting_excel`).
- **DUYỆT NGOẠI LỆ TRÙNG KHÍT TỆP XUẤT (Truong duyệt 02/11/2026):** trang **"Theo lớp"** và cột **"Lớp"** LUÔN có trong Sổ kết quả và CSV kết quả (tệp tổng, `_theo_club`) kể cả khi không em nào có lớp (cột trống, trang chỉ có khối "Chưa có lớp"). Sổ kết quả từ 6 thành 7 trang. KHÔNG đổi: `match_results`, CSV thời khoá biểu, CSV từng buổi, CSV số bốc thăm, tệp tổng hợp, `export_hoc_sinh_csv`, báo cáo Word.
- **Vòng sửa sau soát chéo (Truong duyệt, mỗi mục một commit "A14 sửa Bx"):**
  - **B1** `export_theo_lop` trả thêm `ket_qua_cu` như `export_ket_qua`; mỗi tệp lớp và trang "Theo lớp" có dòng đỏ "CHÚ Ý: … có thể đã cũ" khi dữ liệu đã sửa sau lần chạy; giao diện hiện cảnh báo `xuat_kq_cu` như các nút xuất khác.
  - **B2** Kiosk: ô lớp tính là "chưa lưu" (dấu • Chưa lưu cạnh ô, bấm sang em khác / tạo em mới phải bấm hai lần, chặn "Xuất CSV em này"); đổi lại đúng giá trị đã lưu thì hết dấu.
  - **B3** Tên tệp lớp dài (300 ký tự) từng làm hỏng cả lần xuất (`File name too long`): cắt còn ~100 ký tự và ≤200 byte UTF-8 trước `_ten_chua_dung`, vẫn khử trùng; tên thật còn đủ trong tiêu đề khối.
  - **B4** Bỏ `api_xuat._khoa_lop_xuat`; dùng `_khoa_lop_tu_nhien` của phần A. Test chặn mọi hàm riêng trùng tên giữa các mixin; test lớp "10²" (xanh khi có bản sửa `isdecimal` của A).
  - **B5** Dòng nhắc thẻ 07 "chưa có lớp nào" gọi đúng tên thẻ 04 và mục Học sinh như thanh bên bằng chỗ giữ (vi + en), theo nhãn workspace.
  - **B6** `tests/_trinh_duyet.py` tìm Chromium ở `chromium-N/chrome-linux64/chrome` và tệp `chromium` chạy được (trước chỉ `chrome-linux/chrome`, nên test giao diện bị bỏ qua im lặng khi thiếu `RBDA_TEST_CHROMIUM`); hành vi không đổi khi đã đặt biến. Test mới `tests/test_trinh_duyet_tim.py` (7 ca).
  - **B9 (CI của PR #6)** `tests/test_a14_sua_sau_soat.py::test_a5_sao_luu_dung_mot_lan_truoc_buoc_di_tru_dau_tien` dựng CSDL cũ bằng `CREATE TABLE` tường minh, không phụ thuộc phiên bản SQLite: trước đó bỏ liên tiếp hai cột bằng `ALTER TABLE ... DROP COLUMN` trên bảng có chú thích `--` làm SQLite của CI (Linux và Windows, Python 3.11) báo "incomplete input". Mọi assert cũ giữ nguyên; thêm một assert bản sao lưu có dữ liệu (em S1), nên tệp sao lưu rỗng cũng làm test đỏ.
  - **B8 (kiểm cuối của điều phối viên)** Luật văn phong (`tests/test_van_phong_tu_nhien.py`): sửa CHỮ trong `i18n.js`, không sửa test. Bỏ gạch ngang nối câu (dùng dấu chấm, dấu phẩy); lựa chọn rỗng viết "Chọn lớp…" như "Chọn học sinh…" đã có; cột "STT" thành "Thứ tự" (HOA nhấn mạnh bị cấm); ô trống thẻ 07 ghi "—" trực tiếp trong JS như các bảng cũ (bỏ khoá `theolop_o_trong`). `tests/test_diem_chuan.py::test_tep_xuat_tat_tinh_nang_giong_het_truoc` so tên bảy trang tường minh (có "Theo lớp") thay cho `== 6`, giữ ý "Điểm chuẩn" không có khi tắt.
  - **B7** Tài liệu: mục này, `js/_danh_sach.txt` thêm `09_the_xem`, bản ghi bàn giao.
- **Test mới (số ca thật):** `tests/test_a14_lop_xuat.py` (23 ca), `tests/test_a14_the_xem.py` (8 ca, backend + thứ tự tệp JS), `tests/test_giao_dien_a14_lop.py` (24 ca, Chromium), `tests/test_trinh_duyet_tim.py` (7 ca).
- **Test cũ sửa có chủ đích (trang mới luôn có):** `tests/test_so_excel_de_dung.py` (`CAC_TRANG`), `tests/test_ws_nhan.py` (3 ca danh sách tên trang), `tests/test_ws_so_nhap_giao_dien.py` (tiêu đề Sổ mẫu có cột Lớp sau Họ tên; thay đổi đã duyệt của phần A, test trình duyệt nên A chưa chạy), `tests/test_giao_dien_upload.py` (sửa ô theo vị trí D3/E4 thành E3/F4 vì Sổ ví dụ tĩnh có cột Lớp sau Họ tên: NV1 sang cột E, điểm sang F; thay đổi đã duyệt của phần A, mục C2).

## 2026-11-01 — A13.13 (phần tiếp theo) CSDL demo thể hiện điểm quyết tâm + vá đường dẫn cứng

- **`du_lieu_test/tao_db_demo.py`:** mặc định dựng CSDL demo với Wharton BẬT (không ghi `wharton: false`), nạp `SO_NHAP_DQT_120HS_HOP_LE.xlsx` qua `import_so_nhap` (chọn bản 120HS vì giữ nguyên nguyện vọng và điểm thi của `SO_NHAP_MAU_120HS_3BUOI.xlsx`, chỉ thêm điểm quyết tâm MÔ PHỎNG; nhỏ, demo nhanh). Vẫn dừng trước khi chạy phân bổ. Cờ mới `--tat-wharton` dựng y như trước (TEST_01..03, `wharton: false`); cờ `--ra` chọn tệp đầu ra (mặc định giữ chỗ cũ). Đã so với bản dựng ở `cee2940`: 14/15 bảng trùng khít từng dòng, chỉ `workspace_settings` khác (có khoá `wharton=false`) — đúng dự kiến.
- **`du_lieu_test/app_DEMO_da_cham_diem.db`:** commit bản dựng mới (Wharton bật; 3 cảnh báo mức thường `health_oversubscribed_buoi`, 0 nghiêm trọng).
- **Tài liệu đổi lệnh sang `--tat-wharton` (để số cũ tái lập):** `du_lieu_test/SO_LIEU_DA_KIEM_CHUNG.md`, `poster/chup_giao_dien.py` (ảnh poster đứng cạnh số đã công bố nên dựng bản cũ vào thư mục tạm). Lời hướng dẫn cập nhật: `du_lieu_test/README.md`, `TAI_LIEU_DU_LIEU.md`, `poster/DU_LIEU_POSTER.md`, `BAN_GIAO.md`. Không sửa con số nào.
- **`du_lieu_test/do_do_dai_nguyen_vong.py`:** bỏ đường dẫn cứng `/home/user/truong/rbda-kiosk`, tính từ `__file__`; ghi bước chuẩn bị dữ liệu vào docstring (`bo_sach/` có sẵn trong kho, sinh lại bằng `bo_sach/tao_bo_sach.py`). Đầu ra trùng khít bản `cee2940` (đã vá tạm đường dẫn trong worktree).
- **Test:** mới `tests/test_db_demo_wharton.py` (6 ca: bật/tắt, chạy trên bản sao, `luat_xep.wharton`, trùng khít `match_results` seed 42, không còn `/home/user/truong`); `tests/test_a13_13_kiem_nhan.py` thêm `tao_db_demo.py` vào `NGOAI_LE_F1`; `tests/test_rang_buoc_csdl.py` tắt Wharton tường minh trong `_nap_nhieu_buoi` (3 test này đỏ sẵn từ nhánh cha vì dữ liệu CSV không có điểm quyết tâm).

## 2026-11-01 — A13.13 Điểm quyết tâm (Wharton) BẬT mặc định cho workspace trường học

**NGOẠI LỆ BẤT BIẾN 1 (đã duyệt).** Bất biến 1 ("cấu hình mặc định cho kết quả trùng khít với trước khi sửa") bị phá có chủ đích, theo quyết định rõ ràng của Truong. Các bất biến 2–8 vẫn giữ. Tắt RÕ RÀNG (`wharton: false`) thì kết quả, dấu vân tay và `run_history.luat_xep` trùng khít bản trước (đã chạy lại `do_anh_huong_seed.py` và `bao_cao_phan_bo.py`, so với bản gốc: đầu ra giống hệt).

- **Mã:** `cau_hinh_ws.py` — `MAC_DINH_TRUONG_HOC["rules"]["wharton"] = True`. Tổ hợp không bật được (`priority = "tier"` hoặc `score_scope = "per_person"`) mà người dùng KHÔNG ghi rõ `wharton` thì tự tắt (`_chuan_hoa`, và `tron_len` khi cập nhật); ghi rõ `wharton: true` với tổ hợp sai vẫn báo lỗi như cũ.
- **Giữ nguyên có chủ ý:** `rbda_priority_pipeline.LUAT_XEP_MAC_DINH["wharton"] = False`. Đây là mặc định ở tầng thuật toán thuần (gọi `run_full_pipeline`, `luat_xep_de_ghi`… không kèm cấu hình workspace) nên số liệu cũ vẫn tái lập; mặc định BẬT chỉ nằm ở cấu hình workspace.
- **Thông báo:** `wharton_ho_so_chua_hop_le` (`i18n_errors.py` → `tao_i18n_js.py`) nay chỉ cách khắc phục: điền đủ điểm quyết tâm, hoặc tắt "Dùng điểm quyết tâm" trong cấu hình workspace.
- **Tài liệu:** `HUONG_DAN_SU_DUNG.md` (mục "Bật ở đâu"), `mau_csv/HUONG_DAN_SO_NHAP.md`, hai chú thích trong `api_nhap.py`, `rbda_priority_pipeline.py`.
- **Công cụ:** `.claude/skills/soat-ma/scripts/kiem_nhanh.py` (kiểm `trung_khit`) tắt Wharton rõ ràng cho cả hai bản so sánh; không thì kiểm này lặng lẽ so hai kết quả "bị chặn" với nhau. 15 script trong `du_lieu_test/` (và `stress/_chung.py`, `stress/s8_bao_mat.py`, `bo_thu_workspace/tao_bo_workspace.py`) truyền `wharton: false` tường minh để tái lập số liệu cũ (quy tắc 4).

**Ảnh hưởng tới workspace cũ**
- Workspace đã lưu từ phiên bản có khoá `wharton` (A13.2 trở đi) ghi rõ `wharton: false` nên KHÔNG đổi.
- Cấu hình lưu TRƯỚC khi có khoá `wharton`, CSDL chưa có hàng `workspace_settings` (kể cả `app.db` cũ được di trú), và mẫu dựng sẵn "Trường học" nay ĐỌC THÀNH BẬT. Không viết di trú (đúng yêu cầu gốc).
- Hệ quả: dữ liệu mà một quỹ có từ hai CLB trở lên và chưa có điểm quyết tâm bị chặn khi chạy (`wharton_ho_so_chua_hop_le` + `wharton_chua_dung_het`); quỹ chỉ có một CLB được tự điền 100 trong bộ nhớ (quyết định "cách A"). Muốn chạy như cũ: tắt "Dùng điểm quyết tâm" trong cấu hình workspace. Không nới luật kiểm Wharton.
- `run_history.luat_xep` và dấu vân tay của workspace mặc định đổi (có khoá `wharton: true`): kết quả đã chạy trước đó của workspace đọc thành bật sẽ báo "đã cũ".
- Sổ mẫu `mau_csv/SO_NHAP_CLB.xlsx` và hai sổ `vi_du_*` nạp với mặc định mới: các sổ `vi_du_*` chưa điền cột Điểm quyết tâm nên bị chặn khi chạy; tắt rõ ràng thì nạp và chạy trùng khít bộ ba CSV (seed 1, 7, 42).

**Nhóm B (tệp mẫu / ví dụ giao người dùng) — Truong chốt hướng (c), làm xong:**
- **Bộ ví dụ THÊM điểm quyết tâm MÔ PHỎNG hợp lệ** (mỗi quỹ mỗi buổi đủ 100), bằng script có seed cố định `du_lieu_test/them_diem_quyet_tam_vao_mau.py` (không gõ tay; chạy lại ra đúng cùng nội dung): `du_lieu_test/vi_du_huong_dan` (VIDU_03 `.csv`/`.xlsx`, `SO_NHAP_VIDU.xlsx`), `mau_csv/vi_du_day_du`, `mau_csv/vi_du_ca_tuan` (bộ ba CSV + `SO_NHAP_CLB_vi_du.xlsx`), `mau_csv/08_nguyen_vong_nhieu_buoi.csv`. Hợp đồng cột CSV không đổi (chỉ thêm `wp_k` / `<buổi>_wp_k` mà bộ nhập đã hỗ trợ). `mau_csv/tao_so_nhap.py` đọc cột `wp` từ CSV để dựng sổ. Test giữ nguyên assert, chỉ đổi dữ liệu. Kết quả của `vi_du_huong_dan` và `08` không đổi. Riêng `vi_du_day_du`: với điểm quyết tâm, HS024 (mỗi buổi khai 2 CLB không thi, nên ≤ 75 điểm) luôn thua các em chỉ khai một CLB (100 điểm) — bỏ nguyện vọng thứ Hai `clb_bongro` của HS024 trong `tao_bo_mau.py` để đúng một em trắng tay như `GIAI_THICH.md` kể; 23 / 24 em và 1,88 CLB/em giữ nguyên. **Truong đã duyệt 01/11/2026** (thay đổi HS024, mã băm mới của `test_ket_qua_khong_doi[vi_du_day_du]`, và 4 ca test chỉnh theo bộ ví dụ có điểm quyết tâm). Tài liệu cập nhật: `GIAI_THICH.md` (hai bộ), `README.md` của `vi_du_huong_dan`, `HUONG_DAN_SU_DUNG.md`, `TAI_LIEU_DU_LIEU.md`; ghi rõ là dữ liệu MÔ PHỎNG.
- **`bo_sach` (dữ liệu của báo cáo đề tài): GIỮ NGUYÊN dữ liệu.** Mọi nơi chạy bộ này tắt Wharton RÕ RÀNG (`test_bo_sach`, phần `bo_sach` của `test_diem_bat_thuong`, các script `du_lieu_test/`) để số liệu đã công bố tái lập được. Không sửa con số nào trong báo cáo.
- **Skill `sinh-du-lieu-clb`:** mặc định sinh KÈM điểm quyết tâm MÔ PHỎNG hợp lệ (`--diem-quyet-tam hop_le`); thêm cờ `--khong-diem-quyet-tam` để tắt (đầu ra như trước). `SKILL.md` và `TAI_LIEU_DU_LIEU.md` cập nhật.
- **Skill `tao-workspace-tu-raw`** (dữ liệu THẬT, không bịa điểm): spec không ghi `rules.wharton` thì workspace ghi `wharton: false` và báo "Dữ liệu không có điểm quyết tâm nên đã tắt tính năng này" (CLI, `ghi_chu` trong `--json`, `BAO_CAO_SOAT.md`). **Skill `xu-li-raw-forms`** và bộ chuyển Forms mẫu `mau_forms_thi_clb`: sổ không chứa được cấu hình nên báo trong báo cáo/CLI "cần TẮT 'Dùng điểm quyết tâm' trước khi nạp". Test đi theo nhánh này.
- **`du_lieu_test/NHAP_TAY.md`:** thêm Bước 3 "chia điểm quyết tâm" (số MÔ PHỎNG do `random.Random(112026105)` sinh, test canh bảng khớp tài liệu); đánh số lại các bước sau. Bảng kết quả không đổi (mọi em đã thi mọi CLB mình ghi; không có cặp bằng điểm thi) — test canh cả hai cấu hình.
- **CSDL demo:** đã gộp `claude/demo-wharton-va-duong-dan` (merge); `test_csdl_demo_that_duoc_nang_len` xanh với CSDL demo mới.
- **Để sau:** biểu mẫu Google Forms (`tao-google-form-clb`) chưa đổi; việc để sau là thêm phần thu điểm quyết tâm vào biểu mẫu.

**Đính chính phạm vi chạy test (01/11/2026, sau CI):** lần báo "0 đỏ" trước đó chỉ đúng trên danh sách test chọn bằng grep (`wharton|MAC_DINH_TRUONG_HOC|luat_xep|dau_van_tay|trung_khit`); danh sách đó bỏ sót phần lớn các tệp chạy pipeline với dữ liệu không có điểm quyết tâm, nên CI toàn bộ báo thêm 241 ca đỏ (40 tệp). Sửa nhóm A (fixture nội bộ, không phải mẫu giao người dùng): 27 tệp được thêm fixture `api` cục bộ gọi `tat_wharton` (KHÔNG autouse toàn cục, không nới assert, không skip): `test_so_excel_de_dung`, `test_export_ket_qua`, `test_du_lieu_ket_qua`, `test_xoa_du_lieu`, `test_nghich_canh`, `test_api`, `test_bo_kich_tran`, `test_diem_theo_o_tick`, `test_bo_toan_tuan`, `test_xuat_khoa_chua_co_ket_qua`, `test_xuat_du_lieu`, `test_thi_qua_tran_sau_doi_buoi`, `test_nap_diem_tu_file`, `test_diem_bat_thuong`, `test_khoa_hat_giong`, `test_data_durability`, `test_rang_buoc_csdl`, `test_a13_9_stress`, `test_ket_qua_khong_doi` và 9 tệp `test_giao_dien_*` (`chay`, `chon_buoi`, `khoa_hat_giong`, `tom_tat_ket_qua`, `thu_gon_ket_qua`, `danh_sach_clb`, `a13_11_csdl_ban`, `a13_12_tkb`). Thêm một lỗi thật do chính A13.13 gây ra: câu tiếng Việt của `wharton_ho_so_chua_hop_le` có từ "workspace" (bị `test_giao_dien_tieng_viet_sach` bắt) — đổi thành "không gian làm việc". Nhóm B (tệp mẫu / ví dụ giao người dùng, KHÔNG che bằng `tat_wharton`; chờ Truong quyết) còn đỏ có chủ ý; danh sách trong tệp bàn giao `docs/phien/claude__wharton-mac-dinh-bat.md`.

**Kiểm nhận độc lập (phiên cha thiết kế):** `tests/test_a13_13_kiem_nhan.py` (45 ca, nhóm A–F) và `tests/test_giao_dien_a13_13_kiem_nhan.py` (2 ca, nhóm G): đều qua, không phải sửa mã. So hai script đo với bản gốc `cee2940` bằng `git worktree`: `do_anh_huong_seed.py --so-seed 5` và `bao_cao_phan_bo.py` cho đầu ra giống hệt.

**Test** (`tests/test_wharton_mac_dinh_bat.py`, 16 ca mới; helper `tests/_wharton.py::tat_wharton`, KHÔNG autouse). Test cũ sửa, không xoá, không skip: (a) đổi sang mặc định mới + giữ khẳng định cũ dưới dạng ca `wharton: false` tường minh: `test_wharton_luat`, `test_ws_cau_hinh`, `test_ws_api`, `test_ws_sua_loi_2`, `test_ws_so_nhap`, `test_ws_nhan`, `test_so_mau_co_cot_quyet_tam`, `test_wharton_so_nhap`; (b) truyền `wharton: false` ở fixture / đầu test (hành vi cũ làm nền): `test_nhieu_buoi`, `test_wharton_pipeline`, `test_thay_doi_ket_qua`, `test_ws_luat`, `test_ws_sua_loi_3`, `test_diem_chuan`, `test_wharton_{quan_ly,hang_loat,kiosk,khoa,nhap,suc_khoe,dau_cuoi}`, `test_so_nhap_hai_hang`.

## 2026-11-01 — Công cụ phiên (ngoài sổ): sửa test tài liệu sau khi rút gọn CLAUDE.md

- `tests/test_a13_12_tai_lieu.py::_doan_ban_do` đọc "Bản đồ mã" ở `docs/ke_hoach/CLAUDE_CHI_TIET.md` (bảng đã chuyển nguyên văn khỏi `CLAUDE.md` ở `5fd624b`). Trước đó hai ca `test_ban_do_ma_co_nhom_ham_diem_quyet_tam`, `test_ban_do_ma_so_tep_test_la_so_that` đỏ trên `cee2940`. Không đổi mã sản phẩm. `kiem_nhanh.py --co-so cee2940`: 7/7 ĐẠT.
- `TAI_LIEU_DU_LIEU.md` mục 4 nay tả `.claude/settings.json` và hook bàn giao (thêm ở `5fd624b`); `tests/test_tai_lieu_du_lieu.py`: `VANG_MAT_CO_Y` thành tập rỗng. Trước đó `test_nhung_tep_tai_lieu_noi_khong_co_thi_van_khong_co` đỏ trên nhánh này và mọi nhánh tách từ nó.
- Lưu ý khi gộp nhánh `claude/wharton-mac-dinh-bat`: nhánh đó thêm tệp test, nên phải cập nhật số tệp ở dòng `tests/` của bản đồ mã trong `CLAUDE_CHI_TIET.md`.

## 2026-10-28 — A13.12 Sửa Tầng 4 của đợt soát A13 và toàn bộ mục chặn / nên sửa của đợt soát hệ thống nhập

Theo yêu cầu của Truong qua phiên điều phối. Mô phỏng. Tắt Điểm quyết tâm: kết quả trùng khít `e08af78`. Mỗi mục có test đỏ trước, xanh sau (mục chỉ thêm test: ghi rõ). Bảng xử lý từng mục (commit hoặc "không sửa – lý do"): `docs/ke_hoach/BAO_CAO_SOAT_NHAP.md` (cột cuối mỗi bảng) và mục "Vòng sửa A13.12" cuối `docs/ke_hoach/BAO_CAO_SOAT_MA_A13.md`.

**Phần 1 — Tầng 4 (`BAO_CAO_SOAT_MA_A13.md`, Truong đã chốt)**
- **4.5 (`f1292c8`):** `tests/test_wharton_khoa.py::test_loi_o_buoc_nhat_ky_khoa_rollback_ca_giao_dich` làm `_ghi_nhat_ky_wharton("khoa")` ném lỗi SAU khi dòng khoá đã chèn và khẳng định `match_results`, `run_history`, `wharton_lock`, `stb_lock`, nhật ký nguyên vẹn; gây hỏng `rollback()` → `commit()` thì tệp chủ đề nay đỏ. `tests/test_wharton.py::TestKiemHoSo::test_bien_ngan_sach_99_100_101` bắt đột biến `> ngan_sach + 1`. Chỉ thêm test, không đổi mã sản phẩm.
- **4.1 (`047b2cb`):** `CLAUDE.md` bản đồ mã định vị theo TÊN HÀM, không ghi số dòng; thêm hàng "Điểm quyết tâm"; số tệp test thật; `DOI_CHIEU_KHO_MA.md` mục "Cập nhật 28/10/2026". Test `tests/test_a13_12_tai_lieu.py` canh: không số dòng, mọi tên trong dấu huyền đều tồn tại, số tệp test đúng.
- **4.2 (`1ab2174`):** `xu-li-raw-forms/SKILL.md` tả đúng bố cục (sổ mẫu có cột Điểm quyết tâm, sổ của kỹ năng không có); `HUONG_DAN_SU_DUNG.md` "điểm của em khác".
- **4.3 (`56cc766`, `9a19068`):** xoá khoá i18n chết `dc_cot_buoi` (`dc_tooltip_so` đã xoá từ A13.10); test `tests/test_i18n_khoa_dc_khong_chet.py`.
- **Hai chuỗi đổi ngôn ngữ (`fallback_phu_buoi`, `btn_remove_ranked`) (`8021916`):** KHÔNG tái hiện được ở mã hiện tại (đã đúng từ A13.7: `js/07_ngon_ngu.js` gọi lại `renderRankingList()`); chỉ thêm `tests/test_giao_dien_a13_12_ngon_ngu.py` (bỏ dòng đó thì cả hai ca đỏ).

**Phần 2 — `BAO_CAO_SOAT_NHAP.md` (39 mục: 1 chặn, 21 nên sửa, 17 nhỏ)**
- **1.1 CHẶN (`173e017`):** F5 ở chế độ trình duyệt không còn tắt máy chủ. `/__closed__` chỉ đánh dấu; watchdog (kiểm mỗi giây) tắt khi ≥ 4,5 s sau đó không có ping hay kết nối sống mới (`_CHO_SAU_BAO_DONG_SECONDS`). Test: `tests/test_giao_dien_a13_12_f5.py` (Chromium, F5 ×3 rồi gọi API; đỏ trước với `ERR_CONNECTION_REFUSED`), `tests/test_a13_12_browser_host.py`. Chưa thử trên cửa sổ `--app` Edge/Chrome thật.
- **1.2 (`173e017`):** mọi lỗi HTTP trả `errors = [{code, params}]`; 4 mã mới `http_bi_tu_choi`, `http_khong_co_dich`, `http_khong_co_ham`, `http_than_qua_lon`.
- **1.4, 1.5 (`c8f986e`):** cột phụ bên phải nhóm cuối của Sổ hai hàng không làm cả sổ bị từ chối (nhóm cuối rộng bằng nhóm liền trước; cột lạ TRONG nhóm vẫn là lỗi); `re.fullmatch(r"[0-9]+", …)` cho ô điểm quyết tâm khi ghi sổ.
- **Backend (`a6738ca`):** 1.6/3.3 `page` vượt tổng được kẹp về trang cuối ở `list_students_admin`, `list_wharton_admin`, `get_wharton_nhat_ky`; 3.1 `create_student_if_missing` bỏ khoảng trắng đầu / cuối, từ chối mã rỗng (mã mới `student_id_required`); 3.2 `delete_club` sao lưu rồi xoá và trả `n_scores_removed`, `n_tests_removed`, `backup_path` (Truong chọn); 4.1 `delete_workspace` kiểm "đang mở" trong khoá; 4.2 xoá hết workspace thì dựng lại "Trường học"; 4.3/4.4 workspace `priority = tier`: `submit_person_scores`, `get_club_applicants_for_scoring`, `get_scoring_overview` trả `scoring_not_per_slot` (Truong chọn: không chắn `per_person`); 4.5 mã không băm được thì bỏ qua mục đó; 4.6 `export_workspace` lùi về thư mục gốc chương trình; 2.7 bộ nhớ xuất nhận keyword; 2.8 bỏ trần 1.000 bản của `duong_dan_khong_de`; 2.9 số âm dạng chuỗi (`-1,5`) không thêm dấu nháy; 1.10 `api_nhap._doc_diem` / `_o_excel_thanh_chu` là CHÍNH `so_nhap.doc_diem` / `o_thanh_chu`. Test: `tests/test_a13_12_backend.py` (38 ca).
- **Kiosk (`15eabd9`):** 2.2 ô tự điền 100 (ô bị khoá) không gửi lên khi Lưu; 1.8/2.4 ô tự điền không còn báo "Chưa lưu" giả; 1.7/2.3 mốc "đã lưu" và dòng thông báo theo bản chụp LÚC BẤM; 1.9/2.6 xoá em đang mở dọn sạch Bước 3, xếp hạng, mốc, hẹn giờ; 2.5 chọn em khác xoá dòng "Đã lưu" của em trước; đồng bộ trang. **Bốn test cũ sửa có duyệt (Truong chọn A):** `tests/test_giao_dien_wharton.py::test_luu_thieu_40_…`, `test_o_chua_luu_hien_dau_chua_luu_…`, `test_bo_clb_o_buoc_2_…`, `test_nhieu_buoi_moi_buoi_…` (sau Lưu, CSDL không còn dòng 100 tự điền; ô tự điền không hiện "Chưa lưu"). Test mới: `tests/test_giao_dien_a13_12_nhap.py` (7 ca).
- **Quản lý và workspace (`dd94e50`):** 3.2 toast xoá CLB nêu số điểm / ô tick đã xoá và tên tệp sao lưu; 3.4 sau thao tác đổi dữ liệu (xoá một, phóng, mở khoá…) màn sửa không điền lại chữ cũ (`loadAdminWharton(giuTrang, giuChu)`); 3.6 tìm TKB không khớp giữ ô tìm; 3.9 chi tiết điểm chuẩn dùng `callApiMoiNhat`; 3.10 lưu / xoá CLB làm mới bảng tải theo buổi; 4.8 tạo workspace mà mở lỗi thì bấm "Tạo" lại chỉ thử mở lại; 4.10 wizard chặn nhãn bắt đầu bằng `= + - @` (khoá mới `ws_v_cong_thuc`). Test: `tests/test_giao_dien_a13_12_ql_diem_chuan.py`, `_ql_wharton.py`, `_tkb.py`, `_ws.py`.
- **Không sửa:** 3.8 (đo 800 × 20: mỗi hàm đọc ≤ 0,05 s), 4.7 (tên workspace không vào ô Excel nào; chặn sẽ từ chối tên hợp lệ), 4.9 (cần giao diện mới, ngoài ít mã). **Đã sửa trước đó:** 1.3 (A13.9 `1dac117`), 2.1 (A13.8 `04740a5`), 3.5 (A13.8 `a710a31`), 3.7 (A13.8 `d4dc297`).
- **Mã lỗi / khoá mới:** `http_bi_tu_choi`, `http_khong_co_dich`, `http_khong_co_ham`, `http_than_qua_lon`, `student_id_required` (thêm vào `MA_MOI_SAU_ANH_CHUP`, sinh lại `i18n_loi.js`); khoá giao diện `toast_club_deleted_removed`, `ws_v_cong_thuc`.
- **CI Windows (`e1f6d56`) và `ws_v_cong_thuc` (`2f313ec`):** `chan_doan` chuẩn hoá `\r\n` trước khi so mục trùng; `sinh_du_lieu_diem_quyet_tam.py` và `kiem_nhanh.py` reconfigure stdout/stderr utf-8, `kiem_nhanh` thêm `errors="replace"`; chuỗi `ws_v_cong_thuc` không còn " - " đứng riêng. Test giả lập: `tests/test_a13_12_windows.py` (CRLF, cp1252). Chưa có Windows thật để xác nhận.
- **Kiểm (28/10/2026):** toàn bộ test có Chromium, `-rs`, phủ **92,98 %**: 3.051 qua, 1 bỏ qua (cần người dùng thường trên POSIX), 2 ca đỏ ở `tests/test_i18n_sync.py` do lượt chạy trùng lúc sửa `i18n_errors.py` (chưa sinh lại `i18n_loi.js`); chạy lại tệp đó sau khi sinh lại: 9 qua. Lượt chạy này có trước ba commit cuối (`4d02c6d`, `2f313ec`, `e1f6d56`); các tệp test liên quan đã chạy lại riêng: 135 qua (`test_a13_9_stress`, `test_du_lieu_mau_diem_quyet_tam`, `test_skill_soat_ma`, `test_a13_12_windows`) và 25 qua (`test_van_phong_tu_nhien`, `test_i18n_sync`, `test_giao_dien_a13_12_ws`). `kiem_nhanh.py --co-so e08af78`: **7/7**, trùng khít 15 ca. `ruff check .` sạch.

## 2026-10-28 — A13.11 Sửa 4 phát hiện N1–N4 của đợt stress test (trên đỉnh A13.9)

Theo danh sách Truong chọn trong phiên điều phối (`docs/ke_hoach/VAN_DE_STRESS_TEST.md`, N1–N4). Mô phỏng. Test mới: `tests/test_a13_11_stress.py`, `tests/test_giao_dien_a13_11_csdl_ban.py` (mỗi mục đỏ trước, xanh sau). Không đụng màn Điểm chuẩn (phiên A13.10).
- **N1 (`902cb6b`, `02c3089`):** đường xuất tuyệt đối là THƯ MỤC có sẵn → lỗi mới `xuat_duong_la_thu_muc` (`LoiDuongXuat` ở `api_workspace.py`; mọi hàm xuất và `export_workspace` trả lỗi có tên, không đẻ tệp `x (2)` cạnh thư mục). Phản hồi chỉ mang TÊN thư mục, không lộ đường dẫn máy (s8 T7 sạch).
- **N2 (`442725f`):** nạp Sổ / CSV ghi MỘT dòng `wharton_nhat_ky` (`nguon = nap_tep`, `hanh_dong = luu_hang_loat`, `student_id` rỗng, `moi_json = {so_em_doi, so_dong_nap}`) thay vì một dòng mỗi em; không em nào đổi điểm thì không ghi gì; vẫn chỉ ghi thêm, trong cùng giao dịch. Giao diện thẻ Quản lý hiện dòng tóm tắt (`wh_nk_luu_hang_loat`, `wh_nk_tom_tat`). s6 phần B (100 vòng nạp-xoá-nạp, 800 em): `app.db` 16,7 → **1,66 MB**, sao lưu 158 → **16,1 MB**.
- **N3 (`49c7319`):** `_BUSY_TIMEOUT_MS` 15.000 → 3.000; `err()` đổi MỌI lỗi có `detail` là "database is locked / busy" thành `csdl_dang_ban` (một chỗ, phủ hàng trăm khối `except`); `get_data_health_report` báo ngay; `run_pipeline` dừng với `csdl_dang_ban` khi bước sao lưu gặp CSDL bận (không chạy tiếp thiếu lưới an toàn; lỗi sao lưu khác vẫn không chặn); giao diện: "Kiểm tra dữ liệu" và "Chạy sắp xếp" nói "CSDL đang bận" thay vì "chưa hợp lệ" / "không thành công" (`coLoiCsdlBan` ở `js/00_nen.js`); ô cảnh báo dữ liệu và thống kê tổng quan vốn đã hiện đúng. s3 phép D: `list_students_admin` 15,0 → **3,0 s**, `reset_data` 15,0 → **3,0 s**, `run_pipeline` 17,6 → **3,0 s**, `submit_preferences` / `import_so_nhap` 15,0 → 2,5 s; tất cả `csdl_dang_ban`, CSDL không đổi, mở khoá xong chạy lại bình thường.
- **N4 (`2fb9680`):** NGUYÊN NHÂN (đo bằng `server`/`browser` tách tiến trình): KHÔNG phải vẽ DOM và không phải một lời gọi chậm — từng hàm đọc chỉ 10 – 50 ms khi chạy riêng, nhưng thẻ Kết quả bắn 13 lời gọi đọc cùng lúc và chúng tranh GIL (mỗi bước `sqlite3` nhả rồi giành lại GIL), nên trong máy chủ `get_match_results` mất 3,1 s, `get_em_chua_co_cho` 3,6 s. Sửa: `PipelineAPI._xep_hang_doc` xếp hàng mọi hàm đọc (`get_*`, `list_*`, `check_*`, `xem_truoc_*`) bằng một RLock `_cong_doc`; ghi vẫn dùng `_khoa_ghi`, không bị chặn. 5.000 × 100: lần đầu mở thẻ Kết quả **13,6 s → 1,06 s**; trang chậm nhất của danh sách học sinh **6,5 s → 0,34 s** (không trang nào > 1 s). 800 × 20 không chậm đi (`--nhanh`: mở thẻ Kết quả lớn nhất 500 → 249 ms; mỗi trang trung vị 92 → 91 ms).
- **Test cũ sửa có duyệt (Truong chọn A, 28/10/2026), do N2:** `tests/test_wharton_nhat_ky.py::test_nap_tep_ghi_nguon_nap_tep` (chờ MỘT dòng `("nap_tep", "luu_hang_loat", None, None, {so_em_doi: 1, so_dong_nap: 1})`; nạp lại y nguyên vẫn không ghi thêm) và `tests/test_wharton_quan_ly_dau_cuoi.py::test_kich_ban_dau_cuoi` (một dòng `luu_hang_loat` thay 15 dòng `luu`, hai chỗ).
- **Lỗi xuất không lộ đường dẫn máy (Truong chọn, 28/10/2026):** `error_exporting_csv`, `error_exporting_excel`, `so_nhap_mau_loi` và `export_workspace` trước đây đưa `str(e)` (có tên tệp / đường dẫn máy) vào `detail`. Nay `detail` chỉ là kiểu lỗi + lý do của hệ điều hành (`FileNotFoundError: No such file or directory`); đường dẫn đầy đủ vào `loi_ung_dung.txt` (`XuatKetQuaMixin._chi_tiet_loi_xuat`). Test: `tests/test_a13_11_stress.py` (nhóm `n1b`, 9 ca).
- **Kiểm:** `kiem_nhanh.py` 7/7. Toàn bộ test có Chromium, `-rs`, phủ 92 %: 2.938 qua, 2 đỏ (hai ca trên), 1 bỏ qua (cần người dùng thường trên POSIX). `ruff check .` sạch.

## 2026-10-28 — A13.10 Nhãn "Xét điểm thi / Xét điểm quyết tâm" và thiết kế lại màn Điểm chuẩn

Theo yêu cầu của Truong (duyệt ba điểm: sửa bộ chọn test giao diện cũ; biểu đồ chỉ khối Điểm chuẩn tự đổi nền tối vì ứng dụng chưa có giao diện tối chung; EN dùng "commitment points" trong cả khối). Chỉ đổi cách hiện; API `get_diem_chuan` / `get_diem_chuan_clb`, schema, hợp đồng cột CSV, thuật toán và kết quả xếp KHÔNG đổi. Mô phỏng.
- **1. Nhãn hiển thị:** "Tầng 1" thành "Xét điểm thi" / "Exam-based", "Tầng 2" thành "Xét điểm quyết tâm" / "Commitment points" ở giao diện (`i18n.js`, khoá `dc_*`, VI và EN), tệp xuất Excel (`api_xuat.py`: tiêu đề cột và mô tả trang Điểm chuẩn) và hướng dẫn (`HUONG_DAN_SU_DUNG.md`, `README.md`, `TAI_LIEU_DU_LIEU.md`, `GIAI_THICH_DE_HIEU.html`, `BAO_CAO_CACH_CHAY.html`, `mau_csv/vi_du_day_du/GIAI_THICH.md`). Nơi cần danh từ thì ghi "nhóm xét điểm thi / nhóm xét điểm quyết tâm". Mã, biến, cột, mã lỗi giữ `tier`, `tang1`, `tang2`. Chưa đổi: `poster/`, chú thích trong `.py`, `BAN_GIAO.md` và các tài liệu kế hoạch nội bộ.
- **2a. Bảng tổng** (`js/05_quan_ly.js`, `veTongQuanDiemChuan`): hai cột điểm chuẩn riêng, mỗi ô một thanh SVG (thang điểm thi 10 / 100 tự chọn theo dữ liệu, điểm quyết tâm 0 đến 100); bỏ dòng chữ nhỏ dưới tên CLB (mã `dc-phu`).
- **2b. Đơn và chỗ (làm lại sau góp ý của Truong: bản đầu khó hiểu):** cột "Đơn và chỗ" có nhãn mức bằng chữ (`dc-chip`: Đủ chỗ / Đông / Rất đông, `data-muc` = `thap` / `vua` / `cao`, ngưỡng đơn / chỗ 1 và 2), "N đơn · M chỗ" có đơn vị, và một thanh chung một thang cho cả bảng gồm ba phần: đơn nằm trong số chỗ (xám đậm), đơn vượt chỗ (màu theo mức), chỗ còn trống (khung rỗng); chú giải ba phần và một câu giải thích ba mức. Bỏ thanh tối đa 5 lần chỗ có vạch mốc và các khoá `dc_ti_le_thap/vua/cao`; khoá mới `dc_muc_*`, `dc_don_chu`, `dc_bar_*`, `dc_muc_giai_thich`. Thay chấm đỏ.
- **2c. Chi tiết một CLB:** histogram và dải chấm cũ gộp thành MỘT SVG beeswarm (`veChiTietDiemChuan`, `svg[data-bieu-do=chi-tiet]`): chấm cùng điểm xếp cột không chồng nhau, vạch chuẩn ghi số, vùng nhạt bên phải vạch là vùng được nhận, chấm đặc xanh được nhận / chấm rỗng xám không được nhận, chú giải ba mục, tooltip và bảng chữ ẩn giữ nguyên. Xoá `veCotPhanBoQuyetTam`, `veDaiChamQuyetTam`, `dcCotTronTren` và khoá i18n không còn dùng (`dc_cot_chuan`, `dc_nong`, `dc_cot_tieu_de`, `dc_truc_y`, `dc_tooltip_khoang`, `dc_tooltip_so`); khoá mới `dc_ti_le_*`.
- **Sáng / tối, chuyển động** (`style.css`): màu qua biến; `prefers-color-scheme: dark` (và `[data-theme=dark]`) chỉ đổi khối Điểm chuẩn sang nền tối; hiệu ứng chấm vào dần chỉ chạy khi `prefers-reduced-motion: no-preference`. Không thư viện ngoài.
- **Test mới:** `tests/test_giao_dien_a13_10_nhan.py` (5 ca: nhãn VI / EN, khoá `dc_*`, tài liệu) và `tests/test_giao_dien_a13_10_diem_chuan.py` (9 ca: hai cột, bỏ chữ phụ, nhãn mức / đơn vị / thang chung của cột Đơn và chỗ, một SVG, chấm không chồng, chú giải và tooltip, reduced-motion, chế độ tối, EN). **Test cũ sửa có duyệt:** `tests/test_giao_dien_diem_chuan.py` đổi bộ chọn (`svg[data-bieu-do=cot|cham]`, `#dcCot`, `#dcCham` thành `svg[data-bieu-do=chi-tiet]`, `#dcBieuDo`; hai test (a), (b) gộp một); `tests/test_diem_chuan.py` đổi chữ tiêu đề cột Excel.
- **EN: một tên "commitment points" cho toàn giao diện (Truong yêu cầu, chỉ chữ giao diện):** mọi "preference point(s)" trong `i18n.js` (18 chỗ) và thông báo lỗi EN `i18n_errors.py` (24 chỗ, sinh lại `i18n_loi.js`) đổi thành "commitment point(s)" (tab Quản lý, bước 3 nhập tại chỗ, nút lưu / mở khoá / xoá, tên tính năng ở workspace, lỗi nhập). "Preference(s)" nghĩa là nguyện vọng giữ nguyên. Sổ nhập: `so_nhap.py` nhận thêm tên cột "commitment points" (vẫn nhận "preference points" cũ). Sáu test giao diện cũ đổi chữ EN mong đợi; test mới `test_en_moi_cho_deu_la_commitment_points_khong_con_preference_points`. Không đổi mã, schema, tài liệu.
- **Ảnh trước / sau:** `docs/anh/a13_10/{truoc,sau}_{vi,en}_{sang,toi}.png` từ `du_lieu_test/SO_NHAP_DQT_120HS_HOP_LE.xlsx`, seed 3, chụp bằng `docs/anh/a13_10/chup_anh.py`. Ảnh "trước" có "Tầng 1/2" vì chụp từ bản gốc; ứng dụng chưa có giao diện tối chung nên ảnh "tối" chỉ khác ở khối Điểm chuẩn.
- **Kiểm (28/10/2026):** toàn bộ test có Chromium, `-rfs`, phủ 92,57 %: 2.911 qua, 3 bỏ qua (numpy ×2, POSIX ×1), 4 ca đỏ ở `test_giao_dien_tro_nang.py` (WCAG đọc mã màu cuối cùng của từng biến trong `style.css`, nên bảng màu tối của khối Điểm chuẩn bị tính nhầm); đã sửa bằng cách đặt màu tối ở biến `--dcd-*` rồi gán qua `var()`, chạy lại các tệp đọc `style.css` (57 qua) và các tệp Điểm chuẩn (37 qua). `kiem_nhanh.py` (`--co-so 167be48`, trước A13.10): trước khi rebase 6/7 (12 lỗi `ruff`, tất cả trong `du_lieu_test/stress/*` của phiên stress test); sau `git pull --rebase` lên A13.11: **7/7**, trùng khít 15 ca; chạy lại 100 ca giao diện / điểm chuẩn / WCAG sau rebase, qua cả.

## 2026-10-28 — A13.9 Sửa 9 vấn đề từ đợt stress test

Theo danh sách Truong đã chốt (mục 1–9; #10 numpy không làm). Mô phỏng. Tắt Điểm quyết tâm: kết quả trùng khít `e08af78` (`kiem_nhanh.py --co-so e08af78`, 15 ca, 3 bộ × 5 seed). Test mới: `tests/test_a13_9_stress.py` (mỗi mục đỏ trước, xanh sau).
- **1. CSDL bận:** mã lỗi mới `csdl_dang_ban` (`CsdlBan`, con của `CauHinhHong`, nên mọi nơi đang dừng vẫn dừng; `loi_cau_hinh(e)` chọn mã). `connect_db(cho_khoa_ms=)`; `cau_hinh_ws.CHO_KHOA_DOC_CAU_HINH_MS = 2500`. Tệp: `rbda_priority_pipeline.py`, `cau_hinh_ws.py`, `api_workspace.py`, `api*.py`, `i18n_errors.py`, `i18n_loi.js`. Lưu ý: `run_pipeline` vẫn chờ tới 15 s ở bước sao lưu (cố ý: rút ngắn là bỏ qua sao lưu khi khoá ngắn).
- **2, 3, 5. `browser_host.py`:** `_Handler.timeout = 45`; `_token_khop` so token trên byte (token không ASCII ở tiêu đề / `?t=` → 403); `loi_ngoai_du_kien` chỉ trả tên kiểu ngoại lệ, thông điệp thật nằm ở `loi_ung_dung.txt`.
- **4. `chan_doan.py`:** `loi_ung_dung.txt` trần `TRAN_LOG_UNG_DUNG_BYTE` = 1.000.000, cắt xuống 75 % giữ phần cuối ở ranh giới mục; bỏ mục trùng hệt mục ngay trước (khác giờ). Log khởi động không đổi.
- **6. `api_xuat.py`:** `_duong_xuat` với đường tuyệt đối cũng đi qua `duong_dan_khong_de` (kể cả `kem_duoi`): `x (2).xlsx`. Áp cho mọi hàm xuất và `export_workspace`.
- **7. `workspace.py`:** `nhap_zip` — `TRAN_SO_TEP_ZIP = 1000`, `TRAN_GIAI_NEN_BYTE` hạ 500 → 200 MB, từ chối tên trùng (chuẩn hoá dấu phân cách, hoa/thường), kiểm NUL trên `orig_filename` (trước đây `zipfile` cắt tên nên kiểm NUL không bao giờ bắt được).
- **8. Sổ rỗng:** `so_nhap.py` bỏ lỗi `so_nhap_khong_co_clb`; `api_nhap.py` báo `so_nhap_canh_bao_khong_co_clb` / `so_nhap_canh_bao_khong_co_hs`, bỏ bước nạp CLB khi sổ không có CLB; `run_pipeline` sau đó chạy được.
- **9. Skill `sinh-du-lieu-clb`:** quá 20 CLB tự sinh "CLB Chuyên đề N"; ≤ 20 giữ đúng từng byte (băm 6 cấu hình so với `0f13771`).
- **Test cũ (Truong chọn 1A, 2A, 28/10/2026):** thêm 3 mã vào `MA_MOI_SAU_ANH_CHUP` (`tests/test_ws_nhan.py`); hai test sửa có duyệt — `test_nap_xuat_ca_hiem.py::test_khong_con_tep_cua_lan_xuat_truoc` gọi thẳng `_ghi_bo_csv` hai lần trên cùng đường (qua `export_csv` giờ ra `x (2).csv`, không còn ghi đè tại chỗ); `test_so_nhap.py::test_ma_trong_dung_lai_clb_cung_ten_va_bao_clb_ngoai_so` thêm một em vào sổ để không dính cảnh báo sổ rỗng.
- **Kiểm:** `kiem_nhanh.py` 7/7. Toàn bộ test có Chromium, `-rs`, phủ 93 %: 2.902 qua, 2 đỏ trước khi sửa hai test trên (chạy lại hai tệp đó: 95 qua), 1 bỏ qua (cần người dùng thường trên POSIX). `ruff check .` sạch. **Chưa làm:** chạy lại s3/s8 `--nhanh` và cột "Đã sửa ở commit" — `VAN_DE_STRESS_TEST.md`, `BAO_CAO_STRESS_TEST.md` và kịch bản s3/s8 chưa có trên nhánh (Truong chọn 4A: chờ đẩy lên rồi làm).

## 2026-10-28 — A13.8 Sửa 12 lỗi từ đợt soát A13

Theo danh sách Truong đã chốt (báo cáo `docs/ke_hoach/BAO_CAO_SOAT_MA_A13.md`, mục "Vòng sửa A13.8"). Mô phỏng. Tắt Điểm quyết tâm: kết quả, dấu vân tay, run_history trùng khít `e08af78` (`kiem_nhanh.py`: 15 ca, 3 bộ × 5 seed).
- **2.1 + 3.2:** khoá đang bật và em đã có điểm thì `submit_preferences` / `submit_test_selection` trả `wharton_da_khoa` (gửi lại đúng danh sách cũ vẫn ok); nạp CSV / Sổ nhập bỏ qua em đó, cảnh báo `csv_wharton_khoa_giu_nguyen`; kiosk vô hiệu hai nút lưu kèm ghi chú. Tệp: `api_quan_ly.py`, `api_nhap.py`, `js/04_nhap_tai_cho.js`, `index.html`, `i18n.js`, `i18n_errors.py`. Test: `test_a13_8_khoa_nguyen_vong.py`, `test_giao_dien_a13_8_khoa.py`. **Hai test cũ sửa** (`tests/test_wharton_khoa.py`: nạp tệp khi khoá, cửa xoá khi khoá) vì mã hoá hành vi tỉa mà quyết định này đổi.
- **2.2:** docstring bốn API đúng thực tế; `HUONG_DAN_SU_DUNG.md` ghi "thẻ Quản lý cần người giám sát máy". Không PIN.
- **2.3:** `_trang_diem_chuan` ghi lý do lên trang và `export_ket_qua` trả `canh_bao` (`xuat_diem_chuan_loi`). Test: `test_a13_8_xuat_diem_chuan.py`.
- **3.1, 3.3, 3.4:** `js/05_quan_ly.js` chỉ ẩn tab khi `wharton_chua_bat`, lỗi khác hiện thông báo; tắt tính năng không gọi `list_wharton_canh_bao` / `get_diem_chuan` (cờ `WHARTON_BAT` đặt ở `js/075_workspace.js`); `style.css` `#dcKhongXet`. Test: `test_giao_dien_a13_8_quan_ly.py`.
- **2.4:** `phong_wharton_hang_loat` một giao dịch, đọc lại điểm hiện tại (`ly_do = "da_doi"`), rollback toàn bộ kèm `backup_path`; `_luu_wharton` tách `_luu_wharton_cur`. Test: `test_a13_8_phong_mot_giao_dich.py`.
- **2.5:** `_ngu_canh_diem_chuan` đọc trong một giao dịch (`load_wharton_kem_doc_them`, hàm mới ở `rbda_priority_pipeline.py`; hàm cũ giữ nguyên). Test: `test_a13_8_diem_chuan_mot_giao_dich.py`.
- **2.6, 2.7, 2.8:** `so_nhap.py` — cột W của sổ mẫu chỉ khi workspace bật được (`wharton_bat_duoc`); hằng `CHO_CHEN_GHI_CHU_W` thay việc dò "Bước 5."; test so `lam_tron_100` với `phong_theo_ti_le`. Test: `test_a13_8_so_mau.py`.
- **1.1 `submit_club_scores` (Truong chọn B, 28/10/2026):** lượt không lưu và không xoá được dòng nào vì ô điểm sai (`nan`, `inf`, `"1e999"`, `-1`, chữ) trả `ok=false`, `errors` liệt kê từng (student_id, giá trị) bằng `score_not_a_number` / `score_negative`; lượt lẫn ô đúng và sai vẫn lưu phần đúng, `ok=true` + `warnings` như cũ. `js/06_cham_diem.js` tô đỏ các ô sai cả khi thất bại. **Test cũ sửa có duyệt** (`tests/test_diem_bat_thuong.py`, đúng các ca một-ô-sai): `test_man_hinh_cham_diem_tu_choi_diem_am`, `test_hai_duong_nhap_cung_mot_luat_voi_diem_am`, `test_gia_tri_khong_doc_duoc_thi_khong_ghi_de_diem_cu`, `test_diem_am_viet_bang_dau_phay_van_bi_chan`; ca mới thêm ở cuối tệp. `js/06_cham_diem.js` hiện thông báo vàng liệt kê hết các ô sai khi lượt thất bại (nên test giao diện `test_o_bi_bo_qua_duoc_to_do_va_khong_bao_xanh` giữ nguyên). Hai test cũ ở `tests/test_wharton_khoa.py` (lỗi 2.1) cũng được Truong đồng ý giữ nguyên bản sửa.
- **Kiểm:** toàn bộ test có Chromium, `-rs`, độ phủ 92,47 %: 2.859 qua (sau khi sửa 1 ca giao diện chấm điểm, đã chạy lại riêng và qua), 3 bỏ qua (numpy ×2, POSIX ×1; không ca giao diện nào bị bỏ qua). `ruff check .` sạch.

## 2026-10-28 — Z-SOAT Skill `soat-ma`: soát mã trước khi push

Theo yêu cầu của Truong (28/10/2026, "làm bước cuối" của đợt soát A13). Mã mục `Z-SOAT` do Claude đề xuất, chưa có trong sổ đăng ký 33 mục (quy ước khác thì đổi tên). Đây là lần duy nhất đợt soát được thêm mã; KHÔNG sửa lỗi nào trong `docs/ke_hoach/BAO_CAO_SOAT_MA_A13.md` (sẽ làm ở A13.8, dùng chính skill này).

- **Tệp mới:** `.claude/skills/soat-ma/SKILL.md` (luật không subagent / chỉ báo cáo, phạm vi diff so với `main`, cách ghi phát hiện, checklist bốn tầng viết tổng quát kèm bài học rút từ đợt soát A13, lệnh, mẫu báo cáo); `.claude/skills/soat-ma/scripts/kiem_nhanh.py` (một lệnh, bảy mục in ĐẠT / KHÔNG ĐẠT: `ruff`, `chu_cam`, `ma_loi_js`, `i18n_loi_khop`, `i18n_khoa`, `trung_khit` so với `main` 3 bộ × 5 seed, `khong_sua_nhat_ky`; chỉ thư viện chuẩn, `ruff` là công cụ ngoài đã có ở requirements-dev; mục không chạy được tính KHÔNG ĐẠT kèm lý do, không bỏ qua im lặng); `tests/test_skill_soat_ma.py`.
- **Tệp sửa:** `CLAUDE.md` — đúng MỘT dòng mới ở "Quy tắc làm việc" (quy tắc 8: "Trước khi push: chạy skill `soat-ma`"); bản đồ mã KHÔNG đụng (để A13.8).
- **Không đổi** mã sản phẩm, schema, hợp đồng cột CSV, hay kết quả xếp (bất biến 1–8 giữ nguyên). Skill KHÔNG vào `mau_forms_thi_clb/dong_goi_skill.py` (danh sách đó chỉ đóng .zip cho người dùng cuối); đăng ký theo kiểu của `sinh-du-lieu-clb` và `tao-workspace-tu-raw`: nằm trong `.claude/skills/`, có test riêng.
- **Test mới (45 ca):** `tests/test_skill_soat_ma.py` — mỗi mục một ca ĐẠT và các ca KHÔNG ĐẠT dựng trong thư mục tạm (xưng hô cấm ở VI / EN / lỗi / HTML, "Wharton" lộ ra chữ, mã lỗi lạ ở `.js` và `.html`, `i18n_loi.js` lệch và thiếu, khoá thiếu một ngôn ngữ hay rỗng, `DELETE` / `UPDATE` / `DROP` một dòng và nhiều dòng trên bảng dấu vết, tên bảng nằm trong danh sách `_RESET_BANG`-kiểu, hai bản mã khác thứ tự ưu tiên cho kết quả lệch, nhánh so sánh không có); khung `SKILL.md`, dòng trong `CLAUDE.md`, skill không nằm trong gói zip; và MỘT ca chạy script thật trên kho thật (năm mục nhanh phải ĐẠT: ai thêm xưng hô cấm, mã lỗi lạ, khoá i18n lệch hay xoá nhật ký thì test đỏ).
- **Chạy trên kho thật:** `kiem_nhanh.py` 7/7 ĐẠT (so với `main` và so với `e08af78`; trùng khít 15 ca). Hai điều chỉnh ghi trong mã và SKILL.md: chữ trong phần tử có `data-i18n` ở `index.html` là chữ dự phòng (có "em" từ trước A13) nên không soát lần hai; mã `loi_giao_dien_ngoai_du_kien` (từ trước A13) trùng một khoá UI nên được chấp nhận.
- **Kiểm toàn bộ (28/10/2026, Chromium thật, `-rs`):** 2.806 qua, 3 bỏ qua (thiếu `numpy` ×2; cần người dùng thường trên POSIX ×1; không ca giao diện nào bị bỏ qua) — 2.761 của A13.7 cộng 45 ca mới. `ruff check .` sạch.

## 2026-10-27 — A13.7 Sổ nhập mẫu luôn có cột Điểm quyết tâm

Theo quyết định của Truong (27/10/2026): sổ MẪU luôn có cột "Điểm quyết tâm" kèm ghi chú "chỉ dùng khi bật tính năng". Không đổi mặc định `rules.wharton` (vẫn tắt), thuật toán, schema, hợp đồng CSV. Các đường ghi sổ khác (xuất dữ liệu đầu vào, ba skill, `du_lieu_test/`) giữ hành vi cũ.
- **Mã:** `so_nhap.ghi_so_nhap(..., luon_co_cot_w=False)` (mặc định = hành vi cũ; `True` thì `co_w` bật dù workspace tắt, trừ điểm theo người); `so_nhap.huong_dan(cfg, ghi_chu_cot_w)` thêm đoạn ghi chú trong sheet Hướng dẫn (chữ qua biến nhãn); `tao_so_nhap_mau` (`api_xuat.py`) và `mau_csv/tao_so_nhap.py` (mẫu trống và hai sổ `vi_du_*`) truyền `True`. Sinh lại ba sổ trong `mau_csv/`; các sổ trong `du_lieu_test/` (kịch bản đổi luôn chúng sang hai hàng) khôi phục bằng `git checkout`.
- **Khi tắt tính năng mà sổ có cột:** ô trống bỏ qua hoàn toàn; ô có số chỉ báo cảnh báo `csv_wp_bo_qua`, không chặn; không có dòng `wharton_bids`. `match_results` của sổ ví dụ trùng khít nạp bộ ba CSV cũ (seed 1, 7, 42).
- **Test mới (19 ca):** `tests/test_so_mau_co_cot_quyet_tam.py`.
- **Test cũ được sửa (Truong đã duyệt, 27/10/2026), chỉ hai kỳ vọng trong `tests/test_ws_so_nhap.py`:** `test_api_company_xuat_mau_roi_nap_lai` (hàng 1 của sổ mẫu là `["Nguyện vọng 1", None, None, "Nguyện vọng 2"]` thay vì `["Nguyện vọng 1", None, "Nguyện vọng 2"]`) và `test_api_mau_truong_hoc_giong_het_truoc_day` (`3 * 15` ô ở hàng 2 thay vì `2 * 15`). Lý do: đó đúng là thay đổi được chọn, sổ mẫu có ba cột mỗi nhóm. Không test nào bị `skip` hay nới.
- **Giao diện (`browser_host`):** workspace mặc định, bấm "Tải sổ nhập mẫu" ra sổ có cột ở 15/15 nhóm; nạp `vi_du_day_du` và chạy xếp xong, không lỗi JS.
- **Kiểm toàn bộ cho A13.6 và A13.7 (27/10/2026, Chromium thật, `-rs`):** 2.761 qua, 3 bỏ qua (thiếu `numpy` ×2; cần người dùng thường trên POSIX ×1; không ca giao diện nào bị bỏ qua), `ruff check .` sạch, độ phủ 92,37 % (CI đòi 85 %). Sau đó chỉ sửa chữ ở tài liệu; các test đọc CHANGELOG / TIEN_DO / sổ đăng ký / HUONG_DAN_SO_NHAP chạy lại (2.468 qua) và xanh.

## 2026-10-27 — A13.6 Dữ liệu mẫu có Điểm quyết tâm (vòng 6)

Thêm bộ sổ nhập mẫu có Điểm quyết tâm (trong mã: `wharton`, cột CSV `wp_k`), sinh lại được bằng một lệnh, và cho kỹ năng `sinh-du-lieu-clb` sinh điểm khi được yêu cầu. Mọi số liệu là dữ liệu MÔ PHỎNG. Không đổi thuật toán, schema, hợp đồng CSV, định dạng sổ; không thêm thư viện. Mặc định của kỹ năng (`--diem-quyet-tam khong`) cho đầu ra cũ từng ô.
- **Sáu tệp** trong `du_lieu_test/`: `SO_NHAP_DQT_{120HS,800HS}_{HOP_LE,CO_LOI,TRONG}.xlsx`. NHỎ (120 em, 3 buổi) giữ nguyên nguyện vọng và điểm thi của `SO_NHAP_MAU_120HS_3BUOI.xlsx`; LỚN (800 em, 20 CLB, 4 buổi) sinh bằng `sinh_ngau_nhien` (seed 8002026). Điểm chia kiểu TRỘN (`don_dau`, `deu`, `all_in`, `ngau_nhien`; seed 27102026), làm tròn theo phần dư lớn nhất, hoà theo mã CLB.
- **`CO_LOI`:** năm loại lỗi (`thieu`, `thua`, `ngoai_nguyen_vong`, `tang_lech`, `toan_0`), 3 em mỗi loại ở bản nhỏ, 8 ở bản lớn, ghi trong `DQT_BANG_LOI.json` (kèm mã lỗi, quỹ, buổi mà bước Kiểm tra dữ liệu phải báo). Vì sổ chỉ có một ô điểm cạnh mỗi nguyện vọng và tầng do ô tick thi quyết định, `ngoai_nguyen_vong` thể hiện bằng điểm đặt cạnh ô nguyện vọng trống (phần mềm bỏ ô đó lúc nạp, quỹ còn thiếu) và `tang_lech` bằng một quỹ chung cho cả CLB có thi lẫn không thi của một buổi.
- **Kỹ năng:** `sinh_du_lieu.py` thêm `--diem-quyet-tam {khong,hop_le,co_loi,trong}`, `--kieu-chia {tron,don_dau,deu,all_in,ngau_nhien}` (cho `ngau`, `tao`), lệnh `ap` (áp điểm lên sổ có sẵn), `ap_diem_quyet_tam`, `soat_diem_quyet_tam` (`soat` tự soát hồ sơ điểm nếu sổ có điểm), `lam_tron_100`. Ghi sổ vẫn qua `so_nhap.ghi_so_nhap`. `SKILL.md` thêm mục "Điểm quyết tâm"; hai skill còn lại không đổi.
- **Script:** `du_lieu_test/sinh_du_lieu_diem_quyet_tam.py` (sinh sáu tệp và hai JSON `DQT_BANG_LOI.json`, `DQT_KIEU_CHIA.json`).
- **Tài liệu:** `du_lieu_test/README.md`, `TAI_LIEU_DU_LIEU.md` (bản dán `SKILL.md` và mục 5.3b), `docs/ke_hoach/TIEN_DO.md`, mục A13 của `SO_DANG_KY_33_MUC.md`.
- **Test mới (43 ca):** `tests/test_du_lieu_mau_diem_quyet_tam.py` (nạp 6 tệp; HOP_LE chạy xếp ok, có điểm chuẩn, mọi quỹ đúng 100; CO_LOI bị chặn đúng em đúng loại; TRONG không có `wharton_bids`, tự điền như cũ, kiosk nhập được; tắt tính năng thì `match_results` trùng khít với cùng sổ bỏ cột điểm, seed 1, 7, 42 ở cỡ nhỏ và seed 42 ở cỡ lớn; bản nhỏ giữ nguyên nguyện vọng và điểm thi; sinh lại ra đúng nội dung ô; kỹ năng). Không sửa test cũ nào.
- **Thử qua giao diện:** nạp `SO_NHAP_DQT_120HS_HOP_LE.xlsx` bằng `browser_host`, bật tính năng, chạy xếp (88/120 em được xếp, seed 42), tab Điểm chuẩn có bảng và biểu đồ, không lỗi JS.
- **Kiểm toàn bộ (27/10/2026, Chromium thật):** lần chạy đầy đủ 2.741 qua, 3 bỏ qua (thiếu `numpy` ×2; cần người dùng thường trên POSIX ×1; không ca giao diện nào bị bỏ qua), 1 đỏ: `test_tai_lieu_du_lieu::test_toan_van_skill_md_con_dung` (bản dán `SKILL.md` trong `TAI_LIEU_DU_LIEU.md` thiếu mục mới). Đã sửa tài liệu, chạy lại bốn tệp liên quan (69 ca) xanh; chưa chạy lại toàn bộ sau sửa tài liệu. `ruff check .` sạch; độ phủ 92,34 % (CI đòi 85 %).

## 2026-10-27 — A13.5 Sửa 5 việc từ báo cáo đóng vai

Sửa các vấn đề #1 đến #5 của `docs/ke_hoach/BAO_CAO_DONG_VAI_DIEM_QUYET_TAM.md` (#6, #7 để sau), cộng một lỗi chập chờn của vòng 4 và đóng vai lần 2. Tắt `rules.wharton` thì kết quả, dấu vân tay và `run_history` y hệt trước vòng 5 (bất biến 1): 15 lần chạy (3 bộ dữ liệu x 5 seed, `PipelineAPI.run_pipeline`) so với bản `d85fe2c`, `match_results` từng dòng, `run_history.luat_xep` và mã băm dấu vân tay GIỐNG HỆT (chỉ cột thời điểm chạy `luc` khác, đúng bản chất); `TestTrungKhit` qua. Không đụng thuật toán, `api.py`, schema, STB, thứ tự 5 bước.
- **Lỗi chập chờn của vòng 4 (Bước 0b):** `test_tieng_anh_chu_cua_khoi_doi_theo_va_khong_con_chu_co_dau` hỏng 1/20 lần. Nguyên nhân: đổi ngôn ngữ thì khối Điểm quyết tâm ở tab Quản lý nạp lại qua nhiều lời gọi API, và chữ cũ còn trên màn hình tới khi từng lời gọi về. Nay khối giữ dữ liệu lần vẽ gần nhất (`whBoNho`) và vẽ lại ngay khi đổi ngôn ngữ (`veLaiWhTuBoNho`, `js/05_quan_ly.js`). Sau sửa: 20/20 xanh. Kiosk Bước 3 đã vẽ lại ngay từ trước.
- **#1 Lỗi chặn gọn (`js/02_van_hanh.js`):** khung lỗi chỉ còn một dòng tóm tắt (`wharton_tom_tat_chua_hop_le`), 5 em đầu (mỗi em một dòng gộp mọi lỗi), "và M ... khác" và nút "Mở danh sách cần xử lý" (sang tab con Điểm quyết tâm, bộ lọc "chỉ hồ sơ có vấn đề" đã bật). Bước "Kiểm tra dữ liệu" trong danh sách bước cũng chỉ còn câu tóm tắt (`chuLoiBuocGon`, phát hiện khi đóng vai). Hợp đồng `{ok, data, errors}` KHÔNG đổi (bất biến 6): backend vẫn trả đủ mọi lỗi; gộp theo em làm ở JS bằng `params.student_id`.
- **#2 Hai nút hàng loạt:** "Tải danh sách cần sửa" (`export_wharton_can_sua`, `api_xuat.py`: Excel gồm mã, họ tên, buổi, quỹ, tổng hiện tại, thiếu, thừa, câu lỗi; không đổi điểm nào) và "Phóng cho đủ 100 theo tỉ lệ" (`phong_wharton_hang_loat`, `api_quan_ly.py`). Hàm thuần `phong_theo_ti_le(diem, ngan_sach=100)`: làm tròn theo phần dư lớn nhất, hoà phần dư xét theo MÃ CLB tăng dần, không nhận thứ hạng nguyện vọng (bất biến 2), không phụ thuộc thứ tự dict, tổng 0 trả `None`. Phải gõ `PHONG`; sao lưu trước; mỗi em qua `_luu_wharton(..., "quan_ly")` nên có kiểm khoá, kiểm hồ sơ và nhật ký giá trị cũ / mới; em tổng 0 (`tong_0`) hoặc còn lỗi khác (`loi_khac`) được bỏ qua và liệt kê; đang khoá thì `wharton_da_khoa`.
- **#3 Tab con của tab Quản lý:** CLB · Học sinh · Điểm quyết tâm · Điểm chuẩn · Dữ liệu. Hai tab điểm chỉ hiện khi bật tính năng (tắt thì ba tab con, nội dung y như cũ). Nhớ tab đang mở bằng `localStorage` (có `try/catch`; không đọc được thì mở tab đầu); `role="tablist"` / `tab` / `tabpanel`, `aria-selected`, phím mũi tên, Home, End. Id phần tử bên trong giữ nguyên.
- **#4 Khoá xuất khi chưa có kết quả (TOÀN ứng dụng, NGOÀI PHẠM VI A13, theo yêu cầu của Truong):** `export_ket_qua` và `export_csv` từ chối với `xuat_chua_co_ket_qua` TRƯỚC khi tạo tệp (`_chua_co_ket_qua`, cùng phép đo với `get_trang_thai_ket_qua`); ô xuất kết quả ở thẻ Kết quả bị khoá kèm dòng vàng (`khoaXuatKetQua`). Xuất dữ liệu đầu vào, Sổ nhập mẫu và hồ sơ học sinh dùng như cũ.
- **#5 Thông báo (TOÀN ứng dụng, NGOÀI PHẠM VI A13, theo yêu cầu của Truong):** nguyên nhân thông báo "Xong: ..." sau khi nạp Sổ "không tự tắt": mã cũ ĐÃ tự đóng thông báo thường sau `min(10000, 4000 + 40 x độ dài)` ms (khoảng 7 giây; `test_giao_dien_chay` canh), không phải thiếu hẹn giờ. Điều người đóng vai thấy là thông báo nằm lại vài giây giữa các ảnh chụp và vùng thông báo ở góc trên phải đè lên tiêu đề trang. Quy tắc mới (`js/00_nen.js`, `style.css`): thành công tự đóng sau 6 giây, câu dài thêm thời gian, tối đa 10 giây; rê chuột hoặc có tiêu điểm thì tạm dừng đếm; lỗi và cảnh báo giữ tới khi bấm ×; thành công kèm cảnh báo (`opts.canhBao`) tách thành thông báo xanh tự đóng và thông báo vàng giữ; vùng thông báo ở góc dưới phải, không nhận chuột ngoài từng thông báo; `prefers-reduced-motion` bỏ hiệu ứng; `aria-live` `polite` cho thông báo thường và `assertive` kèm `role="alert"` cho lỗi. Chữ của thông báo không đổi.
- **Mã lỗi mới:** `xuat_chua_co_ket_qua`, `wharton_phong_sai_xac_nhan`, `wharton_da_phong`, `wharton_tom_tat_chua_hop_le` (thêm vào `MA_MOI_SAU_ANH_CHUP`, `tests/test_ws_nhan.py`).
- **Test mới (60 ca):** `test_wharton_hang_loat` (21), `test_giao_dien_thong_bao` (11), `test_giao_dien_quan_ly_tab_con` (9), `test_giao_dien_loi_chan_gon` (6), `test_xuat_khoa_chua_co_ket_qua` (6), `test_giao_dien_khoa_xuat` (5), cộng hai test đổi ngôn ngữ khi lời gọi API còn treo (`test_giao_dien_wharton_quan_ly`, `test_giao_dien_wharton`).
- **Test cũ đã sửa theo ngoại lệ:** thêm thao tác bấm sang đúng tab con ở `test_giao_dien_diem_chuan`, `test_giao_dien_wharton_quan_ly`, `test_giao_dien_diem_quyet_tam_gon`, `test_giao_dien_xoa_du_lieu`, `test_giao_dien_ux_xuat`, `test_giao_dien_xuat_du_lieu`, `test_giao_dien_doi_ngon_ngu`, `test_khoi_dong_backend`, `test_giao_dien_sua_loi_p1`; xuất kết quả khi chưa có kết quả: `test_so_excel_de_dung` (`test_chua_chay_thi_van_xuat_duoc` đổi thành kiểm bị từ chối; `test_qua_nhieu_clb_khong_vuot_gioi_han_ngat_trang_cua_excel` thêm một em và chạy xếp) và `test_giao_dien_chay` (`test_loi_goi_phan_loi_hien_cau_tieng_viet` chạy xếp trước khi bấm xuất). Không test nào bị `skip` hay nới.
- **Kiểm toàn bộ (27/10/2026):** 2.699 qua, 3 bỏ qua (thiếu `numpy`; cần người dùng thường trên POSIX), không có test giao diện nào bị bỏ qua; `ruff` sạch; độ phủ 92,34 % (CI đòi 85 %).
- **Đóng vai lần 2** (có sửa mã với lỗi mức "chặn"): `docs/ke_hoach/BAO_CAO_DONG_VAI_DIEM_QUYET_TAM.md`, mục "Lần 2 (27/10/2026)". Còn lại: #6, #7, biểu mẫu Google, mô phỏng VISEF, ngưỡng điểm tối thiểu, giải trình từng em.

## 2026-10-25 — A13.4 Giao diện Điểm quyết tâm và điểm chuẩn

Đổi tên hiển thị, đổi Sổ nhập sang hai hàng tiêu đề, thêm điểm chuẩn từng CLB (API, tab Kết quả, tab Quản lý, trang trong tệp xuất, ba biểu đồ SVG ngoại tuyến) và dọn gọn các màn của tính năng.
Tắt `rules.wharton` thì kết quả, dấu vân tay và `run_history` y hệt trước vòng 4: 15 lần chạy (3 bộ dữ liệu x 5 seed) so từng dòng `match_results` GIỐNG HỆT bản `4c448ae`; sổ Excel kết quả so từng ô cũng giống hệt. Mọi số liệu trong test là dữ liệu MÔ PHỎNG.
- **Tên hiển thị (Điểm quyết tâm; trong mã: wharton):** tiếng Việt "Điểm quyết tâm", tiếng Anh "Preference points" ở `i18n.js`, `i18n_errors.py` (sinh lại `i18n_loi.js`), Sổ nhập, tệp xuất, `HUONG_DAN_SU_DUNG.md`. Giữ nguyên tên hàm, bảng, mã lỗi `wharton_*`, khoá `rules.wharton`, cột CSV `wp_k`, id HTML.
- **Sổ nhập hai hàng (đổi hợp đồng, bất biến 7):** sheet học sinh luôn có hai hàng tiêu đề (hàng 1 ô gộp "Nguyện vọng k"; hàng 2 "CLB", "Điểm thi", "Điểm quyết tâm" khi bật), cột đầu gộp dọc, dữ liệu từ hàng 3, sheet CLB một hàng. Nạp đọc ba dạng (một hàng cũ, một hàng có "Điểm W k", hai hàng), nhận dạng bằng hàng 1. Cột lệch nhóm báo `so_nhap_cot_lech_nhom` / `so_nhap_nhom_thieu_cot` (sheet, cột, nhóm) và không nạp gì. CSV không đổi. `so_nhap.py` vẫn chạy một mình. Sổ mẫu trong `mau_csv/` sinh lại; `du_lieu_test/` giữ nguyên dạng một hàng.
- **Ba skill** `sinh-du-lieu-clb`, `xu-li-raw-forms`, `tao-workspace-tu-raw`: cập nhật SKILL.md (script đã ghi sổ qua `so_nhap.ghi_so_nhap` nên tự theo bố cục mới); chạy thử sinh sổ 60 em rồi `import_so_nhap` thành công.
- **Điểm chuẩn:** `tinh_diem_chuan` (hàm thuần, ở `api_quan_ly.py`), API `get_diem_chuan` và `get_diem_chuan_clb` (chỉ quản trị; kiosk không có đường gọi), trang "Điểm chuẩn" trong sổ Excel kết quả (chỉ khi bật). Tầng 2: điểm hiệu lực thấp nhất đã được nhận; tầng 1: điểm thi thấp nhất kèm điểm quỹ 1 của em cuối; tách suất thường và suất dự trữ theo `matched_tier`; CLB còn chỗ ghi 0 kèm số chỗ còn.
- **Giao diện:** mục "Điểm chuẩn" ở tab Kết quả luôn đóng mỗi lần vào thẻ (không nhớ trạng thái); khối chi tiết ở tab Quản lý; ba biểu đồ SVG (cột phân bố, dải chấm, bảng tổng quan) chọn màu theo kỹ năng dataviz, có tiêu đề, chú giải, bảng chữ ẩn, không tải gì từ mạng. Dọn gọn: hai khung Bước 3 cạnh nhau (màn hẹp xếp dọc) kèm thanh tiến độ, ô sai tô màu và dòng lỗi tại chỗ, giải thích sau nút (i); khối Quản lý có mục "Thao tác khác" đóng sẵn (mở khoá, xem nhật ký, xoá tất cả), bộ lọc một hàng; công tắc workspace một dòng ngắn kèm nút (i).
- **Test mới (110 ca):** `test_diem_quyet_tam_chu` (18), `test_so_nhap_hai_hang` (20), `test_diem_chuan` (53), `test_giao_dien_diem_chuan` (11), `test_giao_dien_diem_quyet_tam_gon` (8).
- **Test cũ đã sửa theo ngoại lệ:** chữ "Wharton" trong `test_giao_dien_wharton.py`, `test_giao_dien_wharton_quan_ly.py`, `test_ws_wharton_giao_dien.py`; tiêu đề và toạ độ Sổ nhập một hàng trong `test_so_nhap.py`, `test_wharton_so_nhap.py`, `test_ws_so_nhap.py` (kèm làm mới bản chụp `tests/du_lieu_ws/so_nhap_truoc_khi_co_cfg.json`: chỉ sheet học sinh và sheet hướng dẫn đổi, sheet CLB giống hệt), `test_ws_so_nhap_giao_dien.py`, `test_giao_dien_upload.py`. Ngoài ngoại lệ, buộc phải thêm bước "mở mục Thao tác khác" vào ba test của `test_giao_dien_wharton_quan_ly.py` (mục đóng sẵn theo yêu cầu thiết kế); `tests/test_ws_nhan.py` thêm hai mã mới vào danh sách cho phép.
- **Kiểm toàn bộ (27/10/2026):** lần chạy đầu 2.636 xanh, 3 đỏ, 3 bỏ qua; đã xử lý cả 3 (một câu `ORDER BY buoi` thiếu `COLLATE THU_TU_BUOI` ở `get_diem_chuan`; hai test cũ theo ngoại lệ: chữ "Wharton" trong `test_wharton.py` và tiêu đề Sổ một hàng trong `test_so_nhap.py`), chạy lại các tệp liên quan 288 ca xanh. Tổng sau sửa: 2.639 xanh, 3 bỏ qua (2 do thiếu `numpy`, 1 do cần người dùng thường trên POSIX; không ca giao diện nào bị bỏ qua, 278 ca giao diện dùng Chromium thật), `ruff check .` sạch, độ phủ 92,42 % (sàn CI: 85 %), `TestTrungKhit` 7/7.
- **Đóng vai người dùng** (chỉ báo cáo, không sửa mã): `docs/ke_hoach/BAO_CAO_DONG_VAI_DIEM_QUYET_TAM.md`.

## 2026-10-25 — A13.3 Quản lý điểm Wharton

Thêm khối **Điểm Wharton** vào thẻ Quản lý (chỉ hiện khi workspace bật `rules.wharton`): bảng điểm, sửa từng em, xoá, cảnh báo hồ sơ có vấn đề; kèm nhật ký và khoá riêng.
Tắt Wharton thì thẻ Quản lý, mọi API cũ, kết quả, dấu vân tay và `run_history` y hệt trước vòng 3 (bất biến 1). Mọi số liệu trong test là dữ liệu MÔ PHỎNG.
- **Quyết định đã chốt (25/10/2026):** (1) nhật ký mọi lần ghi hoặc xoá điểm: lúc nào, nguồn (`quan_ly`, `kiosk`, `nap_tep`, `xoa_du_lieu`, `he_thong`), tên tài khoản máy
  (`getpass.getuser()`, lỗi thì rỗng), giá trị cũ và mới; không bao giờ bị xoá hay ghi đè, kể cả `reset_data`. (2) Khoá Wharton RIÊNG (không dính STB): lần chạy xếp thành công
  khi Wharton bật tự khoá, kể cả chạy riêng một số buổi; đang khoá thì mọi cửa GHI điểm trả `wharton_da_khoa`; mở bằng `mo_khoa_wharton("MO")`. (3) Các cửa xoá dữ liệu
  vẫn chạy khi khoá nhưng ghi nhật ký; `reset_data` mở luôn khoá Wharton. (4) Chỉ hiện khi bật Wharton. (5) Màn dành cho quản trị. (6) Giữ STB; thứ tự 5 bước pipeline không đổi.
- **Sửa "cách A" (Bước 2, Truong đã duyệt):** `submit_wharton` chỉ ghi ô em đã GỬI (ô 100 tự điền chỉ có trong bộ nhớ), nên thêm CLB thứ hai vào quỹ đó sau này thì hồ sơ bị coi là
  chưa chia thay vì "hợp lệ" nhờ một ô em chưa từng đặt; cảnh báo sau khi nạp tệp (`_soat_ho_so_wharton`) cũng tự điền trong bộ nhớ như pipeline và báo cáo sức khoẻ dữ liệu.
- **Hai bảng mới** trong `DEFAULT_SCHEMA` (chỉ `CREATE TABLE IF NOT EXISTS`, không vào `_BANG_RANG_BUOC`; `di_tru_schema` chạy lặp an toàn): `wharton_nhat_ky(id, luc, nguon, nguoi, hanh_dong, student_id, cu_json, moi_json)`,
  không khoá ngoại, `nguon` bị CHECK; `wharton_lock(id = 1, is_locked, locked_at, unlocked_at)`. Không câu `DELETE` / `UPDATE` nào chạm nhật ký.
- **API mới** (`api_quan_ly.py`): `list_wharton_admin`, `list_wharton_canh_bao`, `get_wharton_nhat_ky`, `admin_save_wharton` (dùng lại lõi `_luu_wharton` với `submit_wharton`), `clear_wharton`
  (một em, hoặc tất cả khi gõ `XOA`, có sao lưu), `mo_khoa_wharton`, `get_wharton_lock_status`; `get_student_entry_state` có thêm cờ `khoa` trong khoá `wharton`. `_ho_so_wharton_tat_ca` là MỘT hàm đọc
  một lần, dùng chung cho bảng điểm, danh sách cảnh báo và `get_data_health_report` (số liệu báo cáo không đổi).
- **Cửa có nhật ký:** `submit_wharton` (`kiosk` / `luu`), `admin_save_wharton` (`quan_ly` / `luu`), nạp tệp kể cả Sổ nhập (`nap_tep` / `luu`), tỉa trong `submit_preferences` (`kiosk` / `tia_nguyen_vong`),
  `reset_student_entry` (`kiosk` / `xoa_mot_em`), `delete_student` (`quan_ly` / `xoa_mot_em`), `delete_club` (`quan_ly` / `xoa_theo_clb`, mỗi em một dòng), `reset_data` (`xoa_du_lieu` / `xoa_tat_ca`, một dòng tổng),
  `clear_wharton`, khoá sau khi chạy (`he_thong` / `khoa`) và mở khoá (`mo_khoa`). Nhật ký nằm trong CÙNG giao dịch với thao tác. Cửa ghi có kiểm khoá trong giao dịch ghi: `submit_wharton`, `admin_save_wharton`,
  `clear_wharton`, nạp cột `wp_*` (nguyện vọng vẫn nạp, phần điểm bị bỏ kèm cảnh báo `wharton_da_khoa`).
- **Pipeline** (`api.py`, chỉ bước 5/6): đặt khoá trong cùng giao dịch ghi `run_history` khi Wharton bật; thứ tự năm bước không đổi; khoá và nhật ký không vào dấu vân tay.
- **Giao diện:** `js/04_nhap_tai_cho.js` tách `whartonVeKhung` / `whartonThuThapTu` / `whartonChuoiTu` / `whartonGiuTamTu` dùng chung (hành vi kiosk không đổi) và Bước 3 chỉ đọc khi khoá;
  `js/05_quan_ly.js` khối mới (bảng, lọc, phân trang, cảnh báo, màn sửa, nhật ký, hộp xác nhận `MO` / `XOA`); `index.html`, `style.css`, `i18n.js` (vi/en).
- **Mã lỗi** (`i18n_errors.py` rồi `python tao_i18n_js.py`, `i18n_loi.js` chỉ thêm dòng): `wharton_da_khoa`, `wharton_mo_khoa_sai_xac_nhan`, `wharton_xoa_sai_xac_nhan`, `wharton_da_xoa`,
  `wharton_da_mo_khoa`, `error_wharton_quan_ly`; thêm vào `MA_MOI_SAU_ANH_CHUP` của `tests/test_ws_nhan.py`.
- **Test cũ đã sửa theo ngoại lệ A.3:** `tests/test_wharton_kiosk.py::test_tu_dien_khi_quy_chi_co_mot_clb` (ô tự điền không còn được ghi, Bước 2) và
  `tests/test_wharton_kiosk.py::test_bat_wharton_trang_thai_co_khoa_wharton_dung_dang` (khoá `khoa` do vòng này cố ý thêm). `tests/test_ws_nhan.py`: chỉ thêm 6 mã vào danh sách cho phép.
- **Test mới (141 ca):** `test_wharton_cach_a` (6), `test_wharton_nhat_ky` (22), `test_wharton_khoa` (21), `test_wharton_quan_ly` (23), `test_wharton_quan_ly_ghi` (21),
  `test_wharton_quan_ly_dau_cuoi` (1), `test_giao_dien_wharton_quan_ly` (10, Chromium thật), cộng 37 ca vòng 3 trong `test_wharton_ma_loi`.
- **Trùng khít (bất biến 1):** Wharton tắt: 15 lần chạy `run_pipeline` (3 bộ trong `du_lieu_test/do_anh_huong_seed.BO_DU_LIEU` × seed 1, 7, 42, 3, 11) cho `match_results` đầy đủ cột (1.350 dòng),
  `dau_van_tay_chay` và `run_history.luat_xep` GIỐNG HỆT bản chụp lấy trước khi sửa (đỉnh vòng 2, `a8b077d`); `tests/test_nhieu_buoi.py::TestTrungKhit` 7/7 xanh. Toàn bộ: 2.529 ca xanh, 3 ca bỏ qua (2 do thiếu
  `numpy`, 1 do cần người dùng thường trên POSIX; không ca giao diện nào bị bỏ qua, 212 ca giao diện chạy bằng Chromium thật), `ruff check .` sạch, độ phủ 92,34 % (sàn của CI: 85 %). Một ca trợ năng
  (`test_giao_dien_tro_nang::test_moi_o_nhap_deu_co_ten_doc_duoc`) bắt được hai ô gõ chữ xác nhận thiếu tên đọc được; đã sửa bằng `aria-label` qua `i18n.js`.
- **Cần biết:** ở màn (kiosk và thẻ Quản lý) khung chỉ có một CLB tự điền 100 và khoá ô; giao diện gửi cả ô đó khi bấm Lưu nên server GHI ô đó (đúng với "ô người dùng gửi thì được ghi"). Cách A (không ghi ô tự điền)
  vì vậy giữ trọn với gọi API trực tiếp, nạp tệp và Sổ nhập; đường bấm Lưu trên giao diện vẫn ghi ô 100 như vòng 2 (`js/04_nhap_tai_cho.js` ngoài phạm vi vòng này để sửa phần thu thập).

## 2026-10-25 — A13 Điểm Wharton: pipeline tự điền quỹ một CLB trong bộ nhớ (theo quyết định của Truong, cách A)

Quỹ (mỗi buổi) chỉ có MỘT CLB mà em chưa đặt điểm: lúc chạy xếp và lúc lập báo cáo sức khoẻ dữ liệu, `api.py` gọi `tu_dien_wharton_mot_clb`
trong bộ nhớ TRƯỚC `kiem_ho_so_wharton` / `diem_wharton_hieu_luc`. Không ghi `wharton_bids`; kết quả vẫn tất định (hàm thuần của nguyện vọng,
ô tick và điểm đã lưu, đều nằm trong dấu vân tay). Quỹ đã có khoá (kể cả 0) hoặc có từ hai CLB mà chưa chia thì vẫn bị chặn. Tắt Wharton: không đổi.
Test mới (5 ca, trong `tests/test_wharton_pipeline.py`): chạy được khi chưa lưu, CSDL không đổi, bằng kết quả khi đã lưu 100, không che lỗi thật,
sức khoẻ dữ liệu cùng cách tính. Sửa mục 14 của `HUONG_DAN_SU_DUNG.md` cho khớp.

## 2026-10-24 — A13 Điểm Wharton (vòng 2: lưu trữ, nhập liệu, kiosk, pipeline)

Làm tiếp mục A13 theo quyết định của Truong: chỉ bật được khi `priority` là `score` / `score+tier` và `score_scope` là
`per_slot`; hồ sơ Wharton sai CHẶN cả lần chạy ở bước Kiểm tra dữ liệu, trước khi bốc hay khoá STB; nhập bằng tệp (CSV, Sổ
nhập) và bằng một màn kiosk; lưu tầng lúc nhập; mặc định **TẮT** — mọi hành vi, tệp, dấu vân tay và kết quả giống hệt trước
vòng 2 (bất biến 1). Giữ STB (không SHA-256, không `public_value`; bất biến 3 nguyên). Mọi số liệu trong test là dữ liệu
MÔ PHỎNG. Ghi hợp đồng cột vào sổ đăng ký TRƯỚC khi làm (bất biến 7).
- **Bảng `wharton_bids(student_id, club_id, tier, points)`** trong `DEFAULT_SCHEMA` (khoá chính `(student_id, club_id)`, `tier IN (1, 2)`,
  `points >= 0`, khoá ngoại tới `students`, `clubs`); bảng mới hoàn toàn nên chỉ cần `CREATE TABLE IF NOT EXISTS`, không vào
  `_BANG_RANG_BUOC`. `tier` = quỹ lúc NỘP (1 = lúc ghi em đang tick thi CLB đó). Đổi ô tick sau khi chia điểm thì hồ sơ thành chưa
  hợp lệ (`wharton_ngoai_tap`); phần mềm KHÔNG tự chuyển điểm sang quỹ kia. Dọn ở mọi cửa xoá: `delete_student`, `delete_club`,
  `reset_student_entry`, `reset_data` (`_RESET_BANG`), `submit_preferences` (bỏ CLB thì xoá điểm CLB đó), `seed_sample_data`; nạp CSV
  nguyện vọng cũng dọn dòng của CLB bị bỏ.
- **Thay đổi hợp đồng cột (bất biến 7), chỉ khi workspace bật Wharton:** CSV nguyện vọng thêm `wp_k` đi cặp `pref_k`, `<buoi>_wp_k`
  đi cặp `<buoi>_pref_k`, và cột `wp` cho dạng dài (ghép theo HẬU TỐ SỐ, không theo vị trí); Sổ nhập thêm cột "Điểm W k" ngay sau
  "Điểm k" (kèm kiểm số nguyên ở Excel, màu riêng, đoạn hướng dẫn hai quỹ). Tệp không có các cột này nạp như cũ; chưa bật mà có thì bỏ
  qua kèm `csv_wp_bo_qua`. Xuất "dữ liệu đầu vào" ra Sổ nhập có cột W khi bật; nạp lại ra `wharton_bids` giống hệt.
- **Khoá luật `rules.wharton`** (bool, mặc định `False`): `cau_hinh_ws` từ chối tổ hợp khác; `LUAT_XEP_MAC_DINH["wharton"]`, `dung_wharton`.
  Khoá `wharton` chỉ vào chuỗi ghi `run_history.luat_xep` và phần băm dấu vân tay khi BẬT (`_luat_de_ghi_hoac_bam`), nên workspace
  tuỳ biến cũ giữ nguyên từng byte. Dấu vân tay có thêm bảng `wharton_bids` khi bật.
- **Đọc dữ liệu:** `doc_du_lieu_wharton`, `load_from_sqlite_kem_dau_van_tay_wharton` (dữ liệu, dấu vân tay và Wharton trong MỘT giao
  dịch đọc); `_doc_du_lieu`, `load_from_sqlite_kem_dau_van_tay` giữ nguyên chữ ký và giá trị trả về.
- **API kiosk:** `submit_wharton(student_id, w1, w2)` (kiểm ở server theo V6: tự điền một CLB → `kiem_ho_so_wharton` → thay toàn bộ dòng
  của em; hồ sơ sai thì không ghi gì và trả đúng danh sách lỗi); `get_student_entry_state` có thêm khoá `wharton` CHỈ khi bật (tắt thì
  y hệt trước).
- **Nối pipeline** (`_run_pipeline_da_khoa`, chỉ bước 2 và 4): bước Kiểm tra dữ liệu đọc bằng bản có Wharton, chạy `kiem_ho_so_wharton` và
  `diem_wharton_hieu_luc` NGAY SAU `validate_data_integrity` — trước soát buổi, bốc, khoá STB; có lỗi (mọi mã trừ `wharton_vang_thi`) thì
  trả `wharton_ho_so_chua_hop_le` cùng đủ lỗi, không vẽ số, không ghi, không thêm dòng `run_history`. Vắng thi chỉ là cảnh báo trong chi
  tiết bước validate. Bước 4 truyền `diem_wharton` cho `run_rbda_nhieu_buoi`. Thứ tự năm bước giữ nguyên.
- **Sức khoẻ dữ liệu:** `health_wharton_chua_hop_le` (mức high) và `health_wharton_vang_thi` (mức medium), chỉ khi bật, đặt sau các mục sẵn có.
- **Giao diện:** ô "Dùng điểm Wharton" ở bước luật của trình hướng dẫn workspace (khoá và tự bỏ chọn khi không dùng được) và hàng tóm tắt
  `rvWharton`; màn "Bước 3. Điểm Wharton" ở tab Nhập tại chỗ (hai khung mỗi buổi, bộ đếm "Đã dùng X / 100", tự điền và khoá khung một CLB,
  "Cần chia lại điểm" khi lệch tier, vẽ lại sau khi lưu Bước 1 / 2, chung cơ chế "chưa lưu"; học sinh chỉ thấy điểm của chính mình).
- **Mã lỗi song ngữ (8):** `csv_wp_khong_hop_le`, `csv_wp_khong_co_nguyen_vong`, `csv_wp_bo_qua`, `wharton_chua_bat`,
  `wharton_ho_so_chua_hop_le`, `health_wharton_chua_hop_le`, `health_wharton_vang_thi`, `error_saving_wharton`; `i18n_loi.js` sinh lại, chỉ thêm dòng.
- **Test mới: 252 ca** (viết trước, thấy đỏ rồi mới viết mã): `test_wharton_luu_tru` (21), `test_wharton_luat` (30), `test_wharton_doc` (15),
  `test_wharton_ma_loi` (56), `test_wharton_nhap` (24), `test_wharton_so_nhap` (23), `test_wharton_kiosk` (29), `test_wharton_pipeline` (24),
  `test_wharton_suc_khoe` (6), `test_wharton_dau_cuoi` (1), `test_ws_wharton_giao_dien` (9), `test_giao_dien_wharton` (14). Bản chụp mốc
  `tests/du_lieu_ws/wharton_moc_truoc_vong2.json` (`match_results`, `dau_van_tay_chay`, `luat_xep` của 3 bộ × 3 seed, chụp bằng mã TRƯỚC
  vòng 2) được so trong `test_wharton_pipeline`. Đã thử phá hoại có chủ đích (bỏ truyền `diem_wharton` ở bước 4): bị bắt.
- **Xác nhận.** Tắt Wharton: giống hệt mốc (810 dòng `match_results`, dấu vân tay, `luat_xep`); `TestTrungKhit` 7/7. Toàn bộ test (kèm Chromium
  thật): 2.383 qua, 3 bỏ qua (thiếu `numpy`; cần người dùng không phải root), 0 đỏ; `ruff check .` 0 lỗi; độ phủ 92,43 % (sàn 85 %).
- **Chỗ lệch yêu cầu, có lý do.** (1) Câu chữ màn kiosk không dùng "bạn" ("Các CLB bạn đã thi" thành "Các {slot_sl} đã thi") vì
  `tests/test_van_phong_tu_nhien.py` cấm xưng hô "bạn/em" trong mọi chuỗi giao diện; câu báo lỗi vẫn là "Chưa dùng hết điểm Wharton…".
  (2) `{detail}` của `error_saving_wharton` không nằm trong câu (test văn phong cấm); `format_message` tự thêm chi tiết ở cuối như các mã
  `error_*` khác. (3) `tests/test_ws_nhan.py`: chỉ THÊM 8 mã mới vào `MA_MOI_SAU_ANH_CHUP` (test đó tự quy định cách này; ngoại lệ "wharton: False"
  của luật KHÔNG phải dùng cho test nào). (4) `get_student_entry_state` có thêm `tu_dien_mot_clb` và `ds_buoi` trong khoá `wharton`.
  (5) Khoá `wharton` chỉ được ghi vào `luat_xep` / băm khi bật, để bất biến 1 đúng cả với workspace tuỳ biến cũ.
- **Việc sau:** cập nhật ba skill trong `.claude/skills/` (sinh dữ liệu, xử lí raw forms, tạo workspace) cho cột mới; biểu mẫu Google hai khung;
  mô phỏng VISEF; ngưỡng điểm tối thiểu; công bố điểm chuẩn; giải trình từng em (C3). Điểm cần Truong quyết: em có quỹ chỉ một CLB mà chưa
  bấm Lưu ở kiosk thì lần chạy bị chặn (màn kiosk tự điền 100 nhưng chưa ghi) — có muốn tự điền ngay trong pipeline không.

## 2026-10-24 — A13 Điểm Wharton (vòng 1: lõi thuật toán và test)

Mục mới A13 trong sổ đăng ký (`docs/ke_hoach/`), làm theo quyết định của Truong ngày 24/10: **giữ nguyên STB**
(bộ số đã khoá, chế độ `stb_ngay`, cách chèn em đến muộn), điểm Wharton xét **TRƯỚC** STB, mỗi quỹ **100 điểm
MỖI BUỔI**, vòng này **chỉ làm lõi thuật toán, test, mã lỗi và tài liệu sổ**. Không đổi schema, `api*.py`, sổ nhập,
giao diện hay `compute_club_priority` (không đổi một ký tự). Mọi số liệu dưới đây là dữ liệu MÔ PHỎNG.
- **Cơ chế.** Mỗi học sinh có hai quỹ cho mỗi buổi: quỹ 1 chia cho CLB có thi (chỉ phá hoà khi bằng điểm thi),
  quỹ 2 chia cho CLB không thi (tiêu chí chính tầng 2). Khoá ưu tiên: tầng 1 `(0, -điểm thi, (), -w1, stb, mã)`,
  tầng 2 `(1, -w2, stb, mã)`; `()` là chỗ dành cho tiêu chí phụ của mục A1. Gale–Shapley vẫn chạy MỘT lần cho cả
  hai tầng; thứ hạng nguyện vọng không vào khoá.
- **Hàm mới** (`rbda_priority_pipeline.py`, khối `BƯỚC A2` L252–L574): `khoa_uu_tien_wharton`, `uu_tien_wharton`
  (hàm bọc như `uu_tien_theo_nhom`, nhận `tier_rank`), `kiem_ho_so_wharton` (V1–V5, theo từng buổi, trả đủ mọi
  lỗi theo thứ tự cố định), `tu_dien_wharton_mot_clb`, `diem_wharton_hieu_luc` (lúc khoá: vắng thi rơi xuống tầng
  2, T2 chuyển lên T1 là lỗi); ba hằng `WHARTON_NGAN_SACH = 100`, `WHARTON_TU_DIEN_MOT_CLB = True`,
  `WHARTON_VANG_THI = "tier2_zero_points"` (hai hằng sau chờ chủ dự án quyết).
- **Hai tham số mới**, mặc định `None` = hành vi cũ: `diem_wharton` của `run_rbda` (thay NGUỒN `base_rank`; dự
  trữ mềm, `verify_stability` giữ nguyên) và của `run_rbda_nhieu_buoi` (chuyển nguyên cho mọi buổi).
- **7 mã lỗi song ngữ** trong `i18n_errors.py` (`wharton_nguyen_vong_chua_xep`, `wharton_chua_dung_het`,
  `wharton_vuot_ngan_sach`, `wharton_diem_khong_hop_le`, `wharton_ngoai_tap`, `wharton_tang_lech`,
  `wharton_vang_thi`); `i18n_loi.js` sinh lại bằng `tao_i18n_js.py`, chỉ thêm 28 dòng. Câu chữ dùng chỗ giữ nhãn
  workspace (`{person}`, `{slot_sl}`, `{session_l}`…), không viết cứng "học sinh" / "CLB".
- **Test mới.** Phần hàm và mã lỗi viết trước, thấy đỏ rồi mới viết mã; nhóm test tính chất viết sau, trên mã đã
  xong, đúng theo đặc tả của bước đó. `tests/test_wharton.py`, 144 ca: khoá ưu tiên và W1, W3;
  hàm bọc (200 bộ ngẫu nhiên: bằng điểm Wharton thì y hệt `compute_club_priority` / `uu_tien_theo_nhom`); VD1–VD5
  qua `run_rbda`, W7, mặc định `None` trùng khít trên 30 bộ, và hai buổi khớp `run_rbda` chạy riêng; mã lỗi;
  `kiem_ho_so_wharton` (W5, 32 ca); `tu_dien_wharton_mot_clb`; `diem_wharton_hieu_luc` (VD6, W4); VD1–VD5 đi từ
  `w1`/`w2` thô (W9); test tính chất: W1 (hoán vị nguyện vọng không đổi `base_rank`), W2, W6 (50 bộ một buổi có
  dự trữ / nhóm xếp cứng + bốn cấu hình nhiều buổi), W8 (mọi hoán vị nguyện vọng của từng em trên 15 bộ nhỏ,
  không hoán vị nào cho CLB tốt hơn kết quả thật). Thử phá hoại có chủ đích: đổi dấu `w1`, đặt STB trước Wharton ở
  tầng 2, bỏ qua `diem_wharton` trong `run_rbda`, xác định tầng bằng "điểm > 0" — cả bốn đều bị bắt.
  `tests/test_ws_nhan.py`: chỉ THÊM 7 mã vào `MA_MOI_SAU_ANH_CHUP` (cách test đó quy định).
- **Bất biến.** Bất biến 1: `TestTrungKhit` 7/7 qua, cùng test mặc định `None` trùng khít. Bất biến 8: test thay
  thế được và luật tổng cầu (400 nhóm ứng viên, thứ tự nền của `uu_tien_wharton` + dự trữ mềm, có và không
  `tier_rank`) qua. Toàn bộ test: 1.923 qua, 211 bỏ qua do máy không tìm thấy Chromium (trình trợ giúp tìm
  `chrome-linux/chrome`, bản cài sẵn nằm ở `chrome-linux64/chrome`); chạy riêng 28 tệp giao diện với
  `RBDA_TEST_CHROMIUM` đặt tay: 253 qua, 0 bỏ qua. `ruff check .` 0 lỗi (mốc 0); độ phủ 92,11 % (sàn 85 %).
- **Chỗ cố ý lệch đặc tả.** (1) Điểm thi giữ `float`, không đổi `Decimal`: so `float` cho cùng thứ tự với
  `Decimal(str(x))` và điểm đọc thẳng từ cột REAL (ghi trong docstring). (2) Không có `round_id`, không làm số bốc
  SHA-256 / `public_value` (giữ STB). (3) Câu `wharton_chua_dung_het` mở đầu "Chưa dùng hết điểm Wharton…", không
  phải "Bạn chưa dùng hết…": `tests/test_van_phong_tu_nhien.py` cấm xưng hô "bạn/em" trong câu báo lỗi. (4) Câu
  `wharton_nguyen_vong_chua_xep` dùng `{session_l}` thay chữ "buổi" viết cứng, để workspace gọi là "ca" cũng đúng.
  (5) `kiem_ho_so_wharton` có thêm tham số tuỳ chọn `tran_nguyen_vong` (mặc định `TRAN_NGUYEN_VONG_MOI_BUOI`) vì
  workspace có thể đặt trần khác. (6) Mỗi ô điểm có tối đa một lỗi: khoá ngoài tập chỉ báo `wharton_ngoai_tap`.
  (7) W2 chỉ kiểm khi không dự trữ và không nhóm xếp cứng: có dự trữ thì em tầng 2 đủ diện dự trữ được giữ suất
  trước em tầng 1, có `tier_rank` thì nhóm đứng trước cả tầng — đo thử trên dữ liệu mô phỏng thấy đúng như vậy; đó
  là đặc tính cũ của dự trữ và nhóm, không do A13. Hai chế độ ấy được canh bằng W6 (ổn định).
- **Rủi ro đã ghi trong sổ.** "Khai thật là tốt nhất" chỉ được bảo đảm với THỨ TỰ nguyện vọng (W8), KHÔNG với
  cách chia điểm Wharton: người biết tính có thể lợi hơn người ngây thơ; cần đo bằng mô phỏng.
- **Việc vòng sau** (chưa làm): bảng `wharton_bids`; cột CSV / Sổ nhập (đổi hợp đồng cột, bất biến 7); nối
  pipeline (kiểm hồ sơ ở bước "kiểm dữ liệu", TRƯỚC khoá STB; thứ tự tự điền → kiểm hồ sơ → khoá STB → điểm hiệu
  lực → chạy); khoá luật workspace; biểu mẫu hai khung "Đã dùng X / 100"; mô phỏng VISEF; ngưỡng điểm tối thiểu;
  công bố điểm chuẩn.

## 2026-10-15 — Workspace: Việt hoá sạch màn chọn và sửa bảng (ngoài sổ đăng ký, theo yêu cầu chủ dự án; chồng lấn Z1)

Ở giao diện tiếng Việt, màn chọn workspace còn "workspace" và ".zip" lẫn trong câu, và bảng bị vỡ.
Giao diện tiếng Anh giữ nguyên chữ cũ. Không đổi backend, thuật toán hay hợp đồng `{ok, data, errors}`.
- **Chữ tiếng Việt.** "workspace" → "không gian làm việc"; ".zip" → "tệp nén" (nút Xuất tệp nén / Nhập tệp nén,
  câu nhắc, thông báo). Sửa trong `i18n.js` (khối `vi`, các khoá `ws_*`), `i18n_errors.py` (sáu mã `ws_*` và bốn
  câu có "Workspace này"), `index.html` (chữ mặc định của nút thanh bên); `i18n_loi.js` sinh lại bằng
  `tao_i18n_js.py`. "thư mục _trash" giữ nguyên vì là tên thư mục thật trên đĩa.
- **Chuỗi do backend đặt, không đổi theo ngôn ngữ.** Tên mẫu dựng sẵn "Trường học" nay dịch ở JS theo khoá mới
  `ws_mau_truong_hoc` (vi "Trường học", en "School"); cột "Sửa lần cuối" hiện `15/10/2026 12:19:20` ở tiếng Việt,
  giữ `2026-10-15 12:19:20` ở tiếng Anh (`js/075_workspace.js`: `wsTenMau`, `wsDinhDangNgay`).
- **Bảng.** `display:flex` đặt thẳng lên `<td>` làm ô mất kiểu `table-cell`: nền hàng "Đang mở" dừng giữa chừng,
  đường kẻ lệch, nút Xoá rớt dòng. Nay `<td class="ws-cot-hanh-dong">` chứa `<div class="ws-hanh-dong">` (flex);
  hộp thoại rộng 1040px; cột Tên về font chữ thường (trước đó dùng font mã của `.data-table td:first-child`);
  `select` / `textarea` trong trình hướng dẫn kế thừa font. Màn hẹp thì sáu nút xuống dòng gọn trong ô.
- **Test mới (viết trước, thấy đỏ rồi mới sửa).** `tests/test_giao_dien_tieng_viet_sach.py`: thêm "workspace" vào
  danh sách cấm và một test quét thô chữ "zip". `tests/test_ws_giao_dien.py`: tiếng Việt không còn
  workspace/zip ở màn chọn và cả bốn bước hướng dẫn; tiếng Anh không còn chữ có dấu tiếng Việt ở màn chọn và ba
  bước đầu; tên mẫu và ngày đổi theo ngôn ngữ; bảng vẽ đúng (ô hành động là `table-cell`, mọi ô cao bằng hàng,
  sáu nút một dòng, nền phủ cả hàng, tên không dùng font mã).
- **Ảnh chụp chuỗi làm mới có chủ đích.** `tests/du_lieu_ws/chuoi_truoc_khi_co_nhan.json`: chỉ 24 chuỗi `vi` đã đổi
  (5 mã lỗi `ws_*`, 19 khoá `ws_*` của giao diện); `test_ws_nhan.py` vẫn so toàn bộ phần còn lại như cũ.

## 2026-10-15 — Skill `tao-workspace-tu-raw` và hai bộ dữ liệu thử (ngoài sổ đăng ký, theo yêu cầu chủ dự án)

- **Skill mới `.claude/skills/tao-workspace-tu-raw/`**: raw bất kỳ (Excel/CSV tự do, Google/Microsoft Forms, hai
  tệp tách rời, văn bản dán) → workspace `.zip` nạp sẵn dữ liệu + Sổ nhập theo nhãn + `BAO_CAO_SOAT.md`.
  Bốn dạng nguyện vọng (`cot_xep_hang`, `mot_o`, `dong_dai`, `ma_tran`), đủ luật workspace, điểm theo chỗ / theo
  người. Đoán rồi hỏi duyệt; chỉ tiêu bắt buộc hỏi; sai một điều không ghi tệp nào; kiểm bằng `import_so_nhap` +
  báo cáo sức khoẻ + chạy thử; từ chối ghi đầu ra vào kho git (dữ liệu người thật). Không đụng mã sản phẩm.
  Test: `tests/test_skill_tao_workspace.py` (21 ca).
- **Bộ dữ liệu thử (mô phỏng)**: `du_lieu_test/bo_thu_chuong_trinh/` (trường 3 buổi, 180 học sinh) và
  `du_lieu_test/bo_thu_workspace/` (workspace "Công ty Bình Minh", zip nạp sẵn, kèm script sinh lại).

## 2026-10-14 — Sửa lỗi CI Windows của PR #1 (24 test đỏ; Linux đạt)

Bộ test Windows đỏ 24 ca trong khi Linux xanh. Hai nguyên nhân, một thật của sản phẩm và một của test:
- **Lỗi sản phẩm — `connect_db` rò kết nối khi tệp không phải SQLite.** PRAGMA đầu tiên ném mà kết nối chưa
  được đóng. Trên Linux không ai hay; trên Windows tệp đang mở không dời / xoá / đổi tên được (WinError 32 / 5),
  nên **xoá một workspace hỏng, nhập zip có `app.db` hỏng (thư mục tạm không dọn được), di trú `app.db` cũ hỏng**
  đều hỏng đúng lúc người dùng cần. Nay `connect_db` đóng kết nối rồi mới ném lại. Bộ dò
  `tests/test_ws_ket_noi_dong.py` bắt lỗi kiểu này NGAY TRÊN LINUX (kết nối bị huỷ mà chưa `close()`), và phủ các
  đường workspace / zip / di trú / chạy xếp. Vì sao Linux không thấy: kết nối sqlite3 của CPython 3.11 nằm trong vòng
  tham chiếu vòng (bộ nhớ đệm câu lệnh) nên chỉ nhả tệp khi GC chạy.
- **Lỗi của test.** (1) `with sqlite3.connect(db) as c` chỉ commit, KHÔNG đóng — các helper của
  `test_ws_registry.py` / `test_ws_sua_loi_3.py` nay dùng `contextlib.closing`. (2) Tiến trình con của
  `test_tham_khao_verify_nhanh.py` in tiếng Việt ra cp1252 nên `UnicodeEncodeError`: nay chạy `python -X utf8` và
  đọc đầu ra bằng UTF-8 (tái hiện được trên Linux bằng `LC_ALL=C PYTHONUTF8=0 PYTHONCOERCECLOCALE=0`: 33 ca đỏ
  trước, 0 sau). (3) So đường dẫn bằng `'/'` ghép tay: dùng `os.path.join`. (4) `write_text` / `open(..., "w")` thiếu
  `encoding="utf-8"` với nội dung tiếng Việt.

## 2026-10-14 — Workspace: vòng sửa lỗi thứ ba (hai lượt /code-review cuối, trước khi gộp vào main)

Mỗi mục có test trong `tests/test_ws_sua_loi_3.py` (viết trước, đỏ trước khi sửa):
- **Đọc cấu hình NGHIÊM ở nơi quyết định.** `run_pipeline`, `check_data_integrity`, trần nguyện vọng / thi
  (nhập tay, CSV, sổ), chấm điểm theo CLB đọc bằng `doc_cau_hinh(nghiem=True)` (`PipelineAPI._luat_nghiem`).
  Cấu hình có mà đọc không được (JSON hỏng, khoá của bản khác, CSDL bị khoá) thì dừng với lỗi mới
  `ws_cau_hinh_hong`, không lặng lẽ chạy bằng luật trường học rồi ghi `luat_xep = NULL`. `get_data_health_report`
  vẫn trả báo cáo nhưng thêm cảnh báo mức cao. `run_pipeline` đọc cấu hình MỘT lần (trước: hai lần, hai kết
  nối). Không có hàng cấu hình = mặc định, như cũ.
- `workspace.nhap_zip`: cấu hình trong zip đọc không được thì từ chối cả zip (trước: ghi mặc định đè lên luật thật).
- `update_workspace_config`: cập nhật MỘT PHẦN giữ nguyên phần không nhắc tới (`cau_hinh_ws.tron_len`); trước
  đây trộn lên mặc định trường học nên `{"name": "X"}` đặt lại mọi luật. Cấu hình cũ hỏng thì từ chối.
- `reset_student_entry` ("Sửa lại từ đầu") KHÔNG xoá `diem_ca_nhan` nữa (điểm do giáo viên chấm, không gắn
  với ô tick). *Đổi hành vi so với bản trước; test cũ đổi theo.*
- `delete_workspace` trên workspace "mở tạm" chuyển `db_path` sang workspace còn lại (không để trỏ vào `_trash`).
- `submit_club_scores` từ chối (`scoring_not_per_slot`) khi workspace chấm theo người hoặc `priority = tier`;
  CSV có điểm ở các chế độ đó: không lưu, cảnh báo `csv_score_ignored_mode`.
- Dấu vân tay kết quả, `run_history.luat_xep` và `run_full_pipeline` dùng luật HIỆU LỰC
  (`luat_xep_hieu_luc`): danh sách nhóm khi nhóm không cứng, `score_scope` khi chỉ theo nhóm... không còn
  làm kết quả báo "cũ". Luật mặc định không đổi (vân tay cũ giữ nguyên).
- Sổ nhập: cột điểm sai kiểu chấm (cột "Điểm k" ở workspace chấm theo người, hoặc cột "Điểm" đơn ở workspace
  chấm theo CLB) mà có dữ liệu thì báo `so_nhap_diem_sai_che_do` (trước: bỏ lặng lẽ, điểm mất).
- `xuat_zip` không nén chính zip đích (nằm trong thư mục workspace) và bỏ mọi `*.zip` trong thư mục.
- `main.khoi_dong_workspace`: bỏ qua workspace hỏng khi còn workspace lành (không còn rơi vào màn phục hồi vì một
  workspace hỏng); chỉ khi không cái nào mở được mới ném `WorkspaceKhoiDongHong(db_path)` cho màn phục hồi. Màn
  phục hồi dùng đúng tệp hỏng, hoặc workspace gần nhất khi `app.db` cũ đã di trú (trước: trỏ vào `app.db` không
  còn, "bắt đầu lại" đẻ ra tệp mồ côi).
- Nhóm cứng: nhập CSV không còn cảnh báo `csv_reserve_group_unknown` cho tên nhóm.
- Dọn: bỏ `main.chon_db_path` (chỉ test dùng) và khoá `bo_diem` của `tham_so_luat` (không ai đọc); tên trang
  Excel của tệp xuất dùng chung `so_nhap._ten_sheet`; docstring `cau_hinh_ws.py` nói đúng việc cấu hình
  nối vào thuật toán.
- `docs/ke_hoach/TIEN_DO.md`: thêm hàng WS (ngoài sổ) và ghi chú chồng lấn ở Z1, Z2 (chưa đóng mục).
- Hai việc còn lại sau vòng này (cùng ngày):
  - Mã lỗi riêng `ws_cau_hinh_hong` ở MỌI chỗ phụ thuộc cấu hình (trước chỉ ở chạy xếp / kiểm tra dữ liệu / báo
    cáo sức khoẻ; còn lại ra lỗi chung): nhập tay nguyện vọng và thi, nhập CSV, chấm điểm theo CLB và theo
    người, đọc / xem trước sổ nhập, tạo sổ mẫu, xuất dữ liệu đầu vào, hồ sơ học sinh, trạng thái kết quả. Bố
    cục sổ và tệp xuất cũng đọc cấu hình NGHIÊM (trước: đoán bằng mặc định trường học). Nhãn hiển thị vẫn
    đọc dễ tính. Test: `tests/test_ws_sua_loi_3.py` (mục P).
  - Màn phục hồi lúc khởi động được kiểm bằng `main.main()` thật và Chromium thật
    (`tests/test_ws_phuc_hoi.py`): đúng tệp hỏng trong thư mục workspace, thấy bản sao lưu cạnh nó, bấm
    "Khôi phục" đưa workspace về đúng dữ liệu, lần khởi động sau vào giao diện chính, và lỗi không nêu tệp thì
    dùng workspace gần nhất chứ không phải `app.db` cũ đã di trú.

## 2026-10-14 — Workspace: ghép các nhánh và vòng sửa lỗi sau review (/code-review trên 4 nhánh)

Ghép `practical-faraday` (nền), `cool-hamilton` (tài liệu) và `upbeat-ride` vào nhánh này; bản workspace
cũ của nhánh còn ở `backup/nifty-truoc-khi-ghep`. Sửa các lỗi còn lại, mỗi lỗi một test
(`tests/test_ws_sua_loi_2.py`):
- `workspace.xoa`: workspace có `app.db` hỏng vẫn xoá được (sao lưu rơi về chép tệp thô, rồi dời vào `_trash`).
- `workspace.nhap_zip`: trần 500 MB giải nén cho cả zip, đếm BYTE THẬT khi chép (tiêu đề zip khai sao cũng
  được); bỏ `app.db-journal/-wal/-shm` và `*.bak-*` trong zip (SQLite tự phát lại nhật ký có sẵn); từ chối mục mã hoá.
- Slug: cắt ở 60 ký tự; `con`, `nul`, `com1`... (tên thiết bị Windows) thành `ws-<tên>`.
- `delete_workspace`: workspace "mở tạm" lúc khởi động nhiều workspace (người dùng chưa chọn) xoá được.
- `run_history.luat_xep` (cột mới, `ADD COLUMN`, không dựng lại bảng): JSON luật xếp đã dùng; NULL = luật mặc
  định của trường học (dòng cũ và workspace mặc định không đổi). `get_run_history` trả cột này.
- `run_full_pipeline` (đường thử nghiệm) từ chối chạy khi workspace có luật khác mặc định, thay vì xếp sai
  âm thầm.
- Nhãn workspace bắt đầu bằng `=`, `+`, `-`, `@` bị từ chối (`cau_hinh_ws.chuan_hoa`): nhãn thành tiêu đề cột / tên
  sheet của Sổ nhập, và openpyxl ghi `=...` thành ô công thức thật; nhãn có thể đến từ zip nhập vào. Cấu hình
  như thế đọc lại ra mặc định.
- Test giao diện `test_moi_o_so_tren_man_hinh_cap_nhat_ngay_sau_khi_xoa` hết chập chờn: `#lastRunLine` và
  `#statStudents` do hai lời gọi API riêng điền, test từng assert ngay mà không chờ. Nay chờ `#lastRunLine`, và
  làm chậm `get_last_run_info` 600 ms để thứ tự trả về là chắc chắn (bản assert ngay đỏ ổn định với độ trễ này).
- `docs/ke_hoach/tham_khao`: `verify_stability_nhanh` nhận `bo_qua_du_tru`; bộ nạp `_chung.nap_rb` nạp thêm
  `nhan_ws` (từ bản có workspace, `i18n_errors` import nó), bản build cũ không có thì vẫn nạp được.

## 2026-10-10 — GĐ0 (việc tiếp, ngoài sổ) — vòng lặp 2, vòng S (/code-review trên vòng R: 6 điểm, không lỗi đúng/sai — vòng sạch)

- Không sửa hành vi. Ba điểm "móc lỗi chặn cả `import json`" là đúng hành vi: tệp `json.py` cạnh mã vẫn che được
  `json`, và lần chạy thật (thư mục đứng đầu sys.path) cũng hỏng ở chính móc đó — sai là ở LỜI: dòng CHANGELOG
  vòng R và chú thích test ghi "thư viện chuẩn" thay vì "dựng sẵn / đóng băng". Đã sửa lời (đánh dấu tại chỗ),
  docstring `_tu_thu_muc` (dòng tóm tắt còn ghi "nghi ngờ thì coi là có"), và thêm ca `import json` bị từ chối
  vào test làm chốt (228 ca, 2 bỏ qua tuỳ môi trường).
- `_khong_the_bi_che` nhớ theo tên (`functools.cache`).
- Bác: tên đã có trong `sys.modules` của tiến trình đo — `sys.modules` của lần chạy thật là của tiến trình khác;
  chỉ đáng kể khi có móc đường dẫn hỏng, đã báo lỗi rõ.
- Vòng lặp 2 dừng tại đây theo tiêu chí "một vòng không còn lỗi đúng/sai được xác nhận".

## 2026-10-10 — GĐ0 (việc tiếp, ngoài sổ) — vòng lặp 2, vòng R (/code-review trên vòng Q: 6 điểm, sửa 5, bác 1)

Không điểm nào làm phép đo chạy nhầm mã; đều là chẩn đoán, độ chặt của test và một ca từ chối thừa hiếm gặp.
- `_chung`: lỗi khi xét một tên (móc đường dẫn hỏng với thư mục, lỗi trong bộ tìm / PathFinder) -> SystemExit nêu
  đúng tên và lỗi gốc, thay vì báo nhầm thành "mô-đun anh em"; lỗi móc với thư mục chỉ nêu khi thật sự cần xét
  một tên (mã chỉ import mô-đun dựng sẵn / đóng băng không bị chặn; *sửa ở vòng S: bản đầu ghi nhầm
  "thư viện chuẩn"*).
- Luật "dựng sẵn / đóng băng không bị che" còn một chỗ, đứng trước phép xét thư mục trong `la_ten`.
- Test (227 ca, 2 bỏ qua tuỳ môi trường): bộ tìm cài thêm ghi mọi tên ngoài thư viện chuẩn (không chỉ hai tên);
  ca lỗi PathFinder kiểm cả lỗi gốc và đặt mục lỗi cuối sys.path; 1 ca mới. 3 ca thất bại với bản vòng Q.
- Bác: PathFinder chạy các móc đường dẫn trên sys.path khi xét phần namespace — đó chính là việc mọi import của
  mã được đo làm trong cùng tiến trình; docstring ghi rõ điều này.

## 2026-10-10 — GĐ0 (việc tiếp, ngoài sổ) — vòng lặp 2, vòng Q (/code-review trên vòng P: 7 điểm, sửa 5, bác 2)

- `_chung`: mô-đun dựng sẵn / đóng băng ngoài `sys.stdlib_module_names` (`__phello__`, `xxsubtype`) lại được nhận
  (hồi quy của vòng P: bỏ ngoại lệ của vòng O mà không thay bằng `_khong_the_bi_che`).
- Móc đường dẫn ném lỗi khác ImportError với thư mục đã chọn -> SystemExit rõ (PathFinder cũng chỉ bỏ qua
  ImportError); mọi lỗi khi tìm phần namespace (kể cả PathFinder trên sys.path) -> coi là có, từ chối rõ — không
  còn traceback. Không móc nào nhận thư mục -> trả ngay hàm luôn "không".
- Test (226 ca, 2 bỏ qua tuỳ môi trường): 3 ca mới, đều thất bại với bản vòng P (đã kiểm là lỗi thật, không phải
  lỗi cú pháp của mã test); bộ tìm cài thêm trong test chỉ ghi tên đang xét (không bắt nhầm import khác);
  `_chay_tien_trinh_moi` nối mã test sau một dòng mới (mã bắt đầu bằng `def` / `try` không còn thành lỗi cú pháp
  lặng lẽ).
- Bác:
  - Không dùng `sys.path_importer_cache[thu_muc]` của tiến trình đo: lần chạy thật là một tiến trình khác, bộ
    nhớ đệm trống, dựng bộ tìm từ `sys.path_hooks` — đúng như kịch bản làm.
  - Mô-đun đóng băng ở tiến trình đo nhưng không đóng băng ở lần chạy thật với cờ / bản Python khác: như vòng O —
    phép đo chạy trong chính trình thông dịch này, đối chiếu là nạp bình thường trong cùng trình thông dịch.

## 2026-10-10 — GĐ0 (việc tiếp, ngoài sổ) — vòng lặp 2, vòng P (/code-review trên vòng O: 7 điểm, sửa 7)

- `_chung`: **rút lại** việc hỏi các bộ tìm cài thêm trong `sys.meta_path` (vòng O). Đã tái hiện: hỏi
  `DistutilsMetaFinder` của setuptools về `distutils` / `pip` làm đổi trạng thái tiến trình đo; một bộ tìm chuyển
  tiếp cho PathFinder (kiểu móc của pytest / typeguard) làm tệp `pytest.py` cạnh mã lọt qua — lần chạy thật thư
  mục đứng đầu sys.path nên chính bộ tìm đó trả tệp cạnh mã (đo nhầm mã, lặng lẽ).
- Luật mới, bảo thủ (nghi ngờ thì từ chối rõ, không bao giờ đo nhầm): chỉ mô-đun dựng sẵn / đóng băng (hai bộ
  tìm của CPython, không tác dụng phụ) được coi là không thể bị che; bộ tìm của thư mục dựng từ `sys.path_hooks`
  như PathFinder làm (móc đường dẫn kiểu Hy thêm đuôi mới cũng được tính), lỗi khi tìm thì coi là có; phần
  namespace chỉ được nhận khi PathFinder trên sys.path tìm được mô-đun / gói thường. Tên do bộ tìm cài thêm cung
  cấp mà thư mục cũng có thì bị từ chối (ca `hookmod/` của vòng O đổi từ "nhận" sang "từ chối, không gọi bộ tìm").
- Một hàm phân loại duy nhất (`_tu_thu_muc`, nhớ theo tên); bỏ `_bo_tim_truoc_cung_cap` và lần gọi lặp trong
  `la_ten`.
- Test (223 ca, 2 bỏ qua tuỳ môi trường): ca bộ tìm cài thêm của vòng O thay bằng 2 ca bảo thủ (kèm kiểm bộ tìm
  không bị gọi lần nào) + 1 ca `sys.path_hooks`; cả 3 thất bại với bản vòng O.

## 2026-10-10 — GĐ0 (việc tiếp, ngoài sổ) — vòng lặp 2, vòng O (/code-review trên vòng N: 7 điểm, sửa 5, bác 2)

- `_chung`: sửa tận gốc luật mô-đun anh em — bỏ các luật tự bắt chước hệ thống import (`_anh_em`,
  `_nap_truoc_filefinder`, `_mo_dun_thuong_ngoai`; bốn vòng K–N mỗi vòng lại thấy một chỗ lệch) và hỏi chính các
  bộ tìm theo đúng thứ tự import: bộ tìm trong `sys.meta_path` đứng trước PathFinder (dựng sẵn, đóng băng, móc
  cài thêm) → FileFinder của thư mục đã chọn → PathFinder trên sys.path (gói thường thắng phần namespace).
  Không gọi PathFinder với thư mục đã chọn (giữ sys.path_importer_cache sạch); kết quả nhớ theo tên trong một lần nạp.
- Tên do bộ tìm đứng trước PathFinder cung cấp được nhận (vòng N từ chối nhầm khi có thư mục dữ liệu cùng tên).
- Docstring `_import_la` theo luật mới. Test dựng sẵn / đóng băng bỏ qua trên trình thông dịch không đóng băng `os`.
- Test (221 ca, 2 bỏ qua tuỳ môi trường): 1 ca mới thất bại với bản vòng N; mọi ca của vòng K–N vẫn qua với
  cách làm mới (lưới hồi quy cho lần viết lại).
- Bác:
  - Tệp cạnh mã trùng tên mô-đun đóng băng trên một trình thông dịch KHÁC (phiên bản cũ, `-X frozen_modules=off`):
    kịch bản đo chạy mã trong chính trình thông dịch đang chạy; đối chiếu là nạp bình thường trong cùng trình
    thông dịch đó, không phải một bản Python khác.
  - Thư mục hiện hành nằm trên sys.path của tiến trình kiểm (`python -m`, pytest) che phần namespace: cách chạy
    ghi trong CLAUDE.md (`python <kịch bản> <thư mục>`) không đưa thư mục hiện hành vào sys.path; tình huống cần
    hai bản kho mã lệch nhau ở đúng một tên — xa thực tế, không đáng thêm mã.

## 2026-10-10 — GĐ0 (việc tiếp, ngoài sổ) — vòng lặp 2, vòng N (/code-review trên vòng M: 8 điểm, sửa 5, bác 3)

- `_chung` (luật mô-đun anh em): mô-đun dựng sẵn / đóng băng (`time`, `os`…) xét TRƯỚC — BuiltinImporter /
  FrozenImporter chạy trước FileFinder nên tệp cùng tên cạnh mã không che được (vòng M từ chối nhầm). Thư mục
  không `__init__` cạnh mã chỉ được nhận khi tên là mô-đun / gói THƯỜNG trên sys.path (PathFinder); gói
  namespace đã cài thì thư mục được gộp vào (`nsgoi.helper` chạy thật lấy từ thư mục) — từ chối (vòng M nhận nhầm).
- Docstring `_import_la` theo luật hiện hành; `importlib.machinery.all_suffixes()`; `with os.scandir(...)`.
- Test (220 ca, 1 bỏ qua khi chạy bằng root): 2 ca mới, đều thất bại với bản vòng M.
- Bác, kèm đường đã lần:
  - Thoát tiến trình qua bí danh (`_s.exit`, `from os import _exit`, `os.abort`) và nhánh except ghi bằng
    thuộc tính / biến bộ (`except errors.ImportError`, `except _LOI`): luật import tuỳ chọn chỉ còn áp cho tên
    KHÔNG có trong thư mục; với tên đó, chạy thật và chạy dưới kịch bản tìm trên cùng sys.path nên hành xử
    giống nhau — sai ở đây chỉ làm thông báo lỗi muộn hơn, không làm phép đo đo nhầm mã. Theo dõi bí danh tốn
    mã hơn lợi ích.
  - Thư mục dữ liệu namespace (vd `mau_csv/`) trong try/except ImportError vẫn bị từ chối: chạy thật gán một
    gói namespace rỗng, dưới kịch bản gán None — hai lần chạy đi hai nhánh khác nhau, từ chối là đúng.
  - Chi phí stat cho mỗi thư mục con: vài chục lần stat mỗi lần nạp, không đáng kể.

## 2026-10-10 — GĐ0 (việc tiếp, ngoài sổ) — vòng lặp 2, vòng M (/code-review trên vòng L: 10 điểm, sửa 9, bác 1)

- `_chung` (luật mô-đun anh em) bám đúng FileFinder: tính cả bản biên dịch không nguồn (`.pyc`); tên tệp là
  phần trước ĐÚNG đuôi (tệp `random.old.py` không phải `random`); thư mục không có `__init__` chỉ là phần gói
  namespace — không che thư viện chuẩn / gói đã cài, chỉ bị coi là anh em khi tên không có ở đâu khác (vòng L
  từ chối nhầm mã hợp lệ khi có thư mục dữ liệu tên `random/`, `csv/`...).
- Import tuỳ chọn: thân lớp chạy ngay nên được đường lui che (vòng L từ chối nhầm); xét nhánh except ĐẦU TIÊN
  bắt được ImportError theo thứ tự (kể cả `except Exception`), nhánh kết thúc bằng ném lại hay
  `sys.exit` / `os._exit` / `exit` / `quit` không phải đường lui. Điều kiện động (`if STRICT: raise`) không xét
  được tĩnh — coi là đường lui, ghi trong docstring.
- Chỉ kiểm / biên dịch các mô-đun CÒN THIẾU (i18n_errors đã nạp đúng bản thì không đọc lại), dựng đủ rồi mới
  gán. Spec không có bộ nạp và `cached = None` (vòng L chỉ đặt `__cached__`, `__spec__` vẫn trỏ .pyc và
  `importlib.reload` đi vòng qua phép kiểm). `functools.cache` thay danh sách tự chế.
- Test (218 ca, 1 bỏ qua khi chạy bằng root): 8 ca mới thất bại với bản vòng L (ca gói thường `random/__init__.py` đã đúng từ vòng L, giữ
  làm chốt chặn khi thu hẹp luật thư mục).
- Bác: nhãn "ngoài sổ" trái quy tắc 1 của CLAUDE.md — quy tắc cho phép khi đã hỏi; việc này do Truong (chủ dự
  án) yêu cầu trực tiếp, nhãn ghi đúng điều đó.

## 2026-10-10 — GĐ0 (việc tiếp, ngoài sổ) — vòng lặp 2, vòng L (/code-review trên vòng K: 9 điểm, sửa 8, sửa một phần 1)

- `_chung` (kiểm import): thêm luật **mô-đun anh em** — tên có mặt trong thư mục đã chọn (tệp .py, mô-đun mở
  rộng, thư mục) mà không được phép thì luôn bị từ chối, kể cả nằm trong `try/except ImportError` hay trùng tên
  gói đã cài (vòng K để lọt: `try: import rbda_priority_pipeline` trong i18n_errors; tệp `openpyxl.py` cạnh mã).
  Import tuỳ chọn chỉ được che khi nằm trực tiếp trong khối try (không vào thân hàm / lớp định nghĩa ở đó) và
  nhánh except không chỉ ném lại; nhận cả `except*`. Danh sách gói đã cài quét một lần, chỉ khi cần.
- Kiểm và biên dịch CẢ HAI tệp trước khi chạy tệp nào (vòng K chạy i18n_errors rồi mới đọc mô-đun chính).
  Thông báo nêu đúng tệp được import gì (i18n_errors: không mô-đun nào của kho mã, vì nó nạp trước).
- `__cached__ = None` (không trỏ tới .pyc không tồn tại); `compile(..., dont_inherit=True)`.
- Test (209 ca): khôi phục test "không thêm mục cache bộ tìm" (bỏ ở vòng K là sai: nó chặn hồi quy kiểu chèn
  tạm sys.path); 9 ca mới, đều thất bại với bản vòng K.
- Bác phần còn lại của điểm 6 (không dùng bộ nhớ đệm .pyc): cố ý từ vòng H–I (bản .pyc cũ từng bị dùng nhầm);
  phân tích + biên dịch mô-đun chính tốn ~46 ms mỗi tiến trình, không đáng kể so với phép đo.

## 2026-10-10 — GĐ0 (việc tiếp, ngoài sổ) — vòng lặp 2, vòng K (/code-review trên vòng J: 10 điểm, sửa 9, bác 1)

- `_chung` (kiểm import tĩnh của vòng J): nhận cả gói đã cài trong site-packages (theo `importlib.metadata.packages_distributions`) — vòng J đã thu hẹp quá mức mà CHANGELOG không ghi; bỏ qua import tuỳ chọn trong khối `try/except ImportError`; `i18n_errors` (nạp trước) không được import `rbda_priority_pipeline` (sẽ lấy nhầm bản khác); import tương đối báo đúng tên mô-đun (`.helpers`, không phải `.helpers.f`); bỏ điều kiện thừa `__future__`.
- Kiểm và biên dịch NGAY LÚC NẠP từ đúng bản đã đọc (`compile(cây ast)` rồi `exec`): không còn khe giữa lúc kiểm và lúc chạy; lỗi đọc / cú pháp / byte NUL thành SystemExit rõ; đã nạp đúng thư mục thì trả bản đã nạp mà không đọc lại tệp.
- Test (199 ca): bỏ test cache không thể thất bại (vòng J); 5 test mới, đều thất bại với bản vòng J.
- Bác: một tệp tên trùng thư viện chuẩn (vd `random.py`) chen trên sys.path — mối nguy chung của mọi chương trình Python, ngoài phạm vi kịch bản; phép kiểm theo đường dẫn của vòng I từng có báo nhầm nặng hơn.

## 2026-10-10 — GĐ0 (việc tiếp, ngoài sổ) — vòng lặp 2, vòng J (/code-review trên vòng I: 9 điểm, sửa 9)

- `_chung`: đính chính vòng I — phép kiểm "mô-đun anh em" chạy SAU khi nạp nên bỏ lọt import bên trong hàm (đúng kiểu import của mã này; đã tái hiện), từ chối nhầm mô-đun C của thư viện chuẩn trên Windows (`<base>\DLLs`), không dùng tham số `thu_muc`, và để lại mô-đun lạ trong sys.modules. Thay bằng kiểm TĨNH trước khi chạy gì: đọc cả hai tệp nguồn bằng `ast`, lấy mọi import (đầu tệp lẫn trong hàm, kể cả import tương đối) và từ chối tên không thuộc `sys.stdlib_module_names` hay `i18n_errors` / `rbda_priority_pipeline`. Bỏ `_thu_muc_chuan`, `_phu_thuoc_la` (không còn đoán theo đường dẫn, không còn sysconfig). Hai tệp thật của kho qua kiểm (không import lạ).
- Test (195 ca): 4 ca import lạ (đầu tệp, trong hàm, anh em ngay thư mục chọn, import tương đối — đều thất bại với bản vòng I) và kiểm không mô-đun nào bị nạp; 1 ca nhận mô-đun C của thư viện chuẩn; 1 ca thư mục chưa có mục cache vẫn không có sau khi nạp.

## 2026-10-10 — GĐ0 (việc tiếp, ngoài sổ) — vòng lặp 2, vòng I (/code-review trên vòng H: 9 điểm, sửa 8, bác 1)

- `_chung.nap_rb` (thư mục), sửa tận gốc theo điểm "sai tầng": bỏ hẳn cơ chế đoán tệp Python sẽ nạp (`sys.path_hooks`, bộ tìm riêng, các ca .so / gói / namespace — thêm dần từ vòng C tới H). Nay nạp THẲNG `<thư mục>/<tên>.py` bằng `spec_from_file_location`: bản biên dịch cũ, gói cùng tên, gói namespace nằm cạnh không thể chen vào; không đụng sys.path hay cache bộ tìm; không còn đường lỗi traceback từ bộ tìm hay loader cũ. Đổi hành vi có chủ đích: thư mục chỉ có bản biên dịch không kèm nguồn (.pyc) nay bị TỪ CHỐI (kịch bản đo mã nguồn) — đảo lại phần nhận .pyc của vòng C–D.
- Mới: nếu mã được nạp import thêm mô-đun ngoài thư viện chuẩn / site-packages (vd một phiên bản khác import mô-đun anh em, lấy nhầm từ thư mục khác trên sys.path), từ chối thay vì đo lẫn mã. Mã hiện tại chỉ import thư viện chuẩn và `i18n_errors` (đã kiểm).
- Test (190 ca): viết lại nhóm test bộ nạp thư mục theo thiết kế mới (8 test thất bại với bản vòng H vì hành vi đổi có chủ đích hoặc vì mô-đun anh em trước đây lọt).
- Bác: khoá import và "đọc lại sys.modules sau exec" của bộ import — kịch bản chạy một luồng, và `_nap_co_kiem` đã kiểm nguồn của mục sys.modules sau khi nạp.

## 2026-10-10 — GĐ0 (việc tiếp, ngoài sổ) — vòng lặp 2, vòng H (/code-review trên vòng G: 6 điểm, sửa 6)

- `_chung.nap_rb` (thư mục), sửa tận gốc: không còn import theo tên qua sys.path nữa. Hỏi bộ tìm mà CHÍNH Python dùng (gọi `sys.path_hooks` như PathFinder, kể cả hook tuỳ biến, nhưng tạo mới và không ghi cache) lấy spec cho từng mô-đun, rồi nạp ĐÚNG spec đó (`module_from_spec` + `exec_module`, đặt vào sys.modules trước như import). Hệ quả: dự đoán và lần nạp thật không thể lệch; bỏ toàn bộ phần sửa / khôi phục sys.path và `sys.path_importer_cache` (vòng G bỏ sót bước xoá mục cũ trước khi import nên có thể đi qua bộ tìm cũ hoặc mục None — đã tái hiện bằng test); thư mục mất quyền giữa chừng vẫn báo lỗi đọc.
- Test (193 ca): test cache tự gieo mục sẵn có (không còn đúng vô nghĩa khi cache trống); test thư mục đã ở trên sys.path với mục cache cũ None (thất bại với bản vòng G).

## 2026-10-10 — GĐ0 (việc tiếp, ngoài sổ) — vòng lặp 2, vòng G (/code-review trên vòng F: 8 điểm, sửa 7, bác 1)

- `_chung`: đính chính vòng F — `nap_rb` vẫn để lại bộ tìm tệp của thư mục trong `sys.path_importer_cache` (vòng F chỉ dọn ở `_tep_se_nap`; đã tái hiện). Nay `_tep_se_nap` dùng một `FileFinder` RIÊNG (cùng thứ tự loại tệp như mặc định) nên không đụng cache toàn cục, và bước import của `nap_rb` trả mục cache về như cũ (không để lại cho thư mục tạm, không thay bộ tìm sẵn có). Kiểm đọc được thư mục bằng `os.scandir` (rẻ); lỗi OSError khi tìm thành SystemExit; docstring nói rõ thư mục không có `<tên>.py` thì nhận đúng thứ Python nạp.
- Test (192 ca): test chmod 000 thật (bỏ qua khi chạy root hay Windows; CI Linux chạy được); `.pyc` trong `__pycache__` bỏ qua khi `cache_tag` là None; 2 test cache bộ tìm (thất bại với bản vòng F); test giả lập lỗi quyền đổi sang `os.scandir` (thất bại với bản vòng F chỉ vì vòng F dùng `os.listdir`).
- Bác: thư mục chỉ có gói `rbda_priority_pipeline/__init__.py` (không có `.py`) được nhận — đúng ý: đó là mã Python sẽ chạy khi import từ thư mục đó; docstring đã ghi rõ.

## 2026-10-10 — GĐ0 (việc tiếp, ngoài sổ) — vòng lặp 2, vòng F (/code-review trên vòng E: 7 điểm, sửa 6, bác 1)

Không điểm nào làm phép đo sai; đều là thông báo lỗi và độ vững của test.
- `_chung._tep_se_nap`: thư mục không đọc được báo đúng "Không đọc được thư mục" (FileFinder nuốt lỗi quyền rồi trả None nên trước đây báo nhầm "không có mô-đun"); tạo bộ tìm tệp mới mỗi lần và không để lại trong `sys.path_importer_cache`; thông báo nêu cả khả năng "gói cùng tên nằm cạnh". `nap_rb` kiểm mô-đun chính trước, nên thư mục sai báo thiếu `rbda_priority_pipeline`.
- Test (190 ca): test `__pycache__` ghi .pyc vào đúng chỗ và kiểm là có (không thành vô nghĩa khi đặt PYTHONPYCACHEPREFIX); 4 test mới, đều thất bại với bản vòng E.
- Bác: gọi `nap_rb` lần hai trên cùng thư mục sau khi tệp trong đó đổi giữa chừng thì bị từ chối — chỉ là từ chối (đòi tiến trình mới), không bao giờ đo nhầm mã.

## 2026-10-10 — GĐ0 (việc tiếp, ngoài sổ) — vòng lặp 2, vòng E (/code-review trên vòng D: 8 điểm, sửa 7, bác 1)

- `_chung.nap_rb`, sửa tận gốc: bỏ các luật đoán theo tên tệp (`_co_mo_dun`, phần tiền tố của `_cung_nguon`); hỏi chính bộ import của Python (`importlib.machinery.PathFinder.find_spec`) tệp nào sẽ được nạp từ thư mục, rồi đòi đúng tệp đó sau khi nạp. Hệ quả: .pyc có thẻ trong `__pycache__` (Python không nạp) và hậu tố mở rộng của hệ khác không còn bị nhận nhầm; thư mục chỉ có `__pycache__` báo SystemExit rõ thay vì traceback; bản mở rộng cũ chen trước tệp nguồn vẫn bị từ chối; gói namespace bị chặn ngay ở bước kiểm trước (không phụ thuộc sys.path của máy); thông báo nêu đúng tệp mong đợi; lỗi đọc thư mục thành SystemExit; thông báo "đã nạp nơi khác" nêu nguồn thật (gói namespace, mục None).
- Test (186 ca): 2 test cho hàm mới `_tep_se_nap` (thất bại với bản vòng D chỉ vì hàm chưa có) và 1 test hành vi qua `nap_rb` (thất bại thật với bản vòng D).
- Bác: điểm cũ float và điểm mới Decimal cùng giá trị bị coi là "đổi" — giữ, vì đổi kiểu có thể đổi thứ hạng thật: `Decimal('7.1') > 7.1` (float 7.1 là 7,0999…), nên từ chối là đúng.

## 2026-10-10 — GĐ0 (việc tiếp, ngoài sổ) — vòng lặp 2, vòng D (/code-review trên vòng C: 6 điểm, sửa 6)

- `_chung.nap_rb`: sửa lỗi do vòng C đưa vào — khi thư mục CÓ `<tên>.py`, chỉ nhận đúng tệp đó; một bản biên dịch cũ (.so/.pyd) nằm cạnh mà Python ưu tiên nạp trước bị từ chối (trước đây vòng C nhận nó và đo nhầm mã cũ). Bản biên dịch không kèm nguồn chỉ được nhận khi KHÔNG có .py, nay cho cả mô-đun chính; gói namespace chen vào được nêu đúng nơi (thay vì "None").
- `exp_resume.kiem_tien_de`: nhận điểm Decimal (không là numbers.Real); chỉ kiểm điểm của dữ liệu mới (điểm em cũ đã phải bằng hệt dữ liệu cũ).
- Test (184 ca): bỏ test tiền đề không có khẳng định (luôn xanh), giữ lý do thành chú thích; 4 test mới, đều thất bại với bản vòng C.

## 2026-10-10 — GĐ0 (việc tiếp, ngoài sổ) — vòng lặp 2, vòng C (/code-review trên vòng B: 8 điểm, sửa 7, bác 1)

- `exp_resume.kiem_tien_de`: một luật `_so_hop_le` cho mọi số mà `compute_club_priority` sắp (số bốc thăm và điểm): điểm là chuỗi CSV, None, bool, pd.NA hay NaN đều bị từ chối bằng ValueError rõ (trước đây chuỗi / None lọt kiểm rồi gây TypeError giữa `resume_da` — đã tái hiện).
- `_chung.nap_rb`: nhận bản biên dịch không kèm nguồn (`i18n_errors.pyc` trong đúng thư mục) thay vì báo "nạp nhầm"; thông báo lỗi sau khi nạp nêu đúng nguồn thực và nguồn mong đợi.
- Test (181 ca): test tiền đề về NaN chuyển thành tự bỏ qua nếu sau này mã sản phẩm xử lý NaN xác định (không chặn bản sửa đúng); thêm 8 ca điểm không hợp lệ (2 ca NaN thất bại với bản vòng B chỉ vì đổi thông báo lỗi; 6 ca chuỗi / None / bool là lỗi thật) và 1 ca `.pyc`.
- Hồ sơ: đính chính câu "6 test mới đều thất bại" của vòng B; cập nhật ngày ở TIEN_DO.md.
- Bác: từ chối NaN cả ở điểm không ảnh hưởng thứ hạng (em không có trong apps, điểm nhập trước của em mới) — giữ, vì thận trọng: chỉ tốn một lần chạy lại toàn bộ, không bao giờ cho kết quả sai.

## 2026-10-10 — GĐ0 (việc tiếp, ngoài sổ) — vòng lặp 2, vòng B (/code-review trên vòng A: 7 điểm, sửa 5, bác 2)

- `_chung.nap_rb`: kiểm SAU khi nạp rằng mỗi mô-đun đến đúng từ thư mục / bản build đã chọn — thư mục thiếu `i18n_errors.py` trước đây lặng lẽ lấy tệp cùng tên ở chỗ khác trên sys.path (đã tái hiện), nay từ chối và gỡ mô-đun; mục sys.modules không rõ nguồn (None, mô-đun giả) báo rõ; tệp build không chứa mô-đun cần thiết báo SystemExit thay vì KeyError.
- `exp_resume.kiem_tien_de`: TỪ CHỐI điểm NaN (cả em cũ lẫn em mới) — `compute_club_priority` cho thứ tự phụ thuộc thứ tự đầu vào khi có NaN (đã tái hiện), nên vòng A coi NaN == NaN là sai; chưa nạp mô-đun rbda là RuntimeError (lỗi cài đặt, để người gọi bắt ValueError rồi chạy lại toàn bộ không nuốt mất).
- Test (174 ca): 7 test mới — 6 thất bại với bản vòng A; 1 là test tiền đề chỉ chạy mã sản phẩm (`compute_club_priority` với NaN) nên không phân biệt hai bản (đính chính ở vòng C).
- Bác: (1) em mới đã có trong apps/điểm của dữ liệu cũ làm `resume_da` lệch — thử 5.000 thể hiện ngẫu nhiên có trường hợp này: 0 lệch; (2) bản nhanh gọi `club_choice_function` một lần mỗi CLB làm chậm — đo 10.000 HS: 0,037 s so với 0,034 s, không đáng kể so với giá trị (khớp mọi kiểm tra đầu vào của bản gốc).

## 2026-10-09 — GĐ0 (việc tiếp, ngoài sổ) — vòng lặp 2, vòng A (2 lần /code-review trên 2386dd7: 20 điểm ~15 khác nhau)

Quyết định của Truong: KHÔNG sửa mã sản phẩm (phân xử em không có thứ hạng trong `club_choice_function` vẫn hoãn); lặp tới khi một vòng không còn lỗi đúng đắn.
- `exp_resume.kiem_tien_de`: mọi vi phạm là ValueError (kể cả chưa nạp rbda); bỏ em mới ở CẢ dữ liệu cũ khi so điểm / apps (điểm nhập trước cho em đến muộn không còn báo nhầm "em cũ đổi"); nhóm dự trữ '' và None coi như một (như `default_reserve_eligible_fn`); điểm NaN không đổi không bị báo đổi; kiểm thứ tự bốc thăm sắp một lần; `resume_test` dùng bản rbda đã nạp.
- `de_xuat_verify_nhanh.py`: lần đầu xét mỗi CLB, gọi đúng lời gọi `club_choice_function` của bản gốc (đang giữ + ứng viên, hàm đủ tư cách và thứ hạng thật) — mọi kiểm tra đầu vào, hiện tại và sau này, chạy y hệt.
- `_chung.py`: một hàm `_nap_co_kiem` cho cả thư mục lẫn bản build (kiểm "đã nạp nơi khác", trả bản đã nạp, gỡ mô-đun dở dang); thư mục lấy theo đường dẫn người dùng đưa (không theo đích liên kết); đường dẫn không tồn tại báo rõ; đọc được tệp PyInstaller < 6 (mục `PYZ-00.pyz`, mục lục dict).
- Test (169 ca): 7 test mới, đều thất bại với bản trước; chuỗi so lỗi chính xác ("thứ tự bốc thăm"); đường dẫn Windows dự phòng thật sự viết khác.
- Bác: gộp đoạn mồi 4 dòng (lý do như trước); thay `compute_club_priority` bằng chèn bisect trong `resume_da` (ghi ở DOI_CHIEU, để khi làm G1); sửa phân xử trong `club_choice_function` (chủ dự án hoãn).

## 2026-10-09 — GĐ0 (việc tiếp, ngoài sổ) — vòng sửa 4 (/code-review trên vòng 3: 9 điểm, sửa 8, bác một phần 1)

- `exp_resume.kiem_tien_de`: số bốc thăm phải là số thực (không chuỗi CSV, không bool, không NaN) — báo ValueError rõ; kiểm sức chứa dùng bản rbda đã nạp kể cả khi `exp_resume.rb` chưa gán (trước đây lặng lẽ bỏ qua).
- `_chung.nap_rb`: so đường dẫn như hệ điều hành (liên kết, hoa/thường Windows) khi nạp lại cùng .exe; nhánh thư mục nạp hỏng cũng gỡ mô-đun dở dang như nhánh bản build.
- Test (162 ca): lần đầu có test cho đường nạp `.exe` (tệp PyInstaller tối thiểu dựng trong test): nạp, nạp lại qua đường dẫn khác, nạp hỏng không để mô-đun dở dang, lệch phiên bản Python; danh sách cấm cả `.index`/`.count`; dùng đúng một bản `_chung` trong tiến trình; sửa chú thích sai (v + 20).
- Bác một phần: kiểm sức chứa trong `kiem_tien_de` lặp lại luật của `club_choice_function` — giữ, vì cần nêu tên CLB trước khi làm việc và chỉ tốn một lần gọi mỗi CLB.

## 2026-10-09 — GĐ0 (việc tiếp, ngoài sổ) — vòng sửa 3 (/code-review trên vòng 1–2: 10 điểm, sửa 8, bác 2)

- `exp_resume.kiem_tien_de`: nhận số bốc thăm kiểu số bất kỳ (numpy.int64...), chỉ thiếu / None mới là lỗi; báo rõ CLB có sức chứa mới không hợp lệ (giảm dưới suất dự trữ) thay vì lỗi chung chung về sau.
- `_chung.nap_rb`: thư mục — luôn nạp cả `i18n_errors` từ cùng thư mục (kể cả khi mô-đun chính đã có sẵn); bản build — nạp lại cùng tệp .exe trả bản đã nạp thay vì từ chối; nạp hỏng thì gỡ mô-đun dở dang khỏi sys.modules.
- Test (154 ca): test khoá phá hoà nay phân biệt được bản đúng với bản cũ (thêm ca tách cặp trùng giữ thứ tự, bản chỉ so số bốc thăm từ chối nhầm; đã thử đột biến); bỏ test đo giây, thay bằng danh sách cấm tra `in` (bảo đảm không quét danh sách); dùng chung bộ nạp `_chung.nap_canh`.
- Bác: (1) `verify_stability_nhanh` import `i18n_errors` theo tên — giống hệt bản gốc `verify_stability`, và `nap_rb` bảo đảm cùng thư mục; (2) sửa cách phân xử em không có thứ hạng trong `club_choice_function` — mã sản phẩm, cần mục trong sổ (đã ghi ở DOI_CHIEU_KHO_MA.md).

## 2026-10-09 — GĐ0 (việc tiếp, ngoài sổ) — vòng sửa 2 (/code-review trên vòng 1: 9 điểm, sửa 8, bác 1)

- `exp_resume.kiem_tien_de`: so thứ tự bốc thăm bằng đúng khoá phá hoà của `compute_club_priority` (số bốc thăm, mã em) — số trùng trước đây lọt kiểm; thiếu hoặc rỗng số bốc thăm báo ValueError rõ thay vì KeyError/TypeError.
- `de_xuat_verify_nhanh.py`: luôn gọi hàm đủ tư cách cho ứng viên như bản gốc (trước đây bỏ qua khi CLB còn chỗ, nên lỗi của hàm đó không lộ ra giống bản gốc).
- `_chung.nap_rb`: từ chối cả `i18n_errors` nạp từ nơi khác; bỏ đường dẫn khỏi sys.path sau khi nạp; bản build từ chối khi tiến trình đã nạp mô-đun, và `__file__` của mô-đun nạp từ .exe là đường dẫn ảo trong tệp .exe (trước đây là đường dẫn tương đối, có thể trùng tệp của kho).
- Test: 150 ca; bỏ ngưỡng giây tuyệt đối (chập chờn trên CI), thay bằng tỉ lệ thời gian khi dữ liệu gấp 8 lần.
- Bác: gộp đoạn mồi nạp `_chung` (5 dòng) trong hai kịch bản — không gộp được mà không sửa sys.path (chính là lỗi đã sửa ở vòng trước).

## 2026-10-09 — GĐ0 (việc tiếp, ngoài sổ; chuẩn bị Z4, G1) — rà soát mã lượt 3, vòng sửa 1 (3 lần /code-review, ~27 điểm)

- `exp_resume.py` (G1), sửa tận gốc: `resume_da(res0, cu, moi, new_ids)` nhận cả dữ liệu cũ lẫn mới; `kiem_tien_de` (O(dữ liệu), dùng tập hợp) kiểm và TỪ CHỐI với thông báo rõ mọi thay đổi không phải "thêm ràng buộc": em nộp lại / mã trùng, đóng CLB, tăng sức chứa, đổi dự trữ, đổi nguyện vọng / điểm / nhóm / thứ tự bốc thăm của em cũ, em cũ xếp CLB mới mở, apps thiếu nguyện vọng (kể cả res0 lập từ apps thiếu). Hỗ trợ thêm GIẢM sức chứa (chọn lại trên tập đang giữ). Em mới không có dòng nguyện vọng không còn KeyError. `resume_test` đo riêng thời gian kiểm tiền đề.
- `de_xuat_verify_nhanh.py` (Z4): chữ ký trùng `verify_stability` (bỏ tham số `err`, dùng `err` của i18n_errors); chuẩn bị từng CLB một cách lười (chỉ CLB thật sự được xét, như bản gốc); kiểm sức chứa bằng `club_choice_function` của mô-đun đã nạp với ứng viên thật.
- `_chung.py`: `nap_canh` là bản duy nhất của bộ nạp theo đường dẫn; `nap_rb(thu_muc)` báo lỗi khi tiến trình đã nạp bản từ nơi khác (trước đây lặng lẽ trả bản cũ); bản build: báo rõ khi lệch phiên bản Python, đọc được mục lục PYZ dạng dict của PyInstaller cũ.
- `kiem_verify_nhanh.py`: `is not None` khi chọn em để hoán đổi.
- Test: 145 ca (vi sai tiếp tục/chạy lại có giảm sức chứa, CLB mới, em không nguyện vọng; một ca từ chối cho mỗi vi phạm; kiểm tiền đề tuyến tính; bản nhanh không đọc CLB không ai xét; `nap_rb` cùng thư mục / khác thư mục / tiến trình mới).
- Kiểm vi sai ngoài bộ test: `resume_da` = `run_rbda` trên 20.000 thể hiện ngẫu nhiên (có giảm sức chứa, CLB mới); bản nhanh = bản gốc trên 60.000 thể hiện (gồm 3.195 ca sức chứa sai, cùng thông báo lỗi).
- Chưa sửa (mã sản phẩm, cần mục trong sổ): `club_choice_function` xếp em không có thứ hạng bằng `len(rank)` rồi theo thứ tự pool — ghi trong DOI_CHIEU_KHO_MA.md.

## 2026-10-08 — GĐ0 (việc tiếp, ngoài sổ; chuẩn bị Z4, G1, Z6) — rà soát mã lượt 2 (/code-review, 18 điểm)

- `de_xuat_verify_nhanh.py` (Z4): không còn nhập `loi_suc_chua` theo tên và không chép thông báo lỗi; kiểm sức chứa bằng chính `club_choice_function` của mô-đun đã nạp (kho mã hay bản build cũ), nên cùng luật, cùng thông báo.
- `exp_resume.py` (G1): `is not None` ở mọi chỗ (trước đây `held` và `nxt` lệch nhau với CLB có mã rỗng); bỏ ID CLB không tồn tại khỏi tập tính lại thứ hạng; CLB mới sau lần chạy cũ không còn KeyError; em không có dòng nguyện vọng dùng `prefs.get(s, [])` như `run_rbda`.
- `kiem_verify_nhanh.py`, `exp_resume.py`: nạp `_chung` và bản nhanh theo đường dẫn (không sửa sys.path); phần chạy của `kiem_verify_nhanh.py` đặt trong `main()`.
- `tests/test_tham_khao_verify_nhanh.py`: 85 ca (86 sau rà soát bổ sung). Thêm biến đổi kết quả làm CLB thừa/thiếu người, bỏ chỗ; ca thật "em trong nguyện vọng nhưng không trong apps"; dự trữ 0 / một phần / bằng sức chứa; so thông báo lỗi; em mới có diện dự trữ và điểm thi, CLB mới, nguyện vọng trỏ CLB không có, em không có nguyện vọng; kiểm `nap_rb` và `gen`; kiểm phép so sánh không rỗng. Nạp kịch bản theo đường dẫn. 16 ca thất bại với bản `exp_resume.py` trước sửa.
- Rà soát bổ sung (Sonnet, kiểm vi sai ngẫu nhiên): bản nhanh khớp bản gốc trên 600.000 thể hiện (kể cả thứ hạng trùng, sức chứa sai); `resume_da` lệch chạy lại khi em có trong nguyện vọng nhưng không trong apps (em không thứ hạng trùng nhau, phân xử theo thứ tự pool). Đường thật không có ca này (`hop_ung_vien`); `resume_da` nay ghi rõ tiền đề và từ chối dữ liệu như vậy; thêm test phản ví dụ (86 ca).
- Tài liệu: mã tiến độ `RS` (không có trong sổ) đổi thành `GĐ0`; số test trong CLAUDE.md đếm lại; sửa hai dòng mâu thuẫn / lỗi thời trong `DOI_CHIEU_KHO_MA.md`.

## 2026-10-08 — GĐ0 (việc tiếp, ngoài sổ; chuẩn bị Z4, G1, Z6) — rà soát mã lượt 1 (/code-review, 10 điểm)

- `docs/ke_hoach/tham_khao/de_xuat_verify_nhanh.py` (bản đề xuất cho Z4): khớp `club_choice_function` ở mọi ca biên — em đang giữ chỗ không có trong `base_rank` xếp cuối (`rank.get(s, len(rank))`) thay vì ném KeyError; thứ hạng trùng dùng `bisect_right` (khớp sắp xếp ổn định; test mới tìm ra lệch khi dùng `bisect_left`); kiểm `loi_suc_chua` và ném cùng ValueError; `is not None` khi gom em đang giữ; gọi hàm đủ tư cách một lần cho mỗi em.
- `exp_resume.py` (nguyên mẫu G1): bỏ qua nguyện vọng trỏ tới CLB không tồn tại như `run_rbda`; nhập được từ test (phần chạy đặt trong `__main__`, numpy chỉ nạp khi đo).
- Mới `docs/ke_hoach/tham_khao/_chung.py`: một bản duy nhất của bộ nạp `nap_rb` (báo lỗi rõ khi tệp không phải PyInstaller) và bộ sinh `gen`; bỏ bản sao và import thừa trong hai kịch bản.
- `pyproject.toml`: bỏ loại trừ ruff cho `docs/ke_hoach/tham_khao` (đã sửa lỗi lint); giữ loại `docs/*` khỏi đo phủ.
- Test mới `tests/test_tham_khao_verify_nhanh.py` (43 ca, không cần numpy).
- `CLAUDE.md`: cập nhật bản đồ mã theo kho (api.py L784–1364, rollback L1107–1119, `_BANG_RANG_BUOC`, Sổ nhập), số test, thời gian chạy, lệnh verify cần numpy, `CHANGELOG.md`.
- Chạy lại: `kiem_verify_nhanh.py` → `TAT_CA_GIONG_NHAU True` (7/7); `exp_resume.py` → 38/38 khớp chạy lại.

## 2026-10-08 — Giai đoạn 0 (chỉ đọc và đo)

- Môi trường: `.venv` (Python 3.11.17) cài `requirements-dev.txt` và `numpy`; `matching` 1.4.3 cài thêm chỉ để so sánh sau này (Q5), không thêm vào requirements.
- Gói kế hoạch đã có trước đó (commit 7c4f423): `CLAUDE.md`, `docs/ke_hoach/*`, và các loại trừ trong `pyproject.toml` (ruff: `docs/ke_hoach/tham_khao`; phủ: `docs/*`). Giai đoạn 0 không sửa các tệp này.
- Thêm `docs/ke_hoach/DOI_CHIEU_KHO_MA.md`: đối chiếu 33 mục của sổ với kho, kết quả đo và trả lời câu hỏi mở mục 9 của `BOI_CANH_DU_AN.md`.
- Cập nhật `docs/ke_hoach/TIEN_DO.md`: GĐ0 xong; Z1–Z7 đánh dấu chưa.
- Không sửa mã sản phẩm (`.py`, `.js`, `.html`, `.css`).

Số đo chính (dữ liệu mô phỏng):
- Bộ test: 1.287 ca đạt, 0 hỏng, 0 bỏ qua, 0 lỗi; phủ 91,06 %; thời gian 1.352 s. Ruff: sạch.
- Verify nhanh: khớp hoàn toàn ở 7/7 cấu hình (`TAT_CA_GIONG_NHAU True`); 10.000 HS: 6,53 s so với 0,042 s.
- 5.000 HS, 10 CLB: `run_rbda` 0,18 s; `verify_stability` 2,09 s (≈92 % thời gian kiểm tra); 0 cặp phá vỡ.
- Tiếp tục DA từ trạng thái cũ: khớp chạy lại 38/38 lần.
- Sổ 33 mục: 29 đúng, 3 khác (Z1, Z4, Z6), 1 sai (C1).

## CI song song (FA-SC, Truong 2026-11-15)
- `.github/workflows/tests.yml`: bộ test Linux chia 4 phần chạy song song (`.github/chia_test.py`, chia tất định theo kích thước tệp, tệp giao diện nặng ×4), Windows chia 2; job `do-phu` gộp độ phủ (vẫn ≥ 85 %). Mỗi phần chạy lại TRƯỚC các test hỏng ở lần chạy trước của nhánh (`--lf`, cache). Không thư viện mới; mã sản phẩm không đổi.
- `pyproject.toml`: bỏ `.github/*` khỏi đo độ phủ.
