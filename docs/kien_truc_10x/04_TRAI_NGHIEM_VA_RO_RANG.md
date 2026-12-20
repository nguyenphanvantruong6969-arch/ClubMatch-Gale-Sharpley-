# 04 — Trải nghiệm và độ rõ ràng

Nguyên tắc: **mỗi vai chỉ thấy việc tiếp theo của mình**; mọi con số có câu giải thích bằng lời thường.

## 1. Học sinh: từ 6+ bước xuống 3 bước

| Hiện tại | Đích |
|---|---|
| Tạo tài khoản email → xác minh → nhập mã mời trường → (chờ duyệt) → tìm học kỳ → điền phiếu | **Quét QR trên phiếu** → xếp nguyện vọng bằng kéo thả → **Nộp** |

Chi tiết:
- Trang `/vao`: một ô mã lớn, tự thêm dấu gạch, báo sai ký tự ngay khi gõ (nhờ ký tự kiểm tra), không cần chữ hoa.
- Vào xong: trang "Việc cần làm" (F1/A1 đã có) thành trang mặc định.
- Sau khi nộp: biên nhận có giờ nộp + nút "tải biên nhận" để học sinh yên tâm.
- Kết quả: một thẻ lớn "Em vào CLB X" + 1 câu lý do cho từng nguyện vọng cao hơn (dùng `fa_ly_do`), ví dụ
  "CLB Robotics đủ chỗ trước khi đến lượt em; em đứng thứ 3 trong danh sách chờ."
- Chế độ chữ to và tương phản cao; chạy tốt trên điện thoại 3G (trang ≤ 150 KB JS).

## 2. Giáo viên

- Vào bằng mã như học sinh (mặc định chọn, xem `05_LO_TRINH.md` "Mặc định anh chọn").
- Trang đầu: CLB mình phụ trách, số em đã đăng ký, bài thi cần chấm, nút điểm danh.

## 3. Admin trường

- Trình hướng dẫn 5 bước có thanh tiến độ: Tạo trường → Nhập danh sách → Phát mã → Mở/đóng cổng → Xếp và công bố.
- Mỗi bước có nút "làm thử với dữ liệu mẫu" (demo đã có).
- Bảng theo dõi trực tiếp lúc cổng mở: % đã nộp theo lớp, lớp nào chậm → nút "in lại phiếu mã lớp này".
- Trước khi công bố: so sánh "nếu đóng cổng bây giờ" (xếp thử, nhờ K2 chỉ ~0,1 s nên có thể bấm thoải mái).

## 4. Rõ ràng cho người đọc mã nguồn (người kế nhiệm Truong)

| Vấn đề | Đề xuất |
|---|---|
| `rbda_priority_pipeline.py` 3 418 dòng | Tách theo Z3 (đã có trong sổ đăng ký) |
| Tên tiếng Việt không dấu khó tra | Thêm `docs/TU_DIEN_MA.md`: tên trong mã ↔ nghĩa tiếng Việt ↔ tiếng Anh |
| 49 trang web | Sơ đồ trang + vai được vào, sinh tự động từ thư mục `src/app` |

## 5. Đo trải nghiệm (không đo thì không biết có "10×" hay không)

PostHog (đã có): phễu `vao_ma_thanh_cong → mo_phieu → nop_phieu`, thời gian trung vị mỗi bước, tỉ lệ gõ sai mã,
tỉ lệ bỏ dở. Không gửi mã, tên, lớp lên PostHog.
