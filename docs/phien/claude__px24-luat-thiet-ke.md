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
- Done so far: everything in the plan above except CI and review. Last code commit passed 1254 web tests, lint, typecheck, build and
  `kiem_nhanh.py` 7/7 locally.
- In progress / half-finished: nothing.
- Tests: `cd web && npx vitest run`. `md3_phat_ma` has a 10 s time limit and can fail when the machine is busy; it passes alone.
- Open problems: only six pages were viewed in Chromium (home, FAQ, terms list, club status, club record, teacher attendance), with
  mock data. Student registration form, student result page and the other portal pages were not viewed after the change.

## Decisions and gotchas (keep short)
- "higgs law" was read as Hick's Law.
- Radius 2 px / 4 px. `--r-pill` only for true circles and thin bars.
- Gold (`chip-selective`) only for the draw and the waitlist; "needs attention" is `chip-can` (ink, bold).
- Cookie: hides at once; the saved message is for screen readers only. Reject and Accept stay equal; the footer link stays (withdrawal).
- Uneven gaps in the top nav are reserved width so VN / EN does not shift; left as is.
- Web copy may not contain a literal `%` (test `i18n`); pass it as a parameter. No middle dot in new text (Truong, 2026-12-23).
- `next dev` writes `web/AGENTS.md`; do not commit it.
- QL1 migration `20261223100000` gained `so_ngay`; neither QL migration has been run on the main Neon branch.

## Next steps (ordered)
1. Read CI results on #157 when they arrive; fix red (max 3 rounds per failure).
2. View the student registration form and result page in Chromium at 360 and 1280 px; fix what breaks section 8.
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
