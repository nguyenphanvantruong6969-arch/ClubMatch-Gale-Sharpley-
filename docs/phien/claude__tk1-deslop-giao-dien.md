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
- [ ] L4 (optional) KPI cards drop left accent bar; "?" inline with its label; card padding from tokens;
      sidebar "Tài khoản" as secondary/quiet.
- [ ] Final: 3 screenshots (before/after) at 1366×768 in branch file notes; CHANGELOG + TIEN_DO (rule 6).

## Current state (overwrite each handoff)
- L0–L3 done and pushed (L3 after Truong said "do l3"; checker for MILESTONE 1 may still be running — fix its findings first).
- L3: one `.tab-bar > .tab` component for `#kqTang1` and `#qlTabs` (Thêm button too; menu items inside `#qlThemMenu` keep
  plain `.ql-tab`); fixed `--tab-w: 160px`; alert strip `#viecTiepTheo` height 52 px, quiet (hairline border, no ink border),
  button «Xem {n} {person_l} chưa có {slot_l}» (vi + en), sentence no longer repeats the number.
- Tests: `tests/test_tk1_on_dinh.py` 9 green; ux1_tiep_theo, ux6_l1, ux4_l2/l3/l4, ux6_l3, t2_ket_qua, ct1, ux5a_l2 green;
  `kiem_nhanh.py` 7/7; portal login pixel-identical.
- Not yet: MILESTONE 2 (write after L3/L4), L4 (optional), final gate (CI green, CHANGELOG, TIEN_DO, 3 screenshots).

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

## Next steps (ordered)
1. Checker reviews L0–L2 → `docs/phien/claude__tk1-deslop-giao-dien__checker.md`; fix findings (≤ 2 rounds).
2. L4 if budget allows (optional), then write `MILESTONE 2 READY`.
3. Final gate (protocol §5), CHANGELOG, TIEN_DO, 3 screenshots.

## Files touched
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
