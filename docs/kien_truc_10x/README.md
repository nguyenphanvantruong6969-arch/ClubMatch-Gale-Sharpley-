# Kiến trúc "10×" — bộ tài liệu hướng dẫn (2026-12-20)

Đọc theo thứ tự:

| Tệp | Trả lời câu hỏi |
|---|---|
| `01_DO_DAC_HIEN_TRANG.md` | Thời gian thật sự đi đâu? Có nên viết lại bằng Rust? (Không — 95 % thời gian là tệp Excel trung gian) |
| `02_KIEN_TRUC_DICH.md` | Hệ thống nên trông thế nào; 8 quyết định kiến trúc và phương án bị loại |
| `03_BAO_MAT.md` | Ai có thể tấn công, bằng cách nào, chặn ra sao |
| `04_TRAI_NGHIEM_VA_RO_RANG.md` | Học sinh/giáo viên/admin đi qua mấy bước, thấy gì |
| `05_LO_TRINH.md` | Làm mục nào trước, khi nào là xong, việc nào cần Truong |
| `07_TANG1_DAC_TA.md` | Tầng 1 tính năng cho người dùng: chân dung, hành trình, 6 tính năng, rào chắn, prompt giao việc |
| `08_PHAN_BIEN_CO_HOI_THU_HAI.md` | Phản biện độc lập §3.5 và §3.2: 7 lỗi xếp hạng, thiết kế lại tối thiểu, bộ test, 10 câu cần Truong quyết |
| `do_toc_do_xep_web.py` | Script tái lập số đo tốc độ |
| `../ke_hoach/MD_MA_DANG_NHAP_KIEN_TRUC.md` | Chi tiết mã đăng nhập cá nhân |

Ba điều quan trọng nhất:
1. **Tốc độ**: bỏ tệp Excel trung gian trên đường xếp web → nhanh ~10–15× (P1). Rust không giúp gì ở đây.
2. **Bảo mật**: mã cá nhân 80 bit lưu dạng băm; admin bắt buộc 2 lớp; công bố trước mã băm hạt giống để ai cũng kiểm được.
3. **Rõ ràng**: học sinh từ 6+ bước xuống 3 bước (quét QR → xếp nguyện vọng → nộp).
