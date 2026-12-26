# Đối chiếu NIST SSDF 1.1 và biện pháp kỹ thuật của ISO/IEC 27001:2022

Tự đối chiếu ngày 26/12/2026. Không phải chứng nhận. `Có`: đang làm và có bằng chứng. `Một phần`: còn thiếu như ghi. `Chưa`. `Ngoài phạm vi`: không áp dụng cho một dự án một người, không máy chủ riêng.

## NIST SP 800-218 (SSDF 1.1)
| Mã | Thực hành | Trạng thái | Bằng chứng hoặc chỗ thiếu |
|---|---|---|---|
| PO.1 | Xác định yêu cầu bảo mật | Có | `CHUAN.md`, `ASVS_5_0.csv` |
| PO.2 | Phân vai và trách nhiệm | Một phần | `CLAUDE.md`; chỉ một người chịu trách nhiệm, chưa có văn bản vai trò |
| PO.3 | Công cụ hỗ trợ | Có | `.github/workflows/web.yml`, `tests.yml` |
| PO.4 | Tiêu chí kiểm bảo mật | Một phần | CI chạy đủ; luật nhánh chưa bắt buộc CI trước khi gộp |
| PO.5 | Môi trường an toàn | Một phần | bản xem trước dùng chung bí mật và cơ sở dữ liệu với bản chính |
| PS.1 | Bảo vệ mã khỏi sửa trái phép | Một phần | GitHub; chưa bắt buộc duyệt và ký commit |
| PS.2 | Cách kiểm tính toàn vẹn bản phát hành | Chưa | không ký bản triển khai web |
| PS.3 | Lưu giữ bản phát hành | Một phần | lịch sử git, bản triển khai Vercel, artifact SBOM 90 ngày |
| PW.1 | Thiết kế theo yêu cầu bảo mật | Một phần | `PHAN_QUYEN.md`; chưa có mô hình mối đe doạ viết riêng |
| PW.2 | Soát thiết kế | Một phần | phiên điều phối soát PR; không có người soát độc lập |
| PW.4 | Dùng lại thành phần an toàn | Có | `THU_VIEN.md`, `npm audit`, `pip-audit` |
| PW.5 | Viết mã an toàn | Có | `KIEM_DU_LIEU.md`, `npm run lint`, test canh |
| PW.6 | Cấu hình dựng an toàn | Có | tệp khoá, `npm ci`, `check-bundle-secrets.mjs` |
| PW.7 | Soát mã | Có | CodeQL trên PR, `GL3_DOT_2_HAM_VA_DANG_NHAP.md` |
| PW.8 | Kiểm thử mã chạy | Có | vitest, pytest, ma trận RLS |
| PW.9 | Cấu hình mặc định an toàn | Có | `web/next.config.ts`, RLS bật trên mọi bảng |
| RV.1 | Tìm lỗ hổng liên tục | Một phần | quét mỗi đêm và ở PR đụng web; chưa có nơi người ngoài báo lỗi |
| RV.2 | Đánh giá và vá | Có | thời hạn trong `THU_VIEN.md` |
| RV.3 | Tìm nguyên nhân gốc | Một phần | ghi trong `CHANGELOG.md`; chưa có mẫu phân tích |

## ISO/IEC 27001:2022, Phụ lục A, nhóm 8 (công nghệ)
| Mã | Biện pháp | Trạng thái | Bằng chứng hoặc chỗ thiếu |
|---|---|---|---|
| A.8.1 | Thiết bị người dùng cuối | Ngoài phạm vi | không quản thiết bị của trường |
| A.8.2 | Quyền đặc quyền | Một phần | mở khoá khẩn có lý do; tài khoản hạ tầng một người giữ |
| A.8.3 | Hạn chế truy cập thông tin | Có | `PHAN_QUYEN.md`, ma trận RLS |
| A.8.4 | Truy cập mã nguồn | Một phần | kho công khai để đọc; quyền ghi do GitHub quản |
| A.8.5 | Xác thực an toàn | Một phần | `XAC_THUC.md`; quản trị chưa bắt buộc yếu tố phần cứng |
| A.8.6 | Quản lý dung lượng | Một phần | `KET_NOI_VA_TAI_NGUYEN.md`; chưa theo dõi ngưỡng gói |
| A.8.7 | Chống mã độc | Chưa | không quét tệp tải lên |
| A.8.8 | Quản lý lỗ hổng kỹ thuật | Có | `THU_VIEN.md` |
| A.8.9 | Quản lý cấu hình | Một phần | cấu hình trong kho; cấu hình bảng điều khiển của nhà cung cấp chưa lưu đủ |
| A.8.10 | Xoá thông tin | Một phần | xoá theo yêu cầu có; tự xoá theo hạn đang tắt |
| A.8.11 | Che dữ liệu | Có | chấm ẩn danh, bản xuất khử định danh |
| A.8.12 | Chống rò rỉ dữ liệu | Một phần | `DU_LIEU.md`, CSP; không có công cụ giám sát rò rỉ |
| A.8.13 | Sao lưu | Có | `sao-luu.yml`, `dien-tap-khoi-phuc.yml`; cả hai chạy tay đạt ngày 26/12/2026, lượt theo lịch ngày 20/12 lỗi |
| A.8.14 | Dự phòng | Một phần | theo nhà cung cấp; một vùng |
| A.8.15 | Ghi nhật ký | Một phần | `NHAT_KY.md` |
| A.8.16 | Giám sát | Một phần | `kiem-song.yml`, lỗi máy chủ gửi PostHog; chưa cảnh báo sự kiện bảo mật |
| A.8.17 | Đồng bộ đồng hồ | Có | đồng hồ của Neon và Vercel, ghi giờ UTC |
| A.8.18 | Chương trình tiện ích đặc quyền | Ngoài phạm vi | không máy chủ riêng |
| A.8.19 | Cài phần mềm trên hệ thống chạy | Có | chỉ qua triển khai từ kho |
| A.8.20 | An toàn mạng | Ngoài phạm vi | mạng của nhà cung cấp |
| A.8.21 | Dịch vụ mạng | Một phần | TLS; chưa soát cam kết dịch vụ |
| A.8.22 | Phân tách mạng | Ngoài phạm vi | mạng của nhà cung cấp |
| A.8.23 | Lọc web | Ngoài phạm vi | |
| A.8.24 | Dùng mật mã | Có | `KHOA_VA_MAT_MA.md` |
| A.8.25 | Vòng đời phát triển an toàn | Một phần | bảng SSDF ở trên |
| A.8.26 | Yêu cầu bảo mật ứng dụng | Có | `ASVS_5_0.csv` |
| A.8.27 | Kiến trúc an toàn | Có | `docs/ke_hoach/web/KIEN_TRUC_WEB.md`, `PHAN_QUYEN.md` |
| A.8.28 | Viết mã an toàn | Có | như PW.5 |
| A.8.29 | Kiểm thử bảo mật | Một phần | test tự động và CodeQL; chưa kiểm thử xâm nhập độc lập |
| A.8.30 | Phát triển thuê ngoài | Ngoài phạm vi | |
| A.8.31 | Tách môi trường | Một phần | bản xem trước chưa tách khỏi bản chính |
| A.8.32 | Quản lý thay đổi | Một phần | PR và CI; luật nhánh chưa bắt buộc |
| A.8.33 | Dữ liệu kiểm thử | Một phần | test dùng dữ liệu mô phỏng; bản xem trước dùng chung cơ sở dữ liệu với bản chính |
| A.8.34 | Bảo vệ hệ thống khi đánh giá | Chưa | chưa có đợt đánh giá |

Nhóm 5 đến 7 của Phụ lục A (tổ chức, con người, vật lý) không đối chiếu: đó là việc của một tổ chức.
