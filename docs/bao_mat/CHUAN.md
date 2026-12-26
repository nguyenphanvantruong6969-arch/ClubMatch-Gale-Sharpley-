# Các chuẩn bảo mật ClubMatch theo (AV1)

Truong, 26/12/2026: "just find the standard and follow it", mục tiêu ASVS mức 3 và các chuẩn dưới đây.

| Chuẩn | Áp dụng cho ClubMatch | Cách theo | Được phép nói gì |
|---|---|---|---|
| **OWASP ASVS 5.0, mức 3** | Có, chuẩn chính cho mã và cấu hình | `ASVS_5_0.csv`: 345 yêu cầu, mỗi dòng có trạng thái và bằng chứng | "Tự đánh giá theo ASVS 5.0", kèm số mục đạt. OWASP không cấp chứng nhận |
| **NIST SSDF (SP 800-218)** | Có, chuẩn cho quy trình làm phần mềm | Bảng đối chiếu ở lô D | "Tự đối chiếu theo SSDF" |
| **ISO/IEC 27001** | Một phần: chuẩn dành cho tổ chức, cần chính sách, người chịu trách nhiệm và đơn vị đánh giá độc lập | Chỉ đối chiếu các biện pháp kỹ thuật của Phụ lục A | Không được nói "đạt ISO 27001" |
| **SOC 2 Type II** | Một phần: cần kiểm toán viên theo dõi hoạt động trong một khoảng thời gian | Dùng chung bằng chứng với ISO (nhật ký, sao lưu, phân quyền) | Không được nói "đạt SOC 2" |
| **PCI DSS 4.0** | Không: web không nhận, lưu hay chuyển dữ liệu thẻ | Giữ nguyên như vậy. Sau này nếu thu tiền thì dùng trang thanh toán của nhà cung cấp, rồi soát lại | "Không thuộc phạm vi" |
| **Checklist của Cloudflare** | Có, danh sách ngắn để soát chéo | Trang chặn truy cập tự động (403) ngày 26/12/2026; cần nội dung do Truong dán | Chưa đối chiếu |

## Trạng thái trong `ASVS_5_0.csv`
- `chua_soat`: chưa ai kiểm. `dat`: đã kiểm, có bằng chứng (tệp mã, test hoặc tài liệu nhà cung cấp).
- `mot_phan`, `chua_dat`: còn thiếu, `ghi_chu` nói thiếu gì, `lo` nói lô nào sửa.
- `nha_cung_cap`: do Neon, Vercel hay Google thực hiện; bằng chứng là tài liệu chính thức của họ. Không tìm được tài liệu thì ghi `chua_dat`.
- `khong_ap_dung`: ClubMatch không có tính năng đó.
- `ngoai_le`: không làm được trên nền tảng hiện tại hoặc với học sinh; phải ghi lý do, rủi ro còn lại và biện pháp bù. Ngoại lệ **không tính là đạt**.

Chỉ nói "đạt mức N" khi mọi yêu cầu của mức đó và các mức dưới là `dat`, `nha_cung_cap` hoặc `khong_ap_dung`.

## Các mục mức 3 dự kiến khó hoặc không làm được trên nền tảng hiện tại
| Mục | Đòi gì | Dự kiến |
|---|---|---|
| 6.3.3 | Một lớp xác thực bằng phần cứng (passkey, khóa FIDO) | Làm cho quản trị và giáo viên. Học sinh vào bằng mã cá nhân: ngoại lệ có lý do |
| 6.3.6 | Không dùng email để xác thực | Bỏ được sau khi quản trị và giáo viên đã có passkey |
| 10.3.5, 10.4.13 | Token gắn với thiết bị, PAR | Tùy Neon Auth và Google |
| 11.7.1, 13.3.3 | Mã hóa toàn bộ bộ nhớ, khóa nằm trong mô-đun riêng | Tùy Vercel và Neon; có thể phải đổi gói hoặc thêm dịch vụ |
| 12.1.5 | Encrypted Client Hello | Vercel tự bật khi có thể; tên máy hiện tại chưa thấy |

## Hạn phiên đăng nhập (7.1, 7.3)

Phiên sống tối đa 30 ngày và hết hạn sau 7 ngày không dùng (`web/src/lib/auth/han_phien.ts`). Lý do: học sinh và giáo viên dùng theo đợt đăng ký vài tuần, trên máy cá nhân; đăng nhập lại mỗi tháng một lần là chấp nhận được, còn phiên bỏ quên trên máy dùng chung không sống quá một tuần. Đây là con số mặc định, Truong đổi được.

Nguồn danh mục: OWASP ASVS 5.0.0, https://github.com/OWASP/ASVS, giấy phép CC BY-SA 4.0 (`yeu_cau` giữ nguyên văn tiếng Anh).

## Số đếm (cập nhật sau lô D phần mức 2 tài liệu, ngày 26/12/2026)

| Mức | `dat` | `nha_cung_cap` | `khong_ap_dung` | `mot_phan` | `chua_dat` | `ngoai_le` | `chua_soat` | Tổng |
|---|---|---|---|---|---|---|---|---|
| 1 | 35 | 7 | 12 | 11 | 5 | 0 | 0 | 70 |
| 2 | 74 | 6 | 42 | 41 | 20 | 0 | 0 | 183 |
| 3 | 18 | 1 | 20 | 18 | 35 | 0 | 0 | 92 |
| Cộng | 127 | 14 | 74 | 70 | 60 | 0 | 0 | 345 |

Việc còn lại theo lô (`mot_phan` + `chua_dat`):

| Lô | Mức 1 | Mức 2 | Mức 3 |
|---|---|---|---|
| B | 4 | 15 | 15 |
| C | 12 | 27 | 10 |
| D | 0 | 19 | 28 |

Bằng chứng đo trên trang thật: `DO_TRUC_TIEP_2026-12-26.md`. Bảng là tự đánh giá; chưa mức nào đạt đủ.
