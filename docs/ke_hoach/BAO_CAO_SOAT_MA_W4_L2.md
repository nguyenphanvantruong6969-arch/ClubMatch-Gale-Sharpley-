# Soát mã W4-L2 (giáo viên soạn thử thách)

Phạm vi: `web/src/lib/thu_thach/*`, `web/src/components/thu_thach/*`, `web/src/app/[locale]/t/[org]/thu-thach/**`, `web/src/app/api/thu-thach/**`, messages, 6 tệp test mới. Không đổi SQL, không đụng kiosk.
Lệnh: `kiem_nhanh.py --co-so origin/main` 7/7 ĐẠT; `npm run lint`, `typecheck`, `npm test` (241 ca), `npx next build` sạch.

| Tầng | Kết quả | Bằng chứng |
|---|---|---|
| 1 Lõi thuật toán | Không áp dụng | Không đụng kiosk. `rutBoXemThu` chỉ để xem thử; bộ đề thật rút ở SQL (L1). |
| 2 Backend | Đạt | Đáp án đọc ở MỘT chỗ (`dich_vu.ts`), sau `challenge_manage`; test quét import và chuỗi `SERVICE_ROLE`/`question_key`; `.next/static` không chứa khóa hay đáp án. Hành động máy chủ kiểm lại bằng `kiemTraCau`, SQL kiểm lần cuối. Nhập JSON: kiểm trước toàn bộ, tối đa 300 câu và 400 000 ký tự, không nguyên tử (đã ghi vào giới hạn). |
| 3 Giao diện | Đạt một phần | Trang soạn, xem thử, danh sách và xuất JSON chạy trên máy chủ PostgREST giả (200, đúng nội dung, xuất JSON 401 khi không có phiên). Nội dung người dùng bị thoát (test `<img onerror>`). Chưa đo 360 px, chưa thử bàn phím, chưa chạy với Supabase thật. |
| 4 Test yếu | Đạt | Gây hỏng 6 chỗ: gộp nhóm khi rút, loại tệp, sai số âm, múi giờ, chỉ số đáp án đúng, import `dich_vu` từ thành phần client: 6/6 làm test đỏ; đã hoàn tác. |

Chưa đo: tải thật, bàn phím, 360 px, Supabase thật. Ngoài phạm vi: bài hết hạn chưa nộp (L4).
