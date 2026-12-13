# Bàn giao: claude/c2-ket-qua (C2)

- Xong: trang kết quả của học sinh `/s/[org]/ket-qua`, dải báo trên cổng học sinh, thông báo `ket_qua_cong_bo` khi học kỳ sang PUBLISHED.
- Câu lý do: `web/src/lib/phan_bo/ly_do.ts` + khoá `ketQua.lyDo.*`. Bản tiếng Việt phải trùng `fa_ly_do.cau_ly_do`; đổi câu ở động cơ thì sinh lại `web/tests/fixtures/ly_do_mau.json` (test `tests/test_c2_ly_do.py` báo đỏ khi lệch).
- Không đụng trang `/s/[org]/page.tsx` (các PR giao diện #69-#72 đang sửa trang này); đường vào là dải báo trong layout và thông báo.
- Nhánh xếp chồng trên C1 (#84). Sau merge: chạy migration trên nhánh chính Neon.
