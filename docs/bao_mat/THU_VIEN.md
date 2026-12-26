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
