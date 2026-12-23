# Branch handoff: claude/pensive-mendel-bxqmpc

## Feature / goal
PX25 (web, size S): data tables. PR 158, stacked on PR 157 (`claude/px24-luat-thiet-ke`: PX24, QL3 to QL6),
which is stacked on PR 156 (`claude/ql1-ql2-quan-ly-clb`: QL1, QL2), which targets `main`.

## Plan
- [x] Tour management apps and compare with ClubMatch (landing pages, then live demos)
- [x] PX25: tables, print fix, search and filter
- [x] Before/after screenshots sent to Truong
- [x] Merge the moved base (QL3 to QL6) into this branch
- [ ] Merge PRs 156, 157, 158 as each turns green
- [ ] Six Neon migrations (needs Truong's yes)

## Current state (2026-12-23 10:32 UTC)
- Code is complete. Nothing half-finished.
- Checks on merge commit fdfb7157, run locally: vitest 1274 passed, lint, typecheck, `next build`, `kiem_nhanh` 7/7.
- CI: no red job on any of the three PRs. Still running: 156 (6 left), 157 (1 left), 158 (20 left).
  The push of this file restarts CI on 158.
- Neon production (project ClubMatch, branch `production`), checked read-only: none of the six migrations is applied.
- Not verified: signed-in pages with real school data. The club list was checked with fake data at 1280 and 360 px,
  and in dark theme.

## Decisions and gotchas
- Truong, 2026-12-23: "đối với các PR trên GitHub đã xanh thì hãy merge nó, không phải cả xanh mà đã xanh".
  So a green PR is merged without waiting for the others. Stacked order still applies: 156, 157, 158.
- That message covers merging only. Truong was asked about running the migrations on production and has not answered.
- Merging before the migrations: the new pages (tinh-hinh-clb, ho-so-clb, ban-can-su, su-kien, ho-so) show errors.
  From reading the code, the old attendance page still opens and hides the new parts (`nk.ok ? ... : null`).
- Filters live in the URL (`tim`, `lop`), no client JavaScript. They only drop rows already read through RLS.
- Printing follows the filter; the Excel route ignores it on purpose.
- The old print cut: `.table-wrap` kept `max-block-size: 28rem` on paper (299 fake students: 60 printed, now 299).
- The STT column stays start-aligned (DESIGN.md section 8, one left edge). Number columns use `.cot-so` on both th and td.
- `next dev` writes `web/AGENTS.md`; do not commit it. Do not run `tsc` while `next build` runs (`.next` types race).

## Next steps (ordered)
1. When 156 is fully green on its head and has no conflict: merge it into `main` with a merge commit.
2. Change the base of 157 to `main`, check that it is green and mergeable, merge. Then the same for 158.
3. Migrations, only after Truong says yes: try on a Neon test branch, make a backup branch, then run on production in order:
   20261223100000, 20261223110000, 20261224100000, 20261224110000, 20261224120000, 20261224130000.
4. Proposed to Truong, not approved yet:
   - term navigation in four items (Thiết lập, Tiến độ, Phân bổ, Sau công bố), replacing eight equal links on phan-bo
   - "Theo câu lạc bộ" toggle and the thanh-vien page use too many filled buttons (one highlight per view)
   - phan-bo: pick a club, see its students beside the table
   - approve several members at once

## Files touched
- `web/src/app/globals.css`: sticky column names, `.cot-so`, print rules
- `web/src/lib/phan_bo/danh_sach.ts`: `docLoc`, `locDanhSach`, `thamSoLoc`, `cacLop`, `demHocSinh`
- `web/src/components/danh_sach/DanhSachXepView.tsx`: search form, count, empty state
- `web/src/app/[locale]/{a,t}/[org]/**/danh-sach/page.tsx`: pass the filter
- `web/src/app/[locale]/a/[org]/hoc-ky/[term]/doi-cho/page.tsx`: clearer "not found"
- other pages with tables: `.cot-so` only
- `web/messages/{vi,en}.json`, `web/tests/px25_bang_du_lieu.test.ts`

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-23 | Opus | Toured management apps, then built PX25 | PR 158 |
| 2026-12-23 | Opus | Screenshots, merged moved base, watching 156 to 158 | Merge on green approved; migrations waiting for Truong |
