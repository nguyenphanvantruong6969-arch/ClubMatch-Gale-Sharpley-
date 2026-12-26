# Branch handoff: claude/nc1-ngay-nghi-chung

## Feature / goal
NC1 (web): the school admin enters a day off or a holiday once; every club is off and every page follows. Protocol: `docs/phien/NC1_GIAO_THUC.md`.

## Plan (written by Opus; ticked by Sonnet)
- [x] Lot 1: migration, `tests/test_nc1_ngay_nghi.py`, CI list; checker
- [x] Lot 2: lich page section, attendance page, copy vi/en, web tests, scenes
- [x] PR, subscribe, UI audit by the planner session, CI green, merge

## Current state (overwrite each handoff)
- DONE: PR #188 merged into main (head 1a810c96, 45/45 checks success), not by this coder session.
- Another session took over the PR subscription; the planner session has been told.
- Migration 20261227100000_nc1_ngay_nghi.sql: not run on main Neon by this session.

## Decisions (keep short)
- Feed the school's days off into the BN1 fields; no second source per screen (`app.ngay_nghi_clb`).
- Adding never sends. Sending is its own action, once per entry.
- Past entries cannot be removed or sent; recipients count only the remaining days.

## Files touched
- web/neon/migrations/20261227100000_nc1_ngay_nghi.sql, tests/test_nc1_ngay_nghi.py, .github/workflows/web.yml
- web/src: lich page and actions, NgayNghiChung.tsx, lib/lich/ngay_nghi.ts, notifications, diem_danh, giao_vien, hoc_sinh, ui.css
- web/tests/nc1_ngay_nghi.test.ts, web/tests/nc1_trang.test.ts, web/scripts/soi/nc1.render.ts

## Next steps (ordered)
1. Truong: run the migration on the main Neon branch (never from a session).
2. Nothing else for this item. Do not reopen or push product code to this merged branch.

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-25 | Opus | Protocol and handoff | Coder session started from this plan |
| 2026-12-25 | Sonnet | Lots 1 and 2 | Migration not run on main Neon |
| 2026-12-25 | Sonnet | PR #188, UI PASS, CI fix | Waiting for CI |
| 2026-12-26 | Sonnet | PR #188 merged; final handoff | Commit is after the merge, so not on main |
