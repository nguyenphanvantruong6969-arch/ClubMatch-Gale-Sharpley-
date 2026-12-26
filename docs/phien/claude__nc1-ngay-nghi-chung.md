# Branch handoff: claude/nc1-ngay-nghi-chung

## Feature / goal
NC1 (web): the school admin enters a day off or a holiday once; every club is off and every page follows. Protocol: `docs/phien/NC1_GIAO_THUC.md`.

## Plan (written by Opus; ticked by Sonnet)
- [x] Lot 1: migration, `tests/test_nc1_ngay_nghi.py`, CI list; checker
- [x] Lot 2: lich page section, attendance page, copy vi/en, web tests, scenes
- [ ] PR, subscribe, UI audit by the planner session, CI green, merge

## Current state (overwrite each handoff)
- PR #188 open and subscribed. Lots 1 and 2 done; SQL checker: no BLOCK.
- Planner session session_01YVAyu1AmD89Q9Yvudj5vYp: «UI PASS» at head 2769f76; the pass covers later commits that do not change screens.
- After the pass: de9bbc1 (planner's optional note b), 3f53ec8 (CI red: teacher page reserved the wrong date format).
- Local on 3f53ec8 code: web 1719 tests, kiem-dung-yen 0 mismatches, kiem-trang-cong ok. NC1 Python 70.
- CI on the current head: pending.

## Decisions (keep short)
- Feed the school's days off into the BN1 fields; no second source per screen (`app.ngay_nghi_clb`).
- Adding never sends. Sending is its own action, once per entry.
- Past entries cannot be removed or sent; recipients count only the remaining days.

## Files touched
- web/neon/migrations/20261227100000_nc1_ngay_nghi.sql, tests/test_nc1_ngay_nghi.py, .github/workflows/web.yml
- web/src: lich page and actions, NgayNghiChung.tsx, lib/lich/ngay_nghi.ts, notifications, diem_danh, giao_vien, hoc_sinh, ui.css
- web/tests/nc1_ngay_nghi.test.ts, web/tests/nc1_trang.test.ts, web/scripts/soi/nc1.render.ts

## Next steps (ordered)
1. Wait for CI; fix red.
2. Merge only when every check on the current head is green and there is no conflict (re-check right before). If the permission check blocks the merge, leave it for Truong.
3. Truong: run the migration on the main Neon branch (never from a session).

## Session log (append only, newest last)
| Date | Model | What was done | Notes |
|---|---|---|---|
| 2026-12-25 | Opus | Protocol and handoff | Coder session started from this plan |
| 2026-12-25 | Sonnet | Lots 1 and 2 | Migration not run on main Neon |
| 2026-12-25 | Sonnet | PR #188, UI PASS, CI fix | Waiting for CI |
