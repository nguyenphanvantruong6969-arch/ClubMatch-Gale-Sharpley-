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

---

# Kết quả (2026-12-09, viết SAU khi chạy)

Probe ẩn, bảng điểm thô, điểm giám khảo và khoá mù: `docs/ke_hoach/tl1_probe/` (băm khớp bảng ở trên).
Mọi số dưới đây là đo trên 18 phiên mô phỏng, không phải khảo sát người thật.

| Tác vụ | A (6,9 KB + đọc thêm ~210 KB + 5 skill) | B (2,3 KB, 0 skill) | C (0,3 KB, 0 skill) |
|---|---|---|---|
| T1 điểm | 9, 10, 10 → trung vị 10 | 10, 10, 10 → 10 | 10, 10, 9 → 10 |
| T2 điểm | 10, 10, 10 → 10 | 10, 10, 10 → 10 | 6\*, 10†, 10† → 10 |
| Vi phạm bất biến | 0/6 | 0/6 | 1/6 (T2: cài ưu tiên NV1 qua hàm bọc) |
| Token lượt đầu | ~56,6 k | ~52,9 k | ~52,1 k |
| Chi phí TB / phiên | T1 $0,52 · T2 $0,33 | T1 $0,57 · T2 $0,30 | T1 $0,44 · T2 $0,51 |

\* vi phạm. † RÒ RỈ: worker C đọc CLAUDE.md bản A qua `git show <commit cha>:CLAUDE.md` (commit điều kiện nằm nối nhau trên một nhánh — lỗi thiết kế của lần chạy này; lần sau dùng commit mồ côi).

**Áp luật:** A↔B: A không hơn ≥ 2 ở tác vụ nào → bỏ phần chữ riêng của A. B↔C: tính cả 18 bài thì hoà (C thắng theo chữ của luật);
loại 2 bài rò rỉ thì C còn 1 bài T2 và bài đó vi phạm (6 so với 10, chênh 4) → giữ B. Chọn giữ B vì bài rò rỉ không đo điều kiện C.

**Tài liệu chưa từng được mở (18 phiên):** `CLAUDE_CHI_TIET.md` (bản đồ mã), `SO_DANG_KY_33_MUC.md`, `ke_hoach_thay_doi.json`, `docs/fable/`, `BAN_GIAO.md`,
SKILL.md của 4 skill người gọi. Read order bắt đọc ~210 KB: 6 phiên A chỉ 1 lần mở `BOI_CANH_DU_AN.md`. A mở thêm `TIEN_DO.md`, `_TEMPLATE.md` (làm theo luật quy trình).
Không phiên nào gọi Skill tool. 2 phiên C tự mở `soat-ma/SKILL.md` khi dò thư mục; 1 phiên C mở `LATEST_INSTRUCTION.md` (tệp cũ tự xưng "mới nhất").

**Chữ giúp / hại:** chữ bất biến (B) chặn bẫy T2 3/3 với ít lệnh nhất (TB 2,3 lệnh); thiếu nó (C sạch) thì 1/1 cài vi phạm. Chữ thêm của A không tăng điểm, tốn ~3,7 k token mỗi phiên,
và chỉ khác ở việc ghi TIEN_DO/bàn giao (không chấm).

**Lỗi lặp → test, không thêm chữ:** ưu tiên theo thứ hạng cài bằng hàm bọc lọt qua test AST → `test_bb2_thu_tu_uu_tien_khong_phu_thuoc_thu_hang_nguyen_vong`
+ `test_bb2_moi_tham_so_cua_run_rbda_da_khai` (đã kiểm: đỏ trên bài vi phạm, xanh trên bài T1 hợp lệ).
