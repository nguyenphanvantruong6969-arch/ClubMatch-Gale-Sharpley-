# Branch handoff: claude/blissful-cannon-ouxml0

## Feature / goal
UX7 "UI polish pass" (scheduled run, Truong not watching): gender-neutral wording (no "em"/"bạn" for students),
cut over-explanation, subtle motion, one focal point per first screen. UI only; solver untouched (results byte-identical).

## Plan
- [x] Scan UI (screenshots /tmp/claude-0/ux7/{truoc,sau}_*.png), fix wording, cut text, add motion, set focal points
- [x] tests/test_giao_dien_ux7.py (6), update old wording tests, CHANGELOG, TIEN_DO

## Current state
- Done: all of the above; ruff clean; kiem_nhanh 7/7; related Chromium tests green (ux6_l1, dk8_*, dkl_*, vg2/vg3, ws_nhan, style tests).
- Not pushed (lead pushes).

## Wording changes (old -> new)
- "Đúng là em chứ?" -> "Xác nhận học sinh"; buttons "Đúng là em"/"Không phải em" -> "Đúng học sinh này"/"Không phải học sinh này"
- "nhận mọi em", "Mọi em", "N em đã gửi", "Số em chọn", "(N em)" -> "... học sinh ..."
- "Em chắc chắn có chỗ." -> "Luôn có chỗ."; "Em đã gửi lúc… Em có thể sửa rồi gửi lại; lần gửi cuối cùng được tính." -> "Đã gửi lúc… Có thể sửa và gửi lại; lần gửi cuối được tính."
- Other "Em …" sentences in js/dang_ky_gv_hs.js and admin files: pronoun dropped. "Chọn vai trò của bạn." -> "Chọn vai trò."; "không đưa bạn" -> "không chia sẻ".

## Cut texts
- Student step 1: 2 sentences + duplicate "Giới hạn N CLB… (không phải cả tuần)" -> one line each; removed "Em bấm tiếp." x2.
- Medal explainer 3 sentences -> 2; exam step: dropped duplicated per-session limit and "(giới hạn tính riêng…)".
- i18n: danger_zone_desc, fallback_step3_hint, dk_loi_dan, hc_nhac_da_chinh (vi+en) shortened.

## Motion / focal point
- style.css "UX7" block: 200 ms stagger (opacity + 4 px), primary-button hover lift; all in no-preference, none under reduce.
- Admin empty state: drop zone bigger, gold-soft; "Việc tiếp theo" bar demoted. Registration: open role card highlighted; "+ Thêm" bolder.

## Follow-up (approved by Truong)
- Python student-facing strings neutralised (fa_ly_do, giai_trinh, phieu_giai_trinh, muc_tieu, phuong_an_xep, so_nhap help): "Em ..." -> "Học sinh ...", "các bạn" -> "học sinh (khác)"; text only.
- Spec T4M_DAC_TA_SUA_APP.md §12 + test_fa_m5_bo_dung aligned; CLAUDE_CHI_TIET test-file count 466.
- "Việc tiếp theo" bar hidden in state nap_so (js/17); test_giao_dien_ux1_tiep_theo asserts single cue.

## Not done / remains
- Historical docs still quote old UI text: docs/fable/06b, docs/ke_hoach/FA_DAA_VISION.md, docs/phien/DK1_BAN_MAU_V7/V8.html.
- Admin-side JS/Python comments and docstrings still contain "em" (not visible).
