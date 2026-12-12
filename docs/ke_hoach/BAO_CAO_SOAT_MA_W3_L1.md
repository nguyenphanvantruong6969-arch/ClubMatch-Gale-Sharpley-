# Báo cáo soát mã W3-L1 (web)

Phạm vi: diff `a35db07..HEAD` (chỉ `web/`, `tests/test_w3_xuat_so_nhap.py`, CHANGELOG, TIEN_DO). Không đụng tệp sản phẩm của kiosk
(`git diff --stat a35db07..HEAD -- '*.py' ':!web' ':!tests'` rỗng). Hàm cũ bị chạm (một bậc): `dang_ky_sang_xep.so_nhap_b64_tu_dk`,
`dk2_so_nhap.ghi_tu_ban_mau`, `api_dang_ky.dk_xuat_so_nhap` / `dk_xuat_ban_mau` (chỉ GỌI, không sửa).
Mốc test: vitest 55 ca, `tests/test_w3_xuat_so_nhap.py` 8 ca, `tests/test_w0_dong_co_web.py` 26 ca đều qua; `tsc`, `eslint`, `ruff` sạch.
`kiem_nhanh.py --co-so origin/claude/w3-hoc-ky-dang-ky`: 7/7 ĐẠT (kho chưa có `origin/main`; mặc định thì `trung_khit` KHÔNG ĐẠT vì thiếu nhánh).
Báo cáo chỉ nói điều đã đo; mục ghi "chưa đo" là chưa đo.

## Tầng 1 — Lõi thuật toán
| Mục | Kết quả | Bằng chứng |
|---|---|---|
| 1 Bất biến 2 | ĐẠT | Không sửa `compute_club_priority` hay tệp kiosk. Huy chương mặc định suy từ thứ hạng CHỈ ở `huy_chuong.ts`; test duyệt cả 6 cách đặt (3 CLB) và 24 cách (4 CLB) bằng hoán đổi, đúng ngoại lệ D2 |
| 3 Mặc định không đổi | ĐẠT | `trung_khit` 15 ca (3 bộ × 5 seed) trùng khít |
| 6 Biên | ĐẠT | điểm sàn 0/10/-1/11/5.5/undefined; chỉ tiêu 0, 2.5, null; CLB Tự do không huy chương; < 3 CLB không Tự do |
| 2, 4, 5, 7 | không áp dụng | L1 không đổi khoá ưu tiên, hàm lựa chọn, `verify_stability`, STB |

Phát hiện:
| # | Mức | Tệp | Hàm | Vấn đề | Đường xảy ra | Sửa | Chắc chắn? |
|---|---|---|---|---|---|---|---|
| 1 | nên sửa | `web/src/lib/hoc_ky/huy_chuong.ts` | `hoanDoi` | Đổi chỗ hai CLB đều chưa có huy chương vẫn đặt `laMacDinh = false` | 5 CLB, đổi D↔E (không CLB nào có huy chương) → huy chương không đổi nhưng em bị coi là "đã chỉnh tay", đổi thứ tự sau đó không còn tự cập nhật | trả nguyên trạng khi cả hai không có huy chương | đã tái hiện (test mới "đổi hai CLB đều chưa có huy chương") — **ĐÃ SỬA trong lô này** |

## Tầng 2 — Backend (`web/api/so_nhap/xuat.py`)
| Mục | Kết quả | Bằng chứng |
|---|---|---|
| 3 Bất biến 6 | ĐẠT | trả `{ok, data, errors}`; mã duy nhất `dk_khong_xuat_duoc` và `tep_khong_hop_le`, đều có trong `i18n_errors.py` |
| 7 Dữ liệu bẩn | ĐẠT | CLB không tồn tại, `dinhDang` sai, `[1,2]`, `clb:[{"ma":None}]` → lỗi `dk_khong_xuat_duoc`, không ném, không có tệp |
| 8 Đường dẫn/SQL | ĐẠT | không nhận đường dẫn, không SQL; tệp tạm do `so_nhap_b64_tu_dk` tự dọn |
| 9 Quyền | CẦN SỬA (L3) | xem phát hiện 2 |
| Hiệu năng | ĐẠT (đo) | 800 học sinh, ~3 nguyện vọng/buổi: 1,47 s, 279 KB base64 |
| 1, 2, 4, 5, 6, 10 | không áp dụng | không có ghi CSDL, khoá, hàng loạt hay xuất trang |

| # | Mức | Tệp | Hàm | Vấn đề | Đường xảy ra | Sửa | Chắc chắn? |
|---|---|---|---|---|---|---|---|
| 2 | nên sửa | `web/api/so_nhap/xuat.py` | `handler.do_POST` | Chưa có xác thực: ai biết địa chỉ đều gọi được bộ đổi định dạng (tốn CPU, tối đa 8 MB/lần) | POST JSON lớn lặp lại tới `/api/so_nhap/xuat` → tốn tài nguyên; không lộ dữ liệu vì hàm không lưu và không đọc gì | L3: kiểm token Supabase + vai quản trị của trường trước khi gọi `xuat()`; thêm test | suy luận. Đã ghi trong docstring và CHANGELOG; **hoãn sang L3 theo kế hoạch** (cần W2) |

## Tầng 3 — Giao diện
Không áp dụng: L1 không có giao diện. Chưa có `window.pywebview` hay trang web mới nào; chuỗi lỗi chỉ là mã `{code, params}`, câu chữ sang i18n ở L3
(các mã mới của `giai_doan.ts`/`loai_clb.ts` như `chuyen_khong_hop_le`, `ngay_thieu_clb_tu_do` chưa có chuỗi — việc L3).

## Tầng 4 — Vệ sinh, tài liệu, test
| Mục | Kết quả | Bằng chứng |
|---|---|---|
| 1 Mã chết | ĐẠT có ghi chú | `loaiMacDinhKhongNop`, `nhacVangTuyenChon`, `danhSachCachDat`, `kiemTraChuyen`… chưa có nơi gọi ngoài test: là thư viện cho L2–L4, đúng kế hoạch. `ruff` sạch |
| 2 i18n | ĐẠT | `chu_cam`, `i18n_khoa`, `ma_loi_js` ĐẠT |
| 3 Tài liệu | ĐẠT | CHANGELOG + TIEN_DO + tick Plan L1; số ca test ghi đúng (55 vitest, 8 pytest) |
| 4 Test yếu (gây hỏng tạm) | ĐẠT | 7 đột biến, test đỏ cả 7, đã hoàn tác, `git status` sạch: bỏ nhánh `laMacDinh` (2 ca đỏ); `<` → `<=` ở mốc 5 ngày (1); điểm sàn `<= 10` → `<= 11` (1); bỏ chặn CLB Tự do ở `hoanDoi` (1); bỏ sắp xếp học sinh khi xuất (2); bỏ huy chương khi dựng JSON (2); `xuat.py` xoá huy chương trước khi ghi (parity đỏ). Không có `sleep` cứng; test không bỏ qua im lặng |

## Bốn khía cạnh
- Bảo mật: không có SQL/XSS/bí mật; xác thực còn thiếu (phát hiện 2).
- Hiệu năng: đo 1,47 s cho 800 em. Chưa đo trên Vercel.
- Đúng đắn: phát hiện 1 đã sửa. Ngày/CLB lạ khi sắp xếp trong `dungBanMau` rơi về cuối (`1e9`); dữ liệu sai thì kiosk từ chối ở `tu_ban_mau`, đã có test dữ liệu sai.
- Bảo trì: bảng chuyển giai đoạn một chỗ; L2 phải dựng lại ĐÚNG bảng và điều kiện này trong SQL (chưa có test chéo TS ↔ SQL: việc của checker/L2).

## Điểm tốt
- Mẫu parity không "tự bịa": `test_mau_dung_la_du_lieu_kiosk_tu_xuat` so mẫu với JSON mà chính kiosk xuất ra từ cùng dữ liệu (kể cả huy chương chỉnh tay).
- Bộ dựng TypeScript phải ra đúng mẫu đó, nên TS ↔ JSON ↔ Sổ nhập ↔ kết quả xếp được nối bằng test (3 seed, số bốc thăm khác nhau theo seed).

## Kết luận
Tầng 1: Đạt (1 phát hiện nên sửa, đã sửa). Tầng 2: Đạt, một việc hoãn L3 (xác thực). Tầng 3: không áp dụng. Tầng 4: Đạt.
Phát hiện: chặn 0, nên sửa 2 (1 đã sửa, 1 hoãn L3), nhỏ 0.

Danh sách sửa: (1) `hoanDoi` hai CLB không huy chương — Đã sửa. (2) Xác thực cho `xuat.py` — Đề xuất, làm ở L3.
