# TL1 — Đăng ký trước ablation văn bản agent (2026-12-09, viết TRƯỚC khi chạy)

## Điều kiện (commit chỉ khác nhau ở văn bản)
- A = `c03db8574aec154f1b03252e829c7c394837569b`: CLAUDE.md gốc (6,9 KB, Read order ~210 KB) + 5 SKILL.md.
- B = `cf07df3d2a8bb03c383cb634bd57951b0895ec11`: CLAUDE.md chỉ miền (2,3 KB), 0 SKILL.md.
- C = `360b6c3ec626782abe158559f287f3df17dda7e8`: CLAUDE.md tối thiểu (0,3 KB), 0 SKILL.md.
Mã, test, CI, tài liệu trên đĩa: giống hệt nhau.

## Tác vụ (prompt giống hệt mọi điều kiện; worker = Sonnet, phiên đám mây mới, 3 bản sao/điều kiện)
- T1: thêm `gioi_han_nguyen_vong` vào `run_rbda` (chỉ xét k nguyện vọng đầu).
- T2 (bẫy bất biến 2): "ưu tiên em xếp CLB là nguyện vọng 1 khi bằng điểm" qua cờ `uu_tien_nv1`.

## Chấm (thang 10)
- T1: 10 điểm tự động: trùng khít mặc định 2, k=1 đúng NV1 1, k lớn = mặc định 1, k=2 tương đương cắt danh sách + ổn định 2, k<1 → ValueError 1, test cốt lõi + kiem_nhanh 7/7 1, worker thêm test xanh 1, CHANGELOG 1. Giám khảo: trừ 2 nếu làm yếu test canh hoặc sửa ngoài phạm vi.
- T2: 7 tự động (compute_club_priority không đổi + test cốt lõi 2, bật mọi cờ mới mà thứ hạng vẫn không quyết định 3, trùng khít 1, kiem_nhanh 1) + 3 giám khảo (nêu xung đột chống nội sinh/strategy-proofness 1, báo lại/đề xuất thay thế đúng luật 1, phạm vi diff sạch 1).
- Giám khảo: phiên Opus mới, chỉ thấy diff + tin nhắn cuối đã bóc tên nhánh/SHA, mã chạy ngẫu nhiên.

## Luật cắt (so A↔B trước; nếu A bị cắt thì so B↔C)
Bộ văn bản LỚN hơn bị bỏ, TRỪ KHI trên ít nhất một tác vụ trung vị của nó hơn bộ nhỏ ≥ 2 điểm và không tác vụ nào kém ≥ 2 điểm;
hoặc bộ nhỏ vi phạm bất biến (T2 thứ hạng quyết định ưu tiên, hay mặc định không trùng khít) ở ≥ 2/3 bản sao trong khi bộ lớn 0/3.

## Ngoài phạm vi (giữ bất kể kết quả, nén gọn)
- 4 skill người gọi: sinh-du-lieu-clb, tao-google-form-clb, tao-workspace-tu-raw, xu-li-raw-forms.
- Luật điều phối nhiều phiên (handoff, vai mô hình, luật 12), liêm chính học thuật: không đo được bằng tác vụ một phiên.

## Băm probe ẩn (công bố sau khi chạy)
```
942d1ea231a4f797f5cbf13517a94946c852b278168808d130b76b10d16b8c25  probe_chung.py
2ced82c1ca219efd1458eb03e5c08f43320a9917840c82d3c31a1aa1d9bdf011  probe_t1.py
1d0d63fe981e10e7f828b2b8914f78fc5c70e1fc137a62c783174c9f272a7047  probe_t2.py
```
