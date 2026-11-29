# Branch handoff: claude/tk1-deslop-giao-dien

## Feature / goal
TK1 (NEW item, proposed 2026-11-28, pending Truong's approval — running the lead prompt = approval): make the kiosk UI
calm and steady ("deslop"). UI only: `style.css`, `index.html`, `js/*.js`, `i18n.js` labels. No backend, algorithm,
CSV or schema change (invariants 1–8 untouched by construction). Audit + numbers: `docs/ke_hoach/TK1_DESLOP_GIAO_DIEN.md`.
Out of scope: registration portal `dang_ky.html` (VG3 just redesigned it).

## Plan (written by Opus; ticked by Sonnet)
- [x] L0 Register TK1 in `docs/ke_hoach/SO_DANG_KY_33_MUC.md` + `ke_hoach_thay_doi.json` (one row, sectors "–").
- [x] L1 (must) Tokens on `:root`: type scale (12/13/14/16/20/28 px as rem), space scale (4·8·12·16·24·32·48),
      `--control-h-sm: 36px`, `--control-h: 44px`, radius 6/10/pill, 2 shadows, 2 durations. Replace literals.
      `html { scrollbar-gutter: stable; }`. Red test first: distinct font-size count ≤ 8; h1 `left` equal on all tabs.
- [x] L2 (must) One control system: `.btn`, `input`, `select`, custom dropdown share height per row (36 or 44),
      same border/arrow. Remove `.btn-goi-y` 2px black border + lightbulb; `btnCt1Mo` becomes `.btn-secondary`.
      Max one `.btn-primary` per toolbar. Test: all visible controls in `#view-results` toolbar have equal height.
- [x] L3 (must) One tab component for Kết quả segmented tabs and Quản lý `#qlTabs`; `min-width` + bold-width
      reservation (`::after{content:attr(data-label);font-weight:700;visibility:hidden;height:0}`). Top alert strip:
      fixed height, quiet style, button text "Xem <n> em chưa có CLB" via i18n key (vi + en).
      Test: tab widths unchanged after click and after vi↔en toggle.
- [x] L4 (optional) KPI cards drop left accent bar; "?" inline with its label; card padding from tokens;
      sidebar "Tài khoản" as secondary/quiet.
- [ ] Final: 3 screenshots (before/after) at 1366×768 in branch file notes; CHANGELOG + TIEN_DO (rule 6).

- [x] L3b (must, added by Truong 2026-11-29, AFTER L4) Trim needless words: headings/tabs/menu = nouns, buttons =
      verb+object. Table + rule in `docs/ke_hoach/TK1_DESLOP_GIAO_DIEN.md` §2b (e.g. "Xem cảnh báo" → "Cảnh báo").
      Sweep every visible h1/h2/h3/summary/tab label in i18n.js vi+en and index.html defaults; keep keys; no
      i18n_errors.py change. Tests matching old text (seen: test_giao_dien_ux5b_l2, test_ws_nhan,
      test_giao_dien_ux1_tiep_theo) updated with a reason each. New test: no visible h1/h2 starts with "Xem "/"View ".
      Truong 2026-11-29: `admin_club_form_title` KEEP "Thêm hoặc sửa"; `gt_hs_tieu_de` = "Tra cứu kết quả" /
      "Look up results". Use common VN terms "Xuất" (export) and "Tra cứu" (look up); unsure label -> "Decisions".

- [x] L3c (must, Truong 2026-11-29) Rename "Làm lại từ đầu"/"Start over" (`ql_tab_du_lieu`, `danger_zone_title`) to
      "Xoá dữ liệu"/"Delete data" + reassurance line in `danger_zone_desc` (auto-backup). Audit §6.3 rows 1–4.
- [x] L5 (must, Truong 2026-11-29: scope = WHOLE software) Copy sweep by audit §6.4 rules over i18n.js (vi+en),
      portal js/dang_ky*.js + dang_ky.html, recovery.html/recovery.js, i18n_errors.py (then `python tao_i18n_js.py`),
      human-readable PDF/Excel titles. Table §6.3 = known changes; anything else ambiguous -> "Decisions" for Truong.
      Never change i18n keys, CSV headers, or error codes. Test: no "file" in vi strings; no h1/h2 starting with a verb
      from {Xem, Chọn, Tải, Làm}; i18n sync test green.
## Current state (overwrite each handoff)
- MILESTONE READY for the checker: L3b, L3c, L5 done and pushed (commits d3ef8f4, 73fcf71, cba0c8e), on top of L0–L4.
  CHANGELOG + TIEN_DO written. Checker for L0–L2 / L3–L4 verdicts still not seen by this session.
- Tests: `tests/test_tk1_on_dinh.py` 21 green; related files per lot green (ux5a_l3, ux5b_l2, ws_nhan, ux4_l2, xoa_du_lieu,
  t3_l1, quan_ly_tab_con, doi_ngon_ngu, ws_giao_dien, dk9_l2, t3_l2_van_hanh, t3_l2_buoi, i18n_sync, phuc_hoi, fa_du_lieu);
  `kiem_nhanh.py` 7/7 after `git fetch origin main`; `ruff` clean.
- Not yet (final gate, protocol §5): GitHub Actions (coverage ≥ 85 %, Windows build) cannot run here; `soat-ma` four tiers not
  run (only `kiem_nhanh`); 3 before/after screenshots at 1366×768; full suite not run (Truong did not ask).
- Environment note: this container had no `.venv` and no `playwright` module; installed `playwright ruff pypdf pillow python-docx`
  with pip (pywebview does not build on Linux, tests do not need it).

## Decisions and gotchas (keep short)
- Control heights 36/44 chosen because both already exist (6× and 10× in style.css) and 44 = kiosk touch target.
- Scrollbar shift is inferred (body scrolls, WebView2 classic scrollbar); confirm on Windows in final review.
- Keep `.dk-*` portal rules untouched; scope new tokens so portal output is pixel-identical (screenshot check).
- L1 snap rules (script, non-`.dk-*` rules only): font px/rem→6 tokens (`html` is 14 px so 1 rem = 14 px; tokens in px,
  not rem); spacing px→4-pt scale (6→8, 10→8, 14→12, 18/20→16, 22/26/28→24, 40/64→48, 2/3/5→4; 1 px kept, `em`/`calc` kept);
  height 44/36 → `--control-h`/`--control-h-sm` (same value); radius 3/4/6/8→sm, 10/20→md, 999→pill; transition
  ≤160 ms→`--dur-1` (150), ≤260 ms→`--dur-2` (240); 6 drop shadows→`--shadow-1/2` (inset rings/accent bars untouched).
- Gutter is `html:has(body:not(.dk-body))`: plain `html{scrollbar-gutter}` shifted the portal by the gutter width
  (screenshot diff). With the `:has()` scope the portal login screenshot is pixel-identical (1366×768).
- Static font-size count (test) skips `.dk-*`, `em`, `%`, `var()` values; counts 6 tokens + any literals ≤ 8.
- Test updated: `test_giao_dien_ux2_chuyen_canh.py::test_o_nhap_trong_hang_55px_…` row height 55→53 (cell padding 14→12 px
  on the 4-pt scale + input min 36 px; 51 after L1). The test is about the no-slide-in effect, not the height.
- Test updated: `test_giao_dien_ct1.py` line ~39: `btnCt1Mo` is now `.btn-secondary` with 1 px border (was `.btn-goi-y`, 2 px) — L2 removes that variant.
- L3 tabs: constant min-width instead of the `::after` bold-width trick (Plan said reservation): `--tab-w` 160 px ≥ widest bold
  label in vi and en ("Theo mã học sinh" 121 px + 32 px padding), so select/bold/vi↔en never change width. Longer labels from
  other sector vocabularies still grow (cannot be fixed by a constant). Underline style chosen (Quản lý look); kq tabs lose the
  framed/moss look. `.kq-seg-nut` / `.ql-tab` classes kept for JS and tests.
- L3 alert strip: ≤ 640 px it wraps and is no longer fixed-height (otherwise 455 px horizontal overflow at 390 px, `test_khong_tran_ngang_o_390px`).
- Tests updated (old look/text): `test_giao_dien_ux1_tiep_theo.py` ×2 (button «Xử lý» → «Xem …»); `test_giao_dien_ux6_l1.py`
  (number now lives in the button `{n}`, sentence still has none).
- L4: `.import-queue{display:flex}` overrode its `hidden` attribute, so the empty queue kept a 12 px flex gap (extra bottom
  padding of the panel); fixed with `.import-queue[hidden]{display:none}`. «?» popover is scoped to `#mt2ChiaLoai` only;
  the other three `.ux6-hoi` keep the old stacked layout (not in the audit).

- L3b: `ux1a_nut_canh_bao` (button «Xem cảnh báo» in the «Việc tiếp theo» strip) KEPT: it is verb+object, a button. The audit table
  row means the step heading `health_panel_title` («2. Xem cảnh báo» → «2. Cảnh báo» / «2. Warnings»); done there. Also
  `ux5b_xem_chi_tiet` («Xem chi tiết» summary) → «Chi tiết» / «Details» (the only other «Xem …» heading/summary). The sentence
  `ux5b_tt_buoc_chay` («… Xem cảnh báo rồi bấm …») is prose, kept. «Xuất tệp khác» (`ux1a_xuat_menu`) and new «Tệp xuất khác»
  (`xuat_tuy_chon_khac`) are near-identical but sit in different panels; left as in the audit table.
- Old-text tests updated (one reason each): `test_giao_dien_ux5a_l3` (xuat_title/xuat_tuy_chon_khac new text), `test_giao_dien_ux5b_l2`
  (summary «Chi tiết»), `test_ws_nhan` `SUA_CO_Y` (baseline→new for every renamed key; keys unchanged), `test_giao_dien_ux4_l2`,
  `test_giao_dien_t3_l1`, `test_giao_dien_quan_ly_tab_con`, `test_giao_dien_xoa_du_lieu`, `test_giao_dien_ux5b_l4` («Làm lại từ đầu» →
  «Xoá dữ liệu»), `test_giao_dien_dk9_l2` («Tải file mẫu» → «Tải tệp mẫu»), `test_giao_dien_t3_l2_van_hanh` (btn_reset_entry),
  `test_ws_giao_dien` (ws_chon_title).
- L3c: `btn_reset_all` is now «Xoá tất cả dữ liệu»; the confirm text `confirm_reset_all` does not mention CLB unless results exist, but the
  toast afterwards does (`toast_reset_all_done`). Audit §6.3 asserted «cả CLB đã có trong câu xác nhận» — only partly true.
- L5 judgement calls: `btn_reset_entry` uses the placeholder («Xoá phiếu của {person_l} này», not literal «em») so other sectors still
  read right. New key `recovery_error_detail_goi_y` added (vi + en) for the hint moved out of the summary; no existing key renamed.
  `nkhd_reset_data` («Xoá toàn bộ dữ liệu» → «Xoá tất cả dữ liệu», en «Reset all data» → «Delete all data») aligned with the button.
  Five FA error messages lost «không hợp lệ»/«isn't valid» because the sentence already says what is wrong; the other ~15 «không hợp lệ»
  messages (e.g. `csv_club_fa_invalid`, attendance, round 2, feedback, role, block) were NOT touched: the cause is a variable or a list.
- FOR TRUONG (ambiguous, not done): (1) export buttons with «(Excel)» / «(CSV)» (e.g. `btn_xuat_ly_do`, `btn_xuat_khieu_nai`,
  `btn_xuat_bien_ban`, 8 in all): rule 4 says parentheses → hint line; format tag is useful, so left. (2) `admin_tai_buoi_title`
  vi «Theo buổi» is vaguer than «Tải theo buổi» («tải» = demand); en kept «Demand by {session_l}». (3) Portal h1 «Xem lại và gửi» and
  h3 steps «Bước 1. Chọn CLB dự thi…» start with verbs: they are instructions in a flow, left. (4) PDF/Excel titles: grep found no verb-led
  or «file» titles, no change. (5) Microsoft vi style guide still unchecked (audit §6.2): «xoá/khoá» spelling kept.

## Next steps (ordered)
0. L3b/L3c/L5 done (copy lots): checker reviews them together with L3–L4 (protocol §4).
1. Checker reviews L0–L2 → `docs/phien/claude__tk1-deslop-giao-dien__checker.md`; fix findings (≤ 2 rounds).
2. Checker for milestone 2 → verdict file; fix findings (≤ 2 rounds).
3. Final gate (protocol §5), CHANGELOG, TIEN_DO, 3 screenshots.

## Files touched
- L3b/L3c/L5: i18n.js, i18n_errors.py (+ i18n_loi.js regenerated), index.html, recovery.html, js/dang_ky_quan_tri_2.js, 11 old-text test files,
  tests/test_tk1_on_dinh.py, CHANGELOG.md, docs/ke_hoach/TIEN_DO.md
- docs/ke_hoach/TK1_DESLOP_GIAO_DIEN.md: audit + research
- docs/phien/claude__tk1-deslop-giao-dien.md, docs/phien/TK1_GIAO_THUC.md: plan
- L0: docs/ke_hoach/SO_DANG_KY_33_MUC.md, ke_hoach_thay_doi.json. L1: style.css, tests/test_tk1_on_dinh.py,
  tests/test_giao_dien_ux2_chuyen_canh.py (one assert). L2: style.css, index.html (btnCt1Mo class),
  tests/test_tk1_on_dinh.py, tests/test_giao_dien_ct1.py (one assert)

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-11-28 | Opus (planner) | Measured style.css, screenshots 6 tabs × 2 widths, wrote audit + plan | no product code |
| 2026-11-28 | Sonnet (coder) | L0 registry; L1 tokens + gutter, test first | portal login pixel-identical |
| 2026-11-28 | Sonnet (coder) | L2 one control system; MILESTONE 1 READY | stopped for checker |
| 2026-11-29 | Sonnet (coder) | L3 tab component + alert strip, test first | MILESTONE 2 after L4 |
| 2026-11-29 | Sonnet (coder) | L4 detail cleanup; MILESTONE 2 READY | stopped for checker |
| 2026-11-29 | Opus (planner) | Added lot L3b (trim needless words) per Truong; audit §2b | coder picks up next |
| 2026-11-29 | Opus (planner) | L3b labels fixed by Truong; common-term check (SMAS/VnEdu/MISA) | audit §2b |
| 2026-11-29 | Opus (planner) | Deep copy research, whole-software scope: audit §6, lots L3c + L5 | Truong |
| 2026-11-29 | Sonnet (coder) | L3b, L3c, L5 (copy lots), test first, one commit each; CHANGELOG, TIEN_DO | MILESTONE READY; CI + checker pending |

## Addendum 2026-11-29 (Truong: no « », no « · » separators)
- «» → “ ” everywhere in code, i18n, comments, tests. Middle dot « · » between parts → comma ("Trang 1/5, 120 học sinh"), colon for
  titles ("Quản trị: Nhập điểm", "Giai đoạn 2/6: …", "Buổi T2: Bài kiểm tra", "Cách xếp: {ten}"), " - " for window titles (main.py, 075_workspace.js).
  Left alone: docs, BAO_CAO_CACH_CHAY.html, code comments.
- Verification gap: portal tests (`test_giao_dien_dk3_cong`, `dk5_toan_trinh`, `dkl_quan_tri`, `vg3`) fail in THIS container even at
  commit cba0c8e (before the dot change; `dk_chua_khoi_tao`), so they cannot confirm the dot change here. CI must run them.
