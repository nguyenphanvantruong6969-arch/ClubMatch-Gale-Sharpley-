# Thư viện bên thứ ba: thời hạn vá, cập nhật và danh mục (ASVS 15.1.1, 15.1.2, 15.2.1)

Áp dụng cho web (`web/package-lock.json`, `web/requirements.txt`) từ ngày 26/12/2026. Phần mềm kiosk Windows không thuộc phạm vi ASVS của web.

## Thời hạn
Tính từ ngày lỗ hổng được công bố và CI hoặc người bảo trì thấy nó.

| Mức của lỗ hổng | Hạn vá hoặc gỡ |
|---|---|
| Nghiêm trọng (critical) | 7 ngày; đang bị khai thác thì ngay |
| Cao (high) | 14 ngày |
| Trung bình (moderate) | 90 ngày |
| Thấp (low) | lần cập nhật định kỳ kế tiếp |

Không vá được đúng hạn thì ghi lý do, biện pháp bù và ngày xem lại vào bảng "Ngoại lệ đang mở".

## Cập nhật định kỳ
- Bản vá và bản phụ: gom mỗi tháng.
- Bản chính mới: trong 6 tháng, hoặc ghi lý do giữ bản cũ.
- Thư viện mới phải ghim phiên bản, nằm trong tệp khoá và được ghi trong PR.

## Kiểm tự động
`.github/workflows/web.yml` chạy trên PR đụng web và mỗi đêm trên `main`:
- `npm audit --audit-level=high`: chặn lỗ hổng cao và nghiêm trọng.
- `pip-audit -r web/requirements.txt`: chặn mọi lỗ hổng đã công bố của gói Python và gói kéo theo.

Lỗ hổng trung bình và thấp được xem ở lần cập nhật hằng tháng bằng `npm audit`.

Đo ngày 26/12/2026: `npm audit` 0 lỗ hổng mọi mức, `pip-audit` không thấy lỗ hổng.

## Danh mục thư viện (SBOM)
`web/scripts/sbom.mjs` đọc `package-lock.json` và `requirements.txt`, ra tệp CycloneDX 1.5 gồm mọi gói trực tiếp và gói kéo theo. CI tạo lại ở mỗi lượt chạy web và giữ 90 ngày (artifact `sbom-web`). Nguồn được tin: `registry.npmjs.org` (có mã băm, `npm ci` kiểm) và PyPI (ghim phiên bản). `web/tests/av1d_sbom.test.ts` chặn gói npm lấy từ nơi khác.

## Ngoại lệ đang mở
Không có.

## Thư viện rủi ro (ASVS 15.1.4)
| Gói | Vì sao coi là rủi ro | Dùng ở đâu |
|---|---|---|
| `pdf-lib`, `@pdf-lib/fontkit` | bản phát hành mới nhất từ 2021 và 2020 | tạo phiếu mã PDF ở máy chủ; không đọc PDF của người dùng |
| `@neon/auth` | phiên bản 0.x, giữ việc đăng nhập | đăng nhập, phiên |
| `web-push` | xử lý khoá và gọi ra địa chỉ do trình duyệt cấp; đang ở bản cũ hơn bản chính mới | thông báo đẩy |
| `openpyxl` (Python) | đọc và ghi tệp Excel | đọc bảng dựng từ dữ liệu của trường |
| `posthog-js` | chạy trong trình duyệt của học sinh | đo lường, lỗi |

## Chức năng nguy hiểm (ASVS 15.1.5)
| Chức năng | Ở đâu |
|---|---|
| Chạy SQL bỏ qua RLS (`service_role`) | `web/src/lib/db/admin.ts` và nơi gọi |
| Hàm SQL quyền cao (`SECURITY DEFINER`) | `web/neon/migrations/` |
| Nhận và phát lại tệp người dùng tải lên | `web/src/lib/media/`, `web/src/lib/lam_bai/` |
| Phân tích CSV, JSON người dùng đưa vào | `web/src/lib/thanh_vien/csv.ts`, `web/src/lib/thu_thach/` |
| Chèn HTML trực tiếp (mã QR do máy chủ sinh) | `web/src/app/[locale]/a/[org]/thanh-vien/page.tsx` |
| Chạy động cơ Python trên dữ liệu của trường | `web/api/` |
| Gọi tới địa chỉ do trình duyệt cấp | `web/src/lib/thong_bao/` |
