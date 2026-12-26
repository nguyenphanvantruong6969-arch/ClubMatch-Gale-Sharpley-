# GL9 D: trang công khai dựng sẵn (khảo sát, 26/12/2026)

**Kết luận: không làm.** Phục vụ trang công khai từ CDN cần nới `script-src`.

- Đo trên bản dựng tại máy, trang Hỏi đáp: 18 thẻ script, trong đó **5 script nội tuyến (khoảng 39 KB)** là dữ liệu trang của Next.
  `Cache-Control` hiện là `private, no-cache, no-store`.
- CSP hiện tại (`lib/bao_mat/csp.ts`) chỉ cho script mang nonce của từng yêu cầu. Trang dựng lúc build không có nonce, trình duyệt
  sẽ chặn hết script (tài liệu Next: `node_modules/next/dist/docs/app/guides/content-security-policy.md`, mục dùng nonce).
- Cách thay thế Next nêu là SRI thử nghiệm (`experimental.sri`): gắn mã băm cho **tệp** JavaScript, không phải cho script nội tuyến.
  Muốn cho script nội tuyến chạy phải thêm `'unsafe-inline'`, hoặc tự tính mã băm từng trang sau mỗi lần build rồi ghép vào CSP
  (không có sẵn, dễ hỏng khi nội dung đổi; chưa thử).
- Ngoài CSP, `[locale]/layout.tsx` đọc cookie chế độ sáng / đêm và ngôn ngữ đã chọn ở máy chủ, nên cũng phải đổi cách làm.

Lô A đã bỏ phần lớn số lần vẽ thừa (trang chủ từ 18 còn 2 yêu cầu), nên lợi ích còn lại nhỏ hơn trước.
