# Branch handoff: claude/practical-pascal-0qy9pa

## Feature / goal
CT2 (web): seat suggestions for next term, plus demand counts and a raise-seats form in DEMAND_REVIEW.
Truong: «Làm gợi ý chỉ tiêu», then «copy từ phần mềm kiosk offline và tinh chỉnh lại» (the first page looked poor).
PR 152, subscribed for events. Do not merge unless Truong says so.

## Plan
- [x] Python function: suggestions, re-run per step, custom step
- [x] SQL function `nhu_cau_clb` and the raise-seats form (admin and club staff)
- [x] Page rebuilt after the kiosk CT1 screen; light, dark and phone checked by screenshot
- [x] Older kiosk bug found by CI fixed ("Thêm" menu)
- [ ] CI green on the current head
- [ ] Truong runs the migration on the main Neon branch

## Current state
- Done: everything above that is ticked, pushed. The Vercel preview builds.
- In progress: waiting for CI on the head that has the "Thêm" menu fix.
- Tests: `tests/test_ct2_goi_y_web.py` (21), `tests/test_ct2_nhu_cau.py` (17), `web/tests/ct2_*.test.ts`, `tests/test_a13_12_browser_host.py` (9) pass locally.
- `test_du_lieu_ve_muon_khong_dong_menu_them_dang_mo` (in `tests/test_giao_dien_diem_chuan.py`) has only run on CI: no Python playwright here. The same steps were checked with node playwright.
- Not verified: the page with real data on Vercel and Neon.
- `web/tests/md1_*` and `md3_*` are timing tests; they can fail when the full vitest suite runs on a busy machine and pass alone.

## Decisions and gotchas
- Input is the stored anonymised self-check package (BM4), so suggestions exist only after publication and no student name is sent.
- Every step is re-run with the real `run_pipeline` in a throwaway DB; only `clubs.capacity` changes. The workbook is imported once.
- Demand counts skip students below a SELECTIVE club's floor score: more seats cannot help them.
- The engine normalises session labels, so sessions are read from the club, never from result rows.
- Steps left after 35 s get no result of their own; the overall before/after is always computed.
- `nhu_cau_clb` refuses while registration is open: live first-choice counts would help gaming.
- The page is a port of `js/20_xem_xet_chi_tieu.js`. Seat cuts use clay, not gold (DESIGN.md: gold is the lottery). `--brand` may not be a background (guard test), so bars use `--action`.
- Moves are grouped by club, without student names. Only the suggestions table has a CSV.
- `browser_host.py`: the F5 bug was fixed on main too (A13.12, PR 151); this branch keeps main's version.
- `js/05_quan_ly.js`: late data no longer closes the open "Thêm" menu; only a user's choice does.
- `next dev` writes `web/AGENTS.md`; delete it, do not commit it.

## Next steps
1. CI red: read the failing job, fix the cause, one push. CI green: report to Truong, leave the PR open.
2. Remind Truong once about the migration.

## Files touched
- web/api/phan_bo/goi_y_chi_tieu.py, chay.py, web/vercel.json: engine function, shared loader, Vercel entry
- web/neon/migrations/20261222100000_ct2_nhu_cau_clb.sql: demand counts
- web/src/lib/phan_bo/{goi_y_chi_tieu,chay_goi_y,dong_doi}.ts, web/src/lib/hoc_ky/nhu_cau.ts: logic
- web/src/components/phan_bo/*, web/src/components/hoc_ky/TangCho.tsx: UI
- web/src/app/[locale]/a/[org]/hoc-ky/[term]/goi-y-chi-tieu/: page and server action
- web/src/app/{globals,ui}.css, web/messages/{vi,en}.json: styles and copy
- js/05_quan_ly.js: the menu fix

## Session log
| Date | What was done |
|---|---|
| 2026-12-22 | CT2 built, tested, PR 152 opened |
| 2026-12-22 | Page rebuilt after the kiosk screen (Truong: the first version looked poor) |
| 2026-12-22 | Two older kiosk bugs found by CI fixed: F5 on Windows, "Thêm" menu |
| 2026-12-22 | CI green on 35c3c97; merged main (conflicts in docs and browser_host.py) |
