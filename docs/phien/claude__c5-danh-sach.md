# Bàn giao: claude/c5-danh-sach (C5)

- Xong: `danh_sach_xep(term)` theo phạm vi (admin / giáo viên CLB / chủ nhiệm); trang admin và trang giáo viên; in hoặc lưu PDF bằng hộp in của trình duyệt; Excel từ `/api/danh-sach/<term>` (bộ ghi .xlsx tự viết, không thêm thư viện); thông báo `danh_sach_san_sang` cho giáo viên khi công bố.
- PDF là bản in của trang (chọn "Lưu dưới dạng PDF"), không tạo PDF phía máy chủ: tránh nhúng phông tiếng Việt và thêm thư viện.
- Cổng giáo viên `/t/[org]` chưa có nút tới trang danh sách (tệp đó do PR giao diện sửa); lối vào hiện là thông báo và trang lớp chủ nhiệm.
- Nhánh xếp chồng trên C4 (#87). Sau merge: chạy migration trên nhánh chính Neon.
