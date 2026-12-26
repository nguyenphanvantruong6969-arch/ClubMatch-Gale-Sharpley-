# AV1: đo trực tiếp trên trang thật (26/12/2026, chỉ đọc)

Đích: `https://clubmatch-mauve.vercel.app`. Công cụ: `curl`, `openssl s_client`. Kết quả chỉ đúng tại ngày đo; đổi tên miền hoặc cấu hình thì đo lại.

| Phép đo | Kết quả |
|---|---|
| TLS 1.0 và 1.1 | Máy chủ từ chối (`protocol version`) |
| TLS 1.2 và 1.3 | Bắt tay được; bộ mã ECDHE + AES-GCM; TLS 1.2 không nhận bộ mã trao khoá RSA |
| Chứng chỉ | Do Google Trust Services (CN=WR1) cấp, công khai tin cậy |
| HSTS trên trang, API và tệp tĩnh | `max-age=63072000; includeSubDomains` |
| `X-Content-Type-Options`, `Referrer-Policy` trên trang, API, tệp tĩnh | `nosniff`, `strict-origin-when-cross-origin` |
| CSP trên trang HTML | Nonce mới mỗi phản hồi, `object-src 'none'`, `frame-ancestors 'none'` |
| `TRACE /` | 405 |
| `GET` một tệp không tồn tại | 404 |
| `GET /_next/static/` | 308 (không liệt kê thư mục) |
| `GET /.git/config` | Không trả nội dung (403) |
| Tiêu đề `Server` | `Vercel` (không kèm phiên bản) |
| HSTS preload của miền cha | `hstspreload.org/api/v2/status?domain=vercel.app` trả `preloaded` (qua miền `.app`) |
