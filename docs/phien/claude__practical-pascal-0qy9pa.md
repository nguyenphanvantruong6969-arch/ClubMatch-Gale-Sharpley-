# Branch handoff: claude/practical-pascal-0qy9pa

## Feature / goal
CT2 (web): seat suggestions for next term, plus demand counts and a raise-seats form in DEMAND_REVIEW. Truong: «Làm gợi ý chỉ tiêu».

## Current state
- Done: Python function, SQL function, pages, messages (vi/en), tests, docs.
- Tests: `tests/test_ct2_goi_y_web.py`, `tests/test_ct2_nhu_cau.py`, `web/tests/ct2_*.test.ts`.
- Needs Truong: run `web/neon/migrations/20261222100000_ct2_nhu_cau_clb.sql` on the main Neon branch.

## Decisions and gotchas
- Input is the stored anonymised self-check package (BM4), so suggestions exist only after publication and no student name is sent.
- Every step is re-run with the real `run_pipeline` in a throwaway DB; only `clubs.capacity` changes. The workbook is imported once.
- Demand counts skip students below a SELECTIVE club's floor score: more seats cannot help them.
- The engine normalises session labels, so sessions are read from the club, never from result rows.
- Steps left after 35 s get no result of their own; the overall before/after is always computed.
- `nhu_cau_clb` refuses while registration is open: live first-choice counts would help gaming.
- The page is a port of the kiosk CT1 screen (`js/20_xem_xet_chi_tieu.js`), at Truong's request. Seat cuts use clay, not gold (DESIGN.md: gold is the lottery).

## Session log
| Date | What was done |
|---|---|
| 2026-12-22 | CT2 built, tested, PR opened |
| 2026-12-22 | Page rebuilt after the kiosk screen (Truong: the first version looked poor) |
