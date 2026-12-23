# Branch handoff: claude/pensive-mendel-bxqmpc

## Feature / goal
PX25 (web, size S): data tables. Stacked on `claude/px24-luat-thiet-ke` (PR 157), which is stacked on `claude/ql1-ql2-quan-ly-clb` (PR 156).

## Current state
- Done: sticky column names, end-aligned number columns (`.cot-so`), print shows every row, search and class filter on the club list, clearer "not found" on the seat change page.
- Tests: `cd web && npx vitest run tests/px25_bang_du_lieu.test.ts tests/danh_sach.test.ts tests/px24_luat_thiet_ke.test.ts`.

## Decisions and gotchas
- Filters live in the URL (`tim`, `lop`), no client JavaScript. They only drop rows already read through RLS.
- Printing follows the filter; the Excel route ignores it on purpose.
- The STT column stays start-aligned (DESIGN.md section 8, one left edge).

## Next steps (proposed to Truong, not approved yet)
1. Term navigation in four items: Thiết lập, Tiến độ, Phân bổ, Sau công bố.
2. Allocation page: pick a club, see its students beside the table.
3. Approve several members at once.

## Session log
| Date | What was done |
|---|---|
| 2026-12-23 | Toured management apps, then built PX25 |
