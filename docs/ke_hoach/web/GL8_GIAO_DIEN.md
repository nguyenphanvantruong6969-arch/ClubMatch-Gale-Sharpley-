# GL8: trợ năng, tốc độ tải, SEO (25/12/2026)

## Cách đo

- **Trợ năng và bố cục:** `web/scripts/gl8/kiem.cjs` trên máy thử cục bộ (bản `next build`, dữ liệu **mô phỏng**, xem GL4): 76 địa chỉ theo
  quản trị, giáo viên, học sinh, phụ huynh, quản trị nền tảng, khách × sáng và tối × 360 và 1280 px = **304 lượt**, bật giảm chuyển động.
  axe-core với bộ luật WCAG 2.0 tới 2.2 mức A, AA và nhóm khuyến nghị.
- **Tốc độ và SEO:** Lighthouse 13 trên **web thật** (chỉ đọc), 8 trang công khai × điện thoại và máy tính. Đây là số đo phòng thí nghiệm
  từ một máy chủ đám mây, không phải số đo trên điện thoại của học sinh.

## Trợ năng: trước và sau

| Đo trên 304 lượt | Trước | Sau |
|---|---|---|
| Tràn ngang, chữ dưới 15 px, trang không đúng một `h1` | 0 | 0 |
| Nút VI / EN: tên đọc lên không chứa chữ đang hiện (WCAG 2.5.3) | mọi trang | 0 |
| Bảng cuộn được nhưng bàn phím không tới được (WCAG 2.1.1) | 22 lượt | 0 |
| Ô chọn ở trang Lịch cao 22 px (WCAG 2.5.8 đòi 24, DESIGN đòi 48) | 8 lượt | 0 |
| Liên kết «Trang tự kiểm công khai» cao 20 px | 4 lượt | 0 |
| Hai nút tô đầy trong một trang (Phụ huynh) | 4 lượt | 0 |
| `/favicon.ico` | 404 | có |

Còn lại: axe báo `label-content-name-mismatch` ở chuông thông báo (232 lượt). Tên đọc lên là «Thông báo, 2 chưa đọc», đã chứa chữ
đang hiện; đổi tên theo nhiều cách axe vẫn báo, vì nó ghép cả số trong huy hiệu vào chữ hiện. **Coi là báo nhầm, không sửa.**
Liên kết «Tự thử» / «Try it» ở trang chủ cao 19 px: đạt WCAG 2.5.8 nhờ khoảng trống quanh nó, chưa đạt mức 48 px của DESIGN L4.
Chưa sửa vì thuộc phần trang chủ đang được đổi kiểu ở PR #186.

## Tốc độ (web thật, trước khi sửa)

| Trang | Điểm điện thoại / máy tính | LCP điện thoại | TBT điện thoại | CLS máy tính |
|---|---|---|---|---|
| `/` | 88 / 99 | 1,1 s | 480 ms | 0,007 tới 0,071 |
| `/demo` | 93 / 99 | 2,7 s | 220 ms | 0 tới 0,072 |
| `/hoi-dap` | 97 / 99 | 2,3 s | 140 ms | 0,037 tới 0,065 |
| `/cach-hoat-dong` | 91 / 93 | 2,6 s | 280 ms | **0,166** (ba lần đo như nhau) |
| `/dang-nhap` | 96 / 100 | 2,3 s | 180 ms | 0,001 |
| `/vao` | 98 / 100 | 2,3 s | 120 ms | 0,005 |
| `/lien-he` | 96 / 100 | 2,3 s | 190 ms | 0 |
| `/en` | 79 / 100 | 2,8 s | 670 ms | 0,007 |

**Đã sửa: CLS 0,166** (DESIGN L18 đòi tối đa 0,1). Khung chờ chỉ cao 682 px nên chân trang hiện ra trong màn hình, rồi bị đẩy xuống khi
nội dung 2883 px về. Khung chờ nay cao ít nhất một màn hình. Đo lại trên máy thử, ba lần: **0** (trước sửa 0,164). Số trên web thật
phải đo lại sau khi gộp.

**Chưa sửa:** TBT trên điện thoại giả lập 480 ms (`/`) và 670 ms (`/en`), cao hơn mức 200 ms thường dùng. Muốn giảm cần tách mã trang
chủ; là việc lớn hơn GL8.

## SEO

- Sáu trang công khai đạt 100 điểm SEO. `/dang-nhap` và `/vao` được 54 vì cố ý không cho lập chỉ mục (`noindex`), đúng ý định.
- `robots.txt`, `sitemap.xml` (kèm bản VI / EN), tiêu đề, mô tả, `canonical`, `hreflang`, Open Graph đã có sẵn.
- Chưa có ảnh Open Graph: chia sẻ liên kết sẽ không có hình. Cần một ảnh do Truong duyệt.

## Trợ năng ở trang chủ theo Lighthouse (96 điểm)

Lighthouse báo chữ xám nhạt trên trang chủ. Đó là hiệu ứng hiện dần theo cuộn: khối chưa cuộn tới có độ mờ 0,35, cuộn tới thì 1,0.
Với «giảm chuyển động», axe không thấy lỗi tương phản. Khối vừa ló ở mép dưới màn hình có lúc còn mờ; giữ hay bỏ là lựa chọn thiết kế.

## Danh sách kiểm mục 8 của `DESIGN.md`

| Mục | Kết quả |
|---|---|
| Trang thật ở 360 và 1280 px, sáng và tối | đã đo 304 lượt; chỉ xem bằng mắt một số ảnh |
| Đếm nút tô đầy | đã đo, sửa một trang |
| Không chữ dưới 15 px | đạt |
| `web/scripts/kiem-trang-cong.mjs` | đạt trên bản dựng sau sửa |
| Nhìn lướt (squint), tên rất dài, dữ liệu rỗng, đọc to từng câu | **chưa làm** |
| Chặn script rồi bấm (L1), tải chậm, bấm gửi khi mạng chậm (L2) | **chưa đo lại**; CI chạy `kiem-phan-ung.mjs` |
| Bản tối: bề mặt gần thì sáng hơn (L14) | lỗi đã biết trong DESIGN, Truong chọn chưa làm |

## Cần Truong

- Câu ở thanh cookie còn «Bạn dưới 16 tuổi: nhờ phụ huynh hoặc thầy cô…», trái luật xưng hô (mục 8, luật 8). Văn bản đồng ý chỉ đổi khi
  Truong duyệt, nên chưa đổi.
- Có làm ảnh Open Graph không.

## Chưa kiểm

Trình đọc màn hình thật, iPhone và Android thật, Safari, thu phóng 200%, mạng chậm thật, trang có 800 học sinh.
