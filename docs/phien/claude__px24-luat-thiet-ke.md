# Branch handoff: claude/px24-luat-thiet-ke

## Feature / goal
PX24 (web): Truong's design laws, written down so they are never forgotten and applied to the whole web app. PR #157, stacked on
PR #156 (`claude/ql1-ql2-quan-ly-clb`, items QL1 and QL2). Truong's words are in the CHANGELOG entry.

## Plan
- [x] Research (Laws of UX, NN/g, WCAG, web.dev) and `DESIGN.md` section 8
- [x] `CLAUDE.md` pointer and guard test
- [x] Tokens, rows instead of boxes, chips, cookie notice, error wording
- [x] PR #157 open, subscribed
- [ ] CI green; Truong reviews; no merge without Truong

## Current state (overwrite each handoff)
- PX24 done. Truong then asked for QL3, QL4, QL5, QL6 (2026-12-23); built on this branch, so PR #157 carries them too.
- Protocol: `QL_GIAO_THUC.md` section 5. One read-only checker ran; its findings are fixed.
- New pages viewed in Chromium at 360 and 1280 px (dark and empty at 360) with mock data only.
- Tests: `tests/test_ql3_6_cong_cu_clb.py`, `web/tests/ql3_6_cong_cu_clb.test.ts`.
- Migrations 20261224100000 to 130000 have NOT been run on the main Neon branch.
- PX24 follow-up (registration cards, action bar) merged; eight PX24 pages were viewed, the other portal pages were not.

## Decisions and gotchas (keep short)
- "higgs law" was read as Hick's Law.
- Radius 2 px / 4 px. `--r-pill` only for true circles and thin bars.
- Gold (`chip-draw`) only for the draw and the waitlist; "needs attention" is `chip-can` (ink, bold).
- Cookie: hides at once; the saved message is for screen readers only. Reject and Accept stay equal; the footer link stays (withdrawal).
- Uneven gaps in the top nav are reserved width so VN / EN does not shift; left as is.
- Web copy may not contain a literal `%` (test `i18n`); pass it as a parameter. No middle dot in new text (Truong, 2026-12-23).
- `next dev` writes `web/AGENTS.md`; do not commit it.
- QL1 migration `20261223100000` gained `so_ngay`; neither QL migration has been run on the main Neon branch.

## Next steps (ordered)
1. Read CI results on #157 when they arrive; fix red (max 3 rounds per failure).
2. View the remaining portal pages (challenges, members, allocation, registration steps 2 and 3) when touching them.
3. After #156 merges, point #157 at main and check the diff.

## Files touched
- DESIGN.md, CLAUDE.md, CHANGELOG.md, docs/ke_hoach/{TIEN_DO,SO_DANG_KY_33_MUC}.md: laws and records
- web/src/app/{tokens,globals,ui}.css: radius, rows, chips, spacing, cookie
- web/src/components/{BangDongYCookie,TaiKhoanNav}.tsx, ho_so/, diem_danh/, ket_qua/, thong_bao_clb/, trang/LogoLon.css
- web/messages/{vi,en}.json: errors that say the next step
- web/tests/px24_luat_thiet_ke.test.ts (new), ck1_hop_dong_y.test.ts

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-23 | Opus | Laws, guard test, restyle, PR #157 | CI pending, Truong reviews |
| 2026-12-23 | Sonnet | QL3 to QL6, checker fixes, PR #157 updated | CI pending, Truong reviews |
| 2026-12-23 | Opus | UI fixes for QL3 to QL6 (Truong: «Sửa giao diện QL3-QL6») | no SQL; viewed with mock data at 360 / 1280, light / dark |
