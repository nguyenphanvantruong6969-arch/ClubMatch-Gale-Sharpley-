# claude/pk1-bat-live: passkey lên trang thật (27/12/2026)

- Truong duyệt chạy ba migration PK1 trên Neon chính và đặt `PASSKEY_BAT=1`. Đã làm sau một bản sao lưu; hàm, cột và ràng buộc trên Neon chính giống hệt bản dựng từ `web/neon/migrations`.
- Mọi công tắc đòi bước hai đang tắt (`passkey_truong` trống, `app_setting.pk_bat_pa` là false). Không ai phải dùng passkey.
- Việc tiếp theo, cần Truong đồng ý riêng: tạo một trường giả, bật việc đòi bước hai cho trường đó, thêm passkey và xem tiêu đề của bước hai có tới CSDL. Hỏng thì tắt theo `docs/huong_dan/PASSKEY_VAN_HANH.md`.
- Đọc danh sách 600 học sinh: 50 ms trước, 71 ms sau. Muốn nhanh hơn thì gọi `(select app.uid())` trong policy (cần migration riêng).
