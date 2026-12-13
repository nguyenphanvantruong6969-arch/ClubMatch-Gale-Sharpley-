# Soát mã W4-L3 (học sinh làm thử thách)

Phạm vi: migration `20261211110000_w4_l3_lam_bai.sql`, `stub_supabase.sql` (kho giả), `web/src/lib/lam_bai/*`, `components/lam_bai/LamBai.tsx`, `app/api/lam-bai/**`, trang `/s/[org]/thu-thach/**`, messages, test mới. Không đụng kiosk.
Lệnh: `kiem_nhanh.py --co-so origin/main` 7/7 ĐẠT; lint, typecheck, vitest 376, `next build` sạch; `pytest` W2+W3+W3L4+W4+W4L3 = 921 ca qua.

| Tầng | Kết quả | Bằng chứng |
|---|---|---|
| 1 Lõi thuật toán | Không áp dụng | Không đụng kiosk; `fast` chỉ là cờ nhắc, không loại ai (bất biến 2 không liên quan: không ghi `score`). |
| 2 Backend | Đạt | Mọi quyết định ở SQL (hạn, giới hạn câu, một lượt, MEDIA). Cầu nối chỉ chuyển trường trong danh sách trắng (test tiêm `p_attempt` thừa không lọt). Policy kho kiểm từng vai bằng role Postgres thật. Điểm yếu đã ghi: thời lượng video do trình duyệt khai (máy chủ chỉ ép dung lượng và MIME). |
| 3 Giao diện | Đạt một phần | Chromium 360 px: không cuộn ngang, bàn phím (Tab, mũi tên, Space, Enter), nhắc nhanh, tải lại làm tiếp, mất mạng giữ câu trả lời và thử lại, nộp, làm lại, HTML trong đề bị thoát. Chưa thử: Supabase thật, camera thật, tải tệp thật, trình đọc màn hình. |
| 4 Test yếu | Đạt | Gây hỏng SQL (bỏ kiểm dung lượng, mở policy đọc, `fast` luôn false, `tab_hidden` không đơn điệu, bỏ kiểm 30 giây, bỏ kiểm đã nộp khi tải) và TypeScript (đồng hồ không bù lệch, video 31 giây, tiêm trường, bỏ kiểm URL, bỏ kiểm uuid): 11/11 làm test đỏ; đã hoàn tác. |

Phát hiện khi làm: (1) nhập W3-L4/W2-L2 làm đổi cách đọc phiên và buộc mọi nơi dùng khóa service role đi qua `admin.ts` (đã chuyển `dich_vu.ts`); (2) đồng hồ bị lệch vài giây nếu `bay` không cập nhật cùng `lech` (đã sửa, đi bộ lại).
Chưa đo: tải thật nhiều học sinh cùng lúc, Storage thật. Ngoài phạm vi: bài hết hạn chưa nộp (L4).
