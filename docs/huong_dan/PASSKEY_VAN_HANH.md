# Vận hành passkey (PK1): dành cho người vận hành ClubMatch

Từ 27/12/2026 trang passkey đã hiện cho cán bộ; chưa trường nào và chưa quản trị nền tảng nào bị đòi. Hướng dẫn cho cán bộ của trường: `PASSKEY.md`. Thiết kế: `docs/phien/PK1_GIAO_THUC.md`.

## Trước khi bật lần đầu
1. Chốt tên miền chính thức (`NEXT_PUBLIC_SITE_URL`). Passkey gắn với tên miền: đổi tên miền thì mọi người phải đăng ký lại.
2. Chạy ba migration trên Neon chính, đúng thứ tự: `20261230100000_pk1_passkey.sql`, `20261230110000_pk1b_chan.sql`, `20261231110000_pk1c_van_hanh.sql`. Chạy xong vẫn chưa ai bị đòi gì. (Bước 2 và 3 xong ngày 27/12/2026; bước 4 chưa làm.)
3. Đặt `PASSKEY_BAT=1` trên Vercel rồi triển khai lại. Lúc này cán bộ thấy trang passkey, chưa trường nào bị đòi.
4. Thử bằng một trường giả: tiêu đề của bước hai có tới CSDL qua Data API thật không. Chưa thử thì chưa trường thật nào được bật.
5. Quản trị của từng trường tự bật ở trang **Bước xác nhận thứ hai**, quản trị trước rồi mới tới giáo viên.

## Tắt khẩn cấp
Chạy trên SQL Editor của Neon. Có hiệu lực ngay, không xoá passkey nào.

```sql
update public.passkey_truong set bat = false;       -- mọi trường
update public.app_setting set pk_bat_pa = false;    -- quản trị nền tảng
```

Bỏ biến `PASSKEY_BAT` chỉ ẩn các trang quản lý, không tắt việc đòi bước hai.

## Đặt lại cho người mà trường không tự làm được
Dùng khi trường chỉ có một quản trị và người đó mất mọi passkey lẫn mã khôi phục, khi người đó là quản trị nền tảng, hoặc khi người đó còn làm ở một trường khác đã bật.

1. Xác minh: gọi vào số điện thoại công khai của trường (không dùng số trong thư yêu cầu), xin gặp người đó và một người thứ hai trong ban giám hiệu.
2. Chạy trên SQL Editor của Neon:

   ```sql
   select app.pk_van_hanh_dat_lai('email của người đó');
   ```

3. Lệnh trả một mã đăng ký, chỉ hiện một lần, dùng trong 24 giờ. Đọc mã qua chính cuộc gọi đó, không gửi qua email.
4. Lệnh bỏ mọi passkey cũ, ghi vào nhật ký của trường và báo cho chủ tài khoản.

## Quản trị nền tảng
Công tắc riêng, chỉ đổi bằng SQL. Trước khi bật, mỗi quản trị nền tảng cần hai passkey, hoặc một passkey và mã khôi phục.

```sql
update public.app_setting set pk_bat_pa = true;
```
